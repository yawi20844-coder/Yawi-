import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Spinner, ErrorBox, EmptyBox } from '../components/States.jsx';
import { fetchWeek } from '../lib/anilist.js';
import { titleOf, scoreOf, weekStart, WEEKDAYS } from '../lib/format.js';

export default function Schedule() {
  // weekOffset 0 = this week, -1 = last week, +1 = next week…
  const [weekOffset, setWeekOffset] = useState(0);
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedDay, setSelectedDay] = useState(() => (new Date().getDay() + 6) % 7);

  const monday = useMemo(() => {
    const m = weekStart();
    m.setDate(m.getDate() + weekOffset * 7);
    return m;
  }, [weekOffset]);

  useEffect(() => {
    let cancelled = false;
    setItems(null); setError(null);
    (async () => {
      try {
        const startUnix = Math.floor(monday.getTime() / 1000);
        const endUnix = startUnix + 7 * 24 * 3600;
        const sched = await fetchWeek(startUnix, endUnix);
        if (!cancelled) setItems(sched);
      } catch (e) { if (!cancelled) setError(e.message); }
    })();
    return () => { cancelled = true; };
  }, [monday, reloadKey]);

  // When jumping back to this week, re-select today.
  useEffect(() => {
    if (weekOffset === 0) setSelectedDay((new Date().getDay() + 6) % 7);
  }, [weekOffset]);

  const byDay = useMemo(() => {
    const days = Array.from({ length: 7 }, () => []);
    if (!items) return days;
    for (const s of items) {
      const d = new Date(s.airingAt * 1000);
      const idx = (d.getDay() + 6) % 7;
      // Guard against UTC spillover at week edges.
      if (d >= monday && d.getTime() < monday.getTime() + 7 * 86400000) days[idx].push(s);
    }
    days.forEach((d) => d.sort((a, b) => a.airingAt - b.airingAt));
    return days;
  }, [items, monday]);

  const dayDate = (i) => {
    const d = new Date(monday); d.setDate(d.getDate() + i); return d;
  };
  const isToday = (i) => {
    if (weekOffset !== 0) return false;
    const t = new Date();
    return i === (t.getDay() + 6) % 7;
  };

  const weekLabel = `${monday.toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${new Date(monday.getTime() + 6 * 86400000).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}`;

  return (
    <main className="page">
      <div className="container">
        <header className="page-head">
          <h1>Airing Schedule</h1>
          <p>Weekly broadcast schedule — times shown in your local timezone.</p>
        </header>

        <div className="schedule-bar">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setWeekOffset((w) => w - 1)}>‹ Prev week</button>
          <span className="schedule-week">{weekLabel}{weekOffset === 0 && ' · This week'}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setWeekOffset((w) => w + 1)}>Next week ›</button>
          {weekOffset !== 0 && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setWeekOffset(0)}>This week</button>
          )}
        </div>

        <div className="day-tabs" role="tablist" aria-label="Days of the week">
          {WEEKDAYS.map((name, i) => (
            <button
              key={name} type="button" role="tab" aria-selected={selectedDay === i}
              className={`day-tab ${selectedDay === i ? 'active' : ''} ${isToday(i) ? 'today' : ''}`}
              onClick={() => setSelectedDay(i)}
            >
              <b>{name}</b>
              <small>{dayDate(i).toLocaleDateString([], { month: 'short', day: 'numeric' })}{isToday(i) ? ' · Today' : ''}</small>
              <span className="day-count">{items ? byDay[i].length : '…'}</span>
            </button>
          ))}
        </div>

        {error ? (
          <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
        ) : !items ? (
          <Spinner label="Loading this week's schedule from AniList…" />
        ) : byDay[selectedDay].length === 0 ? (
          <EmptyBox title={`Nothing scheduled for ${WEEKDAYS[selectedDay]}`} text="No episodes reach AniList's calendar for this day in the selected week." />
        ) : (
          <ul className="schedule-list">
            {byDay[selectedDay].map((s) => {
              const when = new Date(s.airingAt * 1000);
              const aired = when.getTime() < Date.now();
              const score = scoreOf(s.media);
              return (
                <li key={s.id} className={`schedule-row ${aired ? 'aired' : ''}`}>
                  <Link to={`/anime/${s.media.id}`} className="schedule-cover" aria-label={titleOf(s.media)}>
                    <img src={s.media.coverImage?.medium || s.media.coverImage?.large} alt="" loading="lazy" />
                  </Link>
                  <div className="schedule-info">
                    <Link to={`/anime/${s.media.id}`} className="schedule-title">{titleOf(s.media)}</Link>
                    <small>Episode {s.episode}{score && <> · ★ {score}</>}</small>
                  </div>
                  <span className="schedule-time">
                    {aired && weekOffset === 0 && isToday(selectedDay)
                      ? <span className="pill pill-done">Aired</span>
                      : when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <Link to={`/watch/${s.media.id}/${s.episode}`} className="btn btn-primary btn-sm schedule-watch" aria-label={`Watch ${titleOf(s.media)} episode ${s.episode}`}>▶ Watch</Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
