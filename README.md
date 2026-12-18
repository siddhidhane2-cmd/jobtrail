# JobTrail – Job Application Tracker (MERN)

JobTrail helps job seekers keep every application in one place. Instead of scattered spreadsheets and email threads, you see a single pipeline (wishlist → applied → interview → offer → rejected), search it, sort it, and update stages in one click.

**Demo video:** [Watch the walkthrough](https://drive.google.com/file/d/1hOyOmfDjFDBl7vv_2PMJJkmL4CdkLAMv/view)

## Features
- Add, edit, and delete applications (company, role, location, stage, applied date, salary, job link, notes)
- **Pipeline bar**: live counts per stage; click a stage to filter
- Search by company or role (debounced)
- Sort by newest, oldest, company A–Z, or **salary (high to low)**
- Pagination
- Change a stage directly from the list
- Server-side validation with field-level error messages shown in the form
- Friendly handling of API-offline, 404, and empty states

## Tech stack
| Layer | Tools |
|---|---|
| Database | MongoDB (local or Atlas), Mongoose |
| Backend | Node.js, Express, express-validator, helmet, cors, morgan |
| Frontend | React 18, Vite |
| Tests | Jest, Supertest, mongodb-memory-server |

## Architecture
```
Browser (React + Vite) ──/api proxy──▶ Express API ──▶ Mongoose ──▶ MongoDB

server/src
  app.js                      Express app (middleware + routes), exported for tests
  server.js                   Loads env, connects to MongoDB, starts listening
  config/db.js                Mongo connection (fails after 10s if unreachable)
  models/Application.js       Schema, enum of stages, indexes
  routes/                     URL → controller mapping
  controllers/                Request handling and queries
  middleware/validate.js      Input validation rules
  middleware/errorHandler.js  Central JSON errors (400 / 404 / 500)
client/src
  api/client.js               fetch wrapper + ApiError
  components/                 Pipeline, ApplicationList, ApplicationForm
  App.jsx                     State, filters, data loading
```

### API
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/applications?status=&search=&sort=&page=&limit=` | List with filters and pagination (`sort`: `newest`, `oldest`, `company`, `salary_desc`) |
| GET | `/api/applications/stats` | Counts per stage |
| GET | `/api/applications/:id` | One application |
| POST | `/api/applications` | Create |
| PUT | `/api/applications/:id` | Update (partial) |
| DELETE | `/api/applications/:id` | Delete |

Errors return JSON: `{ "message": "Validation failed", "errors": [{ "field": "company", "message": "Company is required" }] }`

## Setup
**Prerequisites:** Node.js 18+, and either a local MongoDB or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
git clone https://github.com/siddhidhane2-cmd/jobtrail.git && cd jobtrail
npm run install:all
cp server/.env.example server/.env
```

Edit `server/.env` and set `MONGO_URI`:
- Local MongoDB: `mongodb://127.0.0.1:27017/jobtrail` (the default)
- Atlas: `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/jobtrail?retryWrites=true&w=majority`
  (create a database user, and allow your IP under Network Access)

Never commit `server/.env`; it is git-ignored.

## Run
Open two terminals:
```bash
npm run dev:server    # API on http://localhost:5001
npm run dev:client    # App on http://localhost:5173
```
The API uses port 5001 because macOS reserves port 5000 for AirPlay Receiver.

## Tests
```bash
npm test
```
21 backend tests run against an in-memory MongoDB (downloaded on first run, so internet access is needed once). They cover create/read/update/delete, validation, filters, search (including regex characters), pagination, stats, salary sorting, malformed ids, missing records, and bad JSON.

I also checked that the salary-sort test can actually fail: I flipped the sort direction, saw `20 passed, 1 failed`, then restored it and got `21 passed`.

## Screenshots
| | |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Form validation](docs/screenshots/form-validation.png) |
| ![Search](docs/screenshots/search.png) | ![Salary sort](docs/screenshots/salary-sort.png) |
| ![Data in Atlas](docs/screenshots/atlas-collection.png) | ![Tests passing](docs/screenshots/tests-passing.png) |

## AI development experience (Code0)

**How the project was built.** The initial project scaffold (backend, frontend and first test suite) was generated with Claude, a general AI assistant, outside Code0. I set it up, ran it, fixed the environment problems below, and read through the code. I then used the **Code0 VS Code extension** (agent: Code-Zero, provider: OpenRouter, model: Auto free) for the three tasks below. For each one I checked its output against the real code instead of taking it on trust.

