const $ = (q) => document.querySelector(q);
const game = $('#game');
const phone = $('#phone');
const home = $('#home');
const display = $('#display');
const canvas = $('#c');
const ctx = canvas.getContext('2d');
const mapc = $('#mapc');
const eq = $('#eq');
const finger = $('#finger');
const apps = Object.fromEntries([...phone.querySelectorAll('[data-app]')].map((el) => [el.dataset.app, el]));

const END = 61;
const CHEATS = { '5550199': 'SPAWN SUPERCAR', '5550123': 'NIGHT TO DAY' };

let stack = [];
let number = '';
let now = 0;
let scene;

function togglePhone(open) {
  phone.classList.toggle('up', open);
  game.classList.toggle('phone-open', open);
  if (!open) {
    while (stack.length) back();
  }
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
  $('#toastText').textContent = cheat;
  $('#toast').classList.add('show');
  scene.toastAt = now;
  phone.classList.remove('shake');
  void phone.offsetWidth;
  phone.classList.add('shake');
  if (cheat === 'SPAWN SUPERCAR') scene.supercar = now;
  if (cheat === 'NIGHT TO DAY') scene.day = now;
}

function bubble(side, text) {
  const el = document.createElement('div');
  el.className = `msg ${side}`;
  el.textContent = text;
  $('#thread').append(el);
}

function showBanner(on) {
  $('#banner').classList.toggle('show', on);
}

function startCall(who) {
  $('#callWho').textContent = who;
  $('#callState').textContent = 'calling…';
  $('#said').textContent = '';
  apps.call.classList.remove('connected');
  scene.callAt = null;
  openApp('call');
}

function connect() {
  apps.call.classList.add('connected');
  scene.callAt = now;
}

function payment() {
  scene.payAt = now;
  const li = document.createElement('li');
  li.innerHTML = '<span>Boss · Job</span><b class="pos">+$2,000</b>';
  $('#tx').prepend(li);
}

const SCRIPT = [];
let at = 0;
const wait = (s) => (at += s);
const act = (fn) => SCRIPT.push({ t: at, fn });
const tap = (sel, fn, move = 0.5) => {
  act(() => moveFinger(sel, move));
  wait(move);
  act(() => { press(sel); fn(); });
};

wait(2.2);
act(() => togglePhone(true));
wait(1.4);
act(() => showBanner(true));
wait(1.4);
tap('#banner', () => { showBanner(false); openApp('messages'); });
wait(0.6);
act(() => $('#typing').classList.add('on'));
wait(1.3);
act(() => { $('#typing').classList.remove('on'); bubble('in', 'The package is at the docks.'); });
wait(1.1);
act(() => bubble('in', 'Bring something fast. Come alone.'));
wait(1.0);
tap('#reply', () => bubble('out', 'On my way'));
wait(1.2);
tap('#homebar', back);
wait(0.7);
tap('[data-open="map"]', () => { openApp('map'); scene.mapAt = now; });
wait(4.6);
tap('#homebar', back);
wait(0.7);
tap('[data-open="contacts"]', () => openApp('contacts'));
wait(0.6);
tap('[data-call="Mechanic"]', () => startCall('Mechanic'));
wait(2.2);
act(connect);
wait(0.5);
act(() => { $('#said').textContent = '“Your car is fixed. Dropping it off now.”'; scene.deliver = now; });
wait(3.8);
tap('#hangup', back);
wait(0.6);
tap('#homebar', back);
wait(0.7);
tap('[data-open="bank"]', () => openApp('bank'));
wait(0.6);
act(payment);
wait(3.4);
tap('#homebar', back);
wait(0.7);
tap('[data-open="radio"]', () => { openApp('radio'); scene.radioAt = now; });
wait(4.2);
tap('#homebar', back);
wait(0.7);
tap('[data-open="dialer"]', () => openApp('dialer'));
wait(0.4);
for (const d of '5550199') { tap(`[data-key="${d}"]`, () => dial(d), 0.28); wait(0.08); }
wait(3.6);
act(() => $('#toast').classList.remove('show'));
wait(0.4);
for (const d of '5550123') { tap(`[data-key="${d}"]`, () => dial(d), 0.28); wait(0.08); }
wait(3.4);
act(() => $('#toast').classList.remove('show'));
tap('#homebar', back);
wait(0.6);
tap('#homebar', back);
wait(0.4);
act(() => { finger.classList.remove('on'); scene.leave = now; });

