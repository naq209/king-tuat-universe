import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Gift as GiftIcon, RotateCcw, Wind, X } from 'lucide-react';
import { pair } from '../content.js';
import { useHome } from '../lib/home.js';
import { reducedMotion, useDialog } from '../lib/hooks.js';
import { preload, sizedUrl } from '../lib/images.js';
import { candles, mostGifts, noise, setTable, wrap } from '../lib/party.js';
import { read, write } from '../lib/progress.js';
import Bi, { both } from './Bi.jsx';
import { Sheen } from './Light.jsx';
import Postcards from './Postcards.jsx';

const T = (x, y, scale, turn = 0) => `translate(${x}px,${y}px) scale(${scale}) rotate(${turn}deg)`;

// Icing running down the front of a tier.
function drip(cx, cy, rx, ry, drops) {
  let d = `M${cx - rx} ${cy}`;
  for (let i = 0; i < drops; i++) {
    const at = t => [cx + rx * t, cy + ry * Math.sqrt(Math.max(0, 1 - t * t))], [x0, y0] = at(i / drops * 2 - 1), [x1, y1] = at((i + 1) / drops * 2 - 1), deep = 7 + noise(i + drops) * 11;
    d += `L${x0} ${y0 + 2}C${x0 + 1} ${y0 + deep + 3} ${x1 - 1} ${y1 + deep + 3} ${x1} ${y1 + 2}`;
  }
  return `${d}L${cx + rx} ${cy}A${rx} ${ry} 0 0 0 ${cx - rx} ${cy}`;
}
const band = (cx, top, bottom, rx, ry) => `M${cx - rx} ${top}V${bottom}A${rx} ${ry} 0 0 0 ${cx + rx} ${bottom}V${top}A${rx} ${ry} 0 0 1 ${cx - rx} ${top}`;
const tier = (cx, top, bottom, rx, ry) => `M${cx - rx} ${top}V${bottom}A${rx} ${ry} 0 0 0 ${cx + rx} ${bottom}V${top}`;

/* The cake. Everything inside follows its width, so the one on the page and the one
   on the table are the same drawing. Each candle and flame is its own small layer. */
