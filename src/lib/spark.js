import { reducedMotion } from './hooks.js';
import { starSprite } from './sky.js';

/* Light that answers the hand. A press flares as a lamp does in a lens: a star, a
   long streak across it, faint ghosts lined up through the middle of the screen, and
   a few sparks that fall. On the open page, pressing and dragging writes with light
   the way a sparkler does in a long exposure; let go and it fades like film.
   One canvas over everything, drawn only while something on it is still alight. */

const MOST = 260, HOLD = 420;            // sparks at once; points in one stroke
const NOT = 'input,textarea,select,label,iframe,.map-editor,[class^=admin]';
const PRESS = 'button,a,[role=button]';
let canvas, ctx, raf = 0, last = 0, k = 1, ember, pen = null;
let sparks = [], flares = [], strokes = [];
const between = (a, b) => a + Math.random() * (b - a);

function dot() {
  const c = Object.assign(document.createElement('canvas'), { width: 32, height: 32 }), x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, '#fffdf4'); g.addColorStop(.22, '#ffe6ae'); g.addColorStop(.5, 'rgba(255,190,96,.35)'); g.addColorStop(1, 'rgba(255,170,70,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return c;
}
function fit() {
  k = Math.min(1.5, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * k); canvas.height = Math.round(window.innerHeight * k);
}
function wake() {
  if (raf) return;
  if (canvas.hidden) { canvas.hidden = false; fit(); }
  last = 0; raf = requestAnimationFrame(draw);
}
function shed(x, y, count, speed, life = 1) {
  for (let i = 0; i < count && sparks.length < MOST; i++) {
    const a = between(0, Math.PI * 2), v = speed * Math.random() ** .6;
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * .25, age: 0, life: between(.35, .95) * life, size: between(1.2, 3.6) });
  }
}

const GHOSTS = [[.45, 26, .1], [.8, 11, .2], [1.3, 46, .07], [1.62, 17, .16], [2.05, 78, .05]];
function drawFlare(f) {
  const p = f.age / f.life, on = p < .12 ? p / .12 : (1 - (p - .12) / .88) ** 2.2, w = canvas.width / k, h = canvas.height / k;
  const size = 250 * f.power * (.7 + on * .5);
  ctx.globalAlpha = on; ctx.drawImage(starSprite(1), f.x - size / 2, f.y - size / 2, size, size);
  // The streak an anamorphic lens draws.
  const long = Math.min(w, 900) * f.power * (.35 + on * .65);
  ctx.globalAlpha = on * .8; ctx.drawImage(ember, f.x - long / 2, f.y - 2.2, long, 4.4);
  ctx.globalAlpha = on * .3; ctx.drawImage(ember, f.x - long * .3, f.y - 9, long * .6, 18);
  if (f.power < .8) return;
  GHOSTS.forEach(([at, r, strength]) => {
    const x = f.x + (w / 2 - f.x) * at, y = f.y + (h / 2 - f.y) * at;
    ctx.globalAlpha = on * strength; ctx.fillStyle = '#ffcf86'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.globalAlpha = on * strength * 1.6; ctx.strokeStyle = '#ffe9c4'; ctx.lineWidth = 1; ctx.stroke();
  });
}
function drawStroke(s, slide) {
  const pts = s.points, fade = s.done ? Math.max(0, 1 - s.age / 2.6) ** 1.6 : 1;
  if (pts.length < 2) return;
  ctx.save(); ctx.translate(0, s.scroll - slide);
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
  ctx.lineTo(pts.at(-1).x, pts.at(-1).y);
  ctx.lineCap = ctx.lineJoin = 'round';
  // Film burns brightest just as the shutter closes.
  const burn = s.done ? 1 + Math.exp(-s.age * 7) * .9 : 1;
  for (const [width, colour, alpha] of [[34, '#ff9a3c', .055], [18, '#ffb35c', .11], [8, '#ffcf86', .3], [2.6, '#fff6de', .95]]) {
    ctx.globalAlpha = Math.min(1, alpha * fade * burn); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke();
  }
  ctx.restore();
}
function draw(now) {
  const dt = Math.min(.05, (now - (last || now - 16)) / 1000);
  last = now;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'lighter';
  const slide = window.scrollY;
  strokes.forEach(s => { if (s.done) s.age += dt; drawStroke(s, slide); });
  strokes = strokes.filter(s => s.age < 2.6);
  if (pen) {
    const tip = pen.points.at(-1), size = 120 + Math.random() * 46;
    ctx.globalAlpha = 1; ctx.drawImage(starSprite(1), tip.x - size / 2, tip.y - size / 2, size, size);
    shed(tip.x, tip.y, 2, 190);
  }
  flares.forEach(f => { f.age += dt; if (f.age < f.life) drawFlare(f); });
  flares = flares.filter(f => f.age < f.life);
  ctx.lineCap = 'round';
  sparks.forEach(s => {
    s.age += dt; s.vy += 420 * dt; s.vx *= 1 - 1.6 * dt; s.vy *= 1 - 1.1 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    const left = 1 - s.age / s.life;
    if (left <= 0) return;
    ctx.globalAlpha = Math.min(1, left * 1.6);
    ctx.strokeStyle = left > .55 ? '#fff3cf' : '#ffb75e'; ctx.lineWidth = s.size * .45 * left + .3;
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * .028, s.y - s.vy * .028); ctx.stroke();
    const r = s.size * 2.4 * left; ctx.drawImage(ember, s.x - r, s.y - r, r * 2, r * 2);
  });
  sparks = sparks.filter(s => s.age < s.life);
  raf = 0;
  if (pen || strokes.length || flares.length || sparks.length) raf = requestAnimationFrame(draw);
  else canvas.hidden = true;
}

