/* Paste your Calendly (or other booking) link between the quotes.
   While it is empty, every "Book a call" button opens an email instead. */
const BOOKING_URL = '';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(max-width: 900px)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), span = (v, a, b) => clamp((v - a) / (b - a));
const ease = t => 1 - (1 - t) ** 3, inout = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

/* Everything a page starts is registered here, so moving to another page can stop it cleanly */
let page = null;
const on = (el, ev, fn, opt = {}) => el.addEventListener(ev, fn, { ...opt, signal: page.ac.signal });
const see = (el, fn, opt) => { const io = new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting, e)), opt); io.observe(el); page.obs.push(io); };
const tick = fn => page.ticks.push(fn);
let prev = 0, lastScroll = 0, velocity = 0;
(function loop(ms) { const t = ms / 1000, dt = Math.min(.05, t - prev); prev = t; velocity += ((scrollY - lastScroll) - velocity) * .12; lastScroll = scrollY; if (page) for (const f of page.ticks) f(dt, t); requestAnimationFrame(loop); })(0);

/* ---------- Film: a picture that starts as brand halftone dots and resolves into the real footage.
   One WebGL context draws every film on the page and hands each its frame. ---------- */
const FRAG = `precision highp float;
uniform sampler2D u;uniform vec2 res,tex,org,m;uniform float rev,cell,ms,dim,time,fy,zoom;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 cov(vec2 p){float s=max(res.x/tex.x,res.y/tex.y)*zoom;vec2 f=vec2(.5,fy);return ((p-res*f)/s+tex*f)/tex;}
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
const lens = (() => {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram(); cv.width = cv.height = 16;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = {}; for (const n of ['res', 'tex', 'org', 'm', 'rev', 'cell', 'ms', 'dim', 'time', 'fy', 'zoom']) u[n] = gl.getUniformLocation(pr, n);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  return {
    texture() { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); return t; },
    free(t) { gl.deleteTexture(t); },
    upload(t, src) { gl.bindTexture(gl.TEXTURE_2D, t); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); return true; } catch { return false; } },
    draw(f, W, H, t) {
      if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, H); }
      gl.viewport(0, 0, W, H); gl.bindTexture(gl.TEXTURE_2D, f.t);
      gl.uniform2f(u.res, W, H); gl.uniform2f(u.tex, ...f.tex); gl.uniform2f(u.org, ...f.org); gl.uniform2f(u.m, ...f.m); gl.uniform1f(u.rev, f.rev); gl.uniform1f(u.cell, f.cell); gl.uniform1f(u.ms, f.ms); gl.uniform1f(u.dim, f.dim); gl.uniform1f(u.time, t % 9); gl.uniform1f(u.fy, f.fy); gl.uniform1f(u.zoom, f.zoom); gl.drawArrays(gl.TRIANGLES, 0, 3);
      f.ctx.drawImage(cv, 0, cv.height - H, W, H, 0, 0, W, H);
    },
  };
})();
const stills = {}, still = n => stills[n] ||= new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => { delete stills[n]; }; i.src = `assets/media/${n}.webp`; });
class Film {
  constructor(el) {
    const d = this.d = el.dataset; Object.assign(this, { el, rev: 0, to: 0, speed: +(d.speed || 1.1), org: [.5, .5], m: [-9999, -9999], ms: 0, dirty: true, cut: -1, dim: +(d.dim || 1), fy: +(d.fy ?? .5), zoom: 1, cell: 8, seed: Math.random() * 9 });
    if (!lens) { const i = new Image(); i.src = `assets/media/${d.img}.webp`; i.alt = ''; el.append(i); return; }
    this.cv = document.createElement('canvas'); this.ctx = this.cv.getContext('2d', { alpha: false }); el.prepend(this.cv); this.t = lens.texture();
    if (d.video) { const v = this.v = document.createElement('video'); v.muted = v.playsInline = true; v.loop = !('scrub' in d); v.preload = 'none'; }
    const ro = new ResizeObserver(() => this.size()); ro.observe(el); page.obs.push(ro);
    see(el, x => { if (x) this.start(); }, { rootMargin: '120% 0px' });
    see(el, x => { this.on = x; if (this.v && !this.v.loop) return; if (this.v && !calm) x ? this.v.play().catch(() => {}) : this.v.pause(); });
    if (d.arrive) see(el, x => { this.to = x ? +(d.hold || 1) : 0; }, { threshold: +d.arrive });
    tick((dt, t) => { if (this.on) this.frame(dt, t); });
  }
  size() { const s = Math.min(devicePixelRatio || 1, 2), w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.k = s * Math.min(1, 2560 / (w * s)); this.cv.width = Math.round(w * this.k); this.cv.height = Math.round(h * this.k); this.cell = Math.max(5, Math.min(Math.max(this.cv.width, this.cv.height * .9) / (w < innerWidth * .4 ? 84 : 170), 18 * this.k)); this.dirty = true; }
  async show(n, x = .5, y = .5) { this.name = n; const i = await still(n); if (this.name !== n || this.live) return; if (lens.upload(this.t, i)) { this.tex = [i.naturalWidth, i.naturalHeight]; this.dirty = true; } this.org = [x, y]; if (!calm) this.rev = 0; }
  start() {
    if (this.started) return; this.started = true; if (!this.name) this.show(this.d.img); if (this.d.imgs) this.d.imgs.split(',').forEach(still);
    if (!this.v || calm) return; const scrub = 'scrub' in this.d, url = `assets/media/${this.d.wide && innerWidth * devicePixelRatio > 2000 ? this.d.wide : this.d.video}.mp4`;
    const go = u => { this.v.src = u; this.v.preload = 'auto'; this.v.load(); if (this.on && !scrub) this.v.play().catch(() => {}); };
    /* scrubbed film is fetched whole, so seeking never waits on the network */
    if (scrub) fetch(url).then(r => r.blob()).then(b => go(URL.createObjectURL(b))).catch(() => go(url)); else go(url);
  }
  frame(dt, t) {
    const v = this.v;
    if (v && !calm && v.readyState >= 2 && !v.seeking && v.currentTime !== this.at) {
      this.at = v.currentTime; if (lens.upload(this.t, v)) { this.live = true; this.tex = [v.videoWidth, v.videoHeight]; this.dirty = true; }
      if (this.d.cuts) { const i = this.d.cuts.split(',').filter(x => +x <= this.at + .02).length - 1; if (this.cut >= 0 && i !== this.cut && this.to === 1) { this.rev = .2; this.org = [.2 + Math.random() * .6, .3 + Math.random() * .4]; } this.cut = i; }
    }
    if (calm) this.rev = this.held ? this.to : +(this.d.hold || 1); else if (this.rev !== this.to) { const s = dt * this.speed; this.rev += clamp(this.to - this.rev, -s, s); this.dirty = true; }
    if (this.ms > .001 && !calm) { this.ms *= .965; this.dirty = true; }
    if ('drift' in this.d && !calm) { this.zoom = 1.05 + .05 * Math.sin(t * .22 + this.seed); this.dirty = true; }
    if (!this.tex || !this.dirty || !this.cv.width) return; this.dirty = false; lens.draw(this, this.cv.width, this.cv.height, t);
  }
}

/* ---------- World: one cloud of particles that stays on screen and takes a new shape for every scene ---------- */
const WV = `attribute vec3 a0,a1;attribute vec4 b0,b1,e;
uniform float s,t,burst,px,asp,ms,fuel,k0,jit;uniform vec2 mode;uniform mat3 r0,r1;uniform vec4 o0,o1;uniform vec2 m;
varying vec3 c;varying float v;
vec3 fx(float k,vec3 p,out float g,out float h){h=0.;float a=e.x*6.2832;
 if(k<.5){g=.34;float w=t*.05*(.4+e.y);p.xz=mat2(cos(w),-sin(w),sin(w),cos(w))*p.xz;return p+.05*sin(t*.6+e.xyz*20.);}
 if(k<1.5){float q=fract(t*(.7+e.x*.9)+e.y),w=.05+q*(.13+.24*fuel)*(.4+e.z);g=pow(1.-q,1.4)*(1.+1.5*fuel);h=1.-q*.7;return vec3(cos(a*7.)*w,-1.17-q*(.55+2.6*fuel),sin(a*7.)*w);}
 if(k<2.5){float n=floor(e.y*5.)/5.,q=fract(t*.17+n),r=.55+q*2.1;g=(1.-q)*.75;return vec3(cos(a)*r,.42+.05*sin(a*6.+t*3.)*(1.-q),sin(a)*r);}
 if(k<3.5){float q=fract(t*(.22+e.x*.3)+e.y);g=.25+1.5*q*(1.-q)*4.;h=.45;return p*q;}
 g=.4;return p*(1.02+.07*fract(t*.2+e.y));}
