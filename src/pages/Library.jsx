import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyBox } from '../components/States.jsx';
import AnimeCard from '../components/AnimeCard.jsx';
import { useBookmarks, useHistory, removeBookmark, clearHistory } from '../lib/store.js';

/**
 * My Library — 100% local (localStorage): bookmarked anime + watch
 * history with real resume positions. No account, nothing fake-synced.
 */
export default function Library() {
  const bookmarks = useBookmarks();
  const history = useHistory();
  const [tab, setTab] = useState('continue');

  return (
    <main className="page">
      <div className="container">
        <header className="page-head">
          <h1>My Library</h1>
          <p>Your bookmarks and watch progress, saved in this browser.</p>
        </header>

        <div className="day-tabs library-tabs" role="tablist" aria-label="Library sections">
          <button type="button" role="tab" aria-selected={tab === 'continue'} className={`day-tab ${tab === 'continue' ? 'active' : ''}`} onClick={() => setTab('continue')}>
            <b>Continue Watching</b><span className="day-count">{history.filter((h) => !h.done).length}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'bookmarks'} className={`day-tab ${tab === 'bookmarks' ? 'active' : ''}`} onClick={() => setTab('bookmarks')}>
            <b>Bookmarks</b><span className="day-count">{bookmarks.length}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'watched'} className={`day-tab ${tab === 'watched' ? 'active' : ''}`} onClick={() => setTab('watched')}>
            <b>Watched</b><span className="day-count">{history.filter((h) => h.done).length}</span>
          </button>
        </div>

        {tab === 'continue' && (
          history.filter((h) => !h.done).length === 0 ? (
            <EmptyBox title="Nothing to continue yet" text="Press play on any episode and it will show up here with your exact resume position." action={<Link to="/browse" className="btn btn-primary">Browse anime</Link>} />
          ) : (
            <>
              <ul className="history-list">
                {history.filter((h) => !h.done).map((h) => (
                  <li key={`${h.id}:${h.ep}`} className="history-row">
                    <Link to={`/watch/${h.id}/${h.ep}`} className="schedule-cover">
                      <img src={h.cover} alt="" loading="lazy" />
                    </Link>
                    <div className="schedule-info">
                      <Link to={`/watch/${h.id}/${h.ep}`} className="schedule-title">{h.title} — Episode {h.ep}</Link>
                      <small>{Math.round((h.pct || 0) * 100)}% watched · {new Date(h.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small>
                      <span className="history-bar"><span style={{ width: `${Math.round((h.pct || 0) * 100)}%` }} /></span>
                    </div>
                    <Link to={`/anime/${h.id}`} className="btn btn-ghost btn-sm">Details</Link>
                  </li>
                ))}
              </ul>
              <button
                type="button" className="btn btn-ghost btn-sm danger-zone"
                onClick={() => { if (window.confirm('Clear all watch history and resume positions? Bookmarks are kept.')) clearHistory(); }}
              >Clear history</button>
            </>
          )
        )}

        {tab === 'bookmarks' && (
          bookmarks.length === 0 ? (
            <EmptyBox title="No bookmarks yet" text="Tap “+ My Library” on any anime page to save it here." action={<Link to="/browse" className="btn btn-primary">Find anime</Link>} />
          ) : (
            <div className="grid-cards">
              {bookmarks.map((b) => (
                <div key={b.id} className="library-card">
                  <AnimeCard media={{
                    id: b.id, title: { english: b.title, userPreferred: b.title },
                    coverImage: { large: b.cover, medium: b.cover },
                    format: b.format, status: b.status, episodes: b.episodes,
                    averageScore: b.averageScore, seasonYear: b.seasonYear,
                    genres: b.genres, description: b.description,
                  }} />
                  <button
                    type="button" className="btn btn-ghost btn-sm library-remove"
                    onClick={() => removeBookmark(b.id)}
                    aria-label={`Remove ${b.title} from library`}
                  >Remove</button>
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'watched' && (
          history.filter((h) => h.done).length === 0 ? (
            <EmptyBox title="No finished episodes yet" text="Episodes you watch to 95%+ get checked off here (and ticked ✓ on the anime page)." />
          ) : (
            <ul className="history-list">
              {history.filter((h) => h.done).map((h) => (
                <li key={`${h.id}:${h.ep}`} className="history-row">
                  <Link to={`/watch/${h.id}/${h.ep}`} className="schedule-cover">
                    <img src={h.cover} alt="" loading="lazy" />
                  </Link>
                  <div className="schedule-info">
                    <Link to={`/watch/${h.id}/${h.ep}`} className="schedule-title">{h.title} — Episode {h.ep}</Link>
                    <small><span className="pill pill-done">Watched ✓</span> {new Date(h.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small>
                  </div>
                  <Link to={`/anime/${h.id}`} className="btn btn-ghost btn-sm">Details</Link>
                </li>
              ))}
            </ul>
          )
        )}
      </div>
    </main>
  );
}
