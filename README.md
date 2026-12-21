# YawiTV

A working clone of [anime.streamxtv.tech](https://anime.streamxtv.tech/) (AnimeXTV) —
same pages and features, **no fake data and no fake features**. Every cover, score,
episode count, synopsis, character and airing time is fetched live from the
[AniList GraphQL API](https://docs.anilist.co) at runtime. Nothing is hardcoded,
so the catalogue can never show invented anime or go stale.

## Feature checklist (vs. the reference site)

| Reference feature | Route | Status |
|---|---|---|
| Hero slider (banner backdrop, rating, genres, synopsis, auto-rotate, dots) | `/` | ✅ live AniList trending |
| Airing Today strip (cover, episode №, local time) | `/` | ✅ live `AiringSchedule` for today |
| Trending This Week (ranked #1–20) | `/` | ✅ `TRENDING_DESC` |
| Top Airing | `/` | ✅ airing + `SCORE_DESC` |
| Current season rail (e.g. “Fall 2026”) | `/` | ✅ computed from today's date |
| Most Popular | `/` | ✅ `POPULARITY_DESC` |
| Recently Completed | `/` | ✅ `FINISHED` + `UPDATED_AT_DESC` |
| Browse with Sort / Year / Genre (+ Format, Status, Season) | `/browse` | ✅ URL-synced filters, 24/page pagination |
| Search results | `/search?q=` | ✅ live AniList search + pagination |
| Live search suggestions in the header | header | ✅ debounced AniList search, keyboard ↑/↓ |
| Weekly airing schedule, local timezone, day tabs, “Today” marker, Aired badges, prev/next week | `/schedule` | ✅ paginated week query |
| Detail: banner, cover, rating/status/format/year/episodes, synopsis expand | `/anime/:id` | ✅ |
| Detail info grid (Format, Season, Episodes, Duration, Status, Studios, Native…) | `/anime/:id` | ✅ (+ score, source, premiere date, tags) |
| Episode list with ranges for long shows, episode jump box | `/anime/:id` | ✅ real counts; aired vs. next-airing detection |
| Characters (main/supporting) with Japanese voice actors | `/anime/:id` | ✅ |
| Related (with relation labels) + Recommendations | `/anime/:id` | ✅ |
| Trailer modal | `/anime/:id`, watch fallback | ✅ real YouTube trailer from AniList |
| Watch page with player, prev/next episode, episode picker | `/watch/:id/:ep` | ✅ see “Streaming” below |
| Custom 404 page | `*` | ✅ |

### Working extras (all functional, all local — no fake accounts/sync)

- **My Library** (`/library`): bookmarks (`+ My Library` on any detail page or hero),
  **Continue Watching** with exact resume positions, and a **Watched** tab
  (episodes are ticked ✓ on the detail page once you pass 95%).
- **Resume playback**: the player saves your position every 5s and re-opens there.
- **Auto-play next episode** toggle (persisted), quality picker (from the HLS
  manifest), server/source picker, subtitle tracks when the source provides them.
- **Real episode titles**: from the stream source, AniList's official
  `streamingEpisodes`, or Jikan/MyAnimeList (`idMal`) — whichever is available.
- Hover preview cards with synopsis + quick Watch/Details (desktop), share button
  (Web Share API / clipboard), `/` keyboard shortcut for search, fully responsive.

## Streaming — how it really works

The watch page resolves a playable HLS stream, in order:

1. `VITE_CONSUMET_API` (your own instance, if set) →
2. `https://api-consumet-org.vercel.app` →
3. `https://consumet.api.consumet.org`

using the Consumet-compatible anilist meta provider
(`GET {base}/meta/anilist/info/{id}` → `GET {base}/meta/anilist/watch/{episodeId}`),
exactly like the reference site's architecture. Playback uses **hls.js** with
native-controls fallback, the API-returned `Referer`/`Origin` headers, automatic
retry on the next source, resume, and auto-next.

**If every source instance is down or an episode isn't there, the page says so
honestly** and shows only real alternatives: the anime's official YouTube trailer
and AniList's official streaming links (Crunchyroll, Netflix, Hulu, …) for that
episode. It never shows a fake spinner-forever player or invented episode titles.

> Tip: public Consumet instances are community-run and come and go. For a
> permanently working player, self-host one (e.g. the
> [consumet-api](https://github.com/consumet/api.consumet.org) repo on Vercel)
> and set `VITE_CONSUMET_API` to its URL. No code change needed.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
```

Optional `.env.local` (see `.env.example`):

```bash
VITE_CONSUMET_API=https://your-instance.example.com
```

## Deploy

Static SPA — deploy `dist/` anywhere (`npm run build`), or push to GitHub and
connect the repo to Vercel/Netlify. Remember to add SPA rewrites so deep links
like `/anime/21` and `/watch/21/1` work:

- **Vercel**: works out of the box with Vite (`vercel.json` not required for
  `BrowserRouter`? — add a rewrite to `/index.html` if your framework preset
  doesn't). A ready `vercel.json` is included.
- **Netlify**: a ready `public/_redirects` (`/* /index.html 200`) is included.

## Tech

React 18 · Vite · React Router · hls.js · AniList GraphQL (catalogue) ·
Jikan (episode titles) · Consumet-compatible API (episode streams)

## Notes

- Episode counts for still-airing shows with unknown totals come from AniList's
  `nextAiringEpisode` (next − 1 = aired so far); unaired episodes are never
  made playable.
- All library data (bookmarks, progress, history) lives in `localStorage` —
  clearing site data resets it. There is no server and no tracking.
