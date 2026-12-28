import { reducedMotion } from './hooks.js';

/* Things that move with the page as it is scrolled: light sweeping over photos and
   cards, pictures sliding inside their frames, gold dust drifting at other speeds.
   Each one is an ordinary animation whose clock is the scroll position. Where the
   browser can do that itself it runs off the main thread; elsewhere a small loop
   sets the time. Only transform, translate, scale and opacity are used. */
const native = 'ViewTimeline' in window;
const bound = new WeakSet(), driven = new Set();

// `cover`: from entering at the bottom of the screen to leaving at the top.
// `exit`: from sitting at the top of the screen to having left it.
function drive(el, subject, range, frames) {
  if (native) {
    try {
      return el.animate(frames, { timeline: new ViewTimeline({ subject, axis: 'block' }), rangeStart: `${range} 0%`, rangeEnd: `${range} 100%`, fill: 'both', easing: 'linear' });
    } catch { /* an early version of the feature: use the loop */ }
  }
  const animation = el.animate(frames, { duration: 1000, fill: 'both', easing: 'linear' });
  animation.pause();
  driven.add({ animation, subject, range });
}

let asked = 0;
function tick() {
  asked = 0;
  const vh = window.innerHeight, places = new Map();
  driven.forEach(item => {
    if (!item.subject.isConnected) return driven.delete(item);
    if (!places.has(item.subject)) places.set(item.subject, item.subject.getBoundingClientRect());
    const { top, height } = places.get(item.subject), p = item.range === 'exit' ? -top / height : (vh - top) / (vh + height);
    item.at = Math.max(0, Math.min(1, p));
  });
  driven.forEach(item => { if (item.at !== item.was) item.animation.currentTime = (item.was = item.at) * 1000; });
}
const ask = () => { asked ||= requestAnimationFrame(tick); };
let listening = false;

