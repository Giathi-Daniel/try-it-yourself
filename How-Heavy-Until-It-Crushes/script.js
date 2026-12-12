import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

await document.fonts.load('900 100px Inter').catch(() => {});

const canvas = document.getElementById('scene');
const massEl = document.getElementById('temp');
const smallEl = document.getElementById('small');
const bigEl = document.getElementById('big');
const ladderEl = document.getElementById('ladder');
const flashEl = document.getElementById('flash');

const LAB = [
  { key: 'feather', mass: 0.0005, small: 'A FEATHER · UNDER 1 g', big: 'THE SCALE BARELY MOVES', chip: '<1 g' },
  { key: 'apple', mass: 0.2, small: 'AN APPLE · 200 g', big: 'STILL FINE', chip: '200 g' },
  { key: 'ball', mass: 7.3, small: 'BOWLING BALL · 7 kg', big: 'THE SCALE FLINCHES', chip: '7 kg' },
  { key: 'car', mass: 1500, small: 'A CAR · 1,500 kg', big: 'THE SCALE IS CRUSHED', chip: '1.5 t' },
  { key: 'elephant', mass: 6000, small: 'AN ELEPHANT · 6,000 kg', big: 'THE FLOOR CRACKS', chip: '6 t' },
  { key: 'whale', mass: 150000, small: 'A BLUE WHALE · 150,000 kg', big: 'A CRATER', chip: '150 t' },
];
const SPACE = [
  { key: 'moon', mass: 7.35e22, small: 'THE MOON · 7.3 × 10²² kg', big: "EARTH WOULDN'T SURVIVE", chip: '10²²' },
  { key: 'sun', mass: 1.99e30, small: 'THE SUN · 2 × 10³⁰ kg', big: 'EARTH VAPORISES', chip: '10³⁰' },
  { key: 'hole', mass: 8.5e36, small: 'BLACK HOLE · 4 MILLION SUNS', big: 'NOTHING ESCAPES', chip: '10³⁶' },
];
const ALL = [...LAB, ...SPACE];

const INTRO = 1, STAGE = 5.2, IMP = 1.8;
const LENS = { moon: 7.5, sun: 7.0, hole: 9.0 };
const HITS = { moon: 4.8, sun: 4.6, hole: 6.2 };
const SPACE_AT = INTRO + LAB.length * STAGE;
const starts = [];
{
  let t = INTRO;
  LAB.forEach(() => { starts.push(t); t += STAGE; });
  SPACE.forEach((s) => { starts.push(t); t += LENS[s.key]; });
}
const HOLE_AT = starts.at(-1);
const RESET_AT = HOLE_AT + 8.2;
const OUTRO_AT = HOLE_AT + LENS.hole;
const DURATION = OUTRO_AT + 8;
const hitOf = (i) => (i < LAB.length ? (ALL[i].key === 'feather' ? 2.6 : IMP) : HITS[ALL[i].key]);

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const span = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const easeOutBack = (u) => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
let seed = 19;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const range = (a, b) => a + rand() * (b - a);

function stageAt(t) {
  if (t >= RESET_AT || t < INTRO) return { i: 0, u: t < INTRO ? 0 : 0, reset: t >= RESET_AT };
  let i = 0;
  for (let k = 0; k < starts.length; k++) if (t >= starts[k]) i = k;
  return { i, u: t - starts[i], reset: false };
}

function massAt(t) {
  if (t < INTRO || t >= RESET_AT) return 0;
  const { i, u } = stageAt(t);
  const prev = i === 0 ? 0.0001 : ALL[i - 1].mass;
  const k = smooth(span(u, 0.3, hitOf(i)));
  return Math.pow(10, lerp(Math.log10(prev), Math.log10(ALL[i].mass), k));
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function fmtMass(m) {
  if (m <= 0) return '0 g';
  if (m < 0.001) return (m * 1000).toFixed(1) + ' g';
  if (m < 1) return Math.round(m * 1000) + ' g';
  if (m < 1e7) return Math.round(m).toLocaleString('en-US') + ' kg';
  const e = Math.floor(Math.log10(m));
  const a = m / Math.pow(10, e);
  return `${a.toFixed(1)} × 10${String(e).split('').map((d) => SUP[+d]).join('')} kg`;
}

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
const LAB_BG = new THREE.Color('#0d0f14');
scene.background = LAB_BG.clone();
scene.fog = new THREE.Fog(LAB_BG.clone(), 25, 70);
const camera = new THREE.PerspectiveCamera(38, 9 / 16, 0.05, 2000);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.5, 0.5, 0.88);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const hemi = new THREE.HemisphereLight('#b8c6ff', '#1a1612', 0.6);
scene.add(hemi);
const key = new THREE.SpotLight('#ffffff', 300, 80, 0.6, 0.6);
key.position.set(-6, 16, 10);
scene.add(key);
const rim = new THREE.DirectionalLight('#9fc0ff', 1.4);
rim.position.set(6, 6, -8);
scene.add(rim);

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h, c);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const dot = canvasTexture(64, 64, (g) => {
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
});

function cracks(g, cx, cy, arms, reach, color, width) {
  g.strokeStyle = color;
  g.lineCap = 'round';
  const walk = (a, len, x, y, w, depth) => {
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 1; k <= 9; k++) {
      a += range(-0.4, 0.4);
      x += Math.cos(a) * len / 9;
      y += Math.sin(a) * len / 9;
      g.lineTo(x, y);
      if (depth < 2 && rand() < 0.25) {
        g.stroke();
        walk(a + range(-1, 1), len * 0.45, x, y, w * 0.6, depth + 1);
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(x, y);
      }
    }
    g.stroke();
  };
  for (let k = 0; k < arms; k++) walk((k / arms) * Math.PI * 2 + range(-0.2, 0.2), reach * range(0.6, 1.05), cx, cy, width, 0);
}

