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
      links.push({ id: `${last}-${here}`, stroke: s, from: last, to: here }); last = here;
    }
  });
  // With few photos some corners hold none: faint stars that join in with the rest.
  const all = [...dots.values()];
  groups.forEach((group, i) => { all[count >= all.length ? i : Math.round((i + .5) * all.length / count - .5)].photos = group; });
  return { stars: all, links };
}

// Fits the constellation between the title and the rooftops.
export function starBox(w, h) {
  const top = Math.max(96, h * .15), room = h * (w < 760 ? .655 : .69) - top, width = Math.min(w * .78, room * 1.45), height = Math.min(room, width * 1.25);
  return { left: (w - width) / 2, top: top + (room - height) / 2, width, height };
}

// When each link of the finished constellation is drawn, in milliseconds: the K's
// stem, both its arms together, then the T. Also when the light reaches each star.
export function schedule(links, length, total = 5600) {
  const sum = s => links.filter(l => l.stroke === s).reduce((n, l) => n + length(l), 0);
  const [ab, bc, bd, be, fg, gh, gi] = STROKES.map(sum), arms = ab + bc + Math.max(bd, be), bar = arms + fg;
  const starts = { ab: 0, bc: ab, bd: ab + bc, be: ab + bc, fg: arms, gh: bar, gi: bar }, whole = bar + Math.max(gh, gi);
  const lines = new Map(), arrive = new Map();
  links.forEach(l => {
    const from = starts[l.stroke], size = length(l), k = total / whole;
    lines.set(l.id, { delay: from * k, time: size * k });
    if (!arrive.has(l.from)) arrive.set(l.from, from * k);
    if (!arrive.has(l.to)) arrive.set(l.to, (from + size) * k);
    starts[l.stroke] += size;
  });
  return { lines, arrive, total };
}

const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

// Smooth random values, summed over several sizes, for mist and dust.
const table = (() => { const random = noise(5); return Float32Array.from({ length: 65536 }, random); })();
const cell = (x, y) => table[(x & 255) << 8 | y & 255];
function value(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (cell(i, j) * (1 - u) + cell(i + 1, j) * u) * (1 - v) + (cell(i, j + 1) * (1 - u) + cell(i + 1, j + 1) * u) * v;
}
const cloud = (x, y) => value(x, y) * .5 + value(x * 2.1 + 9, y * 2.1) * .26 + value(x * 4.3, y * 4.3 + 17) * .14 + value(x * 8.7 + 31, y * 8.7) * .1;

// How bright the Milky Way is at a point, 0 to about 1, and how warm.
function milky(x, y, w, h) {
  const unit = Math.sqrt(w * h), dx = w, dy = -h * .74, long = Math.hypot(dx, dy);
  const across = (x * dy - (y - h * .82) * dx) / long / unit, down = (x * dx + (y - h * .82) * dy) / long / unit;
  const px = x / unit * 5, py = y / unit * 5, bend = across + (cloud(px * .6, py * .6) - .5) * .13;
  const body = Math.exp(-((bend / .15) ** 2)) * (.3 + 1.15 * cloud(px, py));
  // Dark lanes of dust run along the middle.
  const lane = Math.exp(-(((bend + .012) / .042) ** 2)) * Math.max(0, cloud(px * 1.7 + 40, py * 1.7) * 2.7 - .85);
  const core = Math.exp(-(((down - .42) / .4) ** 2));
  return [Math.max(0, body * (.6 + .6 * core) * (1 - Math.min(.86, lane))), core * Math.exp(-((bend / .1) ** 2))];
}

