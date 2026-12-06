const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const CX = W / 2, CY = 760, CD_R = 300;
const BANDS = 64;

const ui = {
  song: document.getElementById('song'),
  cover: document.getElementById('cover'),
  title: document.getElementById('title'),
  artist: document.getElementById('artist'),
  play: document.getElementById('play'),
  record: document.getElementById('record'),
  note: document.getElementById('note'),
};

const track = { title: 'Drop a song', artist: 'Your music, visualised', position: 0, duration: 0, playing: false };
let coverImage = null;

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, u) => a + (b - a) * u;
let seed = 3;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

function bandEdges(sampleRate, bins) {
  const lo = 32, hi = 14000;
  const edges = [];
  for (let i = 0; i <= BANDS; i++) {
    const f = lo * Math.pow(hi / lo, i / BANDS);
    edges.push(Math.min(bins - 1, Math.max(1, Math.round(f / (sampleRate / 2) * bins))));
  }
  return edges;
}

const state = {
  bands: new Float32Array(BANDS),
  wave: new Float32Array(256),
  bass: 0, energy: 0, kick: 0, lastBass: 0,
  angle: 0, t: 0,
};

function listen(freq, wave, sampleRate, dt) {
  const edges = bandEdges(sampleRate, freq.length);
  for (let i = 0; i < BANDS; i++) {
    let sum = 0, n = 0;
    for (let k = edges[i]; k <= Math.max(edges[i], edges[i + 1] - 1); k++) { sum += freq[k]; n++; }
    const k = i / (BANDS - 1);
    const floor = 0.3 - 0.22 * k;
    const span = 0.55 - 0.15 * k;
    const target = Math.pow(clamp01((sum / n / 255 - floor) / span), 1.8);
    const speed = target > state.bands[i] ? 0.55 : 0.12;
    state.bands[i] = lerp(state.bands[i], target, 1 - Math.pow(1 - speed, dt * 60));
  }
  for (let k = 0; k < 256; k++) state.wave[k] = (wave[Math.floor(k * wave.length / 256)] - 128) / 128;
  let bass = 0;
  for (let i = 0; i < 6; i++) bass += state.bands[i];
  bass /= 6;
  let energy = 0;
  for (let i = 0; i < BANDS; i++) energy += state.bands[i];
  energy /= BANDS;
  if (bass - state.lastBass > 0.05 && bass > 0.3) state.kick = 1;
  state.kick *= Math.pow(0.02, dt);
  state.lastBass = bass;
  state.bass = lerp(state.bass, bass, 1 - Math.pow(0.7, dt * 60));
  state.energy = lerp(state.energy, energy, 1 - Math.pow(0.8, dt * 60));
}

const particles = Array.from({ length: 700 }, () => ({ x: rand() * W, y: rand() * H, hue: rand(), life: rand() }));

