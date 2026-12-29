import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { fallbackToOriginal, sizedUrl } from '../lib/images.js';
import { reducedMotion, useDialog, useSwipe } from '../lib/hooks.js';
import { isEmptySeat, memberPhoto, pair } from '../content.js';
import Bi, { both, Stroke } from './Bi.jsx';
import { Shine, WindowLight } from './Light.jsx';
import Vinyl, { hasSong } from './Vinyl.jsx';

const two = n => String(n).padStart(2, '0');

function Portrait({ member, number, width }) {
  const path = memberPhoto(member);
  if (!path) return <span className="monogram" aria-hidden="true">{two(number)}</span>;
  return <img src={sizedUrl(path, width)} alt={member.name} loading={width > 700 ? 'eager' : 'lazy'} decoding="async" onError={fallbackToOriginal(path)} />;
}

// The ring a photographer draws around the frame worth printing.
const Pencil = () => <svg className="pencil" viewBox="0 0 100 130" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M62 5C28 1 6 24 5 62c-1 41 17 63 47 62 31-1 45-28 43-66C93 24 74 6 41 9" /></svg>;

export function Members({ members, onOpen }) {
  const seats = members.map((member, i) => ({ member, number: i + 1 }));
  const known = seats.filter(s => !isEmptySeat(s.member)), empty = seats.filter(s => isEmptySeat(s.member));
  return (
    <section className="paper" id="thanh-vien"><WindowLight /><div className="section members">
      <header className="section-head reveal">
        <h2><Bi en={<>Thirteen souls, <em>one story.</em></>} vi="Mười ba con người, một câu chuyện." /></h2>
      </header>
      <div className="member-grid">
        {known.map(({ member, number }) => (
          <button className="member reveal" key={number} data-member={number} onClick={() => onOpen(number)}>
            <span className="member-photo"><span className="member-window"><Portrait member={member} number={number} width={640} />{memberPhoto(member) && <span className="in-colour" aria-hidden="true"><Portrait member={member} number={number} width={640} /></span>}<Shine /></span><Pencil /><i className="frame-number" aria-hidden="true">{two(number)}</i></span>
            <span className="member-name">{member.name}</span>
            {member.role && <span className="member-role"><Bi {...pair(member.role)} /></span>}
          </button>
        ))}
      </div>
      {empty.length > 0 && (
        <div className="seats reveal">
          <p><Bi en={`${empty.length} seats still waiting`} vi={`Còn ${empty.length} chỗ đang chờ chủ nhân`} /></p>
          <ul className="blank-film">{empty.map(({ number }) => <li key={number}><span>{two(number)}</span></li>)}</ul>
        </div>
      )}
    </div></section>
  );
}

// Where someone's frame is on the film right now, if it is on screen.
function frameOf(number) {
  const box = document.querySelector(`[data-member="${number}"] .member-window`)?.getBoundingClientRect();
  return box?.width && box.bottom > 90 && box.top < window.innerHeight - 40 ? box : null;
}

export function MemberProfile({ members, number, music, onOpen, onClose }) {
  const root = useRef(null), print = useRef(null), first = useRef(number), left = useRef(false);
  const [leaving, setLeaving] = useState(false);
  useDialog(root);
  // The print is taken off the film to open, and goes back to its frame to close.
  const travel = (at, options) => {
    const el = print.current, box = el.querySelector('img,.monogram').getBoundingClientRect(), all = el.getBoundingClientRect(), s = at.width / box.width;
    return el.animate([
      { translate: `${at.left + at.width / 2 - all.left - all.width / 2}px ${at.top + at.height / 2 - all.top - all.height / 2 + (all.height - box.height) / 2 * s * .7}px`, scale: s, rotate: '-1.3deg' },
      { translate: '0px 0px', scale: 1, rotate: '-2.2deg' },
    ], { easing: 'cubic-bezier(.3,.85,.25,1)', ...options });
  };
  useLayoutEffect(() => { const at = !reducedMotion() && frameOf(number); if (at) travel(at, { duration: 750 }); }, []);
  const leave = async () => {
    if (left.current) return;
    left.current = true;
    const at = !reducedMotion() && frameOf(number);
    if (at) { setLeaving(true); await travel(at, { duration: 560, direction: 'reverse', easing: 'cubic-bezier(.5,0,.6,.2)', fill: 'both' }).finished.catch(() => {}); }
    onClose();
  };
  const known = members.map((m, i) => ({ m, n: i + 1 })).filter(x => !isEmptySeat(x.m));
  const at = known.findIndex(x => x.n === number);
  const move = step => known.length > 1 && !left.current && onOpen(known[(at + step + known.length) % known.length].n);
  const actions = useRef({});
  actions.current = { move, leave };
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') actions.current.leave();
      if (e.key === 'ArrowRight') actions.current.move(1);
      if (e.key === 'ArrowLeft') actions.current.move(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const swipe = useSwipe(() => move(1), () => move(-1));
  const member = members[number - 1];
  return (
    <div className={`profile paper ${leaving ? 'is-leaving' : ''}`} role="dialog" aria-modal="true" aria-label={member.name} ref={root} tabIndex={-1} {...swipe.handlers}>
      <div className="profile-wall" onClick={leave} />
      <article className={`profile-card ${number === first.current ? '' : 'is-next'}`} key={number}>
        <div className="profile-photo taped" ref={print}><span className="profile-window"><Portrait member={member} number={number} width={960} /><Shine /></span><span className="profile-number">{two(number)}</span></div>
        <div className="profile-text">
          <h2>{member.name}<Stroke /></h2>
          {member.role && <p className="profile-role"><Bi {...pair(member.role)} /></p>}
          {member.bio && <p className="profile-bio"><Bi {...pair(member.bio)} /></p>}
          {hasSong(member.song) && <Vinyl key={number} song={member.song} portrait={memberPhoto(member)} music={music} />}
          <div className="profile-others">
            <button className="icon-button" onClick={() => move(-1)} aria-label={both('Previous', 'Người trước')}><ChevronLeft size={20} /></button>
            <div className="contact">{known.map(({ m, n }) => <button key={n} className={n === number ? 'on' : ''} onClick={() => n !== number && onOpen(n)} aria-label={m.name}><Portrait member={m} number={n} width={320} /></button>)}</div>
            <button className="icon-button" onClick={() => move(1)} aria-label={both('Next', 'Người tiếp theo')}><ChevronRight size={20} /></button>
          </div>
        </div>
      </article>
      <button className="icon-button profile-close" onClick={leave} aria-label={both('Close', 'Đóng')}><X size={20} /></button>
    </div>
  );
}
