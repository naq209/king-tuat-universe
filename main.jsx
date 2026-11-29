import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { ArrowLeft, ArrowRight, Camera, ChevronDown, Globe2, ImagePlus, LockKeyhole, LogOut, Music2, Pause, Play, Plus, ShieldCheck, Sparkles, Trash2, Upload, X } from 'lucide-react';
import './style.css';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const configured = Boolean(supabaseUrl && supabaseAnonKey);
const supabase = configured ? createClient(supabaseUrl, supabaseAnonKey) : null;
const fallbackAlbums = [
  {id:'demo-1',title:'Random Moments',slug:'random-moments',description:'The unexpected, the unforgettable.',cover_path:null},
  {id:'demo-2',title:'Us at Graduation',slug:'us-at-graduation',description:'Caps in the air, memories everywhere.',cover_path:null},
  {id:'demo-3',title:'Little Adventures',slug:'little-adventures',description:'Somewhere together is always the best place.',cover_path:null},
  {id:'demo-4',title:'Late Night Talks',slug:'late-night-talks',description:'One more story before we call it a night.',cover_path:null},
  {id:'demo-5',title:'The Celebrations',slug:'the-celebrations',description:'Every reason to laugh, every reason to stay.',cover_path:null},
];
const sampleCovers = [
  'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1200',
  'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1200',
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200',
  'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1200',
  'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=1200'
];