const NIGHT = [[0, 3, 5, 14], [.3, 6, 10, 26], [.55, 13, 17, 40], [.7, 29, 26, 48], [.79, 62, 42, 50], [.86, 104, 68, 48]];
function backdrop(w, h, k) {
  const canvas = canvasOf(w * k, h * k), ctx = canvas.getContext('2d'), random = noise(77);
  const mist = canvasOf(w / 4, h / 4), mc = mist.getContext('2d'), image = mc.createImageData(mist.width, mist.height), glow = new Float32Array(mist.width * mist.height);
  for (let j = 0, n = 0; j < mist.height; j++) {
    const t = Math.min(.86, j / mist.height), at = Math.max(1, NIGHT.findIndex(s => s[0] >= t)), a = NIGHT[at - 1], b = NIGHT[at], f = (t - a[0]) / (b[0] - a[0]);
    const fade = Math.max(0, Math.min(1, (.84 - t) / .34));
    for (let i = 0; i < mist.width; i++, n++) {
      const [bright, warm] = milky(i * 4, j * 4, w, h), m = bright * fade, grain = random() * 1.6 - .8;
      glow[n] = m;
      image.data[n * 4] = a[1] + (b[1] - a[1]) * f + m * (72 + 86 * warm) + grain;
      image.data[n * 4 + 1] = a[2] + (b[2] - a[2]) * f + m * (80 + 48 * warm) + grain;
      image.data[n * 4 + 2] = a[3] + (b[3] - a[3]) * f + m * (118 + 2 * warm) + grain;
      image.data[n * 4 + 3] = 255;
    }
  }
  mc.putImageData(image, 0, 0);
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(mist, 0, 0, canvas.width, canvas.height);
  ctx.scale(k, k);
  // Thousands of stars, thickest inside the Milky Way, most of them barely there.
  const tints = ['#ffffff', '#dfe8ff', '#c3d3ff', '#fff1d6', '#ffd9a6'];
  for (let i = 0, amount = Math.round(500 + w * h / 330); i < amount; i++) {
    const x = random() * w, y = random() * h * .86, thick = glow[Math.floor(y / 4) * mist.width + Math.floor(x / 4)] || 0;
    if (random() > .26 + thick * 1.5) continue;
    const big = random() ** 7;
    ctx.globalAlpha = Math.min(1, (.2 + random() * .5 + big)) * Math.min(1, (h * .87 - y) / (h * .22));
    ctx.fillStyle = tints[Math.floor(random() * 5)];
    ctx.beginPath(); ctx.arc(x, y, .32 + random() * .3 + big * 1.1, 0, 7); ctx.fill();
  }
  return canvas;
}

// The nearer stars, on their own layer so that they drift apart from the rest.
function nearStars(w, h, k) {
  const canvas = canvasOf(w * k, h * k), ctx = canvas.getContext('2d'), random = noise(23);
  ctx.scale(k, k);
  for (let i = 0, amount = Math.round(12 + w * h / 38000); i < amount; i++) {
    const x = random() * w, y = random() ** 1.2 * h * .72, r = 3 + random() ** 3 * 6;
    ctx.globalAlpha = .45 + random() * .5;
    ctx.drawImage(starSprite(Math.floor(random() * 3)), x - r, y - r, r * 2, r * 2);
  }
  return canvas;
}

// One star as a lens would see it: a hot centre, a soft halo and fine rays that
// thin out to nothing. In white, gold and blue.
const sprites = [];
export function starSprite(tint) {
  if (sprites[tint]) return sprites[tint];
  const S = 192, canvas = canvasOf(S, S), ctx = canvas.getContext('2d'), image = ctx.createImageData(S, S);
  const [r0, g0, b0] = [[255, 232, 196], [255, 208, 138], [178, 204, 255]][tint];
  for (let j = 0, n = 0; j < S; j++) for (let i = 0; i < S; i++, n += 4) {
    const x = Math.abs(i - S / 2 + .5) / (S / 2), y = Math.abs(j - S / 2 + .5) / (S / 2), r = Math.hypot(x, y), edge = Math.max(0, 1 - r) ** 2;
    const ray = (a, b, reach, thin) => Math.exp(-b / (thin * (1 - Math.min(.92, a / reach)))) * Math.max(0, 1 - a / reach) ** 2;
    const d = Math.SQRT1_2, slant = ray((x + y) * d, Math.abs(x - y) * d, .42, .011);
    const light = Math.exp(-((r / .05) ** 2)) * 1.5 + (.02 / (r * r + .02)) * .34 * edge + ray(y, x, .98, .014) * .95 + ray(x, y, .8, .013) * .85 + slant * .5;
    const white = Math.min(1, light * light * .9);
    image.data.set([r0 + (255 - r0) * white, g0 + (255 - g0) * white, b0 + (255 - b0) * white, Math.min(1, light) * 255], n);
  }
  ctx.putImageData(image, 0, 0);
  return (sprites[tint] = canvas);
}
const urls = [];
export const starImage = tint => (urls[tint] ||= `url(${starSprite(tint).toDataURL()})`);