function Cake({ count, lit, out }) {
  const id = useId().replace(/:/g, ''), at = name => `url(#${id}${name})`;
  const stops = list => list.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />);
  return (
    <span className="cake">
      <svg viewBox="0 0 200 176" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}cream`}>{stops([[0, '#b89b69'], [.16, '#ecdab4'], [.42, '#fffaf0'], [.72, '#ecd9b2'], [1, '#a58550']])}</linearGradient>
          <linearGradient id={`${id}gold`}>{stops([[0, '#7d5c2a'], [.2, '#d9b878'], [.42, '#fff0cc'], [.66, '#cda564'], [1, '#6d4f22']])}</linearGradient>
          <linearGradient id={`${id}dark`}>{stops([[0, '#050403'], [.4, '#3a3022'], [1, '#080604']])}</linearGradient>
          <radialGradient id={`${id}top`} cx=".45" cy=".4">{stops([[0, '#fffdf6'], [1, '#e7d3a8']])}</radialGradient>
        </defs>
        <path d="M84 150h32l7 20H77z" fill={at('gold')} /><ellipse cx="100" cy="170" rx="34" ry="5.500" fill={at('gold')} />
        <ellipse cx="100" cy="150" rx="95" ry="13" fill="#5d431c" /><ellipse cx="100" cy="147" rx="95" ry="13" fill={at('gold')} /><ellipse cx="100" cy="146.500" rx="88" ry="11" fill="#caa566" />
        <path d={tier(100, 98, 143, 78, 11)} fill={at('cream')} /><path d={band(100, 114, 131, 78, 11)} fill={at('dark')} />
        <ellipse cx="100" cy="98" rx="78" ry="11" fill={at('top')} /><path d={drip(100, 98, 78, 11, 13)} fill={at('gold')} />
        <path d={tier(100, 46, 96, 53, 8)} fill={at('cream')} /><path d={band(100, 82, 88, 53, 8)} fill={at('dark')} />
        <ellipse cx="100" cy="46" rx="53" ry="8" fill={at('top')} /><path d={drip(100, 46, 53, 8, 9)} fill={at('gold')} />
        {Array.from({ length: 11 }, (_, i) => { const t = i / 5.5 - .91; return <circle key={i} cx={100 + 78 * t} cy={143 + 11 * Math.sqrt(1 - t * t)} r="3.200" fill="#fff6e0" stroke="#b8955a" strokeWidth=".5" />; })}
      </svg>
      <em>King Tuất</em>
      {candles(count).map((c, i) => <span key={i} className={`candle ${i < lit ? 'lit' : ''} ${out ? 'out' : ''}`} style={{ left: `${c.x}%`, bottom: `${100 - c.y}%`, '--i': i, '--w': noise(i + 7) }}><i /><u /></span>)}
    </span>
  );
}

const PAPERS = [['#f3e6c8', '#15100a'], ['#1c160d', '#dcc395'], ['#d3b378', '#fff6e2'], ['#fbf5e6', '#b8955a'], ['#4a3920', '#f2e2c2']];
// A gift: the lid, what peeks out once it is open, and the box in front of that.
function Gift({ kind, photo }) {
  const [paper, ribbon] = PAPERS[kind % PAPERS.length], id = useId().replace(/:/g, ''), mark = kind % 3;
  const shade = <linearGradient id={`${id}s`}><stop offset="0" stopColor="#fff" stopOpacity=".2" /><stop offset=".3" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".42" /></linearGradient>;
  const pattern = mark === 1 ? <pattern id={`${id}p`} width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1.300" fill={ribbon} opacity=".55" /></pattern>
    : mark === 2 ? <pattern id={`${id}p`} width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0v8" stroke={ribbon} strokeWidth="1.400" opacity=".4" /></pattern> : null;
  const skin = (x, y, w, h) => <><rect x={x} y={y} width={w} height={h} rx="1.500" fill={paper} />{pattern && <rect x={x} y={y} width={w} height={h} fill={`url(#${id}p)`} />}<rect x={x + w / 2 - 6} y={y} width="12" height={h} fill={ribbon} /><rect x={x} y={y} width={w} height={h} rx="1.500" fill={`url(#${id}s)`} /></>;
  return (
    <>
      <b className="gift-glow" />
      <svg className="gift-lid" viewBox="0 0 100 44" aria-hidden="true"><defs>{shade}{pattern}</defs>
        <g fill={ribbon} stroke="#0004" strokeWidth=".6"><path d="M50 24C40 4 18 0 16 11s18 14 34 13zM50 24C60 4 82 0 84 11S66 25 50 24z" /><path d="M48 23 34 29l3-9zM52 23l14 6-3-9z" /><rect x="45" y="17" width="10" height="9" rx="3" /></g>{skin(4, 25, 92, 17)}
      </svg>
      <span className="gift-peek">{photo && <img src={sizedUrl(photo.storage_path, 320)} alt="" draggable="false" />}</span>
      <svg className="gift-body" viewBox="0 0 100 70" aria-hidden="true"><defs>{shade}{pattern}</defs>{skin(9, 0, 82, 68)}<path d="M9 0h82v4H9z" opacity=".3" /></svg>
    </>
  );
}

// On the home page: the cake with its candles lit, between two gifts.
export function PartyCover({ slug }) {
  return (
    <span className="party-cover">
      <span className="cover-gift one"><Gift kind={1} /></span><span className="cover-gift two"><Gift kind={0} /></span>
      <span className="cake-lift" data-cover={slug}><Cake count={12} lit={12} /><Sheen /></span>
    </span>
  );
}

