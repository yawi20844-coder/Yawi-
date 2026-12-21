// Small pure helpers shared across pages. No fake data lives here —
// everything formats values that came from the AniList API.

export const titleOf = (m) =>
  m?.title?.english || m?.title?.userPreferred || m?.title?.romaji || m?.title?.native || 'Unknown';

export const scoreOf = (m) =>
  typeof m?.averageScore === 'number' && m.averageScore > 0
    ? (m.averageScore / 10).toFixed(1)
    : null;

export const yearOf = (m) => m?.seasonYear || m?.startDate?.year || null;

export const epCountOf = (m) => {
  if (m?.episodes) return m.episodes;
  // For still-airing shows AniList sometimes leaves `episodes` null;
  // the next unaired episode number minus one is the aired count.
  if (m?.nextAiringEpisode?.episode) return m.nextAiringEpisode.episode - 1;
  return null;
};

export const formatLabel = (f) =>
  ({
    TV: 'TV', TV_SHORT: 'TV Short', MOVIE: 'Movie', SPECIAL: 'Special',
    OVA: 'OVA', ONA: 'ONA', MUSIC: 'Music',
  }[f] || f || '');

export const statusLabel = (s) =>
  ({ RELEASING: 'Airing', FINISHED: 'Done', NOT_YET_RELEASED: 'Soon', CANCELLED: 'Cancelled', HIATUS: 'Hiatus' }[s] || s || '');

// AniList descriptions contain light HTML (<br>, <i>). Strip tags and decode entities.
export function stripHtml(html) {
  if (!html) return '';
  const withBreaks = html.replace(/<br\s*\/?>/gi, '\n');
  const tmp = document.createElement('textarea');
  tmp.innerHTML = withBreaks.replace(/<[^>]*>/g, '');
  return tmp.value.replace(/\n{3,}/g, '\n\n').trim();
}

// Current AniList season for the "current season" rail / browse default.
export function currentSeason(date = new Date()) {
  const month = date.getMonth(); // 0-11
  const season = month <= 2 ? 'WINTER' : month <= 5 ? 'SPRING' : month <= 8 ? 'SUMMER' : 'FALL';
  return { season, year: date.getFullYear(), label: `${cap(season)} ${date.getFullYear()}` };
}

export const cap = (s) => (s ? s.charAt(0) + s.slice(1).toLowerCase() : s);

export function formatRelTime(unixSec) {
  const diff = unixSec * 1000 - Date.now();
  const future = diff >= 0;
  const abs = Math.abs(diff);
  const mins = Math.round(abs / 60000);
  if (mins < 60) return future ? `in ${mins}m` : `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return future ? `in ${hrs}h` : `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return future ? `in ${days}d` : `${days}d ago`;
}

export function formatClock(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '0:00';
  const s = Math.round(seconds % 60).toString().padStart(2, '0');
  const m = Math.floor(seconds / 60) % 60;
  const h = Math.floor(seconds / 3600);
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}:${s}` : `${m}:${s}`;
}

export function formatRuntime(minutes) {
  if (!minutes) return null;
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

// Local start/end-of-day as unix seconds (AniList timestamps are UTC seconds).
export function localDayUnix(date = new Date()) {
  const start = new Date(date); start.setHours(0, 0, 0, 0);
  const end = new Date(date); end.setHours(24, 0, 0, 0);
  return { start: Math.floor(start.getTime() / 1000), end: Math.floor(end.getTime() / 1000) };
}

// Monday of the week containing `date`, local time.
export function weekStart(date = new Date()) {
  const d = new Date(date); d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7; // Mon=0
  d.setDate(d.getDate() - day);
  return d;
}

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
