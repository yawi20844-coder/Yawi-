// Local library: bookmarks, watch progress and history.
// Everything here is real user state saved in the browser (localStorage) —
// no accounts, no fake "synced" claims.

import { useEffect, useState } from 'react';

const KEYS = {
  bookmarks: 'yawitv.bookmarks.v1',
  progress: 'yawitv.progress.v1', // { "id:ep": {time, duration, at} }
  history: 'yawitv.history.v1', // [{id, ep, title, cover, at, pct}]
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full/blocked */ }
  window.dispatchEvent(new CustomEvent('yawitv:storage'));
}

// --- tiny reactive hook so the header badge / library update live ---
export function useLocalList(key, fallback) {
  const [value, setValue] = useState(() => read(key, fallback));
  useEffect(() => {
    const refresh = () => setValue(read(key, fallback));
    const onStorage = (e) => { if (!e.key || e.key === key) refresh(); };
    window.addEventListener('yawitv:storage', refresh);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('yawitv:storage', refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, [key]);
  return value;
}

// ---------- Bookmarks ----------
export const useBookmarks = () => useLocalList(KEYS.bookmarks, []);
export const getBookmarks = () => read(KEYS.bookmarks, []);
export function isBookmarked(id) {
  return getBookmarks().some((b) => b.id === Number(id));
}
export function toggleBookmark(entry) {
  const list = getBookmarks().filter((b) => b.id !== entry.id);
  const added = !getBookmarks().some((b) => b.id === entry.id);
  if (added) list.unshift(entry);
  write(KEYS.bookmarks, list);
  return added;
}
export function removeBookmark(id) {
  write(KEYS.bookmarks, getBookmarks().filter((b) => b.id !== id));
}

// ---------- Progress / history ----------
export const useHistory = () => useLocalList(KEYS.history, []);
export const getHistory = () => read(KEYS.history, []);
export const getProgressMap = () => read(KEYS.progress, {});

export function getResume(id, ep) {
  return getProgressMap()[`${id}:${ep}`] || null;
}

/**
 * Record playback position. Marks an episode "watched" at >=95% and keeps
 * a Continue Watching entry (most recent first, de-duplicated).
 */
export function saveProgress({ id, ep, title, cover }, time, duration) {
  if (!time || !duration || duration < 1) return;
  const pct = time / duration;
  const map = getProgressMap();
  const key = `${id}:${ep}`;
  if (pct >= 0.95) delete map[key];
  else map[key] = { time, duration, at: Date.now() };
  write(KEYS.progress, map);

  let hist = getHistory().filter((h) => !(h.id === id && h.ep === ep));
  if (pct < 0.95) {
    hist.unshift({ id, ep, title, cover, at: Date.now(), pct });
  } else if (pct >= 0.95) {
    // Finished: keep a light history entry so "watched" ticks still show.
    hist.unshift({ id, ep, title, cover, at: Date.now(), pct: 1, done: true });
  }
  write(KEYS.history, hist.slice(0, 60));
}

export function watchedSet(id) {
  const done = new Set();
  for (const h of getHistory()) if (h.id === Number(id) && h.done) done.add(h.ep);
  return done;
}

export function clearHistory() {
  write(KEYS.history, []);
  write(KEYS.progress, {});
}
