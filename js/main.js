/* Paste your Calendly (or other booking) link between the quotes.
   While it is empty, every "Book a call" button opens an email instead. */
const BOOKING_URL = '';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (v, a, b) => clamp((v - a) / (b - a));
if (BOOKING_URL) $$('[data-book]').forEach(a => { a.href = BOOKING_URL; a.target = '_blank'; a.rel = 'noopener'; });
$('#year').textContent = new Date().getFullYear();

/* Menu */
const nav = $('#nav'), toggle = $('.nav-toggle');
const menu = o => { nav.classList.toggle('open', o); toggle.setAttribute('aria-expanded', o); };
toggle.addEventListener('click', () => menu(!nav.classList.contains('open')));
$$('.nav-links a').forEach(a => a.addEventListener('click', () => menu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); toggle.focus(); } });
document.addEventListener('click', e => { if (!nav.contains(e.target)) menu(false); });

/* Copy email */
const copy = $('#copy');
copy.addEventListener('click', async () => {
  const l = $('span', copy), m = copy.dataset.email;
  try { await navigator.clipboard.writeText(m); l.textContent = 'Email copied'; } catch { l.textContent = m; return; }
  setTimeout(() => { l.textContent = 'Copy our email'; }, 2200);
});

/* Video: load near the screen, play only while visible */
const play = v => { if (calm) return; if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); };
new IntersectionObserver(([e]) => { const v = $('.hero-video'); e.isIntersecting ? play(v) : v.pause(); }).observe($('.hero'));

/* Services: the mark is a window that opens onto each scene */
const zoom = $('.zoom'), cut = $('.cut'), line = $('.zoom-line'), scenes = $$('.scene');
const shape = new Path2D($('#mark path').getAttribute('d'));
const FX = -25, FY = -6.05; /* a point inside the left arm, where the zoom goes through */
let near = false, last = -1;
new IntersectionObserver(([e]) => { near = e.isIntersecting; if (!near) scenes.forEach(s => $('video', s).pause()); else { scenes.forEach(s => { const v = $('video', s); if (!calm && !v.src) { v.src = v.dataset.src; v.preload = 'auto'; } }); if (calm) return; tick(); } }, { rootMargin: '60% 0px' }).observe(zoom);
function drawCut(k) {
  const d = Math.min(devicePixelRatio || 1, 2), w = cut.clientWidth, h = cut.clientHeight, c = cut.getContext('2d');
  if (cut.width !== Math.round(w * d) || cut.height !== Math.round(h * d)) { cut.width = Math.round(w * d); cut.height = Math.round(h * d); }
  cut.style.display = k >= 1 ? 'none' : 'block'; if (k >= 1) return;
  const s0 = Math.min(w / 105, h * .56 / 88), s1 = Math.max(h / 2 / 5, w / 2 / 14), s = s0 * Math.pow(s1 / s0, k * k * (3 - 2 * k)), p = clamp(k * 2.2);
  const px = p * FX, py = p * FY, cx = w / 2, cy = h * (.4 + .1 * p);
  c.setTransform(d, 0, 0, d, 0, 0); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'destination-out'; c.translate(cx, cy); c.scale(s, s); c.translate(-px, -py); c.fill(shape);
}
function services() {
  const b = zoom.getBoundingClientRect(), p = clamp(-b.top / (b.height - innerHeight));
  const k = span(p, .05, .34); drawCut(k); line.style.opacity = 1 - span(p, .05, .14); line.style.visibility = p > .15 ? 'hidden' : 'visible';
  const marks = [[.3, .52], [.54, .75], [.77, 1.1]];
  scenes.forEach((s, i) => {
    const start = i ? marks[i][0] - .03 : 0, a = i ? span(p, start, start + .035) : 1, live = a > 0 && (i === 2 || span(p, marks[i + 1][0] - .03, marks[i + 1][0] + .006) < 1);
    s.classList.toggle('on', live); s.style.opacity = live ? a : 0;
    const o = Math.min(span(p, marks[i][0], marks[i][0] + .05), 1 - span(p, marks[i][1] - .035, marks[i][1])); s.style.setProperty('--o', o.toFixed(3)); s.style.setProperty('--dim', (o * .42).toFixed(3));
    const v = $('video', s); if (live && near) { if (v.paused) play(v); } else if (!v.paused) v.pause();
  });
}
let q = false; const tick = () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; if (near) services(); }); } };
if (!calm) { addEventListener('scroll', tick, { passive: true }); addEventListener('resize', () => { drawCut(0); tick(); }); drawCut(0); }

