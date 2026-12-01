import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, ArrowUpDown, Camera, ChevronDown, Globe2, ImagePlus, LockKeyhole, LogOut, Music2, Pause, Play, Plus, ShieldCheck, Sparkles, Save, Trash2, Upload, X } from 'lucide-react';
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

const demoMembers=[
  {name:'Member 01',role:'A story of their own',image:'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=900'},
  {name:'Member 02',role:'One of a kind',image:'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=900'},
  {name:'Member 03',role:'The quiet confidence',image:'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=900'},
  {name:'Member 04',role:'Made of little wonders',image:'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=900'},
  {name:'Member 05',role:'Always in the frame',image:'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900'},
  {name:'Member 06',role:'A little bit of magic',image:'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=900'},
  {name:'Member 07',role:'The golden hour soul',image:'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=900'},
  {name:'Member 08',role:'Born to stand out',image:'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=900'},
  {name:'Member 09',role:'A different perspective',image:'https://images.unsplash.com/photo-1504593811423-6dd665756598?w=900'},
  {name:'Member 10',role:'Unwritten chapters',image:'https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?w=900'},
  {name:'Member 11',role:'A timeless presence',image:'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=900'},
  {name:'Member 12',role:'The art of being you',image:'https://images.unsplash.com/photo-1521119989659-a83eee488004?w=900'},
  {name:'Member 13',role:'Forever part of the story',image:'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=900'}
];

const whoPages=[
  {title:'We are King Tuất.',body:'Thirteen people, each with a story of their own. Somehow, our paths crossed — and ordinary days became something worth keeping.'},
  {title:'Not just a group.',body:'We are the laughter that arrives unexpectedly, the familiar faces in a crowded room, and the memories that still feel close no matter where life takes us.'},
  {title:'A little world of our own.',body:'This space is a small archive of the moments, places, celebrations, and quiet hours that made our friendship what it is.'},
  {title:'Thirteen souls. One story.',body:'Different paths, one unforgettable story. And every one of us belongs in it.'}
];
const beginPages=[
  {title:'It began with a meeting.',body:'Every story has a first page. Ours began when thirteen separate lives found themselves sharing the same little corner of the world.'},
  {title:'Then came the moments.',body:'Conversations turned into inside jokes. Ordinary afternoons became adventures. Small occasions became celebrations.'},
  {title:'And the years kept moving.',body:'Places changed, routines shifted, and new chapters arrived. But the moments we made together stayed with us.'},
  {title:'This is where we keep them.',body:'Not to hold time still, but to remember how it felt. Welcome to the story of King Tuất.'}
];

