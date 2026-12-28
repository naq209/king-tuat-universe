// The album that is a party table unless the settings say otherwise.
export const PARTY_SLUG = 'the-celebrations';

export const noise = i => { const n = Math.sin(i * 91.7 + 4.3) * 43758.5453; return n - Math.floor(n); };

// One photo to a box; with more photos than places, some boxes hold a few.
export const mostGifts = (w, h) => (w < h ? 9 : 12);
export function wrap(photos, most) {
  const count = Math.min(most, photos.length), at = i => Math.round(i * photos.length / count);
  return Array.from({ length: count }, (_, i) => ({ id: `gift-${i}`, name: '', note: '', photos: photos.slice(at(i), at(i + 1)) }));
}

// Where the cake and every gift stand, for one screen size. Gifts are given by the
// middle of their foot. A tall screen has rows of three under the cake; a wide one
// has some beside the cake and the rest in front of it.
export function setTable(w, h, count) {
  const tall = w < h, short = h < 520, head = short ? 46 : 84, foot = short ? 62 : tall ? 142 : 92, room = h - head - foot, floor = h - foot;
  const jitter = (i, by) => (noise(i) - .5) * by;
  if (tall) {
    const cakeW = Math.min(w * .56, room * .36), base = head + room * .37, rows = Math.max(1, Math.ceil(count / 3)), pitch = (floor - base) / Math.max(rows, 2), size = Math.min(w * .25, pitch * .84);
    return { w, h, cake: { width: cakeW, height: cakeW * .88, x: (w - cakeW) / 2, y: base - cakeW * .88 }, table: base - cakeW * .2,
      spots: Array.from({ length: count }, (_, i) => { const row = Math.floor(i / 3), inRow = Math.min(3, count - row * 3); return { x: w / 2 + (i % 3 - (inRow - 1) / 2) * w * .305 + jitter(i, 12), y: base + (row + 1) * pitch - 4 + jitter(i + 40, 8), size: size * (.9 + noise(i + 80) * .12) }; }) };
  }
  const front = Math.ceil(count / 2), back = count - front, wide = Math.min(w * .94, room * 2.5);
  const size = Math.min(wide / Math.max(front, 4) * .74, room * .29), cakeW = Math.min(room * .72, wide * .32), base = floor - size * 1.02;
  const left = Math.ceil(back / 2), side = (wide - cakeW) / 2, gap = side / Math.max(left, 2.4), small = Math.min(size * .86, gap * .9);
  const spots = [];
  for (let i = 0; i < front; i++) spots.push({ x: w / 2 + (i - (front - 1) / 2) * wide / Math.max(front, 4) + jitter(i, 16), y: floor - 4 + jitter(i + 40, 8), size: size * (.92 + noise(i + 80) * .12), front: true });
  for (let i = 0; i < back; i++) { const l = i < left, k = l ? i : i - left; spots.push({ x: w / 2 + (l ? -1 : 1) * (cakeW / 2 + gap * (k + .5)) + jitter(i + 9, 10), y: base + jitter(i + 60, 10), size: small * (.92 + noise(i + 90) * .12) }); }
  // Opened from left to right, the ones beside the cake first.
  spots.sort((a, b) => Boolean(a.front) - Boolean(b.front) || a.x - b.x);
  return { w, h, cake: { width: cakeW, height: cakeW * .88, x: (w - cakeW) / 2, y: base - cakeW * .88 }, table: base - cakeW * .2, spots };
}

// Candles stand in two arcs on the top tier. In % of the cake's own box.
export function candles(count) {
  const back = count > 5 ? Math.ceil(count / 2) : 0, rows = [[back, 41, 36], [count - back, 50, 42]];
  return rows.flatMap(([n, y, reach]) => Array.from({ length: n }, (_, i) => { const t = n === 1 ? 0 : i / (n - 1) * 2 - 1; return { x: 50 + t * reach / 2, y: (y + (y > 45 ? 1 : -1) * 5 * Math.sqrt(1 - t * t * .9)) / 176 * 100 }; }));
}
