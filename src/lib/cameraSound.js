// The camera's two sounds, made on the spot so there is nothing to download.
// Both take any audio context, a place to play into and a start time.
function hiss(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
const noises = new WeakMap();
function noise(ctx, type, frequency, q) {
  if (!noises.has(ctx)) noises.set(ctx, hiss(ctx));
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
  source.buffer = noises.get(ctx); source.loop = true;
  filter.type = type; filter.frequency.value = frequency; filter.Q.value = q;
  source.connect(filter);
  return [source, filter];
}
// A knock: up at once, gone within `length` seconds.
function knock(ctx, out, [source, last], at, loud, length) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(loud, at + .001);
  gain.gain.exponentialRampToValueAtTime(.0001, at + length);
  last.connect(gain).connect(out);
  source.start(at, source.buffer ? Math.random() : undefined); source.stop(at + length + .02);
}
function tone(ctx, from, to, at, length) {
  const osc = ctx.createOscillator();
  osc.type = 'triangle'; osc.frequency.setValueAtTime(from, at); osc.frequency.exponentialRampToValueAtTime(to, at + length);
  return [osc, osc];
}

// "Tách": the blades open and, a moment later, fall shut a little harder.
export function click(ctx, out, at) {
  [[0, .62, 3100], [.085, 1, 2300]].forEach(([later, loud, pitch]) => {
    knock(ctx, out, noise(ctx, 'bandpass', pitch, 1.1), at + later, loud * .9, .035);
    knock(ctx, out, noise(ctx, 'highpass', 5200, .7), at + later, loud * .28, .014);
    knock(ctx, out, tone(ctx, 260, 95, at + later, .05), at + later, loud * .5, .07);
  });
}

// The little motor pushing the paper out, straining and easing with the picture:
// `pushes` are the same [offset, part] steps that move the print.
export function motor(ctx, out, at, seconds, pushes) {
  const end = at + seconds, body = ctx.createGain(), low = ctx.createBiquadFilter();
  body.gain.setValueAtTime(0, at); body.gain.linearRampToValueAtTime(1, at + .05);
  body.gain.setValueAtTime(1, end - .07); body.gain.linearRampToValueAtTime(0, end);
  body.connect(out);
  low.type = 'lowpass'; low.frequency.value = 1500; low.connect(body);
  const speeds = pushes.slice(1).map(([offset, part], i) => [pushes[i][0], (part - pushes[i][1]) / (offset - pushes[i][0])]);
  const follow = (param, value) => { param.setValueAtTime(value(.5), at); speeds.forEach(([offset, speed]) => param.setTargetAtTime(value(speed), at + offset * seconds, .045)); };
  [[1, 'sawtooth', .13], [2.02, 'square', .045], [5.1, 'triangle', .07]].forEach(([times, type, loud]) => {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; gain.gain.value = loud;
    follow(osc.frequency, speed => times * (92 + 46 * speed));
    osc.connect(gain).connect(low); osc.start(at); osc.stop(end + .02);
  });
  // Teeth of the gears, then paper sliding through the slot.
  const [teeth, teethOut] = noise(ctx, 'bandpass', 1900, 2.5), chop = ctx.createGain(), beat = ctx.createOscillator(), depth = ctx.createGain();
  chop.gain.value = .13; depth.gain.value = .13; beat.type = 'square';
  follow(beat.frequency, speed => 24 + 16 * speed);
  beat.connect(depth).connect(chop.gain); teethOut.connect(chop).connect(body);
  const [paper, paperOut] = noise(ctx, 'bandpass', 5200, .8), slide = ctx.createGain();
  follow(slide.gain, speed => .035 * speed);
  paperOut.connect(slide).connect(body);
  [teeth, beat, paper].forEach(source => { source.start(at); source.stop(end + .02); });
  knock(ctx, out, noise(ctx, 'bandpass', 1500, 1.4), end - .02, .4, .03);
}

/* ---- Playing them ---- */
const KEY = 'kt-camera-muted', LOUD = .42;
let live = null, playing = null;
export const isMuted = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export function setMuted(muted) {
  try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch { /* private mode */ }
  if (live) live.master.gain.setTargetAtTime(muted ? 0 : LOUD, live.ctx.currentTime, .015);
}
// Ready before the first press, so that pressing does not have to wait for it.
export function prepare() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (live || !Context) return;
  try {
    const ctx = new Context({ latencyHint: 'interactive' }), master = ctx.createGain();
    master.gain.value = isMuted() ? 0 : LOUD;
    master.connect(ctx.destination);
    noises.set(ctx, hiss(ctx));
    live = { ctx, master };
  } catch { /* no sound on this device */ }
}
// Browsers only let sound start inside a press.
export const wake = () => { prepare(); if (live && live.ctx.state !== 'running') live.ctx.resume().catch(() => {}); };
export function play(sound, delay = 0, ...rest) {
  if (!live || isMuted()) return;
  playing = live.ctx.createGain(); playing.connect(live.master);
  sound(live.ctx, playing, live.ctx.currentTime + .005 + delay, ...rest);
}
export function hush() {
  if (!live) return;
  playing?.gain.setTargetAtTime(0, live.ctx.currentTime, .03);
  const { ctx } = live;
  setTimeout(() => { if (!awake) ctx.suspend?.().catch(() => {}); }, 300);
}
let awake = 0;
// Between visits the audio device is let go, which saves a phone's battery.
export function visit() { awake += 1; prepare(); return () => { awake -= 1; hush(); }; }
