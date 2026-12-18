const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const game = document.getElementById('game');
const hp = document.getElementById('hp');
const cause = document.getElementById('cause');
const blackout = document.getElementById('blackout');

const END = 61;
const C = END / 3;
const DEAD_UNTIL = 19.4;
const BLACK_AT = 18.6;
const TILE = 240;
const CAUSES = ['you hit a truck', 'you drove into the river', 'the police rammed you'];
const TARGET = [420, 520, 470];
const RAMS = [4.6, 6.9, 8.9, 10.9];

let seed = 1;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hash = (i, k) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, u) => a + (b - a) * u;

let s = null;

function plainX(k, until) {
  let x = 0, v = 0;
  for (let t = 0; t < until; t += 1 / 120) {
    v += (TARGET[k] - v) * (1 - Math.exp(-1 / 120 / 1.2));
    x += v / 120;
  }
  return x;
}

function reset(k) {
  seed = 1000 + k * 77;
  s = {
    k, tau: 0, x: 0, y: 30, v: 0, a: 0, spin: 0, wob: 0, health: 100,
    crashAt: null, air: null, sink: 0, burnt: 0, shake: 0, parts: [], skids: [],
    truck: null, police: [], traffic: [], fire: null, camX: 0, rams: 0,
    pier: k === 1 ? Math.round(plainX(1, 10.1)) + 22 : Infinity,
  };
  if (k === 0) {
    for (let i = 0; i < 6; i++) s.traffic.push({ x: 900 + i * 820, y: -30, v: 240, color: ['#3b82f6', '#22c55e', '#e5e7eb', '#a855f7'][i % 4] });
  }
  if (k === 1) s.police = [{ gap: 150, y: 30 }, { gap: 230, y: -30 }];
  if (k === 2) s.police = [{ gap: 120, y: 30 }, { gap: 60, y: -30 }, { gap: 260, y: 30 }];
  cause.textContent = CAUSES[k];
}

function burst(x, y, n, kind, speed) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, v = speed * (0.3 + rand() * 0.7);
    s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.4 + rand() * 0.6, kind, r: rand(), spin: (rand() - 0.5) * 12 });
  }
}

function crash() {
  s.crashAt = s.tau;
  s.health = 0;
  s.shake = 1;
}

