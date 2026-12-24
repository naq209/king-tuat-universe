import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles, X } from 'lucide-react';
import { pair } from '../content.js';
import { useHome } from '../lib/home.js';
import { reducedMotion, useDialog } from '../lib/hooks.js';
import { preload } from '../lib/images.js';
import { read, write } from '../lib/progress.js';
import { drawDust, placeStars, schedule, skyLayers, starBox, starImage, starSprite } from '../lib/sky.js';
import Postcards from './Postcards.jsx';
import Bi, { both } from './Bi.jsx';

/* A window on the home page that opens onto a whole night sky. The window grows
   until its frame has left the screen; closing pulls the sky back inside it. */
const Frame = () => <span className="window-frame" aria-hidden="true"><i /><i /></span>;

export function SkyCover({ slug, count }) {
  const ref = useRef(null);
  useEffect(() => {
    // The very sky the viewer shows, cropped to the window. Drawn when the page has
    // a quiet moment, and kept so that opening does not have to draw it again.
    const draw = () => {
      const canvas = ref.current, W = document.documentElement.clientWidth, H = window.innerHeight, w = canvas?.offsetWidth, h = canvas?.offsetHeight;
      if (!w) return;
      const { far, near, front } = skyLayers(W, H), dpr = Math.min(2, window.devicePixelRatio || 1), scale = Math.max(w / W, h / H) * dpr;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d'), left = (canvas.width - W * scale) / 2, top = (canvas.height - H * scale) / 2, box = starBox(W, H);
      ctx.imageSmoothingQuality = 'high';
      [far, near].forEach(layer => ctx.drawImage(layer, left, top, W * scale, H * scale));
      placeStars(Array(count).fill(0)).stars.filter(s => s.photos.length).forEach((s, i) => {
        const r = 30 * scale + 7 * dpr;
        ctx.drawImage(starSprite(i % 3), left + (box.left + s.x * box.width) * scale - r, top + (box.top + s.y * box.height) * scale - r, r * 2, r * 2);
      });
      ctx.drawImage(front, left, top, W * scale, H * scale);
    };
    const idle = window.requestIdleCallback ? requestIdleCallback(draw, { timeout: 1500 }) : setTimeout(draw, 300);
    return () => (window.cancelIdleCallback ? cancelIdleCallback(idle) : clearTimeout(idle));
  }, [count]);
  return <span className="sky-cover" data-cover={slug}><canvas ref={ref} /><Frame /></span>;
}

