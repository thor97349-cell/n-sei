// O Morro do Sobe e Desce: 8 trechos em zigue-zague, um atrás e acima do outro.
// Cada trecho é um bloco sólido até o chão (as casinhas coloridas do morro).
// Caiu pela frente: desce um ou mais trechos. Caiu pelos lados: volta pra rua.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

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

// Geometria do morro
export const L = 12; // meio comprimento de cada trecho (24 m)
export const D = 3.6; // profundidade de cada trecho
export const H = 4; // quanto cada trecho sobe
export const TOP_Y = 8 * H;

export const TIERS = [
  { name: 'Rua da Feira', color: 0xff8fab },
  { name: 'Ladeira das Melancias', color: 0xffd166 },
  { name: 'Escadaria Colorida', color: 0x2ec4b6 },
  { name: 'Lajes', color: 0x4cc9f0 },
  { name: 'Varal da Ventania', color: 0xb388eb },
  { name: 'Obra do Vizinho', color: 0xff9f1c },
  { name: 'Tábua Bamba', color: 0xf28482 },
  { name: 'Portão da Dona Cleide', color: 0x90be6d },
];

const dirOf = (k) => (k % 2 === 0 ? 1 : -1);
export const xOf = (k, s) => dirOf(k) * (s - L);
export const sOf = (k, x) => dirOf(k) * x + L;
export const zOf = (k) => -k * D;
const yOf = (k) => k * H;

// Perfil de cada trecho ao longo do caminho (s vai de 0 a 24).
function profile(k) {
  const y = yOf(k);
  const low = { type: 'flat', s0: 0, s1: 4, y };
  const ramp = { type: 'ramp', s0: 4, s1: 14, y0: y, y1: y + H };
  const high = (s0, s1) => ({ type: 'flat', s0, s1, y: y + H });
  if (k === 3) {
    return [low, ramp, high(14, 16), { type: 'pit', s0: 16, s1: 17.3, y: y + H - 1 }, high(17.3, 20),
      { type: 'pit', s0: 20, s1: 21.3, y: y + H - 1 }, high(21.3, 24)];
  }
  if (k === 5) {
    return [low, { type: 'pit', s0: 4, s1: 8, y: y - 0.4, shaft: true }, high(8, 24)];
  }
  if (k === 6) {
    return [low, ramp, high(14, 15), { type: 'slide', s0: 15, s1: 21, yBack: y + H - 1, yFront: y + H - 2.3 }, high(21, 24)];
  }
  return [low, ramp, high(14, 24)];
}

// Altura do chão do trecho k no ponto s (sem contar buracos).
export function surfaceY(k, s) {
  const y = yOf(k);
  if (s <= 4) return y;
  if (k === 5) return s < 8 ? y : y + H;
  if (s >= 14) return y + H;
  return y + ((s - 4) / 10) * H;
}

// Em qual trecho está um ponto (pelo z).
export function tierAt(z) {
  return THREE.MathUtils.clamp(Math.round(-z / D), 0, 7);
}