/* Waveforms */
const amp = i => 12 + 88 * Math.abs(Math.sin(i * .37) * Math.cos(i * .11 + .4)) * (.5 + .5 * Math.abs(Math.sin(i * 1.9)));
const bars = (el, n, f = 1) => { el.innerHTML = Array.from({ length: n }, (_, i) => `<i style="height:${amp(i * f + 3).toFixed(0)}%"></i>`).join(''); return $$('i', el); };
bars($('.mini-wave'), 64).forEach((b, i) => b.classList.toggle('on', i < 21));

/* One episode, many pieces */
const im = n => `background-image:url(assets/${n})`, ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const av = '<span class="av"><svg aria-hidden="true"><use href="#mark"/></svg></span>';
const clip = (t, b, p, pos = '50%') => ({ f: 0, h: `<div class="pc v" style="${im(b)};background-position:${pos} 50%">${ic(p)}<b class="cap">${t}</b></div>` });
const pieces = [
  [clip('We were <mark>nine days</mark> from zero.', 'img/mic2.webp', 'instagram', '32%'), { f: 3, h: `<div class="pc h" style="${im('img/pad.webp')};background-position:50% 20%"><b class="th">The bet nobody liked</b></div>` }, { f: 5, h: `<div class="pc t"><div class="post-top">${av}<div><b>Guest kit</b><span>Ready to share</span></div></div><p>Two clips, a post for you, a post for your company and the episode link.</p></div>` }, clip('Hire for <mark>year two.</mark>', 'video/globe.jpg', 'tiktok', '20%')],
  [{ f: 1, h: `<div class="pc h" style="${im('video/mic.jpg')}">${ic('youtube')}<b class="th">Almost out of money</b><time>8:12</time></div>` }, clip('The first no <mark>was right.</mark>', 'video/launch.jpg', 'linkedin'), { f: 4, h: `<div class="pc t"><h4>What the first ten customers teach you</h4><p>Most teams treat early customers as proof. It is more useful to treat them as questions the product has not answered yet.</p></div>` }, { f: 3, h: `<div class="pc h" style="${im('video/hero.jpg')};background-position:100% 30%"><b class="th">First ten</b></div>` }, clip('Nobody buys <mark>the roadmap.</mark>', 'img/city.webp', 'x')],
  [{ f: 2, h: `<div class="pc h" style="${im('img/dawn.webp')};background-position:50% 90%"><i class="play"></i><time>0:52</time></div>` }, clip('Say it <mark>in public.</mark>', 'video/mic.jpg', 'instagram', '78%'), { f: 1, h: `<div class="pc h" style="${im('img/city.webp')}">${ic('youtube')}<b class="th">Hiring for year two</b><time>9:47</time></div>` }, { f: 3, h: `<div class="pc h" style="${im('img/mic2.webp')}"><b class="th">Nine days left</b></div>` }],
];
$('.wall-in').innerHTML = pieces.map(c => { const h = c.map(x => x.h.replace('class="pc', `data-f="${x.f}" class="pc`)).join(''); return `<div class="col">${h}${h}</div>`; }).join('');
const formats = [
  ['Short clips', 5, [[4, 6], [17, 19], [30, 32], [41, 43], [52, 54]], 'Five vertical clips. One idea each, with captions and a strong first line.'],
  ['Highlights', 2, [[10, 18], [36, 46]], 'Two longer cuts for people who want more than a clip but not the full hour.'],
  ['Trailer', 1, [[3, 4], [21, 22], [33, 34], [48, 49]], 'A 45 to 60 second teaser that goes out before the episode does.'],
  ['Thumbnails', 3, [[0, 60]], 'One for the episode and one for each highlight. A clear subject and a short line.'],
  ['Article', 1, [[8, 26], [34, 50]], 'A written piece for your site, so search can find the ideas too.'],
  ['Guest kit', 1, [[17, 19], [41, 43]], 'A ready to share folder, so your guest’s audience hears about the show too.'],
];
const tabs = $('.formats'), wall = $('#wall'), ticks = bars($('.tl-bars'), 180, .8), cards = $$('.pc', wall), note = $('.tl-text');
tabs.innerHTML = formats.map((f, i) => `<button type="button" role="tab" id="tab-${i}" aria-controls="wall">${f[0]}<span>${f[1]}</span></button>`).join('');
const btns = $$('button', tabs);
function pick(i, focus) {
  btns.forEach((b, j) => { b.setAttribute('aria-selected', i === j); b.tabIndex = i === j ? 0 : -1; });
  wall.setAttribute('aria-labelledby', `tab-${i}`); cards.forEach(c => c.classList.toggle('on', +c.dataset.f === i)); note.textContent = formats[i][3];
  ticks.forEach((t, j) => { const m = j / 3; t.classList.toggle('on', formats[i][2].some(([a, b]) => m >= a && m < b)); });
  if (focus) btns[i].focus({ preventScroll: true });
  if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: btns[i].offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' });
}
btns.forEach((b, i) => {
  b.addEventListener('click', () => pick(i));
  b.addEventListener('keydown', e => { const n = formats.length, to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key]; if (to !== undefined) { e.preventDefault(); pick((to + n) % n, true); } });
});
pick(0);

