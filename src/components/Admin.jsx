import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, EyeOff, ImagePlus, LogOut, Music2, Trash2, Upload, X } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { fallbackToOriginal, shrinkImage, sizedUrl } from '../lib/images.js';
import MapEditor from './MapEditor.jsx';
import { useDialog } from '../lib/hooks.js';
import { memberPhoto } from '../content.js';
import Bi from './Bi.jsx';
import { hasSong, songTitle } from './Vinyl.jsx';
import { spotifyInfo, spotifyTrack } from '../lib/spotify.js';
import '../styles/admin.css';

const safeName = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]/g, '-');
const slugify = text => text.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const memories = () => supabase.storage.from('memories');

async function functionError(error, data, fallback) {
  if (data?.error) return data.error;
  const payload = await error?.context?.clone?.().json().catch(() => null);
  return payload?.error || error?.message || fallback;
}
async function saveSetting(key, value) {
  const { error } = await supabase.from('site_settings').upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) throw error;
}
async function uploadImage(folder, file) {
  if (!file.type.startsWith('image/')) throw new Error(`${file.name} không phải là ảnh.`);
  const small = await shrinkImage(file);
  const path = `${folder}/${crypto.randomUUID()}-${safeName(small.name)}`;
  const { error } = await memories().upload(path, small, { cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return path;
}
async function addPhotos(albumId, files, list, caption, onStep) {
  let order = list.length ? Math.max(...list.map(p => p.sort_order ?? 0)) + 1 : 1;
  const ids = [], problems = [];
  for (const [i, file] of files.entries()) {
    onStep(i + 1, files.length);
    try {
      const path = await uploadImage(albumId, file);
      const { data, error } = await supabase.from('photos').insert({ album_id: albumId, storage_path: path, caption, sort_order: order }).select('id').single();
      if (error) { await memories().remove([path]); throw error; }
      ids.push(data.id); order += 1;
    } catch (error) { problems.push(`${file.name}: ${error.message}`); }
  }
  return { ids, problems };
}
const Thumb = ({ path }) => (path ? <img className="thumb" src={sizedUrl(path, 320)} alt="" loading="lazy" onError={fallbackToOriginal(path)} /> : <span className="thumb" />);

export default function Admin({ albums, photosOf, members, tracks, volume, books, mapAlbums, skyAlbums, cameraAlbums, partyAlbums, maps, reload, notify, recovery, onRecovered, onClose }) {
  const root = useRef(null);
  const [session, setSession] = useState(null), [role, setRole] = useState(null), [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false), [tab, setTab] = useState('photos');
  useDialog(root);

  useEffect(() => {
    if (!supabase) { setChecking(false); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); if (!data.session) setChecking(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!session) { setRole(null); return; }
    let live = true;
    supabase.from('admin_members').select('user_id,role').eq('user_id', session.user.id).maybeSingle().then(({ data, error }) => {
      if (!live) return;
      setRole(!error && data ? data.role || 'admin' : null); setChecking(false);
    });
    return () => { live = false; };
  }, [session?.user.id]);

  // One place for "disable, try, report" so every action behaves the same.
  async function run(work, done) {
    setBusy(true);
    try { const message = await work(); if (message ?? done) notify(message ?? done); return true; }
    catch (error) { notify(`Không làm được: ${error.message}`); return false; }
    finally { setBusy(false); }
  }
  const [mapping, setMapping] = useState(null);
  const shared = { albums, photosOf, members, tracks, volume, books, mapAlbums, skyAlbums, cameraAlbums, partyAlbums, openMap: setMapping, reload, notify, run, busy, session };
  const owner = role === 'owner';
  const tabs = [['photos', 'Photos', 'Ảnh'], ['albums', 'Albums', 'Album'], ['members', 'People', 'Thành viên'], ['music', 'Music', 'Nhạc'], ['guestbook', 'Guestbook', 'Lưu bút'], ...(owner ? [['access', 'Access', 'Quyền']] : [])];

  return (
    <div className="admin" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="admin-panel" role="dialog" aria-modal="true" aria-label="Quản trị" ref={root} tabIndex={-1} onKeyDown={e => e.key === 'Escape' && !mapping && onClose()}>
        <header className="admin-head">
          <h2>Admin <em>Quản trị</em></h2>
          <button className="icon-button" onClick={onClose} aria-label="Đóng"><X size={20} /></button>
        </header>
        {!supabase ? <p>Chưa cấu hình Supabase. Xem README để thêm biến môi trường.</p>
          : recovery ? <NewPassword {...shared} onDone={onRecovered} />
            : checking ? <p>Đang kiểm tra quyền…</p>
              : !session ? <SignIn {...shared} />
                : !role ? (
                  <div className="admin-form">
                    <p>{session.user.email} chưa có quyền quản trị. Nhờ chủ web cấp quyền cho email này.</p>
                    <button className="button" onClick={() => supabase.auth.signOut()}>Đăng xuất</button>
                  </div>
                ) : (
                  <>
                    <div className="admin-who"><span>{session.user.email} · {owner ? 'Chủ web' : 'Quản trị viên'}</span><button className="text-button" onClick={() => supabase.auth.signOut()}><LogOut size={15} /> Đăng xuất</button></div>
                    <div className="admin-tabs" role="tablist">{tabs.map(([id, en, vi]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}><Bi en={en} vi={vi} /></button>)}</div>
                    {tab === 'photos' && <Photos {...shared} />}
                    {tab === 'albums' && <AlbumsTab {...shared} />}
                    {tab === 'members' && <MembersTab {...shared} />}
                    {tab === 'music' && <MusicTab {...shared} owner={owner} />}
                    {tab === 'guestbook' && <GuestbookTab {...shared} />}
                    {tab === 'access' && owner && <Access {...shared} />}
                  </>
                )}
      </div>
      {role && mapping && albums.some(a => a.id === mapping) && (() => {
        const album = albums.find(a => a.id === mapping);
        return (
          <MapEditor
            key={album.id} album={album} photos={photosOf(album.id)} config={maps[album.slug]} busy={busy} run={run} onClose={() => setMapping(null)}
            saveMap={async map => {
              // Read the latest first, so another album's map is never overwritten.
              const { data, error } = await supabase.from('site_settings').select('value').eq('key', 'album_maps').maybeSingle();
              if (error) throw error;
              await saveSetting('album_maps', JSON.stringify({ ...JSON.parse(data?.value || '{}'), [album.slug]: map }));
              await reload();
            }}
            addPhotos={(files, onStep) => addPhotos(album.id, files, photosOf(album.id), '', onStep)}
          />
        );
      })()}
    </div>
  );
}

function SignIn({ run, busy }) {
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const submit = e => { e.preventDefault(); run(async () => { const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) throw error; }, 'Đã đăng nhập.'); };
  const reset = () => run(async () => {
    if (!email) throw new Error('hãy nhập email trước.');
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    if (error) throw error;
  }, 'Đã gửi email đặt mật khẩu. Mở email và làm theo liên kết.');
  return (
    <form className="admin-form" onSubmit={submit}>
      <label>Email<input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>Mật khẩu<input type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
      <button className="button button-gold" disabled={busy}>Sign in / Đăng nhập</button>
      <button type="button" className="text-button" disabled={busy} onClick={reset}>Tạo hoặc đặt lại mật khẩu qua email</button>
    </form>
  );
}

function NewPassword({ run, busy, onDone }) {
  const [password, setPassword] = useState('');
  const submit = async e => { e.preventDefault(); if (await run(async () => { const { error } = await supabase.auth.updateUser({ password }); if (error) throw error; }, 'Đã lưu mật khẩu mới.')) onDone(); };
  return (
    <form className="admin-form" onSubmit={submit}>
      <label>Mật khẩu mới<input type="password" required minLength={6} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
      <button className="button button-gold" disabled={busy}>Lưu mật khẩu</button>
    </form>
  );
}

function Photos({ albums, photosOf, books, mapAlbums, openMap, reload, run, busy, notify }) {
  const [albumId, setAlbumId] = useState(albums[0]?.id || ''), [caption, setCaption] = useState(''), [drafts, setDrafts] = useState({}), [progress, setProgress] = useState('');
  const album = albums.find(a => a.id === albumId) || albums[0];
  if (!album) return <p>Hãy tạo album trước ở mục Album.</p>;
  const list = photosOf(album.id);

  const add = e => {
    const files = [...e.target.files]; e.target.value = '';
    if (!files.length) return;
    run(async () => {
      const { ids, problems } = await addPhotos(album.id, files, list, caption.trim(), (n, all) => setProgress(`Đang tải ${n}/${all}`));
      const added = ids.length;
      setProgress(''); setCaption(''); await reload();
      return problems.length ? `Đã thêm ${added} ảnh. Lỗi: ${problems.join('; ')}` : `Đã thêm ${added} ảnh.`;
    });
  };
  const reorder = (from, step) => run(async () => {
    const next = [...list]; [next[from], next[from + step]] = [next[from + step], next[from]];
    const results = await Promise.all(next.map((p, i) => (p.sort_order === i + 1 ? {} : supabase.from('photos').update({ sort_order: i + 1 }).eq('id', p.id))));
    await reload();
    const bad = results.find(r => r.error); if (bad) throw bad.error;
  });
  const replace = (photo, e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (file) run(async () => {
      const path = await uploadImage(photo.album_id, file);
      const { error } = await supabase.from('photos').update({ storage_path: path }).eq('id', photo.id);
      if (error) { await memories().remove([path]); throw error; }
      await memories().remove([photo.storage_path]); await reload();
    }, 'Đã thay ảnh.');
  };
  const saveCaption = photo => {
    const text = drafts[photo.id];
    if (text === undefined || text.trim() === (photo.caption || '')) return;
    run(async () => { const { error } = await supabase.from('photos').update({ caption: text.trim() }).eq('id', photo.id); if (error) throw error; await reload(); }, 'Đã lưu chú thích.');
  };
  const remove = photo => {
    if (!confirm('Xóa hẳn ảnh này? Không lấy lại được.')) return;
    run(async () => { const { error } = await supabase.from('photos').delete().eq('id', photo.id); if (error) throw error; await memories().remove([photo.storage_path]); await reload(); }, 'Đã xóa ảnh.');
  };

  return (
    <div className="admin-body">
      <div className="admin-form">
        <label>Album<select value={album.id} onChange={e => setAlbumId(e.target.value)}>{albums.map(a => <option key={a.id} value={a.id}>{a.title} ({photosOf(a.id).length})</option>)}</select></label>
        <label>Chú thích cho ảnh sắp thêm (không bắt buộc)<input value={caption} onChange={e => setCaption(e.target.value)} /></label>
        <label className={`button button-gold ${busy ? 'is-off' : ''}`}><Upload size={16} /> {progress || 'Upload photos / Thêm ảnh'}<input type="file" accept="image/*" multiple disabled={busy} onChange={add} /></label>
        {books.includes(album.slug) && album.slug === 'us-at-graduation' && <a className="button" href="/book-layout.html">Sắp xếp ảnh trong sách</a>}
        {!books.includes(album.slug) && mapAlbums.includes(album.slug) && <button className="button" onClick={() => openMap(album.id)}>Sắp xếp bản đồ</button>}
      </div>
      <ul className="admin-list">
        {list.map((photo, i) => (
          <li key={photo.id}>
            <Thumb path={photo.storage_path} />
            <input aria-label={`Chú thích ảnh ${i + 1}`} placeholder="Chú thích" value={drafts[photo.id] ?? photo.caption ?? ''} onChange={e => setDrafts(d => ({ ...d, [photo.id]: e.target.value }))} onBlur={() => saveCaption(photo)} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} />
            <div className="admin-actions">
              <button className="icon-button" disabled={busy || !i} onClick={() => reorder(i, -1)} aria-label="Đưa lên"><ArrowUp size={15} /></button>
              <button className="icon-button" disabled={busy || i === list.length - 1} onClick={() => reorder(i, 1)} aria-label="Đưa xuống"><ArrowDown size={15} /></button>
              <label className="icon-button" title="Thay ảnh"><ImagePlus size={15} /><input type="file" accept="image/*" disabled={busy} onChange={e => replace(photo, e)} aria-label="Thay ảnh" /></label>
              <button className="icon-button" disabled={busy} onClick={() => remove(photo)} aria-label="Xóa ảnh"><Trash2 size={15} /></button>
            </div>
          </li>
        ))}
        {!list.length && <li className="admin-empty">Album này chưa có ảnh, nên trang chủ xếp vào mục "Còn viết tiếp".</li>}
      </ul>
    </div>
  );
}