class Burst {
  constructor(geo, material, n, make, { gravity = 9.8, floor = 0, drag = 4 } = {}) {
    this.mesh = new THREE.InstancedMesh(geo, material, n);
    this.mesh.frustumCulled = false;
    this.items = Array.from({ length: n }, (_, k) => make(k));
    this.gravity = gravity;
    this.floor = floor;
    this.drag = drag;
    this.items.forEach((it, k) => it.color && this.mesh.setColorAt(k, it.color));
    this.m = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.p = new THREE.Vector3();
    this.s = new THREE.Vector3();
  }
  update(tau, fade = 1) {
    const g = this.gravity;
    this.items.forEach((it, k) => {
      const t = Math.max(0, tau);
      const [x0, y0, z0] = it.p;
      const [vx, vy, vz] = it.v;
      const r = it.r ?? 0.03;
      const land = g > 0 ? (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, y0 - r - this.floor))) / g : Infinity;
      let x, y, z, spin;
      if (t < land) {
        x = x0 + vx * t; y = y0 + vy * t - 0.5 * g * t * t; z = z0 + vz * t; spin = t;
      } else {
        const s = (1 - Math.exp(-this.drag * (t - land))) / this.drag;
        x = x0 + vx * land + vx * 0.3 * s; y = this.floor + r; z = z0 + vz * land + vz * 0.3 * s; spin = land + 0.3 * s;
      }
      this.p.set(x, y, z);
      this.q.setFromAxisAngle(it.axis, it.w * spin);
      this.s.setScalar((it.s ?? 1) * fade);
      this.m.compose(this.p, this.q, this.s);
      this.mesh.setMatrixAt(k, this.m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
const axis = () => new THREE.Vector3(range(-1, 1), range(-1, 1), range(-1, 1)).normalize();

class Puff {
  constructor(n, { color, size, life, additive = false, make }) {
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.points = new THREE.Points(this.geo, new THREE.PointsMaterial({
      size, map: dot, vertexColors: true, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    }));
    this.points.frustumCulled = false;
    this.items = Array.from({ length: n }, (_, k) => make(k));
    this.base = new THREE.Color(color);
    this.life = life;
    this.additive = additive;
    this.bg = new THREE.Color('#0d0f14');
  }
  update(tau, strength = 1) {
    const pos = this.geo.attributes.position;
    const col = this.geo.attributes.color;
    this.items.forEach((it, k) => {
      const age = tau - it.delay;
      if (age < 0 || age > this.life) { pos.setXYZ(k, 0, -500, 0); return; }
      const u = age / this.life;
      const e = 1 - Math.exp(-age * 2.2);
      pos.setXYZ(k, it.p[0] + it.v[0] * e, it.p[1] + it.v[1] * e + it.rise * age, it.p[2] + it.v[2] * e);
      const a = Math.sin(Math.PI * Math.min(1, u * 1.4)) * (1 - u) * strength * it.a;
      if (this.additive) col.setXYZ(k, this.base.r * a, this.base.g * a, this.base.b * a);
      else {
        const c = this.bg.clone().lerp(this.base, a);
        col.setXYZ(k, c.r, c.g, c.b);
      }
    });
    pos.needsUpdate = true;
    col.needsUpdate = true;
  }
}
const dust = (n, cx, cz, spread, height, size, delay = 0.15) => new Puff(n, {
  color: '#5c544a', size, life: 2.4, additive: true, make: () => {
    const a = range(0, Math.PI * 2), d = range(0.3, 1) * spread;
    return { delay: range(0, delay), p: [cx + Math.cos(a) * spread * 0.2, range(0.05, 0.3) * height, cz + Math.sin(a) * spread * 0.2], v: [Math.cos(a) * d, range(0.2, 1) * height, Math.sin(a) * d], rise: 0.15 * height, a: range(0.4, 0.9) };
  },
});

const lab = new THREE.Group();
scene.add(lab);
const floorTex = canvasTexture(1024, 1024, (g, w, h) => {
  g.fillStyle = '#3a3d44';
  g.fillRect(0, 0, w, h);
  for (let k = 0; k < 12000; k++) {
    g.fillStyle = `rgba(${rand() < 0.5 ? '255,255,255' : '0,0,0'},${range(0.02, 0.06)})`;
    g.fillRect(rand() * w, rand() * h, range(1, 4), range(1, 4));
  }
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = 4;
  for (let k = 0; k <= 8; k++) {
    g.beginPath(); g.moveTo(k * w / 8, 0); g.lineTo(k * w / 8, h); g.stroke();
    g.beginPath(); g.moveTo(0, k * h / 8); g.lineTo(w, k * h / 8); g.stroke();
  }
});
floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
floorTex.repeat.set(10, 10);
const floorGeo = new THREE.PlaneGeometry(80, 80, 140, 140);
floorGeo.rotateX(-Math.PI / 2);
const floorBase = Float32Array.from(floorGeo.attributes.position.array);
const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 }));
lab.add(floor);
let craterLast = -1;
function crater(d) {
  if (Math.abs(d - craterLast) < 1e-4) return;
  craterLast = d;
  const p = floorGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = floorBase[i * 3], z = floorBase[i * 3 + 2];
    const r = Math.hypot(x, z) / 7;
    const bowl = r < 1 ? -(1 - r * r) * 2.2 : 0;
    const rimH = Math.exp(-Math.pow((r - 1.05) / 0.22, 2)) * 0.7;
    p.setY(i, (bowl + rimH) * d);
  }
  p.needsUpdate = true;
  floorGeo.computeVertexNormals();
}
const crackTex = canvasTexture(1024, 1024, (g, w, h) => cracks(g, w / 2, h / 2, 14, 480, 'rgba(10,8,6,0.9)', 7));
const crackPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false }));
crackPlane.rotation.x = -Math.PI / 2;
crackPlane.position.y = 0.01;
lab.add(crackPlane);