/* 3D objects: 30 rendered frames in a 6 by 5 sheet. They sway, and follow a drag or the pointer */
$$('.obj').forEach(cv => {
  const c = cv.getContext('2d'), sheet = new Image(), N = 30; let f = 0, to = null, id = 0, t0 = 0;
  const draw = k => { if (!sheet.naturalWidth) return; const i = ((Math.round(k) % N) + N) % N, s = sheet.width / 6; c.clearRect(0, 0, 480, 480); c.drawImage(sheet, (i % 6) * s, Math.floor(i / 6) * s, s, s, 0, 0, 480, 480); };
  const loop = t => { const dt = Math.min(60, t - (t0 || t)); t0 = t; if (to === null) f = (f + dt * N / 7000) % N; else f += (to - f) * .16; draw(f); id = requestAnimationFrame(loop); };
  const card = cv.closest('.offer');
  card.addEventListener('pointermove', e => { if (calm) return; const b = card.getBoundingClientRect(); to = N * .25 + clamp((e.clientX - b.left) / b.width) * N * .5; if (f > N * .75 + 1) f = N * 1.5 - f; if (f < N * .25 - 1) f = N * .5 - f; });
  card.addEventListener('pointerleave', () => { to = null; });
  sheet.onload = () => draw(0);
  new IntersectionObserver(([e]) => { cancelAnimationFrame(id); t0 = 0; if (e.isIntersecting) { if (!sheet.src) sheet.src = cv.dataset.sprite; if (!calm) id = requestAnimationFrame(loop); } }, { rootMargin: '300px' }).observe(cv);
});

/* Footer: the logo drawn in the brand halftone, swelling under the pointer */
{
  const cv = $('.dotlogo'), logo = new Image(); let pts = [], c, w, h, g, mx = -999, my = -999, id = 0, W = 0;
  const build = () => {
    const st = getComputedStyle(cv), pad = parseFloat(st.paddingLeft), d = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth - pad * 2; h = Math.round(w * 220 / 1287); if (w < 10 || w === W) return; W = w;
    cv.width = w * d; cv.height = h * d; c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); g = Math.max(3.2, w / 210);
    const nx = Math.floor(w / g), ny = Math.floor(h / g), o = document.createElement('canvas'); o.width = nx * 4; o.height = ny * 4; const x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(logo, 0, 0, nx * 4, ny * 4);
    const a = x.getImageData(0, 0, nx * 4, ny * 4).data; pts = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let s = 0; for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) s += a[((j * 4 + v) * nx * 4 + i * 4 + u) * 4 + 3]; if (s > 500) pts.push([(i + .5) * g, (j + .5) * g, Math.sqrt(s / 4080)]); }
    draw(0);
  };
  const draw = t => { c.clearRect(0, 0, w, h); for (const [x, y, s] of pts) { const k = clamp(1 - Math.hypot(x - mx, y - my) / 130), m = .5 + .5 * Math.sin(x / w * 7 - t / 1500 + y / h), r = g * s * (.44 + .2 * m + .4 * k); c.fillStyle = k > .05 ? `rgb(255 ${255 - 165 * k} ${255 - 224 * k})` : `rgb(255 255 255 / ${.35 + .4 * m})`; c.fillRect(x - r / 2, y - r / 2, r, r); } };
  const loop = t => { draw(t); id = requestAnimationFrame(loop); };
  logo.onload = () => { build(); addEventListener('resize', build); if (!calm) new IntersectionObserver(([e]) => { cancelAnimationFrame(id); if (e.isIntersecting) id = requestAnimationFrame(loop); }).observe(cv); };
  logo.src = 'assets/logo.svg';
  cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); mx = e.clientX - b.left - parseFloat(getComputedStyle(cv).paddingLeft); my = e.clientY - b.top; }); cv.addEventListener('pointerleave', () => { mx = my = -999; });
}

/* Reveals */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
$$('.head, .card, .every-copy, .offer, .process-grid > div, .promise-grid > *, .faq-grid > *, .closing-copy').forEach(t => { t.classList.add('rv'); if (t.matches('.offer, .card')) t.style.setProperty('--n', [...t.parentNode.children].indexOf(t) % 3); io.observe(t); });
$$('.gantt li').forEach((l, i) => l.style.setProperty('--n', i + 3));