function step(dt) {
  s.tau += dt;
  const alive = s.crashAt === null && s.air === null;
  if (alive) {
    let target = TARGET[s.k];
    s.v += (target - s.v) * (1 - Math.exp(-dt / 1.2));
    if (s.k === 0 && s.truck && s.truck.x - s.x < 240) {
      s.v = Math.max(0, s.v - 300 * dt);
      if (Math.floor(s.tau * 60) % 2 === 0) s.skids.push({ x: s.x - 16, y: s.y });
    }
  } else if (s.crashAt !== null) {
    s.v *= Math.exp(-3 * dt);
    s.a += s.spin * dt;
    s.spin *= Math.exp(-2.5 * dt);
  }
  s.x += s.v * dt;

  if (s.k === 0) {
    if (!s.truck && s.tau >= 9.3) {
      const xc = (Math.ceil((s.x + 420) / (TILE * 5)) * 5 + 0.5) * TILE;
      s.truck = { x: xc, y: 300 };
    }
    if (s.truck) {
      if (s.truck.x - s.x < 560) s.truck.y = Math.max(10, s.truck.y - 320 * dt);
      if (alive && s.x + 22 > s.truck.x - 25 && Math.abs(s.y - s.truck.y) < 72) {
        crash();
        s.spin = 4.5;
        s.v = -140;
        s.x = s.truck.x - 48;
        burst(s.truck.x - 26, s.y, 60, 's', 520);
        burst(s.truck.x - 26, s.y, 10, 'd', 260);
      }
    }
    for (const c of s.traffic) c.x -= c.v * dt;
  }

  if (s.k === 1) {
    for (const p of s.police) {
      const want = s.x - p.gap;
      p.x = p.x === undefined ? want : p.x;
      p.x = Math.min(s.pier - 70 - (p.gap - 150) * 0.4, alive || s.air !== null ? want : p.x + Math.max(0, (want - p.x)) * dt);
    }
    if (alive && s.x + 22 > s.pier) {
      s.air = 0;
      burst(s.pier, s.y, 14, 'd', 300);
    }
    if (s.air !== null && s.crashAt === null) {
      s.air += dt;
      if (s.air >= 0.75) {
        crash();
        s.splash = s.tau;
        burst(s.x, s.y, 50, 'w', 340);
      }
    }
    if (s.crashAt !== null) {
      s.v *= Math.exp(-3 * dt);
      s.sink = clamp01((s.tau - s.crashAt) / 3);
      if (rand() < dt * 8) burst(s.x + (rand() - 0.5) * 30, s.y + (rand() - 0.5) * 20, 1, 'b', 10);
    }
  }

  if (s.k === 2) {
    if (alive && s.rams < RAMS.length && s.tau >= RAMS[s.rams]) {
      s.rams++;
      burst(s.x - 22, s.y, 30, 's', 420);
      s.shake = 0.6;
      s.wob = 1;
      if (s.rams < RAMS.length) {
        s.health -= 28;
      } else {
        crash();
        s.spin = 2.2;
        s.v = 120;
        s.fire = s.tau;
        burst(s.x, s.y, 80, 's', 700);
        burst(s.x, s.y, 16, 'd', 420);
      }
    }
    for (const [i, p] of s.police.entries()) {
      let gap = p.gap;
      if (i === 0) {
        let d = Infinity;
        for (const r of RAMS) d = Math.min(d, Math.abs(s.tau - r));
        gap = 46 + 80 * clamp01(d / 0.6);
      }
      if (s.fire !== null) gap += (s.tau - s.fire) * (i === 1 ? 60 : 160);
      p.x = s.x - gap;
    }
  }

  s.wob *= Math.exp(-3 * dt);
  if (alive) {
    s.y = 30 + Math.sin(s.tau * 18) * s.wob * 10;
    s.a = Math.cos(s.tau * 18) * s.wob * 0.25;
  }
  s.shake *= Math.exp(-5 * dt);
  if (s.crashAt !== null && s.k !== 1 && rand() < dt * 14) {
    s.parts.push({ x: s.x + (rand() - 0.5) * 20, y: s.y, vx: 20 + rand() * 30, vy: -30 - rand() * 30, life: 0, max: 2.2, kind: 'k', r: rand(), spin: 0 });
  }
  for (const p of s.parts) {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const drag = p.kind === 'k' || p.kind === 'b' ? 0.5 : 3;
    p.vx *= Math.exp(-drag * dt);
    p.vy *= Math.exp(-drag * dt);
  }
  s.parts = s.parts.filter((p) => p.life < p.max);
  s.camX = lerp(s.camX, s.x + Math.max(0, s.v) * 0.3, 1 - Math.exp(-4 * dt));
}

