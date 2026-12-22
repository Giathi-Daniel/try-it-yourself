const G = 2400;
const FLIGHT = 1.3;
const BALL = 44;
const RIM_Y = 900;
const FLOOR = 1600;

const LEVELS = [
  { speed: 0.55, range: 140, hoops: [{ x: 700, half: 82 }], shots: [[1.9, 1], [4.6, 0], [7.4, 1], [10.1, 1]] },
  { speed: 0.75, range: 90, hoops: [{ x: 700, half: 80 }], shots: [[1.6, 0], [3.9, 1], [6.2, 0], [8.5, 1], [10.6, 1]] },
  { speed: 0.9, range: 74, hoops: [{ x: 660, half: 80, swing: 140, rate: 0.35 }], shots: [[1.7, 1], [3.8, 0], [5.9, 0], [8.0, 1], [10.1, 0]] },
  { speed: 1.0, range: 52, hoops: [{ x: 300, half: 72, board: -1 }, { x: 780, half: 72 }], shots: [[2.0, 1, 1], [4.6, 1, 0], [7.2, 1, 1], [9.4, 0, 1]] },
  { speed: 1.2, range: 44, hoops: [{ x: 640, half: 74, swing: 170, rate: 0.5 }], shots: [[1.6, 0], [3.4 + 1 / 120, 1], [5.4, 0], [7.2, 0], [9.1 + 1 / 120, 1], [11.3, 0]] },
];

function hoopX(h, t) {
  return h.x + (h.swing || 0) * Math.sin(t * Math.PI * 2 * (h.rate || 0));
}

function balls(level, t) {
  const L = LEVELS[level];
  const out = [];
  for (const shot of L.shots) {
    const [tc, ...makes] = shot;
    const lanes = L.hoops.length === 2 ? [[makes[0], 0, 880], [makes[1], 1, 200]] : [[makes[0], 0, 230]];
    for (const [make, hi, x0] of lanes) {
      const h = L.hoops[hi];
      const y0 = 1500;
      const tau = (t - tc) * L.speed + FLIGHT;
      if (tau < 0 || tau > FLIGHT + 2.2) continue;
      const hx = hoopX(h, tc);
      const side = Math.sign(hx - x0);
      const ex = make ? hx : hx - side * (h.half - 6);
      const ey = make ? RIM_Y - 10 + L.range / 2 : RIM_Y;
      const vx = (ex - x0) / FLIGHT;
      const vy0 = (ey - y0 - 0.5 * G * FLIGHT * FLIGHT) / FLIGHT;
      const ve = vy0 + G * FLIGHT;
      let x, y;
      if (tau <= FLIGHT) {
        x = x0 + vx * tau;
        y = y0 + vy0 * tau + 0.5 * G * tau * tau;
      } else {
        const d = tau - FLIGHT;
        if (make) {
          x = hoopX(h, t) + (vx * (1 - Math.exp(-6 * d))) / 6 * 0.25;
          y = ey + ve * d + 0.5 * G * d * d;
        } else {
          x = ex - side * 260 * d;
          y = ey - 0.45 * ve * d + 0.5 * G * d * d;
        }
        y = bounce(y, ey, make ? ve : -0.45 * ve, d);
      }
      out.push({ x, y, hoop: hi, make, spin: tau * 7 * side, fade: 1 - Math.max(0, Math.min(1, (tau - FLIGHT - 1.6) / 0.6)) });
    }
  }
  return out;
}

function bounce(y, y0, v0, d) {
  const rest = FLOOR - BALL;
  if (y <= rest) return y;
  const a = 0.5 * G, b = v0, c = y0 - rest;
  const hit = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  const up = 0.35 * (v0 + G * hit);
  const k = d - hit;
  return Math.min(rest, rest - up * k + 0.5 * G * k * k);
}

function inside(b, L, t, slack = 1) {
  const h = L.hoops[b.hoop];
  const dx = Math.abs(b.x - hoopX(h, t));
  const top = RIM_Y - 10;
  return dx < (h.half - BALL * 0.6) * slack && b.y >= top - (slack - 1) * 60 && b.y <= top + L.range + (slack - 1) * 60;
}

function check(level, t) {
  const L = LEVELS[level];
  const bs = balls(level, t);
  const winners = L.hoops.map((_, i) => bs.some((b) => b.hoop === i && inside(b, L, t)));
  if (winners.every(Boolean)) return 'win';
  const near = L.hoops.map((_, i) => bs.some((b) => b.hoop === i && inside(b, L, t, 1.6)));
  if (near.every(Boolean)) return 'close';
  return null;
}

