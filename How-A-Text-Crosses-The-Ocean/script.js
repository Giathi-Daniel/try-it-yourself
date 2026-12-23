// The whole film is one function of time: draw(T) sets every object from T alone, so you can pause, scrub or
// jump anywhere. A classic script with a dynamic import, so it also runs when you just open the file.
(async () => {
const $ = id => document.getElementById(id), film = new URLSearchParams(location.search).has('film');
let THREE, post;
try {
  THREE = await import('three');
  const [a, b, c, d, e] = await Promise.all(['postprocessing/EffectComposer', 'postprocessing/RenderPass', 'postprocessing/UnrealBloomPass', 'postprocessing/OutputPass', 'geometries/RoundedBoxGeometry'].map(m => import(`three/addons/${m}.js`)));
  post = { ...a, ...b, ...c, ...d, ...e };
} catch (e) { console.error(e); $('say').textContent = 'Three.js did not load. Check your connection and reload the page.'; return; }
await document.fonts.load('800 40px Archivo').catch(() => {});
if (film) document.body.classList.add('film');

/* ---------- small maths ---------- */
const { sin, cos, PI, min, max, floor, abs, exp, sqrt } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
const pop = x => { x = clamp(x); return x === 0 ? 0 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; };
const rnd = n => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
const HOT = new THREE.Color('#ff7a45'), ICE = new THREE.Color('#5fdcff'), INK = new THREE.Color('#eefaf8'), DIM = new THREE.Color('#0d4250');
const glow = (c, k) => c.clone().multiplyScalar(k);

/* ---------- renderer ---------- */
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const cam = new THREE.PerspectiveCamera(40, 1, .02, 400), world = {};
const target = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 });
const comp = new post.EffectComposer(R, target), pass = new post.RenderPass(new THREE.Scene(), cam), bloom = new post.UnrealBloomPass(new THREE.Vector2(256, 256), .62, .55, 1);
comp.addPass(pass); comp.addPass(bloom); comp.addPass(new post.OutputPass());
let W = 1, H = 1;
function size() { W = innerWidth; H = innerHeight; const d = min(devicePixelRatio || 1, film ? 3 : 1.75); R.setPixelRatio(d); R.setSize(W, H, false); comp.setPixelRatio(d); comp.setSize(W, H); cam.aspect = W / H; cam.fov = W < H ? 62 : 40; cam.updateProjectionMatrix(); }
const look = (p, t, up = V(0, 1, 0)) => { cam.up.copy(up); cam.position.copy(p); cam.lookAt(t); cam.updateMatrixWorld(); };

/* ---------- labels ---------- */
let slot = 0; const slots = [];
function label(text, small, p, a = 1, dx = 12, dy = -10) { // text pinned to a 3D point
  if (a < .02) return; const q = p.clone().project(cam); if (q.z > 1) return;
  const e = slots[slot] || (slots[slot] = $('labels').appendChild(document.createElement('div'))); slot++;
  const key = text + '|' + (small || ''); if (e.dataset.k !== key) { e.dataset.k = key; e.textContent = text; if (small) e.append(Object.assign(document.createElement('small'), { textContent: small })); }
  e.style.opacity = a; e.style.transform = `translate(${((q.x + 1) / 2 * W + dx).toFixed(1)}px,${((1 - q.y) / 2 * H + dy).toFixed(1)}px)`;
}
const plates = new Map();
function plate(text, h, color = '#eefaf8', font = '700 120px Archivo') { // text as a flat 3D object
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = font; c.width = Math.ceil(x.measureText(text).width) + 24; c.height = 160;
  x.font = font; x.textBaseline = 'middle'; x.fillStyle = color; x.fillText(text, 12, 84);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(h * c.width / c.height, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
}
const show = (m, a) => { m.visible = a > .01; m.material.opacity = a; };
const shader = (vertexShader, fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...o });

/* ---------- the globe ---------- */
const ll = (lat, lon, r = 1) => { const a = lat * PI / 180, b = lon * PI / 180; return V(r * cos(a) * sin(b), r * sin(a), r * cos(a) * cos(b)); };
const KM = 6371, C = 299792.458, GLASS = C / 1.468;
const arc = (a, b, n) => { const w = a.angleTo(b); return Array.from({ length: n + 1 }, (_, i) => a.clone().multiplyScalar(sin((1 - i / n) * w) / sin(w)).addScaledVector(b, sin(i / n * w) / sin(w))); };
function chain(pts) { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) o.push(...arc(pts[i - 1], pts[i], max(2, Math.ceil(pts[i - 1].angleTo(pts[i]) * 24))).slice(1)); return o; }
const EDGES = CABLES.map(([a, b, ...via]) => { const p = chain([CITIES[a], ...via, CITIES[b]].map(c => ll(...c))); let km = 0; for (let i = 1; i < p.length; i++) km += p[i - 1].angleTo(p[i]) * KM; return { a, b, p, km }; });
function findRoute(from, to) { // Dijkstra: shortest way along the cables
  const dist = { [from]: 0 }, prev = {}, todo = new Set(Object.keys(CITIES));
  while (todo.size) {
    let u = null; for (const n of todo) if (n in dist && (u === null || dist[n] < dist[u])) u = n;
    if (u === null || u === to) break; todo.delete(u);
    for (const e of EDGES) { const v = e.a === u ? e.b : e.b === u ? e.a : null; if (v && dist[u] + e.km < (dist[v] ?? Infinity)) { dist[v] = dist[u] + e.km; prev[v] = [u, e]; } }
  }
  const stops = [to], legs = []; for (let n = to; prev[n]; n = prev[n][0]) { stops.unshift(prev[n][0]); legs.unshift(prev[n][1].a === n ? prev[n][1].p.slice().reverse() : prev[n][1].p); }
  const pts = [legs[0][0], ...legs.flatMap(l => l.slice(1))], cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i - 1].angleTo(pts[i]) * KM);
  return { stops, pts, cum, km: dist[to], at(f) { const d = clamp(f) * this.km; let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const k = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return pts[i - 1].clone().lerp(pts[i], k).normalize(); },
    share: n => { const q = ll(...CITIES[n]); let b = 0; pts.forEach((p, i) => { if (p.distanceTo(q) < pts[b].distanceTo(q)) b = i; }); return cum[b] / dist[to]; } };
}
const tube = (pts, r, radial = 5) => { const c = new THREE.CatmullRomCurve3(pts.map(p => p.clone().multiplyScalar(1.004)), false, 'centripetal'); return new THREE.TubeGeometry(c, pts.length * 4, r, radial, false); };
const G = world.globe = new THREE.Scene(); G.background = new THREE.Color('#010a10');
const uT = { value: 0 }, sun = V(-.55, .5, .75).normalize(), uSun = { value: sun };
const NV = 'varying vec3 n,w;varying vec2 u;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;u=uv;gl_Position=projectionMatrix*viewMatrix*q;}';
G.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), shader(NV, `varying vec3 n,w;uniform vec3 s;void main(){vec3 v=normalize(cameraPosition-w);float f=pow(1.-clamp(dot(n,v),0.,1.),3.);float d=.5+.5*dot(n,s);
 vec3 c=mix(vec3(.002,.018,.032),vec3(.005,.07,.10),d*d);float h=pow(clamp(dot(normalize(v+s),n),0.,1.),90.);gl_FragColor=vec4(c+f*vec3(.02,.30,.36)*(.3+d)+h*vec3(.015,.06,.07),1.);}`, { s: uSun })));
