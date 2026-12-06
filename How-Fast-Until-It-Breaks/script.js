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
const speedEl = document.getElementById('temp');
const smallEl = document.getElementById('small');
const bigEl = document.getElementById('big');
const ladderEl = document.getElementById('ladder');
const flashEl = document.getElementById('flash');

const STAGES = [
  { key: 'egg',    speed: 11,    small: 'EGG · ~11 km/h',            big: 'A DROP FROM KNEE HEIGHT', place: 'lab' },
  { key: 'phone',  speed: 16,    small: 'PHONE SCREEN · ~16 km/h',   big: 'FALLING FROM YOUR POCKET', place: 'lab' },
  { key: 'melon',  speed: 40,    small: 'WATERMELON · ~40 km/h',     big: 'A DROP FROM 2 FLOORS UP', place: 'lab' },
  { key: 'car',    speed: 64,    small: 'CAR · 64 km/h',             big: 'THE CRASH-TEST SPEED', place: 'lab' },
  { key: 'wall',   speed: 320,   small: 'BRICK WALL · ~320 km/h',    big: 'AN EF4 TORNADO', place: 'lab' },
  { key: 'window', speed: 1235,  small: 'WINDOW · 1,235 km/h',       big: 'THE SOUND BARRIER', place: 'lab' },
  { key: 'iss',    speed: 28000, small: 'SPACE STATION · 28,000 km/h', big: 'A FLECK OF PAINT DID THIS', place: 'space' },
];
const METEOR = { key: 'meteor', speed: 69000, small: 'METEOR · ~69,000 km/h', big: 'IT EXPLODED IN THE AIR', place: 'space' };
const ALL = [...STAGES, METEOR];

const INTRO = 1, STAGE = 6.6, METEOR_LEN = 8.5, OUTRO = 6.3;
const IMPACT = 2.4, METEOR_IMPACT = 4.2;
const METEOR_AT = INTRO + STAGES.length * STAGE;
const RESET_AT = METEOR_AT + METEOR_IMPACT + 1.3;
const OUTRO_AT = METEOR_AT + METEOR_LEN;
const DURATION = OUTRO_AT + OUTRO;
const stageStart = (i) => INTRO + i * STAGE;

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const span = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (u) => u * u * (3 - 2 * u);
const smoothstep = (a, b, x) => smooth(span(x, a, b));
const lerp = (a, b, u) => a + (b - a) * u;
const easeOutBack = (u) => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
let seed = 11;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const range = (a, b) => a + rand() * (b - a);

function slowmo(u, hit) {
  if (u < hit) return u;
  if (u < hit + 1.2) return hit + 0.3 * (u - hit);
  return hit + 0.36 + (u - hit - 1.2);
}

function speedAt(t) {
  if (t >= RESET_AT || t < INTRO) return 0;
  if (t >= METEOR_AT) return lerp(STAGES.at(-1).speed, METEOR.speed, smoothstep(METEOR_AT + 0.4, METEOR_AT + METEOR_IMPACT, t));
  let prev = 0;
  for (let i = 0; i < STAGES.length; i++) {
    const s = stageStart(i);
    if (t < s + IMPACT) return lerp(prev, STAGES[i].speed, smoothstep(s + 0.3, s + IMPACT, t));
    prev = STAGES[i].speed;
  }
  return prev;
}

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.4;
const LAB_BG = new THREE.Color('#0b0d12');
scene.background = LAB_BG.clone();
scene.fog = new THREE.Fog(LAB_BG.clone(), 12, 30);

const camera = new THREE.PerspectiveCamera(38, 9 / 16, 0.05, 400);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.5, 0.5, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());

scene.add(new THREE.HemisphereLight('#a8bcff', '#1a1612', 0.55));
const key = new THREE.SpotLight('#ffffff', 70, 30, 0.55, 0.6);
key.position.set(-3, 7, 5);
scene.add(key);
const rim = new THREE.DirectionalLight('#9fc0ff', 1.4);
rim.position.set(4, 3, -4);
scene.add(rim);

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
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

