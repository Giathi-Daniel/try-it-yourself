// The planetarium itself: tonight's programme, the tour, time, search and settings.
{
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const MIN = 6e4, DAY = 864e5, STEP = 5 * MIN;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const store = { get(k) { try { return JSON.parse(localStorage.getItem('planetarium-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('planetarium-' + k, JSON.stringify(v)); } catch {} } };

const sky = new Sky($('back'), $('sky'));
let place, night, tour = [], step = -1, objects = [], t = Date.now(), live = false, playing = false, fly = null, follow = null, dirty = true, auto = false, voice = false, autoAt = 0, date = null, pickBack = 'home';

/* ---------- objects ---------- */
const BODIES = [ // name, radius in km, colour, true north axis from the engine?
  ['Sun', 695700, '255,243,214'], ['Moon', 1737.4, '232,228,232'], ['Mercury', 2439.7, '232,214,196'], ['Venus', 6051.8, '255,248,226'], ['Mars', 3389.5, '255,150,104'],
  ['Jupiter', 69911, '255,234,204'], ['Saturn', 60268, '255,226,168'], ['Uranus', 25362, '190,236,240'], ['Neptune', 24622, '150,180,255']];
const GREEK = { α: 'Alpha', β: 'Beta', γ: 'Gamma', δ: 'Delta', ε: 'Epsilon', ζ: 'Zeta', η: 'Eta', θ: 'Theta', ι: 'Iota', κ: 'Kappa', λ: 'Lambda', μ: 'Mu', ν: 'Nu', ξ: 'Xi', ο: 'Omicron', π: 'Pi', ρ: 'Rho', σ: 'Sigma', τ: 'Tau', υ: 'Upsilon', φ: 'Phi', χ: 'Chi', ψ: 'Psi', ω: 'Omega' };

function build(stars, cons) {
  const byId = Object.fromEntries(cons.map(c => [c.id, c]));
  const S = stars.map(([ra, dec, mag, bv, name, code, con]) => ({ type: 'star', v: eqj(ra, dec), mag, bv, rgb: sky.tint(bv), con: byId[con], code,
    proper: name, name: name || (code && byId[con] ? `${GREEK[code[0]] ? GREEK[code[0]] + code.slice(1) : code} ${byId[con].gen}` : '') }));
  const C = cons.map(c => ({ ...c, type: 'con', v: eqj(c.ra, c.dec), lines: c.lines.map(l => l.map(([a, b]) => eqj(a, b))) }));
  // glow() turns its x axis to celestial north, so the long side goes on x and tilt is the position angle
  const X = DEEP.map(([id, name, kind, ra, dec, mag, w, hh, tilt, rgb]) => ({ type: 'deep', id, name, kind, v: eqj(ra, dec), mag, w, hh, tilt, rgb }));
  const B = BODIES.map(([body, km, rgb]) => ({ type: 'body', body, name: body === 'Sun' || body === 'Moon' ? 'The ' + body : body, km, rgb, mag: 0,
    axis: () => { const n = Astronomy.RotationAxis(body, sky.h.time).north; return [n.x, n.y, n.z]; } }));
  objects = [...B, ...C, ...X, ...S];
  sky.load(S, C, objects);
}
const find = key => { const i = key.indexOf(':'), k = key.slice(0, i), n = key.slice(i + 1);
  return objects.find(o => k === 'body' ? o.body === n : k === 'con' ? o.type === 'con' && o.id === n : k === 'dso' ? o.type === 'deep' && o.id === n : o.type === 'star' && o.proper === n); };

/* ---------- words ---------- */
const POINTS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
const compass = az => POINTS[Math.round(az / 45) % 8];
const fmt = (ms, o) => new Intl.DateTimeFormat('en', { timeZone: place.tz, ...o }).format(ms);
const clock = ms => fmt(ms, { hour: 'numeric', minute: '2-digit' }).toLowerCase();
const FISTS = ['', 'one fist', 'two fists', 'three fists', 'four fists', 'five fists', 'six fists', 'seven fists'];
function whereIs(v) {
  const a = altOf(v);
  if (a < 0) return `Below the horizon, towards the ${compass(azOf(v))}.`;
  if (a > 74) return 'Look almost straight up.';
  if (a < 7) return `Look ${compass(azOf(v))}, just above the horizon.`;
  return `Look ${compass(azOf(v))}, ${FISTS[Math.max(1, Math.round(a / 10))]} above the horizon.`;
}
const short = v => { const a = Math.round(altOf(v) / 5) * 5, c = compass(azOf(v)); return a > 72 ? 'Nearly overhead' : `${c[0].toUpperCase() + c.slice(1)}, about ${a}° up`; };
function phaseName(o, ms) {
  const p = Astronomy.MoonPhase(new Date(ms)), f = Math.round(o.lit * 100);
  return [p < 8 || p > 352 ? 'new' : p < 82 ? 'waxing crescent' : p < 98 ? 'first quarter' : p < 172 ? 'waxing gibbous' : p < 188 ? 'full' : p < 262 ? 'waning gibbous' : p < 278 ? 'last quarter' : 'waning crescent', f];
}
const inCon = o => { const e = Astronomy.Equator(o.body, new Date(t), night.obs, false, true); return Astronomy.Constellation(e.ra, e.dec).name; };
const lightTime = au => { const m = au * 499.005 / 60; return m < 1 ? `${(m * 60).toFixed(1)} seconds` : m < 60 ? `${Math.round(m)} minutes` : `${Math.floor(m / 60)} h ${Math.round(m % 60)} min`; };

/* ---------- tonight ---------- */
const tzShift = (ms, tz) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(ms).map(x => [x.type, +x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000; };
const localDate = ms => new Date(ms + tzShift(ms, place.tz)).toISOString().slice(0, 10); // shifted first, so this is the date at the place
// A custom position has no named zone. Use the viewer's own if it fits the longitude, else the nautical zone.
function zoneFor(lon) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', h = Math.round(lon / 15), gap = Math.abs(tzShift(Date.now(), tz) / (60 * MIN) - lon / 15);
  return Math.min(gap, 24 - gap) <= 2.5 ? { tz } : { tz: h ? `Etc/GMT${h > 0 ? '-' : '+'}${Math.abs(h)}` : 'UTC', note: ` Times are UTC${h ? (h > 0 ? '+' : '−') + Math.abs(h) : ''}, set by longitude.` }; // Etc names have the sign reversed
}
function noonOf(day) { // solar noon nearest to 12:00 clock time on that date
  const c = Date.parse(day + 'T12:00:00Z'), clockNoon = c - tzShift(c, place.tz), solar = c - place.lon / 15 * 60 * MIN;
  return solar + Math.round((clockNoon - solar) / DAY) * DAY;
}
function plan() {
  const obs = new Astronomy.Observer(place.lat, place.lon, 0), now = Date.now(); let noon;
  if (date) noon = noonOf(date);
  else { noon = noonOf(localDate(now)); const h = new Horizon(now, obs); if (now < noon - 3 * 60 * MIN && altOf(h.dir({ body: 'Sun' })) < -.8 || now < noon - 7 * 60 * MIN) noon -= DAY; else if (now > noon + DAY) noon += DAY; }
  const hs = []; for (let i = 0; i <= 288; i++) hs.push(new Horizon(noon + i * STEP, obs));
  night = { obs, noon, hs, end: noon + DAY }; night.sun = track({ body: 'Sun' }); const s = night.sun, low = Math.min(...s);
  const set = cross(s, -.833, -1), rise = cross(s, -.833, 1, true), thr = low > -12 ? low + 2 : -12;
  const six = [noon + 6 * 60 * MIN, noon + 18 * 60 * MIN];
  night.polar = Math.max(...s) < -.833 ? 'dark' : low > -.833 ? 'light' : '';
  night.set = set ?? six[0]; night.rise = rise ?? six[1];
  [night.d0, night.d1] = Math.max(...s) < thr ? six : [cross(s, thr, -1) ?? six[0], cross(s, thr, 1, true) ?? six[1]];
  night.never = low > -12; night.bright = low > -7;
  night.t0 = Math.floor((night.set - 40 * MIN) / MIN) * MIN; night.t1 = night.rise + 40 * MIN;
  night.isNow = now >= night.t0 && now <= night.t1;
  night.today = !date || (now >= noon && now < night.end);
}
const track = o => night.hs.map(h => altOf(h.dir(o)));
function cross(a, lvl, way, last) { let r = null; for (let i = 1; i < a.length; i++) if (way > 0 ? a[i - 1] < lvl && a[i] >= lvl : a[i - 1] >= lvl && a[i] < lvl) { r = night.noon + (i - 1 + (lvl - a[i - 1]) / (a[i] - a[i - 1])) * STEP; if (!last) return r; } return r; }
const idx = ms => clamp(Math.round((ms - night.noon) / STEP), 0, 288);

function makeTour() {
  const now = Date.now(), from = night.today && now > night.d0 && now < night.d1 - 60 * MIN ? now : night.d0, stops = [];
  const slot = (o, good, a, b) => { // first moment it is well placed, else its highest
    const alt = track(o), start = a; let best = null; a = idx(a); b = Math.max(a, idx(b));
    for (let i = a; i <= b; i++) { if (alt[i] >= good) return { t: i === a ? start : night.noon + i * STEP, alt: alt[i] }; if (!best || alt[i] > best.alt) best = { t: i === a ? start : night.noon + i * STEP, alt: alt[i] }; }
    return best; };
  sky.setTime(from, night.obs);
  const moon = find('body:Moon'), mAlt = track(moon), twilight = night.sun.findIndex((a, i) => i > 40 && a < -5), dawn = night.sun.length - 1 - [...night.sun].reverse().findIndex((a, i) => i > 40 && a < -5);
  const early = !night.never && from === night.d0 && twilight > 0 ? night.noon + twilight * STEP : from, late = !night.never && night.sun[dawn] < -4 ? night.noon + dawn * STEP : night.d1;
  const bright = moon.lit > .55;

  const m = slot(moon, 22, from, late);
  if (m && m.alt > 6 && moon.lit > .015) { const [n, f] = phaseName(moon, m.t);
    stops.push({ ...m, o: moon, fov: 48, tele: 1.1, title: n === 'full' ? 'The full Moon' : 'The Moon', hint: `${n[0].toUpperCase() + n.slice(1)}, ${f}% lit`,
      text: `Tonight it is ${/quarter/.test(n) ? 'at ' + n : /full/.test(n) ? 'full' : 'a ' + n}, with ${f}% of the face in sunlight. ${PLANET_TEXT.Moon}`, tip: f > 90 ? 'So close to full there is little shadow, so look for the bright rays spreading from the crater Tycho.' : 'Any binoculars will show craters along the shadow line.', must: 1 }); }
  for (const n of ['Venus', 'Jupiter', 'Saturn', 'Mars', 'Mercury']) {
    const o = find('body:' + n), alt = track(o); let s = slot(o, 24, early, late);
    if (!s || s.alt < (n === 'Mercury' ? 5 : 8) || o.mag > 1.9) continue;
    // a planet that sinks early is best caught straight away
    const i = idx(s.t); if (alt[i] < 24 && alt[Math.max(0, i - 1)] > alt[i] && i > idx(early)) s = { t: Math.max(early, s.t - 30 * MIN), alt: alt[i] };
    const e = Astronomy.Equator(n, new Date(s.t), night.obs, false, true), c = Astronomy.Constellation(e.ra, e.dec).name;
    const dist = e.dist, shine = o.mag < -3 ? 'the brightest point in the sky' : o.mag < -.5 ? 'brighter than almost every star' : o.mag < .8 ? 'as bright as the brightest stars' : 'moderately bright';
    stops.push({ ...s, o, fov: 46, tele: { Jupiter: .32, Saturn: .03, Venus: .03, Mars: .012, Mercury: .012 }[n], title: n, hint: `In ${c}, ${shine}`, show: [Astronomy.Constellation(e.ra, e.dec).symbol],
      text: `${n} is in ${c} tonight and is ${shine}. ${PLANET_TEXT[n]} The light you see left it ${lightTime(dist)} ago.`,
      tip: n === 'Venus' || n === 'Mercury' ? 'Make sure the Sun is fully below the horizon before pointing binoculars this way.' : 'Planets shine steadily; stars twinkle.', must: 1 });
  }
  const lon = Astronomy.SunPosition(new Date((night.d0 + night.d1) / 2)).elon - .01397 * ((night.d0 / DAY / 365.25) - 30);
  for (const [name, peak, wide, ra, dec, rate, story] of SHOWERS) {
    const off = ((peak - lon + 540) % 360) - 180; if (Math.abs(off) > wide) continue;
    const o = { type: 'radiant', name: name + ' radiant', v: eqj(ra, dec) }, s = slot(o, 40, from, night.d1); if (!s || s.alt < 12) continue;
    const when = Math.abs(off) < .6 ? 'peak around tonight' : off > 0 ? 'are building towards their peak' : 'are just past their peak', washed = moon.lit > .4 && mAlt[idx(s.t)] > 5;
    stops.push({ ...s, o, fov: 80, title: `The ${name} meteor shower`, radiant: 1, hint: when[0].toUpperCase() + when.slice(1),
      text: `The ${name} ${when}. ${story} At its best, under a perfect sky, it gives about ${rate} meteors an hour; expect to see fewer.${washed ? ` The Moon is ${Math.round(moon.lit * 100)}% lit and above the horizon, so only the brighter ones will show.` : ''}`,
      tip: 'Lie back and watch a wide area of sky for at least 20 minutes. No equipment needed.', must: 1 });
  }
  const room = Math.max(5, 11 - stops.length), evening = Math.min(night.d1, from + 5 * 60 * MIN);
  const pool = STOPS.map(s => { const o = find(s.at), k = slot(o, 30, from, evening); return k && { ...s, ...k, o, score: s.w + Math.min(k.alt, 45) * .8 - (k.t - from) / (60 * MIN) * 5 - (s.faint && bright && mAlt[idx(k.t)] > 0 ? 18 : 0) }; })
    .filter(s => s && s.alt > 16 && (s.at !== 'con:UMa' || place.lat > 12)).sort((a, b) => b.score - a.score);
  for (const s of pool.slice(0, room)) { if (s.faint && bright && mAlt[idx(s.t)] > 5) s.text += ' Moonlight will make it harder to see tonight.'; stops.push(s); }
  // time order; within each half hour, turn as little as possible
  const left = stops.sort((a, b) => a.t - b.t); tour = []; let az = null;
  while (left.length) { const near = left.filter(s => s.t - left[0].t < 30 * MIN), aim = s => azOf(night.hs[idx(s.t)].dir(s.o)), gap = s => az === null ? 0 : Math.abs(((aim(s) - az + 540) % 360) - 180);
    const s = near.reduce((a, b) => gap(b) < gap(a) ? b : a); left.splice(left.indexOf(s), 1); s.t = Math.max(s.t, tour.at(-1)?.t ?? 0); az = aim(s); tour.push(s); }
}

/* ---------- panels ---------- */
function panel(n) { for (const k of ['home', 'stop', 'info']) $(k).hidden = k !== n; $('panel').scrollTop = 0; layout(); }
function home() {
  const day = fmt(night.set, { weekday: 'long', day: 'numeric', month: 'long', ...(date && { year: 'numeric' }) });
  $('title').textContent = `${night.today ? 'Tonight' : 'The night sky'} over ${place.name}`;
  $('place').textContent = place.guess ? 'Placed by your time zone. Change place or date' : 'Change place or date';
  sky.setTime((night.d0 + night.d1) / 2, night.obs); const m = find('body:Moon'), [n, f] = phaseName(m, (night.d0 + night.d1) / 2);
  const dark = night.polar === 'light' ? 'The Sun does not set, so daylight is dimmed here to show the stars.' : night.polar === 'dark' ? 'The Sun does not rise today.' : night.never ? 'The sky never gets fully dark.' : `Dark from ${clock(night.d0)} to ${clock(night.d1)}.`;
  $('sum').textContent = `${day}. ${dark} The Moon is ${n === 'full' || n === 'new' ? n : /quarter/.test(n) ? 'at ' + n : 'a ' + n}, ${f}% lit.${place.note || ''}`;
  $('stops').replaceChildren(...tour.map((s, i) => { const b = el('button', { onclick: () => go(i) }, el('time', { textContent: clock(s.t) }), el('span', { textContent: s.title }), el('small', { textContent: s.hint || short(night.hs[idx(s.t)].dir(s.o)) })); return el('li', {}, b); }));
  $('start').disabled = false; $('start').textContent = `Start the guided tour, ${tour.length} stops`;
}
function go(i) {
  const s = tour[i]; if (!s) return finish();
  step = i; live = playing = false; follow = null; const v = new Horizon(s.t, night.obs).dir(s.o);
  sky.show = new Set(s.show || []); sky.pick = s.o.type === 'con' ? null : s.o; sky.radiant = s.radiant ? s.o.v : null;
  $('steps').replaceChildren(...tour.map((_, k) => el('i', { className: k <= i ? 'on' : '' })));
  $('s-title').textContent = s.title; $('s-where').textContent = `${clock(s.t)}. ${whereIs(v)}`; $('s-text').textContent = s.text; $('s-tip').textContent = s.tip + (i ? '' : ' A fist held at arm’s length covers about 10° of sky.');
  $('s-tele').hidden = !s.tele; teleLabel(false);
  $('prev').disabled = !i; $('next').textContent = i === tour.length - 1 ? 'Finish' : 'Next stop';
  panel('stop'); travel(s, s.fov, s.t); speak(); arm();
}
function finish() { step = -1; hush(); auto = false; press('auto', false); sky.show = new Set(); sky.pick = sky.radiant = null; follow = null; panel('home'); travel(null, 80); }
function teleLabel(on) { $('s-tele').dataset.on = on ? 1 : ''; $('s-tele').textContent = on ? 'Back to the naked-eye view' : 'Zoom in as if through a telescope'; }
const press = (id, on) => $(id).setAttribute('aria-pressed', !!on);
function arm() { autoAt = auto ? performance.now() + 5000 + (tour[step].text + tour[step].tip).split(' ').length * 330 : 0; }
const canTalk = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
function hush() { if (canTalk) speechSynthesis.cancel(); }
let line; // kept, or some browsers drop it before it ends
function speak() {
  hush(); if (!voice || step < 0) return; const at = step;
  line = new SpeechSynthesisUtterance(`${tour[step].title}. ${$('s-where').textContent} ${tour[step].text} ${tour[step].tip}`); line.lang = 'en'; line.rate = .95;
  line.onstart = () => { if (at === step) autoAt = 0; };
  line.onend = () => { if (auto && voice && at === step) autoAt = performance.now() + 1800; };
  line.onerror = e => { if (at === step && e.error !== 'canceled' && e.error !== 'interrupted') arm(); };
  speechSynthesis.speak(line);
}

function info(o, fromSearch) {
  if ($('info').hidden) pickBack = step >= 0 ? 'stop' : 'home';
  if (auto) { auto = false; press('auto', false); autoAt = 0; } hush();
  sky.pick = o; sky.show = new Set(o.type === 'con' ? [o.id] : o.con ? [o.con.id] : []); sky.radiant = null; follow = null;
  $('i-title').textContent = o.type === 'star' ? o.proper || o.name || 'Unnamed star' : o.name;
  $('i-kind').textContent = o.type === 'star' ? (o.proper && o.code && o.con ? `Star, ${GREEK[o.code[0]] ? GREEK[o.code[0]] + o.code.slice(1) : o.code} ${o.con.gen}` : 'Star') : o.type === 'con' ? (o.en !== o.name ? `Constellation, ${o.en}` : 'Constellation') : o.type === 'deep' ? `${o.kind}, ${o.id}` : o.body === 'Sun' ? 'Our star' : o.body === 'Moon' ? 'Earth’s satellite' : 'Planet';
  const story = STOPS.find(s => find(s.at) === o)?.text || PLANET_TEXT[o.body] || ''; $('i-text').textContent = story; $('i-text').hidden = !story;
  $('i-tele').hidden = o.type === 'con' || o.type === 'star'; facts(o); panel('info');
  if (fromSearch) { const s = { o }; travel(s, o.type === 'con' ? 50 : Math.min(sky.view.fov, 45)); }
}
function facts(o) {
  const v = sky.h.dir(o), a = track(o), lvl = o.body === 'Sun' ? -.833 : o.body === 'Moon' ? -.83 : -.57, r = cross(a, lvl, 1), s = cross(a, lvl, -1), top = a.indexOf(Math.max(...a)), rows = [];
  rows.push([`At ${clock(t)}`, altOf(v) > 0 ? `${compass(azOf(v))}, ${Math.round(altOf(v))}° up` : 'below the horizon']);
  if (Math.max(...a) < lvl) rows.push(['Tonight', 'never rises here']); else {
    rows.push(['Rises', r ? clock(r) : 'always up'], ['Highest', `${clock(night.noon + top * STEP)}, ${Math.round(a[top])}° up`], ['Sets', s ? clock(s) : 'always up']); }
  if (o.type !== 'con') rows.push(['Magnitude', o.mag.toFixed(1).replace('-', '−')]);
  if (o.type === 'star') { if (o.con) rows.push(['Constellation', o.con.name]); rows.push(['Colour', o.bv < 0 ? 'blue-white' : o.bv < .3 ? 'white' : o.bv < .6 ? 'yellow-white' : o.bv < .9 ? 'yellow' : o.bv < 1.4 ? 'orange' : 'red-orange']); }
  if (o.body) { rows.push(['Constellation', inCon(o)], ['Distance', o.body === 'Moon' ? `${Math.round(o.dist * 149597870.7 / 100) * 100 / 1000 | 0},${String(Math.round(o.dist * 149597870.7 / 100) * 100 % 1000).padStart(3, 0)} km` : `${(o.dist * 149.5978707).toFixed(0)} million km`], ['Light takes', lightTime(o.dist)]); if (o.body !== 'Sun') rows.push(['Lit', Math.round(o.lit * 100) + '%']); }
  $('i-data').replaceChildren(...rows.flatMap(([k, x]) => [el('dt', { textContent: k }), el('dd', { textContent: x })]));
}
function closeInfo() {
  if (pickBack === 'stop' && step >= 0) { const s = tour[step]; sky.show = new Set(s.show || []); sky.pick = s.o.type === 'con' ? null : s.o; sky.radiant = s.radiant ? s.o.v : null; teleLabel(false); panel('stop'); travel(s, s.fov, s.t); }
  else { sky.pick = null; sky.show = new Set(); follow = null; panel('home'); if (sky.view.fov < 5) travel(null, 80); }
}

/* ---------- camera moves ---------- */
// Leave room for the land under low objects
const aimOf = (v, fov) => fov < 6 ? v : fromAzAlt(azOf(v), clamp(Math.max(altOf(v), fov * .33), -10, 88));
function travel(s, fov, time = t) {
  const v0 = sky.view, h = new Horizon(time, night.obs), tele = fov < 6, to = s ? aimOf(h.dir(s.o), fov) : fromAzAlt(v0.az, clamp(v0.alt, 25, 60));
  const from = fromAzAlt(v0.az, v0.alt), turn = acos(clamp(dot(from, to), -1, 1)) / D;
  const dur = calm.matches ? 1 : clamp(900 + turn * 16 + Math.abs(time - t) / MIN * 5 + Math.abs(Math.log(fov / v0.fov)) * 380, 900, 4200);
  fly = { at: performance.now(), dur, from, to, az: v0.az, f0: v0.fov, f1: fov, t0: t, t1: time, lift: turn > 50 && !tele ? .3 : 0, o: tele && s ? s.o : null }; follow = null; live = false; dirty = true;
}
function frameFly(now) {
  const f = fly, k = clamp((now - f.at) / f.dur, 0, 1), e = k * k * k * (k * (6 * k - 15) + 10);
  // zooming in: turn first, then close in. Zooming out: the other way round.
  const zoom = Math.log(f.f1 / f.f0), turn = zoom < -1.5 ? 1 - (1 - e) ** 4 : zoom > 1.5 ? e ** 2 : e;
  t = f.t0 + (f.t1 - f.t0) * e; sky.setTime(t, night.obs);
  const goal = f.o ? sky.h.dir(f.o) : f.to, v = slerp(f.from, goal, turn), alt = altOf(v);
  sky.view = { az: alt > 89.5 ? sky.view.az : azOf(v), alt: Math.min(alt, 89.5), fov: Math.min(130, f.f0 * Math.exp(zoom * e) * (1 + f.lift * sin(PI * e))) };
  if (k === 1) { follow = f.o; fly = null; if (!$('info').hidden && sky.pick) facts(sky.pick); }
}
function zoomBy(k, x = sky.cx, y = sky.cy) {
  fly = null; const v = sky.view, on = follow, a = sky.unproject(x, y); v.fov = clamp(v.fov * k, .01, 130); sky.camera();
  if (!on) { const b = sky.unproject(x, y); look(azOf(a) - azOf(b), altOf(a) - altOf(b)); } dirty = true;
}
function look(da, de) { da = ((da + 540) % 360) - 180; if (Math.abs(da) > 60) da = 0; const v = sky.view; v.az = (v.az + da + 360) % 360; v.alt = clamp(v.alt + de, -25, 89.5); }

/* ---------- frame ---------- */
function layout() { const r = $('free').getBoundingClientRect(); sky.free = { x: r.left, y: r.top, w: r.width, h: Math.max(r.height, 60) }; dirty = true; }
let last = 0, shown = '', tick = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(100, now - last);
  const busy = fly || playing || dirty || sky.radiant && !calm.matches;
  if (!busy && now - last < (calm.matches ? 1000 : 60)) return; last = now;
  if (fly) frameFly(now); else if (playing) { t += dt * 60 * 8; if (t > night.t1) t = night.t0; } else if (live) t = Date.now();
  sky.setTime(t, night.obs);
  if (follow && !fly) { const v = sky.h.dir(follow); sky.view.az = azOf(v); sky.view.alt = Math.min(altOf(v), 89.5); }
  dirty = false; sky.draw(now, calm.matches);
  const c = clock(t); if (c !== shown) { shown = c; $('clock').textContent = c; const a = sky.sunAlt; $('phase').textContent = a > -.83 ? 'Daylight' : a > -6 ? 'Bright twilight' : a > -12 ? 'Twilight' : a > -18 ? 'Nearly dark' : 'Full darkness';
    $('scrub').value = Math.round((t - night.t0) / MIN); $('scrub').setAttribute('aria-valuetext', c); if (!$('info').hidden && !fly && now - tick > 400) { tick = now; facts(sky.pick); } }
  if (autoAt && !fly && now > autoAt && step >= 0) { autoAt = 0; go(step + 1); }
}

/* ---------- time strip ---------- */
function strip() {
  const n = (night.t1 - night.t0) / MIN, s = $('scrub'); s.max = Math.round(n); shown = '';
  const tone = a => a > 0 ? '#8fb2e6' : a > -4 ? '#f0a08e' : a > -8 ? '#a45f8c' : a > -13 ? '#5a4188' : a > -18 ? '#362c66' : '#241e4a', stops = [];
  for (let i = 0; i <= 40; i++) stops.push(`${tone(night.sun[idx(night.t0 + n * MIN * i / 40)])} ${i * 2.5}%`);
  s.style.background = `linear-gradient(90deg,${stops})`; $('t0').textContent = night.polar ? clock(night.t0) : `Sunset ${clock(night.set)}`; $('t1').textContent = night.polar ? clock(night.t1) : `Sunrise ${clock(night.rise)}`;
  $('now').hidden = !night.isNow;
}
function begin(keep) { // a new place or date
  step = -1; hush(); auto = playing = false; press('auto', false); press('play', false); $('play').textContent = 'Play'; fly = follow = null; sky.ill = 0; sky.pick = sky.radiant = null; sky.show = new Set();
  plan(); sky.opt.air = !night.bright && opts.air !== false; if ($('o-air')) $('o-air').checked = sky.opt.air; makeTour(); home(); strip(); panel('home');
  live = night.isNow && !keep && Date.now() > night.set + 25 * MIN; t = keep ?? (live ? Date.now() : night.d0); sky.setTime(t, night.obs);
  const lead = tour.filter(s => s.t - t < 40 * MIN).sort((a, b) => (b.w || 90) - (a.w || 90))[0] || tour[0], v = lead ? sky.h.dir(lead.o) : fromAzAlt(180, 30);
  sky.view = { az: azOf(v), alt: 31, fov: 82 }; dirty = true;
}

/* ---------- controls ---------- */
const opts = store.get('view') || {};
const LAYERS = [['lines', 'Constellation lines'], ['names', 'Names'], ['milky', 'Milky Way'], ['deep', 'Nebulae and galaxies'], ['ground', 'Land'], ['air', 'Daylight and moonlight'], ['grid', 'Height and direction grid'], ['red', 'Red light, for use outside']];
function layers() {
  const sel = el('select', { id: 'o-dark', onchange() { sky.dark = +this.value; opts.dark = sky.dark; store.set('view', opts); dirty = true; } }, ...[[6.5, 'Dark countryside'], [5.2, 'Town'], [3.8, 'City centre']].map(([v, n]) => el('option', { value: v, textContent: n })));
  sky.dark = [6.5, 5.2, 3.8].includes(opts.dark) ? opts.dark : 6.5; sel.value = sky.dark;
  $('layers').append(...LAYERS.map(([k, n]) => { if (k in opts && k !== 'red') sky.opt[k] = !!opts[k]; if (k === 'red') $('red').hidden = !opts.red;
    const box = el('input', { type: 'checkbox', id: 'o-' + k, checked: k === 'red' ? !!opts.red : sky.opt[k], onchange() { opts[k] = this.checked; if (k === 'red') $('red').hidden = !this.checked; else sky.opt[k] = this.checked; store.set('view', opts); dirty = true; } });
    return el('label', { className: 'tick' }, box, n); }), el('label', {}, 'How dark is your sky?', sel));
}
const openLayers = on => { $('layers').hidden = !on; $('view').setAttribute('aria-expanded', on); };

const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let hits = [], cur = 0;
function search() {
  const q = plain($('q').value.trim()); hits = [];
  if (q) { const rank = o => { const n = [o.type === 'star' ? o.proper : o.name, o.en, o.id && o.type === 'deep' ? o.id : '', o.type === 'star' ? o.name : ''].filter(Boolean).map(plain); return n.some(x => x === q || x === 'the ' + q) ? 0 : n.some(x => x.startsWith(q) || x.startsWith('the ' + q)) ? 1 : n.some(x => x.includes(' ' + q)) ? 2 : 9; };
    hits = objects.map(o => [rank(o) + (o.type === 'star' ? .1 + o.mag / 50 : 0), o]).filter(h => h[0] < 3).sort((a, b) => a[0] - b[0]).slice(0, 8).map(h => h[1]); }
  cur = 0; drawHits(q);
}
function drawHits(q) {
  const kind = o => o.type === 'star' ? `Star${o.con ? ' in ' + o.con.name : ''}` : o.type === 'con' ? 'Constellation' : o.type === 'deep' ? o.kind : o.body === 'Sun' || o.body === 'Moon' ? 'Solar system' : 'Planet';
  $('hits').replaceChildren(...(hits.length ? hits.map((o, i) => { const li = el('li', { id: 'hit' + i, role: 'option', onpointerdown(e) { e.preventDefault(); choose(i); } }, o.name, el('small', { textContent: kind(o) + (altOf(sky.h.dir(o)) < 0 ? ', below the horizon now' : '') })); li.setAttribute('aria-selected', i === cur); return li; }) : [el('li', { textContent: 'Nothing by that name. Try Orion, Vega or Saturn.' })]));
  $('hits').hidden = !q; $('q').setAttribute('aria-expanded', !!q); hits.length ? $('q').setAttribute('aria-activedescendant', 'hit' + cur) : $('q').removeAttribute('aria-activedescendant');
}
function choose(i) { const o = hits[i]; if (!o) return; $('q').value = ''; drawHits(''); $('q').blur(); info(o, true); }

function openWhere() { $('w-city').value = CITIES.some(c => c.name === place.name) ? place.name : ''; $('w-lat').value = place.lat; $('w-lon').value = place.lon; $('w-date').value = date || localDate(night.noon); $('err').textContent = ''; $('where').showModal(); }

function wire() {
  $('w-city').append(el('option', { value: '', textContent: 'Custom position' }), ...CITIES.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => el('option', { value: c.name, textContent: c.name })));
  $('w-city').onchange = () => { const c = CITIES.find(c => c.name === $('w-city').value); if (c) { $('w-lat').value = c.lat; $('w-lon').value = c.lon; } };
  $('w-lat').oninput = $('w-lon').oninput = () => { $('w-city').value = ''; };
  $('w-form').onsubmit = e => {
    e.preventDefault(); const num = id => { const s = $(id).value.trim().replace('−', '-').replace(',', '.'); return s === '' ? NaN : Number(s); }, lat = num('w-lat'), lon = num('w-lon'), d = $('w-date').value;
    if (!(Math.abs(lat) <= 90)) { $('err').textContent = 'Latitude must be a number from −90 to 90.'; return $('w-lat').focus(); }
    if (!(Math.abs(lon) <= 180)) { $('err').textContent = 'Longitude must be a number from −180 to 180.'; return $('w-lon').focus(); }
    if (d && !(d >= '1900-01-01' && d <= '2100-12-31')) { $('err').textContent = 'Pick a date between 1900 and 2100.'; return $('w-date').focus(); }
    const c = CITIES.find(c => c.name === $('w-city').value), tonight = localDate(night.noon);
    place = c ? { ...c } : { name: `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(1)}° ${lon < 0 ? 'W' : 'E'}`, lat: clamp(lat, -89.9, 89.9), lon, ...zoneFor(lon) };
    if (d && (date || d !== tonight)) date = d; else if (!d) date = null; store.set('place', place); $('where').close(); begin();
  };
  $('w-tonight').onclick = () => { date = null; $('where').close(); begin(); }; $('w-no').onclick = () => $('where').close();
  $('place').onclick = openWhere; $('start').onclick = () => go(0); $('next').onclick = () => go(step + 1); $('prev').onclick = () => go(step - 1); $('end').onclick = finish;
  $('auto').onclick = () => { auto = !auto; press('auto', auto); if (canTalk && speechSynthesis.speaking) autoAt = 0; else arm(); };
  $('voice').hidden = !canTalk; $('voice').onclick = () => { voice = !voice; press('voice', voice); voice ? speak() : (hush(), arm()); };
  $('s-tele').onclick = () => { const s = tour[step], on = !$('s-tele').dataset.on; teleLabel(on); if (auto) arm(); travel(s, on ? s.tele : s.fov, s.t); };
  $('i-close').onclick = closeInfo; $('i-go').onclick = () => travel({ o: sky.pick }, Math.min(sky.view.fov, 50));
  $('i-tele').onclick = () => { const o = sky.pick; travel({ o }, o.type === 'deep' ? clamp(o.w / 60 * 2.2, 1, 25) : { Moon: 1.1, Sun: 1.4, Jupiter: .32, Saturn: .03 }[o.body] || .02); };
  $('zin').onclick = () => zoomBy(.7); $('zout').onclick = () => zoomBy(1.4); $('view').onclick = () => openLayers($('layers').hidden);
  $('play').onclick = () => { playing = !playing; live = false; fly = null; press('play', playing); $('play').textContent = playing ? 'Pause' : 'Play'; };
  $('now').onclick = () => { playing = false; press('play', false); $('play').textContent = 'Play'; fly = null; live = true; dirty = true; };
  $('scrub').oninput = e => { playing = live = false; press('play', false); $('play').textContent = 'Play'; fly = null; t = night.t0 + e.target.value * MIN; dirty = true; };
  $('q').oninput = search; $('q').onblur = () => drawHits('');
  $('q').onkeydown = e => { const n = hits.length; if (e.key === 'Enter') { e.preventDefault(); choose(cur); } else if (e.key === 'Escape') { $('q').value = ''; drawHits(''); } else if (n && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); cur = (cur + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; drawHits(' '); } };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('layers').hidden) { openLayers(false); $('view').focus(); } });
  addEventListener('pointerdown', e => { if (!e.target.closest('#layers,#view')) openLayers(false); });

  // drag, pinch, wheel, tap
  const c = $('sky'), P = new Map(); let moved = 0, gap = 0;
  const mid = () => { const a = [...P.values()]; return [a.reduce((s, p) => s + p[0], 0) / a.length, a.reduce((s, p) => s + p[1], 0) / a.length, a.length > 1 ? Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) : 0]; };
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) moved = 0; gap = mid()[2]; };
  c.onpointermove = e => {
    if (!P.has(e.pointerId)) return; const a = mid(); P.set(e.pointerId, [e.clientX, e.clientY]); const b = mid(), d = Math.hypot(b[0] - a[0], b[1] - a[1]); moved += d; if (P.size < 2 && moved < 6) return;
    c.classList.add('drag'); fly = null; follow = null; sky.camera(); const k = 1 / (sky.s * D); // degrees per pixel
    look(-(b[0] - a[0]) * k / Math.max(.15, cos(sky.view.alt * D)), (b[1] - a[1]) * k);
    if (P.size > 1 && gap) { moved = 99; sky.camera(); zoomBy(gap / b[2], b[0], b[1]); gap = b[2]; } dirty = true; };
  c.onpointerup = c.onpointercancel = e => { if (!P.delete(e.pointerId)) return; c.classList.remove('drag'); gap = mid()[2]; if (e.type === 'pointerup' && !P.size && moved < 6) { const o = sky.hit(e.clientX, e.clientY); if (o) info(o); else if (!$('info').hidden) closeInfo(); } };
  c.addEventListener('wheel', e => { e.preventDefault(); sky.camera(); zoomBy(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * .0016), e.clientX, e.clientY); }, { passive: false });
  c.onkeydown = e => { const s = sky.view.fov * .12, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key]; if (m) { e.preventDefault(); fly = follow = null; look(...m); dirty = true; } else if (e.key === '+' || e.key === '=') zoomBy(.8); else if (e.key === '-') zoomBy(1.25); };
  const ro = new ResizeObserver(() => { sky.resize(); layout(); }); ro.observe($('free')); ro.observe(document.body);
}

function guess() {
  const saved = store.get('place'); if (saved && Math.abs(saved.lat) <= 90 && Math.abs(saved.lon) <= 180 && typeof saved.name === 'string') try { new Intl.DateTimeFormat('en', { timeZone: saved.tz }); return saved; } catch {}
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', now = Date.now(), off = z => { try { return tzShift(now, z); } catch { return 1e9; } };
  const c = CITIES.find(c => c.name === TZ_FIRST[tz]) || CITIES.find(c => c.tz === tz) || CITIES.find(c => c.tz.split('/')[0] === tz.split('/')[0] && off(c.tz) === off(tz)) || CITIES.find(c => off(c.tz) === off(tz) && c.lat > 20) || CITIES.find(c => c.name === 'London');
  return { ...c, guess: true };
}

build(STARS, CONSTELLATIONS);
const img = new Image(); img.onload = () => { sky.milkyWay(img); dirty = true; }; img.src = MILKY_WAY;
place = guess(); layers(); sky.resize(); wire(); begin(); layout();
requestAnimationFrame(frame); document.fonts?.ready.then(() => { dirty = true; });
window.planetarium = { sky, get state() { return { t, place, night, tour, step, objects }; } }; // for checks from the console
}
