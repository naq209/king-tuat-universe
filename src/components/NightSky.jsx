import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Sparkles, X } from 'lucide-react';
import { pair } from '../content.js';
import { useHome } from '../lib/home.js';
import { reducedMotion, useDialog } from '../lib/hooks.js';
import { preload } from '../lib/images.js';
import { read, write } from '../lib/progress.js';
import { drawSky, placeStars, starBox } from '../lib/sky.js';
import Postcards from './Postcards.jsx';
import Bi, { both } from './Bi.jsx';

/* A window on the home page that opens onto a whole night sky. The window grows
   until its frame has left the screen; closing pulls the sky back inside it. */
const Frame = () => <span className="window-frame" aria-hidden="true"><i /><i /></span>;

export function SkyCover({ slug, count }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    // The very sky the viewer shows, cropped to the window.
    const canvas = ref.current, W = window.innerWidth, H = window.innerHeight, w = canvas.offsetWidth, h = canvas.offsetHeight;
    const k = Math.max(w / W, h / H) * Math.min(2, window.devicePixelRatio || 1), sharp = Math.max(1, k);
    const sky = drawSky(W, H, sharp, placeStars(Array(count).fill(0)).stars);
    canvas.width = Math.round(w * Math.min(2, window.devicePixelRatio || 1)); canvas.height = Math.round(h * canvas.width / w);
    const ctx = canvas.getContext('2d'), scale = k / sharp;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sky, (canvas.width - sky.width * scale) / 2, (canvas.height - sky.height * scale) / 2, sky.width * scale, sky.height * scale);
  }, [count]);
  return <span className="sky-cover" data-cover={slug}><canvas ref={ref} /><Frame /></span>;
}

const smooth = t => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const mix = (a, b, t) => a + (b - a) * t;
// Keyframes for the opening (a growing arch), the sky seen through it, and the
// frame. The arch is stretched and the sky inside unstretched by the same amount,
// so only transforms change and nothing is redrawn on the way.
function passage(spot, W, H) {
  const port = [], world = [], frame = [], steps = 90;
  const from = { x: spot.x - spot.width / 2, y: spot.y - spot.height / 2, w: spot.width, h: spot.height };
  const to = { x: -W * .3, y: -H * .32, w: W * 1.6, h: H * 1.5 };
  const start = Math.max(from.w / W, from.h / H);
  for (let i = 0; i <= steps; i++) {
    const e = smooth(i / steps), x = mix(from.x, to.x, e), y = mix(from.y, to.y, e), w = mix(from.w, to.w, e), h = mix(from.h, to.h, e);
    // What the arch shows of the screen; the sky must always reach its edges.
    const left = Math.max(0, x), top = Math.max(0, y), right = Math.min(W, x + w), bottom = Math.min(H, y + h);
    const m = Math.min(1, Math.max(mix(start, 1, e), (right - left) / W, (bottom - top) / H));
    const hold = (middle, size, a, b) => Math.max(b - size, Math.min(a, middle - size / 2));
    const gx = hold(mix(spot.x, W / 2, e), W * m, left, right), gy = hold(mix(spot.y, H / 2, e), H * m, top, bottom);
    const sx = w / W, sy = h / H;
    port.push({ transform: `translate(${x}px,${y}px) scale(${sx},${sy})` });
    world.push({ transform: `translate(${(gx - x) / sx}px,${(gy - y) / sy}px) scale(${m / sx},${m / sy})` });
    frame.push({ transform: `translate(${x}px,${y}px) scale(${w / from.w},${h / from.h})`, opacity: Math.max(0, 1 - Math.max(0, e - .25) * 2.2) });
  }
  return { port, world, frame, arch: from.w / 2 / from.h * 100 };
}