// A thread of stardust between two stars: an uneven bright vein, a breath of glow,
// and grains scattered around it, thinner towards both ends.
export function drawDust(canvas, length, seed) {
  const H = 44, k = Math.min(2, window.devicePixelRatio || 1), ctx = canvas.getContext('2d'), random = noise(seed * 97 + 13);
  canvas.width = Math.ceil(length * k); canvas.height = H * k;
  ctx.scale(k, k); ctx.globalCompositeOperation = 'lighter';
  const p1 = random() * 6, p2 = random() * 6, wave = x => Math.sin(x / 38 + p1) * 1.5 + Math.sin(x / 13 + p2) * .6;
  const ends = x => Math.min(1, x / 26, (length - x) / 26), beat = x => value(x / 22 + seed * 7, seed);
  for (let x = 3; x < length - 3; x += 5) {
    const y = H / 2 + wave(x), r = 8 + beat(x) * 11, soft = ctx.createRadialGradient(x, y, 0, x, y, r);
    soft.addColorStop(0, `rgba(240,196,120,${.12 * ends(x) * (.4 + beat(x))})`); soft.addColorStop(1, 'rgba(240,196,120,0)');
    ctx.fillStyle = soft; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.lineCap = 'round'; ctx.strokeStyle = '#ffe9bf';
  for (let x = 6; x < length - 6; x += 2) {
    ctx.globalAlpha = Math.max(0, ends(x)) * (.12 + .8 * beat(x + 300) ** 1.6); ctx.lineWidth = .5 + 1.1 * beat(x) * ends(x);
    ctx.beginPath(); ctx.moveTo(x, H / 2 + wave(x)); ctx.lineTo(x + 2, H / 2 + wave(x + 2)); ctx.stroke();
  }
  for (let i = 0; i < length * 1.5; i++) {
    const x = random() * length, spread = (random() + random() + random() + random() - 2) * 9 * (.35 + ends(x)), big = random() ** 9;
    ctx.globalAlpha = (.2 + random() * .75) * (1 - Math.min(.75, Math.abs(spread) / 18)); ctx.fillStyle = ['#fff6df', '#ffdf9f', '#f4c777', '#dce6ff'][Math.floor(random() * 4)];
    ctx.beginPath(); ctx.arc(x, H / 2 + wave(x) + spread, .3 + random() * .45 + big * 1.2, 0, 7); ctx.fill();
  }
}

/* ---- The rooftop ---- */
// Everyone is drawn as rounded limbs around the lantern at 0,0, about 80 high.
const limb = (ctx, width, ...points) => {
  ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(...points[0]);
  if (width === 9 && points.length === 3) { // a leg: straight bones, so the knee reads as a knee
    const [a, b, c] = points, knee = i => (a[i] + c[i]) * .17 + b[i] * .66;
    ctx.lineTo(knee(0), knee(1)); ctx.lineTo(...c);
  } else if (points.length === 3) ctx.quadraticCurveTo(...points[1], ...points[2]); else points.slice(1).forEach(p => ctx.lineTo(...p));
  ctx.stroke();
};
const head = (ctx, x, y, tilt, hair) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  ctx.beginPath(); ctx.ellipse(0, 0, 7.6, 9.2, 0, 0, 7); ctx.fill();
  if (hair === 'long') { ctx.beginPath(); ctx.moveTo(-8.6, -3); ctx.bezierCurveTo(-9, -13, 9, -13, 8.6, -3); ctx.bezierCurveTo(10, 8, 9, 17, 6, 20); ctx.lineTo(-7, 20); ctx.bezierCurveTo(-10, 15, -10, 6, -8.6, -3); ctx.fill(); }
  if (hair === 'messy') { ctx.beginPath(); ctx.moveTo(-9, 0); [[-10, -5, -8, -9], [-7, -12.5, -3, -11.5], [0, -14, 3, -12], [8, -12.5, 8.5, -8], [10.5, -5, 8.5, 1]].forEach(p => ctx.quadraticCurveTo(...p)); ctx.fill(); }
  if (hair === 'cap') { ctx.beginPath(); ctx.ellipse(0, -4, 8.8, 7, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(3, -5.5, 12, 2.6); }
  if (hair === 'bun') { ctx.beginPath(); ctx.arc(-3, -11, 4.6, 0, 7); ctx.fill(); }
  ctx.restore();
};
const PEOPLE = [
  c => { // leaning back on both hands, looking straight up
    limb(c, 13, [-176, -5], [-186, -24], [-190, -38]); limb(c, 6, [-188, -40], [-204, -22], [-207, -1]); limb(c, 6, [-186, -40], [-197, -20], [-198, -1]);
    limb(c, 9, [-176, -5], [-156, -30], [-146, -3]); limb(c, 9, [-176, -5], [-150, -22], [-134, -2]); limb(c, 5.5, [-190, -42], [-192, -48]); head(c, -194, -55, -.55, 'messy');
  },
  c => { // hugging their knees
    limb(c, 14, [-104, -7], [-114, -24], [-104, -37]); limb(c, 9, [-104, -6], [-90, -40], [-84, -3]); limb(c, 5.5, [-105, -35], [-92, -20], [-82, -21]);
    limb(c, 5.5, [-103, -38], [-101, -46]); head(c, -100, -53, -.2, 'long');
  },
  c => { // playing the guitar
    limb(c, 15, [-52, -7], [-57, -25], [-52, -40]); limb(c, 9, [-52, -6], [-34, -18], [-22, -4]); limb(c, 9, [-52, -6], [-66, -12], [-36, -3]);
    c.beginPath(); c.ellipse(-46, -20, 11, 9, -.4, 0, 7); c.ellipse(-56, -15, 9, 8, -.4, 0, 7); c.fill(); limb(c, 3.2, [-42, -22], [-13, -38]); limb(c, 5, [-14, -37.5], [-9, -40]);
    limb(c, 5.5, [-49, -38], [-34, -32], [-25, -31]); limb(c, 5.5, [-56, -38], [-68, -24], [-50, -19]); limb(c, 5.5, [-52, -42], [-51, -48]); head(c, -49, -55, .16, 'cap');
  },
  c => { // pointing out a star
    limb(c, 14, [54, -7], [60, -25], [56, -39]); limb(c, 9, [54, -6], [38, -30], [32, -3]); limb(c, 9, [54, -6], [44, -20], [30, -2]);
    limb(c, 5.5, [54, -39], [47, -56], [36, -74]); limb(c, 2.4, [36, -74], [33.5, -79]); limb(c, 5.5, [59, -38], [70, -22], [72, -1]); limb(c, 5.5, [56, -41], [57, -48]); head(c, 59, -55, .28, 'messy');
  },
  c => { // two of them, one resting on the other's shoulder
    limb(c, 15, [106, -7], [110, -25], [107, -40]); limb(c, 9, [106, -6], [92, -28], [84, -3]); limb(c, 5.5, [106, -42], [106, -48]); head(c, 106, -56, -.06, '');
    limb(c, 13, [130, -7], [132, -22], [124, -35]); limb(c, 9, [130, -6], [118, -24], [108, -3]); limb(c, 5.5, [126, -34], [114, -22], [98, -20]); limb(c, 5, [123, -36], [120, -42]); head(c, 118, -47, -.5, 'bun');
  },
  c => { // flat on their back
    limb(c, 12, [168, -7], [186, -8], [198, -8]); limb(c, 8.5, [168, -6], [154, -30], [146, -3]); limb(c, 8, [168, -5], [152, -6], [136, -4]);
    limb(c, 5, [196, -9], [204, -18], [213, -8]); head(c, 208, -10, 1.45, 'messy');
  },
];
function rooftop(w, h, k) {
  const canvas = canvasOf(w * k, h * k), ctx = canvas.getContext('2d'), random = noise(41);
  ctx.scale(k, k);
  const u = Math.min(h * .00108, w * .00205), roof = h * (w < 760 ? .79 : .825), cx = w * .5;
  // Hills fading into the haze, then the town.
  [['#3b2c3a', .775, .035, 1.7], ['#241c28', .797, .026, 3.1]].forEach(([tone, at, tall, wide], n) => {
    ctx.fillStyle = tone; ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w + 6; x += 6) ctx.lineTo(x, h * at - (cloud(x / Math.max(w, 700) * wide * 2.4 + n * 20, n * 5) - .5) * h * tall * 3);
    ctx.lineTo(w, h); ctx.fill();
  });
  const haze = ctx.createLinearGradient(0, h * .74, 0, h * .86);
  haze.addColorStop(0, '#b0744000'); haze.addColorStop(1, '#b0744059'); ctx.fillStyle = haze; ctx.fillRect(0, h * .74, w, h * .12);
  [['#17121a', 16, 46], ['#0c0a0e', -2, 40]].forEach(([tone, up, tallest], row) => {
    for (let x = -20; x < w + 40;) {
      const wide = (20 + random() * 46) * u * 1.2, tall = (8 + random() ** 2 * tallest) * u, top = roof + (24 - up) * u - tall;
      ctx.fillStyle = tone; ctx.fillRect(x, top, wide + 1, h);
      if (random() < .3) ctx.fillRect(x + wide * .3, top - 7 * u, 1.4 * u, 8 * u); // aerial
      if (random() < .22) { ctx.fillRect(x + wide * .5, top - 7 * u, 9 * u, 5 * u); ctx.fillRect(x + wide * .5 + u, top - 3 * u, u, 4 * u); ctx.fillRect(x + wide * .5 + 7 * u, top - 3 * u, u, 4 * u); } // water tank
      for (let b = 0; b < 5; b++) if (random() < (row ? .5 : .7)) {
        ctx.globalAlpha = .25 + random() * .65; ctx.fillStyle = random() < .8 ? '#ffcf82' : '#cfe0ff';
        ctx.fillRect(x + (.12 + random() * .7) * wide, top + (4 + random() * 34) * u, 1.9 * u, 2.6 * u); ctx.globalAlpha = 1;
      }
      x += wide;
    }
  });
  // Lantern light, thrown upwards and along the roof.
  const shine = (x, y, r, tone, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${tone},${a})`); g.addColorStop(.35, `rgba(${tone},${a * .32})`); g.addColorStop(1, `rgba(${tone},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  shine(cx, roof - 6 * u, 250 * u, '255,176,86', .62);
  // Our roof, with a low wall and tiles catching the light.
  const deck = ctx.createLinearGradient(0, roof, 0, h);
  deck.addColorStop(0, '#120c0b'); deck.addColorStop(.4, '#070506'); deck.addColorStop(1, '#020203');
  ctx.fillStyle = deck; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, roof + 78 * u); ctx.lineTo(cx - 262 * u, roof + 24 * u); ctx.lineTo(cx + 262 * u, roof + 24 * u); ctx.lineTo(w, roof + 78 * u); ctx.lineTo(w, h); ctx.fill();
  const lit = ctx.createLinearGradient(cx - 230 * u, 0, cx + 230 * u, 0);
  lit.addColorStop(0, '#e39a4a00'); lit.addColorStop(.5, '#ffbd6bcc'); lit.addColorStop(1, '#e39a4a00');
  ctx.strokeStyle = lit;
  for (let i = 0; i < 6; i++) { ctx.globalAlpha = [1, .3, .2, .13, .08, .04][i]; ctx.lineWidth = i ? .8 * u : 1.3 * u; const y = roof + (24 + i * (7 + i)) * u; ctx.beginPath(); ctx.moveTo(cx - 262 * u, y); ctx.lineTo(cx + 262 * u, y); ctx.stroke(); }
  ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(cx, roof + 25 * u); ctx.scale(u, u); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  PEOPLE.forEach(draw => {
    // First in lantern light, then in shadow a hair further out: a warm rim remains.
    const side = PEOPLE.indexOf(draw) < 3 ? 1 : -1;
    ctx.save(); ctx.translate(side * 1.5, -.7); ctx.fillStyle = ctx.strokeStyle = '#d58f47'; draw(ctx); ctx.restore();
    ctx.fillStyle = ctx.strokeStyle = '#0b0708'; draw(ctx);
  });
  // The lantern, two mugs and something to eat.
  ctx.fillStyle = '#1b1008'; ctx.fillRect(-7, -23, 14, 3); ctx.fillRect(-7, -2, 14, 3); ctx.strokeStyle = '#1b1008'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, -23, 6, Math.PI, 0); ctx.stroke();
  const flame = ctx.createLinearGradient(0, -21, 0, -1); flame.addColorStop(0, '#ffc265'); flame.addColorStop(.6, '#fff3cf'); flame.addColorStop(1, '#ffb450');
  ctx.fillStyle = flame; ctx.fillRect(-5.5, -20, 11, 18); ctx.fillStyle = '#1b1008'; ctx.fillRect(-.6, -20, 1.2, 18);
  ctx.fillStyle = '#6b4322'; ctx.fillRect(14, -7, 6, 7); ctx.fillRect(-20, -6, 6, 6); ctx.fillStyle = '#d58f47'; ctx.fillRect(14, -7, 1.4, 7); ctx.fillRect(-15.4, -6, 1.4, 6);
  ctx.restore();
  // On a wide screen the sides sink into black, to meet the scrollbar's empty strip.
  if (w > 900) [0, 1].forEach(right => {
    const side = ctx.createLinearGradient(right ? w : 0, 0, right ? w * .93 : w * .07, 0);
    side.addColorStop(0, '#000'); side.addColorStop(.4, '#0007'); side.addColorStop(1, '#0000'); ctx.fillStyle = side; ctx.fillRect(right * w * .93, 0, w * .07, h);
  });
  ctx.globalCompositeOperation = 'lighter'; shine(cx, roof + 14 * u, 62 * u, '255,190,110', .5);
  return canvas;
}

// Drawn once per screen size and shared by the window on the page and the viewer.
let kept = null;
export function skyLayers(w, h) {
  const k = Math.min(w < 760 ? 2 : 3, window.devicePixelRatio || 1, 2400 / Math.max(w, h)), key = `${w}x${h}x${k}`;
  if (kept?.key !== key) kept = { key, k, far: backdrop(w, h, k), near: nearStars(w, h, k), front: rooftop(w, h, k) };
  return kept;
}
