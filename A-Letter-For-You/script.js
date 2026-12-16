// ---------- the letters ----------
// One letter per relationship. {to} is filled in with the name from the link.
const LETTERS = {
  anyone: {
    title: 'A letter for {to}',
    lines: [
      'Some things are too big for a text, so I made you this.',
      'Every moment I get to spend with you is a moment I am grateful for. The conversations, the laughter, even the quiet: you make all of it better just by being there.',
      'I don\'t say it enough, so let me say it here. You matter to me more than you know, and the world is kinder and warmer because you are in it.',
      'Thank you for being exactly who you are.',
    ],
    quote: ['What do we live for, if it is not to make life less difficult to each other?', 'George Eliot, Middlemarch'],
    sign: 'With love',
  },
  partner: {
    title: 'For you, {to}',
    lines: [
      'Some feelings are too big for a text, so I made you this.',
      'Every moment we spend together becomes my new favourite memory. The slow mornings, the long talks, the laughs nobody else would understand: I keep all of them close.',
      'You make ordinary days feel like something worth celebrating, and you see the best in me even on the days I can\'t.',
      'Thank you for choosing me. I would choose you again, every single time.',
    ],
    quote: ['Love is not love which alters when it alteration finds.', 'William Shakespeare, Sonnet 116'],
    sign: 'All my love',
  },
  friend: {
    title: 'For my friend {to}',
    lines: [
      'Some things are too big for a text, so I made you this.',
      'Every time we are together I laugh harder, worry less and feel more like myself. The late-night talks, the inside jokes, the adventures big and small: I keep every one of them.',
      'You have been there on my best days and my worst ones, and you never asked for anything back. A friendship like ours is rare, and I don\'t take it for granted.',
      'Wherever life takes us, I am in your corner. Always.',
    ],
    quote: ['A friend may well be reckoned the masterpiece of Nature.', 'Ralph Waldo Emerson, Friendship'],
    sign: 'Your friend, always',
  },
  family: {
    title: 'For {to}, with love',
    lines: [
      'Some things are too big for a text, so I made you this.',
      'So much of who I am started with you. Every moment we have shared, the lessons, the laughter, the times you held everything together, I carry with me wherever I go.',
      'I know I don\'t always say it, but I notice. I see the sacrifices, the patience and the love you give without ever asking for thanks.',
      'Thank you for being my home. I love you more than words on a screen can say.',
    ],
    quote: ['Where we love is home, home that our feet may leave, but not our hearts.', 'Oliver Wendell Holmes Sr.'],
    sign: 'With all my love',
  },
};