function blobShape(r, lobes = [[3, 0.12, 0], [5, 0.08, 1.2], [8, 0.05, 0.4]]) {
  const s = new THREE.Shape();
  for (let k = 0; k <= 72; k++) {
    const a = (k / 72) * Math.PI * 2;
    const rr = r * (1 + lobes.reduce((acc, [n, amp, ph]) => acc + amp * Math.sin(n * a + ph), 0));
    k ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const g = new THREE.ShapeGeometry(s, 4);
  g.rotateX(-Math.PI / 2);
  return g;
}

function cracks(g, w, h, cx, cy, arms, reach, rings) {
  g.strokeStyle = 'rgba(235, 245, 255, 0.95)';
  g.lineCap = 'round';
  const local = (a, len, x, y, width, depth) => {
    let px = x, py = y;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(px, py);
    const steps = 8;
    for (let k = 1; k <= steps; k++) {
      a += range(-0.35, 0.35);
      px += Math.cos(a) * len / steps;
      py += Math.sin(a) * len / steps;
      g.lineTo(px, py);
      if (depth < 2 && rand() < 0.22) {
        g.stroke();
        local(a + range(-1, 1), len * 0.45, px, py, width * 0.6, depth + 1);
        g.lineWidth = width;
        g.beginPath();
        g.moveTo(px, py);
      }
    }
    g.stroke();
  };
  for (let k = 0; k < arms; k++) local((k / arms) * Math.PI * 2 + range(-0.2, 0.2), reach * range(0.6, 1.1), cx, cy, 3, 0);
  for (let r = 1; r <= rings; r++) {
    g.lineWidth = 1.5;
    g.beginPath();
    for (let k = 0; k <= arms; k++) {
      const a = (k / arms) * Math.PI * 2;
      const rr = reach * 0.22 * r * range(0.85, 1.15);
      k ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.beginPath();
  g.arc(cx, cy, reach * 0.04, 0, Math.PI * 2);
  g.fill();
}

class Burst {
  constructor(geo, material, n, make, { gravity = 9, floor = 0, drag = 5 } = {}) {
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
  update(tau) {
    const g = this.gravity;
    this.items.forEach((it, k) => {
      const t = Math.max(0, tau - (it.delay || 0));
      const [x0, y0, z0] = it.p;
      const [vx, vy, vz] = it.v;
      const r = it.r ?? 0.03;
      let x, y, z, spin;
      const land = g > 0 ? (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, y0 - r - this.floor))) / g : Infinity;
      if (t < land) {
        x = x0 + vx * t;
        y = y0 + vy * t - 0.5 * g * t * t;
        z = z0 + vz * t;
        spin = t;
      } else {
        const s = (1 - Math.exp(-this.drag * (t - land))) / this.drag;
        x = x0 + vx * land + vx * 0.35 * s;
        y = this.floor + r;
        z = z0 + vz * land + vz * 0.35 * s;
        spin = land + 0.35 * s;
      }
      this.p.set(x, y, z);
      this.q.setFromAxisAngle(it.axis, it.w * spin + (it.a0 || 0));
      this.s.setScalar(it.s ?? 1);
      this.m.compose(this.p, this.q, this.s);
      this.mesh.setMatrixAt(k, this.m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
const axis = () => new THREE.Vector3(range(-1, 1), range(-1, 1), range(-1, 1)).normalize();

class Puff {
  constructor(n, { color = '#ffffff', size = 0.4, life = 1.6, additive = false, make }) {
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
  }
  update(tau, strength = 1) {
    const pos = this.geo.attributes.position;
    const col = this.geo.attributes.color;
    this.items.forEach((it, k) => {
      const age = tau - it.delay;
      if (age < 0 || age > this.life) {
        pos.setXYZ(k, 0, -50, 0);
        return;
      }
      const u = age / this.life;
      const e = 1 - Math.exp(-age * 2.5);
      pos.setXYZ(k, it.p[0] + it.v[0] * e, it.p[1] + it.v[1] * e + it.rise * age, it.p[2] + it.v[2] * e);
      const a = Math.sin(Math.PI * Math.min(1, u * 1.4)) * (1 - u) * strength * it.a;
      const c = this.base.clone().multiplyScalar(this.additive ? a : 1);
      col.setXYZ(k, c.r, c.g, c.b);
      if (!this.additive) col.setXYZ(k, c.r * a + 0.04 * (1 - a), c.g * a + 0.05 * (1 - a), c.b * a + 0.07 * (1 - a));
    });
    pos.needsUpdate = true;
    col.needsUpdate = true;
  }
}

const lab = new THREE.Group();
scene.add(lab);
const floorTex = canvasTexture(1024, 1024, (g, w, h) => {
  g.fillStyle = '#2a2c31';
  g.fillRect(0, 0, w, h);
  for (let k = 0; k < 9000; k++) {
    g.fillStyle = `rgba(${rand() < 0.5 ? '255,255,255' : '0,0,0'}, ${range(0.02, 0.06)})`;
    g.fillRect(rand() * w, rand() * h, range(1, 4), range(1, 4));
  }
  g.strokeStyle = 'rgba(255,255,255,0.08)';
  g.lineWidth = 3;
  for (let k = 0; k <= 8; k++) {
    g.beginPath(); g.moveTo(k * w / 8, 0); g.lineTo(k * w / 8, h); g.stroke();
    g.beginPath(); g.moveTo(0, k * h / 8); g.lineTo(w, k * h / 8); g.stroke();
  }
});
floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
floorTex.repeat.set(6, 6);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85, metalness: 0.05 }));
floor.rotation.x = -Math.PI / 2;
lab.add(floor);
const stripeTex = canvasTexture(512, 64, (g, w, h) => {
  g.fillStyle = '#f2c230';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#151515';
  for (let x = -h; x < w; x += 64) {
    g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + h, 0); g.lineTo(x + h, 0); g.fill();
  }
});
stripeTex.wrapS = THREE.RepeatWrapping;
stripeTex.repeat.set(8, 1);
const stripe = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.22), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.7 }));
stripe.rotation.x = -Math.PI / 2;
stripe.position.set(0, 0.002, -1.6);
lab.add(stripe);

const space = new THREE.Group();
scene.add(space);
const starGeo = new THREE.BufferGeometry();
const starPos = new Float32Array(2400 * 3);
for (let k = 0; k < 2400; k++) {
  const v = new THREE.Vector3(range(-1, 1), range(-1, 1), range(-1, 1)).normalize().multiplyScalar(150);
  v.toArray(starPos, k * 3);
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
space.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.5, color: '#dfe8ff', fog: false })));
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
const earth = new THREE.Mesh(new THREE.SphereGeometry(30, 96, 64), new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.9, fog: false }));
space.add(earth);
const atmo = new THREE.Mesh(new THREE.SphereGeometry(30.6, 96, 64), new THREE.ShaderMaterial({
  uniforms: { glow: { value: new THREE.Color(0.35, 0.7, 1.6) } },
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vView = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform vec3 glow;
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      float f = pow(1.0 - max(dot(vNormal, vView), 0.0), 3.5);
      gl_FragColor = vec4(glow * f, f);
    }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
}));
space.add(atmo);
const sunLight = new THREE.DirectionalLight('#fff4e0', 3);
sunLight.position.set(-6, 4, 5);
space.add(sunLight);

