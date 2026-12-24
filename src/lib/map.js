// The travel map: its geometry, its roads and the engraved sheet it is drawn on.
// Places are stored in percent of the sheet, so the map can be drawn at any size.
export const MAP_SLUG = 'little-adventures';
export const MAP_W = 1600, MAP_H = 1000;
const START = { x: 9, y: 78 };

const hash = text => [...String(text)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const between = (value, low, high) => Math.max(low, Math.min(high, value));
const spots = [[24, 56], [40, 74], [38, 30], [58, 50], [74, 72], [70, 24], [87, 44], [18, 26], [55, 84], [88, 80], [54, 16], [30, 90]];

export function freeSpot(taken) {
  const room = ([x, y]) => Math.min(...taken.map(p => Math.hypot((p.x - x) * 1.6, p.y - y)));
  const [x, y] = spots.find(s => room(s) > 24) || [...spots].sort((a, b) => room(b) - room(a))[0];
  return { x, y };
}

// Turns the saved layout and the album's photos into the stops a visitor sees.
export function buildMap(config, photos, { editing = false } = {}) {
  const start = { ...START, ...(config?.start || {}) };
  const byId = new Map(photos.map(p => [p.id, p])), used = new Set();
  let stops = (Array.isArray(config?.places) ? config.places : []).map(place => {
    const list = (place.photos || []).filter(id => byId.has(id) && !used.has(id));
    list.forEach(id => used.add(id));
    return { ...place, x: between(Number(place.x) || 50, 3, 97), y: between(Number(place.y) || 50, 6, 95), photos: list.map(id => byId.get(id)) };
  });
  const known = new Map(stops.map(s => [s.id, s]));
  stops.forEach(s => {
    // A road must lead back to the start; anything else is joined to it.
    const seen = new Set([s.id]);
    let at = s.from;
    while (at && at !== 'start' && known.has(at) && !seen.has(at)) { seen.add(at); at = known.get(at).from; }
    if (at !== 'start') s.from = 'start';
  });
  if (editing) return { start, stops };
  const rest = photos.filter(p => !used.has(p.id));
  if (rest.length) {
    const spot = freeSpot([start, ...stops]);
    const near = [...stops].sort((a, b) => Math.hypot(a.x - spot.x, a.y - spot.y) - Math.hypot(b.x - spot.x, b.y - spot.y))[0];
    stops.push({ id: 'rest', name: 'Somewhere along the way | Đâu đó trên đường', ...spot, from: near?.id || 'start', photos: rest });
  }
  // An empty place at the end of a road leads nowhere, so it stays hidden.
  for (let before = -1; before !== stops.length;) {
    before = stops.length;
    stops = stops.filter(s => s.photos.length || stops.some(o => o.from === s.id));
  }
  return { start, stops };
}

const px = p => ({ x: p.x / 100 * MAP_W, y: p.y / 100 * MAP_H });
export function road(stop, map) {
  const a = px(stop.from === 'start' ? map.start : map.stops.find(s => s.id === stop.from) || map.start), b = px(stop);
  const dx = b.x - a.x, dy = b.y - a.y, h = hash(stop.id), bend = (h % 2 ? 1 : -1) * (.16 + (h >> 3) % 10 / 90);
  const c1 = { x: a.x + dx * .3 - dy * bend, y: a.y + dy * .3 + dx * bend }, c2 = { x: a.x + dx * .7 + dy * bend * .75, y: a.y + dy * .7 - dx * bend * .75 };
  const points = [];
  let length = 0;
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, u = 1 - t;
    const x = u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x;
    const y = u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y;
    if (i) length += Math.hypot(x - points[i - 1].x, y - points[i - 1].y);
    points.push({ x, y, at: length });
  }
  return { id: stop.id, points, length, d: `M${a.x} ${a.y}C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${b.x} ${b.y}` };
}
export function along(points, distance) {
  let i = 1;
  while (i < points.length - 1 && points[i].at < distance) i++;
  const a = points[i - 1], b = points[i], k = between((distance - a.at) / (b.at - a.at || 1), 0, 1);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, angle: Math.atan2(b.y - a.y, b.x - a.x) };
}
// The way between two stops, following the branches rather than cutting across.
export function journey(from, to, map, roads) {
  const up = id => { const out = []; while (id !== 'start') { out.push(id); id = map.stops.find(s => s.id === id).from; } return out; };
  const a = up(from), b = up(to), shared = new Set(a.filter(id => b.includes(id)));
  const legs = [...a.filter(id => !shared.has(id)).map(id => ({ id, back: true })), ...b.filter(id => !shared.has(id)).reverse().map(id => ({ id, back: false }))];
  const points = [];
  let total = 0;
  legs.forEach(leg => {
    const r = roads.get(leg.id);
    leg.begins = total; leg.length = r.length;
    (leg.back ? [...r.points].reverse() : r.points).forEach(p => points.push({ x: p.x, y: p.y, at: total + (leg.back ? r.length - p.at : p.at) }));
    total += r.length;
  });
  return { legs, points, length: total };
}

