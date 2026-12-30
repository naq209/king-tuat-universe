import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { fallbackToOriginal, sizedUrl } from '../lib/images.js';
import { useDialog, useScrollLock } from '../lib/hooks.js';
import { knock } from '../lib/glass.js';
import { STORIES } from '../content.js';
import Bi, { both } from './Bi.jsx';
import { Shine, Sun } from './Light.jsx';

export function Gate({ open, onEnter }) {
  const [leaving, setLeaving] = useState(false);
  useScrollLock(!open);
  const enter = () => { if (leaving) return; setLeaving(true); onEnter(); };
  // The button settles with a wobble once it is in. The first wobble is slow for the browser to draw,
  // so it is spent here and the press that opens the site stays smooth.
  const arrive = e => { if (e.animationName === 'rise') knock(e.currentTarget); };
  return (
    <div className={`gate ${leaving ? 'leaving' : ''}`}>
      {['one', 'two'].map(side => <div key={side} className={`gate-film ${side}`} aria-hidden="true"><span>{Array.from({ length: 26 }, (_, i) => <i key={i}>{String(i % 13 + 1).padStart(2, '0')}</i>)}</span></div>)}
      <div className="gate-dawn" aria-hidden="true"><i /><i /></div>
      <div className="gate-in">
        <div className="gate-print taped">
          <div><img src="/logo-256.png" width="120" height="120" alt="" /><span className="en" lang="en">What brings you here?</span></div>
          <span className="vi" lang="vi">Điều gì đã đưa bạn đến đây?</span>
        </div>
        <button className="button button-gold" onClick={enter} onAnimationEnd={arrive} autoFocus><span className="two"><Bi en="Come meet us all" vi="Vào gặp chúng mình" /></span></button>
      </div>
      <div className="gate-white" aria-hidden="true" />
    </div>
  );
}

// The group photo, made of thirteen prints laid over each other: one for each of us.
// Where each lies on the whole picture (left, top, width, height in %), its tilt, and its layer.
// The outer ones reach past the picture, so it is drawn 3% larger on every side.
const PRINTS = [
  [0, 1, 26, 35, -2.4, 1], [24, -2, 27, 37, 1.6, 3], [49, 0, 26, 35, -1.2, 2], [73, -1, 27, 36, 2.6, 1],
  [-2, 32, 22, 37, 1.8, 4], [18, 33, 23, 36, -1.6, 5], [39, 31, 23, 39, 1, 7], [60, 33, 22, 36, -2, 6], [80, 31, 22, 38, 1.4, 4],
  [1, 66, 27, 35, -1.4, 6], [26, 67, 25, 34, 2.2, 5], [49, 66, 27, 35, -2.6, 8], [74, 67, 26, 34, 1.2, 5],
];

export function Hero({ held, photo, onStory, onPhoto }) {
  return (
    <header className="hero" inert={held}>
      <div className="hero-copy">
        <h1><Bi en={<><span className="line">Looking for us?</span> <em className="line">You’ve found us.</em></>} vi="Bạn tìm chúng mình? Chúng mình ở đây." /></h1>
        <p><Bi en="A little world made of moments, places, and the people who made them matter." vi="Một thế giới nhỏ của những khoảnh khắc, những nơi từng qua, và những người đã khiến tất cả trở nên đáng nhớ." /></p>
        <div className="hero-actions">
          <button className="button button-gold" onClick={() => onStory('who')}><span className="two"><Bi en={STORIES.who.en} vi={STORIES.who.vi} /></span></button>
          <button className="button" onClick={() => onStory('begin')}><span className="two"><Bi en={STORIES.begin.en} vi={STORIES.begin.vi} /></span></button>
        </div>
      </div>
      {photo && (
        <button className="hero-frame" onClick={() => onPhoto(photo)} aria-label={both('See this photo', 'Xem ảnh này')}>
          <span className="hero-prints">
            {PRINTS.map(([x, y, w, h, tilt, layer], i) => (
              <span className="hero-print" key={i} data-x={x + w / 2 - 50} data-y={y + h / 2 - 50} data-tilt={tilt} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, rotate: `${tilt}deg`, zIndex: layer, '--i': i }}>
                <span><img src={sizedUrl(photo.storage_path, 1600)} alt="" fetchpriority={i ? undefined : 'high'} onError={fallbackToOriginal(photo.storage_path)} style={{ left: `${(-3 - x) / w * 100}%`, top: `${(-3 - y) / h * 100}%`, width: `${10600 / w}%`, height: `${10600 / h}%` }} /></span>
              </span>
            ))}
            <Shine />
          </span>
          <i className="hero-flare" aria-hidden="true" />
        </button>
      )}
      <Sun />
    </header>
  );
}

export function Story({ id, onClose }) {
  const root = useRef(null);
  const [step, setStep] = useState(0);
  useDialog(root);
  const story = STORIES[id];
  const next = () => (step < story.pages.length - 1 ? setStep(step + 1) : onClose());
  const back = () => setStep(s => Math.max(0, s - 1));
  const actions = useRef({});
  actions.current = { next, back, onClose };
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') actions.current.onClose();
      else if (e.key === 'ArrowRight') actions.current.next();
      else if (e.key === 'ArrowLeft') actions.current.back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className="story" role="dialog" aria-modal="true" aria-label={story.en} ref={root} tabIndex={-1} onClick={next}>
      <div className="story-top">
        <button className="text-button" onClick={e => { e.stopPropagation(); onClose(); }}><ArrowLeft size={16} /> {both('Return', 'Quay lại')}</button>
        <div className="story-progress" aria-hidden="true">{story.pages.map((_, i) => <i key={i} className={i <= step ? 'on' : ''}>{i + 1}</i>)}</div>
      </div>
      <div className="story-cards" aria-live="polite">
        {story.pages.map((page, i) => (
          <div className={`story-page ${i === step ? 'on' : i > step ? 'ahead' : ''}`} key={i} aria-hidden={i !== step} style={{ '--tilt': `${[-1.4, 1.8, -2.6, .8][i % 4]}deg` }}>
            <h2><Bi en={page.en} vi={page.vi} /></h2>
            <p><Bi en={page.bodyEn} vi={page.bodyVi} /></p>
          </div>
        ))}
      </div>
      <button className="button" onClick={e => { e.stopPropagation(); next(); }}><span className="two">{step < story.pages.length - 1 ? <Bi en="Continue" vi="Đọc tiếp" /> : <Bi en="Close" vi="Khép lại" />}</span></button>
    </div>
  );
}
