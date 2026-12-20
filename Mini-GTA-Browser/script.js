const $ = (q) => document.querySelector(q);
const game = $('#game');
const canvas = $('#c');
const ctx = canvas.getContext('2d');
const miniCanvas = $('#mini');
const phone = $('#phone');
const home = $('#home');
const display = $('#display');
const finger = $('#finger');
const apps = Object.fromEntries([...phone.querySelectorAll('[data-app]')].map((el) => [el.dataset.app, el]));

const FILM = location.search.includes('film');
const T = 56, COLS = 44, ROWS = 26, SC = 2;
const MAP_W = COLS * T, MAP_H = ROWS * T;
const ROAD = 1, BUILD = 0, WATER = 2, PARK = 3;
const STREETS = [1, 5, 9, 13, 17, 21, 24];
const AVENUES = [1, 5, 9, 14, 18, 26, 30, 34, 38, 42];
const BRIDGES = [5, 13, 21];
const COPS_FOR = [0, 1, 2, 3, 5, 7];
const CHEATS = { '5550199': 'SPAWN SUPERCAR', '5550123': 'NIGHT TO DAY', '5550100': 'CLEAR WANTED' };

let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = (u) => u * u * (3 - 2 * clamp01(u));
const riverX = (y) => Math.round(21 + 2.2 * Math.sin(y * 0.35));
const id = (n) => n.y * COLS + n.x;
const same = (a, b) => a && b && a.x === b.x && a.y === b.y;
const center = (n) => ({ x: (n.x + 0.5) * T, y: (n.y + 0.5) * T });

const grid = new Uint8Array(COLS * ROWS);
const bridges = new Set();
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

function roadsAround(n) {
  return [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .map(([a, b]) => ({ x: n.x + a, y: n.y + b }))
    .filter((m) => at(m.x, m.y) === ROAD);
}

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

for (let k = 0; k < 40; k++) {
  const horizontal = rand() < 0.5;
  const cells = [];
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

function nearestRoad(x, y) {
  let best = null, bestD = Infinity;
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      if (at(i, j) !== ROAD || bridges.has(j * COLS + i)) continue;
      const d = Math.abs(i - x) + Math.abs(j - y);
      if (d < bestD) { bestD = d; best = { x: i, y: j }; }
    }
  }
  return best;
}

const START = nearestRoad(5, 9);
const PICKUP = nearestRoad(17, 23);
const DROP = nearestRoad(40, 3);
const HOSPITAL = nearestRoad(30, 13);
const ROAM = [nearestRoad(30, 21), nearestRoad(9, 17), nearestRoad(40, 8)];
const EVADE = [nearestRoad(38, 23), nearestRoad(30, 5), nearestRoad(6, 3), nearestRoad(9, 21), nearestRoad(35, 15)];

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

function nextTile(cop, player) {
  const ahead = Math.min(1.5, Math.hypot(player.x - cop.x, player.y - cop.y) / cop.speed);
  const tx = player.x + player.vx * ahead;
  const ty = player.y + player.vy * ahead;
  let best = null, bestD = Infinity;
  for (const n of roadsAround(cop.to)) {
    if (same(n, cop.from) && roadsAround(cop.to).length > 1) continue;
    const c = center(n);
    const d = Math.hypot(c.x - tx, c.y - ty);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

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
        const edge = (a, b) => (road(a, b) || at(x + a, y + b) === WATER ? 7 : 0);
        const l = edge(-1, 0), r = edge(1, 0), t = edge(0, -1), b = edge(0, 1);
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

let sim, player, real = 0;

function newCar(tile, kind) {
  const c = center(tile);
  return { from: null, to: tile, u: 1, speed: 0, target: 0, x: c.x, y: c.y, rx: c.x, ry: c.y, vx: 0, vy: 0, heading: 0, dx: 1, dy: 0, kind, cool: 0, stun: 0, phase: rand() * 6 };
}

function reset() {
  seed = 99;
  player = newCar(START, 'player');
  player.heading = -Math.PI / 2;
  player.auto = FILM;
  player.want = null;
  sim = {
    t: 0, scale: 1, stars: 0, health: 100, money: 1250, shownMoney: 1250, cops: [], heli: null, parts: [],
    route: null, goal: null, stage: 'roam', search: null, starTimer: 0, deadAt: null, day: null, calm: false,
    doom: false, shake: 0, trail: [], cam: { x: player.x, y: player.y, z: 1 }, camBox: null, ending: null,
  };
}

function setRoute(path) {
  sim.route = path;
}

function gps(goal, viz = 0) {
  const explored = [];
  sim.goal = goal;
  setRoute(findPath(player.to, goal, explored));
  sim.search = viz ? { explored, t0: real, dur: viz } : null;
  if (viz) sim.camBox = boxOf([player.to, goal, ...explored]);
}

function boxOf(tiles) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const n of tiles) {
    x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y); x1 = Math.max(x1, n.x + 1); y1 = Math.max(y1, n.y + 1);
  }
  return { x: ((x0 + x1) / 2) * T, y: ((y0 + y1) / 2) * T, w: Math.max(12, x1 - x0 + 3) * T, h: Math.max(7, y1 - y0 + 3) * T };
}

