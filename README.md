# JobTrail – Job Application Tracker (MERN)

JobTrail helps job seekers keep every application in one place. Instead of scattered spreadsheets and email threads, you see a single pipeline (wishlist → applied → interview → offer → rejected), search it, and update stages in one click.

## Features
- Add, edit, and delete applications (company, role, location, stage, applied date, salary, job link, notes)
- **Pipeline bar**: live counts per stage; click a stage to filter
- Search by company or role (debounced), sort, and pagination
- Change a stage directly from the list
- Server-side validation with field-level error messages shown in the form
- Friendly handling of API-offline, 404, and empty states

## Tech stack
| Layer | Tools |
|---|---|
| Database | MongoDB, Mongoose |
| Backend | Node.js, Express, express-validator, helmet, cors, morgan |
| Frontend | React 18, Vite |
| Tests | Jest, Supertest, mongodb-memory-server |

## Architecture
```
Browser (React + Vite) ──/api proxy──▶ Express API ──▶ Mongoose ──▶ MongoDB

server/src
  app.js                    Express app (middleware + routes), exported for tests
  server.js                 Loads env, connects to MongoDB, starts listening
  config/db.js              Mongo connection
  models/Application.js     Schema, enum of stages, indexes
  routes/                   URL → controller mapping
  controllers/              Request handling and queries
  middleware/validate.js    Input validation rules
  middleware/errorHandler.js  Central JSON errors (400 / 404 / 500)
client/src
  api/client.js             fetch wrapper + ApiError
  components/               Pipeline, ApplicationList, ApplicationForm
  App.jsx                   State, filters, data loading
```

### API
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/applications?status=&search=&sort=&page=&limit=` | List with filters and pagination |
| GET | `/api/applications/stats` | Counts per stage |
| GET | `/api/applications/:id` | One application |
| POST | `/api/applications` | Create |
| PUT | `/api/applications/:id` | Update (partial) |
| DELETE | `/api/applications/:id` | Delete |

Errors return JSON: `{ "message": "Validation failed", "errors": [{ "field": "company", "message": "Company is required" }] }`

## Setup
**Prerequisites:** Node.js 18+, and MongoDB running locally or a MongoDB Atlas connection string.

```bash
git clone <your-repo-url> && cd jobtrail
npm run install:all
cp server/.env.example server/.env     # edit MONGO_URI if needed
```

## Run
Open two terminals:
```bash
npm run dev:server    # API on http://localhost:5001
npm run dev:client    # App on http://localhost:5173
```

## Tests
```bash
npm test
```
Backend tests use an in-memory MongoDB (downloaded automatically on first run, so internet access is needed once). They cover create/read/update/delete, validation, filters, search, pagination, stats, malformed ids, missing records, and bad JSON.

## Screenshots
Add your screenshots to `docs/screenshots/` and link them here:
- `![Dashboard](docs/screenshots/dashboard.png)`
- `![Add form with validation](docs/screenshots/form-validation.png)`

## Known limitations
- No user accounts: all data is shared in one collection
- No automated frontend tests
- Search uses a case-insensitive regex, which is fine for small data sets but not indexed
- Sorting by "newest" uses applied date, not creation time
- No undo for deletes (a confirmation prompt is shown instead)

## AI development experience (Code0)
> **Fill this in honestly from your own use of the Code0 extension.** Reviewers evaluate this section, so describe what really happened.

I used the Code0 VS Code extension while building and reviewing this project. For each task: what I asked, what it produced, what I checked myself, and the outcome.

| # | Task | How Code0 helped | What I verified independently | Outcome |
|---|---|---|---|---|
| 1 | Understanding the codebase | _e.g. asked it to explain how a request flows from route to controller to model_ | _Read the files and traced the flow myself_ | |
| 2 | API creation | _e.g. drafted validation rules for create/update_ | _Sent invalid payloads with curl/Postman and checked the 400 responses_ | |
| 3 | Debugging | _e.g. helped find why `/stats` matched `/:id`_ | _Reproduced the bug, then confirmed the fix with a test_ | |
| 4 | Refactoring | _e.g. moved error handling into central middleware_ | _Re-ran the full test suite_ | |
| 5 | Testing | _e.g. suggested edge cases such as regex input in search_ | _Ran each test and checked it fails when the code is broken_ | |