const scaleGroup = new THREE.Group();
lab.add(scaleGroup);
const scaleBody = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.12, 1.0, 3, 0.04), new THREE.MeshPhysicalMaterial({ color: '#e9ecf1', roughness: 0.3, clearcoat: 0.6 }));
scaleBody.position.y = 0.06;
const scaleTop = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.02, 0.7, 2, 0.01), new THREE.MeshPhysicalMaterial({ color: '#1d2027', roughness: 0.15, clearcoat: 1 }));
scaleTop.position.set(0, 0.125, -0.08);
const lcdCanvas = document.createElement('canvas');
lcdCanvas.width = 256;
lcdCanvas.height = 96;
const lcdTex = new THREE.CanvasTexture(lcdCanvas);
lcdTex.colorSpace = THREE.SRGBColorSpace;
const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.12), new THREE.MeshBasicMaterial({ map: lcdTex }));
lcd.rotation.x = -Math.PI / 2;
lcd.position.set(0, 0.123, 0.38);
scaleGroup.add(scaleBody, scaleTop, lcd);
let lcdLast = '';
function setLcd(text, broken) {
  const k = text + broken;
  if (k === lcdLast) return;
  lcdLast = k;
  const g = lcdCanvas.getContext('2d');
  g.fillStyle = broken ? '#1a1d16' : '#9fd36a';
  g.fillRect(0, 0, 256, 96);
  g.fillStyle = broken ? '#5a6a40' : '#14240a';
  g.font = '700 58px "JetBrains Mono", monospace';
  g.textAlign = 'right';
  g.fillText(text, 236, 70);
  if (broken) {
    seed = 77;
    cracks(g, 90, 40, 8, 120, 'rgba(230,240,220,0.8)', 2);
  }
  lcdTex.needsUpdate = true;
}

const objs = {};
const mat = (o) => new THREE.MeshPhysicalMaterial(o);

objs.feather = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.09, 0.12, 0.05, 0.42);
  s.quadraticCurveTo(0.0, 0.5, -0.03, 0.42);
  s.quadraticCurveTo(-0.08, 0.15, 0, 0);
  const g = new THREE.ShapeGeometry(s, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.pow(p.getY(i), 2) * 0.35 + Math.abs(p.getX(i)) * 0.4);
  g.computeVertexNormals();
  const vane = new THREE.Mesh(g, mat({ color: '#f4f1ea', roughness: 0.8, side: THREE.DoubleSide, sheen: 1, sheenColor: '#ffffff' }));
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.5, 6), mat({ color: '#d9cfbd' }));
  shaft.position.y = 0.22;
  const grp = new THREE.Group();
  grp.add(vane, shaft);
  grp.scale.setScalar(0.9);
  return {
    group: grp,
    cam: { pos: [0.5, 1.15, 3.1], look: [0, 0.22, 0] },
    update(u, hit) {
      const f = span(u, 0.3, hit);
      grp.position.set(Math.sin(u * 2.4) * 0.18 * (1 - f), lerp(1.25, 0.15, f), Math.cos(u * 1.7) * 0.06 * (1 - f));
      grp.rotation.set(lerp(-1.2, -1.52, f) + Math.sin(u * 3) * 0.2 * (1 - f), u * 0.4, Math.sin(u * 2.4) * 0.4 * (1 - f));
    },
  };
})();

objs.apple = (() => {
  const grp = new THREE.Group();
  const g = new THREE.SphereGeometry(0.13, 40, 28);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i));
    p.setY(i, y * 0.92 - Math.exp(-r * r * 400) * 0.03 * Math.sign(y));
  }
  g.computeVertexNormals();
  grp.add(new THREE.Mesh(g, mat({ color: '#c81d25', roughness: 0.25, clearcoat: 0.8 })));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.07, 6), mat({ color: '#4a3020' }));
  stem.position.y = 0.13;
  stem.rotation.z = 0.2;
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), mat({ color: '#3f8f2f' }));
  leaf.scale.set(1.4, 0.3, 0.7);
  leaf.position.set(0.04, 0.15, 0);
  grp.add(stem, leaf);
  return {
    group: grp, cam: { pos: [0.5, 1.2, 3.2], look: [0, 0.25, 0] },
    update(u, hit) {
      const f = span(u, hit - 0.5, hit);
      const b = u > hit ? Math.abs(Math.sin(span(u, hit, hit + 0.5) * Math.PI)) * 0.06 * (1 - span(u, hit, hit + 0.5)) : 0;
      grp.position.set(0, (u < hit ? lerp(1.6, 0.0, f * f) : 0) + 0.25 + b, 0);
    },
  };
})();

