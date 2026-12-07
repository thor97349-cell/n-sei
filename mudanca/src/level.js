// O Morro do Sobe e Desce: 8 trechos em zigue-zague, um atrás e acima do outro.
// Cada trecho é um bloco sólido até o chão (as casinhas coloridas do morro).
// Cada trecho: patamar (onde chega do trecho de baixo), ladeira, parte de cima com
// o obstáculo e, no fim, a área livre da curva pro trecho seguinte.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { plaster, concrete, cobble, asphalt, waves, roofTiles, wood, boxGeo, texMat } from './textures.js';

const mats = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...opts }));
  }
  return mats.get(key);
}

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Geometria do morro ──────────────────────────────────────────────
export const L = 15; // meio comprimento de cada trecho (30 m)
export const D = 4.4; // profundidade de cada trecho
export const H = 4; // quanto cada trecho sobe
export const N = 8;
export const TOP_Y = N * H;
const LOW = 6; // patamar
const RAMP_END = 16; // ladeira de 6 a 16
const TURN = 24; // de 24 a 30: área livre da curva
const RAIL_TIERS = 4; // trechos com mureta nas pontas (os primeiros, pra aprender)

export const TIERS = [
  { name: 'Rua da Feira', color: 0xff8fab },
  { name: 'Ladeira das Melancias', color: 0xffd166 },
  { name: 'Escadaria Colorida', color: 0x2ec4b6 },
  { name: 'Lajes', color: 0x5bc0eb },
  { name: 'Varal da Ventania', color: 0xb388eb },
  { name: 'Obra do Vizinho', color: 0xff9f1c },
  { name: 'Tábua Bamba', color: 0xf28482 },
  { name: 'Portão da Dona Cleide', color: 0x9bd770 },
];

export const dirOf = (k) => (k % 2 === 0 ? 1 : -1);
export const xOf = (k, s) => dirOf(k) * (s - L);
export const sOf = (k, x) => dirOf(k) * x + L;
export const zOf = (k) => -k * D;
const yOf = (k) => k * H;

function profile(k) {
  const y = yOf(k);
  const low = { type: 'flat', s0: 0, s1: LOW, y };
  const ramp = { type: 'ramp', s0: LOW, s1: RAMP_END, y0: y, y1: y + H };
  const high = (s0, s1) => ({ type: 'flat', s0, s1, y: y + H });
  const pit = (s0, s1) => ({ type: 'pit', s0, s1, y: y + H - 0.9 });
  if (k === 3) return [low, ramp, high(16, 17.5), pit(17.5, 18.8), high(18.8, 21), pit(21, 22.3), high(22.3, 30)];
  if (k === 5) return [low, { type: 'pit', s0: LOW, s1: 10, y: y - 0.4 }, high(10, 30)];
  if (k === 6) return [low, ramp, high(16, 17), { type: 'slide', s0: 17, s1: 23, yBack: y + H - 0.9, yFront: y + H - 2.2 }, high(23, 30)];
  return [low, ramp, high(RAMP_END, 30)];
}

// Altura do chão do trecho k no ponto s (sem contar buracos).
export function surfaceY(k, s) {
  const y = yOf(k);
  if (k === 5) return s < 10 ? y : y + H;
  if (s <= LOW) return y;
  if (s >= RAMP_END) return y + H;
  return y + ((s - LOW) / (RAMP_END - LOW)) * H;
}

export function tierAt(z) {
  return THREE.MathUtils.clamp(Math.round(-z / D), 0, N - 1);
}

