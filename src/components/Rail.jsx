import { useRef } from 'react';
import AnimeCard from './AnimeCard.jsx';

/** Horizontal scrolling rail with arrow buttons (reference-site pattern). */
export function Rail({ title, children, ranked = false }) {
  const scroller = useRef(null);
  const scrollBy = (dir) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };
  return (
    <section className="rail-section">
      <div className="rail-head">
        <h2>{title}</h2>
        <div className="rail-arrows">
          <button type="button" className="icon-btn" aria-label={`Scroll ${title} left`} onClick={() => scrollBy(-1)}>‹</button>
          <button type="button" className="icon-btn" aria-label={`Scroll ${title} right`} onClick={() => scrollBy(1)}>›</button>
        </div>
      </div>
      <div className="rail" ref={scroller}>
        {children}
      </div>
    </section>
  );
}

export function MediaRail({ title, items, ranked = false }) {
  if (!items?.length) return null;
  return (
    <Rail title={title}>
      {items.map((m, i) => (
        <AnimeCard key={m.id} media={m} rank={ranked ? i + 1 : undefined} />
      ))}
    </Rail>
  );
}
