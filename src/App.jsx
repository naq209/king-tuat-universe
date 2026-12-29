import React, { cloneElement, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LockKeyhole, Music2, Pause, Shuffle, SkipForward } from 'lucide-react';
import { supabase } from './lib/supabase.js';
import { BOOK_SLUG } from './lib/bookLayout.js';
import { SKY_SLUG } from './lib/sky.js';
import { MAP_SLUG, trialMap } from './lib/map.js';
import { CAMERA_SLUG } from './lib/camera.js';
import { PARTY_SLUG } from './lib/party.js';
import { followNav, followScroll } from './lib/scroll.js';
import { makeLight } from './lib/light.js';
import { flash, writeWithFinger } from './lib/spark.js';
import { reducedMotion, useMusic, useRoute } from './lib/hooks.js';
import { FALLBACK_ALBUMS, FALLBACK_MEMBERS, isEmptySeat } from './content.js';
import { Gate, Hero, Story } from './components/Intro.jsx';
import { MemberProfile, Members } from './components/Members.jsx';
import Bi, { both } from './components/Bi.jsx';
import { Specks, Sun } from './components/Light.jsx';
import Albums from './components/Albums.jsx';
import Book from './components/Book.jsx';
import AdventureMap from './components/AdventureMap.jsx';
import NightSky from './components/NightSky.jsx';
import InstantCamera from './components/Camera.jsx';
import Party from './components/Party.jsx';
import Lightbox from './components/Lightbox.jsx';
import Guestbook from './components/Guestbook.jsx';

const Admin = lazy(() => import('./components/Admin.jsx'));

// Sample views with borrowed photos, at #/thu/<name>.
const TRIALS = { 'ban-do': MAP_SLUG, 'bau-troi': SKY_SLUG, 'may-anh': CAMERA_SLUG, 'ban-tiec': PARTY_SLUG };

const parse = (value, fallback) => {
  if (!value) return fallback;
  try { return JSON.parse(value) ?? fallback; } catch { return fallback; }
};
const byOrder = (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || new Date(a.created_at) - new Date(b.created_at);
const seen = () => { try { return sessionStorage.getItem('kt-entered') === '1'; } catch { return false; } };

// One thread for each of the thirteen, meeting in the middle.
const Threads = () => (
  <svg className="threads reveal" viewBox="0 0 1120 400" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({ length: 13 }, (_, i) => { const x = 20 + i * 90, way = (i * 5) % 13; return <path key={i} pathLength="1" style={{ '--i': way }} d={`M${x} 0C${x + (i % 2 ? 50 : -50)} ${110 + way * 6} 560 ${90 + way * 9} 560 310`} />; })}
    <path className="one" pathLength="1" d="M560 306V392" />
    {Array.from({ length: 13 }, (_, i) => { const x = 20 + i * 90, way = (i * 5) % 13; return <path key={`l${i}`} className="run" pathLength="1" style={{ '--i': way }} d={`M${x} 0C${x + (i % 2 ? 50 : -50)} ${110 + way * 6} 560 ${90 + way * 9} 560 310V392`} />; })}
  </svg>
);