function choosePlayer(p) {
  if (sim.goal && same(p.to, sim.goal)) {
    arrive();
    return null;
  }
  if (sim.deadAt !== null) return null;
  const opts = roadsAround(p.to);
  let n = null;
  if (p.auto) {
    if (!sim.goal) return null;
    const k = sim.route ? sim.route.findIndex((r) => same(r, p.to)) : -1;
    if (k < 0) setRoute(findPath(p.to, sim.goal));
    const i = sim.route.findIndex((r) => same(r, p.to));
    return sim.route[i + 1] || null;
  }
  const pick = (dx, dy) => opts.find((o) => o.x === p.to.x + dx && o.y === p.to.y + dy);
  if (p.want) n = pick(p.want[0], p.want[1]);
  if (n) p.want = null;
  if (!n) n = pick(p.dx, p.dy);
  if (!n) n = opts.find((o) => !same(o, p.from)) || opts[0];
  if (sim.goal) setRoute(findPath(n, sim.goal));
  return n;
}

function railStep(e, dt, choose) {
  let d = e.speed * dt;
  while (d > 0) {
    if (e.u >= 1) {
      const n = choose(e);
      if (!n) break;
      e.from = e.to;
      e.to = n;
      e.u = 0;
      e.dx = n.x - e.from.x;
      e.dy = n.y - e.from.y;
    }
    const step = Math.min(d, (1 - e.u) * T);
    e.u += step / T;
    d -= step;
  }
  const a = center(e.from || e.to), b = center(e.to);
  e.x = lerp(a.x, b.x, e.u) - e.dy * 13;
  e.y = lerp(a.y, b.y, e.u) + e.dx * 13;
  e.vx = e.dx * e.speed;
  e.vy = e.dy * e.speed;
  const k = 1 - Math.exp(-dt * 14);
  e.rx += (e.x - e.rx) * k;
  e.ry += (e.y - e.ry) * k;
  const want = Math.atan2(e.dy, e.dx);
  const diff = ((want - e.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  e.heading += diff * (1 - Math.exp(-dt * 9));
}

function spawnCop() {
  for (let tries = 0; tries < 200; tries++) {
    const x = Math.floor(rand() * COLS), y = Math.floor(rand() * ROWS);
    const d = Math.abs(x - player.to.x) + Math.abs(y - player.to.y);
    if (at(x, y) !== ROAD || d < 7 || d > 13) continue;
    sim.cops.push(newCar({ x, y }, 'cop'));
    return;
  }
}

function burst(x, y, n, kind, speed) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, v = speed * (0.3 + rand() * 0.7);
    sim.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.4 + rand() * 0.6, kind });
  }
}

function toast(text, sub, color = '#22c55e') {
  const el = $('#toast');
  el.innerHTML = `<small>${sub}</small>${text}`;
  el.style.setProperty('--c', color);
  el.classList.add('show');
  sim.toastAt = real;
}

function objective(html) {
  const el = $('#objective');
  el.innerHTML = html || '';
  el.classList.toggle('on', !!html);
}

function setStars(n) {
  sim.stars = Math.max(0, Math.min(5, n));
  $('#stars').querySelectorAll('i').forEach((s, i) => s.classList.toggle('on', i < sim.stars));
  while (sim.cops.length < COPS_FOR[sim.stars]) spawnCop();
  if (sim.stars >= 4 && !sim.heli) sim.heli = { x: player.x - 400, y: player.y - 300 };
  if (sim.stars === 0) { sim.cops = []; sim.heli = null; }
}

function arrive() {
  const goal = sim.goal;
  sim.goal = null;
  sim.route = null;
  player.target = 0;
  if (same(goal, PICKUP) && sim.stage === 'toPickup') {
    sim.stage = 'toDrop';
    toast('PACKAGE COLLECTED', 'NICE', '#facc15');
    setStars(1);
    sim.starTimer = 0;
    if (FILM) {
      objective('<b>Lose the cops</b>');
    } else {
      objective('Bring the package to <b>the drop-off</b>');
      gps(DROP);
      player.target = 300;
    }
  } else if (same(goal, DROP) && sim.stage === 'toDrop') {
    sim.stage = 'done';
    game.classList.add('passed');
    sim.money += 5000;
    setStars(0);
    objective('');
  }
}