function App(){
  const [albums,setAlbums]=useState(fallbackAlbums), [photos,setPhotos]=useState([]), [active,setActive]=useState('all');
  const [viewer,setViewer]=useState(null), [index,setIndex]=useState(0), [playing,setPlaying]=useState(false);
  const [session,setSession]=useState(null), [isAdmin,setIsAdmin]=useState(false), [adminOpen,setAdminOpen]=useState(false);
  const [email,setEmail]=useState(''), [notice,setNotice]=useState(''), [loading,setLoading]=useState(false);
  const [musicUrl,setMusicUrl]=useState(''), [musicEnabled,setMusicEnabled]=useState(false);
  const [newTitle,setNewTitle]=useState(''), [newDesc,setNewDesc]=useState('');
  const [selectedAlbum,setSelectedAlbum]=useState(''), [caption,setCaption]=useState('');
  const audioRef=useRef(null), fileRef=useRef(null), musicRef=useRef(null);
  const notify=(s)=>{setNotice(s);setTimeout(()=>setNotice(''),4200)};

  useEffect(()=>{
    if(!supabase)return;
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{if(!supabase)return;loadPublic();},[]);
  useEffect(()=>{
    const nodes=[...document.querySelectorAll('.reveal')];
    if(!('IntersectionObserver' in window)){nodes.forEach(n=>n.classList.add('is-visible'));return;}
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}}),{threshold:.12,rootMargin:'0px 0px -35px 0px'});
    nodes.forEach(node=>observer.observe(node));
    return ()=>observer.disconnect();
  },[albums.length,photos.length]);
  useEffect(()=>{if(!supabase||!session?.user)return;checkAdmin();},[session]);
  useEffect(()=>{if(!viewer||!playing)return;const t=setInterval(()=>setIndex(i=>(i+1)%viewer.photos.length),5200);return()=>clearInterval(t)},[viewer,playing]);
  useEffect(()=>{if(!viewer)return;const onKey=e=>{if(e.key==='Escape')setViewer(null);if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1);if(e.code==='Space'){e.preventDefault();setPlaying(p=>!p)}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[viewer]);
  useEffect(()=>{if(audioRef.current){audioRef.current.volume=.28;if(musicEnabled&&musicUrl)audioRef.current.play().catch(()=>{});else audioRef.current.pause()}},[musicEnabled,musicUrl]);

  async function loadPublic(){
    if(!supabase)return;
    const [{data:a,error:ae},{data:p,error:pe},{data:s}] = await Promise.all([
      supabase.from('albums').select('*').order('sort_order'),
      supabase.from('photos').select('*').order('created_at',{ascending:false}),
      supabase.from('site_settings').select('*').eq('key','soundtrack_url').maybeSingle()
    ]);
    if(!ae&&a){setAlbums(a);setSelectedAlbum(current=>current||a[0]?.id||'');}
    if(!pe&&p)setPhotos(p);
    if(s?.value){setMusicUrl(s.value);setMusicEnabled(true)}
  }
  async function checkAdmin(){
    const {data,error}=await supabase.from('admin_members').select('user_id').eq('user_id',session.user.id).maybeSingle();
    setIsAdmin(!error&&!!data);
  }
  const getImage=(path)=>path&&supabase?supabase.storage.from('memories').getPublicUrl(path).data.publicUrl:null;
  const getAlbumPhotos=(albumId)=>photos.filter(p=>p.album_id===albumId);
  const visibleAlbums=active==='all'?albums:albums.filter(a=>a.id===active);
  const photoCount=photos.length;
  async function signIn(e){e.preventDefault();if(!configured)return;setLoading(true);const {error}=await supabase.auth.signInWithOtp({email,options:{emailRedirectTo:window.location.origin}});setLoading(false);notify(error?error.message:'Đã gửi liên kết đăng nhập tới email của bạn. Hãy kiểm tra hộp thư.');}
  async function signOut(){await supabase.auth.signOut();setSession(null);setIsAdmin(false);notify('Đã đăng xuất.')}
  async function uploadPhotos(e){
    const files=[...e.target.files||[]];if(!files.length)return;
    if(!isAdmin){notify('Tài khoản này chưa được cấp quyền quản trị.');return}
    setLoading(true);let success=0;
    for(const file of files){
      if(!file.type.startsWith('image/'))continue;
      const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'-');
      const targetAlbum=selectedAlbum||albums[0]?.id;if(!targetAlbum){notify('Hãy tạo album trước khi tải ảnh.');break}const path=`${targetAlbum}/${crypto.randomUUID()}-${safe}`;
      const {error}=await supabase.storage.from('memories').upload(path,file,{cacheControl:'31536000',upsert:false});
      if(error){notify(`Không tải được ${file.name}: ${error.message}`);continue}
      const {error:dbError}=await supabase.from('photos').insert({album_id:targetAlbum,storage_path:path,caption});
      if(dbError){await supabase.storage.from('memories').remove([path]);notify(dbError.message);continue}
      success++;
    }
    setLoading(false);e.target.value='';setCaption('');await loadPublic();notify(`Đã tải lên ${success} ảnh.`);
  }
  async function createAlbum(e){
    e.preventDefault();const slug=newTitle.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
    const {error}=await supabase.from('albums').insert({title:newTitle,slug,description:newDesc,sort_order:albums.length+1});
    if(error)notify(error.message);else{setNewTitle('');setNewDesc('');await loadPublic();notify('Album mới đã được tạo.')}
  }
  async function deletePhoto(photo){
    if(!confirm('Xóa ảnh này khỏi album?'))return;
    const {error}=await supabase.from('photos').delete().eq('id',photo.id);
    if(error){notify(error.message);return}
    await supabase.storage.from('memories').remove([photo.storage_path]);await loadPublic();notify('Đã xóa ảnh.');
  }
  async function uploadMusic(e){
    const file=e.target.files?.[0];if(!file)return;
    const path=`soundtrack/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'-')}`;
    const {error}=await supabase.storage.from('soundtrack').upload(path,file,{upsert:true});
    if(error){notify(error.message);return}
    const url=supabase.storage.from('soundtrack').getPublicUrl(path).data.publicUrl;
    const {error:se}=await supabase.from('site_settings').upsert({key:'soundtrack_url',value:url,updated_at:new Date().toISOString()});
    if(se){notify(se.message);return}setMusicUrl(url);setMusicEnabled(true);notify('Đã cập nhật nhạc nền.');
  }
  function openAlbum(album){const list=getAlbumPhotos(album.id);if(!list.length){notify('Album này chưa có ảnh.');return}setViewer({album,photos:list});setIndex(0);setPlaying(true)}
  function move(delta){if(!viewer)return;setIndex(i=>(i+delta+viewer.photos.length)%viewer.photos.length)}
  const currentPhoto=viewer?.photos[index];
  return <div className="app">
    <nav className="nav"><a className="brand" href="#"><span>KING</span> <i>TUẤT</i></a><div className="nav-actions"><a href="#albums" className="nav-link">Explore memories</a><button className="admin-trigger" onClick={()=>setAdminOpen(true)}><LockKeyhole size={15}/> Admin</button></div></nav>
    <header className="hero cinematic-hero">
      <div className="hero-copy reveal"><div className="eyebrow"><Sparkles size={13}/> KING TUẤT · 13 SOULS · ONE STORY</div><h1>Thirteen souls,<br/><em>one golden story.</em></h1><p>Một góc nhỏ dành riêng cho chúng ta — nơi những khoảnh khắc bình thường trở thành ký ức không thể thay thế. Câu chuyện của 13 người, được giữ lại qua từng khung hình.</p><a className="hero-cta" href="#albums">Explore our memories <ArrowRight size={16}/></a><div className="hero-meta"><Globe2 size={14}/> KING TUẤT · AN ARCHIVE OF FRIENDSHIP.</div></div>
      <div className="hero-collage reveal"><div className="collage-orbit"></div><div className="photo-card card-a"><img src={sampleCovers[0]} alt="A memory from the archive" onError={e=>{e.currentTarget.style.display="none"}} /></div><div className="photo-card card-b"><img src="https://images.unsplash.com/photo-1527529482837-4698179dc6ce?w=900" alt="Friends celebrating" onError={e=>{e.currentTarget.style.display="none"}} /></div><div className="photo-card card-c"><img src={sampleCovers[2]} alt="A road trip memory" onError={e=>{e.currentTarget.style.display="none"}} /></div><span className="collage-index">ARCHIVE NO. 013 · EST. FOREVER</span><span className="collage-note">the good old days ♡</span></div>
    </header>
    <main id="albums">
      <section className="section-head reveal"><div><div className="eyebrow">THE KING TUẤT ARCHIVE</div><h2>The memories</h2><p>Mỗi album là một chương nhỏ trong câu chuyện của chúng ta.</p></div><div className="stat"><b>{photoCount}</b><span>photos saved</span></div></section>
      <div className="filters"><button className={active==='all'?'selected':''} onClick={()=>setActive('all')}>All albums</button>{albums.map(a=><button key={a.id} className={active===a.id?'selected':''} onClick={()=>setActive(a.id)}>{a.title}</button>)}</div>
      <div className="album-grid">{visibleAlbums.map((a,i)=>{const list=getAlbumPhotos(a.id);const cover=list[0]?getImage(list[0].storage_path):sampleCovers[i%sampleCovers.length];return <article className="album-card reveal" key={a.id} onClick={()=>openAlbum(a)} style={{"--reveal-delay":`${(i%3)*90}ms`}}><div className="album-cover"><img src={cover} alt={a.title} onError={e=>{e.currentTarget.style.display="none";e.currentTarget.parentElement.classList.add("image-fallback")}}/><span className="photo-count">{list.length} {list.length===1?'photo':'photos'}</span><span className="cover-open">Open album ↗</span></div><div className="album-info"><h3>{a.title}</h3><p>{a.description}</p></div></article>})}</div>
      <section className="closing reveal"><div className="eyebrow">To be continued</div><h2>Different paths,<br/><em>one unforgettable story.</em></h2><p>And this is only the beginning.</p></section>
    </main>
    <footer className="reveal">KING TUẤT · DIFFERENT PATHS, ONE UNFORGETTABLE STORY</footer>

    {viewer&&<div className="lightbox" onClick={()=>setViewer(null)}><div className="viewer" onClick={e=>e.stopPropagation()}><div className="viewer-top"><div><small>NOW PLAYING</small><h2>{viewer.album.title}</h2></div><div className="viewer-controls"><button onClick={()=>setPlaying(!playing)}>{playing?<Pause/>:<Play/>}{playing?'Pause':'Play'}</button><button onClick={()=>setViewer(null)}><X/> Close</button></div></div><div className="viewer-stage"><img key={currentPhoto?.id} src={getImage(currentPhoto?.storage_path)} alt={currentPhoto?.caption||''}/><button className="arrow left" onClick={()=>move(-1)}><ArrowLeft/></button><button className="arrow right" onClick={()=>move(1)}><ArrowRight/></button></div><div className="viewer-bottom"><span>{String(index+1).padStart(2,'0')} / {String(viewer.photos.length).padStart(2,'0')}</span><div className="progress"><span style={{width:`${(index+1)/viewer.photos.length*100}%`}}/></div><span>{currentPhoto?.caption||'A moment to remember'}</span></div></div></div>}

    {adminOpen&&<div className="admin-overlay" onClick={()=>setAdminOpen(false)}><div className="admin-panel" onClick={e=>e.stopPropagation()}><div className="admin-head"><div><div className="eyebrow"><ShieldCheck size={13}/> PRIVATE STUDIO</div><h2>Admin space</h2><p>Chỉ thành viên được cấp quyền mới có thể quản lý kỷ niệm.</p></div><button className="close" onClick={()=>setAdminOpen(false)}><X/></button></div>
      {!configured?<div className="setup-note"><b>Chưa kết nối Supabase</b><p>Website đang ở chế độ xem trước. Hãy cấu hình biến môi trường theo README để bật đăng nhập và lưu ảnh trực tuyến.</p></div>
      :!session?<form className="login-form" onSubmit={signIn}><label>Email quản trị</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/><button className="solid" disabled={loading}>{loading?'Đang gửi...':'Gửi liên kết đăng nhập'}</button><small>Đăng nhập không có nghĩa là tự động có quyền đăng ảnh. Tài khoản phải được thêm vào danh sách admin.</small></form>
      :!isAdmin?<div className="setup-note"><b>Tài khoản chưa được cấp quyền</b><p>Bạn đã đăng nhập bằng {session.user.email}, nhưng chưa nằm trong danh sách quản trị. Hãy nhờ chủ website cấp quyền trong Supabase.</p><button className="outline" onClick={signOut}>Đăng xuất</button></div>
      :<div className="admin-content"><div className="signed-in"><span><ShieldCheck size={16}/> Admin verified · {session.user.email}</span><button onClick={signOut}><LogOut size={14}/> Sign out</button></div>
        <h3><ImagePlus size={17}/> Upload photos</h3><label>Choose album</label><select value={selectedAlbum||albums[0]?.id||''} onChange={e=>setSelectedAlbum(e.target.value)}>{albums.map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select><label>Caption (optional)</label><input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="A little note about this moment..."/><label className="upload-button"><Upload size={16}/> Choose photos<input ref={fileRef} type="file" accept="image/*" multiple onChange={uploadPhotos}/></label>
        <h3><Plus size={17}/> Create an album</h3><form onSubmit={createAlbum}><input required value={newTitle} onChange={e=>setNewTitle(e.target.value)} placeholder="Album name"/><input value={newDesc} onChange={e=>setNewDesc(e.target.value)} placeholder="Short description"/><button className="solid">Create album</button></form>
        <h3><Music2 size={17}/> Soundtrack</h3><p className="muted">Tải lên bản nhạc mà nhóm bạn có quyền sử dụng. Khách truy cập có thể bật nhạc bằng nút bên dưới.</p><label className="upload-button"><Music2 size={16}/> Upload audio<input type="file" accept="audio/*" onChange={uploadMusic}/></label>
        <h3><Trash2 size={17}/> Recent photos</h3><div className="admin-photo-list">{photos.slice(0,12).map(p=><div key={p.id}><img src={getImage(p.storage_path)}/><span>{albums.find(a=>a.id===p.album_id)?.title||'Album'}</span><button onClick={()=>deletePhoto(p)} title="Delete"><Trash2 size={14}/></button></div>)}</div>
      </div>}
      <div className="admin-foot">Public can view · Approved admins can upload and manage</div>
    </div></div>}
    {musicUrl&&<><audio ref={audioRef} src={musicUrl} loop/><button className="music-fab" onClick={()=>setMusicEnabled(v=>!v)} title="Toggle soundtrack">{musicEnabled?<Pause size={17}/>:<Music2 size={17}/>}<span>{musicEnabled?'Music on':'Play music'}</span></button></>}
    {notice&&<div className="toast">{notice}</div>}
    {!configured&&<div className="preview-banner">PREVIEW MODE · Connect Supabase to publish real albums and uploads</div>}
  </div>
}
createRoot(document.getElementById('root')).render(<App/>);