export function buildLevel(R, world, root) {
  const add = (geo, material, x, y, z, { cast = true, rot = null } = {}) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = cast;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };
  const staticBox = (x, y, z, hx, hy, hz, color, { friction = 0.9, rot = null, visible = true, cast = true } = {}) => {
    const desc = R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(friction);
    if (rot) desc.setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
    world.createCollider(desc);
    if (visible) return add(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), mat(color), x, y, z, { rot, cast });
    return null;
  };
  const decoBox = (x, y, z, hx, hy, hz, color, opts = {}) => add(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), mat(color, opts.mat || {}), x, y, z, opts);
  const hull = (pts, color, friction = 0.9) => {
    world.createCollider(R.ColliderDesc.convexHull(new Float32Array(pts.flatMap((p) => [p.x, p.y, p.z]))).setFriction(friction));
    const m = new THREE.Mesh(new ConvexGeometry(pts), mat(color));
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };

  const CONCRETE = 0xd9d2c3;
  const CAP = 0.06;

  // ── Rua lá embaixo ────────────────────────────────────────────────
  staticBox(0, -0.5, -10, 45, 0.5, 32, 0x8f9aa6, { cast: false });
  decoBox(0, 0.02, 9, 45, 0.02, 1.2, 0xf2efe6, { cast: false }); // calçada
  for (let x = -44; x < 45; x += 3) decoBox(x, 0.03, 14, 0.6, 0.02, 0.08, 0xffffff, { cast: false });

  // ── Os 8 trechos ──────────────────────────────────────────────────
  const blockS = (k, s0, s1, top, color, friction) => {
    const xa = xOf(k, s0);
    const xb = xOf(k, s1);
    const cx = (xa + xb) / 2;
    const hx = Math.abs(xb - xa) / 2;
    const z = zOf(k);
    staticBox(cx, (top - 2) / 2, z, hx, (top + 2) / 2, D / 2, color, { friction });
    decoBox(cx, top + CAP / 2 - 0.01, z, hx + 0.01, CAP / 2, D / 2 + 0.01, CONCRETE, { cast: false });
  };

  for (let k = 0; k < 8; k++) {
    const color = TIERS[k].color;
    const z = zOf(k);
    const zf = z + D / 2;
    const zb = z - D / 2;
    for (const p of profile(k)) {
      if (p.type === 'flat') blockS(k, p.s0, p.s1, p.y, color);
      else if (p.type === 'pit') blockS(k, p.s0, p.s1, p.y, 0x6b5b4b);
      else if (p.type === 'ramp') {
        blockS(k, p.s0, p.s1, p.y0, color);
        const xa = xOf(k, p.s0);
        const xb = xOf(k, p.s1);
        const V = (x, y, zz) => new THREE.Vector3(x, y, zz);
        hull([V(xa, p.y0, zf), V(xa, p.y0, zb), V(xb, p.y0, zf), V(xb, p.y0, zb), V(xb, p.y1, zf), V(xb, p.y1, zb)], color);
        // Piso da ladeira (visual) com degraus
        const len = Math.hypot(xb - xa, p.y1 - p.y0);
        const ang = Math.atan((p.y1 - p.y0) / (xb - xa));
        decoBox((xa + xb) / 2, (p.y0 + p.y1) / 2 + 0.02, z, len / 2, CAP / 2, D / 2 + 0.01, CONCRETE, { rot: [0, 0, ang], cast: false });
        const steps = 12;
        const rainbow = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93, 0xff924c];
        for (let i = 0; i < steps; i++) {
          const f = (i + 0.5) / steps;
          const sx = xa + (xb - xa) * f;
          const sy = p.y0 + (p.y1 - p.y0) * f + 0.05;
          const c = k === 2 ? rainbow[i % rainbow.length] : 0xb5ab98;
          decoBox(sx, sy, z, k === 2 ? (len / steps) * 0.48 : 0.05, 0.02, D / 2, c, { rot: [0, 0, ang], cast: false });
        }
      } else if (p.type === 'slide') {
        // Buraco com fundo escorregadio inclinado pra frente: quem cai, escorrega pro trecho de baixo.
        const xa = xOf(k, p.s0);
        const xb = xOf(k, p.s1);
        const cx = (xa + xb) / 2;
        const hx = Math.abs(xb - xa) / 2;
        staticBox(cx, (p.yFront - 2) / 2, z, hx, (p.yFront + 2) / 2, D / 2, 0x6b5b4b);
        const V = (x, y, zz) => new THREE.Vector3(x, y, zz);
        hull([V(xa, p.yFront, zf), V(xb, p.yFront, zf), V(xa, p.yFront, zb), V(xb, p.yFront, zb), V(xa, p.yBack, zb), V(xb, p.yBack, zb)], 0x4a90c2, 0.0);
      }
    }

    // Janelas e portas nas fachadas (a parede da frente de cada trecho)
    for (let s = 1.5; s < 24; s += 3) {
      const x = xOf(k, s);
      const top = surfaceY(k, s);
      const below = k === 0 ? 0 : surfaceY(k - 1, sOf(k - 1, x));
      const gap = top - below;
      if (gap < 2.2) continue;
      const y = below + gap / 2 + 0.2;
      decoBox(x, y, zf + 0.02, 0.38, 0.42, 0.02, 0x1d3557, { cast: false });
      decoBox(x, y - 0.5, zf + 0.06, 0.48, 0.05, 0.06, 0xffffff, { cast: false });
      if (gap > 3.4 && Math.round(s) % 2 === 0) {
        decoBox(x + 0.9, below + 1.0, zf + 0.02, 0.4, 1.0, 0.02, 0x8e5a2e, { cast: false });
      }
    }
  }

  // ── Decoração da rua e de fundo ───────────────────────────────────
  const rng = mulberry32(11);
  const coqueiro = (x, z, s = 1) => {
    const trunk = add(new THREE.CylinderGeometry(0.12 * s, 0.2 * s, 4 * s, 6), mat(0x8e5a2e), x, 2 * s, z);
    trunk.rotation.z = (rng() - 0.5) * 0.2;
    for (let i = 0; i < 6; i++) {
      const leaf = add(new THREE.BoxGeometry(1.8 * s, 0.05, 0.4 * s), mat(0x3a9d23), x, 4 * s, z);
      leaf.rotation.set(0, (i / 6) * Math.PI * 2, -0.35);
      leaf.translateX(0.8 * s);
    }
  };
  coqueiro(-26, 6, 1.1);
  coqueiro(-30, -2, 1);
  coqueiro(18, 6, 1.2);
  coqueiro(24, -4, 1);
  coqueiro(-20, 12, 0.9);
  // Morros verdes ao fundo
  for (let i = 0; i < 9; i++) {
    const r = 18 + rng() * 14;
    add(new THREE.ConeGeometry(r, 30 + rng() * 25, 7), mat(0x4f9d4a), -60 + i * 15 + rng() * 6, 10, -55 - rng() * 25, { cast: false });
  }
  // Céu: nuvens
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + rng() * 1.2, 0), mat(0xffffff, { emissive: 0x777777 }));
      c.position.set(j * 1.6, rng() * 0.6, rng());
      g.add(c);
    }
    g.position.set(-50 + rng() * 100, 38 + rng() * 15, -40 - rng() * 30);
    root.add(g);
  }

  // Caminhão da firma
  const tx = -21;
  staticBox(tx, 1.45, 0, 2.0, 1.25, 1.3, 0xffd23f);
  staticBox(tx - 2.6, 1.0, 0, 0.6, 0.85, 1.2, 0xff5a5f);
  decoBox(tx, 1.9, 1.32, 1.6, 0.35, 0.02, 0xffffff, { cast: false });
  for (const wx of [tx - 2.6, tx + 1.2]) {
    for (const wz of [-1.3, 1.3]) add(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10), mat(0x333333), wx, 0.42, wz, { rot: [Math.PI / 2, 0, 0] });
  }

  // ── Trecho 0: Rua da Feira (barracas + vira-lata) ─────────────────
  const barraca = (k, s, side) => {
    const x = xOf(k, s);
    const top = surfaceY(k, s);
    const z = zOf(k) + side * (D / 2 - 1.0);
    staticBox(x, top + 0.5, z, 0.9, 0.5, 1.0, 0xc98a4b);
    const fruits = [0xff5a5f, 0xffd23f, 0x8ac926, 0xff924c];
    for (let i = 0; i < 6; i++) decoBox(x - 0.6 + (i % 3) * 0.6, top + 1.1, z - 0.4 + Math.floor(i / 3) * 0.8, 0.18, 0.12, 0.18, fruits[i % 4]);
    for (const px of [-0.85, 0.85]) decoBox(x + px, top + 1.4, z + side * 0.9, 0.04, 1.4, 0.04, 0x555555);
    for (let i = 0; i < 4; i++) {
      decoBox(x - 0.75 + i * 0.5, top + 2.75, z, 0.25, 0.04, 1.15, i % 2 ? 0xffffff : 0xff5a5f, { rot: [side * 0.15, 0, 0] });
    }
  };
  barraca(0, 15.5, -1);
  barraca(0, 18.5, 1);
  barraca(0, 21.5, -1);

  const dog = createDog(R, world, root);

  // ── Trecho 1: melancias ───────────────────────────────────────────
  const mx = xOf(1, 23.6);
  staticBox(mx, surfaceY(1, 23.6) + 0.45, zOf(1) - 1.1, 0.4, 0.45, 0.6, 0x8e5a2e);
  for (let i = 0; i < 5; i++) {
    add(new THREE.SphereGeometry(0.3, 8, 6), mat(0x2d6a4f), mx + (rng() - 0.5) * 0.4, surfaceY(1, 23.6) + 1.0 + (i % 2) * 0.3, zOf(1) - 1.1 + (rng() - 0.5) * 0.6);
  }
  const melons = [];
  let melonTimer = 1;

  // ── Trecho 2: canteiros de flor ───────────────────────────────────
  for (const [s, side] of [[15.5, 1], [18, -1], [20.5, 1], [23, -1]]) {
    const x = xOf(2, s);
    const z = zOf(2) + side * (D / 2 - 1.0);
    const top = surfaceY(2, s);
    staticBox(x, top + 0.3, z, 0.6, 0.3, 1.0, 0xc0603a);
    for (let i = 0; i < 4; i++) decoBox(x - 0.35 + (i % 2) * 0.7, top + 0.7, z - 0.5 + Math.floor(i / 2) * 1.0, 0.15, 0.12, 0.15, [0xff006e, 0xffbe0b, 0xfb5607, 0x8338ec][i]);
  }

  // ── Trecho 3: lajes (vãos + caixa d'água) ─────────────────────────
  {
    const s = 18.6;
    const x = xOf(3, s);
    const top = surfaceY(3, s);
    const z = zOf(3) - 1.0;
    world.createCollider(R.ColliderDesc.cylinder(0.7, 0.75).setTranslation(x, top + 0.7, z));
    add(new THREE.CylinderGeometry(0.75, 0.75, 1.4, 12), mat(0x1d7fd6), x, top + 0.7, z);
    add(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 12), mat(0x1565a8), x, top + 1.45, z);
    // Antena
    decoBox(xOf(3, 22.5), surfaceY(3, 22.5) + 1.0, zOf(3) - 1.6, 0.03, 1.0, 0.03, 0x777777);
    decoBox(xOf(3, 22.5), surfaceY(3, 22.5) + 1.8, zOf(3) - 1.6, 0.6, 0.03, 0.03, 0x777777);
  }

  // ── Trecho 4: varais (visual) ─────────────────────────────────────
  const clothes = [];
  for (const s of [6, 11, 17, 22]) {
    const x = xOf(4, s);
    const top = surfaceY(4, s);
    const zb = zOf(4) - D / 2 + 0.15;
    for (const dx of [-1.3, 1.3]) decoBox(x + dx, top + 1.4, zb, 0.04, 1.4, 0.04, 0x8e5a2e);
    decoBox(x, top + 2.75, zb, 1.3, 0.01, 0.01, 0xeeeeee, { cast: false });
    const colors = [0xff006e, 0x3a86ff, 0xffbe0b, 0xffffff];
    for (let i = 0; i < 4; i++) {
      const c = decoBox(x - 0.95 + i * 0.63, top + 2.4, zb + 0.02, 0.22, 0.34, 0.01, colors[i], { cast: false });
      clothes.push(c);
    }
  }

  // ── Trecho 5: elevador de obra ────────────────────────────────────
  const liftX = (xOf(5, 4.05) + xOf(5, 7.95)) / 2;
  const liftHX = Math.abs(xOf(5, 7.95) - xOf(5, 4.05)) / 2;
  const liftBottom = yOf(5);
  const liftTop = yOf(5) + H;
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
  // Torre do guincho
  for (const dz of [-1, 1]) decoBox(liftX, liftTop / 2 + 3, zOf(5) + dz * (D / 2 + 0.1), 0.08, liftTop / 2 + 3, 0.08, 0xff5a5f);
  decoBox(liftX, liftTop + 3, zOf(5), 0.08, 0.08, D / 2 + 0.2, 0xff5a5f);
  // Tijolos e carrinho de mão
  for (let i = 0; i < 3; i++) staticBox(xOf(5, 13 + i * 3.5), surfaceY(5, 14) + 0.3, zOf(5) + (i % 2 ? 1 : -1) * 0.9, 0.5, 0.3, 0.7, 0xb5543c);
  const dynamics = [{ body: liftBody, mesh: lift }];
  let liftTime = 0;

  // ── Trecho 6: tábua bamba sobre o escorregador ────────────────────
  {
    const xa = xOf(6, 15);
    const xb = xOf(6, 21);
    const cx = (xa + xb) / 2;
    const y = yOf(6) + H - 0.15;
    const anchor = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(cx, y, zOf(6)));
    const plank = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(cx, y, zOf(6)).setAngularDamping(1).setCanSleep(false));
    world.createCollider(R.ColliderDesc.cuboid(Math.abs(xb - xa) / 2 - 0.08, 0.15, 0.6).setDensity(1.2).setFriction(0.9), plank);
    const joint = world.createImpulseJoint(R.JointData.revolute({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), anchor, plank, true);
    joint.configureMotorPosition(0, 18, 5);
    joint.setLimits(-0.7, 0.7);
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(xb - xa) - 0.16, 0.3, 1.2), mat(0xc98a4b));
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 1.2), mat(0x8e5a2e));
      s.position.set(-2.6 + i * 0.75, 0.16, 0);
      g.add(s);
    }
    root.add(g);
    dynamics.push({ body: plank, mesh: g });
  }

  // ── Trecho 7: portão e casa da Dona Cleide ────────────────────────
  {
    const k = 7;
    const top = yOf(k) + H;
    const gx = xOf(k, 17);
    for (const side of [-1, 1]) staticBox(gx, top + 1.1, zOf(k) + side * 1.3, 0.25, 1.1, 0.5, 0xfff1d6);
    decoBox(gx, top + 2.35, zOf(k), 0.25, 0.15, 1.8, 0xff5a5f);
    // Casa
    const hx0 = xOf(k, 22.2);
    staticBox(hx0, top + 1.6, zOf(k) - 0.6, 1.0, 1.6, 1.2, 0xfff1d6);
    add(new THREE.ConeGeometry(1.9, 1.3, 4), mat(0xff5a5f), hx0, top + 3.85, zOf(k) - 0.6, { rot: [0, Math.PI / 4, 0] });
    decoBox(hx0 - dirOf(k) * 1.01, top + 0.9, zOf(k) - 0.6, 0.02, 0.9, 0.45, 0x8e5a2e, { cast: false });
    decoBox(hx0, top + 2.1, zOf(k) + 0.61, 0.4, 0.35, 0.02, 0x1d3557, { cast: false });
    // Plaquinha
    decoBox(gx + 0.6, top + 1.6, zOf(k) + 1.82, 0.5, 0.25, 0.03, 0xffffff, { cast: false });
  }
  const goal = { x: xOf(7, 20), z: zOf(7) + 0.4, hx: 1.3, hz: 1.3, y: TOP_Y };
  add(new THREE.BoxGeometry(goal.hx * 2, 0.04, goal.hz * 2), mat(0xffd23f, { emissive: 0x664400 }), goal.x, TOP_Y + 0.05, goal.z, { cast: false });
  add(new THREE.BoxGeometry(goal.hx * 1.5, 0.05, goal.hz * 1.5), mat(0xff8c42), goal.x, TOP_Y + 0.06, goal.z, { cast: false });

  // ── Atualização por passo de física ───────────────────────────────
  function update(dt, actors, hits) {
    // Elevador: espera embaixo, sobe, espera em cima, desce.
    liftTime += dt;
    const period = 11;
    const u = (liftTime % period) / period;
    let f;
    if (u < 0.25) f = 0;
    else if (u < 0.5) f = (u - 0.25) / 0.25;
    else if (u < 0.75) f = 1;
    else f = 1 - (u - 0.75) / 0.25;
    f = f * f * (3 - 2 * f);
    liftBody.setNextKinematicTranslation({ x: liftX, y: liftBottom - 0.2 + f * H, z: zOf(5) });

    dog.update(dt, actors, hits);

    // Melancias: só rolam quando o móvel está pelos primeiros trechos.
    const near = actors.furnitureTier <= 2;
    melonTimer -= dt;
    if (near && melonTimer <= 0 && melons.length < 7) {
      melonTimer = 1.6 + Math.random() * 1.2;
      const s = 22.8;
      const z = zOf(1) + (Math.random() - 0.5) * (D - 1);
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(xOf(1, s), surfaceY(1, s) + 0.5, z)
          .setLinvel(-dirOf(1) * (2 + Math.random() * 2), 0, 0)
          .setAngularDamping(0.05)
          .setCcdEnabled(true),
      );
      const collider = world.createCollider(R.ColliderDesc.ball(0.32).setDensity(6).setRestitution(0.3).setFriction(0.6), body);
      const mesh = new THREE.Group();
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mat(0x2d6a4f));
      ball.castShadow = true;
      mesh.add(ball);
      for (let i = 0; i < 3; i++) {
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 4, 12), mat(0x95d5b2));
        stripe.rotation.y = (i / 3) * Math.PI;
        mesh.add(stripe);
      }
      root.add(mesh);
      melons.push({ body, collider, mesh, life: 16 });
    }
    for (let i = melons.length - 1; i >= 0; i--) {
      const m = melons[i];
      m.life -= dt;
      const t = m.body.translation();
      const v = m.body.linvel();
      const speed = Math.hypot(v.x, v.y, v.z);
      let hit = false;
      if (speed > 2.5) {
        for (const target of actors.list) {
          const p = target.body.translation();
          const r = target.radius;
          if (Math.abs(p.x - t.x) < r + 0.3 && Math.abs(p.z - t.z) < r + 0.3 && Math.abs(p.y - t.y) < target.halfY + 0.3) {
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
    dog.sync(time);
    clothes.forEach((c, i) => {
      c.rotation.x = Math.sin(time * 3 + i) * 0.25;
    });
  }

  return {
    goal,
    dynamics,
    update,
    sync,
    spawn: { x: -16.5, z: 0 },
    clientPos: { x: xOf(7, 21.2), y: TOP_Y, z: zOf(7) + 1.2 },
  };
}

// Vira-lata caramelo: patrulha a ladeira do primeiro trecho e derruba quem estiver no caminho.
function createDog(R, world, root) {
  const k = 0;
  const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(xOf(k, 5), 0.5, zOf(k)));
  // Sensor: não empurra na física (seria uma pancada a cada passo); o tranco vem pelo hit.
  world.createCollider(R.ColliderDesc.cuboid(0.45, 0.25, 0.2).setSensor(true), body);
  const g = new THREE.Group();
  const caramel = mat(0xd4943c);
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
    const ear = part(new THREE.BoxGeometry(0.08, 0.16, 0.05), mat(0xa86d24), 0.42, 0.42, dz);
    ear.rotation.x = dz > 0 ? 0.4 : -0.4;
  }
  const legs = [];
  for (const [lx, lz] of [[0.28, 0.12], [0.28, -0.12], [-0.28, 0.12], [-0.28, -0.12]]) {
    legs.push(part(new THREE.BoxGeometry(0.09, 0.28, 0.09), caramel, lx, -0.2, lz));
  }
  const tail = part(new THREE.BoxGeometry(0.3, 0.06, 0.06), caramel, -0.48, 0.22, 0);
  root.add(g);

  let s = 5;
  let dir = 1;
  let lane = 0;
  let wait = 0;
  let phase = 0;
  const cooldowns = new Map();

  function pos() {
    return { x: xOf(k, s), y: surfaceY(k, s) + 0.47, z: zOf(k) + lane };
  }

  return {
    body,
    update(dt, actors, hits) {
      if (wait > 0) {
        wait -= dt;
      } else {
        s += dir * 4 * dt;
        phase += dt * 18;
        if (s > 13.5 || s < 4.5) {
          s = THREE.MathUtils.clamp(s, 4.5, 13.5);
          dir *= -1;
          wait = 0.6 + Math.random() * 1.2;
          lane = (Math.random() - 0.5) * (D - 1.2);
        }
      }
      const p = pos();
      body.setNextKinematicTranslation(p);
      for (const [t, c] of cooldowns) cooldowns.set(t, c - dt);
      for (const target of actors.list) {
        if ((cooldowns.get(target) || 0) > 0) continue;
        const q = target.body.translation();
        if (Math.abs(q.x - p.x) < target.radius + 0.45 && Math.abs(q.z - p.z) < target.radius + 0.25 && q.y - p.y < target.halfY + 0.4) {
          cooldowns.set(target, 1.2);
          hits.push({ kind: 'dog', target, pos: new THREE.Vector3(p.x, p.y, p.z), dir: new THREE.Vector3(dirOf(k) * dir, 0, 0) });
        }
      }
    },
    sync(time) {
      const p = body.translation();
      g.position.set(p.x, p.y, p.z);
      const moving = wait <= 0;
      g.rotation.y = dirOf(k) * dir > 0 ? 0 : Math.PI;
      const slope = Math.atan(H / 10) * (s > 4 && s < 14 ? 1 : 0);
      g.rotation.z = (dirOf(k) * dir > 0 ? slope : -slope) * (g.rotation.y === 0 ? 1 : -1);
      legs.forEach((l, i) => (l.rotation.z = moving ? Math.sin(phase + (i % 2) * Math.PI) * 0.6 : 0));
      tail.rotation.y = Math.sin(time * 20) * 0.6;
    },
  };
}