function AlbumsTab({ albums, photosOf, books, mapAlbums, skyAlbums, cameraAlbums, partyAlbums, openMap, reload, run, busy }) {
  const [title, setTitle] = useState(''), [description, setDescription] = useState('');
  const create = async e => {
    e.preventDefault();
    if (await run(async () => {
      const slug = slugify(title) || crypto.randomUUID().slice(0, 8);
      const order = Math.max(0, ...albums.map(a => a.sort_order ?? 0)) + 1;
      const { error } = await supabase.from('albums').insert({ title: title.trim(), slug, description: description.trim(), sort_order: order });
      if (error) throw error.code === '23505' ? new Error('đã có album trùng tên.') : error;
      await reload();
    }, 'Đã tạo album.')) { setTitle(''); setDescription(''); }
  };
  return (
    <div className="admin-body">
      <p>Muốn hiện cả hai thứ tiếng thì viết: English | Tiếng Việt</p>
      <ul className="admin-cards">{albums.map(a => <AlbumRow key={a.id} album={a} count={photosOf(a.id).length} {...{ books, mapAlbums, skyAlbums, cameraAlbums, partyAlbums, openMap, reload, run, busy }} />)}</ul>
      <form className="admin-form" onSubmit={create}>
        <h3>Album mới</h3>
        <label>Tên<input required value={title} onChange={e => setTitle(e.target.value)} /></label>
        <label>Mô tả<input value={description} onChange={e => setDescription(e.target.value)} /></label>
        <button className="button button-gold" disabled={busy}>Create album / Tạo album</button>
      </form>
    </div>
  );
}
function AlbumRow({ album, count, books, mapAlbums, skyAlbums, cameraAlbums, partyAlbums, openMap, reload, run, busy }) {
  const [title, setTitle] = useState(album.title), [description, setDescription] = useState(album.description || '');
  const kind = books.includes(album.slug) ? 'book' : mapAlbums.includes(album.slug) ? 'map' : skyAlbums.includes(album.slug) ? 'sky' : cameraAlbums.includes(album.slug) ? 'camera' : partyAlbums.includes(album.slug) ? 'party' : 'plain';
  const changed = title.trim() !== album.title || description.trim() !== (album.description || '');
  // The slug stays, so shared links and the book layout keep working after a rename.
  const save = () => run(async () => { const { error } = await supabase.from('albums').update({ title: title.trim(), description: description.trim() }).eq('id', album.id); if (error) throw error; await reload(); }, 'Đã lưu album.');
  const show = next => run(async () => {
    const put = (list, on) => [...list.filter(s => s !== album.slug), ...(on ? [album.slug] : [])];
    await saveSetting('book_albums', JSON.stringify(put(books, next === 'book')));
    await saveSetting('map_albums', JSON.stringify(put(mapAlbums, next === 'map')));
    await saveSetting('sky_albums', JSON.stringify(put(skyAlbums, next === 'sky')));
    await saveSetting('camera_albums', JSON.stringify(put(cameraAlbums, next === 'camera')));
    await saveSetting('party_albums', JSON.stringify(put(partyAlbums, next === 'party')));
    await reload();
  }, 'Đã đổi cách xem album.');
  const remove = () => { if (confirm(`Xóa album trống "${album.title}"?`)) run(async () => { const { error } = await supabase.from('albums').delete().eq('id', album.id); if (error) throw error; await reload(); }, 'Đã xóa album.'); };
  return (
    <li>
      <label>Tên<input value={title} onChange={e => setTitle(e.target.value)} /></label>
      <label>Mô tả<input value={description} onChange={e => setDescription(e.target.value)} /></label>
      <label>Cách xem<select value={kind} disabled={busy} onChange={e => show(e.target.value)}><option value="plain">Xem từng ảnh</option><option value="book">Cuốn sách</option><option value="map">Tấm bản đồ</option><option value="sky">Bầu trời đêm</option><option value="camera">Máy ảnh lấy liền</option><option value="party">Bàn tiệc</option></select></label>
      {kind === 'map' && <button className="button" onClick={() => openMap(album.id)}>Sắp xếp bản đồ</button>}
      <div className="admin-actions">
        <span>{count} ảnh</span>
        {!count && <button className="text-button" disabled={busy} onClick={remove}>Xóa album</button>}
        <button className="button" disabled={busy || !changed || !title.trim()} onClick={save}>Lưu</button>
      </div>
    </li>
  );
}

