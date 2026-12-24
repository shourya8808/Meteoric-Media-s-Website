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

/* ---------- Warp: streaks of light, a meteor shower seen from inside ---------- */
function warp(cv) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: true }); if (!gl) return; let live = false, z = 0, sp = .05;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, `attribute vec4 a;attribute float k;uniform float z,len,asp;uniform vec2 c;varying float v;varying float w;
   void main(){float d=fract(a.z-z),q=mix(.03,1.,d)+k*len*(.5+a.w),an=a.x+q*2.1+.25*sin(a.x*3.);float r=a.y;vec2 p=vec2(cos(an),sin(an)*.8)*r/q*.16;p.x/=asp;gl_Position=vec4(p+c,0.,1.);v=(1.-k)*smoothstep(1.,.55,d)*smoothstep(0.,.05,d)*(.12+.75*a.w*a.w);w=a.w;}`));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying float v;varying float w;void main(){gl_FragColor=vec4(mix(vec3(1.,.82,.62),vec3(.86,.92,1.),step(.35,fract(w*7.)))*v,1.);}')); gl.linkProgram(pr); gl.useProgram(pr);
  const N = phone.matches ? 1500 : 3400, Q = 7, d = new Float32Array(N * Q * 2 * 5); let i = 0; for (let n = 0; n < N; n++) { const s = [Math.random() * 6.283, .35 + Math.random() * 1.9, Math.random(), Math.random()]; for (let q = 0; q < Q; q++) for (const e of [0, 1]) { d.set(s, i); d[i + 4] = (q + e) / Q; i += 5; } }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'a'), k = gl.getAttribLocation(pr, 'k'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 1, gl.FLOAT, false, 20, 16);
  const U = n => gl.getUniformLocation(pr, n), uz = U('z'), ul = U('len'), ua = U('asp'), uc = U('c'); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  const size = () => { const s = Math.min(devicePixelRatio || 1, 2), r = Math.min(1, 2560 / (cv.clientWidth * s)); cv.width = cv.clientWidth * s * r; cv.height = cv.clientHeight * s * r; gl.viewport(0, 0, cv.width, cv.height); }; size(); on(window, 'resize', size); see(cv, x => { live = x; });
  let once = false; tick(dt => { if (!live || (calm && once)) return; once = true; sp += ((.045 + Math.min(.55, Math.abs(velocity) * .006)) - sp) * .08; z += dt * sp; gl.uniform1f(uz, z % 1); gl.uniform1f(ul, .05 + sp * .55); gl.uniform1f(ua, cv.width / cv.height); gl.uniform2f(uc, phone.matches ? .1 : .42, .18); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.LINES, 0, N * Q * 2); });
}

/* ---------- World: 50,000 particles that take the shape of whatever you point at.
   Three shapes at a time. `s` runs from -1 (left shape) through 0 (middle) to 1 (right shape) ---------- */
