const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

// Your names come from the link: ?to=Grandma&from=Amina
const params = new URLSearchParams(location.search);
const clean = (s, max) => (s || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);
const TO = clean(params.get('to'), 30) || 'you';
const FROM = clean(params.get('from'), 30);
const MSG = clean(params.get('msg'), 160) ||
  "Some people are home even when they're far away. This Christmas, I'm keeping a light on for you.";
if (params.has('clean')) document.body.classList.add('clean');

const T_OPEN = 1.2, T_SLIDE = 2.3, T_LIFT = 3.8, T_WRITE = 5.2, CPS = 24;
const T_END = T_WRITE + (MSG.length + TO.length) / CPS;   // when the last letter is written

let w, h, start = null;

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// ------------------------------------------------------------ snow
const flakes = Array.from({ length: 140 }, () => ({
  x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8, v: 0.03 + Math.random() * 0.05,
}));
function snow(t) {
  flakes.forEach((f) => {
    const y = (f.y + t * f.v) % 1;
    const x = f.x + Math.sin(t * 0.6 + f.y * 12) * 0.012;
    ctx.fillStyle = `rgba(230, 238, 255, ${0.25 + f.r * 0.2})`;
    ctx.beginPath();
    ctx.arc(x * w, y * h, f.r, 0, Math.PI * 2);
    ctx.fill();
  });
}

// ------------------------------------------------------------ envelope + letter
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

// How much of the text is written by time t, one letter at a time
const typed = (text, t, from) => text.slice(0, Math.max(0, Math.floor((t - from) * CPS)));

function letterSheet(x, y, lw, lh, t, writing) {
  ctx.fillStyle = '#fbf6ea';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 24;
  ctx.fillRect(x - lw / 2, y - lh / 2, lw, lh);
  ctx.shadowBlur = 0;
  if (!writing) return;

  const pad = lw * 0.08;
  const size = Math.max(16, lw * 0.062);
  ctx.font = `500 ${size}px Caveat, cursive`;
  ctx.fillStyle = '#2b2f3a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const left = x - lw / 2 + pad;
  let ty = y - lh / 2 + pad;

  const greet = 'Dear ' + TO + ',';
  ctx.fillText(typed(greet, t, T_WRITE), left, ty);
  ty += size * 1.5;

  let at = T_WRITE + greet.length / CPS + 0.3;
  wrap(MSG, lw - pad * 2).forEach((line) => {
    ctx.fillText(typed(line, t, at), left, ty);
    at += (line.length + 1) / CPS;
    ty += size * 1.2;
  });

  const f = clamp01((t - T_END - 0.6) / 0.8);
  if (FROM && f) {
    ctx.globalAlpha = f;
    ctx.fillStyle = '#b5532f';
    ctx.textAlign = 'right';
    ctx.fillText('— ' + FROM, x + lw / 2 - pad, ty + size * 0.4);
    ctx.globalAlpha = 1;
  }
}

