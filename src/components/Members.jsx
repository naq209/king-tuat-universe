import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { fallbackToOriginal, sizedUrl } from '../lib/images.js';
import { useDialog, useSwipe } from '../lib/hooks.js';
import { isEmptySeat, memberPhoto } from '../content.js';

const two = n => String(n).padStart(2, '0');

function Portrait({ member, number, width }) {
  const path = memberPhoto(member);
  if (!path) return <span className="monogram" aria-hidden="true">{two(number)}</span>;
  return <img src={sizedUrl(path, width)} alt={member.name} loading={width > 700 ? 'eager' : 'lazy'} decoding="async" onError={fallbackToOriginal(path)} />;
}

export function Members({ members, onOpen }) {
  const seats = members.map((member, i) => ({ member, number: i + 1 }));
  const known = seats.filter(s => !isEmptySeat(s.member)), empty = seats.filter(s => isEmptySeat(s.member));
  return (
    <section className="section members" id="thanh-vien">
      <header className="section-head reveal">
        <h2>Mười ba người, <em>một câu chuyện</em></h2>
        <p>Chạm vào từng người để xem kỹ hơn.</p>
      </header>
      <div className="member-grid">
        {known.map(({ member, number }) => (
          <button className="member reveal" key={number} onClick={() => onOpen(number)}>
            <span className="member-photo"><Portrait member={member} number={number} width={640} /></span>
            <span className="member-name">{member.name}</span>
            {member.role && <span className="member-role">{member.role}</span>}
          </button>
        ))}
      </div>
      {empty.length > 0 && (
        <div className="seats reveal">
          <p>{empty.length} chỗ đang chờ chủ nhân</p>
          <ul>{empty.map(({ number }) => <li key={number}>{two(number)}</li>)}</ul>
        </div>
      )}
    </section>
  );
}

export function MemberProfile({ members, number, onOpen, onClose }) {
  const root = useRef(null);
  useDialog(root);
  const known = members.map((m, i) => ({ m, n: i + 1 })).filter(x => !isEmptySeat(x.m));
  const at = known.findIndex(x => x.n === number);
  const move = step => known.length > 1 && onOpen(known[(at + step + known.length) % known.length].n);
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
  const member = members[number - 1];
  return (
    <div className="profile" role="dialog" aria-modal="true" aria-label={member.name} ref={root} tabIndex={-1} onClick={e => e.target === e.currentTarget && onClose()} {...swipe.handlers}>
      <article className="profile-card" key={number}>
        <div className="profile-photo"><Portrait member={member} number={number} width={960} /></div>
        <div className="profile-text">
          <span className="profile-number">{two(number)}</span>
          <h2>{member.name}</h2>
          {member.role && <p className="profile-role">{member.role}</p>}
          {member.bio && <p className="profile-bio">{member.bio}</p>}
          <div className="view-controls">
            <button className="icon-button" onClick={() => move(-1)} aria-label="Người trước"><ChevronLeft size={20} /></button>
            <button className="icon-button" onClick={() => move(1)} aria-label="Người tiếp theo"><ChevronRight size={20} /></button>
          </div>
        </div>
        <button className="icon-button profile-close" onClick={onClose} aria-label="Đóng"><X size={20} /></button>
      </article>
    </div>
  );
}
