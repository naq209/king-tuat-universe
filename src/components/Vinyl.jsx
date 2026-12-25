import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { sizedUrl } from '../lib/images.js';
import Bi, { both } from './Bi.jsx';

// A small turntable on a member's page that plays their favourite song.
// The site's own music fades out while the record plays and comes back after.
const clock = s => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
export const songTitle = song => (song?.title || song?.name || '').replace(/\.(mp3|m4a|aac|wav|ogg)$/i, '');

export default function Vinyl({ song, portrait, music }) {
  const audio = useRef(null), resume = useRef(false), fade = useRef(0);
  const [playing, setPlaying] = useState(false), [time, setTime] = useState([0, 0]), [failed, setFailed] = useState(false);
  const site = useRef(music);
  site.current = music;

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
      clearInterval(fade.current);
      a.removeEventListener('timeupdate', tick); a.removeEventListener('loadedmetadata', tick); a.removeEventListener('ended', end);
      a.pause(); a.removeAttribute('src'); a.load();
      giveBack();
    };
  }, [song.url]);

  function giveBack() {
    if (!resume.current) return;
    resume.current = false;
    site.current?.play?.();
  }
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
    if (playing) {
      setPlaying(false);
      ramp(0, 450, () => { a.pause(); giveBack(); });
      return;
    }
    if (site.current?.playing) { resume.current = true; site.current.pause(); }
    setFailed(false);
    a.volume = 0;
    setPlaying(true);
    a.play().then(() => ramp(1, 900)).catch(() => { setPlaying(false); setFailed(true); giveBack(); });
  }

  const [now, total] = time, title = songTitle(song);
  const label = portrait ? sizedUrl(portrait, 320) : '';
  return (
    <div className={`vinyl ${playing ? 'is-playing' : ''}`}>
      <button className="turntable" onClick={toggle} aria-label={playing ? both('Pause the record', 'Dừng đĩa') : both(`Play ${title}`, `Phát ${title}`)}>
        <span className="platter" aria-hidden="true">
          <span className="record">
            <span className="record-label" style={label ? { backgroundImage: `url("${label}")` } : undefined} />
          </span>
          <span className="record-shine" />
        </span>
        <span className="tonearm" aria-hidden="true"><i /></span>
      </button>
      <div className="vinyl-text">
        <span className="vinyl-kicker"><Bi en="Favourite song" vi="Bài hát yêu thích" /></span>
        <strong>{title}</strong>
        <div className="vinyl-play">
          <button className="icon-button" onClick={toggle} aria-label={playing ? both('Pause', 'Dừng') : both('Play', 'Phát')}>{playing ? <Pause size={17} /> : <Play size={17} />}</button>
          <span className="vinyl-time"><i style={{ '--done': total ? now / total : 0 }} /><small>{clock(now)} / {clock(total)}</small></span>
        </div>
        {failed && <p className="vinyl-error"><Bi en="The record could not play. Tap to try again." vi="Đĩa chưa phát được. Chạm để thử lại." /></p>}
      </div>
    </div>
  );
}