G.add(new THREE.Mesh(new THREE.SphereGeometry(1.16, 64, 48), shader(NV, 'varying vec3 n,w;uniform vec3 s;void main(){vec3 v=normalize(cameraPosition-w);float k=clamp(dot(n,-v),0.,1.);gl_FragColor=vec4(vec3(.04,.50,.60)*pow(k,4.2)*2.4*(.35+.65*(.5+.5*dot(n,s))),1.);}', { s: uSun }, { side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })));
{ // land
  const p = []; let i = 0; for (const t of LAND.split(' ')) { const [g, n] = t.split('*').map(s => parseInt(s, 36)); for (let k = 0; k < (n || 1); k++) { i += g; const y = 1 - 2 * (i + .5) / 46000, lon = (i * 137.50776405) % 360 - 180; p.push(...ll(Math.asin(y) * 180 / PI, lon, 1.002).toArray()); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  world.land = new THREE.Points(g, shader('uniform float k;uniform vec3 s;varying float d,f;void main(){vec4 q=viewMatrix*vec4(position,1.);vec3 n=normalize(position);d=.5+.5*dot(n,s);f=max(dot(n,normalize(cameraPosition-position)),0.);gl_PointSize=k/-q.z*(.45+.55*f);gl_Position=projectionMatrix*q;}',
    'varying float d,f;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(mix(vec3(.03,.20,.21),vec3(.34,.72,.62),d*d)*(.35+.65*f),1.);}', { k: { value: 1 }, s: uSun })); G.add(world.land);
}
{ // stars
  const p = []; for (let i = 0; i < 1500; i++) { const y = 2 * rnd(i) - 1, a = rnd(i + 5000) * 2 * PI, r = sqrt(1 - y * y); p.push(90 * r * cos(a), 90 * y, 90 * r * sin(a)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#7fb4bd', size: 1.6, sizeAttenuation: false, transparent: true, opacity: .7 })));
}
const uDim = { value: 1 };
for (const [i, e] of EDGES.entries()) G.add(new THREE.Mesh(tube(e.p, .0022, 4), shader(NV, 'varying vec2 u;uniform float t,L,o,dim;void main(){float a=fract(u.x*L-t*.42+o),b=fract((1.-u.x)*L-t*.36+o*3.);float p=min(pow(a,16.)+pow(b,16.),2.);gl_FragColor=vec4((vec3(.02,.24,.30)+p*vec3(.7,2.9,3.4))*dim,1.);}', { t: uT, L: { value: max(1, Math.round(e.km / 2200)) }, o: { value: rnd(i + 40) }, dim: uDim })));
const pins = new THREE.InstancedMesh(new THREE.SphereGeometry(.0085, 12, 8), new THREE.MeshBasicMaterial({ color: glow(INK, .9) }), Object.keys(CITIES).length);
Object.values(CITIES).forEach((c, i) => pins.setMatrixAt(i, new THREE.Matrix4().setPosition(ll(...c, 1.006)))); G.add(pins);
const routeMat = shader(NV, 'varying vec2 u;uniform float h,a;void main(){if(u.x>h||a<.01)discard;float d=h-u.x;gl_FragColor=vec4(vec3(1.5,.42,.16)*(.55+3.2*exp(-d*26.)),1.);}', { h: { value: 0 }, a: { value: 1 } });
const routeMesh = new THREE.Mesh(new THREE.BufferGeometry(), routeMat); G.add(routeMesh);
const ball = (r, c) => new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({ color: c, toneMapped: true }));
const head = ball(.015, glow(HOT, 7)); G.add(head);
const sat = new THREE.Group(); { // satellite
  const m = c => new THREE.MeshBasicMaterial({ color: c }); sat.add(new THREE.Mesh(new THREE.BoxGeometry(.12, .16, .12), m('#c9d8d6')));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.BoxGeometry(.13, .13, .008), m(i % 2 ? '#1d6f92' : '#195f80')); q.position.x = s * (.15 + i * .14); sat.add(q); }
  const d = new THREE.Mesh(new THREE.SphereGeometry(.07, 20, 10, 0, 2 * PI, 0, 1.1), new THREE.MeshBasicMaterial({ color: '#f2f7f5', side: THREE.DoubleSide })); d.position.y = -.15; sat.add(d); G.add(sat);
}
const beam = new THREE.Mesh(new THREE.BufferGeometry(), shader(NV, 'varying vec2 u;uniform float h;void main(){float d=h-u.x;gl_FragColor=vec4(d<0.?vec3(.015,.10,.13):vec3(.25,1.1,1.4)*(.5+3.*exp(-d*22.)),1.);}', { h: { value: 0 } })); G.add(beam);
const beamHead = ball(.03, glow(ICE, 5)); G.add(beamHead);

/* ---------- the lab: phone, bits, lock, packet, laser ---------- */
const B = world.lab = new THREE.Scene(); B.fog = new THREE.Fog('#0b4350', 14, 40);
B.add(new THREE.Mesh(new THREE.SphereGeometry(120, 32, 24), shader('varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec3 p;void main(){float h=p.y;vec3 c=mix(vec3(.010,.095,.125),vec3(.001,.016,.028),smoothstep(-.05,.55,abs(h+.1)));gl_FragColor=vec4(c+vec3(.02,.055,.06)*exp(-abs(h+.12)*9.),1.);}', {}, { side: THREE.BackSide, depthWrite: false })));
B.add(new THREE.HemisphereLight('#bff4ff', '#04202c', 1.5)); const key = new THREE.DirectionalLight('#fff1e4', 2.6); key.position.set(-4, 7, 8); B.add(key); const rim = new THREE.DirectionalLight('#38d3ff', 2.2); rim.position.set(6, 2, -6); B.add(rim);
{ // floor of faint dots
  const p = []; for (let x = -30; x <= 60; x++) for (let z = -16; z <= 8; z++) p.push(x * .8, -3.1, z * .8);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); B.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#7fe0e6', size: .055 })));
}
const phone = new THREE.Group(), screen = Object.assign(document.createElement('canvas'), { width: 480, height: 980 }), sctx = screen.getContext('2d'), stex = new THREE.CanvasTexture(screen); stex.colorSpace = THREE.SRGBColorSpace; stex.anisotropy = 8;
phone.add(new THREE.Mesh(new post.RoundedBoxGeometry(2.3, 4.6, .26, 6, .13), new THREE.MeshStandardMaterial({ color: '#e8f4f2', metalness: .3, roughness: .35 })));
{ const s = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 4.33), new THREE.MeshBasicMaterial({ map: stex, transparent: true, toneMapped: false })); s.position.z = .134; phone.add(s); } B.add(phone);
let screenKey = '';
function drawPhone(name, bubbles, typed) {
  const k = JSON.stringify([name, bubbles, typed]); if (k === screenKey) return; screenKey = k;
  const x = sctx; x.clearRect(0, 0, 480, 980); x.fillStyle = '#e9f7f5'; x.beginPath(); x.roundRect(0, 0, 480, 980, 46); x.fill(); x.save(); x.clip();
  x.fillStyle = '#0f5a69'; x.fillRect(0, 0, 480, 130); x.fillStyle = '#fff'; x.font = '700 40px Archivo'; x.fillText(name, 34, 92);
  let y = 180; for (const [mine, t] of bubbles) { x.font = '600 52px Archivo'; const w = x.measureText(t).width + 60, l = mine ? 480 - 28 - w : 28; x.fillStyle = mine ? '#ff8a5c' : '#c9e6e4'; x.beginPath(); x.roundRect(l, y, w, 96, 34); x.fill(); x.fillStyle = '#0a2630'; x.fillText(t, l + 30, y + 66); y += 120; }
  x.fillStyle = '#cfe6e4'; x.fillRect(0, 850, 480, 130); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(24, 872, 340, 80, 40); x.fill(); x.fillStyle = '#0a2630'; x.font = '500 46px Archivo'; x.fillText(typed, 56, 928);
  x.fillStyle = '#ff8a5c'; x.beginPath(); x.arc(418, 912, 40, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(404, 892); x.lineTo(438, 912); x.lineTo(404, 932); x.fill(); x.restore(); stex.needsUpdate = true;
}
const MAXBITS = 8 * 32, cubes = new THREE.InstancedMesh(new post.RoundedBoxGeometry(.32, .32, .32, 3, .05), shader(
  'varying vec3 n,c,w;void main(){mat4 m=modelMatrix*instanceMatrix;n=normalize(mat3(m)*normal);vec4 q=m*vec4(position,1.);w=q.xyz;c=instanceColor;gl_Position=projectionMatrix*viewMatrix*q;}',
  'varying vec3 n,c,w;void main(){vec3 N=normalize(n),v=normalize(cameraPosition-w);float l=max(dot(N,normalize(vec3(-.45,.75,.8))),0.),f=pow(1.-clamp(dot(N,v),0.,1.),3.);gl_FragColor=vec4(c*(.42+.75*l)+f*vec3(.05,.30,.36),1.);}', {}), MAXBITS);
cubes.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXBITS * 3), 3); cubes.frustumCulled = false; B.add(cubes);
const lock = new THREE.Group(), brass = new THREE.MeshStandardMaterial({ color: '#ffb08f', metalness: .55, roughness: .28 }); lock.add(new THREE.Mesh(new post.RoundedBoxGeometry(1.5, 1.2, .5, 5, .14), brass));
const shackle = new THREE.Group(); shackle.add(new THREE.Mesh(new THREE.TorusGeometry(.45, .1, 14, 40, PI), new THREE.MeshStandardMaterial({ color: '#d9eeee', metalness: .8, roughness: .22 })));
for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .6, 14), shackle.children[0].material); l.position.set(s * .45, -.3, 0); shackle.add(l); } lock.add(shackle);
{ const h = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .06, 24), new THREE.MeshBasicMaterial({ color: '#2b1008' })); h.rotation.x = PI / 2; h.position.set(0, .06, .25); const s = new THREE.Mesh(new THREE.BoxGeometry(.1, .32, .06), h.material); s.position.set(0, -.12, .25); lock.add(h, s); } B.add(lock);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(.06, 5.2), new THREE.MeshBasicMaterial({ color: glow(ICE, 3), transparent: true })); B.add(wall);
const shells = [0, 1].map(i => { const g = new THREE.Group(), s = [4.6, 3.7, 2.1].map((v, k) => v + i * [1.1, 1.25, .7][k]), geo = new THREE.BoxGeometry(...s); g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i ? '#ff8a5c' : '#5fdcff', transparent: true, depthWrite: false, side: THREE.DoubleSide })), new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: glow(i ? HOT : ICE, 1.5), transparent: true }))); B.add(g); return g; });
const LASER = 6, fibreEnd = new THREE.Group(); { // glass thread the bits fly into
  const L = 60, glass = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, L, 48, 1, true), shader(NV, 'varying vec3 n,w;void main(){vec3 v=normalize(cameraPosition-w);float f=pow(1.-clamp(abs(dot(normalize(n),v)),0.,1.),2.2);gl_FragColor=vec4(vec3(.10,.75,.92)*f*1.1+vec3(.004,.03,.04),1.);}', {}, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  glass.rotation.z = PI / 2; glass.position.x = L / 2; const ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .025, 10, 64), new THREE.MeshBasicMaterial({ color: glow(ICE, 2) })); ring.rotation.y = PI / 2; fibreEnd.add(glass, ring); fibreEnd.position.x = LASER; B.add(fibreEnd);
}

