const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

const T = 56, COLS = 44, ROWS = 26, SC = 2;
const MAP_W = COLS * T, MAP_H = ROWS * T;
const END = 61;
const ROAD = 1, BUILD = 0, WATER = 2, PARK = 3;

let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = (u) => u * u * (3 - 2 * u);

const STREETS = [1, 5, 9, 13, 17, 21, 24];
const AVENUES = [1, 5, 9, 14, 18, 26, 30, 34, 38, 42];
const BRIDGES = [5, 13, 21];
const riverX = (y) => Math.round(21 + 2.2 * Math.sin(y * 0.35));

const grid = new Uint8Array(COLS * ROWS);
const bridges = new Set();
const id = (n) => n.y * COLS + n.x;
const at = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? BUILD : grid[y * COLS + x]);

for (let y = 0; y < ROWS; y++) {
  for (let x = 0; x < COLS; x++) {
    if (x === riverX(y) || x === riverX(y) + 1) grid[y * COLS + x] = WATER;
  }
}
for (const y of STREETS) {
  for (let x = 1; x <= 42; x++) {
    if (grid[y * COLS + x] === WATER) {
      if (BRIDGES.includes(y)) { grid[y * COLS + x] = ROAD; bridges.add(y * COLS + x); }
    } else if (BRIDGES.includes(y) || x <= 18 || x >= 26) {
      grid[y * COLS + x] = ROAD;
    }
  }
}
for (const x of AVENUES) for (let y = 1; y <= 24; y++) grid[y * COLS + x] = ROAD;

function connected() {
  const roads = [];
  for (let i = 0; i < grid.length; i++) if (grid[i] === ROAD) roads.push(i);
  const seen = new Set([roads[0]]);
  const queue = [roads[0]];
  while (queue.length) {
    const i = queue.pop();
    for (const n of roadsAround({ x: i % COLS, y: Math.floor(i / COLS) })) {
      if (!seen.has(id(n))) { seen.add(id(n)); queue.push(id(n)); }
    }
  }
  return seen.size === roads.length;
}

const blocked = new Set();
function roadsAround(n) {
  return [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .map(([a, b]) => ({ x: n.x + a, y: n.y + b }))
    .filter((m) => at(m.x, m.y) === ROAD && !blocked.has(id(m)));
}

for (let k = 0; k < 40; k++) {
  const horizontal = rand() < 0.5;
  let cells = [];
  if (horizontal) {
    const y = STREETS[1 + Math.floor(rand() * (STREETS.length - 2))];
    const a = Math.floor(rand() * (AVENUES.length - 1));
    if (AVENUES[a] === 18) continue;
    for (let x = AVENUES[a] + 1; x < AVENUES[a + 1]; x++) cells.push(y * COLS + x);
  } else {
    const x = AVENUES[1 + Math.floor(rand() * (AVENUES.length - 2))];
    const a = Math.floor(rand() * (STREETS.length - 1));
    for (let y = STREETS[a] + 1; y < STREETS[a + 1]; y++) cells.push(y * COLS + x);
  }
  if (cells.some((i) => grid[i] !== ROAD)) continue;
  for (const i of cells) grid[i] = BUILD;
  if (!connected()) for (const i of cells) grid[i] = ROAD;
}
for (let a = 0; a < STREETS.length - 1; a++) {
  for (let b = 0; b < AVENUES.length - 1; b++) {
    if (rand() > 0.14) continue;
    for (let y = STREETS[a] + 1; y < STREETS[a + 1]; y++) {
      for (let x = AVENUES[b] + 1; x < AVENUES[b + 1]; x++) {
        if (grid[y * COLS + x] === BUILD) grid[y * COLS + x] = PARK;
      }
    }
  }
}

function findPath(start, goal, explored = []) {
  const h = (n) => Math.abs(n.x - goal.x) + Math.abs(n.y - goal.y);
  const open = [{ ...start, g: 0, f: h(start), prev: null }];
  const best = new Map([[id(start), 0]]);
  while (open.length) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift();
    explored.push(cur);
    if (cur.x === goal.x && cur.y === goal.y) return trace(cur);
    for (const n of roadsAround(cur)) {
      const g = cur.g + 1;
      if (g >= (best.get(id(n)) ?? Infinity)) continue;
      best.set(id(n), g);
      open.push({ ...n, g, f: g + h(n), prev: cur });
    }
  }
  return null;
}