// Stardust between two stars. A spark runs ahead and the dust appears behind it.
function Dust({ length, seed }) {
  const ref = useRef(null);
  useLayoutEffect(() => { drawDust(ref.current, length, seed); }, [length]);
  return <><span className="dust"><canvas ref={ref} /></span><i className="spark" /><i className="glint" /></>;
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
  const root = useRef(null), world = useRef(null), port = useRef(null), frame = useRef(null), layers = useRef([]);
  const alive = useRef(true), away = useRef(false), arrival = useRef(null), home = useHome(album.slug);
  const [size, setSize] = useState(null), [spot, setSpot] = useState(null);
  const [flying, setFlying] = useState(true), [homing, setHoming] = useState(false);
  // Kept by photo, so adding photos later never unlights the wrong star.
  const [seen, setSeen] = useState(() => new Set((!trial && read(key).seen) || []));
  const [viewing, setViewing] = useState(null), [ended, setEnded] = useState(false);
  const holdsAll = set => holding.every(s => s.photos.every(p => set.has(p.id)));
  // The stars stay apart until every photo has been seen: '' → 'drawing' → 'joined'.
  const [shape, setShape] = useState(() => (holding.length && holdsAll(seen) ? 'joined' : ''));

  const isLit = s => s.photos.length > 0 && s.photos.every(p => seen.has(p.id));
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
    const { far, near, front } = skyLayers(size.w, size.h);
    [far, near, front].forEach((from, i) => {
      const to = layers.current[i];
      to.width = from.width; to.height = from.height; to.getContext('2d').drawImage(from, 0, 0);
    });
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

  const look = star => { if (!flying && !away.current && !viewing && !ended && shape !== 'drawing' && star?.photos.length) setViewing(star); };
  const finish = useCallback(all => {
    const star = viewing;
    setViewing(null);
    if (!all || !star || away.current) return;
    const after = new Set([...seen, ...star.photos.map(p => p.id)]);
    const last = after.size > seen.size && holdsAll(after);
    setSeen(after);
    // A breath in the dark first, then the stars reach for each other.
    if (last) setTimeout(() => { if (alive.current && !away.current) setShape('drawing'); }, 1300);
  }, [viewing, seen, holding]);
  const plan = useMemo(() => {
    if (!size) return null;
    const box = starBox(size.w, size.h), byId = new Map(stars.map(s => [s.id, { x: box.left + s.x * box.width, y: box.top + s.y * box.height }]));
    const span = l => { const a = byId.get(l.from), b = byId.get(l.to); return Math.hypot(a.x - b.x, a.y - b.y); };
    return { box, at: byId, span, ...schedule(links, span) };
  }, [size, stars, links]);
  useEffect(() => {
    if (shape !== 'drawing') return;
    const quick = reducedMotion(), wait = (ms, then) => setTimeout(() => alive.current && !away.current && then(), quick ? 1 : ms);
    // Drawn, then the shape is seen by itself for a while before any words.
    const timers = [wait(plan.total + 500, () => setShape('joined')), wait(plan.total + 5600, () => !watching.current && setEnded(true))];
    return () => clearTimeout(timers[0]);
  }, [shape]);
  const watching = useRef(null);
  watching.current = viewing;
  const forward = () => {
    if (next) look(next);
    else if (!flying && !viewing && !ended && shape === 'joined') setShape('drawing');
  };
  const restart = () => { setEnded(false); setShape(''); setSeen(new Set()); };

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

  const name = pair(album.title);
  const state = `${viewing ? 'is-viewing' : ''} ${flying ? 'is-flying' : ''} ${leaving ? 'is-leaving' : ''} ${homing ? 'is-homing' : ''} ${shape ? `is-${shape}` : ''} ${ended ? 'is-ended' : ''}`;

  return (
    <div className={`sky-view ${state}`} ref={root} role="dialog" aria-modal="true" aria-label={name.en} tabIndex={-1}>
      <div className="view-back" />
      <div className="sky-port" ref={port}>
        <div className="sky-world" ref={world}>
          <canvas className="sky-far" ref={el => { layers.current[0] = el; }} />
          <canvas className="sky-near" ref={el => { layers.current[1] = el; }} />
          <div className="sky-twinkle" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ left: `${(i * 61.8 + 7) % 100}%`, top: `${(i * 38.2 + 5) % 68}%`, animationDelay: `${-i * 1.7}s` }} />)}</div>
          <div className="sky-meteors" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
          {plan && (
            <div className="sky-figure" style={{ transformOrigin: `50% ${plan.box.top}px` }} inert={flying || viewing || ended || shape === 'drawing' ? '' : undefined}>
              {shape && links.map((l, i) => {
                const a = plan.at.get(l.from), b = plan.at.get(l.to), { delay, time } = plan.lines.get(l.id), length = plan.span(l);
                return <span key={l.id} className="sky-line" aria-hidden="true" style={{ left: a.x, top: a.y, width: length, transform: `rotate(${Math.atan2(b.y - a.y, b.x - a.x)}rad)`, '--d': `${delay}ms`, '--t': `${time}ms`, '--i': i }}><Dust length={length} seed={i} /></span>;
              })}
              {stars.map((s, i) => {
                const p = plan.at.get(s.id), look_ = { left: p.x, top: p.y, '--i': i, '--a': `${plan.arrive.get(s.id)}ms`, '--size': [1, .82, 1.14, .9, 1.06][i % 5], '--sprite': starImage([0, 1, 0, 2, 1, 0, 2][i % 7]) };
                if (!s.photos.length) return <span key={s.id} className="star faint" style={look_} aria-hidden="true"><b /></span>;
                const number = holding.indexOf(s) + 1;
                return (
                  <button key={s.id} data-stop={s.id} className={`star ${isLit(s) ? 'lit' : ''} ${next === s ? 'next' : ''}`} style={look_} onClick={() => look(s)}
                    aria-label={`${both(`Star ${number}`, `Ngôi sao ${number}`)}. ${isLit(s) ? both('Seen', 'Đã xem') : both('Not seen yet', 'Chưa xem')}`}><b /></button>
                );
              })}
            </div>
          )}
          <canvas className="sky-front" ref={el => { layers.current[2] = el; }} />
          <div className="sky-embers" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>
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
        <button className="button button-gold" onClick={forward} disabled={flying || shape === 'drawing'}><span className="two">{next ? <Bi en={count ? 'Next star' : 'First star'} vi={count ? 'Sao tiếp theo' : 'Ngôi sao đầu tiên'} /> : <Bi en="Join the stars again" vi="Nối lại các vì sao" />}</span><Sparkles size={17} /></button>
        <span className="view-hint">{trial ? <Bi en="A trial sky with borrowed photos" vi="Bầu trời thử, ảnh mượn từ album khác" /> : next ? <Bi en="See every star, then look up" vi="Xem hết các ngôi sao, rồi ngước nhìn" /> : <Bi en="Every star is lit" vi="Các vì sao đã sáng hết" />}</span>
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