const fingerPos = { x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, t0: 0, dur: 1 };

function centerOf(sel) {
  const r = $(sel).getBoundingClientRect();
  const g = game.getBoundingClientRect();
  return { x: r.left + r.width / 2 - g.left, y: r.top + r.height / 2 - g.top };
}

function moveFinger(sel, dur) {
  const c = centerOf(sel);
  if (!finger.classList.contains('on')) {
    fingerPos.x = c.x + 60;
    fingerPos.y = c.y + 90;
    finger.classList.add('on');
  }
  Object.assign(fingerPos, { fx: fingerPos.x, fy: fingerPos.y, tx: c.x, ty: c.y, t0: now, dur });
}

function press(sel) {
  finger.classList.remove('press');
  void finger.offsetWidth;
  finger.classList.add('press');
  const el = $(sel);
  if (el.matches('[data-key], [data-call]')) {
    el.classList.add('hit');
    scene.hits.push({ el, t: now });
  }
}

function reset() {
  stack = [];
  number = '';
  display.textContent = '';
  $('#thread').innerHTML = '';
  $('#tx').querySelectorAll('.pos').forEach((b) => b.parentElement.remove());
  phone.querySelectorAll('.open').forEach((a) => a.classList.remove('open'));
  home.classList.remove('behind');
  togglePhone(false);
  showBanner(false);
  $('#toast').classList.remove('show');
  finger.classList.remove('on');
  scene = { hits: [], supercar: null, day: null, deliver: null, leave: null, mapAt: 0, radioAt: 0, payAt: null, callAt: null, toastAt: null, step: 0 };
}

const lerp = (a, b, u) => a + (b - a) * u;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (u) => 1 - Math.pow(1 - clamp01(u), 3);