objs.ball = (() => {
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 48, 32), mat({ color: '#1f3a8a', roughness: 0.12, clearcoat: 1, metalness: 0.1 })));
  [[0.05, 0.16], [-0.05, 0.16], [0, 0.1]].forEach(([x, y]) => {
    const h = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), new THREE.MeshBasicMaterial({ color: '#05070d' }));
    const n = new THREE.Vector3(x, y, Math.sqrt(0.22 * 0.22 - x * x - y * y)).normalize();
    h.position.copy(n.clone().multiplyScalar(0.221));
    h.lookAt(n.clone().multiplyScalar(2));
    grp.add(h);
  });
  return {
    group: grp, cam: { pos: [0.5, 1.3, 3.5], look: [0, 0.3, 0] },
    update(u, hit) {
      const f = span(u, hit - 0.5, hit);
      grp.position.set(0, (u < hit ? lerp(1.8, 0, f * f) : 0) + 0.35, 0);
      grp.rotation.set(0.3, u * 0.6, 0);
    },
  };
})();

function painted(geo, color) {
  const c = new THREE.Color(color);
  const arr = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo.index ? geo.toNonIndexed() : geo;
}

objs.car = (() => {
  const grp = new THREE.Group();
  const body = mergeGeometries([
    painted(new THREE.BoxGeometry(2.0, 0.42, 0.92).translate(0, 0.38, 0), '#f2b705'),
    painted(new THREE.BoxGeometry(1.05, 0.38, 0.84).translate(-0.15, 0.78, 0), '#1f2a36'),
  ]);
  grp.add(new THREE.Mesh(body, mat({ vertexColors: true, metalness: 0.4, roughness: 0.3, clearcoat: 1 })));
  const wg = new THREE.CylinderGeometry(0.19, 0.19, 0.14, 24).rotateX(Math.PI / 2);
  [[0.62, 0.48], [0.62, -0.48], [-0.62, 0.48], [-0.62, -0.48]].forEach(([x, z]) => {
    const w = new THREE.Mesh(wg, mat({ color: '#141414', roughness: 0.8 }));
    w.position.set(x, 0.19, z);
    grp.add(w);
  });
  grp.rotation.y = 0.5;
  const puff = dust(50, 0, 0, 2.2, 0.8, 0.9);
  const glass = new Burst(new THREE.TetrahedronGeometry(0.03), mat({ color: '#cfeaff', roughness: 0.05 }), 30, () => ({
    p: [range(-0.5, 0.5), range(0.6, 0.9), range(-0.4, 0.4)], v: [range(-1.5, 1.5), range(0.8, 2.2), range(-1.5, 1.5)], axis: axis(), w: range(6, 16), r: 0.02,
  }));
  return {
    group: grp, extras: [puff.points, glass.mesh], cam: { pos: [0, 2.2, 6.4], look: [0, 0.5, 0] },
    update(u, hit) {
      const f = span(u, hit - 0.55, hit);
      const settle = u > hit ? Math.sin(span(u, hit, hit + 0.4) * Math.PI) * 0.12 * (1 - span(u, hit, hit + 0.6)) : 0;
      grp.position.set(0, (u < hit ? lerp(3.4, 0, f * f) : 0) + 0.02 + settle, 0);
      puff.points.visible = glass.mesh.visible = u >= hit;
      if (u >= hit) { puff.update(u - hit); glass.update(u - hit); }
    },
  };
})();

objs.elephant = (() => {
  const grp = new THREE.Group();
  const grey = mat({ color: '#8e9199', roughness: 0.85 });
  const add = (geo, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, grey);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    grp.add(m);
    return m;
  };
  add(new THREE.SphereGeometry(1, 32, 24), 0, 1.45, 0, 1.35, 0.95, 0.85);
  add(new THREE.SphereGeometry(0.62, 28, 20), 1.35, 1.75, 0);
  [[0.8, 0.45], [0.8, -0.45], [-0.75, 0.45], [-0.75, -0.45]].forEach(([x, z]) => add(new THREE.CylinderGeometry(0.28, 0.3, 1.0, 16), x, 0.5, z));
  const ear = new THREE.SphereGeometry(0.55, 20, 14);
  add(ear, 1.05, 1.85, 0.5, 0.25, 1.0, 0.9);
  add(ear, 1.05, 1.85, -0.5, 0.25, 1.0, 0.9);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(1.85, 1.6, 0), new THREE.Vector3(2.15, 1.1, 0), new THREE.Vector3(2.2, 0.5, 0), new THREE.Vector3(2.4, 0.25, 0)]);
  grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.13, 12), grey));
  const tuskC = new THREE.CatmullRomCurve3([new THREE.Vector3(1.75, 1.4, 0.22), new THREE.Vector3(2.05, 1.15, 0.3), new THREE.Vector3(2.3, 1.2, 0.32)]);
  grp.add(new THREE.Mesh(new THREE.TubeGeometry(tuskC, 16, 0.045, 8), mat({ color: '#f1e9d6', roughness: 0.4 })));
  const tuskC2 = new THREE.CatmullRomCurve3([new THREE.Vector3(1.75, 1.4, -0.22), new THREE.Vector3(2.05, 1.15, -0.3), new THREE.Vector3(2.3, 1.2, -0.32)]);
  grp.add(new THREE.Mesh(new THREE.TubeGeometry(tuskC2, 16, 0.045, 8), mat({ color: '#f1e9d6', roughness: 0.4 })));
  grp.rotation.y = -0.55;
  grp.position.x = -0.6;
  const puff = dust(70, 0, 0, 5, 1.4, 1.8);
  return {
    group: grp, extras: [puff.points], cam: { pos: [0, 3.2, 10.5], look: [0, 1.0, 0] },
    update(u, hit) {
      const f = span(u, hit - 0.6, hit);
      const squash = u > hit ? Math.sin(span(u, hit, hit + 0.4) * Math.PI) * 0.06 : 0;
      grp.position.y = (u < hit ? lerp(6, 0, f * f) : 0);
      grp.scale.set(1 + squash, 1 - squash, 1 + squash);
      crackPlane.scale.setScalar(Math.max(0.01, easeOutBack(span(u, hit, hit + 0.5)) * 9));
      crackPlane.material.opacity = u >= hit ? 1 : 0;
      puff.points.visible = u >= hit;
      if (u >= hit) puff.update(u - hit);
    },
  };
})();

