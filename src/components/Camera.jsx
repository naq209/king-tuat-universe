import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Camera as CameraIcon, Images, Pin, RotateCcw, Vibrate, Volume2, VolumeX, X } from 'lucide-react';
import { pair } from '../content.js';
import { arrange, fit } from '../lib/camera.js';
import { click, hush, isMuted, motor, play as sound, setMuted, visit, wake } from '../lib/cameraSound.js';
import { useHome } from '../lib/home.js';
import { reducedMotion, useDialog } from '../lib/hooks.js';
import { fallbackToOriginal, preload, sizedUrl } from '../lib/images.js';
import { read, write } from '../lib/progress.js';
import Bi, { both } from './Bi.jsx';
import { Sheen } from './Light.jsx';

/* The camera itself: gold plates, black leather, one red button. The parts that move
   are separate layers over the drawing, so pressing it redraws nothing. */
function Body({ left }) {
  const id = useId().replace(/:/g, ''), at = name => `url(#${id}${name})`;
  const stops = list => list.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />);
  return (
    <span className="camera">
      <svg viewBox="0 0 400 300" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}gold`} x2="0" y2="1">{stops([[0, '#fff3d6'], [.12, '#ecd6a8'], [.55, '#c9a96e'], [1, '#8d6c37']])}</linearGradient>
          <linearGradient id={`${id}plate`} x2="1" y2=".25">{stops([[0, '#b8975c'], [.18, '#f3e2bb'], [.4, '#d3b57d'], [.62, '#f8eacb'], [.85, '#cbab72'], [1, '#a17f47']])}</linearGradient>
          <linearGradient id={`${id}hide`} x2="0" y2="1">{stops([[0, '#372a22'], [.5, '#1d1613'], [1, '#0d0a09']])}</linearGradient>
          <linearGradient id={`${id}flash`} x2="0" y2="1">{stops([[0, '#ffffff'], [.5, '#cfd3d6'], [1, '#8e9499']])}</linearGradient>
          <linearGradient id={`${id}view`} x2="1" y2="1">{stops([[0, '#6f8099'], [.35, '#1c2430'], [.6, '#0b0f16'], [1, '#3a3350']])}</linearGradient>
          <radialGradient id={`${id}glass`} cx=".38" cy=".32" r=".8">{stops([[0, '#8f9de0'], [.2, '#4a4b96'], [.45, '#25204d'], [.72, '#0c0a1c'], [1, '#3a2038']])}</radialGradient>
          <radialGradient id={`${id}barrel`}>{stops([[.6, '#0a0908'], [.78, '#322b26'], [.9, '#14110f'], [1, '#4a3f36']])}</radialGradient>
          <pattern id={`${id}grain`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><circle cx="2" cy="2" r="1.1" fill="#fff" opacity=".055" /><circle cx="5.4" cy="5" r="1.2" fill="#000" opacity=".4" /></pattern>
        </defs>
        <rect x="64" y="10" width="272" height="34" rx="10" fill="#17110d" stroke={at('gold')} strokeWidth="2" />
        <rect x="76" y="15" width="248" height="5" rx="2.5" fill="#000" />
        <path d="M14 74h-9v26h9M386 74h9v26h-9" fill="none" stroke={at('gold')} strokeWidth="5" strokeLinejoin="round" />
        <rect x="12" y="28" width="376" height="264" rx="48" fill={at('hide')} stroke={at('gold')} strokeWidth="3" />
        <rect x="12" y="28" width="376" height="264" rx="48" fill={at('grain')} />
        <path d="M13.500 106V76a46.500 46.500 0 0 1 46.500-46.500h280a46.500 46.500 0 0 1 46.500 46.500v30z" fill={at('plate')} />
        <path d="M13 106.500h374" stroke="#6b4e22" strokeWidth="2" /><path d="M13 108.500h374" stroke="#000" strokeWidth="2" opacity=".5" />
        <path d="M34 58q8-21 32-23h268" fill="none" stroke="#fff" strokeWidth="1.600" opacity=".7" strokeLinecap="round" />
        <rect x="44" y="48" width="86" height="40" rx="10" fill="#2a2019" /><rect x="48" y="52" width="78" height="32" rx="7" fill={at('flash')} />
        <path d="M58 53v30M68 53v30M78 53v30M88 53v30M98 53v30M108 53v30M118 53v30" stroke="#6d7379" strokeWidth="1.200" opacity=".5" />
        <rect x="286" y="48" width="66" height="40" rx="12" fill="#2a2019" /><rect x="291" y="53" width="56" height="30" rx="8" fill={at('view')} /><path d="M298 60l16-5M298 67l26-10" stroke="#fff" strokeWidth="2" opacity=".4" strokeLinecap="round" />
        <circle cx="200" cy="184" r="96" fill="#000" opacity=".35" />
        <circle cx="200" cy="180" r="92" fill={at('gold')} /><circle cx="200" cy="180" r="85" fill={at('barrel')} />
        <circle cx="200" cy="180" r="78" fill="none" stroke="#5a4c40" strokeWidth="9" strokeDasharray="2.200 4.250" opacity=".75" />
        <circle cx="200" cy="180" r="66" fill="#0d0b0a" stroke="#cfae74" strokeWidth="1.500" />
        <circle cx="200" cy="180" r="50" fill={at('glass')} stroke="#000" strokeWidth="4" />
        <circle cx="200" cy="180" r="33" fill="none" stroke="#a9b4f5" strokeWidth="1" opacity=".3" />
        <ellipse cx="180" cy="157" rx="17" ry="10" fill="#fff" opacity=".6" transform="rotate(-38 180 157)" /><circle cx="223" cy="207" r="5" fill="#ffd9a0" opacity=".45" /><circle cx="214" cy="198" r="2.500" fill="#cfd6ff" opacity=".6" />
        <circle cx="62" cy="180" r="27" fill={at('gold')} /><circle cx="62" cy="180" r="21" fill="#1a0a0a" />
        <circle cx="338" cy="180" r="27" fill={at('gold')} /><circle cx="338" cy="180" r="22" fill="#f5e9cf" /><circle cx="338" cy="180" r="22" fill="none" stroke="#5e4718" strokeWidth="5" strokeDasharray="1.200 6.480" opacity=".5" />
        <path d="M44 262h312" stroke={at('gold')} strokeWidth="2" opacity=".55" strokeLinecap="round" />
      </svg>
      <em>King Tuất</em>
      <b>{left}</b>
      <i className="cam-iris" /><i className="cam-press" /><i className="cam-lamp" />
    </span>
  );
}

// On the home page: the camera lying on two photos it has already taken.
export function CameraCover({ slug, photos }) {
  return (
    <span className="cam-cover">
      {photos.slice(0, 2).map((p, i) => <span className="cam-print" key={p.id}><img className={i ? 'second' : ''} src={sizedUrl(p.storage_path, 640)} alt="" loading="lazy" decoding="async" onError={fallbackToOriginal(p.storage_path)} /></span>)}
      <span className="cam-lift" data-cover={slug}><Body left={photos.length || 12} /><Sheen /></span>
    </span>
  );
}

// One developed print on its string.
function Hung({ photo, spot, fresh, away, number, onPick }) {
  const [media, setMedia] = useState(null);
  useEffect(() => { let on = true; preload(photo.storage_path, 640).then(m => on && setMedia(m)); return () => { on = false; }; }, [photo.id]);
  if (!media) return null;
  const { width } = fit(media.ratio, spot.width, spot.height), caption = photo.caption?.trim();
  return (
    <button className={`hung ${fresh ? 'is-fresh' : ''}`} data-hung={photo.id} onClick={() => onPick(photo)} aria-label={`${both(`Photo ${number}`, `Tấm ảnh ${number}`)}${caption ? `. ${caption}` : ''}`}
      style={{ left: spot.x - width / 2, top: spot.y, width, fontSize: width / 100, '--tilt': `${spot.tilt}deg`, visibility: away ? 'hidden' : undefined }}>
      <span className="paper-print"><img src={media.src} alt="" draggable="false" style={{ aspectRatio: media.ratio }} /></span><i className="peg" />
    </button>
  );
}

const T = (x, y, scale, turn = 0) => `translate(${x}px,${y}px) scale(${scale}) rotate(${turn}deg)`;
const DEVELOP = 7500;
// How far the paper is out at each moment. The motor's sound follows it too.
const PUSHES = [[0, 0], [.2, .17], [.3, .24], [.52, .52], [.62, .58], [.85, .9], [1, .98]], PUSH_TIME = 1500;

export default function InstantCamera({ album, photos, trial = false, onClose, leaving, onGone }) {
  const key = `kt-camera-${album.slug}`;
  const root = useRef(null), cam = useRef(null), print = useRef(null), paper = useRef(null), feed = useRef(null), flash = useRef(null), films = useRef([]);
  const alive = useRef(true), away = useRef(false), arrival = useRef(null), developing = useRef([]), home = useHome(album.slug);
  const [size, setSize] = useState(null), [flying, setFlying] = useState(true), [homing, setHoming] = useState(false);
  // Kept by photo, so photos added later are simply more film.
  const [seen, setSeen] = useState(() => new Set((!trial && read(key).seen) || []));
  // rest → waiting (for the photo) → shooting → developing → ready → going
  const [phase, setPhase] = useState('rest'), [held, setHeld] = useState(null), [fresh, setFresh] = useState(null);
  const [full, setFull] = useState(() => photos.every(p => seen.has(p.id))), [ended, setEnded] = useState(false);
  const [quiet, setQuiet] = useState(isMuted);
  const toggleSound = () => { wake(); setMuted(!quiet); setQuiet(!quiet); };

  const count = photos.filter(p => seen.has(p.id)).length, next = photos.find(p => !seen.has(p.id));
  const place = useMemo(() => size && arrange(size.w, size.h, photos.length), [size, photos.length]);
  const hanging = useMemo(() => {
    const spots = new Map();
    if (place) photos.forEach((p, i) => seen.has(p.id) && spots.set(i % place.places, { photo: p, number: i + 1 }));
    return [...spots];
  }, [place, photos, seen]);
  const spotOf = photo => place.spots[photos.indexOf(photo) % place.places];
  const big = held && place && fit(held.media.ratio, place.big.width, place.big.height);
  const tilt = held ? (photos.indexOf(held.photo) % 3 - 1) * 1.4 : 0;

  useDialog(root);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  // Sound is made ready once the camera has landed, so the flight stays smooth.
  useEffect(() => (flying ? undefined : visit()), [flying]);
  useEffect(() => { if (!trial) write(key, { seen: [...seen] }); }, [seen]);
  useEffect(() => { if (next) preload(next.storage_path); }, [next]);
  useLayoutEffect(() => {
    const measure = () => { const { clientWidth: w, clientHeight: h } = root.current; if (!away.current) setSize(old => (old && old.w === w && old.h === h ? old : { w, h })); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  /* ---- Picked up from the page, and put back ---- */
  const time = ms => (reducedMotion() ? 1 : ms);
  const still = () => !alive.current || away.current;
  function carry(at, options) {
    if (!at) return cam.current.animate([{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { ...options, duration: Math.min(options.duration, 700) });
    const { x, y, width, height } = place.cam, dx = at.x - x - width / 2, dy = at.y - y - height / 2, s = at.width / width;
    return cam.current.animate([
      { transform: T(dx, dy, s, at.angle) },
      { transform: T(dx * .42, dy * .5 - 46, s + (1.06 - s) * .62, at.angle * -.6), offset: .55 },
      { transform: 'none' },
    ], options);
  }
  useLayoutEffect(() => {
    if (!place || arrival.current) return;
    const trip = arrival.current = carry(home.take(), { duration: time(1150), easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both' });
    trip.finished.then(() => { if (still()) return; trip.cancel(); setFlying(false); }, () => {});
  }, [place]);
  useEffect(() => {
    if (!leaving || away.current) return;
    away.current = true; hush();
    (async () => {
      if (!place) return onGone();
      setEnded(false); setHoming(true);
      print.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: time(260), fill: 'forwards' });
      let trip = arrival.current;
      if (flying) trip.reverse();
      else {
        const at = home.locate();
        // Give the page underneath a moment to be painted.
        await new Promise(resolve => setTimeout(resolve, time(240)));
        if (!alive.current) return;
        setFlying(true);
        trip = carry(at, { duration: time(1050), easing: 'cubic-bezier(.45,.05,.25,1)', direction: 'reverse', fill: 'both' });
      }
      await trip.finished.catch(() => {});
      home.show();
      if (alive.current) onGone();
    })();
  }, [leaving]);

  /* ---- Taking a photo ---- */
  const part = (name, frames, options) => cam.current.querySelector(name).animate(frames, options);
  async function shoot() {
    if (flying || away.current || phase !== 'rest' || ended || !next) return;
    const photo = next;
    setPhase('waiting'); setFresh(null);
    navigator.vibrate?.(18); wake(); sound(click, .06);
    part('.cam-press', [{ transform: 'none' }, { transform: 'scale(.8)', offset: .3 }, { transform: 'none' }], { duration: time(320) });
    part('.cam-iris', [{ transform: 'scale(0)' }, { transform: 'scale(1)', offset: .4 }, { transform: 'scale(1)', offset: .55 }, { transform: 'scale(0)' }], { duration: time(340), delay: time(60) });
    part('.camera', [{ transform: 'none' }, { transform: 'translateY(5px) scale(.985)', offset: .25 }, { transform: 'none' }], { duration: time(420), easing: 'ease-out' });
    if (!reducedMotion()) {
      part('.cam-lamp', [{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 0 }], { duration: 750, delay: 110, easing: 'ease-out' });
      flash.current.animate([{ opacity: 0 }, { opacity: .85, offset: .09 }, { opacity: 0 }], { duration: 800, delay: 110, easing: 'ease-out' });
    }
    const [media] = await Promise.all([preload(photo.storage_path), new Promise(r => setTimeout(r, time(560)))]);
    if (still()) return;
    setHeld({ photo, media, isNew: true }); setPhase('shooting');
  }
  function pick(photo) {
    if (flying || away.current || phase !== 'rest' || ended) return;
    setPhase('waiting'); setFresh(null);
    preload(photo.storage_path).then(media => { if (still()) return; setHeld({ photo, media, isNew: false }); setPhase('shooting'); });
  }

  // How the print looks when it hangs, as a transform of the big one.
  const onString = () => {
    const spot = spotOf(held.photo), { width, height } = fit(held.media.ratio, spot.width, spot.height), turn = spot.tilt * Math.PI / 180;
    return T(spot.x - Math.sin(turn) * height / 2 - place.w / 2, spot.y + Math.cos(turn) * height / 2 - place.middle, width / big.width, spot.tilt);
  };
  useLayoutEffect(() => {
    if (!held) return;
    let on = true;
    const el = print.current, rest = T(0, 0, 1, tilt), play = (frames, options) => { const a = el.animate(frames, { fill: 'both', ...options }); return a.finished.then(() => a, () => a); };
    (async () => {
      if (!held.isNew) {
        const a = await play([{ transform: onString() }, { transform: rest }], { duration: time(750), easing: 'cubic-bezier(.3,.7,.2,1)' });
        a.cancel(); if (on && !away.current) setPhase('ready');
        return;
      }
      // The chemistry starts as the paper leaves the camera: a grey-green veil thins
      // out first, then a warm one, so the picture surfaces slowly.
      const slow = [[1, 1, .72, .3, 0], [1, .95, .8, .42, 0]];
      developing.current = films.current.map((film, i) => film.animate(slow[i].map(opacity => ({ opacity })), { duration: time(DEVELOP), delay: time(1500), fill: 'both', easing: 'linear' }));
      const { cam: c, slot, middle } = place, s = Math.min(c.width * .58 / big.width, Math.max(60, slot - place.head * .4) / big.height), tall = big.height * s;
      const y = part => T(0, slot + tall / 2 - tall * part - middle, s);
      feed.current.style.cssText = `height:${slot}px;overflow:hidden`;
      // The little motor pushes unevenly.
      if (!reducedMotion()) sound(motor, 0, PUSH_TIME / 1000, PUSHES);
      const out = await play(PUSHES.map(([offset, part]) => ({ offset, transform: y(part) })), { duration: time(PUSH_TIME), easing: 'linear' });
      if (!on) return;
      await new Promise(r => setTimeout(r, time(220)));
      if (!on || away.current) return;
      feed.current.style.cssText = '';
      const up = await play([{ transform: y(.98) }, { transform: T(0, (slot - tall / 2 - middle) * .5 - 24, s + (1 - s) * .45, tilt * -2), offset: .45 }, { transform: rest }], { duration: time(1000), easing: 'cubic-bezier(.4,.1,.2,1)' });
      if (!on) return;
      out.cancel(); up.cancel();
      if (away.current) return;
      setPhase('developing');
      await Promise.all(developing.current.map(a => a.finished)).catch(() => {});
      if (on && !away.current) setPhase('ready');
    })();
    return () => { on = false; };
  }, [held]);

  const shake = () => {
    developing.current.forEach(a => a.updatePlaybackRate(Math.min(6, a.playbackRate * 2.2)));
    navigator.vibrate?.([12, 40, 12]);
    paper.current.animate([0, -7, 6, -5, 4, -2, 0].map((r, i) => ({ transform: `translateX(${r * 1.8}px) rotate(${r}deg)` , offset: i / 6 })), { duration: time(620), easing: 'ease-in-out' });
  };
  async function hang() {
    if (phase !== 'ready') return;
    setPhase('going');
    const photo = held.photo, isNew = held.isNew;
    await preload(photo.storage_path, 640);
    if (still() || !print.current) return;
    await print.current.animate([{ transform: T(0, 0, 1, tilt) }, { transform: onString() }], { duration: time(820), easing: 'cubic-bezier(.5,0,.2,1)', fill: 'both' }).finished.catch(() => {});
    if (still()) return;
    const after = new Set([...seen, photo.id]);
    setFresh(photo.id); setSeen(after); setHeld(null); setPhase('rest');
    if (!isNew || !photos.every(p => after.has(p.id))) return;
    // The last one: the lights come up over the whole wall, then the words.
    setTimeout(() => { if (!still()) setFull(true); }, time(900));
    setTimeout(() => { if (!still() && !busy.current) setEnded(true); }, time(3800));
  }
  // Put away before it has developed: it does not count, the camera takes it again.
  async function drop() {
    if (phase === 'ready') return hang();
    if (phase !== 'developing') return;
    setPhase('going');
    await print.current.animate([{ transform: T(0, 0, 1, tilt), opacity: 1 }, { transform: T(0, 160, .7, 6), opacity: 0 }], { duration: time(380), easing: 'ease-in', fill: 'both' }).finished.catch(() => {});
    if (still()) return;
    setHeld(null); setPhase('rest');
  }
  const busy = useRef(false);
  busy.current = phase !== 'rest';

  const forward = () => {
    if (away.current || flying || ended) return;
    if (phase === 'developing') shake();
    else if (phase === 'ready') hang();
    else if (phase === 'rest') next ? shoot() : setEnded(true);
  };
  const restart = () => { setEnded(false); setFull(false); setFresh(null); setSeen(new Set()); };
  const actions = useRef({});
  actions.current = { forward, escape: () => { if (away.current) return; ended ? setEnded(false) : held ? drop() : onClose(); } };
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); actions.current.escape(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); if (!e.repeat) actions.current.forward(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const name = pair(album.title), caption = held?.photo.caption?.trim();
  const label = phase === 'developing' ? ['Shake it', 'Lắc cho nhanh hiện', Vibrate]
    : phase === 'ready' || phase === 'going' ? held?.isNew ? ['Hang it up', 'Treo lên dây', Pin] : ['Hang it back', 'Treo lại chỗ cũ', Pin]
    : next || phase !== 'rest' ? ['Take a photo', 'Bấm máy', CameraIcon] : ['Look at the wall', 'Ngắm cả bức tường', Images];
  const Icon = label[2], idle = !flying && phase === 'rest' && !ended;
  const state = `${flying ? 'is-flying' : ''} ${leaving ? 'is-leaving' : ''} ${homing ? 'is-homing' : ''} ${full ? 'is-full' : ''} ${ended ? 'is-ended' : ''} ${held && phase !== 'shooting' && phase !== 'going' ? 'is-holding' : ''}`;

  return (
    <div className={`cam-view ${state}`} ref={root} role="dialog" aria-modal="true" aria-label={name.en} tabIndex={-1}>
      <div className="view-back" />
      {place && (
        <>
          <div className="cam-room">
            <div className="cam-table" style={{ top: place.cam.y + place.cam.height * .86 }} />
            <svg className="cam-strings" viewBox={`0 0 ${place.w} ${place.h}`} aria-hidden="true">{place.lines.map(d => <path key={d} d={d} />)}</svg>
            <div className="cam-lights" aria-hidden="true">{place.bulbs.map((b, i) => <i key={i} style={{ left: b.x, top: b.y }} />)}</div>
            <div inert={idle ? undefined : ''}>
              {hanging.map(([slot, { photo, number }]) => <Hung key={photo.id} photo={photo} spot={place.spots[slot]} number={number} fresh={fresh === photo.id} away={held?.photo === photo} onPick={pick} />)}
            </div>
            <div className="cam-shadow" style={{ left: place.cam.x - place.cam.width * .1, top: place.cam.y + place.cam.height * .9, width: place.cam.width * 1.2, height: place.cam.height * .2 }} />
          </div>
          <div className="cam-dim" />
          <button className="cam-place" ref={cam} style={{ left: place.cam.x, top: place.cam.y, width: place.cam.width, height: place.cam.height }} onClick={shoot} disabled={!idle || !next} aria-label={both('Press the shutter', 'Bấm máy')}><Body left={photos.length - count - (held?.isNew ? 1 : 0)} /></button>
          <div className="cam-feed" ref={feed}>
            {held && (
              <figure className="cam-held" ref={print} key={held.photo.id} onClick={forward} style={{ left: place.w / 2 - big.width / 2, top: place.middle - big.height / 2, width: big.width, height: big.height, fontSize: big.width / 100, transform: T(0, 0, 1, tilt) }}>
                <div className="paper-print" ref={paper}>
                  <span className="cam-photo" style={{ aspectRatio: held.media.ratio }}>
                    <img src={held.media.src} alt={caption || name.en} decoding="sync" draggable="false" />
                    {held.isNew && [0, 1].map(i => <i key={i} ref={el => { if (el) films.current[1 - i] = el; }} />)}
                  </span>
                  {caption && <figcaption className={`${caption.length > 26 ? 'long' : ''} ${phase === 'ready' || phase === 'going' ? 'on' : ''}`}><span>{caption}</span></figcaption>}
                </div>
              </figure>
            )}
          </div>
        </>
      )}
      <div className="cam-flash" ref={flash} aria-hidden="true" />
      <header className="view-top">
        <h2><Bi {...name} /></h2>
        <div className="view-controls">
          <button className="icon-button" onClick={toggleSound} aria-label={quiet ? both('Turn the camera sound on', 'Bật tiếng máy ảnh') : both('Turn the camera sound off', 'Tắt tiếng máy ảnh')} title={quiet ? both('Sound on', 'Bật tiếng') : both('Sound off', 'Tắt tiếng')}>{quiet ? <VolumeX size={19} /> : <Volume2 size={19} />}</button>
          <button className="icon-button" onClick={onClose} aria-label={both('Close the camera', 'Cất máy ảnh')}><X size={20} /></button>
        </div>
      </header>
      <span />
      <footer className="view-bottom">
        <span className="view-count">{count} / {photos.length}</span>
        <button className="button button-gold" onClick={forward} disabled={flying || ended || ['waiting', 'shooting', 'going'].includes(phase)}><span className="two"><Bi en={label[0]} vi={label[1]} /></span><Icon size={18} /></button>
        <span className="view-hint">{trial ? <Bi en="A trial roll with borrowed photos" vi="Cuộn phim thử, ảnh mượn từ album khác" /> : next ? <Bi en="Every shot is a surprise" vi="Bấm rồi mới biết ra tấm nào" /> : <Bi en="The roll is finished" vi="Hết phim rồi" />}</span>
      </footer>
      {ended && (
        <div className="view-end">
          <h3><Bi en={<>Out of film. <em>Never out of moments.</em></>} vi="Phim thì hết, chuyện để chụp thì còn dài." /></h3>
          <div>
            <button className="button" onClick={restart}><RotateCcw size={16} /><span className="two"><Bi en="Load a new roll" vi="Lắp cuộn phim mới" /></span></button>
            <button className="button button-gold" onClick={onClose}><span className="two"><Bi en="Put the camera down" vi="Cất máy ảnh" /></span></button>
          </div>
        </div>
      )}
    </div>
  );
}
