import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Hls from 'hls.js';
import { Spinner, ErrorBox } from '../components/States.jsx';
import { MediaRail } from '../components/Rail.jsx';
import { fetchDetail, resolveStream, fetchJikanEpisodeTitles } from '../lib/anilist.js';
import {
  titleOf, scoreOf, stripHtml, formatRelTime, formatClock,
} from '../lib/format.js';
import { saveProgress, getResume, getHistory } from '../lib/store.js';

const AUTONEXT_KEY = 'yawitv.autonext.v1';
const RANGE_SIZE = 120;

/* ------------------------------------------------------------------ */
/*  Real HLS player                                                    */
/* ------------------------------------------------------------------ */
function Player({ stream, resumeTime, onProgress, onEnded, onFatalError, playSignal }) {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const [sourceIdx, setSourceIdx] = useState(0);
  const [levels, setLevels] = useState([]);
  const [level, setLevel] = useState(-1); // -1 = auto
  const [needPlay, setNeedPlay] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const lastSave = useRef(0);
  const resumed = useRef(false);

  const sources = stream.sources;
  const source = sources[sourceIdx];

  // Reset quality/source when a new episode stream arrives.
  useEffect(() => { setSourceIdx(0); setLevel(-1); setLevels([]); resumed.current = false; }, [stream]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !source?.url) return;
    setBuffering(true);
    setNeedPlay(false);

    const tryPlay = () => {
      const p = video.play();
      if (p) p.catch(() => setNeedPlay(true));
    };

    const isHls = /\.m3u8(\?|$)/i.test(source.url) || source.url.includes('m3u8');
    let hls = null;
    if (isHls && Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        xhrSetup: (xhr) => {
          // Some CDNs require the Referer/Origin the API returned.
          for (const [k, v] of Object.entries(stream.headers || {})) {
            try { xhr.setRequestHeader(k, v); } catch { /* forbidden header */ }
          }
        },
      });
      hlsRef.current = hls;
      hls.loadSource(source.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
        setLevels(data.levels.map((l, i) => ({
          index: i,
          label: l.height ? `${l.height}p` : `${Math.round((l.bitrate || 0) / 1000)} kbps`,
        })));
        setBuffering(false);
        tryPlay();
      });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad();
        else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError();
        else onFatalError(`Playback error (${data.details || 'unknown'})`);
      });
    } else {
      // Native HLS (Safari) or plain file source.
      video.src = source.url;
      const onCanPlay = () => { setBuffering(false); tryPlay(); };
      video.addEventListener('canplay', onCanPlay, { once: true });
      const onErr = () => onFatalError('The source stream could not be loaded');
      video.addEventListener('error', onErr, { once: true });
      return () => {
        video.removeEventListener('canplay', onCanPlay);
        video.removeEventListener('error', onErr);
      };
    }
    return () => { if (hls) { hls.destroy(); hlsRef.current = null; } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source?.url]);

  // Resume position once metadata is ready.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !resumeTime || resumed.current) return;
    const onMeta = () => {
      if (!resumed.current && resumeTime < video.duration - 5) {
        video.currentTime = resumeTime;
      }
      resumed.current = true;
    };
    video.addEventListener('loadedmetadata', onMeta);
    return () => video.removeEventListener('loadedmetadata', onMeta);
  }, [resumeTime, source?.url]);

  // External play signal (retry button / big overlay).
  useEffect(() => {
    if (playSignal > 0) {
      videoRef.current?.play().then(() => setNeedPlay(false)).catch(() => setNeedPlay(true));
    }
  }, [playSignal]);

  const pickLevel = (v) => {
    const idx = Number(v);
    setLevel(idx);
    if (hlsRef.current) hlsRef.current.currentLevel = idx;
  };

  const pickSource = (idx) => {
    setSourceIdx(idx);
    setLevels([]);
    resumed.current = true; // don't re-seek when switching servers mid-episode
  };

  const handleTime = () => {
    const video = videoRef.current;
    if (!video) return;
    const now = Date.now();
    if (now - lastSave.current > 5000) {
      lastSave.current = now;
      onProgress(video.currentTime, video.duration);
    }
  };

  return (
    <div className="player-wrap">
      <div className="player-frame">
        <video
          ref={videoRef}
          className="player-video"
          controls
          playsInline
          crossOrigin="anonymous"
          onTimeUpdate={handleTime}
          onPause={() => {
            const v = videoRef.current;
            if (v && v.currentTime < v.duration) onProgress(v.currentTime, v.duration);
          }}
          onWaiting={() => setBuffering(true)}
          onPlaying={() => setBuffering(false)}
          onCanPlay={() => setBuffering(false)}
          onEnded={() => onEnded()}
          poster={stream.poster || undefined}
        >
          {(stream.subtitles || []).map((sub, i) => (
            <track key={i} kind="subtitles" label={sub.lang || `Subtitle ${i + 1}`} srcLang={(sub.lang || '').slice(0, 2).toLowerCase() || 'und'} src={sub.url} />
          ))}
        </video>
        {buffering && (
          <div className="player-buffering" aria-live="polite">
            <div className="spinner" /><span>Buffering stream…</span>
          </div>
        )}
        {needPlay && !buffering && (
          <button type="button" className="player-bigplay" onClick={() => videoRef.current?.play().then(() => setNeedPlay(false)).catch(() => {})} aria-label="Play">
            <svg viewBox="0 0 24 24" width="72" height="72"><circle cx="12" cy="12" r="11" fill="rgba(0,0,0,.6)" /><path d="M9.5 7.5l8 4.5-8 4.5z" fill="#fff" /></svg>
          </button>
        )}
      </div>

      <div className="player-controls-row">
        {sources.length > 1 && (
          <label className="player-select">
            Server / Source
            <select value={sourceIdx} onChange={(e) => pickSource(Number(e.target.value))} aria-label="Stream source">
              {sources.map((s, i) => (
                <option key={i} value={i}>{s.quality || `Source ${i + 1}`}{s.server ? ` · ${s.server}` : ''}</option>
              ))}
            </select>
          </label>
        )}
        {levels.length > 1 && (
          <label className="player-select">
            Quality
            <select value={level} onChange={(e) => pickLevel(e.target.value)} aria-label="Video quality">
              <option value={-1}>Auto</option>
              {levels.map((l) => <option key={l.index} value={l.index}>{l.label}</option>)}
            </select>
          </label>
        )}
        {stream.subtitles?.length > 0 && (
          <span className="player-note">{stream.subtitles.length} subtitle track{stream.subtitles.length > 1 ? 's' : ''} available in the CC menu</span>
        )}
        <span className="player-source-label">
          Source: {stream.server}{source?.quality ? ` · ${source.quality}` : ''}
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Watch page                                                         */
/* ------------------------------------------------------------------ */
export default function Watch() {
  const { id, ep } = useParams();
  const navigate = useNavigate();

  const [media, setMedia] = useState(null);
  const [detailError, setDetailError] = useState(null);
  const [targetEp, setTargetEp] = useState(null);
  const [stream, setStream] = useState(null);
  const [streamStatus, setStreamStatus] = useState('Preparing…');
  const [streamError, setStreamError] = useState(null);
  const [resolving, setResolving] = useState(false);
  const [resolveKey, setResolveKey] = useState(0);
  const [epTitle, setEpTitle] = useState(null);
  const [autoNext, setAutoNext] = useState(() => { try { return localStorage.getItem(AUTONEXT_KEY) !== '0'; } catch { return true; } });
  const [playSignal, setPlaySignal] = useState(0);
  const [failedSources, setFailedSources] = useState(0);

  // Load anime metadata (cached when arriving from the detail page).
  useEffect(() => {
    let cancelled = false;
    setMedia(null); setDetailError(null); setStream(null); setStreamError(null); setEpTitle(null);
    (async () => {
      try {
        const m = await fetchDetail(id);
        if (!cancelled) setMedia(m);
      } catch (e) { if (!cancelled) setDetailError(e.message); }
    })();
    return () => { cancelled = true; };
  }, [id]);

  // Decide which episode to play: URL param > resume > episode 1.
  // Clamped to episodes that have actually aired — never playable-fake a
  // future episode.
  useEffect(() => {
    if (!media) return;
    const fromUrl = ep ? Number(ep) : null;
    const last = getHistory().find((h) => h.id === media.id && !h.done);
    let chosen = fromUrl && fromUrl >= 1 ? fromUrl : (last?.ep || 1);
    const airedMax = media.episodes || (media.nextAiringEpisode ? media.nextAiringEpisode.episode - 1 : 0);
    if (airedMax > 0 && chosen > airedMax) chosen = airedMax;
    if (fromUrl && fromUrl !== chosen) navigate(`/watch/${media.id}/${chosen}`, { replace: true });
    setTargetEp(chosen);
  }, [media, ep]);

  // Resolve the real stream for the chosen episode.
  useEffect(() => {
    if (!media || !targetEp) return;
    let cancelled = false;
    const ctrl = new AbortController();
    setResolving(true); setStream(null); setStreamError(null); setFailedSources(0);
    setStreamStatus(`Finding a stream for Episode ${targetEp}…`);
    (async () => {
      try {
        const result = await resolveStream(media.id, targetEp, {
          signal: ctrl.signal,
          onStatus: (s) => { if (!cancelled) setStreamStatus(s); },
        });
        if (cancelled) return;
        setStream(result);
        setStreamStatus('');
        if (result.episodeTitle) setEpTitle(result.episodeTitle);
      } catch (e) {
        if (cancelled || ctrl.signal.aborted) return;
        setStreamError(e.message);
        setStreamStatus('');
      } finally {
        if (!cancelled) setResolving(false);
      }
    })();
    return () => { cancelled = true; ctrl.abort(); };
  }, [media, targetEp, resolveKey]);

  // Real episode title fallbacks: AniList streamingEpisodes, then Jikan.
  useEffect(() => {
    if (!media || !targetEp || epTitle) return;
    const fromAniList = (media.streamingEpisodes || []).find((s) => s.episode === targetEp);
    if (fromAniList?.title) { setEpTitle(fromAniList.title); return; }
    let cancelled = false;
    fetchJikanEpisodeTitles(media.idMal, targetEp).then((row) => {
      if (!cancelled && row?.title) setEpTitle(row.title);
    });
    return () => { cancelled = true; };
  }, [media, targetEp, epTitle]);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [targetEp]);

  const totalEps = media ? (media.episodes || (media.nextAiringEpisode ? media.nextAiringEpisode.episode - 1 : 0)) : 0;
  const resume = useMemo(() => (media && targetEp ? getResume(media.id, targetEp) : null), [media, targetEp, stream]);

  const handleProgress = useCallback((time, duration) => {
    if (!media || !targetEp) return;
    saveProgress(
      { id: media.id, ep: targetEp, title: titleOf(media), cover: media.coverImage?.large || media.coverImage?.medium },
      time, duration,
    );
  }, [media, targetEp]);

  const handleEnded = useCallback(() => {
    if (!media || !targetEp) return;
    saveProgress(
      { id: media.id, ep: targetEp, title: titleOf(media), cover: media.coverImage?.large || media.coverImage?.medium },
      999999, 1000000,
    );
    if (autoNext && (!totalEps || targetEp < totalEps)) {
      const next = targetEp + 1;
      // Only auto-advance to episodes that have actually aired.
      const maxAired = media.episodes || (media.nextAiringEpisode ? media.nextAiringEpisode.episode - 1 : totalEps);
      if (next <= maxAired) navigate(`/watch/${media.id}/${next}`);
    }
  }, [media, targetEp, autoNext, totalEps, navigate]);

  const handleFatal = useCallback(() => {
    setFailedSources((n) => n + 1);
    setStreamError('This stream source failed to play. You can retry, or use the official options below.');
    setStream(null);
  }, []);

  if (!media && !detailError) return <Spinner label="Loading episode…" />;
  if (detailError) return <ErrorBox message={detailError} onRetry={() => window.location.reload()} />;
  if (!media || !targetEp) return <Spinner label="Loading episode…" />;

  const score = scoreOf(media);
  const officialForEp = (media.streamingEpisodes || []).filter((s) => s.episode === targetEp);
  const streamingLinks = (media.externalLinks || []).filter((l) => !l.type || /STREAM/i.test(l.type));
  const infoLinks = (media.externalLinks || []).filter((l) => l.type && !/STREAM/i.test(l.type) && !streamingLinks.includes(l));
  const maxAired = media.episodes || (media.nextAiringEpisode ? media.nextAiringEpisode.episode - 1 : totalEps);
  const recommendations = (media.recommendations?.edges || []).map((e) => e.node?.mediaRecommendation).filter(Boolean);

  const rangeStart = Math.floor((targetEp - 1) / RANGE_SIZE) * RANGE_SIZE + 1;
  const epNums = Array.from({ length: Math.min(RANGE_SIZE, Math.max(0, totalEps - rangeStart + 1)) }, (_, i) => rangeStart + i);

  return (
    <main className="page page-watch">
      <div className="container">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link> <span>›</span>
          <Link to={`/anime/${media.id}`}>{titleOf(media)}</Link> <span>›</span>
          <span>Episode {targetEp}</span>
        </nav>

        <div className="watch-layout">
          <div className="watch-main">
            {resolving && (
              <div className="player-frame player-resolving" role="status" aria-live="polite">
                <div className="spinner" />
                <p>{streamStatus}</p>
                <small>Searching the configured stream API (self-host one with VITE_CONSUMET_API — see README).</small>
              </div>
            )}

            {!resolving && stream && (
              <Player
                stream={{ ...stream, poster: media.bannerImage || media.coverImage?.extraLarge }}
                resumeTime={resume?.time || 0}
                onProgress={handleProgress}
                onEnded={handleEnded}
                onFatalError={handleFatal}
                playSignal={playSignal}
              />
            )}

            {!resolving && !stream && (
              <div className="player-frame player-fallback">
                <div className="fallback-head">
                  <h2>No stream responded for Episode {targetEp} right now</h2>
                  <p>
                    {streamError || 'All configured source instances failed.'} Nothing is faked here — below are real,
                    playable alternatives from AniList's listings.
                  </p>
                  <div className="fallback-actions">
                    <button type="button" className="btn btn-primary" onClick={() => { setStreamError(null); setResolveKey((k) => k + 1); }}>↻ Retry sources</button>
                    <button type="button" className="btn btn-ghost" onClick={() => setPlaySignal((n) => n + 1)}>▶ Play trailer</button>
                  </div>
                </div>

                {media.trailer?.id && (media.trailer.site || '').toLowerCase() === 'youtube' && (
                  <div className="video-embed">
                    <iframe
                      key={`trailer-${targetEp}-${playSignal}`}
                      src={`https://www.youtube-nocookie.com/embed/${media.trailer.id}?rel=0&modestbranding=1`}
                      title={`${titleOf(media)} trailer`}
                      allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )}

                {(officialForEp.length > 0 || streamingLinks.length > 0) && (
                  <div className="official-links">
                    <h3>Watch on official services</h3>
                    <ul>
                      {officialForEp.map((s, i) => (
                        <li key={`ep-${i}`}>
                          <a href={s.url} target="_blank" rel="noreferrer">{s.site || 'Official stream'} — Episode {s.episode} ↗</a>
                        </li>
                      ))}
                      {streamingLinks.map((l, i) => (
                        <li key={`ext-${i}`}>
                          <a href={l.url} target="_blank" rel="noreferrer">{l.site} (series page) ↗</a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {infoLinks.length > 0 && (
                  <div className="official-links">
                    <h3>More about this anime</h3>
                    <ul>
                      {infoLinks.slice(0, 6).map((l, i) => (
                        <li key={i}><a href={l.url} target="_blank" rel="noreferrer">{l.site} ↗</a></li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="watch-title-row">
              <div>
                <h1>
                  {titleOf(media)} <span className="watch-ep-label">Episode {targetEp}</span>
                </h1>
                {epTitle && <p className="watch-ep-title">“{epTitle}”</p>}
                <p className="watch-meta">
                  {[media.format, totalEps ? `${totalEps} episodes` : null, score ? `★ ${score}` : null]
                    .filter(Boolean).join(' · ')}
                  {media.nextAiringEpisode && targetEp >= media.nextAiringEpisode.episode - 1 && (
                    <> · Next episode airs {formatRelTime(media.nextAiringEpisode.airingAt)}</>
                  )}
                </p>
              </div>
              <Link to={`/anime/${media.id}`} className="btn btn-ghost">Details</Link>
            </div>

            {media.description && (
              <p className="watch-synopsis">{stripHtml(media.description)}</p>
            )}

            <div className="watch-nav-row">
              <button
                type="button" className="btn btn-ghost" disabled={targetEp <= 1}
                onClick={() => navigate(`/watch/${media.id}/${targetEp - 1}`)}
              >‹ Previous</button>
              <label className="autonext-toggle">
                <input
                  type="checkbox" checked={autoNext}
                  onChange={(e) => {
                    setAutoNext(e.target.checked);
                    try { localStorage.setItem(AUTONEXT_KEY, e.target.checked ? '1' : '0'); } catch { /* noop */ }
                  }}
                />
                Auto-play next episode
              </label>
              <button
                type="button" className="btn btn-primary" disabled={targetEp >= maxAired}
                title={targetEp >= maxAired && media.nextAiringEpisode ? `Episode ${targetEp + 1} airs ${formatRelTime(media.nextAiringEpisode.airingAt)}` : undefined}
                onClick={() => navigate(`/watch/${media.id}/${targetEp + 1}`)}
              >
                Next Episode ›
              </button>
            </div>
            {resume && !streamError && (
              <p className="resume-note">Resuming from {formatClock(resume.time)} — your progress saves automatically.</p>
            )}
          </div>

          <aside className="watch-side panel" aria-label="Episodes">
            <div className="panel-head">
              <h2>Episodes</h2>
              <span className="panel-sub">{totalEps || '—'} total</span>
            </div>
            {totalEps > 100 && (
              <div className="ep-jump-row">
                <button type="button" className="btn btn-ghost btn-sm" disabled={rangeStart <= 1}
                  onClick={() => navigate(`/watch/${media.id}/${Math.max(1, rangeStart - RANGE_SIZE)}`)}>‹</button>
                <span>{rangeStart}–{rangeStart + epNums.length - 1}</span>
                <button type="button" className="btn btn-ghost btn-sm" disabled={rangeStart + epNums.length > totalEps}
                  onClick={() => navigate(`/watch/${media.id}/${rangeStart + RANGE_SIZE}`)}>›</button>
              </div>
            )}
            <div className="ep-grid ep-grid-side">
              {epNums.map((n) => (
                <Link
                  key={n} to={`/watch/${media.id}/${n}`}
                  className={`ep-btn ${n === targetEp ? 'current' : ''}`}
                  aria-current={n === targetEp ? 'true' : undefined}
                >{n}</Link>
              ))}
            </div>
            <form
              className="ep-jump"
              onSubmit={(e) => {
                e.preventDefault();
                const n = Number(new FormData(e.currentTarget).get('ep'));
                if (n >= 1 && n <= totalEps) navigate(`/watch/${media.id}/${n}`);
              }}
            >
              <input name="ep" inputMode="numeric" placeholder={`Go to ep (1–${totalEps})`} aria-label="Go to episode" />
              <button type="submit" className="btn btn-primary btn-sm">Go</button>
            </form>
          </aside>
        </div>

        <MediaRail title="You May Also Like" items={recommendations} />
      </div>
    </main>
  );
}