export function flare(x, y, power = 1) {
  if (!canvas || reducedMotion()) return;
  if (flares.length > 3) flares.shift();
  flares.push({ x, y, power, age: 0, life: .5 + power * .25 });
  shed(x, y, Math.round(20 * power), 300 * power);
  wake();
}
// The whole room lit for an instant, as by a camera's flash, from the last press.
const at = { x: null, y: null };
export function flash() {
  if (reducedMotion()) return;
  const el = document.createElement('div');
  el.className = 'flash'; el.style.setProperty('--x', `${at.x ?? window.innerWidth / 2}px`); el.style.setProperty('--y', `${at.y ?? window.innerHeight / 2}px`);
  document.body.append(el);
  el.animate([{ opacity: 0 }, { opacity: .9, offset: .1 }, { opacity: 0 }], { duration: 950, easing: 'ease-out' }).finished.then(() => el.remove(), () => el.remove());
}

function dip(id, x, y) {
  pen = { id, points: [{ x, y }], scroll: window.scrollY, age: 0, done: false };
  strokes.push(pen); wake();
}
// On a phone: hold still for a moment on `el` and the finger writes instead of scrolling.
export function writeWithFinger(el) {
  if (reducedMotion()) return undefined;
  let timer = 0, from = null;
  const down = e => {
    clearTimeout(timer);
    if (e.pointerType !== 'touch' || !e.isPrimary || pen) return;
    from = [e.clientX, e.clientY];
    timer = setTimeout(() => { navigator.vibrate?.(12); dip(e.pointerId, ...from); }, 240);
  };
  const move = e => {
    if (pen) { if (e.cancelable) e.preventDefault(); return; }
    const t = e.touches[0];
    if (from && Math.hypot(t.clientX - from[0], t.clientY - from[1]) > 9) clearTimeout(timer);
  };
  const stop = () => clearTimeout(timer);
  const on = [['pointerdown', down], ['touchmove', move], ['pointerup', stop], ['pointercancel', stop]];
  on.forEach(([type, f]) => el.addEventListener(type, f, { passive: type !== 'touchmove' }));
  return () => { stop(); on.forEach(([type, f]) => el.removeEventListener(type, f)); };
}

let begun = false;
export function startSparks() {
  if (begun) return;
  begun = true;
  canvas = Object.assign(document.createElement('canvas'), { className: 'sparks', hidden: true });
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  ctx = canvas.getContext('2d'); ember = dot();
  window.addEventListener('resize', () => { if (!canvas.hidden) fit(); });

  const lift = e => { if (!pen || (e?.pointerId !== undefined && e.pointerId !== pen.id)) return; pen.done = true; if (pen.points.length > 3) flares.push({ ...pen.points.at(-1), power: .7, age: 0, life: .5 }); pen = null; };
  document.addEventListener('pointerdown', e => {
    at.x = e.clientX; at.y = e.clientY;
    if (reducedMotion() || !e.isPrimary || (e.pointerType === 'mouse' && e.button) || e.target.closest(NOT)) return;
    if (e.pointerType === 'mouse' && e.target.closest(PRESS)) return flare(e.clientX, e.clientY);
    // Fingers scroll the page; they write only at its end, see writeWithFinger.
    if (e.pointerType === 'touch' || e.target.closest(`${PRESS},[role=dialog],.gate`)) return;
    // A click on the scrollbar is not on the page.
    if (e.clientX >= document.documentElement.clientWidth) return;
    dip(e.pointerId, e.clientX, e.clientY);
  }, { passive: true });
  document.addEventListener('pointermove', e => {
    if (!pen || e.pointerId !== pen.id) return;
    if (e.pointerType === 'mouse' && !e.buttons) return lift(e);
    const was = pen.points.at(-1), x = e.clientX, y = e.clientY + window.scrollY - pen.scroll;
    if (Math.hypot(x - was.x, y - was.y) < 3) return;
    pen.points.push({ x, y });
    if (pen.points.length > HOLD) pen.points.shift();
  }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(type => document.addEventListener(type, lift, { passive: true }));
  window.addEventListener('blur', () => lift());
  // Taps flare when they turn out to be taps, not the start of a scroll; keys at the control itself.
  document.addEventListener('click', e => {
    if (e.pointerType === 'mouse' || !e.target.closest || e.target.closest(NOT)) return;
    const el = e.target.closest(PRESS);
    if (e.detail) { if (el || e.target.closest('[role=dialog]')) flare(e.clientX, e.clientY, el ? .9 : .5); return; }
    if (!el || !e.isTrusted) return;
    const box = el.getBoundingClientRect();
    at.x = box.left + box.width / 2; at.y = box.top + box.height / 2;
    flare(at.x, at.y, .7);
  }, { passive: true });
}
