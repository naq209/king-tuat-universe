import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { MAP_H, MAP_W, drawSheet } from '../lib/map.js';
import { reducedMotion } from '../lib/hooks.js';

/* The paper itself: one drawing cut into four panels, hinged like a folded map.
   Drawn to canvas once per size, so unfolding and walking never redraw it. */
export function MapSheet({ width, unfold = false, onOpen }) {
  const root = useRef(null), first = useRef(null), opened = useRef(!unfold);
  const height = width / MAP_W * MAP_H, panel = width / 4;
  useLayoutEffect(() => {
    let live = true;
    const draw = () => {
      if (!live || !root.current) return;
      const k = Math.min(window.devicePixelRatio || 1, 2400 / width), sheet = drawSheet(width * k);
      root.current.querySelectorAll('canvas').forEach((canvas, i) => {
        canvas.width = Math.ceil((panel + 1) * k); canvas.height = sheet.height;
        canvas.getContext('2d').drawImage(sheet, -Math.round(i * panel * k), 0);
      });
    };
    draw();
    return () => { live = false; };
  }, [width]);
  useEffect(() => {
    if (opened.current) { onOpen?.(); return; }
    opened.current = true;
    const steps = Array.from({ length: 31 }, (_, i) => i / 30), angle = t => 84 * (1 - t);
    const options = { duration: reducedMotion() ? 1 : 1500, easing: 'cubic-bezier(.5,.05,.2,1)', fill: 'backwards' };
    root.current.querySelectorAll('.map-panel').forEach((el, i) => {
      el.animate([{ transform: `rotateY(${i ? (i % 2 ? -168 : 168) : 84}deg)` }, { transform: 'rotateY(0deg)' }], options);
      el.firstChild.nextSibling.animate([{ opacity: i % 2 ? .75 : .3 }, { opacity: 0 }], options);
    });
    const slide = first.current.animate(steps.map(t => ({ transform: `translateX(${width / 2 * (1 - Math.cos(angle(t) * Math.PI / 180))}px)`, opacity: Math.min(1, t * 8) })), options);
    let live = true;
    slide.finished.then(() => live && onOpen?.()).catch(() => {});
    return () => { live = false; opened.current = false; };
  }, []);
  const hinge = i => i < 4 && (
    <div className="map-panel" style={{ width: panel, height, left: i ? panel : 0 }}><canvas style={{ width: panel + 1, height }} /><span />{hinge(i + 1)}</div>
  );
  return <div className="map-sheet" ref={root} style={{ width, height }}><div className="map-hinge" ref={first}>{hinge(0)}</div></div>;
}

// The folded map lying on the home page.
export function MapCover({ map, roads }) {
  const ref = useRef(null);
  useEffect(() => {
    const sheet = drawSheet(900);
    ref.current.querySelectorAll('canvas').forEach((canvas, i) => { canvas.width = 225; canvas.height = sheet.height; canvas.getContext('2d').drawImage(sheet, -i * 225, 0); });
  }, []);
  return (
    <span className="map-cover" ref={ref}>
      {[0, 1, 2, 3].map(i => (
        <span key={i}>
          <canvas />
          <svg viewBox={`${i * 400} 0 400 ${MAP_H}`} aria-hidden="true">
            {roads.map(r => <path key={r.id} d={r.d} />)}
            {map.stops.map(s => <circle key={s.id} cx={s.x * 16} cy={s.y * 10} r="15" />)}
          </svg>
        </span>
      ))}
    </span>
  );
}
export const useRoads = (map, make) => useMemo(() => map.stops.map(s => make(s, map)), [map]);
