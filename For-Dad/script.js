const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

// Names come from the link, so anyone can send their own: ?to=Baba&from=Kevin
const params = new URLSearchParams(location.search);
const clean = (s, max) => (s || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);
const TO = clean(params.get('to'), 30) || 'Dad';
const FROM = clean(params.get('from'), 30);
const MSG = clean(params.get('msg'), 140) || 'You never said much, but you were always there.';
if (params.has('clean')) document.body.classList.add('clean');

const GOLDEN = Math.PI * (3 - Math.sqrt(5));   // 137.5° in radians
const PETALS = 34;   // a Fibonacci number, like a real sunflower
const SEEDS = 260;
const T_STEM = 2.2, T_BLOOM = 2.4, T_TEXT = 7.0;

let w, h, L, start = null;

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeOut = (u) => 1 - Math.pow(1 - u, 3);
const easeBack = (u) => 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);

function resize() {
  const dpr = window.devicePixelRatio || 1;
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const side = w > h * 1.1;   // wide screens: flower left, words right
  const size = side ? Math.min(w * 0.17, h * 0.27) : Math.min(w * 0.3, h * 0.17);
  L = side
    ? { side, fx: w * 0.3, fy: h * 0.4, size, ground: h, tx: w * 0.55, ty: h * 0.34, tw: w * 0.41 }
    : { side, fx: w / 2, fy: h * 0.27, size, ground: h * 0.6, tx: w / 2, ty: h * 0.66, tw: w * 0.84 };
  L.title = Math.max(30, Math.min(68, Math.min(w, h) * 0.1));
}

function petalPath(len) {
  const wid = len * 0.3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.55, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.55, wid, 0, 0);
}

// sunflower petals: warm yellow, a little deeper at the base
function petal(len, k) {
  ctx.fillStyle = `hsl(${44 - 8 * k}, 92%, ${58 - 6 * k}%)`;
  ctx.strokeStyle = 'hsl(36, 85%, 38%)';
  ctx.lineWidth = 1;
  petalPath(len);
  ctx.fill();
  ctx.stroke();
}

function stem(t) {
  const p = easeOut(clamp01(t / T_STEM));
  const { fx, fy, ground, size } = L;
  ctx.strokeStyle = '#4f8a4a';
  ctx.lineWidth = Math.max(4, size * 0.08);   // a sturdier stem
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let k = 0; k <= 40 * p; k++) {
    const u = k / 40;
    const x = fx + Math.sin(u * Math.PI) * size * 0.25;
    const y = ground + (fy - ground) * u;
    k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();

  // two leaves unfold once the stem passes them
  [[0.3, -1], [0.5, 1]].forEach(([u, side], n) => {
    const g = easeBack(clamp01((t - 1.0 - n * 0.4) / 1.1));
    if (g <= 0) return;
    ctx.save();
    ctx.translate(fx + Math.sin(u * Math.PI) * size * 0.25, ground + (fy - ground) * u);
    ctx.rotate(side < 0 ? Math.PI + 0.5 : -0.5);
    ctx.fillStyle = '#5c9d55';
    petalPath(size * 0.85 * g);
    ctx.fill();
    ctx.restore();
  });
}

