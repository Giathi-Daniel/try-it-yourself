import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

await document.fonts.load('900 100px Inter').catch(() => {});

const canvas = document.getElementById('scene');
const tempEl = document.getElementById('temp');
const smallEl = document.getElementById('small');
const bigEl = document.getElementById('big');
const ladderEl = document.getElementById('ladder');
const flashEl = document.getElementById('flash');

const STAGES = [
  { key: 'ice',       melt: 0,    small: 'ICE · 0°C',              big: 'THE EASY ONE' },
  { key: 'chocolate', melt: 34,   small: 'CHOCOLATE · 34°C',       big: 'YOUR HAND CAN DO THIS' },
  { key: 'candle',    melt: 60,   small: 'CANDLE WAX · ~60°C',     big: 'A CAR IN THE SUN' },
  { key: 'tin',       melt: 232,  small: 'TIN · 232°C',            big: 'YOUR OVEN CAN DO THIS' },
  { key: 'can',       melt: 660,  small: 'ALUMINIUM · 660°C',      big: 'A CAMPFIRE IS ENOUGH' },
  { key: 'gold',      melt: 1064, small: 'GOLD · 1,064°C',         big: 'LIQUID GOLD' },
  { key: 'anvil',     melt: 1450, small: 'STEEL · ~1,450°C',       big: 'EVEN AN ANVIL' },
  { key: 'tungsten',  melt: 3422, small: 'TUNGSTEN · 3,422°C',     big: 'THE LAST METAL STANDING' },
];
const SUN = { melt: 5500, small: "THE SUN'S SURFACE · ~5,500°C", big: 'EVERYTHING MELTS' };
const START_TEMP = -18;

const INTRO = 1.5, STAGE = 6, SUN_LEN = 8, OUTRO = 6.5;
const SUN_AT = INTRO + STAGES.length * STAGE;
const RESET_AT = SUN_AT + 5.6;
const OUTRO_AT = SUN_AT + SUN_LEN;
const DURATION = OUTRO_AT + OUTRO;                 // 64 s, so it counts as a long video on TikTok
const stageStart = (i) => INTRO + i * STAGE;
const DROP = 0.7, HEAT = [0.6, 2.4], MELT = [2.4, 5.0], CLEAR = [5.2, 6.0];

// ------------------------------------------------------------ helpers
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const span = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (u) => u * u * (3 - 2 * u);
const smoothstep = (a, b, x) => smooth(span(x, a, b));
const easeOutBack = (u) => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
const bounce = (u) => {
  if (u < 1 / 2.75) return 7.5625 * u * u;
  if (u < 2 / 2.75) return 7.5625 * (u -= 1.5 / 2.75) * u + 0.75;
  if (u < 2.5 / 2.75) return 7.5625 * (u -= 2.25 / 2.75) * u + 0.9375;
  return 7.5625 * (u -= 2.625 / 2.75) * u + 0.984375;
};
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const noise = (x, z) => 0.5 + 0.25 * Math.sin(x * 3.1 + z * 1.7) + 0.25 * Math.sin(z * 4.3 - x * 2.2 + 1.3);

// Colour of something glowing at this temperature (black-body, Tanner Helland's fit)
function heatColor(celsius) {
  const t = (celsius + 273) / 100;
  const r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332);
  const g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * Math.pow(t - 60, -0.0755);
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  const c = (v) => Math.max(0, Math.min(255, v)) / 255;
  return new THREE.Color(c(r), c(g), c(b));
}
// Things only start to glow visibly at about 500 °C (the Draper point)
const glowAmount = (c) => smoothstep(480, 1000, c) * (0.5 + 3 * smoothstep(1000, 5000, c));

// ------------------------------------------------------------ the temperature over time
function tempAt(t) {
  if (t >= RESET_AT) return START_TEMP;
  if (t >= SUN_AT) return STAGES.at(-1).melt + (SUN.melt - STAGES.at(-1).melt) * smooth(span(t, SUN_AT + 0.6, SUN_AT + 3.6));
  let prev = START_TEMP;
  for (let i = 0; i < STAGES.length; i++) {
    const s = stageStart(i);
    if (t < s + HEAT[1]) return prev + (STAGES[i].melt - prev) * smooth(span(t, s + HEAT[0], s + HEAT[1]));
    prev = STAGES[i].melt;
    // while it melts the temperature holds still: the heat goes into melting, not warming
  }
  return prev;
}

