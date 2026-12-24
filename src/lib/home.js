import { useCallback, useLayoutEffect, useRef } from 'react';

// Where a book or map lies on the home page. While its viewer is open the one on
// the page is hidden, so it reads as the same object being picked up and put back.
const find = slug => document.querySelector(`[data-cover="${CSS.escape(slug)}"]`);
const visible = box => box.width > 0 && box.bottom > 90 && box.top < window.innerHeight - 40;

function measure(el) {
  const style = getComputedStyle(el), box = el.getBoundingClientRect();
  return {
    x: box.left + box.width / 2, y: box.top + box.height / 2,
    width: el.offsetWidth * (style.transform === 'none' ? 1 : new DOMMatrix(style.transform).a),
    height: el.offsetHeight * (style.transform === 'none' ? 1 : new DOMMatrix(style.transform).a),
    angle: parseFloat(style.rotate) || 0,
  };
}

export function useHome(slug) {
  const hidden = useRef(null), early = useRef(0);
  const show = useCallback(() => { if (hidden.current) hidden.current.style.visibility = ''; hidden.current = null; }, []);
  useLayoutEffect(() => () => { clearTimeout(early.current); show(); }, []);
  // Finds the place to put it back, scrolling the page under the viewer if needed.
  const locate = useCallback(() => {
    const el = slug && find(slug);
    if (!el) return null;
    const card = el.closest('.reveal');
    if (card && !card.classList.contains('is-visible')) {
      card.style.transition = 'none'; card.classList.add('is-visible'); card.getBoundingClientRect(); card.style.transition = '';
    }
    const box = el.getBoundingClientRect();
    if (box.top < 70 || box.bottom > window.innerHeight) el.scrollIntoView({ block: 'center', behavior: 'instant' });
    hidden.current = el; el.style.visibility = 'hidden';
    return measure(el);
  }, [slug]);
  // Picks the cover up. Null when it is not on screen, as with a shared link.
  const take = useCallback(() => {
    const el = slug && find(slug);
    if (!el || !visible(el.getBoundingClientRect())) {
      // Opened from a link: get that part of the page drawn while nobody is looking,
      // so the way back does not stutter.
      early.current = setTimeout(() => locate(), 2600);
      return null;
    }
    const spot = measure(el);
    hidden.current = el; el.style.visibility = 'hidden';
    return spot;
  }, [slug, locate]);
  return { take, locate, show };
}
