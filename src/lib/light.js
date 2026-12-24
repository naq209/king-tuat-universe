import { starImage } from './sky.js';

/* Pictures of light, worked out pixel by pixel once and then only moved about.
   A plain gradient reads as a white stripe; real light has a hot core, a wide bloom,
   uneven strength along its length, and edges that are crisp on one side only. */
const random = i => { const n = Math.sin(i * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
const line = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return random(i) * (1 - u) + random(i + 1) * u; };
const plane = (x, y) => { const j = Math.floor(y), f = y - j, u = f * f * (3 - 2 * f); return line(x + j * 57.3) * (1 - u) + line(x + (j + 1) * 57.3) * u; };
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = (x, width) => Math.exp(-((x / width) ** 2));

// `light(x, y)` gives [strength, whiteness] for x and y from 0 to 1.
function paint(w, h, warm, light) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = canvas.getContext('2d'), image = ctx.createImageData(w, h);
  for (let j = 0, n = 0; j < h; j++) for (let i = 0; i < w; i++, n += 4) {
    const [strength, white] = light((i + .5) / w, (j + .5) / h), k = Math.min(1, white);
    image.data[n] = 255; image.data[n + 1] = warm[0] + (252 - warm[0]) * k; image.data[n + 2] = warm[1] + (244 - warm[1]) * k;
    // A little grain hides the steps between so few shades.
    image.data[n + 3] = strength <= .002 ? 0 : Math.max(0, Math.min(255, strength * 255 + Math.random() * 1.8 - .9));
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
const vignette = (x, y) => step(0, .16, x) * step(1, .84, x) * step(0, .05, y) * step(1, .95, y);

// A bright window mirrored in glass: two panes, sharp where they begin, melting away
// after, with the faint second image that thick glass gives.
const glass = () => paint(300, 300, [226, 178], (x, y) => {
  const u = x + (y - .5) * .42 - .5, along = .45 + .75 * plane(y * 3.1, 4) * step(1.05, .1, y);
  const pane = (at, wide) => step(at - .006, at + .012, u) * step(at + wide, at + wide * .25, u);
  const smear = .82 + .3 * plane(u * 42, y * 1.6);
  const s = (pane(-.13, .15) * .62 + pane(.035, .1) * .34 + pane(.17, .035) * .16) * smear * along + bell(u + .05, .16) * .13 + bell(u + .118, .012) * .3 * along;
  return [s * vignette(x, y), s * 1.5];
});
// The same light on polished metal: a burning line inside a broad golden bloom,
// combed by the fine grain of the brushing.
const metal = () => paint(300, 300, [214, 140], (x, y) => {
  const u = x + (y - .5) * .3 - .5, along = .55 + .6 * plane(y * 2.3, 9), comb = .78 + .44 * plane(x * 3, y * 120);
  const s = (bell(u, .018) * 1.1 + bell(u, .055) * .55 + bell(u - .1, .02) * .2) * along * comb + bell(u, .15) * .3;
  return [s * vignette(x, y), bell(u, .035) * 1.2];
});

// Shafts of sun from a point above the top left corner. Dust in the air makes each
// one uneven; they widen, soften and die away with distance.
const rays = seed => () => paint(420, 420, [206, 128], (x, y) => {
  const dx = x + .1, dy = y + .32, far = Math.hypot(dx, dy), turn = Math.atan2(dx, dy);
  const blur = 1 / (1 + far * .55), shaft = step(.42, .86, line(turn * 11 + seed) * .62 + line(turn * 27 * blur + seed * 3) * .3 + line(turn * 63 + seed * 7) * .1 * blur);
  const haze = .72 + .5 * plane(x * 4 + seed, y * 4), spread = bell(turn - .74, .5);
  const s = (shaft * .56 + .035) * haze * spread * Math.exp(-Math.max(0, far - .3) * 1.35);
  return [s * step(0, .13, x) * step(0, .15, y) * step(1, .72, x) * step(1, .68, y), .1 + .6 * Math.exp(-far * 2)];
});

// Sun through a paned window, falling slantwise on a wall, broken by a few leaves.
// The further from the sill, the softer the shadow.
const leaves = Array.from({ length: 34 }, (_, i) => [random(i + 1) * 1.1 - .05, random(i + 60) * .62, .035 + random(i + 120) * .045, random(i + 180) * 3.1]);
const pane = () => paint(460, 340, [255, 236], (x, y) => {
  const v = (y - .06) / .86, u = (x - .1 - v * .24) / .52, soft = .012 + .03 * v;
  if (v < -.05 || v > 1.05 || u < -.1 || u > 1.1) return [0, 0];
  const bars = (t, amount, thin) => { const c = t * amount, f = Math.abs(c - Math.round(c)) / amount; return c < .5 / amount || c > amount - .5 / amount ? 1 : step(thin, thin + soft, f); };
  let s = step(0, soft * 2, u) * step(1, 1 - soft * 2, u) * step(0, soft * 2, v) * step(1, 1 - soft * 2, v) * bars(u, 3, .012) * bars(v, 2, .014);
  for (const [lx, ly, size, angle] of leaves) {
    const a = u - lx, b = (v - ly) * .8; if (Math.abs(a) > .12 || Math.abs(b) > .12) continue;
    const p = a * Math.cos(angle) + b * Math.sin(angle), q = -a * Math.sin(angle) + b * Math.cos(angle);
    s *= .35 + .65 * step(.7, 1.45, Math.hypot(p / size, q / size / .38));
  }
  return [s * (.85 - .3 * v), .6];
});

let begun = false;
// Drawn one at a time while the page is idle, then handed to the stylesheet.
export function makeLight() {
  if (begun) return;
  begun = true;
  const root = document.documentElement, idle = window.requestIdleCallback || (f => setTimeout(f, 60));
  const work = Object.entries({ rays: rays(3), 'rays-two': rays(41), glass, metal, pane });
  const one = () => {
    const [name, draw] = work.shift();
    draw().toBlob(blob => { if (blob) root.style.setProperty(`--${name}`, `url(${URL.createObjectURL(blob)})`); if (work.length) idle(one, { timeout: 900 }); else { root.style.setProperty('--flare', starImage(1)); root.classList.add('has-light'); } });
  };
  idle(one, { timeout: 900 });
}
