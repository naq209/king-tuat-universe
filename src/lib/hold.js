// Android opens its "save image" menu when a photo is held. Stop that one only:
// iOS is handled in base.css, and a mouse keeps its right-click menu.
export function startHold() {
  document.addEventListener('contextmenu', e => {
    if (e.pointerType !== 'mouse' && e.target.closest?.('img')) e.preventDefault();
  });
}