/* ---------- inside the glass ---------- */
const F = world.fibre = new THREE.Scene(); F.background = new THREE.Color('#010b12');
const bend = z => V(1.7 * sin(z * .045) + .9 * sin(z * .021 + 1), 1.1 * sin(z * .033 + 2), z), FLEN = 260;
{ class P extends THREE.Curve { getPoint(t) { return bend(t * FLEN); } }
  F.add(new THREE.Mesh(new THREE.TubeGeometry(new P(), 420, 1.5, 40), shader(NV, `varying vec3 n,w;varying vec2 u;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){float a=u.y*6.2832;vec2 q=vec2(cos(a),sin(a))*2.6;float s=sn(vec2(q.x*4.+q.y*2.,u.x*46.))*sn(vec2(q.y*5.,u.x*17.+4.));float d=length(cameraPosition-w);
  float line=pow(sn(vec2(q.x*9.+3.,q.y*9.+u.x*6.)),7.);float ring=pow(.5+.5*sin(u.x*1040.),60.);
  vec3 c=mix(vec3(.002,.035,.055),vec3(.004,.13,.18),min(s*1.3,1.))+line*vec3(.05,.42,.55)+ring*vec3(.01,.11,.13);
  float g=0.;for(int i=0;i<3;i++){float z=u.x*${FLEN}.-t*(34.+0.)-float(i)*0.;g+=exp(-pow(mod(z+float(i)*7.,21.)-10.,2.)*.35);}
  c+=g*vec3(.34,.075,.02)*(.15+s);gl_FragColor=vec4(c*exp(-d*.024),1.);}`, { t: uT }, { side: THREE.BackSide })));
}
const pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff' }), 64); pulses.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(192), 3); pulses.frustumCulled = false; F.add(pulses);