objs.whale = (() => {
  const grp = new THREE.Group();
  const skin = mat({ color: '#5d7a99', roughness: 0.6, clearcoat: 0.3 });
  const belly = mat({ color: '#c9d6e2', roughness: 0.7 });
  const g = new THREE.SphereGeometry(1, 48, 32);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const taper = x < 0 ? 1 - Math.pow(-x, 1.6) * 0.75 : 1 - Math.pow(x, 3) * 0.15;
    p.setXYZ(i, x * 7, p.getY(i) * 1.6 * taper, p.getZ(i) * 1.7 * taper);
  }
  g.computeVertexNormals();
  const bodyMesh = new THREE.Mesh(g, skin);
  grp.add(bodyMesh);
  const under = new THREE.Mesh(g, belly);
  under.scale.set(0.97, 0.75, 0.9);
  under.position.y = -0.35;
  grp.add(under);
  const fl = new THREE.Shape();
  fl.moveTo(0, 0);
  fl.quadraticCurveTo(-0.6, 1.4, -1.6, 1.9);
  fl.quadraticCurveTo(-0.8, 0.6, -0.6, 0);
  fl.quadraticCurveTo(-0.8, -0.6, -1.6, -1.9);
  fl.quadraticCurveTo(-0.6, -1.4, 0, 0);
  const fluke = new THREE.Mesh(new THREE.ExtrudeGeometry(fl, { depth: 0.12, bevelEnabled: false }), skin);
  fluke.rotation.x = Math.PI / 2;
  fluke.position.set(-6.8, 0.15, 0);
  grp.add(fluke);
  [1, -1].forEach((sd) => {
    const fin = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), skin);
    fin.scale.set(1.2, 0.12, 0.45);
    fin.position.set(2.5, -0.7, sd * 1.6);
    fin.rotation.y = sd * 0.5;
    grp.add(fin);
  });
  grp.rotation.y = 0.35;
  const puff = dust(90, 0, 0, 16, 2.5, 3.5, 0.3);
  const rocks = new Burst(new THREE.DodecahedronGeometry(0.25), mat({ color: '#4b4e55', roughness: 0.9 }), 60, () => {
    const a = range(0, Math.PI * 2), sp = range(3, 9);
    return { p: [Math.cos(a) * 5, 0.5, Math.sin(a) * 5], v: [Math.cos(a) * sp, range(3, 9), Math.sin(a) * sp], axis: axis(), w: range(2, 6), r: 0.2, s: range(0.6, 1.8) };
  });
  return {
    group: grp, extras: [puff.points, rocks.mesh], cam: { pos: [0, 9, 30], look: [0, 0.5, 0] },
    update(u, hit) {
      const f = span(u, hit - 0.7, hit);
      const sink = u > hit ? smooth(span(u, hit, hit + 0.35)) : 0;
      grp.position.y = (u < hit ? lerp(18, 1.6, f * f) : lerp(1.6, 0.3, sink));
      crater(u > hit ? smooth(span(u, hit, hit + 0.35)) : 0);
      puff.points.visible = rocks.mesh.visible = u >= hit;
      if (u >= hit) { puff.update(u - hit); rocks.update(u - hit); }
    },
  };
})();

Object.values(objs).forEach((o) => {
  lab.add(o.group);
  (o.extras || []).forEach((e) => lab.add(e));
});

