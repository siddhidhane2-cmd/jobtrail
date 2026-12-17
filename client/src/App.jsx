import { useCallback, useEffect, useState } from 'react';
import { api, STATUSES } from './api/client';
import Pipeline from './components/Pipeline';
import ApplicationList from './components/ApplicationList';
import ApplicationForm from './components/ApplicationForm';

const PAGE_SIZE = 10;

export default function App() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null | {} (new) | application

  // debounce the search box
  useEffect(() => {
    const t = setTimeout(() => { setQuery(search); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: PAGE_SIZE, sort };
      if (status) params.status = status;
      if (query) params.search = query;
      const [list, s] = await Promise.all([api.list(params), api.stats()]);
      setItems(list.items);
      setPages(list.pages);
      setStats(s);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, status, query, sort]);

  useEffect(() => { load(); }, [load]);

  const save = async (payload) => {
    if (editing?._id) await api.update(editing._id, payload);
    else await api.create(payload);
    setEditing(null);
    await load();
  };

  const changeStatus = async (app, next) => {
    try { await api.update(app._id, { status: next }); await load(); } catch (err) { setError(err.message); }
  };

  const remove = async (app) => {
    if (!window.confirm(`Delete ${app.role} at ${app.company}? This cannot be undone.`)) return;
    try {
      await api.remove(app._id);
      if (items.length === 1 && page > 1) setPage(page - 1); else await load();
    } catch (err) { setError(err.message); }
  };

  const hasFilters = Boolean(status || query);
  const clear = () => { setStatus(''); setSearch(''); setQuery(''); setPage(1); };

  return (
    <main className="shell">
      <header className="top">
        <div>
          <h1>JobTrail</h1>
          <p className="tagline">Every application, one clear pipeline.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>Add application</button>
      </header>

      <Pipeline stats={stats} active={status} onSelect={(s) => { setStatus(s); setPage(1); }} />

      <div className="toolbar">
        <input type="search" placeholder="Search company or role" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Sort" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="company">Company A–Z</option>
          <option value="salary_desc">Salary: high to low</option>
        </select>
        {hasFilters && <button type="button" className="btn btn-quiet" onClick={clear}>Clear filters</button>}
      </div>

      {error && (
        <p className="banner banner-error" role="alert">
          {error} <button type="button" className="link" onClick={load}>Try again</button>
        </p>
      )}

      <div aria-busy={loading}>
        {loading && items.length === 0 ? <p className="empty">Loading…</p> : (
          <ApplicationList items={items} hasFilters={hasFilters} onStatus={changeStatus} onEdit={setEditing} onDelete={remove} />
        )}
      </div>

      {pages > 1 && (
        <nav className="pager" aria-label="Pagination">
          <button type="button" className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button type="button" className="btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      )}

      {editing && <ApplicationForm initial={editing._id ? editing : null} onSave={save} onClose={() => setEditing(null)} />}
    </main>
  );
}
