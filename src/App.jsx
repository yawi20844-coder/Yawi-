import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { useEffect, lazy, Suspense } from 'react';
import Header from './components/Header.jsx';
import Home from './pages/Home.jsx';
import Browse from './pages/Browse.jsx';
import Search from './pages/Search.jsx';
import Schedule from './pages/Schedule.jsx';
import Detail from './pages/Detail.jsx';
import Library from './pages/Library.jsx';
import NotFound from './pages/NotFound.jsx';
import { Spinner } from './components/States.jsx';

// The watch page pulls in hls.js (~300 kB) — load it only when needed.
const Watch = lazy(() => import('./pages/Watch.jsx'));

function ScrollManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Watch/Detail handle their own scrolling for episode changes;
    // everything else resets to top on navigation.
    if (!pathname.startsWith('/watch/')) window.scrollTo({ top: 0 });
  }, [pathname]);
  // Press "/" anywhere (outside inputs) to jump to the header search.
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag || '')) {
        e.preventDefault();
        document.getElementById('site-search')?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return null;
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <div className="logo logo-footer">
            <span className="logo-mark" aria-hidden="true"><svg viewBox="0 0 32 32" width="18" height="18"><path d="M12 9l11 7-11 7z" fill="#fff" /></svg></span>
            <span className="logo-text">YAWI<b>TV</b></span>
          </div>
          <p className="footer-note">
            Catalogue data, covers, scores and schedules are live from the
            <a href="https://anilist.co" target="_blank" rel="noreferrer"> AniList API</a>.
            Trailers play from YouTube. Episode streams resolve through a
            Consumet-compatible API you can self-host (see README) with official
            AniList service links as fallback — no fake players, no invented anime.
          </p>
        </div>
        <nav aria-label="Footer">
          <h3>Browse</h3>
          <Link to="/">Home</Link>
          <Link to="/browse">Trending &amp; Popular</Link>
          <Link to="/schedule">Airing Schedule</Link>
          <Link to="/library">My Library</Link>
        </nav>
        <nav aria-label="Categories">
          <h3>Genres</h3>
          <Link to="/browse?genre=Action">Action</Link>
          <Link to="/browse?genre=Romance">Romance</Link>
          <Link to="/browse?genre=Comedy">Comedy</Link>
          <Link to="/browse?genre=Fantasy">Fantasy</Link>
          <Link to="/browse?genre=Sci-Fi">Sci-Fi</Link>
        </nav>
        <div>
          <h3>Data</h3>
          <a href="https://anilist.co" target="_blank" rel="noreferrer">AniList ↗</a>
          <a href="https://docs.anilist.co" target="_blank" rel="noreferrer">AniList API docs ↗</a>
          <a href="https://jikan.moe" target="_blank" rel="noreferrer">Jikan (episode titles) ↗</a>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} YawiTV — built on live AniList data.</span>
        <span>Bookmark this page (Ctrl/⌘ + D).</span>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <>
      <ScrollManager />
      <Header />
      <Suspense fallback={<Spinner label="Loading player…" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/search" element={<Search />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/anime/:id" element={<Detail />} />
          <Route path="/watch/:id" element={<Watch />} />
          <Route path="/watch/:id/:ep" element={<Watch />} />
          <Route path="/library" element={<Library />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Footer />
    </>
  );
}
