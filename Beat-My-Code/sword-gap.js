const TAU = Math.PI * 2;
const STONE_Y = 1040;

const LEVELS = [
  { tol: 0.15, swords: [{ type: 'broad', pivot: [540, 600], arm: 240, swing: 1.0, period: 4.4, first: 2.0 }] },
  { tol: 0.16, swords: [{ type: 'curved', pivot: [540, 900], spin: 2.4, slot: 0.5, first: 2.2 }] },
  { tol: 0.13, swords: [{ type: 'great', pivot: [540, 900], spin: 1.8, slide: 170, slot: -0.6, first: 1.9 }] },
  {
    tol: 0.09,
    twin: true,
    swords: [
      { type: 'broad', pivot: [330, 660], arm: 200, swing: 0.9, period: 3.0, first: 1.6, scale: 0.78 },
      { type: 'curved', pivot: [750, 660], arm: 200, swing: 0.9, period: 2.0, first: 1.6, scale: 0.78 },
    ],
  },
  { tol: 0.09, swords: [{ type: 'crystal', pivot: [540, 800], spin: 0.8, orbit: [260, 140], orbitPeriod: 4.0, slot: 0.3, first: 2.0 + 0.5 / 60 }] },
];

function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function pose(s, t) {
  const d = t - s.first;
  if (s.swing) {
    const a = s.swing * Math.sin((TAU * d) / s.period);
    return { x: s.pivot[0] - Math.sin(a) * s.arm, y: s.pivot[1] + Math.cos(a) * s.arm, angle: a };
  }
  const angle = s.slot + (TAU * d) / s.spin;
  let x = s.pivot[0], y = s.pivot[1];
  if (s.slide) x += s.slide * Math.sin((TAU * d) / (s.spin * 3));
  if (s.orbit) {
    const o = (TAU * d) / s.orbitPeriod;
    x += s.orbit[0] * Math.sin(o);
    y += s.orbit[1] * (1 - Math.cos(o));
  }
  return { x, y, angle };
}

function slotPose(s) {
  if (s.swing) return { x: s.pivot[0], y: s.pivot[1] + s.arm, angle: 0 };
  return { x: s.pivot[0], y: s.pivot[1], angle: s.slot };
}

function fits(s, t, tol) {
  const p = pose(s, t), q = slotPose(s);
  return Math.abs(wrap(p.angle - q.angle)) < tol && Math.hypot(p.x - q.x, p.y - q.y) < 60;
}

function check(level, t) {
  const L = LEVELS[level];
  if (L.swords.every((s) => fits(s, t, L.tol))) return 'win';
  if (L.swords.every((s) => fits(s, t, L.tol * 2.2))) return 'close';
  return null;
}

function bladePath(type) {
  ctx.beginPath();
  if (type === 'curved') {
    ctx.moveTo(-13, 40);
    ctx.quadraticCurveTo(-30, 220, -4, 420);
    ctx.quadraticCurveTo(8, 300, 15, 40);
  } else if (type === 'great') {
    ctx.moveTo(-36, 40); ctx.lineTo(-36, 360); ctx.lineTo(0, 440); ctx.lineTo(36, 360); ctx.lineTo(36, 40);
  } else if (type === 'crystal') {
    ctx.moveTo(-22, 40); ctx.lineTo(-30, 180); ctx.lineTo(-14, 300); ctx.lineTo(0, 400); ctx.lineTo(14, 300); ctx.lineTo(30, 180); ctx.lineTo(22, 40);
  } else {
    ctx.moveTo(-23, 40); ctx.lineTo(-23, 340); ctx.lineTo(0, 400); ctx.lineTo(23, 340); ctx.lineTo(23, 40);
  }
  ctx.closePath();
}

const STYLE = {
  broad: { blade: ['#f1f5f9', '#94a3b8'], guard: '#d4a017', grip: '#5b3a1e', gem: '#ef4444', guardW: 150 },
  curved: { blade: ['#ffffff', '#a5b4c8'], guard: '#1f2937', grip: '#312e81', gem: '#a78bfa', guardW: 70 },
  great: { blade: ['#e2e8f0', '#64748b'], guard: '#7c2d12', grip: '#3f2a14', gem: '#22d3ee', guardW: 190 },
  crystal: { blade: ['#cffafe', '#22d3ee'], guard: '#6d28d9', grip: '#1e1b4b', gem: '#f472b6', guardW: 130 },
};