void one(vec3 a,vec4 b,float k,mat3 r,vec4 o,out vec3 p,out float g,out float h,out float w){w=0.;
 p=(a*2.-1.)*3.;h=0.;vec3 n=b.xyz*2.-1.;p+=(e.zxy-.5)*jit;
 if(k>4.5&&k<5.5&&e.w<.5)p.y*=.34+.66*abs(sin(p.x*2.3+t*1.9)*cos(p.x*.9-t*1.2));
 if(e.w>.5){p=fx(k,p,g,h);p=r*p;}
 else{p=r*p;float l=length(n);if(l<.4)g=.3;else{n=normalize(r*n);float f=smoothstep(-.12,.3,n.z),kk=1.55*pow(max(dot(n,normalize(vec3(-.86,.42,.2))),0.),2.4),rr=1.5*pow(max(dot(n,normalize(vec3(.95,.2,-.02))),0.),2.6);g=(.05+.24*max(n.z,0.)+kk+rr)*mix(.1,1.,f);w=rr/(kk+rr+.05);}}
 p=p*o.w+o.xyz;}
void main(){vec3 p,q;float g,h,w,g2,h2,w2;one(a0,b0,mode.x,r0,o0,p,g,h,w);
 float f=smoothstep(e.z*.45,e.z*.45+.55,s);
 if(f>0.){one(a1,b1,mode.y,r1,o1,q,g2,h2,w2);p=mix(p,q,f);g=mix(g,g2,f);h=mix(h,h2,f);w=mix(w,w2,f);
  float k=4.*f*(1.-f);p+=k*(.5*vec3(sin(p.y*3.1+t*1.3+e.x*5.),cos(p.x*2.7-t*1.1+e.y*5.),sin(p.x*2.3+p.y*1.9+t)));g+=k*.14;}
 vec3 d=normalize(vec3(e.x-.5,e.y-.5,e.z-.35)+p*.12);p+=d*burst*burst*(2.+7.*e.x)+vec3(0.,0.,burst*2.6);
 float z=5.2-p.z;v=z>.15?1.:0.;vec2 n=p.xy*vec2(1.9/asp,1.9)/z;
 vec2 k=(n-m)*vec2(asp,1.);float dd=dot(k,k),im=exp(-dd*16.)*ms;n+=normalize(k+1e-4)*im*.13/vec2(asp,1.);
 gl_Position=vec4(n,0.,1.);gl_PointSize=v*px*(.75+.7*e.x+.5*h+im)*5.2/max(z,.6);
 vec3 cool=mix(mix(vec3(.62,.80,1.),vec3(.95,.97,1.),e.y),vec3(1.,.50,.22),w*.9);c=mix(cool,mix(vec3(1.,.20,.03),vec3(1.,.72,.36),h*h*h),min(1.,h*2.2))*(g+im*.5)*(1.-.45*min(1.,burst))*k0;}`;
const FV = `attribute vec2 a;uniform float t,asp,px,mic,roc,mk,vis,ox,fuel;varying vec3 c;varying float v;uniform vec2 m;
void main(){float z=mix(2.6,-15.,a.y*a.y),x=a.x*(6.+(5.2-z)*1.05);vec2 q=vec2(x-ox*1.3,z+.2);float r=length(q);
 float h=.10*sin(x*.8+t*.6)*cos(z*.7-t*.45)+.07*sin(x*1.9-z*1.3+t*.9);
 float ring=sin(r*4.2-t*4.4)*exp(-r*.24)*mic;h+=ring*.24+roc*.16*sin(r*2.4-t*6.)*exp(-r*.5)*fuel;
 vec2 w=vec2(x-m.x*asp*(5.2-z)/1.9,z-1.6);h+=.2*exp(-dot(w,w)*.55);
 float d=5.2-z,y=-1.5+h;v=d>.4?1.:0.;gl_Position=vec4(x*1.9/asp/d,y*1.9/d,0.,1.);gl_PointSize=px*v*(1.1+1.7*max(0.,h*2.6))*5.2/d;
 float far=smoothstep(-15.,-5.,z)*smoothstep(3.,.4,z);float b=(.2+max(0.,h)*2.4+max(0.,ring)*1.6)*far*vis;
 vec3 e=vec3(1.,.27,.05)*exp(-r*r*.16)*roc*(2.4+2.4*fuel)*far*vis;c=vec3(.82,.88,1.)*b*(1.-.4*roc)+e*(.35+max(0.,h)*2.)+vec3(.8,.87,1.)*exp(-r*r*.2)*.22*mk*far*vis;}`;
const MODES = { mark: 0, rocket: 1, mic: 2, net: 3, globe: 4, wave: 5 };
const COUNT = 50000, shapes = {};
/* Some shapes are models packed into a PNG. The rest are drawn here, point by point */
const packed = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, p = new Uint16Array(COUNT * 3), q = new Uint8Array(COUNT * 4), g = k => d[(k / 3 | 0) * 4 + k % 3]; for (let j = 0; j < COUNT; j++) { const o = j * 9; for (let a = 0; a < 3; a++) { p[j * 3 + a] = g(o + a) * 256 + g(o + 3 + a); q[j * 4 + a] = g(o + 6 + a); } } ok({ p, q }); }; i.onerror = no; i.src = `assets/points/${n}.png`; });
const R = Math.random, gauss = () => (R() + R() + R() + R() - 2) * 1.2;
const draw3 = (body, fx) => { const p = new Uint16Array(COUNT * 3), q = new Uint8Array(COUNT * 4).fill(128); for (let j = 0; j < COUNT; j++) { const v = j % 5 ? body(j) : fx(j); for (let a = 0; a < 3; a++) { p[j * 3 + a] = clamp((v[a] / 3 + 1) / 2) * 65535; q[j * 4 + a] = ((v[a + 3] || 0) + 1) * 127.5; } } return { p, q }; };
const haze = (r0, r1) => () => { const a = R() * 6.283, y = R() * 2 - 1, s = Math.sqrt(1 - y * y), r = r0 + (r1 - r0) * R() ** .6; return [Math.cos(a) * s * r, y * r, Math.sin(a) * s * r]; };
/* points on the faces of a set of boxes: [x, y, z, width, height, depth, weight] */
const boxes = list => { const f = []; let sum = 0; for (const [x, y, z, w, h, d, k = 1] of list) for (const [n, a] of [[[0, 0, 1], w * h], [[0, 0, -1], w * h], [[1, 0, 0], h * d], [[-1, 0, 0], h * d], [[0, 1, 0], w * d], [[0, -1, 0], w * d]]) { sum += a * k; f.push([sum, x, y, z, w, h, d, n]); } return () => { const t = R() * sum; let lo = 0, hi = f.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (f[m][0] < t) lo = m + 1; else hi = m; } const [, x, y, z, w, h, d, n] = f[lo]; let u = R() - .5, v = R() - .5; if (R() < .3) { if (R() < .5) u = Math.sign(u) * .5; else v = Math.sign(v) * .5; } return n[2] ? [x + u * w, y + v * h, z + n[2] * d / 2, ...n] : n[0] ? [x + n[0] * w / 2, y + u * h, z + v * d, ...n] : [x + u * w, y + n[1] * h / 2, z + v * d, ...n]; }; };
/* a flat drawing pushed into 3D */
const solid = (paint, w, h, depth) => { const c = document.createElement('canvas'); c.width = 420; c.height = Math.round(420 * h / w); const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; paint(x, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height, on = (i, j) => i >= 0 && j >= 0 && i < W && j < H && d[(j * W + i) * 4 + 3] > 128, face = [], edge = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (on(i, j)) { const gx = on(i - 2, j) - on(i + 2, j), gy = on(i, j - 2) - on(i, j + 2); (gx || gy ? edge : face).push(i, j, -gx, gy); } return () => { const s = R() < .42 ? edge : face, k = (R() * s.length / 4 | 0) * 4, X = ((s[k] + R()) / W - .5) * w, Y = (.5 - (s[k + 1] + R()) / H) * h; if (s === edge && R() < .75) { const l = Math.hypot(s[k + 2], s[k + 3]) || 1; return [X, Y, (R() - .5) * depth, -s[k + 2] / l, -s[k + 3] / l, 0]; } const z = R() < .72 ? 1 : -1; return [X, Y, z * depth / 2, 0, 0, z]; }; };
const make = {
  galaxy: () => draw3(() => { const r = .08 + 2.8 * R() ** .72, a = r * 1.9 + (R() < .5 ? 0 : Math.PI) + gauss() * .42 / (r + .35); return [Math.cos(a) * r, gauss() * .1 * Math.exp(-r * .6) + gauss() * .03, Math.sin(a) * r]; }, haze(.2, 2.9)),
  wave: () => { const n = 72; return draw3(boxes([...Array(n)].map((_, i) => { const x = (i / (n - 1) - .5) * 5.3, h = .22 + 2.1 * Math.abs(Math.sin(i * .37) * Math.cos(i * .11 + .4)) * (.5 + .5 * Math.abs(Math.sin(i * 1.9))); return [x, 0, 0, .042, h, .26]; })), haze(.5, 2.8)); },
  frames: () => { const list = [], glyph = [], f = [[-2.3, 0, .62, 1.1], [-1.6, 0, .62, 1.1], [-.9, 0, .62, 1.1], [-.2, 0, .62, 1.1], [.5, 0, .62, 1.1], [1.36, .3, .92, .5], [1.36, -.3, .92, .5], [2.32, 0, .8, 1.1]]; f.forEach(([x, y, w, h], i) => { const z = -.16 * x * x * .5 + .4, t = .022; list.push([x, y + h / 2, z, w, t, .05, 9], [x, y - h / 2, z, w, t, .05, 9], [x - w / 2, y, z, t, h, .05, 9], [x + w / 2, y, z, t, h, .05, 9], [x, y, z - .01, w * .97, h * .97, .004, .55]); if (i < 7) glyph.push([x, y, z + .03, i < 5 ? .12 : .1]); else for (let k = 0; k < 7; k++) list.push([x - (k > 5 ? .14 : k ? 0 : .06), y + .38 - k * .125, z + .02, k > 5 ? .32 : k ? .6 : .48, k ? .028 : .07, .01, 9]); }); const b = boxes(list); return draw3(() => { if (R() > .13) return b(); const [x, y, z, s] = glyph[R() * 7 | 0]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } return [x - s * .7 + u * s * 1.7, y + s - v * 2 * s - u * s, z, 0, 0, 1]; }, haze(.6, 2.9)); },
  film: () => draw3(solid((x, w, h) => { x.lineWidth = w * .022; x.beginPath(); x.roundRect(w * .02, h * .03, w * .96, h * .94, w * .05); x.stroke(); x.beginPath(); x.moveTo(w * .41, h * .3); x.lineTo(w * .41, h * .7); x.lineTo(w * .63, h * .5); x.closePath(); x.fill(); x.lineWidth = w * .008; x.beginPath(); x.moveTo(w * .09, h * .87); x.lineTo(w * .91, h * .87); x.stroke(); x.beginPath(); x.arc(w * .38, h * .87, w * .014, 0, 7); x.fill(); }, 3.5, 1.97, .3), haze(.8, 2.9)),
  xlogo: () => draw3(solid((x, w) => { x.scale(w / 24, w / 24); x.fill(new Path2D('M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z'), 'evenodd'); }, 2.5, 2.5, .42), haze(1, 2.9)),
  net: () => { const K = 54, n = [...Array(K)].map((_, i) => { const a = i * 2.39996, r = .62 + 2 * Math.sqrt((i + .5) / K); return [r * Math.cos(a) * 1.12, r * Math.sin(a) * .62, gauss() * .34, .045 + .07 * R() ** 2]; }), ball = haze(1, 1); return draw3(() => { const k = R(), v = n[R() * K | 0], d = ball(); if (k < .22) return [d[0] * .3, d[1] * .3, d[2] * .3, ...d]; if (k < .62) return [v[0] + d[0] * v[3], v[1] + d[1] * v[3], v[2] + d[2] * v[3], ...d]; const t = R(); return [v[0] * t, v[1] * t, v[2] * t]; }, () => { const v = n[R() * K | 0]; return [v[0] + gauss() * .01, v[1] + gauss() * .01, v[2]]; }); },
  bars: () => draw3(boxes([.42, .62, .56, .95, 1.2, 1.66, 2.3].map((h, i) => [(i - 3) * .52, h / 2 - 1.15, 0, .36, h, .36])), haze(.6, 2.8)),
  chip: () => { const l = [[0, 0, 0, 1.7, .16, 1.7, 1], [0, .13, 0, .8, .1, .8, 2.4]]; for (let i = 0; i < 9; i++) { const u = (i - 4) * .18; for (const s of [-1, 1]) { l.push([s * 1.0, -.05, u, .3, .03, .06, 3], [u, -.05, s * 1.0, .06, .03, .3, 3]); const e = .5 + .16 * ((i * 5) % 4); l.push([s * (1.15 + e / 2), -.07, u, e, .012, .018, 9], [u, -.07, s * (1.15 + e / 2), .018, .012, e, 9]); } } return draw3(boxes(l), haze(.7, 2.7)); },
};
const shape = n => shapes[n] ||= make[n] ? Promise.resolve().then(make[n]) : packed(n);
const spin = { mark: (t, y, x) => [.42 * Math.sin(t * .45) + y * .7, .1 + x * .4, 0], mic: (t, y, x) => [t * .32 + y, .1 + x * .3, -.2], rocket: (t, y, x, W) => [t * .4 + y, .12 + x * .3, -.3 * (1 - W.lift)], net: (t, y, x) => [.22 * Math.sin(t * .3) + y * .5, .12 + x * .4, 0], globe: (t, y, x) => [-t * .16 + y, .3 + x * .3, .2], galaxy: (t, y, x) => [t * .09 + y * .4, .62 + x * .2, .16], wave: (t, y, x) => [.16 * Math.sin(t * .3) + y * .4, .1 + x * .3, 0], frames: (t, y, x) => [.12 * Math.sin(t * .35) + y * .35, .06 + x * .25, 0], film: (t, y, x) => [-.36 + .16 * Math.sin(t * .5) + y * .5, .08 + x * .3, 0], xlogo: (t, y, x) => [.5 * Math.sin(t * .5) + y * .6, .06 + x * .3, 0], bars: (t, y, x) => [-.55 + .16 * Math.sin(t * .4) + y * .4, .26 + x * .2, 0], chip: (t, y, x) => [.6 + t * .12 + y * .4, .66 + x * .2, 0] };
function world(cv) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }), W = { burst: calm ? 0 : 1, burstTo: 0, lift: 0, fuel: .3, show() {}, live: true, now: '', gl }; if (!gl) return W;
  const sh = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); return o; }, prog = (a, b) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, a)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, b)); gl.linkProgram(p); return p; }, F1 = 'precision mediump float;varying vec3 c;varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.18,d)*v,1.);}';
  const pr = prog(WV, F1), fl = prog(FV, F1); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return W;
  const loc = (p, l) => Object.fromEntries(l.map(n => [n, gl.getUniformLocation(p, n)])), U = loc(pr, ['s', 't', 'burst', 'px', 'asp', 'ms', 'fuel', 'k0', 'jit', 'mode', 'r0', 'r1', 'o0', 'o1', 'm']), F = loc(fl, ['t', 'asp', 'px', 'mic', 'roc', 'mk', 'vis', 'ox', 'fuel', 'm']), A = Object.fromEntries(['a0', 'a1', 'b0', 'b1', 'e'].map(n => [n, gl.getAttribLocation(pr, n)])), fa = gl.getAttribLocation(fl, 'a');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const store = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
  const small = phone.matches, gx = small ? 90 : 210, gz = small ? 80 : 120, grid = new Float32Array(gx * gz * 2); for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) { grid[(j * gx + i) * 2] = (i + (j % 2) * .5) / gx * 2 - 1; grid[(j * gx + i) * 2 + 1] = j / gz; }
  const gb = store(grid), seed = new Uint8Array(COUNT * 4); for (let j = 0; j < COUNT; j++) { for (let a = 0; a < 3; a++) seed[j * 4 + a] = R() * 256; seed[j * 4 + 3] = j % 5 ? 0 : 255; } const eb = store(seed), N = small ? COUNT * .56 | 0 : COUNT, gpu = {};
  const load = n => gpu[n] ||= shape(n).then(d => { if (cv.isConnected) gpu[n].ok = { p: store(d.p), q: store(d.q) }; }).catch(() => {});
  let from = null, to = null, f = 1, queue = null, M = [9, 9], T = [9, 9], ms = 0, yaw = 0, pit = 0, asp = 1, px = 2, floor = 1, drawn = false;
  const size = () => { const s = Math.min(devicePixelRatio || 1, 2), r = Math.min(1, 2560 / (cv.clientWidth * s)); cv.width = Math.max(1, cv.clientWidth * s * r); cv.height = Math.max(1, cv.clientHeight * s * r); gl.viewport(0, 0, cv.width, cv.height); asp = cv.width / cv.height; px = Math.max(1.5, cv.height / (small ? 600 : 560)); drawn = false; }; size(); on(window, 'resize', size);
  /* place: [x, y, z, scale], x in screen halves so that layouts hold on any width */
  W.show = (n, place, vis = 1) => { load(n); if (to && to.n === n) { to.goal = place; to.vis = vis; queue = null; W.now = n; return; } if (W.now === n) return; W.now = n; queue = { n, place: place.slice(), goal: place, vis }; }; W.load = load;
  on(window, 'pointermove', e => { T = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; if (M[0] === 9) M = T.slice(); ms = 1; });
  const rot = (y, x, z) => { const [a, b, c, d, e, g] = [Math.cos(y), Math.sin(y), Math.cos(x), Math.sin(x), Math.cos(z), Math.sin(z)]; return [e * a + g * d * b, g * c, -e * b + g * d * a, -g * a + e * d * b, e * c, g * b + e * d * a, c * b, -d, c * a]; };
  tick((dt, t) => {
    if (queue && gpu[queue.n]?.ok && (f >= 1 || !to)) { from = to || queue; to = queue; f = to === from ? 1 : 0; queue = null; }
    if (!to || !W.live || document.hidden || (calm && drawn && f >= 1 && !queue)) return; drawn = true;
    f = calm ? 1 : Math.min(1, f + dt * (queue ? 1.9 : .82)); W.burst += (W.burstTo - W.burst) * Math.min(1, dt * (W.burstTo ? 2 : 1.9)); for (const o of [from, to]) for (let i = 0; i < 4; i++) o.place[i] += (o.goal[i] - o.place[i]) * (calm ? 1 : Math.min(1, dt * 3.2)); floor += (to.vis - floor) * Math.min(1, dt * 2.2);
    M[0] += (T[0] - M[0]) * .12; M[1] += (T[1] - M[1]) * .12; ms *= .985; if (T[0] < 8 && !calm) { yaw += (T[0] * .55 - yaw) * .05; pit += (-T[1] * .3 - pit) * .05; }
    const k = inout(f), has = n => (from.n === n ? 1 - k : 0) + (to.n === n ? k : 0), pos = o => [o.place[0] * asp * 2.74, o.place[1] + (o.n === 'rocket' ? W.lift * 5.2 : 0), o.place[2], o.place[3] * (small ? .72 : 1)], P0 = pos(from), P1 = pos(to), ux = P0[0] * (1 - k) + P1[0] * k;
    gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(fl); for (const l of Object.values(A)) if (l >= 0) gl.disableVertexAttribArray(l); gl.bindBuffer(gl.ARRAY_BUFFER, gb); gl.enableVertexAttribArray(fa); gl.vertexAttribPointer(fa, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(F.t, t % 1000); gl.uniform1f(F.asp, asp); gl.uniform1f(F.px, px * 1.25); gl.uniform1f(F.mic, Math.max(has('mic'), has('wave'))); gl.uniform1f(F.roc, has('rocket') * Math.exp(-W.lift * 2.6)); gl.uniform1f(F.mk, .8 * (1 - has('rocket'))); gl.uniform1f(F.vis, (1 - clamp(W.burst)) * floor); gl.uniform1f(F.ox, ux / 1.3 * 1.3); gl.uniform1f(F.fuel, W.fuel); gl.uniform2f(F.m, M[0], 0); if (floor > .01) gl.drawArrays(gl.POINTS, 0, gx * gz);
    gl.useProgram(pr); gl.disableVertexAttribArray(fa); const bind = (l, b, n, y) => { if (l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, y, true, 0, 0); }, g0 = gpu[from.n].ok, g1 = gpu[to.n].ok; bind(A.a0, g0.p, 3, gl.UNSIGNED_SHORT); bind(A.b0, g0.q, 4, gl.UNSIGNED_BYTE); bind(A.a1, g1.p, 3, gl.UNSIGNED_SHORT); bind(A.b1, g1.q, 4, gl.UNSIGNED_BYTE); bind(A.e, eb, 4, gl.UNSIGNED_BYTE);
    gl.uniform1f(U.s, f); gl.uniform1f(U.t, t % 1000); gl.uniform1f(U.burst, W.burst); gl.uniform1f(U.asp, asp); gl.uniform1f(U.ms, calm ? 0 : ms); gl.uniform1f(U.fuel, W.fuel); gl.uniform2f(U.m, ...M); gl.uniform2f(U.mode, MODES[from.n] ?? 0, MODES[to.n] ?? 0); gl.uniformMatrix3fv(U.r0, false, rot(...spin[from.n](t, yaw, pit, W))); gl.uniformMatrix3fv(U.r1, false, rot(...spin[to.n](t, yaw, pit, W))); gl.uniform4f(U.o0, ...P0); gl.uniform4f(U.o1, ...P1);
    gl.uniform1f(U.k0, 1); gl.uniform1f(U.jit, 0); gl.uniform1f(U.px, px); gl.drawArrays(gl.POINTS, 0, N); if (!small) { gl.uniform1f(U.jit, .03); gl.uniform1f(U.px, px * .72); gl.uniform1f(U.k0, .8); gl.drawArrays(gl.POINTS, 0, N); } gl.uniform1f(U.jit, 0); gl.uniform1f(U.px, px * 9); gl.uniform1f(U.k0, .04); gl.drawArrays(gl.POINTS, 0, N / 10 | 0);
  });
  return W;
}

/* ---------- Ripple: what one post does alone, and what it does amplified. A picture of the idea, not a forecast ---------- */
function ripple(el) {
  const cv = $('canvas', el), c = cv.getContext('2d'), b = $$('.pick button', el), note = $('.rip-note', el); let W, H, k, dots, waves = [], live = false, amp = true, nx, next = 0;
  const people = Array.from({ length: 17 }, (_, i) => [.5 + .47 * Math.cos(i * 2.4) * Math.sqrt((i + 3) / 20), .5 + .44 * Math.sin(i * 2.4) * Math.sqrt((i + 3) / 20)]);
  const size = () => { k = Math.min(devicePixelRatio || 1, 2, 2560 / innerWidth); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * k; cv.height = H * k; const g = Math.max(9, W / 128); nx = Math.floor(W / g); const ny = Math.floor(H / g); dots = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) dots.push([(i + .5) * W / nx, (j + .5) * H / ny]); };
  const post = (x = W / 2, y = H / 2) => { waves = [{ x, y, t: 0, r: W * (amp ? .3 : .13), v: 1 }]; if (amp) people.forEach(([a, d], i) => waves.push({ x: a * W, y: d * H, t: -.35 - Math.hypot(a * W - x, d * H - y) / W * 2.6 - i * .02, r: W * .2, v: .9, who: 1 })); next = amp ? 6.4 : 3.6; };
  const set = i => { amp = i === 1; b.forEach((x, j) => x.setAttribute('aria-pressed', i === j)); note.textContent = amp ? 'Posted with people behind it. The right accounts share it while it is still news.' : 'Posted alone. Your followers see it, a few react, and the feed moves on.'; post(); };
  size(); on(window, 'resize', size); see(el, x => { live = x; }, { threshold: .2 }); b.forEach((x, i) => on(x, 'click', () => set(i))); on(cv, 'click', e => { const r = cv.getBoundingClientRect(); post(e.clientX - r.left, e.clientY - r.top); }); set(0); let shown = 0;
  tick(dt => {
    if (!live) return; next -= dt; for (const w of waves) w.t += dt; if (next < 0) { if (++shown === 2 && !el.dataset.held) { set(1); } else post(); }
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); c.fillStyle = '#fff'; const g = W / nx;
    for (const [x, y] of dots) { let e = 0; for (const w of waves) { if (w.t <= 0) continue; const d = Math.hypot(x - w.x, y - w.y), f = w.r * ease(clamp(w.t / 2.2)), fade = clamp(1 - (w.t - (w.who ? 2.4 : 1.6)) / 2); if (fade <= 0) continue; if (d < f) e += w.v * fade * ((w.who ? .42 : .2) + .8 * Math.exp(-(((d - f) / (g * 3.2)) ** 2))) * (1 - d / w.r * .55); } e = Math.min(1, calm ? (amp ? .7 : .1) : e); const r = g * (.075 + .36 * Math.sqrt(e)); c.globalAlpha = .2 + .8 * e; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); }
    c.globalAlpha = 1;
  });
  b.forEach(x => on(x, 'click', () => { el.dataset.held = 1; }));
}

/* ---------- The sections. Each one runs only if the page has it ---------- */
const parts = {
  /* The stage: a fixed world behind the page. Each .sc says which shape it wants and where */
  '.stage'(st) {
    const w = page.world = world($('.world', st)), scs = $$('.sc', st), gate = $('.gate', st), rail = $('.rail'), at = s => { const m = phone.matches, p = (m && s.dataset.phone || s.dataset.at || '0,0,0,1').split(',').map(Number); return p; };
    if (rail) { rail.innerHTML = scs.map(() => '<i></i>').join(''); } const ticks = rail ? $$('i', rail) : []; let cur = -1, side = 0;
    const put = s => w.show(s.dataset.shape, at(s), +(s.dataset.floor ?? 1));
    const run = () => {
      const H = innerHeight; let best = -1, bd = 1e9, any = false; scs.forEach((s, i) => { const b = s.getBoundingClientRect(), into = clamp((H * .62 - b.top) / (H * .4)), out = clamp((b.bottom - H * .42) / (H * .36)), o = i ? Math.min(into, out) : out; s.style.setProperty('--o', o.toFixed(3)); s.style.setProperty('--y', (i && into < 1 ? 1 - into : out < 1 ? out - 1 : 0).toFixed(3)); s.classList.toggle('lit', o > .5); if (b.top < H && b.bottom > 0) any = true; const d = b.top > H * .55 ? 1e9 : Math.abs(b.top + b.height / 2 - H / 2); if (d < bd) { bd = d; best = i; } });
      w.live = any; if (best < 0) return; const s = scs[best]; if (s.dataset.lift) { const b = s.getBoundingClientRect(), p = clamp(-b.top / (b.height - H * .4)); w.lift = calm ? 0 : clamp((p - .3) / .7) ** 2 * .9; w.fuel = .32 + .8 * clamp(p * 2); } else if (w.now !== 'rocket') { w.lift = 0; w.fuel = .32; }
      if (best !== cur) { cur = best; ticks.forEach((x, i) => x.classList.toggle('on', i === cur)); if (s !== gate || !side) put(s); const n = scs[best + 1]; if (n) w.load(n.dataset.shape); }
    };
    let q = false; const ask = () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; run(); }); } }; on(window, 'scroll', ask, { passive: true }); on(window, 'resize', () => { cur = -1; ask(); }); run();
    requestAnimationFrame(() => requestAnimationFrame(() => st.classList.add('in')));
    /* pairs: pointing at one of two things changes the shape */
    $$('.pair', st).forEach(p => { const li = $$('[data-shape]', p); let n = 0, held = false; const set = i => { li.forEach((l, j) => l.classList.toggle('on', i === j)); if (scs[cur]?.contains(p)) w.show(li[i].dataset.shape, at(li[i]), 1); }; li.forEach((l, i) => ['pointerenter', 'focusin', 'click'].forEach(ev => on(l, ev, () => { held = true; set(i); }))); page.timers.push(setInterval(() => { if (!held && !calm && scs[cur]?.contains(p)) set(++n % 2); }, 4600)); li[0].classList.add('on'); });
    if (gate) {
      const heads = $$('.gate-h', gate), links = $$('.side', gate), look = [['mic', [-.24, .74, .2, .92]], ['mark', at(gate)], ['rocket', [.24, .84, .2, .9]]]; let touched = false, n = 0;
      const set = i => { if (i === side) return; side = i; const [name, pl] = look[i + 1]; w.show(name, phone.matches ? [0, .72, 0, .95] : pl, 1); heads.forEach((h, j) => h.classList.toggle('on', j === (i < 0 ? 1 : i > 0 ? 2 : 0))); links.forEach((x, j) => x.classList.toggle('on', (j ? 1 : -1) === i)); };
      ['mic', 'rocket'].forEach(w.load); const top = () => scrollY < innerHeight * .4;
      on(gate, 'pointermove', e => { if (e.pointerType !== 'mouse' || phone.matches || !top()) return; touched = true; const x = e.clientX / innerWidth; set(x < .33 ? -1 : x > .67 ? 1 : 0); }); links.forEach((x, j) => on(x, 'focus', () => { touched = true; set(j ? 1 : -1); })); on(window, 'scroll', () => { if (!top() && side) { side = 0; heads.forEach((h, j) => h.classList.toggle('on', !j)); links.forEach(x => x.classList.remove('on')); } }, { passive: true });
      if (!calm) page.timers.push(setInterval(() => { if (!touched && top()) set([-1, 0, 1, 0][n++ % 4]); }, 4200)); gate.pick = set;
    }
  },
  '.rip'(el) { ripple(el); },
  /* The podcast check. The picture is only ever as clear as the score. Nothing is stored or sent */
  '.audit'(el, films) {
    const f = films.get($('.film', el)), start = $('.audit-start', el), form = $('.audit-q', el), end = $('.audit-end', el), bar = $('.audit-bar', el);
    const Q = [
      ['How often does a new episode come out?', [['Every week or two', 3], ['Once a month', 2], ['When we find the time', 0]], 'Publish on a rhythm', 'People come back to shows they can rely on. Pick a pace you can keep for six months, even if it is slower.'],
      ['How many clips do you post from each episode?', [['Five or more', 3], ['Two to four', 2], ['One', 1], ['None', 0]], 'Cut every episode', 'Most people will meet your show through a clip, not an episode. Aim for five, with one idea in each.'],
      ['What do your titles look like?', [['A clear promise to the listener', 3], ['The topic we discuss', 1], ['Guest name and episode number', 0]], 'Rewrite your titles', 'People who do not know your guest have no reason to click a name. Lead with what they will learn.'],
      ['Where do your thumbnails come from?', [['Designed for each episode', 3], ['The same template every time', 1], ['A frame from the video', 0]], 'Design the thumbnail first', 'The thumbnail decides whether the hour gets heard. One face, one short line, one clear idea.'],
      ['Do your guests share the episode?', [['Most do. We send them a kit', 3], ['Sometimes', 1], ['Rarely', 0]], 'Make sharing easy for guests', 'Guests are busy, not unwilling. Send two clips and a ready post, and tell them which day to use them.'],
      ['Can people find your ideas through search?', [['Yes, every episode has an article', 3], ['We publish show notes', 1], ['Not really', 0]], 'Turn each episode into an article', 'An hour of good thinking is hard to search. One written piece per episode keeps working long after release.'],
      ['Do you know where people stop watching?', [['Yes, and we change things because of it', 3], ['We look at it sometimes', 1], ['No', 0]], 'Read the drop off', 'Find the minute where people leave, fix that, and do it again next month. Small changes add up here.'],
    ];
    let i = 0, got = []; f.held = true; f.to = .06; f.dim = .9; bar.innerHTML = Q.map(() => '<li></li>').join('');
    const score = () => got.reduce((a, b) => a + b.v, 0) / (Q.length * 3), clear = () => { f.to = .06 + .82 * score() ** 1.3; f.dirty = true; $$('li', bar).forEach((l, j) => l.classList.toggle('on', j < got.length)); };
    const show = x => { for (const e of [start, form, end]) e.hidden = e !== x; x.classList.remove('enter'); void x.offsetWidth; x.classList.add('enter'); };
    const ask = () => { const [q, o] = Q[i]; form.innerHTML = `<fieldset><legend tabindex="-1">${q}</legend><div class="opts">${o.map((x, j) => `<button type="button" data-j="${j}">${x[0]}</button>`).join('')}</div></fieldset><p class="audit-nav"><button type="button" class="back">${i ? 'Back' : 'Start over'}</button><span>${i + 1} of ${Q.length}</span></p>`; show(form); $('legend', form).focus({ preventScroll: true }); };
    const done = () => {
      const n = Math.max(4, Math.round(score() * 100)), low = got.map((g, j) => [g.v, j]).sort((a, b) => a[0] - b[0]).filter(x => x[0] < 3).slice(0, 3), line = n < 35 ? 'Right now, most people never see it.' : n < 70 ? 'Some people see it. Many more could.' : 'People can see it. Now make it hard to miss.';
      const body = `Our podcast scored ${n} out of 100.\n\n${Q.map((q, j) => `${q[0]}\n${got[j].t}`).join('\n\n')}\n\nLink to our show: `;
      end.innerHTML = `<h1 tabindex="-1"><b>${n}<i>%</i></b><span>${line}</span></h1>${low.length ? `<div class="fix"><h2>${low.length === 1 ? 'The one thing we would fix' : `${low.length === 2 ? 'Two' : 'Three'} things we would fix first`}</h2><ul>${low.map(x => `<li><b>${Q[x[1]][2]}</b><p>${Q[x[1]][3]}</p></li>`).join('')}</ul></div>` : '<div class="fix"><h2>You are doing the hard parts well.</h2><p class="lead">The next step is reach: more of the right people, for each episode you already make.</p></div>'}<div class="audit-cta"><a class="btn" href="mailto:shourya@meteoricmedia.in?subject=${encodeURIComponent(`Our podcast scored ${n}`)}&body=${encodeURIComponent(body)}"><span data-t="Send us your score">Send us your score</span></a><button type="button" class="btn ghost again"><span data-t="Start again">Start again</span></button><p>Add a link to your show and we will write back with our honest notes. Or email shourya@meteoricmedia.in.</p></div>`;
      show(end); $('h1', end).focus({ preventScroll: true }); if (!calm) { const b = $('b', end), t0 = performance.now(), run = () => { const k = clamp((performance.now() - t0) / 1500); b.firstChild.data = Math.round(n * ease(k)); if (k < 1 && b.isConnected) requestAnimationFrame(run); }; run(); }
      scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' });
    };
    const reset = () => { i = 0; got = []; clear(); };
    on($('.btn', start), 'click', () => { reset(); ask(); });
    on(form, 'click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('back')) { if (!i) { reset(); show(start); $('.btn', start).focus(); return; } i--; got.pop(); clear(); ask(); return; } const [t, v] = Q[i][1][+b.dataset.j]; got[i] = { t, v }; b.classList.add('picked'); clear(); setTimeout(() => { if (!form.isConnected) return; if (++i < Q.length) ask(); else done(); }, calm ? 0 : 420); });
    on(end, 'click', e => { if (e.target.closest('.again')) { reset(); ask(); } });
  },
  '.chart'(el) {
    const cv = $('canvas', el), c = cv.getContext('2d'), box = $('.notes', el), out = $('.note', el), notes = [[.02, '0:04', 'The first line held almost everyone. We keep opening like this.'], [.25, '1:40', 'A fifth of them left here. The introduction ran long, so next month it is shorter.'], [.52, '4:10', 'People went back to watch this again. It becomes next week’s clip.'], [.9, '7:30', 'Most who got this far stayed to the end. That is who we invite to the next one.']];
    const curve = x => { let y = 1 - .1 * Math.min(1, x / .06); y -= .2 * span(x, .19, .29) ** .8; y -= .14 * span(x, .3, .5); y += .13 * Math.exp(-(((x - .53) / .028) ** 2)); y -= .09 * span(x, .58, .92); y -= .16 * span(x, .94, 1) ** 2; return y + .008 * Math.sin(x * 90) * Math.sin(x * 37); };
    box.innerHTML = notes.map(n => `<button type="button" aria-pressed="false" style="left:clamp(1.9rem,${n[0] * 100}%,calc(100% - 1.9rem))">${n[1]}</button>`).join(''); const b = $$('button', box); let at = 0, aim = .02, cur = 0, grow = calm ? 1 : 0, live = false, dirty = true, W, H, k;
    const size = () => { k = Math.min(devicePixelRatio || 1, 2, 2560 / innerWidth); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * k; cv.height = H * k; dirty = true; }; const set = i => { at = i; aim = notes[i][0]; b.forEach((x, j) => x.setAttribute('aria-pressed', i === j)); out.textContent = notes[i][2]; dirty = true; };
    b.forEach((x, i) => on(x, 'click', () => { auto = false; set(i); })); let auto = !calm; on(cv, 'pointermove', e => { auto = false; const r = cv.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width); const i = notes.reduce((m, n, j) => Math.abs(n[0] - x) < Math.abs(notes[m][0] - x) ? j : m, 0); if (i !== at) set(i); aim = x; dirty = true; });
    size(); set(0); const ro = new ResizeObserver(size); ro.observe(cv); page.obs.push(ro); see(el, x => { live = x; }, { threshold: .3 }); page.timers.push(setInterval(() => { if (auto && live && grow > .95) set((at + 1) % 4); }, 4200));
    tick(dt => { if ((!live && !calm) || (!dirty && grow === 1 && Math.abs(aim - cur) < .0005)) return; dirty = false; if (grow < 1) grow = Math.min(1, grow + dt * .7); cur += (aim - cur) * (calm ? 1 : .14); c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); const s = Math.max(6, W / 190), nx = Math.floor(W / s), ny = Math.floor(H / s), g = ease(grow);
      for (let i = 0; i < nx; i++) { const x = (i + .5) / nx, top = curve(x) * .94 * clamp(g * 2.2 - x * 1.2), near = Math.max(0, 1 - Math.abs(x - cur) / .035); for (let j = 0; j < ny; j++) { const y = (j + .5) / ny; if (1 - y > top) continue; const e = 1 - (top - (1 - y)) / Math.max(.05, top), r = s * (.13 + .3 * e * e + .12 * near); c.globalAlpha = .2 + .5 * e * e + .5 * near; c.fillStyle = '#fff'; c.beginPath(); c.arc((i + .5) * s, (j + .5) * H / ny, r, 0, 6.283); c.fill(); } }
      c.globalAlpha = 1; c.fillStyle = '#fff'; const px = cur * W, py = H * (1 - curve(cur) * .94 * g); c.fillRect(px - .75, py, 1.5, H - py); const f = parseFloat(getComputedStyle(el).fontSize); c.beginPath(); c.arc(px, py, f * .34, 0, 6.283); c.fill(); c.font = `500 ${f * 1.05}px Inter, sans-serif`; c.textAlign = px > W * .85 ? 'right' : 'left'; const lab = `${Math.round(Math.min(1, curve(cur)) * 100)}% still watching`; c.lineWidth = 6; c.strokeStyle = '#000'; const ty = Math.max(f * 1.2, py - f * .9); c.strokeText(lab, px + (c.textAlign === 'left' ? 2 : -2), ty); c.fillText(lab, px + (c.textAlign === 'left' ? 2 : -2), ty); });
  },
};
/* Scroll progress through a tall section, 0 to 1 */
function scrolled(el, fn) { let q = false; const run = () => { q = false; const b = el.getBoundingClientRect(); if (b.top < innerHeight && b.bottom > 0) fn(clamp(-b.top / (b.height - innerHeight))); }, ask = () => { if (!q) { q = true; requestAnimationFrame(run); } }; on(window, 'scroll', ask, { passive: true }); on(window, 'resize', ask); fn(0); run(); }

function mount() {
  page = { ac: new AbortController(), obs: [], ticks: [], timers: [], films: new Map() };
  if (BOOKING_URL) $$('[data-book]').forEach(a => { a.href = BOOKING_URL; a.target = '_blank'; a.rel = 'noopener'; });
  $$('.film').forEach(el => page.films.set(el, new Film(el)));
  for (const s in parts) $$(s).forEach(el => parts[s](el, page.films));
  $$('.copy').forEach(b => on(b, 'click', async () => { const l = $('span', b), m = b.dataset.email, set = t => { l.textContent = t; l.dataset.t = t; }; try { await navigator.clipboard.writeText(m); set('Email copied'); setTimeout(() => set('Copy our email'), 2200); } catch { set(m); } }));
  $$('#main .dots').forEach(h => { if (calm) return; h.setAttribute('aria-label', h.textContent); const wrap = n => { [...n.childNodes].forEach(c => { if (c.nodeType === 3) { const f = document.createElement('span'); f.setAttribute('aria-hidden', 'true'); f.innerHTML = c.data.trim().split(' ').map(w => `<span>${[...w].map(x => `<i style="--d:${(R() * .6).toFixed(2)}s">${x}</i>`).join('')}</span>`).join(' '); c.replaceWith(f); } }); }; wrap(h); h.classList.add('dz'); });
  $$('#main .rv').forEach(t => { see(t, x => { if (x) t.classList.add('in'); }, { rootMargin: '0px 0px -10% 0px' }); });
}
function unmount() { page.world?.gl?.getExtension('WEBGL_lose_context')?.loseContext(); page.ac.abort(); page.obs.forEach(o => o.disconnect()); page.timers.forEach(clearInterval); page.films.forEach(f => { if (f.v) { f.v.pause(); f.v.removeAttribute('src'); f.v.load(); } if (f.t) lens.free(f.t); }); page = null; }

/* ---------- Shell: navigation, footer, and moving between pages without a reload ---------- */
const nav = $('#nav'), burger = $('.burger'), wipe = $('.wipe'); $('#year').textContent = new Date().getFullYear();
const menu = o => { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); document.documentElement.style.overflow = o ? 'hidden' : ''; };
burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });
/* Services menu: opens on hover, click or keyboard */
{ const d = $('.drop'), b = $('.drop > button'); let id; const set = o => { d.classList.toggle('open', o); b.setAttribute('aria-expanded', o); }; b.addEventListener('click', () => set(phone.matches || !d.classList.contains('open') || !matchMedia('(hover: hover)').matches ? !d.classList.contains('open') : true)); d.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !phone.matches) { clearTimeout(id); set(true); } }); d.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !phone.matches) id = setTimeout(() => set(false), 180); }); d.addEventListener('focusout', e => { if (!d.contains(e.relatedTarget) && !phone.matches) set(false); }); addEventListener('keydown', e => { if (e.key === 'Escape' && d.classList.contains('open')) { set(false); b.focus(); } }); $$('a', d).forEach(a => a.addEventListener('click', () => set(false))); }
let lastY = scrollY; addEventListener('scroll', () => { const y = scrollY; nav.classList.toggle('solid', y > innerHeight * .5); if (Math.abs(y - lastY) > 6) { nav.classList.toggle('away', y > lastY && y > innerHeight * .5 && !nav.classList.contains('open') && !$('.drop.open')); lastY = y; } }, { passive: true });
const file = u => (u.split('#')[0].split('?')[0].split('/').pop() || 'index.html').replace(/^$/, 'index.html');
let here = /\.html$/.test(file(location.pathname)) ? file(location.pathname) : 'index.html';
const mine = ['index.html', 'launch.html', 'podcasting.html', 'blog.html', 'audit.html', 'blog-nobody-is-looking.html', 'blog-first-two-seconds.html', 'blog-x-amplification.html'], mark = () => $$('#menu a').forEach(a => { if (a.getAttribute('href') === (here.startsWith('blog') ? 'blog.html' : here)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
const jump = h => { const t = h && document.getElementById(h); if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' }); else scrollTo({ top: 0, behavior: 'instant' }); };
async function visit(name, hash, push = true) {
  let html; const gate = $('.gate'), side = { 'podcasting.html': -1, 'launch.html': 1 }[name], dive = !calm && gate && page.world && side && scrollY < innerHeight * .5;
  /* leaving through the particles: the shape forms, then comes apart around you */
  if (dive) { gate.pick(side); gate.classList.add('leaving'); page.world.burstTo = 1.35; }
  setTimeout(() => wipe.classList.add('on'), dive ? 620 : 0); const wait = new Promise(r => setTimeout(r, calm ? 0 : dive ? 1020 : 380));
  try { const r = await fetch(name); if (!r.ok) throw 0; html = await r.text(); } catch { location.href = name + (hash ? '#' + hash : ''); return; }
  await wait; const doc = new DOMParser().parseFromString(html, 'text/html'); unmount(); $('#main').replaceWith(document.importNode($('#main', doc), true)); document.title = doc.title; here = name;
  try { if (push) history.pushState({ name }, '', name + (hash ? '#' + hash : '')); } catch { /* the preview frame does not allow it */ }
  mark(); mount(); jump(hash); nav.classList.remove('away', 'solid'); requestAnimationFrame(() => wipe.classList.remove('on')); $('#main').tabIndex = -1; $('#main').focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return; const h = a.getAttribute('href'); if (/^(mailto|tel|https?):/.test(h)) return;
  const [n, hash] = h.split('#'), name = n || here; if (!mine.includes(name)) return; menu(false);
  if (name === here) { if (hash && document.getElementById(hash)) { e.preventDefault(); document.getElementById(hash).scrollIntoView({ behavior: calm ? 'instant' : 'smooth' }); } else if (!hash) { e.preventDefault(); scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' }); } return; }
  if (location.protocol === 'file:') return; e.preventDefault(); visit(name, hash);
});
addEventListener('popstate', () => { const n = file(location.pathname), name = mine.includes(n) ? n : 'index.html'; if (name !== here) visit(name, location.hash.slice(1), false); });

/* The logo in the brand halftone. The dots swell under the pointer */
{
  const cv = $('.wordmark'), logo = new Image(); let pts = [], c, w = 0, h, g, mx = -999, my = -999, live = false;
  const build = () => { const nw = cv.clientWidth; if (nw < 10 || nw === w) return; w = nw; h = w * 220 / 1287; const d = Math.min(devicePixelRatio || 1, 2, 2560 / innerWidth); cv.width = w * d; cv.height = h * d; c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); g = Math.max(3, w / 230); const nx = Math.floor(w / g), ny = Math.floor(h / g), o = document.createElement('canvas'); o.width = nx * 4; o.height = ny * 4; const x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(logo, 0, 0, nx * 4, ny * 4); const a = x.getImageData(0, 0, nx * 4, ny * 4).data; pts = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let s = 0; for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) s += a[((j * 4 + v) * nx * 4 + i * 4 + u) * 4 + 3]; if (s > 500) pts.push([(i + .5) * g, (j + .5) * g, Math.sqrt(s / 4080)]); } draw(0); };
  const draw = t => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; const R = w * .11; for (const [x, y, s] of pts) { const k = clamp(1 - Math.hypot(x - mx, y - my) / R), m = .5 + .5 * Math.sin(x / w * 8 - t * .8 + y / h * 1.4), r = g * s * (w < 700 ? 1.5 : 1) * (.2 + .13 * m + .3 * k); c.globalAlpha = .28 + .4 * m + .5 * k; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); } };
  logo.onload = () => { build(); new ResizeObserver(build).observe(cv); new IntersectionObserver(([e]) => { live = e.isIntersecting; }).observe(cv); (function run(ms) { if (live && !calm) draw(ms / 1000); requestAnimationFrame(run); })(0); }; logo.src = 'assets/logo.svg';
  cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; }); cv.addEventListener('pointerleave', () => { mx = my = -999; });
}
mark(); mount();