const space = new THREE.Group();
scene.add(space);
const starGeo = new THREE.BufferGeometry();
const sp = new Float32Array(3000 * 3);
for (let k = 0; k < 3000; k++) new THREE.Vector3(range(-1, 1), range(-1, 1), range(-1, 1)).normalize().multiplyScalar(900).toArray(sp, k * 3);
starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
space.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 2.2, color: '#dfe8ff', fog: false })));
const earthTex = canvasTexture(2048, 1024, (g, w, h) => {
  g.fillStyle = '#1b4f8f';
  g.fillRect(0, 0, w, h);
  for (let k = 0; k < 60; k++) {
    const x = rand() * w, y = h * range(0.15, 0.85), r = range(40, 160);
    g.fillStyle = rand() < 0.6 ? '#3d7a3a' : '#9a7b4f';
    g.beginPath();
    for (let a = 0; a <= 24; a++) {
      const ang = (a / 24) * Math.PI * 2, rr = r * range(0.6, 1.2);
      a ? g.lineTo(x + Math.cos(ang) * rr * 1.6, y + Math.sin(ang) * rr) : g.moveTo(x + Math.cos(ang) * rr * 1.6, y + Math.sin(ang) * rr);
    }
    g.fill();
  }
  for (let k = 0; k < 900; k++) {
    g.fillStyle = `rgba(255,255,255,${range(0.15, 0.45)})`;
    g.beginPath();
    g.ellipse(rand() * w, rand() * h, range(10, 70), range(4, 18), range(-0.3, 0.3), 0, Math.PI * 2);
    g.fill();
  }
});
const lavaTex = canvasTexture(2048, 1024, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let k = 0; k < 7; k++) cracks(g, range(0.2, 0.8) * w, range(0.25, 0.75) * h, 10, 420, 'rgba(255,140,40,1)', 9);
});
const earth = new THREE.Group();
const earthMat = new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.9, emissiveMap: lavaTex, emissive: new THREE.Color(0, 0, 0) });
earth.add(new THREE.Mesh(new THREE.SphereGeometry(6.37, 96, 64), earthMat));
const atmo = new THREE.Mesh(new THREE.SphereGeometry(6.6, 96, 64), new THREE.ShaderMaterial({
  uniforms: { glow: { value: new THREE.Color(0.35, 0.7, 1.6) } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 glow; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(vN,vV),0.0), 3.0); gl_FragColor = vec4(glow*f, f); }',
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
}));
earth.add(atmo);
space.add(earth);
const moonTex = canvasTexture(1024, 512, (g, w, h) => {
  g.fillStyle = '#9a9a9a';
  g.fillRect(0, 0, w, h);
  for (let k = 0; k < 400; k++) {
    const r = range(3, 26), x = rand() * w, y = rand() * h;
    g.fillStyle = `rgba(60,60,60,${range(0.15, 0.4)})`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(220,220,220,0.12)';
    g.beginPath(); g.arc(x - r * 0.2, y - r * 0.2, r * 0.7, 0, Math.PI * 2); g.fill();
  }
});
const moon = new THREE.Mesh(new THREE.SphereGeometry(1.74, 64, 48), new THREE.MeshStandardMaterial({ map: moonTex, roughness: 1 }));
space.add(moon);
const sunTex = canvasTexture(1024, 512, (g, w, h) => {
  g.fillStyle = '#ffb347';
  g.fillRect(0, 0, w, h);
  for (let k = 0; k < 2200; k++) {
    g.fillStyle = rand() < 0.5 ? 'rgba(255,120,20,0.18)' : 'rgba(255,240,180,0.2)';
    g.beginPath(); g.arc(rand() * w, rand() * h, range(4, 22), 0, Math.PI * 2); g.fill();
  }
});
const sun = new THREE.Mesh(new THREE.SphereGeometry(60, 64, 48), new THREE.MeshBasicMaterial({ map: sunTex, color: new THREE.Color(1.5, 1.05, 0.6) }));
const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(1.6, 0.9, 0.35), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
corona.scale.setScalar(210);
sun.add(corona);
space.add(sun);
const sunLight = new THREE.PointLight('#fff1d6', 0, 0, 0);
space.add(sunLight);
const fill = new THREE.DirectionalLight('#ffffff', 2.4);
fill.position.set(-30, 20, 40);
space.add(fill);

const hole = new THREE.Group();
hole.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 48), new THREE.MeshBasicMaterial({ color: '#000000' })));
const diskTex = canvasTexture(1024, 64, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, 'rgba(255,250,235,1)');
  grad.addColorStop(0.15, 'rgba(255,190,90,1)');
  grad.addColorStop(0.5, 'rgba(230,90,30,0.7)');
  grad.addColorStop(1, 'rgba(120,20,10,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  for (let k = 0; k < 300; k++) {
    g.fillStyle = `rgba(255,${Math.floor(range(150, 240))},120,${range(0.05, 0.25)})`;
    g.fillRect(rand() * w, rand() * h, range(20, 120), range(1, 4));
  }
});
const diskGeo = new THREE.RingGeometry(12, 38, 160, 1);
{
  const p = diskGeo.attributes.position, uv = diskGeo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getY(i));
    uv.setXY(i, (r - 12) / 26, (Math.atan2(p.getY(i), p.getX(i)) / Math.PI + 1) / 2);
  }
}
const disk = new THREE.Mesh(diskGeo, new THREE.MeshBasicMaterial({ map: diskTex, color: new THREE.Color(1.05, 0.8, 0.62), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
disk.rotation.x = -Math.PI / 2 + 0.22;
hole.add(disk);
const halo = new THREE.Mesh(new THREE.TorusGeometry(11, 0.5, 16, 120), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.2, 0.95) }));
hole.add(halo);
const holeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(0.45, 0.22, 0.1), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
holeGlow.scale.setScalar(70);
hole.add(holeGlow);
space.add(hole);
const stream = new Puff(260, { color: '#ffb35a', size: 2.4, life: 2.2, additive: true, make: (k) => ({ delay: (k / 260) * 4, p: [0, 0, 0], v: [0, 0, 0], rise: 0, a: range(0.6, 1) }) });
space.add(stream.points);
const sparks = new Burst(new THREE.DodecahedronGeometry(0.25), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.1, 0.35) }), 80, () => {
  const d = new THREE.Vector3(range(-1, 1), range(-0.2, 1), range(-1, 1)).normalize().multiplyScalar(range(2, 7));
  return { p: [0, 0, 0], v: [d.x, d.y, d.z], axis: axis(), w: range(3, 8), r: 0.1 };
}, { gravity: 0 });
space.add(sparks.mesh);

const ladder = ALL.map((s) => {
  const li = document.createElement('li');
  li.textContent = s.chip;
  ladderEl.append(li);
  return li;
});

