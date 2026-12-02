import React,{useEffect,useMemo,useRef,useState} from 'react';
import{createRoot}from'react-dom/client';
import{createClient}from'@supabase/supabase-js';
import{ArrowLeft,ArrowRight,Move,RotateCw,Save,ShieldCheck,ZoomIn,Type,Trash2,Plus,Image as ImageIcon}from'lucide-react';
import'./book-layout.css';

const url=import.meta.env.VITE_SUPABASE_URL;
const key=import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase=url&&key?createClient(url,key):null;
const defaults=[
  {x:5,y:9,width:38,rotation:-9},
  {x:53,y:16,width:35,rotation:7},
  {x:10,y:57,width:37,rotation:6},
  {x:56,y:59,width:33,rotation:-11}
];
function formatCharacterText(value,count=10){const limit=Math.max(1,Number(count)||10);return String(value??'').split('\n').map(line=>{const chars=Array.from(line),rows=[];for(let i=0;i<chars.length;i+=limit)rows.push(chars.slice(i,i+limit).join(''));return rows.join('\n')}).join('\n')}
function initialLayout(photo,index,right){
  const p=defaults[index%4];
  const x=right?[53,10,56,12][index%4]:p.x;
  const seed=String(photo.id||photo.storage_path||index).split('').reduce((n,ch)=>(n*31+ch.charCodeAt(0))>>>0,7);
  return{x:x,y:p.y+(Math.floor(seed/37)%5)-2,width:p.width+(seed%3)-1,rotation:p.rotation+(Math.floor(seed/11)%3)-1};
}
function App(){
  const[session,setSession]=useState(null),[authorized,setAuthorized]=useState(false),[status,setStatus]=useState('Đang xác thực quyền quản trị…');
  const[photos,setPhotos]=useState([]),[layouts,setLayouts]=useState({}),[characters,setCharacters]=useState([]),[spread,setSpread]=useState(0),[selected,setSelected]=useState(null),[selectedCharacter,setSelectedCharacter]=useState(null),[editMode,setEditMode]=useState('photo'),[characterText,setCharacterText]=useState('★'),[characterSide,setCharacterSide]=useState('left'),[characterCharsPerLine,setCharacterCharsPerLine]=useState(10),[saving,setSaving]=useState(false),[notice,setNotice]=useState('');
  const pageRefs=useRef({});
  useEffect(()=>{
    if(!supabase){setStatus('Thiếu cấu hình Supabase.');return}
    let alive=true;
    supabase.auth.getSession().then(async({data})=>{
      if(!alive)return;
      const current=data.session;
      if(!current){setStatus('Bạn cần đăng nhập bằng tài khoản Admin.');return}
      setSession(current);
      const{data:member,error}=await supabase.from('admin_members').select('user_id').eq('user_id',current.user.id).maybeSingle();
      if(!alive)return;
      if(error||!member){setStatus('Tài khoản này chưa được cấp quyền Admin.');return}
      const[{data:albums,error:ae},{data:allPhotos,error:pe},{data:setting}] = await Promise.all([
        supabase.from('albums').select('id,slug,title'),
        supabase.from('photos').select('*').order('sort_order',{ascending:true}).order('created_at',{ascending:true}),
        supabase.from('site_settings').select('value').eq('key','graduation_book_layout').maybeSingle()
      ]);
      if(!alive)return;
      if(ae||pe){setStatus('Không thể tải dữ liệu album. '+(ae?.message||pe?.message||''));return}
      const album=albums?.find(item=>item.slug==='us-at-graduation');
      if(!album){setStatus('Không tìm thấy album Us at Graduation.');return}
      const albumPhotos=(allPhotos||[]).filter(photo=>photo.album_id===album.id);
      let saved={};try{saved=setting?.value?JSON.parse(setting.value):{}}catch{}
      setPhotos(albumPhotos);setLayouts(saved&&typeof saved==='object'?Object.fromEntries(Object.entries(saved).filter(([k])=>k!=='__characters')):{});setCharacters(Array.isArray(saved?.__characters)?saved.__characters:[]);setSelected(albumPhotos[0]?.id||null);setAuthorized(true);setStatus('');
    });
    const{data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{if(!next){window.location.href='/';}});
    return()=>{alive=false;subscription.unsubscribe()};
  },[]);
  const perSpread=useMemo(()=>photos.length?Math.ceil(photos.length/Math.max(1,Math.ceil(photos.length/8))):8,[photos.length]);
  const spreadCount=Math.max(1,Math.ceil(photos.length/perSpread));
  const spreadPhotos=photos.slice(spread*perSpread,(spread+1)*perSpread);
  const leftCount=Math.ceil(spreadPhotos.length/2);
  const left=spreadPhotos.slice(0,leftCount),right=spreadPhotos.slice(leftCount);
  const selectedPhoto=photos.find(p=>p.id===selected);
  const selectedIndex=photos.findIndex(p=>p.id===selected);
  const selectedSpread=selectedIndex<0?spread:Math.floor(selectedIndex/perSpread);
  const selectedPageIndex=selectedIndex<0?0:(selectedIndex-selectedSpread*perSpread);
  const selectedLeftCount=Math.ceil(Math.min(perSpread,photos.length-selectedSpread*perSpread)/2);
  const selectedIsRight=selectedPageIndex>=selectedLeftCount;
  const selectedLocalIndex=selectedIsRight?selectedPageIndex-selectedLeftCount:selectedPageIndex;
  const current=selectedPhoto?(layouts[selectedPhoto.id]||initialLayout(selectedPhoto,selectedLocalIndex%4,selectedIsRight)):null;
  const imageUrl=photo=>supabase.storage.from('memories').getPublicUrl(photo.storage_path).data.publicUrl;
  function patchLayout(patch){
    if(!selectedPhoto)return;
    setLayouts(prev=>({...prev,[selectedPhoto.id]:{...(prev[selectedPhoto.id]||initialLayout(selectedPhoto,selectedLocalIndex%4,selectedIsRight)),...patch}}));
  }
  function addCharacter(){if(editMode!=='character')return;const value=characterText;if(!value.trim())return;const item={id:'char-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),text:value,charsPerLine:Math.max(1,Number(characterCharsPerLine)||10),spread,side:characterSide,x:38,y:42,size:10,rotation:0,color:'#9b7847'};setCharacters(prev=>[...prev,item]);setSelected(null);setSelectedCharacter(item.id)}
  const activeCharacter=characters.find(item=>item.id===selectedCharacter);
  function patchCharacter(patch){if(!selectedCharacter)return;setCharacters(prev=>prev.map(item=>item.id===selectedCharacter?{...item,...patch}:item))}
  function startCharacterDrag(e,item){if(editMode!=='character')return;e.preventDefault();e.stopPropagation();setSelected(null);setSelectedCharacter(item.id);const page=e.currentTarget.closest('.layout-page');if(!page)return;const rect=page.getBoundingClientRect(),startX=e.clientX,startY=e.clientY;const move=ev=>{const dx=(ev.clientX-startX)/rect.width*100,dy=(ev.clientY-startY)/rect.height*100;setCharacters(prev=>prev.map(ch=>ch.id===item.id?{...ch,x:Math.max(0,Math.min(94,item.x+dx)),y:Math.max(0,Math.min(94,item.y+dy))}:ch))};const up=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up)};window.addEventListener('pointermove',move);window.addEventListener('pointerup',up,{once:true})}
  function startDrag(e,photo,pageSide,pageIndex){
    if(editMode!=='photo')return;
    e.preventDefault();e.stopPropagation();setSelected(photo.id);
    const page=e.currentTarget.closest('.layout-page');
    if(!page)return;
    const rect=page.getBoundingClientRect();
    const startX=e.clientX,startY=e.clientY;
    const base=layouts[photo.id]||initialLayout(photo,pageIndex,pageSide==='right');
    const move=ev=>{
      const dx=(ev.clientX-startX)/rect.width*100,dy=(ev.clientY-startY)/rect.height*100;
      const next={...base,x:Math.max(0,Math.min(100-base.width,base.x+dx)),y:Math.max(0,Math.min(72,base.y+dy))};
      setLayouts(prev=>({...prev,[photo.id]:next}));
    };
    const up=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up)};
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',up,{once:true});
  }
  async function save(){
    if(!authorized||!supabase)return;
    setSaving(true);setNotice('');
    const{error}=await supabase.from('site_settings').upsert({key:'graduation_book_layout',value:JSON.stringify({...layouts,__characters:characters}),updated_at:new Date().toISOString()});
    setSaving(false);setNotice(error?'Không thể lưu bố cục: '+error.message:'Đã lưu bố cục sách. Website sẽ áp dụng cho khách truy cập.');
  }
  function resetSelected(){if(!selectedPhoto)return;const base=initialLayout(selectedPhoto,selectedLocalIndex%4,selectedIsRight);setLayouts(prev=>({...prev,[selectedPhoto.id]:base}))}
  function renderPage(items,side){
    const pageCharacters=characters.filter(ch=>ch.spread===spread&&ch.side===side);
    return <div className={'layout-page '+side+' edit-'+editMode}>{items.map((photo,i)=>{
      const globalIndex=spread*perSpread+(side==='left'?i:leftCount+i);
      const style=layouts[photo.id]||initialLayout(photo,i,side==='right');
      return <button type="button" key={photo.id} className={'layout-photo '+(selected===photo.id?'selected':'')} style={{left:style.x+'%',top:style.y+'%',width:style.width+'%',transform:'rotate('+style.rotation+'deg)'}} onPointerDown={e=>startDrag(e,photo,side,i)} onClick={()=>{if(editMode!=='photo')return;setSelected(photo.id);setSelectedCharacter(null)}} title="Kéo để di chuyển ảnh">
        <img src={imageUrl(photo)} alt={photo.caption||'Album photo'} draggable="false"/>{photo.caption?.trim()&&<span>{photo.caption}</span>}<i><Move size={12}/></i>
      </button>
    })}{pageCharacters.map(ch=><button type="button" key={ch.id} className={'layout-character '+(selectedCharacter===ch.id?'selected':'')} style={{left:ch.x+'%',top:ch.y+'%',fontSize:ch.size+'cqw',color:ch.color,transform:'rotate('+ch.rotation+'deg)'}} onPointerDown={e=>startCharacterDrag(e,ch)} onClick={()=>{if(editMode!=='character')return;setSelected(null);setSelectedCharacter(ch.id)}}>{formatCharacterText(ch.text,ch.charsPerLine||10)}<i><Move size={12}/></i></button>)}</div>
  }
  return <main className="layout-studio">
    <header className="layout-header"><a href="/"><ArrowLeft size={16}/> VỀ WEBSITE</a><div><span>KING TUẤT ARCHIVE</span><h1>Book Layout Studio</h1><p>US AT GRADUATION · CHỈNH BỐ CỤC SÁCH</p></div><button className="save-layout" onClick={save} disabled={!authorized||saving}><Save size={16}/>{saving?'ĐANG LƯU…':'LƯU BỐ CỤC'}</button></header>
    {!authorized?<section className="layout-status">{status}<a href="/">Quay về website để đăng nhập Admin</a></section>:<>
      <section className="layout-workspace"><div className="layout-preview-wrap"><div className="layout-spread-nav"><button disabled={spread===0} onClick={()=>{const next=spread-1;setSpread(next);setSelected(photos[next*perSpread]?.id||null);setSelectedCharacter(null)}}><ArrowLeft size={15}/> TRANG TRƯỚC</button><span>SPREAD {spread+1} / {spreadCount}</span><button disabled={spread>=spreadCount-1} onClick={()=>{const next=spread+1;setSpread(next);setSelected(photos[next*perSpread]?.id||null)}}>TRANG SAU <ArrowRight size={15}/></button></div><div className="layout-book">{renderPage(left,'left')}<div className="layout-spine"/>{renderPage(right,'right')}</div><p className="layout-hint">Kéo ảnh hoặc ký tự trực tiếp trên trang sách để thay đổi vị trí · Chọn đối tượng để chỉnh kích cỡ và góc nghiêng</p></div>
      <aside className="layout-controls"><div className="control-heading"><ShieldCheck size={16}/><span>BOOK ELEMENTS</span></div>
        <div className="layout-mode-switch" role="group" aria-label="Chế độ chỉnh sửa"><button type="button" className={editMode==='photo'?'active':''} onClick={()=>{setEditMode('photo');setSelectedCharacter(null);if(!selected&&photos[spread*perSpread])setSelected(photos[spread*perSpread].id)}}><ImageIcon size={14}/> CHỈNH SỬA ẢNH</button><button type="button" className={editMode==='character'?'active':''} onClick={()=>{setEditMode('character');setSelected(null)}}><Type size={14}/> CHỈNH SỬA KÝ TỰ</button></div>
        <p className="layout-mode-hint">{editMode==='photo'?'Chế độ ảnh: mọi ký tự được khóa, chỉ có thể chọn và kéo ảnh.':'Chế độ ký tự: mọi ảnh được khóa, chỉ có thể chọn và kéo ký tự.'}</p>
        {editMode==='character'&&<section className="character-create"><h3><Type size={14}/> THÊM KÝ TỰ</h3><textarea value={characterText} onChange={e=>setCharacterText(e.target.value)} rows={3} placeholder="Nhập nội dung ký tự, không giới hạn độ dài"/><label className="character-line-count-label">SỐ LƯỢNG KÝ TỰ TRONG 1 DÒNG<input type="number" min="1" step="1" value={characterCharsPerLine} onChange={e=>setCharacterCharsPerLine(e.target.value)}/></label><div className="character-add-row"><select value={characterSide} onChange={e=>setCharacterSide(e.target.value)}><option value="left">Trang trái</option><option value="right">Trang phải</option></select><button onClick={addCharacter} disabled={!characterText.trim()}><Plus size={14}/> THÊM</button></div><small>Ký tự sẽ được thêm vào spread đang mở</small></section>}
        {editMode==='character'&&activeCharacter?<><div className="selected-photo"><div className="character-preview" style={{color:activeCharacter.color}}>{activeCharacter.text}</div><div><b>{activeCharacter.text}</b><small>KÝ TỰ · SPREAD {activeCharacter.spread+1}</small></div></div><label>NỘI DUNG KÝ TỰ</label><input className="character-text-edit" value={activeCharacter.text} onChange={e=>patchCharacter({text:e.target.value})}/>
          <label>NỘI DUNG KÝ TỰ</label><textarea className="character-text-edit" rows={4} value={activeCharacter.text} onChange={e=>patchCharacter({text:e.target.value})}/><label>SỐ LƯỢNG KÝ TỰ TRONG 1 DÒNG</label><input className="character-line-count" type="number" min="1" step="1" value={activeCharacter.charsPerLine||10} onChange={e=>patchCharacter({charsPerLine:Math.max(1,Number(e.target.value)||1)})}/><label>VỊ TRÍ NGANG <strong>{Math.round(activeCharacter.x)}%</strong></label><input type="range" min="0" max="94" value={activeCharacter.x} onChange={e=>patchCharacter({x:Number(e.target.value)})}/>
          <label>VỊ TRÍ DỌC <strong>{Math.round(activeCharacter.y)}%</strong></label><input type="range" min="0" max="94" value={activeCharacter.y} onChange={e=>patchCharacter({y:Number(e.target.value)})}/>
          <label><ZoomIn size={13}/> KÍCH CỠ <strong>{Math.round(activeCharacter.size)}%</strong></label><input type="range" min="3" max="22" value={activeCharacter.size} onChange={e=>patchCharacter({size:Number(e.target.value)})}/>
          <label><RotateCw size={13}/> GÓC NGHIÊNG <strong>{Math.round(activeCharacter.rotation)}°</strong></label><input type="range" min="-180" max="180" value={activeCharacter.rotation} onChange={e=>patchCharacter({rotation:Number(e.target.value)})}/>
          <label>MÀU SẮC <strong>{activeCharacter.color}</strong></label><input className="character-color" type="color" value={activeCharacter.color} onChange={e=>patchCharacter({color:e.target.value})}/>
          <button className="reset-photo" onClick={()=>{setCharacters(prev=>prev.filter(ch=>ch.id!==selectedCharacter));setSelectedCharacter(null)}}><Trash2 size={13}/> XÓA KÝ TỰ</button>
        </> :editMode==='photo'&&selectedPhoto&&current?<><div className="selected-photo"><img src={imageUrl(selectedPhoto)} alt="Selected"/><div><b>{selectedPhoto.caption?.trim()||'Chưa đặt tiêu đề'}</b><small>ẢNH {selectedIndex+1} / {photos.length}</small></div></div>
          <label>VỊ TRÍ NGANG <strong>{Math.round(current.x)}%</strong></label><input type="range" min="0" max="62" value={current.x} onChange={e=>patchLayout({x:Number(e.target.value)})}/>
          <label>VỊ TRÍ DỌC <strong>{Math.round(current.y)}%</strong></label><input type="range" min="0" max="68" value={current.y} onChange={e=>patchLayout({y:Number(e.target.value)})}/>
          <label><ZoomIn size={13}/> KÍCH CỠ <strong>{Math.round(current.width)}%</strong></label><input type="range" min="18" max="44" value={current.width} onChange={e=>patchLayout({width:Number(e.target.value)})}/>
          <label><RotateCw size={13}/> GÓC NGHIÊNG <strong>{Math.round(current.rotation)}°</strong></label><input type="range" min="-18" max="18" value={current.rotation} onChange={e=>patchLayout({rotation:Number(e.target.value)})}/>
          <button className="reset-photo" onClick={resetSelected}>ĐẶT LẠI ẢNH NÀY</button>
        </>:<p className="layout-empty">Chọn một tấm ảnh trong sách để chỉnh sửa.</p>}
        {editMode==='photo'&&<div className="layout-photo-list"><h3>ẢNH TRONG ALBUM</h3>{photos.map((photo,i)=><button key={photo.id} className={selected===photo.id?'active':''} onClick={()=>{setSelected(photo.id);setSelectedCharacter(null);setSpread(Math.floor(i/perSpread))}}><img src={imageUrl(photo)} alt=""/><span>{String(i+1).padStart(2,'0')}{photo.caption?.trim()?` · ${photo.caption}`:''}</span></button>)}</div>}
        {notice&&<p className="layout-notice">{notice}</p>}
      </aside></section>
    </>}
  </main>
}
createRoot(document.getElementById('book-layout-root')).render(<App/>);
