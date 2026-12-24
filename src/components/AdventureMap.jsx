import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';
import { pair } from '../content.js';
import { reducedMotion, useDialog, useSwipe } from '../lib/hooks.js';
import { preload } from '../lib/images.js';
import { MAP_H, MAP_W, along, buildMap, journey, road } from '../lib/map.js';
import { useHome } from '../lib/home.js';
import { FOLD, MapSheet, foldSheet, useRoads } from './MapSheet.jsx';
import Bi, { both } from './Bi.jsx';

const ease = t => (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const DASH = 17;

// What this visitor has already walked, so the ticks are still there next time.
const read = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } };

export default function AdventureMap({ album, photos, config, trial = false, onClose, leaving, onGone }) {
  const map = useMemo(() => buildMap(config, photos), [config, photos]);
  const roads = useRoads(map, road), roadOf = useMemo(() => new Map(roads.map(r => [r.id, r])), [roads]);
  const key = `kt-map-${album.slug}`, ids = useMemo(() => new Set(map.stops.map(s => s.id)), [map]);
  const saved = useMemo(() => (trial ? {} : read(key)), []);
  const root = useRef(null), stage = useRef(null), world = useRef(null), dot = useRef(null);
  const busy = useRef(false), alive = useRef(true), pan = useRef({ x: 0, y: 0 }), drag = useRef(null);

  const [size, setSize] = useState(null);
  const [open, setOpen] = useState(false);
  const [here, setHere] = useState(() => (ids.has(saved.here) ? saved.here : 'start'));
  const [seen, setSeen] = useState(() => new Set((saved.seen || []).filter(id => ids.has(id))));
  const [walked, setWalked] = useState(() => new Set((saved.walked || []).filter(id => ids.has(id))));
  const [fresh, setFresh] = useState(null);
  const [walking, setWalking] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [ended, setEnded] = useState(false);
  const [flying, setFlying] = useState(true), [homing, setHoming] = useState(false);
  const away = useRef(false), home = useHome(trial === 'editor' ? null : album.slug);

  useDialog(root);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { if (!trial) write(key, { here, seen: [...seen], walked: [...walked] }); }, [here, seen, walked]);

  const spot = id => { const p = id === 'start' ? map.start : map.stops.find(s => s.id === id); return { x: p.x / 100 * MAP_W, y: p.y / 100 * MAP_H }; };
  const hold = (x, y, s = size) => {
    const W = MAP_W * s.k, H = MAP_H * s.k;
    return {
      x: W <= s.w ? (s.w - W) / 2 : Math.max(s.w - W - 10, Math.min(10, x)),
      y: H <= s.h ? (s.h - H) / 2 : Math.max(s.h - H - 10, Math.min(10, y)),
    };
  };
  const shift = p => `translate3d(${p.x}px,${p.y}px,0)`;
  const place = p => { pan.current = p; if (world.current) world.current.style.transform = shift(p); };
  const centre = (p, s = size) => hold(s.w / 2 - p.x * s.k, s.h / 2 - p.y * s.k, s);

  useLayoutEffect(() => {
    const measure = () => {
      if (away.current) return;
      const { clientWidth: w, clientHeight: h } = stage.current;
      const contain = Math.min(w * .97 / MAP_W, h * .98 / MAP_H);
      const k = w < h ? Math.max(.52, Math.min(.85, h * .97 / MAP_H)) : Math.max(.5, Math.min(1.3, contain));
      setSize(old => (old && old.w === w && old.h === h ? old : { w, h, k }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (!size) return;
    world.current.getAnimations().forEach(a => a.cancel());
    place(centre(spot(here)));
  }, [size]);

  // Between lying folded on the home page and lying open at `pan`. Opening runs it
  // forwards, closing backwards.
  function move(spot, options) {
    const W = MAP_W * size.k, H = MAP_H * size.k, desk = stage.current.getBoundingClientRect();
    const held = Math.min(1, size.w * .82 / (W / 2), size.h * .82 / (H / 2));
    const at = (x, y, scale, angle) => `translate3d(${x - W / 2}px,${y - H / 2}px,0) scale(${scale}) rotate(${angle}deg)`;
    const middle = at(size.w / 2, size.h / 2, held, 0);
    const page = spot ? at(spot.x - desk.left, spot.y - desk.top, spot.width / (W / 2), spot.angle) : at(size.w / 2, size.h / 2 + 60, held * .9, 0);
    const animations = foldSheet(world.current, options);
    animations.push(world.current.animate([
      { transform: page, opacity: spot ? 1 : 0, easing: FOLD.ease }, { transform: middle, opacity: 1, offset: FOLD.landed, easing: FOLD.ease },
      { transform: middle, opacity: 1, offset: FOLD.lid, easing: FOLD.ease }, // a phone sees the folds before the sheet slides
      { transform: `${shift(pan.current)} scale(1) rotate(0deg)`, opacity: 1 },
    ], options));
    return { animations, finished: Promise.all(animations.map(a => a.finished)) };
  }
  const arrival = useRef(null);
  useLayoutEffect(() => {
    if (!size || arrival.current) return;
    const opening = arrival.current = move(home.take(), { duration: reducedMotion() ? 1 : 2300, fill: 'both' });
    opening.finished.then(() => {
      if (!alive.current || away.current) return;
      opening.animations.forEach(a => a.cancel());
      setFlying(false); setOpen(true);
    }).catch(() => { if (alive.current && !away.current) { setFlying(false); setOpen(true); } });
  }, [size]);
  useEffect(() => {
    if (!leaving || away.current) return;
    away.current = true;
    (async () => {
      if (!size) return onGone();
      // Stop wherever the walk, or the unfolding, has got to.
      const now = new DOMMatrix(getComputedStyle(world.current).transform), whole = open;
      const spot = whole ? home.locate() : null; // early, so the page is painted before the map flies
      setOpen(false); setFlying(true);
      if (whole) {
        pan.current = { x: now.m41, y: now.m42 }; world.current.style.transform = shift(pan.current);
        world.current.getAnimations().forEach(a => a.cancel());
        await new Promise(resolve => setTimeout(resolve, reducedMotion() ? 0 : 230));
      }
      if (!alive.current) return;
      const time = reducedMotion() ? 1 : 2100, before = arrival.current?.animations;
      // Closed while still unfolding: the same movement simply turns round.
      const animations = whole ? move(spot, { duration: time, direction: 'reverse', fill: 'both' }).animations : before;
      if (!whole) before.forEach(a => a.reverse());
      const lift = setTimeout(() => alive.current && setHoming(true), whole ? time * (1 - FOLD.landed) : 0);
      await Promise.all(animations.map(a => a.finished)).catch(() => {});
      clearTimeout(lift); home.show();
      if (!alive.current) return;
      await root.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reducedMotion() ? 1 : 180, fill: 'both' }).finished.catch(() => {});
      if (alive.current) onGone();
    })();
  }, [leaving]);

  const stopOf = id => map.stops.find(s => s.id === id);
  const todo = map.stops.filter(s => s.photos.length && !seen.has(s.id));
  const total = map.stops.filter(s => s.photos.length).length;

  async function travel(id) {
    if (busy.current || away.current || !open || viewing || !size) return;
    const stop = stopOf(id);
    if (id === here) { if (stop?.photos.length) setViewing(stop); return; }
    busy.current = true; setWalking(true); setFresh(null);
    stop.photos.slice(0, 1).forEach(p => preload(p.storage_path));
    const way = journey(here, id, map, roadOf), { k } = size;
    const time = reducedMotion() ? 1 : Math.max(1100, Math.min(4600, way.length * 3.4));
    const count = Math.max(30, Math.round(time / 33)), from = pan.current;
    const frames = [], camera = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count, p = along(way.points, ease(t) * way.length), goal = centre(p), mix = Math.min(1, t * 4);
      frames.push({ transform: `translate3d(${p.x * k}px,${p.y * k}px,0)` });
      camera.push({ transform: shift({ x: from.x + (goal.x - from.x) * mix, y: from.y + (goal.y - from.y) * mix }) });
    }
    const options = { duration: time, fill: 'forwards' };
    const walk = dot.current.animate(frames, options), follow = world.current.animate(camera, options);
    // Red footsteps appear behind the dot, on roads not walked before.
    const steps = [];
    way.legs.filter(leg => !walked.has(leg.id)).forEach(leg => world.current.querySelectorAll(`[data-road="${leg.id}"] i`).forEach(el => {
      const along_ = leg.begins + (leg.back ? leg.length - el.dataset.at : Number(el.dataset.at)), share = along_ / way.length;
      const t = share < .5 ? Math.sqrt(share / 2) : 1 - Math.sqrt((1 - share) / 2);
      steps.push(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reducedMotion() ? 1 : 180, delay: t * time, fill: 'both' }));
    }));
    await walk.finished.catch(() => {});
    if (!alive.current || away.current) return;
    dot.current.style.transform = frames[count].transform;
    place(centre(spot(id)));
    setHere(id); setWalked(set => new Set([...set, ...way.legs.map(l => l.id)]));
    requestAnimationFrame(() => { walk.cancel(); follow.cancel(); steps.forEach(a => a.cancel()); });
    busy.current = false; setWalking(false);
    if (stop.photos.length) setTimeout(() => alive.current && !away.current && setViewing(stop), reducedMotion() ? 0 : 260);
  }
  const finish = useCallback(done => {
    setViewing(null);
    if (!done || !viewing) return;
    const last = !seen.has(viewing.id) && todo.length === 1;
    setFresh(viewing.id); setSeen(set => new Set(set).add(viewing.id));
    if (last) setTimeout(() => alive.current && !away.current && setEnded(true), 1500);
  }, [viewing, seen, todo.length]);
  function next() {
    if (busy.current || away.current || viewing) return;
    if (!todo.length) return setEnded(true);
    const far = s => journey(here, s.id, map, roadOf).length;
    travel([...todo].sort((a, b) => far(a) - far(b))[0].id);
  }
  function restart() {
    setEnded(false); setSeen(new Set()); setWalked(new Set()); setFresh(null); setHere('start');
    place(centre(spot('start')));
  }

  const actions = useRef({});
  actions.current = { next, escape: () => !away.current && (ended ? setEnded(false) : onClose()) };
  useEffect(() => {
    if (viewing) return;
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); actions.current.escape(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); actions.current.next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewing]);

  // Drag the sheet when it is larger than the screen.
  const grab = {
    onPointerDown: e => { drag.current = busy.current || !open || e.button ? null : { x: e.clientX, y: e.clientY, from: pan.current, moved: false }; },
    onPointerMove: e => {
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < 7) return;
      d.moved = true; place(hold(d.from.x + dx, d.from.y + dy));
    },
    onPointerUp: () => { const d = drag.current; drag.current = null; if (d?.moved) { drag.current = null; moved.current = true; setTimeout(() => { moved.current = false; }, 60); } },
    onPointerCancel: () => { drag.current = null; },
    onPointerLeave: () => { drag.current = null; },
  };
  const moved = useRef(false);
  const name = pair(album.title), k = size?.k || 1, at = spot(here);
  const hint = walking ? ['On the way…', 'Đang trên đường…']
    : !todo.length ? ['Every place has been seen', 'Đã đi hết các địa điểm']
      : ['Tap a red mark to go there', 'Chạm vào dấu hỏi đỏ để đi tới đó'];

  return (
    <div className={`map-view ${viewing ? 'is-viewing' : ''} ${flying ? 'is-flying' : ''} ${leaving ? 'is-leaving' : ''} ${homing ? 'is-homing' : ''}`} ref={root} role="dialog" aria-modal="true" aria-label={name.en} tabIndex={-1}>
      <div className="view-back" />
      <header className="view-top">
        <h2><Bi {...name} /></h2>
        <button className="icon-button" onClick={onClose} aria-label={both('Close the map', 'Đóng bản đồ')}><X size={20} /></button>
      </header>
      <div className="map-stage" ref={stage} {...grab}>
        {size && (
          <div className="map-world" ref={world} style={{ width: MAP_W * k, height: MAP_H * k, transform: shift(pan.current) }}>
            <MapSheet width={MAP_W * k} />
            <div className={`map-ink ${open ? 'on' : ''}`} inert={open && !viewing && !ended ? undefined : ''}>
              <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} aria-hidden="true">{roads.map(r => <path key={r.id} d={r.d} />)}</svg>
              {roads.map(r => (
                <div key={r.id} data-road={r.id} className={`steps ${walked.has(r.id) ? 'on' : ''}`} aria-hidden="true">
                  {Array.from({ length: Math.max(1, Math.floor(r.length * k / DASH) - 1) }, (_, i) => {
                    const far = (i + 1) * DASH / k, p = along(r.points, far);
                    return <i key={i} data-at={far} style={{ transform: `translate(${p.x * k}px,${p.y * k}px) rotate(${p.angle}rad)` }} />;
                  })}
                </div>
              ))}
              <span className="map-start" style={{ left: spot('start').x * k, top: spot('start').y * k }}><Bi en="Start here" vi="Điểm xuất phát" /></span>
              {map.stops.map((s, i) => {
                const label = pair(s.name), done = seen.has(s.id), p = spot(s.id);
                return (
                  <button
                    key={s.id} data-stop={s.id} style={{ left: p.x * k, top: p.y * k, '--i': i }} disabled={!s.photos.length}
                    className={`pin ${done ? 'seen' : ''} ${fresh === s.id ? 'fresh' : ''} ${here === s.id ? 'at' : ''} ${s.photos.length ? '' : 'pass'}`}
                    aria-label={`${label.en}. ${done ? both('Seen', 'Đã xem') : both('Not seen yet', 'Chưa xem')}`}
                    onClick={() => !moved.current && travel(s.id)}
                  >
                    {s.photos.length > 0 && <span className="pin-head"><b>{done ? <Check size={22} strokeWidth={3} /> : '?'}</b></span>}
                    {label.en && <span className="pin-name"><Bi {...label} /></span>}
                  </button>
                );
              })}
              <span className="you" ref={dot} style={{ transform: `translate3d(${at.x * k}px,${at.y * k}px,0)` }} aria-hidden="true"><i /></span>
            </div>
          </div>
        )}
      </div>
      <footer className="view-bottom">
        <span className="view-count">{seen.size} / {total}</span>
        <button className="button button-gold" onClick={next} disabled={walking || !open}><span className="two">{todo.length ? <Bi en={here === 'start' ? 'Set off' : 'Next place'} vi={here === 'start' ? 'Lên đường' : 'Đi tiếp'} /> : <Bi en="The end" vi="Đoạn kết" />}</span><ArrowRight size={18} /></button>
        <span className="view-hint">{trial === true ? <Bi en="A trial map with made-up places" vi="Bản đồ thử, địa điểm chỉ là ví dụ" /> : <Bi en={hint[0]} vi={hint[1]} />}</span>
      </footer>
      {viewing && <Postcards key={viewing.id} stop={viewing} root={root} onDone={finish} />}
      {ended && (
        <div className="view-end">
          <h3><Bi en={<>Every road <em>led back to us.</em></>} vi="Đi đâu rồi cũng về bên nhau." /></h3>
          <div>
            <button className="button" onClick={restart}><RotateCcw size={16} /><span className="two"><Bi en="Walk it again" vi="Đi lại từ đầu" /></span></button>
            <button className="button button-gold" onClick={onClose}><span className="two"><Bi en="Fold the map" vi="Gấp bản đồ lại" /></span></button>
          </div>
        </div>
      )}
    </div>
  );
}