// ------------------------------------------------------------ renderer and scene
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
const BG = new THREE.Color('#0a0a0c');
scene.background = BG.clone();
scene.fog = new THREE.Fog(BG.clone(), 9, 22);

const camera = new THREE.PerspectiveCamera(36, 9 / 16, 0.1, 100);
const LOOK = new THREE.Vector3(0, 0.9, 0);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.55, 0.5, 0.92);
composer.addPass(bloom);
composer.addPass(new OutputPass());

scene.add(new THREE.HemisphereLight('#9fb4ff', '#1a1410', 0.5));
const key = new THREE.SpotLight('#ffffff', 60, 20, 0.5, 0.6);
key.position.set(-2.5, 5.5, 3.5);
scene.add(key);
const rim = new THREE.DirectionalLight('#8fb0ff', 1.2);
rim.position.set(3, 2.5, -3);
scene.add(rim);
const heatLight = new THREE.PointLight('#ff7a2a', 0, 6, 1.6);
heatLight.position.set(0, 0.4, -0.7);
scene.add(heatLight);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(60, 64),
  new THREE.MeshStandardMaterial({ color: '#16161b', roughness: 0.85, metalness: 0.1 }),
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

// ------------------------------------------------------------ melting
// Every object keeps a copy of its original vertices. melt(m) rebuilds them:
// the top sinks the most, the bottom spreads out the most, until it is a puddle.
function densify(geo, edge = 0.06) {
  const tess = new TessellateModifier(edge, 8).modify(geo);
  return mergeVertices(tess, 1e-4);
}

function meltable(geo, material) {
  geo.computeBoundingBox();
  const box = geo.boundingBox;
  geo.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const mesh = new THREE.Mesh(geo, material);
  const height = box.max.y - box.min.y;
  return { mesh, base: Float32Array.from(geo.attributes.position.array), height, last: -1, limit: 1.08 };
}

function melt(item, m) {
  const e = smooth(m);
  if (Math.abs(e - item.last) < 1e-4) return;
  item.last = e;
  const pos = item.mesh.geometry.attributes.position;
  const b = item.base;
  const H = item.height;
  for (let i = 0; i < pos.count; i++) {
    const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2];
    const h = clamp01(y / H);
    const n = noise(x, z);
    const sink = e * (0.5 + 0.5 * h) * (0.9 + 0.1 * n);
    const ny = Math.max(0.004, y * (1 - sink) * (1 - 0.9 * e * e));
    let spread = 1 + e * (0.5 + 1.0 * (1 - h)) * (0.8 + 0.4 * n);
    const r = Math.hypot(x, z) * spread;
    if (r > item.limit) spread *= item.limit / r;               // stay on the plate
    pos.setXYZ(i, x * spread, ny, z * spread);
  }
  pos.needsUpdate = true;
  const geo = item.mesh.geometry;
  geo.computeVertexNormals();
  // squashed triangles have no direction; point those normals up (a zero normal turns into NaN in the shader)
  const nrm = geo.attributes.normal;
  for (let i = 0; i < nrm.count; i++) {
    const x = nrm.getX(i), y = nrm.getY(i), z = nrm.getZ(i);
    const len = Math.hypot(x, y, z);
    if (!(len > 1e-6)) nrm.setXYZ(i, 0, 1, 0);
  }
}

// a lumpy puddle that grows under each object
function puddleGeometry() {
  const s = new THREE.Shape();
  for (let k = 0; k <= 64; k++) {
    const a = (k / 64) * Math.PI * 2;
    const r = 1 + 0.12 * Math.sin(3 * a) + 0.07 * Math.sin(5 * a + 1.2) + 0.05 * Math.sin(8 * a + 0.4);
    k ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.05, bevelSegments: 3 });
  g.rotateX(-Math.PI / 2);
  return g;
}
const PUDDLE = puddleGeometry();

// ------------------------------------------------------------ textures drawn on a canvas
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