function drawBackground() {
  ctx.fillStyle = '#07060d';
  ctx.fillRect(0, 0, W, H);
  const hue = 255 + 25 * Math.sin(state.t * 0.07);
  const g = ctx.createRadialGradient(CX, CY, 0, CX, CY, 1100);
  g.addColorStop(0, `hsla(${hue}, 70%, ${10 + 14 * state.energy}%, 1)`);
  g.addColorStop(0.55, `hsla(${hue + 20}, 60%, 6%, 1)`);
  g.addColorStop(1, '#050409');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawParticles(dt) {
  const speed = 0.4 + state.energy * 5;
  ctx.globalCompositeOperation = 'lighter';
  for (const p of particles) {
    const a = noise(p.x * 0.0025, p.y * 0.0025 + state.t * 0.05) * Math.PI * 4;
    const dx = p.x - CX, dy = p.y - CY;
    const d = Math.hypot(dx, dy) || 1;
    const push = state.kick * 9;
    p.x += (Math.cos(a) * speed + (dx / d) * push) * dt * 60;
    p.y += (Math.sin(a) * speed + (dy / d) * push) * dt * 60;
    p.life += dt * 0.15;
    if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20 || p.life > 1) {
      const ang = rand() * Math.PI * 2, r = CD_R + 60 + rand() * 500;
      p.x = CX + Math.cos(ang) * r;
      p.y = CY + Math.sin(ang) * r;
      p.life = 0;
    }
    const alpha = Math.sin(Math.PI * p.life) * (0.25 + state.energy * 0.9);
    ctx.fillStyle = `hsla(${200 + p.hue * 120}, 90%, 70%, ${alpha})`;
    ctx.fillRect(p.x, p.y, 2.4, 2.4);
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawGlow() {
  const r = CD_R * (1.15 + state.energy * 0.9 + state.kick * 0.25);
  const g = ctx.createRadialGradient(CX, CY, CD_R * 0.8, CX, CY, r * 1.6);
  g.addColorStop(0, `rgba(160, 110, 255, ${0.25 + state.energy * 0.5})`);
  g.addColorStop(1, 'rgba(160, 110, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(CX, CY, r * 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawRing() {
  const base = CD_R + 34;
  ctx.lineCap = 'round';
  ctx.globalCompositeOperation = 'lighter';
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < BANDS; i++) {
      const v = state.bands[i];
      const len = 8 + v * 190 * (0.55 + 0.6 * state.bass) * (1 + state.kick * 0.3);
      const hue = 190 + (i / BANDS) * 140;
      ctx.strokeStyle = pass ? `hsla(${hue}, 95%, 72%, 0.95)` : `hsla(${hue}, 95%, 60%, 0.18)`;
      ctx.lineWidth = pass ? 7 : 20;
      for (const side of [1, -1]) {
        const a = -Math.PI / 2 + side * ((i + 0.5) / BANDS) * Math.PI;
        const c = Math.cos(a), s = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(CX + c * base, CY + s * base);
        ctx.lineTo(CX + c * (base + len), CY + s * (base + len));
        ctx.stroke();
      }
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawWave() {
  ctx.beginPath();
  for (let k = 0; k <= 256; k++) {
    const i = k % 256;
    const a = (k / 256) * Math.PI * 2 - Math.PI / 2;
    const r = CD_R + 16 + state.wave[i] * 34;
    const x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r;
    k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.25 + state.energy * 0.5})`;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function defaultLabel(r) {
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, '#2b1a52');
  g.addColorStop(1, '#0d2a4a');
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '900 26px Inter, sans-serif';
  ctx.fillText(track.title.toUpperCase().slice(0, 18), 0, -r * 0.42);
  ctx.font = '700 17px Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText(track.artist.slice(0, 26), 0, r * 0.55);
}

function drawCD(dt) {
  state.angle += dt * Math.PI * 2 * (0.45 + state.bass * 0.35);
  const scale = 1 + state.kick * 0.03;
  ctx.save();
  ctx.translate(CX, CY);
  ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 40;
  ctx.beginPath();
  ctx.arc(0, 0, CD_R, 0, Math.PI * 2);
  const metal = ctx.createRadialGradient(0, 0, CD_R * 0.2, 0, 0, CD_R);
  metal.addColorStop(0, '#eef1f6');
  metal.addColorStop(1, '#a9b0bb');
  ctx.fillStyle = metal;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.save();
  ctx.rotate(state.angle);
  const rainbow = ctx.createConicGradient(0, 0, 0);
  ['#ff6ec7', '#7a5cff', '#3ad6ff', '#5cffb0', '#ffe66b', '#ff8a5c', '#ff6ec7'].forEach((c, i, a) => rainbow.addColorStop(i / (a.length - 1), c));
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = rainbow;
  ctx.beginPath();
  ctx.arc(0, 0, CD_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 1;
  for (let r = CD_R * 0.42; r < CD_R; r += 6) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const labelR = CD_R * 0.38;
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, labelR, 0, Math.PI * 2);
  ctx.clip();
  if (coverImage) {
    const s = Math.max(labelR * 2 / coverImage.width, labelR * 2 / coverImage.height);
    ctx.drawImage(coverImage, -coverImage.width * s / 2, -coverImage.height * s / 2, coverImage.width * s, coverImage.height * s);
  } else defaultLabel(labelR);
  ctx.restore();
  ctx.restore();

  const shine = ctx.createLinearGradient(-CD_R, -CD_R, CD_R, CD_R);
  shine.addColorStop(0.3, 'rgba(255,255,255,0)');
  shine.addColorStop(0.47, 'rgba(255,255,255,0.28)');
  shine.addColorStop(0.53, 'rgba(255,255,255,0.28)');
  shine.addColorStop(0.7, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine;
  ctx.beginPath();
  ctx.arc(0, 0, CD_R, 0, Math.PI * 2);
  ctx.arc(0, 0, CD_R * 0.38, 0, Math.PI * 2, true);
  ctx.fill();

  ctx.fillStyle = 'rgba(220, 225, 235, 0.55)';
  ctx.beginPath();
  ctx.arc(0, 0, CD_R * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#07060d';
  ctx.beginPath();
  ctx.arc(0, 0, CD_R * 0.065, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function drawPlayer() {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 26px Inter, sans-serif';
  ctx.fillText('N O W   P L A Y I N G', CX, 170);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 64px Inter, sans-serif';
  ctx.fillText(track.title, CX, 1390);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '700 36px Inter, sans-serif';
  ctx.fillText(track.artist, CX, 1450);

  const x0 = 120, x1 = W - 120, y = 1545;
  const p = track.duration ? clamp01(track.position / track.duration) : 0;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  ctx.strokeStyle = '#c4b5fd';
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, p), y); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(lerp(x0, x1, p), y, 14 + state.kick * 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '700 28px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(fmt(track.position), x0, y + 56);
  ctx.textAlign = 'right';
  ctx.fillText(fmt(track.duration), x1, y + 56);

  const cy = 1710;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(CX, cy, 62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#07060d';
  if (track.playing) {
    ctx.fillRect(CX - 20, cy - 24, 13, 48);
    ctx.fillRect(CX + 7, cy - 24, 13, 48);
  } else {
    ctx.beginPath(); ctx.moveTo(CX - 14, cy - 26); ctx.lineTo(CX + 26, cy); ctx.lineTo(CX - 14, cy + 26); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const dir of [-1, 1]) {
    const x = CX + dir * 190;
    ctx.beginPath();
    ctx.moveTo(x + dir * 14, cy - 22); ctx.lineTo(x + dir * 14 + dir * 26, cy); ctx.lineTo(x + dir * 14, cy + 22);
    ctx.moveTo(x - dir * 14, cy - 22); ctx.lineTo(x - dir * 14 + dir * 26, cy); ctx.lineTo(x - dir * 14, cy + 22);
    ctx.fill();
  }
}

function frame(dt) {
  state.t += dt;
  drawBackground();
  drawParticles(dt);
  drawGlow();
  drawRing();
  drawWave();
  drawCD(dt);
  drawPlayer();
}

let audioCtx, analyser, source, media, recordDest, freqData, waveData;
const audio = new Audio();
audio.crossOrigin = 'anonymous';

function setupAudio() {
  if (audioCtx) return;
  audioCtx = new AudioContext();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.75;
  analyser.minDecibels = -90;
  analyser.maxDecibels = -10;
  source = audioCtx.createMediaElementSource(audio);
  recordDest = audioCtx.createMediaStreamDestination();
  source.connect(analyser);
  analyser.connect(audioCtx.destination);
  analyser.connect(recordDest);
  freqData = new Uint8Array(analyser.frequencyBinCount);
  waveData = new Uint8Array(analyser.fftSize);
}

const cleanName = (s) => s.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();

ui.song.addEventListener('change', () => {
  const file = ui.song.files[0];
  if (!file) return;
  setupAudio();
  if (audio.src) URL.revokeObjectURL(audio.src);
  audio.src = URL.createObjectURL(file);
  const name = cleanName(file.name);
  const [artist, title] = name.includes(' - ') ? name.split(' - ', 2) : ['', name];
  ui.title.value = title.slice(0, 60);
  ui.artist.value = artist.slice(0, 60);
  track.title = ui.title.value || 'Untitled';
  track.artist = ui.artist.value;
  ui.play.disabled = ui.record.disabled = false;
});

ui.cover.addEventListener('change', () => {
  const file = ui.cover.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => { coverImage = img; };
  img.src = URL.createObjectURL(file);
});

ui.title.addEventListener('input', () => { track.title = ui.title.value || 'Untitled'; });
ui.artist.addEventListener('input', () => { track.artist = ui.artist.value; });

ui.play.addEventListener('click', async () => {
  await audioCtx.resume();
  if (audio.paused) { await audio.play(); ui.play.textContent = 'Pause'; }
  else { audio.pause(); ui.play.textContent = 'Play'; }
});

let recorder = null;
ui.record.addEventListener('click', async () => {
  if (recorder) { recorder.stop(); return; }
  await audioCtx.resume();
  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...recordDest.stream.getAudioTracks()]);
  const type = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12_000_000 });
  const chunks = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  recorder.onstop = () => {
    const blob = new Blob(chunks, { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${track.title || 'visualizer'}.${type.includes('mp4') ? 'mp4' : 'webm'}`;
    a.click();
    recorder = null;
    ui.record.textContent = 'Record video';
    ui.record.classList.remove('rec');
    audio.pause();
  };
  recorder.start();
  ui.record.textContent = 'Stop and save';
  ui.record.classList.add('rec');
  audio.currentTime = audio.currentTime || 0;
  await audio.play();
  ui.play.textContent = 'Pause';
});

audio.addEventListener('ended', () => { if (recorder) recorder.stop(); ui.play.textContent = 'Play'; });

const idleFreq = new Uint8Array(1024);
const idleWave = new Uint8Array(2048).fill(128);
let last = null;
function loop(now) {
  const dt = last === null ? 1 / 60 : Math.min(0.05, (now - last) / 1000);
  last = now;
  if (analyser && !audio.paused) {
    analyser.getByteFrequencyData(freqData);
    analyser.getByteTimeDomainData(waveData);
    listen(freqData, waveData, audioCtx.sampleRate, dt);
  } else {
    for (let k = 0; k < idleFreq.length; k++) idleFreq[k] = Math.max(0, 90 - k * 0.15 + 30 * Math.sin(now / 900 + k * 0.05));
    listen(idleFreq, idleWave, 48000, dt);
  }
  track.position = audio.currentTime || 0;
  track.duration = audio.duration || 0;
  track.playing = !audio.paused;
  frame(dt);
  requestAnimationFrame(loop);
}

if (new URLSearchParams(location.search).has('clean')) document.documentElement.classList.add('clean');

window.__offline = {
  setTrack(info, cover) {
    Object.assign(track, info);
    if (cover) {
      const img = new Image();
      img.onload = () => { coverImage = img; };
      img.src = cover;
    }
  },
  step(freq, wave, sampleRate, dt, position, playing) {
    listen(freq, wave, sampleRate, dt);
    track.position = position;
    track.playing = playing;
    frame(dt);
  },
};

document.fonts.ready.then(() => { if (!window.__manual) requestAnimationFrame(loop); });
