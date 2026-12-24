import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X } from 'lucide-react';
import { preload } from '../lib/images.js';
import { PAGE_RATIO, defaultLayout, fitPrint, toSpreads, wrapCharacters } from '../lib/bookLayout.js';
import { pair } from '../content.js';
import Bi, { both } from './Bi.jsx';
import { Sheen } from './Light.jsx';
import { useHome } from '../lib/home.js';
import { reducedMotion, useDialog, useSwipe } from '../lib/hooks.js';

/*
 * How the book stays smooth:
 *  - Every sheet is mounted once and only ever rotates. Nothing is swapped or
 *    remounted when a page turns, so no image has to be decoded mid-turn.
 *  - A lifted photo is laid out at its large size and starts scaled down on top
 *    of the print, so it is sharp on arrival and lands exactly where it began.
 *  - Only `transform` and `opacity` are animated.
 */
const TURN = 1150, LIFT = 760, RETURN = 620;
const TURN_EASE = 'cubic-bezier(.42,.02,.2,1)', LIFT_EASE = 'cubic-bezier(.3,.05,.12,1)';
const ms = value => (reducedMotion() ? 1 : value);
const turned = angle => `perspective(2600px) rotateY(${angle}deg)`;
const pause = time => new Promise(resolve => setTimeout(resolve, time));

export function BookCover({ title, slug }) {
  const name = pair(title);
  return (
    <span className="cover" data-cover={slug}>
      <span className="cover-frame">
        <span className="cover-top">King Tuất</span>
        <strong lang="en">{name.en}</strong>
        <span className="cover-note" lang="vi">{name.vi || 'Những ngày không quên'}</span>
        <b aria-hidden="true">✦</b>
      </span>
      {slug && <Sheen />}
    </span>
  );
}

function PrintFace({ photo, media, small }) {
  const caption = photo.caption?.trim();
  return (
    <span className="print-face">
      {media && <img src={small ? media.thumb : media.src} alt={caption || ''} decoding="sync" draggable="false" style={{ aspectRatio: media.ratio }} />}
      {caption && <small>{caption}</small>}
    </span>
  );
}
const PrintBack = ({ number }) => (
  <span className="print-back"><span><i>K·T</i><em>{String(number).padStart(2, '0')}</em></span></span>
);

function Page({ side, items, offset, start, media, layouts, characters, revealed, airborne, onPick, active }) {
  return (
    <div className={`page page-${side}`} inert={active ? undefined : ''}>
      {items.map((photo, i) => {
        const info = media[photo.id];
        const fit = fitPrint(layouts[photo.id] || defaultLayout(photo, i, side === 'right'), info?.ratio || 4 / 3, Boolean(photo.caption?.trim()));
        const shown = revealed.has(photo.id);
        const number = start + offset + i + 1;
        return (
          <button
            type="button" key={photo.id} data-print={photo.id}
            className={`print ${airborne.has(photo.id) ? 'is-away' : ''}`}
            aria-label={shown ? both(`See photo ${number} again`, `Xem lại ảnh ${number}`) : both(`Turn over photo ${number}`, `Lật ảnh ${number}`)}
            style={{ left: `${fit.left}%`, top: `${fit.top}%`, width: `${fit.width}%`, aspectRatio: `100 / ${fit.units}`, '--u': `${fit.width / 100}cqw`, transform: `rotate(${fit.rotation}deg)` }}
            onClick={e => { e.stopPropagation(); onPick(photo.id); }}
          >
            <PrintFace photo={photo} media={info} small />
            {!shown && <PrintBack number={number} />}
          </button>
        );
      })}
      {characters.map(ch => (
        <div key={ch.id} className="page-text" style={{ left: `${ch.x}%`, top: `${ch.y}%`, fontSize: `${ch.size}cqw`, color: ch.color, transform: `rotate(${ch.rotation}deg)` }}>
          {wrapCharacters(ch.text, ch.charsPerLine || 10)}
        </div>
      ))}
      <span className="shade" aria-hidden="true" />
    </div>
  );
}

