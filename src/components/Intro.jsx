import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, Shuffle } from 'lucide-react';
import { fallbackToOriginal, sizedUrl } from '../lib/images.js';
import { useDialog, useScrollLock } from '../lib/hooks.js';
import { STORIES } from '../content.js';

export function Gate({ onEnter }) {
  const [leaving, setLeaving] = useState(false);
  useScrollLock(!leaving);
  const enter = () => { if (leaving) return; setLeaving(true); onEnter(); };
  return (
    <div className={`gate ${leaving ? 'leaving' : ''}`}>
      <div>
        <img src="/logo-256.png" width="96" height="96" alt="" />
        <p>Điều gì đưa bạn đến đây?</p>
        <button className="button button-gold" onClick={enter} autoFocus>Vào gặp tụi mình</button>
      </div>
    </div>
  );
}

export function Hero({ photos, memberCount, onStory, onPhoto, onRandom }) {
  return (
    <header className="hero">
      <div className="hero-copy">
        <h1>Tìm tụi mình à? <em>Thấy rồi đó.</em></h1>
        <p>Một thế giới nhỏ của những khoảnh khắc, những nơi đã qua, và {memberCount} con người làm chúng đáng nhớ.</p>
        <div className="hero-actions">
          <button className="button button-gold" onClick={() => onStory('who')}>{STORIES.who.label}</button>
          <button className="button" onClick={() => onStory('begin')}>{STORIES.begin.label}</button>
        </div>
        {photos.length > 0 && <button className="text-button" onClick={onRandom}><Shuffle size={16} /> Xem một kỷ niệm bất kỳ</button>}
      </div>
      <div className={`hero-prints prints-${photos.length}`}>
        {photos.map((photo, i) => (
          <button key={photo.id} className={`hero-print p${i + 1}`} onClick={() => onPhoto(photo)} aria-label={photo.caption?.trim() ? `Xem ảnh ${photo.caption}` : 'Xem ảnh'}>
            <img src={sizedUrl(photo.storage_path, 640)} alt="" onError={fallbackToOriginal(photo.storage_path)} />
          </button>
        ))}
      </div>
      <a className="hero-down" href="#thanh-vien" aria-label="Xuống phần thành viên" onClick={e => { e.preventDefault(); document.getElementById('thanh-vien')?.scrollIntoView({ behavior: 'smooth' }); }}><ArrowDown size={20} /></a>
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
    <div className="story" role="dialog" aria-modal="true" aria-label={story.label} ref={root} tabIndex={-1} onClick={next}>
      <div className="story-progress">{story.pages.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
      <button className="text-button story-close" onClick={e => { e.stopPropagation(); onClose(); }}><ArrowLeft size={16} /> Quay lại</button>
      <div className="story-page" key={step}>
        <span>{story.overline}</span>
        <h2>{page.title}</h2>
        <p>{page.body}</p>
      </div>
      <button className="button" onClick={e => { e.stopPropagation(); next(); }}>{step < story.pages.length - 1 ? 'Đọc tiếp' : 'Xong'}</button>
    </div>
  );
}