function scene(t) {
  const cx = w / 2;
  const ew = Math.min(w * 0.5, h * 0.62);   // envelope size
  const eh = ew * 0.62;
  const fade = 1 - ease(clamp01((t - T_LIFT) / 1.1));
  const ey = h * 0.55 + (1 - ease(clamp01(t / 0.9))) * 30 + (1 - fade) * h * 0.4;
  const top = ey - eh / 2;

  // the letter's final size on screen
  const LW = Math.min(w * 0.7, h * 1.05, 560);
  const LH = LW * 0.58;

  const open = ease(clamp01((t - T_OPEN) / 0.9));       // 0 = flap closed, 1 = flap up
  const slide = ease(clamp01((t - T_SLIDE) / 1.3));     // letter coming out
  const lift = ease(clamp01((t - T_LIFT) / 1.2));       // letter to the centre

  // letter rect: starts tucked inside, then grows to the middle of the screen
  const lw = lerp(ew * 0.88, LW, lift);
  const lh = lerp(eh * 0.8, LH, lift);
  const ly = lerp(lerp(ey, top - eh * 0.25, slide), h * 0.47, lift);

  ctx.globalAlpha = fade;
  ctx.fillStyle = '#8a2f2f';                             // back of the envelope
  ctx.fillRect(cx - ew / 2, top, ew, eh);
  if (open > 0.5) flap(cx, top, ew, eh, open);           // open flap sits behind the letter
  ctx.globalAlpha = 1;

  if (fade > 0.01 || lift > 0) letterSheet(cx, ly, lw, lh, t, lift >= 1);

  ctx.globalAlpha = fade;
  ctx.fillStyle = '#a33a36';                             // front pocket
  ctx.beginPath();
  ctx.moveTo(cx - ew / 2, top);
  ctx.lineTo(cx, ey + eh * 0.05);
  ctx.lineTo(cx + ew / 2, top);
  ctx.lineTo(cx + ew / 2, top + eh);
  ctx.lineTo(cx - ew / 2, top + eh);
  ctx.closePath();
  ctx.fill();
  if (open <= 0.5) flap(cx, top, ew, eh, open);
  ctx.globalAlpha = 1;

  candle(t, cx + LW / 2 + Math.min(70, w * 0.06), h * 0.47 + LH / 2, LW);
}

function flap(cx, top, ew, eh, open) {
  const tip = top + eh * 0.55 * Math.cos(open * Math.PI);   // folds up and over
  ctx.fillStyle = open > 0.5 ? '#7a2828' : '#b8433e';
  ctx.beginPath();
  ctx.moveTo(cx - ew / 2, top);
  ctx.lineTo(cx, tip);
  ctx.lineTo(cx + ew / 2, top);
  ctx.closePath();
  ctx.fill();
  // a small wax seal on the closed flap
  if (open < 0.3) {
    ctx.fillStyle = '#f2b84b';
    ctx.beginPath();
    ctx.arc(cx, tip - eh * 0.06, eh * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ------------------------------------------------------------ candle
function candle(t, x, base, LW) {
  const show = ease(clamp01((t - T_END - 0.2) / 0.8));
  if (!show) return;
  const cw = Math.max(14, LW * 0.05);
  const ch = cw * 2.6;
  ctx.globalAlpha = show;
  ctx.fillStyle = '#efe6d2';
  ctx.fillRect(x - cw / 2, base - ch, cw, ch);
  ctx.strokeStyle = '#3a3a3a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, base - ch);
  ctx.lineTo(x, base - ch - cw * 0.3);
  ctx.stroke();

  const lit = ease(clamp01((t - T_END - 1.1) / 0.7));
  if (lit) {
    const fy = base - ch - cw * 0.3;
    const flick = 1 + Math.sin(t * 13) * 0.05 + Math.sin(t * 7.3) * 0.04;
    const glow = ctx.createRadialGradient(x, fy - cw * 0.6, 0, x, fy - cw * 0.6, cw * 7);
    glow.addColorStop(0, `rgba(255, 190, 90, ${0.35 * lit})`);
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - cw * 7, fy - cw * 7.6, cw * 14, cw * 14);
    ctx.fillStyle = `rgba(255, 214, 120, ${lit})`;
    ctx.beginPath();
    ctx.ellipse(x, fy - cw * 0.55 * flick, cw * 0.32, cw * 0.7 * flick * lit, Math.sin(t * 2) * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 250, 230, ${lit})`;
    ctx.beginPath();
    ctx.ellipse(x, fy - cw * 0.38, cw * 0.13, cw * 0.3 * lit, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function frame(now) {
  if (start === null) start = now;
  const t = (now - start) / 1000;
  ctx.fillStyle = '#0d1526';
  ctx.fillRect(0, 0, w, h);
  snow(t);
  scene(t);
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
    const v = clean(data.get(key), key === 'msg' ? 160 : 30);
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
document.fonts.load('500 30px Caveat').catch(() => {}).finally(() => requestAnimationFrame(frame));
