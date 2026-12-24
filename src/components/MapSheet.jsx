import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { MAP_H, MAP_W, drawSheet } from '../lib/map.js';

/* The paper, folded in half twice like a real one: the left half closes over the
   right, then the top half closes over the bottom. What is left on top is the
   back of the top right quarter, which carries the mark.
   Drawn to canvas once per size, so folding never redraws it. */
export function MapSheet({ width }) {
  const root = useRef(null);
  const w = width / 2, h = width / MAP_W * MAP_H / 2;
  useLayoutEffect(() => {
    const k = Math.min(window.devicePixelRatio || 1, 2400 / width), sheet = drawSheet(width * k);
    root.current.querySelectorAll('canvas').forEach(canvas => {
      canvas.width = Math.ceil((w + 1) * k); canvas.height = Math.ceil((h + 1) * k);
      canvas.getContext('2d').drawImage(sheet, -Math.round(canvas.dataset.x * w * k), -Math.round(canvas.dataset.y * h * k));
    });
  }, [width]);
  const face = (x, y, cover) => (
    <>
      <span className="map-front"><canvas data-x={x} data-y={y} style={{ width: w + 1, height: h + 1 }} /><i /></span>
      <span className={`map-back ${cover ? 'is-cover' : ''}`}>{cover && <MapFace />}<i /></span>
    </>
  );
  const half = y => (
    <div className={`map-half ${y ? '' : 'map-lid'}`} style={{ width, height: h, top: y * h }}>
      <div className="map-quarter" style={{ width: w, height: h, left: w }}>{face(1, y, !y)}</div>
      <div className="map-quarter map-wing" style={{ width: w, height: h }}>{face(0, y)}</div>
    </div>
  );
  return <div className="map-sheet" ref={root} style={{ width, height: h * 2 }}><div className="map-folds">{half(1)}{half(0)}</div></div>;
}

// Moments of the one movement; folding is the same movement run backwards.
const LANDED = .34, LID = .68;
const EASE = 'cubic-bezier(.45,.05,.3,1)';
export const FOLD = { landed: LANDED, lid: LID, ease: EASE };
export function foldSheet(root, options) {
  const run = (el, frames) => el.animate(frames.map(f => ({ easing: EASE, ...f })), options);
  const all = selector => [...root.querySelectorAll(selector)];
  const wing = 'translateZ(1px) rotateY(180deg)', flat = 'translateZ(0px) rotateY(0deg)';
  const lid = 'translateZ(4px) rotateX(-180deg)', open = 'translateZ(0px) rotateX(0deg)';
  return [
    ...all('.map-folds').map(el => run(el, [{ transform: 'translate(-25%,-25%)' }, { transform: 'translate(-25%,-25%)', offset: LANDED }, { transform: 'translate(-25%,0%)', offset: LID }, { transform: 'translate(0%,0%)' }])),
    ...all('.map-lid').map(el => run(el, [{ transform: lid }, { transform: lid, offset: LANDED }, { transform: open, offset: LID }, { transform: open }])),
    ...all('.map-wing').map(el => run(el, [{ transform: wing }, { transform: wing, offset: LID - .01 }, { transform: flat }])),
    // Light falls off a flap as it swings.
    ...all('.map-front i').map(el => run(el, [{ opacity: .55 }, { opacity: .4, offset: LID }, { opacity: 0 }])),
    ...all('.map-lid .is-cover i').map(el => run(el, [{ opacity: 0 }, { opacity: 0, offset: LANDED }, { opacity: .6, offset: LID }, { opacity: .6 }])),
    ...all('.map-wing .map-back i').map(el => run(el, [{ opacity: .12 }, { opacity: .12, offset: LID }, { opacity: .6 }])),
  ];
}

const MapFace = () => <span className="map-face"><span><img src="/logo-256.png" alt="" draggable="false" /></span></span>;
// The folded map lying on the home page.
export const MapCover = ({ slug }) => <span className="map-cover" data-cover={slug}><MapFace /></span>;
export const useRoads = (map, make) => useMemo(() => map.stops.map(s => make(s, map)), [map]);