function sword(type, x, y, angle, scale = 1) {
  const st = STYLE[type];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.translate(0, -200);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  bladePath(type);
  const g = ctx.createLinearGradient(-30, 0, 30, 0);
  g.addColorStop(0, st.blade[1]);
  g.addColorStop(0.5, st.blade[0]);
  g.addColorStop(1, st.blade[1]);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)';
  ctx.lineWidth = 3;
  ctx.stroke();
  if (type !== 'curved') {
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(0, type === 'great' ? 330 : 310); ctx.stroke();
  }
  ctx.fillStyle = st.guard;
  if (type === 'curved') {
    ctx.beginPath(); ctx.ellipse(0, 34, 38, 12, 0, 0, TAU); ctx.fill();
  } else {
    ctx.beginPath(); ctx.roundRect(-st.guardW / 2, 22, st.guardW, 20, 8); ctx.fill();
  }
  ctx.fillStyle = st.grip;
  ctx.fillRect(-12, -80, 24, 104);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 3;
  for (let k = -70; k < 20; k += 16) { ctx.beginPath(); ctx.moveTo(-12, k); ctx.lineTo(12, k + 10); ctx.stroke(); }
  ctx.fillStyle = st.guard;
  ctx.beginPath(); ctx.arc(0, -90, 18, 0, TAU); ctx.fill();
  ctx.fillStyle = st.gem;
  ctx.beginPath(); ctx.arc(0, 32, 8, 0, TAU); ctx.fill();
  ctx.restore();
}

function slot(type, x, y, angle, scale = 1, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.translate(0, -200);
  bladePath(type);
  ctx.fillStyle = 'rgba(2, 4, 10, 0.85)';
  ctx.fill();
  ctx.fillRect(-STYLE[type].guardW / 2, 22, STYLE[type].guardW, 20);
  ctx.fillRect(-12, -80, 24, 104);
  ctx.beginPath(); ctx.arc(0, -90, 18, 0, TAU); ctx.fill();
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = -t * 40;
  ctx.strokeStyle = '#67e8f9';
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 4;
  bladePath(type);
  ctx.stroke();
  ctx.strokeRect(-STYLE[type].guardW / 2, 22, STYLE[type].guardW, 20);
  ctx.strokeRect(-12, -80, 24, 102);
  ctx.beginPath(); ctx.arc(0, -90, 18, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function stage(t) {
  const g = ctx.createLinearGradient(0, 520, 0, 1500);
  g.addColorStop(0, 'rgba(40, 44, 66, 0)');
  g.addColorStop(1, 'rgba(40, 44, 66, 0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 520, W, 980);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 2;
  for (let y = 560; y < 1480; y += 70) {
    const off = (y / 70) % 2 ? 0 : 60;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    for (let x = off; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 70); ctx.stroke(); }
  }
}

function draw(level, t, result) {
  const L = LEVELS[level];
  stage(t);
  ctx.save();
  ctx.translate(W / 2, 1010);
  ctx.scale(1.2, 1.2);
  ctx.translate(-W / 2, -860);
  for (const s of L.swords) {
    const q = slotPose(s);
    slot(s.type, q.x, q.y, q.angle, s.scale, t);
  }
  for (const s of L.swords) {
    if (s.swing) {
      const p = pose(s, t);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 6;
      ctx.setLineDash([16, 8]);
      const hx = p.x + Math.sin(p.angle) * 200 * (s.scale || 1);
      const hy = p.y - Math.cos(p.angle) * 200 * (s.scale || 1);
      ctx.beginPath(); ctx.moveTo(s.pivot[0], s.pivot[1] - 120); ctx.lineTo(hx, hy - 18); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#64748b';
      ctx.beginPath(); ctx.arc(s.pivot[0], s.pivot[1] - 120, 14, 0, TAU); ctx.fill();
    }
  }
  for (const s of L.swords) {
    const p = pose(s, t);
    sword(s.type, p.x, p.y, p.angle, s.scale);
  }
  ctx.restore();
  if (L.twin) text('BOTH SWORDS AT ONCE', W / 2, 500, 44, '#fb923c', 800);
  if (result === 'win') {
    ctx.fillStyle = 'rgba(103, 232, 249, 0.12)';
    ctx.fillRect(0, 0, W, H);
  }
}

defineChallenge({
  draw,
  check,
  hook: ['Pause when the sword', 'fits its outline'],
  hint: 'Pause when the sword fits the outline',
});
