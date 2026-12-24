// The night sky: where the stars go, and the drawing behind them.
export const SKY_SLUG = 'late-night-talks';
const MOST = 22; // more stars than this would be too close together to tap on a phone

const noise = seed => () => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 1831565813 | 0; const t = Math.imul(seed ^ (seed >>> 13), 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };

// The constellation is the mark, K and T, but nobody is told. Each stroke runs
// between two of these points, in a box one unit wide and one unit high.
const POINTS = { a: [0, 0], b: [.02, .52], c: [0, 1], d: [.41, .02], e: [.43, 1], f: [.6, .03], g: [.8, 0], h: [1, .04], i: [.79, 1] };
const STROKES = ['ab', 'bc', 'bd', 'be', 'fg', 'gh', 'gi'];

export function placeStars(photos) {
  const count = Math.min(MOST, photos.length), random = noise(11);
  const groups = Array.from({ length: count }, (_, i) => photos.slice(Math.round(i * photos.length / count), Math.round((i + 1) * photos.length / count)));
  // Corners first; further stars go wherever a stroke has the widest gap.
  const extra = STROKES.map(() => 0);
  const size = s => Math.hypot(POINTS[s[0]][0] - POINTS[s[1]][0], (POINTS[s[0]][1] - POINTS[s[1]][1]) * .8);
  for (let n = 9; n < count; n++) {
    const gaps = STROKES.map((s, i) => size(s) / (extra[i] + 1));
    extra[gaps.indexOf(Math.max(...gaps))] += 1;
  }
  const dots = new Map(), links = [];
  const add = (id, x, y) => { if (!dots.has(id)) dots.set(id, { id, x: x + (random() - .5) * .035, y: y + (random() - .5) * .035, photos: [] }); return id; };
  STROKES.forEach((s, i) => {
    const [from, to] = [POINTS[s[0]], POINTS[s[1]]];
    let last = add(s[0], ...from);
    for (let k = 1; k <= extra[i] + 1; k++) {
      const t = k / (extra[i] + 1);
      const here = k > extra[i] ? add(s[1], ...to) : add(`${s}${k}`, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t);
      links.push({ id: `${last}-${here}`, from: last, to: here }); last = here;
    }
  });
  // With few photos some corners hold none: faint stars that join in with the rest.
  const all = [...dots.values()];
  groups.forEach((group, i) => { all[count >= all.length ? i : Math.round((i + .5) * all.length / count - .5)].photos = group; });
  return { stars: all, links };
}

// Fits the constellation between the title and the rooftops.
export function starBox(w, h) {
  const top = Math.max(96, h * .15), room = h * .7 - top, width = Math.min(w * .78, room * 1.45), height = Math.min(room, width * 1.25);
  return { left: (w - width) / 2, top: top + (room - height) / 2, width, height };
}

