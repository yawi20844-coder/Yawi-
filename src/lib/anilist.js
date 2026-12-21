// AniList GraphQL data layer — the same public API the reference site uses.
// Every cover, score, episode count and synopsis on YawiTV comes from here
// at runtime. Nothing is hardcoded, so the catalogue can never go stale
// or show invented anime.

const ENDPOINT = 'https://graphql.anilist.co';

// In-memory cache (per page-load) to stay well under AniList's 90 req/min.
const cache = new Map();
const inflight = new Map();

async function gql(query, variables = {}, { cacheKey = null, ttl = 5 * 60 * 1000 } = {}) {
  const key = cacheKey || `${query}:${JSON.stringify(variables)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.data;
  if (inflight.has(key)) return inflight.get(key);

  const promise = (async () => {
    let lastErr;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ query, variables }),
        });
        if (res.status === 429) {
          // Rate limited — back off briefly and retry once more.
          await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
          continue;
        }
        if (!res.ok) throw new Error(`AniList responded ${res.status}`);
        const json = await res.json();
        if (json.errors?.length) {
          const msg = json.errors[0].message || 'AniList query error';
          // Partial data (e.g. a field that is null for this title) is fine.
          if (!json.data) throw new Error(msg);
        }
        cache.set(key, { data: json.data, at: Date.now() });
        return json.data;
      } catch (e) {
        lastErr = e;
        if (attempt < 2) await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      }
    }
    throw lastErr || new Error('AniList request failed');
  })();

  inflight.set(key, promise);
  try { return await promise; } finally { inflight.delete(key); }
}

// Fields every card needs (kept identical to the reference site's cards).
const CARD_FIELDS = `
  id
  title { english romaji native userPreferred }
  coverImage { large medium color }
  bannerImage
  averageScore
  popularity
  episodes
  duration
  season seasonYear
  format status
  genres
  startDate { year }
  nextAiringEpisode { episode airingAt timeUntilAiring }
`;

// ---------- Home ----------
// One aliased request returns every rail on the homepage.
const HOME_QUERY = `
query ($season: MediaSeason, $seasonYear: Int, $dayStart: Int, $dayEnd: Int) {
  trending: Page(page: 1, perPage: 20) {
    media(sort: TRENDING_DESC, type: ANIME) { ${CARD_FIELDS} description(asHtml: false) }
  }
  topAiring: Page(page: 1, perPage: 20) {
    media(sort: SCORE_DESC, type: ANIME, status: RELEASING) { ${CARD_FIELDS} }
  }
  seasonal: Page(page: 1, perPage: 20) {
    media(sort: POPULARITY_DESC, type: ANIME, season: $season, seasonYear: $seasonYear) { ${CARD_FIELDS} }
  }
  popular: Page(page: 1, perPage: 20) {
    media(sort: POPULARITY_DESC, type: ANIME) { ${CARD_FIELDS} }
  }
  completed: Page(page: 1, perPage: 20) {
    media(sort: UPDATED_AT_DESC, type: ANIME, status: FINISHED) { ${CARD_FIELDS} }
  }
  todaySchedule: Page(page: 1, perPage: 50) {
    airingSchedules(airingAt_greater: $dayStart, airingAt_lesser: $dayEnd, sort: TIME) {
      id episode airingAt
      media { id title { english romaji userPreferred } coverImage { medium } averageScore status }
    }
  }
}`;

export async function fetchHome({ season, seasonYear, dayStart, dayEnd }) {
  const data = await gql(HOME_QUERY, { season, seasonYear, dayStart, dayEnd }, { ttl: 5 * 60 * 1000 });
  const today = [...data.todaySchedule.airingSchedules];
  // Busy days can exceed AniList's 50-per-page cap — walk extra pages so
  // "Airing Today" is complete, not truncated.
  if (today.length === 50) {
    const seen = new Set(today.map((s) => s.id));
    for (let page = 2; page <= 4; page++) {
      try {
        const extra = await gql(WEEK_PAGE_QUERY, { start: dayStart, end: dayEnd, page }, { ttl: 5 * 60 * 1000 });
        const rows = extra.Page.airingSchedules;
        for (const r of rows) if (!seen.has(r.id)) { seen.add(r.id); today.push(r); }
        if (!extra.Page.pageInfo.hasNextPage || rows.length === 0) break;
      } catch { break; }
    }
  }
  return {
    trending: data.trending.media,
    topAiring: data.topAiring.media,
    seasonal: data.seasonal.media,
    popular: data.popular.media,
    completed: data.completed.media,
    today,
  };
}

// ---------- Browse / Search ----------
const PAGE_QUERY = `
query ($page: Int, $perPage: Int, $sort: [MediaSort], $genre: String, $year: Int,
       $format: MediaFormat, $status: MediaStatus, $season: MediaSeason, $search: String) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { total perPage currentPage lastPage hasNextPage }
    media(sort: $sort, type: ANIME, genre: $genre, seasonYear: $year,
          format: $format, status: $status, season: $season, search: $search) {
      ${CARD_FIELDS}
      description(asHtml: false)
    }
  }
}`;

const SORTS = {
  popular: ['POPULARITY_DESC'],
  trending: ['TRENDING_DESC'],
  rating: ['SCORE_DESC'],
  newest: ['START_DATE_DESC'],
  oldest: ['START_DATE_ASC'],
};

export async function fetchBrowse({ page = 1, sort = 'popular', genre, year, format, status, season, search } = {}) {
  const variables = {
    page, perPage: 24,
    sort: SORTS[sort] || SORTS.popular,
    genre: genre || undefined,
    year: year ? Number(year) : undefined,
    format: format || undefined,
    status: status || undefined,
    season: season || undefined,
    search: search || undefined,
  };
  const data = await gql(PAGE_QUERY, variables, { ttl: 2 * 60 * 1000 });
  return { media: data.Page.media, pageInfo: data.Page.pageInfo };
}

export const fetchSearch = (q, page = 1) =>
  fetchBrowse({ page, search: q, sort: 'popular' });

// Live header suggestions (small, fast).
const SUGGEST_QUERY = `
query ($search: String) {
  Page(page: 1, perPage: 7) {
    media(sort: SEARCH_MATCH, type: ANIME, search: $search) {
      id title { english romaji userPreferred } coverImage { medium }
      averageScore seasonYear format episodes status startDate { year }
    }
  }
}`;

export async function fetchSuggest(q) {
  if (!q.trim()) return [];
  const data = await gql(SUGGEST_QUERY, { search: q.trim() }, { ttl: 60 * 1000 });
  return data.Page.media;
}

// AniList's fixed genre taxonomy (used for the browse filter list).
export async function fetchGenres() {
  const data = await gql(`query { GenreCollection }`, {}, { ttl: 24 * 60 * 60 * 1000 });
  return data.GenreCollection || [];
}

// ---------- Detail ----------
const DETAIL_QUERY = `
query ($id: Int) {
  Media(id: $id, type: ANIME) {
    id idMal
    title { english romaji native userPreferred synonyms }
    coverImage { extraLarge large medium color }
    bannerImage
    description(asHtml: false)
    averageScore meanScore popularity favourites
    episodes duration season seasonYear format status source
    genres tags { name rank }
    startDate { year month day } endDate { year month day }
    nextAiringEpisode { episode airingAt timeUntilAiring }
    trailer { id site thumbnail }
    studios { edges { isMain node { id name } } }
    streamingEpisodes { title episode url site }
    externalLinks { site url type }
    characters(sort: ROLE, perPage: 30) {
      edges {
        role
        node { id name { userPreferred full native } image { medium } }
        voiceActors(language: JAPANESE) {
          id name { userPreferred full } image { medium }
        }
      }
    }
    relations {
      edges {
        relationType version
        node { ${CARD_FIELDS} description(asHtml: false) }
      }
    }
    recommendations(sort: RATING_DESC, perPage: 18) {
      edges { node { mediaRecommendation { ${CARD_FIELDS} } } }
    }
  }
}`;

export async function fetchDetail(id) {
  const data = await gql(DETAIL_QUERY, { id: Number(id) }, { ttl: 5 * 60 * 1000 });
  return data.Media;
}

// ---------- Schedule ----------
const WEEK_PAGE_QUERY = `
query ($page: Int, $start: Int, $end: Int) {
  Page(page: $page, perPage: 50) {
    pageInfo { currentPage lastPage hasNextPage }
    airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) {
      id episode airingAt
      media {
        id title { english romaji native userPreferred }
        coverImage { medium large } averageScore status format seasonYear episodes
        genres startDate { year }
      }
    }
  }
}`;

// AniList caps perPage at 50 and paginates, so walk pages until exhausted
// (bounded — a week of schedules is a few hundred entries).
export async function fetchWeek(startUnix, endUnix) {
  const results = [];
  for (let page = 1; page <= 12; page++) {
    const data = await gql(WEEK_PAGE_QUERY, { start: startUnix, end: endUnix, page }, { ttl: 2 * 60 * 1000 });
    const schedules = data.Page.airingSchedules;
    results.push(...schedules);
    if (!data.Page.pageInfo.hasNextPage || schedules.length === 0) break;
  }
  return results;
}

// ---------- Real episode titles (Jikan / MyAnimeList) ----------
// AniList usually has no per-episode titles. Jikan (public MAL API) does for
// most shows, keyed by the MyAnimeList id AniList exposes as idMal.
// 100 episodes per page, rate-limited to ~3 req/s — used sparingly, cached.
const jikanCache = new Map();

export async function fetchJikanEpisodeTitles(malId, episodeNumber) {
  if (!malId || !episodeNumber) return null;
  const page = Math.ceil(episodeNumber / 100);
  const key = `${malId}:${page}`;
  if (jikanCache.has(key)) {
    const eps = jikanCache.get(key);
    return eps.find((e) => e.mal_id === episodeNumber) || null;
  }
  try {
    const res = await fetch(`https://api.jikan.moe/v4/anime/${malId}/episodes?page=${page}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const json = await res.json();
    const eps = json.data || [];
    jikanCache.set(key, eps);
    return eps.find((e) => e.mal_id === episodeNumber) || null;
  } catch {
    return null; // Titles are a nice-to-have; never block playback on them.
  }
}

// ---------- Stream resolution (Consumet-compatible anilist provider) ----------
// Kept in its own module re-exported here for convenience of pages.
export { resolveStream, STREAM_BASES } from './streams.js';
