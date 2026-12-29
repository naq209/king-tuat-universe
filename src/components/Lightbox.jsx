import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Share2, X } from 'lucide-react';
import { fallbackToOriginal, preload, sizedUrl } from '../lib/images.js';
import { pair } from '../content.js';
import Bi, { both } from './Bi.jsx';
import { Shine } from './Light.jsx';
import { useDialog, useSwipe } from '../lib/hooks.js';

const Print = ({ photo, alt = '', className = '', ...rest }) => (
  <figure className={`lightbox-print ${className}`} style={{ '--r': photo.ratio, '--tilt': `${photo.tilt}deg`, '--way': photo.way }} {...rest}>{photo.lost ? <p className="lightbox-lost"><Bi en="This photo could not be loaded." vi="Chưa tải được tấm ảnh này." /></p> : <span className="lightbox-window"><img src={photo.src} alt={alt} decoding="sync" /><Shine /></span>}<figcaption>{photo.caption}</figcaption></figure>
);

export default function Lightbox({ title, photos, startId, onClose, notify }) {
  const root = useRef(null), strip = useRef(null), wanted = useRef(0), way = useRef(0);
  const first = Math.max(0, photos.findIndex(p => p.id === startId));
  const [index, setIndex] = useState(first);
  const [shown, setShown] = useState(null);     // the photo on screen, already decoded
  const [before, setBefore] = useState(null);   // fading out underneath
  const [playing, setPlaying] = useState(false);
  useDialog(root);
  const photo = photos[index], name = pair(title);
  const many = photos.length > 1;
  const go = (to, side) => { way.current = side; setIndex(to); };
  const move = step => many && go((index + step + photos.length) % photos.length, step);

  // Swap only once the next photo is decoded, so it never flashes half loaded.
  useEffect(() => {
    const ticket = ++wanted.current;
    preload(photo.storage_path).then(found => {
      if (ticket !== wanted.current) return;
      setShown(old => { if (old && old.id !== photo.id) setBefore(old); return { id: photo.id, src: found.src, ratio: found.ratio, lost: !found.image, caption: photo.caption?.trim(), tilt: [-.9, .7, -.4, 1.1][index % 4], way: way.current }; });
      if (many) [1, photos.length - 1].forEach(d => preload(photos[(index + d) % photos.length].storage_path));
    });
    strip.current?.children[index]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    return () => { wanted.current += 1; };
  }, [photo.id]);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => move(1), 4500);
    return () => clearTimeout(timer);
  }, [playing, shown?.id]);

  const actions = useRef({});
  actions.current = { move, onClose };
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') actions.current.onClose();
      if (e.key === 'ArrowRight') actions.current.move(1);
      if (e.key === 'ArrowLeft') actions.current.move(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const swipe = useSwipe(() => move(1), () => move(-1));

  async function share() {
    const url = `${window.location.origin}/#/anh/${photo.id}`;
    try {
      if (navigator.share) await navigator.share({ title: 'King Tuất', url });
      else { await navigator.clipboard.writeText(url); notify(['Link copied.', 'Đã chép liên kết của ảnh.']); }
    } catch (error) { if (error.name !== 'AbortError') notify(['The link could not be copied.', 'Chưa chép được liên kết.']); }
  }

  return (
    <div className="lightbox" ref={root} role="dialog" aria-modal="true" aria-label={name.en} tabIndex={-1} {...swipe.handlers}>
      <header className="view-top">
        <h2><Bi {...name} /></h2>
        <div className="view-controls">
          <button className="icon-button" onClick={share} aria-label={both('Share', 'Chia sẻ ảnh')}><Share2 size={17} /></button>
          <button className="icon-button" onClick={onClose} aria-label={both('Close', 'Đóng')}><X size={20} /></button>
        </div>
      </header>
      <div className="lightbox-stage" onClick={e => { if (!swipe.swiped.current && e.target === e.currentTarget) onClose(); }}>
        {before && before.id !== shown?.id && <Print key={`out-${before.id}`} photo={before} className="leaving" onAnimationEnd={() => setBefore(null)} />}
        {shown ? <Print key={shown.id} photo={shown} alt={shown.caption || name.en} /> : <span className="book-wait" role="status"><Bi en="Fetching the photo…" vi="Đang lấy ảnh…" /></span>}
        {many && <button className="icon-button side left" onClick={() => move(-1)} aria-label={both('Previous', 'Ảnh trước')}><ChevronLeft size={22} /></button>}
        {many && <button className="icon-button side right" onClick={() => move(1)} aria-label={both('Next', 'Ảnh sau')}><ChevronRight size={22} /></button>}
      </div>
      <footer className="lightbox-bottom">
        {many && (
          <div className="lightbox-row">
            <button className="icon-button" onClick={() => setPlaying(p => !p)} aria-label={playing ? both('Pause', 'Dừng trình chiếu') : both('Slideshow', 'Trình chiếu')}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
            <div className="lightbox-strip" ref={strip}>
              {photos.map((p, i) => (
                <button key={p.id} className={i === index ? 'on' : ''} onClick={() => i !== index && go(i, i > index ? 1 : -1)} aria-label={both(`Photo ${i + 1}`, `Ảnh ${i + 1}`)}>
                  <img src={sizedUrl(p.storage_path, 320)} alt="" loading="lazy" onError={fallbackToOriginal(p.storage_path)} />
                </button>
              ))}
            </div>
            <span className="view-count">{index + 1} / {photos.length}</span>
          </div>
        )}
      </footer>
    </div>
  );
}