const clouds = {}, cloud = n => clouds[n] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, N = d.length / 12, p = new Uint16Array(N * 3), q = new Uint8Array(N * 4), g = k => d[(k / 3 | 0) * 4 + k % 3]; for (let j = 0; j < N; j++) { const o = j * 9; for (let a = 0; a < 3; a++) { p[j * 3 + a] = g(o + a) * 256 + g(o + 3 + a); q[j * 4 + a] = g(o + 6 + a); } } ok({ p, q, N }); }; i.onerror = no; i.src = `assets/points/${n}.png`; });
const MODES = { mark: 0, rocket: 1, mic: 2, net: 3, globe: 4 };
const WV = `attribute vec3 a0,a1,a2;attribute vec4 b0,b1,b2,e;
uniform float s,t,burst,px,asp,ms,fuel,k0;uniform vec3 mode;uniform mat3 r0,r1,r2;uniform vec4 o0,o1,o2;uniform vec2 m;
varying vec3 c;varying float v;
vec3 fx(float k,vec3 p,out float g,out float h){h=0.;float a=e.x*6.2832;
 if(k<.5){g=.34;float w=t*.05*(.4+e.y);p.xz=mat2(cos(w),-sin(w),sin(w),cos(w))*p.xz;return p+.05*sin(t*.6+e.xyz*20.);}
 if(k<1.5){float q=fract(t*(.7+e.x*.9)+e.y),w=.05+q*(.13+.24*fuel)*(.4+e.z);g=pow(1.-q,1.4)*(1.+1.5*fuel);h=1.-q*.7;return vec3(cos(a*7.)*w,-1.17-q*(.55+2.6*fuel),sin(a*7.)*w);}
 if(k<2.5){float n=floor(e.y*5.)/5.,q=fract(t*.17+n),r=.55+q*2.1;g=(1.-q)*.75;return vec3(cos(a)*r,.42+.05*sin(a*6.+t*3.)*(1.-q),sin(a)*r);}
 if(k<3.5){float q=fract(t*(.22+e.x*.3)+e.y);g=.25+1.5*q*(1.-q)*4.;h=.45;return p*q;}
 g=.4;return p*(1.02+.07*fract(t*.2+e.y));}
void one(vec3 a,vec4 b,float k,mat3 r,vec4 o,out vec3 p,out float g,out float h){
 p=(a*2.-1.)*3.;h=0.;vec3 n=b.xyz*2.-1.;
 if(e.w>.5){p=fx(k,p,g,h);p=r*p;}
 else{p=r*p;float l=length(n);if(l<.4)g=.3;else{n=normalize(r*n);float f=smoothstep(-.12,.3,n.z);g=(.035+1.5*pow(max(dot(n,normalize(vec3(-.86,.42,.2))),0.),2.6)+1.25*pow(max(dot(n,normalize(vec3(.95,.2,-.05))),0.),3.))*mix(.1,1.,f);}}
 p=p*o.w+o.xyz;}
void main(){vec3 p,q;float g,h,g2,h2;one(a0,b0,mode.x,r0,o0,p,g,h);
 float f=smoothstep(e.z*.45,e.z*.45+.55,abs(s));
 if(f>0.){if(s<0.)one(a1,b1,mode.y,r1,o1,q,g2,h2);else one(a2,b2,mode.z,r2,o2,q,g2,h2);p=mix(p,q,f);g=mix(g,g2,f);h=mix(h,h2,f);
  float w=4.*f*(1.-f);p+=w*(.42*vec3(sin(p.y*3.1+t*1.3+e.x*5.),cos(p.x*2.7-t*1.1+e.y*5.),sin(p.x*2.3+p.y*1.9+t)));g+=w*.12;}
 vec3 d=normalize(vec3(e.x-.5,e.y-.5,e.z-.35)+p*.12);p+=d*burst*burst*(2.+7.*e.x)+vec3(0.,0.,burst*2.6);
 float z=5.2-p.z;v=z>.15?1.:0.;vec2 n=p.xy*vec2(1.9/asp,1.9)/z;
 vec2 k=(n-m)*vec2(asp,1.);float dd=dot(k,k),im=exp(-dd*16.)*ms;n+=normalize(k+1e-4)*im*.13/vec2(asp,1.);
 gl_Position=vec4(n,0.,1.);gl_PointSize=v*px*(.75+.7*e.x+.5*h+im)*5.2/max(z,.6);
 vec3 cool=mix(vec3(.80,.88,1.),vec3(1.,.96,.9),e.y);c=mix(cool,mix(vec3(1.,.20,.03),vec3(1.,.72,.36),h*h*h),min(1.,h*2.2))*(g+im*.5)*(1.-.45*min(1.,burst))*k0;}`;
