import { reducedMotion } from './hooks.js';
import { cutLens } from './lens.js';

/* Liquid glass buttons. Each one is a small body on springs, tuned like the ones
   on a phone: a press squeezes it and lets it pull toward the finger, release
   throws it back past its size so it wobbles before it settles, and scrolling
   leaves it trailing behind the page for a moment, stretched, before it catches
   up. Neighbours are tuned a little apart so they never wobble in step.

   Their light is their own, apart from the light that sweeps the photos: a lamp
   above each button. Where it strikes (--lx, --ly) follows the pointer, or slides
   across the glass as the button moves; how hard (--glow) rises on hover, flashes
   on a press and flickers while the button is in motion. The stylesheet draws it.
   Only translate, scale and three custom properties are written. */

const GLASS = '.button,.icon-button';
const spring = (response, damping) => { const w = 2 * Math.PI / response; return [w * w, 2 * damping * w]; };
const MOVE = spring(.42, .5), SIZE = spring(.34, .38);
const bodies = new Map();
let raf = 0, last = 0, count = 0, hovered = null, held = null;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const soft = (v, most) => most * Math.tanh(v / most);

function body(el) {
  let b = bodies.get(el);
  if (!b) {
    const f = .88 + ((count++ * .618) % 1) * .24;
    b = { el, f, x: 0, y: 0, vx: 0, vy: 0, sx: 1, sy: 1, vsx: 0, vsy: 0, tx: 0, ty: 0, tsx: 1, tsy: 1, lx: 35, ly: 0, tlx: 35, tly: 0, glow: 0, lit: 0, flash: 0, pointer: false };
    bodies.set(el, b);
  }
  return b;
}

function step(b, dt) {
  const [km, cm] = MOVE, [ks, cs] = SIZE, ff = b.f * b.f;
  b.vx += (km * ff * (b.tx - b.x) - cm * b.f * b.vx) * dt; b.x += b.vx * dt;
  b.vy += (km * ff * (b.ty - b.y) - cm * b.f * b.vy) * dt; b.y += b.vy * dt;
  b.vsx += (ks * ff * (b.tsx - b.sx) - cs * b.f * b.vsx) * dt; b.sx = clamp(b.sx + b.vsx * dt, .82, 1.18);
  b.vsy += (ks * ff * (b.tsy - b.sy) - cs * b.f * b.vsy) * dt; b.sy = clamp(b.sy + b.vsy * dt, .82, 1.18);
  b.flash *= Math.exp(-dt * 3.2);
  const motion = Math.min(1, (Math.abs(b.vx) + Math.abs(b.vy)) / 500 + (Math.abs(b.vsx) + Math.abs(b.vsy)) / 5);
  b.glow += (Math.min(1, b.lit + b.flash + motion * .55) - b.glow) * (1 - Math.exp(-dt * 12));
  // Untouched, the lamp stays put and the glass moves under it.
  if (!b.pointer) { b.tlx = clamp(35 - b.x * 4, -15, 115); b.tly = clamp(-b.y * 6 - (b.sy - 1) * 80, -40, 110); }
  const follow = 1 - Math.exp(-dt * 16);
  b.lx += (b.tlx - b.lx) * follow; b.ly += (b.tly - b.ly) * follow;
}
const settled = b => Math.abs(b.x - b.tx) + Math.abs(b.y - b.ty) < .05 && Math.abs(b.vx) + Math.abs(b.vy) < .5
  && Math.abs(b.sx - b.tsx) + Math.abs(b.sy - b.tsy) < .0015 && Math.abs(b.vsx) + Math.abs(b.vsy) < .01
  && b.flash < .01 && Math.abs(b.glow - b.lit) < .01 && Math.abs(b.lx - b.tlx) + Math.abs(b.ly - b.tly) < .5;

function draw(b) {
  const s = b.el.style;
  if (!reducedMotion()) {
    s.translate = `${soft(b.x, 18).toFixed(2)}px ${soft(b.y, 18).toFixed(2)}px`;
    s.scale = `${b.sx.toFixed(4)} ${b.sy.toFixed(4)}`;
  }
  s.setProperty('--lx', `${b.lx.toFixed(1)}%`);
  s.setProperty('--ly', `${b.ly.toFixed(1)}%`);
  s.setProperty('--glow', b.glow.toFixed(3));
}
function clear(el) { ['translate', 'scale', '--lx', '--ly', '--glow'].forEach(p => el.style.removeProperty(p)); }

function tick(now) {
  raf = 0;
  const dt = Math.min(1 / 30, (now - (last || now - 16)) / 1000), steps = Math.max(1, Math.ceil(dt * 240)), h = dt / steps;
  last = now;
  let moving = false;
  bodies.forEach(b => {
    if (!b.el.isConnected) { bodies.delete(b.el); return; }
    for (let i = 0; i < steps; i++) step(b, h);
    if (!settled(b)) { moving = true; draw(b); return; }
    draw(b);
    if (!b.pointer && held?.b !== b) { clear(b.el); bodies.delete(b.el); }
  });
  if (moving) raf = requestAnimationFrame(tick); else last = 0;
}
const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

// The card around a feature's button counts as the button.
const glassOf = t => {
  if (!t?.closest) return null;
  const el = t.closest(GLASS) || t.closest('.feature')?.querySelector('.button');
  return el && !el.disabled ? el : null;
};
function aim(b, e) {
  const r = b.el.getBoundingClientRect();
  b.tlx = clamp((e.clientX - r.left) / r.width * 100, -15, 115);
  b.tly = clamp((e.clientY - r.top) / r.height * 100, -40, 140);
}

