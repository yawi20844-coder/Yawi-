import { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Spinner, ErrorBox } from '../components/States.jsx';
import AnimeCard, { StatusPill } from '../components/AnimeCard.jsx';
import { MediaRail } from '../components/Rail.jsx';
import { fetchDetail } from '../lib/anilist.js';
import {
  titleOf, scoreOf, yearOf, epCountOf, formatLabel, statusLabel,
  stripHtml, cap, formatRelTime, formatRuntime,
} from '../lib/format.js';
import { isBookmarked, toggleBookmark, getHistory, watchedSet, getProgressMap } from '../lib/store.js';

const EPISODES_PER_RANGE = 120;

function TrailerModal({ trailer, title, onClose }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOpen(true), 30);
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);
  if (!open) return null;
  const isYouTube = (trailer.site || '').toLowerCase() === 'youtube';
  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={`${title} trailer`}>
      <div className="modal-box trailer-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <b>{title} — Trailer</b>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close trailer">×</button>
        </div>
        {isYouTube && trailer.id ? (
          <div className="video-embed">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${trailer.id}?autoplay=1&rel=0`}
              title={`${title} trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <p className="modal-note">Trailer host: {trailer.site || 'unknown'} — <a href={trailer.thumbnail || '#'} target="_blank" rel="noreferrer">open externally</a></p>
        )}
      </div>
    </div>
  );
}

