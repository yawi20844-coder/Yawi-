import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { titleOf, scoreOf, yearOf, epCountOf, formatLabel, statusLabel, stripHtml } from '../lib/format.js';

export function StatusPill({ status }) {
  if (!status) return null;
  const label = statusLabel(status);
  const cls = status === 'RELEASING' ? 'airing' : status === 'FINISHED' ? 'done' : 'soon';
  return <span className={`pill pill-${cls}`}>{label}</span>;
}

/**
 * Poster card: cover, score badge, status, title, "FORMAT · N eps · YEAR".
 * On wide pointers, hovering shows a preview panel (real synopsis + genres
 * + quick actions) positioned with JS so it is never clipped by the
 * horizontal rails' scroll containers.
 */
export default function AnimeCard({ media, rank }) {
  const [preview, setPreview] = useState(null); // {left, top, placement}
  const timer = useRef(null);
  const wrapRef = useRef(null);

  if (!media) return null;

  const showPreview = () => {
    if (!window.matchMedia('(hover: hover) and (min-width: 901px)').matches) return;
    timer.current = setTimeout(() => {
      const el = wrapRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const width = 330;
      const left = Math.max(8, Math.min(r.left + r.width / 2 - width / 2, window.innerWidth - width - 8));
      const below = r.bottom + 8 + 300 < window.innerHeight;
      setPreview({ left, width, top: below ? r.bottom + 10 : undefined, bottom: below ? undefined : window.innerHeight - r.top + 10 });
    }, 380);
  };
  const hidePreview = () => {
    clearTimeout(timer.current);
    setPreview(null);
  };

  const score = scoreOf(media);
  const eps = epCountOf(media);
  const meta = [formatLabel(media.format), eps ? `${eps} eps` : null, yearOf(media)].filter(Boolean).join(' · ');
  const synopsis = media.description ? stripHtml(media.description) : '';

  return (
    <div
      className="card-wrap"
      ref={wrapRef}
      onMouseEnter={showPreview}
      onMouseLeave={hidePreview}
    >
      <Link to={`/anime/${media.id}`} className="anime-card" aria-label={titleOf(media)}>
        <span className="card-cover">
          <img src={media.coverImage?.large || media.coverImage?.medium} alt={titleOf(media)} loading="lazy" />
          {rank != null && <span className="card-rank">#{rank}</span>}
          {score && <span className="card-score">★ {score}</span>}
          <span className="card-hover-play" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="34" height="34"><circle cx="12" cy="12" r="11" fill="rgba(0,0,0,.55)" /><path d="M10 8l6 4-6 4z" fill="#fff" /></svg>
          </span>
        </span>
        <span className="card-body">
          <span className="card-title">{titleOf(media)}</span>
          <span className="card-meta">{meta}</span>
          <StatusPill status={media.status} />
        </span>
      </Link>

      {preview && (
        <div
          className="card-preview"
          style={{ left: preview.left, width: preview.width, top: preview.top, bottom: preview.bottom }}
          aria-hidden="true"
        >
          <div className="cp-head">
            <img src={media.coverImage?.medium || media.coverImage?.large} alt="" loading="lazy" />
            <div>
              <b>{titleOf(media)}</b>
              <small>{meta}{score && <> · ★ {score}</>}</small>
              {media.genres?.length > 0 && <small className="cp-genres">{media.genres.slice(0, 3).join(' · ')}</small>}
            </div>
          </div>
          {synopsis && <p className="cp-synopsis">{synopsis}</p>}
          <div className="cp-actions">
            <Link to={`/watch/${media.id}`} className="btn btn-primary btn-sm">▶ Watch</Link>
            <Link to={`/anime/${media.id}`} className="btn btn-ghost btn-sm">Details</Link>
          </div>
        </div>
      )}
    </div>
  );
}
