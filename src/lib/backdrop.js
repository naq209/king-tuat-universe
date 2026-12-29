import { reducedMotion } from './hooks.js';

/* The ground of the whole page: dark silk in the site's champagne and umber,
   folding slowly on itself. The pointer stirs it where it is, in real time: the
   folds turn around it, are dragged along when it moves fast and catch its light;
   a press sends a ring out through the cloth. Scrolling lets the silk drift by.
   Drawn by one small shader at a reduced resolution, and stopped whenever it
   cannot be seen (a hidden tab, or a full-screen view covering the page). */

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform vec2 uVel;uniform float uNear;uniform float uScroll;uniform vec3 uRipple;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<4;i++){v+=a*noise(p);p=r*p*2.03+11.7;a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;
  vec2 p=(uv-.5)*vec2(asp,1.),m=(uMouse-.5)*vec2(asp,1.),d=p-m;
  float speed=length(uVel),near=exp(-dot(d,d)*(7.-min(speed,1.)*3.))*uNear;
  // The cloth turns around the pointer and is pulled along behind it.
  float a=near*(.85+min(speed,2.)*1.6),c=cos(a),s=sin(a);
  p=m+mat2(c,-s,s,c)*d-uVel*near*.3;
  // A ring running out from the last press.
  float age=uTime-uRipple.z,rl=length(p-(uRipple.xy-.5)*vec2(asp,1.)),front=rl-age*.6;
  float wave=age>0.?sin(front*30.)*exp(-front*front*40.)*exp(-age*1.5):0.;
  p+=(p-(uRipple.xy-.5)*vec2(asp,1.))/max(rl,.001)*wave*.02;
  p.y-=uScroll;
  float t=uTime*.045;
  vec2 q=vec2(fbm(p*1.4+vec2(0.,t)),fbm(p*1.4+vec2(5.2,1.3)-t));
  vec2 w=vec2(fbm(p*1.4+3.5*q+vec2(1.7,9.2)+t*1.3),fbm(p*1.4+3.5*q+vec2(8.3,2.8)-t*.9));
  float f=fbm(p*1.4+3.*w);
  float fold=pow(1.-abs(sin(f*9.+w.x*4.)),6.);
  vec3 ink=vec3(.012,.01,.008),umber=vec3(.12,.08,.036),gold=vec3(.86,.76,.58);
  vec3 col=mix(ink,umber,smoothstep(.22,.95,f*f*1.6+length(q)*.3));
  col+=gold*fold*(.04+.09*smoothstep(.3,.8,f));
  col+=gold*near*(.05+min(speed,1.5)*.08)+gold*fold*near*.3+gold*abs(wave)*.2;
  float v=smoothstep(1.3,.2,length((uv-.5)*vec2(asp*.8,1.)));
  col*=.5+.5*v;
  col+=(hash(gl_FragCoord.xy+fract(uTime))-.5)*(2./255.);
  gl_FragColor=vec4(col,1.);
}`;

function compile(gl) {
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

let begun = false;
export function startBackdrop() {
  if (begun) return;
  begun = true;
  const canvas = document.createElement('canvas');
  canvas.className = 'backdrop';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  const program = gl && compile(gl);
  if (!program) { canvas.remove(); document.documentElement.classList.add('no-backdrop'); return; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['uRes', 'uTime', 'uMouse', 'uVel', 'uNear', 'uScroll', 'uRipple'].map(n => [n, gl.getUniformLocation(program, n)]));

  // Pixels per CSS pixel. The silk is soft, so a fraction is plenty; it is lowered
  // further if the device struggles to keep up.
  let scale = Math.min(window.devicePixelRatio || 1, 2) * .5;
  const size = () => {
    const w = Math.max(1, Math.round(window.innerWidth * scale)), h = Math.max(1, Math.round(window.innerHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  };
  size();

  // The pointer as the silk feels it: a little behind the real one, with speed.
  const aim = { x: .5, y: .6 }, mouse = { x: .5, y: .6, vx: 0, vy: 0 };
  let near = 0, wantNear = 0, scroll = 0, ripple = [.5, .5, -10], clock = 0, last = 0, raf = 0, slow = 0, idleSince = 0;
  const still = reducedMotion();

  function frame(now) {
    raf = 0;
    const dt = Math.min(.05, (now - (last || now)) / 1000);
    last = now;
    clock += dt;
    if (dt > .028) { if (++slow > 40 && scale > .3) { scale *= .75; size(); slow = 0; } } else slow = Math.max(0, slow - 1);
    const follow = still ? 1 : 1 - Math.exp(-dt * 9), px = mouse.x, py = mouse.y;
    mouse.x += (aim.x - mouse.x) * follow; mouse.y += (aim.y - mouse.y) * follow;
    const fade = Math.exp(-dt * 4);
    mouse.vx = mouse.vx * fade + (dt ? (mouse.x - px) / dt : 0) * (1 - fade);
    mouse.vy = mouse.vy * fade + (dt ? (mouse.y - py) / dt : 0) * (1 - fade);
    near += (wantNear - near) * (1 - Math.exp(-dt * 3));
    const wantScroll = window.scrollY / Math.max(1, window.innerHeight) * .22;
    scroll += (wantScroll - scroll) * (1 - Math.exp(-dt * 5));
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uTime, still ? 12 : clock);
    gl.uniform2f(u.uMouse, mouse.x, mouse.y);
    gl.uniform2f(u.uVel, mouse.vx * (canvas.width / canvas.height), mouse.vy);
    gl.uniform1f(u.uNear, near);
    gl.uniform1f(u.uScroll, scroll);
    gl.uniform3f(u.uRipple, ripple[0], ripple[1], ripple[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Pointer gone quiet for a while: let the hover light fade, keep the silk moving.
    if (now - idleSince > 2500) wantNear = Math.min(wantNear, .55);
    if (!still) go();
  }
  const visible = () => !document.hidden && !document.documentElement.classList.contains('is-locked');
  const go = () => { if (!raf && visible()) raf = requestAnimationFrame(frame); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; last = 0; };
  const once = () => { if (!raf) raf = requestAnimationFrame(frame); };

  const point = e => {
    aim.x = e.clientX / window.innerWidth; aim.y = 1 - e.clientY / window.innerHeight;
    wantNear = 1; idleSince = performance.now();
    if (still) once();
  };
  window.addEventListener('pointermove', point, { passive: true });
  window.addEventListener('pointerdown', e => { point(e); ripple = [aim.x, aim.y, clock]; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { wantNear = 0; }, { passive: true });
  window.addEventListener('blur', () => { wantNear = 0; });
  window.addEventListener('resize', () => { size(); if (still) once(); });
  if (still) window.addEventListener('scroll', once, { passive: true });
  document.addEventListener('visibilitychange', () => (visible() ? go() : stop()));
  new MutationObserver(() => (visible() ? go() : stop())).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); });
  canvas.addEventListener('webglcontextrestored', () => window.location.reload());
  once(); // one frame even behind the welcome cover, so the shader is ready when it opens
  requestAnimationFrame(() => canvas.classList.add('is-on'));
}