### Task 1: Understanding the codebase (request flow)
- **Asked:** "Explain how a request flows from ApplicationForm.jsx to the database. Name the files and functions involved."
- **How it helped:** it gave a clear ordered trace: `ApplicationForm.jsx` → `App.jsx` (`api.create` / `api.update`) → `client.js` → routes → `applicationController.create` (`pick`) → `Application` model → MongoDB.
- **Verified independently:** opened each named file and compared the claims. The route, controller, `pick()`, schema fields and status values were correct. One claim was wrong: it said `app.js` calls `connectDB(...)`. `grep -rn "connectDB" server/src` shows the call is in `server.js` (the function is defined in `config/db.js`).
- **Outcome:** a useful orientation, accurate apart from that one error.
- Evidence: [`code0-task1-request-flow.png`](docs/screenshots/code0-task1-request-flow.png), [`code0-task1-verification.png`](docs/screenshots/code0-task1-verification.png)

### Task 2: Planning and adding a "Salary: high to low" sort
- **Asked:** "Add a 'Salary: high to low' option to the sort dropdown, including the backend sort. Plan first."
- **How it helped:** Code0 wrote a plan, waited for my approval, then built it on a new branch (`code0/salary-sort-plan`) in four commits: validation, sort mapping, dropdown option, test.
- **What I caught:** its first plan did not mention `server/src/middleware/validate.js`, where `validateList` only allowed `newest`, `oldest` and `company` (line 32). It also said an unknown sort would "default to newest". In fact the API would have returned a 400 and the new dropdown option would have failed. I sent a correction; the revised plan added the validation change, a stable `{ salary: -1, _id: -1 }` order and a test. (Resubmitting the plan failed once until the agent supplied the `phases` field.)
- **Verified independently:** reviewed `git diff main` (only the four intended files changed), `grep` for `salary_desc`, `npm test` (21 passing), and manually tried the sort in the app. I also flipped `salary: -1` to `salary: 1` to confirm the new test fails (`20 passed, 1 failed`), then restored it.
- **Outcome:** merged into `main`. The feature works and is tested.
- Evidence: [`code0-task2-correction.png`](docs/screenshots/code0-task2-correction.png), [`salary-sort.png`](docs/screenshots/salary-sort.png), [`tests-passing.png`](docs/screenshots/tests-passing.png)

### Task 3: Reviewing the controller for bugs
- **Asked:** "Review `applicationController.js` for bugs or weak spots... Do not change any files."
- **How it helped:** it returned eight points quickly (about 24 seconds).
- **Verified independently:** I checked each point against the model, `validate.js` and the routes, and with curl:

| Code0's claim | My check | Result |
|---|---|---|
| `Application.STATUSES` may not exist | `grep` shows `module.exports.STATUSES` in the model | Wrong |
| Invalid sort silently defaults | `?sort=bogus` returns 400 | Not reachable |
| Bad id returns 404 instead of 400 | `/applications/123` returns 400 | Wrong |
| `pick()` crashes on missing/null body | empty POST and `null` body both return 400 | Wrong |
| Empty update is a silent no-op | `PUT {}` returns 200 and only bumps `updatedAt` | Correct, minor |

- **Outcome:** only one minor valid point. Code0 read this one file and never opened the validation middleware or the model, so most of its "bugs" were already handled elsewhere. Reviews like this need checking before anyone acts on them.
- Evidence: [`code0-task3-review.png`](docs/screenshots/code0-task3-review.png), [`code0-task3-verification.png`](docs/screenshots/code0-task3-verification.png)

### Observations about the tool
- Chat did not work until I connected an OpenRouter account (the error message was clear and told me how).
- The free model has a daily request limit (a plan-and-build cycle used most of mine).
- Code0 asks which branch to build on and waits for plan approval before touching files, which made the review easy.
- The Marketplace page says a coding-agent CLI is required; in my setup the built-in Code-Zero agent worked without one.

## Bugs found and fixed
| Issue | Cause | Fix |
|---|---|---|
| API failed to start on port 5000 (`EADDRINUSE`) | macOS AirPlay Receiver uses port 5000 | Default port changed to 5001 (server `.env.example`, Vite proxy, README) |
| Server hung silently when MongoDB was unreachable | `.env` still pointed at a local MongoDB that was not installed; Mongoose waits ~30s with no output | Added `serverSelectionTimeoutMS: 10000` in `config/db.js` so it fails fast with a clear error |
| Planned salary sort would have returned 400 | `validate.js` did not allow the new sort value (caught in Code0's first plan) | Validation updated, plus a test |

## Known limitations
- No user accounts: all data is shared in one collection
- No automated frontend tests
- Search uses a case-insensitive regex, which is fine for small data sets but not indexed; the model also declares a text index that the search does not use
- An empty `PUT` is accepted and only updates `updatedAt`
- "Newest" sorts by applied date, not creation time
- No undo for deletes (a confirmation prompt is shown instead)