const stages = {};

stages.egg = (() => {
  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.3, 48, 32);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) * 1.3;
    const k = 1 - 0.16 * Math.max(0, y) / 0.39;
    p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  const shellMat = new THREE.MeshPhysicalMaterial({ color: '#e7c49c', roughness: 0.55, clearcoat: 0.2 });
  const egg = new THREE.Mesh(geo, shellMat);
  group.add(egg);
  const shells = new Burst(new THREE.SphereGeometry(0.3, 5, 4, 0, 0.75, 0, 0.6), new THREE.MeshPhysicalMaterial({ color: '#e7c49c', roughness: 0.55, side: THREE.DoubleSide }), 34, () => {
    const a = range(0, Math.PI * 2), sp = range(0.5, 1.8);
    return { p: [range(-0.1, 0.1), 0.15, range(-0.1, 0.1)], v: [Math.cos(a) * sp, range(0.6, 2.4), Math.sin(a) * sp], axis: axis(), w: range(4, 12), r: 0.03, s: range(0.5, 1) };
  });
  group.add(shells.mesh);
  const white = new THREE.Mesh(blobShape(0.55), new THREE.MeshPhysicalMaterial({ color: '#f4f2ea', roughness: 0.1, transparent: true, opacity: 0.75, clearcoat: 1 }));
  white.position.y = 0.004;
  const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.15, 32, 16), new THREE.MeshPhysicalMaterial({ color: '#ffb21a', roughness: 0.15, clearcoat: 1 }));
  group.add(white, yolk);
  return {
    group,
    cam: { pos: [0, 1.3, 4.8], look: [0, 0.32, 0] },
    update(v) {
      const fall = span(v, IMPACT - 0.5, IMPACT);
      const broken = v >= IMPACT;
      egg.visible = !broken;
      egg.position.y = 0.39 + 0.6 * (1 - fall * fall);
      egg.rotation.z = 0.25 + Math.sin(v * 1.3) * 0.05 * (1 - fall);
      shells.mesh.visible = broken;
      if (broken) shells.update(v - IMPACT);
      const s = easeOutBack(span(v, IMPACT, IMPACT + 0.35));
      white.visible = yolk.visible = broken;
      white.scale.setScalar(Math.max(0.01, s));
      yolk.scale.set(Math.max(0.01, s), Math.max(0.01, s) * 0.55, Math.max(0.01, s));
      yolk.position.set(0.05, 0.04, 0.02);
    },
  };
})();

stages.phone = (() => {
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  group.add(pivot);
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.07, 1.45, 4, 0.06), new THREE.MeshPhysicalMaterial({ color: '#15161a', metalness: 0.6, roughness: 0.3, clearcoat: 1 }));
  const wall = canvasTexture(512, 1024, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#5b2bd6');
    grad.addColorStop(1, '#0fb5c9');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = '900 150px Inter, sans-serif';
    g.fillText('12:00', w / 2, h * 0.28);
    g.font = '700 40px Inter, sans-serif';
    g.fillText('Sunday', w / 2, h * 0.33);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 1.37), new THREE.MeshBasicMaterial({ map: wall, color: new THREE.Color(0.9, 0.9, 0.9) }));
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = 0.036;
  const crackTex = canvasTexture(512, 1024, (g, w, h) => cracks(g, w, h, w * 0.82, h * 0.9, 14, 520, 3));
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 1.37), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false }));
  crack.rotation.x = -Math.PI / 2;
  crack.position.y = 0.038;
  pivot.add(body, screen, crack);
  const slivers = new Burst(new THREE.TetrahedronGeometry(0.025), new THREE.MeshPhysicalMaterial({ color: '#d9f2ff', roughness: 0.05, metalness: 0.2 }), 16, () => ({
    p: [0.3, 0.06, 0.65], v: [range(-0.6, 0.9), range(0.5, 1.6), range(-0.3, 0.9)], axis: axis(), w: range(8, 20), r: 0.015,
  }));
  group.add(slivers.mesh);
  return {
    group,
    cam: { pos: [0, 2.3, 3.7], look: [0, 0.15, -0.1] },
    update(v) {
      const fall = span(v, IMPACT - 0.5, IMPACT);
      const settle = smooth(span(v, IMPACT, IMPACT + 0.35));
      const tilt = lerp(0.55, 0, settle);
      pivot.rotation.set(tilt, 0.2, -0.18 * (1 - settle));
      const restY = 0.035 + Math.sin(tilt) * 0.72;
      const bounce = v >= IMPACT ? Math.sin(Math.PI * span(v, IMPACT, IMPACT + 0.3)) * 0.06 : 0;
      pivot.position.y = v < IMPACT ? restY + 1.0 * (1 - fall * fall) : 0.035 + (restY - 0.035) * (1 - settle) + bounce;
      crack.material.opacity = v >= IMPACT ? smooth(span(v, IMPACT, IMPACT + 0.06)) : 0;
      slivers.mesh.visible = v >= IMPACT;
      if (v >= IMPACT) slivers.update(v - IMPACT);
    },
  };
})();