function drawBall(b) {
  ctx.save();
  ctx.globalAlpha = b.fade;
  ctx.translate(b.x, b.y);
  ctx.rotate(b.spin);
  const g = ctx.createRadialGradient(-14, -16, 6, 0, 0, BALL);
  g.addColorStop(0, '#ffb066');
  g.addColorStop(1, '#d9480f');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, BALL, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3b1405';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-BALL, 0); ctx.lineTo(BALL, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -BALL); ctx.lineTo(0, BALL); ctx.stroke();
  ctx.beginPath(); ctx.arc(-BALL * 1.05, 0, BALL * 0.75, -0.95, 0.95); ctx.stroke();
  ctx.beginPath(); ctx.arc(BALL * 1.05, 0, BALL * 0.75, Math.PI - 0.95, Math.PI + 0.95); ctx.stroke();
  ctx.restore();
}

function drawShadow(b) {
  const k = Math.max(0.2, 1 - (FLOOR - b.y) / 1200);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.35 * k * b.fade})`;
  ctx.beginPath(); ctx.ellipse(b.x, FLOOR + 6, BALL * k * 1.1, 10 * k, 0, 0, Math.PI * 2); ctx.fill();
}

function arena(t) {
  ctx.globalCompositeOperation = 'lighter';
  for (const sx of [180, 540, 900]) {
    const g = ctx.createRadialGradient(sx, 520, 0, sx, 520, 520);
    g.addColorStop(0, 'rgba(120, 140, 255, 0.10)');
    g.addColorStop(1, 'rgba(120, 140, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - 520, 0, 1040, 1100);
  }
  ctx.globalCompositeOperation = 'source-over';
  const wood = ctx.createLinearGradient(0, FLOOR, 0, H);
  wood.addColorStop(0, '#7c4a1e');
  wood.addColorStop(1, '#3a210c');
  ctx.fillStyle = wood;
  ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 2;
  for (let x = -200; x < W + 200; x += 90) {
    ctx.beginPath(); ctx.moveTo(x, FLOOR); ctx.lineTo(x + (x - W / 2) * 0.6, H); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, FLOOR + 3); ctx.lineTo(W, FLOOR + 3); ctx.stroke();
}

function drawHoop(h, t, back) {
  const x = hoopX(h, t);
  const side = h.board || 1;
  if (back) {
    const bx = x + side * (h.half + 26);
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(bx - (side > 0 ? 0 : 14), RIM_Y - 260, 14, FLOOR - RIM_Y + 260);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.92)';
    ctx.fillRect(bx - (side > 0 ? 0 : 26) - 6, RIM_Y - 220, 26, 260);
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(x + side * (h.half - 4) - (side > 0 ? 0 : 30), RIM_Y - 6, 30, 10);
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.ellipse(x, RIM_Y, h.half, 16, 0, Math.PI, Math.PI * 2); ctx.stroke();
    return;
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 3;
  const depth = 130;
  for (let k = 0; k <= 8; k++) {
    const u = k / 8;
    const top = x - h.half + u * h.half * 2;
    const bot = x - h.half * 0.55 + u * h.half * 1.1;
    ctx.beginPath(); ctx.moveTo(top, RIM_Y + 6); ctx.lineTo(bot, RIM_Y + depth); ctx.stroke();
  }
  for (let r = 1; r <= 3; r++) {
    const u = r / 3.4;
    const half = h.half * (1 - 0.45 * u);
    ctx.beginPath(); ctx.ellipse(x, RIM_Y + depth * u, half, 10 * (1 - u * 0.5), 0, 0, Math.PI); ctx.stroke();
  }
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 10;
  ctx.shadowColor = '#ef4444';
  ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.ellipse(x, RIM_Y, h.half, 16, 0, 0, Math.PI); ctx.stroke();
  ctx.shadowBlur = 0;
}

function draw(level, t, result) {
  const L = LEVELS[level];
  arena(t);
  const bs = balls(level, t);
  for (const b of bs) drawShadow(b);
  for (const h of L.hoops) drawHoop(h, t, true);
  for (const b of bs) drawBall(b);
  for (const h of L.hoops) drawHoop(h, t, false);
  if (L.hoops.length > 1) text('BOTH BALLS IN AT ONCE', W / 2, 520, 44, '#fb923c', 800);
  if (result === 'win') {
    ctx.globalCompositeOperation = 'lighter';
    for (const h of L.hoops) {
      const g = ctx.createRadialGradient(hoopX(h, t), RIM_Y + 40, 0, hoopX(h, t), RIM_Y + 40, 220);
      g.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
      g.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(hoopX(h, t) - 220, RIM_Y - 180, 440, 440);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}

defineChallenge({
  draw,
  check,
  hook: ['Pause when the ball', 'is inside the hoop'],
  hint: 'Pause when the ball is in the hoop',
});
