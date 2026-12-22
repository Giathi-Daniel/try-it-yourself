const TAU = Math.PI * 2;
const HORIZON = 760;

const ANIMALS = {
  elephant: {
    amp: 0.32, bob: 4,
    parts: [
      { leg: [-95, -125], len: 125, w: 44, phase: Math.PI, color: '#717a89' },
      { leg: [85, -125], len: 125, w: 44, phase: 0, color: '#717a89' },
      { line: [[-165, -205], [-188, -150], [-185, -120]], w: 8, color: '#8b95a5' },
      { ellipse: [0, -195, 175, 108], color: '#8b95a5' },
      { leg: [-60, -120], len: 120, w: 48, phase: 0, color: '#8b95a5' },
      { leg: [115, -120], len: 120, w: 48, phase: Math.PI, color: '#8b95a5' },
      { ellipse: [170, -225, 78, 72], color: '#8b95a5' },
      { line: [[220, -205], [250, -150], [255, -90], [240, -40]], w: 34, color: '#8b95a5' },
      { line: [[222, -178], [258, -160]], w: 10, color: '#f5f0e1' },
      { ellipse: [140, -220, 52, 66], color: '#6f7a8b' },
      { ellipse: [195, -245, 7, 7], color: '#1f2937' },
    ],
    keys: [[240, -40], [-185, -120], [170, -297], [0, -303], [-175, -195]],
  },
  lion: {
    amp: 0.42, bob: 5,
    parts: [
      { leg: [-90, -100], len: 100, w: 30, phase: Math.PI, color: '#b47a28' },
      { leg: [80, -100], len: 100, w: 30, phase: 0, color: '#b47a28' },
      { line: [[-140, -160], [-195, -120], [-212, -160]], w: 10, color: '#d49a3a' },
      { ellipse: [-214, -168, 16, 20], color: '#8a4b14' },
      { ellipse: [0, -150, 150, 62], color: '#d49a3a' },
      { leg: [-60, -100], len: 100, w: 32, phase: 0, color: '#d49a3a' },
      { leg: [110, -100], len: 100, w: 32, phase: Math.PI, color: '#d49a3a' },
      { star: [150, -190, 80, 62, 14], color: '#8a4b14' },
      { ellipse: [168, -182, 44, 42], color: '#e3b05a' },
      { ellipse: [200, -168, 21, 15], color: '#f3d9a4' },
      { poly: [[206, -184], [220, -184], [213, -174]], color: '#3b2412' },
      { ellipse: [182, -197, 6, 6], color: '#1f2937' },
    ],
    keys: [[-214, -168], [150, -270], [221, -168], [0, -212], [-150, -150]],
  },
  eagle: {
    amp: 0, bob: 6, flap: 0.6,
    parts: [
      { wing: [-10, -30], poly: [[0, 0], [-60, -150], [-150, -200], [-120, -110], [-60, -20]], phase: 0.5, color: '#3f2a14' },
      { poly: [[-95, -5], [-172, -28], [-176, 22], [-95, 15]], color: '#e7e5e4' },
      { ellipse: [0, 0, 110, 40], color: '#5b3a1e' },
      { line: [[20, 32], [30, 56]], w: 8, color: '#f59e0b' },
      { line: [[44, 32], [54, 56]], w: 8, color: '#f59e0b' },
      { ellipse: [104, -22, 37, 32], color: '#f5f5f4' },
      { poly: [[132, -32], [168, -18], [150, -4], [132, -10]], color: '#f59e0b' },
      { ellipse: [116, -30, 5, 5], color: '#1f2937' },
      { wing: [10, -30], poly: [[0, 0], [-40, -170], [-150, -232], [-130, -120], [-50, -15]], phase: 0, color: '#6b4423' },
    ],
    keys: [[168, -18], [-176, 0], [0, 0], [104, -54]],
  },
  zebra: {
    amp: 0.36, bob: 4, stripes: true,
    parts: [
      { leg: [-80, -105], len: 105, w: 22, phase: Math.PI, color: '#d6d3d1' },
      { leg: [70, -105], len: 105, w: 22, phase: 0, color: '#d6d3d1' },
      { line: [[-125, -160], [-150, -110]], w: 8, color: '#1c1917' },
      { ellipse: [0, -155, 130, 55], color: '#fafaf9', stripes: true },
      { leg: [-55, -105], len: 105, w: 24, phase: 0, color: '#fafaf9' },
      { leg: [95, -105], len: 105, w: 24, phase: Math.PI, color: '#fafaf9' },
      { poly: [[80, -190], [130, -290], [172, -278], [130, -160]], color: '#fafaf9', stripes: true },
      { ellipse: [188, -262, 56, 24, 0.5], color: '#fafaf9' },
      { line: [[86, -202], [136, -296]], w: 10, color: '#1c1917' },
      { ellipse: [178, -282, 5, 5], color: '#1f2937' },
    ],
    keys: [[226, -240], [-150, -110], [0, -210], [134, -298]],
  },
  giraffe: {
    amp: 0.3, bob: 3, patches: true,
    parts: [
      { leg: [-70, -185], len: 185, w: 18, phase: Math.PI, color: '#c99a3c' },
      { leg: [65, -185], len: 185, w: 18, phase: 0, color: '#c99a3c' },
      { line: [[-105, -230], [-125, -160]], w: 6, color: '#8a5a1e' },
      { ellipse: [0, -230, 110, 55], color: '#e8b84a', patches: true },
      { leg: [-45, -185], len: 185, w: 20, phase: 0, color: '#e8b84a' },
      { leg: [85, -185], len: 185, w: 20, phase: Math.PI, color: '#e8b84a' },
      { poly: [[60, -260], [130, -470], [165, -460], [105, -230]], color: '#e8b84a', patches: true },
      { ellipse: [178, -474, 46, 22, 0.25], color: '#e8b84a' },
      { line: [[150, -490], [150, -522]], w: 7, color: '#8a5a1e' },
      { line: [[166, -490], [168, -522]], w: 7, color: '#8a5a1e' },
      { ellipse: [176, -484, 5, 5], color: '#1f2937' },
    ],
    keys: [[218, -462], [-125, -160], [150, -522], [0, -285]],
  },
  cheetah: {
    amp: 0.7, bob: 6, spots: true,
    parts: [
      { leg: [-90, -80], len: 80, w: 16, phase: Math.PI, color: '#c48a2e' },
      { leg: [85, -80], len: 80, w: 16, phase: 0, color: '#c48a2e' },
      { line: [[-140, -115], [-210, -100], [-250, -130]], w: 10, color: '#e3a63f' },
      { ellipse: [0, -110, 150, 38], color: '#e3a63f', spots: true },
      { leg: [-65, -80], len: 80, w: 18, phase: 0, color: '#e3a63f' },
      { leg: [110, -80], len: 80, w: 18, phase: Math.PI, color: '#e3a63f' },
      { ellipse: [160, -125, 34, 28], color: '#e3a63f' },
      { ellipse: [146, -150, 8, 8], color: '#c48a2e' },
      { line: [[176, -122], [183, -102]], w: 4, color: '#1c1917' },
      { ellipse: [172, -132, 5, 5], color: '#1f2937' },
    ],
    keys: [[194, -125], [-250, -130], [0, -148], [-140, -115]],
  },
};