export default function App() {
  const [albums, setAlbums] = useState(FALLBACK_ALBUMS), [photos, setPhotos] = useState([]);
  const [settings, setSettings] = useState({});
  const [loaded, setLoaded] = useState(!supabase), [failed, setFailed] = useState(false);
  const [link, open, close] = useRoute();
  const [gate, setGate] = useState(() => !seen()), [entering, setEntering] = useState(false);
  // A shared link opens only after the welcome screen; until then no key can reach it or the page.
  const gated = gate && !entering, route = gated ? null : link, held = gated ? '' : undefined;
  const [adminOpen, setAdminOpen] = useState(false), [recovery, setRecovery] = useState(false);
  const [notice, setNotice] = useState('');
  const [tried, setTried] = useState([]);
  const noticeTimer = useRef(0), ending = useRef(null);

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
  const mapAlbums = useMemo(() => { const list = parse(settings.map_albums, null); return Array.isArray(list) ? list : [MAP_SLUG]; }, [settings.map_albums]);
  const skyAlbums = useMemo(() => { const list = parse(settings.sky_albums, null); return Array.isArray(list) ? list : [SKY_SLUG]; }, [settings.sky_albums]);
  const cameraAlbums = useMemo(() => { const list = parse(settings.camera_albums, null); return Array.isArray(list) ? list : [CAMERA_SLUG]; }, [settings.camera_albums]);
  const partyAlbums = useMemo(() => { const list = parse(settings.party_albums, null); return Array.isArray(list) ? list : [PARTY_SLUG]; }, [settings.party_albums]);
  const maps = useMemo(() => parse(settings.album_maps, {}), [settings.album_maps]);
  const viewOf = album => (books.includes(album.slug) ? 'book' : mapAlbums.includes(album.slug) ? 'map' : skyAlbums.includes(album.slug) ? 'sky' : cameraAlbums.includes(album.slug) ? 'camera' : partyAlbums.includes(album.slug) ? 'party' : 'plain');
  const tracks = useMemo(() => { const list = parse(settings.soundtrack_playlist, null); return Array.isArray(list) ? list : settings.soundtrack_url ? [{ url: settings.soundtrack_url, name: 'Soundtrack' }] : []; }, [settings.soundtrack_playlist, settings.soundtrack_url]);
  const volume = Math.max(0, Math.min(100, Number(settings.soundtrack_volume ?? 28) || 0));
  const music = useMusic(tracks, volume, () => notify(['Music is blocked for now. Tap the music button to try again.', 'Trình duyệt chưa cho phát nhạc. Chạm nút nhạc để thử lại.']));

  const grouped = useMemo(() => {
    const map = new Map();
    [...photos].sort(byOrder).forEach(p => map.set(p.album_id, [...(map.get(p.album_id) || []), p]));
    return map;
  }, [photos]);
  const photosOf = useCallback(id => grouped.get(id) || [], [grouped]);
  const ordered = useMemo(() => albums.flatMap(a => photosOf(a.id)), [albums, photosOf]);
  const heroPhoto = useMemo(() => {
    const book = albums.find(a => books.includes(a.slug) && photosOf(a.id).length);
    return (book ? photosOf(book.id) : ordered)[0];
  }, [albums, books, photosOf, ordered]);

  useEffect(() => {
    const nodes = document.querySelectorAll('.reveal:not(.is-visible)');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { rootMargin: '0px 0px -40px 0px' });
    nodes.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [albums, photos, members]);
  useEffect(makeLight, []);
  useEffect(followNav, []);
  useEffect(() => writeWithFinger(ending.current), []);
  useEffect(followScroll, [albums, photos, settings, tried]);

  function enter() {
    try { sessionStorage.setItem('kt-entered', '1'); } catch { /* private mode */ }
    if (tracks.length) music.play();
    // The page wakes while the screen is all light (light.css), so its first, heavy frame is not seen.
    const quick = reducedMotion();
    setTimeout(() => setEntering(true), quick ? 0 : 690);
    setTimeout(() => setGate(false), quick ? 250 : 1900);
  }
  const openAlbum = album => (photosOf(album.id).length ? open('album', album.slug) : open('thu', Object.keys(TRIALS).find(name => TRIALS[name] === album.slug) || 'ban-do'));
  function random() {
    if (!ordered.length) return;
    flash();
    open('anh', ordered[Math.floor(Math.random() * ordered.length)].id);
  }

  const closing = useRef({ view: null, leaving: false, run: 0 }), [, redraw] = useState(0);
  useEffect(() => { const slug = route?.type === 'thu' && TRIALS[route.id]; if (slug) setTried(list => (list.includes(slug) ? list : [...list, slug])); }, [route]);
  const trial = useMemo(() => (ordered.length ? { photos: ordered.slice(0, 12), config: trialMap(ordered), album: albums.find(a => a.slug === MAP_SLUG) || { title: 'Little Adventures', slug: MAP_SLUG } } : null), [ordered, albums]);
  let view = null;
  if (route?.type === 'album') {
    const album = albums.find(a => a.slug === route.id), list = album ? photosOf(album.id) : [];
    if (list.length) {
      const kind = viewOf(album);
      view = kind === 'map' ? <AdventureMap key={album.id} album={album} photos={list} config={maps[album.slug]} onClose={close} />
        : kind === 'sky' ? <NightSky key={album.id} album={album} photos={list} onClose={close} />
        : kind === 'camera' ? <InstantCamera key={album.id} album={album} photos={list} onClose={close} />
        : kind === 'party' ? <Party key={album.id} album={album} photos={list} onClose={close} />
        : kind === 'book'
          ? <Book key={album.id} album={album} photos={list} layouts={layouts} onClose={close} />
          : <Lightbox key={album.id} title={album.title} photos={list} onClose={close} notify={notify} />;
    }
  } else if (route?.type === 'anh') {
    const photo = photos.find(p => p.id === route.id), album = photo && albums.find(a => a.id === photo.album_id);
    if (album) view = <Lightbox key={photo.id} title={album.title} photos={photosOf(album.id)} startId={photo.id} onClose={close} notify={notify} />;
  } else if (route?.type === 'thu' && route.id === 'ban-do') {
    // A trial of the map with sample places, until the real ones are added.
    if (trial) view = <AdventureMap album={trial.album} photos={trial.photos} config={trial.config} trial onClose={close} />;
  } else if (route?.type === 'thu' && route.id === 'bau-troi') {
    if (trial) view = <NightSky album={albums.find(a => a.slug === SKY_SLUG) || { title: 'Late Night Talks', slug: SKY_SLUG }} photos={trial.photos} trial onClose={close} />;
  } else if (route?.type === 'thu' && route.id === 'may-anh') {
    if (trial) view = <InstantCamera album={albums.find(a => a.slug === CAMERA_SLUG) || { title: 'Random Moments', slug: CAMERA_SLUG }} photos={trial.photos} trial onClose={close} />;
  } else if (route?.type === 'thu' && route.id === 'ban-tiec') {
    if (trial) view = <Party album={albums.find(a => a.slug === PARTY_SLUG) || { title: 'The Celebrations', slug: PARTY_SLUG }} photos={trial.photos} trial onClose={close} />;
  } else if (route?.type === 'nguoi') {
    const member = members[Number(route.id) - 1];
    if (member && !isEmptySeat(member)) view = <MemberProfile members={members} number={Number(route.id)} music={music} onOpen={n => open('nguoi', n)} onClose={close} />;
  } else if (route?.type === 'chuyen' && ['who', 'begin'].includes(route.id)) {
    view = <Story id={route.id} onClose={close} />;
  }
  const missing = Boolean(route && !view);
  // Books and maps play themselves shut, then go. Until then the last one stays
  // mounted, whether it was closed by its button, Esc or the phone's Back button.
  if (view && [Book, AdventureMap, NightSky, InstantCamera, Party].includes(view.type)) {
    if (closing.current.leaving) closing.current.run += 1; // opened again mid-close
    view = cloneElement(view, { key: `${view.key}-${closing.current.run}` });
    closing.current = { ...closing.current, view, leaving: false };
  } else if (!route && closing.current.view) {
    closing.current.leaving = true;
    view = cloneElement(closing.current.view, { leaving: true, onGone: () => { closing.current = { ...closing.current, view: null, leaving: false }; redraw(n => n + 1); } });
  } else closing.current = { ...closing.current, view: null, leaving: false };
  // A shared link to something that has since been removed.
  useEffect(() => {
    if (loaded && !failed && missing) { notify(['This page is no longer here.', 'Nội dung này không còn ở đây.']); close(); }
  }, [loaded, failed, missing]);

  const glide = () => (reducedMotion() ? 'auto' : 'smooth');
  const jump = id => e => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: glide() }); };

  return (
    <div className={`app ${gated ? 'is-gated' : ''}`}>
      {gate && <Gate open={entering} onEnter={enter} />}
      <nav className="nav" inert={held}>
        <span className="pane nav-pane" aria-hidden="true" />
        <a className="brand" href="/" aria-label="King Tuất"><img src="/logo-256.png" width="38" height="38" alt="" />King Tuất</a>
        <div className="nav-links">
          <span className="pane nav-links-pane" aria-hidden="true" /><span className="nav-drop" aria-hidden="true" />
          <a href="#thanh-vien" onClick={jump('thanh-vien')}><Bi en="The people" vi="Thành viên" /></a>
          <a href="#ky-niem" onClick={jump('ky-niem')}><Bi en="The memories" vi="Kỷ niệm" /></a>
          <a href="#luu-but" onClick={jump('luu-but')}><Bi en="Guestbook" vi="Lưu bút" /></a>
        </div>
        <div className="nav-tools">
          {tracks.length > 0 && (
            <>
              <button className={`icon-button ${music.playing ? 'is-on' : ''}`} onClick={music.playing ? music.pause : music.play} aria-label={music.playing ? both('Pause music', 'Tắt nhạc') : both('Play music', 'Bật nhạc')} title={music.playing ? both('Pause music', 'Tắt nhạc') : both('Play music', 'Bật nhạc')}>{music.playing ? <Pause size={17} /> : <Music2 size={17} />}</button>
              {music.playing && tracks.length > 1 && <button className="icon-button music-next" onClick={music.next} aria-label={both('Next track', 'Bài tiếp theo')} title={both('Next track', 'Bài tiếp theo')}><SkipForward size={16} /></button>}
            </>
          )}
          {ordered.length > 0 && <button className="icon-button" onClick={random} aria-label={both('A memory at random', 'Một kỷ niệm bất kỳ')} title={both('A memory at random', 'Một kỷ niệm bất kỳ')}><Shuffle size={16} /></button>}
          <button className="icon-button" onClick={() => setAdminOpen(true)} aria-label={both('Admin', 'Quản trị')} title={both('Admin', 'Quản trị')}><LockKeyhole size={16} /></button>
        </div>
      </nav>
      <Hero held={held} photo={heroPhoto} onStory={id => open('chuyen', id)} onPhoto={p => open('anh', p.id)} />
      <main inert={held}>
        <Members members={members} onOpen={n => open('nguoi', n)} />
        {failed && <p className="load-error" role="alert"><Bi en="The photos could not be loaded." vi="Chưa tải được ảnh." /> <button className="text-button" onClick={reload}>{both('Try again', 'Thử lại')}</button></p>}
        <div className="night">
        <Sun />
        {loaded && <Albums albums={albums} photosOf={photosOf} viewOf={viewOf} tried={tried} onOpen={openAlbum} />}
        <Guestbook />
        <section className="closing reveal" ref={ending}><Specks few /><h2><Bi en={<><span>Different paths,</span> <em>one unforgettable story.</em></>} vi="Mỗi người một lối đi, chung một câu chuyện khó quên." /></h2><p><Bi en="And this is only the beginning." vi="Và đây mới chỉ là khởi đầu." /></p>
          <p className="draw-hint"><Bi en="Press, hold and drag in the dark to write with light." vi="Nhấn giữ rồi kéo trong khoảng tối để viết bằng ánh sáng." /></p><Threads /></section>
        <footer className="footer"><button className="home-again" onClick={() => window.scrollTo({ top: 0, behavior: glide() })} aria-label={both('Back to the top', 'Về đầu trang')}><img src="/logo-256.png" width="56" height="56" alt="" loading="lazy" />King Tuất</button><p><Bi en="An archive of friendship" vi="Nơi lưu giữ một tình bạn" /></p></footer>
        </div>
      </main>
      {view}
      {adminOpen && (
        <Suspense fallback={null}>
          <Admin {...{ albums, photosOf, members, tracks, volume, books, mapAlbums, skyAlbums, cameraAlbums, partyAlbums, maps, reload, notify, recovery }} onRecovered={() => setRecovery(false)} onClose={() => setAdminOpen(false)} />
        </Suspense>
      )}
      <div className="toast-region" role="status">{notice && <div className="toast">{Array.isArray(notice) ? <Bi en={notice[0]} vi={notice[1]} /> : notice}</div>}</div>
    </div>
  );
}