function trace(n) {
  const path = [];
  for (; n; n = n.prev) path.push({ x: n.x, y: n.y });
  return path.reverse();
}

const center = (n) => ({ x: (n.x + 0.5) * T, y: (n.y + 0.5) * T });

function polyline(tiles) {
  let pts = tiles.map(center);
  for (let k = 0; k < 2; k++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      out.push({ x: lerp(a.x, b.x, 0.25), y: lerp(a.y, b.y, 0.25) });
      out.push({ x: lerp(a.x, b.x, 0.75), y: lerp(a.y, b.y, 0.75) });
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { pts, cum, len: cum[cum.length - 1], tiles };
}

function pointAt(line, d) {
  d = Math.max(0, Math.min(line.len, d));
  let lo = 0, hi = line.cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (line.cum[mid] <= d) lo = mid; else hi = mid;
  }
  const seg = line.cum[hi] - line.cum[lo] || 1;
  const u = (d - line.cum[lo]) / seg;
  return { x: lerp(line.pts[lo].x, line.pts[hi].x, u), y: lerp(line.pts[lo].y, line.pts[hi].y, u) };
}

function headingAt(line, d) {
  const a = pointAt(line, Math.max(0, Math.min(line.len - 30, d - 15)));
  const b = pointAt(line, Math.max(30, Math.min(line.len, d + 15)));
  return Math.atan2(b.y - a.y, b.x - a.x);
}

const RAMP = 0.6;
function travelled(ph, tau) {
  const ai = ph.easeIn ? RAMP : 0, ao = ph.easeOut ? RAMP : 0;
  const v = ph.line.len / (ph.dur - ai / 2 - ao / 2);
  tau = Math.max(0, Math.min(ph.dur, tau));
  if (tau < ai) return (v * tau * tau) / (2 * ai);
  const mid = ph.dur - ao;
  if (tau <= mid) return (v * ai) / 2 + v * (tau - ai);
  const r = ph.dur - tau;
  return ph.line.len - (ao ? (v * r * r) / (2 * ao) : v * r);
}

function boxOf(tiles, minW = 9, minH = 5.2) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const n of tiles) {
    x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y); x1 = Math.max(x1, n.x + 1); y1 = Math.max(y1, n.y + 1);
  }
  return { x: ((x0 + x1) / 2) * T, y: ((y0 + y1) / 2) * T, w: Math.max(minW, x1 - x0 + 2.5) * T, h: Math.max(minH, y1 - y0 + 2.5) * T };
}

function pickGoals() {
  const goals = [];
  let cur = { x: 5, y: 9 };
  const side = (n) => (n.x < 21 ? 0 : 1);
  while (goals.length < 5) {
    const x = Math.floor(rand() * COLS), y = Math.floor(rand() * ROWS);
    const n = { x, y };
    if (at(x, y) !== ROAD || bridges.has(id(n))) continue;
    if (side(n) === side(cur) || Math.abs(x - cur.x) + Math.abs(y - cur.y) < 22) continue;
    goals.push(n);
    cur = n;
  }
  return goals;
}
const GOALS = pickGoals();
const START = { x: 5, y: 9 };