const LEVELS = [
  { tol: 50, actors: [{ animal: 'elephant', mode: 'side', at: [540, 1300], scale: 0.95, dir: 1, speed: 230, step: 0.9, passes: [3.5, 9.4] }] },
  { tol: 40, actors: [{ animal: 'lion', mode: 'approach', at: [520, 1270], scale: 1.05, dir: 1, speed: 160, rate: 0.55, step: 1.4, passes: [4.6, 9.9] }] },
  { tol: 75, actors: [{ animal: 'eagle', mode: 'approach', at: [520, 1030], scale: 1.05, dir: 1, speed: 220, rate: 0.6, step: 1.7, passes: [4.3, 9.6] }] },
  {
    tol: 15,
    twin: true,
    actors: [
      { animal: 'zebra', mode: 'side', at: [330, 1330], scale: 0.85, dir: -1, speed: 260, step: 1.1, passes: [3.0, 6.5, 9.0] },
      { animal: 'giraffe', mode: 'approach', at: [770, 1330], scale: 0.85, dir: 1, speed: 110, rate: 0.5, step: 0.9, passes: [3.0, 9.0] },
    ],
  },
  { tol: 22, actors: [{ animal: 'cheetah', mode: 'approach', at: [520, 1290], scale: 1.15, dir: 1, speed: 380, rate: 0.95, step: 2.6, passes: [4.0 + 0.5 / 60, 10.0 + 0.5 / 60] }] },
];