/* ---------- the cable and the sea floor ---------- */
const S = world.sea = new THREE.Scene(); S.background = new THREE.Color('#042c3d'); S.fog = new THREE.FogExp2('#042c3d', .05);
S.add(new THREE.HemisphereLight('#4fc3e0', '#021a26', .9)); const lamp = new THREE.SpotLight('#c9f6ff', 70, 40, .75, 1, 1.5); S.add(lamp, lamp.target); const back = new THREE.DirectionalLight('#1fb5d6', .9); back.position.set(3, 6, -8); S.add(back);
const cableY = z => .18 * sin(z * .23) - .1 * cos(z * .11), cableX = z => 1.1 * sin(z * .07) - 1.1 * sin(0), ground = (x, z) => .5 * sin(x * .31 + 1) * cos(z * .24) + .22 * sin(x * .9 + z * .6) + .05 * sin(x * 3.1) * sin(z * 2.7) + max(0, abs(x) - 5) ** 1.35 * .2 - exp(-((x - cableX(z)) ** 2) * .7) * .12;
{ const g = new THREE.PlaneGeometry(70, 120, 210, 330); g.rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, -1.3 + ground(x, z) + .035 * rnd(i)); } g.computeVertexNormals(); S.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#3f7480', roughness: 1 }))); }
const seaY = z => -1.3 + ground(cableX(z), z) + .2;
{ const pts = []; for (let z = -58; z <= 58; z += .8) pts.push(V(cableX(z), seaY(z), z)); const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 500, .17, 14);
  const m = new THREE.MeshStandardMaterial({ color: '#10262e', roughness: .6 }); m.onBeforeCompile = s => { s.uniforms.t = uT; s.uniforms.on = world.leak = { value: 0 }; s.vertexShader = 'varying vec2 cu;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\ncu=uv;'); s.fragmentShader = 'varying vec2 cu;uniform float t,on;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat z=0.;for(int i=0;i<3;i++){float d=fract(cu.x*14.-t*1.1+float(i)*.37)-.5;z+=exp(-d*d*(500.+float(i)*260.));}totalEmissiveRadiance+=on*vec3(2.9,.72,.22)*z;'); };
  m.defines = { USE_UV: '' }; S.add(new THREE.Mesh(g, m)); }
{ // repeater housing, the amplifier along the way
  const z = -9, g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: '#9fb9ba', metalness: .6, roughness: .38 }); g.add(new THREE.Mesh(new THREE.CapsuleGeometry(.42, 2.4, 10, 28), steel));
  for (const y of [-1, -.4, .4, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.43, .045, 10, 40), new THREE.MeshStandardMaterial({ color: '#e2703f', roughness: .5 })); r.rotation.x = PI / 2; r.position.y = y; g.add(r); }
  g.rotation.x = PI / 2; g.position.set(cableX(z), seaY(z) + .14, z); S.add(g); world.repeater = g.position;
}
{ const p = []; for (let i = 0; i < 2600; i++) p.push((rnd(i) - .5) * 34, rnd(i + 9000) * 14 - 1.4, (rnd(i + 18000) - .5) * 80); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const dot = Object.assign(document.createElement('canvas'), { width: 32, height: 32 }), x = dot.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#fff0'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); world.snow = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), color: '#a6dfe2', size: .06, transparent: true, opacity: .65, depthWrite: false })); S.add(world.snow); }
// the cutaway: each layer stops a little earlier than the one inside it
const K = world.cut = new THREE.Scene(); K.background = new THREE.Color('#063340'); K.add(new THREE.HemisphereLight('#c8f6ff', '#042430', .9)); { const d = new THREE.DirectionalLight('#fff0e2', 1.5); d.position.set(-3, 6, 6); K.add(d); const r = new THREE.DirectionalLight('#2fc9ee', 1.3); r.position.set(4, -1, -6); K.add(r); }
const LAYERS = [['Plastic', 'keeps the sea out', 1.05, 0, '#1b3a43', .1, .5], ['Copper', 'carries power to the repeaters', .74, 2.7, '#d9773f', .35, .42], ['Steel wires', 'take the strain', .6, 5.2, '#93a9ad', .35, .45], ['Soft gel', 'cushions the glass', .34, 7.6, '#2f8f9c', .1, .25], ['Glass fibres', 'carry the light', .05, 10, '#ffffff', 0, .2]];
const layerMesh = LAYERS.map(([, , r, end, c, metal, rough], i) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: c, metalness: metal, roughness: rough }), L = 16;
  const bar = (rr, x, y, mat) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, L, 40), mat); q.rotation.z = PI / 2; q.position.set(-L / 2, x, y); g.add(q); };
  if (i === 2) { for (let k = 0; k < 16; k++) bar(.1, .5 * cos(k * PI / 8), .5 * sin(k * PI / 8), m); bar(.42, 0, 0, m); } else if (i === 4) for (let k = 0; k < 8; k++) bar(r, .19 * cos(k * PI / 4), .19 * sin(k * PI / 4), new THREE.MeshBasicMaterial({ color: '#fff' })); else bar(r, 0, 0, m);
  K.add(g); return g; });

