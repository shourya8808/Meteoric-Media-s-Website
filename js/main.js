/* Paste your Calendly (or other booking) link between the quotes.
   While it is empty, every "Book a call" button opens an email instead. */
const BOOKING_URL = '';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

if (BOOKING_URL) $$('[data-book]').forEach(a => { a.href = BOOKING_URL; a.target = '_blank'; a.rel = 'noopener'; });
$('#year').textContent = new Date().getFullYear();

/* Navigation */
const nav = $('#nav'), toggle = $('.nav-toggle');
const setMenu = open => { nav.classList.toggle('open', open); toggle.setAttribute('aria-expanded', open); };
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
$$('.nav-links a').forEach(a => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); } });
document.addEventListener('click', e => { if (!nav.contains(e.target)) setMenu(false); });

/* Copy email */
const copy = $('#copy');
copy.addEventListener('click', async () => {
  const label = $('span', copy), email = copy.dataset.email;
  try { await navigator.clipboard.writeText(email); label.textContent = 'Email copied'; }
  catch { label.textContent = email; return; }
  setTimeout(() => { label.textContent = 'Copy our email'; }, 2200);
});

/* Run a drawing loop only while its element is on screen */
function whileVisible(el, draw) {
  let id = 0;
  const loop = t => { draw(t); id = requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { cancelAnimationFrame(id); if (e.isIntersecting) id = requestAnimationFrame(loop); }).observe(el);
}
function fit(canvas) {
  const d = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = w * d; canvas.height = h * d;
  const c = canvas.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
  return { c, w, h };
}

/* Sky: stars and the occasional meteor */
{
  const cv = $('.hero-sky'); let c, w, h, stars, meteors = [], next = 900;
  const size = () => {
    ({ c, w, h } = fit(cv));
    stars = Array.from({ length: Math.round(w * h / 3200) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() ** 3 * 1.2 + .35, a: Math.random() * .55 + .15, p: Math.random() * 6.3 }));
    if (calm) draw(0);
  };
  function draw(t) {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#dfe4f0';
    for (const s of stars) { c.globalAlpha = s.a * (.75 + .25 * Math.sin(t / 900 + s.p)); c.beginPath(); c.arc(s.x, s.y, s.r, 0, 6.3); c.fill(); }
    if (t > next && !calm) {
      const big = Math.random() < .35;
      meteors.push({ x: w * (.35 + Math.random() * .8), y: -40, len: big ? 340 : 170, v: big ? 9 : 12, wd: big ? 3 : 1.6, life: 0 });
      next = t + 1500 + Math.random() * 2600;
    }
    meteors = meteors.filter(m => m.y < h * .8 && m.x > -400);
    for (const m of meteors) {
      m.x -= m.v * .82; m.y += m.v * .57; m.life++;
      const a = Math.min(1, m.life / 18) * clamp(1 - m.y / (h * .72)), tx = m.x + m.len * .82, ty = m.y - m.len * .57;
      const g = c.createLinearGradient(m.x, m.y, tx, ty); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(169,177,194,0)');
      c.globalAlpha = a; c.strokeStyle = g; c.lineWidth = m.wd; c.lineCap = 'round';
      c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(tx, ty); c.stroke();
    }
    c.globalAlpha = 1;
  }
  size(); addEventListener('resize', size);
  if (!calm) whileVisible(cv, draw);
}

/* Brand halftone: squares that swell around a slow light and the pointer */
$$('.dots').forEach(cv => {
  let c, w, h, px = null, py = 0; const box = cv.parentElement, gap = 11;
  const size = () => { ({ c, w, h } = fit(cv)); if (calm) draw(0); };
  function draw(t) {
    c.clearRect(0, 0, w, h); c.fillStyle = '#4d566c';
    const lx = w * (.72 + .14 * Math.sin(t / 3800)), ly = h * (.2 + .1 * Math.cos(t / 3100)), R = Math.max(w, h) * .62;
    for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) {
      let k = clamp(1 - Math.hypot(x - lx, y - ly) / R) ** 1.6;
      if (px !== null) k = Math.max(k, clamp(1 - Math.hypot(x - px, y - py) / 170));
      const s = 1 + k * 8; c.globalAlpha = .22 + k * .62; c.fillRect(x - s / 2, y - s / 2, s, s);
    }
  }
  box.addEventListener('pointermove', e => { const b = box.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top; });
  box.addEventListener('pointerleave', () => { px = null; });
  size(); addEventListener('resize', size);
  if (!calm) whileVisible(cv, draw);
});

/* Statement: waveform and words light up with scroll */
const amp = i => 14 + 86 * Math.abs(Math.sin(i * .37) * Math.cos(i * .11 + .4)) * (.55 + .45 * Math.abs(Math.sin(i * 1.9)));
const wave = $('.wave');
wave.innerHTML = Array.from({ length: 72 }, (_, i) => `<i style="height:${amp(i).toFixed(0)}%"></i>`).join('');
const lit = $('.lit');
lit.innerHTML = lit.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
const statement = $('.statement'), bars = $$('i', wave), words = $$('span', lit), scenes = $$('.scene');

