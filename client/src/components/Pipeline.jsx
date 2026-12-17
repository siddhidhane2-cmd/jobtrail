import { STATUSES } from '../api/client';

// Segmented bar: one segment per status, width proportional to its count. Click to filter.
export default function Pipeline({ stats, active, onSelect }) {
  const total = stats?.total ?? 0;
  return (
    <section className="pipeline" aria-label="Application pipeline">
      <div className="pipeline-bar" role="group" aria-label="Filter by stage">
        {STATUSES.map((s) => {
          const count = stats?.byStatus[s] ?? 0;
          return (
            <button
              key={s}
              type="button"
              className={`seg seg-${s}${active === s ? ' is-active' : ''}`}
              style={{ flexGrow: Math.max(count, 0.4) }}
              aria-pressed={active === s}
              onClick={() => onSelect(active === s ? '' : s)}
            >
              <span className="seg-count">{count}</span>
              <span className="seg-label">{s}</span>
            </button>
          );
        })}
      </div>
      <p className="pipeline-note">
        {total === 0 ? 'No applications yet.' : `${total} tracked. Select a stage to filter the list.`}
      </p>
    </section>
  );
}
