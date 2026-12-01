import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
  const [viewer,setViewer]=useState(null), [index,setIndex]=useState(0), [playing,setPlaying]=useState(false), [viewerPhase,setViewerPhase]=useState('photo'), [isTransitioning,setIsTransitioning]=useState(false), [bookStep,setBookStep]=useState(0), [bookSpread,setBookSpread]=useState(0);
  const bookMorphSourceRef=useRef(null), bookObjectRef=useRef(null);
  const openBookRef=useRef(null);
  const [session,setSession]=useState(null), [isAdmin,setIsAdmin]=useState(false), [adminOpen,setAdminOpen]=useState(false);
  const [email,setEmail]=useState(''), [notice,setNotice]=useState(''), [loading,setLoading]=useState(false);
  const [musicUrl,setMusicUrl]=useState(''), [musicEnabled,setMusicEnabled]=useState(false), [musicPlaylist,setMusicPlaylist]=useState([]), [currentMusicIndex,setCurrentMusicIndex]=useState(0);
  const musicAudioRefs=useRef([]), musicEngineRef=useRef({active:0,index:0,crossfading:false,raf:null});
  const [introReady,setIntroReady]=useState(false), [story,setStory]=useState(null), [storyStep,setStoryStep]=useState(0);
  const [visited,setVisited]=useState({});
  const [hasEntered,setHasEntered]=useState(false);
  const [gateLeaving,setGateLeaving]=useState(false);
  function enterKingTuat(){setGateLeaving(true);setHasEntered(true);if(musicPlaylist.length){setMusicEnabled(true);startMusicPlaylist(0,0)}}
  const [newTitle,setNewTitle]=useState(''), [newDesc,setNewDesc]=useState('');
  const [selectedAlbum,setSelectedAlbum]=useState(''), [caption,setCaption]=useState(''), [photoTitles,setPhotoTitles]=useState({});
  const fileRef=useRef(null), musicRef=useRef(null), bookTouchStartRef=useRef(null), suppressBookClickRef=useRef(false);
  const notify=(s)=>{setNotice(s);setTimeout(()=>setNotice(''),4200)};

  useEffect(()=>{const timer=setTimeout(()=>setIntroReady(true),1000);return()=>clearTimeout(timer)},[]);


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
  useLayoutEffect(()=>{if(viewerPhase!=='book'||bookStep!==-1||!bookMorphSourceRef.current||!bookObjectRef.current)return;const source=bookMorphSourceRef.current;bookMorphSourceRef.current=null;const el=bookObjectRef.current;const target=el.getBoundingClientRect();if(!target.width||!target.height)return;const dx=source.left-target.left,dy=source.top-target.top,sx=source.width/target.width,sy=source.height/target.height;el.style.transformOrigin='0 0';el.style.transform='rotateX(5deg) rotateZ(-2deg)';const animation=el.animate([{transform:`translate3d(${dx}px,${dy}px,0) scale(${sx},${sy}) rotateX(5deg) rotateZ(-2deg)`},{transform:'translate3d(0,0,0) scale(1) rotateX(5deg) rotateZ(-2deg)'}],{duration:1350,easing:'cubic-bezier(.2,.76,.18,1)',fill:'both'});animation.onfinish=()=>{el.style.transform='rotateX(5deg) rotateZ(-2deg)';el.style.transformOrigin='center center';animation.cancel()};return()=>animation.cancel()},[viewerPhase,bookStep]);
  useLayoutEffect(()=>{
    if(viewerPhase!=='book'||bookStep<=0||bookStep>bookPhotos.length)return;
    const stage=document.querySelector('.memory-book-stage');
    const book=openBookRef.current;
    const photo=book?.querySelector('[data-book-photo="'+(bookStep-1)+'"]');
    if(!stage||!book||!photo)return;
    const stageRect=stage.getBoundingClientRect(),bookRect=book.getBoundingClientRect(),photoRect=photo.getBoundingClientRect();
    if(!stageRect.width||!bookRect.width||!photoRect.width)return;
    const targetScale=Math.min((stageRect.width*.76)/photoRect.width,(stageRect.height*.66)/photoRect.height,4.2);
    const sx=stageRect.left+stageRect.width/2,sy=stageRect.top+stageRect.height/2;
    const bx=bookRect.left+bookRect.width/2,by=bookRect.top+bookRect.height/2;
    const px=photoRect.left+photoRect.width/2,py=photoRect.top+photoRect.height/2;
    book.style.setProperty('--book-focus-x',(sx-bx-(px-bx)*targetScale)+'px');
    book.style.setProperty('--book-focus-y',(sy-by-(py-by)*targetScale)+'px');
    book.style.setProperty('--book-focus-scale',String(targetScale));
  },[viewerPhase,bookStep,bookSpread,bookPhotos.length]);
  useEffect(()=>{if(!viewer||viewerPhase!=='intro'||viewer.album.slug==='us-at-graduation')return;const t=window.setTimeout(()=>setViewerPhase('photo'),4200);return()=>window.clearTimeout(t)},[viewer,viewerPhase]);
  useEffect(()=>{if(!viewer)return;const onKey=e=>{if(e.key==='Escape')closeViewer();if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(1);};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[viewer,viewerPhase,isTransitioning,index]);
  useEffect(()=>{if(!musicEnabled){musicAudioRefs.current.forEach(a=>a?.pause());if(musicEngineRef.current.raf)cancelAnimationFrame(musicEngineRef.current.raf)}else if(hasEntered&&musicPlaylist.length&&!musicAudioRefs.current[musicEngineRef.current.active]?.src){startMusicPlaylist(0,0)}},[musicEnabled,hasEntered,musicPlaylist.length]);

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
    const {data:playlistSetting}=await supabase.from('site_settings').select('*').eq('key','soundtrack_playlist').maybeSingle();
    if(playlistSetting?.value){try{const parsed=JSON.parse(playlistSetting.value);if(Array.isArray(parsed)){setMusicPlaylist(parsed);setMusicUrl(parsed[0]?.url||'')}}catch(error){console.error('Could not read soundtrack playlist',error)}}
    else if(s?.value){setMusicUrl(s.value);setMusicPlaylist([{id:'legacy-track',name:'Soundtrack',url:s.value,path:null}])}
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
  async function saveMusicPlaylist(next){
    const {error}=await supabase.from('site_settings').upsert({key:'soundtrack_playlist',value:JSON.stringify(next),updated_at:new Date().toISOString()});
    if(error){notify('Không thể lưu danh sách nhạc: '+error.message);return false}
    const activeId=musicPlaylist[musicEngineRef.current.index]?.id;const preservedIndex=next.findIndex(track=>track.id===activeId);if(preservedIndex>=0){musicEngineRef.current.index=preservedIndex;setCurrentMusicIndex(preservedIndex)}
    setMusicPlaylist(next);setMusicUrl(next[0]?.url||'');return true;
  }
  async function uploadMusic(e){
    const files=[...e.target.files||[]].filter(file=>file.type.startsWith('audio/'));if(!files.length)return;
    setLoading(true);const next=[...musicPlaylist];let added=0;
    for(const file of files){
      const path=`soundtrack/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'-')}`;
      const {error}=await supabase.storage.from('soundtrack').upload(path,file,{upsert:false});
      if(error){notify('Không tải được '+file.name+': '+error.message);continue}
      const url=supabase.storage.from('soundtrack').getPublicUrl(path).data.publicUrl;
      next.push({id:crypto.randomUUID(),name:file.name.replace(/\.[^.]+$/,''),url,path});added++;
    }
    const saved=await saveMusicPlaylist(next);setLoading(false);e.target.value='';if(saved)notify(`Đã thêm ${added} bản nhạc vào playlist.`);
  }
  async function reorderMusic(index,delta){
    const next=[...musicPlaylist],to=index+delta;if(to<0||to>=next.length)return;
    [next[index],next[to]]=[next[to],next[index]];if(await saveMusicPlaylist(next))notify('Đã cập nhật thứ tự phát nhạc.');
  }
  async function deleteMusicTrack(track){
    if(!confirm(`Xóa bản nhạc “${track.name}” khỏi playlist?`))return;
    const next=musicPlaylist.filter(item=>item.id!==track.id);if(track.path)await supabase.storage.from('soundtrack').remove([track.path]);
    if(await saveMusicPlaylist(next)){setCurrentMusicIndex(0);musicAudioRefs.current.forEach(a=>{if(a){a.pause();a.removeAttribute('src');a.load()}});musicEngineRef.current={active:0,index:0,crossfading:false,raf:null};notify('Đã xóa bản nhạc.')}
  }
  function startMusicPlaylist(index=0,deck=0){
    if(!musicPlaylist.length)return;const audio=musicAudioRefs.current[deck];if(!audio)return;
    const safeIndex=((index%musicPlaylist.length)+musicPlaylist.length)%musicPlaylist.length,engine=musicEngineRef.current;
    if(engine.raf)cancelAnimationFrame(engine.raf);musicAudioRefs.current.forEach((item,i)=>{if(item&&i!==deck){item.pause();item.volume=0}});
    engine.active=deck;engine.index=safeIndex;engine.crossfading=false;setCurrentMusicIndex(safeIndex);
    audio.src=musicPlaylist[safeIndex].url;audio.load();audio.volume=0;
    audio.play().then(()=>{const started=performance.now();const fade=now=>{const p=Math.min(1,(now-started)/3000);audio.volume=.28*p;if(p<1)engine.raf=requestAnimationFrame(fade);else engine.raf=null};engine.raf=requestAnimationFrame(fade)}).catch(()=>notify('Trình duyệt chưa cho phép phát nhạc. Hãy bấm Play music để thử lại.'));
  }
  function handleMusicTimeUpdate(deck){
    const engine=musicEngineRef.current,audio=musicAudioRefs.current[deck];
    if(!musicEnabled||deck!==engine.active||engine.crossfading||!audio||!Number.isFinite(audio.duration)||audio.duration<=0)return;
    if(audio.duration-audio.currentTime<=3.05){
      const nextDeck=1-deck,nextIndex=(engine.index+1)%musicPlaylist.length,nextAudio=musicAudioRefs.current[nextDeck];if(!nextAudio||!musicPlaylist.length)return;
      engine.crossfading=true;if(engine.raf)cancelAnimationFrame(engine.raf);engine.raf=null;nextAudio.src=musicPlaylist[nextIndex].url;nextAudio.load();nextAudio.volume=0;
      nextAudio.play().then(()=>{const started=performance.now(),oldVolume=audio.volume;const fade=now=>{const p=Math.min(1,(now-started)/3000);audio.volume=oldVolume*(1-p);nextAudio.volume=.28*p;if(p<1)engine.raf=requestAnimationFrame(fade);else{audio.pause();audio.volume=0;engine.active=nextDeck;engine.index=nextIndex;engine.crossfading=false;engine.raf=null;setCurrentMusicIndex(nextIndex)}};engine.raf=requestAnimationFrame(fade)}).catch(()=>{engine.crossfading=false});
    }
  }
  function handleMusicEnded(deck){
    const engine=musicEngineRef.current;if(deck!==engine.active||engine.crossfading||!musicPlaylist.length)return;
    startMusicPlaylist((engine.index+1)%musicPlaylist.length,1-deck);
  }
  function openAlbum(album,originEl){const list=getAlbumPhotos(album.id);if(!list.length){notify('Album này chưa có ảnh.');return}const isBook=album.slug==='us-at-graduation';bookMorphSourceRef.current=isBook&&originEl?(()=>{const r=originEl.getBoundingClientRect();return{left:r.left,top:r.top,width:r.width,height:r.height}})():null;setViewer({album,photos:list});setIndex(0);setBookStep(isBook?-1:0);setBookSpread(0);setPlaying(false);setIsTransitioning(false);setViewerPhase(isBook?'book':'intro')}
  function closeViewer(){setViewer(null);setIsTransitioning(false);setBookStep(0);setBookSpread(0);setViewerPhase('photo')}
  function beginPhotoJourney(){setViewerPhase('photo')}
  function move(delta=1){if(!viewer||isTransitioning||viewerPhase!=='photo')return;if(index>=viewer.photos.length-1){setViewerPhase('outro');return}setIsTransitioning(true);window.setTimeout(()=>{setIndex(i=>Math.min(i+1,viewer.photos.length-1));setIsTransitioning(false)},620)}
  const currentPhoto=viewer?.photos[index];
  const isGraduationBook=viewer?.album.slug==='us-at-graduation';
  const bookStart=bookSpread*5;
  const bookPhotos=viewer?.photos.slice(bookStart,bookStart+5)||[];
  function advanceBook(){
    if(!viewer||isTransitioning)return;
    const spreadEnd=bookPhotos.length;
    if(bookStep===-1){setIsTransitioning(true);setBookStep(-2);window.setTimeout(()=>{setBookStep(0);setIsTransitioning(false)},1450);return}
    if(bookStep===-2)return;
    if(bookStep===0){if(!spreadEnd){setViewerPhase('outro');return}setBookStep(1);setIndex(bookStart);return}
    if(bookStep>0&&bookStep<spreadEnd){setIsTransitioning(true);window.setTimeout(()=>{setBookStep(step=>step+1);setIndex(bookStart+bookStep);setIsTransitioning(false)},1080);return}
    if(bookStep===spreadEnd){setIsTransitioning(true);window.setTimeout(()=>{setBookStep(spreadEnd+1);setIsTransitioning(false)},1080);return}
    if(bookStart+spreadEnd<viewer.photos.length){setIsTransitioning(true);window.setTimeout(()=>{setBookSpread(spread=>spread+1);setBookStep(0);setIndex(bookStart+spreadEnd);setIsTransitioning(false)},1050);return}
    setViewerPhase('outro');
  }
  function handleBookTouchStart(e){bookTouchStartRef.current=e.touches?.[0]?.clientX??null}
  function handleBookTouchEnd(e){if(bookTouchStartRef.current===null)return;const delta=(e.changedTouches?.[0]?.clientX??bookTouchStartRef.current)-bookTouchStartRef.current;bookTouchStartRef.current=null;if(Math.abs(delta)>38){e.stopPropagation();suppressBookClickRef.current=true;advanceBook();window.setTimeout(()=>{suppressBookClickRef.current=false},450)}}
  function handleBookClick(e){e.stopPropagation();if(suppressBookClickRef.current){suppressBookClickRef.current=false;return}advanceBook()}
  return <div className="app">
    {!hasEntered&&<div className={`entry-gate ${gateLeaving?"entry-gate-leaving":""}`}><div className="entry-gate-content"><p>What brings you here?</p><button onClick={enterKingTuat}>Come Meet Us All <span>↗</span></button></div><div className="entry-gate-glow"/></div>}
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
        {members.map((member,i)=><article className={`member-card member-card-${i+1}`} key={member.name}><div className="member-photo"><img src={getMemberImage(member)} alt={member.name} loading="lazy" decoding="async"/><span className="member-index">{String(i+1).padStart(2,'0')}</span></div><div className="member-meta"><h3>{member.name}</h3><p>✦ {member.role}</p></div></article>)}
        <div className="members-side-mark">✦ <span>KING TUẤT</span></div>
        <div className="members-wall-foot"><span>KING TUẤT · FOREVER TOGETHER</span><span>✧ &nbsp; ✦ &nbsp; ✧</span></div>
      </div>
      <div className="members-pagination"><span>01 / 13</span><i>←</i><i>→</i></div>
    </section>
    <main id="albums">
      <section className="section-head reveal"><div><div className="eyebrow">THE KING TUẤT ARCHIVE</div><h2>The memories</h2><p>Mỗi album là một chương nhỏ trong câu chuyện của chúng ta.</p></div><div className="stat"><b>{photoCount}</b><span>photos saved</span></div></section>
      <div className="filters"><button className={active==='all'?'selected':''} onClick={()=>setActive('all')}>All albums</button>{albums.map(a=><button key={a.id} className={active===a.id?'selected':''} onClick={()=>setActive(a.id)}>{a.title}</button>)}</div>
      <div className="album-grid">{visibleAlbums.map((a,i)=>{const list=getAlbumPhotos(a.id);const cover=list[0]?getImage(list[0].storage_path):sampleCovers[i%sampleCovers.length];const graduationBook=a.slug==='us-at-graduation';return <article className={`album-card reveal ${graduationBook?'graduation-album-card':''}`} key={a.id} onClick={e=>openAlbum(a,graduationBook?e.currentTarget.querySelector('.library-book-cover'):null)} style={{"--reveal-delay":`${(i%3)*90}ms`}}>{graduationBook?<><div className="graduation-library-book"><div className="library-book-pages"/><div className="library-book-spine"/><div className="library-book-cover"><span>KING TUẤT · MEMORY COLLECTION</span><strong>Us at<br/>Graduation</strong><i>THE CLASS WE WILL ALWAYS REMEMBER</i><b>✦</b></div><span className="library-book-count">{list.length} {list.length===1?'PHOTO':'PHOTOS'}</span><span className="library-book-hint">OPEN THE BOOK <b>↗</b></span></div><div className="album-info"><h3>{a.title}</h3><p>{a.description}</p></div></>:<><div className="album-cover"><img src={cover} alt={a.title} loading="lazy" decoding="async" onError={e=>{e.currentTarget.style.display="none";e.currentTarget.parentElement.classList.add("image-fallback")}}/><span className="photo-count">{list.length} {list.length===1?'photo':'photos'}</span><span className="cover-open">Open album ↗</span></div><div className="album-info"><h3>{a.title}</h3><p>{a.description}</p></div></>}</article>})}</div>
      <section className="closing reveal"><div className="eyebrow">To be continued</div><h2>Different paths,<br/><em>one unforgettable story.</em></h2><p>And this is only the beginning.</p></section>
    </main>
    <footer className="reveal">KING TUẤT · DIFFERENT PATHS, ONE UNFORGETTABLE STORY</footer>

    {viewer&&<div className={`lightbox cinema-lightbox phase-${viewerPhase}`} onClick={isGraduationBook&&viewerPhase==='book'?advanceBook:viewerPhase==='intro'?beginPhotoJourney:viewerPhase==='outro'?closeViewer:()=>move(1)}><div className="viewer cinema-viewer">{viewerPhase==='book'?<div className={`memory-book-stage ${bookStep>0&&bookStep<=bookPhotos.length?'book-focused':''} ${isTransitioning?'book-moving':''}`} onClick={handleBookClick} onTouchStart={handleBookTouchStart} onTouchEnd={handleBookTouchEnd}><div className="book-topline"><span>US AT GRADUATION</span><button onClick={e=>{e.stopPropagation();closeViewer()}}>CLOSE ×</button></div>{bookStep<0?<div className="graduation-opening-scene"><div className="graduation-book-object" ref={bookObjectRef}><div className="graduation-page-block"><div className="graduation-inside-left"/><div className="graduation-inside-right"/></div><div className="graduation-cover-hinge"><div className="graduation-cover-face"><span>KING TUẤT ARCHIVE</span><strong>US AT<br/>GRADUATION</strong><i>THE CLASS OF MEMORIES</i></div><div className="graduation-cover-back"/></div><div className="graduation-closed-spine"/></div><p className="graduation-open-hint">TAP TO OPEN THE BOOK</p></div>:<div ref={openBookRef} className={`open-book ${(bookStep>0||bookSpread>0)?'book-reading':''} ${isTransitioning&&bookStep>bookPhotos.length?'book-turning':''}`} data-focus={bookStep>0&&bookStep<=bookPhotos.length?bookStep:0} key={bookSpread}><div className="book-page book-left">{bookPhotos.slice(0,3).map((p,i)=><div className={`book-thumb book-thumb-${i+1}`} data-book-photo={i} key={p.id}><img src={getImage(p.storage_path)} alt={p.caption||''}/><small>{p.caption||`MOMENT 0${i+1}`}</small></div>)}</div><div className="book-spine"/><div className="book-page book-right">{bookPhotos.slice(3,5).map((p,i)=><div className={`book-thumb book-thumb-${i+4}`} data-book-photo={i+3} key={p.id}><img src={getImage(p.storage_path)} alt={p.caption||''}/><small>{p.caption||`MOMENT 0${i+4}`}</small></div>)}</div></div>}<div className="book-bottomline"><span>{String(bookStep<0?0:Math.min(bookStart+Math.max(bookStep,1),viewer.photos.length)).padStart(2,'0')} / {String(viewer.photos.length).padStart(2,'0')}</span><span>{bookStep<0?'TAP TO OPEN THE BOOK':bookStep===0?'TAP OR SWIPE TO BEGIN':bookStep<=bookPhotos.length?'SWIPE OR TAP TO PAN TO THE NEXT PHOTO':bookStart+5<viewer.photos.length?'TAP TO TURN THE PAGE':'THE END OF THIS CHAPTER'}</span><span>SPREAD {bookSpread+1}</span></div></div>:viewerPhase==='intro'?<div className="cinema-intro"><div className="cinema-intro-inner"><span className="cinema-eyebrow">KING TUẤT ARCHIVE · {viewer.album.title.toUpperCase()}</span><h2>{viewer.album.title}</h2><p className="cinema-intro-line">A Journey Through the Moments</p><span className="cinema-intro-hint">A COLLECTION OF MOMENTS, MEMORIES & MILESTONES</span></div></div>:viewerPhase==='outro'?<div className="cinema-outro"><span className="cinema-eyebrow">KING TUẤT · {viewer.album.title.toUpperCase()}</span><h2>Some moments<br/><em>never leave us.</em></h2><span className="cinema-intro-hint">CLICK TO RETURN TO THE ARCHIVE</span></div>:<><div className={`viewer-stage cinema-stage ${isTransitioning?'photo-leaving':''}`}><img key={currentPhoto?.id} src={getImage(currentPhoto?.storage_path)} alt={currentPhoto?.caption||''}/></div><div className="cinema-top" onClick={e=>e.stopPropagation()}><div><small>KING TUẤT ARCHIVE</small><h2>{viewer.album.title}</h2></div><button className="cinema-close" onClick={e=>{e.stopPropagation();closeViewer()}} aria-label="Close album"><X size={19}/></button></div><div className="cinema-bottom"><span>{String(index+1).padStart(2,'0')} <i>/</i> {String(viewer.photos.length).padStart(2,'0')}</span><div className="cinema-progress"><span style={{width:`${(index+1)/viewer.photos.length*100}%`}}/></div><span className="cinema-caption">{currentPhoto?.caption||'A moment to remember'}</span></div></>}</div></div>}

    {adminOpen&&<div className="admin-overlay" onClick={()=>setAdminOpen(false)}><div className="admin-panel" onClick={e=>e.stopPropagation()}><div className="admin-head"><div><div className="eyebrow"><ShieldCheck size={13}/> PRIVATE STUDIO</div><h2>Admin space</h2><p>Chỉ thành viên được cấp quyền mới có thể quản lý kỷ niệm.</p></div><button className="close" onClick={()=>setAdminOpen(false)}><X/></button></div>
      {!configured?<div className="setup-note"><b>Chưa kết nối Supabase</b><p>Website đang ở chế độ xem trước. Hãy cấu hình biến môi trường theo README để bật đăng nhập và lưu ảnh trực tuyến.</p></div>
      :!session?<form className="login-form" onSubmit={signIn}><label>Email quản trị</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/><button className="solid" disabled={loading}>{loading?'Đang gửi...':'Gửi liên kết đăng nhập'}</button><small>Đăng nhập không có nghĩa là tự động có quyền đăng ảnh. Tài khoản phải được thêm vào danh sách admin.</small></form>
      :!isAdmin?<div className="setup-note"><b>Tài khoản chưa được cấp quyền</b><p>Bạn đã đăng nhập bằng {session.user.email}, nhưng chưa nằm trong danh sách quản trị. Hãy nhờ chủ website cấp quyền trong Supabase.</p><button className="outline" onClick={signOut}>Đăng xuất</button></div>
      :<div className="admin-content"><div className="signed-in"><span><ShieldCheck size={16}/> Admin verified · {session.user.email}</span><button onClick={signOut}><LogOut size={14}/> Sign out</button></div>
        <h3><Camera size={17}/> Member portraits</h3><p className="muted">Thay ảnh hiển thị của từng thành viên. Ảnh mới sẽ xuất hiện công khai trên hồ sơ thành viên sau khi lưu thành công.</p><div className="member-admin-list">{members.map(member=><div className="member-admin-row" key={member.name}><img src={getMemberImage(member)} alt={member.name} loading="lazy" decoding="async"/><div className="member-admin-name"><input className="member-name-input" aria-label={`Tên ${member.name}`} value={memberNameDrafts[member.name]??member.name} disabled={loading} onChange={e=>setMemberNameDrafts(current=>({...current,[member.name]:e.target.value}))}/><span>{member.role}</span><button className="member-name-save" disabled={loading||(memberNameDrafts[member.name]??member.name).trim()===member.name} onClick={()=>saveMemberName(member)}><Save size={12}/> Save name</button></div><label className="member-image-upload"><ImagePlus size={14}/> Change<input type="file" accept="image/*" disabled={loading} onChange={e=>{const file=e.target.files?.[0];if(file)uploadMemberPhoto(member,file);e.target.value='';}}/></label></div>)}</div>
        <h3><ImagePlus size={17}/> Upload photos</h3><label>Choose album</label><select value={selectedAlbum||albums[0]?.id||''} onChange={e=>setSelectedAlbum(e.target.value)}>{albums.map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select><label>Caption (optional)</label><input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="A little note about this moment..."/><label className="upload-button"><Upload size={16}/> Choose photos<input ref={fileRef} type="file" accept="image/*" multiple onChange={uploadPhotos}/></label>
        <h3><ArrowUpDown size={17}/> Arrange album photos</h3><p className="muted">Chọn album ở phía trên, sau đó dùng mũi tên để đưa ảnh lên trước hoặc xuống sau. Thứ tự này cũng là thứ tự trình chiếu.</p><div className="reorder-album-list">{getAlbumPhotos(selectedAlbum||albums[0]?.id).map((p,i)=><div className="reorder-photo" key={p.id}><span className="reorder-number">{String(i+1).padStart(2,'0')}</span><img src={getImage(p.storage_path)} alt={p.caption||'Album photo'} loading="lazy" decoding="async"/><div className="reorder-title-edit"><input aria-label="Photo title" value={photoTitles[p.id]??p.caption??''} onChange={e=>setPhotoTitles(current=>({...current,[p.id]:e.target.value}))} placeholder="Nhập title cho ảnh..."/><button className="save-photo-title" disabled={loading||(photoTitles[p.id]??p.caption??'')===(p.caption??'')} onClick={()=>savePhotoTitle(p)} title="Save title"><Save size={14}/></button></div><div className="reorder-actions"><button disabled={loading||i===0} onClick={()=>reorderPhoto(p.id,-1)} title="Move up" aria-label="Move up"><ArrowUp size={15}/></button><button disabled={loading||i===getAlbumPhotos(selectedAlbum||albums[0]?.id).length-1} onClick={()=>reorderPhoto(p.id,1)} title="Move down" aria-label="Move down"><ArrowDown size={15}/></button></div></div>)}{getAlbumPhotos(selectedAlbum||albums[0]?.id).length===0&&<p className="muted">Album này chưa có ảnh để sắp xếp.</p>}</div>
        <h3><Plus size={17}/> Create an album</h3><form onSubmit={createAlbum}><input required value={newTitle} onChange={e=>setNewTitle(e.target.value)} placeholder="Album name"/><input value={newDesc} onChange={e=>setNewDesc(e.target.value)} placeholder="Short description"/><button className="solid">Create album</button></form>
        <h3><Music2 size={17}/> Soundtrack playlist</h3><p className="muted">Tải nhiều bản nhạc và sắp xếp thứ tự phát. Bản số 01 sẽ phát ngay khi khách bấm “Come Meet Us All”. Mỗi bài fade-in 3 giây và fade-out 3 giây; hai bài chồng nhẹ lên nhau để không có khoảng lặng.</p><label className="upload-button"><Music2 size={16}/> Add audio tracks<input type="file" accept="audio/*" multiple disabled={loading} onChange={uploadMusic}/></label><div className="music-admin-list">{musicPlaylist.map((track,i)=><div className="music-admin-row" key={track.id}><span className="music-order">{String(i+1).padStart(2,'0')}</span><Music2 size={15}/><span className="music-track-name" title={track.name}>{track.name}</span><div className="music-track-actions"><button disabled={loading||i===0} onClick={()=>reorderMusic(i,-1)} title="Move up"><ArrowUp size={14}/></button><button disabled={loading||i===musicPlaylist.length-1} onClick={()=>reorderMusic(i,1)} title="Move down"><ArrowDown size={14}/></button><button disabled={loading} onClick={()=>deleteMusicTrack(track)} title="Delete"><Trash2 size={14}/></button></div></div>)}{musicPlaylist.length===0&&<p className="muted">Chưa có bản nhạc nào. Bản nhạc đầu tiên được thêm sẽ phát đầu tiên.</p>}</div>
        <h3><Trash2 size={17}/> Recent photos</h3><div className="admin-photo-list">{photos.slice(0,12).map(p=><div key={p.id}><img src={getImage(p.storage_path)} loading="lazy" decoding="async" alt=""/><span>{albums.find(a=>a.id===p.album_id)?.title||'Album'}</span><button onClick={()=>deletePhoto(p)} title="Delete"><Trash2 size={14}/></button></div>)}</div>
      </div>}
      <div className="admin-foot">Public can view · Approved admins can upload and manage</div>
    </div></div>}
    {musicPlaylist.length>0&&<><audio ref={el=>musicAudioRefs.current[0]=el} preload="auto" onTimeUpdate={()=>handleMusicTimeUpdate(0)} onEnded={()=>handleMusicEnded(0)}/><audio ref={el=>musicAudioRefs.current[1]=el} preload="auto" onTimeUpdate={()=>handleMusicTimeUpdate(1)} onEnded={()=>handleMusicEnded(1)}/>{hasEntered&&<button className="music-fab" onClick={()=>{if(musicEnabled)setMusicEnabled(false);else{setMusicEnabled(true);const engine=musicEngineRef.current,a=musicAudioRefs.current[engine.active];if(a?.src){a.play().catch(()=>{});a.volume=.28}else startMusicPlaylist(currentMusicIndex,engine.active)}}} title="Toggle soundtrack">{musicEnabled?<Pause size={17}/>:<Music2 size={17}/>}<span>{musicEnabled?'Music on':'Play music'}</span></button>}</>}
    {notice&&<div className="toast">{notice}</div>}
    {!configured&&<div className="preview-banner">PREVIEW MODE · Connect Supabase to publish real albums and uploads</div>}
  </div>
}
createRoot(document.getElementById('root')).render(<App/>);
