const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

const B = 200;
const N = 14;
const ROAD = 34;
const SIZE = B * (N - 1);

let seed = 11;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, u) => a + (b - a) * u;
const node = (i, j) => ({ i, j, x: i * B, y: j * B });

const city = document.createElement('canvas');
city.width = city.height = SIZE + 2 * B;
{
  const g = city.getContext('2d');
  g.translate(B, B);
  g.fillStyle = '#1b1d23';
  g.fillRect(-B, -B, SIZE + 2 * B, SIZE + 2 * B);
  for (let i = -1; i < N; i++) {
    for (let j = -1; j < N; j++) {
      const x = i * B + ROAD, y = j * B + ROAD, s = B - ROAD * 2;
      g.fillStyle = '#2a2d36';
      g.fillRect(x, y, s, s);
      const inset = 10;
      const roof = ['#15171d', '#191b22', '#13151a', '#1d1a24'][Math.floor(rand() * 4)];
      g.fillStyle = roof;
      g.fillRect(x + inset, y + inset, s - inset * 2, s - inset * 2);
      g.strokeStyle = ['#ff4fd8', '#36d1ff', '#ffd23f', '#3a3f4c'][Math.floor(rand() * 4)];
      g.globalAlpha = 0.55;
      g.lineWidth = 2;
      g.strokeRect(x + inset + 3, y + inset + 3, s - inset * 2 - 6, s - inset * 2 - 6);
      g.globalAlpha = 1;
      for (let k = 0; k < 5; k++) {
        g.fillStyle = '#2c303b';
        g.fillRect(x + 20 + rand() * (s - 60), y + 20 + rand() * (s - 60), 10 + rand() * 18, 10 + rand() * 18);
      }
    }
  }
  g.strokeStyle = 'rgba(242, 209, 92, 0.55)';
  g.lineWidth = 3;
  g.setLineDash([18, 16]);
  for (let k = 0; k < N; k++) {
    g.beginPath(); g.moveTo(-B, k * B); g.lineTo(SIZE + B, k * B); g.stroke();
    g.beginPath(); g.moveTo(k * B, -B); g.lineTo(k * B, SIZE + B); g.stroke();
  }
  g.setLineDash([]);
}

const ROUTE = [[2, 2], [8, 2], [8, 5], [5, 5], [5, 9], [11, 9], [11, 12], [2, 12]].map(([i, j]) => node(i, j));
const segs = ROUTE.map((a, k) => {
  const b = ROUTE[(k + 1) % ROUTE.length];
  return { a, b, len: Math.hypot(b.x - a.x, b.y - a.y) };
});
const LOOP = segs.reduce((s, g) => s + g.len, 0);

function onRoute(d) {
  d = ((d % LOOP) + LOOP) % LOOP;
  for (const s of segs) {
    if (d <= s.len) {
      const u = d / s.len;
      const dx = (s.b.x - s.a.x) / s.len, dy = (s.b.y - s.a.y) / s.len;
      return { x: lerp(s.a.x, s.b.x, u), y: lerp(s.a.y, s.b.y, u), dx, dy };
    }
    d -= s.len;
  }
}

const STARS_AT = [3, 13, 23, 33, 43];
const CAUGHT_AT = 52, END = 61;
const CRIMES = ['SPEEDING', 'RAN A RED LIGHT', 'HIT A POLICE CAR', 'EVADING ARREST', 'MOST WANTED'];
const COPS_FOR = [0, 1, 2, 4, 6, 8];

let state;
function reset() {
  seed = 99;
  state = { t: 0, dist: 0, x: 0, y: 0, vx: 0, vy: 0, heading: 0, speed: 0, stars: 0, cops: [], heli: null, sparks: [], toast: null, starPop: 0 };
  const p = onRoute(0);
  state.x = p.x; state.y = p.y; state.heading = Math.atan2(p.dy, p.dx);
}
reset();

