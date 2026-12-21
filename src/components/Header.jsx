import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { fetchSuggest } from '../lib/anilist.js';
import { titleOf, scoreOf, yearOf, formatLabel } from '../lib/format.js';
import { useBookmarks, useHistory } from '../lib/store.js';

function Logo() {
  return (
    <Link to="/" className="logo" aria-label="YawiTV home">
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="20" height="20"><path d="M12 9l11 7-11 7z" fill="#fff" /></svg>
      </span>
      <span className="logo-text">YAWI<b>TV</b></span>
    </Link>
  );
}

export default function Header() {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const bookmarks = useBookmarks();
  const history = useHistory();
  const libraryCount = bookmarks.length + history.length;

  // Close suggestions on route change / outside click / Escape.
  useEffect(() => { setOpen(false); setMenuOpen(false); setMobileSearch(false); }, [location.pathname]);
  useEffect(() => {
    const onClick = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Live suggestions — debounced real AniList search as you type.
  useEffect(() => {
    if (!query.trim()) { setSuggestions([]); setOpen(false); return; }
    const t = setTimeout(async () => {
      try {
        const results = await fetchSuggest(query);
        setSuggestions(results);
        setActiveIdx(-1);
        setOpen(true);
      } catch { /* suggestions are best-effort */ }
    }, 220);
    return () => clearTimeout(t);
  }, [query]);

  const submit = (e) => {
    e.preventDefault();
    if (activeIdx >= 0 && suggestions[activeIdx]) {
      navigate(`/anime/${suggestions[activeIdx].id}`);
    } else if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIdx((i) => Math.max(i - 1, -1)); }
    else if (e.key === 'Escape') setOpen(false);
  };

  const searchBox = (id) => (
    <form className="search-form" onSubmit={submit} role="search">
      <svg className="search-icon" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      <input
        id={id}
        ref={id === 'site-search' ? inputRef : undefined}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => suggestions.length && setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Search anime…  ( / )"
        aria-label="Search anime"
        autoComplete="off"
      />
      {query && (
        <button type="button" className="search-clear" aria-label="Clear search" onClick={() => { setQuery(''); inputRef.current?.focus(); }}>×</button>
      )}
      {open && query.trim() && (
        <div className="suggest-pop" role="listbox">
          {suggestions.length === 0 ? (
            <div className="suggest-empty">No matches — press Enter to search AniList for “{query.trim()}”</div>
          ) : suggestions.map((m, i) => (
            <button
              key={m.id} type="button" role="option" aria-selected={i === activeIdx}
              className={`suggest-item ${i === activeIdx ? 'active' : ''}`}
              onMouseEnter={() => setActiveIdx(i)}
              onClick={() => { navigate(`/anime/${m.id}`); setOpen(false); }}
            >
              <img src={m.coverImage?.medium || m.coverImage?.large} alt="" loading="lazy" />
              <span className="suggest-meta">
                <b>{titleOf(m)}</b>
                <small>
                  {[formatLabel(m.format), yearOf(m) || m.startDate?.year, m.episodes ? `${m.episodes} eps` : null]
                    .filter(Boolean).join(' · ')}
                  {scoreOf(m) && <> · ★ {scoreOf(m)}</>}
                </small>
              </span>
            </button>
          ))}
        </div>
      )}
    </form>
  );

  const navLinks = (
    <>
      <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Home</NavLink>
      <NavLink to="/browse" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Browse</NavLink>
      <NavLink to="/schedule" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Schedule</NavLink>
      <NavLink to="/library" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
        My Library
        {libraryCount > 0 && <span className="nav-badge">{libraryCount}</span>}
      </NavLink>
    </>
  );

  return (
    <header className="site-header">
      <div className="header-inner">
        <button className="icon-btn burger" aria-label="Toggle menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
          <svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
        <Logo />
        <nav className="main-nav" aria-label="Primary">{navLinks}</nav>
        <div className="header-search" ref={wrapRef}>{searchBox('site-search')}</div>
        <button className="icon-btn search-toggle" aria-label="Toggle search" onClick={() => setMobileSearch((v) => !v)}>
          <svg viewBox="0 0 24 24" width="20" height="20"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
      </div>
      {mobileSearch && <div className="mobile-search">{searchBox('site-search-mobile')}</div>}
      {menuOpen && <nav className="mobile-nav" aria-label="Mobile">{navLinks}</nav>}
    </header>
  );
}