function build(speed) {
  blocked.clear();
  const phases = [];
  let clock = 0.5;
  const add = (type, dur, data) => { phases.push({ type, start: clock, dur, ...data }); clock += dur; };
  let cur = START;
  GOALS.forEach((goal, trip) => {
    const explored = [];
    let path = findPath(cur, goal, explored);
    const box = boxOf([cur, goal, ...explored]);
    add('pin', 0.8, { box, goal, trip });
    add('search', 1.3 + Math.min(1.2, explored.length / 260), { box, explored, path, goal, trip });
    add('route', 0.6, { box, line: polyline(path), goal, trip, path });
    if (trip === 2) {
      const b = path.findIndex((n) => bridges.has(id(n)));
      const stop = Math.max(3, b - 4);
      const first = polyline(path.slice(0, stop + 1));
      add('drive', first.len / speed + RAMP, { line: first, easeIn: true, easeOut: true, goal, trip });
      const barrier = path[b];
      blocked.add(id(barrier));
      add('blocked', 1.1, { box: boxOf([path[stop], barrier, goal], 9, 5.2), barrier, goal, trip, line: first });
      const again = [];
      path = findPath(path[stop], goal, again);
      const box2 = boxOf([path[0], goal, ...again]);
      add('search', 1.3 + Math.min(1.2, again.length / 260), { box: box2, explored: again, path, goal, trip, reroute: true });
      add('route', 0.6, { box: box2, line: polyline(path), goal, trip, path });
    }
    const line = polyline(path);
    add('drive', line.len / speed + RAMP * 2, { line, easeIn: true, easeOut: true, goal, trip });
    add('arrive', 0.9, { line, goal, trip });
    cur = goal;
  });
  return { phases, end: clock };
}

let lo = 100, hi = 3000, plan;
for (let k = 0; k < 30; k++) {
  const mid = (lo + hi) / 2;
  plan = build(mid);
  if (plan.end > 54.6) lo = mid; else hi = mid;
}
const PHASES = plan.phases;
const BARRIER = PHASES.find((p) => p.type === 'blocked');
PHASES.push({ type: 'final', start: plan.end, dur: END - plan.end, box: { x: MAP_W / 2, y: MAP_H / 2, w: MAP_W + T, h: MAP_H + T } });
const DRIVES = PHASES.filter((p) => p.type === 'drive');