function drawWorld(x0, x1) {
  const water = s.pier;
  ctx.fillStyle = '#1b1d23';
  ctx.fillRect(x0, -64, x1 - x0, 128);
  for (let i = Math.floor(x0 / TILE) - 1; i <= Math.ceil(x1 / TILE); i++) {
    const tx = i * TILE;
    const cross = i % 5 === 0;
    if (tx >= water) continue;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#2a2d36';
      ctx.fillRect(tx, side > 0 ? 64 : -84, TILE, 20);
      if (cross) {
        ctx.fillStyle = '#1b1d23';
        ctx.fillRect(tx + 60, side > 0 ? 64 : -460, 120, 396);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        for (let k = 0; k < 8; k++) ctx.fillRect(tx + 66 + k * 14, side > 0 ? 66 : -82, 7, 16);
        ctx.fillStyle = 'rgba(242, 209, 92, 0.55)';
        for (let y = 100; y < 460; y += 34) ctx.fillRect(tx + 118, side > 0 ? y : -y - 18, 4, 18);
        continue;
      }
      const y0 = side > 0 ? 84 : -460;
      ctx.fillStyle = '#2a2d36';
      ctx.fillRect(tx, y0, TILE, 376);
      ctx.fillStyle = ['#15171d', '#191b22', '#13151a', '#1d1a24', '#171a20'][Math.floor(hash(i, side) * 5)];
      ctx.fillRect(tx + 10, y0 + (side > 0 ? 10 : 0), TILE - 20, 366);
      if (hash(i, side + 3) < 0.55) {
        ctx.strokeStyle = ['#ff4fd8', '#36d1ff', '#ffd23f', '#8b5cf6'][Math.floor(hash(i, side + 5) * 4)];
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 16, y0 + (side > 0 ? 16 : 6), TILE - 32, 354);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = '#2c303b';
      for (let k = 0; k < 3; k++) ctx.fillRect(tx + 30 + hash(i, side * 7 + k) * 150, y0 + (side > 0 ? 30 : 200) + hash(i, k + 9) * 120, 18 + hash(k, i) * 20, 14 + hash(i + k, 2) * 16);
    }
    ctx.fillStyle = '#f2d15c';
    ctx.fillRect(tx, -4, TILE, 2.5);
    ctx.fillRect(tx, 1.5, TILE, 2.5);
  }
  if (water < x1) {
    ctx.fillStyle = '#0d2744';
    ctx.fillRect(water, -500, x1 - water + 10, 1000);
    ctx.strokeStyle = 'rgba(120, 190, 255, 0.2)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 40; k++) {
      const wx = water + 20 + hash(k, 1) * 900 + ((s.tau * 14) % 30), wy = -440 + hash(k, 2) * 880;
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 8, wy - 5, wx + 16, wy); ctx.quadraticCurveTo(wx + 24, wy + 5, wx + 32, wy); ctx.stroke();
    }
    ctx.fillStyle = '#4b5263';
    ctx.fillRect(water - 8, -500, 8, 1000);
    if (s.air === null && s.crashAt === null) {
      ctx.fillStyle = '#f1f3f7';
      ctx.fillRect(water - 18, -60, 8, 120);
      ctx.fillStyle = '#e11d48';
      for (let k = 0; k < 5; k++) ctx.fillRect(water - 18, -60 + k * 26, 8, 12);
    }
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = Math.floor(x0 / TILE) - 1; i <= Math.ceil(x1 / TILE); i++) {
    if (i % 5 === 0 || i * TILE >= water) continue;
    for (const side of [-1, 1]) {
      const cx = i * TILE + 120, cy = side * 74;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 90);
      g.addColorStop(0, 'rgba(255, 196, 120, 0.22)');
      g.addColorStop(1, 'rgba(255, 196, 120, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 90, cy - 90, 180, 180);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

function car(x, y, a, body, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  const sc = opts.scale || 1;
  ctx.scale(sc, sc);
  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-23 + (sc - 1) * 30, -11 + (sc - 1) * 40, 50, 26);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.roundRect(-24, -12, 48, 24, 6); ctx.fill();
  if (opts.police) {
    ctx.fillStyle = '#f1f3f7';
    ctx.fillRect(-8, -12, 16, 24);
  }
  ctx.fillStyle = '#0c1220';
  ctx.fillRect(4, -9, 9, 18);
  ctx.fillRect(-16, -9, 6, 18);
  if (opts.police) {
    const on = Math.floor(s.tau * 6 + opts.phase) % 2;
    ctx.globalCompositeOperation = 'lighter';
    for (const [side, col] of [[-1, on ? '#ff2b3a' : '#3a0a10'], [1, on ? '#1b2a55' : '#2f7bff']]) {
      const g = ctx.createRadialGradient(-2, side * 6, 0, -2, side * 6, 46);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-48, side * 6 - 46, 92, 92);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  if (opts.lights) {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(24, 0, 150, 0);
    g.addColorStop(0, 'rgba(255, 236, 170, 0.45)');
    g.addColorStop(1, 'rgba(255, 236, 170, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(24, -9); ctx.lineTo(150, -46); ctx.lineTo(150, 46); ctx.lineTo(24, 9); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

function truck(t) {
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-22, -56, 54, 124);
  ctx.fillStyle = '#d6d9e0';
  ctx.fillRect(-25, -40, 50, 100);
  ctx.fillStyle = '#9ca3af';
  for (let k = 0; k < 6; k++) ctx.fillRect(-25, -34 + k * 16, 50, 2);
  ctx.fillStyle = '#2563eb';
  ctx.beginPath(); ctx.roundRect(-23, -64, 46, 26, 5); ctx.fill();
  ctx.fillStyle = '#0c1220';
  ctx.fillRect(-18, -60, 36, 8);
  ctx.restore();
}

function fire(age) {
  if (age < 0) return;
  ctx.globalCompositeOperation = 'lighter';
  const r = 40 + 130 * (1 - Math.exp(-age * 6));
  const a = Math.max(0.25, 1 - age / 1.6);
  const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
  g.addColorStop(0, `rgba(255, 245, 200, ${a})`);
  g.addColorStop(0.35, `rgba(255, 150, 40, ${a * 0.9})`);
  g.addColorStop(1, 'rgba(255, 60, 20, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
  for (let k = 0; k < 5; k++) {
    const fx = s.x + Math.sin(s.tau * 9 + k * 2) * 12, fy = s.y + Math.cos(s.tau * 7 + k) * 8;
    const fr = 16 + 8 * Math.sin(s.tau * 13 + k * 3);
    const f = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
    f.addColorStop(0, 'rgba(255, 200, 80, 0.8)');
    f.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = f;
    ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
}

function particles() {
  for (const p of s.parts) {
    const u = p.life / p.max;
    if (p.kind === 'k') {
      const r = 10 + u * 46;
      ctx.fillStyle = `rgba(60, 62, 70, ${0.45 * (1 - u)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'd') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * p.spin);
      ctx.fillStyle = s.k === 1 ? '#e11d48' : '#9ca3af';
      ctx.fillRect(-7, -2, 14, 4);
      ctx.restore();
    } else if (p.kind === 'b') {
      ctx.strokeStyle = `rgba(160, 210, 255, ${0.6 * (1 - u)})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3 + u * 10, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = p.kind === 'w' ? `rgba(170, 215, 255, ${1 - u})` : `rgba(255, ${170 + p.r * 70}, 80, ${1 - u})`;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}

function draw() {
  const W = canvas.width, H = canvas.height;
  const z = H / 470;
  const sx = (Math.sin(s.tau * 61) * 14) * s.shake, sy = (Math.cos(s.tau * 47) * 10) * s.shake;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0c0d11';
  ctx.fillRect(0, 0, W, H);
  ctx.setTransform(z, 0, 0, z, W / 2 - s.camX * z + sx * z, H / 2 + sy * z);
  const half = W / 2 / z + 60;
  drawWorld(s.camX - half, s.camX + half);
  ctx.fillStyle = 'rgba(10, 10, 12, 0.7)';
  for (const m of s.skids) ctx.fillRect(m.x - 3, m.y - 11, 6, 4), ctx.fillRect(m.x - 3, m.y + 7, 6, 4);
  for (const c of s.traffic) car(c.x, c.y, Math.PI, c.color, { lights: true });
  for (const [i, p] of s.police.entries()) if (p.x !== undefined) car(p.x, p.y, 0, '#14161c', { police: true, phase: i * 0.37 });
  if (s.truck) truck(s.truck);
  if (s.k === 1 && s.air !== null) {
    const u = clamp01(s.air / 0.75);
    const sink = s.sink;
    if (s.splash !== undefined) {
      const age = s.tau - s.splash;
      for (let k = 0; k < 3; k++) {
        const r = 20 + ((age * 60 + k * 40) % 120);
        ctx.strokeStyle = `rgba(170, 215, 255, ${0.5 * (1 - r / 140)})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(s.x, s.y, r, r * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
    car(s.x, s.y, s.a, sink > 0 ? '#7a3d14' : '#ff7a1a', { scale: (1 + 0.28 * Math.sin(Math.PI * u)) * (1 - sink * 0.25), alpha: 1 - sink * 0.85, lights: sink === 0 });
  } else {
    car(s.x, s.y, s.a, s.fire !== null ? '#2a1a12' : '#ff7a1a', { lights: s.crashAt === null });
  }
  if (s.fire !== null) fire(s.tau - s.fire);
  particles();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (s.fire !== null && s.tau - s.fire < 0.15) {
    ctx.fillStyle = `rgba(255, 240, 210, ${0.8 * (1 - (s.tau - s.fire) / 0.15)})`;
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

function update(t) {
  const k = Math.min(2, Math.floor(t / C));
  const tau = t - k * C;
  if (!s || s.k !== k || tau < s.tau) reset(k);
  while (s.tau + 1 / 120 <= tau) step(1 / 120);
  draw();
  const dead = s.crashAt !== null && tau >= s.crashAt + 0.15 && tau < DEAD_UNTIL;
  game.classList.toggle('dead', dead);
  blackout.classList.toggle('on', tau >= BLACK_AT);
  hp.style.width = Math.max(0, s.health) + '%';
  hp.classList.toggle('low', s.health < 40);
}

let t0 = null;
function loop(now) {
  if (t0 === null) t0 = now;
  update(((now - t0) / 1000) % END);
  requestAnimationFrame(loop);
}
game.addEventListener('click', () => { t0 = null; s = null; });
requestAnimationFrame(loop);