/* ---------- the message ---------- */
let msg, route, satPath, letters = [], nums = [], hexes = [], plain, cipher, from = 'New York', to = 'Sydney', run = 0;
const drop = a => { a.forEach(m => { B.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); }); a.length = 0; };
async function setup(text, a, b) {
  const mine = ++run, bytes = new TextEncoder().encode(text); let enc;
  if (globalThis.crypto?.subtle) { // real AES-GCM with a fresh key and nonce every time
    const k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 128 }, false, ['encrypt']);
    enc = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: crypto.getRandomValues(new Uint8Array(12)) }, k, bytes)).slice(0, bytes.length); // the first bytes line up with the message; a 16-byte seal follows
  } else enc = crypto.getRandomValues(new Uint8Array(bytes.length)); // old browsers without AES: random bytes look just the same
  if (mine !== run) return;
  msg = text; plain = bytes; cipher = enc; from = a; to = b; route = findRoute(a, b);
  routeMesh.geometry.dispose(); routeMesh.geometry = tube(route.pts, .0052, 8);
  const A = ll(...CITIES[a]), Z = ll(...CITIES[b]), mid = A.clone().add(Z); mid.y = 0; if (mid.length() < .05) mid.set(A.z, 0, -A.x); // geostationary: always above the equator
  const top = mid.normalize().multiplyScalar(42164 / KM); satPath = { A, Z, top, km: (A.distanceTo(top) + top.distanceTo(Z)) * KM };
  beam.geometry.dispose(); { const c = new THREE.CurvePath(); c.add(new THREE.LineCurve3(A, top)); c.add(new THREE.LineCurve3(top, Z)); beam.geometry = new THREE.TubeGeometry(c, 200, .012, 6); }
  sat.position.copy(top); sat.lookAt(0, 0, 0); sat.rotateX(-PI / 2); sat.scale.setScalar(2.9);
  drop(letters); drop(nums); drop(hexes); const chars = [...text]; let at = 0;
  for (const ch of chars) { const n = new TextEncoder().encode(ch).length, m = plate(ch, 1.25); m.userData.b = at + (n - 1) / 2; letters.push(m); at += n; }
  plain.forEach((v, i) => { const m = plate(String(v), .56, '#ffb898'); m.userData.b = i; nums.push(m); }); cipher.forEach((v, i) => { const m = plate(v.toString(16).padStart(2, '0').toUpperCase(), .8, '#9deaff'); m.userData.b = i; hexes.push(m); });
  B.add(...letters, ...nums, ...hexes); draw(T);
}
const colX = b => (b - (plain.length - 1) / 2) * min(1.25, 9 / plain.length);
const place = { col: (b, k) => V(colX(b), .75 - k * .4, 0), block: (b, k) => V((k - 3.5) * .42, ((plain.length - 1) / 2 - b) * min(.42, 3 / plain.length), 0) };
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), tmp = new THREE.Color(), OFF = new THREE.Color('#0c3a46');
function setCubes(fn) { let n = 0; for (let b = 0; b < plain.length; b++) for (let k = 0; k < 8; k++) { const r = fn(b, k, n); Q.setFromEuler(new THREE.Euler(r.rx || 0, r.ry || 0, 0)); M4.compose(r.p, Q, r.s.isVector3 ? r.s : V(r.s, r.s, r.s)); cubes.setMatrixAt(n, M4); cubes.setColorAt(n, r.c); n++; } cubes.count = n; cubes.instanceMatrix.needsUpdate = cubes.instanceColor.needsUpdate = true; }
const bit = (a, b, k) => a[b] >> (7 - k) & 1, tone = (on, secret) => on ? glow(secret ? ICE : HOT, 1.25) : OFF;

/* ---------- the film ---------- */
const hud = (big, small, a) => { $('hud').style.opacity = a; if (a > 0) { $('hud').children[0].textContent = big; $('hud').children[1].textContent = small; } };
const title = (a, b, c, o) => { const e = $('title'); e.style.opacity = o; if (o > 0) [a, b, c].forEach((t, i) => { if (e.children[i].textContent !== t) e.children[i].textContent = t; }); };
const nf = x => Math.round(x).toLocaleString('en');
function globeCam(dir, dist, tilt = 0) { const p = dir.clone().normalize(), side = V(0, 1, 0).cross(p).normalize(); look(p.multiplyScalar(dist).addScaledVector(side, tilt), V(0, 0, 0)); }
const face = lon => ll(18, lon);
function resetLab() { phone.visible = lock.visible = wall.visible = fibreEnd.visible = false; shells.forEach(s => { s.visible = false; }); [...letters, ...nums, ...hexes].forEach(m => { m.visible = false; }); cubes.visible = true; }
function showGlobe(r, h, s) { routeMat.uniforms.h.value = h; routeMat.uniforms.a.value = r; head.visible = r > 0 && h > 0 && h < 1; sat.visible = beam.visible = beamHead.visible = s; }