function MembersTab({ members, tracks, reload, run, busy }) {
  const save = (index, patch, message) => run(async () => {
    const next = members.map((m, i) => (i === index ? { ...m, ...patch } : m));
    if (patch.name && next.some((m, i) => i !== index && m.name.toLowerCase() === patch.name.toLowerCase())) throw new Error('tên này đã có người dùng.');
    await saveSetting('member_profiles', JSON.stringify(next)); await reload();
  }, message);
  return (
    <div className="admin-body">
      <p>Ai chưa có ảnh và tên thật thì trang chủ chỉ hiện số thứ tự. Câu ngắn và phần giới thiệu viết được hai thứ tiếng: English | Tiếng Việt</p>
      <ul className="admin-cards">{members.map((m, i) => <MemberRow key={i} member={m} index={i} {...{ save, busy, run, members, tracks, reload }} />)}</ul>
    </div>
  );
}
function MemberRow({ member, index, save, busy, run, members, tracks, reload }) {
  const [draft, setDraft] = useState({ name: member.name, role: member.role || '', bio: member.bio || '', song: songTitle(member.song), artist: member.song?.artist || '', spotify: member.song?.spotify || '' });
  const set = key => e => setDraft(d => ({ ...d, [key]: e.target.value }));
  const changed = ['name', 'role', 'bio'].some(k => draft[k].trim() !== (member[k] || '')) || (hasSong(member.song) && (draft.song.trim() !== songTitle(member.song) || draft.artist.trim() !== (member.song.artist || '')));
  // The favourite song lives with the member, in member_profiles: a track from the
  // playlist or a file uploaded just for them. The title is what the record shows.
  const pickSong = e => {
    const url = e.target.value, track = tracks.find(t => t.url === url);
    if (url === (member.song?.url || member.song?.spotify || '')) return;
    const song = url ? { url, title: songTitle(track || member.song) } : undefined;
    setDraft(d => ({ ...d, song: songTitle(song), spotify: '' }));
    save(index, { song }, url ? 'Đã chọn bài hát yêu thích.' : 'Đã bỏ bài hát yêu thích.');
  };
  const uploadSong = e => {
    const file = e.target.files[0]; e.target.value = '';
    if (file) run(async () => {
      if (!file.type.startsWith('audio/')) throw new Error(`${file.name} không phải là tệp nhạc.`);
      const path = `member-songs/member-${String(index + 1).padStart(2, '0')}/${crypto.randomUUID()}-${safeName(file.name)}`;
      const { error } = await supabase.storage.from('soundtrack').upload(path, file);
      if (error) throw error;
      const song = { url: supabase.storage.from('soundtrack').getPublicUrl(path).data.publicUrl, title: songTitle({ name: file.name }) };
      await saveSetting('member_profiles', JSON.stringify(members.map((m, i) => (i === index ? { ...m, song } : m))));
      setDraft(d => ({ ...d, song: song.title }));
      await reload();
    }, 'Đã tải bài hát yêu thích lên.');
  };
  // A Spotify link: the cover goes on the record's label and Spotify plays it.
  const useSpotify = () => run(async () => {
    const track = spotifyTrack(draft.spotify);
    if (!track) throw new Error('đây chưa phải link bài hát Spotify. Mở bài trên Spotify, bấm Chia sẻ → Sao chép link bài hát.');
    const info = await spotifyInfo(track.url).catch(() => null);
    const song = { spotify: track.url, title: info?.title || draft.song.trim() || 'Spotify', ...(info?.cover ? { cover: info.cover } : {}) };
    await saveSetting('member_profiles', JSON.stringify(members.map((m, i) => (i === index ? { ...m, song } : m))));
    setDraft(d => ({ ...d, song: song.title, spotify: track.url }));
    await reload();
    return info ? `Đã gắn bài "${song.title}" từ Spotify.` : 'Đã gắn link Spotify, nhưng chưa lấy được ảnh bìa và tên bài. Bạn sửa tên bài ở ô bên dưới nhé.';
  });
  const own = member.song?.url && !tracks.some(t => t.url === member.song.url);
  const photo = e => {
    const file = e.target.files[0]; e.target.value = '';
    if (file) run(async () => {
      const path = await uploadImage(`member-portraits/member-${String(index + 1).padStart(2, '0')}`, file);
      try { await saveSetting('member_profiles', JSON.stringify(members.map((m, i) => (i === index ? { ...m, image: path } : m)))); }
      catch (error) { await memories().remove([path]); throw error; }
      await reload();
    }, 'Đã đổi ảnh.');
  };
  return (
    <li className="admin-member">
      <label className="admin-portrait"><Thumb path={memberPhoto(member)} /><span>Đổi ảnh</span><input type="file" accept="image/*" disabled={busy} onChange={photo} /></label>
      <div>
        <label>Tên<input value={draft.name} onChange={set('name')} /></label>
        <label>Một câu ngắn<input value={draft.role} onChange={set('role')} /></label>
        <label>Giới thiệu<textarea rows={3} value={draft.bio} onChange={set('bio')} /></label>
        <label>Bài hát yêu thích (phát trên đĩa than ở trang của người này)
          <select value={member.song?.url || member.song?.spotify || ''} disabled={busy} onChange={pickSong}>
            <option value="">Không có</option>
            {member.song?.spotify && <option value={member.song.spotify}>Spotify: {songTitle(member.song)}</option>}
            {own && <option value={member.song.url}>Bài tải riêng: {songTitle(member.song)}</option>}
            {tracks.map(t => <option key={t.url} value={t.url}>{songTitle(t)}</option>)}
          </select>
        </label>
        <label>Hoặc dán link bài hát Spotify<input value={draft.spotify} onChange={set('spotify')} placeholder="https://open.spotify.com/track/…" /></label>
        <button className="button" disabled={busy || !draft.spotify.trim() || draft.spotify.trim() === (member.song?.spotify || '')} onClick={useSpotify}>Dùng bài Spotify này</button>
        <label className={`button ${busy ? 'is-off' : ''}`}><Music2 size={16} /> Tải bài riêng cho người này<input type="file" accept="audio/*" disabled={busy} onChange={uploadSong} /></label>
        {hasSong(member.song) && <label>Tên bài hiện trên đĩa<input value={draft.song} onChange={set('song')} placeholder="Tên bài hát" /></label>}
        {hasSong(member.song) && <label>Ca sĩ, tác giả (hiện khi đĩa phát)<input value={draft.artist} onChange={set('artist')} placeholder="Ví dụ: Sơn Tùng M-TP" /></label>}
        <button className="button" disabled={busy || !changed || !draft.name.trim()} onClick={() => save(index, { name: draft.name.trim(), role: draft.role.trim(), bio: draft.bio.trim(), ...(hasSong(member.song) ? { song: { ...member.song, title: draft.song.trim() || songTitle(member.song), artist: draft.artist.trim() || undefined } } : {}) }, 'Đã lưu thành viên.')}>Lưu</button>
      </div>
    </li>
  );
}

