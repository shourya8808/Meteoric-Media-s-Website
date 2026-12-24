/* Paste your Calendly (or other booking) link between the quotes.
   While it is empty, every "Book a call" button opens an email instead. */
const BOOKING_URL = '';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 900px)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (v, a, b) => clamp((v - a) / (b - a));
const ease = t => 1 - (1 - t) ** 3, inout = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
if (BOOKING_URL) $$('[data-book]').forEach(a => { a.href = BOOKING_URL; a.target = '_blank'; a.rel = 'noopener'; });
$('#year').textContent = new Date().getFullYear();

/* ---------- Film: a picture that starts as brand halftone dots and resolves into the real footage ---------- */
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;
uniform sampler2D u;uniform vec2 res,tex,org,m;uniform float rev,cell,ms,dim,time,fy;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 cov(vec2 p){float s=max(res.x/tex.x,res.y/tex.y);vec2 f=vec2(.5,fy);return ((p-res*f)/s+tex*f)/tex;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),id=floor(p/cell),c=(id+.5)*cell;
 float d=distance(c,org*res)/length(res),t=smoothstep(0.,1.,(rev*1.85-d*1.05-h(id)*.35)/.45);
 t*=1.-ms*(1.-smoothstep(.25,1.,distance(c,m)/(cell*13.)));
 float q=cell*.25;
 vec3 a=(texture2D(u,cov(c+vec2(q,q))).rgb+texture2D(u,cov(c+vec2(-q,q))).rgb+texture2D(u,cov(c+vec2(q,-q))).rgb+texture2D(u,cov(c-vec2(q,q))).rgb)*.25;
 float L=dot(a,vec3(.3,.59,.11));L=pow(clamp(L*1.35-.03,0.,1.),.85);
 float r=mix(sqrt(L)*.46,.76,t*t)*cell,k=1.-smoothstep(r-.9,r+.9,distance(p,c));
 vec3 f=texture2D(u,cov(p)).rgb,o=mix(vec3(mix(.5,1.,L)),f,smoothstep(.2,.85,t))*k;
 o+=(h(p+fract(time)*61.)-.5)*.035*smoothstep(.0,.1,dot(o,vec3(1.)));
 gl_FragColor=vec4(o*dim,1.);}`;
const films = new Map();
class Film {
  constructor(el) {
    this.el = el; this.d = el.dataset; this.rev = 0; this.to = 0; this.speed = 1.1; this.org = [.5, .5]; this.m = [-9999, -9999]; this.ms = 0; this.on = false; this.dirty = true; this.cut = -1;
    this.dim = +(this.d.dim || 1); this.imgs = {};
    const cv = this.cv = document.createElement('canvas'), gl = this.gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (this.d.video) { const v = this.v = document.createElement('video'); v.muted = v.playsInline = true; v.loop = !('scrub' in this.d); v.preload = 'none'; v.setAttribute('aria-hidden', 'true'); }
    if (!gl) { const i = new Image(); i.src = `assets/media/${this.d.img}.webp`; i.alt = ''; el.append(i); return; }
    el.append(cv);
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    this.u = {}; for (const n of ['res', 'tex', 'org', 'm', 'rev', 'cell', 'ms', 'dim', 'time', 'fy']) this.u[n] = gl.getUniformLocation(pr, n);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    new ResizeObserver(() => this.size()).observe(el);
  }
  size() { const s = Math.min(devicePixelRatio || 1, 2), w = this.el.clientWidth, h = this.el.clientHeight, k = Math.min(1, 2560 / (w * s)); this.k = s * k; this.cv.width = Math.max(1, w * this.k); this.cv.height = Math.max(1, h * this.k); this.gl.viewport(0, 0, this.cv.width, this.cv.height); this.dirty = true; }
  load(n) { return this.imgs[n] ||= new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = `assets/media/${n}.webp`; }); }
  put(src, w, h) { const gl = this.gl; try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); this.tex = [w, h]; this.dirty = true; } catch { /* keep the last good frame */ } }
  async show(n, x = .5, y = .5) { this.name = n; const i = await this.load(n); if (this.name !== n || this.live) return; this.put(i, i.naturalWidth, i.naturalHeight); this.org = [x, y]; if (!calm) this.rev = 0; }
  start() { if (this.started || !this.gl) return; this.started = true; if (!this.name) this.show(this.d.img); if (this.d.imgs) this.d.imgs.split(',').forEach(n => this.load(n)); if (this.v && !calm) { const wide = this.d.wide && innerWidth * devicePixelRatio > 2000; const url = `assets/media/${wide ? this.d.wide : this.d.video}.mp4`, go = u => { this.v.src = u; this.v.preload = 'auto'; this.v.load(); if (this.on && !('scrub' in this.d)) this.v.play().catch(() => {}); };
    /* scrubbed film is fetched whole, so seeking never waits on the network */
    if ('scrub' in this.d) fetch(url).then(r => r.blob()).then(b => go(URL.createObjectURL(b))).catch(() => go(url)); else go(url); } }
  frame(dt, t) {
    if (!this.gl) return;
    const v = this.v;
    if (v && !calm && v.readyState >= 2 && !v.seeking && v.currentTime !== this.at) {
      this.at = v.currentTime; this.live = true; this.put(v, v.videoWidth, v.videoHeight);
      if (this.d.cuts) { const c = this.d.cuts.split(',').map(Number), i = c.filter(x => x <= this.at + .02).length - 1; if (this.cut >= 0 && i !== this.cut && this.to === 1) { this.rev = .2; this.org = [.2 + Math.random() * .6, .3 + Math.random() * .4]; } this.cut = i; }
    }
    if (calm) this.rev = 1; else if (this.rev !== this.to) { const s = dt * this.speed; this.rev += clamp(this.to - this.rev, -s, s); this.dirty = true; }
    if (this.ms > .001 && !calm) { this.ms *= .965; this.dirty = true; }
    if (!this.tex || !this.dirty) return; this.dirty = false;
    const gl = this.gl, u = this.u, W = this.cv.width, H = this.cv.height;
    gl.uniform2f(u.res, W, H); gl.uniform2f(u.tex, ...this.tex); gl.uniform2f(u.org, ...this.org); gl.uniform2f(u.m, ...this.m); gl.uniform1f(u.rev, this.rev); gl.uniform1f(u.cell, Math.max(5, Math.max(W, H * .9) / 170)); gl.uniform1f(u.ms, this.ms); gl.uniform1f(u.dim, this.dim); gl.uniform1f(u.fy, +(this.d.fy ?? .5)); gl.uniform1f(u.time, t % 9); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
$$('.film').forEach(el => films.set(el, new Film(el)));
const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) films.get(e.target).start(); }), { rootMargin: '120% 0px' });
const seen = new IntersectionObserver(es => es.forEach(e => { const f = films.get(e.target); f.on = e.isIntersecting; if (f.v && !('scrub' in f.d) && !calm) f.on ? f.v.play().catch(() => {}) : f.v.pause(); }));
films.forEach((f, el) => { near.observe(el); seen.observe(el); });
const film = s => films.get($(s));
let prev = 0;
(function loop(ms) { const t = ms / 1000, dt = Math.min(.05, t - prev); prev = t; films.forEach(f => { if (f.on) f.frame(dt, t); }); requestAnimationFrame(loop); })(0);
/* Films that simply resolve when you reach them */
const arrive = (sel, at = .35) => { const f = film(sel); new IntersectionObserver(([e]) => { f.to = e.isIntersecting ? 1 : 0; }, { threshold: at }).observe($(sel)); };

/* ---------- Opening ---------- */
{
  const hero = $('.hero'), f = film('.hero .film'); f.speed = .62;
  requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('in')));
  setTimeout(() => { f.ready = true; f.to = 1; }, calm ? 0 : 1250);
  hero.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = f.cv.getBoundingClientRect(); f.m = [(e.clientX - b.left) * f.k, (e.clientY - b.top) * f.k]; f.ms = 1; });
}
arrive('.closing .film', .4); film('.closing .film').speed = .6;

/* ---------- Navigation ---------- */
const nav = $('#nav'), burger = $('.burger');
const menu = o => { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); document.documentElement.style.overflow = o ? 'hidden' : ''; };
burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
$$('#menu a').forEach(a => a.addEventListener('click', () => menu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });

/* ---------- Services: one panel comes alive at a time ---------- */
{
  const panels = $$('.panel'), fs = panels.map(p => films.get($('.film', p)));
  const open = i => { panels.forEach((p, j) => { p.classList.toggle('open', i === j); $('button', p).setAttribute('aria-expanded', i === j); if (!phone.matches) { fs[j].to = i === j ? 1 : 0; } }); };
  panels.forEach((p, i) => {
    p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !phone.matches) open(i); });
    p.addEventListener('click', () => { if (!phone.matches) open(i); }); $('button', p).addEventListener('focus', () => { if (!phone.matches) open(i); });
    new IntersectionObserver(([e]) => { if (phone.matches) fs[i].to = e.isIntersecting ? 1 : 0; }, { threshold: .45 }).observe(p);
  });
  open(0);
}

/* ---------- Words that light up ---------- */
const lit = $('.lit'); lit.innerHTML = lit.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' '); const words = $$('span', lit);

/* ---------- One episode: a sound wave that comes apart into the things you post ---------- */
const pieces = (() => {
  const cv = $('.pieces'), c = cv.getContext('2d'), pics = ['p-dist', 'mic', 'pad', 'fly', 'lift', 'p-launch', 'limb'], pos = [[.36, .5], [.5, .42], [.55, .5], [.5, .5], [.5, .6], [.5, .5], [.5, .5]];
  let dots = [], frames = [], W, H, k, imgs = [], ready = false, last = 0;
  const spec = [...Array(5)].map(() => [18, 32]).concat([[40, 22], [40, 22], [24, 31]]);
  const moments = [.08, .27, .46, .63, .86, .18, .73];
  const amp = i => .1 + .9 * Math.abs(Math.sin(i * .31) * Math.cos(i * .083 + .5)) * (.45 + .55 * Math.abs(Math.sin(i * 1.7 + 1)));
  function layout() {
    k = Math.min(devicePixelRatio || 1, 2, 2560 / innerWidth); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * k; cv.height = H * k; c.setTransform(k, 0, 0, k, 0, 0);
    const g = parseFloat(getComputedStyle(document.documentElement).fontSize) * .9, pad = Math.max(20, W * .032), full = W - pad * 2; frames = [];
    if (W > 900) {
      const h = Math.min(H * .5, (full - 6 * g) / 4.62), y = H * .4, v = h * 9 / 16, hh = (h - g) / 2, hw = hh * 16 / 9; let x = pad; const scale = (full - 6 * g - (v * 5 + hw + h * .775)) / 1; const extra = Math.max(0, scale) / 6;
      for (let i = 0; i < 5; i++) { frames.push([x, y, v, h]); x += v + g + extra; } frames.push([x, y, hw, hh], [x, y + hh + g, hw, hh]); x += hw + g + extra; frames.push([x, y, h * .775, h]);
    } else {
      const top = H * .33, v = (full - g * 2) / 3 * .82, h = v * 16 / 9; const sx = (full - 3 * v - 2 * g) / 2; for (let i = 0; i < 3; i++) frames.push([pad + sx * 0 + i * (v + g + sx), top, v, h]);
      const y2 = top + h + g, v2 = v * .74, h2 = v2 * 16 / 9; frames.push([pad, y2, v2, h2], [pad + v2 + g, y2, v2, h2]); const x3 = pad + 2 * (v2 + g), hw = (full - 2 * (v2 + g)) * .56, pw = full - 2 * (v2 + g) - hw - g, hh = (h2 - g) / 2; frames.push([x3, y2, hw, Math.min(hh, hw * .62)], [x3, y2 + hh + g, hw, Math.min(hh, hw * .62)], [x3 + hw + g, y2, pw, h2]);
    }
    /* targets, one dot per halftone cell in each frame */
    const T = []; frames.forEach(([x, y, w, h], f) => { const [nx, ny] = spec[f]; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) T.push([x + (i + .5) * w / nx, y + (j + .5) * h / ny, tone(f, i, j, nx, ny), f, w / nx]); });
    /* sources, columns of dots that draw the hour */
    const per = W > 900 ? 34 : 34, step = full / Math.ceil(T.length / per * 1.9), S = [], midY = H * .58, cols = Math.floor(full / step), a = []; let sum = 0; for (let i = 0; i < cols; i++) { a[i] = amp(i * 190 / cols); sum += a[i]; }
    const f = T.length / sum; let carry = 0; for (let i = 0; i < cols; i++) { const want = a[i] * f + carry, n = Math.round(want); carry = want - n; const hgt = H * (W > 900 ? .36 : .26) * a[i]; for (let j = 0; j < n; j++) S.push([pad + (i + .5) * step, midY + ((j + .5) / Math.max(1, n) - .5) * hgt, i / cols]); }
    while (S.length < T.length) S.push(S[(S.length * 7) % S.length].slice());
    /* give each frame the dots nearest to its moment, so pieces visibly leave from where they were said */
    const free = S.slice(0, T.length).map((s, i) => ({ s, i, u: 0 })), byF = frames.map((_, f) => T.filter(t => t[3] === f)); dots = [];
    byF.forEach((ts, f) => { let pool; if (f < 7) { const m = moments[f]; pool = free.filter(o => !o.u).sort((p, q) => Math.abs(p.s[2] - m) - Math.abs(q.s[2] - m)).slice(0, ts.length); } else pool = free.filter(o => !o.u).slice(0, ts.length); pool.forEach(o => { o.u = 1; }); pool.sort((p, q) => p.s[0] - q.s[0] || p.s[1] - q.s[1]); ts.sort((p, q) => p[0] - q[0] || p[1] - q[1]); ts.forEach((t, i) => { const s = pool[i].s, core = f < 7 && Math.abs(s[2] - moments[f]) < (f < 5 ? .013 : .03); dots.push([s[0], s[1], t[0], t[1], t[2], f, t[4], core, Math.random()]); }); });
    ready = true; draw(last);
  }
  const lum = {};
  function tone(f, i, j, nx, ny) {
    if (f === 7) { if (j < 1 || j > ny - 2 || i < 2 || i > nx - 3) return .07; if (j < 5) return (j === 2 && i < 18) || (j === 4 && i < 13) ? 1 : .07; if (j < 14) return j > 6 && j < 13 ? .55 : .07; return j % 2 === 0 && i < 20 - ((j * 7) % 5) ? .5 : .07; }
    const d = lum[f]; if (!d) return .4; return d[j * nx + i];
  }
  const rect = (im, w, h, f) => { const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), z = f === 1 ? 1.25 : 1, sw = w / s / z, sh = h / s / z; return [(im.naturalWidth - sw) * pos[f][0], (im.naturalHeight - sh) * pos[f][1], sw, sh]; };
  function draw(p) {
    last = p; if (!ready) return; c.clearRect(0, 0, W, H); const born = calm ? 1 : span(p, 0, .1), dimmed = span(p, .22, .32), fly = span(p, .42, .74), fin = span(p, .78, .92), base = Math.max(1.6, W / 720);
    if (fin < 1) for (const [sx, sy, tx, ty, tn, f, cw, core, r] of dots) {
      const e = inout(clamp(fly * 1.5 - (f * .055 + r * .16))), a0 = core ? 1 : 1 - dimmed * .84, al = (a0 + (Math.max(.1, tn) - a0) * e) * (1 - fin * .9); if (born < 1 && sx / W > born * 1.1) continue;
      const s0 = core ? base * (1 + dimmed * .5) : base, s = s0 + (cw * Math.sqrt(tn) * .92 - s0) * e, arc = Math.sin(e * Math.PI) * (r - .5) * H * .16; c.globalAlpha = al; c.fillStyle = '#fff'; const x = sx + (tx - sx) * e, y = sy + (ty - sy) * e + arc; if (s < 2.2) c.fillRect(x - s / 2, y - s / 2, s, s); else { c.beginPath(); c.arc(x, y, s / 2, 0, 6.283); c.fill(); }
    }
    if (fin > 0) frames.forEach(([x, y, w, h], f) => { const a = ease(clamp(fin * 1.7 - f * .1)); if (!a) return; c.globalAlpha = a; c.save(); c.beginPath(); c.roundRect(x, y, w, h, Math.min(w, h) * .05); c.clip();
      if (f < 7) { if (imgs[f]) c.drawImage(imgs[f], ...rect(imgs[f], w, h, f), x, y, w, h); const g = c.createLinearGradient(0, y + h * .5, 0, y + h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); c.fillStyle = g; c.fillRect(x, y, w, h); }
      else { c.fillStyle = '#f3f3f1'; c.fillRect(x, y, w, h); const u = w / 24; if (imgs[3]) c.drawImage(imgs[3], ...rect(imgs[3], w - 4 * u, h * .27, 3), x + 2 * u, y + h * .24, w - 4 * u, h * .27); c.fillStyle = '#0a0a0a'; c.fillRect(x + 2 * u, y + h * .07, u * 17, u * 1.25); c.fillRect(x + 2 * u, y + h * .14, u * 11, u * 1.25); c.fillStyle = '#b9b9b6'; for (let i = 0; i < 9; i++) c.fillRect(x + 2 * u, y + h * (.565 + i * .043), u * (20 - (i * 7) % 5 - (i === 8 ? 8 : 0)), u * .45); }
      c.restore(); });
    if (fin > .3) { c.globalAlpha = span(fin, .4, 1); c.fillStyle = '#fff'; const fs = Math.max(12, Math.min(W > 900 ? 60 : 14, frames[0][2] * .105)); c.font = `500 ${fs}px Inter, sans-serif`; c.textBaseline = 'alphabetic'; const cap = ['0:42', '0:58', '0:31', '0:47', '1:04', '8:12', '9:47']; cap.forEach((t, f) => { const [x, y, w, h] = frames[f]; c.fillText(t, x + fs * .8, y + h - fs * .85); }); }
    c.globalAlpha = 1;
  }
  const load = () => Promise.all(pics.map((n, f) => new Promise(r => { const i = new Image(); i.onload = () => { imgs[f] = i; const [nx, ny] = spec[f], o = document.createElement('canvas'); o.width = nx; o.height = ny; const x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(i, ...rect(i, nx, ny, f), 0, 0, nx, ny); const d = x.getImageData(0, 0, nx, ny).data; lum[f] = Array.from({ length: nx * ny }, (_, q) => clamp((d[q * 4] * .3 + d[q * 4 + 1] * .59 + d[q * 4 + 2] * .11) / 255 * 1.35)); r(); }; i.onerror = r; i.src = `assets/media/${n}.webp`; }))).then(layout);
  let begun = false; new IntersectionObserver(([e], o) => { if (e.isIntersecting && !begun) { begun = true; o.disconnect(); load(); } }, { rootMargin: '150% 0px' }).observe(cv);
  addEventListener('resize', () => { if (begun && cv.clientWidth !== W) layout(); });
  return { draw };
})();

/* ---------- Scroll ---------- */
const prog = el => { const b = el.getBoundingClientRect(); return clamp(-b.top / (b.height - innerHeight)); }, close = el => { const b = el.getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0; };
const say = $('.say'), launch = $('.launch'), pod = $('.pod'), lf = film('.launch .film'), beats = $$('.beat'), heads = $$('.pod-copy h2'), pfoot = $('.pod-foot'), cn = $('.clock-n'), cl = $('.clock-l');
let lastY = scrollY, want = 0; lf.speed = 9;
function onScroll() {
  const y = scrollY; nav.classList.toggle('solid', y > innerHeight * .9); if (Math.abs(y - lastY) > 6) { nav.classList.toggle('away', y > lastY && y > 200 && !nav.classList.contains('open')); lastY = y; }
  if (close(say)) { const p = span(prog(say), .02, .86); words.forEach((w, i) => w.classList.toggle('on', calm || (i + .5) / words.length < p)); }
  if (close(launch) || !want) {
    const p = prog(launch); want = p; if (!calm) { lf.to = .16 + .84 * span(p, .2, .42); }
    const w = [[-.1, .29], [.36, .63], [.7, 1.2]]; beats.forEach((b, i) => { const a = span(p, w[i][0], w[i][0] + .06), z = span(p, w[i][1] - .06, w[i][1]); b.style.setProperty('--o', (Math.min(a, 1 - z)).toFixed(3)); b.style.setProperty('--d', z > 0 ? -1 : 1); });
    if (p < .34) { const n = Math.round(14 - 14 * span(p, .02, .32)); cn.textContent = n; cl.textContent = n === 1 ? 'day to launch' : 'days to launch'; } else if (p < .66) { cn.textContent = 'Live'; cl.textContent = ''; } else { const n = Math.max(1, Math.round(14 * span(p, .66, .97))); cn.textContent = n; cl.textContent = n === 1 ? 'day after' : 'days after'; }
  }
  if (close(pod)) { const p = prog(pod), i = p < .2 ? 0 : p < .42 ? 1 : p < .74 ? 2 : 3; heads.forEach((h, j) => { h.classList.toggle('on', j === i); h.classList.toggle('past', j < i); }); pfoot.classList.toggle('on', p > .86); pieces.draw(calm ? 1 : p); }
}
let queued = false; const ask = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; onScroll(); }); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); onScroll();
/* The launch film is scrubbed by scroll, with a little inertia */
{ let cur = 0; const v = lf.v; const step = () => { if (lf.on && !calm && v.readyState >= 1 && v.duration) { cur += (want - cur) * .14; const t = clamp(cur, 0, .999) * v.duration; if (!v.seeking && Math.abs(t - v.currentTime) > .02) v.currentTime = t; } requestAnimationFrame(step); }; step(); }

/* ---------- Who it is for ---------- */
{ const f = film('.who .film'), li = $$('.who li'), names = f.d.imgs.split(','); arrive('.who .film', .25); f.speed = .95; const on = i => { if (li[i].classList.contains('on')) return; li.forEach((l, j) => l.classList.toggle('on', i === j)); f.show(names[i], .3, .8); }; li.forEach((l, i) => { l.addEventListener('pointerenter', () => on(i)); l.addEventListener('focus', () => on(i)); l.addEventListener('click', () => on(i)); }); }

/* ---------- What happens after you call ---------- */
{ const how = $('.how'), f = film('.how .film'), li = $$('.steps li'), names = f.d.imgs.split(','); arrive('.how .film', .25); f.speed = .95; let i = 0, timer = 0; const go = (n, hold) => { i = n; li.forEach((l, j) => { l.classList.toggle('on', j === n); $('button', l).setAttribute('aria-expanded', j === n); }); f.show(names[n], .1, .6); if (hold) { clearInterval(timer); how.classList.add('held'); } }; li.forEach((l, n) => { $('button', l).setAttribute('aria-expanded', n === 0); $('button', l).addEventListener('click', () => go(n, true)); }); new IntersectionObserver(([e]) => { clearInterval(timer); if (e.isIntersecting && !how.classList.contains('held') && !calm) { go(i); timer = setInterval(() => go((i + 1) % li.length), 6000); } }, { threshold: .4 }).observe(how); }

/* ---------- Copy email, reveals ---------- */
$('#copy').addEventListener('click', async e => { const l = $('span', e.currentTarget), m = e.currentTarget.dataset.email, set = t => { l.textContent = t; l.dataset.t = t; }; try { await navigator.clipboard.writeText(m); set('Email copied'); setTimeout(() => set('Copy our email'), 2200); } catch { set(m); } });
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('.who h2, .ways > h2, .ways article, .how h2, .promise > *, .faq > *, .closing-copy').forEach(t => { t.classList.add('rv'); if (t.matches('article, .promise p')) t.style.setProperty('--n', [...t.parentNode.children].indexOf(t)); io.observe(t); });
