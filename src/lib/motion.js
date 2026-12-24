import { reducedMotion } from './hooks.js';

// Page-wide pointer effects: a flash of light where a button is pressed, and a
// framed photo that leans toward the pointer. Only transform and opacity move.
export function startMotion() {
  const press = e => {
    const el = e.target.closest?.('.button,.icon-button');
    if (!el || el.disabled || reducedMotion()) return;
    const box = el.getBoundingClientRect();
    el.style.setProperty('--x', `${e.clientX - box.left}px`);
    el.style.setProperty('--y', `${e.clientY - box.top}px`);
    el.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 650, easing: 'ease-out', pseudoElement: '::after' });
  };
  const lean = e => {
    const el = e.pointerType === 'mouse' && e.target.closest?.('.hero-frame');
    if (!el || reducedMotion()) return;
    const box = el.getBoundingClientRect();
    el.style.setProperty('--rx', `${(.5 - (e.clientY - box.top) / box.height) * 7}deg`);
    el.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - .5) * 9}deg`);
  };
  const rest = e => { if (e.target.matches?.('.hero-frame')) { e.target.style.removeProperty('--rx'); e.target.style.removeProperty('--ry'); } };
  document.addEventListener('pointerdown', press, { passive: true });
  document.addEventListener('pointermove', lean, { passive: true });
  document.addEventListener('pointerleave', rest, { passive: true, capture: true });
}
