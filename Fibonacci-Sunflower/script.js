const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const angleEl = document.getElementById('angle');
const nameEl = document.getElementById('name');
const hint = document.querySelector('.hint');

const SEEDS = 1500;
const GOLDEN = 180 * (3 - Math.sqrt(5));   // 137.5077...°
const GROW = 3.5;                            // seconds to grow every seed

// The tour: hold the golden angle, then visit angles that are simple fractions of a turn.
const STOPS = [
  { deg: GOLDEN, name: 'golden angle', hold: 2 },
  { deg: 137.6,  name: 'nudged by 0.09° → gaps open up', hold: 1.6 },
  { deg: 138,    name: '138° = 23/60 of a turn → 60 spokes', hold: 1.6 },
  { deg: 135,    name: '135° = 3/8 of a turn → 8 spokes', hold: 1.6 },
  { deg: 144,    name: '144° = 2/5 of a turn → 5 spokes', hold: 1.6 },
  { deg: GOLDEN, name: 'back to golden: no spokes at all', hold: 2.4 },
];
const MOVE = 1.4;                          // seconds to slide between stops

let w, h, start = null, dragDeg = null;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const ease = (u) => u * u * (3 - 2 * u);

// Where the tour is at time t (seconds after the flower finished growing).
function tour(t) {
  for (let i = 0; i < STOPS.length; i++) {
    const s = STOPS[i];
    if (t < s.hold) return { deg: s.deg, name: s.name };
    t -= s.hold;
    const next = STOPS[i + 1];
    if (!next) break;
    if (t < MOVE) return { deg: s.deg + (next.deg - s.deg) * ease(t / MOVE), name: '' };
    t -= MOVE;
  }
  const last = STOPS[STOPS.length - 1];
  return { deg: last.deg, name: last.name };
}

function seedColor(i) {
  // centre: deep brown, outside: bright petal yellow
  const k = i / SEEDS;
  return `hsl(${18 + 30 * k}, ${70 + 25 * k}%, ${30 + 35 * k}%)`;
}

// outer seeds are a little bigger, like a real flower head
const dotSize = (i, spacing) => spacing * (0.28 + 0.2 * i / SEEDS);

function draw(angleDeg, count) {
  ctx.fillStyle = '#0b0d14';
  ctx.fillRect(0, 0, w, h);

  const room = h - 84;                 // keep the angle label clear
  const cx = w / 2;
  const cy = room / 2 + 8;
  const spacing = (Math.min(w, room) * 0.48) / Math.sqrt(SEEDS);
  const turn = angleDeg * Math.PI / 180;

  for (let i = 0; i < count; i++) {
    const r = spacing * Math.sqrt(i);  // equal area
    const a = i * turn;                // same turn
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    ctx.fillStyle = seedColor(i);
    ctx.beginPath();
    ctx.arc(x, y, dotSize(i, spacing), 0, Math.PI * 2);
    ctx.fill();
  }
}

function frame(now) {
  if (start === null) start = now;
  const t = (now - start) / 1000;
  const count = Math.min(SEEDS, Math.floor(SEEDS * ease(Math.min(1, t / GROW))));

  let state = dragDeg === null ? tour(Math.max(0, t - GROW)) : { deg: dragDeg, name: 'you are steering' };
  if (t < GROW && dragDeg === null) state = { deg: GOLDEN, name: 'golden angle' };

  draw(state.deg, Math.max(count, 1));
  angleEl.textContent = state.deg.toFixed(3) + '°';
  nameEl.textContent = state.name || ' ';
  hint.classList.toggle('gone', t > GROW + 2 && dragDeg === null);
  requestAnimationFrame(frame);
}

// Drag to nudge the angle yourself.
let lastX = null;
canvas.addEventListener('pointerdown', (e) => {
  lastX = e.clientX;
  if (dragDeg === null) dragDeg = Number(angleEl.textContent.replace('°', ''));
});
window.addEventListener('pointermove', (e) => {
  if (lastX === null) return;
  dragDeg += (e.clientX - lastX) * 0.004;
  lastX = e.clientX;
});
window.addEventListener('pointerup', () => { lastX = null; });
canvas.addEventListener('dblclick', () => { dragDeg = null; start = null; });

window.addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
