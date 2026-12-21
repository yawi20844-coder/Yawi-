// Stream resolution via a Consumet-compatible "anilist meta" API.
//
// Flow (same architecture the reference site uses):
//   1. GET {base}/meta/anilist/info/{anilistId}      -> real episode list with ids
//   2. GET {base}/meta/anilist/watch/{episodeId}     -> HLS sources + subtitles
//
// A self-hosted base can be configured with VITE_CONSUMET_API (see
// .env.example). If no base answers, resolveStream throws and the watch
// page falls back to the real YouTube trailer + AniList's official
// streaming links — it never invents a stream.

const envBase = (import.meta.env.VITE_CONSUMET_API || '').replace(/\/$/, '');

export const STREAM_BASES = [
  ...(envBase ? [envBase] : []),
  'https://api-consumet-org.vercel.app',
  'https://consumet.api.consumet.org',
];

function fetchTimeout(url, ms = 10000, signal) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  const onAbort = () => ctrl.abort();
  signal?.addEventListener?.('abort', onAbort, { once: true });
  return fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
    .finally(() => {
      clearTimeout(timer);
      signal?.removeEventListener?.('abort', onAbort);
    });
}

/**
 * Resolve a playable source for one episode.
 * @returns {Promise<{sources:Array, subtitles:Array, server:string, base:string, episodeTitle:string|null, headers:Object}>}
 * Throws with a human-readable message when every base fails.
 */
export async function resolveStream(anilistId, episodeNumber, { signal, onStatus } = {}) {
  const errors = [];
  for (const base of STREAM_BASES) {
    if (signal?.aborted) throw new Error('Aborted');
    try {
      onStatus?.(`Contacting stream source (${new URL(base).host})…`);
      const infoRes = await fetchTimeout(`${base}/meta/anilist/info/${anilistId}`, 12000, signal);
      if (!infoRes.ok) throw new Error(`Info request failed (${infoRes.status})`);
      const info = await infoRes.json();
      const episodes = info?.episodes || [];
      if (!episodes.length) throw new Error('Source has no episode list for this title');

      const ep = episodes.find((e) => Number(e.number) === Number(episodeNumber));
      if (!ep) throw new Error(`Episode ${episodeNumber} is not on this source yet`);

      onStatus?.('Episode found — fetching stream…');
      const watchRes = await fetchTimeout(`${base}/meta/anilist/watch/${encodeURIComponent(ep.id)}`, 12000, signal);
      if (!watchRes.ok) throw new Error(`Watch request failed (${watchRes.status})`);
      const watch = await watchRes.json();
      const sources = (watch?.sources || []).filter((s) => s?.url);
      if (!sources.length) throw new Error('Source returned no playable streams');

      return {
        sources,
        subtitles: (watch?.subtitles || []).filter((s) => s?.url),
        server: watch?.server || new URL(base).hostname,
        base,
        episodeTitle: ep.title || null,
        headers: watch?.headers || {},
      };
    } catch (e) {
      if (signal?.aborted) throw e;
      errors.push(`${new URL(base).host}: ${e.message}`);
    }
  }
  throw new Error(errors.join(' · ') || 'No stream source responded');
}
