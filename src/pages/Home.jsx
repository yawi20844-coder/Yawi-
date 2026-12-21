import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Hero from '../components/Hero.jsx';
import { MediaRail, Rail } from '../components/Rail.jsx';
import { Spinner, ErrorBox } from '../components/States.jsx';
import { fetchHome } from '../lib/anilist.js';
import { currentSeason, localDayUnix, titleOf } from '../lib/format.js';
import { useHistory } from '../lib/store.js';

function ContinueWatchingRail() {
  const history = useHistory();
  const items = history.filter((h) => !h.done).slice(0, 14);
  if (!items.length) return null;
  return (
    <Rail title="Continue Watching">
      {items.map((h) => (
        <Link key={`${h.id}:${h.ep}`} to={`/watch/${h.id}/${h.ep}`} className="today-card">
          <span className="today-cover">
            <img src={h.cover} alt="" loading="lazy" />
            <span className="today-progress" style={{ width: `${Math.min(100, Math.round((h.pct || 0) * 100))}%` }} />
          </span>
          <span className="today-body">
            <b>{h.title}</b>
            <small>Episode {h.ep} · {Math.round((h.pct || 0) * 100)}%</small>
          </span>
        </Link>
      ))}
    </Rail>
  );
}

function AiringTodayRail({ items }) {
  if (!items?.length) return null;
  const sorted = [...items].sort((a, b) => a.airingAt - b.airingAt);
  return (
    <Rail title="Airing Today">
      {sorted.map((s) => (
        <Link
          key={s.id}
          to={`/watch/${s.media.id}/${s.episode}`}
          className="today-card"
          title={`${titleOf(s.media)} — Episode ${s.episode}`}
        >
          <span className="today-cover">
            <img src={s.media.coverImage?.medium} alt="" loading="lazy" />
            <span className="today-ep">Ep {s.episode}</span>
          </span>
          <span className="today-body">
            <b>{titleOf(s.media)}</b>
            <small>
              {new Date(s.airingAt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              {s.airingAt * 1000 < Date.now() ? ' · Aired' : ''}
            </small>
          </span>
        </Link>
      ))}
    </Rail>
  );
}

export default function Home() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const season = currentSeason();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { start, end } = localDayUnix();
        const home = await fetchHome({ season: season.season, seasonYear: season.year, dayStart: start, dayEnd: end });
        if (!cancelled) setData(home);
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  if (!data && !error) return <Spinner label="Loading trending anime from AniList…" />;
  if (error) return <ErrorBox message={error} onRetry={() => { setError(null); setReloadKey((k) => k + 1); }} />;

  return (
    <main className="page page-home">
      <Hero items={data.trending} />
      <div className="container stack">
        <ContinueWatchingRail />
        <AiringTodayRail items={data.today} />
        <MediaRail title="Trending This Week" items={data.trending} ranked />
        <MediaRail title="Top Airing" items={data.topAiring} />
        <MediaRail title={season.label} items={data.seasonal} />
        <MediaRail title="Most Popular" items={data.popular} />
        <MediaRail title="Recently Completed" items={data.completed} />
      </div>
    </main>
  );
}
