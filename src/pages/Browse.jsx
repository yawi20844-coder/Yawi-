import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import AnimeCard from '../components/AnimeCard.jsx';
import { CardSkeletons, ErrorBox, EmptyBox } from '../components/States.jsx';
import { fetchBrowse, fetchGenres } from '../lib/anilist.js';

const SORT_OPTIONS = [
  ['popular', 'Most Popular'],
  ['trending', 'Trending'],
  ['rating', 'Top Rated'],
  ['newest', 'Newest First'],
  ['oldest', 'Oldest First'],
];
const FORMAT_OPTIONS = ['', 'TV', 'TV_SHORT', 'MOVIE', 'SPECIAL', 'OVA', 'ONA'];
const STATUS_OPTIONS = [
  ['', 'Any status'],
  ['RELEASING', 'Airing'],
  ['FINISHED', 'Finished'],
  ['NOT_YET_RELEASED', 'Coming soon'],
];
const SEASON_OPTIONS = ['', 'WINTER', 'SPRING', 'SUMMER', 'FALL'];
const formatText = (f) => (f === 'TV_SHORT' ? 'TV Short' : f);

function Pagination({ pageInfo, onPage }) {
  if (!pageInfo || pageInfo.lastPage <= 1) return null;
  const { currentPage, lastPage } = pageInfo;
  const pages = [];
  const push = (p) => { if (p >= 1 && p <= lastPage && !pages.includes(p)) pages.push(p); };
  push(1); push(currentPage - 1); push(currentPage); push(currentPage + 1); push(lastPage);
  pages.sort((a, b) => a - b);
  return (
    <nav className="pagination" aria-label="Browse pages">
      <button type="button" disabled={currentPage <= 1} onClick={() => onPage(currentPage - 1)}>‹ Prev</button>
      {pages.map((p, i) => (
        <span key={p} className="page-gap-wrap">
          {i > 0 && pages[i - 1] !== p - 1 && <span className="page-gap">…</span>}
          <button type="button" className={p === currentPage ? 'current' : ''} onClick={() => onPage(p)} aria-current={p === currentPage ? 'page' : undefined}>{p}</button>
        </span>
      ))}
      <button type="button" disabled={currentPage >= lastPage} onClick={() => onPage(currentPage + 1)}>Next ›</button>
      <span className="page-info">Page {currentPage} of {lastPage}</span>
    </nav>
  );
}

export default function Browse() {
  const [params, setParams] = useSearchParams();
  const [genres, setGenres] = useState([]);
  const [items, setItems] = useState(null);
  const [pageInfo, setPageInfo] = useState(null);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const filters = useMemo(() => ({
    sort: params.get('sort') || 'popular',
    genre: params.get('genre') || '',
    year: params.get('year') || '',
    format: params.get('format') || '',
    status: params.get('status') || '',
    season: params.get('season') || '',
    page: Number(params.get('page') || 1),
  }), [params]);

  useEffect(() => {
    let cancelled = false;
    fetchGenres().then((g) => { if (!cancelled) setGenres(g); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setItems(null); setError(null);
    (async () => {
      try {
        const res = await fetchBrowse({
          page: filters.page, sort: filters.sort,
          genre: filters.genre || undefined, year: filters.year || undefined,
          format: filters.format || undefined, status: filters.status || undefined,
          season: filters.season || undefined,
        });
        if (!cancelled) { setItems(res.media); setPageInfo(res.pageInfo); }
      } catch (e) { if (!cancelled) setError(e.message); }
    })();
    return () => { cancelled = true; };
  }, [filters, reloadKey]);

  const setFilter = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === '' || v == null) next.delete(k); else next.set(k, String(v));
    }
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };

  const years = useMemo(() => {
    const now = new Date().getFullYear();
    return Array.from({ length: now - 1969 }, (_, i) => now - i);
  }, []);

  const activeChips = [
    filters.genre && ['genre', filters.genre],
    filters.year && ['year', filters.year],
    filters.format && ['format', formatText(filters.format)],
    filters.status && ['status', STATUS_OPTIONS.find((s) => s[0] === filters.status)?.[1] || filters.status],
    filters.season && ['season', filters.season.charAt(0) + filters.season.slice(1).toLowerCase()],
  ].filter(Boolean);

  return (
    <main className="page">
      <div className="container">
        <header className="page-head">
          <h1>Browse</h1>
          <p>Explore anime — every result below is live from AniList.</p>
        </header>

        <div className="filter-bar" role="group" aria-label="Anime filters">
          <label>
            Sort
            <select value={filters.sort} onChange={(e) => setFilter({ sort: e.target.value === 'popular' ? '' : e.target.value })} aria-label="Sort by">
              {SORT_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label>
            Genre
            <select value={filters.genre} onChange={(e) => setFilter({ genre: e.target.value })} aria-label="Genre">
              <option value="">All genres</option>
              {genres.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </label>
          <label>
            Year
            <select value={filters.year} onChange={(e) => setFilter({ year: e.target.value })} aria-label="Year">
              <option value="">Any year</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
          <label>
            Format
            <select value={filters.format} onChange={(e) => setFilter({ format: e.target.value })} aria-label="Format">
              <option value="">Any format</option>
              {FORMAT_OPTIONS.filter(Boolean).map((f) => <option key={f} value={f}>{formatText(f)}</option>)}
            </select>
          </label>
          <label>
            Status
            <select value={filters.status} onChange={(e) => setFilter({ status: e.target.value })} aria-label="Status">
              {STATUS_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label>
            Season
            <select value={filters.season} onChange={(e) => setFilter({ season: e.target.value })} aria-label="Season">
              <option value="">Any season</option>
              {SEASON_OPTIONS.filter(Boolean).map((s) => (
                <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
              ))}
            </select>
          </label>
          {activeChips.length > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setParams({}, { replace: true })}>Clear all</button>
          )}
        </div>

        {activeChips.length > 0 && (
          <div className="chip-row" aria-label="Active filters">
            {activeChips.map(([key, label]) => (
              <button key={key} type="button" className="chip" onClick={() => setFilter({ [key]: '' })} title={`Remove ${label} filter`}>
                {label} ×
              </button>
            ))}
          </div>
        )}

        {error ? (
          <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
        ) : items === null ? (
          <CardSkeletons count={24} />
        ) : items.length === 0 ? (
          <EmptyBox title="No anime match those filters" text="Try a different genre, year or status." action={<Link to="/browse" className="btn btn-primary">Clear filters</Link>} />
        ) : (
          <>
            <div className="grid-cards">
              {items.map((m) => <AnimeCard key={m.id} media={m} />)}
            </div>
            <Pagination pageInfo={pageInfo} onPage={(p) => { setFilter({ page: p }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
          </>
        )}
      </div>
    </main>
  );
}