const canLabel = canvasTexture(1024, 512, (g, w, h) => {
  g.fillStyle = '#c8102e';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(0, h * 0.62);
  for (let x = 0; x <= w; x += 8) g.lineTo(x, h * 0.62 + Math.sin(x / w * Math.PI * 4) * 26);
  g.lineTo(w, h * 0.72);
  for (let x = w; x >= 0; x -= 8) g.lineTo(x, h * 0.72 + Math.sin(x / w * Math.PI * 4) * 26);
  g.fill();
  g.font = '900 150px Inter, sans-serif';
  g.textAlign = 'center';
  g.fillText('FIZZ', w * 0.25, h * 0.47);
  g.fillText('FIZZ', w * 0.75, h * 0.47);
});

const tungstenFace = canvasTexture(512, 512, (g, w, h) => {
  g.fillStyle = '#7d8189';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#5c6068';
  g.lineWidth = 18;
  g.strokeRect(30, 30, w - 60, h - 60);
  g.fillStyle = '#4a4e55';
  g.textAlign = 'center';
  g.font = '900 280px Inter, sans-serif';
  g.fillText('W', w / 2, h * 0.68);
  g.font = '700 64px Inter, sans-serif';
  g.textAlign = 'left';
  g.fillText('74', 64, 120);
});