/* ---- The sheet ---- */
const hills = [[.2, .2, .17, 1], [.47, .5, .15, .8], [.36, .08, .12, .55], [.7, .3, .18, 1.05], [.9, .62, .13, .75], [.15, .66, .13, .6], [.64, .86, .16, .7], [.86, .1, .1, .5], [.04, .42, .1, .45], [.42, .95, .1, .45]];
const height = (x, y) => {
  let h = .16 * Math.sin(x * 9 + 1.3) * Math.cos(y * 8 - .6) + .07 * Math.sin(x * 21 + y * 13) + .04 * Math.cos(x * 37 - y * 29);
  for (const [cx, cy, r, tall] of hills) h += tall * Math.exp(-(((x - cx) * 1.6) ** 2 + (y - cy) ** 2) / (2 * r * r));
  return h - .95 * Math.exp(-(((x - .33) * 1.1) ** 2 + (y - .72) ** 2 * 1.5) / .016) - .5 * Math.exp(-((x - .33 - (y - .72) * .5) ** 2) / .0011) / (1 + Math.exp((.8 - y) * 26));
};
let lines = null;
function contours() {
  if (lines) return lines;
  const step = 10, cols = MAP_W / step, rows = MAP_H / step, grid = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) grid.push(height(i / cols, j / rows));
  const trace = level => {
    const path = new Path2D();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * (cols + 1) + i, a = grid[k] - level, b = grid[k + 1] - level, c = grid[k + cols + 2] - level, d = grid[k + cols + 1] - level;
      const cut = [];
      if (a * b < 0) cut.push([i + a / (a - b), j]);
      if (b * c < 0) cut.push([i + 1, j + b / (b - c)]);
      if (d * c < 0) cut.push([i + d / (d - c), j + 1]);
      if (a * d < 0) cut.push([i, j + a / (a - d)]);
      for (let n = 0; n + 1 < cut.length; n += 2) { path.moveTo(cut[n][0] * step, cut[n][1] * step); path.lineTo(cut[n + 1][0] * step, cut[n + 1][1] * step); }
    }
    return path;
  };
  lines = {
    land: Array.from({ length: 13 }, (_, i) => trace(.1 + i * .1)),
    shore: [-.08, -.12, -.17, -.23, -.3, -.38].map(trace),
  };
  return lines;
}
function star(ctx, r, inner, points, turn) {
  for (let i = 0; i < points; i++) {
    const a = turn + i / points * Math.PI * 2, b = Math.PI / points;
    [[-1, '#2a1f0c'], [1, '#e9d5ab']].forEach(([side, fill]) => {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a) * r, -Math.cos(a) * r); ctx.lineTo(Math.sin(a + side * b) * inner, -Math.cos(a + side * b) * inner); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
    });
  }
}
export function drawSheet(width) {
  const canvas = document.createElement('canvas'), k = width / MAP_W;
  canvas.width = Math.round(width); canvas.height = Math.round(MAP_H * k);
  const ctx = canvas.getContext('2d');
  ctx.scale(k, k);
  const ground = ctx.createLinearGradient(0, 0, MAP_W, MAP_H);
  ground.addColorStop(0, '#f4e6c8'); ground.addColorStop(.55, '#e8d3a7'); ground.addColorStop(1, '#dcc18d');
  ctx.fillStyle = ground; ctx.fillRect(0, 0, MAP_W, MAP_H);
  // Water, as a soft tone under the shore lines.
  const wash = document.createElement('canvas'); wash.width = 200; wash.height = 125;
  const wc = wash.getContext('2d'), data = wc.createImageData(200, 125);
  for (let j = 0; j < 125; j++) for (let i = 0; i < 200; i++) {
    const depth = between((-.06 - height(i / 199, j / 124)) * 9, 0, 1);
    data.data.set([142, 128, 98, depth * 78], (j * 200 + i) * 4);
  }
  wc.putImageData(data, 0, 0);
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(wash, 0, 0, MAP_W, MAP_H);
  ctx.strokeStyle = '#6b4d1a'; ctx.globalAlpha = .13; ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 200, 0); ctx.lineTo(i * 200, MAP_H); if (i < 5) { ctx.moveTo(0, i * 200); ctx.lineTo(MAP_W, i * 200); } ctx.stroke(); }
  const { land, shore } = contours();
  land.forEach((path, i) => { ctx.globalAlpha = i % 4 ? .3 : .52; ctx.lineWidth = i % 4 ? 1 : 1.7; ctx.stroke(path); });
  shore.forEach((path, i) => { ctx.globalAlpha = .75 - i * .11; ctx.lineWidth = i ? .9 : 2.2; ctx.stroke(path); });
  // Peaks, shaded on one side.
  ctx.globalAlpha = .62; ctx.strokeStyle = '#4a3512';
  [[320, 196], [752, 470], [1120, 296], [1440, 606], [1376, 104], [1024, 872]].forEach(([x, y], n) => [[-26, 6, .7], [24, 8, .62], [0, 0, 1]].forEach(([dx, dy, s], i) => {
    const t = (n % 2 ? 40 : 34) * s, X = x + dx, Y = y + dy + 16;
    ctx.beginPath(); ctx.moveTo(X - t * .72, Y); ctx.lineTo(X - 2, Y - t); ctx.lineTo(X + t * .74, Y);
    ctx.fillStyle = '#ead6ab'; ctx.fill(); ctx.lineWidth = 1.6; ctx.stroke(); ctx.lineWidth = .9;
    for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(X - 2 + t * .15 * k, Y - t + t * .2 * k); ctx.lineTo(X - 4 + t * .12 * k, Y - 1); ctx.stroke(); }
  }));
  // Compass rose.
  ctx.save(); ctx.translate(1462, 856); ctx.globalAlpha = .9; ctx.lineWidth = 1; ctx.strokeStyle = '#2a1f0c';
  [62, 56].forEach(r => { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); });
  star(ctx, 54, 13, 4, Math.PI / 4); star(ctx, 82, 15, 4, 0);
  ctx.fillStyle = '#2a1f0c'; ctx.font = 'bold 26px Georgia,serif'; ctx.textAlign = 'center'; ctx.fillText('N', 0, -92);
  ctx.restore();
  // Border with degree marks.
  ctx.globalAlpha = 1; ctx.strokeStyle = '#4a3512'; ctx.lineWidth = 2.5; ctx.strokeRect(22, 22, MAP_W - 44, MAP_H - 44);
  ctx.lineWidth = 1; ctx.strokeRect(36, 36, MAP_W - 72, MAP_H - 72);
  ctx.fillStyle = '#4a3512';
  for (let x = 36, n = 0; x < MAP_W - 36; x += 38.2, n++) if (n % 2) { ctx.fillRect(x, 26, 38.2, 6); ctx.fillRect(x, MAP_H - 32, 38.2, 6); }
  for (let y = 36, n = 0; y < MAP_H - 36; y += 38.7, n++) if (n % 2) { ctx.fillRect(26, y, 6, 38.7); ctx.fillRect(MAP_W - 32, y, 6, 38.7); }
  // Creases: folded in half, then in half again.
  const crease = (x0, y0, x1, y1, box) => {
    const fold = ctx.createLinearGradient(x0, y0, x1, y1);
    fold.addColorStop(0, '#5a401000'); fold.addColorStop(.49, '#5a401030'); fold.addColorStop(.51, '#fff6df6b'); fold.addColorStop(1, '#fff6df00');
    ctx.fillStyle = fold; ctx.fillRect(...box);
  };
  crease(MAP_W / 2 - 50, 0, MAP_W / 2 + 50, 0, [MAP_W / 2 - 50, 0, 100, MAP_H]);
  crease(0, MAP_H / 2 - 50, 0, MAP_H / 2 + 50, [0, MAP_H / 2 - 50, MAP_W, 100]);
  return canvas;
}

// Made-up places for the trial map. Names say so, because nobody has been there.
export function trialMap(photos) {
  const share = Array.from({ length: 6 }, () => []);
  photos.slice(0, 12).forEach((p, i) => share[i % 6].push(p.id));
  const at = [[25, 50, 'start'], [43, 70, 0], [40, 24, 0], [62, 52, 1], [70, 22, 2], [84, 62, 3]];
  return { places: at.map(([x, y, from], i) => ({ id: `t${i}`, x, y, from: from === 'start' ? from : `t${from}`, name: `Place ${i + 1} | Địa điểm ${i + 1}`, note: '', photos: share[i] })) };
}