// ---------- read the link ----------
// Everything from the link is shown with textContent only, never as HTML.
const params = new URLSearchParams(location.search);
const clean = (s, max) => (s || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
const TO = clean(params.get('to'), 30);
const FROM = clean(params.get('from'), 30);
const MSG = clean(params.get('msg'), 160);
// Only plain web links are allowed for the song, so a link can't run script.
const SONG = (() => {
  try {
    const u = new URL(clean(params.get('song'), 300));
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch (e) { return ''; }
})();
const KIND = LETTERS[params.get('for')] ? params.get('for') : 'anyone';
const PACE = Math.min(4000, Math.max(600, Number(params.get('pace')) || 1400));
if (params.has('clean')) document.body.classList.add('clean');

const L = LETTERS[KIND];
const $ = (id) => document.getElementById(id);
const name = TO || 'you';
$('title').textContent = L.title.replace('{to}', name);
document.title = $('title').textContent;
$('dear').textContent = `Dear ${name},`;
$('body').replaceChildren(...[...L.lines, MSG].filter(Boolean).map((t) => {
  const p = document.createElement('p');
  p.textContent = t;
  return p;
}));
$('qtext').textContent = `“${L.quote[0]}”`;
$('qwho').textContent = `— ${L.quote[1]}`;
if (SONG) { $('song').href = SONG; $('song').hidden = false; }
$('sign').textContent = FROM ? `${L.sign},\n${FROM}` : L.sign;

// ---------- scenery ----------
let blooms = '';
for (let i = 0; i < 34; i++) {
  blooms += `<circle cx="${10 + i * 36 + (i * 29 % 20)}" cy="${410 + (i * 17 % 70)}" r="${4 + (i % 3) * 2}"/>`;
}
$('blooms').innerHTML = blooms;

let sky = '';
for (let i = 0; i < 16; i++) {
  sky += `<span class="petal" style="left:${(i * 67) % 100}%;--dx:${(i % 2 ? 1 : -1) * (40 + i * 7)}px;animation-duration:${9 + (i * 13) % 8}s;animation-delay:${-i * 1.1}s"></span>`;
}
[[12, 22, 60, -30, 5], [78, 30, -70, 20, 6], [60, 14, 50, 25, 7]].forEach(([l, t, fx, fy, d]) => {
  sky += `<svg class="fly" viewBox="0 0 30 24" style="left:${l}%;top:${t}%;--fx:${fx}px;--fy:${fy}px;animation-duration:${d}s"><g><path d="M15 12 C9 0 0 3 3 11 C0 18 9 21 15 13Z"/><path d="M15 12 C21 0 30 3 27 11 C30 18 21 21 15 13Z"/></g></svg>`;
});
$('sky').innerHTML = sky;

// ---------- music box ----------
// A soft tune made with the Web Audio API: two sine waves per note and an echo.
const NOTE = { F4: 349.2, G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784, A5: 880 };
const TUNE = 'E5 G4 C5 G4 D5 G4 C5 E5 C5 A4 E5 A4 D5 A4 C5 A4 A5 F4 C5 F4 G5 F4 F5 E5 D5 G4 B4 G4 D5 B4 G5 F5'.split(' ');
let audio = null, timer = null, step = 0, playing = false;

function pling(freq, t) {
  [[freq, 0.16, 1.6], [freq * 2, 0.04, 0.5]].forEach(([f, vol, len]) => {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(audio.out);
    o.start(t);
    o.stop(t + len + 0.1);
  });
}

function startMusic() {
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    const out = audio.createGain(), echo = audio.createDelay(), back = audio.createGain();
    echo.delayTime.value = 0.33;
    back.gain.value = 0.3;
    out.connect(audio.destination);
    out.connect(echo).connect(back).connect(echo);
    echo.connect(audio.destination);
    audio.out = out;
  }
  audio.resume();
  let next = audio.currentTime + 0.05;
  timer = setInterval(() => {
    while (next < audio.currentTime + 0.4) {
      pling(NOTE[TUNE[step++ % TUNE.length]], next);
      next += 0.36;
    }
  }, 100);
}

function setMusic(on) {
  if (on === playing) return;
  try {
    on ? startMusic() : clearInterval(timer);
    playing = on;
  } catch (e) { playing = false; }
  $('music').classList.toggle('playing', playing);
  $('music').setAttribute('aria-pressed', playing);
  $('mlabel').textContent = playing ? 'Pause music' : 'Play music';
}
$('music').addEventListener('click', () => setMusic(!playing));

// ---------- open the envelope ----------
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, reduce ? 0 : ms));

function open() {
  setMusic(true);
  $('env').classList.add('open');
  later(() => {
    document.body.classList.add('reading');
    const parts = [...$('body').children, $('quote'), $('sign'), $('song'), $('again'), $('mine')];
    parts.forEach((el, i) => later(() => el.classList.add('on'), 500 + i * PACE));
  }, 1700);
}

function reset() {
  timers.forEach(clearTimeout);
  timers = [];
  document.querySelectorAll('.paper .on').forEach((el) => el.classList.remove('on'));
  document.body.classList.remove('reading');
  setTimeout(() => $('env').classList.remove('open'), 600);
}

$('seal').addEventListener('click', open);
$('again').addEventListener('click', reset);

// ---------- make your own ----------
$('make').addEventListener('click', () => { $('panel').hidden = !$('panel').hidden; });
$('mine').addEventListener('click', () => { $('panel').hidden = false; $('panel').querySelector('input').focus(); });
$('panel').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = new FormData(e.target);
  const q = new URLSearchParams();
  for (const key of ['to', 'for', 'from', 'msg', 'song']) {
    const v = clean(form.get(key), key === 'song' ? 300 : key === 'msg' ? 160 : 30);
    if (v && !(key === 'for' && v === 'anyone')) q.set(key, v);
  }
  const link = `${location.origin}${location.pathname}${q.size ? '?' + q : ''}`;
  try {
    await navigator.clipboard.writeText(link);
    $('out').textContent = 'Copied! Send it to them: ' + link;
  } catch (err) {
    $('out').textContent = link;
  }
});
