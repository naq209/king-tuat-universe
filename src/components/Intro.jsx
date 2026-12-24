import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { fallbackToOriginal, sizedUrl } from '../lib/images.js';
import { useDialog, useScrollLock } from '../lib/hooks.js';
import { STORIES } from '../content.js';
import Bi, { both } from './Bi.jsx';
import { Sheen, Shine, Sun } from './Light.jsx';

export function Gate({ onEnter }) {
  const [leaving, setLeaving] = useState(false);
  useScrollLock(!leaving);
  const enter = () => { if (leaving) return; setLeaving(true); onEnter(); };
  return (
    <div className={`gate ${leaving ? 'leaving' : ''}`}>
      <div>
        <img src="/logo-256.png" width="120" height="120" alt="" />
        <p><Bi en="What brings you here?" vi="Điều gì đã đưa bạn đến đây?" /></p>
        <button className="button button-gold" onClick={enter} autoFocus><span className="two"><Bi en="Come meet us all" vi="Vào gặp chúng mình" /></span></button>
      </div>
    </div>
  );
}

export function Hero({ photo, onStory, onPhoto }) {
  return (
    <header className="hero">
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
          <Sheen />
          <span className="hero-photo"><img src={sizedUrl(photo.storage_path, 1600)} alt="" fetchpriority="high" onError={fallbackToOriginal(photo.storage_path)} /><Shine /></span>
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
  const story = STORIES[id], page = story.pages[step];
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
      <div className="story-progress">{story.pages.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
      <button className="text-button story-close" onClick={e => { e.stopPropagation(); onClose(); }}><ArrowLeft size={16} /> {both('Return', 'Quay lại')}</button>
      <div className="story-page" key={step}>
        <h2><Bi en={page.en} vi={page.vi} /></h2>
        <p><Bi en={page.bodyEn} vi={page.bodyVi} /></p>
      </div>
      <button className="button" onClick={e => { e.stopPropagation(); next(); }}><span className="two">{step < story.pages.length - 1 ? <Bi en="Continue" vi="Đọc tiếp" /> : <Bi en="Close" vi="Khép lại" />}</span></button>
    </div>
  );
}
