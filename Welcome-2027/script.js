const stage = document.getElementById('stage');
const root = document.documentElement;

let seed = 2027;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (list) => list[Math.floor(rand() * list.length)];

const SCENES = [
  [0, 'warp'], [6, 'year'], [10.4, 'shake'], [12.2, 'knock'], [13.2, 'three'],
  [15.2, 'two'], [17.2, 'one'], [19.2, 'flash'], [19.5, 'reveal'], [21, 'show'],
  [32, 'ring'], [47, 'finale'], [60, 'fade'],
];
const LOOP = 61;
const PALETTES = [['#fde047', '#facc15', '#fff'], ['#f472b6', '#e879f9', '#fff'], ['#22d3ee', '#67e8f9', '#a5f3fc'], ['#4ade80', '#a3e635', '#fff'], ['#fb923c', '#f87171', '#fde68a']];

function add(parent, tag, cls, vars, text = '') {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  el.textContent = text;
  parent.append(el);
  return el;
}

const warp = document.getElementById('warp');
for (let i = 0; i < 160; i++) {
  add(warp, 'i', 'star', { '--a': `${rand() * 360}deg`, '--t': `${0.9 + rand() * 1.4}s`, '--d': `${-rand() * 2}s`, '--c': pick(['#fff', '#c4b5fd', '#f0abfc', '#a5f3fc']) });
}

[...'GOODBYE 2026'].forEach((ch, i) => add(document.getElementById('goodbye'), 'span', '', { '--i': i }, ch === ' ' ? '\u00a0' : ch));

const clock = document.getElementById('clock');
for (let i = 0; i < 60; i++) add(clock, 'i', 'tick', { '--r': `${i * 6}deg` });

const implode = document.getElementById('implode');
for (let i = 0; i < 40; i++) {
  const a = rand() * Math.PI * 2, r = 220 + rand() * 160;
  add(implode, 'i', '', { '--dx': `${Math.cos(a) * r}px`, '--dy': `${Math.sin(a) * r}px`, '--d': `${-rand()}s` });
}

function firework(parent, x, y, t, d, size) {
  const colors = pick(PALETTES);
  const fw = add(parent, 'div', 'firework', { '--x': `${x}%`, '--y': `${y}%` });
  add(fw, 'i', 'rocket', { '--t': `${t}s`, '--h': `${260 + rand() * 120}px`, '--c': colors[0] }).style.animationDelay = `${d}s`;
  add(fw, 'i', 'bloom', { '--c': colors[0], '--t': `${t}s`, '--d': `${d + t * 0.25}s` });
  const n = 44;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.2;
    const r = size * (0.75 + rand() * 0.25);
    add(fw, 'i', 'spark', {
      '--dx': `${Math.cos(a) * r}px`,
      '--dy': `${Math.sin(a) * r}px`,
      '--c': pick(colors),
      '--t': `${t}s`,
      '--d': `${d + t * 0.25}s`,
    });
  }
}

const works = document.getElementById('fireworks');
for (let i = 0; i < 14; i++) {
  firework(works, 5 + ((i * 37) % 90) + rand() * 6, 8 + rand() * 30, 2.2 + rand() * 1.2, rand() * 2.4, 200 + rand() * 110);
}

const finale = document.getElementById('finaleWorks');
for (let i = 0; i < 12; i++) firework(finale, 4 + i * 8.4 + rand() * 4, 10 + rand() * 34, 1.5 + rand() * 0.7, rand() * 1.2, 220 + rand() * 120);

const confetti = document.getElementById('confetti');
for (let i = 0; i < 80; i++) {
  add(confetti, 'i', 'conf', { '--x': `${rand() * 100}%`, '--t': `${3 + rand() * 3}s`, '--d': `${-rand() * 6 + 0.4}s`, '--c': pick(['#fde047', '#f472b6', '#22d3ee', '#a78bfa', '#4ade80', '#fb923c']) });
}

const carousel = document.getElementById('carousel');
const ringText = [...'✦ HAPPY NEW YEAR ✦ 2027 ✦ HAPPY NEW YEAR ✦ 2027 '];
ringText.forEach((ch, i) => add(carousel, 'span', '', { '--r': `${(i * 360) / ringText.length}deg` }, ch));

[...'HAPPY NEW YEAR'].forEach((ch, i) => add(document.getElementById('wish'), 'span', '', { '--i': i }, ch === ' ' ? '\u00a0' : ch));

const glitter = document.getElementById('glitter');
for (let i = 0; i < 90; i++) add(glitter, 'i', 'gl', { '--x': `${rand() * 100}%`, '--t': `${1.6 + rand() * 1.8}s`, '--d': `${-rand() * 3}s` });

let start = null;
let shown = '';
function frame(now) {
  if (start === null) start = now;
  const t = ((now - start) / 1000) % LOOP;
  const on = SCENES.filter(([at]) => t >= at).map(([, name]) => `${name}-on`).join(' ');
  if (on !== shown) {
    if (on.length < shown.length) root.className = '';
    root.className = on;
    shown = on;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