function poseAt(a, dt) {
  const g = a.step * dt;
  const A = ANIMALS[a.animal];
  if (a.mode === 'side') {
    return { x: a.at[0] + a.dir * a.speed * dt, y: a.at[1], s: a.scale, g };
  }
  const k = 1 - a.rate * dt;
  if (k < 0.22) return null;
  const sc = 1 / k;
  return {
    x: W / 2 + (a.at[0] - W / 2 + a.dir * a.speed * dt) * sc,
    y: HORIZON + (a.at[1] - HORIZON) * sc,
    s: a.scale * sc,
    g,
  };
}

function legAngle(A, part, g) {
  return A.amp * Math.sin(TAU * g + part.phase);
}

function wingAngle(A, part, g) {
  return A.flap * Math.sin(TAU * g + part.phase);
}

function rot([x, y], a) {
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
}

function keypoints(a, p) {
  const A = ANIMALS[a.animal];
  const pts = [...A.keys];
  for (const part of A.parts) {
    if (part.leg) {
      const [dx, dy] = rot([0, part.len], legAngle(A, part, p.g));
      pts.push([part.leg[0] + dx, part.leg[1] + dy]);
    }
    if (part.wing) {
      const [dx, dy] = rot(part.poly[2], wingAngle(A, part, p.g));
      pts.push([part.wing[0] + dx, part.wing[1] + dy]);
    }
  }
  return pts.map(([x, y]) => [p.x + x * p.s * a.dir, p.y + y * p.s]);
}

function matches(a, t, tol) {
  const target = keypoints(a, poseAt(a, 0));
  return a.passes.some((tA) => {
    const p = poseAt(a, t - tA);
    if (!p) return false;
    const pts = keypoints(a, p);
    return pts.every(([x, y], i) => Math.hypot(x - target[i][0], y - target[i][1]) < tol);
  });
}

function check(level, t) {
  const L = LEVELS[level];
  if (L.actors.every((a) => matches(a, t, L.tol))) return 'win';
  if (L.actors.every((a) => matches(a, t, L.tol * 2.5))) return 'close';
  return null;
}