const SCENES = [
  ['The globe', 8.2, 'When you text someone on the other side of the world, your message almost never goes through space. It goes under the sea.', s => {
    showGlobe(0, 0, false); uDim.value = 1; globeCam(face(-62 + s * 5), 3.9 - .9 * ramp(0, 8, s)); title('How a text\ncrosses the ocean', '', '', ramp(3.6, 4.6, s) * (1 - ramp(7.5, 8.2, s))); return G; }],
  ['The cables', 10.3, () => `Nearly everything sent between continents travels through cables, lying on the ocean floor. So let's follow one word, from ${from}, to ${to}.`, s => {
    showGlobe(0, 0, false); const a = face(-21), b = ll(CITIES[from][0] * .7, CITIES[from][1]), k = ramp(4.6, 8.6, s); globeCam(slerp(slerp(a, face(20), ramp(0, 5, s)), b, k), 3 - .55 * k); uDim.value = 1 - .45 * k;
    label(from, '', ll(...CITIES[from], 1.01), ramp(6.2, 6.9, s)); hud(EDGES.length + ' routes', 'drawn here, simplified. The real count is over 500 cables', ramp(.8, 1.6, s) * (1 - ramp(4.4, 5.2, s))); return G; }],
  ['Letters to bits', 8.5, () => `You type ${msg}, and press send. Your phone turns every letter into a number, and every number into ones and zeros.`, s => {
    resetLab(); const n = [...msg].length, typed = [...msg].slice(0, clamp(floor((s - .3) / 1.1 * n + .5), 0, n)).join(''), sent = s > 2; drawPhone('Friend in ' + to, sent ? [[1, msg]] : [], sent ? '' : typed);
    const away = ramp(2.2, 3.5, s); phone.visible = away < 1; phone.position.set(lerp(0, -9.5, away), 0, lerp(1.3, 0, away)); phone.rotation.set(0, lerp(-.42 + .12 * s, .9, away), 0);
    letters.forEach((m, i) => { const k = ramp(2.2 + i * .07, 3.3 + i * .07, s); show(m, ramp(2.15, 2.5, s)); m.position.copy(V(.5, 1.25, 2.1).lerp(V(colX(m.userData.b), 2.55, 0), k)); m.position.y += sin(k * PI) * .7; m.scale.setScalar(lerp(.25, 1, k)); });
    nums.forEach((m, i) => { const k = pop((s - 4 - i * .1) / .5); show(m, k); m.position.set(colX(i), 1.5, 0); m.scale.setScalar(max(.01, k)); });
    setCubes((b, k) => { const q = pop((s - 5.5 - b * .09 - k * .05) / .5), on = bit(plain, b, k); return { p: place.col(b, k).add(V(0, (1 - q) * .6, 0)), s: max(.001, q), rx: (1 - q) * 2, c: tone(on) }; });
    look(V(lerp(1.5, -.8, ramp(0, 8, s)), .5, lerp(9, 9.2 + .15 * plain.length, ramp(2, 4, s))), V(0, lerp(0, .15, away), 0)); return B; }],
  ['The lock', 8.8, 'Then it locks them. The bits get scrambled with a secret key, and without that key, this is all anybody on the way can see.', s => {
    resetLab(); const X0 = colX(0) - 1.4, X1 = -X0, x = lerp(X0, X1, ramp(1.8, 4.4, s)), done = m => x > m.position.x;
    letters.forEach(m => { m.position.set(colX(m.userData.b), 2.55, 0); m.scale.setScalar(1); show(m, done(m) ? 0 : 1); }); nums.forEach((m, i) => { m.position.set(colX(i), 1.5, 0); m.scale.setScalar(1); show(m, done(m) ? 0 : 1); }); hexes.forEach((m, i) => { m.position.set(colX(i), 2.1, 0); m.scale.setScalar(1.15); show(m, done(m) ? 1 : 0); });
    setCubes((b, k) => { const p = place.col(b, k), d = x - p.x, turn = clamp(d / .9), sec = d > .1; return { p, s: 1 + .25 * sin(turn * PI), rx: turn * PI, c: tone(bit(sec ? cipher : plain, b, k), sec) }; });
    wall.visible = x > X0 && x < X1; wall.position.set(x, .4, .3); lock.visible = true; const inn = ramp(.1, 1.1, s), up = ramp(4.5, 5.3, s); lock.position.set(X1 + .9, lerp(5, .4, inn), .2); lock.rotation.set(0, -.35 + .25 * sin(s * .8), 0); shackle.position.y = lerp(.98, .62, pop((s - 1.2) / .4)); lock.scale.setScalar(1 + .08 * sin(clamp((s - 1.2) / .5) * PI));
    label('AES encryption', 'the same kind that protects your bank', V(X0 + 1.1, -2.45, 0), up, 0, 0); look(V(lerp(-.8, 1.4, ramp(0, 9, s)), .5, 9.2 + .15 * plain.length), V(.7, .1, 0)); return B; }],
  ['The packet', 7.1, 'The locked message goes into a packet, with the address on the outside, just like an envelope.', s => {
    resetLab(); hexes.forEach((m, i) => { m.position.set(colX(i), 2.1, 0); show(m, 1 - ramp(0, .5, s)); }); lock.visible = s < .9; lock.position.set(-colX(0) + 2.3, .4 + 5 * ramp(0, .9, s), .2);
    setCubes((b, k) => { const q = ramp(.1 + rnd(b * 8 + k) * .5, 1.5 + rnd(b * 8 + k) * .4, s); return { p: place.col(b, k).lerp(place.block(b, k), q).add(V(0, 0, sin(q * PI) * 1.2)), s: 1, rx: q * PI, c: tone(bit(cipher, b, k), true) }; });
    shells.forEach((g, i) => { const q = ramp(1.7 + i * 1.1, 2.6 + i * 1.1, s); g.visible = q > 0; g.scale.setScalar(lerp(1.8, 1, q)); g.children[0].material.opacity = .035 * q; g.children[1].material.opacity = q; });
    label('Sealed message', 'nobody on the way can open it', V(2.3, 1.85, 1.05), ramp(2.3, 2.8, s)); label(`To: ${to}`, `From: ${from}`, V(-2.85, -2.47, 1.4), ramp(3.5, 4, s), 0, 12);
    const a = lerp(.12, .62, ramp(0, 7, s)); look(V(sin(a) * 11.5, 2.2 * ramp(1, 4, s) + .4, cos(a) * 11.5), V(.3, -.1, 0)); return B; }],
  ['Light', 8.2, 'Now the magic part. The ones and zeros become light. A laser, blinking billions of times every second.', s => {
    resetLab(); fibreEnd.visible = true; const N = plain.length * 8, out = 1 - ramp(0, .8, s); shells.forEach(g => { g.visible = out > 0; g.scale.setScalar(1 + (1 - out) * .6); g.children[0].material.opacity = .035 * out; g.children[1].material.opacity = out; });
    const go = max(0, s - 2), shift = go * 2.2 + go * go * .7, span = N * .5 + 14;
    setCubes((b, k, j) => { const q = ramp(.3 + j / N * .7, 1.6 + j / N * .7, s), on = bit(cipher, b, k); let x = -j * .5 + LASER - 3 + shift; if (go > 0) x = LASER + 8 - ((LASER + 8 - x) % span + span) % span; // the train loops, as one text is over in an instant
      const lit = clamp((x - LASER + .15) / .3) * q, p = place.block(b, k).lerp(V(x, 0, 0), q); p.y += sin(q * PI) * (1 + rnd(j)); return { p, s: V(lerp(1, on ? 2 : .001, lit), lerp(1, on ? .5 : .001, lit), lerp(1, on ? .5 : .001, lit)), rx: q * 2 * PI, c: lit > 0 ? tone(on, true).clone().lerp(glow(HOT, 5), lit * on) : tone(on, true) }; });
    label('1 = flash', '0 = dark', V(LASER + .3, 1.15, 0), ramp(3, 3.6, s) * (1 - ramp(6.8, 7.4, s))); label('Glass fibre', '', V(LASER + 3.4, -1.25, 0), ramp(3.8, 4.4, s) * (1 - ramp(6.8, 7.4, s)));
    const dive = ramp(5.7, 7.3, s), turn = ramp(5.9, 7.5, s), deep = ramp(6.9, 8.4, s) * 9, a = lerp(.55, .15, ramp(0, 5, s)); look(V(lerp(sin(a) * 11.5, 4.2, ramp(.4, 3, s)), lerp(2.6, 1.9, ramp(0, 3, s)), lerp(11.3, 8.6, ramp(.4, 3, s))).lerp(V(LASER - 1.4 + deep, .04, .06), dive), V(lerp(.3, LASER - .6, ramp(.4, 3, s)), -.1, 0).lerp(V(LASER + 20, 0, 0), turn)); return B; }],
  ['Inside the glass', 9.3, 'That light is trapped inside a thread of glass, about as thin as a human hair, and it moves at two hundred thousand kilometres a second.', s => {
    const z = 6 + s * 17, e = bend(z), q = V(0, 0, 0); cam.fov = W < H ? 90 : 74; cam.updateProjectionMatrix(); look(e.add(V(.35 * sin(s * .7), .3, 0)), bend(z + 9), V(.25 * sin(s * .4), 1, 0));
    for (let i = 0; i < 64; i++) { const b = i % (plain.length * 8), on = bit(cipher, b >> 3, b & 7), gap = 3.4, run = z + 5 + ((i * gap - s * 13) % 200 + 200) % 200; q.copy(bend(run)); Q.identity(); M4.compose(q, Q, on ? V(.13, .13, .75) : V(.001, .001, .001)); pulses.setMatrixAt(i, M4); pulses.setColorAt(i, tmp.copy(HOT).multiplyScalar(6 * exp(-(run - z) * .03))); } pulses.instanceMatrix.needsUpdate = pulses.instanceColor.needsUpdate = true;
    hud(nf(200000) + ' km/s', 'the speed of light in glass', ramp(4.2, 5, s) * (1 - ramp(8.4, 9, s))); return F; }],
  ['The cable', 10.1, "Around the glass, there's steel, copper, and plastic. And out in the deep ocean, the whole cable is only about as thick as a garden hose.", s => {
    if (s < 5) { const o = ramp(.1, 3, s); LAYERS.forEach(([n, t, r, end], i) => { layerMesh[i].position.x = end * o - 3.9; label(n, t, V(end * o - 5.7, i % 2 ? -r - .1 : r + .1, 0), ramp(1 + (4 - i) * .4, 1.4 + (4 - i) * .4, s), 0, i % 2 ? 14 : -.105 * H); });
      layerMesh[4].children.forEach((m, i) => { m.material.color.copy(HOT).multiplyScalar(1.4 + 4 * (.5 + .5 * sin(s * 9 + i * 2.4)) ** 3); }); const a = lerp(.95, .12, ramp(0, 4.8, s)); look(V(.6 + sin(a) * 12.6, 2.4, cos(a) * 12.6), V(.4, 0, 0)); return K; }
    const u = s - 5, z = lerp(13, 1.5, ramp(-1.5, 6.4, u)); world.leak && (world.leak.value = ramp(.5, 2, u)); world.snow.position.set(.15 * sin(s * .5), -s * .06, 0);
    look(V(cableX(z) + 2.7, seaY(z) + 1.55 + .2 * sin(u * .6), z), V(cableX(z - 8) + .1, seaY(z - 8) + .15, z - 8)); lamp.position.set(cam.position.x - .8, cam.position.y + 1.6, z + 1); lamp.target.position.set(cableX(z - 7), seaY(z - 7), z - 7); lamp.target.updateMatrixWorld();
    label('Repeater', 'makes the light bright again, about every 80 km', world.repeater.clone().add(V(0, .6, 0)), ramp(1.6, 2.3, u), -40, -46); return S; }],
  ['The crossing', 12.4, () => to === 'Sydney' && from === 'New York' ? 'Watch it go. Across America, into the Pacific, through Hawaii, past Fiji, and into Sydney. Sixteen thousand kilometres, in about eighty thousandths of a second.' : `Watch it go: ${route.stops.join(', ')}. ${nf(route.km)} kilometres, in about ${nf(route.km / GLASS * 1000)} thousandths of a second.`, s => {
    const h = lerp(0, 1, .35 * ramp(1, 9.6, s) + .65 * clamp((s - 1) / 8.6)); showGlobe(1, h, false); uDim.value = .3; const p = route.at(h); head.position.copy(p).multiplyScalar(1.006); head.scale.setScalar(1 + .25 * sin(s * 22));
    const c = V(0, 0, 0); for (let i = -6; i <= 6; i++) c.add(route.at(h + i * .02)); const far = ramp(9.4, 11.6, s); c.normalize(); if (far) c.copy(slerp(c, middle(), far)); globeCam(c.add(V(0, .12, 0)), lerp(2.5, 3.3, far), lerp(-.35, 0, far));
    for (const n of route.stops) { const f = route.share(n); label(n, '', ll(...CITIES[n], 1.01), ramp(f - .002, f + .03, h) * (ll(...CITIES[n]).dot(cam.position.clone().normalize()) > .32 ? 1 : 0)); }
    hud((h * route.km / GLASS * 1000).toFixed(0) + ' ms', `${nf(h * route.km)} km, slowed down ${nf(8.6 / (route.km / GLASS))} times`, ramp(.6, 1.1, s)); return G; }],
  ['The race', 8.7, () => { const k = satPath.km / C / (route.km / GLASS); return `Send it by a high satellite instead, thirty six thousand kilometres up, and it takes ${k > 3 && k < 3.6 ? 'more than three' : 'about ' + k.toFixed(k < 10 ? 1 : 0)} times as long.`; }, s => {
    const a = route.km / GLASS * 1000, b = satPath.km / C * 1000, all = max(a, b), now = clamp((s - 1.2) / 5.8) * all, f = clamp(now / b); showGlobe(1, clamp(now / a), true); uDim.value = .22; head.position.copy(route.at(clamp(now / a))).multiplyScalar(1.006); head.scale.setScalar(2.2);
    beam.material.uniforms.h.value = f; const L1 = satPath.A.distanceTo(satPath.top), L = L1 + satPath.top.distanceTo(satPath.Z), d = f * L; beamHead.position.copy(d < L1 ? satPath.A.clone().lerp(satPath.top, d / L1) : satPath.top.clone().lerp(satPath.Z, (d - L1) / (L - L1))); beamHead.scale.setScalar(1.6); beamHead.visible = f > 0 && f < 1;
    const t = satPath.top.clone().normalize(), side = V(0, 1, 0).cross(t).normalize(), z = ramp(0, 2.2, s), pos = middle().multiplyScalar(3.3).lerp(t.clone().multiplyScalar(6).addScaledVector(side, 9.6), z); pos.y += 2.4 * z; if (W < H) pos.multiplyScalar(lerp(1, 1.5, z)); look(pos, t.clone().multiplyScalar(3.1 * z).add(V(0, -.9 * z, 0)));
    label('Satellite', '35,786 km up', satPath.top.clone(), ramp(1.4, 2, s), .05 * H, -.13 * H); const r = $('race'); r.style.opacity = ramp(1, 1.6, s); [[a, 0], [b, 1]].forEach(([v, i]) => { const e = r.children[i].children; e[1].firstChild.style.width = 100 * min(now, v) / all + '%'; e[2].textContent = nf(min(now, v)) + ' ms'; }); return G; }],
  ['Hello', 7.9, () => `In ${to}, the light becomes bits again. The key opens the lock, and a phone lights up. ${msg[0].toUpperCase() + msg.slice(1)}.`, s => {
    resetLab(); const x = lerp(colX(0) - 1.4, -colX(0) + 1.4, ramp(2, 3.3, s)), fly = ramp(3.9, 4.9, s), N = plain.length * 8;
    setCubes((b, k, j) => { const q = ramp(.1 + j / N * .9, .9 + j / N * .9, s), p = V(-16 - j * .5, 0, 0).lerp(place.col(b, k), q), open = x > p.x && s > 2, on = bit(open ? plain : cipher, b, k); p.y += sin(q * PI) * .8; const gone = ramp(3.5 + rnd(j) * .3, 4.1 + rnd(j) * .3, s); return { p: p.add(V(0, -gone * 2, 0)), s: max(.001, 1 - gone), rx: gone * 2, c: tone(on, !open) }; });
    wall.visible = s > 2 && s < 3.3; wall.position.set(x, .4, .3); hexes.forEach((m, i) => { m.position.set(colX(i), 2.1, 0); m.scale.setScalar(1.15); show(m, ramp(1.2, 1.7, s) * (x > m.position.x && s > 2 ? 0 : 1)); });
    letters.forEach(m => { const o = V(colX(m.userData.b), 2.3, 0); show(m, x > o.x && s > 2 ? 1 - ramp(4.6, 4.95, s) : 0); m.position.copy(o.lerp(V(-.45, 1.35, 1.65), fly)); m.scale.setScalar(lerp(1, .25, fly)); });
    drawPhone('Friend in ' + from, s > 4.85 ? [[0, msg]] : [], ''); const inn = ramp(3.2, 4.7, s), buzz = s > 4.9 && s < 5.4 ? sin(s * 90) * .035 : 0; phone.visible = inn > 0; phone.position.set(lerp(9.5, 0, inn) + buzz, 0, lerp(0, 1.3, inn)); phone.rotation.set(0, lerp(-.9, .4 - .1 * (s - 5), inn), buzz);
    label(to, '', V(1.7, 1.2, 1.3), ramp(5.2, 5.8, s), 0, 0); look(V(lerp(.8, -1.2, ramp(0, 8, s)), .5, lerp(9.2 + .15 * plain.length, 9, inn)), V(0, .1, 0)); return B; }],
  ['Try it yourself', 16.8, 'Change the cities, change the message, and try it yourself.', s => {
    showGlobe(0, 0, false); uDim.value = 1; globeCam(face(150 + s * 4), 2.9 + .5 * ramp(0, 6, s)); title('Try it yourself', 'github.com/Giathi-Daniel/try-it-yourself', 'How-A-Text-Crosses-The-Ocean', film ? ramp(.7, 1.6, s) : 0); return G; }],
];
function slerp(a, b, t) { a = a.clone().normalize(); b = b.clone().normalize(); const w = a.angleTo(b); if (w < 1e-4) return b; return a.multiplyScalar(sin((1 - t) * w) / sin(w)).addScaledVector(b, sin(t * w) / sin(w)); }
const middle = () => { const c = V(0, 0, 0); for (let i = 0; i <= 10; i++) c.add(route.at(i / 10)); return c.length() > .05 ? c.normalize() : route.at(.5); };
const STARTS = []; let TOTAL = 0; for (const s of SCENES) { STARTS.push(TOTAL); TOTAL += s[1]; }
const HARD = new Set([2, 6, 7, 8, 10, 11]); // cuts between worlds go through a flash of light