// Setas pintadas no chão
function arrowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255, 210, 63, 0.95)';
  g.beginPath();
  g.moveTo(20, 30);
  g.lineTo(70, 64);
  g.lineTo(20, 98);
  g.lineTo(20, 78);
  g.lineTo(44, 64);
  g.lineTo(20, 50);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(62, 30);
  g.lineTo(112, 64);
  g.lineTo(62, 98);
  g.lineTo(62, 78);
  g.lineTo(86, 64);
  g.lineTo(62, 50);
  g.closePath();
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// opts: { night, dogs: [trechos com cachorro], melonRate, melonTiers } (regras do desafio do dia)
export function buildLevel(R, world, root, opts = {}) {
  const { night = false, dogs: dogTiers = [0], melonRate = 1, melonTiers = 2 } = opts;
  const rng = mulberry32(11);
  const add = (geo, material, x, y, z, { cast = true, rot = null } = {}) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = cast;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };
  const collider = (x, y, z, hx, hy, hz, { friction = 0.9, rot = null } = {}) => {
    const desc = R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(friction);
    if (rot) desc.setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
    world.createCollider(desc);
  };
  const staticBox = (x, y, z, hx, hy, hz, material, opts = {}) => {
    collider(x, y, z, hx, hy, hz, opts);
    return add(boxGeo(hx * 2, hy * 2, hz * 2, opts.uv || 2), material, x, y, z, opts);
  };
  const deco = (x, y, z, hx, hy, hz, material, opts = {}) => add(boxGeo(hx * 2, hy * 2, hz * 2, opts.uv || 2), material, x, y, z, opts);
  const col = (c, o) => mat(c, o);
  const hull = (pts, material, friction = 0.9) => {
    world.createCollider(R.ColliderDesc.convexHull(new Float32Array(pts.flatMap((p) => [p.x, p.y, p.z]))).setFriction(friction));
    const geo = new ConvexGeometry(pts);
    const pos = geo.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = pos.getX(i) / 3;
      uv[i * 2 + 1] = pos.getY(i) / 3;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, material);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };

  const CONCRETE = texMat('concrete', concrete());
  const COBBLE = texMat('cobble', cobble());
  const WOOD = texMat('wood', wood());
  const CAP = 0.06;
  const wall = (k) => texMat('wall' + k, plaster(TIERS[k].color));
  const animated = [];

  // ── Rua lá embaixo ────────────────────────────────────────────────
  staticBox(0, -0.5, -14, 55, 0.5, 40, texMat('asphalt', asphalt()), { cast: false, uv: 4 });
  deco(0, 0.03, 9.5, 55, 0.03, 1.6, texMat('waves', waves()), { cast: false, uv: 3.2 });
  for (let x = -52; x < 54; x += 4) deco(x, 0.02, 15, 0.9, 0.02, 0.1, col(0xffffff), { cast: false });

  // ── Os trechos ────────────────────────────────────────────────────
  const blockS = (k, s0, s1, top, material, capMat = CONCRETE) => {
    const xa = xOf(k, s0);
    const xb = xOf(k, s1);
    const cx = (xa + xb) / 2;
    const hx = Math.abs(xb - xa) / 2;
    const z = zOf(k);
    staticBox(cx, (top - 2) / 2, z, hx, (top + 2) / 2, D / 2, material, { uv: 3 });
    deco(cx, top + CAP / 2 - 0.01, z, hx + 0.01, CAP / 2, D / 2 + 0.01, capMat, { cast: false });
  };

  const arrowMat = new THREE.MeshBasicMaterial({ map: arrowTexture(), transparent: true, depthWrite: false });
  const arrow = (x, y, z, angle, size = 1.6) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), arrowMat);
    m.rotation.set(-Math.PI / 2, 0, angle);
    m.position.set(x, y + 0.075, z);
    root.add(m);
  };

  for (let k = 0; k < N; k++) {
    const z = zOf(k);
    const zf = z + D / 2;
    const zb = z - D / 2;
    const W = wall(k);
    for (const p of profile(k)) {
      if (p.type === 'flat') blockS(k, p.s0, p.s1, p.y, W, k === 0 ? COBBLE : CONCRETE);
      else if (p.type === 'pit') blockS(k, p.s0, p.s1, p.y, col(0x6b5b4b));
      else if (p.type === 'ramp') {
        blockS(k, p.s0, p.s1, p.y0, W);
        const xa = xOf(k, p.s0);
        const xb = xOf(k, p.s1);
        const V = (x, y, zz) => new THREE.Vector3(x, y, zz);
        hull([V(xa, p.y0, zf), V(xa, p.y0, zb), V(xb, p.y0, zf), V(xb, p.y0, zb), V(xb, p.y1, zf), V(xb, p.y1, zb)], W);
        // Degraus (visual) por cima da ladeira
        const len = Math.hypot(xb - xa, p.y1 - p.y0);
        const ang = Math.atan((p.y1 - p.y0) / (xb - xa));
        add(boxGeo(len, CAP, D + 0.02, 2), CONCRETE, (xa + xb) / 2, (p.y0 + p.y1) / 2 + 0.02, z, { rot: [0, 0, ang], cast: false });
        const steps = 16;
        const rainbow = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93, 0xff924c];
        for (let i = 0; i < steps; i++) {
          const f = (i + 0.5) / steps;
          const sx = xa + (xb - xa) * f;
          const sy = p.y0 + (p.y1 - p.y0) * f + 0.05;
          const c = k === 2 ? rainbow[i % rainbow.length] : 0xa39b8b;
          add(new THREE.BoxGeometry(k === 2 ? (len / steps) * 0.5 : 0.06, 0.02, D), col(c), sx, sy, z, { rot: [0, 0, ang], cast: false });
        }
      } else if (p.type === 'slide') {
        const xa = xOf(k, p.s0);
        const xb = xOf(k, p.s1);
        staticBox((xa + xb) / 2, (p.yFront - 2) / 2, z, Math.abs(xb - xa) / 2, (p.yFront + 2) / 2, D / 2, col(0x6b5b4b));
        const V = (x, y, zz) => new THREE.Vector3(x, y, zz);
        hull([V(xa, p.yFront, zf), V(xb, p.yFront, zf), V(xa, p.yFront, zb), V(xb, p.yFront, zb), V(xa, p.yBack, zb), V(xb, p.yBack, zb)], col(0x3d8fd1, { roughness: 0.2 }), 0.0);
      }
    }

    // Murinhas nas pontas (só nos primeiros trechos; o trecho 0 fica aberto pra rua)
    if (k < RAIL_TIERS) {
      for (const [s, edge] of [[0.15, 'start'], [29.85, 'end']]) {
        if (k === 0 && edge === 'start') continue;
        const x = xOf(k, s);
        const y = surfaceY(k, s);
        staticBox(x, y + 0.3, z, 0.15, 0.3, D / 2, col(0xf3efe6));
      }
    }

    // Setas: pelo caminho e, na curva, pra dentro do trecho de cima
    const dir = dirOf(k);
    for (const s of [2.5, 18, 22]) {
      if (k === 3 && s > 16) continue;
      if (k === 6 && s > 16) continue;
      arrow(xOf(k, s), surfaceY(k, s), z + 0.9, dir > 0 ? 0 : Math.PI);
    }
    if (k < N - 1) arrow(xOf(k, 27), surfaceY(k, 27), zb + 0.9, Math.PI / 2, 1.9);

    // Fachada da frente: janelas, portas, ar-condicionado, grades
    for (let s = 1.6; s < 30; s += 2.6) {
      const x = xOf(k, s) + (rng() - 0.5) * 0.4;
      const top = surfaceY(k, s);
      const below = k === 0 ? 0 : surfaceY(k - 1, sOf(k - 1, x));
      const gap = top - below;
      if (gap < 2.3) continue;
      const y = below + Math.min(gap - 1.0, 1.7 + rng() * 0.4);
      const r = rng();
      const lit = night && rng() < 0.6;
      const glass = lit ? col(0xffd98a, { emissive: 0xffb347, emissiveIntensity: 0.9, roughness: 0.4 }) : col(0x1d3557, { roughness: 0.25, metalness: 0.2 });
      deco(x, y, zf + 0.03, 0.42, 0.48, 0.03, glass, { cast: false });
      deco(x, y, zf + 0.05, 0.5, 0.05, 0.05, col(0xffffff), { cast: false });
      deco(x, y - 0.52, zf + 0.08, 0.52, 0.05, 0.09, col(0xf6f1e7), { cast: false });
      if (r < 0.35) {
        for (let i = -2; i <= 2; i++) deco(x + i * 0.17, y, zf + 0.09, 0.015, 0.48, 0.015, col(0x333333), { cast: false });
      } else if (r < 0.6) {
        deco(x, y + 0.6, zf + 0.25, 0.55, 0.03, 0.25, col([0x3a86ff, 0xff006e, 0xffbe0b, 0x8ac926][Math.floor(rng() * 4)]), { rot: [0.25, 0, 0] });
      } else if (r < 0.75) {
        deco(x + 0.9, y - 0.2, zf + 0.2, 0.3, 0.22, 0.2, col(0xeeeeee));
      }
      if (gap > 3.4 && rng() < 0.4) {
        deco(x - 1.0, below + 1.0, zf + 0.03, 0.42, 1.0, 0.03, col([0x8e5a2e, 0x2a9d8f, 0xe76f51][Math.floor(rng() * 3)]), { cast: false });
      }
      if (gap > 4 && rng() < 0.25) {
        // Antena parabólica
        const dish = add(new THREE.SphereGeometry(0.35, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.6), col(0xdddddd), x + 0.9, y + 0.7, zf + 0.25);
        dish.rotation.x = Math.PI / 2.2;
      }
    }

    // Bandeirinhas atravessando a parte de cima
    if (k > 0) {
      const top = yOf(k) + H;
      const g = new THREE.Group();
      const x0 = xOf(k, 15);
      const x1 = xOf(k, 29);
      const n = 22;
      const colors = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0xff924c, 0xffffff];
      for (let i = 0; i < n; i++) {
        const f = i / (n - 1);
        const sag = Math.sin(f * Math.PI) * 0.5;
        const flag = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 3), mat(colors[i % colors.length], { side: THREE.DoubleSide }));
        flag.position.set(x0 + (x1 - x0) * f, top + 3.3 - sag, zb + 0.6);
        flag.rotation.set(Math.PI, 0, 0);
        flag.scale.z = 0.15;
        g.add(flag);
      }
      root.add(g);
      animated.push((t) => g.children.forEach((f, i) => (f.rotation.x = Math.PI + Math.sin(t * 3 + i * 0.7) * 0.35)));
    }
  }

  // ── Casinhas dos lados do morro (onde cai quem escorrega pela ponta) ─
  for (const side of [-1, 1]) {
    for (let k = 0; k < N; k++) {
      if (k === 0 && side < 0) continue; // ali é a rua, onde o caminhão descarrega
      const h = Math.max(1.5, yOf(k) - 2 - rng() * 2);
      const w = 2 + rng() * 2;
      const x = side * (L + 0.3 + w);
      const z = zOf(k);
      staticBox(x, h / 2, z, w, h / 2, D / 2 - 0.05, wall(Math.floor(rng() * N)), { uv: 3 });
      deco(x, h + 0.03, z, w + 0.02, 0.03, D / 2, CONCRETE, { cast: false });
      if (rng() < 0.6) {
        add(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 12), col(0x1d7fd6), x + (rng() - 0.5) * w, h + 0.45, z - 0.8);
      }
    }
  }

  // ── Fundo: morros verdes, mar, nuvens, coqueiros, postes ─────────
  for (let i = 0; i < 11; i++) {
    const r = 18 + rng() * 14;
    add(new THREE.ConeGeometry(r, 30 + rng() * 30, 8), col(i % 2 ? 0x4f9d4a : 0x5aa852), -80 + i * 16 + rng() * 6, 8, -70 - rng() * 30, { cast: false });
  }
  add(new THREE.PlaneGeometry(500, 160), mat(0x3aa0d8, { roughness: 0.3, flatShading: false }), 0, -0.6, 105, { rot: [-Math.PI / 2, 0, 0], cast: false });
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group();
    for (let j = 0; j < 5; j++) {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 + rng() * 1.4, 1), mat(0xffffff, { emissive: 0x888888, flatShading: false }));
      c.position.set(j * 1.7, rng() * 0.8, rng());
      g.add(c);
    }
    g.position.set(-70 + rng() * 140, 42 + rng() * 18, -50 - rng() * 40);
    root.add(g);
  }
  const coqueiro = (x, z, s = 1) => {
    const trunk = add(new THREE.CylinderGeometry(0.12 * s, 0.2 * s, 4 * s, 7), col(0x8e5a2e), x, 2 * s, z);
    trunk.rotation.z = (rng() - 0.5) * 0.2;
    for (let i = 0; i < 7; i++) {
      const leaf = add(new THREE.BoxGeometry(1.9 * s, 0.05, 0.42 * s), col(0x3a9d23), x, 4 * s, z);
      leaf.rotation.set(0, (i / 7) * Math.PI * 2, -0.4);
      leaf.translateX(0.85 * s);
    }
  };
  for (const [x, z, s] of [[-30, 7, 1.1], [-38, -2, 1], [22, 7, 1.2], [30, -4, 1], [-24, 13, 0.9], [36, 12, 1.1]]) coqueiro(x, z, s);
  // Postes com fiação embolada subindo o morro
  const wireMat = col(0x222222);
  // Só nas laterais, pra fiação não ficar na frente da câmera
  const poles = [-36, -28, 28, 36];
  for (const px of poles) {
    add(new THREE.CylinderGeometry(0.1, 0.14, 8, 6), col(0x9a9a9a), px, 4, 4.5);
    deco(px, 7.6, 4.5, 0.7, 0.05, 0.05, col(0x777777));
  }
  const wire = (a, b, sag) => {
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    add(new THREE.TubeGeometry(curve, 12, 0.025, 4), wireMat, 0, 0, 0, { cast: false });
  };
  for (const i of [0, 2]) {
    for (const dy of [0, -0.25, -0.5]) wire(new THREE.Vector3(poles[i], 7.6 + dy, 4.5), new THREE.Vector3(poles[i + 1], 7.6 + dy, 4.5), 0.8);
  }
  // Gatos de luz subindo pelas casinhas do lado
  for (const px of [-28, 28]) {
    for (let j = 0; j < 4; j++) {
      const k = 1 + Math.floor(rng() * 4);
      wire(new THREE.Vector3(px, 7.5 - j * 0.1, 4.5), new THREE.Vector3(Math.sign(px) * (L + 1 + rng() * 3), yOf(k) - 0.5 + rng(), zOf(k)), 0.7);
    }
  }

  // Caminhão da firma
  const tx = -L - 9;
  staticBox(tx, 1.45, 0, 2.0, 1.25, 1.3, col(0xffd23f));
  staticBox(tx - 2.6, 1.0, 0, 0.6, 0.85, 1.2, col(0xff5a5f));
  deco(tx - 3.15, 1.35, 0, 0.05, 0.35, 0.95, col(0x9ad4ff, { roughness: 0.2 }), { cast: false });
  deco(tx, 1.9, 1.32, 1.6, 0.35, 0.02, col(0xffffff), { cast: false });
  deco(tx, 1.9, 1.34, 1.2, 0.14, 0.02, col(0xff5a5f), { cast: false });
  for (const wx of [tx - 2.6, tx + 1.2]) {
    for (const wz of [-1.3, 1.3]) add(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12), col(0x2a2a2a), wx, 0.42, wz, { rot: [Math.PI / 2, 0, 0] });
  }
  // Caixas de papelão
  for (let i = 0; i < 5; i++) {
    const s = 0.25 + rng() * 0.15;
    staticBox(tx + 3 + (i % 3) * 0.7, s + Math.floor(i / 3) * 0.6, 2.2 + (rng() - 0.5) * 0.4, s, s, s, col(0xd9a066), { rot: [0, rng(), 0] });
  }

  // ── Trecho 0: Rua da Feira ────────────────────────────────────────
  const barraca = (k, s, side) => {
    const x = xOf(k, s);
    const top = surfaceY(k, s);
    // Encostada na beira: sempre sobra uma faixa de 1,6 m no meio pra passar
    const z = zOf(k) + side * (D / 2 - 0.7);
    staticBox(x, top + 0.45, z, 0.9, 0.45, 0.7, WOOD);
    const fruits = [0xff5a5f, 0xffd23f, 0x8ac926, 0xff924c];
    for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(0.12, 8, 6), col(fruits[i % 4]), x - 0.6 + (i % 3) * 0.6, top + 1.0, z - 0.45 + Math.floor(i / 3) * 0.45);
    for (const px of [-0.85, 0.85]) deco(x + px, top + 1.35, z + side * 0.6, 0.04, 1.35, 0.04, col(0x555555));
    for (let i = 0; i < 5; i++) deco(x - 0.8 + i * 0.4, top + 2.7, z, 0.2, 0.03, 0.9, col(i % 2 ? 0xffffff : 0x2a9d8f), { rot: [side * 0.18, 0, 0] });
  };
  barraca(0, 17.5, -1);
  barraca(0, 21, 1);

  const dogs = dogTiers.map((k, i) => createDog(R, world, root, k, i));

  // ── Trecho 1: melancias ───────────────────────────────────────────
  const melonS = 27.5;
  const mx = xOf(1, melonS + 1.6);
  staticBox(mx, surfaceY(1, 29) + 0.45, zOf(1) - 1.3, 0.45, 0.45, 0.7, WOOD);
  for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.3, 10, 8), col(0x2d6a4f), mx + (rng() - 0.5) * 0.5, surfaceY(1, 29) + 1.05 + (i % 2) * 0.3, zOf(1) - 1.3 + (rng() - 0.5) * 0.7);
  const melons = [];
  let melonTimer = 1;

  // ── Trecho 2: canteiros ───────────────────────────────────────────
  for (const [s, side] of [[17.5, 1], [20, -1], [22.5, 1]]) {
    const x = xOf(2, s);
    const z = zOf(2) + side * (D / 2 - 0.7);
    const top = surfaceY(2, s);
    staticBox(x, top + 0.3, z, 0.6, 0.3, 0.7, col(0xc0603a));
    for (let i = 0; i < 4; i++) add(new THREE.IcosahedronGeometry(0.2, 0), col([0xff006e, 0xffbe0b, 0xfb5607, 0x8338ec][i]), x - 0.3 + (i % 2) * 0.6, top + 0.75, z - 0.35 + Math.floor(i / 2) * 0.7);
  }

  // ── Trecho 3: lajes ───────────────────────────────────────────────
  {
    const x = xOf(3, 19.9);
    const top = surfaceY(3, 19.9);
    const z = zOf(3) - 1.2;
    world.createCollider(R.ColliderDesc.cylinder(0.7, 0.75).setTranslation(x, top + 0.7, z));
    add(new THREE.CylinderGeometry(0.75, 0.75, 1.4, 16), col(0x1d7fd6, { flatShading: false }), x, top + 0.7, z);
    add(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 16), col(0x1565a8), x, top + 1.45, z);
    deco(xOf(3, 25), surfaceY(3, 25) + 1.0, zOf(3) - 1.9, 0.03, 1.0, 0.03, col(0x777777));
    deco(xOf(3, 25), surfaceY(3, 25) + 1.8, zOf(3) - 1.9, 0.6, 0.03, 0.03, col(0x777777));
  }

  // ── Trecho 4: varais ──────────────────────────────────────────────
  const clothes = [];
  for (const s of [8, 13, 19, 24]) {
    const x = xOf(4, s);
    const top = surfaceY(4, s);
    const zb = zOf(4) - D / 2 + 0.15;
    for (const dx of [-1.3, 1.3]) deco(x + dx, top + 1.4, zb, 0.04, 1.4, 0.04, col(0x8e5a2e));
    deco(x, top + 2.75, zb, 1.3, 0.01, 0.01, col(0xeeeeee), { cast: false });
    const colors = [0xff006e, 0x3a86ff, 0xffbe0b, 0xffffff];
    for (let i = 0; i < 4; i++) clothes.push(deco(x - 0.95 + i * 0.63, top + 2.4, zb + 0.02, 0.22, 0.34, 0.01, col(colors[i]), { cast: false }));
  }
  animated.push((t) => clothes.forEach((c, i) => (c.rotation.x = Math.sin(t * 3 + i) * 0.3)));

  // ── Trecho 5: elevador de obra ────────────────────────────────────
  const liftX = (xOf(5, 6.05) + xOf(5, 9.95)) / 2;
  const liftHX = Math.abs(xOf(5, 9.95) - xOf(5, 6.05)) / 2;
  const liftBottom = yOf(5);
  const liftBody = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(liftX, liftBottom - 0.2, zOf(5)));
  world.createCollider(R.ColliderDesc.cuboid(liftHX, 0.2, D / 2 - 0.05).setFriction(1.2), liftBody);
  const lift = new THREE.Group();
  const liftMesh = new THREE.Mesh(new THREE.BoxGeometry(liftHX * 2, 0.4, D - 0.1), mat(0xffd23f));
  liftMesh.castShadow = liftMesh.receiveShadow = true;
  lift.add(liftMesh);
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.02, D - 0.1), mat(0x222222));
    stripe.position.set(-liftHX + 0.4 + i * 0.6, 0.21, 0);
    lift.add(stripe);
  }
  root.add(lift);
  for (const dz of [-1, 1]) deco(liftX, (liftBottom + H) / 2 + 3, zOf(5) + dz * (D / 2 + 0.1), 0.08, (liftBottom + H) / 2 + 3, 0.08, col(0xff5a5f));
  deco(liftX, liftBottom + H + 3, zOf(5), 0.08, 0.08, D / 2 + 0.2, col(0xff5a5f));
  for (const [s, side] of [[13, 1], [17, -1], [21, 1]]) staticBox(xOf(5, s), surfaceY(5, 14) + 0.3, zOf(5) + side * 1.4, 0.5, 0.3, 0.6, col(0xb5543c));
  // Parede do poço lisa (sem atrito): quem empurra o móvel contra ela não trava o elevador
  world.createCollider(
    R.ColliderDesc.cuboid(0.02, H / 2, D / 2)
      .setTranslation(xOf(5, 10) - dirOf(5) * 0.02, liftBottom + H / 2, zOf(5))
      .setFriction(0)
      .setFrictionCombineRule(R.CoefficientCombineRule.Min),
  );
  const dynamics = [{ body: liftBody, mesh: lift }];
  let liftTime = 0;

  // ── Trecho 6: tábua bamba sobre o escorregador ────────────────────
  {
    const xa = xOf(6, 17);
    const xb = xOf(6, 23);
    const cx = (xa + xb) / 2;
    const y = yOf(6) + H - 0.15;
    const anchor = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(cx, y, zOf(6)));
    const plank = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(cx, y, zOf(6)).setAngularDamping(1).setCanSleep(false));
    world.createCollider(R.ColliderDesc.cuboid(Math.abs(xb - xa) / 2 - 0.08, 0.15, 0.65).setMass(60).setFriction(0.9), plank);
    const joint = world.createImpulseJoint(R.JointData.revolute({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), anchor, plank, true);
    joint.configureMotorPosition(0, 900, 250);
    joint.setLimits(-0.6, 0.6);
    const g = new THREE.Group();
    const m = new THREE.Mesh(boxGeo(Math.abs(xb - xa) - 0.16, 0.3, 1.3, 1.5), WOOD);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    root.add(g);
    dynamics.push({ body: plank, mesh: g });
  }

  // ── Trecho 7: portão e casa da Dona Cleide ────────────────────────
  {
    const k = 7;
    const top = yOf(k) + H;
    const gx = xOf(k, 19);
    for (const side of [-1, 1]) staticBox(gx, top + 1.1, zOf(k) + side * 1.5, 0.25, 1.1, 0.7, col(0xfff1d6));
    deco(gx, top + 2.35, zOf(k), 0.25, 0.15, D / 2, col(0xff5a5f));
    const hx0 = xOf(k, 27.5);
    staticBox(hx0, top + 1.7, zOf(k) - 0.6, 1.6, 1.7, 1.5, texMat('wallcleide', plaster(0xfff1d6)), { uv: 3 });
    const roof = add(new THREE.ConeGeometry(2.6, 1.6, 4, 1), texMat('roof', roofTiles()), hx0, top + 4.2, zOf(k) - 0.6, { rot: [0, Math.PI / 4, 0] });
    roof.scale.set(1.25, 1, 1.05);
    deco(hx0 - dirOf(k) * 1.61, top + 0.95, zOf(k) - 0.6, 0.02, 0.95, 0.5, col(0x8e5a2e), { cast: false });
    deco(hx0, top + 2.2, zOf(k) + 0.91, 0.45, 0.4, 0.02, col(0x1d3557), { cast: false });
    for (let i = 0; i < 4; i++) add(new THREE.IcosahedronGeometry(0.28, 0), col([0xff006e, 0xffbe0b, 0x8ac926, 0xfb5607][i]), hx0 - dirOf(k) * 1.9, top + 0.35, zOf(k) - 1.6 + i * 0.5);
  }
  const goal = { x: xOf(7, 23.2), z: zOf(7) + 0.3, hx: 1.4, hz: 1.4, y: TOP_Y };
  add(new THREE.BoxGeometry(goal.hx * 2, 0.04, goal.hz * 2), mat(0xffd23f, { emissive: 0x664400 }), goal.x, TOP_Y + 0.07, goal.z, { cast: false });
  add(new THREE.BoxGeometry(goal.hx * 1.5, 0.05, goal.hz * 1.5), mat(0xff8c42), goal.x, TOP_Y + 0.08, goal.z, { cast: false });

  // ── Atualização por passo de física ───────────────────────────────
  function update(dt, actors, hits) {
    liftTime += dt;
    const period = 11;
    const u = (liftTime % period) / period;
    let f;
    if (u < 0.25) f = 0;
    else if (u < 0.5) f = (u - 0.25) / 0.25;
    else if (u < 0.75) f = 1;
    else f = 1 - (u - 0.75) / 0.25;
    f = f * f * (3 - 2 * f);
    // Para 5 cm acima do piso de cima: o móvel desliza pra fora sem enganchar na quina
    liftBody.setNextKinematicTranslation({ x: liftX, y: liftBottom - 0.2 + f * (H + 0.05), z: zOf(5) });

    for (const dog of dogs) dog.update(dt, actors, hits);

    const near = actors.furnitureTier <= melonTiers;
    melonTimer -= dt;
    if (near && melonTimer <= 0 && melons.length < 6 * melonRate) {
      melonTimer = (2.6 + Math.random() * 1.8) / melonRate;
      const z = zOf(1) + (Math.random() - 0.5) * (D - 1.2);
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(xOf(1, melonS), surfaceY(1, melonS) + 0.5, z)
          .setLinvel(-dirOf(1) * (1.5 + Math.random() * 2), 0, 0)
          .setCcdEnabled(true),
      );
      world.createCollider(R.ColliderDesc.ball(0.32).setMass(9).setRestitution(0.25).setFriction(0.7), body);
      const mesh = new THREE.Group();
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), mat(0x2d6a4f, { flatShading: false }));
      ball.scale.set(1.15, 1, 1);
      ball.castShadow = true;
      mesh.add(ball);
      for (let i = 0; i < 4; i++) {
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.02, 4, 16), mat(0x95d5b2));
        stripe.rotation.y = (i / 4) * Math.PI;
        stripe.scale.set(1.15, 1, 1);
        mesh.add(stripe);
      }
      root.add(mesh);
      melons.push({ body, mesh, life: 18 });
    }
    for (let i = melons.length - 1; i >= 0; i--) {
      const m = melons[i];
      m.life -= dt;
      const t = m.body.translation();
      const v = m.body.linvel();
      const speed = Math.hypot(v.x, v.y, v.z);
      let hit = false;
      if (speed > 2.2) {
        for (const target of actors.list) {
          const p = target.body.translation();
          if (Math.abs(p.x - t.x) < target.radius + 0.3 && Math.abs(p.z - t.z) < target.radius + 0.3 && Math.abs(p.y - t.y) < target.halfY + 0.35) {
            hits.push({ kind: 'melon', target, pos: new THREE.Vector3(t.x, t.y, t.z), dir: new THREE.Vector3(v.x, 0, v.z).normalize() });
            hit = true;
            break;
          }
        }
      }
      if (hit || m.life <= 0 || t.y < 0.6) {
        if (hit || t.y < 0.6) hits.push({ kind: 'splat', pos: new THREE.Vector3(t.x, Math.max(t.y, 0.3), t.z) });
        world.removeRigidBody(m.body);
        root.remove(m.mesh);
        melons.splice(i, 1);
      }
    }
  }

  function sync(time) {
    for (const m of melons) {
      const t = m.body.translation();
      const q = m.body.rotation();
      m.mesh.position.set(t.x, t.y, t.z);
      m.mesh.quaternion.set(q.x, q.y, q.z, q.w);
    }
    for (const dog of dogs) dog.sync(time);
    for (const fn of animated) fn(time);
  }

  // Durante o replay só as coisas de enfeite continuam mexendo (bandeirinhas, varal)
  function animate(time) {
    for (const fn of animated) fn(time);
  }

  // Visuais que se mexem (pro replay gravar)
  function visualRoots() {
    return [...dynamics.map((d) => d.mesh), ...melons.map((m) => m.mesh), ...dogs.map((d) => d.mesh)];
  }

  if (night) {
    // Luz amarelinha na porta da Dona Cleide
    const lamp = new THREE.PointLight(0xffc47a, 30, 16, 1.6);
    lamp.position.set(goal.x, TOP_Y + 3.2, goal.z + 1.2);
    root.add(lamp);
    add(new THREE.SphereGeometry(0.16, 10, 8), mat(0xfff1c0, { emissive: 0xffd27a, emissiveIntensity: 2 }), goal.x, TOP_Y + 3.2, goal.z + 1.2, { cast: false });
  }

  return {
    goal,
    dynamics,
    update,
    sync,
    animate,
    visualRoots,
    spawn: { x: -L - 4.5, z: 0 },
    clientPos: { x: xOf(7, 25), y: TOP_Y, z: zOf(7) + 1.4 },
  };
}