const drift = (from, to) => [{ translate: from }, { translate: to }];
// A reflection only flares for the moment its angle is right: it creeps in dim, burns
// near `at`, and is gone. Things side by side catch it one after another.
const sweep = (at, dim = .3) => [
  { transform: 'translateX(-100%)', opacity: 0 }, { transform: 'translateX(-100%)', opacity: 0, offset: at - .37 },
  { opacity: dim, offset: at - .16 }, { opacity: 1, offset: at }, { opacity: dim, offset: at + .16 },
  { transform: 'translateX(100cqw)', opacity: 0, offset: at + .37 }, { transform: 'translateX(100cqw)', opacity: 0 },
];
// One pass of light between two moments, dark before and after.
const pass = (from, to) => {
  const at = part => from + (to - from) * part, start = 'translateX(-78%)', end = 'translateX(calc(100cqw - 22%))';
  return [{ transform: start, opacity: 0 }, { transform: start, opacity: 0, offset: at(0) }, { opacity: 1, offset: at(.25) }, { opacity: 1, offset: at(.75) }, { transform: end, opacity: 0, offset: at(1) }, { transform: end, opacity: 0 }];
};
// Photos in a grid take turns: the light leaves one before it enters the next,
// along the row and then on to the row below.
function turns(cards) {
  const top = cards[0].offsetTop, across = cards.filter(c => c.offsetTop === top).length, below = cards[across];
  const travel = window.innerHeight + cards[0].offsetHeight, room = Math.min(.56, below ? (below.offsetTop - top) / travel : 1);
  return i => { const slot = room / across, from = .48 - room / 2 + slot * (i % across); return pass(from + slot * .12, from + slot * .88); };
}
const glint = (from, to) => [{ transform: `translateX(${from}%) scale(.4)`, opacity: 0 }, { transform: `translateX(${from}%) scale(.4)`, opacity: 0, offset: .2 }, { transform: `translateX(${(from + to) / 2}%) scale(1)`, opacity: 1, offset: .5 }, { transform: `translateX(${to}%) scale(.4)`, opacity: 0, offset: .8 }, { transform: `translateX(${to}%) scale(.4)`, opacity: 0 }];
// Safe to call again whenever the page has new parts: each is only set up once.
export function followScroll() {
  if (reducedMotion() || !Element.prototype.animate) return;
  const phone = window.innerWidth < 760;
  const each = (selector, host, set) => document.querySelectorAll(selector).forEach((el, i) => {
    const subject = el.closest(host);
    if (!subject || bound.has(el)) return;
    bound.add(el); set(el, subject, i);
  });
  // Subjects are chosen outside anything with hidden overflow, which would
  // otherwise count as the thing being scrolled.
  each('.hero .beam', '.hero', (el, s) => drive(el, s, 'exit', [{ transform: 'translateX(-52%)', opacity: .4 }, { opacity: 1, offset: .3 }, { transform: 'translateX(100cqw)', opacity: .2, offset: .8 }, { transform: 'translateX(100cqw)', opacity: 0 }]));
  each('.hero-flare', '.hero', (el, s) => drive(el, s, 'exit', [{ transform: 'translateX(4%) scale(.35) rotate(0deg)', opacity: .35 }, { transform: 'translateX(45%) scale(1) rotate(14deg)', opacity: 1, offset: .24 }, { transform: 'translateX(92%) scale(.3) rotate(30deg)', opacity: 0, offset: .52 }, { transform: 'translateX(92%) scale(.3)', opacity: 0 }]));
  // The thirteen prints come apart as the page leaves them. Little of it goes down,
  // so none is cut off by the section's edge.
  each('.hero-print', '.hero', (el, s) => {
    const { x, y, tilt } = el.dataset, far = phone ? .5 : 1.5;
    drive(el, s, 'exit', [{ translate: '0 0', rotate: `${tilt}deg` }, { translate: `${x * far}px ${(y > 0 ? y * .5 : y * 1.3) * far}px`, rotate: `${tilt * 4}deg` }]);
  });
  // Less than the hero's bottom padding, so the buttons never slide under its edge.
  if (!phone) each('.hero-copy', '.hero', (el, s) => drive(el, s, 'exit', drift('0 0', '0 34px')));

  const cards = [...document.querySelectorAll('.member')], turn = cards.length && turns(cards);
  each('.member .beam', '.member', (el, s) => drive(el, s, 'cover', turn(cards.indexOf(s))));
  each('.member-photo img', '.member', (el, s) => drive(el, s, 'cover', [{ scale: 1.14, translate: '0 -6%' }, { scale: 1.14, translate: '0 6%' }]));
  // The two lengths of film are pulled past each other.
  const pull = phone ? 14 : 60;
  each('.member-grid', '.members', (el, s) => drive(el, s, 'cover', drift(`${pull}px 0`, `${-pull}px 0`)));
  each('.blank-film', '.members', (el, s) => drive(el, s, 'cover', drift(`${-pull}px 0`, `${pull}px 0`)));

  each('.feature .beam,.album .beam', '.feature,.album', (el, s) => drive(el, s, 'cover', sweep(.52)));
  each('.feature .sheen i', '.feature', (el, s) => drive(el, s, 'cover', sweep(.46, .4)));
  each('.feature .glint-top', '.feature', (el, s) => drive(el, s, 'cover', glint(2, 92)));
  each('.feature .glint-bottom', '.feature', (el, s) => drive(el, s, 'cover', glint(92, 2)));
  if (!phone) each('.feature-text', '.feature', (el, s) => drive(el, s, 'cover', drift('0 54px', '0 -54px')));
  each('.soon li', '.soon', (el, s, i) => { const by = [5, -4, 6][i % 3]; drive(el, s, 'cover', [{ rotate: `${by}deg` }, { rotate: `${-by}deg` }]); });
  each('.cam-print', '.feature', (el, s, i) => drive(el, s, 'cover', drift('0 34%', i ? '3% -9%' : '-3% -9%')));
  each('.album-cover img', '.album', (el, s) => drive(el, s, 'cover', [{ scale: 1.12, translate: '0 -5%' }, { scale: 1.12, translate: '0 5%' }]));

  each('.speck', '.albums,.closing', (el, s) => { const by = Number(el.dataset.by) * (phone ? .6 : 1); drive(el, s, 'cover', [{ transform: `translateY(${by}px)` }, { transform: `translateY(${-by}px)` }]); });
  // Two sheets of shafts turn about the sun against each other, so single rays
  // brighten, part and close as the page moves.
  each('.sun i', '.hero,.night', (el, s, i) => {
    const way = i % 2 ? -1 : 1, hero = s.matches('.hero');
    drive(el, s, hero ? 'exit' : 'cover', hero
      ? [{ transform: `rotate(${-2 * way}deg)`, opacity: way > 0 ? 1 : .55 }, { transform: `rotate(${9 * way}deg)`, opacity: way > 0 ? .35 : 1 }]
      : [{ transform: `rotate(${-12 * way}deg)`, opacity: .4 }, { opacity: way > 0 ? 1 : .4, offset: .3 }, { opacity: way > 0 ? .4 : 1, offset: .5 }, { opacity: way > 0 ? 1 : .5, offset: .72 }, { transform: `rotate(${14 * way}deg)`, opacity: .4 }]);
  });
  each('.window-light i', '#thanh-vien', (el, s) => drive(el, s, 'cover', [{ transform: 'translate(-9%,-16%) rotate(-2deg)', opacity: .35 }, { opacity: 1, offset: .45 }, { transform: 'translate(13%,18%) rotate(3deg)', opacity: .55 }]));
  each('.closing h2 .en', '.closing', (el, s) => drive(el, s, 'cover', drift(phone ? '-14px 0' : '-70px 0', phone ? '14px 0' : '70px 0')));
  each('.closing h2 em', '.closing', (el, s) => drive(el, s, 'cover', drift(phone ? '28px 0' : '140px 0', phone ? '-28px 0' : '-140px 0')));

  if (driven.size && !listening) {
    listening = true;
    window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask);
  }
  if (driven.size) ask();
}