const sunTexture = canvasTexture(1024, 512, (g, w, h) => {
  g.fillStyle = '#ffb347';
  g.fillRect(0, 0, w, h);
  for (let k = 0; k < 2200; k++) {
    const x = rand() * w, y = rand() * h, r = 4 + rand() * 22;
    g.fillStyle = rand() < 0.5 ? 'rgba(255, 120, 20, 0.18)' : 'rgba(255, 240, 180, 0.2)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
});

const dot = canvasTexture(64, 64, (g) => {
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
});

// ------------------------------------------------------------ the objects
const mat = (o) => new THREE.MeshPhysicalMaterial({ transparent: true, ...o });

function colored(geo, color) {
  const c = new THREE.Color(color);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}
const at = (geo, x, y, z) => geo.translate(x, y, z);

const MAKERS = {
  ice() {
    const g = new RoundedBoxGeometry(0.95, 0.95, 0.95, 6, 0.1);
    g.deleteAttribute('normal');
    g.deleteAttribute('uv');
    const geo = mergeVertices(g);
    geo.computeVertexNormals();
    return {
      item: meltable(densify(geo, 0.07), mat({ color: '#bfe6ff', roughness: 0.05, opacity: 0.6, clearcoat: 1, emissive: '#0d2a44', ior: 1.31 })),
      puddle: mat({ color: '#9ad4ff', roughness: 0.03, opacity: 0.5, clearcoat: 1 }),
      rotate: 0.6,
    };
  },
  chocolate() {
    const parts = [new RoundedBoxGeometry(0.8, 1.28, 0.16, 3, 0.03)];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) parts.push(at(new RoundedBoxGeometry(0.21, 0.2, 0.08, 2, 0.025), (c - 1) * 0.24, (r - 2) * 0.235, 0.1));
    }
    const geo = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
    return {
      item: meltable(densify(geo, 0.06), mat({ color: '#4a2412', roughness: 0.32, clearcoat: 0.4 })),
      puddle: mat({ color: '#3d1d0e', roughness: 0.15, clearcoat: 0.8 }),
      rotate: -0.45,
    };
  },
  candle() {
    const geo = new THREE.CylinderGeometry(0.3, 0.31, 1.3, 40, 26);
    const item = meltable(geo, mat({ color: '#f1e6d0', roughness: 0.55, sheen: 0.4 }));
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6), new THREE.MeshStandardMaterial({ color: '#1a1a1a' }));
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.7, 0.6), transparent: true }));
    flame.scale.set(1, 2.4, 1);
    item.mesh.add(wick, flame);
    item.extras = { wick, flame };
    return { item, puddle: mat({ color: '#efe3cc', roughness: 0.2 }), rotate: 0 };
  },
  tin() {
    const parts = [
      colored(at(new THREE.CylinderGeometry(0.3, 0.32, 0.08, 32, 1), 0, 0.04, 0), '#3e6b3a'),
      colored(at(new THREE.CylinderGeometry(0.075, 0.08, 0.5, 16, 6), -0.1, 0.33, 0), '#203b7c'),
      colored(at(new THREE.CylinderGeometry(0.075, 0.08, 0.5, 16, 6), 0.1, 0.33, 0), '#203b7c'),
      colored(at(new THREE.CylinderGeometry(0.18, 0.2, 0.44, 24, 6), 0, 0.8, 0), '#b3262e'),
      colored(at(new THREE.CylinderGeometry(0.205, 0.205, 0.05, 24, 1), 0, 0.62, 0), '#f2f2f2'),
      colored(at(new THREE.CylinderGeometry(0.055, 0.05, 0.42, 12, 6), -0.25, 0.79, 0), '#b3262e'),
      colored(at(new THREE.CylinderGeometry(0.055, 0.05, 0.42, 12, 6), 0.25, 0.79, 0), '#b3262e'),
      colored(at(new THREE.SphereGeometry(0.12, 20, 14), 0, 1.13, 0), '#e8c29a'),
      colored(at(new THREE.CylinderGeometry(0.13, 0.12, 0.32, 20, 6), 0, 1.38, 0), '#121212'),
      colored(at(new THREE.BoxGeometry(0.05, 0.78, 0.05, 1, 10, 1), 0.33, 0.98, 0.04), '#5a3b22'),
    ];
    const geo = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
    return {
      item: meltable(densify(geo, 0.05), mat({ vertexColors: true, metalness: 0.45, roughness: 0.4 })),
      puddle: mat({ color: '#b9bec6', metalness: 1, roughness: 0.12 }),
      rotate: 0.35,
    };
  },
  can() {
    const geo = new THREE.CylinderGeometry(0.34, 0.34, 1.0, 48, 24);
    const side = mat({ map: canLabel, metalness: 0.55, roughness: 0.3 });
    const lid = mat({ color: '#d8dce2', metalness: 1, roughness: 0.25 });
    const item = meltable(geo, [side, lid, lid]);
    return { item, puddle: mat({ color: '#d0d5dc', metalness: 1, roughness: 0.1 }), rotate: -0.9 };
  },
  gold() {
    const bar = () => {
      const g = new THREE.CylinderGeometry(0.3, 0.4, 0.26, 4, 4);
      g.rotateY(Math.PI / 4);
      g.scale(1.45, 1, 0.75);
      return g;
    };
    const parts = [at(bar(), -0.33, 0.13, 0), at(bar(), 0.33, 0.13, 0), at(bar(), 0, 0.39, 0)];
    const geo = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
    return {
      item: meltable(densify(geo, 0.05), mat({ color: '#ffc444', metalness: 1, roughness: 0.18 })),
      puddle: mat({ color: '#ffbf3a', metalness: 1, roughness: 0.08 }),
      rotate: -0.35,
    };
  },
  anvil() {
    const s = new THREE.Shape();
    s.moveTo(-0.5, 0);
    s.lineTo(0.5, 0);
    s.lineTo(0.5, 0.1);
    s.quadraticCurveTo(0.26, 0.16, 0.22, 0.48);
    s.lineTo(0.55, 0.6);
    s.lineTo(0.55, 0.88);
    s.lineTo(-0.32, 0.88);
    s.quadraticCurveTo(-0.7, 0.86, -0.98, 0.72);
    s.quadraticCurveTo(-0.6, 0.64, -0.3, 0.52);
    s.lineTo(-0.22, 0.48);
    s.quadraticCurveTo(-0.26, 0.16, -0.5, 0.1);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 12 });
    g.translate(0, 0, -0.21);
    return {
      item: meltable(densify(g, 0.06), mat({ color: '#4f545c', metalness: 0.9, roughness: 0.38 })),
      puddle: mat({ color: '#8a8f98', metalness: 1, roughness: 0.15 }),
      rotate: -0.5,
    };
  },
  tungsten() {
    const geo = new THREE.BoxGeometry(0.92, 0.92, 0.92, 14, 14, 14);
    return {
      item: meltable(geo, mat({ map: tungstenFace, metalness: 0.95, roughness: 0.35 })),
      puddle: mat({ color: '#9aa0a8', metalness: 1, roughness: 0.15 }),
      rotate: 0.7,
    };
  },
};

