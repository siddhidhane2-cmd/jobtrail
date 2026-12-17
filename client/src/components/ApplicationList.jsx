import { STATUSES } from '../api/client';

const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export default function ApplicationList({ items, onStatus, onEdit, onDelete, hasFilters }) {
  if (items.length === 0) {
    return (
      <p className="empty">
        {hasFilters ? 'No applications match these filters. Clear them to see everything.' : 'Nothing here yet. Add your first application to start tracking.'}
      </p>
    );
  }
  return (
    <ul className="list">
      {items.map((a) => (
        <li key={a._id} className={`row row-${a.status}`}>
          <div className="row-main">
            <h3>{a.role}</h3>
            <p>
              {a.company}
              {a.location ? `, ${a.location}` : ''}
              {a.jobUrl && <> – <a href={a.jobUrl} target="_blank" rel="noreferrer noopener">job link</a></>}
            </p>
            {a.notes && <p className="row-notes">{a.notes}</p>}
          </div>
          <div className="row-meta">
            <span>{fmtDate(a.appliedDate)}</span>
            {a.salary != null && <span>{a.salary.toLocaleString()}</span>}
          </div>
          <select aria-label={`Stage for ${a.role} at ${a.company}`} value={a.status} onChange={(e) => onStatus(a, e.target.value)}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <div className="row-actions">
            <button type="button" className="btn btn-quiet" onClick={() => onEdit(a)}>Edit</button>
            <button type="button" className="btn btn-quiet btn-danger" onClick={() => onDelete(a)}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