export default function NightSky({ album, photos, trial = false, onClose, leaving, onGone }) {
  const { stars, links } = useMemo(() => placeStars(photos), [photos]);
  const holding = useMemo(() => stars.filter(s => s.photos.length), [stars]);
  const key = `kt-sky-${album.slug}`;
  const root = useRef(null), world = useRef(null), port = useRef(null), frame = useRef(null), canvas = useRef(null);
  const alive = useRef(true), away = useRef(false), arrival = useRef(null), home = useHome(album.slug);
  const [size, setSize] = useState(null), [spot, setSpot] = useState(null);
  const [flying, setFlying] = useState(true), [homing, setHoming] = useState(false);
  // Kept by photo, so adding photos later never unlights the wrong star.
  const [seen, setSeen] = useState(() => new Set((!trial && read(key).seen) || []));
  const [viewing, setViewing] = useState(null), [ended, setEnded] = useState(false), [whole, setWhole] = useState(false);

  const isLit = s => s.photos.length > 0 && s.photos.every(p => seen.has(p.id));
  const done = holding.every(isLit);
  const lit = useMemo(() => {
    const out = new Set(stars.filter(s => done || isLit(s)).map(s => s.id));
    // Empty stars wake as soon as a neighbour is lit.
    const near = links.flatMap(l => [[l.from, l.to], [l.to, l.from]]).filter(([a, b]) => out.has(a) && !stars.find(s => s.id === b).photos.length).map(([, b]) => b);
    near.forEach(id => out.add(id));
    return out;
  }, [stars, links, seen]);
  const next = holding.find(s => !isLit(s)), count = holding.filter(isLit).length;

  useDialog(root);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { if (!trial) write(key, { seen: [...seen] }); }, [seen]);
  useEffect(() => { if (next) preload(next.photos[0].storage_path); }, [next]);

  useLayoutEffect(() => {
    const measure = () => {
      if (away.current) return;
      const { clientWidth: w, clientHeight: h } = root.current;
      setSize(old => (old && old.w === w && old.h === h ? old : { w, h }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (!size) return;
    const sky = drawSky(size.w, size.h, Math.min(window.devicePixelRatio || 1, 2400 / Math.max(size.w, size.h)));
    canvas.current.width = sky.width; canvas.current.height = sky.height;
    canvas.current.getContext('2d').drawImage(sky, 0, 0);
  }, [size]);

  function travel(at, options) {
    if (!at) return [root.current.animate([{ opacity: 0 }, { opacity: 1 }], { ...options, duration: Math.min(options.duration, 600) })];
    const way = passage(at, size.w, size.h);
    port.current.style.borderRadius = `50% 50% 0 0 / ${way.arch}% ${way.arch}% 0 0`;
    Object.assign(frame.current.style, { width: `${at.width}px`, height: `${at.height}px` });
    return [[port, way.port], [world, way.world], [frame, way.frame]].map(([ref, frames]) => ref.current.animate(frames, options));
  }
  const ended_ = animations => Promise.all(animations.map(a => a.finished)).catch(() => {});
  useLayoutEffect(() => {
    if (!size || arrival.current) return;
    const at = home.take();
    setSpot(at);
    const animations = arrival.current = travel(at, { duration: reducedMotion() ? 1 : 1700, fill: 'both' });
    ended_(animations).then(() => {
      if (!alive.current || away.current) return;
      animations.forEach(a => a.cancel()); setFlying(false);
    });
  }, [size]);
  useEffect(() => {
    if (!leaving || away.current) return;
    away.current = true;
    (async () => {
      if (!size) return onGone();
      setViewing(null); setEnded(false);
      let animations = arrival.current;
      if (flying) { animations.forEach(a => a.reverse()); setHoming(true); }
      else {
        const at = home.locate();
        // Give the page underneath a moment to be painted.
        await new Promise(resolve => setTimeout(resolve, reducedMotion() ? 0 : 200));
        if (!alive.current) return;
        setSpot(at); setFlying(true); setHoming(true);
        animations = travel(at, { duration: reducedMotion() ? 1 : 1500, direction: 'reverse', fill: 'both' });
      }
      await ended_(animations);
      home.show();
      if (!alive.current) return;
      if (spot || !flying) await root.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reducedMotion() ? 1 : 180, fill: 'both' }).finished.catch(() => {});
      if (alive.current) onGone();
    })();
  }, [leaving]);

  const look = star => { if (!flying && !away.current && !viewing && !ended && star?.photos.length) { setWhole(false); setViewing(star); } };
  const finish = useCallback(all => {
    const star = viewing;
    setViewing(null);
    if (!all || !star || away.current) return;
    const after = new Set([...seen, ...star.photos.map(p => p.id)]);
    const last = after.size > seen.size && holding.every(s => s.photos.every(p => after.has(p.id)));
    setSeen(after);
    if (last) setTimeout(() => { if (alive.current && !away.current) setWhole(true); }, 900);
  }, [viewing, seen, holding]);
  // Everything joined: let the shape be seen by itself before any words.
  useEffect(() => {
    if (!whole) return;
    const timer = setTimeout(() => alive.current && !away.current && setEnded(true), 4200);
    return () => clearTimeout(timer);
  }, [whole]);
  const forward = () => { if (next) look(next); else if (!flying && !viewing) setEnded(true); };
  const restart = () => { setEnded(false); setWhole(false); setSeen(new Set()); };

  const actions = useRef({});
  actions.current = { forward, escape: () => !away.current && (ended ? setEnded(false) : onClose()) };
  useEffect(() => {
    if (viewing) return;
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); actions.current.escape(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); actions.current.forward(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewing]);

  const name = pair(album.title), box = size && starBox(size.w, size.h);
  const at = s => ({ x: box.left + s.x * box.width, y: box.top + s.y * box.height });
  const byId = useMemo(() => new Map(stars.map(s => [s.id, s])), [stars]);
  const state = `${viewing ? 'is-viewing' : ''} ${flying ? 'is-flying' : ''} ${leaving ? 'is-leaving' : ''} ${homing ? 'is-homing' : ''} ${whole || (done && !viewing) ? 'is-whole' : ''}`;

  return (
    <div className={`sky-view ${state}`} ref={root} role="dialog" aria-modal="true" aria-label={name.en} tabIndex={-1}>
      <div className="view-back" />
      <div className="sky-port" ref={port}>
        <div className="sky-world" ref={world}>
          <canvas ref={canvas} />
          <div className="sky-twinkle" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ left: `${(i * 61.8 + 7) % 100}%`, top: `${(i * 38.2 + 5) % 68}%`, animationDelay: `${-i * 1.7}s` }} />)}</div>
          <span className="sky-meteor" aria-hidden="true" />
          {box && (
            <div inert={flying || viewing || ended ? '' : undefined}>
              {links.map(l => {
                const a = at(byId.get(l.from)), b = at(byId.get(l.to)), gap = 13, length = Math.hypot(b.x - a.x, b.y - a.y);
                return <span key={l.id} className={`sky-line ${lit.has(l.from) && lit.has(l.to) ? 'on' : ''}`} style={{ left: a.x, top: a.y, width: Math.max(0, length - gap * 2), transform: `rotate(${Math.atan2(b.y - a.y, b.x - a.x)}rad) translateX(${gap}px)` }}><i /></span>;
              })}
              {stars.map((s, i) => {
                const p = at(s), place = { left: p.x, top: p.y, '--i': i };
                if (!s.photos.length) return <span key={s.id} className={`star faint ${lit.has(s.id) ? 'lit' : ''}`} style={place} aria-hidden="true"><b /></span>;
                const number = holding.indexOf(s) + 1;
                return (
                  <button key={s.id} data-stop={s.id} className={`star ${isLit(s) ? 'lit' : ''} ${next === s ? 'next' : ''}`} style={place} onClick={() => look(s)}
                    aria-label={`${both(`Star ${number}`, `Ngôi sao ${number}`)}. ${isLit(s) ? both('Seen', 'Đã xem') : both('Not seen yet', 'Chưa xem')}`}><b /></button>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <div className="sky-frame" ref={frame}>{flying && spot && <Frame />}</div>
      <header className="view-top">
        <h2><Bi {...name} /></h2>
        <button className="icon-button" onClick={onClose} aria-label={both('Close the window', 'Đóng cửa sổ')}><X size={20} /></button>
      </header>
      <span />
      <footer className="view-bottom">
        <span className="view-count">{count} / {holding.length}</span>
        <button className="button button-gold" onClick={forward} disabled={flying}><span className="two">{next ? <Bi en={count ? 'Next star' : 'First star'} vi={count ? 'Sao tiếp theo' : 'Ngôi sao đầu tiên'} /> : <Bi en="The end" vi="Đoạn kết" />}</span>{next ? <Sparkles size={17} /> : <ArrowRight size={18} />}</button>
        <span className="view-hint">{trial ? <Bi en="A trial sky with borrowed photos" vi="Bầu trời thử, ảnh mượn từ album khác" /> : next ? <Bi en="Tap a star to open its photo" vi="Chạm vào ngôi sao để mở ảnh" /> : <Bi en="Every star is lit" vi="Các vì sao đã sáng hết" />}</span>
      </footer>
      {viewing && <Postcards key={viewing.id} stop={viewing} root={root} done={['Done, back to the sky', 'Xem xong, về bầu trời']} onDone={finish} />}
      {ended && (
        <div className="view-end">
          <h3><Bi en={<>The night ended. <em>The talking never did.</em></>} vi="Đêm nào rồi cũng sáng, chuyện chúng mình thì chưa hết." /></h3>
          <div>
            <button className="button" onClick={restart}><RotateCcw size={16} /><span className="two"><Bi en="Another night" vi="Thêm một đêm nữa" /></span></button>
            <button className="button button-gold" onClick={onClose}><span className="two"><Bi en="Close the window" vi="Khép cửa sổ lại" /></span></button>
          </div>
        </div>
      )}
    </div>
  );
}
