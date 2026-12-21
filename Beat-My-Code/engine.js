const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const FPS = 60;
const FONT = 'Inter, system-ui, sans-serif';

const HOOK = 2;
const LEVEL_TIMES = [[2, 13], [13, 24], [24, 35], [35, 46], [46, 59]];
const END = 61;
const NAMES = ['EASY', 'NORMAL', 'HARD', 'EXPERT', 'EXTREME'];

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (u) => 1 - Math.pow(1 - clamp01(u), 3);

let challenge = null;

function defineChallenge(c) {
  challenge = c;
}

function levelAt(t) {
  const i = LEVEL_TIMES.findIndex(([a, b]) => t >= a && t < b);
  return i < 0 ? null : { index: i, start: LEVEL_TIMES[i][0], end: LEVEL_TIMES[i][1], local: t - LEVEL_TIMES[i][0] };
}

function resultAt(t) {
  const lv = levelAt(t);
  if (!lv || lv.local < 0.7) return null;
  return challenge.check(lv.index, lv.local);
}

function text(str, x, y, size, color, weight = 900, align = 'center') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size / 7;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function background(t) {
  const g = ctx.createRadialGradient(W / 2, H * 0.52, 80, W / 2, H * 0.52, H * 0.75);
  g.addColorStop(0, '#141830');
  g.addColorStop(1, '#05060b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 337.7) % W, y = (i * 571.3 + t * (6 + (i % 5) * 3)) % H;
    const s = 1 + (i % 3);
    ctx.globalAlpha = 0.15 + 0.25 * Math.abs(Math.sin(t * 0.8 + i));
    ctx.fillRect(x, y, s, s);
  }
  ctx.globalAlpha = 1;
}

function header(t, lv) {
  text('CAN YOU BEAT MY CODE?', W / 2, 190, 46, '#c4b5fd', 800);
  if (!lv) return;
  const pop = 1 + 0.35 * (1 - ease(lv.local / 0.35));
  ctx.save();
  ctx.translate(W / 2, 285);
  ctx.scale(pop, pop);
  text(`LEVEL ${lv.index + 1}`, 0, 0, 96, '#ffffff');
  ctx.restore();
  const colors = ['#4ade80', '#38bdf8', '#facc15', '#fb923c', '#f43f5e'];
  text(NAMES[lv.index], W / 2, 372, 40, colors[lv.index], 800);
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(W / 2 + (i - 2) * 44, 430, 11, 0, Math.PI * 2);
    ctx.fillStyle = i < lv.index ? '#a78bfa' : i === lv.index ? '#ffffff' : 'rgba(255,255,255,0.18)';
    ctx.fill();
  }
}

function hook(t) {
  const a = ease(t / 0.3) * (1 - clamp01((t - HOOK + 0.25) / 0.25));
  if (a <= 0) return;
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(5, 6, 11, 0.55)';
  ctx.fillRect(0, 0, W, H);
  text('CAN YOU BEAT', W / 2, 700, 110, '#ffffff');
  text('ALL 5 LEVELS?', W / 2, 830, 110, '#facc15');
  text('Pause when the beam', W / 2, 1010, 54, '#e9d5ff', 800);
  text('hits the star ★', W / 2, 1080, 54, '#e9d5ff', 800);
  ctx.globalAlpha = 1;
}

function payoff(t) {
  const u = t - LEVEL_TIMES[4][1];
  if (u < 0) return;
  const a = ease(u / 0.35);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(5, 6, 11, 0.7)';
  ctx.fillRect(0, 0, W, H);
  text('HOW MANY DID', W / 2, 720, 100, '#ffffff');
  text('YOU BEAT?', W / 2, 840, 100, '#ffffff');
  text('? / 5', W / 2, 1010, 150, '#facc15');
  text('Comment your score', W / 2, 1160, 54, '#e9d5ff', 800);
  ctx.globalAlpha = 1;
}

function verdict(lv, result, reveal) {
  if (result === 'win') {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
    ctx.fillRect(0, 0, W, H);
    text('YOU BEAT', W / 2, 1520, 92, '#facc15');
    text(`LEVEL ${lv.index + 1}!`, W / 2, 1620, 92, '#facc15');
  } else if (result === 'close') {
    text('SO CLOSE!', W / 2, 1540, 80, '#fb923c');
  } else if (reveal) {
    text('MISSED', W / 2, 1540, 80, '#f87171');
  }
}

function render(t, paused = false) {
  const lv = levelAt(t);
  background(t);
  const shown = lv || levelAt(Math.min(LEVEL_TIMES[4][1] - 0.001, Math.max(LEVEL_TIMES[0][0], t)));
  challenge.draw(shown.index, t - shown.start, resultAt(t));
  header(t, lv);
  if (lv) {
    const fade = 1 - clamp01(lv.local / 0.35);
    if (fade > 0 && lv.index > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.35 * fade})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (lv.local < 1.4) text('Pause when the beam hits the star', W / 2, 1560, 44, `rgba(233, 213, 255, ${1 - clamp01((lv.local - 1) / 0.4)})`, 700);
    const result = resultAt(t);
    if (result || paused) verdict(lv, result, paused);
  }
  if (t < HOOK) hook(t);
  payoff(t);
}

function winFrames() {
  const levels = LEVEL_TIMES.map(() => []);
  for (let f = 0; f < END * FPS; f++) {
    const t = f / FPS;
    if (resultAt(t) === 'win') levels[levelAt(t).index].push(f);
  }
  return levels;
}

window.render = render;
window.winFrames = winFrames;

if (!location.search.includes('film')) {
  let start = null, pausedAt = null, offset = 0;
  const loop = (ms) => {
    if (start === null) start = ms;
    const t = pausedAt ?? ((ms - start) / 1000 + offset) % END;
    render(t, pausedAt !== null);
    requestAnimationFrame(loop);
  };
  const toggle = () => {
    const now = performance.now();
    if (pausedAt === null) {
      pausedAt = Math.round((((now - start) / 1000 + offset) % END) * FPS) / FPS;
    } else {
      offset = pausedAt;
      start = now;
      pausedAt = null;
    }
  };
  canvas.addEventListener('click', toggle);
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
  });
  requestAnimationFrame(loop);
}
