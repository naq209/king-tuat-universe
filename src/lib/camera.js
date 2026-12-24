// The album that is an instant camera unless the settings say otherwise.
export const CAMERA_SLUG = 'random-moments';

const noise = i => { const n = Math.sin(i * 127.1 + 11.7) * 43758.5453; return n - Math.floor(n); };

// A print's paper: the photo with thin borders and a wide one underneath.
// Everything is in hundredths of the print's width.
export const paperRatio = ratio => 100 / (22 + 90 / ratio);
export const fit = (ratio, width, height) => { const paper = paperRatio(ratio), w = Math.min(width, height * paper); return { width: w, height: w / paper }; };

// Where the camera stands and where every print hangs, for one screen size.
export function arrange(w, h, amount) {
  const phone = w < 760, short = h < 520, head = short ? 54 : phone ? 84 : 78, foot = short ? 66 : phone ? 142 : 88;
  const camera = Math.min(phone ? w * .7 : 360, (h - head - foot) * (short ? .8 : .56));
  const cam = { width: camera, height: camera * .75, x: (w - camera) / 2, y: h - foot - camera * .75 };
  const slot = cam.y + cam.height * .06, room = cam.y - head - 6;
  // As many strings as lets the prints be biggest. When there are more photos than
  // places, the newest ones hang over the oldest.
  const most = phone ? 20 : 36, places = Math.max(1, Math.min(amount, most));
  let best = null;
  for (let rows = 1; rows <= 5; rows++) {
    const across = Math.ceil(places / rows), cw = w * (phone ? .94 : .9) / across, ch = room / rows;
    const height = Math.min(ch * .8, cw * 1.12, 230);
    if (!best || height > best.height + 1) best = { rows, across, cw, ch, height, width: cw * .84 };
  }
  const { rows, across, cw, ch, height, width } = best, sag = Math.min(24, ch * .1);
  const strings = Array.from({ length: rows }, (_, r) => head + r * ch + 4);
  const string = (r, x) => strings[r] + sag * 4 * (x / w) * (1 - x / w);
  const spots = Array.from({ length: places }, (_, i) => {
    const r = Math.floor(i / across), inRow = Math.min(across, places - r * across);
    const x = w / 2 + (i - r * across - (inRow - 1) / 2) * cw + (noise(i) - .5) * cw * .1;
    return { x, y: string(r, x), tilt: (noise(i + 50) - .5) * 9, width, height };
  });
  const bulbs = strings.flatMap((_, r) => Array.from({ length: phone ? 7 : 15 }, (_, i, all = phone ? 7 : 15) => { const x = (i + (r % 2 ? .5 : .1) + noise(i + r * 20) * .3) / all * w; return { x, y: string(r, x) + 5 }; }));
  return { w, h, head, foot, cam, slot, places, spots, bulbs, lines: strings.map(y => `M-10 ${y}Q${w / 2} ${y + sag * 2} ${w + 10} ${y}`), middle: head + (h - head - foot) / 2, big: { width: Math.min(w * .86, 640), height: h - head - foot - (short ? 4 : 18) } };
}