function flower(t) {
  const { fx, fy, size } = L;
  const sway = Math.sin(t * 0.9) * 0.04;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(sway);

  const disc = size * 0.42;

  // Two rings of petals, spaced by the golden angle.
  for (let i = PETALS - 1; i >= 0; i--) {
    const grow = easeBack(clamp01((t - T_BLOOM - i * 0.1) / 0.9));
    if (grow <= 0) continue;
    ctx.save();
    ctx.rotate(i * GOLDEN);
    ctx.translate(disc * 0.8, 0);   // start at the disc's edge
    petal(size * (0.62 + 0.18 * (i % 2)) * grow, i % 2);
    ctx.restore();
  }

  // The seed disc: the sunflower pattern itself, filling in from the middle.
  const n = SEEDS * easeOut(clamp01((t - T_BLOOM - 0.4) / 2.6));
  if (n < 1) { ctx.restore(); return; }
  ctx.fillStyle = '#3a2412';
  ctx.beginPath();
  ctx.arc(0, 0, disc * Math.min(1, Math.sqrt(n / SEEDS) + 0.15), 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < n; i++) {
    const r = disc * 0.95 * Math.sqrt(i / SEEDS);
    ctx.fillStyle = i % 4 ? '#7a4a1e' : '#b07a2a';
    ctx.beginPath();
    ctx.arc(r * Math.cos(i * GOLDEN), r * Math.sin(i * GOLDEN), disc * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// pollen that drifts up once the flower is open
const pollen = Array.from({ length: 36 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() }));
function drift(t) {
  const a = clamp01((t - T_BLOOM - 3) / 2);
  if (!a) return;
  pollen.forEach((p) => {
    const y = (p.y - t * 0.02 * p.s + 10) % 1;
    const x = p.x + Math.sin(t * 0.7 + p.y * 9) * 0.01;
    ctx.fillStyle = `rgba(255, 226, 140, ${a * 0.5 * Math.sin(y * Math.PI)})`;
    ctx.beginPath();
    ctx.arc(x * w, y * h, 1.6 * p.s, 0, Math.PI * 2);
    ctx.fill();
  });
}

function wrap(text, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function words(t) {
  const { tx, ty, tw, side, title } = L;
  ctx.textAlign = side ? 'left' : 'center';
  ctx.textBaseline = 'alphabetic';

  const a = easeOut(clamp01((t - T_TEXT) / 1));
  if (!a) return;
  ctx.fillStyle = `rgba(240, 248, 245, ${a})`;
  ctx.font = `italic 600 ${title}px "Playfair Display", serif`;
  ctx.fillText('For ' + TO, tx, ty + (1 - a) * 14);

  // the message writes itself, one letter at a time
  const size = title * 0.72;
  ctx.font = `500 ${size}px Caveat, cursive`;
  let left = Math.floor(Math.max(0, t - T_TEXT - 1) * 22);
  wrap(MSG, tw).forEach((line, n) => {
    const shown = line.slice(0, Math.max(0, left));
    left -= line.length + 1;
    ctx.fillStyle = 'rgba(214, 232, 226, 0.92)';
    ctx.fillText(shown, tx, ty + title * 0.95 + n * size * 1.15);
  });

  const done = T_TEXT + 1 + MSG.length / 22;
  const f = easeOut(clamp01((t - done - 0.4) / 0.8));
  if (FROM && f) {
    ctx.fillStyle = `rgba(245, 197, 66, ${f})`;
    ctx.font = `500 ${size * 0.9}px Caveat, cursive`;
    const lines = wrap(MSG, tw).length;
    ctx.fillText('— ' + FROM, tx, ty + title * 1.1 + lines * size * 1.15 + size * 0.4);
  }
}

function frame(now) {
  if (start === null) start = now;
  const t = (now - start) / 1000;
  ctx.fillStyle = '#0c1a1e';
  ctx.fillRect(0, 0, w, h);
  drift(t);
  stem(t);
  flower(t);
  words(t);
  requestAnimationFrame(frame);
}

// "Make your own": builds a link with the names in it. Text is only ever drawn on the canvas.
const panel = document.getElementById('panel');
document.getElementById('make').addEventListener('click', () => { panel.hidden = !panel.hidden; });
panel.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = new FormData(panel);
  const url = new URL(location.href.split('?')[0]);
  for (const key of ['to', 'from', 'msg']) {
    const v = clean(data.get(key), key === 'msg' ? 140 : 30);
    if (v) url.searchParams.set(key, v);
  }
  const out = document.getElementById('out');
  try {
    await navigator.clipboard.writeText(url.href);
    out.textContent = 'Copied! Send it to them: ' + url.href;
  } catch {
    out.textContent = url.href;
  }
});
canvas.addEventListener('dblclick', () => { start = null; });

window.addEventListener('resize', resize);
resize();
Promise.all([
  document.fonts.load('500 30px Caveat'),
  document.fonts.load('italic 600 40px "Playfair Display"'),
]).catch(() => {}).finally(() => requestAnimationFrame(frame));