stages.melon = (() => {
  const group = new THREE.Group();
  const rind = canvasTexture(1024, 512, (g, w, h) => {
    g.fillStyle = '#2f6b2a';
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 16; k++) {
      g.fillStyle = '#163d16';
      g.beginPath();
      const x0 = (k / 16) * w;
      g.moveTo(x0, 0);
      for (let y = 0; y <= h; y += 16) g.lineTo(x0 + Math.sin(y * 0.05 + k) * 10 + 14, y);
      for (let y = h; y >= 0; y -= 16) g.lineTo(x0 + Math.sin(y * 0.05 + k) * 10 - 14, y);
      g.fill();
    }
  });
  const melon = new THREE.Mesh(new THREE.SphereGeometry(0.5, 48, 32), new THREE.MeshPhysicalMaterial({ map: rind, roughness: 0.35, clearcoat: 0.6 }));
  melon.scale.set(1.25, 0.95, 1);
  group.add(melon);
  const chunks = new Burst(new THREE.DodecahedronGeometry(0.09), new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.5 }), 60, (k) => {
    const a = range(0, Math.PI * 2), sp = range(0.8, 3);
    return { p: [range(-0.3, 0.3), 0.3, range(-0.2, 0.2)], v: [Math.cos(a) * sp, range(0.8, 3.4), Math.sin(a) * sp * 0.8], axis: axis(), w: range(3, 10), r: 0.06,
      s: range(0.5, 1.6), color: new THREE.Color(k % 5 === 0 ? '#2f6b2a' : k % 9 === 0 ? '#f6e7c4' : '#e0313b') };
  });
  group.add(chunks.mesh);
  const juice = new THREE.Mesh(blobShape(0.8, [[4, 0.18, 0.3], [7, 0.1, 1], [11, 0.06, 2]]), new THREE.MeshPhysicalMaterial({ color: '#b5122b', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.9 }));
  juice.position.y = 0.004;
  group.add(juice);
  return {
    group,
    cam: { pos: [0, 1.7, 5.8], look: [0, 0.5, 0] },
    update(v) {
      const fall = span(v, IMPACT - 0.5, IMPACT);
      const broken = v >= IMPACT;
      melon.visible = !broken;
      melon.position.y = 0.475 + 1.15 * (1 - fall * fall);
      melon.rotation.y = v * 0.4;
      chunks.mesh.visible = juice.visible = broken;
      if (broken) chunks.update(v - IMPACT);
      juice.scale.setScalar(Math.max(0.01, smooth(span(v, IMPACT, IMPACT + 0.5))));
    },
  };
})();

function deformable(geo) {
  return { geo, base: Float32Array.from(geo.attributes.position.array) };
}
function fixNormals(geo) {
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  for (let i = 0; i < n.count; i++) if (!(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 1e-6)) n.setXYZ(i, 0, 1, 0);
}
function painted(geo, color) {
  const c = new THREE.Color(color);
  const arr = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo.index ? geo.toNonIndexed() : geo;
}

stages.car = (() => {
  const group = new THREE.Group();
  const barrier = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.05, 1.7), new THREE.MeshStandardMaterial({ color: '#8d8f93', roughness: 0.9 }));
  barrier.position.set(1.55, 0.525, 0);
  group.add(barrier);
  const car = new THREE.Group();
  group.add(car);
  const bodyGeo = painted(new THREE.BoxGeometry(2.0, 0.42, 0.92, 24, 4, 8).translate(0, 0.38, 0), '#d7263d');
  const cabinGeo = painted(new THREE.BoxGeometry(1.05, 0.38, 0.84, 12, 4, 8).translate(-0.18, 0.78, 0), '#1f2a36');
  const lightsGeo = painted(new THREE.BoxGeometry(0.04, 0.1, 0.22, 1, 1, 2).translate(1.0, 0.44, 0.3), '#fff6c8');
  const lights2 = painted(new THREE.BoxGeometry(0.04, 0.1, 0.22, 1, 1, 2).translate(1.0, 0.44, -0.3), '#fff6c8');
  const body = deformable(mergeGeometries([bodyGeo, cabinGeo, lightsGeo, lights2]));
  const bodyMesh = new THREE.Mesh(body.geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.3, clearcoat: 1 }));
  car.add(bodyMesh);
  const wheelGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.14, 24).rotateX(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.8 });
  const wheels = [[0.62, 0.48], [0.62, -0.48], [-0.62, 0.48], [-0.62, -0.48]].map(([x, z]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.19, z);
    car.add(w);
    return w;
  });
  const glass = new Burst(new THREE.TetrahedronGeometry(0.035), new THREE.MeshPhysicalMaterial({ color: '#cfeaff', roughness: 0.05 }), 40, () => ({
    p: [1.15, range(0.5, 0.9), range(-0.4, 0.4)], v: [range(-1.6, 0.4), range(0.8, 2.6), range(-1.6, 1.6)], axis: axis(), w: range(8, 20), r: 0.02,
  }));
  const smoke = new Puff(40, { color: '#b9bcc4', size: 0.9, life: 2.2, make: (k) => ({
    delay: k * 0.015, p: [1.05, 0.3, range(-0.4, 0.4)], v: [range(-0.9, 0.2), range(0.2, 0.9), range(-0.8, 0.8)], rise: 0.25, a: range(0.4, 0.8),
  }) });
  group.add(glass.mesh, smoke.points);
  const FRONT = 1.0, ZONE = 0.95;
  let lastCrush = -1;
  return {
    group,
    cam: { pos: [0.3, 2.1, 8.4], look: [0.55, 0.25, 0] },
    update(v) {
      const crush = v >= IMPACT ? 0.55 * smooth(span(v, IMPACT, IMPACT + 0.12)) : 0;
      if (crush !== lastCrush) {
        lastCrush = crush;
        const pos = body.geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = body.base[i * 3], y = body.base[i * 3 + 1], z = body.base[i * 3 + 2];
          const k = clamp01((x - (FRONT - ZONE)) / ZONE);
          const nx = x - crush * Math.pow(k, 1.3);
          const ny = y + crush * k * (0.08 * Math.sin(x * 22) * Math.cos(z * 9) + 0.06);
          pos.setXYZ(i, nx, ny, z * (1 + crush * k * 0.12));
        }
        pos.needsUpdate = true;
        fixNormals(body.geo);
      }
      const contactX = 1.275 - FRONT + 0.55;
      const x = v < IMPACT ? contactX - 5.2 * (IMPACT - v) : contactX - 0.2 * smooth(span(v, IMPACT + 0.04, IMPACT + 0.7));
      car.position.x = x;
      car.rotation.z = v >= IMPACT ? -0.06 * Math.sin(Math.PI * span(v, IMPACT, IMPACT + 0.5)) : 0;
      wheels.forEach((w) => { w.rotation.z = -x / 0.19; });
      wheels[0].position.x = wheels[1].position.x = 0.62 - crush * 0.35;
      glass.mesh.visible = smoke.points.visible = v >= IMPACT;
      if (v >= IMPACT) {
        glass.update(v - IMPACT);
        smoke.update(v - IMPACT);
      }
    },
  };
})();

