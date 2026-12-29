import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Pause, Play } from 'lucide-react';
import { sizedUrl } from '../lib/images.js';
import { loadSpotifyApi, spotifyTrack } from '../lib/spotify.js';
import Bi, { both } from './Bi.jsx';

// A small turntable on a member's page that plays their favourite song, either
// from an uploaded file or from a Spotify link. The site's own music fades out
// while the record plays and comes back after.
const clock = s => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
export const songTitle = song => (song?.title || song?.name || '').replace(/\.(mp3|m4a|aac|wav|ogg)$/i, '');
export const hasSong = song => Boolean(song?.url || song?.spotify);

// Pauses the site's music while the record plays, and plays it again after.
function useSiteMusic(music) {
  const site = useRef(music), resume = useRef(false);
  site.current = music;
  const hush = () => { if (!resume.current && site.current?.playing) { resume.current = true; site.current.pause(); } };
  const giveBack = () => { if (!resume.current) return; resume.current = false; site.current?.play?.(); };
  return { hush, giveBack };
}

// On a phone held upright the record sits half under the member's photo. The
// first tap draws it out and starts the song; the next one stops it and slides it
// back. A phone held sideways, or a computer, keeps the turntable as it is.
const PHONE_UPRIGHT = '(max-width: 760px) and (orientation: portrait)';
function useDock() {
  const query = typeof window !== 'undefined' ? window.matchMedia(PHONE_UPRIGHT) : null;
  const [upright, setUpright] = useState(() => Boolean(query?.matches)), [out, setOut] = useState(false);
  useEffect(() => {
    if (!query) return undefined;
    const sync = () => setUpright(query.matches);
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  return { upright, out, docked: upright && !out, setOut, className: upright ? (out ? 'is-raised' : 'is-docked') : '' };
}

function Turntable({ label, playing, title, onToggle }) {
  return (
    <button className="turntable" onClick={onToggle} aria-label={playing ? both('Pause the record', 'Dừng đĩa') : both(`Play ${title}`, `Phát ${title}`)}>
      <span className="platter" aria-hidden="true">
        <span className="record"><span className="record-label" style={label ? { backgroundImage: `url("${label}")` } : undefined} /></span>
        <span className="record-shine" />
      </span>
      <span className="tonearm" aria-hidden="true"><i /></span>
    </button>
  );
}

export default function Vinyl(props) {
  return props.song.spotify ? <SpotifyDeck {...props} /> : <FileDeck {...props} />;
}

function SpotifyDeck({ song, portrait, music }) {
  const host = useRef(null), controller = useRef(null);
  const [playing, setPlaying] = useState(false), [failed, setFailed] = useState(false);
  const { hush, giveBack } = useSiteMusic(music);
  const dock = useDock();
  const track = spotifyTrack(song.spotify), title = songTitle(song) || 'Spotify';
  useEffect(() => {
    if (!track) return undefined;
    let live = true;
    loadSpotifyApi().then(IFrameAPI => {
      if (!live || !host.current) return;
      const spot = document.createElement('div');
      host.current.replaceChildren(spot);
      IFrameAPI.createController(spot, { uri: track.uri, width: '100%', height: 80 }, c => {
        if (!live) { c.destroy(); return; }
        controller.current = c;
        c.addListener('playback_update', e => {
          const on = !e.data.isPaused;
          setPlaying(on);
          if (on) hush(); else giveBack();
        });
      });
    }).catch(() => live && setFailed(true));
    return () => {
      live = false;
      controller.current?.destroy();
      controller.current = null;
      host.current?.replaceChildren();
      giveBack();
    };
  }, [track?.uri]);
  // Spotify's player has no volume to fade, so the song starts as the record slides out.
  const toggle = () => {
    const c = controller.current;
    if (!dock.upright) { c?.togglePlay(); return; }
    if (!dock.out) { dock.setOut(true); if (!playing) c?.togglePlay(); return; }
    if (!playing) { c?.togglePlay(); return; }
    c?.togglePlay();
    dock.setOut(false);
  };
  const label = song.cover || (portrait ? sizedUrl(portrait, 320) : '');
  return (
    <div className={`vinyl vinyl-spotify ${playing ? 'is-playing' : ''} ${dock.className}`}>
      <Turntable label={label} playing={playing} title={title} onToggle={toggle} />
      <div className="vinyl-text">
        <span className="vinyl-kicker"><Bi en="Favourite song" vi="Bài hát yêu thích" /></span>
        <strong>{title}</strong>
        {song.artist && <span className="vinyl-artist">{song.artist}</span>}
        {track && <a className="text-button vinyl-link" href={track.url} target="_blank" rel="noreferrer"><ExternalLink size={15} /><Bi en="Listen on Spotify" vi="Nghe trên Spotify" /></a>}
      </div>
      <div className="vinyl-embed" ref={host} />
      {failed && <p className="vinyl-error"><Bi en="Spotify could not load here. The link above still opens the song." vi="Chưa tải được Spotify. Bạn vẫn mở bài qua link ở trên được." /></p>}
    </div>
  );
}

function FileDeck({ song, portrait, music }) {
  const audio = useRef(null), fade = useRef(0), late = useRef(0);
  const [playing, setPlaying] = useState(false), [time, setTime] = useState([0, 0]), [failed, setFailed] = useState(false);
  const { hush, giveBack } = useSiteMusic(music);
  const dock = useDock();

  useEffect(() => {
    const a = new Audio();
    a.preload = 'none';
    a.src = song.url;
    audio.current = a;
    const tick = () => setTime([a.currentTime, a.duration]);
    const end = () => { setPlaying(false); a.currentTime = 0; tick(); giveBack(); };
    a.addEventListener('timeupdate', tick);
    a.addEventListener('loadedmetadata', tick);
    a.addEventListener('ended', end);
    return () => {
      clearInterval(fade.current); clearTimeout(late.current);
      a.removeEventListener('timeupdate', tick); a.removeEventListener('loadedmetadata', tick); a.removeEventListener('ended', end);
      a.pause(); a.removeAttribute('src'); a.load();
      giveBack();
    };
  }, [song.url]);

  function ramp(to, ms, done) {
    const a = audio.current, from = a.volume, began = performance.now();
    clearInterval(fade.current);
    fade.current = setInterval(() => {
      const p = Math.min(1, (performance.now() - began) / ms);
      a.volume = from + (to - from) * p;
      if (p === 1) { clearInterval(fade.current); done?.(); }
    }, 40);
  }
  function toggle() {
    const a = audio.current;
    if (!a) return;
    clearTimeout(late.current);
    // A tucked record slides out first. Playback starts now, inside the tap (phones
    // allow sound only there), but stays silent until the record is out.
    const rising = dock.docked;
    if (rising) { dock.setOut(true); if (playing) return; }
    if (playing) {
      if (dock.upright) dock.setOut(false);
      setPlaying(false);
      ramp(0, 450, () => { a.pause(); giveBack(); });
      return;
    }
    hush();
    setFailed(false);
    a.volume = 0;
    setPlaying(true);
    a.play().then(() => { if (rising) late.current = setTimeout(() => ramp(1, 900), 650); else ramp(1, 900); }).catch(() => { setPlaying(false); setFailed(true); giveBack(); });
  }

  const [now, total] = time, title = songTitle(song);
  return (
    <div className={`vinyl ${playing ? 'is-playing' : ''} ${dock.className}`}>
      <Turntable label={portrait ? sizedUrl(portrait, 320) : ''} playing={playing} title={title} onToggle={toggle} />
      <div className="vinyl-text">
        <span className="vinyl-kicker"><Bi en="Favourite song" vi="Bài hát yêu thích" /></span>
        <strong>{title}</strong>
        {song.artist && <span className="vinyl-artist">{song.artist}</span>}
        <div className="vinyl-play">
          <button className="icon-button" onClick={toggle} aria-label={playing ? both('Pause', 'Dừng') : both('Play', 'Phát')}>{playing ? <Pause size={17} /> : <Play size={17} />}</button>
          <span className="vinyl-time"><i style={{ '--done': total ? now / total : 0 }} /><small>{clock(now)} / {clock(total)}</small></span>
        </div>
        {failed && <p className="vinyl-error"><Bi en="The record could not play. Tap to try again." vi="Đĩa chưa phát được. Chạm để thử lại." /></p>}
      </div>
    </div>
  );
}
