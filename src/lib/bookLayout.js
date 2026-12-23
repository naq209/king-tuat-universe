// Shared by the public book and the layout editor, so both always agree.
export const PAGE_RATIO = 0.91; // page width / height
export const BOOK_SLUG = 'us-at-graduation';

const DEFAULTS = [
  { x: 5, y: 9, width: 38, rotation: -9 },
  { x: 53, y: 16, width: 35, rotation: 7 },
  { x: 10, y: 57, width: 37, rotation: 6 },
  { x: 56, y: 59, width: 33, rotation: -11 },
];

export function defaultLayout(photo, index, right) {
  const p = DEFAULTS[index % 4];
  const seed = String(photo.id || photo.storage_path || index)
    .split('').reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return {
    x: right ? [53, 10, 56, 12][index % 4] : p.x,
    y: p.y + (Math.floor(seed / 37) % 5) - 2,
    width: p.width + (seed % 3) - 1,
    rotation: p.rotation + (Math.floor(seed / 11) % 3) - 1,
  };
}

export function photosPerSpread(total) {
  return total ? Math.ceil(total / Math.ceil(total / 8)) : 8;
}

export function toSpreads(photos) {
  const per = photosPerSpread(photos.length);
  const spreads = [];
  for (let i = 0; i < photos.length; i += per) {
    const group = photos.slice(i, i + per);
    const leftCount = Math.ceil(group.length / 2);
    spreads.push({ photos: group, left: group.slice(0, leftCount), right: group.slice(leftCount), start: i });
  }
  return spreads;
}

export function wrapCharacters(value, count = 10) {
  const limit = Math.max(1, Number(count) || 10);
  return String(value ?? '').split('\n').map(line => {
    const chars = Array.from(line), rows = [];
    for (let i = 0; i < chars.length; i += limit) rows.push(chars.slice(i, i + limit).join(''));
    return rows.join('\n');
  }).join('\n');
}

// A print is measured in units of 1% of its own width, so the small print on the
// page and the large one in the air are exact scaled copies of each other.
const MAT = 2.6, CAPTION = 9;
export function printHeight(ratio, hasCaption) {
  return (100 - MAT * 2) / ratio + MAT * 2 + (hasCaption ? CAPTION : 0);
}

const MAX_HEIGHT = 44; // % of page height
export function fitPrint(layout, ratio, hasCaption) {
  const units = printHeight(ratio, hasCaption);
  let width = layout.width;
  let height = width * units / 100 * PAGE_RATIO;
  if (height > MAX_HEIGHT) { width *= MAX_HEIGHT / height; height = MAX_HEIGHT; }
  return {
    width, units,
    left: Math.max(2, Math.min(layout.x, 98 - width)),
    top: Math.max(2, Math.min(layout.y, 97 - height)),
    rotation: layout.rotation,
  };
}
