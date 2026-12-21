export function Spinner({ label = 'Loading from AniList…' }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="state-box state-error" role="alert">
      <h2>Couldn't load this page</h2>
      <p>{message || 'The AniList API did not respond. Check your connection and try again.'}</p>
      {onRetry && <button type="button" className="btn btn-primary" onClick={onRetry}>↻ Retry</button>}
    </div>
  );
}

export function EmptyBox({ title, text, action }) {
  return (
    <div className="state-box">
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function CardSkeletons({ count = 12 }) {
  return (
    <div className="grid-cards" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-card">
          <div className="skeleton-cover" />
          <div className="skeleton-line w70" />
          <div className="skeleton-line w45" />
        </div>
      ))}
    </div>
  );
}