const PLATE_Y = 0.32;
const objects = STAGES.map((s) => {
  const o = MAKERS[s.key]();
  o.group = new THREE.Group();
  o.group.rotation.y = o.rotate;
  o.group.add(o.item.mesh);
  o.pool = new THREE.Mesh(PUDDLE, o.puddle);
  o.pool.position.y = 0.002;
  o.group.add(o.pool);
  o.group.position.y = PLATE_Y;
  scene.add(o.group);
  const box = new THREE.Box3().setFromObject(o.item.mesh);
  o.radius = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
  return o;
});

// ------------------------------------------------------------ the hot plate
const plateBody = meltable(new THREE.CylinderGeometry(1.15, 1.2, PLATE_Y, 64, 6), mat({ color: '#2a2b30', metalness: 0.7, roughness: 0.45 }));
scene.add(plateBody.mesh);
const coilPoints = [];
for (let k = 0; k <= 400; k++) {
  const a = (k / 400) * Math.PI * 2 * 3.5;
  const r = 0.25 + (k / 400) * 0.75;
  coilPoints.push(new THREE.Vector3(Math.cos(a) * r, 0.03, Math.sin(a) * r));
}
const coilMat = new THREE.MeshStandardMaterial({ color: '#2b2c31', metalness: 0.6, roughness: 0.4, emissive: '#000000', transparent: true });
const coil = meltable(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPoints), 600, 0.035, 8), coilMat);
coil.mesh.position.y = PLATE_Y - 0.03;
scene.add(coil.mesh);

// ------------------------------------------------------------ the sun
const sun = new THREE.Mesh(
  new THREE.SphereGeometry(5, 64, 48),
  new THREE.MeshBasicMaterial({ map: sunTexture, color: new THREE.Color(1.25, 0.85, 0.45), fog: false }),
);
scene.add(sun);
const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(1.3, 0.7, 0.25), transparent: true, depthWrite: false, fog: false }));
corona.scale.setScalar(17);
sun.add(corona);
corona.position.z = -1;

// ------------------------------------------------------------ particles: steam, sparks, embers
// Each particle's position is a formula of time, so any frame can be drawn on its own.
const P = 260;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P * 3), 3));
pGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P * 3), 3));
const pSeeds = Array.from({ length: P }, () => [rand(), rand(), rand(), rand()]);
const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
  size: 0.09, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
}));
scene.add(particles);