function Flight({ flight, media, onOpen, onLanded }) {
  const ref = useRef(null), opening = useRef(null);
  const { photo, start, from, to, first, number, closing } = flight;
  const rest = 'translate3d(0px,0px,0) rotate(0deg) scale(1) perspective(1800px) rotateY(0deg)';
  const home = (spin, at = from) => `translate3d(${at.x - to.x}px,${at.y - to.y}px,0) rotate(${from.rotation}deg) scale(${from.width / to.width}) perspective(1800px) rotateY(${spin}deg)`;
  useLayoutEffect(() => {
    let live = true;
    const animation = ref.current.animate([{ transform: home(first ? -180 : 0, start) }, { transform: rest }], { duration: ms(first ? LIFT + 120 : LIFT), easing: LIFT_EASE, fill: 'both' });
    opening.current = animation;
    animation.finished.then(() => live && onOpen(photo.id)).catch(() => {});
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (!closing) return;
    let live = true;
    opening.current.finished.then(() => {
      if (!live || !ref.current) return;
      return ref.current.animate([{ transform: rest }, { transform: home(0) }], { duration: ms(RETURN), easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both' }).finished
        .then(() => live && onLanded(photo.id));
    }).catch(() => {});
    return () => { live = false; };
  }, [closing]);
  return (
    <div className="flight" ref={ref} style={{ left: to.x - to.width / 2, top: to.y - to.height / 2, width: to.width, height: to.height, '--u': `${to.width / 100}px`, zIndex: closing ? 41 : 42 }}>
      <PrintFace photo={photo} media={media} />
      <PrintBack number={number} />
    </div>
  );
}

export default function Book({ album, photos, layouts, onClose, leaving, onGone }) {
  const spreads = useMemo(() => toSpreads(photos), [photos]);
  const last = spreads.length - 1;
  const root = useRef(null), stage = useRef(null), book = useRef(null), leaves = useRef([]);
  const busy = useRef(false), alive = useRef(true), keep = useRef([]);

  const [media, setMedia] = useState({});
  const [size, setSize] = useState(null);
  const [flipped, setFlipped] = useState(0);       // sheets already lying on the left; 0 = closed
  const [turning, setTurning] = useState(-1);
  const [focus, setFocus] = useState('left');      // which page a narrow screen looks at
  const [revealed, setRevealed] = useState(() => new Set());
  const [flights, setFlights] = useState([]);
  const [waiting, setWaiting] = useState(false);
  const [ended, setEnded] = useState(false);
  const [playing, setPlaying] = useState(false);

  const [folding, setFolding] = useState('');       // '' | 'closing' | 'homing'
  const away = useRef(false), live = useRef({}), home = useHome(album.slug);
  const arriving = useRef(null);
  live.current = { flights, flipped, size };

  useDialog(root);
  const spread = flipped - 1;
  const current = spreads[spread];
  const lifted = flights.find(f => !f.closing);
  const airborne = useMemo(() => new Set(flights.map(f => f.photo.id)), [flights]);

  const ensure = useCallback(async index => {
    const group = spreads[index]?.photos || [];
    // Small copies for the page, large ones for the photo in the air.
    const [found, thumbs] = await Promise.all([1600, 640].map(width => Promise.all(group.map(p => preload(p.storage_path, width)))));
    await arriving.current; // new photos never land on the page mid-flight
    if (!alive.current) return;
    keep.current.push(...found, ...thumbs);
    setMedia(m => (group.every(p => m[p.id]) ? m : { ...m, ...Object.fromEntries(group.map((p, i) => [p.id, { ...found[i], thumb: thumbs[i].src }])) }));
  }, [spreads]);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { const i = Math.max(0, spread); ensure(i).then(() => ensure(i + 1)); if (i) ensure(i - 1); }, [spread, ensure]);

  useLayoutEffect(() => {
    const measure = () => {
      if (away.current) return;
      const { clientWidth: w, clientHeight: h } = stage.current;
      const narrow = w / h < 1;
      const page = Math.floor(narrow ? Math.min(w * 0.93, h * 0.96 * PAGE_RATIO) : Math.min(w * 0.47, h * 0.95 * PAGE_RATIO, 800));
      setSize({ page, narrow, w, h });
      setFlights([]);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  // The closed book, moved to where it lies on the home page.
  const REST = 'translate3d(0px,0px,0) scale(1) rotate(0deg)';
  function lying(spot) {
    if (!spot) return 'translate3d(0px,40px,0) scale(.94) rotate(0deg)';
    const { page } = live.current.size, desk = stage.current.getBoundingClientRect();
    const scale = spot.width / (page + 7); // the cover stands 7px proud of the pages
    return `translate3d(${spot.x - desk.left - desk.width / 2 - 3.5 * scale}px,${spot.y - desk.top - desk.height / 2}px,0) scale(${scale}) rotate(${spot.angle}deg)`;
  }

  // Closing: photos go back, the pages fall shut, and the book returns to its place.
  useEffect(() => {
    if (!leaving || away.current) return;
    away.current = true;
    (async () => {
      const spot = home.locate(); // early, so the page is painted before the book flies
      setPlaying(false); setEnded(false); setWaiting(false);
      setFlights(list => list.map(f => ({ ...f, closing: true })));
      for (let i = 0; i < 60 && alive.current && (i < 2 || busy.current || live.current.flights.length); i++) await pause(30);
      if (!alive.current) return;
      if (!live.current.size) return onGone();
      const open = live.current.flipped, step = 55;
      setFolding('closing');
      if (open) {
        const swing = leaves.current.slice(0, open).map((leaf, i) => {
          // The page on top leads and the cover comes last. Each passes from the
          // left pile's order to the right one's as it stands upright.
          const timing = { duration: ms(TURN), delay: ms((open - 1 - i) * step), easing: TURN_EASE, fill: 'both' };
          leaf.animate([{ zIndex: i + 1 }, { zIndex: i + 1, offset: .5 }, { zIndex: 3 * spreads.length - i, offset: .5 }, { zIndex: 3 * spreads.length - i }], timing);
          leaf.querySelectorAll('.shade').forEach(el => el.animate([{ opacity: 0 }, { opacity: 1, offset: .5 }, { opacity: 0 }], timing));
          return leaf.animate([{ transform: turned(-180) }, { transform: turned(0) }], timing);
        });
        await swing[0].finished.catch(() => {});
        await pause(ms(90));
      }
      if (!alive.current) return;
      setFolding('homing');
      await book.current.animate([{ transform: REST, opacity: 1 }, { transform: lying(spot), opacity: spot ? 1 : 0 }], { duration: ms(820), easing: 'cubic-bezier(.5,.02,.2,1)', fill: 'both' }).finished.catch(() => {});
      home.show();
      if (!alive.current) return;
      await root.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms(180), fill: 'both' }).finished.catch(() => {});
      if (alive.current) onGone();
    })();
  }, [leaving]);

  // Grow out of the album card that was tapped.
  useLayoutEffect(() => {
    if (!size || !book.current || book.current.dataset.arrived) return;
    book.current.dataset.arrived = '1';
    const spot = home.take(), start = lying(spot);
    const flight = book.current.animate([{ transform: start, opacity: spot ? 1 : 0 }, { transform: REST, opacity: 1 }], { duration: ms(850), easing: 'cubic-bezier(.22,.8,.2,1)' });
    arriving.current = flight.finished.catch(() => {});
  }, [size]);

  async function turn(forward) {
    const index = forward ? flipped : flipped - 1;
    if (busy.current || away.current || index < 0 || index > last) return;
    busy.current = true;
    if (forward) {
      let ready = false;
      const loading = ensure(index).then(() => { ready = true; });
      await Promise.race([loading, pause(120)]);
      if (!ready) { setWaiting(true); await Promise.race([loading, pause(6000)]); }
      if (!alive.current) return;
      setWaiting(false);
      if (away.current) { busy.current = false; return; }
    }
    const leaf = leaves.current[index];
    flushSync(() => { setTurning(index); setFocus(forward ? 'left' : 'right'); });
    const timing = { duration: ms(TURN), easing: TURN_EASE, fill: 'forwards' };
    const animation = leaf.animate([{ transform: turned(forward ? 0 : -180) }, { transform: turned(forward ? -180 : 0) }], timing);
    leaf.querySelectorAll('.shade').forEach(el => el.animate([{ opacity: 0 }, { opacity: 1, offset: .5 }, { opacity: 0 }], { duration: ms(TURN), easing: 'ease-in-out' }));
    await animation.finished.catch(() => {});
    if (!alive.current) return;
    // The sheet's own style now matches the last frame, so dropping the animation is invisible.
    flushSync(() => { setFlipped(forward ? index + 1 : index); setTurning(-1); });
    animation.cancel();
    busy.current = false;
  }

  function lift(id) {
    const position = current?.photos.findIndex(p => p.id === id) ?? -1;
    if (position < 0 || busy.current || away.current || airborne.has(id) || !media[id]) return;
    const print = root.current.querySelector(`[data-print="${id}"]`);
    const area = root.current.getBoundingClientRect(), box = print.getBoundingClientRect();
    const photo = current.photos[position], right = position >= current.left.length;
    const local = right ? position - current.left.length : position;
    const fit = fitPrint(layouts[id] || defaultLayout(photo, local, right), media[id].ratio, Boolean(photo.caption?.trim()));
    const width = Math.min(area.width * (size.narrow ? .92 : .8), (area.height - (size.narrow ? 190 : 150)) * 100 / fit.units, 1180);
    // Where the print will rest once the camera has settled on its page.
    const desk = stage.current.getBoundingClientRect(), height = Math.round(size.page / PAGE_RATIO);
    const camera = size.narrow ? (right ? -1 : 1) * size.page / 2 : 0;
    const printWidth = size.page * fit.width / 100;
    const home = {
      x: desk.left - area.left + desk.width / 2 + camera + (right ? 0 : -size.page) + size.page * fit.left / 100 + printWidth / 2,
      y: desk.top - area.top + (desk.height - height) / 2 + height * fit.top / 100 + printWidth * fit.units / 200,
    };
    setFocus(right ? 'right' : 'left');
    setFlights(list => [
      ...list.map(f => ({ ...f, closing: true })),
      {
        photo, number: current.start + position + 1, first: !revealed.has(id), closing: false,
        start: { x: box.left + box.width / 2 - area.left, y: box.top + box.height / 2 - area.top },
        from: { ...home, width: printWidth, rotation: fit.rotation },
        to: { x: area.width / 2, y: area.height / 2, width, height: width * fit.units / 100 },
      },
    ]);
  }
  const putBack = () => setFlights(list => list.map(f => ({ ...f, closing: true })));
  const opened = id => setRevealed(set => (set.has(id) ? set : new Set(set).add(id)));
  const landed = id => setFlights(list => list.filter(f => f.photo.id !== id));

  function next() {
    if (busy.current || away.current || ended) return;
    if (!flipped) return turn(true);
    const fresh = current.photos.find(p => !revealed.has(p.id) && p.id !== lifted?.photo.id);
    if (fresh) return lift(fresh.id);
    if (lifted) return putBack();
    if (flights.length) return;
    if (size.narrow && focus === 'left') return setFocus('right');
    if (spread < last) return turn(true);
    setPlaying(false); setEnded(true);
  }
  function previous() {
    if (busy.current || away.current) return;
    if (ended) return setEnded(false);
    if (lifted) {
      const position = current.photos.indexOf(lifted.photo);
      return position > 0 ? lift(current.photos[position - 1].id) : putBack();
    }
    if (flights.length || !flipped) return;
    if (size.narrow && focus === 'right') return setFocus('left');
    turn(false);
  }
  function pick(id) { if (swipe.swiped.current) return; if (lifted) putBack(); else lift(id); }
  function restart() { setEnded(false); setRevealed(new Set()); if (last === 0) return; rewind(); }
  async function rewind() {
    busy.current = true;
    leaves.current.forEach((leaf, i) => i && leaf.getAnimations().forEach(a => a.cancel()));
    setFlipped(1); setFocus('left'); busy.current = false;
  }

  const actions = useRef({});
  actions.current = { next, previous, escape: () => !away.current && (lifted ? putBack() : onClose()) };
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); actions.current.escape(); }
      else if (e.key === 'ArrowRight' || (e.key === ' ' && !e.target.closest?.('button'))) { e.preventDefault(); actions.current.next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); actions.current.previous(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    if (!playing || ended || turning >= 0 || waiting) return;
    const timer = setTimeout(() => actions.current.next(), lifted ? 3600 : 700);
    return () => clearTimeout(timer);
  }, [playing, ended, turning, waiting, flipped, flights, revealed, focus]);

  const swipe = useSwipe(next, previous);
  const onStage = () => { if (swipe.swiped.current) return; if (lifted) putBack(); else next(); };

  const characters = Array.isArray(layouts.__characters) ? layouts.__characters : [];
  const page = (index, side) => {
    const group = spreads[index];
    if (!group) return null;
    return (
      <Page
        side={side} items={group[side]} offset={side === 'left' ? 0 : group.left.length} start={group.start}
        media={media} layouts={layouts} revealed={revealed} airborne={airborne} onPick={pick}
        characters={characters.filter(ch => ch.spread === index && ch.side === side)}
        active={index === spread && turning < 0}
      />
    );
  };
  // Mid-turn the camera already travels to where the book is about to be.
  const heading = folding ? 0 : turning >= 0 ? (turning === flipped ? flipped + 1 : flipped - 1) : flipped;
  const shift = !heading ? -50 : size?.narrow ? (focus === 'left' ? 50 : -50) : 0;
  const count = spreads.length, name = pair(album.title);
  const hint = !flipped ? ['Tap to open the book', 'Chạm để mở sách']
    : lifted ? ['Tap to put the photo back', 'Chạm để đặt ảnh về chỗ cũ']
      : current.photos.some(p => !revealed.has(p.id)) ? ['Tap a photo to turn it over', 'Chạm vào ảnh để lật lên']
        : spread < last ? ['Tap to turn the page', 'Chạm để sang trang'] : ['The last page', 'Trang cuối cùng'];

  return (
    <div className={`book-view ${leaving ? 'is-leaving' : ''} ${folding === 'homing' ? 'is-homing' : ''}`} ref={root} role="dialog" aria-modal="true" aria-label={name.en} tabIndex={-1} {...swipe.handlers}>
      <div className="view-back" />
      <header className="view-top">
        <h2><Bi {...name} /></h2>
        <button className="icon-button" onClick={onClose} aria-label={both('Close the book', 'Đóng sách')}><X size={20} /></button>
      </header>
      <div className="book-stage" ref={stage} onClick={onStage}>
        {size && (
          <div className="book" ref={book} style={{ width: size.page * 2, height: Math.round(size.page / PAGE_RATIO), '--page': `${size.page}px` }}>
            <div className="book-camera" style={{ transform: `translate3d(${shift / 2}%,0,0)` }}>
              <div className="book-board">{page(last, 'right')}</div>
              {spreads.map((_, i) => {
                const down = i < flipped;
                return (
                  <div
                    key={i} className={`leaf ${i ? '' : 'leaf-cover'}`} ref={el => { leaves.current[i] = el; }}
                    style={{ transform: turned(down ? -180 : 0), zIndex: turning === i ? count + 2 : down ? i + 1 : count - i }}
                  >
                    <div className="leaf-front">{i ? page(i - 1, 'right') : <BookCover title={album.title} />}</div>
                    <div className="leaf-back">{page(i, 'left')}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {waiting && <span className="book-wait" role="status"><Bi en="Fetching the photos…" vi="Đang lấy ảnh…" /></span>}
      </div>
      <div className={`book-dim ${lifted ? 'on' : ''}`} onClick={() => !swipe.swiped.current && putBack()} />
      {flights.map(f => <Flight key={f.photo.id} flight={f} media={media[f.photo.id]} onOpen={opened} onLanded={landed} />)}
      <footer className="view-bottom">
        <span className="view-count">{revealed.size} / {photos.length}</span>
        <div className="view-controls">
          <button className="icon-button" onClick={previous} disabled={!flipped} aria-label={both('Back', 'Lùi lại')}><ChevronLeft size={20} /></button>
          <button className="icon-button" onClick={() => setPlaying(p => !p)} aria-label={playing ? both('Pause', 'Dừng tự chạy') : both('Play by itself', 'Tự chạy')}>{playing ? <Pause size={17} /> : <Play size={17} />}</button>
          <button className="icon-button" onClick={next} aria-label={both('Next', 'Tiếp theo')}><ChevronRight size={20} /></button>
        </div>
        <span className="view-hint"><Bi en={hint[0]} vi={hint[1]} /></span>
      </footer>
      {ended && (
        <div className="view-end">
          <h3><Bi en={<>Some moments <em>never leave us.</em></>} vi="Có những khoảnh khắc ở lại mãi cùng ta." /></h3>
          <div>
            <button className="button" onClick={restart}><RotateCcw size={16} /><span className="two"><Bi en="From the beginning" vi="Xem lại từ đầu" /></span></button>
            <button className="button button-gold" onClick={onClose}><span className="two"><Bi en="Close the book" vi="Khép sách lại" /></span></button>
          </div>
        </div>
      )}
    </div>
  );
}