function press(e) {
  const el = glassOf(e.target);
  if (!el || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const b = body(el);
  held = { b, x: e.clientX, y: e.clientY, id: e.pointerId };
  b.tsx = b.tsy = .9; b.vsx -= 1.2; b.vsy -= 1.2; b.flash = 1; b.pointer = true;
  aim(b, e); wake();
}
function move(e) {
  if (held && e.pointerId === held.id) {
    // Held down, the glass is drawn toward the finger and stretches after it,
    // harder and harder to pull the further it goes.
    const b = held.b, dx = e.clientX - held.x, dy = e.clientY - held.y;
    const ax = Math.tanh(Math.abs(dx) / 70), ay = Math.tanh(Math.abs(dy) / 70);
    b.tx = 11 * Math.tanh(dx / 55); b.ty = 11 * Math.tanh(dy / 55);
    b.tsx = .9 + .12 * ax - .05 * ay; b.tsy = .9 + .12 * ay - .05 * ax;
    aim(b, e); wake();
    return;
  }
  if (e.pointerType !== 'mouse') return;
  const el = glassOf(e.target);
  if (el !== hovered) {
    const was = hovered && bodies.get(hovered);
    if (was) { was.pointer = false; was.lit = 0; was.tx = was.ty = 0; was.tsx = was.tsy = 1; }
    hovered = el;
    if (el) { const b = body(el); b.pointer = true; b.lit = .45; b.tsx = b.tsy = 1.04; b.vsx += .5; b.vsy += .5; }
  }
  if (hovered) {
    // A little pull toward the pointer while it is over the button.
    const b = body(hovered), r = hovered.getBoundingClientRect();
    const cx = r.left + r.width / 2 - soft(b.x, 18), cy = r.top + r.height / 2 - soft(b.y, 18);
    b.tx = clamp((e.clientX - cx) / r.width, -.6, .6) * 8; b.ty = clamp((e.clientY - cy) / r.height, -.6, .6) * 6;
    aim(b, e);
  }
  wake();
}
function release(e) {
  if (!held || e.pointerId !== held.id) return;
  const { b } = held, over = b.el === hovered;
  held = null;
  b.tx = b.ty = 0; b.tsx = b.tsy = over ? 1.04 : 1;
  // Thrown back past its size, wider than tall, so it wobbles like jelly.
  b.vsx += 2.6; b.vsy += 1.5; b.flash = Math.max(b.flash, .85); b.pointer = over;
  wake();
}
// A knock from no one: the glass wobbles once, as it does when a press lets go.
export function knock(el) {
  if (reducedMotion()) return;
  const b = body(el);
  b.vsx += 2.6; b.vsy += 1.5; b.flash = 1; wake();
}
function key(e) {
  if (e.detail !== 0) return; // keyboard or assistive tech, not a pointer
  const el = glassOf(e.target);
  if (!el) return;
  const b = body(el);
  b.vsx -= 3; b.vsy -= 2.4; b.flash = 1; wake();
}

// The page sliding by drags on every button in sight; they trail and catch up.
const seen = new WeakSet(), visible = new Set(), tops = new WeakMap();
let watched = 0;
const watcher = 'IntersectionObserver' in window && new IntersectionObserver(entries => entries.forEach(en => (en.isIntersecting ? visible.add(en.target) : visible.delete(en.target))));
function watch() {
  if (!watcher || performance.now() - watched < 400) return;
  watched = performance.now();
  visible.forEach(el => { if (!el.isConnected) { visible.delete(el); watcher.unobserve(el); } });
  document.querySelectorAll(GLASS).forEach(el => { if (!seen.has(el)) { seen.add(el); watcher.observe(el); } });
  document.querySelectorAll('.pane,.button:not(.button-gold),.icon-button').forEach(cutLens);
}
function scrolled(e) {
  const box = e.target === document ? null : e.target;
  if (box && !(box instanceof Element)) return;
  const top = box ? box.scrollTop : window.scrollY, was = tops.get(box || window);
  tops.set(box || window, top);
  watch();
  if (was === undefined || reducedMotion()) return;
  const d = clamp(top - was, -80, 80), a = Math.abs(d);
  if (a < .3) return;
  visible.forEach(el => {
    if (el.disabled || (box ? !box.contains(el) : el.closest('.nav,.gate,[role=dialog],.admin,.lightbox,.map-editor'))) return;
    const b = body(el);
    b.vy += d * 5.5 * b.f; b.vsy += a * .006; b.vsx -= a * .004;
    b.flash = Math.min(.6, b.flash + a * .004);
  });
  wake();
}

let begun = false;
export function startGlass() {
  if (begun) return;
  begun = true;
  tops.set(window, window.scrollY);
  document.addEventListener('pointerdown', press, { passive: true });
  document.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerup', release, { passive: true });
  document.addEventListener('pointercancel', release, { passive: true });
  document.addEventListener('click', key, { passive: true });
  document.addEventListener('scroll', scrolled, { passive: true, capture: true });
  document.documentElement.addEventListener('pointerleave', () => move({ pointerType: 'mouse', target: null }), { passive: true });
  watched = -1e9; watch();
  window.addEventListener('resize', () => { watched = -1e9; watch(); });
  let later = 0;
  new MutationObserver(() => { clearTimeout(later); later = setTimeout(() => { watched = -1e9; watch(); }, 250); }).observe(document.body, { childList: true, subtree: true });
}