/* The floor: a field of dots that carries sound under the microphone and light under the rocket */
const FV = `attribute vec2 a;uniform float t,asp,px,mic,roc,mk,vis,ox,fuel;varying vec3 c;varying float v;uniform vec2 m;
void main(){float z=mix(2.6,-15.,a.y*a.y),x=a.x*(6.+(5.2-z)*1.05);vec2 q=vec2(x-ox*1.3,z+.2);float r=length(q);
 float h=.10*sin(x*.8+t*.6)*cos(z*.7-t*.45)+.07*sin(x*1.9-z*1.3+t*.9);
 float ring=sin(r*4.2-t*4.4)*exp(-r*.24)*mic;h+=ring*.24+roc*.16*sin(r*2.4-t*6.)*exp(-r*.5)*fuel;
 vec2 w=vec2(x-m.x*asp*(5.2-z)/1.9,z-1.6);h+=.2*exp(-dot(w,w)*.55);
 float d=5.2-z,y=-1.5+h;v=d>.4?1.:0.;gl_Position=vec4(x*1.9/asp/d,y*1.9/d,0.,1.);gl_PointSize=px*v*(1.1+1.7*max(0.,h*2.6))*5.2/d;
 float far=smoothstep(-15.,-5.,z)*smoothstep(3.,.4,z);float b=(.2+max(0.,h)*2.4+max(0.,ring)*1.6)*far*vis;
 vec3 e=vec3(1.,.27,.05)*exp(-r*r*.16)*roc*(2.4+2.4*fuel)*far*vis;c=vec3(.82,.88,1.)*b*(1.-.4*roc)+e*(.35+max(0.,h)*2.)+vec3(.8,.87,1.)*exp(-r*r*.2)*.22*mk*far*vis;}`;
