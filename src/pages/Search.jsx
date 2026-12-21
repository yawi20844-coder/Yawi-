import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import AnimeCard from '../components/AnimeCard.jsx';
import { CardSkeletons, ErrorBox, EmptyBox } from '../components/States.jsx';
import { fetchSearch } from '../lib/anilist.js';

export default function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const page = Number(params.get('page') || 1);
  const [items, setItems] = useState(null);
  const [pageInfo, setPageInfo] = useState(null);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [draft, setDraft] = useState(q);

  useEffect(() => setDraft(q), [q]);

  useEffect(() => {
    if (!q.trim()) { setItems([]); setPageInfo(null); return; }
    let cancelled = false;
    setItems(null); setError(null);
    (async () => {
      try {
        const res = await fetchSearch(q.trim(), page);
        if (!cancelled) { setItems(res.media); setPageInfo(res.pageInfo); }
      } catch (e) { if (!cancelled) setError(e.message); }
    })();
    return () => { cancelled = true; };
  }, [q, page, reloadKey]);

  const goPage = (p) => {
    const next = new URLSearchParams(params);
    if (p <= 1) next.delete('page'); else next.set('page', String(p));
    setParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className="page">
      <div className="container">
        <header className="page-head">
          <h1>Search Results</h1>
          <p>{q.trim() ? <>Showing results for “<b>{q.trim()}</b>”{pageInfo ? ` — ${pageInfo.total.toLocaleString()} anime on AniList` : ''}</> : 'Type something in the box above to search AniList.'}</p>
        </header>

        <form
          className="search-page-form"
          role="search"
          onSubmit={(e) => { e.preventDefault(); const next = new URLSearchParams(); if (draft.trim()) next.set('q', draft.trim()); setParams(next); }}
        >
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search anime…" aria-label="Search anime" />
          <button type="submit" className="btn btn-primary">Search</button>
        </form>

        {!q.trim() ? (
          <EmptyBox title="Search thousands of anime" text="Try “Naruto”, “One Piece” or a genre like “Mecha”." />
        ) : error ? (
          <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
        ) : items === null ? (
          <CardSkeletons count={18} />
        ) : items.length === 0 ? (
          <EmptyBox title={`No results for “${q.trim()}”`} text="Check the spelling, or try the romaji / Japanese title." />
        ) : (
          <>
            <div className="grid-cards">
              {items.map((m) => <AnimeCard key={m.id} media={m} />)}
            </div>
            {pageInfo && pageInfo.lastPage > 1 && (
              <nav className="pagination" aria-label="Search pages">
                <button type="button" disabled={page <= 1} onClick={() => goPage(page - 1)}>‹ Prev</button>
                <span className="page-info">Page {pageInfo.currentPage} of {pageInfo.lastPage}</span>
                <button type="button" disabled={!pageInfo.hasNextPage} onClick={() => goPage(page + 1)}>Next ›</button>
                <span className="page-jump">
                  <Link to={`/search?q=${encodeURIComponent(q.trim())}&page=${pageInfo.lastPage}`}>Last page</Link>
                </span>
              </nav>
            )}
          </>
        )}
      </div>
    </main>
  );
}
