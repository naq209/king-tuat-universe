import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { pair } from '../content.js';
import { useSwipe } from '../lib/hooks.js';
import { preload } from '../lib/images.js';
import Bi, { both } from './Bi.jsx';

/* The photos kept at one place or star. They rise out of its mark, are dealt one after
   another, and drop back into it; only the last one earns the tick. */
export default function Postcards({ stop, root, done, onDone }) {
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
        <img src={c.media.src} alt={caption || label.en || ''} decoding="sync" draggable="false" />
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    );
  };
  return (
    <div className={`cards ${closing ? 'closing' : ''}`} ref={box} style={from} {...swipe.handlers}>
      <div className="cards-dim" onClick={() => !swipe.swiped.current && leave()} />
      {label.en ? <h3><Bi {...label} /></h3> : <span />}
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
            : <button className="icon-button is-tick" onClick={next} aria-label={both(...done)}><Check size={20} /></button>}
        </div>
      </div>
    </div>
  );
}