const city = document.createElement('canvas');
city.width = MAP_W * SC;
city.height = MAP_H * SC;
const mini = document.createElement('canvas');
mini.width = COLS * 8;
mini.height = ROWS * 8;
{
  const g = city.getContext('2d');
  g.scale(SC, SC);
  const m = mini.getContext('2d');
  const neon = ['#ff4fd8', '#36d1ff', '#ffd23f', '#8b5cf6'];
  const roofs = ['#15171d', '#191b22', '#13151a', '#1d1a24', '#171a20'];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const v = at(x, y), px = x * T, py = y * T;
      const road = (a, b) => at(x + a, y + b) === ROAD;
      if (v === WATER || bridges.has(y * COLS + x)) {
        g.fillStyle = '#0d2744';
        g.fillRect(px, py, T, T);
        g.strokeStyle = 'rgba(120, 190, 255, 0.18)';
        g.lineWidth = 2;
        for (let k = 0; k < 3; k++) {
          const wy = py + 10 + rand() * (T - 20), wx = px + rand() * (T - 24);
          g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + 6, wy - 4, wx + 12, wy); g.quadraticCurveTo(wx + 18, wy + 4, wx + 24, wy); g.stroke();
        }
        m.fillStyle = '#1d4e89';
        m.fillRect(x * 8, y * 8, 8, 8);
      }
      if (v === ROAD) {
        g.fillStyle = '#1b1d23';
        g.fillRect(px, py, T, T);
        if (bridges.has(y * COLS + x)) {
          g.fillStyle = '#20232b';
          g.fillRect(px, py + 4, T, T - 8);
          g.fillStyle = '#9aa3b5';
          g.fillRect(px, py + 3, T, 3);
          g.fillRect(px, py + T - 6, T, 3);
        }
        const links = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => road(a, b));
        if (links.length <= 2) {
          g.strokeStyle = 'rgba(242, 209, 92, 0.55)';
          g.lineWidth = 2.5;
          g.setLineDash([9, 8]);
          for (const [a, b] of links) {
            g.beginPath(); g.moveTo(px + T / 2, py + T / 2); g.lineTo(px + T / 2 + (a * T) / 2, py + T / 2 + (b * T) / 2); g.stroke();
          }
          g.setLineDash([]);
        } else {
          g.fillStyle = 'rgba(255,255,255,0.08)';
          for (let k = 0; k < 4; k++) g.fillRect(px + 6 + k * 12, py + 2, 6, 5);
        }
        m.fillStyle = '#5d6373';
        m.fillRect(x * 8, y * 8, 8, 8);
      }
      if (v === BUILD || v === PARK) {
        g.fillStyle = v === PARK ? '#17261d' : '#2a2d36';
        g.fillRect(px, py, T, T);
        m.fillStyle = v === PARK ? '#1d3626' : '#22252d';
        m.fillRect(x * 8, y * 8, 8, 8);
        const l = road(-1, 0) || at(x - 1, y) === WATER ? 7 : 0, r = road(1, 0) || at(x + 1, y) === WATER ? 7 : 0;
        const t = road(0, -1) || at(x, y - 1) === WATER ? 7 : 0, b = road(0, 1) || at(x, y + 1) === WATER ? 7 : 0;
        if (v === PARK) {
          g.fillStyle = '#1f3a2a';
          g.fillRect(px + l, py + t, T - l - r, T - t - b);
          for (let k = 0; k < 2; k++) {
            g.fillStyle = ['#2c5a3c', '#356b47'][k];
            g.beginPath(); g.arc(px + 12 + rand() * (T - 24), py + 12 + rand() * (T - 24), 7 + rand() * 6, 0, Math.PI * 2); g.fill();
          }
        } else {
          g.fillStyle = roofs[Math.floor(rand() * roofs.length)];
          g.fillRect(px + l, py + t, T - l - r, T - t - b);
          if (rand() < 0.35) {
            g.fillStyle = '#2c303b';
            g.fillRect(px + 14 + rand() * 18, py + 14 + rand() * 18, 8 + rand() * 10, 8 + rand() * 10);
          }
          if (rand() < 0.2 && l + r + t + b > 0) {
            g.strokeStyle = neon[Math.floor(rand() * neon.length)];
            g.globalAlpha = 0.55;
            g.lineWidth = 2;
            g.strokeRect(px + l + 3, py + t + 3, T - l - r - 6, T - t - b - 6);
            g.globalAlpha = 1;
          }
        }
      }
    }
  }
  g.globalCompositeOperation = 'lighter';
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (at(x, y) !== ROAD || rand() > 0.22) continue;
      const cx = x * T + (rand() < 0.5 ? 6 : T - 6), cy = y * T + (rand() < 0.5 ? 6 : T - 6);
      const gl = g.createRadialGradient(cx, cy, 0, cx, cy, 30);
      gl.addColorStop(0, 'rgba(255, 196, 120, 0.22)');
      gl.addColorStop(1, 'rgba(255, 196, 120, 0)');
      g.fillStyle = gl;
      g.fillRect(cx - 30, cy - 30, 60, 60);
    }
  }
  g.globalCompositeOperation = 'source-over';
}

function phaseAt(t) {
  let i = 0;
  while (i < PHASES.length - 1 && t >= PHASES[i + 1].start) i++;
  return i;
}

function carAt(t) {
  let last = null;
  for (const d of DRIVES) if (d.start <= t) last = d;
  if (!last) {
    const c = center(START);
    return { x: c.x, y: c.y, heading: -Math.PI / 2, drive: null, d: 0 };
  }
  const d = travelled(last, t - last.start);
  const p = pointAt(last.line, d);
  return { x: p.x, y: p.y, heading: headingAt(last.line, d), drive: last, d };
}

function rectFor(ph, t) {
  if (ph.type === 'drive' || ph.type === 'arrive') {
    const c = carAt(t);
    return { x: c.x, y: c.y, w: 11 * T, h: 6.2 * T };
  }
  return ph.box;
}