function caption(t, from, to, small, big) {
  const show = (el, text, delay) => {
    const u = span(t, from + delay, from + delay + 0.35);
    const out = span(t, to - 0.25, to);
    el.textContent = text;
    el.style.opacity = u * (1 - out);
    el.style.transform = `scale(${0.6 + 0.4 * easeOutBack(u)})`;
  };
  show(smallEl, small, 0);
  show(bigEl, big, 0.25);
}

const COLORS = [[-4, '#f4f4f4'], [0, '#e8ff9e'], [3, '#ffe27a'], [5, '#ffab4a'], [22, '#ff6b6b'], [30, '#d48bff'], [36.9, '#1a1033']];
function massBox(m, t) {
  massEl.textContent = fmtMass(m);
  const L = m > 0 ? Math.log10(m) : -4;
  let c = new THREE.Color(COLORS[0][1]);
  for (let k = 1; k < COLORS.length; k++) {
    const [a, ca] = COLORS[k - 1], [b, cb] = COLORS[k];
    if (L >= a) c = new THREE.Color(ca).lerp(new THREE.Color(cb), clamp01((L - a) / (b - a)));
  }
  massEl.style.background = '#' + c.getHexString();
  massEl.style.color = L > 33 ? '#ffffff' : '#111111';
  massEl.style.transform = `scale(${1 + 0.035 * Math.sin(t * 38) * smoothstep(30, 36.9, L)})`;
}
function smoothstep(a, b, x) { return smooth(span(x, a, b)); }

const events = [];
ALL.forEach((s, i) => events.push({ t: starts[i] + hitOf(i), type: 'impact', key: s.key }));
events.push({ t: SPACE_AT, type: 'cut' });
events.push({ t: RESET_AT, type: 'reset' });
events.push({ t: OUTRO_AT + 0.3, type: 'ding' });

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const V = (a) => new THREE.Vector3().fromArray(a);