function MusicTab({ tracks, volume, reload, run, busy, owner }) {
  const [level, setLevel] = useState(volume);
  const store = async next => { await saveSetting('soundtrack_playlist', JSON.stringify(next)); await reload(); };
  const add = e => {
    const files = [...e.target.files]; e.target.value = '';
    if (files.length) run(async () => {
      const added = [], problems = [];
      for (const file of files) {
        const path = `soundtrack/${crypto.randomUUID()}-${safeName(file.name)}`;
        const { error } = await supabase.storage.from('soundtrack').upload(path, file);
        if (error) problems.push(`${file.name}: ${error.message}`);
        else added.push({ url: supabase.storage.from('soundtrack').getPublicUrl(path).data.publicUrl, name: file.name });
      }
      if (added.length) await store([...tracks, ...added]);
      return problems.length ? `Đã thêm ${added.length} bài. Lỗi: ${problems.join('; ')}` : `Đã thêm ${added.length} bài.`;
    });
  };
  const move = (from, step) => run(() => { const next = [...tracks]; [next[from], next[from + step]] = [next[from + step], next[from]]; return store(next); });
  const remove = i => { if (confirm(`Bỏ "${tracks[i].name}" khỏi danh sách phát?`)) run(() => store(tracks.filter((_, n) => n !== i)), 'Đã bỏ bài nhạc.'); };
  return (
    <div className="admin-body">
      <div className="admin-form">
        <label className={`button button-gold ${busy ? 'is-off' : ''}`}><Upload size={16} /> Add music / Thêm nhạc<input type="file" accept="audio/*" multiple disabled={busy} onChange={add} /></label>
        {owner && <label>Âm lượng: {level}%<input type="range" min="0" max="100" value={level} onChange={e => setLevel(Number(e.target.value))} /></label>}
        {owner && level !== volume && <button className="button" disabled={busy} onClick={() => run(async () => { await saveSetting('soundtrack_volume', String(level)); await reload(); }, 'Đã lưu âm lượng.')}>Lưu âm lượng</button>}
      </div>
      <ul className="admin-list">
        {tracks.map((track, i) => (
          <li key={track.url} className="admin-track">
            <span>{i + 1}. {track.name}</span>
            <div className="admin-actions">
              <button className="icon-button" disabled={busy || !i} onClick={() => move(i, -1)} aria-label="Đưa lên"><ArrowUp size={15} /></button>
              <button className="icon-button" disabled={busy || i === tracks.length - 1} onClick={() => move(i, 1)} aria-label="Đưa xuống"><ArrowDown size={15} /></button>
              <button className="icon-button" disabled={busy} onClick={() => remove(i)} aria-label="Bỏ bài này"><Trash2 size={15} /></button>
            </div>
          </li>
        ))}
        {!tracks.length && <li className="admin-empty">Chưa có bài nào.</li>}
      </ul>
    </div>
  );
}

