// Fase: ilhas flutuantes ligadas por ponte, rampa, ponte bamba e plataforma móvel.
// Tudo fica sobre o abismo: caiu, perdeu.
import * as THREE from 'three';

const mats = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...opts }));
  }
  return mats.get(key);
}

const C = {
  grass: 0x7ed957,
  grassDark: 0x5fbf43,
  dirt: 0xb07a4f,
  rock: 0x8c7a6b,
  wood: 0xc98a4b,
  woodDark: 0x8e5a2e,
  red: 0xff5a5f,
  yellow: 0xffd23f,
  white: 0xfffdf5,
  blue: 0x4aa8ff,
};

function quatFromEuler(rx = 0, ry = 0, rz = 0) {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
}

export function buildLevel(R, world, root, opts = {}) {
  const { bridgeStiffness = 70, platformSpeed = 1 } = opts;

  const addMesh = (geo, material, pos, quat) => {
    const m = new THREE.Mesh(geo, material);
    m.position.copy(pos);
    if (quat) m.quaternion.copy(quat);
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // Caixa estática (colisor fixo + malha).
  const box = ({ x, y, z, hx, hy, hz, color, rx = 0, ry = 0, rz = 0, collide = true, friction = 0.9 }) => {
    const q = quatFromEuler(rx, ry, rz);
    if (collide) {
      world.createCollider(
        R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation(q).setFriction(friction),
      );
    }
    return addMesh(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), mat(color), new THREE.Vector3(x, y, z), q);
  };

  // Ilha flutuante: chão com grama em cima e rocha em cone embaixo.
  const island = (cx, top, cz, hx, hz, { grass = C.grass } = {}) => {
    box({ x: cx, y: top - 0.5, z: cz, hx, hy: 0.5, hz, color: C.dirt });
    box({ x: cx, y: top - 0.05, z: cz, hx: hx + 0.02, hy: 0.07, hz: hz + 0.02, color: grass, collide: false });
    const r = Math.max(hx, hz) * 1.05;
    const cone = new THREE.ConeGeometry(r, r * 1.3, 6);
    const m = addMesh(cone, mat(C.rock), new THREE.Vector3(cx, top - 1 - r * 0.65, cz), quatFromEuler(Math.PI, 0.3, 0));
    m.scale.set(hx / r, 1, hz / r);
  };

  // Rampa reta de (z0, y0) a (z1, y1).
  const ramp = (x, z0, y0, z1, y1, hw) => {
    const dz = z1 - z0;
    const dy = y1 - y0;
    const len = Math.hypot(dz, dy);
    const theta = Math.atan2(dy, -dz);
    const t = 0.25;
    const n = new THREE.Vector3(0, Math.cos(theta), Math.sin(theta));
    const mid = new THREE.Vector3(x, (y0 + y1) / 2, (z0 + z1) / 2).addScaledVector(n, -t);
    box({ x: mid.x, y: mid.y, z: mid.z, hx: hw, hy: t, hz: len / 2 + 0.05, color: C.wood, rx: theta });
    // Degraus desenhados (só visual) para parecer escada de madeira.
    const steps = 8;
    for (let i = 0; i < steps; i++) {
      const f = (i + 0.5) / steps;
      const p = new THREE.Vector3(x, y0 + dy * f, z0 + dz * f).addScaledVector(n, 0.02);
      addMesh(new THREE.BoxGeometry(hw * 2, 0.04, 0.12), mat(C.woodDark), p, quatFromEuler(theta, 0, 0));
    }
  };

  const tree = (x, y, z, s = 1) => {
    addMesh(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 0.9 * s, 6), mat(C.woodDark), new THREE.Vector3(x, y + 0.45 * s, z));
    addMesh(new THREE.IcosahedronGeometry(0.7 * s, 0), mat(C.grassDark), new THREE.Vector3(x, y + 1.3 * s, z));
    world.createCollider(R.ColliderDesc.cylinder(0.9 * s, 0.22 * s).setTranslation(x, y + 0.9 * s, z));
  };

  const post = (x, y, z) => {
    addMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6), mat(C.woodDark), new THREE.Vector3(x, y + 0.45, z));
  };

  // ── A: rua com o caminhão de mudança ──────────────────────────────
  island(0, 0, 0, 5, 5, { grass: 0x9a9a9a });
  box({ x: 0, y: 0.03, z: 0, hx: 0.12, hy: 0.04, hz: 4.5, color: C.white, collide: false });
  // Caminhão de mudança estacionado de lado (baú + cabine + rodas)
  box({ x: -3.3, y: 1.45, z: 2.6, hx: 1.25, hy: 1.25, hz: 2.0, color: C.yellow });
  box({ x: -3.3, y: 1.0, z: 5.05, hx: 1.1, hy: 0.85, hz: 0.45, color: C.red, collide: false });
  box({ x: -3.3, y: 1.6, z: 0.58, hx: 1.1, hy: 1.0, hz: 0.03, color: 0x8e5a2e, collide: false });
  box({ x: -2.03, y: 2.0, z: 2.6, hx: 0.03, hy: 0.25, hz: 1.6, color: C.red, collide: false });
  for (const wz of [1.2, 4.2]) {
    for (const wx of [-4.5, -2.1]) {
      addMesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10), mat(0x333333), new THREE.Vector3(wx, 0.42, wz), quatFromEuler(0, 0, Math.PI / 2));
    }
  }
  // Caixas de papelão (decoração)
  box({ x: 2.6, y: 0.3, z: 3.2, hx: 0.3, hy: 0.3, hz: 0.3, color: 0xd9a066 });
  box({ x: 3.2, y: 0.25, z: 3.5, hx: 0.25, hy: 0.25, hz: 0.25, color: 0xc98a4b, ry: 0.4 });
  box({ x: 2.8, y: 0.8, z: 3.3, hx: 0.22, hy: 0.2, hz: 0.22, color: 0xe0b07a, ry: 0.2 });
  tree(-4, 0, -4, 1);
  tree(4.2, 0, 0.5, 1.2);

  // ── Ponte estreita ────────────────────────────────────────────────
  box({ x: 0, y: -0.15, z: -9, hx: 1.2, hy: 0.15, hz: 4.05, color: C.wood });
  for (let z = -5.5; z >= -12.5; z -= 1) {
    box({ x: 0, y: 0.005, z, hx: 1.2, hy: 0.01, hz: 0.04, color: C.woodDark, collide: false });
  }
  for (const z of [-5.2, -9, -12.8]) {
    post(-1.15, 0, z);
    post(1.15, 0, z);
  }

  // ── B ─────────────────────────────────────────────────────────────
  island(0, 0, -16, 3.5, 3);
  tree(-2.8, 0, -17.8, 0.8);

  // ── Rampa até o alto ──────────────────────────────────────────────
  ramp(0, -19, 0, -27, 3, 2);

  // ── C ─────────────────────────────────────────────────────────────
  island(0, 3, -30, 3.5, 3);
  tree(2.9, 3, -28.2, 0.8);

  // ── Ponte bamba (gira no eixo Z, com mola que tenta deixar reta) ──
  const pivot = { x: 0, y: 3 - 0.15, z: -37 };
  const anchor = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(pivot.x, pivot.y, pivot.z));
  const plankBody = world.createRigidBody(
    R.RigidBodyDesc.dynamic().setTranslation(pivot.x, pivot.y, pivot.z).setAngularDamping(1.5).setCanSleep(false),
  );
  world.createCollider(R.ColliderDesc.cuboid(1.3, 0.15, 3.85).setDensity(1.5).setFriction(0.9), plankBody);
  const hinge = world.createImpulseJoint(
    R.JointData.revolute({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }),
    anchor,
    plankBody,
    true,
  );
  hinge.configureMotorPosition(0, bridgeStiffness, bridgeStiffness * 0.25);
  if (hinge.setLimits) hinge.setLimits(-0.75, 0.75);
  const plank = new THREE.Group();
  root.add(plank);
  const plankMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 7.7), mat(C.wood));
  plankMesh.castShadow = plankMesh.receiveShadow = true;
  plank.add(plankMesh);
  for (let z = -3.5; z <= 3.5; z += 1) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, 0.08), mat(C.woodDark));
    s.position.set(0, 0.16, z);
    plank.add(s);
  }
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 7.7), mat(C.red));
  stripe.position.set(0, 0.165, 0);
  plank.add(stripe);
  const dynamics = [{ body: plankBody, mesh: plank }];

  // ── D ─────────────────────────────────────────────────────────────
  island(0, 3, -44, 3.5, 3);

  // ── Plataforma móvel (vai e volta sobre o buraco) ─────────────────
  const zA = -48.75;
  const zB = -53.25;
  const platBody = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 3 - 0.2, zA));
  world.createCollider(R.ColliderDesc.cuboid(2.6, 0.2, 1.65).setFriction(1.2), platBody);
  const plat = new THREE.Group();
  root.add(plat);
  const platMesh = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.4, 3.3), mat(C.blue));
  platMesh.castShadow = platMesh.receiveShadow = true;
  plat.add(platMesh);
  for (const sx of [-1, 1]) {
    const arrow = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.03, 2.4), mat(C.yellow));
    arrow.position.set(sx * 1.6, 0.21, 0);
    plat.add(arrow);
  }
  dynamics.push({ body: platBody, mesh: plat });
  const period = 9 / platformSpeed;
  let platTime = 0;
  const updatePlatform = (dt) => {
    platTime += dt;
    // Vai, espera, volta, espera.
    const u = (platTime % period) / period;
    let f;
    if (u < 0.2) f = 0;
    else if (u < 0.5) f = (u - 0.2) / 0.3;
    else if (u < 0.7) f = 1;
    else f = 1 - (u - 0.7) / 0.3;
    f = f * f * (3 - 2 * f);
    platBody.setNextKinematicTranslation({ x: 0, y: 3 - 0.2, z: zA + (zB - zA) * f });
  };

  // ── E: casa do cliente ────────────────────────────────────────────
  island(0, 3, -60, 5, 5);
  box({ x: 0, y: 5.2, z: -63.4, hx: 3.2, hy: 2.2, hz: 1.4, color: 0xfff1d6 });
  const roof = addMesh(new THREE.ConeGeometry(3.4, 2.2, 4), mat(C.red), new THREE.Vector3(0, 8.5, -63.4), quatFromEuler(0, Math.PI / 4, 0));
  roof.scale.set(1.35, 1, 0.65);
  box({ x: 0, y: 4.2, z: -61.98, hx: 0.75, hy: 1.2, hz: 0.04, color: C.woodDark, collide: false });
  box({ x: -2, y: 5.6, z: -61.98, hx: 0.55, hy: 0.45, hz: 0.04, color: C.blue, collide: false });
  box({ x: 2, y: 5.6, z: -61.98, hx: 0.55, hy: 0.45, hz: 0.04, color: C.blue, collide: false });
  tree(-4, 3, -57.5, 1);
  tree(4, 3, -64, 1.1);

  // Tapete da entrega (zona de chegada)
  const goal = { x: 0, z: -59.3, hx: 1.7, hz: 1.7, y: 3 };
  const rug = addMesh(new THREE.BoxGeometry(goal.hx * 2, 0.04, goal.hz * 2), mat(C.yellow, { emissive: 0x664400 }), new THREE.Vector3(goal.x, 3.03, goal.z));
  const rugInner = addMesh(new THREE.BoxGeometry(goal.hx * 1.6, 0.05, goal.hz * 1.6), mat(0xff8c42), new THREE.Vector3(goal.x, 3.035, goal.z));
  rug.castShadow = rugInner.castShadow = false;

  // ── Decoração: nuvens no abismo e ilhas distantes ─────────────────
  const cloudMat = mat(0xffffff, { roughness: 1, emissive: 0x6f7f8f });
  const rng = mulberry32(7);
  for (let i = 0; i < 40; i++) {
    const g = new THREE.Group();
    const n = 3 + Math.floor(rng() * 3);
    for (let k = 0; k < n; k++) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1 + rng() * 1.5, 0), cloudMat);
      s.position.set(k * 1.6 - n * 0.8, rng() * 0.6, rng() * 1.2);
      g.add(s);
    }
    g.position.set((rng() - 0.5) * 60, -14 - rng() * 10, 15 - rng() * 95);
    g.scale.setScalar(1 + rng() * 1.5);
    root.add(g);
  }
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (22 + rng() * 15);
    const z = 5 - rng() * 80;
    const y = -4 + rng() * 10;
    const r = 2 + rng() * 3;
    addMesh(new THREE.CylinderGeometry(r, r * 0.9, 0.8, 7), mat(C.grass), new THREE.Vector3(x, y, z));
    addMesh(new THREE.ConeGeometry(r * 0.9, r * 1.6, 7), mat(C.rock), new THREE.Vector3(x, y - 0.4 - r * 0.8, z), quatFromEuler(Math.PI, 0, 0));
  }

  return {
    goal,
    dynamics,
    update(dt) {
      updatePlatform(dt);
    },
    spawn: { z: -1.2, y: 0 },
  };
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