function neighbors(n) {
  return [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .map(([a, b]) => [n.i + a, n.j + b])
    .filter(([i, j]) => i >= 0 && j >= 0 && i < N && j < N)
    .map(([i, j]) => node(i, j));
}

function nextNode(cop, player) {
  const ahead = Math.min(1.5, Math.hypot(player.x - cop.x, player.y - cop.y) / cop.speed);
  const tx = player.x + player.vx * ahead;
  const ty = player.y + player.vy * ahead;
  let best = null, bestD = Infinity;
  for (const n of neighbors(cop.to)) {
    if (cop.from && n.i === cop.from.i && n.j === cop.from.j) continue;
    const d = Math.hypot(n.x - tx, n.y - ty);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

function spawnCop() {
  const pi = Math.round(state.x / B), pj = Math.round(state.y / B);
  let n;
  for (let tries = 0; tries < 50; tries++) {
    const i = Math.max(0, Math.min(N - 1, pi + Math.round((rand() - 0.5) * 8)));
    const j = Math.max(0, Math.min(N - 1, pj + Math.round((rand() - 0.5) * 8)));
    if (Math.abs(i - pi) + Math.abs(j - pj) >= 3) { n = node(i, j); break; }
  }
  const cop = { from: null, to: n, x: n.x, y: n.y, u: 1, speed: 0, heading: 0, phase: rand() * 6 };
  state.cops.push(cop);
}

function laneOffset(dx, dy) {
  return { ox: -dy * 13, oy: dx * 13 };
}

function step(dt) {
  const s = state;
  s.t += dt;
  const stars = STARS_AT.filter((x) => s.t >= x).length;
  if (stars > s.stars) {
    s.stars = stars;
    s.starPop = 1;
    s.toast = { text: CRIMES[stars - 1], t: s.t };
    while (s.cops.length < COPS_FOR[stars]) spawnCop();
    if (stars >= 4 && !s.heli) s.heli = { x: s.x - 300, y: s.y - 300 };
  }
  s.starPop = Math.max(0, s.starPop - dt * 2);
  const caught = s.t >= CAUGHT_AT;
  const target = caught ? 0 : 230 + 32 * s.stars;
  s.speed = lerp(s.speed, target, 1 - Math.exp(-dt * (caught ? 3 : 1.5)));
  s.dist += s.speed * dt;
  const p = onRoute(s.dist);
  const { ox, oy } = laneOffset(p.dx, p.dy);
  s.vx = p.dx * s.speed; s.vy = p.dy * s.speed;
  s.x = p.x + ox; s.y = p.y + oy;
  let want = Math.atan2(p.dy, p.dx);
  let diff = ((want - s.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  s.heading += diff * (1 - Math.exp(-dt * 10));

  for (const c of s.cops) {
    c.speed = caught ? 260 : (230 + 32 * s.stars) * (0.96 + 0.035 * s.stars);
    if (c.u >= 1) {
      const next = nextNode(c, s);
      c.from = c.to; c.to = next; c.u = 0;
    }
    const len = B;
    c.u = Math.min(1, c.u + (c.speed * dt) / len);
    const dx = (c.to.x - c.from.x) / B, dy = (c.to.y - c.from.y) / B;
    const o = laneOffset(dx, dy);
    let cx = lerp(c.from.x, c.to.x, c.u) + o.ox, cy = lerp(c.from.y, c.to.y, c.u) + o.oy;
    if (caught) {
      const d = Math.hypot(cx - s.x, cy - s.y);
      if (d < 90) {
        const k = (90 - d) / 90;
        cx = lerp(cx, s.x + (cx - s.x) / (d || 1) * 48, k);
        cy = lerp(cy, s.y + (cy - s.y) / (d || 1) * 48, k);
      }
    }
    c.x = cx; c.y = cy;
    const h = Math.atan2(dy, dx);
    let dd = ((h - c.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    c.heading += dd * (1 - Math.exp(-dt * 9));
    if (Math.hypot(c.x - s.x, c.y - s.y) < 34 && rand() < 0.5) {
      for (let k = 0; k < 3; k++) s.sparks.push({ x: (c.x + s.x) / 2, y: (c.y + s.y) / 2, vx: (rand() - 0.5) * 260, vy: (rand() - 0.5) * 260, life: 0.5 });
    }
  }
  if (s.heli) {
    s.heli.x = lerp(s.heli.x, s.x - 60, 1 - Math.exp(-dt * 1.2));
    s.heli.y = lerp(s.heli.y, s.y - 80, 1 - Math.exp(-dt * 1.2));
  }
  s.sparks = s.sparks.filter((p) => (p.life -= dt) > 0);
  for (const sp of s.sparks) { sp.x += sp.vx * dt; sp.y += sp.vy * dt; }
  if (s.t >= END) reset();
}

function car(x, y, heading, body, isCop, t, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-23, -11, 50, 26);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(-24, -12, 48, 24, 6);
  ctx.fill();
  if (isCop) {
    ctx.fillStyle = '#f1f3f7';
    ctx.fillRect(-8, -12, 16, 24);
  }
  ctx.fillStyle = '#0c1220';
  ctx.fillRect(4, -9, 9, 18);
  ctx.fillRect(-16, -9, 6, 18);
  if (isCop) {
    const on = Math.floor((t + phase) * 6) % 2;
    ctx.globalCompositeOperation = 'lighter';
    for (const [side, col] of [[-1, on ? '#ff2b3a' : '#3a0a10'], [1, on ? '#1b2a55' : '#2f7bff']]) {
      const g = ctx.createRadialGradient(-2, side * 6, 0, -2, side * 6, 46);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-48, side * 6 - 46, 92, 92);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = on ? '#ff2b3a' : '#2f7bff';
    ctx.fillRect(-4, -10, 4, 20);
  } else {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(24, 0, 150, 0);
    g.addColorStop(0, 'rgba(255, 236, 170, 0.45)');
    g.addColorStop(1, 'rgba(255, 236, 170, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(24, -9); ctx.lineTo(150, -46); ctx.lineTo(150, 46); ctx.lineTo(24, 9);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

function star(x, y, r, filled, alpha) {
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 5;
    const rr = k % 2 ? r * 0.45 : r;
    k ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.globalAlpha = alpha;
  if (filled) {
    ctx.fillStyle = '#ffd23f';
    ctx.fill();
  }
  ctx.lineWidth = 3;
  ctx.strokeStyle = filled ? '#fff1b0' : 'rgba(255,255,255,0.35)';
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function draw() {
  const s = state;
  const W = canvas.width, H = canvas.height;
  const dpr = W / canvas.clientWidth;
  const zoom = lerp(0.95, 0.62, s.stars / 5) * dpr * Math.min(1, H / (dpr * 520));
  const caughtU = clamp01((s.t - CAUGHT_AT) / 1.2);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0c0d11';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  if (caughtU > 0) ctx.filter = `grayscale(${caughtU}) brightness(${1 - caughtU * 0.25})`;
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  const lead = 0.35;
  ctx.translate(-(s.x + s.vx * lead), -(s.y + s.vy * lead));
  ctx.drawImage(city, -B, -B);
  for (const c of s.cops) car(c.x, c.y, c.heading, '#14161c', true, s.t, c.phase);
  car(s.x, s.y, s.heading, '#ff7a1a', false, s.t, 0);
  ctx.globalCompositeOperation = 'lighter';
  for (const sp of s.sparks) {
    ctx.fillStyle = `rgba(255, 200, 90, ${sp.life * 2})`;
    ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4);
  }
  if (s.heli) {
    const r = 120 + Math.sin(s.t * 2.3) * 10;
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
    g.addColorStop(0, 'rgba(255, 250, 225, 0.35)');
    g.addColorStop(0.7, 'rgba(255, 250, 225, 0.18)');
    g.addColorStop(1, 'rgba(255, 250, 225, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
  if (s.heli) {
    const h = s.heli;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(h.x + 40, h.y + 60, 30, 14, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b3040';
    ctx.beginPath(); ctx.ellipse(h.x, h.y, 26, 13, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(h.x - 46, h.y - 3, 26, 6);
    ctx.strokeStyle = 'rgba(200, 210, 230, 0.6)';
    ctx.lineWidth = 3;
    for (let k = 0; k < 2; k++) {
      const a = s.t * 25 + k * Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(h.x - Math.cos(a) * 52, h.y - Math.sin(a) * 52);
      ctx.lineTo(h.x + Math.cos(a) * 52, h.y + Math.sin(a) * 52);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.filter = 'none';

  if (s.stars >= 3 && s.t < CAUGHT_AT + 1) {
    const on = Math.floor(s.t * 4) % 2;
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, on ? 'rgba(255, 30, 60, 0.28)' : 'rgba(40, 110, 255, 0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  const R = 15 * dpr, gap = 36 * dpr;
  for (let k = 0; k < 5; k++) {
    const filled = k < s.stars;
    const pop = filled && k === s.stars - 1 ? 1 + s.starPop * 0.7 : 1;
    const blink = s.starPop > 0 && filled ? 0.6 + 0.4 * Math.abs(Math.sin(s.t * 18)) : 1;
    star(W - 24 * dpr - (4 - k) * gap - R, 30 * dpr, R * pop, filled, blink);
  }
  if (s.toast && s.t - s.toast.t < 2.2 && s.t < CAUGHT_AT) {
    const a = clamp01((s.t - s.toast.t) / 0.2) * clamp01((2.2 - (s.t - s.toast.t)) / 0.4);
    ctx.globalAlpha = a;
    ctx.font = `800 ${20 * dpr}px system-ui, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('+★  ' + s.toast.text, W - 24 * dpr, 70 * dpr);
    ctx.globalAlpha = 1;
  }
  if (caughtU > 0) {
    const a = clamp01((s.t - CAUGHT_AT - 0.4) / 0.6);
    ctx.globalAlpha = a;
    ctx.font = `900 ${Math.min(W, H) * 0.16}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 10 * dpr;
    ctx.strokeStyle = '#000000';
    ctx.strokeText('CAUGHT', W / 2, H / 2 + Math.min(W, H) * 0.05);
    ctx.fillStyle = '#ff3b4f';
    ctx.fillText('CAUGHT', W / 2, H / 2 + Math.min(W, H) * 0.05);
    ctx.globalAlpha = 1;
  }
  const fade = clamp01((s.t - (END - 2)) / 2);
  if (fade > 0) {
    ctx.fillStyle = `rgba(12, 13, 17, ${fade})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
}
window.addEventListener('resize', resize);
resize();

let last = null;
function loop(now) {
  if (last === null) last = now;
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  while (dt > 0) {
    const h = Math.min(dt, 1 / 60);
    step(h);
    dt -= h;
  }
  draw();
  requestAnimationFrame(loop);
}
canvas.addEventListener('click', reset);
requestAnimationFrame(loop);
