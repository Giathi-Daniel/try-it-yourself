const CX = W / 2, CY = 1020;

const LEVELS = [
  { turns: [1, -1, 2], period: 4, gap: 0.42, first: 2.0, colors: ['#4ade80', '#22d3ee', '#a78bfa'] },
  { turns: [2, -3, 1], period: 4, gap: 0.3, first: 2.2, colors: ['#38bdf8', '#f472b6', '#facc15'] },
  { turns: [2, -3, 4, -1], period: 4.5, gap: 0.28, first: 2.1, colors: ['#facc15', '#fb923c', '#f472b6', '#a78bfa'] },
  { turns: [3, -4, 2, -5, 1], period: 5, gap: 0.2, first: 2.4, colors: ['#fb923c', '#f43f5e', '#e879f9', '#818cf8', '#22d3ee'] },
  { turns: [5, -6, 4, -7, 3], period: 6, gap: 0.2, first: 2.0 + 0.5 / 60, colors: ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8'] },
];

const BEAM = 9;
const radius = (i, n) => 140 + i * (n > 4 ? 62 : n > 3 ? 72 : 95);

function ringAngles(level, t) {
  const L = LEVELS[level];
  const w = (Math.PI * 2) / L.period;
  return L.turns.map((k) => k * w * (t - L.first));
}

function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function passes(level, t, slack = 1) {
  const L = LEVELS[level];
  const angles = ringAngles(level, t);
  return angles.map((a, i) => Math.abs(wrap(a)) * slack < L.gap - BEAM / radius(i, angles.length));
}

function check(level, t) {
  if (passes(level, t).every(Boolean)) return 'win';
  if (passes(level, t, 0.5).every(Boolean)) return 'close';
  return null;
}

function draw(level, t, result) {
  const L = LEVELS[level];
  const angles = ringAngles(level, t);
  const ok = passes(level, t);
  const n = angles.length;
  const outer = radius(n - 1, n);
  const starY = CY - outer - 95;
  let reach = CY - outer - 60;
  for (let i = 0; i < n; i++) {
    if (!ok[i]) { reach = CY - radius(i, n) + 14; break; }
  }
  if (result === 'win') reach = starY;

  ctx.globalCompositeOperation = 'lighter';
  const beam = ctx.createLinearGradient(0, CY, 0, reach);
  beam.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  beam.addColorStop(1, result === 'win' ? 'rgba(250, 204, 21, 0.95)' : 'rgba(167, 139, 250, 0.8)');
  ctx.fillStyle = beam;
  ctx.fillRect(CX - BEAM, reach, BEAM * 2, CY - reach);
  ctx.globalAlpha = 0.25;
  ctx.fillRect(CX - BEAM * 3, reach, BEAM * 6, CY - reach);
  ctx.globalAlpha = 1;
  const hit = ctx.createRadialGradient(CX, reach, 0, CX, reach, 46);
  hit.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
  hit.addColorStop(1, 'rgba(167, 139, 250, 0)');
  ctx.fillStyle = hit;
  ctx.fillRect(CX - 46, reach - 46, 92, 92);
  ctx.globalCompositeOperation = 'source-over';

  for (let i = 0; i < n; i++) {
    const r = radius(i, n);
    const a = angles[i] - Math.PI / 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = L.colors[i];
    ctx.shadowColor = L.colors[i];
    ctx.shadowBlur = 24;
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.arc(CX, CY, r, a + L.gap, a + Math.PI * 2 - L.gap);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(CX, CY, r - 6, a + L.gap + 0.03, a + Math.PI * 2 - L.gap - 0.03);
    ctx.stroke();
  }

  const core = ctx.createRadialGradient(CX, CY, 0, CX, CY, 70);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.4, '#c4b5fd');
  core.addColorStop(1, 'rgba(124, 58, 237, 0)');
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(CX, CY, 70, 0, Math.PI * 2); ctx.fill();

  const pulse = result === 'win' ? 1.5 : 1 + 0.08 * Math.sin(t * 6);
  ctx.save();
  ctx.translate(CX, starY);
  ctx.scale(pulse, pulse);
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 22 : 52, ang = -Math.PI / 2 + (k * Math.PI) / 5;
    ctx[k ? 'lineTo' : 'moveTo'](Math.cos(ang) * r, Math.sin(ang) * r);
  }
  ctx.closePath();
  ctx.fillStyle = result === 'win' ? '#facc15' : 'rgba(250, 204, 21, 0.35)';
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = result === 'win' ? 60 : 16;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#fde68a';
  ctx.stroke();
  ctx.restore();
}

defineChallenge({
  draw,
  check,
  hook: ['Pause when the beam', 'hits the star ★'],
  hint: 'Pause when the beam hits the star',
});
