import { reducedMotion } from './hooks.js';

// Page-wide pointer effects: a framed photo that leans toward the pointer. Only
// transform moves. Buttons have their own, in lib/glass.js.
export function startMotion() {
  const lean = e => {
    const el = e.pointerType === 'mouse' && e.target.closest?.('.hero-frame');
    if (!el || reducedMotion()) return;
    const box = el.getBoundingClientRect();
    el.style.setProperty('--rx', `${(.5 - (e.clientY - box.top) / box.height) * 7}deg`);
    el.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - .5) * 9}deg`);
  };
  const rest = e => { if (e.target.matches?.('.hero-frame')) { e.target.style.removeProperty('--rx'); e.target.style.removeProperty('--ry'); } };
  document.addEventListener('pointermove', lean, { passive: true });
  document.addEventListener('pointerleave', rest, { passive: true, capture: true });
}
