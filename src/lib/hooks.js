import { useCallback, useEffect, useRef, useState } from 'react';

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let locks = 0;
export function useScrollLock(active = true) {
  useEffect(() => {
    if (!active) return;
    locks += 1;
    document.documentElement.classList.add('is-locked');
    return () => { locks -= 1; if (!locks) document.documentElement.classList.remove('is-locked'); };
  }, [active]);
}

// Traps Tab inside a dialog and gives focus back when it closes.
export function useDialog(ref) {
  useScrollLock();
  useEffect(() => {
    const previous = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    const onKey = e => {
      if (e.key !== 'Tab' || !ref.current) return;
      const items = [...ref.current.querySelectorAll('button,a[href],input,select,textarea,[tabindex="0"]')]
        .filter(el => !el.disabled && el.tabIndex >= 0 && el.offsetParent !== null);
      if (!items.length) return e.preventDefault();
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); previous?.focus?.({ preventScroll: true }); };
  }, []);
}

// Views live in the URL hash (#/album/x) so links can be shared and the phone's
// Back button closes the album. Supabase auth hashes never start with "#/".
const readRoute = () => {
  const { hash } = window.location;
  if (!hash.startsWith('#/')) return null;
  const [type, id] = hash.slice(2).split('/').map(part => { try { return decodeURIComponent(part); } catch { return part; } });
  return type ? { type, id } : null;
};

export function useRoute() {
  const [route, setRoute] = useState(readRoute);
  const pushed = useRef(false);
  useEffect(() => {
    const sync = () => { const next = readRoute(); if (!next) pushed.current = false; setRoute(next); };
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => { window.removeEventListener('popstate', sync); window.removeEventListener('hashchange', sync); };
  }, []);
  const open = useCallback((type, id) => {
    const hash = `#/${type}/${encodeURIComponent(id)}`;
    if (readRoute()) history.replaceState(null, '', hash);
    else { history.pushState(null, '', hash); pushed.current = true; }
    setRoute({ type, id: String(id) });
  }, []);
  const close = useCallback(() => {
    if (pushed.current) { pushed.current = false; history.back(); }
    else { history.replaceState(null, '', window.location.pathname + window.location.search); setRoute(null); }
  }, []);
  return [route, open, close];
}

// Not a swipe between photos: a finger moving a strip of thumbnails, or one moving
// about in a page that has been pinched larger.
const scrolls = el => { for (; el && el.nodeType === 1; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true; return false; };
const pinched = () => (window.visualViewport?.scale ?? 1) > 1.05;

export function useSwipe(onLeft, onRight) {
  const start = useRef(null), swiped = useRef(false);
  return {
    swiped,
    handlers: {
      onTouchStart: e => { swiped.current = false; start.current = e.touches.length === 1 && !pinched() && !scrolls(e.target) ? [e.touches[0].clientX, e.touches[0].clientY] : null; },
      onTouchEnd: e => {
        if (!start.current) return;
        const dx = e.changedTouches[0].clientX - start.current[0], dy = e.changedTouches[0].clientY - start.current[1];
        start.current = null;
        if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
        swiped.current = true;
        window.setTimeout(() => { swiped.current = false; }, 400);
        dx < 0 ? onLeft() : onRight();
      },
    },
  };
}

// Two audio elements that crossfade between tracks. Pausing keeps the position.
export function useMusic(tracks, volume, onError) {
  const els = useRef([]), slot = useRef(0), timer = useRef(0), fading = useRef(false);
  const latest = useRef({}); 
  const [playing, setPlaying] = useState(false), [index, setIndex] = useState(0);
  latest.current = { tracks, volume, index, playing };

  if (!els.current.length && typeof Audio !== 'undefined') {
    els.current = [new Audio(), new Audio()];
    els.current.forEach(a => { a.preload = 'none'; });
  }
  const ramp = (ms, step, done) => {
    clearInterval(timer.current);
    const began = performance.now();
    timer.current = setInterval(() => {
      const p = Math.min(1, (performance.now() - began) / ms);
      step(p, latest.current.volume / 100);
      if (p === 1) { clearInterval(timer.current); done?.(); }
    }, 50);
  };
  const go = useCallback((next, ms = 1200) => {
    const list = latest.current.tracks;
    if (!list.length || fading.current) return;
    const to = ((next % list.length) + list.length) % list.length;
    const from = els.current[slot.current], into = els.current[1 - slot.current];
    fading.current = true;
    into.src = list[to].url; into.volume = 0;
    into.play().then(() => {
      setPlaying(true); setIndex(to);
      const startVolume = from.volume;
      ramp(ms, (p, v) => { from.volume = startVolume * (1 - p); into.volume = v * p; }, () => {
        from.pause(); slot.current = 1 - slot.current; fading.current = false;
      });
    }).catch(() => { fading.current = false; onError?.(); });
  }, []);
  const play = useCallback(() => {
    const audio = els.current[slot.current];
    if (!audio.src) return go(latest.current.index, 2600);
    audio.play().then(() => { setPlaying(true); ramp(700, (p, v) => { audio.volume = v * p; }); }).catch(() => onError?.());
  }, []);
  const pause = useCallback(() => {
    clearInterval(timer.current); fading.current = false;
    setPlaying(false);
    // A pause during a crossfade keeps whichever track was coming in.
    const incoming = els.current[1 - slot.current];
    if (!incoming.paused) slot.current = 1 - slot.current;
    els.current.forEach(a => a.pause());
  }, []);
  useEffect(() => {
    const onTime = e => {
      const a = e.currentTarget, { tracks: list, index: i } = latest.current;
      if (a !== els.current[slot.current] || fading.current || list.length < 2 || !Number.isFinite(a.duration)) return;
      if (a.duration - a.currentTime < 3) go(i + 1, 2800);
    };
    const onEnd = e => { if (e.currentTarget === els.current[slot.current] && !fading.current) go(latest.current.index + 1, 400); };
    els.current.forEach(a => { a.addEventListener('timeupdate', onTime); a.addEventListener('ended', onEnd); });
    return () => {
      clearInterval(timer.current);
      els.current.forEach(a => { a.removeEventListener('timeupdate', onTime); a.removeEventListener('ended', onEnd); a.pause(); });
    };
  }, []);
  useEffect(() => { const a = els.current[slot.current]; if (a && !fading.current && playing) a.volume = volume / 100; }, [volume]);
  return { playing, index, track: tracks[index], play, pause, next: () => go(index + 1) };
}