function camAt(t, W, H) {
  const zoomOf = (r) => Math.min(W / r.w, H / r.h);
  const i = phaseAt(t), ph = PHASES[i];
  const r1 = t < ph.start ? { ...center(START), w: 11 * T, h: 6.2 * T } : rectFor(ph, t);
  let x = r1.x, y = r1.y, z = zoomOf(r1);
  const u = (t - ph.start) / (ph.type === 'final' ? 2 : 0.8);
  if (i > 0 && u >= 0 && u < 1) {
    const r0 = rectFor(PHASES[i - 1], ph.start);
    const e = smooth(u);
    x = lerp(r0.x, r1.x, e); y = lerp(r0.y, r1.y, e);
    z = Math.exp(lerp(Math.log(zoomOf(r0)), Math.log(z), e));
  }
  const hw = W / (2 * z), hh = H / (2 * z);
  x = MAP_W > 2 * hw ? Math.max(hw, Math.min(MAP_W - hw, x)) : MAP_W / 2;
  y = MAP_H > 2 * hh ? Math.max(hh, Math.min(MAP_H - hh, y)) : MAP_H / 2;
  return { x, y, z };
}

function car(x, y, heading) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.scale(0.8, 0.8);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-23, -11, 50, 26);
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath(); ctx.roundRect(-24, -12, 48, 24, 6); ctx.fill();
  ctx.fillStyle = '#0c1220';
  ctx.fillRect(4, -9, 9, 18);
  ctx.fillRect(-16, -9, 6, 18);
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(24, 0, 130, 0);
  g.addColorStop(0, 'rgba(255, 236, 170, 0.45)');
  g.addColorStop(1, 'rgba(255, 236, 170, 0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(24, -9); ctx.lineTo(130, -40); ctx.lineTo(130, 40); ctx.lineTo(24, 9); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}

function strokeLine(line, d0, d1, width, color, glow) {
  if (d1 <= d0) return;
  ctx.beginPath();
  const a = pointAt(line, d0);
  ctx.moveTo(a.x, a.y);
  for (let i = 0; i < line.pts.length; i++) if (line.cum[i] > d0 && line.cum[i] < d1) ctx.lineTo(line.pts[i].x, line.pts[i].y);
  const b = pointAt(line, d1);
  ctx.lineTo(b.x, b.y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (glow) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = width * 2.6;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function pin(x, y, t, drop) {
  const ring = (t * 1.2) % 1;
  ctx.strokeStyle = `rgba(255, 210, 63, ${0.8 * (1 - ring)})`;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y, 10 + ring * 34, (10 + ring * 34) * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
  const fall = drop < 1 ? (1 - drop) * (1 - drop) * 220 : 0;
  const bounce = Math.abs(Math.sin(t * 3)) * 6;
  const py = y - 30 - fall - bounce;
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(x, y - 4 - fall - bounce);
  ctx.bezierCurveTo(x - 6, py + 12, x - 16, py + 6, x - 16, py - 6);
  ctx.arc(x, py - 6, 16, Math.PI, 0);
  ctx.bezierCurveTo(x + 16, py + 6, x + 6, py + 12, x, y - 4 - fall - bounce);
  ctx.fill();
  ctx.fillStyle = '#1b1d23';
  ctx.beginPath(); ctx.arc(x, py - 6, 6, 0, Math.PI * 2); ctx.fill();
}

function barrier(b, t, since) {
  const c = center(b);
  const pop = clamp01(since / 0.3);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(pop, pop);
  ctx.fillStyle = '#f1f3f7';
  ctx.fillRect(-8, -T / 2 + 2, 16, T - 4);
  ctx.fillStyle = '#e11d48';
  for (let k = 0; k < 4; k++) ctx.fillRect(-8, -T / 2 + 2 + k * 13, 16, 6);
  ctx.globalCompositeOperation = 'lighter';
  const on = Math.floor(t * 5) % 2;
  for (const s of [-1, 1]) {
    const gl = ctx.createRadialGradient(0, s * 20, 0, 0, s * 20, 40);
    gl.addColorStop(0, on === (s > 0 ? 1 : 0) ? 'rgba(255, 50, 70, 0.9)' : 'rgba(255, 50, 70, 0.15)');
    gl.addColorStop(1, 'rgba(255, 50, 70, 0)');
    ctx.fillStyle = gl;
    ctx.fillRect(-40, s * 20 - 40, 80, 80);
  }
  ctx.restore();
}

function label(text, x, y, size, dpr, color = '#ffffff', align = 'center') {
  ctx.font = `800 ${size * dpr}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5 * dpr;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function minimap(t, c, dpr, H, ph) {
  const r = 48 * dpr, cx = 12 * dpr + r, cy = H - 12 * dpr - r;
  const k = (2 * r) / (13 * T);
  const rot = -c.heading - Math.PI / 2;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#121419';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(k, k);
  ctx.translate(-c.x, -c.y);
  ctx.drawImage(mini, 0, 0, MAP_W, MAP_H);
  if (BARRIER && t >= BARRIER.start) {
    const b = center(BARRIER.barrier);
    ctx.fillStyle = '#ff3b4f';
    ctx.fillRect(b.x - T / 2, b.y - T / 2, T, T);
  }
  const route = routeAt(t, ph);
  if (route) strokeLine(route.line, route.from, route.to, 3.2 * dpr / k, '#d946ef', false);
  ctx.restore();
  if (ph.goal && ph.type !== 'final') {
    const g = center(ph.goal);
    let dx = (g.x - c.x) * k, dy = (g.y - c.y) * k;
    const rx = dx * Math.cos(rot) - dy * Math.sin(rot), ry = dx * Math.sin(rot) + dy * Math.cos(rot);
    const d = Math.hypot(rx, ry), lim = r - 9 * dpr;
    const s = d > lim ? lim / d : 1;
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath(); ctx.arc(cx + rx * s, cy + ry * s, 6 * dpr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1.5 * dpr;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 9 * dpr); ctx.lineTo(cx + 7 * dpr, cy + 7 * dpr); ctx.lineTo(cx, cy + 3 * dpr); ctx.lineTo(cx - 7 * dpr, cy + 7 * dpr);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  const nx = Math.sin(rot) * -(r - 9 * dpr), ny = -Math.cos(rot) * (r - 9 * dpr);
  label('N', cx - nx, cy + ny, 11, dpr, '#9aa3b5');
  ctx.strokeStyle = '#0a0b0e';
  ctx.lineWidth = 4 * dpr;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  if (route) label(`${Math.round(((route.to - route.from) / T) * 10)} m`, cx, cy - r - 12 * dpr, 13, dpr, '#f5d0fe');
}

function routeAt(t, ph) {
  if (ph.type === 'route') return { line: ph.line, from: 0, to: ph.line.len * smooth(clamp01((t - ph.start) / ph.dur)) };
  if (ph.type === 'drive') {
    const next = PHASES[PHASES.indexOf(ph) + 2];
    const c = carAt(t);
    if (next && next.type === 'search' && next.reroute) {
      const orig = PHASES[PHASES.indexOf(ph) - 1];
      return { line: orig.line, from: c.d, to: orig.line.len };
    }
    return { line: ph.line, from: c.d, to: ph.line.len };
  }
  return null;
}

function toastFor(t, ph) {
  const u = t - ph.start;
  if (ph.type === 'pin') return [`DESTINATION ${ph.trip + 1} / 5`, '#ffd23f'];
  if (ph.type === 'search') {
    const n = Math.round(ph.explored.length * clamp01(u / ph.dur));
    return [`${ph.reroute ? 'REROUTING' : 'A* SEARCH'} · ${n} TILES CHECKED`, '#7dd3fc'];
  }
  if (ph.type === 'route') return [`ROUTE FOUND · ${(ph.path.length - 1) * 10} m`, '#f0abfc'];
  if (ph.type === 'drive' && u < 1.2) {
    const prev = PHASES[PHASES.indexOf(ph) - 1];
    return [`ROUTE FOUND · ${(prev.path.length - 1) * 10} m`, '#f0abfc'];
  }
  if (ph.type === 'blocked') return ['BRIDGE CLOSED', '#ff5a6e'];
  if (ph.type === 'arrive') return ['ARRIVED', '#86efac'];
  return null;
}

function render(t) {
  const W = canvas.width, H = canvas.height;
  const dpr = W / canvas.clientWidth;
  const i = phaseAt(t), ph = PHASES[i];
  const cam = camAt(t, W, H);
  const c = carAt(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0c0d11';
  ctx.fillRect(0, 0, W, H);
  ctx.setTransform(cam.z, 0, 0, cam.z, W / 2 - cam.x * cam.z, H / 2 - cam.y * cam.z);
  ctx.drawImage(city, 0, 0, MAP_W, MAP_H);

  for (let j = i; j >= Math.max(0, i - 3); j--) {
    const s = PHASES[j];
    if (s.type !== 'search') continue;
    const u = clamp01((t - s.start) / s.dur);
    const fade = 1 - clamp01((t - s.start - s.dur - 0.4) / 1.2);
    if (fade <= 0) break;
    const n = Math.round(s.explored.length * u);
    for (let q = 0; q < n; q++) {
      const e = s.explored[q];
      const hot = q > n - 10 && u < 1;
      ctx.fillStyle = hot ? `rgba(255, 210, 63, ${0.75 * fade})` : `rgba(54, 209, 255, ${0.26 * fade})`;
      ctx.fillRect(e.x * T + 3, e.y * T + 3, T - 6, T - 6);
    }
    break;
  }

  const finalU = ph.type === 'final' ? clamp01((t - ph.start) / 1.5) : 0;
  for (const d of DRIVES) {
    if (d.start > t) break;
    const upto = travelled(d, t - d.start);
    strokeLine(d.line, 0, upto, 6 + finalU * 10, `rgba(255, 140, 50, ${0.35 + finalU * 0.6})`, finalU > 0);
  }

  const route = routeAt(t, ph);
  if (route) {
    ctx.globalCompositeOperation = 'lighter';
    strokeLine(route.line, route.from, route.to, 9, '#d946ef', true);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (BARRIER && t >= BARRIER.start) barrier(BARRIER.barrier, t, t - BARRIER.start);
  if (ph.goal && ph.type !== 'final') {
    const g = center(ph.goal);
    const pinStart = PHASES.find((p) => p.type === 'pin' && p.trip === ph.trip).start;
    if (!(ph.type === 'arrive' && t - ph.start > 0.6)) pin(g.x, g.y, t, clamp01((t - pinStart) / 0.6));
  }
  if (finalU < 1) {
    ctx.globalAlpha = 1 - finalU;
    car(c.x, c.y, c.heading);
    ctx.globalAlpha = 1;
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const toast = toastFor(t, ph);
  if (toast) {
    ctx.font = `800 ${17 * dpr}px system-ui, sans-serif`;
    const w = ctx.measureText(toast[0]).width + 34 * dpr;
    ctx.fillStyle = 'rgba(10, 11, 15, 0.78)';
    ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 14 * dpr, w, 36 * dpr, 18 * dpr); ctx.fill();
    ctx.fillStyle = toast[1];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(toast[0], W / 2, 32 * dpr);
  }
  if (ph.type === 'final') {
    const a = clamp01((t - ph.start - 1) / 0.6);
    ctx.globalAlpha = a;
    label('5 / 5 DESTINATIONS', W / 2, H / 2 - 18 * dpr, 40, dpr, '#ffffff');
    label('every route found with A*', W / 2, H / 2 + 26 * dpr, 20, dpr, '#f0abfc');
    ctx.globalAlpha = 1;
  } else {
    minimap(t, c, dpr, H, ph);
  }
  const fade = Math.max(clamp01((END - t) <= 0.8 ? 1 - (END - t) / 0.8 : 0), clamp01(1 - t / 0.4));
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

let t0 = null;
function loop(now) {
  if (t0 === null) t0 = now;
  render(((now - t0) / 1000) % END);
  requestAnimationFrame(loop);
}
canvas.addEventListener('click', () => { t0 = null; });
requestAnimationFrame(loop);