let T = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, last = 0;
function draw(t) {
  if (!route) return; T = clamp(t, 0, TOTAL - .001); let i = STARTS.length - 1; while (T < STARTS[i]) i--; const s = T - STARTS[i], left = SCENES[i][1] - s;
  slot = 0; $('hud').style.opacity = $('title').style.opacity = $('race').style.opacity = 0; uT.value = T; cam.fov = W < H ? 62 : 40; cam.updateProjectionMatrix(); world.land.material.uniforms.k.value = 1.05 * H * R.getPixelRatio() * .0165;
  pass.scene = SCENES[i][3](s); for (let k = slot; k < slots.length; k++) slots[k].style.opacity = 0;
  let v = 0; if (HARD.has(i)) v = 1 - ramp(0, .42, s); if (HARD.has(i + 1)) v = max(v, 1 - ramp(0, i === 5 ? .85 : .28, left)); if (i === 7) v = max(v, 1 - ramp(0, .35, abs(s - 5))); $('veil').style.opacity = v * .9;
  comp.render();
  if (!film) { const x = SCENES[i][2]; const line = typeof x === 'function' ? x() : x; if ($('say').textContent !== line) $('say').textContent = line; if (document.activeElement !== $('scrub') || playing) $('scrub').value = T / TOTAL; }
}