/* The photos kept at one place. They rise out of its mark, are dealt one after
   another, and drop back into it; only the last one earns the tick. */
function Postcards({ stop, root, onDone }) {
  const { photos } = stop, last = photos.length - 1;
  const [card, setCard] = useState(null), [gone, setGone] = useState(null), [closing, setClosing] = useState(null);
  const wanted = useRef(0), box = useRef(null), reached = useRef(false);
  const label = pair(stop.name), note = pair(stop.note);
  const index = card?.index ?? 0;
  if (index === last && card) reached.current = true;

  const show = async (to, way) => {
    const ticket = ++wanted.current, media = await preload(photos[to].storage_path);
    if (ticket !== wanted.current || !box.current) return;
    setGone(card && { ...card, way });
    setCard({ index: to, media, way });
    if (photos[to + 1]) preload(photos[to + 1].storage_path);
  };
  useEffect(() => { show(0, 'rise'); return () => { wanted.current += 1; }; }, []);
  const from = useMemo(() => {
    const pin = root.current.querySelector(`[data-stop="${stop.id}"]`).getBoundingClientRect(), all = root.current.getBoundingClientRect();
    return { '--fx': `${pin.left + pin.width / 2 - all.left - all.width / 2}px`, '--fy': `${pin.top - all.top - all.height / 2}px` };
  }, []);

  const leave = () => { if (!closing) { wanted.current += 1; setClosing(reached.current ? 'done' : 'early'); if (!card) onDone(false); } };
  const next = () => { if (closing || !card) return; index < last ? show(index + 1, 'next') : leave(); };
  const back = () => { if (!closing && index > 0) show(index - 1, 'back'); };
  const actions = useRef({});
  actions.current = { next, back, leave };
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); actions.current.leave(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); actions.current.next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); actions.current.back(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const swipe = useSwipe(next, back);

  const print = (c, extra) => {
    const caption = photos[c.index].caption?.trim();
    return (
      <figure key={photos[c.index].id} className={`card ${extra}`} style={{ '--r': c.media.ratio, '--tilt': `${(c.index % 3 - 1) * 1.2}deg` }}
        onAnimationEnd={e => { if (e.target !== e.currentTarget) return; if (extra.startsWith('gone')) setGone(null); if (extra === 'home') onDone(closing === 'done'); }}>
        <img src={c.media.src} alt={caption || label.en} decoding="sync" draggable="false" />
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    );
  };
  return (
    <div className={`cards ${closing ? 'closing' : ''}`} ref={box} style={from} {...swipe.handlers}>
      <div className="cards-dim" onClick={() => !swipe.swiped.current && leave()} />
      <h3><Bi {...label} /></h3>
      <div className="cards-table" onClick={() => !swipe.swiped.current && next()}>
        {!card && <span className="book-wait" role="status"><Bi en="Fetching the photos…" vi="Đang lấy ảnh…" /></span>}
        {gone && gone.index !== index && print(gone, `gone-${gone.way}`)}
        {card && print(card, closing ? 'home' : `in-${card.way}`)}
      </div>
      <div className="cards-bottom">
        {note.en && <p><Bi {...note} /></p>}
        <div className="view-controls">
          <button className="icon-button" onClick={back} disabled={!index} aria-label={both('Previous', 'Ảnh trước')}><ChevronLeft size={20} /></button>
          <span className="view-count">{index + 1} / {photos.length}</span>
          {index < last
            ? <button className="icon-button" onClick={next} aria-label={both('Next', 'Ảnh sau')}><ChevronRight size={20} /></button>
            : <button className="icon-button is-tick" onClick={next} aria-label={both('Done, back to the map', 'Xem xong, về bản đồ')}><Check size={20} /></button>}
        </div>
      </div>
    </div>
  );
}
