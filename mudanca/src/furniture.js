// Móveis: física com peso de verdade (kg) e colisores compostos que seguem o formato
// (sofá tem assento, encosto e braços; piano tem o corpo e o teclado pra fora),
// e visual feito de várias peças.
import * as THREE from 'three';
import { mat } from './level.js';

export const FURNITURE = {
  sofa: { name: 'Sofá', value: 300, half: [1.1, 0.4, 0.45], mass: 40, fragility: 1, colors: [0xe85d75, 0xc94660] },
  geladeira: { name: 'Geladeira', value: 500, half: [0.42, 0.95, 0.42], mass: 62, fragility: 1, colors: [0xf4f4f4, 0x9ad4ff] },
  piano: { name: 'Piano', value: 900, half: [0.95, 0.6, 0.42], mass: 95, fragility: 1.2, colors: [0x2b2140, 0xfffdf5] },
  aquario: { name: 'Aquário', value: 1200, half: [0.8, 0.45, 0.4], mass: 48, fragility: 2, colors: [0x9ad4ff, 0xff8c42] },
};

function part(group, w, h, d, color, x, y, z, extra = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

function buildVisual(id, def) {
  const g = new THREE.Group();
  const [hx, hy, hz] = def.half;
  const [c1, c2] = def.colors;
  if (id === 'sofa') {
    part(g, hx * 2, hy * 1.0, hz * 2, c1, 0, -hy * 0.5, 0);
    part(g, hx * 2, hy * 1.0, hz * 0.6, c2, 0, hy * 0.5, -hz * 0.7);
    part(g, hx * 0.95, hy * 0.35, hz * 1.4, 0xffb3c1, -hx * 0.49, 0.18 * hy, hz * 0.25);
    part(g, hx * 0.95, hy * 0.35, hz * 1.4, 0xffb3c1, hx * 0.49, 0.18 * hy, hz * 0.25);
    part(g, hx * 0.25, hy * 1.3, hz * 2, c2, -hx * 0.88, -hy * 0.2, 0);
    part(g, hx * 0.25, hy * 1.3, hz * 2, c2, hx * 0.88, -hy * 0.2, 0);
  } else if (id === 'geladeira') {
    part(g, hx * 2, hy * 2, hz * 2, c1, 0, 0, 0);
    part(g, hx * 2.02, 0.03, hz * 2.02, 0xcccccc, 0, hy * 0.35, 0);
    part(g, 0.06, hy * 0.5, 0.06, 0x888888, hx * 0.7, hy * 0.7, hz + 0.03);
    part(g, 0.06, hy * 0.7, 0.06, 0x888888, hx * 0.7, -hy * 0.15, hz + 0.03);
    part(g, 0.14, 0.14, 0.02, 0xff5a5f, -hx * 0.4, hy * 0.6, hz + 0.01);
    part(g, 0.12, 0.16, 0.02, 0x59e08a, -hx * 0.1, hy * 0.75, hz + 0.01);
    part(g, 0.16, 0.1, 0.02, 0xffd23f, -hx * 0.3, -hy * 0.1, hz + 0.01);
  } else if (id === 'piano') {
    part(g, hx * 2, hy * 2, hz * 1.2, c1, 0, 0, -hz * 0.4);
    part(g, hx * 1.9, hy * 0.12, hz * 0.9, c2, 0, -hy * 0.05, hz * 0.45);
    for (let i = 0; i < 14; i++) {
      if (i % 7 === 2 || i % 7 === 6) continue;
      part(g, hx * 0.05, hy * 0.1, hz * 0.5, 0x111111, -hx * 0.85 + i * hx * 0.13, hy * 0.06, hz * 0.3);
    }
    part(g, hx * 0.15, hy * 1.0, hz * 0.15, c1, -hx * 0.85, -hy * 0.6, hz * 0.7);
    part(g, hx * 0.15, hy * 1.0, hz * 0.15, c1, hx * 0.85, -hy * 0.6, hz * 0.7);
    part(g, hx * 0.4, hy * 0.25, 0.02, 0xfffdf5, 0, hy * 0.55, hz * 0.21);
  } else if (id === 'aquario') {
    part(g, hx * 2, hy * 0.2, hz * 2, 0x2b2140, 0, -hy * 0.9, 0);
    part(g, hx * 1.9, hy * 0.15, hz * 1.9, 0xf2d49b, 0, -hy * 0.72, 0);
    part(g, hx * 1.9, hy * 1.2, hz * 1.9, 0x4aa8ff, 0, -hy * 0.05, 0, { transparent: true, opacity: 0.45 });
    part(g, hx * 2, hy * 1.8, hz * 2, 0xdff4ff, 0, 0.1 * hy, 0, { transparent: true, opacity: 0.18 });
    const fish = [];
    for (let i = 0; i < 3; i++) {
      const f = part(g, 0.18, 0.1, 0.05, i === 1 ? 0xffd23f : c2, 0, 0, 0);
      const tail = part(g, 0.06, 0.1, 0.03, i === 1 ? 0xffd23f : c2, 0, 0, 0);
      fish.push({ f, tail, phase: i * 2.1 });
    }
    g.userData.fish = fish;
    g.userData.half = def.half;
  }
  return g;
}

// Caixas do colisor (meia-medida + centro) de cada móvel, no espaço local.
function shapes(id, def) {
  const [hx, hy, hz] = def.half;
  if (id === 'sofa') {
    return [
      { h: [hx, hy * 0.5, hz], c: [0, -hy * 0.5, 0] }, // assento
      { h: [hx, hy * 0.5, hz * 0.3], c: [0, hy * 0.5, -hz * 0.7] }, // encosto
      { h: [hx * 0.125, hy * 0.3, hz], c: [-hx * 0.875, hy * 0.2, 0] }, // braços
      { h: [hx * 0.125, hy * 0.3, hz], c: [hx * 0.875, hy * 0.2, 0] },
    ];
  }
  if (id === 'piano') {
    return [
      { h: [hx, hy, hz * 0.6], c: [0, 0, -hz * 0.4] }, // corpo
      { h: [hx * 0.95, hy * 0.08, hz * 0.45], c: [0, -hy * 0.05, hz * 0.45] }, // teclado
      { h: [hx * 0.075, hy * 0.5, hz * 0.075], c: [-hx * 0.85, -hy * 0.5, hz * 0.7] }, // pernas
      { h: [hx * 0.075, hy * 0.5, hz * 0.075], c: [hx * 0.85, -hy * 0.5, hz * 0.7] },
    ];
  }
  return [{ h: [hx, hy, hz], c: [0, 0, 0] }];
}

export function createFurniture(R, world, root, id, position, { massScale = 1 } = {}) {
  const def = FURNITURE[id];
  const [, hy] = def.half;
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(position.x, position.y + hy + 0.02, position.z)
      .setLinearDamping(0.05)
      .setAngularDamping(0.3)
      .setCcdEnabled(true),
  );
  const parts = shapes(id, def);
  const volume = parts.reduce((a, p) => a + p.h[0] * p.h[1] * p.h[2] * 8, 0);
  const density = (def.mass * massScale) / volume;
  const colliders = parts.map((p) =>
    world.createCollider(
      R.ColliderDesc.cuboid(...p.h)
        .setTranslation(...p.c)
        .setDensity(density)
        .setFriction(0.75)
        .setRestitution(0.05),
      body,
    ),
  );
  const mesh = buildVisual(id, def);
  root.add(mesh);
  return { id, def, body, collider: colliders[0], colliders, mesh, integrity: 100, prevVel: { x: 0, y: 0, z: 0 }, grace: 0.5 };
}