function die() {
  sim.deadAt = sim.t;
  sim.deadReal = real;
  player.target = 0;
  player.speed = 0;
  game.classList.add('dead');
  burst(player.x, player.y, 60, 's', 600);
}

function respawn() {
  const c = center(HOSPITAL);
  Object.assign(player, { from: null, to: HOSPITAL, u: 1, x: c.x, y: c.y, rx: c.x, ry: c.y, speed: 0, target: 0 });
  sim.health = 100;
  sim.deadAt = null;
  sim.money -= 500;
  setStars(0);
  sim.cops = [];
  sim.heli = null;
  sim.parts = [];
  game.classList.remove('dead');
  sim.cam.x = c.x;
  sim.cam.y = c.y;
  toast('HOSPITAL BILL −$500', 'RESPAWNED', '#f87171');
  if (sim.stage === 'toDrop') objective('Bring the package to <b>the drop-off</b>');
  if (sim.stage === 'toDrop') gps(DROP);
}

function step(dt) {
  sim.t += dt;
  const p = player;
  if (sim.deadAt === null) {
    const brake = keys.has(' ');
    p.speed += ((brake ? 0 : p.target) - p.speed) * (1 - Math.exp(-dt * (brake ? 5 : 1.6)));
  }
  railStep(p, dt, choosePlayer);
  if (sim.stage === 'toDrop' && !sim.calm && sim.deadAt === null) {
    sim.starTimer += dt;
    if (sim.starTimer > 9 && sim.stars < 5) {
      sim.starTimer = 0;
      setStars(sim.stars + 1);
      toast(`WANTED ${'★'.repeat(sim.stars)}`, 'THE POLICE ARE ON YOU', '#ef4444');
      if (sim.stars === 5) onFiveStars();
    }
  }
  for (const c of sim.cops) {
    c.cool -= dt;
    c.stun -= dt;
    c.speed = sim.deadAt !== null ? 0 : c.stun > 0 ? 40 : Math.min(400, 250 + 28 * sim.stars);
    railStep(c, dt, (cop) => nextTile(cop, player));
    if (sim.deadAt === null && c.cool <= 0 && Math.hypot(c.x - p.x, c.y - p.y) < 34) {
      c.cool = 1.1;
      c.stun = 0.5;
      sim.health -= sim.doom ? 16 : FILM ? 3 : 4 + sim.stars * 2;
      sim.shake = 0.6;
      burst((c.x + p.x) / 2, (c.y + p.y) / 2, 24, 's', 420);
      if (sim.health <= 0) die();
    }
  }
  if (sim.heli) {
    sim.heli.x = lerp(sim.heli.x, p.rx - 70, 1 - Math.exp(-dt * 1.2));
    sim.heli.y = lerp(sim.heli.y, p.ry - 90, 1 - Math.exp(-dt * 1.2));
  }
  if (sim.health < 35 && sim.deadAt === null && rand() < dt * 10) {
    sim.parts.push({ x: p.rx, y: p.ry, vx: 10 + rand() * 20, vy: -20 - rand() * 20, life: 0, max: 1.8, kind: 'k' });
  }
  for (const q of sim.parts) {
    q.life += dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    const drag = q.kind === 'k' ? 0.5 : 3;
    q.vx *= Math.exp(-drag * dt);
    q.vy *= Math.exp(-drag * dt);
  }
  sim.parts = sim.parts.filter((q) => q.life < q.max);
  sim.shake *= Math.exp(-5 * dt);
  if (Math.floor(sim.t * 10) !== Math.floor((sim.t - dt) * 10) && p.speed > 5) sim.trail.push({ x: p.rx, y: p.ry });
}

function onFiveStars() {
  if (FILM) {
    sim.doom = true;
    player.target = 150;
    film.highlight = real;
  }
}

