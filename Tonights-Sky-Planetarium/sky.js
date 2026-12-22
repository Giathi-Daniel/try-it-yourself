// Sky maths and drawing. Knows nothing about the panels.
// Directions are unit vectors in the horizon frame used by Astronomy Engine: x north, y west, z up.
const D = Math.PI / 180, { sin, cos, asin, acos, atan2, sqrt, min, max, abs, PI, tan } = Math;
const clamp = (x, a, b) => min(b, max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const eqj = (ra, dec) => [cos(dec * D) * cos(ra * D), cos(dec * D) * sin(ra * D), sin(dec * D)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const fromAzAlt = (az, alt) => [cos(alt * D) * cos(az * D), -cos(alt * D) * sin(az * D), sin(alt * D)];
const altOf = v => asin(clamp(v[2], -1, 1)) / D, azOf = v => (atan2(-v[1], v[0]) / D + 360) % 360;
const slerp = (a, b, t) => {
  const w = acos(clamp(dot(a, b), -1, 1));
  if (w < 1e-7) return b;
  if (PI - w < 1e-3) b = norm([b[0] + .01, b[1] + .01, b[2]]);
  return norm(a.map((x, i) => (sin((1 - t) * w) * x + sin(t * w) * b[i]) / sin(w)));
};
// Same skyline in the shader below. Whole-number frequencies, so it joins up at north.
const hill = az => 1.5 + .7 * sin(3 * az * D + 1) + .45 * sin(7 * az * D + 2.2) + .25 * sin(17 * az * D) + .12 * sin(41 * az * D + .7);

class Horizon { // turns fixed-star vectors into horizon vectors for one place and moment
  constructor(ms, observer) {
    this.ms = ms; this.time = Astronomy.MakeTime(new Date(ms)); this.obs = observer;
    this.m = Astronomy.Rotation_EQJ_HOR(this.time, observer).rot;
  }
  turn(v) { const m = this.m; return [0, 1, 2].map(j => m[0][j] * v[0] + m[1][j] * v[1] + m[2][j] * v[2]); }
  bodyEqj(name) { const v = Astronomy.Equator(name, this.time, this.obs, false, true).vec; return [v.x, v.y, v.z]; } // au
  dir(o) { return this.turn(o.body ? norm(this.bodyEqj(o.body)) : o.v); }
}

class Sky {
  constructor(back, front) {
    this.c = front; this.x = front.getContext('2d'); this.back = back;
    this.view = { az: 180, alt: 30, fov: 75 };
    this.opt = { lines: true, names: true, milky: true, air: true, ground: true, grid: false, deep: true };
    this.dark = 6.5; this.show = new Set(); this.pick = null; this.meteors = []; this.hits = [];
    this.sprites = {}; this.free = { x: 0, y: 0, w: 1, h: 1 };
    this.initGL();
  }
  load(stars, cons, objects) {
    this.stars = stars; this.cons = cons; this.deep = objects.filter(o => o.type === 'deep'); this.bodies = objects.filter(o => o.body);
  }

  /* ---------- background: sky colour, Milky Way, land ---------- */
  initGL() {
    const g = this.g = this.back.getContext('webgl', { antialias: false, alpha: false });
    if (!g) return;
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision highp float;
uniform vec2 c;uniform float s,H,red;uniform vec3 R,U,F,sun,moon;uniform mat3 toEq;uniform sampler2D mw;uniform float sh,moonL,milky,air,ground,city;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=dot(i,vec3(1.,57.,113.));
 #define h(n) fract(sin(n)*43758.5453)
 return mix(mix(mix(h(a),h(a+1.),f.x),mix(h(a+57.),h(a+58.),f.x),f.y),mix(mix(h(a+113.),h(a+114.),f.x),mix(h(a+170.),h(a+171.),f.x),f.y),f.z);}
float fbm(vec3 p){return .5*n3(p)+.25*n3(p*2.1+7.)+.125*n3(p*4.3+3.)+.0625*n3(p*8.7);}
float hill(float a){return 1.5+.7*sin(3.*a+1.)+.45*sin(7.*a+2.2)+.25*sin(17.*a)+.12*sin(41.*a+.7);}
void main(){
 vec2 q=vec2(gl_FragCoord.x-c.x,gl_FragCoord.y-(H-c.y))/s;float r=dot(q,q);
 vec3 v=(q.x*4.*R+q.y*4.*U+(4.-r)*F)/(4.+r);
 float up=max(v.z,0.),alt=degrees(asin(clamp(v.z,-1.,1.))),az=atan(-v.y,v.x);
 float day=smoothstep(-10.,6.,sh),tw=smoothstep(-19.,-5.,sh)*(1.-smoothstep(2.,14.,sh));
 vec3 night=mix(vec3(.105,.085,.21),vec3(.026,.022,.075),pow(up,.45));
 vec3 blue=mix(vec3(.60,.74,.90),vec3(.13,.33,.68),pow(up,.4));
 vec3 col=mix(night,blue,day*day);
 vec2 sd=normalize(sun.xy+1e-5);float toward=.5+.5*dot(normalize(v.xy+1e-5),sd);
 float band=exp(-max(alt,0.)/mix(7.,16.,smoothstep(-16.,-3.,sh)));
 col+=tw*band*pow(toward,2.5)*vec3(.72,.30,.20)*mix(.35,1.,smoothstep(-16.,-4.,sh));
 col+=tw*exp(-max(alt-6.,0.)/22.)*vec3(.20,.07,.18)*(.35+.65*toward);
 col+=smoothstep(-2.,1.,sh)*pow(max(dot(v,sun),0.),300.)*vec3(.6,.5,.35);
 col+=city*exp(-max(alt,0.)/20.)*vec3(.24,.17,.16)*(1.-day)+city*.035;
 float mz=smoothstep(-1.,8.,degrees(asin(moon.z)));float md=max(dot(v,moon),0.);
 col+=moonL*mz*(1.-day)*(vec3(.028,.034,.062)+vec3(.10,.11,.15)*pow(md,24.)+vec3(.16,.16,.18)*pow(md,500.));
 if(air<.5)col=vec3(.018,.015,.05);
 vec3 e=toEq*v;vec2 uv=vec2(fract(atan(e.y,e.x)/6.2831853+.5),.5-asin(clamp(e.z,-1.,1.))/3.14159265);
 float m=texture2D(mw,uv).r;
 float cl=fbm(e*9.),dust=smoothstep(.36,.62,fbm(e*15.+4.));
 float core=pow(max(dot(e,vec3(-.0549,-.8734,-.4838)),0.),5.);
 float glow=m*(.35+1.1*cl)*(1.-.5*dust*smoothstep(.15,.6,m));
 col+=milky*glow*mix(vec3(.42,.44,.66),vec3(.80,.62,.60),core)*(.8+.8*core)*smoothstep(-1.,14.,alt+(1.-air)*90.);
 if(ground>.5){float h0=hill(az),h1=h0*.55+.4*sin(5.*az+4.)-.5;
  float px=degrees(1.2/s);
  vec3 far=mix(vec3(.052,.04,.115),vec3(.20,.24,.30),day*day)+tw*vec3(.07,.02,.05)*toward;
  vec3 near=mix(vec3(.024,.018,.058),vec3(.10,.13,.12),day*day);
  near*=mix(1.,.55,smoothstep(0.,-40.,alt));
  col=mix(far,col,smoothstep(h0-px,h0+px,alt));col=mix(near,col,smoothstep(h1-px,h1+px,alt));}
 col+=(hash(gl_FragCoord.xy)-.5)/160.;
 gl_FragColor=vec4(col,1.);}`;
    const mk = (t, src) => { const o = g.createShader(t); g.shaderSource(o, src); g.compileShader(o);
      if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); return o; };
    try {
      const p = this.p = g.createProgram(); g.attachShader(p, mk(g.VERTEX_SHADER, vs)); g.attachShader(p, mk(g.FRAGMENT_SHADER, fs)); g.linkProgram(p); g.useProgram(p);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      const a = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
      g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, 1, 1, 0, g.LUMINANCE, g.UNSIGNED_BYTE, new Uint8Array([0]));
      const u = {}; this.u = n => u[n] || (u[n] = g.getUniformLocation(p, n));
    } catch (e) { console.warn('Sky background unavailable:', e.message); this.g = null; }
    this.back.addEventListener('webglcontextlost', e => { e.preventDefault(); this.g = null; });
    this.back.addEventListener('webglcontextrestored', () => { this.initGL(); if (this.img) this.milkyWay(this.img); });
  }
  milkyWay(img) {
    this.img = img; const g = this.g; if (!g) return;
    g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, g.LUMINANCE, g.UNSIGNED_BYTE, img);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.REPEAT], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
  }
  drawBack() {
    const g = this.g, h = this.h; if (!g) return;
    const k = this.back.width / this.W, m = h.m, f = (n, ...v) => g['uniform' + v.length + 'f'](this.u(n), ...v);
    g.viewport(0, 0, this.back.width, this.back.height);
    f('c', this.cx * k, this.cy * k); f('s', this.s * k); f('H', this.back.height);
    f('R', ...this.r); f('U', ...this.up); f('F', ...this.f); f('sun', ...this.sun); f('moon', ...this.moon);
    g.uniformMatrix3fv(this.u('toEq'), false, [m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]]);
    f('sh', this.sunAlt); f('moonL', this.moonLit * smooth(-1, 25, this.view.fov)); f('air', +this.opt.air); f('ground', +this.opt.ground);
    f('city', this.opt.air ? (6.5 - this.dark) / 2.7 : 0);
    f('milky', this.opt.milky ? .95 * smooth(3.6, 6.5, this.limit0) : 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }

  /* ---------- camera ---------- */
  resize() {
    this.W = innerWidth; this.H = innerHeight; this.dpr = min(devicePixelRatio || 1, 2);
    this.c.width = this.W * this.dpr; this.c.height = this.H * this.dpr;
    const k = min(this.dpr, sqrt(2.2e6 / (this.W * this.H))); this.back.width = this.W * k; this.back.height = this.H * k;
  }
  camera() {
    const { az, alt, fov } = this.view, F = this.free;
    this.cx = F.x + F.w / 2; this.cy = F.y + F.h / 2; this.big = clamp(min(F.w, F.h) / 420, 1, 1.4); this.s = max(160, min(F.w, F.h)) / (4 * tan(fov * D / 4));
    this.f = fromAzAlt(az, alt); this.r = [-sin(az * D), -cos(az * D), 0];
    this.up = [-sin(alt * D) * cos(az * D), sin(alt * D) * sin(az * D), cos(alt * D)];
  }
  project(v) { const d = 1 + dot(v, this.f); if (d < .12) return null; const k = 2 * this.s / d; return [this.cx + dot(v, this.r) * k, this.cy - dot(v, this.up) * k]; }
  unproject(x, y) {
    const a = (x - this.cx) / this.s, b = (this.cy - y) / this.s, r = a * a + b * b, k = 1 / (4 + r);
    return this.f.map((f, i) => (4 * a * this.r[i] + 4 * b * this.up[i] + (4 - r) * f) * k);
  }
  on(p, m = 40) { return p && p[0] > -m && p[1] > -m && p[0] < this.W + m && p[1] < this.H + m; }
  visible(v) { return !this.opt.ground || altOf(v) > hill(azOf(v)); }

  /* ---------- moment ---------- */
  setTime(ms, observer) {
    if (this.h && abs(ms - this.h.ms) < 500 && observer === this.h.obs) return;
    const h = this.h = new Horizon(ms, observer), light = !this.ill || abs(ms - this.ill) > 3e5;
    if (light) this.ill = ms;
    for (const b of this.bodies) {
      b.e = h.bodyEqj(b.body); b.dist = Math.hypot(...b.e); b.now = h.turn(norm(b.e));
      if (light) { const i = Astronomy.Illumination(b.body, h.time); b.mag = i.mag; b.lit = i.phase_fraction; b.ring = i.ring_tilt; }
    }
    const get = n => this.bodies.find(b => b.body === n);
    this.sun = get('Sun').now; this.moon = get('Moon').now; this.sunAlt = altOf(this.sun);
    this.moonLit = get('Moon').lit;
  }
  limits() {
    let l = this.dark; const a = this.sunAlt;
    if (this.opt.air) { l -= 7.5 * (max(0, a + 18) / 18) ** 2; l -= 1.1 * this.moonLit ** 2 * smooth(-1, 20, altOf(this.moon)) * smooth(0, -12, a); }
    else l = 6.5;
    this.limit0 = l; this.limit = l + max(0, Math.log2(60 / this.view.fov)) * .55;
  }

  /* ---------- drawing ---------- */
  sprite(rgb) { // a star: hard core, soft halo
    if (this.sprites[rgb]) return this.sprites[rgb];
    const c = document.createElement('canvas'), n = c.width = c.height = 96, x = c.getContext('2d'), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    [[0, '255,255,255', 1], [.13, '255,255,255', 1], [.2, rgb, .75], [.32, rgb, .2], [.6, rgb, .055], [1, rgb, 0]].forEach(([p, k, a]) => g.addColorStop(p, `rgba(${k},${a})`));
    x.fillStyle = g; x.fillRect(0, 0, n, n); return this.sprites[rgb] = c;
  }
  tint(bv) { const t = [[-.1, '165,190,255'], [.15, '205,218,255'], [.5, '248,246,255'], [.9, '255,234,200'], [1.3, '255,208,160']]; for (const [b, c] of t) if (bv < b) return c; return '255,178,130'; }
  point(p, mag, rgb, a = 1) {
    const over = this.limit - mag; if (over < 0) return 0;
    const w = this.big * (4 + 3.1 * over ** 1.08); this.x.globalAlpha = a * clamp(.25 + over * .3, 0, 1);
    this.x.drawImage(this.sprite(rgb), p[0] - w / 2, p[1] - w / 2, w, w); this.x.globalAlpha = 1; return w * .16;
  }
  label(text, x, y, { size = 15, color = '#d8d0f2', font = '"Alegreya Sans",sans-serif', align = 'left', force = false } = {}) {
    const c = this.x; c.font = `${size}px ${font}`; const w = c.measureText(text).width, l = align === 'center' ? x - w / 2 : x;
    const b = [l - 3, y - size * .8, l + w + 3, y + size * .5], F = this.free;
    if (!force && this.boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) return false;
    this.boxes.push(b); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = color;
    c.shadowColor = '#0b0a1c'; c.shadowBlur = 4; c.fillText(text, l, y); c.shadowBlur = 0; return b;
  }
  segment(a, b) { // draws the part above the land
    let va = this.visible(a), vb = this.visible(b); if (!va && !vb) return;
    if (va !== vb) { let lo = 0, hi = 1; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; this.visible(slerp(a, b, m)) === va ? lo = m : hi = m; } const m = slerp(a, b, lo); va ? b = m : a = m; }
    const p = this.project(a), q = this.project(b); if (!p || !q || (!this.on(p, 0) && !this.on(q, 0) && Math.hypot(p[0] - q[0], p[1] - q[1]) < 100)) return;
    this.x.moveTo(...p); this.x.lineTo(...q);
  }
  // Screen angle from v towards another direction t
  angle(v, t) { const p = this.project(v), q = this.project(slerp(v, t, .002)); return q ? atan2(q[1] - p[1], q[0] - p[0]) : 0; }

  draw(now, still) {
    const x = this.x, h = this.h, fov = this.view.fov; this.camera(); this.limits(); this.boxes = []; this.hits = [];
    this.drawBack();
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); x.clearRect(0, 0, this.W, this.H);
    if (!this.g) { x.fillStyle = this.opt.air && this.sunAlt > -8 ? '#3b4f86' : '#0d0b20'; x.fillRect(0, 0, this.W, this.H); }
    if (this.opt.grid) this.grid();
    if (this.opt.deep) for (const o of this.deep) this.glow(o);

    // constellation lines
    const fade = clamp((this.limit0 - 1) / 3, 0, 1) * smooth(3, 12, fov);
    for (const pass of [0, 1]) {
      x.beginPath();
      for (const c of this.cons) { if (this.show.has(c.id) !== !!pass || (!pass && !this.opt.lines)) continue; for (const l of c.lines) for (let i = 1; i < l.length; i++) this.segment(h.turn(l[i - 1]), h.turn(l[i])); }
      x.lineWidth = pass ? 1.8 : 1; x.strokeStyle = pass ? `rgba(255,157,146,${.85 * smooth(1.5, 6, fov)})` : `rgba(150,140,215,${.42 * fade})`; x.stroke();
    }

    // stars
    const m = h.m, f = this.f, named = [];
    for (const o of this.stars) {
      if (o.mag > this.limit) break;
      const [a, b, c] = o.v, vx = m[0][0] * a + m[1][0] * b + m[2][0] * c, vy = m[0][1] * a + m[1][1] * b + m[2][1] * c, vz = m[0][2] * a + m[1][2] * b + m[2][2] * c;
      if (vx * f[0] + vy * f[1] + vz * f[2] < -.6 || (this.opt.ground && vz < .001)) continue;
      const v = [vx, vy, vz], p = this.project(v); if (!this.on(p, 20) || (vz < .07 && !this.visible(v))) continue;
      const low = this.opt.air ? clamp(.35 + vz * 3, 0, 1) : 1;
      const tw = still || !this.opt.air ? 1 : 1 - .28 * (1 - min(1, vz * 1.3)) * (.5 + .5 * sin(now * .009 + a * 900));
      const r = this.point(p, o.mag, o.rgb, low * tw); this.hits.push([o, p, r]);
      if (o.proper || fov < 20 && o.name) named.push([o, p, r]);
    }

    for (const o of this.bodies.slice().sort((a, b) => b.dist - a.dist)) this.body(o);
    this.shoot(now, still);

    if (this.pick) { const v = h.dir(this.pick), p = this.project(v);
      if (this.on(p) && this.pick.type !== 'con' && (this.pick.px || 0) < 40) { const r = max(15, (this.pick.px || 0) + 8); x.strokeStyle = '#ff9d92'; x.lineWidth = 1.6; x.beginPath(); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .35; x.moveTo(p[0] + r * cos(a), p[1] + r * sin(a)); x.arc(p[0], p[1], r, a, a + .87); } x.stroke();
        this.label(this.pick.name, p[0] + r + 5, p[1], { size: 17, color: '#fff', force: true }); } }
    this.compass();
    if (this.opt.names) {
      for (const [o, p, r] of named) { if (o !== this.pick && o.mag < clamp(3.6 - fov / 38, 1.3, 6) && o.mag < this.limit - 1) this.label(o.name, p[0] + r + 6, p[1] + 1); }
      if (fov > 14 && fade > .1) for (const c of this.cons) {
        const lit = this.show.has(c.id); if (!lit && c.rank > (fov > 70 ? 1 : 2) && fov > 40) continue;
        const v = h.turn(c.v), p = this.project(v); if (!this.on(p, 0) || !this.visible(v)) continue;
        const b = this.label(c.name, p[0], p[1], { size: lit ? 20 : 17, font: 'Marcellus,serif', align: 'center', color: lit ? '#ffc4bd' : `rgba(176,166,232,${.9 * fade})` });
        if (b) this.hits.push([c, [(b[0] + b[2]) / 2, p[1]], 6]);
      }
    }
  }
  glow(o) {
    const v = this.h.turn(o.v), p = this.project(v); if (!this.visible(v) || o.mag > this.limit + .3) return;
    const k = this.s * D / 60, w = max(o.w * k, 9), hh = max(o.hh * k, 9); if (!this.on(p, w)) return;
    const x = this.x, a = clamp((this.limit - o.mag + .4) * .22, .08, .6) * (o.kind.startsWith('Open') || o.kind.startsWith('Pair') ? .45 : 1), north = this.angle(v, this.h.turn([0, 0, 1]));
    x.save(); x.translate(...p); x.rotate(north - o.tilt * D); x.scale(w / 2, hh / 2);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); [[0, 1], [.12, .75], [.4, .28], [1, 0]].forEach(([s, q]) => g.addColorStop(s, `rgba(${o.rgb},${a * q})`));
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore();
    o.px = min(w, hh) / 2; this.hits.push([o, p, min(20, o.px)]);
    if (this.opt.names && o !== this.pick && fov2(this.view.fov, o)) this.label(o.name, p[0] + min(w / 2, 60) + 5, p[1], { color: '#b9c3ee' });
  }
  body(o) {
    const v = o.now, p = this.project(v); if (!this.on(p, 200) || !this.visible(v)) return;
    const x = this.x, moon = o.body === 'Moon', sun = o.body === 'Sun', real = asin(o.km / (o.dist * 149597870.7)) * this.s;
    if (!moon && !sun && o.mag > this.limit || moon && o.lit < .01 && this.sunAlt > -6) return;
    let r = max(real, moon || sun ? 9 : 0);
    if (r < 2.5) r = this.point(p, o.mag, o.rgb);
    else {
      const north = this.angle(v, this.h.turn(o.axis())), toSun = this.angle(v, this.sun);
      if (!sun && !moon) { x.globalAlpha = .5; const w = r * 5; x.drawImage(this.sprite(o.rgb), p[0] - w / 2, p[1] - w / 2, w, w); x.globalAlpha = 1; }
      if (sun) { const g = x.createRadialGradient(...p, r * .5, ...p, r * 5); g.addColorStop(0, '#fff6e0'); g.addColorStop(.12, 'rgba(255,226,180,.5)'); g.addColorStop(1, 'rgba(255,200,150,0)'); x.fillStyle = g; x.fillRect(p[0] - r * 5, p[1] - r * 5, r * 10, r * 10); }
      x.save(); x.translate(...p);
      if (o.ring != null) { this.rings(o, r, north); }
      else { x.save(); x.beginPath(); x.arc(0, 0, r, 0, 7); x.clip(); this.disc(o, r, north); x.restore(); }
      if (!sun && o.ring == null) { // night side
        const c = 2 * o.lit - 1; x.rotate(toSun); x.beginPath();
        for (let i = 0; i <= 32; i++) { const a = -PI / 2 - i * PI / 32; x.lineTo(r * 1.01 * cos(a), r * 1.01 * sin(a)); }
        for (let i = 0; i <= 32; i++) { const a = PI / 2 - i * PI / 32; x.lineTo(-c * r * cos(a), r * 1.01 * sin(a)); }
        x.fillStyle = `rgba(15,13,36,${this.opt.air ? .1 + .85 * smooth(-1, -10, this.sunAlt) : .95})`; x.fill();
      }
      x.restore();
      if (o.body === 'Jupiter') this.galilean(o, r);
    }
    o.px = r; this.hits.push([o, p, max(r, 5) + 6]);
    if (o !== this.pick && (this.opt.names || moon) && (moon || sun || o.mag < 3 || this.view.fov < 40)) this.label(o.name, p[0] + r + 7, p[1], { size: 16, color: '#ffe6d6' });
  }
  moonFace() { // painted once: lava plains with ragged shores, highland mottling, bright ray craters. North up.
    if (this.face) return this.face;
    const n = 420, c = this.face = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
    const h = (i, j) => { const s = sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
    const noise = (a, b) => { const i = Math.floor(a), j = Math.floor(b), u = smooth(0, 1, a - i), v = smooth(0, 1, b - j); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
    const fbm = (a, b) => .5 * noise(a, b) + .25 * noise(a * 2, b * 2) + .125 * noise(a * 4, b * 4) + .0625 * noise(a * 8, b * 8);
    const seas = [[-.33, -.5, .29, .25], [.2, -.45, .18, .17], [.37, -.13, .23, .18], [.7, -.29, .08, .12], [.62, .08, .12, .2], [.42, .26, .1, .1], [-.66, -.22, .2, .34], [-.5, .06, .24, .2], [-.18, .3, .2, .15], [-.52, .38, .1, .1], [0, -.79, .42, .045], [.04, -.08, .13, .1]];
    const rays = [[-.14, .69, .55], [-.33, -.16, .22], [-.61, -.14, .16], [-.66, -.4, .1]];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = i / n * 2 - 1, v = j / n * 2 - 1, d = u * u + v * v, k = (j * n + i) * 4; if (d > 1) continue;
      const wu = u + (fbm(u * 5 + 9, v * 5) - .47) * .22, wv = v + (fbm(u * 5, v * 5 + 30) - .47) * .22; let sea = 0;
      for (const [a, b, w, e] of seas) sea = max(sea, smooth(1.25, .8, sqrt(((wu - a) / w) ** 2 + ((wv - b) / e) ** 2)));
      let l = 216 + 46 * (fbm(u * 16, v * 16) - .47) - sea * (74 - 40 * (fbm(u * 9 + 4, v * 9) - .47));
      for (const [a, b, len] of rays) { const q = Math.hypot(u - a, v - b), g = atan2(v - b, u - a); l += 40 * smooth(.05, .02, q) + 34 * smooth(len, .03, q) * smooth(.45, .75, noise(g * 5 + 20, a * 9)); }
      l *= .8 + .2 * sqrt(1 - d); im.data.set([min(255, l), min(255, l * .985), min(255, l * .965), 255], k);
    }
    x.putImageData(im, 0, 0); return c;
  }
  disc(o, r, north) {
    const x = this.x; x.fillStyle = `rgb(${o.rgb})`; x.fillRect(-r, -r, 2 * r, 2 * r); x.save(); x.rotate(north + PI / 2);
    if (o.body === 'Moon') x.drawImage(this.moonFace(), -r, -r, 2 * r, 2 * r);
    if (o.body === 'Jupiter') { x.fillStyle = 'rgba(158,98,72,.6)'; for (const [y, h] of [[-.42, .1], [-.2, .16], [.12, .18], [.45, .09]]) x.fillRect(-r, y * r, 2 * r, h * r); x.fillStyle = 'rgba(190,92,70,.8)'; x.beginPath(); x.ellipse(.35 * r, .38 * r, .17 * r, .1 * r, 0, 0, 7); x.fill(); }
    if (o.body === 'Mars') { x.fillStyle = '#f7ece4'; x.beginPath(); x.ellipse(0, -.95 * r, .4 * r, .14 * r, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(110,50,40,.45)'; x.beginPath(); x.ellipse(.1 * r, .15 * r, .6 * r, .18 * r, .2, 0, 7); x.fill(); }
    x.restore();
  }
  rings(o, r, north) {
    const x = this.x, q = max(.015, abs(sin(o.ring * D))); x.rotate(north + PI / 2);
    const ball = () => { const g = x.createLinearGradient(0, -r, 0, r); ['#cdb489', '#f0dcb0', '#fbeccb', '#ecd5a4', '#c4a97e'].forEach((c, i) => g.addColorStop(i / 4, c)); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, r, r * .92, 0, 0, 7); x.fill(); };
    ball();
    for (const [a, w, c] of [[2.15, .22, '#d8c6a2'], [1.75, .42, '#f1e2c2'], [1.38, .2, 'rgba(160,145,125,.45)']]) { x.save(); x.scale(1, q); x.strokeStyle = c; x.lineWidth = w * r; x.beginPath(); x.arc(0, 0, a * r, 0, 7); x.stroke(); x.restore(); }
    x.save(); x.beginPath(); o.ring > 0 ? x.rect(-r * 1.1, -r * 1.1, 2.2 * r, 1.1 * r) : x.rect(-r * 1.1, 0, 2.2 * r, 1.1 * r); x.clip(); ball(); x.restore(); // the far half of the rings passes behind
  }
  galilean(o, r) {
    if (this.view.fov > 3) return;
    const j = Astronomy.JupiterMoons(this.h.time.AddDays(-o.dist * 499.005 / 86400)), c = this.project(o.now);
    for (const n of ['io', 'europa', 'ganymede', 'callisto']) {
      const s = j[n], v = this.h.turn(norm([o.e[0] + s.x, o.e[1] + s.y, o.e[2] + s.z])), p = this.project(v);
      if (dot([s.x, s.y, s.z], o.e) > 0 && Math.hypot(p[0] - c[0], p[1] - c[1]) < r) continue;
      this.x.drawImage(this.sprite('255,240,215'), p[0] - 9, p[1] - 9, 18, 18);
      if (this.opt.names) this.label(n[0].toUpperCase() + n.slice(1), p[0], p[1] + 17, { size: 14, align: 'center' });
    }
  }
  grid() {
    const x = this.x; x.strokeStyle = 'rgba(150,160,230,.28)'; x.lineWidth = 1; x.beginPath();
    for (let a = 0; a < 360; a += 30) for (let e = 0; e < 90; e += 5) this.segment(fromAzAlt(a, e), fromAzAlt(a, e + 5));
    for (let e = 15; e < 90; e += 15) for (let a = 0; a < 360; a += 5) this.segment(fromAzAlt(a, e), fromAzAlt(a + 5, e)); x.stroke();
    for (let e = 15; e < 90; e += 15) { const p = this.project(fromAzAlt(this.view.az, e)); if (this.on(p, 0)) this.label(e + '°', p[0] + 3, p[1] - 9, { size: 13 }); }
  }
  compass() {
    ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest'].forEach((n, i) => {
      const p = this.project(fromAzAlt(i * 45, -1.2)); if (!this.on(p, 0) || (this.view.fov < 4)) return;
      this.label(n, p[0], p[1] + 14, { size: i % 2 ? 15 : 19, font: 'Marcellus,serif', align: 'center', color: i % 2 ? '#a89fcf' : '#ffb9b0', force: true });
    });
  }
  /* ---------- meteors ---------- */
  shoot(now, still) {
    const x = this.x, s = this.radiant; if (!s) { this.meteors = []; return; }
    if (still && !this.meteors.length) for (let i = 0; i < 6; i++) this.meteors.push(this.meteor(now, i));
    if (!still && now > (this.nextShot || 0)) { this.meteors.push(this.meteor(now, Math.random() * 6)); this.nextShot = now + 500 + Math.random() * 1900; }
    const rad = this.h.turn(s); x.lineCap = 'round';
    this.meteors = this.meteors.filter(m => still || now - m.t < 900);
    for (const m of this.meteors) {
      const k = still ? .55 : (now - m.t) / 900, head = m.d + m.len * k, tail = max(m.d, head - m.len * .55), a = still ? .7 : sin(PI * k);
      const at = d => norm(rad.map((c, i) => c * cos(d * D) + m.dir[i] * sin(d * D))), A = at(tail), B = at(head), p = this.project(A), q = this.project(B);
      if (!p || !q || !this.visible(A) || !this.visible(B)) continue;
      const g = x.createLinearGradient(...p, ...q); g.addColorStop(0, 'rgba(255,220,210,0)'); g.addColorStop(1, `rgba(255,248,240,${a})`);
      x.strokeStyle = g; x.lineWidth = 2; x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke();
    }
    x.lineCap = 'butt';
  }
  meteor(t, i) {
    const rad = this.h.turn(this.radiant), a = i * 1.047, u = norm([-rad[1], rad[0], 1e-6]), w = [rad[1] * u[2] - rad[2] * u[1], rad[2] * u[0] - rad[0] * u[2], rad[0] * u[1] - rad[1] * u[0]];
    return { t, d: 9 + (i * 7.3 % 1) * 16, len: 9 + (i * 3.7 % 1) * 9, dir: u.map((c, j) => c * cos(a) + w[j] * sin(a)) };
  }
  hit(x, y) {
    let best = null, q = 1e9;
    for (const [o, p, r] of this.hits) { const d = Math.hypot(p[0] - x, p[1] - y); if (d > max(24, r)) continue; const s = d + (o.mag ?? 4) * 2.2 + (o.type === 'con' ? 8 : 0); if (s < q) q = s, best = o; }
    return best;
  }
}
const fov2 = (fov, o) => fov < (o.mag < 3.5 ? 65 : 38);