function Access({ run, busy }) {
  const [list, setList] = useState(null), [email, setEmail] = useState('');
  const call = async body => {
    const { data, error } = await supabase.functions.invoke('admin-management', { body });
    if (error || !data?.ok) throw new Error(await functionError(error, data, 'máy chủ không trả lời.'));
    return data;
  };
  const load = async () => setList((await call({ action: 'list' })).admins || []);
  useEffect(() => { run(async () => { await load(); }); }, []);
  const invite = async e => {
    e.preventDefault();
    const target = email.trim().toLowerCase();
    if (await run(async () => {
      const data = await call({ action: 'invite', email: target, redirectTo: 'https://kingtuat.io.vn' });
      await load();
      return data.alreadyAdmin ? `${target} đã có quyền từ trước.` : data.granted ? `Đã cấp quyền cho ${target}.` : `Đã gửi lời mời đến ${target}.`;
    })) setEmail('');
  };
  const revoke = item => { if (confirm(`Thu hồi quyền của ${item.email || 'tài khoản này'}?`)) run(async () => { await call({ action: 'revoke', userId: item.user_id }); await load(); }, 'Đã thu hồi quyền.'); };
  return (
    <div className="admin-body">
      <form className="admin-form" onSubmit={invite}>
        <label>Email người cần mời<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <button className="button button-gold" disabled={busy}>Mời làm quản trị viên</button>
      </form>
      <ul className="admin-list">
        {(list || []).map(item => (
          <li key={item.user_id} className="admin-track">
            <span>{item.email || 'Không rõ email'}{item.role === 'owner' ? ' · Chủ web' : ''}</span>
            {item.role !== 'owner' && <button className="text-button" disabled={busy} onClick={() => revoke(item)}>Thu hồi</button>}
          </li>
        ))}
        {!list && <li className="admin-empty">Đang tải danh sách…</li>}
      </ul>
    </div>
  );
}