function App(){
  const [albums,setAlbums]=useState(fallbackAlbums), [photos,setPhotos]=useState([]), [members,setMembers]=useState(demoMembers), [memberNameDrafts,setMemberNameDrafts]=useState({}), [active,setActive]=useState('all');
  const [viewer,setViewer]=useState(null), [index,setIndex]=useState(0), [playing,setPlaying]=useState(false), [viewerPhase,setViewerPhase]=useState('photo'), [isTransitioning,setIsTransitioning]=useState(false);
  const [session,setSession]=useState(null), [isAdmin,setIsAdmin]=useState(false), [adminOpen,setAdminOpen]=useState(false);
  const [email,setEmail]=useState(''), [notice,setNotice]=useState(''), [loading,setLoading]=useState(false);
  const [musicUrl,setMusicUrl]=useState(''), [musicEnabled,setMusicEnabled]=useState(false);
  const [introReady,setIntroReady]=useState(false), [story,setStory]=useState(null), [storyStep,setStoryStep]=useState(0);
  const [visited,setVisited]=useState({});
  const [hasEntered,setHasEntered]=useState(false);
  const [gateLeaving,setGateLeaving]=useState(false);
  function enterKingTuat(){setGateLeaving(true);window.setTimeout(()=>setHasEntered(true),850)}
  const [newTitle,setNewTitle]=useState(''), [newDesc,setNewDesc]=useState('');
  const [selectedAlbum,setSelectedAlbum]=useState(''), [caption,setCaption]=useState(''), [photoTitles,setPhotoTitles]=useState({});
  const audioRef=useRef(null), fileRef=useRef(null), musicRef=useRef(null), scrollArtRef=useRef(null);
  const notify=(s)=>{setNotice(s);setTimeout(()=>setNotice(''),4200)};

  useEffect(()=>{const timer=setTimeout(()=>setIntroReady(true),1000);return()=>clearTimeout(timer)},[]);
  useEffect(()=>{
    let frame=0;
    const updateScrollArt=()=>{
      if(frame)return;
      frame=window.requestAnimationFrame(()=>{
        frame=0;
        const max=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
        const progress=Math.min(1,Math.max(0,window.scrollY/max));
        scrollArtRef.current?.style.setProperty('--scroll-progress',progress.toFixed(4));
      });
    };
    updateScrollArt();
    window.addEventListener('scroll',updateScrollArt,{passive:true});
    window.addEventListener('resize',updateScrollArt);
    return()=>{window.removeEventListener('scroll',updateScrollArt);window.removeEventListener('resize',updateScrollArt);if(frame)window.cancelAnimationFrame(frame)};
  },[]);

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
  useEffect(()=>{if(!viewer||viewerPhase!=='intro')return;const t=window.setTimeout(()=>setViewerPhase('photo'),4200);return()=>window.clearTimeout(t)},[viewer,viewerPhase]);
  useEffect(()=>{if(!viewer)return;const onKey=e=>{if(e.key==='Escape')closeViewer();if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(1);};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[viewer,viewerPhase,isTransitioning,index]);
  useEffect(()=>{if(audioRef.current){audioRef.current.volume=.28;if(musicEnabled&&musicUrl)audioRef.current.play().catch(()=>{});else audioRef.current.pause()}},[musicEnabled,musicUrl]);

  async function loadPublic(){
    if(!supabase)return;
    const [{data:a,error:ae},{data:p,error:pe},{data:s},{data:m,error:me}] = await Promise.all([
      supabase.from('albums').select('*').order('sort_order'),
      supabase.from('photos').select('*').order('sort_order',{ascending:true}).order('created_at',{ascending:true}),
      supabase.from('site_settings').select('*').eq('key','soundtrack_url').maybeSingle(),
      supabase.from('site_settings').select('*').eq('key','member_profiles').maybeSingle()
    ]);
    if(!ae&&a){setAlbums(a);setSelectedAlbum(current=>current||a[0]?.id||'');}
    if(!pe&&p)setPhotos(p);
    if(s?.value){setMusicUrl(s.value);setMusicEnabled(true)}
    if(!me&&m?.value){try{const savedMembers=JSON.parse(m.value);if(Array.isArray(savedMembers)&&savedMembers.length){setMembers(savedMembers);setMemberNameDrafts({})}}catch(error){console.error('Could not read member profiles',error)}}
  }
  async function checkAdmin(){
    const {data,error}=await supabase.from('admin_members').select('user_id').eq('user_id',session.user.id).maybeSingle();
    setIsAdmin(!error&&!!data);
  }
  const getImage=(path)=>path&&supabase?supabase.storage.from('memories').getPublicUrl(path).data.publicUrl:null;
  const getMemberImage=(member)=>member.image?.startsWith('http')?member.image:getImage(member.image)||'';
  const getAlbumPhotos=(albumId)=>photos.filter(p=>p.album_id===albumId).sort((a,b)=>(a.sort_order??0)-(b.sort_order??0)||new Date(a.created_at)-new Date(b.created_at));
  const visibleAlbums=active==='all'?albums:albums.filter(a=>a.id===active);
  const photoCount=photos.length;
  async function signIn(e){e.preventDefault();if(!configured)return;setLoading(true);const {error}=await supabase.auth.signInWithOtp({email,options:{emailRedirectTo:window.location.origin}});setLoading(false);notify(error?error.message:'Đã gửi liên kết đăng nhập tới email của bạn. Hãy kiểm tra hộp thư.');}
  async function signOut(){await supabase.auth.signOut();setSession(null);setIsAdmin(false);notify('Đã đăng xuất.')}
  async function uploadPhotos(e){
    const files=[...e.target.files||[]];if(!files.length)return;
    if(!isAdmin){notify('Tài khoản này chưa được cấp quyền quản trị.');return}
    setLoading(true);let success=0;let nextOrder=getAlbumPhotos(selectedAlbum||albums[0]?.id).length;
    for(const file of files){
      if(!file.type.startsWith('image/'))continue;
      const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'-');
      const targetAlbum=selectedAlbum||albums[0]?.id;if(!targetAlbum){notify('Hãy tạo album trước khi tải ảnh.');break}const path=`${targetAlbum}/${crypto.randomUUID()}-${safe}`;
      const {error}=await supabase.storage.from('memories').upload(path,file,{cacheControl:'31536000',upsert:false});
      if(error){notify(`Không tải được ${file.name}: ${error.message}`);continue}
      const {error:dbError}=await supabase.from('photos').insert({album_id:targetAlbum,storage_path:path,caption,sort_order:nextOrder});
      if(dbError){await supabase.storage.from('memories').remove([path]);notify(dbError.message);continue}
      success++;nextOrder++;
    }
    setLoading(false);e.target.value='';setCaption('');await loadPublic();notify(`Đã tải lên ${success} ảnh.`);
  }
  async function createAlbum(e){
    e.preventDefault();const slug=newTitle.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
    const {error}=await supabase.from('albums').insert({title:newTitle,slug,description:newDesc,sort_order:albums.length+1});
    if(error)notify(error.message);else{setNewTitle('');setNewDesc('');await loadPublic();notify('Album mới đã được tạo.')}
  }
  async function reorderPhoto(photoId,delta){
    if(!isAdmin||!selectedAlbum)return;
    const list=[...getAlbumPhotos(selectedAlbum)];
    const from=list.findIndex(p=>p.id===photoId),to=from+delta;
    if(from<0||to<0||to>=list.length)return;
    [list[from],list[to]]=[list[to],list[from]];
    setLoading(true);
    for(let i=0;i<list.length;i++){
      const {error}=await supabase.from('photos').update({sort_order:i+1}).eq('id',list[i].id);
      if(error){setLoading(false);notify('Không thể lưu thứ tự ảnh: '+error.message);await loadPublic();return;}
    }
    await loadPublic();setLoading(false);notify('Đã cập nhật thứ tự ảnh trong album.');
  }
  async function savePhotoTitle(photo){
    if(!isAdmin)return;
    const title=(photoTitles[photo.id]??photo.caption??'').trim();
    const {error}=await supabase.from('photos').update({caption:title}).eq('id',photo.id);
    if(error){notify('Không thể lưu title: '+error.message);return;}
    setPhotos(current=>current.map(p=>p.id===photo.id?{...p,caption:title}:p));
    setPhotoTitles(current=>({...current,[photo.id]:title}));
    notify('Đã lưu title ảnh.');
  }
  async function deletePhoto(photo){
    if(!confirm('Xóa ảnh này khỏi album?'))return;
    const {error}=await supabase.from('photos').delete().eq('id',photo.id);
    if(error){notify(error.message);return}
    await supabase.storage.from('memories').remove([photo.storage_path]);await loadPublic();notify('Đã xóa ảnh.');
  }
  async function uploadMemberPhoto(member,file){
    if(!isAdmin||!file||!file.type.startsWith('image/')){notify('Vui lòng chọn một tệp hình ảnh hợp lệ.');return}
    const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'-');
    const path=`member-portraits/${member.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}/${crypto.randomUUID()}-${safe}`;
    setLoading(true);
    const {error:uploadError}=await supabase.storage.from('memories').upload(path,file,{cacheControl:'31536000',upsert:false});
    if(uploadError){setLoading(false);notify('Không thể tải ảnh thành viên: '+uploadError.message);return}
    const updatedMembers=members.map(item=>item.name===member.name?{...item,image:path}:item);
    const {error:saveError}=await supabase.from('site_settings').upsert({key:'member_profiles',value:JSON.stringify(updatedMembers),updated_at:new Date().toISOString()});
    if(saveError){await supabase.storage.from('memories').remove([path]);setLoading(false);notify('Không thể lưu ảnh thành viên: '+saveError.message);return}
    setMembers(updatedMembers);setLoading(false);await loadPublic();notify(`Đã cập nhật ảnh ${member.name}.`);
  }
  async function saveMemberName(member){
    if(!isAdmin)return;
    const nextName=(memberNameDrafts[member.name]??member.name).trim();
    if(!nextName){notify('Tên thành viên không được để trống.');return}
    if(nextName===member.name){notify('Tên chưa có thay đổi.');return}
    if(members.some(item=>item.name.toLowerCase()===nextName.toLowerCase()&&item.name!==member.name)){notify('Tên này đã được dùng cho thành viên khác.');return}
    const updatedMembers=members.map(item=>item.name===member.name?{...item,name:nextName}:item);
    setLoading(true);
    const {error}=await supabase.from('site_settings').upsert({key:'member_profiles',value:JSON.stringify(updatedMembers),updated_at:new Date().toISOString()});
    setLoading(false);
    if(error){notify('Không thể lưu tên thành viên: '+error.message);return}
    setMembers(updatedMembers);
    setMemberNameDrafts(current=>{const next={...current};delete next[member.name];return next});
    notify(`Đã đổi tên thành ${nextName}.`);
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
  function openAlbum(album){const list=getAlbumPhotos(album.id);if(!list.length){notify('Album này chưa có ảnh.');return}setViewer({album,photos:list});setIndex(0);setPlaying(false);setIsTransitioning(false);setViewerPhase('intro')}
  function closeViewer(){setViewer(null);setIsTransitioning(false);setViewerPhase('photo')}
  function beginPhotoJourney(){setViewerPhase('photo')}
  function move(delta=1){if(!viewer||isTransitioning||viewerPhase!=='photo')return;if(index>=viewer.photos.length-1){setViewerPhase('outro');return}setIsTransitioning(true);window.setTimeout(()=>{setIndex(i=>Math.min(i+1,viewer.photos.length-1));setIsTransitioning(false)},620)}
  const currentPhoto=viewer?.photos[index];
  return <div className="app">
    {!hasEntered&&<div className={`entry-gate ${gateLeaving?"entry-gate-leaving":""}`}><div className="entry-gate-content"><p>What brings you here?</p><button onClick={enterKingTuat}>Come Meet Us All <span>↗</span></button></div><div className="entry-gate-glow"/></div>}
    {hasEntered&&<div className="scroll-art" ref={scrollArtRef} aria-hidden="true">
      <div className="scroll-art-light"/>
      <svg className="scroll-art-book" viewBox="0 0 760 520" role="presentation">
        <defs>
          <linearGradient id="bookCover" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b99a5e"/><stop offset=".28" stopColor="#40331e"/><stop offset=".62" stopColor="#17140e"/><stop offset="1" stopColor="#8b6c38"/></linearGradient>
          <linearGradient id="pageGold" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f5e8c9"/><stop offset=".48" stopColor="#bca477"/><stop offset="1" stopColor="#75603d"/></linearGradient>
          <linearGradient id="pageShade" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff3d5"/><stop offset=".45" stopColor="#d9c69e"/><stop offset="1" stopColor="#82704f"/></linearGradient>
          <filter id="bookShadow" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur stdDeviation="13"/></filter>
          <filter id="bookGlow"><feGaussianBlur stdDeviation="5"/></filter>
        </defs>
        <ellipse cx="390" cy="438" rx="306" ry="28" fill="#000" opacity=".82" filter="url(#bookShadow)"/>
        {/* visible page-block thickness and leather cover edges create a true dimensional silhouette */}
        <path d="M94 395 Q235 345 374 419 L382 447 Q235 374 96 424Z" fill="#4a351d" stroke="#c39d5d" strokeWidth="2"/>
        <path d="M382 419 Q527 344 666 370 L673 399 Q526 374 383 447Z" fill="#382817" stroke="#b18a4d" strokeWidth="2"/>
        <path d="M105 382 Q237 333 371 407 L374 418 Q236 347 99 397Z" fill="#e6d3ac" opacity=".88"/>
        <path d="M395 407 Q527 333 656 361 L666 370 Q525 344 391 418Z" fill="#d6c095" opacity=".82"/>
        <path d="M78 142 Q235 85 374 164 L383 434 Q231 350 95 402Z" fill="url(#bookCover)" stroke="#b99557" strokeWidth="4"/>
        <path d="M682 127 Q526 78 380 164 L383 434 Q526 345 666 391Z" fill="url(#bookCover)" stroke="#c5a66b" strokeWidth="4"/>
        <path d="M78 142 Q235 85 374 164 L383 434 Q231 350 95 402Z" fill="url(#bookCover)" stroke="#b99557" strokeWidth="4"/>
        <path d="M682 127 Q526 78 380 164 L383 434 Q526 345 666 391Z" fill="url(#bookCover)" stroke="#c5a66b" strokeWidth="4"/>
        <path d="M98 155 Q239 105 365 181 L374 405 Q239 340 111 381Z" fill="url(#pageShade)" stroke="#ead7ae" strokeWidth="2"/>
        <path d="M665 141 Q526 103 397 181 L391 405 Q527 337 650 370Z" fill="url(#pageGold)" stroke="#ead7ae" strokeWidth="2"/>
        <path d="M376 164 Q390 285 383 434" fill="none" stroke="#392b17" strokeWidth="13" opacity=".85"/>
        <path d="M376 173 Q385 287 383 420" fill="none" stroke="#f1dfb8" strokeWidth="2" opacity=".72"/>
        {Array.from({length:8},(_,i)=><g key={i} opacity=".25" stroke="#715c3b" strokeWidth="1"><path d={`M${132+i*1} ${205+i*21} Q245 ${161+i*21} 344 ${218+i*21}`}/><path d={`M${420} ${218+i*20} Q525 ${158+i*20} 632 ${195+i*20}`}/></g>)}
        <path d="M110 150 Q230 107 356 177 M409 177 Q535 107 651 137" fill="none" stroke="#fff0c9" strokeWidth="3" opacity=".8" filter="url(#bookGlow)"/>
        <path d="M110 150 Q230 107 356 177 M409 177 Q535 107 651 137" fill="none" stroke="#fff0c9" strokeWidth="1.5" opacity=".65"/>
        <path d="M90 137 Q235 75 375 154 L390 154 Q530 70 675 120" fill="none" stroke="#d7b977" strokeWidth="3" opacity=".75"/>
        <path d="M110 390 Q245 348 374 420 M392 420 Q535 348 650 379" fill="none" stroke="#e4ca91" strokeWidth="2" opacity=".55"/>
        <path d="M138 175 Q240 136 346 194" fill="none" stroke="#fff" strokeWidth="12" opacity=".12" filter="url(#bookGlow)"/>
      </svg>
      <svg className="scroll-art-pen" viewBox="0 0 760 180" role="presentation">
        <defs>
          <linearGradient id="penBody" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff0c6"/><stop offset=".13" stopColor="#b68c48"/><stop offset=".34" stopColor="#252017"/><stop offset=".55" stopColor="#796039"/><stop offset=".78" stopColor="#17140e"/><stop offset="1" stopColor="#e0c17d"/></linearGradient>
          <linearGradient id="penMetal" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff4d4"/><stop offset=".35" stopColor="#c49c55"/><stop offset=".7" stopColor="#72532a"/><stop offset="1" stopColor="#f4d99c"/></linearGradient>
          <filter id="penGlow"><feGaussianBlur stdDeviation="4"/></filter>
        </defs>
        <g transform="translate(28 16) rotate(-8 350 75)">
          <ellipse cx="358" cy="89" rx="282" ry="13" fill="#000" opacity=".65" filter="url(#penGlow)"/>
          {/* rounded barrel underside and cylindrical side wall */}
          <path d="M82 75 Q64 87 82 96 L635 96 Q674 84 635 75Z" fill="#17130c" stroke="#6e542d" strokeWidth="2"/>
          <path d="M82 82 Q64 72 82 61 L635 61 Q674 72 635 84Z" fill="url(#penBody)" stroke="#c4a266" strokeWidth="2"/>
          <ellipse cx="83" cy="72" rx="18" ry="11" fill="#9a743a" stroke="#e6c887" strokeWidth="2"/>
          <ellipse cx="635" cy="72" rx="34" ry="12" fill="#4a361b" stroke="#e5c887" strokeWidth="2"/>
          <path d="M635 61 Q681 71 635 84 L618 73Z" fill="url(#penMetal)" stroke="#e4ca91" strokeWidth="2"/>
          <path d="M635 61 Q681 71 635 84" fill="none" stroke="#fff2cb" strokeWidth="2"/>
          <path d="M105 62 L605 62" stroke="#fff0c4" strokeWidth="2" opacity=".75" filter="url(#penGlow)"/>
          <path d="M105 62 L605 62" stroke="#f5dfad" strokeWidth="1" opacity=".75"/>
          <path d="M145 60 L145 85 M158 61 L158 84 M585 61 L585 84" stroke="url(#penMetal)" strokeWidth="5"/>
          <path d="M240 62 L250 84 L270 84 L281 62" fill="none" stroke="#c6a66b" strokeWidth="2" opacity=".8"/>
          <path d="M635 61 Q681 71 635 84 L618 73Z" fill="url(#penMetal)" stroke="#e4ca91" strokeWidth="2"/>
          <path d="M635 61 Q681 71 635 84" fill="none" stroke="#fff2cb" strokeWidth="2"/>
          <path d="M82 61 Q45 71 82 82 L103 72Z" fill="#b28a4a" stroke="#e5c887" strokeWidth="2"/>
          <path d="M75 71 L44 71 L18 72 L44 73Z" fill="#f1d99f" stroke="#d1ad69" strokeWidth="1.5"/>
          <path d="M22 72 L5 72" stroke="#fff0c4" strokeWidth="2"/>
          <path d="M190 62 L190 84" stroke="#e7cc91" strokeWidth="2"/>
          <path d="M200 64 L200 82" stroke="#fff1c8" strokeWidth="1" opacity=".8"/>
          <path d="M110 73 L610 73" stroke="#000" strokeWidth="1" opacity=".55"/>
        </g>
      </svg>
      <div className="scroll-art-glint"/>
    </div>}
    <nav className="nav arrival-nav"><a className="brand" href="#"><span>KING</span> <i>TUẤT</i></a><button className="admin-trigger" onClick={()=>setAdminOpen(true)} aria-label="Admin"><LockKeyhole size={14}/></button></nav>
    <header className="welcome-stage">
      <div className="welcome-inner">
        <div className="welcome-mark">K · T <span>THIRTEEN SOULS / ONE STORY</span></div>
        <div className="welcome-copy"><p className="welcome-kicker">AN ARCHIVE OF FRIENDSHIP</p><h1>Looking for us?<br/><em>You've found us.</em></h1><p className="welcome-sub">A little world made of moments, places, and the people who made them matter.</p></div>
        <div className="chapter-nav" aria-label="Discover King Tuất">
          <button className={visited.who?'chapter visited':'chapter'} onClick={()=>{setStory('who');setStoryStep(0)}}><span className="chapter-no">01</span><span className="chapter-name">Who Are We?</span><span className="chapter-arrow">↗</span></button>
          <button className={visited.begin?'chapter visited':'chapter'} onClick={()=>{setStory('begin');setStoryStep(0)}}><span className="chapter-no">02</span><span className="chapter-name">How It All Began</span><span className="chapter-arrow">↗</span></button>
        </div>
        <div className="welcome-foot"><span>SCROLL TO WANDER</span><span>EST. IN FRIENDSHIP · 13 MEMBERS</span></div>
      </div>
      <div className="welcome-glow"></div><div className="welcome-grain"></div>
    </header>
    {story&&<div className="story-space" onClick={()=>{const pages=story==='who'?whoPages:beginPages;if(storyStep<pages.length-1)setStoryStep(n=>n+1);else{setVisited(v=>({...v,[story]:true}));setStory(null);}}}>
      <button className="story-exit" onClick={e=>{e.stopPropagation();setVisited(v=>({...v,[story]:true}));setStory(null)}}>← <span>RETURN</span></button>
      <div className="story-progress"><span style={{width:`${(storyStep+1)/(story==='who'?whoPages:beginPages).length*100}%`}}/></div>
      <div className="story-content" key={`${story}-${storyStep}`}><span className="story-counter">{String(storyStep+1).padStart(2,'0')} / {String((story==='who'?whoPages:beginPages).length).padStart(2,'0')}</span><p className="story-overline">{story==='who'?'A NOTE ABOUT US':'THE BEGINNING'}</p><h2>{(story==='who'?whoPages:beginPages)[storyStep].title}</h2><p className="story-body">{(story==='who'?whoPages:beginPages)[storyStep].body}</p><span className="story-hint">CLICK ANYWHERE TO CONTINUE <span>↗</span></span></div>
    </div>}
    <div className={introReady?"blackout gone":"blackout"} aria-hidden="true"/>
    <section className="members-section" id="members">
      <div className="members-wall">
        <div className="members-heading"><div><span className="members-eyebrow">THE PEOPLE BEHIND THE STORY</span><h2>THE PEOPLE<br/><em>BEHIND THE STORY</em></h2><p>13 souls. 1 journey. A timeless bond.</p></div></div>
        {members.map((member,i)=><article className={`member-card member-card-${i+1}`} key={member.name}><div className="member-photo"><img src={getMemberImage(member)} alt={member.name} loading="lazy"/><span className="member-index">{String(i+1).padStart(2,'0')}</span></div><div className="member-meta"><h3>{member.name}</h3><p>✦ {member.role}</p></div></article>)}
        <div className="members-side-mark">✦ <span>KING TUẤT</span></div>
        <div className="members-wall-foot"><span>KING TUẤT · FOREVER TOGETHER</span><span>✧ &nbsp; ✦ &nbsp; ✧</span></div>
      </div>
      <div className="members-pagination"><span>01 / 13</span><i>←</i><i>→</i></div>
    </section>
    <main id="albums">
      <section className="section-head reveal"><div><div className="eyebrow">THE KING TUẤT ARCHIVE</div><h2>The memories</h2><p>Mỗi album là một chương nhỏ trong câu chuyện của chúng ta.</p></div><div className="stat"><b>{photoCount}</b><span>photos saved</span></div></section>
      <div className="filters"><button className={active==='all'?'selected':''} onClick={()=>setActive('all')}>All albums</button>{albums.map(a=><button key={a.id} className={active===a.id?'selected':''} onClick={()=>setActive(a.id)}>{a.title}</button>)}</div>
      <div className="album-grid">{visibleAlbums.map((a,i)=>{const list=getAlbumPhotos(a.id);const cover=list[0]?getImage(list[0].storage_path):sampleCovers[i%sampleCovers.length];return <article className="album-card reveal" key={a.id} onClick={()=>openAlbum(a)} style={{"--reveal-delay":`${(i%3)*90}ms`}}><div className="album-cover"><img src={cover} alt={a.title} onError={e=>{e.currentTarget.style.display="none";e.currentTarget.parentElement.classList.add("image-fallback")}}/><span className="photo-count">{list.length} {list.length===1?'photo':'photos'}</span><span className="cover-open">Open album ↗</span></div><div className="album-info"><h3>{a.title}</h3><p>{a.description}</p></div></article>})}</div>
      <section className="closing reveal"><div className="eyebrow">To be continued</div><h2>Different paths,<br/><em>one unforgettable story.</em></h2><p>And this is only the beginning.</p></section>
    </main>
    <footer className="reveal">KING TUẤT · DIFFERENT PATHS, ONE UNFORGETTABLE STORY</footer>

    {viewer&&<div className={`lightbox cinema-lightbox phase-${viewerPhase}`} onClick={viewerPhase==='intro'?beginPhotoJourney:viewerPhase==='outro'?closeViewer:()=>move(1)}><div className="viewer cinema-viewer">{viewerPhase==='intro'?<div className="cinema-intro"><div className="cinema-intro-inner"><span className="cinema-eyebrow">KING TUẤT ARCHIVE · {viewer.album.title.toUpperCase()}</span><h2>{viewer.album.title}</h2><p className="cinema-intro-line">A Journey Through the Moments</p><span className="cinema-intro-hint">A COLLECTION OF MOMENTS, MEMORIES & MILESTONES</span></div></div>:viewerPhase==='outro'?<div className="cinema-outro"><span className="cinema-eyebrow">KING TUẤT · {viewer.album.title.toUpperCase()}</span><h2>Some moments<br/><em>never leave us.</em></h2><span className="cinema-intro-hint">CLICK TO RETURN TO THE ARCHIVE</span></div>:<><div className={`viewer-stage cinema-stage ${isTransitioning?'photo-leaving':''}`}><img key={currentPhoto?.id} src={getImage(currentPhoto?.storage_path)} alt={currentPhoto?.caption||''}/></div><div className="cinema-top" onClick={e=>e.stopPropagation()}><div><small>KING TUẤT ARCHIVE</small><h2>{viewer.album.title}</h2></div><button className="cinema-close" onClick={e=>{e.stopPropagation();closeViewer()}} aria-label="Close album"><X size={19}/></button></div><div className="cinema-bottom"><span>{String(index+1).padStart(2,'0')} <i>/</i> {String(viewer.photos.length).padStart(2,'0')}</span><div className="cinema-progress"><span style={{width:`${(index+1)/viewer.photos.length*100}%`}}/></div><span className="cinema-caption">{currentPhoto?.caption||'A moment to remember'}</span></div></>}</div></div>}

    {adminOpen&&<div className="admin-overlay" onClick={()=>setAdminOpen(false)}><div className="admin-panel" onClick={e=>e.stopPropagation()}><div className="admin-head"><div><div className="eyebrow"><ShieldCheck size={13}/> PRIVATE STUDIO</div><h2>Admin space</h2><p>Chỉ thành viên được cấp quyền mới có thể quản lý kỷ niệm.</p></div><button className="close" onClick={()=>setAdminOpen(false)}><X/></button></div>
      {!configured?<div className="setup-note"><b>Chưa kết nối Supabase</b><p>Website đang ở chế độ xem trước. Hãy cấu hình biến môi trường theo README để bật đăng nhập và lưu ảnh trực tuyến.</p></div>
      :!session?<form className="login-form" onSubmit={signIn}><label>Email quản trị</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/><button className="solid" disabled={loading}>{loading?'Đang gửi...':'Gửi liên kết đăng nhập'}</button><small>Đăng nhập không có nghĩa là tự động có quyền đăng ảnh. Tài khoản phải được thêm vào danh sách admin.</small></form>
      :!isAdmin?<div className="setup-note"><b>Tài khoản chưa được cấp quyền</b><p>Bạn đã đăng nhập bằng {session.user.email}, nhưng chưa nằm trong danh sách quản trị. Hãy nhờ chủ website cấp quyền trong Supabase.</p><button className="outline" onClick={signOut}>Đăng xuất</button></div>
      :<div className="admin-content"><div className="signed-in"><span><ShieldCheck size={16}/> Admin verified · {session.user.email}</span><button onClick={signOut}><LogOut size={14}/> Sign out</button></div>
        <h3><Camera size={17}/> Member portraits</h3><p className="muted">Thay ảnh hiển thị của từng thành viên. Ảnh mới sẽ xuất hiện công khai trên hồ sơ thành viên sau khi lưu thành công.</p><div className="member-admin-list">{members.map(member=><div className="member-admin-row" key={member.name}><img src={getMemberImage(member)} alt={member.name}/><div className="member-admin-name"><input className="member-name-input" aria-label={`Tên ${member.name}`} value={memberNameDrafts[member.name]??member.name} disabled={loading} onChange={e=>setMemberNameDrafts(current=>({...current,[member.name]:e.target.value}))}/><span>{member.role}</span><button className="member-name-save" disabled={loading||(memberNameDrafts[member.name]??member.name).trim()===member.name} onClick={()=>saveMemberName(member)}><Save size={12}/> Save name</button></div><label className="member-image-upload"><ImagePlus size={14}/> Change<input type="file" accept="image/*" disabled={loading} onChange={e=>{const file=e.target.files?.[0];if(file)uploadMemberPhoto(member,file);e.target.value='';}}/></label></div>)}</div>
        <h3><ImagePlus size={17}/> Upload photos</h3><label>Choose album</label><select value={selectedAlbum||albums[0]?.id||''} onChange={e=>setSelectedAlbum(e.target.value)}>{albums.map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select><label>Caption (optional)</label><input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="A little note about this moment..."/><label className="upload-button"><Upload size={16}/> Choose photos<input ref={fileRef} type="file" accept="image/*" multiple onChange={uploadPhotos}/></label>
        <h3><ArrowUpDown size={17}/> Arrange album photos</h3><p className="muted">Chọn album ở phía trên, sau đó dùng mũi tên để đưa ảnh lên trước hoặc xuống sau. Thứ tự này cũng là thứ tự trình chiếu.</p><div className="reorder-album-list">{getAlbumPhotos(selectedAlbum||albums[0]?.id).map((p,i)=><div className="reorder-photo" key={p.id}><span className="reorder-number">{String(i+1).padStart(2,'0')}</span><img src={getImage(p.storage_path)} alt={p.caption||'Album photo'}/><div className="reorder-title-edit"><input aria-label="Photo title" value={photoTitles[p.id]??p.caption??''} onChange={e=>setPhotoTitles(current=>({...current,[p.id]:e.target.value}))} placeholder="Nhập title cho ảnh..."/><button className="save-photo-title" disabled={loading||(photoTitles[p.id]??p.caption??'')===(p.caption??'')} onClick={()=>savePhotoTitle(p)} title="Save title"><Save size={14}/></button></div><div className="reorder-actions"><button disabled={loading||i===0} onClick={()=>reorderPhoto(p.id,-1)} title="Move up" aria-label="Move up"><ArrowUp size={15}/></button><button disabled={loading||i===getAlbumPhotos(selectedAlbum||albums[0]?.id).length-1} onClick={()=>reorderPhoto(p.id,1)} title="Move down" aria-label="Move down"><ArrowDown size={15}/></button></div></div>)}{getAlbumPhotos(selectedAlbum||albums[0]?.id).length===0&&<p className="muted">Album này chưa có ảnh để sắp xếp.</p>}</div>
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