function render(t) {
  const st = stageAt(t);
  const { i, u } = st;
  const reset = st.reset;
  const inSpace = !reset && i >= LAB.length;
  lab.visible = !inSpace;
  space.visible = inSpace;
  key.visible = rim.visible = !inSpace;
  scene.background.copy(inSpace ? new THREE.Color('#000004') : LAB_BG);
  scene.fog.color.copy(scene.background);
  scene.fog.near = inSpace ? 5000 : 25;
  scene.fog.far = inSpace ? 6000 : 70;
  const m = massAt(t);
  let target = null;

  if (!inSpace) {
    const li = reset || t < INTRO ? 0 : i;
    const lu = reset || t < INTRO ? 0 : u;
    LAB.forEach((s, k) => {
      const o = objs[s.key];
      const vis = k === li;
      o.group.visible = vis;
      (o.extras || []).forEach((e) => { e.visible = vis && e.visible; });
      if (vis) o.update(lu, hitOf(k));
      else (o.extras || []).forEach((e) => { e.visible = false; });
    });
    const carIdx = LAB.findIndex((s) => s.key === 'car');
    const crushed = !reset && t >= INTRO && (li > carIdx || (li === carIdx && lu >= hitOf(carIdx)));
    const squash = li === carIdx && !reset ? smooth(span(lu, hitOf(carIdx), hitOf(carIdx) + 0.12)) : crushed ? 1 : 0;
    scaleGroup.scale.set(1 + squash * 0.25, 1 - squash * 0.8, 1 + squash * 0.25);
    scaleGroup.visible = reset || li <= carIdx + 1 || t < INTRO;
    const elIdx = LAB.findIndex((s) => s.key === 'elephant');
    if (reset || li < elIdx) { crackPlane.material.opacity = 0; crackPlane.scale.setScalar(0.01); }
    else if (li > elIdx) { crackPlane.material.opacity = 1; crackPlane.scale.setScalar(9); }
    const whIdx = LAB.findIndex((s) => s.key === 'whale');
    if (reset || li < whIdx) crater(0);
    let reading = '0.0';
    if (!reset && t >= INTRO) {
      if (li === 1 && lu >= hitOf(1)) reading = '0.2';
      else if (li === 2) reading = lu >= hitOf(2) ? '7.3' : '0.0';
      else if (li >= carIdx) reading = crushed ? 'Err' : '0.0';
    }
    if (li === 2 && lu >= hitOf(2)) scaleGroup.position.y = -0.015 * Math.sin(span(lu, hitOf(2), hitOf(2) + 0.3) * Math.PI);
    else scaleGroup.position.y = 0;
    setLcd(reading, reading === 'Err');
    target = objs[LAB[li].key].cam;
    const from = li > 0 && !reset && t >= INTRO ? objs[LAB[li - 1].key].cam : target;
    const b = smooth(span(lu, 0, 0.8));
    camPos.copy(V(from.pos).lerp(V(target.pos), b));
    camLook.copy(V(from.look).lerp(V(target.look), b));
  } else {
    const k = ALL[i].key;
    earth.visible = k !== 'hole';
    moon.visible = k === 'moon';
    sun.visible = k === 'sun' || (k === 'hole' && u < HITS.hole);
    hole.visible = k === 'hole';
    stream.points.visible = k === 'hole';
    sparks.mesh.visible = false;
    earth.rotation.y = t * 0.05;
    earthMat.emissive.setRGB(0, 0, 0);
    sunLight.intensity = 0;
    if (k === 'moon') {
      const hit = HITS.moon;
      earth.position.set(0, 0, 0);
      earth.scale.setScalar(1);
      const f = smooth(span(u, 0.4, hit));
      const p = new THREE.Vector3(-26, 16, -8).lerp(new THREE.Vector3(-4.6, 4.6, 1.5), f * f);
      moon.position.copy(p);
      moon.visible = u < hit + 0.05;
      const g = smooth(span(u, hit, hit + 1.5));
      earthMat.emissive.setRGB(1.6 * g, 0.7 * g, 0.2 * g);
      sparks.mesh.visible = u >= hit;
      sparks.mesh.position.set(-4.2, 4.2, 1.4);
      if (u >= hit) sparks.update(u - hit);
      camPos.set(lerp(8, 4, smooth(span(u, 0, 5))), lerp(6, 4, smooth(span(u, 0, 5))), lerp(52, 42, smooth(span(u, 0, 5))));
      camLook.set(-1.5, 1.5, 0);
    } else if (k === 'sun') {
      const hit = HITS.sun;
      sun.position.set(0, 0, -160);
      const f = smooth(span(u, 0.6, hit));
      earth.position.copy(new THREE.Vector3(18, 12, 60).lerp(new THREE.Vector3(0, 0, -105), f * f));
      earth.scale.setScalar(lerp(1, 0.3, f));
      earth.visible = u < hit;
      earthMat.emissive.setRGB(1.6 + f, 0.7 + f * 0.6, 0.2 + f * 0.3);
      sparks.mesh.visible = u >= hit;
      sparks.mesh.position.set(0, 0, -100);
      sparks.mesh.scale.setScalar(3);
      if (u >= hit) sparks.update(u - hit);
      camPos.set(lerp(40, 10, smooth(span(u, 0, 6))), lerp(25, 10, smooth(span(u, 0, 6))), lerp(140, 190, smooth(span(u, 0, 6))));
      camLook.set(0, 0, -120);
    } else {
      const hit = HITS.hole;
      hole.position.set(0, 0, 0);
      disk.rotation.z = t * 0.35;
      const f = smooth(span(u, 0.8, hit));
      sun.position.copy(new THREE.Vector3(170, 40, -60).lerp(new THREE.Vector3(0, 0, 0), f * f));
      const stretch = 1 + f * 2.5;
      sun.scale.set(lerp(1, 0.1, f), lerp(1, 0.1, f) * stretch, lerp(1, 0.1, f));
      sun.lookAt(hole.position);
      const sunPos = sun.position.clone();
      stream.items.forEach((it, n) => {
        const a = n * 0.37 + t * 1.6;
        const r = lerp(sunPos.length(), 14, (n % 10) / 10);
        it.p = [Math.cos(a) * r * 0.6 + sunPos.x * 0.4, Math.sin(a * 0.5) * 3, Math.sin(a) * r * 0.6 * 0.3 + sunPos.z * 0.4];
      });
      stream.update(u, smooth(span(u, 1.5, 3)) * (1 - span(u, hit, hit + 1)));
      const pull = smooth(span(u, 0, 7));
      camPos.set(lerp(60, 0, pull), lerp(50, 14, pull), lerp(260, 120, pull));
      camLook.set(0, 0, 0);
    }
  }

  let shake = 0;
  events.forEach((e) => {
    if (e.type === 'impact' && t >= e.t && t < RESET_AT) {
      const amp = { feather: 0, apple: 0.004, ball: 0.015, car: 0.05, elephant: 0.12, whale: 0.5, moon: 0.4, sun: 0.6, hole: 1.5 }[e.key];
      shake += amp * Math.exp(-(t - e.t) * 5);
    }
  });
  camera.position.copy(camPos).add(new THREE.Vector3(Math.sin(t * 53) * shake, Math.sin(t * 67) * shake, 0));
  camera.lookAt(camLook);
  bloom.strength = inSpace ? 0.55 : 0.5;

  massBox(m, t);
  if (t < INTRO) caption(t, -1, -0.5, '', '');
  else if (t < RESET_AT) {
    const end = i < LAB.length ? starts[i] + STAGE : starts[i] + LENS[ALL[i].key];
    caption(t, starts[i] + 0.3, Math.min(end, RESET_AT - 0.2), ALL[i].small, ALL[i].big);
  } else if (t < OUTRO_AT) caption(t, -1, -0.5, '', '');
  else caption(t, OUTRO_AT + 0.4, DURATION + 1, 'WHAT SHOULD WE', 'CRUSH NEXT?');

  const step = reset || t < INTRO ? -1 : i;
  ladder.forEach((li, k) => { li.className = k < step ? 'done' : k === step ? 'now' : ''; });

  let flash = 0;
  if (t >= HOLE_AT + HITS.hole) {
    flash = Math.pow(span(t, HOLE_AT + HITS.hole + 0.6, RESET_AT), 2);
    if (t >= RESET_AT) flash = 1 - smooth(span(t, RESET_AT + 0.8, OUTRO_AT + 0.4));
  }
  if (t >= SPACE_AT && t < SPACE_AT + 0.35) flash = Math.max(flash, 1 - span(t, SPACE_AT, SPACE_AT + 0.35));
  flashEl.style.opacity = flash;
  composer.render();
}

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

window.__render = render;
window.__timeline = { duration: DURATION, events, stages: ALL.map((s) => s.key) };
window.__speedAt = (t) => massAt(t);

let start = null;
function loop(now) {
  if (start === null) start = now;
  render(((now - start) / 1000) % DURATION);
  requestAnimationFrame(loop);
}
canvas.addEventListener('click', () => { start = null; });
if (!window.__manual) requestAnimationFrame(loop);
