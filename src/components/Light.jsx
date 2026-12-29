import React from 'react';

// Everything here is moved by lib/scroll.js and drawn by lib/light.js.
// Glass over a photo: `beam` goes by as the page scrolls, `glare` follows the
// pointer (lib/motion.js). `glints` adds the sparks running along a card's gold line.
export const Shine = ({ glints = false }) => (
  <>
    <span className="shine" aria-hidden="true"><i className="beam" /><i className="glare" /></span>
    {glints && <span className="glints" aria-hidden="true"><i className="glint-top" /><i className="glint-bottom" /></span>}
  </>
);
// Highlight on a solid object: gold, leather, a camera.
export const Sheen = () => <span className="sheen" aria-hidden="true"><i /></span>;

// Sunlight in the air of a dark section. It stays with the screen while its
// section passes, and its shafts slide over each other.
export const Sun = () => <span className="sun" aria-hidden="true"><span><i /><i /></span></span>;
// The same sun fallen on a pale wall.
export const WindowLight = () => <span className="window-light" aria-hidden="true"><i /></span>;

// Dust in the sunlight, at several depths: big specks are near and move furthest.
const SPECKS = [[4, 9, 11, 260], [91, 16, 6, 150], [50, 22, 4, -90], [94, 37, 15, 340], [2.5, 44, 5, 130], [57, 52, 4, -70], [93, 63, 7, 190], [5, 72, 13, 320], [46, 80, 5, 110], [90, 90, 9, 240], [22, 5, 5, 170], [34, 14, 8, 230], [12, 28, 4, -110], [70, 45, 5, 140], [28, 62, 6, 210], [76, 84, 4, -80]];
export const Specks = ({ few = false }) => (
  <span className="specks" aria-hidden="true">
    {(few ? SPECKS.filter((_, i) => i % 2 === 0) : SPECKS).map(([x, y, size, by]) => <i key={y} className="speck" data-by={by} style={{ left: `${x}%`, top: `${y}%`, width: size, height: size }} />)}
  </span>
);