function GuestbookTab({ run, busy }) {
  const [list, setList] = useState(null);
  const load = async () => {
    const { data, error } = await supabase.from('guestbook_entries').select('*').order('approved').order('created_at', { ascending: false });
    if (error) throw error;
    setList(data);
  };
  useEffect(() => { run(load); }, []);
  const approve = (entry, on) => run(async () => {
    const { error } = await supabase.from('guestbook_entries').update({ approved: on, approved_at: on ? new Date().toISOString() : null }).eq('id', entry.id);
    if (error) throw error;
    await load();
  }, on ? 'Đã duyệt, lời nhắn hiện trên trang.' : 'Đã ẩn lời nhắn.');
  const remove = entry => { if (confirm(`Xóa hẳn lời nhắn của ${entry.name}? Không lấy lại được.`)) run(async () => { const { error } = await supabase.from('guestbook_entries').delete().eq('id', entry.id); if (error) throw error; await load(); }, 'Đã xóa lời nhắn.'); };
  const waiting = (list || []).filter(e => !e.approved).length;
  return (
    <div className="admin-body">
      <p>{list ? (waiting ? `Có ${waiting} lời nhắn đang chờ duyệt.` : 'Không có lời nhắn nào đang chờ.') : 'Đang tải…'} Lời nhắn chỉ hiện trên trang sau khi được duyệt.</p>
      <ul className="admin-cards">
        {(list || []).map(entry => (
          <li key={entry.id} className={`admin-note ${entry.approved ? 'is-approved' : ''}`}>
            <div className="admin-actions"><span><strong>{entry.name}</strong> · {new Date(entry.created_at).toLocaleString('vi-VN')}</span><em>{entry.approved ? 'Đang hiện' : 'Chờ duyệt'}</em></div>
            <p>{entry.message}</p>
            <div className="admin-actions">
              {entry.approved
                ? <button className="button" disabled={busy} onClick={() => approve(entry, false)}><EyeOff size={15} /> Ẩn đi</button>
                : <button className="button button-gold" disabled={busy} onClick={() => approve(entry, true)}><Check size={15} /> Duyệt</button>}
              <button className="icon-button" disabled={busy} onClick={() => remove(entry)} aria-label="Xóa lời nhắn"><Trash2 size={15} /></button>
            </div>
          </li>
        ))}
        {list && !list.length && <li className="admin-empty">Chưa có ai ký sổ.</li>}
      </ul>
    </div>
  );
}