export default function Party({ album, photos, trial = false, onClose, leaving, onGone }) {
  const key = `kt-party-${album.slug}`;
  const root = useRef(null), cake = useRef(null), alive = useRef(true), away = useRef(false), arrival = useRef(null), home = useHome(album.slug);
  const [size, setSize] = useState(null), [flying, setFlying] = useState(true), [homing, setHoming] = useState(false);
  // Kept by photo, so photos added later simply arrive as unopened gifts.
  const [seen, setSeen] = useState(() => new Set((!trial && read(key).seen) || []));
  const [viewing, setViewing] = useState(null), [opening, setOpening] = useState(''), [ended, setEnded] = useState(false);
  // '' → blowing (flames go out one by one) → dark (all of them out)
  const [air, setAir] = useState('');

  const most = size ? mostGifts(size.w, size.h) : 0;
  const gifts = useMemo(() => (most ? wrap(photos, most) : []), [photos, most]);
  const place = useMemo(() => size && setTable(size.w, size.h, gifts.length), [size, gifts.length]);
  const isOpen = g => g.photos.every(p => seen.has(p.id));
  const next = gifts.find(g => !isOpen(g)), count = gifts.filter(isOpen).length;

  useDialog(root);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { if (!trial) write(key, { seen: [...seen] }); }, [seen]);
  useEffect(() => { if (next) preload(next.photos[0].storage_path); }, [next]);
  useLayoutEffect(() => {
    const measure = () => { const { clientWidth: w, clientHeight: h } = root.current; if (!away.current) setSize(old => (old && old.w === w && old.h === h ? old : { w, h })); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  /* ---- The cake is carried in from the page, and back ---- */
  const time = ms => (reducedMotion() ? 1 : ms), still = () => !alive.current || away.current;
  function carry(at, options) {
    if (!at) return cake.current.animate([{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { ...options, duration: Math.min(options.duration, 700) });
    const { x, y, width, height } = place.cake, dx = at.x - x - width / 2, dy = at.y - y - height / 2, s = at.width / width;
    return cake.current.animate([{ transform: T(dx, dy, s, at.angle) }, { transform: T(dx * .45, dy * .45 - 40, s + (1.05 - s) * .6, 2), offset: .55 }, { transform: 'none' }], options);
  }
  useLayoutEffect(() => {
    if (!place || arrival.current) return;
    const trip = arrival.current = carry(home.take(), { duration: time(1150), easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both' });
    trip.finished.then(() => { if (still()) return; trip.cancel(); setFlying(false); }, () => {});
  }, [place]);
  useEffect(() => {
    if (!leaving || away.current) return;
    away.current = true;
    (async () => {
      if (!place) return onGone();
      setViewing(null); setEnded(false); setHoming(true);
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

  /* ---- Opening gifts ---- */
  const busy = flying || viewing || opening || ended || air;
  const unwrap = gift => {
    if (busy || away.current || !gift) return;
    navigator.vibrate?.(12);
    setOpening(gift.id);
    // The lid is already off when the photo comes out.
    setTimeout(() => { if (!still()) { setOpening(''); setViewing(gift); } }, time(isOpen(gift) ? 120 : 430));
  };
  const finish = useCallback(all => {
    const gift = viewing;
    setViewing(null);
    if (all && gift && !away.current) setSeen(old => new Set([...old, ...gift.photos.map(p => p.id)]));
  }, [viewing]);

  /* ---- Blowing out the candles ---- */
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const blow = () => {
    if (busy || away.current || next) return;
    const after = (ms, then) => timers.current.push(setTimeout(() => { if (!still()) then(); }, time(ms)));
    navigator.vibrate?.([30, 60, 30]);
    setAir('blowing');
    after(1500, () => setAir('dark'));
    after(5200, () => setEnded(true));
  };
  const relight = () => { setEnded(false); setAir(''); };
  const restart = () => { relight(); setSeen(new Set()); };

  const forward = () => (next ? unwrap(next) : blow());
  const actions = useRef({});
  actions.current = { forward, escape: () => !away.current && (ended ? relight() : onClose()) };
  useEffect(() => {
    if (viewing) return;
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); actions.current.escape(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); if (!e.repeat) actions.current.forward(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewing]);

  const name = pair(album.title), ready = !next && !air && !flying;
  const state = `${flying ? 'is-flying' : ''} ${leaving ? 'is-leaving' : ''} ${homing ? 'is-homing' : ''} ${air ? `is-${air}` : ''} ${ended ? 'is-ended' : ''} ${ready ? 'is-ready' : ''}`;
  return (
    <div className={`party-view ${state}`} ref={root} role="dialog" aria-modal="true" aria-label={name.en} tabIndex={-1}>
      <div className="view-back" />
      {place && (
        <>
          <div className="party-room">
            <div className="balloons" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>
            <div className="bunting" aria-hidden="true">{[0, 1].map(row => <svg key={row} viewBox="0 0 1200 120" preserveAspectRatio="none"><path className="rope" d="M0 8Q600 116 1200 8" />{Array.from({ length: 19 }, (_, i) => { const x = 40 + i * 61, y = 8 + 108 * 2 * (x / 1200) * (1 - x / 1200), slope = .18 * (1 - 2 * x / 1200); return <path key={i} d={`M${x - 20} ${y - 20 * slope}L${x + 20} ${y + 20 * slope}L${x - 12 * slope} ${y + 48}Z`} fill={['#ecd9ae', '#1d170e', '#c9a669'][(i + row) % 3]} stroke="#c9ab74" strokeWidth="1" />; })}</svg>)}</div>
            <div className="party-table" style={{ top: place.table }} />
            <div className="party-light" style={{ left: place.cake.x + place.cake.width / 2, top: place.cake.y + place.cake.height * .2, width: Math.max(place.w, place.h) * 1.1, opacity: air === 'dark' || air === 'blowing' ? 0 : .25 + .75 * (gifts.length ? count / gifts.length : 0) }} />
            <div className="party-shadow" style={{ left: place.cake.x - place.cake.width * .06, top: place.cake.y + place.cake.height * .87, width: place.cake.width * 1.12, height: place.cake.height * .2 }} />
          </div>
          <button className="cake-place" ref={cake} style={{ left: place.cake.x, top: place.cake.y, width: place.cake.width, height: place.cake.height }} onClick={blow} disabled={!ready} aria-label={both('Blow out the candles', 'Thổi nến')}><Cake count={gifts.length} lit={homing ? gifts.length : flying ? 0 : count} out={Boolean(air) && !homing} /></button>
          <div className="party-gifts" inert={busy ? '' : undefined}>
            {gifts.map((g, i) => { const spot = place.spots[i], open = isOpen(g) || opening === g.id || viewing === g; return (
              <button key={g.id} data-stop={g.id} className={`gift ${open ? 'is-open' : ''} ${next === g ? 'next' : ''}`} onClick={() => unwrap(g)} aria-label={`${both(`Gift ${i + 1}`, `Hộp quà ${i + 1}`)}. ${isOpen(g) ? both('Opened', 'Đã mở') : both('Not opened yet', 'Chưa mở')}`}
                style={{ left: spot.x - spot.size / 2, top: spot.y - spot.size * 1.02, width: spot.size, height: spot.size * 1.02, zIndex: Math.round(spot.y), '--i': i, '--tilt': `${(noise(i + 20) - .5) * 5}deg` }}><Gift kind={i * 2 + (i > 4 ? 1 : 0)} photo={open ? g.photos[0] : null} /></button>
            ); })}
          </div>
          <div className="party-dark" aria-hidden="true" />
          {air === 'dark' && <div className="confetti" aria-hidden="true">{Array.from({ length: 54 }, (_, i) => <i key={i} style={{ left: `${noise(i) * 100}%`, '--x': `${(noise(i + 99) - .5) * 26}vw`, '--r': `${(noise(i + 33) - .5) * 1800}deg`, '--d': `${.35 + noise(i + 5) * 1.5}s`, '--t': `${2.6 + noise(i + 61) * 2.4}s`, '--c': ['#f2e2c2', '#c9a669', '#fff8e6', '#8a642a'][i % 4] }} />)}</div>}
        </>
      )}
      <header className="view-top">
        <h2><Bi {...name} /></h2>
        <button className="icon-button" onClick={onClose} aria-label={both('Close the party', 'Đóng bàn tiệc')}><X size={20} /></button>
      </header>
      <span />
      <footer className="view-bottom">
        <span className="view-count">{count} / {gifts.length}</span>
        <button className="button button-gold" onClick={forward} disabled={Boolean(busy)}><span className="two">{next ? <Bi en={count ? 'Next gift' : 'First gift'} vi={count ? 'Hộp quà tiếp theo' : 'Hộp quà đầu tiên'} /> : <Bi en="Blow out the candles" vi="Thổi nến" />}</span>{next ? <GiftIcon size={17} /> : <Wind size={18} />}</button>
        <span className="view-hint">{trial ? <Bi en="A trial party with borrowed photos" vi="Bàn tiệc thử, ảnh mượn từ album khác" /> : next ? <Bi en="Every gift lights a candle" vi="Mỗi hộp quà thắp thêm một ngọn nến" /> : <Bi en="Every candle is lit" vi="Nến đã sáng hết" />}</span>
      </footer>
      {viewing && <Postcards key={viewing.id} stop={viewing} root={root} done={['Done, back to the table', 'Xem xong, về bàn tiệc']} onDone={finish} />}
      {ended && (
        <div className="view-end">
          <h3><Bi en={<>The candles are out. <em>The laughter isn’t.</em></>} vi="Nến tắt rồi, tiếng cười thì chưa." /></h3>
          <div>
            <button className="button" onClick={restart}><RotateCcw size={16} /><span className="two"><Bi en="Wrap them again" vi="Gói lại từ đầu" /></span></button>
            <button className="button button-gold" onClick={onClose}><span className="two"><Bi en="Leave the table" vi="Rời bàn tiệc" /></span></button>
          </div>
        </div>
      )}
    </div>
  );
}
