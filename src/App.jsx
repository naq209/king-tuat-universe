import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LockKeyhole, Music2, Pause, Shuffle, SkipForward } from 'lucide-react';
import { supabase } from './lib/supabase.js';
import { BOOK_SLUG } from './lib/bookLayout.js';
import { useMusic, useRoute } from './lib/hooks.js';
import { FALLBACK_ALBUMS, FALLBACK_MEMBERS, isEmptySeat } from './content.js';
import { Gate, Hero, Story } from './components/Intro.jsx';
import { MemberProfile, Members } from './components/Members.jsx';
import Albums from './components/Albums.jsx';
import Book from './components/Book.jsx';
import Lightbox from './components/Lightbox.jsx';

const Admin = lazy(() => import('./components/Admin.jsx'));

const parse = (value, fallback) => {
  if (!value) return fallback;
  try { return JSON.parse(value) ?? fallback; } catch { return fallback; }
};
const byOrder = (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || new Date(a.created_at) - new Date(b.created_at);
const seen = () => { try { return sessionStorage.getItem('kt-entered') === '1'; } catch { return false; } };

export default function App() {
  const [albums, setAlbums] = useState(FALLBACK_ALBUMS), [photos, setPhotos] = useState([]);
  const [settings, setSettings] = useState({});
  const [loaded, setLoaded] = useState(!supabase), [failed, setFailed] = useState(false);
  const [route, open, close] = useRoute();
  const [gate, setGate] = useState(() => !seen());
  const [adminOpen, setAdminOpen] = useState(false), [recovery, setRecovery] = useState(false);
  const [notice, setNotice] = useState('');
  const origin = useRef(null), noticeTimer = useRef(0);

  const notify = useCallback(text => {
    clearTimeout(noticeTimer.current);
    setNotice(text);
    noticeTimer.current = setTimeout(() => setNotice(''), 4500);
  }, []);

  const reload = useCallback(async () => {
    if (!supabase) return;
    const [a, p, s] = await Promise.all([
      supabase.from('albums').select('*').order('sort_order'),
      supabase.from('photos').select('*').order('sort_order').order('created_at'),
      supabase.from('site_settings').select('key,value'),
    ]).catch(() => [{ error: true }, { error: true }, { error: true }]);
    if (!a.error) setAlbums(a.data);
    if (!p.error) setPhotos(p.data);
    if (!s.error) setSettings(Object.fromEntries(s.data.map(row => [row.key, row.value])));
    setFailed(Boolean(a.error || p.error));
    setLoaded(true);
  }, []);
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (event === 'PASSWORD_RECOVERY') { setRecovery(true); setAdminOpen(true); }
    });
    return () => subscription.unsubscribe();
  }, []);

  const members = useMemo(() => { const list = parse(settings.member_profiles, null); return Array.isArray(list) && list.length ? list : FALLBACK_MEMBERS; }, [settings.member_profiles]);
  const layouts = useMemo(() => parse(settings.graduation_book_layout, {}), [settings.graduation_book_layout]);
  const books = useMemo(() => { const list = parse(settings.book_albums, null); return Array.isArray(list) ? list : [BOOK_SLUG]; }, [settings.book_albums]);
  const tracks = useMemo(() => { const list = parse(settings.soundtrack_playlist, null); return Array.isArray(list) ? list : settings.soundtrack_url ? [{ url: settings.soundtrack_url, name: 'Soundtrack' }] : []; }, [settings.soundtrack_playlist, settings.soundtrack_url]);
  const volume = Math.max(0, Math.min(100, Number(settings.soundtrack_volume ?? 28) || 0));
  const music = useMusic(tracks, volume, () => notify('Trình duyệt chưa cho phát nhạc. Chạm nút nhạc để thử lại.'));

  const grouped = useMemo(() => {
    const map = new Map();
    [...photos].sort(byOrder).forEach(p => map.set(p.album_id, [...(map.get(p.album_id) || []), p]));
    return map;
  }, [photos]);
  const photosOf = useCallback(id => grouped.get(id) || [], [grouped]);
  const ordered = useMemo(() => albums.flatMap(a => photosOf(a.id)), [albums, photosOf]);
  const heroPhotos = useMemo(() => {
    const book = albums.find(a => books.includes(a.slug) && photosOf(a.id).length);
    return (book ? photosOf(book.id) : ordered).slice(0, 2);
  }, [albums, books, photosOf, ordered]);

  useEffect(() => {
    const nodes = document.querySelectorAll('.reveal:not(.is-visible)');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { rootMargin: '0px 0px -40px 0px' });
    nodes.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [albums, photos, members]);

  function enter() {
    try { sessionStorage.setItem('kt-entered', '1'); } catch { /* private mode */ }
    if (tracks.length) music.play();
    setTimeout(() => setGate(false), 900);
  }
  function openAlbum(album, cover) {
    const box = cover?.getBoundingClientRect();
    origin.current = box ? { left: box.left, top: box.top, width: box.width, height: box.height } : null;
    open('album', album.slug);
  }
  function random() {
    if (!ordered.length) return;
    open('anh', ordered[Math.floor(Math.random() * ordered.length)].id);
  }

  let view = null;
  if (route?.type === 'album') {
    const album = albums.find(a => a.slug === route.id), list = album ? photosOf(album.id) : [];
    if (list.length) {
      view = books.includes(album.slug)
        ? <Book key={album.id} album={album} photos={list} layouts={layouts} origin={origin.current} onClose={close} />
        : <Lightbox key={album.id} title={album.title} photos={list} onClose={close} notify={notify} />;
    }
  } else if (route?.type === 'anh') {
    const photo = photos.find(p => p.id === route.id), album = photo && albums.find(a => a.id === photo.album_id);
    if (album) view = <Lightbox key={photo.id} title={album.title} photos={photosOf(album.id)} startId={photo.id} onClose={close} notify={notify} />;
  } else if (route?.type === 'nguoi') {
    const member = members[Number(route.id) - 1];
    if (member && !isEmptySeat(member)) view = <MemberProfile members={members} number={Number(route.id)} onOpen={n => open('nguoi', n)} onClose={close} />;
  } else if (route?.type === 'chuyen' && ['who', 'begin'].includes(route.id)) {
    view = <Story id={route.id} onClose={close} />;
  }
  // A shared link to something that has since been removed.
  useEffect(() => {
    if (loaded && !failed && route && !view) { notify('Không tìm thấy nội dung này.'); close(); }
  }, [loaded, failed, route, Boolean(view)]);

  const jump = id => e => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); };

  return (
    <div className="app">
      {gate && <Gate onEnter={enter} />}
      <nav className="nav">
        <a className="brand" href="/" aria-label="King Tuất, về đầu trang"><img src="/logo-256.png" width="34" height="34" alt="" />King <em>Tuất</em></a>
        <div className="nav-links">
          <a href="#thanh-vien" onClick={jump('thanh-vien')}>Thành viên</a>
          <a href="#ky-niem" onClick={jump('ky-niem')}>Kỷ niệm</a>
          {ordered.length > 0 && <button className="icon-button" onClick={random} aria-label="Xem một kỷ niệm bất kỳ" title="Kỷ niệm bất kỳ"><Shuffle size={16} /></button>}
          <button className="icon-button" onClick={() => setAdminOpen(true)} aria-label="Quản trị" title="Quản trị"><LockKeyhole size={16} /></button>
        </div>
      </nav>
      <Hero photos={heroPhotos} memberCount={members.length} onStory={id => open('chuyen', id)} onPhoto={p => open('anh', p.id)} onRandom={random} />
      <main>
        <Members members={members} onOpen={n => open('nguoi', n)} />
        {failed && <p className="load-error" role="alert">Không tải được ảnh. <button className="text-button" onClick={reload}>Thử lại</button></p>}
        {loaded && <Albums albums={albums} photosOf={photosOf} isBook={a => books.includes(a.slug)} onOpen={openAlbum} total={photos.length} />}
        <section className="closing reveal"><h2>Mỗi đứa một đường, <em>chung một câu chuyện.</em></h2><p>Và đây mới chỉ là phần đầu.</p></section>
      </main>
      <footer className="footer">King Tuất</footer>
      {tracks.length > 0 && !gate && (
        <div className={`music ${music.playing ? 'playing' : ''}`}>
          <button className="icon-button" onClick={music.playing ? music.pause : music.play} aria-label={music.playing ? 'Tắt nhạc' : 'Bật nhạc'} title={music.playing ? 'Tắt nhạc' : 'Bật nhạc'}>{music.playing ? <Pause size={17} /> : <Music2 size={17} />}</button>
          {music.playing && tracks.length > 1 && <button className="icon-button" onClick={music.next} aria-label="Bài tiếp theo" title="Bài tiếp theo"><SkipForward size={16} /></button>}
        </div>
      )}
      {view}
      {adminOpen && (
        <Suspense fallback={null}>
          <Admin {...{ albums, photosOf, members, tracks, volume, books, reload, notify, recovery }} onRecovered={() => setRecovery(false)} onClose={() => setAdminOpen(false)} />
        </Suspense>
      )}
      <div className="toast-region" role="status">{notice && <div className="toast">{notice}</div>}</div>
    </div>
  );
}