function world(cv, names, place) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }), W = { s: 0, to: 0, burst: calm ? 0 : 1, burstTo: 0, lift: 0, fuel: .25, rate: 1.15, ready: false }; if (!gl) return W;
  const sh = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, WV)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 c;varying float v;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.18,d)*v;gl_FragColor=vec4(c*a,1.);}')); gl.linkProgram(pr); gl.useProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return W;
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const u = n => gl.getUniformLocation(pr, n), U = {}; for (const n of ['s', 't', 'burst', 'px', 'asp', 'ms', 'fuel', 'mode', 'r0', 'r1', 'r2', 'o0', 'o1', 'o2', 'm']) U[n] = u(n);
  U.k0 = u('k0'); gl.uniform3f(U.mode, ...names.map(n => MODES[n])); let live = false, M = [9, 9], T = [9, 9], ms = 0, yaw = 0, pit = 0, N = 0, asp = 1, px = 2, once = false;
  const fl = gl.createProgram(); gl.attachShader(fl, sh(gl.VERTEX_SHADER, FV)); gl.attachShader(fl, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 c;varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.2,d)*v,1.);}')); gl.linkProgram(fl); const F = {}; for (const n of ['t', 'asp', 'px', 'mic', 'roc', 'mk', 'vis', 'ox', 'fuel', 'm']) F[n] = gl.getUniformLocation(fl, n);
  const gx = phone.matches ? 90 : 210, gz = phone.matches ? 80 : 120, grid = new Float32Array(gx * gz * 2); for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) { grid[(j * gx + i) * 2] = (i + (j % 2) * .5) / gx * 2 - 1; grid[(j * gx + i) * 2 + 1] = j / gz; } const gb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, gb); gl.bufferData(gl.ARRAY_BUFFER, grid, gl.STATIC_DRAW); const fa = gl.getAttribLocation(fl, 'a'), bind = [];
  const size = () => { const s = Math.min(devicePixelRatio || 1, 2), r = Math.min(1, 2560 / (cv.clientWidth * s)); cv.width = Math.max(1, cv.clientWidth * s * r); cv.height = Math.max(1, cv.clientHeight * s * r); gl.viewport(0, 0, cv.width, cv.height); asp = cv.width / cv.height; px = Math.max(1.5, cv.height / (phone.matches ? 600 : 560)); }; size(); on(window, 'resize', size);
  Promise.all(names.map(cloud)).then(cs => {
    if (!cv.isConnected) return; const buf = (d, name, n, type) => { const l = gl.getAttribLocation(pr, name), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); if (l >= 0) bind.push([l, b, n, type]); };
    cs.forEach((c, i) => { buf(c.p, 'a' + i, 3, gl.UNSIGNED_SHORT); buf(c.q, 'b' + i, 4, gl.UNSIGNED_BYTE); }); N = cs[0].N; const e = new Uint8Array(N * 4); for (let j = 0; j < N; j++) { e[j * 4] = Math.random() * 256; e[j * 4 + 1] = Math.random() * 256; e[j * 4 + 2] = Math.random() * 256; e[j * 4 + 3] = j % 5 ? 0 : 255; } buf(e, 'e', 4, gl.UNSIGNED_BYTE); if (phone.matches) N = Math.round(N * .56); W.ready = true;
  }).catch(() => {});
  see(cv, x => { live = x; }); on(cv.parentElement, 'pointermove', e => { const b = cv.getBoundingClientRect(); T = [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2]; if (M[0] === 9) M = T.slice(); ms = 1; });
  const rot = (y, x, z) => { const [a, b, c, d, e, f] = [Math.cos(y), Math.sin(y), Math.cos(x), Math.sin(x), Math.cos(z), Math.sin(z)]; return [e * a + f * d * b, f * c, -e * b + f * d * a, -f * a + e * d * b, e * c, f * b + e * d * a, c * b, -d, c * a]; };
  const spin = { mark: t => rot(.42 * Math.sin(t * .45) + yaw * .7, .1 + pit * .4, 0), mic: t => rot(t * .32 + yaw, .1 + pit * .3, -.2), rocket: t => rot(t * .4 + yaw, .12 + pit * .3, -.3 * (1 - W.lift)), net: t => rot(.22 * Math.sin(t * .3) + yaw * .5, .12 + pit * .4, 0), globe: t => rot(-t * .16 + yaw, .3 + pit * .3, .2) };
  tick((dt, t) => {
    if (!live || !N || (calm && once)) return; once = true; const go = (k, a, b, r) => a + clamp(b - a, -dt * r, dt * r); W.s = calm ? W.to : go(0, W.s, W.to, W.rate); W.burst += (W.burstTo - W.burst) * Math.min(1, dt * (W.burstTo ? 2 : 1.9));
    M[0] += (T[0] - M[0]) * .12; M[1] += (T[1] - M[1]) * .12; ms *= .985; if (T[0] < 8) { yaw += (T[0] * .55 - yaw) * .05; pit += (-T[1] * .3 - pit) * .05; }
    const pl = place(asp, W), f = Math.abs(W.s), has = n => (names[0] === n ? 1 - f : 0) + (names[1] === n && W.s < 0 ? f : 0) + (names[2] === n && W.s > 0 ? f : 0), ox = pl[0][0] * (1 - f) + (W.s < 0 ? pl[1][0] : pl[2][0]) * f;
    gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(fl); for (const b of bind) gl.disableVertexAttribArray(b[0]); gl.bindBuffer(gl.ARRAY_BUFFER, gb); gl.enableVertexAttribArray(fa); gl.vertexAttribPointer(fa, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(F.t, t % 1000); gl.uniform1f(F.asp, asp); gl.uniform1f(F.px, px * 1.25); gl.uniform1f(F.mic, has('mic')); gl.uniform1f(F.roc, has('rocket') * Math.exp(-W.lift * 2.6)); gl.uniform1f(F.mk, has('mark')); gl.uniform1f(F.vis, (1 - clamp(W.burst)) * (1 - .8 * Math.max(has('net'), has('globe')))); gl.uniform1f(F.ox, ox); gl.uniform1f(F.fuel, W.fuel); gl.uniform2f(F.m, M[0] === 9 ? 9 : M[0], 0); gl.drawArrays(gl.POINTS, 0, gx * gz);
    gl.useProgram(pr); gl.disableVertexAttribArray(fa); for (const [l, b, n, y] of bind) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, y, true, 0, 0); } gl.uniform1f(U.k0, 1); gl.uniform1f(U.s, W.s); gl.uniform1f(U.t, t % 1000); gl.uniform1f(U.burst, W.burst); gl.uniform1f(U.px, px); gl.uniform1f(U.asp, asp); gl.uniform1f(U.ms, calm ? 0 : ms); gl.uniform1f(U.fuel, W.fuel); gl.uniform2f(U.m, ...M); names.forEach((n, i) => { gl.uniformMatrix3fv(U['r' + i], false, spin[n](t)); gl.uniform4f(U['o' + i], ...pl[i]); }); gl.drawArrays(gl.POINTS, 0, N); /* glow: a tenth of the points again, large and faint */ gl.uniform1f(U.px, px * 9); gl.uniform1f(U.k0, .045); gl.drawArrays(gl.POINTS, 0, N / 10 | 0);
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

/* ---------- One episode: a sound wave that comes apart into the things you post ---------- */
function episode(cv) {
  const c = cv.getContext('2d'), pics = ['p-dist', 'mic', 'pad', 'fly', 'lift', 'p-launch', 'limb'], pos = [[.36, .5], [.5, .42], [.55, .5], [.5, .5], [.5, .6], [.5, .5], [.5, .5]];
  let dots = [], frames = [], W, H, k, imgs = [], ready = false, last = 0;
  const spec = [...Array(5)].map(() => [18, 32]).concat([[40, 22], [40, 22], [24, 31]]);
  const moments = [.08, .27, .46, .63, .86, .18, .73];
  const amp = i => .1 + .9 * Math.abs(Math.sin(i * .31) * Math.cos(i * .083 + .5)) * (.45 + .55 * Math.abs(Math.sin(i * 1.7 + 1)));
  function layout() {
    if (!cv.isConnected || !cv.clientWidth) return;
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
  let begun = false; see(cv, on => { if (on && !begun) { begun = true; load(); } }, { rootMargin: '150% 0px' });
  on(window, 'resize', () => { if (begun && cv.clientWidth !== W) layout(); });
  return { draw };
}

/* ---------- The sections. Each one runs only if the page has it ---------- */
const parts = {
  '.gate'(g) {
    const heads = $$('.gate-h', g), sides = $$('.side', g), cv = $('.world', g), small = () => phone.matches;
    const w = world(cv, ['mark', 'mic', 'rocket'], a => small() ? [[0, .62, 0, .62], [0, .72, 0, .72], [0, .82, 0, .7]] : [[0, .74, 0, .84], [-.5 * Math.min(1.5, a / 1.6), .78, .2, .92], [.5 * Math.min(1.5, a / 1.6), .86, .2, .92]]); w.fuel = .32; let at = 0, touched = false, n = 0;
    const set = i => { if (i === at) return; at = i; w.to = i; heads.forEach((h, j) => h.classList.toggle('on', j === [1, 0, 2].indexOf([-1, 0, 1].indexOf(i)) )); sides.forEach((x, j) => x.classList.toggle('on', (j ? 1 : -1) === i)); g.dataset.at = i; };
    on(g, 'pointermove', e => { if (e.pointerType !== 'mouse' || small()) return; touched = true; const x = e.clientX / innerWidth; set(x < .33 ? -1 : x > .67 ? 1 : 0); });
    sides.forEach((x, j) => { on(x, 'focus', () => { touched = true; set(j ? 1 : -1); }); });
    requestAnimationFrame(() => requestAnimationFrame(() => g.classList.add('in')));
    if (!calm) page.timers.push(setInterval(() => { if (!touched && scrollY < innerHeight * .4) set([-1, 0, 1, 0][n++ % 4]); }, 4200)); g.world = w; g.pick = set;
  },
  '.story'(st) {
    const names = st.dataset.shapes.split(','), beats = $$('.beat', st), w = world($('.world', st), [names[0], names[0], names[1]], (a, W) => { const m = phone.matches, x = m ? 0 : .95 * Math.min(1.5, a / 1.6); return [[x * (1 - .0 * W.lift), (m ? .72 : 0) + W.lift * 5.2, .1, m ? .8 : 1.22], [x, 0, 0, 1], [m ? 0 : names[1] === 'globe' ? x * .95 : x * 1.12, m ? .7 : 0, 0, m ? .62 : names[1] === 'globe' ? 1.4 : .92]]; }); w.rate = 3;
    requestAnimationFrame(() => requestAnimationFrame(() => st.classList.add('in'))); const fly = names[0] === 'rocket';
    scrolled(st, p => { w.fuel = fly ? .3 + .9 * span(p, .08, .26) : .3; w.lift = fly ? span(p, .2, .5) ** 2.2 : 0; w.to = span(p, fly ? .42 : .3, fly ? .68 : .62); beats.forEach((b, i) => { const a = i ? span(p, .6, .7) : 1, z = i ? 0 : span(p, .2, .32); b.style.setProperty('--o', Math.min(a, 1 - z).toFixed(3)); b.style.setProperty('--d', z > 0 ? -1 : 1); b.style.pointerEvents = Math.min(a, 1 - z) > .5 ? '' : 'none'; }); });
  },
  '.rip'(el) { ripple(el); },
  '.reel'(el, films) { const f = films.get($('.film', el)); f.speed = .8; see(el, x => { f.to = x ? 1 : 0; }, { threshold: .35 }); },
  '.hero'(hero, films) {
    const f = films.get($('.film', hero)); f.speed = .62; let go = false;
    requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('in'))); setTimeout(() => { go = true; f.to = 1; }, calm ? 0 : 1250);
    if (f.cv) on(hero, 'pointermove', e => { if (e.pointerType !== 'mouse') return; const b = f.cv.getBoundingClientRect(); f.m = [(e.clientX - b.left) * f.k, (e.clientY - b.top) * f.k]; f.ms = 1; });
  },
  '.say'(say) {
    warp($('.warp', say)); const lit = $('.lit', say); lit.innerHTML = lit.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' '); const words = $$('span', lit);
    scrolled(say, p => { p = span(p, .02, .86); words.forEach((w, i) => w.classList.toggle('on', calm || (i + .5) / words.length < p)); });
  },
  '.services'(sv, films) {
    const panels = $$('.panel', sv), fs = panels.map(p => films.get($('.film', p)));
    const open = i => panels.forEach((p, j) => { p.classList.toggle('open', i === j); $('button', p).setAttribute('aria-expanded', i === j); if (!phone.matches) fs[j].to = i === j ? 1 : 0; });
    panels.forEach((p, i) => { on(p, 'pointerenter', e => { if (e.pointerType === 'mouse' && !phone.matches) open(i); }); on(p, 'click', () => { if (!phone.matches) open(i); }); on($('button', p), 'focus', () => { if (!phone.matches) open(i); }); see(p, x => { if (phone.matches) fs[i].to = x ? 1 : 0; }, { threshold: .45 }); });
    open(0);
  },
  '.launch'(el, films) {
    const f = films.get($('.film', el)), beats = $$('.beat', el), cn = $('.clock-n', el), cl = $('.clock-l', el), v = f.v; let want = 0, cur = 0; f.speed = 9;
    scrolled(el, p => {
      want = p; if (!calm) f.to = .16 + .84 * span(p, .2, .42);
      [[-.1, .29], [.36, .63], [.7, 1.2]].forEach(([s, e], i) => { const a = span(p, s, s + .06), z = span(p, e - .06, e); beats[i].style.setProperty('--o', Math.min(a, 1 - z).toFixed(3)); beats[i].style.setProperty('--d', z > 0 ? -1 : 1); });
      if (p < .34) { const n = Math.round(14 - 14 * span(p, .02, .32)); cn.textContent = n; cl.textContent = n === 1 ? 'day to launch' : 'days to launch'; } else if (p < .66) { cn.textContent = 'Live'; cl.textContent = ''; } else { const n = Math.max(1, Math.round(14 * span(p, .66, .97))); cn.textContent = n; cl.textContent = n === 1 ? 'day after' : 'days after'; }
    });
    tick(() => { if (f.on && !calm && v && v.readyState >= 1 && v.duration) { cur += (want - cur) * .14; const t = clamp(cur, 0, .999) * v.duration; if (!v.seeking && Math.abs(t - v.currentTime) > .02) v.currentTime = t; } });
  },
  '.pod'(pod) {
    const ep = episode($('.pieces', pod)), heads = $$('.pod-copy h2', pod), pf = $('.pod-foot', pod);
    scrolled(pod, p => { const i = p < .2 ? 0 : p < .42 ? 1 : p < .74 ? 2 : 3; heads.forEach((h, j) => { h.classList.toggle('on', j === i); h.classList.toggle('past', j < i); }); pf.classList.toggle('on', p > .86); ep.draw(calm ? 1 : p); });
  },
  '.reframe'(el) {
    const ph = $('.phone', el), v = $('video', el), cap = $('.cap', el), words = ['Nobody', 'looks', 'up', 'for', 'a', 'press', 'release.', 'They', 'look', 'up', 'for', 'this.']; cap.innerHTML = words.map(w => `<span>${w}</span>`).join(' '); const sp = $$('span', cap); let live = false;
    see(el, x => { live = x; if (calm) return; if (x) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }, { threshold: .15 });
    let old = -1; tick(() => { if (!live && !calm) return; const t = calm ? 9 : v.currentTime, i = calm ? 11 : Math.floor((t - .5) / .52); ph.style.setProperty('--p', v.duration ? t / v.duration : 1); if (i === old) return; old = i; const half = i < 7 ? 0 : 7; sp.forEach((s, j) => { s.hidden = half ? j < 7 : j >= 7; s.style.display = s.hidden ? 'none' : ''; s.classList.toggle('on', j <= i); s.classList.toggle('now', j === i); }); });
    const b = $$('.pick button', el), set = i => { ph.dataset.shape = b[i].dataset.shape; b.forEach((x, j) => x.setAttribute('aria-pressed', i === j)); }; let n = 0, auto = !calm; b.forEach((x, i) => on(x, 'click', () => { auto = false; set(i); }));
    const id = setInterval(() => { if (auto && live) set(n = (n + 1) % 3); }, 3600); page.timers.push(id);
  },
  '.compare'(el) {
    const ba = $('.ba', el), r = $('input', el), set = x => ba.style.setProperty('--x', x + '%'); let touched = false; on(r, 'input', () => { touched = true; set(r.value); }); on(ba, 'pointermove', e => { if (e.pointerType !== 'mouse') return; touched = true; const b = ba.getBoundingClientRect(), x = clamp((e.clientX - b.left) / b.width) * 100; r.value = x; set(x); });
    let live = false; see(el, x => { live = x; }, { threshold: .4 }); tick((dt, t) => { if (live && !touched && !calm) set(50 + 24 * Math.sin(t * .8)); });
  },
  '.thumbs'(el) {
    const img = $('img', el), s = $('strong', el), b = $$('.pick button', el), o = [['T minus\nnothing', 1.25, '60% 80%'], ['Will it\nfly?', 1.05, '50% 60%'], ['14 days\nto here', 1.55, '58% 30%']]; let n = 0, auto = !calm, live = false;
    const set = i => { n = i; s.textContent = o[i][0]; img.style.transform = `scale(${o[i][1]})`; img.style.objectPosition = o[i][2]; img.style.transformOrigin = '62% 55%'; s.classList.remove('swap'); void s.offsetWidth; s.classList.add('swap'); b.forEach((x, j) => x.setAttribute('aria-pressed', i === j)); };
    b.forEach((x, i) => on(x, 'click', () => { auto = false; set(i); })); set(0); see(el, x => { live = x; }, { threshold: .4 }); page.timers.push(setInterval(() => { if (auto && live) set((n + 1) % 3); }, 3200));
  },
  '.who'(el, films) {
    const f = films.get($('.film', el)), li = $$('li', el), names = f.d.imgs.split(','), pick = i => { if (li[i].classList.contains('on')) return; li.forEach((l, j) => l.classList.toggle('on', i === j)); if (f.cv) f.show(names[i], .3, .8); };
    li.forEach((l, i) => ['pointerenter', 'focus', 'click'].forEach(ev => on(l, ev, () => pick(i))));
  },
  '.how'(how, films) {
    const f = films.get($('.film', how)), li = $$('.steps li', how), names = f.d.imgs.split(','); let i = 0, id = 0;
    const go = (n, hold) => { i = n; li.forEach((l, j) => { l.classList.toggle('on', j === n); $('button', l).setAttribute('aria-expanded', j === n); }); if (f.cv) f.show(names[n], .1, .6); if (hold) { clearInterval(id); how.classList.add('held'); } };
    li.forEach((l, n) => on($('button', l), 'click', () => go(n, true))); see(how, x => { clearInterval(id); if (x && !how.classList.contains('held') && !calm) { go(i); id = setInterval(() => go((i + 1) % li.length), 6000); page.timers.push(id); } }, { threshold: .4 });
  },
  '.month'(el) {
    const li = $$('.cal [data-do]', el), b = $('.month-note b', el), s = $('.month-note span', el); let auto = !calm, n = 0, live = false;
    const set = l => { li.forEach(x => x.classList.toggle('on', x === l)); const d = $('span', l).textContent; b.textContent = d === 'Day one' ? d : d.startsWith('+') ? `Day ${+d.slice(1) + 1}` : `${d.slice(1)} ${d.slice(1) === '1' ? 'day' : 'days'} before`; s.textContent = l.dataset.do; };
    li.forEach(l => ['pointerenter', 'focus', 'click'].forEach(ev => on(l, ev, () => { auto = false; set(l); }))); set(li[0]); see(el, x => { live = x; }, { threshold: .4 }); page.timers.push(setInterval(() => { if (auto && live) set(li[n = (n + 1) % li.length]); }, 1500));
  },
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
  /* films inside ordinary cards resolve on arrival, then again under the pointer */
  $$('.way').forEach(w => { const f = page.films.get($('.film', w)); see(w, x => { f.to = x ? 1 : 0; }, { threshold: .3 }); on(w, 'pointerenter', e => { if (e.pointerType === 'mouse' && !calm) { f.rev = .15; f.to = 1; } }); });
  $$('.copy').forEach(b => on(b, 'click', async () => { const l = $('span', b), m = b.dataset.email, set = t => { l.textContent = t; l.dataset.t = t; }; try { await navigator.clipboard.writeText(m); set('Email copied'); setTimeout(() => set('Copy our email'), 2200); } catch { set(m); } }));
  $$('#main h2.rv').forEach(h => { if (calm || h.children.length) return; const t = h.textContent; h.setAttribute('aria-label', t); h.innerHTML = t.split(' ').map(w => `<span aria-hidden="true">${[...w].map(c => `<i style="--d:${(Math.random() * .7).toFixed(2)}s">${c}</i>`).join('')}</span>`).join(' '); h.classList.add('dz'); });
  $$('#main .rv').forEach(t => { const sib = t.matches('.way, .cell') ? [...t.parentNode.children].indexOf(t) : t.matches('p') ? 1 : 0; t.style.setProperty('--n', sib); see(t, (x, e) => { if (x) t.classList.add('in'); }, { rootMargin: '0px 0px -10% 0px' }); });
}
function unmount() { page.ac.abort(); page.obs.forEach(o => o.disconnect()); page.timers.forEach(clearInterval); page.films.forEach(f => { if (f.v) { f.v.pause(); f.v.removeAttribute('src'); f.v.load(); } if (f.t) lens.free(f.t); }); page = null; }