// Marks the part of the page in view in the menu, and tells a phone's menu when the
// reader turns back up.
export function followNav() {
  const nav = document.querySelector('.nav'), links = [...nav.querySelectorAll('.nav-links a')];
  const drop = nav.querySelector('.nav-drop');
  let last = window.scrollY, asked = 0, here = null, over = null, from = 0;
  // The drop sits on the part in view, or on the name the pointer is over.
  const settle = () => {
    const a = over || here;
    drop.classList.toggle('is-on', Boolean(a));
    if (!a) return;
    drop.classList.toggle('is-back-way', a.offsetLeft < from);
    from = a.offsetLeft;
    drop.style.setProperty('--from', `${from}px`);
    drop.style.setProperty('--to', `${a.parentElement.clientWidth - from - a.offsetWidth}px`);
  };
  const point = e => { over = e.pointerType === 'mouse' && e.type === 'pointerover' ? e.target.closest('a') : null; settle(); };
  const look = () => {
    asked = 0;
    const y = window.scrollY, line = window.innerHeight * .45;
    if (Math.abs(y - last) > 6) { nav.classList.toggle('is-back', y < last && y > 300); last = y; }
    here = null;
    links.forEach(a => { if (document.querySelector(a.hash)?.getBoundingClientRect().top < line) here = a; });
    links.forEach(a => { a.classList.toggle('is-here', a === here); a === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
    settle();
  };
  const onScroll = () => { if (!asked) asked = requestAnimationFrame(look); };
  const row = drop.parentElement;
  row.addEventListener('pointerover', point); row.addEventListener('pointerleave', point);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  look();
  return () => { cancelAnimationFrame(asked); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); row.removeEventListener('pointerover', point); row.removeEventListener('pointerleave', point); };
}