stages.wall = (() => {
  const group = new THREE.Group();
  const COLS = 8, ROWS = 9;
  const bricks = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const off = r % 2 ? 0.195 : 0;
      bricks.push({ x: (c - (COLS - 1) / 2) * 0.39 + off - 0.1, y: 0.095 + r * 0.19, row: r });
    }
  }
  const brickMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const wall = new Burst(new RoundedBoxGeometry(0.37, 0.17, 0.2, 2, 0.015), brickMat, bricks.length, (k) => {
    const b = bricks[k];
    return {
      p: [b.x, b.y, 0], v: [range(2.2, 6.5), range(0.4, 3.2), range(-1.2, 2.6)], axis: axis(), w: range(2, 8), r: 0.09,
      delay: (ROWS - 1 - b.row) * 0.035 + range(0, 0.12) + Math.max(0, -b.x) * 0.06,
      color: new THREE.Color().setHSL(range(0.01, 0.04), range(0.45, 0.6), range(0.3, 0.42)),
    };
  }, { drag: 3 });
  group.add(wall.mesh);
  const streakGeo = new THREE.BoxGeometry(1.4, 0.012, 0.012);
  const streakMat = new THREE.MeshBasicMaterial({ color: '#dfe9ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const streaks = new THREE.InstancedMesh(streakGeo, streakMat, 70);
  const streakSeeds = Array.from({ length: 70 }, () => [rand() * 14, range(0.1, 2.8), range(-2, 2.5), range(0.6, 1.4)]);
  group.add(streaks);
  const dust = new Puff(50, { color: '#9c8a78', size: 0.9, life: 2, make: (k) => ({
    delay: range(0, 0.4), p: [range(-1.4, 1.4), range(0.1, 1.6), 0], v: [range(1.5, 4), range(0, 0.8), range(-0.5, 1)], rise: 0.1, a: range(0.3, 0.7),
  }) });
  group.add(dust.points);
  const m = new THREE.Matrix4();
  return {
    group,
    cam: { pos: [-0.3, 1.7, 8.6], look: [0.2, 0.55, 0] },
    update(v, t) {
      const flow = smoothstep(0.2, IMPACT, v);
      wall.update(v >= IMPACT ? v - IMPACT : 0);
      streakMat.opacity = 0.15 + 0.55 * flow;
      streakSeeds.forEach(([x0, y, z, k], i) => {
        const x = ((x0 + t * (3 + 22 * flow) * k) % 14) - 7;
        m.makeScale(0.5 + 1.5 * flow, 1, 1).setPosition(x, y, z);
        streaks.setMatrixAt(i, m);
      });
      streaks.instanceMatrix.needsUpdate = true;
      dust.points.visible = v >= IMPACT;
      if (v >= IMPACT) dust.update(v - IMPACT);
    },
  };
})();