let queued = false;
function onScroll() {
  queued = false;
  nav.classList.toggle('stuck', scrollY > 30);
  const b = statement.getBoundingClientRect();
  const p = calm ? 1 : clamp((-b.top + innerHeight * .3) / (b.height - innerHeight * .85));
  bars.forEach((e, i) => e.classList.toggle('on', i / bars.length < p));
  words.forEach((e, i) => e.classList.toggle('on', i / words.length < p));
  if (!calm) scenes.forEach((s, i) => {
    const top = s.parentElement.getBoundingClientRect().top + i * innerHeight;
    if (Math.abs(top) < innerHeight * 1.2) s.style.setProperty('--s', (1.09 + clamp(top / innerHeight, -1, 1) * .09).toFixed(4));
  });
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); onScroll();

/* One episode, many formats */
const img = n => `background-image:url(assets/img/${n}.webp)`;
const formats = [
  { name: 'Short clips', count: 5, cls: 'clips', spans: [[4, 6], [17, 19], [30, 32], [41, 43], [52, 54]],
    text: 'Five vertical clips, each built around one idea, with captions and a strong first line. Made for Shorts, Reels, LinkedIn and X.',
    html: ['Nobody buys the roadmap.', 'We almost ran out of money.', 'Hire for the second year.', 'The first no was right.', 'Why we said it in public.'].map((t, i) => `<div class="frame f-clip" style="--i:${i};${img(['podcast', 'moon', 'launch', 'signal', 'blackhole'][i])}"><b>${t}</b></div>`).join('') },
  { name: 'Highlights', count: 2, cls: 'highlights', spans: [[10, 18], [36, 46]],
    text: 'Two longer cuts for people who want more than a clip but are not ready for the full hour. Each gets its own thumbnail.',
    html: `<div class="frame f-wide" style="${img('launch')}"><time>8:12</time><b>How the first ten customers happened</b></div><div class="frame f-wide" style="--i:1;${img('signal')}"><time>9:47</time><b>What investors ask when you leave</b></div>` },
  { name: 'Trailer', count: 1, cls: 'trailer', spans: [[3, 4], [21, 22], [33, 34], [48, 49]],
    text: 'A 45 to 60 second teaser that goes out a few days before the episode, so release day already has an audience.',
    html: `<div class="frame f-wide f-solo" style="${img('podcast')}"><time>0:52</time><b>This Thursday</b><span class="play"></span></div>` },
  { name: 'Thumbnails', count: 3, cls: 'thumbs', spans: [[0, 60]],
    text: 'One for the episode and one for each highlight. A clear subject and a short line that sells the idea, not only the guest’s name.',
    html: `<div class="frame f-wide f-thumb f-main" style="${img('blackhole')}"><b>We almost<br>disappeared</b></div><div class="thumb-side"><div class="frame f-wide f-thumb" style="${img('launch')}"><b>First ten</b></div><div class="frame f-wide f-thumb" style="${img('signal')}"><b>After you leave</b></div></div>` },
  { name: 'Article', count: 1, cls: 'article', spans: [[8, 26], [34, 50]],
    text: 'A written piece built from what was said in the episode and published on your site, so search can find the ideas too.',
    html: `<div class="doc"><h4>What the first ten customers teach you</h4><p>Most teams treat their first customers as proof. The more useful way to see them is as a set of questions the product has not answered yet.</p><p>In this episode, we walk through how those early conversations shaped the company, and which of them turned out to be wrong.</p><p>It starts with a sales call that should have ended after five minutes.</p></div>` },
  { name: 'Guest kit', count: 1, cls: 'kit-view', spans: [[17, 19], [41, 43]],
    text: 'A ready to share folder for your guest. When sharing is easy, their audience hears about the show as well as yours.',
    html: `<div class="kit"><div>Selected clips <span>2 or 3 videos</span></div><div>Post for the guest <span>Ready to paste</span></div><div>Post for their company <span>Ready to paste</span></div><div>Episode link <span>With a time to post</span></div></div>` },
];
const tabs = $('.stage-tabs'), preview = $('.stage-preview'), text = $('.stage-text'), line = $('.timeline'), view = $('.stage-view');
line.innerHTML = Array.from({ length: 120 }, (_, i) => `<i style="height:${amp(i * 1.3 + 5).toFixed(0)}%"></i>`).join('');
const ticks = $$('i', line);
tabs.innerHTML = formats.map((f, i) => `<button type="button" role="tab" id="tab-${i}" aria-controls="stage-view">${f.name}<span>${f.count}</span></button>`).join('');
const buttons = $$('button', tabs);
function pick(i, focus) {
  const f = formats[i];
  buttons.forEach((b, j) => { b.setAttribute('aria-selected', i === j); b.tabIndex = i === j ? 0 : -1; });
  view.setAttribute('aria-labelledby', `tab-${i}`);
  preview.className = `stage-preview is-${f.cls}`; preview.innerHTML = f.html; text.textContent = f.text;
  ticks.forEach((t, j) => { const m = j / 2; t.classList.toggle('on', f.spans.some(([a, b]) => m >= a && m < b)); });
  if (focus) { buttons[i].focus({ preventScroll: true }); }
  const b = buttons[i]; if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: b.offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' });
}
buttons.forEach((b, i) => {
  b.addEventListener('click', () => pick(i));
  b.addEventListener('keydown', e => {
    const n = formats.length, to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); pick((to + n) % n, true); }
  });
});
pick(0);

/* Quiet reveals */
const targets = $$('.split-head, .stage, .offers h2, .offer, .who h2, .who-list div, .process h2, .steps li, .promise .wrap, .faq h2, .faq-list, .closing-copy');
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
targets.forEach(t => { t.classList.add('rv'); io.observe(t); });