function carShape(x, y, a, body, scale = 1, lights = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-23, -11, 50, 26);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.roundRect(-24, -12, 48, 24, 6); ctx.fill();
  ctx.fillStyle = '#0c1220';
  ctx.fillRect(4, -9, 9, 18);
  ctx.fillRect(-16, -9, 6, 18);
  if (lights) {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(24, 0, 140, 0);
    g.addColorStop(0, 'rgba(255, 236, 170, 0.4)');
    g.addColorStop(1, 'rgba(255, 236, 170, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(24, -9); ctx.lineTo(140, -40); ctx.lineTo(140, 40); ctx.lineTo(24, 9); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

function supercar(x, y, a, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-25, -12, 56, 28);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(-27, -12); ctx.lineTo(18, -13); ctx.quadraticCurveTo(30, -10, 31, 0); ctx.quadraticCurveTo(30, 10, 18, 13); ctx.lineTo(-27, 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0c1220';
  ctx.beginPath(); ctx.moveTo(-4, -9); ctx.lineTo(10, -8); ctx.lineTo(10, 8); ctx.lineTo(-4, 9); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.fillRect(-27, -11, 4, 22);
  ctx.restore();
}

function drawScene(t) {
  const W = canvas.width, H = canvas.height, dpr = W / canvas.clientWidth;
  const z = H / 420;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0c0d11';
  ctx.fillRect(0, 0, W, H);
  ctx.setTransform(z, 0, 0, z, 0, H / 2);
  const span = W / z;
  ctx.fillStyle = '#1b1d23';
  ctx.fillRect(0, -64, span, 128);
  for (let i = 0; i * 240 < span; i++) {
    const tx = i * 240;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#2a2d36';
      ctx.fillRect(tx, side > 0 ? 64 : -84, 240, 20);
      if (i % 4 === 2) {
        ctx.fillStyle = '#1b1d23';
        ctx.fillRect(tx + 60, side > 0 ? 84 : -300, 120, 216);
        continue;
      }
      const y0 = side > 0 ? 84 : -300;
      ctx.fillStyle = '#2a2d36';
      ctx.fillRect(tx, y0, 240, 216);
      ctx.fillStyle = ['#15171d', '#191b22', '#1d1a24'][(i + side + 3) % 3];
      ctx.fillRect(tx + 10, y0 + (side > 0 ? 10 : 0), 220, 206);
      ctx.strokeStyle = ['#ff4fd8', '#36d1ff', '#ffd23f', '#8b5cf6'][(i * 3 + side + 4) % 4];
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 2;
      ctx.strokeRect(tx + 16, y0 + (side > 0 ? 16 : 6), 208, 194);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#f2d15c';
    ctx.fillRect(tx, -4, 240, 2.5);
    ctx.fillRect(tx, 1.5, 240, 2.5);
  }
  const night = 1 - (scene.day === null ? 0 : clamp01((t - scene.day - 0.2) / 1.2));
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i * 240 < span; i++) {
    if (i % 4 === 2) continue;
    for (const side of [-1, 1]) {
      const cx = i * 240 + 120, cy = side * 74;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 90);
      g.addColorStop(0, `rgba(255, 196, 120, ${0.22 * night})`);
      g.addColorStop(1, 'rgba(255, 196, 120, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 90, cy - 90, 180, 180);
    }
  }
  ctx.globalCompositeOperation = 'source-over';

  const leave = scene.leave === null ? 0 : t - scene.leave;
  const px = 150 + (leave > 0 ? 260 * leave * leave : 0);
  carShape(px, 30, 0, '#ff7a1a', 1, true);
  if (scene.deliver !== null) {
    const u = ease((t - scene.deliver) / 2.6);
    carShape(lerp(-80, 60, u), 30, 0, '#3b82f6', 1, u < 1);
  }
  if (scene.supercar !== null) {
    const a = t - scene.supercar;
    const sx = 320 + (leave > 0 ? 340 * leave * leave : 0);
    const drop = a < 0.35 ? 1.8 - 0.8 * (a / 0.35) : 1;
    ctx.globalCompositeOperation = 'lighter';
    if (a < 1.2) {
      const r = 30 + a * 260;
      ctx.strokeStyle = `rgba(250, 204, 21, ${1 - a / 1.2})`;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(320, -30, r, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 24; k++) {
        const ang = k * 0.2618 + 0.3, d = 30 + a * 320 * (0.6 + (k % 3) * 0.2);
        ctx.fillStyle = `rgba(255, 220, 120, ${1 - a / 1.2})`;
        ctx.fillRect(320 + Math.cos(ang) * d - 2, -30 + Math.sin(ang) * d - 2, 4, 4);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    supercar(sx, -30, 0, drop);
  }
  if (night < 1) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = `rgba(190, 175, 150, ${0.42 * (1 - night)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (scene.supercar !== null && t - scene.supercar < 0.12) {
    ctx.fillStyle = `rgba(255, 245, 200, ${0.7 * (1 - (t - scene.supercar) / 0.12)})`;
    ctx.fillRect(0, 0, W, H);
  }
  const fade = Math.max(clamp01(1 - t / 0.4), clamp01((t - (END - 0.8)) / 0.8));
  if (fade > 0) {
    ctx.fillStyle = `rgba(12, 13, 17, ${fade})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawMap(t) {
  const r = mapc.getBoundingClientRect();
  if (!r.width) return;
  const dpr = window.devicePixelRatio || 1;
  mapc.width = r.width * dpr;
  mapc.height = r.height * dpr;
  const m = mapc.getContext('2d');
  m.scale(dpr, dpr);
  m.fillStyle = '#1a1d26';
  m.fillRect(0, 0, r.width, r.height);
  m.fillStyle = '#0d2744';
  m.beginPath(); m.moveTo(r.width * 0.62, 0); m.bezierCurveTo(r.width * 0.5, r.height * 0.4, r.width * 0.8, r.height * 0.6, r.width * 0.66, r.height); m.lineTo(r.width, r.height); m.lineTo(r.width, 0); m.fill();
  m.strokeStyle = '#3a4050';
  m.lineWidth = 6;
  for (let x = 14; x < r.width; x += 36) { m.beginPath(); m.moveTo(x, 0); m.lineTo(x, r.height); m.stroke(); }
  for (let y = 18; y < r.height; y += 40) { m.beginPath(); m.moveTo(0, y); m.lineTo(r.width, y); m.stroke(); }
  const pts = [[14, r.height - 22], [14, 18 + 40 * 5], [86, 18 + 40 * 5], [86, 98], [158, 98], [158, 58]];
  const u = clamp01((t - scene.mapAt) / 1.2);
  m.strokeStyle = '#d946ef';
  m.lineWidth = 4;
  m.lineCap = 'round';
  m.setLineDash([10, 6]);
  m.lineDashOffset = -t * 30;
  m.beginPath();
  let total = 0;
  const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const all = lens.reduce((a, b) => a + b, 0) * u;
  m.moveTo(...pts[0]);
  for (let i = 1; i < pts.length && total < all; i++) {
    const take = Math.min(lens[i - 1], all - total) / lens[i - 1];
    m.lineTo(lerp(pts[i - 1][0], pts[i][0], take), lerp(pts[i - 1][1], pts[i][1], take));
    total += lens[i - 1];
  }
  m.stroke();
  m.setLineDash([]);
  m.fillStyle = '#fff';
  m.beginPath(); m.moveTo(14, r.height - 32); m.lineTo(21, r.height - 16); m.lineTo(7, r.height - 16); m.fill();
  if (u >= 1) {
    const b = Math.abs(Math.sin(t * 4)) * 4;
    m.fillStyle = '#facc15';
    m.beginPath(); m.arc(158, 50 - b, 7, 0, Math.PI * 2); m.fill();
    m.beginPath(); m.moveTo(152, 53 - b); m.lineTo(158, 62 - b); m.lineTo(164, 53 - b); m.fill();
  }
}

function drawEq(t) {
  const r = eq.getBoundingClientRect();
  if (!r.width) return;
  const dpr = window.devicePixelRatio || 1;
  eq.width = r.width * dpr;
  eq.height = r.height * dpr;
  const e = eq.getContext('2d');
  e.scale(dpr, dpr);
  const n = 16, w = r.width / n;
  for (let i = 0; i < n; i++) {
    const h = r.height * (0.2 + 0.75 * Math.abs(Math.sin(t * (3 + (i % 5)) + i * 1.7) * Math.cos(t * 1.3 + i)));
    const g = e.createLinearGradient(0, r.height, 0, 0);
    g.addColorStop(0, '#db2777');
    g.addColorStop(1, '#f9a8d4');
    e.fillStyle = g;
    e.fillRect(i * w + 2, r.height - h, w - 4, h);
  }
}

function frame(t, scripted = true) {
  while (scripted && scene.step < SCRIPT.length && SCRIPT[scene.step].t <= t) SCRIPT[scene.step++].fn();
  const u = ease((t - fingerPos.t0) / fingerPos.dur);
  fingerPos.x = lerp(fingerPos.fx, fingerPos.tx, u);
  fingerPos.y = lerp(fingerPos.fy, fingerPos.ty, u);
  finger.style.transform = `translate(${fingerPos.x}px, ${fingerPos.y}px)`;
  scene.hits = scene.hits.filter((h) => (t - h.t < 0.25) || (h.el.classList.remove('hit'), false));
  if (scene.callAt !== null) {
    const s = Math.floor(t - scene.callAt);
    $('#callState').textContent = `00:0${Math.min(9, s)}`;
  }
  if (scene.payAt !== null) {
    const v = Math.round(12450 + 2000 * ease((t - scene.payAt) / 1.4));
    $('#balance').textContent = '$' + v.toLocaleString('en-US');
  }
  $('#clock').textContent = scene.day !== null && t - scene.day > 0.6 ? '12:00' : '21:47';
  drawScene(t);
  drawMap(t);
  drawEq(t);
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
}
window.addEventListener('resize', resize);
resize();
reset();

let auto = true;
let t0 = null;
let last = -1;
function loop(ms) {
  if (t0 === null) t0 = ms;
  now = (ms - t0) / 1000;
  if (auto) {
    const t = now % END;
    if (t < last) reset();
    last = t;
    now = t;
    frame(t);
  } else {
    frame(now, false);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function takeOver(e) {
  if (!e.isTrusted || !auto) return;
  auto = false;
  reset();
  scene.leave = null;
  t0 = null;
}
game.addEventListener('pointerdown', takeOver, true);
document.addEventListener('keydown', (e) => {
  takeOver(e);
  if (e.key === 'ArrowUp') togglePhone(!phone.classList.contains('up'));
  if (e.key === 'Escape' || e.key === 'Backspace') back();
});
phone.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => openApp(b.dataset.open)));
phone.querySelectorAll('[data-key]').forEach((b) => b.addEventListener('click', () => dial(b.dataset.key)));
phone.querySelectorAll('[data-call]').forEach((b) => b.addEventListener('click', () => { startCall(b.dataset.call); setTimeout(connect, 1500); }));
$('#homebar').addEventListener('click', back);
$('#hangup').addEventListener('click', back);
$('#banner').addEventListener('click', () => { showBanner(false); openApp('messages'); });
$('#reply').addEventListener('click', () => bubble('out', 'On my way'));
canvas.addEventListener('click', () => togglePhone(!phone.classList.contains('up')));