/* ---------- controls ---------- */
const setPlay = on => { playing = on; $('play').textContent = on ? 'Pause' : 'Play'; };
for (const id of ['from', 'to']) $(id).append(...Object.keys(CITIES).sort().map(c => new Option(c, c)));
$('from').value = from; $('to').value = to; $('bar').onsubmit = e => e.preventDefault(); $('play').onclick = () => setPlay(!playing);
$('scrub').oninput = e => { setPlay(false); draw(e.target.value * TOTAL); };
const change = e => { let a = $('from').value, b = $('to').value; if (a === b) { $(e.target.id === 'from' ? 'to' : 'from').value = b = e.target.id === 'from' ? from : b; if (e.target.id === 'to') { a = to; $('from').value = a; } else { b = from; $('to').value = b; } } setup($('msg').value.trim() || 'hello', a, b).then(() => { if (e.target.id !== 'msg') { draw(STARTS[8]); setPlay(true); } }); };
$('from').onchange = $('to').onchange = $('msg').onchange = change;
addEventListener('resize', () => { size(); draw(T); });
addEventListener('keydown', e => { if (e.key === ' ' && e.target === document.body) { e.preventDefault(); setPlay(!playing); } });
size(); setPlay(playing); await setup('hello', from, to);
window.ocean = { draw, STARTS, TOTAL, info: () => ({ km: route.km, ms: route.km / GLASS * 1000, sat: satPath.km / C * 1000, stops: route.stops }) };
if (!film) requestAnimationFrame(function frame(n) { requestAnimationFrame(frame); if (playing) { const d = min(100, n - last) / 1000; T + d >= TOTAL ? draw(0) : draw(T + d); } last = n; });
})();