stages.window = (() => {
  const group = new THREE.Group();
  const W = 1.6, H = 2.0, CY = 1.25;
  const frameMat = new THREE.MeshStandardMaterial({ color: '#ececec', roughness: 0.6 });
  [[0, CY + H / 2, W + 0.2, 0.1], [0, CY - H / 2, W + 0.2, 0.1], [-W / 2, CY, 0.1, H], [W / 2, CY, 0.1, H]].forEach(([x, y, w, h]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), frameMat);
    b.position.set(x, y, 0);
    group.add(b);
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshBasicMaterial({
    map: canvasTexture(16, 256, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#1d4f9c');
      grad.addColorStop(1, '#8cc4ef');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    }), fog: false,
  }));
  sky.position.set(0, 6, -14);
  group.add(sky);
  const shardMat = new THREE.MeshPhysicalMaterial({ color: '#cfeeff', roughness: 0.03, transparent: true, opacity: 0.32, side: THREE.DoubleSide, clearcoat: 1 });
  const GX = 6, GY = 8;
  const pts = [];
  for (let j = 0; j <= GY; j++) {
    for (let i = 0; i <= GX; i++) {
      const edge = i === 0 || j === 0 || i === GX || j === GY;
      pts.push([(-W / 2 + 0.05) + (W - 0.1) * i / GX + (edge ? 0 : range(-0.07, 0.07)), (CY - H / 2 + 0.05) + (H - 0.1) * j / GY + (edge ? 0 : range(-0.07, 0.07))]);
    }
  }
  const shards = [];
  const id = (i, j) => j * (GX + 1) + i;
  for (let j = 0; j < GY; j++) {
    for (let i = 0; i < GX; i++) {
      const quads = rand() < 0.5 ? [[id(i, j), id(i + 1, j), id(i + 1, j + 1)], [id(i, j), id(i + 1, j + 1), id(i, j + 1)]] : [[id(i, j), id(i + 1, j), id(i, j + 1)], [id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]];
      quads.forEach((tri) => {
        const c = tri.reduce((a, k) => [a[0] + pts[k][0] / 3, a[1] + pts[k][1] / 3], [0, 0]);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tri.flatMap((k) => [pts[k][0] - c[0], pts[k][1] - c[1], 0])), 3));
        g.computeVertexNormals();
        const mesh = new THREE.Mesh(g, shardMat);
        group.add(mesh);
        const dx = c[0], dy = c[1] - CY;
        shards.push({ mesh, c, v: [dx * range(1, 2.5), range(-0.2, 1.4) + dy * 0.6, range(2.5, 5)], ax: axis(), w: range(4, 12), d: Math.hypot(dx, dy) * 0.05 });
      });
    }
  }
  const jet = new THREE.Group();
  const grey = new THREE.MeshStandardMaterial({ color: '#9aa3ad', metalness: 0.6, roughness: 0.35 });
  jet.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 1.8, 16).rotateZ(Math.PI / 2), grey));
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 16).rotateZ(-Math.PI / 2), grey);
  nose.position.x = 1.15;
  jet.add(nose);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 1.8), grey);
  wing.position.x = -0.1;
  jet.add(wing);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.45, 0.03), grey);
  fin.position.set(-0.75, 0.22, 0);
  jet.add(fin);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 32, 1, true).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
  cone.position.x = -0.1;
  jet.add(cone);
  jet.position.set(0, 3.6, -9);
  group.add(jet);
  const shock = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  group.add(shock);
  const q = new THREE.Quaternion();
  return {
    group,
    cam: { pos: [0, 1.5, 6.9], look: [0, 0.95, 0] },
    update(v) {
      const jx = (v - (IMPACT - 0.35)) * 26;
      jet.position.x = jx;
      jet.visible = Math.abs(jx) < 30;
      cone.material.opacity = 0.35 + 0.15 * Math.sin(v * 50);
      const sw = v - (IMPACT - 0.35);
      shock.visible = sw > 0 && sw < 1.5;
      if (shock.visible) {
        shock.position.set(0, 3.6, -9);
        shock.scale.setScalar(0.5 + sw * 9);
        shock.material.opacity = 0.18 * (1 - sw / 1.5);
      }
      const tau = v - IMPACT;
      shards.forEach((s) => {
        const t = Math.max(0, tau - s.d);
        const g = 9;
        let y = s.c[1] + s.v[1] * t - 0.5 * g * t * t;
        const ok = tau > s.d;
        y = Math.max(0.02, y);
        s.mesh.position.set(s.c[0] + (ok ? s.v[0] * t : 0), ok ? y : s.c[1], ok ? Math.min(s.v[2] * t, 3) : 0);
        q.setFromAxisAngle(s.ax, ok ? s.w * Math.min(t, 0.6 + t * 0.2) : 0);
        s.mesh.quaternion.copy(q);
      });
      shardMat.opacity = 0.32 + (tau > 0 ? 0.25 * (1 - span(tau, 0, 0.3)) : 0);
    },
  };
})();

stages.iss = (() => {
  const group = new THREE.Group();
  const hex = new THREE.Shape();
  const hole = new THREE.Path();
  for (let k = 0; k <= 6; k++) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
    const o = [Math.cos(a) * 1.55, Math.sin(a) * 1.55];
    const i = [Math.cos(a) * 1.25, Math.sin(a) * 1.25];
    k ? hex.lineTo(...o) : hex.moveTo(...o);
    k ? hole.lineTo(...i) : hole.moveTo(...i);
  }
  hex.holes.push(hole);
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(hex, { depth: 0.25, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }), new THREE.MeshStandardMaterial({ color: '#c9cdd3', metalness: 0.7, roughness: 0.35 }));
  frame.position.z = -0.25;
  group.add(frame);
  const glassShape = new THREE.Shape();
  for (let k = 0; k <= 6; k++) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
    k ? glassShape.lineTo(Math.cos(a) * 1.26, Math.sin(a) * 1.26) : glassShape.moveTo(Math.cos(a) * 1.26, Math.sin(a) * 1.26);
  }
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(glassShape), new THREE.MeshBasicMaterial({ color: '#bcd9ff', transparent: true, opacity: 0.012, depthWrite: false }));
  group.add(glass);
  const chipTex = canvasTexture(512, 512, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.18);
    grad.addColorStop(0, 'rgba(255,255,255,0.5)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(w / 2, h / 2, 34, 0, Math.PI * 2);
    g.stroke();
    cracks(g, w, h, w / 2, h / 2, 12, 140, 1);
  });
  const chip = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: chipTex, color: new THREE.Color(0.75, 0.78, 0.82), transparent: true, depthWrite: false }));
  chip.position.set(0.32, 0.38, 0.005);
  group.add(chip);
  const fleck = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4, 4) }));
  group.add(fleck);
  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(3, 3, 3.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  spark.position.copy(chip.position).setZ(0.02);
  group.add(spark);
  const from = new THREE.Vector3(2.5, 2.2, -14);
  const to = chip.position.clone();
  return {
    group,
    cam: { pos: [0, 0, 3.6], look: [0, 0.1, -2] },
    camAt(v) {
      const z = smoothstep(IMPACT + 0.2, IMPACT + 1.6, v);
      return { pos: [lerp(0, 0.28, z), lerp(0, 0.33, z), lerp(3.6, 0.95, z)], look: [lerp(0, 0.32, z), lerp(0.1, 0.38, z), lerp(-2, 0, z)] };
    },
    update(v) {
      const f = span(v, IMPACT - 0.12, IMPACT);
      fleck.visible = v > IMPACT - 0.12 && v < IMPACT;
      const p = from.clone().lerp(to, f);
      fleck.position.copy(p);
      fleck.lookAt(to);
      fleck.rotateX(Math.PI / 2);
      fleck.scale.y = 2.5;
      chip.material.opacity = v >= IMPACT ? smooth(span(v, IMPACT, IMPACT + 0.08)) : 0;
      const s = v >= IMPACT ? Math.exp(-(v - IMPACT) * 5) : 0;
      spark.visible = s > 0.01;
      spark.scale.setScalar(0.05 + s * 0.35);
      spark.material.opacity = s;
    },
  };
})();