export default function Detail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [media, setMedia] = useState(null);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [showTrailer, setShowTrailer] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [epRange, setEpRange] = useState(0);
  const [epSearch, setEpSearch] = useState('');
  const [bookmarked, setBookmarked] = useState(() => isBookmarked(id));
  const [copied, setCopied] = useState(false);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [id]);

  useEffect(() => {
    let cancelled = false;
    setMedia(null); setError(null); setExpanded(false); setEpRange(0); setEpSearch('');
    setBookmarked(isBookmarked(id));
    (async () => {
      try {
        const m = await fetchDetail(id);
        if (!cancelled) setMedia(m);
      } catch (e) { if (!cancelled) setError(e.message); }
    })();
    return () => { cancelled = true; };
  }, [id, reloadKey]);

  // Derived episode data (real counts from AniList).
  const totalEps = media ? (epCountOf(media) || 0) : 0;
  const nextEp = media?.nextAiringEpisode?.episode || null;
  const watched = useMemo(() => (media ? watchedSet(media.id) : new Set()), [media]);
  const progress = useMemo(() => (media ? getProgressMap() : {}), [media]);

  // Real episode titles from AniList's streamingEpisodes when available.
  const streamTitleByEp = useMemo(() => {
    const map = new Map();
    for (const s of media?.streamingEpisodes || []) {
      if (s.episode && s.title) map.set(s.episode, s.title);
    }
    return map;
  }, [media]);

  const ranges = useMemo(() => {
    const out = [];
    for (let start = 1; start <= totalEps; start += EPISODES_PER_RANGE) {
      out.push([start, Math.min(start + EPISODES_PER_RANGE - 1, totalEps)]);
    }
    return out;
  }, [totalEps]);

  if (!media && !error) return <Spinner label="Loading anime details from AniList…" />;
  if (error) return <ErrorBox message={error} onRetry={() => { setError(null); setReloadKey((k) => k + 1); }} />;
  if (!media) return null;

  const score = scoreOf(media);
  const synopsis = stripHtml(media.description || '');
  const lastWatched = getHistory().find((h) => h.id === media.id);
  const resumeTarget = lastWatched ? `/watch/${media.id}/${lastWatched.ep}` : `/watch/${media.id}`;
  const resumeLabel = lastWatched
    ? (lastWatched.done ? '▶ Watch Again' : `▶ Resume · Ep ${lastWatched.ep}`)
    : '▶ Watch Now';

  const studios = (media.studios?.edges || []).filter((e) => e.isMain).map((e) => e.node.name);
  const allStudios = (media.studios?.edges || []).map((e) => e.node.name);
  const charEdges = media.characters?.edges || [];
  const recommendations = (media.recommendations?.edges || [])
    .map((e) => e.node?.mediaRecommendation)
    .filter(Boolean);
  const relationEdges = media.relations?.edges || [];

  const jumpToEpisode = () => {
    const n = Number(epSearch);
    if (!n || n < 1 || n > totalEps) return;
    const r = Math.floor((n - 1) / EPISODES_PER_RANGE);
    setEpRange(r);
    navigate(`/watch/${media.id}/${n}`);
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: titleOf(media), url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch { /* user cancelled share sheet */ }
  };

  const infoRows = [
    ['Format', formatLabel(media.format)],
    ['Season', media.season && media.seasonYear ? `${cap(media.season)} ${media.seasonYear}` : null],
    ['Episodes', totalEps ? `${totalEps} episodes${nextEp ? ` · next is Ep ${nextEp}` : ''}` : null],
    ['Duration', media.duration ? `${formatRuntime(media.duration)} / ep` : null],
    ['Status', statusLabel(media.status)],
    ['Mean Score', media.meanScore ? `${(media.meanScore / 10).toFixed(1)} / 10` : null],
    ['Popularity', media.popularity ? media.popularity.toLocaleString() : null],
    ['Source', media.source ? cap(media.source.replace(/_/g, ' ')) : null],
    ['Studios', (studios.length ? studios : allStudios).join(', ') || null],
    ['Native Title', media.title?.native || null],
    ['Romaji', media.title?.romaji || null],
    ['Synonyms', media.title?.synonyms?.length ? media.title.synonyms.slice(0, 4).join(', ') : null],
    ['Premiered', media.startDate?.year ? new Date(media.startDate.year, (media.startDate.month || 1) - 1, media.startDate.day || 1).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }) : null],
  ].filter(([, v]) => v);

  return (
    <main className="page page-detail">
      {media.bannerImage && (
        <div className="detail-banner" aria-hidden="true">
          <img src={media.bannerImage} alt="" />
        </div>
      )}
      <div className="container detail-wrap">
        <div className="detail-top">
          <img className="detail-cover" src={media.coverImage?.large || media.coverImage?.medium} alt={titleOf(media)} />
          <div className="detail-intro">
            <div className="detail-badges">
              {score && <span className="hero-score">★ {score}</span>}
              <StatusPill status={media.status} />
              <span className="pill pill-ghost">{formatLabel(media.format)}</span>
              {yearOf(media) && <span className="pill pill-ghost">{yearOf(media)}</span>}
              {totalEps > 0 && <span className="pill pill-ghost">{totalEps} eps</span>}
              {media.nextAiringEpisode && (
                <span className="pill pill-ghost">
                  Ep {media.nextAiringEpisode.episode} {formatRelTime(media.nextAiringEpisode.airingAt)}
                </span>
              )}
            </div>
            <h1>{titleOf(media)}</h1>
            {media.genres?.length > 0 && (
              <p className="detail-genres">
                {media.genres.map((g) => (
                  <Link key={g} to={`/browse?genre=${encodeURIComponent(g)}`} className="chip chip-link">{g}</Link>
                ))}
              </p>
            )}
            <p className={`detail-synopsis ${expanded ? 'open' : ''}`}>
              {synopsis || 'No synopsis on AniList for this title yet.'}
            </p>
            {synopsis.length > 220 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setExpanded((v) => !v)}>
                {expanded ? 'Show less' : 'Read more'}
              </button>
            )}
            <div className="detail-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={() => navigate(resumeTarget)}>{resumeLabel}</button>
              {media.trailer?.id && (
                <button type="button" className="btn btn-ghost btn-lg" onClick={() => setShowTrailer(true)}>▶ Trailer</button>
              )}
              <button
                type="button"
                className={`btn btn-ghost btn-lg ${bookmarked ? 'is-on' : ''}`}
                aria-pressed={bookmarked}
                onClick={() => {
                  const added = toggleBookmark({
                    id: media.id, title: titleOf(media),
                    cover: media.coverImage?.large || media.coverImage?.medium,
                    format: media.format, status: media.status, episodes: media.episodes,
                    averageScore: media.averageScore, seasonYear: media.seasonYear, genres: media.genres,
                    description: media.description,
                  });
                  setBookmarked(added);
                }}
              >
                {bookmarked ? '✓ In Library' : '+ My Library'}
              </button>
              <button type="button" className="btn btn-ghost btn-lg" onClick={share}>{copied ? '✓ Link copied' : 'Share'}</button>
              <a className="btn btn-ghost btn-lg" href={`https://anilist.co/anime/${media.id}`} target="_blank" rel="noreferrer" title="Open on AniList">AniList ↗</a>
            </div>
          </div>
        </div>

        <div className="detail-grid">
          <aside className="detail-aside panel">
            <h2>Information</h2>
            <dl className="info-list">
              {infoRows.map(([k, v]) => (
                <div key={k} className="info-row">
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {media.tags?.length > 0 && (
              <>
                <h3 className="aside-sub">Tags</h3>
                <div className="tag-cloud">
                  {media.tags.slice(0, 18).map((t) => <span key={t.name} className="tag-chip">{t.name}</span>)}
                </div>
              </>
            )}
          </aside>

          <div className="detail-main">
            {totalEps > 0 && (
              <section className="panel" aria-label="Episodes">
                <div className="panel-head">
                  <h2>Episodes</h2>
                  <span className="panel-sub">{totalEps} episodes{nextEp ? ` · Ep ${nextEp} airs ${formatRelTime(media.nextAiringEpisode.airingAt)}` : ''}</span>
                </div>
                <form className="ep-jump" onSubmit={(e) => { e.preventDefault(); jumpToEpisode(); }}>
                  <input
                    inputMode="numeric" value={epSearch}
                    onChange={(e) => setEpSearch(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder={`Episode number (1–${totalEps})`} aria-label="Jump to episode number"
                  />
                  <button type="submit" className="btn btn-primary btn-sm">Go</button>
                </form>
                {ranges.length > 1 && (
                  <div className="range-tabs" role="tablist" aria-label="Episode ranges">
                    {ranges.map(([a, b], i) => (
                      <button
                        key={a} type="button" role="tab" aria-selected={epRange === i}
                        className={epRange === i ? 'active' : ''}
                        onClick={() => setEpRange(i)}
                      >{a}–{b}</button>
                    ))}
                  </div>
                )}
                <div className="ep-grid">
                  {ranges[epRange] && Array.from({ length: ranges[epRange][1] - ranges[epRange][0] + 1 }, (_, i) => ranges[epRange][0] + i).map((n) => {
                    const isNext = nextEp === n;
                    const isWatched = watched.has(n);
                    const p = progress[`${media.id}:${n}`];
                    const pct = p ? Math.round((p.time / p.duration) * 100) : 0;
                    const epTitle = streamTitleByEp.get(n);
                    return (
                      <Link
                        key={n}
                        to={`/watch/${media.id}/${n}`}
                        className={`ep-btn ${isWatched ? 'watched' : ''} ${lastWatched?.ep === n && !lastWatched.done ? 'resume' : ''}`}
                        title={epTitle ? `Episode ${n}: ${epTitle}` : `Episode ${n}${isNext ? ' (next to air)' : ''}`}
                        aria-label={epTitle ? `Watch episode ${n}: ${epTitle}` : `Watch episode ${n}`}
                      >
                        {n}
                        {isWatched && <span className="ep-tick" aria-hidden="true">✓</span>}
                        {pct > 0 && !isWatched && <span className="ep-bar" style={{ width: `${pct}%` }} />}
                      </Link>
                    );
                  })}
                </div>
                {media.streamingEpisodes?.length > 0 && (
                  <p className="panel-note">Episode titles shown from AniList's official streaming listings where available.</p>
                )}
              </section>
            )}

            {charEdges.length > 0 && (
              <section className="panel" aria-label="Characters">
                <div className="panel-head"><h2>Characters</h2></div>
                <div className="char-grid">
                  {charEdges.map(({ node, role, voiceActors }) => {
                    const va = (voiceActors || [])[0];
                    return (
                      <div key={node.id} className="char-card">
                        <img src={node.image?.medium} alt={node.name?.userPreferred || node.name?.full} loading="lazy" />
                        <div className="char-meta">
                          <b title={node.name?.full}>{node.name?.userPreferred || node.name?.full}</b>
                          <small className={role === 'MAIN' ? 'role-main' : ''}>{cap(role?.replace('_', ' ').toLowerCase() || '')}</small>
                          {va && (
                            <span className="char-va">
                              <img src={va.image?.medium} alt="" loading="lazy" />
                              <small>{va.name?.userPreferred || va.name?.full}</small>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </div>

        {relationEdges.length > 0 && (
          <section className="rail-section" aria-label="Related anime">
            <div className="rail-head"><h2>Related</h2><span className="rail-sub">{relationEdges.length} titles</span></div>
            <div className="rail">
              {relationEdges.filter((e) => e.node?.id).map((e) => (
                <div key={`${e.node.id}-${e.relationType}`} className="rel-wrap">
                  <span className="rel-label">{(e.relationType || '').replace(/_/g, ' ').toLowerCase()}</span>
                  <AnimeCard media={e.node} />
                </div>
              ))}
            </div>
          </section>
        )}

        <MediaRail title="Recommendations" items={recommendations} />
      </div>

      {showTrailer && media.trailer && (
        <TrailerModal trailer={media.trailer} title={titleOf(media)} onClose={() => setShowTrailer(false)} />
      )}
    </main>
  );
}