function shapePath(part, A, g) {
  ctx.beginPath();
  if (part.ellipse) {
    const [x, y, rx, ry, r] = part.ellipse;
    ctx.ellipse(x, y, rx, ry, r || 0, 0, TAU);
  } else if (part.poly) {
    part.poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  } else if (part.star) {
    const [x, y, r1, r2, n] = part.star;
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? r2 : r1, an = (i * Math.PI) / n;
      const px = x + Math.cos(an) * r, py = y + Math.sin(an) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
}

function drawPart(part, A, g, sketch) {
  if (part.leg) {
    ctx.save();
    ctx.translate(...part.leg);
    ctx.rotate(legAngle(A, part, g));
    ctx.beginPath();
    ctx.roundRect(-part.w / 2, -6, part.w, part.len + 6, part.w / 2.4);
    finish(part, sketch);
    ctx.restore();
    return;
  }
  if (part.wing) {
    ctx.save();
    ctx.translate(...part.wing);
    ctx.rotate(wingAngle(A, part, g));
    ctx.beginPath();
    part.poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    finish(part, sketch);
    ctx.restore();
    return;
  }
  if (part.line) {
    ctx.beginPath();
    part.line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (sketch) {
      ctx.strokeStyle = 'rgba(60, 60, 66, 0.75)';
      ctx.lineWidth = part.w + 4;
      ctx.stroke();
      ctx.strokeStyle = '#f4ecd8';
      ctx.lineWidth = Math.max(1, part.w - 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(30, 20, 10, 0.8)';
      ctx.lineWidth = part.w + 5;
      ctx.stroke();
      ctx.strokeStyle = part.color;
      ctx.lineWidth = part.w;
      ctx.stroke();
    }
    return;
  }
  shapePath(part, A, g);
  finish(part, sketch);
  if (!sketch && (part.stripes || part.patches || part.spots)) decorate(part, A, g);
}

function finish(part, sketch) {
  if (sketch) {
    ctx.fillStyle = '#f4ecd8';
    ctx.fill();
    ctx.strokeStyle = 'rgba(60, 60, 66, 0.8)';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = part.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 20, 10, 0.8)';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
}

function decorate(part, A, g) {
  ctx.save();
  shapePath(part, A, g);
  ctx.clip();
  if (part.stripes) {
    ctx.fillStyle = '#1c1917';
    for (let x = -160; x < 220; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x, -320); ctx.lineTo(x + 14, -320); ctx.lineTo(x + 30, -80); ctx.lineTo(x + 16, -80);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = part.patches ? '#a0662a' : '#3b2412';
    for (let i = 0; i < 60; i++) {
      const x = -160 + ((i * 67) % 360), y = -500 + ((i * 131) % 440);
      ctx.beginPath();
      if (part.patches) ctx.roundRect(x, y, 26, 22, 6);
      else ctx.arc(x, y, 5, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawAnimal(a, p, sketch) {
  const A = ANIMALS[a.animal];
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.s * a.dir, p.s);
  if (!sketch) {
    ctx.fillStyle = 'rgba(80, 60, 40, 0.18)';
    ctx.beginPath(); ctx.ellipse(0, a.animal === 'eagle' ? 260 : 4, 190, 18, 0, 0, TAU); ctx.fill();
  }
  for (const part of A.parts) drawPart(part, A, p.g, sketch);
  ctx.restore();
}

const sketches = {};

function sketchLayer(level) {
  if (sketches[level]) return sketches[level];
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const real = ctx;
  ctx = c.getContext('2d');
  for (const a of LEVELS[level].actors) {
    const p = poseAt(a, 0);
    ctx.save();
    ctx.translate(-2, 1.5);
    drawAnimal(a, p, true);
    ctx.restore();
    ctx.globalAlpha = 0.55;
    ctx.save();
    ctx.translate(1.5, -1);
    drawAnimal(a, p, true);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  ctx = real;
  sketches[level] = c;
  return c;
}

function paper(t) {
  ctx.fillStyle = '#f4ecd8';
  ctx.fillRect(0, 470, W, 1450);
  const g = ctx.createRadialGradient(W / 2, 1100, 300, W / 2, 1100, 1100);
  g.addColorStop(0, 'rgba(0, 0, 0, 0)');
  g.addColorStop(1, 'rgba(90, 70, 40, 0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 470, W, 1450);
  ctx.strokeStyle = 'rgba(70, 70, 80, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(30, HORIZON); ctx.lineTo(W - 30, HORIZON + 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(70, 90, 70, 0.3)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    const y = HORIZON + 40 + ((i * 97) % 760), x = (i * 211) % W;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y - 14); ctx.moveTo(x + 10, y); ctx.lineTo(x + 12, y - 18); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(70, 70, 80, 0.25)';
  ctx.beginPath(); ctx.arc(860, 640, 46, 0, TAU); ctx.fill();
}

function draw(level, t, result) {
  const L = LEVELS[level];
  paper(t);
  ctx.drawImage(sketchLayer(level), 0, 0);
  const shown = [];
  for (const a of L.actors) {
    for (const tA of a.passes) {
      const p = poseAt(a, t - tA);
      if (p && p.x > -500 && p.x < W + 500) shown.push([a, p]);
    }
  }
  shown.sort((u, v) => u[1].s - v[1].s);
  for (const [a, p] of shown) drawAnimal(a, p, false);
  if (L.twin) text('BOTH ANIMALS AT ONCE', W / 2, 520, 44, '#fb923c', 800);
}

defineChallenge({
  draw,
  check,
  hook: ['Pause when the animal', 'fits the sketch'],
  hint: 'Pause when the animal fits the sketch',
});