stages.meteor = (() => {
  const group = new THREE.Group();
  const rock = new THREE.DodecahedronGeometry(0.4, 2);
  const rp = rock.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(rp, i);
    v.multiplyScalar(0.8 + 0.35 * (0.5 + 0.5 * Math.sin(v.x * 9 + v.y * 7) * Math.cos(v.z * 8)));
    rp.setXYZ(i, v.x, v.y, v.z);
  }
  rock.computeVertexNormals();
  const meteor = new THREE.Mesh(rock, new THREE.MeshStandardMaterial({ color: '#3b332d', roughness: 0.95, emissive: '#ff5a10', emissiveIntensity: 0 }));
  group.add(meteor);
  const trail = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.0, 0.3), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  group.add(trail);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(2.5, 1.3, 0.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  group.add(glow);
  const bits = new Burst(new THREE.DodecahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.1, 0.35) }), 70, () => {
    const d = new THREE.Vector3(range(-1, 1), range(-1, 1), range(-1, 1)).normalize().multiplyScalar(range(1.5, 5));
    return { p: [0, 0, 0], v: [d.x + 1.2, d.y - 1.6, d.z], axis: axis(), w: range(4, 10), r: 0.05 };
  }, { gravity: 0 });
  group.add(bits.mesh);
  const sparks = new Puff(120, { color: '#ffb35a', size: 0.22, life: 0.9, additive: true, make: (k) => ({
    delay: (k / 120) * METEOR_IMPACT, p: [0, 0, 0], v: [range(-0.25, 0.25), range(-0.25, 0.25), range(-0.25, 0.25)], rise: 0, a: range(0.5, 1),
  }) });
  group.add(sparks.points);
  const START = new THREE.Vector3(-4.5, 7.5, -6);
  const END = new THREE.Vector3(0.6, -0.4, -2.5);
  const dir = END.clone().sub(START).normalize();
  return {
    group,
    cam: { pos: [0, 0.6, 7], look: [0, -0.4, -2] },
    update(v) {
      const f = span(v, 0.3, METEOR_IMPACT);
      const p = START.clone().lerp(END, f);
      const heat = smoothstep(METEOR_IMPACT - 2.2, METEOR_IMPACT, v);
      const alive = v < METEOR_IMPACT;
      meteor.visible = trail.visible = alive;
      meteor.position.copy(p);
      meteor.rotation.set(v * 1.3, v * 0.7, 0);
      meteor.material.emissiveIntensity = 0.2 + heat * 2.2;
      const len = 0.5 + heat * 4.5;
      trail.scale.set(1 + heat * 0.4, len, 1 + heat * 0.4);
      trail.position.copy(p).addScaledVector(dir, -len / 2 - 0.1);
      trail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      trail.material.opacity = 0.15 + heat * 0.7;
      glow.position.copy(alive ? p : END);
      const boom = v >= METEOR_IMPACT ? Math.exp(-(v - METEOR_IMPACT) * 1.2) : 0;
      glow.scale.setScalar(alive ? 0.8 + heat * 2.5 : 3.3 + (1 - boom) * 14);
      glow.material.opacity = alive ? 0.3 + heat * 0.6 : Math.max(boom, 0.2);
      bits.mesh.visible = !alive;
      bits.mesh.position.copy(END);
      if (!alive) bits.update(v - METEOR_IMPACT);
      sparks.points.position.set(0, 0, 0);
      sparks.items.forEach((it) => {
        const pp = START.clone().lerp(END, span(it.delay, 0.3, METEOR_IMPACT));
        it.p = [pp.x, pp.y, pp.z];
      });
      sparks.update(v, heat);
    },
  };
})();

Object.values(stages).forEach((s) => scene.add(s.group));

