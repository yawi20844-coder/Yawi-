import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { titleOf, scoreOf, stripHtml } from '../lib/format.js';
import { isBookmarked, toggleBookmark, getHistory } from '../lib/store.js';
import { StatusPill } from './AnimeCard.jsx';

/**
 * Featured hero slider (reference: banner backdrops rotating through the
 * trending list). Auto-advances, pauses on hover/focus, arrows + dots +
 * thumbnail strip. "Watch Now" resumes the last watched episode.
 */
export default function Hero({ items }) {
  const slides = useMemo(
    () => (items || []).filter((m) => m.bannerImage).slice(0, 5),
    [items],
  );
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cycle, setCycle] = useState(0); // restart progress bar on manual nav
  const timer = useRef(null);
  const navigate = useNavigate();

  const go = useCallback((next) => {
    setIndex((i) => (slides.length ? ((next % slides.length) + slides.length) % slides.length : 0));
    setCycle((c) => c + 1);
  }, [slides.length]);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    timer.current = setTimeout(() => go(index + 1), 7000);
    return () => clearTimeout(timer.current);
  }, [index, paused, slides.length, go, cycle]);

  const [booked, setBooked] = useState(false);
  useEffect(() => {
    if (slides[index]) setBooked(isBookmarked(slides[index].id));
  }, [index, slides]);

  if (!slides.length) return null;
  const m = slides[index];
  const score = scoreOf(m);
  const synopsis = m.description ? stripHtml(m.description) : '';

  const watchTarget = () => {
    const last = getHistory().find((h) => h.id === m.id);
    return last ? `/watch/${m.id}/${last.ep}` : `/watch/${m.id}`;
  };

  return (
    <section
      className="hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured anime"
    >
      {slides.map((s, i) => (
        <div key={s.id} className={`hero-bg ${i === index ? 'show' : ''}`} aria-hidden={i !== index}>
          <img src={s.bannerImage} alt="" />
        </div>
      ))}
      <div className="hero-shade" />

      <div className="hero-content" key={`${m.id}-${cycle}`}>
        <div className="hero-badges">
          {score && <span className="hero-score">★ {score}</span>}
          <StatusPill status={m.status} />
          {m.format && <span className="pill pill-ghost">{m.format.replace('_', ' ')}</span>}
          {m.seasonYear && <span className="pill pill-ghost">{m.seasonYear}</span>}
          {m.nextAiringEpisode?.episode && <span className="pill pill-ghost">Ep {m.nextAiringEpisode.episode} next</span>}
        </div>
        <h1>{titleOf(m)}</h1>
        {m.genres?.length > 0 && <p className="hero-genres">{m.genres.slice(0, 4).join('  ·  ')}</p>}
        {synopsis && <p className="hero-synopsis">{synopsis}</p>}
        <div className="hero-actions">
          <button type="button" className="btn btn-primary btn-lg" onClick={() => navigate(watchTarget())}>
            ▶ Watch Now
          </button>
          <Link to={`/anime/${m.id}`} className="btn btn-ghost btn-lg">Details</Link>
          <button
            type="button"
            className={`btn btn-icon-lg ${booked ? 'active' : ''}`}
            aria-label={booked ? 'Remove from library' : 'Add to library'}
            title={booked ? 'In your library — click to remove' : 'Add to My Library'}
            onClick={() => setBooked(toggleBookmark({
              id: m.id, title: titleOf(m), cover: m.coverImage?.large || m.coverImage?.medium,
              format: m.format, status: m.status, episodes: m.episodes, averageScore: m.averageScore,
              seasonYear: m.seasonYear, genres: m.genres,
            }))}
          >
            {booked ? '✓' : '+'}
          </button>
        </div>
      </div>

      {slides.length > 1 && (
        <>
          <button type="button" className="hero-arrow hero-prev" aria-label="Previous featured" onClick={() => go(index - 1)}>‹</button>
          <button type="button" className="hero-arrow hero-next" aria-label="Next featured" onClick={() => go(index + 1)}>›</button>
          <div className="hero-dots" role="tablist" aria-label="Featured slides">
            {slides.map((s, i) => (
              <button
                key={s.id} type="button" role="tab" aria-selected={i === index}
                aria-label={`Show ${titleOf(s)}`}
                className={`hero-dot ${i === index ? 'active' : ''}`}
                onClick={() => go(i)}
              >
                {i === index && !paused && <span className="hero-dot-fill" key={cycle} />}
              </button>
            ))}
          </div>
          <div className="hero-thumbs">
            {slides.map((s, i) => (
              <button key={s.id} type="button" className={i === index ? 'active' : ''} onClick={() => go(i)} aria-label={titleOf(s)}>
                <img src={s.coverImage?.medium || s.coverImage?.large} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
