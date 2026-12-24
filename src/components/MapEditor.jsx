import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Footprints, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { pair } from '../content.js';
import { useDialog } from '../lib/hooks.js';
import { fallbackToOriginal, sizedUrl } from '../lib/images.js';
import { MAP_H, MAP_W, buildMap, freeSpot, road } from '../lib/map.js';
import AdventureMap from './AdventureMap.jsx';
import { MapSheet, useRoads } from './MapSheet.jsx';

/* Where admins lay out the travel map: drag the places, choose which road leads
   to each one, and pin photos to them. Nothing is public until it is saved. */
export default function MapEditor({ album, photos, config, busy, run, saveMap, addPhotos, onClose }) {
  const root = useRef(null), stage = useRef(null), drag = useRef(null);
  const [draft, setDraft] = useState(() => { const m = buildMap(config, photos, { editing: true }); return { start: m.start, places: m.stops.map(s => ({ ...s, photos: s.photos.map(p => p.id) })) }; });
  const [stored, setStored] = useState(() => JSON.stringify(draft));
  const [chosen, setChosen] = useState(null), [width, setWidth] = useState(0), [trying, setTrying] = useState(false), [progress, setProgress] = useState('');
  useDialog(root);
  const map = useMemo(() => buildMap(draft, photos, { editing: true }), [draft, photos]);
  const roads = useRoads(map, road);
  const latest = useRef(draft); latest.current = draft; // edits made while photos upload are kept
  const place = draft.places.find(p => p.id === chosen), dirty = JSON.stringify(draft) !== stored;
  const owner = useMemo(() => new Map(draft.places.flatMap(p => p.photos.map(id => [id, p]))), [draft]);
  const label = p => pair(p.name).vi || pair(p.name).en || `Địa điểm ${draft.places.indexOf(p) + 1}`;
  const loose = photos.filter(p => !owner.has(p.id)).length;

  useLayoutEffect(() => {
    const measure = () => setWidth(Math.max(560, Math.floor(stage.current.clientWidth)));
    measure();
    const observer = new ResizeObserver(measure); observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = e => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const edit = (id, patch) => setDraft(d => ({ ...d, places: d.places.map(p => (p.id === id ? { ...p, ...patch } : p)) }));
  const add = () => {
    const id = crypto.randomUUID().slice(0, 8), from = chosen || draft.places.at(-1)?.id || 'start';
    setDraft(d => ({ ...d, places: [...d.places, { id, name: '', note: '', from, photos: [], ...freeSpot([d.start, ...d.places]) }] }));
    setChosen(id);
  };
  const remove = () => {
    if (!confirm(`Bỏ địa điểm "${label(place)}"? Ảnh vẫn còn trong album.`)) return;
    setDraft(d => ({ ...d, places: d.places.filter(p => p.id !== place.id).map(p => (p.from === place.id ? { ...p, from: place.from } : p)) }));
    setChosen(null);
  };
  const toggle = photo => setDraft(d => ({ ...d, places: d.places.map(p => {
    const without = p.photos.filter(id => id !== photo.id);
    return p.id === chosen && !p.photos.includes(photo.id) ? { ...p, photos: [...without, photo.id] } : { ...p, photos: without };
  }) }));
  // A place cannot be reached from somewhere further along its own road.
  const beyond = id => { const out = new Set([id]); for (let n = -1; n !== out.size;) { n = out.size; draft.places.forEach(p => out.has(p.from) && out.add(p.id)); } return out; };
  const save = (next = draft) => run(async () => { await saveMap(next); setStored(JSON.stringify(next)); }, 'Đã lưu bản đồ.');
  const upload = e => {
    const files = [...e.target.files]; e.target.value = '';
    if (!files.length) return;
    const id = place.id;
    run(async () => {
      const { ids, problems } = await addPhotos(files, (n, all) => setProgress(`Đang tải ${n}/${all}`));
      setProgress('');
      const now = latest.current, next = { ...now, places: now.places.map(p => (p.id === id ? { ...p, photos: [...p.photos, ...ids] } : p)) };
      setDraft(next);
      if (ids.length) { await saveMap(next); setStored(JSON.stringify(next)); }
      return problems.length ? `Đã thêm ${ids.length} ảnh. Lỗi: ${problems.join('; ')}` : `Đã thêm ${ids.length} ảnh và lưu bản đồ.`;
    });
  };
  const leave = () => { if (!dirty || confirm('Bản đồ có thay đổi chưa lưu. Bỏ các thay đổi đó?')) onClose(); };

  const grab = id => ({
    onPointerDown: e => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); const box = stage.current.querySelector('.map-world').getBoundingClientRect(), at = id === 'start' ? draft.start : draft.places.find(p => p.id === id); drag.current = { id, x: e.clientX, y: e.clientY, moved: false, dx: box.left + at.x / 100 * box.width - e.clientX, dy: box.top + at.y / 100 * box.height - e.clientY }; if (id !== 'start') setChosen(id); },
    onPointerMove: e => {
      const d = drag.current;
      if (!d || d.id !== id || (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4)) return;
      d.moved = true;
      const box = stage.current.querySelector('.map-world').getBoundingClientRect();
      const at = { x: Math.round(Math.max(4, Math.min(96, (e.clientX + d.dx - box.left) / box.width * 100)) * 10) / 10, y: Math.round(Math.max(9, Math.min(91, (e.clientY + d.dy - box.top) / box.height * 100)) * 10) / 10 };
      if (id === 'start') setDraft(v => ({ ...v, start: at })); else edit(id, at);
    },
    onPointerUp: () => { drag.current = null; }, onPointerCancel: () => { drag.current = null; },
  });
  const nudge = (id, spot) => e => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!by) return;
    e.preventDefault();
    const at = { x: Math.max(4, Math.min(96, spot.x + by[0])), y: Math.max(9, Math.min(91, spot.y + by[1])) };
    if (id === 'start') setDraft(v => ({ ...v, start: at })); else edit(id, at);
  };
  const h = width / MAP_W * MAP_H;

  return (
    <div className="map-editor" ref={root} role="dialog" aria-modal="true" aria-label="Sắp xếp bản đồ" tabIndex={-1} onKeyDown={e => { if (e.key === 'Escape' && !trying) leave(); }}>
      <header>
        <h2>{pair(album.title).en}</h2>
        <div className="admin-actions">
          <button className="button" disabled={!photos.length} onClick={() => setTrying(true)}><Footprints size={16} /> Đi thử</button>
          <button className="button button-gold" disabled={busy || !dirty} onClick={() => save()}><Save size={16} /> {dirty ? 'Lưu bản đồ' : 'Đã lưu'}</button>
          <button className="icon-button" onClick={leave} aria-label="Đóng"><X size={20} /></button>
        </div>
      </header>
      <div className="map-editor-stage" ref={stage}>
        {width > 0 && (
          <div className="map-world" style={{ width, height: h }}>
            <MapSheet width={width} />
            <div className="map-ink on">
              <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} aria-hidden="true">{roads.map(r => <path key={r.id} d={r.d} />)}</svg>
              {map.stops.map(s => {
                const p = draft.places.find(x => x.id === s.id);
                return (
                  <button key={s.id} className={`pin seen ${chosen === s.id ? 'chosen' : ''}`} style={{ left: s.x / 100 * width, top: s.y / 100 * h }} aria-label={`${label(p)}, ${p.photos.length} ảnh`} onClick={() => setChosen(s.id)} onKeyDown={nudge(s.id, s)} {...grab(s.id)}>
                    <span className="pin-head"><b>{p.photos.length}</b></span><span className="pin-name">{label(p)}</span>
                  </button>
                );
              })}
              <button className="pin start" style={{ left: draft.start.x / 100 * width, top: draft.start.y / 100 * h }} aria-label="Điểm xuất phát" onKeyDown={nudge('start', draft.start)} {...grab('start')}><span className="start-dot" /><span className="pin-name">Xuất phát</span></button>
            </div>
          </div>
        )}
      </div>
      <aside>
        <button className="button" onClick={add}><Plus size={16} /> Thêm địa điểm</button>
        {place ? (
          <div className="admin-form">
            <label>Tên địa điểm<input value={place.name} placeholder="Hoi An | Hội An" onChange={e => edit(place.id, { name: e.target.value })} /></label>
            <label>Vài dòng về chuyến đi<textarea rows={2} value={place.note || ''} onChange={e => edit(place.id, { note: e.target.value })} /></label>
            <label>Đường đi tới đây bắt đầu từ
              <select value={place.from} onChange={e => edit(place.id, { from: e.target.value })}>
                <option value="start">Điểm xuất phát</option>
                {draft.places.filter(p => !beyond(place.id).has(p.id)).map(p => <option key={p.id} value={p.id}>{label(p)}</option>)}
              </select>
            </label>
            <label className={`button button-gold ${busy ? 'is-off' : ''}`}><Upload size={16} /> {progress || 'Thêm ảnh vào đây'}<input type="file" accept="image/*" multiple disabled={busy} onChange={upload} /></label>
            {photos.length > 0 && <p>Hoặc chọn ảnh đã có trong album. Ảnh mờ là đang ở địa điểm khác.</p>}
            <div className="map-photos">
              {photos.map((photo, i) => {
                const at = owner.get(photo.id);
                return (
                  <button key={photo.id} aria-pressed={at?.id === place.id} className={at && at.id !== place.id ? 'elsewhere' : ''} title={at ? label(at) : 'Chưa gắn địa điểm'} aria-label={`Ảnh ${i + 1}, ${at ? label(at) : 'chưa gắn địa điểm'}`} onClick={() => toggle(photo)}>
                    <img src={sizedUrl(photo.storage_path, 320)} alt="" loading="lazy" onError={fallbackToOriginal(photo.storage_path)} />
                  </button>
                );
              })}
            </div>
            <button className="text-button" onClick={remove}><Trash2 size={15} /> Bỏ địa điểm này</button>
          </div>
        ) : (
          <div className="admin-form">
            <p>Kéo các điểm tới chỗ bạn muốn. Bấm vào một điểm để đặt tên, chọn đường đi và gắn ảnh. Nhiều điểm cùng xuất phát từ một chỗ thì đường sẽ chia nhánh.</p>
            {loose > 0 && draft.places.length > 0 && <p>Còn {loose} ảnh chưa gắn địa điểm. Khách sẽ thấy chúng ở điểm "Đâu đó trên đường".</p>}
          </div>
        )}
      </aside>
      {trying && <AdventureMap album={album} photos={photos} config={draft} trial="editor" onClose={() => setTrying(false)} />}
    </div>
  );
}
