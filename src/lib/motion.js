import { reducedMotion } from './hooks.js';

/* What the pointer does to the things it passes over, apart from buttons (they have
   their own, in lib/glass.js) and presses (lib/spark.js).
   Photos and the objects on the page lean toward it, and the glass over them throws
   a glare back that keeps up with it. Gold words are foil: a light runs over them as
   they come into view, and then they catch it wherever the pointer is. Nothing here
   runs while the page scrolls. */
const LEAN = [['.hero-frame', 7], ['.member-window', 0], ['.feature-book', 9], ['.album-cover', 6], ['.lightbox-window', 0], ['.profile-window', 0]];
const HOSTS = LEAN.map(([selector]) => selector).join();
const FOIL = '.hero h1 em,.section-head h2 em,.closing h2 em,.feature-text strong .en';
let host = null, foils = new Set(), known = new WeakSet(), mouse = null, asked = 0;

// A feature is one big button: anywhere on it moves the object it holds.
const hostOf = t => t?.closest?.(HOSTS) || t?.closest?.('.member,.feature,.album')?.querySelector('.member-window,.feature-book,.album-cover') || null;
const rest = el => { el.classList.remove('is-lit'); ['--rx', '--ry'].forEach(p => el.style.removeProperty(p)); };

function look() {
  asked = 0;
  if (host) {
    const box = host.getBoundingClientRect(), s = host.style, by = LEAN.find(([selector]) => host.matches(selector))[1];
    const x = Math.max(0, Math.min(1, (mouse.x - box.left) / box.width)), y = Math.max(0, Math.min(1, (mouse.y - box.top) / box.height));
    if (by) { s.setProperty('--rx', `${((.5 - y) * by).toFixed(2)}deg`); s.setProperty('--ry', `${((x - .5) * by * 1.3).toFixed(2)}deg`); }
    s.setProperty('--gx', `${(x * 100).toFixed(1)}cqw`); s.setProperty('--gy', `${(y * 100).toFixed(1)}cqh`);
    s.setProperty('--px', `${(x * 100).toFixed(1)}%`); s.setProperty('--py', `${(y * 100).toFixed(1)}%`);
  }
  const boxes = [...foils].map(el => [el, el.getBoundingClientRect()]);
  boxes.forEach(([el, box]) => {
    const x = mouse.x - box.left, y = mouse.y - box.top;
    // Too far off to show: leave it, so it is not painted again.
    if (x < -170 || y < -170 || x > box.width + 170 || y > box.height + 170) { if (el.style.length) el.removeAttribute('style'); return; }
    el.style.setProperty('--hx', `${Math.round(x / 8) * 8}px`); el.style.setProperty('--hy', `${Math.round(y / 8) * 8}px`);
  });
}
const ask = () => { asked ||= requestAnimationFrame(look); };

let begun = false;
export function startMotion() {
  if (begun || reducedMotion()) return;
  begun = true;
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const now = hostOf(e.target);
    mouse = { x: e.clientX, y: e.clientY };
    if (now !== host) { if (host) rest(host); host = now; host?.classList.add('is-lit'); }
    ask();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { if (host) rest(host); host = null; }, { passive: true });
  const watcher = new IntersectionObserver(entries => entries.forEach(({ target: el, isIntersecting: on, boundingClientRect: box }) => {
    if (!on) return foils.delete(el);
    foils.add(el);
    el.animate([{ '--hx': '-160px', '--hy': `${box.height * .45}px` }, { '--hx': `${box.width + 160}px`, '--hy': `${box.height * .45}px` }], { duration: 1700, delay: 500, easing: 'ease-in-out' });
  }), { rootMargin: '0px 0px -12% 0px' });
  let later = 0;
  const find = () => { document.querySelectorAll(FOIL).forEach(el => { if (!known.has(el)) { known.add(el); watcher.observe(el); } }); foils.forEach(el => { if (!el.isConnected) foils.delete(el); }); if (host && !host.isConnected) host = null; };
  new MutationObserver(() => { clearTimeout(later); later = setTimeout(find, 200); }).observe(document.body, { childList: true, subtree: true });
}