/* ---------- Shell: navigation, footer, and moving between pages without a reload ---------- */
const nav = $('#nav'), burger = $('.burger'), wipe = $('.wipe'); $('#year').textContent = new Date().getFullYear();
const menu = o => { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); document.documentElement.style.overflow = o ? 'hidden' : ''; };
burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });
let lastY = scrollY; addEventListener('scroll', () => { const y = scrollY; nav.classList.toggle('solid', y > innerHeight * .7); if (Math.abs(y - lastY) > 6) { nav.classList.toggle('away', y > lastY && y > innerHeight * .5 && !nav.classList.contains('open')); lastY = y; } }, { passive: true });
const file = u => (u.split('#')[0].split('?')[0].split('/').pop() || 'index.html').replace(/^$/, 'index.html');
let here = /\.html$/.test(file(location.pathname)) ? file(location.pathname) : 'index.html';
const mine = ['index.html', 'launch.html', 'podcasting.html', 'blog.html', 'audit.html', 'blog-nobody-is-looking.html', 'blog-first-two-seconds.html', 'blog-x-amplification.html'], mark = () => $$('#menu a').forEach(a => { if (a.getAttribute('href') === (here.startsWith('blog') ? 'blog.html' : here)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
const jump = h => { const t = h && document.getElementById(h); if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' }); else scrollTo({ top: 0, behavior: 'instant' }); };
async function visit(name, hash, push = true) {
  let html; const gate = $('.gate'), side = { 'podcasting.html': -1, 'launch.html': 1 }[name], dive = !calm && gate && gate.world.ready && side && scrollY < innerHeight * .5;
  /* leaving through the particles: the shape forms, then comes apart around you */
  if (dive) { gate.pick(side); gate.classList.add('leaving'); gate.world.burstTo = 1.35; }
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