function updateParticles(t, kind, from, to, temp) {
  const pos = pGeo.attributes.position;
  const col = pGeo.attributes.color;
  const hot = heatColor(Math.max(temp, 900));
  for (let k = 0; k < P; k++) {
    const [a, b, c, d] = pSeeds[k];
    const birth = from + a * (to - from);
    const life = kind === 'steam' ? 1.8 : 1.1;
    const age = t - birth;
    if (!kind || age < 0 || age > life) {
      pos.setXYZ(k, 0, -10, 0);
      continue;
    }
    const u = age / life;
    const ang = b * Math.PI * 2;
    if (kind === 'steam') {
      const r = 0.15 + c * 0.35 + age * 0.15;
      pos.setXYZ(k, Math.cos(ang) * r, PLATE_Y + 0.1 + age * (0.5 + d * 0.4), Math.sin(ang) * r);
      const f = Math.sin(Math.PI * u) * 0.16;
      col.setXYZ(k, f, f, f * 1.05);
    } else {
      const v = 1.2 + c * 1.8;
      const r = 0.1 + d * 0.4 + age * v * 0.35;
      pos.setXYZ(k, Math.cos(ang) * r, PLATE_Y + 0.1 + age * v - 2.2 * age * age, Math.sin(ang) * r);
      const f = (1 - u) * 1.6;
      col.setXYZ(k, hot.r * f, hot.g * f, hot.b * f);
    }
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  particles.material.size = kind === 'steam' ? 0.5 : 0.07;
}

// ------------------------------------------------------------ the overlay
const ladder = [...STAGES.map((s) => s.melt), SUN.melt].map((c) => {
  const li = document.createElement('li');
  li.textContent = c.toLocaleString('en-US') + '°';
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

function temperatureBox(c, t) {
  tempEl.textContent = Math.round(c).toLocaleString('en-US') + ' °C';
  let bg;
  if (c <= 0) bg = new THREE.Color('#cdeeff');
  else bg = new THREE.Color('#f4f4f4').lerp(heatColor(Math.max(c, 600)), smoothstep(120, 900, c));
  tempEl.style.background = '#' + bg.getHexString();
  const pulse = c > 3000 ? 1 + 0.04 * Math.sin(t * 30) * smoothstep(3000, 5500, c) : 1;
  tempEl.style.transform = `scale(${pulse})`;
}

// ------------------------------------------------------------ one frame, as a pure function of time
const events = [];
STAGES.forEach((s, i) => {
  const t0 = stageStart(i);
  if (i) events.push({ t: t0 + DROP, type: 'land', key: s.key });
  events.push({ t: t0 + MELT[0], type: 'melt', key: s.key, until: t0 + MELT[1] });
  events.push({ t: t0 + MELT[1], type: 'hit', key: s.key });
});
events.push({ t: SUN_AT + 0.4, type: 'rise', until: SUN_AT + 4.6 });
events.push({ t: RESET_AT, type: 'boom' });
events.push({ t: OUTRO_AT + 0.3, type: 'ding' });

function render(t) {
  const temp = tempAt(t);
  const sunPhase = t >= SUN_AT && t < RESET_AT;
  const glow = glowAmount(temp);
  const hot = heatColor(Math.max(temp, 700));

  // objects
  let active = null;
  objects.forEach((o, i) => {
    const s0 = stageStart(i);
    let visible, drop = 0, m = 0, fade = 1;
    if (t >= RESET_AT) visible = i === 0;                       // back to the start for the loop
    else if (i === 0) visible = t < s0 + STAGE;
    else visible = t >= s0 && t < s0 + STAGE;
    if (visible && !(t >= RESET_AT)) {
      const u = t - s0;
      if (i) drop = 1 - bounce(span(u, 0, DROP));
      m = span(u, MELT[0], MELT[1]);
      fade = 1 - smooth(span(u, CLEAR[0], CLEAR[1]));
      if (u >= 0 && u < STAGE) active = { o, i, u, m };
    }
    o.group.visible = visible && fade > 0.001;
    if (!o.group.visible) return;
    melt(o.item, m);
    o.group.position.y = PLATE_Y + drop * 3.2;
    const mats = Array.isArray(o.item.mesh.material) ? o.item.mesh.material : [o.item.mesh.material];
    // a new object lands cold and warms up to the plate's temperature
    const warm = i === 0 ? 1 : smoothstep(DROP, HEAT[1] + 0.4, t - s0);
    const objTemp = 20 + (temp - 20) * warm;
    const objHot = heatColor(Math.max(objTemp, 700));
    const g = t >= RESET_AT ? 0 : glowAmount(objTemp);
    mats.forEach((mm) => {
      mm.opacity = (mm === o.puddle ? 1 : mm.userData.opacity ?? (mm.userData.opacity = mm.opacity)) * fade;
      mm.emissive?.copy(objHot).multiplyScalar(Math.min(0.45, g * 0.3));
    });
    o.puddle.opacity = (o.puddle.userData.opacity ?? (o.puddle.userData.opacity = o.puddle.opacity)) * fade * smoothstep(0.08, 0.3, m);
    o.puddle.emissive.copy(objHot).multiplyScalar(Math.min(0.6, g * 0.35));
    o.pool.scale.setScalar(Math.min(0.88, o.radius * (0.4 + 1.3 * smooth(m))));
    o.pool.scale.y = 1;
    if (o.item.extras) {
      const e = smooth(m);
      const top = o.item.height * (1 - e) * (1 - 0.9 * e * e);     // same formula as melt() at the very top
      o.item.extras.wick.position.y = top + 0.04;
      o.item.extras.flame.position.y = top + 0.13;
      o.item.extras.flame.scale.set(1 + 0.08 * Math.sin(t * 23), 2.4 + 0.25 * Math.sin(t * 17), 1);
      o.item.extras.flame.material.opacity = 1 - smoothstep(0.15, 0.4, m);
    }
  });

  // plate, coil, light
  const plateMelt = sunPhase ? span(t, SUN_AT + 3.4, SUN_AT + 5.4) : 0;
  melt(plateBody, plateMelt * 0.9);
  melt(coil, plateMelt * 0.9);
  const coilGlow = t >= RESET_AT ? 0 : smoothstep(60, 700, temp) * 0.8 + Math.min(0.4, glow * 0.2);
  coilMat.emissive.copy(heatColor(Math.max(temp, 750))).multiplyScalar(coilGlow);
  plateBody.mesh.material.emissive.copy(hot).multiplyScalar(Math.min(0.25, glow * 0.08));
  heatLight.color.copy(hot);
  heatLight.intensity = Math.min(2.6, coilGlow * 2.6);

  // the sun rises behind everything
  const rise = sunPhase ? smooth(span(t, SUN_AT + 0.4, SUN_AT + 4.4)) : 0;
  sun.visible = rise > 0;
  sun.position.set(0, -9 + rise * 13.5, -28);
  sun.rotation.y = t * 0.05;
  const sky = sunPhase ? smoothstep(SUN_AT + 1, SUN_AT + 5, t) : 0;
  scene.background.copy(BG).lerp(new THREE.Color('#ff6a1a'), sky * 0.55);
  scene.fog.color.copy(scene.background);
  bloom.strength = 0.55 + sky * 0.3;

  // particles
  let kind = null, pf = 0, pt = 0;
  if (active && active.m > 0 && active.m < 1) {
    kind = active.o === objects[0] ? 'steam' : STAGES[active.i].melt >= 600 ? 'sparks' : null;
    pf = stageStart(active.i) + MELT[0];
    pt = stageStart(active.i) + MELT[1] + 0.4;
  }
  if (active && active.u >= MELT[1] && active.u < MELT[1] + 1.2 && STAGES[active.i].melt >= 600) {
    kind = 'sparks';
    pf = stageStart(active.i) + MELT[0];
    pt = stageStart(active.i) + MELT[1] + 0.4;
  }
  if (sunPhase && t > SUN_AT + 2.5) {
    kind = 'sparks';
    pf = SUN_AT + 2.5;
    pt = RESET_AT;
  }
  updateParticles(t, kind, pf, pt, temp);

  // camera: a slow drift, plus a kick every time something finishes melting
  let shake = 0;
  events.forEach((e) => {
    if ((e.type === 'hit' || e.type === 'boom') && t >= e.t) shake += (e.type === 'boom' ? 0.18 : 0.05) * Math.exp(-(t - e.t) * 7);
  });
  if (sunPhase) shake += 0.03 * smoothstep(SUN_AT + 2, RESET_AT, t);
  camera.position.set(
    Math.sin(t * 0.21) * 0.35 + Math.sin(t * 47) * shake,
    1.85 + Math.sin(t * 61) * shake,
    6.9 - 0.25 * Math.sin(t * 0.13),
  );
  camera.lookAt(LOOK);

  // overlay
  temperatureBox(temp, t);
  if (t < INTRO) caption(t, -1, -0.5, '', '');
  else if (t < SUN_AT) {
    const i = Math.min(STAGES.length - 1, Math.floor((t - INTRO) / STAGE));
    caption(t, stageStart(i) + HEAT[0] - (i ? 0 : 0.6), stageStart(i) + STAGE, STAGES[i].small, STAGES[i].big);
  } else if (t < OUTRO_AT) caption(t, SUN_AT + 0.6, SUN_AT + 4.9, SUN.small, SUN.big);
  else caption(t, OUTRO_AT + 0.4, DURATION + 1, 'WHAT SHOULD WE', 'MELT NEXT?');

  const step = t >= RESET_AT ? -1 : t >= SUN_AT ? STAGES.length : Math.floor((t - INTRO) / STAGE);
  ladder.forEach((li, k) => {
    li.className = k < step ? 'done' : k === step ? 'now' : '';
  });

  let flash = 0;
  if (t >= SUN_AT) {
    flash = Math.pow(span(t, SUN_AT + 4.6, RESET_AT), 2);
    if (t >= RESET_AT) flash = 1 - smooth(span(t, RESET_AT + 1.0, OUTRO_AT + 0.2));
  }
  flashEl.style.opacity = flash;

  composer.render();
}

// ------------------------------------------------------------ size and loop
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
window.__timeline = { duration: DURATION, events, stages: STAGES.map((s) => s.key) };
window.__tempAt = tempAt;

let start = null;
function loop(now) {
  if (start === null) start = now;
  render(((now - start) / 1000) % DURATION);
  requestAnimationFrame(loop);
}
canvas.addEventListener('click', () => { start = null; });
if (!window.__manual) document.fonts.ready.then(() => requestAnimationFrame(loop));
