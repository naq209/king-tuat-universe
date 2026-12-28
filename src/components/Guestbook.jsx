import React, { useCallback, useEffect, useState } from 'react';
import { Feather } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import Bi, { both, Stroke } from './Bi.jsx';
import { Specks } from './Light.jsx';

// The guestbook: anyone can sign it, but a line shows only once an admin has
// approved it (row level security in supabase/guestbook.sql enforces this).
const PAGE = 12;
const LIMITS = { name: 60, message: 600 };
const dateOf = iso => new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const lastSigned = () => { try { return Number(localStorage.getItem('kt-signed') || 0); } catch { return 0; } };

export default function Guestbook() {
  const [entries, setEntries] = useState(null), [shown, setShown] = useState(PAGE);
  const [draft, setDraft] = useState({ name: '', message: '', site: '' });
  const [mine, setMine] = useState(null); // what this visitor has just signed, still unread
  const [state, setState] = useState('idle'); // idle | sending | sent | wait | error

  const load = useCallback(async () => {
    if (!supabase) { setEntries([]); return; }
    const { data, error } = await supabase.from('guestbook_entries').select('id,name,message,created_at').eq('approved', true).order('created_at', { ascending: false }).limit(200);
    setEntries(error ? [] : data);
  }, []);
  useEffect(() => { load(); }, [load]);

  const set = key => e => { setDraft(d => ({ ...d, [key]: e.target.value })); if (state !== 'sending') setState('idle'); };
  const submit = async e => {
    e.preventDefault();
    const name = draft.name.trim(), message = draft.message.trim();
    if (!name || !message || state === 'sending') return;
    // The hidden field only catches bots; they are thanked and nothing is sent.
    if (draft.site) { setState('sent'); return; }
    if (Date.now() - lastSigned() < 60_000) { setState('wait'); return; }
    setState('sending');
    const { error } = supabase ? await supabase.from('guestbook_entries').insert({ name, message }) : { error: true };
    if (error) { setState('error'); return; }
    try { localStorage.setItem('kt-signed', String(Date.now())); } catch { /* private mode */ }
    setMine({ name, message });
    setDraft({ name: '', message: '', site: '' });
    setState('sent');
  };

  const list = entries || [];
  return (
    <section className="guestbook" id="luu-but">
      <Specks few />
      <div className="section">
        <header className="section-head reveal">
          <h2><Bi en={<>Leave a line <em>in our book.</em></>} vi="Để lại vài dòng trong sổ lưu bút." /></h2>
          <p className="guestbook-lead"><Bi en="Friends, teachers, anyone who passed through our story: write us something to keep." vi="Bạn bè, thầy cô, hay bất kỳ ai từng đi qua câu chuyện này: viết cho chúng mình đôi dòng để giữ lại nhé." /></p>
        </header>
        <div className="guestbook-spread reveal">
          <form className="guestbook-page" onSubmit={submit}>
            <span className="guestbook-ribbon" aria-hidden="true" />
            <label><span className="two"><Bi en="Your name" vi="Tên của bạn" /></span>
              <input className="signature" value={draft.name} maxLength={LIMITS.name} required autoComplete="name" onChange={set('name')} />
              {draft.name.trim() && <Stroke />}
            </label>
            <label><span className="two"><Bi en="A few lines" vi="Vài dòng gửi lại" /></span>
              <textarea value={draft.message} maxLength={LIMITS.message} required rows={6} onChange={set('message')} />
              <small>{draft.message.length}/{LIMITS.message}</small>
            </label>
            <label className="guestbook-trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={draft.site} onChange={set('site')} /></label>
            <button className="button button-gold" disabled={state === 'sending'}><Feather size={17} /><span className="two"><Bi en={state === 'sending' ? 'Signing…' : 'Sign the book'} vi={state === 'sending' ? 'Đang gửi…' : 'Ký vào sổ'} /></span></button>
            <p className={`guestbook-note ${state}`} role="status">
              {state === 'sent' ? <Bi en="Thank you. Your words will appear once one of us has read them." vi="Cảm ơn bạn. Lời nhắn sẽ hiện lên sau khi chúng mình đọc và duyệt." />
                : state === 'wait' ? <Bi en="You signed a moment ago. Please wait a minute before writing again." vi="Bạn vừa ký xong. Đợi một phút rồi hãy viết tiếp nhé." />
                  : state === 'error' ? <Bi en="The book could not be reached. Please try again." vi="Chưa gửi được lời nhắn. Bạn thử lại nhé." />
                    : <Bi en="Every message is read before it appears here." vi="Mỗi lời nhắn được đọc trước khi hiện lên đây." />}
            </p>
          </form>
          <div className="guestbook-notes">
            {entries && !list.length && !mine && <p className="guestbook-empty"><Bi en="The first page is still blank. Be the first to write on it." vi="Trang đầu tiên vẫn còn trống. Hãy là người viết đầu tiên." /></p>}
            <ul>
              {mine && (
                <li className="guestbook-entry is-mine" style={{ '--tilt': '1.4deg' }}>
                  <blockquote>{mine.message}</blockquote>
                  <footer><strong>{mine.name}<Stroke /></strong><span><Bi en="Waiting to be read" vi="Đang chờ được đọc" /></span></footer>
                </li>
              )}
              {list.slice(0, shown).map((entry, i) => (
                <li key={entry.id} className="guestbook-entry" style={{ '--tilt': `${[-2.2, 1.6, -0.8, 2.6, -1.4, 0.9][i % 6]}deg`, '--n': i % PAGE }}>
                  <blockquote>{entry.message}</blockquote>
                  <footer><strong>{entry.name}<Stroke /></strong><time dateTime={entry.created_at}>{dateOf(entry.created_at)}</time></footer>
                </li>
              ))}
            </ul>
            {list.length > shown && <button className="button" onClick={() => setShown(n => n + PAGE)} aria-label={both('Read more', 'Xem thêm')}><span className="two"><Bi en="Turn the page" vi="Lật trang tiếp" /></span></button>}
          </div>
        </div>
      </div>
    </section>
  );
}
