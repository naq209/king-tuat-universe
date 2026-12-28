/* The bend of light in thick glass. What lies behind a pane is pulled in at its
   rounded rim, the way it is by the edge of a lens, and left alone in the middle.
   An SVG filter does it from a map of how far each point is moved, drawn once for
   every size of pane. Only Chromium can use such a filter on what lies behind an
   element; elsewhere the stylesheet's plain frosted glass stays. */

export const canBend = /Chrome\//.test(navigator.userAgent) && CSS.supports('backdrop-filter', 'url(#a)');
const made = new Set();
let defs = null;

function map(w, h, bezel) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext('2d'), image = c.createImageData(w, h), r = Math.min(w, h) / 2;
  for (let y = 0, at = 0; y < h; y++) for (let x = 0; x < w; x++, at += 4) {
    // From the middle line of the pill out to this point: which way, and how near the rim.
    const px = x + .5, py = y + .5, dx = px - Math.max(r, Math.min(w - r, px)), dy = py - Math.max(r, Math.min(h - r, py)), far = Math.hypot(dx, dy) || 1;
    const t = Math.max(0, Math.min(1, 1 - (r - far) / bezel)), bend = 1 - Math.sqrt(1 - t * t);
    image.data[at] = 127.5 - dx / far * bend * 127; image.data[at + 1] = 127.5 - dy / far * bend * 127; image.data[at + 2] = 128; image.data[at + 3] = 255;
  }
  c.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

// Cuts a lens to the size of this element and hands it to the stylesheet as --lens.
export function cutLens(el) {
  const w = el.offsetWidth, h = el.offsetHeight;
  if (!canBend || !w || !h) return;
  const id = `lens-${w}-${h}`;
  if (!made.has(id)) {
    made.add(id);
    if (!defs) { document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"></svg>'); defs = document.body.lastElementChild; }
    const bezel = Math.min(h * .42, 26);
    defs.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${map(w, h, bezel)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${Math.round(bezel * 2.6)}" xChannelSelector="R" yChannelSelector="G"/></filter>`);
  }
  el.style.setProperty('--lens', `url(#${id})`);
}