export function drawSky(w, h, k, stars) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
  const ctx = canvas.getContext('2d'), random = noise(77), m = Math.max(w, h);
  ctx.scale(k, k);
  const night = ctx.createLinearGradient(0, 0, 0, h);
  [[0, '#03040a'], [.45, '#080b18'], [.68, '#15131f'], [.8, '#33251f'], [.88, '#5a3d22']].forEach(([at, c]) => night.addColorStop(at, c));
  ctx.fillStyle = night; ctx.fillRect(0, 0, w, h);
  // The Milky Way: many faint clouds along a slanting band. Added up as numbers on
  // a small grid and enlarged; as canvas gradients their grain shows as a mesh.
  const mist = document.createElement('canvas'), mw = mist.width = Math.ceil(w / 8), mh = mist.height = Math.ceil(h / 8);
  const sum = new Float32Array(mw * mh * 3);
  for (let i = 0; i < 90; i++) {
    const t = random() * 1.3 - .15, off = (random() + random() + random() - 1.5) * .2;
    const x = mw * t, y = mh * (.78 - t * .72 + off), r = m / 8 * (.04 + random() * .1);
    const tone = random() < .35 ? [160, 130, 95] : [95, 105, 150], a = .028 + random() * .035;
    for (let v = Math.max(0, Math.ceil(y - r)); v < Math.min(mh, y + r); v++) for (let u = Math.max(0, Math.ceil(x - r)); u < Math.min(mw, x + r); u++) {
      const near = 1 - Math.hypot(u - x, v - y) / r;
      if (near > 0) for (let c = 0; c < 3; c++) sum[(v * mw + u) * 3 + c] += tone[c] * a * near * near * (3 - 2 * near);
    }
  }
  const mc = mist.getContext('2d'), pixels = mc.createImageData(mw, mh);
  for (let i = 0; i < mw * mh; i++) pixels.data.set([sum[i * 3], sum[i * 3 + 1], sum[i * 3 + 2], 255], i * 4);
  mc.putImageData(pixels, 0, 0);
  ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(mist, 0, 0, w, h);
  const amount = Math.round(260 + w * h / 1500);
  for (let i = 0; i < amount; i++) {
    const band = random() < .45, t = random();
    const x = w * t, y = band ? h * (.78 - t * .72) + (random() + random() - 1) * h * .2 : random() * h * .84;
    ctx.globalAlpha = (.18 + random() * .6) * Math.min(1, Math.max(0, (h * .86 - y) / (h * .2)));
    ctx.fillStyle = random() < .4 ? '#f6dfb4' : '#e8ecff';
    ctx.beginPath(); ctx.arc(x, y, .35 + random() ** 4 * 1.25, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // On the page at home the stars are part of the picture.
  if (stars) {
    const box = starBox(w, h);
    stars.filter(s => s.photos.length).forEach(s => {
      const x = box.left + s.x * box.width, y = box.top + s.y * box.height, r = m * .014, glow = ctx.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, '#fff4d8'); glow.addColorStop(.2, '#f2dcaa'); glow.addColorStop(.28, '#e8c98455'); glow.addColorStop(1, '#e8c98400');
      ctx.fillStyle = glow; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
  }
  // A lantern on the roof, and whoever is still awake around it.
  const u = Math.min(h * .001, w * .0016), roof = h * .815, cx = w * .5;
  const warm = ctx.createRadialGradient(cx, roof, 0, cx, roof, 260 * u);
  warm.addColorStop(0, '#ffce7ab0'); warm.addColorStop(.18, '#f0a24a55'); warm.addColorStop(1, '#f0a24a00');
  ctx.fillStyle = warm; ctx.fillRect(cx - 260 * u, roof - 260 * u, 520 * u, 520 * u);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#0a0808';
  for (let x = -20; x < w + 40;) { // the town below
    const wide = (28 + random() * 60) * u * 1.3, tall = (6 + random() * 42) * u;
    ctx.fillRect(x, roof + 20 * u - tall, wide + 1, h);
    x += wide;
  }
  ctx.fillStyle = '#f5c97a';
  for (let i = 0; i < 26; i++) { ctx.globalAlpha = .25 + random() * .5; ctx.fillRect(random() * w, roof + (24 + random() * 60) * u, 2.6 * u, 3.4 * u); }
  ctx.globalAlpha = 1; ctx.fillStyle = '#020202';
  ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, roof + 74 * u); ctx.lineTo(cx - 250 * u, roof + 22 * u); ctx.lineTo(cx + 250 * u, roof + 22 * u); ctx.lineTo(w, roof + 74 * u); ctx.lineTo(w, h); ctx.fill();
  [[-150, 1, -.08], [-104, .92, .1], [-60, 1.06, .06], [58, 1, -.1], [103, 1.08, -.04], [151, .94, .08]].forEach(([dx, s, lean]) => {
    ctx.save(); ctx.translate(cx + dx * u, roof + 24 * u); ctx.rotate(lean); ctx.scale(u * s, u * s);
    ctx.beginPath(); ctx.moveTo(-23, 2); ctx.bezierCurveTo(-25, -14, -19, -37, -7, -40); ctx.lineTo(7, -40); ctx.bezierCurveTo(19, -37, 25, -14, 23, 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -52, 9.5, 11, 0, 0, 7); ctx.fill(); ctx.fillRect(-4, -44, 8, 7);
    ctx.restore();
  });
  ctx.fillStyle = '#120c05'; ctx.fillRect(cx - 9 * u, roof - 3 * u, 18 * u, 26 * u);
  ctx.fillStyle = '#ffe0a0'; ctx.fillRect(cx - 6 * u, roof + 1 * u, 12 * u, 17 * u);
  // On a wide screen the sides sink into black, to meet the scrollbar's empty strip.
  if (w > 900) [[0, 1], [w, -1]].forEach(([edge, way]) => {
    const side = ctx.createLinearGradient(edge, 0, edge + way * w * .09, 0);
    side.addColorStop(0, '#000'); side.addColorStop(1, '#0000'); ctx.fillStyle = side; ctx.fillRect(way > 0 ? 0 : w * .91, 0, w * .09, h);
  });
  return canvas;
}