function carShape(e, body, opts = {}) {
  ctx.save();
  ctx.translate(e.rx, e.ry);
  ctx.rotate(e.heading);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-23, -11, 50, 26);
  if (opts.super) {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-27, -12); ctx.lineTo(18, -13); ctx.quadraticCurveTo(30, -10, 31, 0); ctx.quadraticCurveTo(30, 10, 18, 13); ctx.lineTo(-27, 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0c1220';
    ctx.beginPath(); ctx.moveTo(-4, -9); ctx.lineTo(10, -8); ctx.lineTo(10, 8); ctx.lineTo(-4, 9); ctx.fill();
  } else {
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.roundRect(-24, -12, 48, 24, 6); ctx.fill();
    if (opts.cop) {
      ctx.fillStyle = '#f1f3f7';
      ctx.fillRect(-8, -12, 16, 24);
    }
    ctx.fillStyle = '#0c1220';
    ctx.fillRect(4, -9, 9, 18);
    ctx.fillRect(-16, -9, 6, 18);
  }
  ctx.globalCompositeOperation = 'lighter';
  if (opts.cop) {
    const on = Math.floor(sim.t * 6 + e.phase) % 2;
    for (const [side, col] of [[-1, on ? '#ff2b3a' : '#3a0a10'], [1, on ? '#1b2a55' : '#2f7bff']]) {
      const g = ctx.createRadialGradient(-2, side * 6, 0, -2, side * 6, 46);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-48, side * 6 - 46, 92, 92);
    }
  } else if (opts.lights) {
    const g = ctx.createLinearGradient(24, 0, 140, 0);
    g.addColorStop(0, 'rgba(255, 236, 170, 0.42)');
    g.addColorStop(1, 'rgba(255, 236, 170, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(24, -9); ctx.lineTo(140, -42); ctx.lineTo(140, 42); ctx.lineTo(24, 9); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}

function pin(n, color) {
  const c = center(n);
  const ring = (real * 1.2) % 1;
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.8 * (1 - ring);
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(c.x, c.y, 10 + ring * 34, (10 + ring * 34) * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
  const py = c.y - 30 - Math.abs(Math.sin(real * 3)) * 6;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(c.x, py + 26);
  ctx.bezierCurveTo(c.x - 6, py + 12, c.x - 16, py + 6, c.x - 16, py - 6);
  ctx.arc(c.x, py - 6, 16, Math.PI, 0);
  ctx.bezierCurveTo(c.x + 16, py + 6, c.x + 6, py + 12, c.x, py + 26);
  ctx.fill();
  ctx.fillStyle = '#1b1d23';
  ctx.beginPath(); ctx.arc(c.x, py - 6, 6, 0, Math.PI * 2); ctx.fill();
}

function routePoints() {
  if (!sim.route) return [];
  const k = sim.route.findIndex((r) => same(r, player.to));
  const pts = [{ x: player.rx, y: player.ry }];
  for (let i = Math.max(0, k); i < sim.route.length; i++) pts.push(center(sim.route[i]));
  return pts;
}

function strokePts(pts, width, color, alpha = 1) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (const q of pts.slice(1)) ctx.lineTo(q.x, q.y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha * 0.25;
  ctx.lineWidth = width * 2.6;
  ctx.stroke();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function updateCamera(dt, W, H) {
  const follow = { x: player.rx + player.vx * 0.35, y: player.ry + player.vy * 0.35, z: W / (17 * T) };
  let target = follow;
  if (sim.ending !== null) {
    target = { x: MAP_W / 2, y: MAP_H / 2, z: Math.min(W / (MAP_W + T), H / (MAP_H + T)) };
  } else if (sim.search && real - sim.search.t0 < sim.search.dur) {
    const b = sim.camBox;
    target = { x: b.x, y: b.y, z: Math.min(W / b.w, H / b.h, follow.z) };
  }
  const k = 1 - Math.exp(-dt * (sim.ending !== null ? 1.2 : 3));
  sim.cam.x = lerp(sim.cam.x, target.x, k);
  sim.cam.y = lerp(sim.cam.y, target.y, k);
  sim.cam.z = Math.exp(lerp(Math.log(sim.cam.z), Math.log(target.z), k));
  const hw = W / (2 * sim.cam.z), hh = H / (2 * sim.cam.z);
  sim.cam.x = MAP_W > 2 * hw ? Math.max(hw, Math.min(MAP_W - hw, sim.cam.x)) : MAP_W / 2;
  sim.cam.y = MAP_H > 2 * hh ? Math.max(hh, Math.min(MAP_H - hh, sim.cam.y)) : MAP_H / 2;
}

function draw() {
  const W = canvas.width, H = canvas.height;
  const cam = sim.cam;
  const sx = Math.sin(sim.t * 61) * 12 * sim.shake, sy = Math.cos(sim.t * 47) * 9 * sim.shake;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0c0d11';
  ctx.fillRect(0, 0, W, H);
  ctx.setTransform(cam.z, 0, 0, cam.z, W / 2 - (cam.x - sx) * cam.z, H / 2 - (cam.y - sy) * cam.z);
  ctx.drawImage(city, 0, 0, MAP_W, MAP_H);
  if (sim.search) {
    const s = sim.search;
    const u = clamp01((real - s.t0) / (s.dur * 0.7));
    const fade = 1 - clamp01((real - s.t0 - s.dur) / 1.2);
    const n = Math.round(s.explored.length * u);
    for (let q = 0; q < n && fade > 0; q++) {
      const e = s.explored[q];
      const hot = q > n - 10 && u < 1;
      ctx.fillStyle = hot ? `rgba(255, 210, 63, ${0.75 * fade})` : `rgba(54, 209, 255, ${0.26 * fade})`;
      ctx.fillRect(e.x * T + 3, e.y * T + 3, T - 6, T - 6);
    }
  }
  if (sim.ending !== null && sim.trail.length > 1) {
    ctx.globalCompositeOperation = 'lighter';
    strokePts(sim.trail, 14, '#ff8c32', clamp01((real - sim.ending) / 1.5));
    ctx.globalCompositeOperation = 'source-over';
  }
  const showRoute = sim.route && sim.stage !== 'roam' && (!sim.search || real - sim.search.t0 > sim.search.dur * 0.7);
  if (showRoute && sim.deadAt === null) {
    ctx.globalCompositeOperation = 'lighter';
    strokePts(routePoints(), 9, '#d946ef');
    ctx.globalCompositeOperation = 'source-over';
  }
  if (sim.stage === 'toPickup') pin(PICKUP, '#facc15');
  if (sim.stage === 'toDrop') pin(DROP, '#4ade80');
  for (const c of sim.cops) carShape(c, '#14161c', { cop: true });
  if (sim.ending === null) carShape(player, player.super ? '#facc15' : '#ff7a1a', { lights: sim.deadAt === null, super: player.super });
  if (player.super && sim.superAt !== undefined && real - sim.superAt < 1.2) {
    const a = real - sim.superAt;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(250, 204, 21, ${1 - a / 1.2})`;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(player.rx, player.ry, 30 + a * 260, 0, Math.PI * 2); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  for (const q of sim.parts) {
    const u = q.life / q.max;
    if (q.kind === 'k') {
      ctx.fillStyle = `rgba(60, 62, 70, ${0.45 * (1 - u)})`;
      ctx.beginPath(); ctx.arc(q.x, q.y, 8 + u * 36, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 200, 90, ${1 - u})`;
      ctx.fillRect(q.x - 2, q.y - 2, 4, 4);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  if (sim.heli) {
    const h = sim.heli;
    ctx.globalCompositeOperation = 'lighter';
    const r = 130 + Math.sin(sim.t * 2.3) * 10;
    const g = ctx.createRadialGradient(player.rx, player.ry, 0, player.rx, player.ry, r);
    g.addColorStop(0, 'rgba(255, 250, 225, 0.32)');
    g.addColorStop(0.7, 'rgba(255, 250, 225, 0.16)');
    g.addColorStop(1, 'rgba(255, 250, 225, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(player.rx - r, player.ry - r, r * 2, r * 2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(h.x + 40, h.y + 60, 30, 14, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b3040';
    ctx.beginPath(); ctx.ellipse(h.x, h.y, 26, 13, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(h.x - 46, h.y - 3, 26, 6);
    ctx.strokeStyle = 'rgba(200, 210, 230, 0.6)';
    ctx.lineWidth = 3;
    for (let k = 0; k < 2; k++) {
      const a = sim.t * 25 + (k * Math.PI) / 2;
      ctx.beginPath(); ctx.moveTo(h.x - Math.cos(a) * 52, h.y - Math.sin(a) * 52); ctx.lineTo(h.x + Math.cos(a) * 52, h.y + Math.sin(a) * 52); ctx.stroke();
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (sim.day !== null) {
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = `rgba(190, 175, 150, ${0.42 * clamp01((real - sim.day) / 1.2)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (sim.stars >= 3 && sim.deadAt === null && sim.ending === null) {
    const on = Math.floor(sim.t * 4) % 2;
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, on ? 'rgba(255, 30, 60, 0.22)' : 'rgba(40, 110, 255, 0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  if (player.super && real - sim.superAt < 0.12) {
    ctx.fillStyle = `rgba(255, 245, 200, ${0.7 * (1 - (real - sim.superAt) / 0.12)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawMinimap() {
  const dpr = window.devicePixelRatio || 1;
  const S = miniCanvas.clientWidth * dpr;
  if (miniCanvas.width !== S) { miniCanvas.width = S; miniCanvas.height = S; }
  const m = miniCanvas.getContext('2d');
  const r = S / 2, k = S / (14 * T);
  const rot = -player.heading - Math.PI / 2;
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.fillStyle = '#121419';
  m.fillRect(0, 0, S, S);
  m.setTransform(k * Math.cos(rot), k * Math.sin(rot), -k * Math.sin(rot), k * Math.cos(rot), r, r);
  m.translate(-player.rx, -player.ry);
  m.drawImage(mini, 0, 0, MAP_W, MAP_H);
  const pts = routePoints();
  if (pts.length > 1 && sim.deadAt === null && sim.stage !== 'roam') {
    m.beginPath();
    m.moveTo(pts[0].x, pts[0].y);
    for (const q of pts.slice(1)) m.lineTo(q.x, q.y);
    m.strokeStyle = '#d946ef';
    m.lineWidth = 5 / k;
    m.lineJoin = 'round';
    m.stroke();
  }
  m.fillStyle = '#ef4444';
  for (const c of sim.cops) { m.beginPath(); m.arc(c.rx, c.ry, 5 / k, 0, Math.PI * 2); m.fill(); }
  m.setTransform(1, 0, 0, 1, 0, 0);
  const goal = sim.stage === 'toPickup' ? PICKUP : sim.stage === 'toDrop' ? DROP : null;
  if (goal) {
    const c = center(goal);
    const dx = (c.x - player.rx) * k, dy = (c.y - player.ry) * k;
    const gx = dx * Math.cos(rot) - dy * Math.sin(rot), gy = dx * Math.sin(rot) + dy * Math.cos(rot);
    const d = Math.hypot(gx, gy), lim = r - 12 * dpr, s = d > lim ? lim / d : 1;
    m.fillStyle = sim.stage === 'toPickup' ? '#facc15' : '#4ade80';
    m.strokeStyle = '#000';
    m.lineWidth = 2 * dpr;
    m.beginPath(); m.arc(r + gx * s, r + gy * s, 8 * dpr, 0, Math.PI * 2); m.fill(); m.stroke();
  }
  m.fillStyle = '#fff';
  m.strokeStyle = '#000';
  m.lineWidth = 2 * dpr;
  m.beginPath();
  m.moveTo(r, r - 12 * dpr); m.lineTo(r + 9 * dpr, r + 9 * dpr); m.lineTo(r, r + 4 * dpr); m.lineTo(r - 9 * dpr, r + 9 * dpr);
  m.closePath(); m.fill(); m.stroke();
  const pts2 = routePoints();
  let len = 0;
  for (let i = 1; i < pts2.length; i++) len += Math.hypot(pts2[i].x - pts2[i - 1].x, pts2[i].y - pts2[i - 1].y);
  $('#distance').textContent = len > 0 && sim.deadAt === null && sim.stage !== 'roam' ? `${Math.round((len / T) * 10)} m` : '';
}

function updateHud() {
  const hp = $('#hp');
  hp.style.width = Math.max(0, sim.health) + '%';
  hp.classList.toggle('low', sim.health < 35);
  sim.shownMoney += (sim.money - sim.shownMoney) * 0.08;
  if (Math.abs(sim.money - sim.shownMoney) < 1) sim.shownMoney = sim.money;
  $('#money').textContent = '$' + Math.round(sim.shownMoney).toLocaleString('en-US');
  $('#stars').classList.toggle('flash', sim.stars > 0 && sim.starTimer < 1.5);
  if (sim.toastAt !== undefined && real - sim.toastAt > 2.6) $('#toast').classList.remove('show');
  const clock = sim.day !== null ? '12:00' : '21:47';
  $('#clock').textContent = clock;
  $('#homeTime').textContent = clock;
}

let stack = [];
let number = '';

function togglePhone(open) {
  phone.classList.toggle('up', open);
  if (!open) while (stack.length) back();
}

function openApp(name) {
  home.classList.add('behind');
  apps[name].classList.add('open');
  stack.push(name);
}

function back() {
  const name = stack.pop();
  if (!name) return togglePhone(false);
  apps[name].classList.remove('open');
  if (!stack.length) home.classList.remove('behind');
}

function dial(digit) {
  number = (number + digit).slice(-7);
  display.textContent = number;
  if (CHEATS[number]) activate(CHEATS[number]);
}

function activate(cheat) {
  toast(cheat, 'CHEAT ACTIVATED');
  phone.classList.remove('shake');
  void phone.offsetWidth;
  phone.classList.add('shake');
  if (cheat === 'SPAWN SUPERCAR') {
    player.super = true;
    sim.superAt = real;
    burst(player.x, player.y, 40, 's', 500);
  }
  if (cheat === 'NIGHT TO DAY') sim.day = real;
  if (cheat === 'CLEAR WANTED') setStars(0);
}

function bubble(side, text) {
  const el = document.createElement('div');
  el.className = `msg ${side}`;
  el.textContent = text;
  $('#thread').append(el);
}

function setWaypoint() {
  if (sim.stage !== 'roam') return;
  sim.stage = 'toPickup';
  objective('Pick up the package at <b>the docks</b>');
}


const fingerPos = { x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, t0: 0, dur: 1 };

function centerOf(sel) {
  const r = $(sel).getBoundingClientRect();
  const g = game.getBoundingClientRect();
  return { x: r.left + r.width / 2 - g.left, y: r.top + r.height / 2 - g.top };
}

function moveFinger(sel, dur) {
  const c = centerOf(sel);
  if (!finger.classList.contains('on')) {
    fingerPos.x = c.x + 80;
    fingerPos.y = c.y + 120;
    finger.classList.add('on');
  }
  Object.assign(fingerPos, { fx: fingerPos.x, fy: fingerPos.y, tx: c.x, ty: c.y, t0: real, dur });
}

function press(sel) {
  finger.classList.remove('press');
  void finger.offsetWidth;
  finger.classList.add('press');
  const el = $(sel);
  if (el.matches('[data-key]')) {
    el.classList.add('hit');
    pressed.push({ el, t: real });
  }
}
let pressed = [];

const film = { chapters: [], overlays: [], highlight: null, end: null };
window.__film = film;

const waitReal = (s) => { const end = real + s; return () => real >= end; };
const until = (fn) => fn;
let frameNo = 0;
const nextFrame = () => { const f = frameNo; return () => frameNo > f; };

function* tap(sel, fn, move = 0.5) {
  moveFinger(sel, move);
  yield waitReal(move);
  press(sel);
  fn();
}

function explain(key, dur) {
  film.overlays.push({ key, start: real, end: real + dur });
}

function chapter(title) {
  film.chapters.push({ t: real, title });
}

function mission(no, name) {
  $('#missionNo').textContent = no;
  $('#missionName').textContent = name;
  $('#mission').classList.add('show');
  missionHide = real + 3.2;
}
let missionHide = Infinity;

function* director() {
  chapter('The City');
  for (const [k, goal] of ROAM.entries()) {
    sim.goal = goal;
    setRoute(findPath(player.to, sim.goal));
    player.target = 250;
    if (k === 0) {
      yield waitReal(9);
      explain('grid', 18);
    }
    yield until(() => !sim.goal);
  }
  yield waitReal(0.6);

  chapter('The Phone');
  mission('MISSION 1', 'The Package');
  yield waitReal(3.6);
  togglePhone(true);
  yield waitReal(1.2);
  $('#banner').classList.add('show');
  yield waitReal(1.3);
  yield* tap('#banner', () => { $('#banner').classList.remove('show'); openApp('messages'); });
  yield waitReal(0.8);
  bubble('in', 'A package is waiting at the docks.');
  yield waitReal(1.3);
  bubble('in', 'Bring it across the river. Quietly.');
  yield waitReal(1.3);
  yield* tap('#reply', () => bubble('out', 'On my way'));
  yield waitReal(1.1);
  yield* tap('#homebar', back);
  yield waitReal(0.7);
  yield* tap('[data-open="map"]', () => openApp('map'));
  yield waitReal(1.2);
  yield* tap('#setwp', setWaypoint);
  yield waitReal(1.0);
  yield* tap('#homebar', back);
  yield waitReal(0.5);
  yield* tap('#homebar', back);
  finger.classList.remove('on');
  yield waitReal(1.0);
  explain('phone', 18);
  yield waitReal(18.5);

  chapter('GPS with A*');
  gps(PICKUP, 3.4);
  yield waitReal(3.6);
  player.target = 260;
  yield waitReal(1.5);
  explain('astar', 18);
  yield until(() => sim.stage === 'toDrop');

  chapter('Wanted Level');
  let leg = 0;
  let explained = false;
  let wrecked = false;
  while (sim.deadAt === null) {
    if (!sim.goal) {
      gps(EVADE[leg++ % EVADE.length]);
      player.target = sim.doom ? 150 : 300;
    }
    if (!explained && sim.stars >= 3 && sim.starTimer > 2.5) {
      explained = true;
      explain('police', 18);
    }
    if (!wrecked && sim.stars >= 5) {
      wrecked = true;
      chapter('Wrecked');
    }
    yield nextFrame();
  }
  $('#cause').textContent = 'the police got you';
  yield waitReal(6.5);
  explain('death', 18);
  yield waitReal(18.2);
  $('#blackout').classList.add('on');
  yield waitReal(0.8);
  respawn();
  sim.calm = true;
  yield waitReal(0.4);
  $('#blackout').classList.remove('on');
  yield waitReal(2.6);

  chapter('Cheat Codes');
  togglePhone(true);
  yield waitReal(1.0);
  yield* tap('[data-open="dialer"]', () => openApp('dialer'));
  yield waitReal(0.6);
  for (const d of '5550199') { yield* tap(`[data-key="${d}"]`, () => dial(d), 0.28); yield waitReal(0.08); }
  yield waitReal(2.8);
  for (const d of '5550123') { yield* tap(`[data-key="${d}"]`, () => dial(d), 0.28); yield waitReal(0.08); }
  yield waitReal(2.6);
  yield* tap('#homebar', back);
  yield waitReal(0.5);
  yield* tap('#homebar', back);
  finger.classList.remove('on');
  yield waitReal(0.8);
  explain('cheat', 18);
  yield waitReal(18.5);
  gps(DROP, 2.4);
  yield waitReal(2.6);
  player.target = 470;
  yield until(() => sim.stage === 'done');
  yield waitReal(5);
  game.classList.remove('passed');

  chapter('The Full Run');
  sim.ending = real;
  game.classList.add('ended');
  yield waitReal(2.5);
  $('#ending').classList.add('on');
  yield waitReal(7);
  film.end = real;
}

let directorRun = null;
let directorWait = null;
const keys = new Set();

function runDirector() {
  if (!directorRun) return;
  while (true) {
    if (directorWait && !directorWait()) return;
    const r = directorRun.next();
    if (r.done) { directorRun = null; return; }
    directorWait = r.value;
  }
}

function overlayScale() {
  let s = 1;
  for (const o of film.overlays) {
    const u = Math.min(clamp01((real - o.start) / 0.6), clamp01((o.end - real) / 0.6));
    s = Math.min(s, lerp(1, 0.15, u));
  }
  return s;
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
}
window.addEventListener('resize', resize);
resize();
reset();

if (FILM) {
  game.classList.add('film');
  directorRun = director();
} else {
  player.target = 230;
  setTimeout(() => { if (sim.stage === 'roam') $('#banner').classList.add('show'); }, 2500);
}

let last = null;
let acc = 0;
function loop(ms) {
  const now = ms / 1000;
  if (last === null) last = now;
  const dt = Math.min(0.1, now - last);
  last = now;
  real += dt;
  frameNo++;
  runDirector();
  const scale = FILM ? overlayScale() : 1;
  acc += dt * scale;
  while (acc >= 1 / 120) {
    step(1 / 120);
    acc -= 1 / 120;
  }
  if (!FILM && sim.deadAt !== null && real - sim.deadReal > 6.5) respawn();
  if (real > missionHide) { $('#mission').classList.remove('show'); missionHide = Infinity; }
  const u = 1 - Math.pow(1 - clamp01((real - fingerPos.t0) / fingerPos.dur), 3);
  fingerPos.x = lerp(fingerPos.fx, fingerPos.tx, u);
  fingerPos.y = lerp(fingerPos.fy, fingerPos.ty, u);
  finger.style.transform = `translate(${fingerPos.x}px, ${fingerPos.y}px)`;
  pressed = pressed.filter((h) => real - h.t < 0.25 || (h.el.classList.remove('hit'), false));
  updateCamera(dt, canvas.width, canvas.height);
  draw();
  drawMinimap();
  updateHud();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
document.addEventListener('keydown', (e) => {
  if (FILM) return;
  if (DIRS[e.key]) { player.want = DIRS[e.key]; e.preventDefault(); }
  if (e.key === ' ') { keys.add(' '); e.preventDefault(); }
  if (e.key === 'p' || e.key === 'P') togglePhone(!phone.classList.contains('up'));
  if (e.key === 'Escape') back();
});
document.addEventListener('keyup', (e) => keys.delete(e.key));
phone.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => openApp(b.dataset.open)));
phone.querySelectorAll('[data-key]').forEach((b) => b.addEventListener('click', () => dial(b.dataset.key)));
$('#homebar').addEventListener('click', back);
$('#banner').addEventListener('click', () => {
  $('#banner').classList.remove('show');
  openApp('messages');
  if (!$('#thread').children.length) {
    bubble('in', 'A package is waiting at the docks.');
    bubble('in', 'Bring it across the river. Quietly.');
  }
});
$('#reply').addEventListener('click', () => bubble('out', 'On my way'));
$('#setwp').addEventListener('click', () => { setWaypoint(); gps(PICKUP, 3); togglePhone(false); });