export function syncFurniture(f, time) {
  const t = f.body.translation();
  const q = f.body.rotation();
  f.mesh.position.set(t.x, t.y, t.z);
  f.mesh.quaternion.set(q.x, q.y, q.z, q.w);
  const fish = f.mesh.userData.fish;
  if (fish) {
    const [hx, hy, hz] = f.mesh.userData.half;
    for (const k of fish) {
      const a = time * 1.3 + k.phase;
      const x = Math.sin(a) * hx * 0.7;
      const z = Math.cos(a * 0.7) * hz * 0.5;
      const y = Math.sin(a * 2.3) * hy * 0.25;
      const dir = Math.cos(a) >= 0 ? 1 : -1;
      k.f.position.set(x, y, z);
      k.tail.position.set(x - dir * 0.11, y, z);
      k.tail.rotation.y = Math.sin(time * 12) * 0.5;
    }
  }
}

// Pedaços pra quando o móvel vira farofa.
export function explodeFurniture(R, world, root, f) {
  const t = f.body.translation();
  const v = f.body.linvel();
  const pieces = [];
  const colors = [...f.def.colors, 0xffffff, 0x8e5a2e];
  for (let i = 0; i < 14; i++) {
    const s = 0.12 + Math.random() * 0.22;
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(t.x + (Math.random() - 0.5), t.y + Math.random() * 0.5, t.z + (Math.random() - 0.5))
        .setLinvel(v.x + (Math.random() - 0.5) * 9, v.y + 3 + Math.random() * 6, v.z + (Math.random() - 0.5) * 9)
        .setAngvel({ x: Math.random() * 10, y: Math.random() * 10, z: Math.random() * 10 }),
    );
    world.createCollider(R.ColliderDesc.cuboid(s, s * 0.6, s).setDensity(0.5), body);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(s * 2, s * 1.2, s * 2), mat(colors[i % colors.length]));
    mesh.castShadow = true;
    root.add(mesh);
    pieces.push({ body, mesh });
  }
  world.removeRigidBody(f.body);
  root.remove(f.mesh);
  return pieces;
}