// Vira-lata caramelo: patrulha a ladeira do primeiro trecho e derruba quem estiver no caminho.
function createDog(R, world, root, k = 0, n = 0) {
  const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(xOf(k, 8), 0.5, zOf(k)));
  // Sensor: não empurra na física (seria uma pancada a cada passo); o tranco vem pelo hit.
  world.createCollider(R.ColliderDesc.cuboid(0.45, 0.25, 0.2).setSensor(true), body);
  const g = new THREE.Group();
  // O caramelo e os amigos dele (pretinho e branquinho)
  const caramel = mat([0xd4943c, 0x4a4038, 0xece6da][n % 3]);
  const part = (geo, m, x, y, z) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    g.add(mesh);
    return mesh;
  };
  part(new THREE.BoxGeometry(0.75, 0.32, 0.32), caramel, 0, 0.05, 0);
  part(new THREE.BoxGeometry(0.34, 0.3, 0.3), caramel, 0.45, 0.25, 0);
  part(new THREE.BoxGeometry(0.16, 0.12, 0.18), mat(0xf3d19c), 0.66, 0.2, 0);
  part(new THREE.BoxGeometry(0.06, 0.06, 0.06), mat(0x111111), 0.76, 0.24, 0);
  for (const dz of [-0.11, 0.11]) {
    part(new THREE.BoxGeometry(0.06, 0.06, 0.02), mat(0x111111), 0.62, 0.33, dz * 0.9 + (dz > 0 ? 0.06 : -0.06));
    const ear = part(new THREE.BoxGeometry(0.08, 0.16, 0.05), mat([0xa86d24, 0x2a241f, 0xc9a27a][n % 3]), 0.42, 0.42, dz);
    ear.rotation.x = dz > 0 ? 0.4 : -0.4;
  }
  const legs = [];
  for (const [lx, lz] of [[0.28, 0.12], [0.28, -0.12], [-0.28, 0.12], [-0.28, -0.12]]) {
    legs.push(part(new THREE.BoxGeometry(0.09, 0.28, 0.09), caramel, lx, -0.2, lz));
  }
  const tail = part(new THREE.BoxGeometry(0.3, 0.06, 0.06), caramel, -0.48, 0.22, 0);
  root.add(g);

  let s = 8 + n * 2.5;
  let dir = n % 2 ? -1 : 1;
  let lane = 0;
  let wait = 0;
  let phase = 0;
  const cooldowns = new Map();
  const slope = Math.atan(H / (RAMP_END - LOW));

  const pos = () => ({ x: xOf(k, s), y: surfaceY(k, s) + 0.47, z: zOf(k) + lane });

  return {
    mesh: g,
    update(dt, actors, hits) {
      if (wait > 0) {
        wait -= dt;
      } else {
        s += dir * 3.5 * dt;
        phase += dt * 18;
        if (s > 15.5 || s < 6.5) {
          s = THREE.MathUtils.clamp(s, 6.5, 15.5);
          dir *= -1;
          wait = 0.8 + Math.random() * 1.5;
          lane = (Math.random() - 0.5) * (D - 1.4);
        }
      }
      const p = pos();
      body.setNextKinematicTranslation(p);
      for (const [t, c] of cooldowns) cooldowns.set(t, c - dt);
      for (const target of actors.list) {
        if ((cooldowns.get(target.body) || 0) > 0) continue;
        const q = target.body.translation();
        if (Math.abs(q.x - p.x) < target.radius + 0.45 && Math.abs(q.z - p.z) < target.radius + 0.25 && q.y - p.y < target.halfY + 0.4) {
          cooldowns.set(target.body, 1.5);
          hits.push({ kind: 'dog', target, pos: new THREE.Vector3(p.x, p.y, p.z), dir: new THREE.Vector3(dirOf(k) * dir, 0, 0) });
        }
      }
    },
    sync(time) {
      const p = body.translation();
      g.position.set(p.x, p.y, p.z);
      const facingRight = dirOf(k) * dir > 0;
      g.rotation.y = facingRight ? 0 : Math.PI;
      const onRamp = s > LOW && s < RAMP_END;
      g.rotation.z = onRamp ? (facingRight ? slope : -slope) * (facingRight ? 1 : -1) : 0;
      legs.forEach((l, i) => (l.rotation.z = wait <= 0 ? Math.sin(phase + (i % 2) * Math.PI) * 0.6 : 0));
      tail.rotation.y = Math.sin(time * 20) * 0.6;
    },
  };
}