const ladder = ALL.map((s) => {
  const li = document.createElement('li');
  li.textContent = s.speed.toLocaleString('en-US');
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

const SPEED_COLORS = [[0, '#f4f4f4'], [30, '#bff3c8'], [100, '#ffe27a'], [1000, '#ffab4a'], [20000, '#ff6b6b'], [60000, '#d48bff']];
function speedBox(v, t) {
  speedEl.textContent = Math.round(v).toLocaleString('en-US') + ' km/h';
  let c = new THREE.Color(SPEED_COLORS[0][1]);
  for (let k = 1; k < SPEED_COLORS.length; k++) {
    const [a, ca] = SPEED_COLORS[k - 1], [b, cb] = SPEED_COLORS[k];
    if (v >= a) c = new THREE.Color(ca).lerp(new THREE.Color(cb), clamp01((v - a) / (b - a)));
  }
  speedEl.style.background = '#' + c.getHexString();
  speedEl.style.transform = `scale(${1 + 0.03 * Math.sin(t * 40) * smoothstep(20000, 60000, v)})`;
}

const events = [];
ALL.forEach((s, i) => {
  const t0 = i < STAGES.length ? stageStart(i) : METEOR_AT;
  const hit = i < STAGES.length ? IMPACT : METEOR_IMPACT;
  events.push({ t: t0 + hit, type: 'impact', key: s.key });
  if (s.key === 'iss') events.push({ t: t0, type: 'cut' });
});
events.push({ t: RESET_AT, type: 'reset' });
events.push({ t: OUTRO_AT + 0.3, type: 'ding' });

const camPos = new THREE.Vector3();
const camLook = new THREE.Vector3();
function camFor(i, v) {
  const s = stages[ALL[i].key];
  return s.camAt ? s.camAt(v) : s.cam;
}

function render(t) {
  let i, u;
  if (t >= RESET_AT || t < INTRO) { i = 0; u = 0; }
  else if (t >= METEOR_AT) { i = ALL.length - 1; u = t - METEOR_AT; }
  else { i = Math.min(STAGES.length - 1, Math.floor((t - INTRO) / STAGE)); u = t - stageStart(i); }
  const hit = i === ALL.length - 1 ? METEOR_IMPACT : IMPACT;
  const v = slowmo(u, hit);
  const place = ALL[i].place;

  ALL.forEach((s, k) => { stages[s.key].group.visible = k === i; });
  stages[ALL[i].key].update(v, t);

  lab.visible = place === 'lab';
  space.visible = place === 'space';
  scene.background.copy(place === 'lab' ? LAB_BG : new THREE.Color('#000004'));
  scene.fog.color.copy(scene.background);
  scene.fog.far = place === 'lab' ? 30 : 1000;
  key.visible = rim.visible = place === 'lab';
  if (place === 'space') {
    if (ALL[i].key === 'iss') { earth.position.set(0, -31, -18); atmo.position.copy(earth.position); }
    else { earth.position.set(0, -32.5, -8); atmo.position.copy(earth.position); }
    earth.rotation.y = t * 0.01;
  }

  const target = camFor(i, v);
  let from = target;
  if (i > 0 && ALL[i].key !== 'iss' && t < RESET_AT) from = camFor(i - 1, 99);
  const blend = smooth(span(u, 0, 0.7));
  camPos.fromArray(from.pos).lerp(new THREE.Vector3().fromArray(target.pos), blend);
  camLook.fromArray(from.look).lerp(new THREE.Vector3().fromArray(target.look), blend);
  let shake = 0;
  events.forEach((e) => {
    if (e.type === 'impact' && t >= e.t) shake += (e.key === 'meteor' ? 0.12 : e.key === 'window' ? 0.09 : e.key === 'iss' ? 0.01 : 0.045) * Math.exp(-(t - e.t) * 6);
  });
  camera.position.copy(camPos).add(new THREE.Vector3(Math.sin(t * 53) * shake, Math.sin(t * 67) * shake, 0));
  camPos.x += Math.sin(t * 0.25) * 0.08;
  camera.lookAt(camLook);

  bloom.strength = place === 'space' ? 0.75 : 0.5;

  speedBox(speedAt(t), t);
  if (t < INTRO) caption(t, -1, -0.5, '', '');
  else if (t < OUTRO_AT) {
    const s0 = i < STAGES.length ? stageStart(i) : METEOR_AT;
    const end = i < STAGES.length ? s0 + STAGE : RESET_AT - 0.2;
    caption(t, s0 + 0.3, end, ALL[i].small, ALL[i].big);
    if (t >= RESET_AT) caption(t, -1, -0.5, '', '');
  } else caption(t, OUTRO_AT + 0.4, DURATION + 1, 'WHAT SHOULD WE', 'BREAK NEXT?');

  const step = t >= RESET_AT || t < INTRO ? -1 : i;
  ladder.forEach((li, k) => { li.className = k < step ? 'done' : k === step ? 'now' : ''; });

  let flash = 0;
  if (t >= METEOR_AT + METEOR_IMPACT) {
    flash = Math.pow(span(t, METEOR_AT + METEOR_IMPACT + 0.2, RESET_AT), 2);
    if (t >= RESET_AT) flash = 1 - smooth(span(t, RESET_AT + 0.8, OUTRO_AT + 0.2));
  }
  const cut = stageStart(STAGES.findIndex((s) => s.key === 'iss'));
  if (t >= cut && t < cut + 0.35) flash = Math.max(flash, 1 - span(t, cut, cut + 0.35));
  flashEl.style.opacity = flash;

  composer.render();
}

function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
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
window.__speedAt = speedAt;

let start = null;
function loop(now) {
  if (start === null) start = now;
  render(((now - start) / 1000) % DURATION);
  requestAnimationFrame(loop);
}
canvas.addEventListener('click', () => { start = null; });
if (!window.__manual) requestAnimationFrame(loop);
