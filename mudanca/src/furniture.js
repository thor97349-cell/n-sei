// Móveis: peso de verdade (kg), colisores no formato deles e visual feito de peças.
// Os especiais têm física própria: colchão molenga (5 gomos ligados por mola),
// louça solta dentro da caixa, guarda-roupa com portas em dobradiça (que soltam),
// TV de tubo que chia quando apanha e o gato que foge da caixa de transporte.
import * as THREE from 'three';
import { mat } from './level.js';
import { mattressFabric, cardboard, wood, texMat } from './textures.js';

// short: nome no meio da frase; g: gênero (pra "o sofá" / "a geladeira"); wind: quanto o vento pega
export const FURNITURE = {
  sofa: { name: 'Sofá', short: 'sofá', g: 'm', value: 300, half: [1.1, 0.4, 0.45], mass: 40, fragility: 1, colors: [0xe85d75, 0xc94660], hint: '40 kg' },
  geladeira: { name: 'Geladeira', short: 'geladeira', g: 'f', value: 500, half: [0.42, 0.95, 0.42], mass: 62, fragility: 1, colors: [0xf4f4f4, 0x9ad4ff], hint: '62 kg · tomba fácil' },
  aquario: { name: 'Aquário', short: 'aquário', g: 'm', value: 1200, half: [0.8, 0.45, 0.4], mass: 48, fragility: 2, colors: [0x9ad4ff, 0xff8c42], hint: '48 kg · frágil' },
  piano: { name: 'Piano', short: 'piano', g: 'm', value: 900, half: [0.95, 0.6, 0.42], mass: 95, fragility: 1.2, colors: [0x2b2140, 0xfffdf5], hint: '95 kg · boa sorte' },
  colchao: { name: 'Colchão', short: 'colchão', g: 'm', value: 250, half: [0.95, 0.1, 0.45], mass: 16, fragility: 0.15, wind: 2.4, colors: [0xf7f4ec, 0x9ad4ff], hint: '16 kg · molenga' },
  louca: { name: 'Louça', short: 'louça', g: 'f', value: 600, half: [0.39, 0.2, 0.29], mass: 3, fragility: 0.3, wind: 1.3, colors: [0xc99a5f, 0xffffff], hint: '8 peças soltas' },
  guarda: { name: 'Guarda-roupa', short: 'guarda-roupa', g: 'm', value: 800, half: [0.55, 0.95, 0.3], mass: 60, fragility: 0.8, colors: [0xc68b59, 0xbfe6ff], hint: '60 kg · porta solta' },
  tv: { name: 'TV de tubo', short: 'TV', g: 'f', value: 700, half: [0.34, 0.3, 0.32], mass: 42, fragility: 2.3, colors: [0xd8d0bf, 0x2a2633], hint: '42 kg · frágil' },
  gato: { name: 'Gato', short: 'gato', g: 'm', value: 400, half: [0.32, 0.22, 0.22], mass: 7, fragility: 0.6, colors: [0xff8fab, 0xf4a340], hint: 'ele foge' },
};

// "o sofá", "a geladeira"
export const art = (def, cap = false) => {
  const a = def.g === 'f' ? 'a' : 'o';
  return cap ? a.toUpperCase() : a;
};

// Grupos de colisão: peças do mesmo móvel não batem entre si (a junta é que segura).
const GROUP_MATTRESS = (0x0004 << 16) | 0xfffb;
const GROUP_WARDROBE = (0x0008 << 16) | 0xfff7;

const v3 = (p) => new THREE.Vector3(p.x, p.y, p.z);
const quat = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w);
const UP = new THREE.Vector3(0, 1, 0);

function part(group, w, h, d, color, x, y, z, extra = {}) {
  const material = color && color.isMaterial ? color : mat(color, extra);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

function copyPose(mesh, body) {
  const t = body.translation();
  const q = body.rotation();
  mesh.position.set(t.x, t.y, t.z);
  mesh.quaternion.set(q.x, q.y, q.z, q.w);
}

// ── Visuais dos móveis simples ─────────────────────────────────────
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

// Pedaços voando quando quebra.
function debrisAt(R, world, root, pos, vel, colors, n = 14, size = 0.22) {
  const pieces = [];
  for (let i = 0; i < n; i++) {
    const s = 0.05 + Math.random() * size;
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(pos.x + (Math.random() - 0.5), pos.y + Math.random() * 0.5, pos.z + (Math.random() - 0.5))
        .setLinvel(vel.x + (Math.random() - 0.5) * 9, vel.y + 3 + Math.random() * 6, vel.z + (Math.random() - 0.5) * 9)
        .setAngvel({ x: Math.random() * 10, y: Math.random() * 10, z: Math.random() * 10 }),
    );
    world.createCollider(R.ColliderDesc.cuboid(s, s * 0.6, s).setDensity(0.5), body);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(s * 2, s * 1.2, s * 2), mat(colors[i % colors.length]));
    mesh.castShadow = true;
    root.add(mesh);
    pieces.push({ body, mesh });
  }
  return pieces;
}

// ── Móvel comum: um corpo só ───────────────────────────────────────
class Furniture {
  constructor(R, world, root, id, position, { massScale = 1 } = {}) {
    this.R = R;
    this.world = world;
    this.root = root;
    this.id = id;
    this.def = FURNITURE[id];
    this.massScale = massScale;
    this.integrity = 100;
    this.prevVel = { x: 0, y: 0, z: 0 };
    this.grace = 0.5;
    this.broken = false;
    this.owner = this;
    this.extraBodies = [];
    this.build(position);
  }

  get bodies() {
    return [this.body, ...this.extraBodies.filter((b) => b.isValid())];
  }

  makeBody(position) {
    return this.world.createRigidBody(
      this.R.RigidBodyDesc.dynamic()
        .setTranslation(position.x, position.y, position.z)
        .setLinearDamping(0.05)
        .setAngularDamping(0.3)
        .setCcdEnabled(true),
    );
  }

  build(position) {
    const [, hy] = this.def.half;
    this.body = this.makeBody({ x: position.x, y: position.y + hy + 0.02, z: position.z });
    const parts = shapes(this.id, this.def);
    const volume = parts.reduce((a, p) => a + p.h[0] * p.h[1] * p.h[2] * 8, 0);
    const density = (this.def.mass * this.massScale) / volume;
    this.colliders = parts.map((p) =>
      this.world.createCollider(
        this.R.ColliderDesc.cuboid(...p.h)
          .setTranslation(...p.c)
          .setDensity(density)
          .setFriction(0.75)
          .setRestitution(0.05),
        this.body,
      ),
    );
    this.collider = this.colliders[0];
    this.mesh = this.buildMesh();
    this.root.add(this.mesh);
  }

  buildMesh() {
    return buildVisual(this.id, this.def);
  }

  // O que dá pra agarrar: { body, colliders, owner, ... }
  grabTargets() {
    return [this];
  }

  // Quantos jogadores seguram: móvel segurado balança menos.
  setHeld(n) {
    this.body.setAngularDamping(n ? 1.5 + n : 0.3);
  }

  // Chão molhado (chuva): tudo escorrega mais
  setFriction(f) {
    for (const b of this.bodies) for (let i = 0; i < b.numColliders(); i++) b.collider(i).setFriction(f);
  }

  preStep() {}
  postStep() {}
  onHit() {}
  ready() {
    return true;
  }
  onDeliver() {
    return null;
  }

  sync(time) {
    copyPose(this.mesh, this.body);
    const fish = this.mesh.userData.fish;
    if (fish) {
      const [hx, hy, hz] = this.def.half;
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

  visualRoots() {
    return [this.mesh];
  }

  // Põe o móvel parado em (x, y do chão, z), de pé.
  reset(x, y, z) {
    const b = this.body;
    b.setTranslation({ x, y: y + this.def.half[1] + 0.05, z }, true);
    b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    b.setLinvel({ x: 0, y: 0, z: 0 }, true);
    b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.prevVel = { x: 0, y: 0, z: 0 };
    this.grace = 0.5;
  }

  removeAll() {
    for (const b of this.bodies) this.world.removeRigidBody(b);
    for (const r of this.visualRoots()) this.root.remove(r);
  }

  // Vira farofa: some o móvel, aparecem os pedaços.
  explode() {
    const t = this.body.translation();
    const v = this.body.linvel();
    const colors = [...this.def.colors, 0xffffff, 0x8e5a2e];
    this.removeAll();
    return debrisAt(this.R, this.world, this.root, t, v, colors);
  }
}

// ── TV de tubo: chia quando apanha ─────────────────────────────────
class TV extends Furniture {
  buildMesh() {
    const g = new THREE.Group();
    const [hx, hy, hz] = this.def.half;
    const shell = mat(0xd8d0bf, { roughness: 0.55 });
    const dark = mat(0x2a2633, { roughness: 0.5 });
    part(g, hx * 2, hy * 2 - 0.05, hz * 2, shell, 0, 0.025, 0);
    part(g, hx * 1.5, hy * 1.45, 0.03, dark, -0.05, 0.05, hz + 0.01);
    // Tela (desenhada num canvas: barras coloridas; chuvisco quando apanha)
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 48;
    this.screen = { canvas: c, g: c.getContext('2d'), static: 0, drawnBars: false };
    this.screen.tex = new THREE.CanvasTexture(c);
    this.screen.tex.colorSpace = THREE.SRGBColorSpace;
    this.screen.tex.magFilter = THREE.NearestFilter;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(hx * 1.36, hy * 1.26), new THREE.MeshBasicMaterial({ map: this.screen.tex, toneMapped: false }));
    screen.position.set(-0.05, 0.05, hz + 0.03);
    g.add(screen);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(hx * 1.36, hy * 1.26), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.5 }));
    glass.position.set(-0.05, 0.05, hz + 0.035);
    g.add(glass);
    // Botões e alto-falante do lado
    for (const y of [0.14, 0.02]) {
      const k = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 12), dark);
      k.rotation.x = Math.PI / 2;
      k.position.set(hx - 0.07, y, hz + 0.02);
      g.add(k);
    }
    for (let i = 0; i < 4; i++) part(g, 0.08, 0.008, 0.01, dark, hx - 0.07, -0.1 - i * 0.035, hz + 0.005);
    // Pezinhos e antena de coelho
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(g, 0.06, 0.04, 0.06, dark, sx * (hx - 0.08), -hy + 0.01, sz * (hz - 0.08));
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), dark);
    base.position.set(0, hy, -0.05);
    g.add(base);
    for (const sx of [-1, 1]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6), mat(0xb0b0b0, { metalness: 0.6, roughness: 0.3 }));
      rod.position.set(sx * 0.12, hy + 0.22, -0.05);
      rod.rotation.z = -sx * 0.5;
      g.add(rod);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), dark);
      tip.position.set(sx * 0.24, hy + 0.44, -0.05);
      g.add(tip);
    }
    return g;
  }

  drawScreen() {
    const s = this.screen;
    const g = s.g;
    if (s.static > 0) {
      const img = g.createImageData(64, 48);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      s.tex.needsUpdate = true;
      s.drawnBars = false;
    } else if (!s.drawnBars) {
      const bars = ['#f2f2f2', '#f2e600', '#00e6e6', '#00e600', '#e600e6', '#e60000', '#0000e6'];
      bars.forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect((i * 64) / 7, 0, 64 / 7 + 1, 32);
      });
      g.fillStyle = '#101030';
      g.fillRect(0, 32, 64, 16);
      g.fillStyle = '#ffffff';
      g.font = 'bold 8px sans-serif';
      g.fillText('MORRO TV', 3, 44);
      s.tex.needsUpdate = true;
      s.drawnBars = true;
    }
  }

  onHit(amount) {
    if (amount > 1) this.screen.static = Math.min(1.2, 0.3 + amount * 0.04);
  }

  sync(time) {
    super.sync(time);
    this.screen.static = Math.max(0, this.screen.static - 1 / 60);
    this.drawScreen();
  }

  explode() {
    const t = this.body.translation();
    const v = this.body.linvel();
    this.removeAll();
    return [
      ...debrisAt(this.R, this.world, this.root, t, v, [0xd8d0bf, 0x2a2633, 0xd8d0bf], 10),
      ...debrisAt(this.R, this.world, this.root, t, v, [0xbfe6ff, 0xdff4ff], 8, 0.08),
    ];
  }
}

// ── Colchão: 5 gomos ligados por dobradiça com mola ────────────────
const SEG = 5;
const SEG_LEN = 0.38;
class Mattress extends Furniture {
  build(position) {
    const R = this.R;
    const w = this.world;
    const hy = 0.1;
    const hz = 0.45;
    const m = (this.def.mass * this.massScale) / SEG;
    const fabric = texMat('mattress', mattressFabric(), { roughness: 0.95 });
    this.segs = [];
    for (let i = 0; i < SEG; i++) {
      const body = this.makeBody({ x: position.x + (i - (SEG - 1) / 2) * SEG_LEN, y: position.y + hy + 0.02, z: position.z });
      const collider = w.createCollider(
        R.ColliderDesc.cuboid(SEG_LEN / 2, hy, hz).setMass(m).setFriction(0.9).setRestitution(0.35).setCollisionGroups(GROUP_MATTRESS),
        body,
      );
      const mesh = new THREE.Group();
      part(mesh, SEG_LEN + 0.025, hy * 2, hz * 2, fabric, 0, 0, 0);
      for (const sz of [-1, 1]) part(mesh, SEG_LEN + 0.025, 0.025, 0.025, 0x4a7fb0, 0, hy - 0.005, sz * (hz - 0.005));
      this.root.add(mesh);
      this.segs.push({ body, collider, mesh, owner: this, massEff: this.def.mass * this.massScale, colliders: [collider] });
    }
    for (let i = 0; i < SEG - 1; i++) {
      const j = w.createImpulseJoint(
        R.JointData.revolute({ x: SEG_LEN / 2, y: 0, z: 0 }, { x: -SEG_LEN / 2, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }),
        this.segs[i].body,
        this.segs[i + 1].body,
        true,
      );
      // Mola que puxa de volta pra reto, mas cede com o peso: molenga.
      j.configureMotorPosition(0, 90, 7);
      j.setLimits(-0.8, 0.8);
    }
    const mid = this.segs[(SEG - 1) / 2];
    this.body = mid.body;
    this.collider = mid.collider;
    this.colliders = [mid.collider];
    this.extraBodies = this.segs.filter((s) => s !== mid).map((s) => s.body);
    this.mesh = mid.mesh;
  }

  grabTargets() {
    return this.segs;
  }

  setHeld(n) {
    for (const s of this.segs) s.body.setAngularDamping(n ? 0.8 + n * 0.5 : 0.3);
  }

  sync() {
    for (const s of this.segs) copyPose(s.mesh, s.body);
  }

  visualRoots() {
    return this.segs.map((s) => s.mesh);
  }

  reset(x, y, z) {
    this.segs.forEach((s, i) => {
      s.body.setTranslation({ x: x + (i - (SEG - 1) / 2) * SEG_LEN, y: y + 0.15, z }, true);
      s.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      s.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      s.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    });
    this.prevVel = { x: 0, y: 0, z: 0 };
    this.grace = 0.5;
  }

  explode() {
    const t = this.body.translation();
    const v = this.body.linvel();
    this.removeAll();
    // Espuma e molas pra todo lado
    return [
      ...debrisAt(this.R, this.world, this.root, t, v, [0xf7f4ec, 0x9ad4ff, 0xfff3b0], 16),
      ...debrisAt(this.R, this.world, this.root, t, v, [0x9a9a9a], 8, 0.05),
    ];
  }
}

// ── Louça da vó: caixa aberta com pratos e xícaras soltos ──────────
const BOX_IN = { hx: 0.36, hy: 0.18, hz: 0.26 }; // espaço de dentro
class Dishes extends Furniture {
  build(position) {
    const R = this.R;
    const w = this.world;
    const { hx, hy, hz } = BOX_IN;
    const t = 0.015;
    const y0 = position.y + hy + 0.05;
    this.body = this.makeBody({ x: position.x, y: y0, z: position.z });
    const boxMass = 3 * this.massScale;
    const walls = [
      { h: [hx + t * 2, 0.02, hz + t * 2], c: [0, -hy - 0.02, 0] }, // fundo
      { h: [hx + t * 2, hy, t], c: [0, 0, hz + t] },
      { h: [hx + t * 2, hy, t], c: [0, 0, -hz - t] },
      { h: [t, hy, hz], c: [hx + t, 0, 0] },
      { h: [t, hy, hz], c: [-hx - t, 0, 0] },
    ];
    this.colliders = walls.map((p) =>
      w.createCollider(R.ColliderDesc.cuboid(...p.h).setTranslation(...p.c).setMass(boxMass / walls.length).setFriction(0.8).setRestitution(0.05), this.body),
    );
    this.collider = this.colliders[0];

    // Visual da caixa
    const g = new THREE.Group();
    const card = texMat('cardboard', cardboard(), { roughness: 0.95 });
    const plain = mat(0xc99a5f, { roughness: 0.95 });
    walls.forEach((p, i) => part(g, p.h[0] * 2, p.h[1] * 2, p.h[2] * 2, i === 1 || i === 2 ? card : plain, ...p.c));
    // Abas abertas
    for (const sz of [-1, 1]) {
      const flap = part(g, hx * 2, 0.01, 0.2, plain, 0, hy + 0.05, sz * (hz + 0.1));
      flap.rotation.x = sz * 0.9;
    }
    this.mesh = g;
    this.root.add(g);

    // Os itens: 2 pilhas de 3 pratos + 2 xícaras
    this.items = [];
    const plateMat = mat(0xffffff, { flatShading: false, roughness: 0.3 });
    const rimMat = mat(0x3a6fd8, { flatShading: false });
    const addItem = (kind, x, y, z) => {
      const plate = kind === 'prato';
      const body = w.createRigidBody(
        R.RigidBodyDesc.dynamic().setTranslation(position.x + x, y0 + y, position.z + z).setCcdEnabled(true).setLinearDamping(0.05).setAngularDamping(0.2),
      );
      const collider = w.createCollider(
        (plate ? R.ColliderDesc.cylinder(0.016, 0.14) : R.ColliderDesc.cylinder(0.06, 0.055)).setMass(plate ? 0.5 : 0.3).setFriction(0.6).setRestitution(0.1),
        body,
      );
      const mesh = new THREE.Group();
      if (plate) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.032, 22), plateMat);
        m.castShadow = true;
        mesh.add(m);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.008, 6, 22), rimMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 0.017;
        mesh.add(rim);
      } else {
        const color = this.items.length % 2 ? 0xff8c42 : 0x59e08a;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.12, 14), mat(color, { flatShading: false, roughness: 0.35 }));
        m.castShadow = true;
        mesh.add(m);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), mat(color, { flatShading: false }));
        handle.position.set(0.065, 0, 0);
        mesh.add(handle);
      }
      this.root.add(mesh);
      this.items.push({ kind, body, collider, colliders: [collider], mesh, owner: this, small: true, prevVel: { x: 0, y: 0, z: 0 }, alive: true, outT: 0, grace: 1.2, local: { x, y, z } });
    };
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) addItem('prato', sx * 0.17, -hy + 0.02 + i * 0.036, 0);
    addItem('xícara', 0, -hy + 0.07, 0.19);
    addItem('xícara', 0, -hy + 0.07, -0.19);
    this.extraBodies = this.items.map((i) => i.body);
  }

  get aliveItems() {
    return this.items.filter((i) => i.alive);
  }

  grabTargets() {
    return [this, ...this.aliveItems];
  }

  breakItem(item, events, lost = false) {
    if (!item.alive) return;
    item.alive = false;
    item.gone = true;
    const t = item.body.translation();
    this.world.removeRigidBody(item.body);
    this.root.remove(item.mesh);
    events.push({
      type: 'piece',
      pos: v3(t),
      lost,
      kind: item.kind,
      text: lost ? `PERDEU ${item.kind === 'prato' ? 'UM PRATO' : 'UMA XÍCARA'}` : `-1 ${item.kind.toUpperCase()}`,
      amount: 100 / this.items.length,
    });
  }

  // Depois do passo: prato que levou tranco quebra; prato longe da caixa se perde.
  postStep(dt, ctx, events) {
    const c = this.body.translation();
    for (const it of this.items) {
      if (!it.alive) continue;
      const v = it.body.linvel();
      const dv = Math.hypot(v.x - it.prevVel.x, v.y - it.prevVel.y - ctx.gravity * dt, v.z - it.prevVel.z);
      it.prevVel = { x: v.x, y: v.y, z: v.z };
      it.grace = Math.max(0, it.grace - dt);
      const limit = (it.kind === 'prato' ? 5.5 : 6.2) * (ctx.tough || 1);
      if (it.grace <= 0 && dv > limit && ctx.active) {
        this.breakItem(it, events);
        continue;
      }
      const p = it.body.translation();
      const d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z);
      it.outT = d > 2.5 ? it.outT + dt : 0;
      if (it.outT > 1.5 && ctx.active) this.breakItem(it, events, true);
    }
  }

  // Na entrega: o que não estiver dentro da caixa não conta.
  onDeliver() {
    const c = this.body.translation();
    let lost = 0;
    for (const it of this.aliveItems) {
      const p = it.body.translation();
      if (Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) > 0.6) lost++;
    }
    return { lost, amount: (lost * 100) / this.items.length, intact: this.aliveItems.length - lost, total: this.items.length };
  }

  sync() {
    copyPose(this.mesh, this.body);
    for (const it of this.items) if (it.alive) copyPose(it.mesh, it.body);
  }

  visualRoots() {
    return [this.mesh, ...this.aliveItems.map((i) => i.mesh)];
  }

  reset(x, y, z) {
    super.reset(x, y, z);
    const t = this.body.translation();
    for (const it of this.aliveItems) {
      it.body.setTranslation({ x: t.x + it.local.x, y: t.y + it.local.y + 0.02, z: t.z + it.local.z }, true);
      it.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      it.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      it.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      it.prevVel = { x: 0, y: 0, z: 0 };
      it.grace = 0.8;
    }
  }

  explode() {
    const t = this.body.translation();
    const v = this.body.linvel();
    const out = debrisAt(this.R, this.world, this.root, t, v, [0xc99a5f, 0xb4834a], 8);
    for (const it of this.aliveItems) {
      it.alive = false;
      it.gone = true;
      this.world.removeRigidBody(it.body);
      this.root.remove(it.mesh);
    }
    this.world.removeRigidBody(this.body);
    this.root.remove(this.mesh);
    return [...out, ...debrisAt(this.R, this.world, this.root, t, v, [0xffffff, 0x3a6fd8, 0xff8c42], 12, 0.06)];
  }
}

// ── Guarda-roupa: portas em dobradiça que abrem sozinhas e soltam ───
class Wardrobe extends Furniture {
  build(position) {
    const R = this.R;
    const w = this.world;
    const [hx, hy] = this.def.half;
    const hz = 0.27;
    const y0 = position.y + hy + 0.02;
    this.body = this.makeBody({ x: position.x, y: y0, z: position.z });
    const cabMass = (this.def.mass - 8) * this.massScale;
    this.collider = w.createCollider(
      R.ColliderDesc.cuboid(hx, hy, hz).setMass(cabMass).setFriction(0.75).setRestitution(0.05).setCollisionGroups(GROUP_WARDROBE),
      this.body,
    );
    this.colliders = [this.collider];

    // Visual do móvel (oco, com roupas dentro)
    const g = new THREE.Group();
    const W = texMat('wood', wood(), { roughness: 0.7 });
    const inner = mat(0x5a3a22);
    part(g, hx * 2, hy * 2, 0.03, inner, 0, 0, -hz);
    for (const sx of [-1, 1]) part(g, 0.03, hy * 2, hz * 2, W, sx * (hx - 0.015), 0, 0);
    part(g, hx * 2, 0.04, hz * 2, W, 0, hy - 0.02, 0);
    part(g, hx * 2, 0.06, hz * 2, W, 0, -hy + 0.03, 0);
    part(g, hx * 2 + 0.08, 0.07, hz * 2 + 0.1, W, 0, hy + 0.035, 0.02);
    part(g, hx * 2 + 0.03, 0.08, hz * 2 + 0.04, mat(0x6b4226), 0, -hy - 0.02, 0.01);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, hx * 1.9, 8), mat(0xb0b0b0, { metalness: 0.7, roughness: 0.3 }));
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, hy * 0.8, 0);
    g.add(rail);
    const clothes = [0xff5a5f, 0x4aa8ff, 0xffd23f, 0x59e08a, 0xb46cff, 0xffffff];
    clothes.forEach((c, i) => {
      const cl = part(g, 0.1, 0.8, 0.42, c, -hx + 0.14 + i * 0.16, hy * 0.35, 0.02);
      cl.rotation.y = (i % 2 ? 1 : -1) * 0.08;
    });
    this.mesh = g;
    this.root.add(g);

    // Portas
    this.doors = [];
    for (const side of [-1, 1]) {
      const dhx = hx / 2 - 0.005;
      const local = { x: side * (hx / 2), y: 0, z: hz + 0.025 };
      const body = w.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(position.x + local.x, y0, position.z + local.z)
          .setCcdEnabled(true)
          .setAngularDamping(0.4),
      );
      const collider = w.createCollider(
        R.ColliderDesc.cuboid(dhx, hy * 0.95, 0.02).setMass(4 * this.massScale).setFriction(0.6).setCollisionGroups(GROUP_WARDROBE),
        body,
      );
      // Dobradiça na beirada de fora; abre pra frente
      const joint = w.createImpulseJoint(
        R.JointData.revolute({ x: side * hx, y: 0, z: hz + 0.025 }, { x: side * (hx / 2), y: 0, z: 0 }, { x: 0, y: 1, z: 0 }),
        this.body,
        body,
        true,
      );
      if (side < 0) joint.setLimits(-1.9, 0);
      else joint.setLimits(0, 1.9);
      // Ímãzinho que fecha devagar quando está em pé; inclinou, a porta abre
      joint.configureMotor(0, 0, 3, 1.4);
      const mesh = new THREE.Group();
      part(mesh, dhx * 2, hy * 1.9, 0.04, W, 0, 0, 0);
      part(mesh, dhx * 1.6, hy * 1.6, 0.01, mat(0xa8703f), 0, 0, 0.022);
      if (side < 0) part(mesh, dhx * 1.2, hy * 1.2, 0.012, mat(0xcfefff, { metalness: 0.8, roughness: 0.08 }), 0, 0.05, 0.03);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), mat(0xffd23f, { metalness: 0.6, roughness: 0.3 }));
      knob.position.set(-side * (dhx - 0.06), 0, 0.045);
      mesh.add(knob);
      this.root.add(mesh);
      this.doors.push({ body, collider, colliders: [collider], joint, mesh, owner: this, attached: true, local, side });
    }
    this.extraBodies = this.doors.map((d) => d.body);
  }

  grabTargets() {
    return [this, ...this.doors.filter((d) => d.attached)];
  }

  // Pancada forte: uma porta pode soltar e sair voando.
  onHit(amount, events) {
    if (amount < 9) return;
    const left = this.doors.filter((d) => d.attached);
    if (!left.length || Math.random() > 0.55) return;
    const d = left[Math.floor(Math.random() * left.length)];
    d.attached = false;
    d.gone = true; // quem segurava a porta solta
    this.world.removeImpulseJoint(d.joint, true);
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(quat(this.body.rotation()));
    d.body.applyImpulse({ x: fwd.x * 12 + d.side * 6, y: 10, z: fwd.z * 12 }, true);
    events.push({ type: 'door', pos: v3(d.body.translation()) });
  }

  sync() {
    copyPose(this.mesh, this.body);
    for (const d of this.doors) copyPose(d.mesh, d.body);
  }

  visualRoots() {
    return [this.mesh, ...this.doors.map((d) => d.mesh)];
  }

  reset(x, y, z) {
    super.reset(x, y, z);
    const t = this.body.translation();
    for (const d of this.doors) {
      if (!d.attached) continue;
      d.body.setTranslation({ x: t.x + d.local.x, y: t.y, z: t.z + d.local.z }, true);
      d.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      d.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      d.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    }
  }

  explode() {
    const t = this.body.translation();
    const v = this.body.linvel();
    this.world.removeRigidBody(this.body);
    this.root.remove(this.mesh);
    // As portas que ainda estavam presas ficam soltas no chão, como pedaço
    for (const d of this.doors) d.attached = false;
    return [
      ...debrisAt(this.R, this.world, this.root, t, v, [0xc68b59, 0x8e5a2e, 0xff5a5f, 0x4aa8ff, 0xffd23f], 16),
      ...this.doors.map((d) => ({ body: d.body, mesh: d.mesh })),
    ];
  }
}

// ── Gato na caixa de transporte: foge, e tem que pegar de volta ────
const CAT_R = 0.17;
class CatCarrier extends Furniture {
  build(position) {
    super.build(position);
    this.cat = { state: 'inside', timer: 14 + Math.random() * 10, body: null, collider: null, mood: 0, dir: new THREE.Vector3(1, 0, 0), sit: 0, zoom: 0, meow: 0, phase: 0, catches: 0, escapes: 0 };
    this.collider.setMass(7 * this.massScale);
  }

  buildMesh() {
    const g = new THREE.Group();
    const [hx, hy, hz] = this.def.half;
    const shell = mat(0xff8fab, { flatShading: false, roughness: 0.5 });
    const shellTop = mat(0xffc2d1, { flatShading: false, roughness: 0.5 });
    part(g, hx * 2, hy, hz * 2, shell, 0, -hy / 2, 0);
    part(g, hx * 2, hy, hz * 2, shellTop, 0, hy / 2, 0);
    part(g, hx * 2 + 0.02, 0.03, hz * 2 + 0.02, mat(0xe86a8c), 0, 0, 0);
    for (let i = 0; i < 4; i++) part(g, 0.08, 0.02, 0.01, mat(0x8a4a5e), -0.18 + i * 0.12, hy * 0.55, -hz - 0.002);
    // Alça
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 14, Math.PI), mat(0xe86a8c, { flatShading: false }));
    handle.position.set(0, hy, 0);
    g.add(handle);
    // Porta de grade na frente (dobradiça na esquerda)
    const door = new THREE.Group();
    door.position.set(-0.15, 0, hz + 0.01);
    const metal = mat(0x9aa0a6, { metalness: 0.6, roughness: 0.35 });
    const frame = [
      [0.3, 0.02, 0.15, 0.15],
      [0.3, 0.02, 0.15, -0.15],
      [0.02, 0.3, 0, 0],
      [0.02, 0.3, 0.3, 0],
    ];
    for (const [w, h, x, y] of frame) part(door, w, h, 0.02, metal, x, y, 0);
    for (let i = 1; i < 6; i++) part(door, 0.012, 0.3, 0.012, metal, i * 0.05, 0, 0);
    g.add(door);
    // Cara do gato atrás da grade
    const face = new THREE.Group();
    const fur = mat(0xf4a340, { flatShading: false });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), fur);
    face.add(head);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 6), fur);
      ear.position.set(sx * 0.06, 0.1, 0);
      face.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mat(0xcff26b, { emissive: 0x334400 }));
      eye.position.set(sx * 0.04, 0.02, 0.095);
      face.add(eye);
      const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.035, 0.01), mat(0x111111));
      pupil.position.set(sx * 0.04, 0.02, 0.118);
      face.add(pupil);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 4), mat(0xff7799));
    nose.position.set(0, -0.02, 0.11);
    face.add(nose);
    face.position.set(0, 0, hz - 0.12);
    g.add(face);
    g.userData.door = door;
    g.userData.face = face;

    // O gato inteiro (quando foge)
    const cat = new THREE.Group();
    const bodyMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 6, 12), fur);
    bodyMesh.rotation.x = Math.PI / 2;
    bodyMesh.position.y = 0.02;
    bodyMesh.castShadow = true;
    cat.add(bodyMesh);
    for (let i = 0; i < 3; i++) {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.012, 6, 16, Math.PI), mat(0xc76f1c, { flatShading: false }));
      stripe.position.set(0, 0.02, -0.1 + i * 0.09);
      cat.add(stripe);
    }
    const head2 = face.clone();
    head2.position.set(0, 0.12, 0.2);
    cat.add(head2);
    const legs = [];
    for (const [lx, lz] of [[0.07, 0.11], [-0.07, 0.11], [0.07, -0.11], [-0.07, -0.11]]) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, -0.04, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.025, 0.12, 6), fur);
      leg.position.y = -0.06;
      pivot.add(leg);
      cat.add(pivot);
      legs.push(pivot);
    }
    const tail = [];
    let parent = cat;
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Group();
      seg.position.set(0, i === 0 ? 0.06 : 0.07, i === 0 ? -0.2 : 0);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.08, 6), i === 3 ? mat(0xc76f1c) : fur);
      m.position.y = 0.035;
      seg.add(m);
      parent.add(seg);
      tail.push(seg);
      parent = seg;
    }
    cat.userData = { legs, tail };
    this.catMesh = cat;
    return g;
  }

  grabTargets() {
    return this.cat.state === 'out' ? [this, this.catTarget] : [this];
  }

  holders(players) {
    return players.filter((p) => p.grab && p.grab.target.isCat);
  }

  escape(events) {
    const c = this.cat;
    if (c.state !== 'inside') return;
    const t = this.body.translation();
    const q = quat(this.body.rotation());
    const front = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    front.y = 0;
    if (front.lengthSq() < 0.01) front.set(0, 0, 1);
    front.normalize();
    const p = v3(t).addScaledVector(front, 0.55);
    p.y = Math.max(p.y, t.y) + 0.1;
    c.body = this.world.createRigidBody(
      this.R.RigidBodyDesc.dynamic()
        .setTranslation(p.x, p.y, p.z)
        .setLinvel(front.x * 3, 3.5, front.z * 3)
        .setLinearDamping(0.2)
        .setCcdEnabled(true)
        .setCanSleep(false),
    );
    c.body.setEnabledRotations(false, false, false, true);
    c.collider = this.world.createCollider(
      this.R.ColliderDesc.ball(CAT_R).setMass(4).setFriction(0.05).setFrictionCombineRule(this.R.CoefficientCombineRule.Min).setRestitution(0.1),
      c.body,
    );
    c.state = 'out';
    c.escapes++;
    c.dir.copy(front);
    c.sit = 0;
    c.zoom = 0.8;
    c.meow = 0.4;
    this.catTarget = { body: c.body, collider: c.collider, colliders: [c.collider], owner: this, isCat: true, small: true, massEff: 4 };
    this.extraBodies = [c.body];
    this.collider.setMass(3 * this.massScale);
    this.root.add(this.catMesh);
    this.mesh.userData.face.visible = false;
    events.push({ type: 'cat-out', pos: p.clone() });
  }

  catchCat(events, players, auto = false) {
    const c = this.cat;
    if (c.state !== 'out') return;
    for (const p of players) p.dropIf((t) => t.isCat);
    this.catTarget.gone = true;
    const pos = v3(c.body.translation());
    this.world.removeRigidBody(c.body);
    c.body = null;
    c.collider = null;
    c.state = 'inside';
    c.timer = 22 + Math.random() * 18;
    if (!auto) c.catches++;
    this.extraBodies = [];
    this.collider.setMass(7 * this.massScale);
    this.root.remove(this.catMesh);
    this.mesh.userData.face.visible = true;
    events.push({ type: auto ? 'cat-back' : 'cat-in', pos });
  }

  onHit(amount, events) {
    if (amount > 3) this.escape(events);
  }

  ready() {
    return this.cat.state === 'inside';
  }

  // IA do gato: foge de quem chega perto, passeia, senta, dá umas corridinhas,
  // e não pula do morro (olha o chão antes de ir).
  preStep(dt, ctx, events) {
    const c = this.cat;
    if (c.state === 'inside') {
      if (ctx.active) {
        c.timer -= dt;
        if (c.timer <= 0) this.escape(events);
      }
      return;
    }
    this.catAI(dt, ctx, events);
  }

  catAI(dt, ctx, events) {
    const c = this.cat;
    const R = this.R;
    const body = c.body;
    const t = body.translation();
    const v = body.linvel();
    const held = this.holders(ctx.players).length > 0;
    c.meow -= dt;
    if (c.meow <= 0) {
      c.meow = held ? 0.9 + Math.random() : 3 + Math.random() * 4;
      events.push({ type: 'meow', pos: v3(t), held });
    }
    if (!this.carrierGone) {
      // Voltou pra caixa: segurando o gato perto dela
      const ct = this.body.translation();
      const dCarrier = Math.hypot(t.x - ct.x, t.y - ct.y, t.z - ct.z);
      if (held && dCarrier < 0.95) {
        this.catchCat(events, ctx.players);
        return;
      }
      // Caiu longe demais: gato sempre volta (com cara de quem não fez nada)
      if (t.y < ct.y - 7 || t.y < -1) {
        this.catchCat(events, ctx.players, true);
        return;
      }
    }
    if (held) {
      // Esperneia
      if (Math.random() < dt * 4) body.applyImpulse({ x: (Math.random() - 0.5) * 6, y: Math.random() * 3, z: (Math.random() - 0.5) * 6 }, true);
      return;
    }
    const filter = R.QueryFilterFlags.EXCLUDE_SENSORS;
    const ground = (x, z, y0, len) => this.world.castRay(new R.Ray({ x, y: y0, z }, { x: 0, y: -1, z: 0 }), len, true, filter, undefined, c.collider, body);
    const grounded = !!ground(t.x, t.z, t.y, CAT_R + 0.12);
    // Jogador mais perto
    let near = null;
    let nd = Infinity;
    for (const p of ctx.players) {
      const pt = p.body.translation();
      const d = Math.hypot(pt.x - t.x, pt.z - t.z);
      if (d < nd && Math.abs(pt.y - t.y) < 2.5) {
        nd = d;
        near = pt;
      }
    }
    c.zoom = Math.max(0, c.zoom - dt);
    let speed;
    if (near && nd < 3.4) {
      c.dir.set(t.x - near.x, 0, t.z - near.z).normalize();
      c.dir.applyAxisAngle(UP, Math.sin(ctx.time * 3 + c.phase) * 0.5);
      speed = 3.6;
      c.sit = 0;
      if (Math.random() < dt * 0.15) c.zoom = 0.9;
    } else {
      c.mood -= dt;
      if (c.mood <= 0) {
        c.mood = 1.2 + Math.random() * 2.5;
        c.sit = Math.random() < 0.35 ? c.mood : 0;
        c.dir.applyAxisAngle(UP, (Math.random() - 0.5) * 3);
      }
      speed = c.sit > 0 ? 0 : 1.6;
    }
    if (c.zoom > 0) speed = 6.5;
    // Olha o chão no caminho: se for abismo ou parede, tenta outro rumo
    let chosen = null;
    if (speed > 0) {
      for (const a of [0, 0.7, -0.7, 1.5, -1.5, 2.4, -2.4, Math.PI]) {
        const d = c.dir.clone().applyAxisAngle(UP, a);
        if (!ground(t.x + d.x * 0.75, t.z + d.z * 0.75, t.y + 0.3, 1.5)) continue;
        const wall = this.world.castRay(new R.Ray({ x: t.x, y: t.y, z: t.z }, { x: d.x, y: 0, z: d.z }), 0.45, true, filter, undefined, c.collider, body);
        if (wall) {
          const wb = wall.collider.parent();
          if (!wb || !wb.isDynamic()) {
            // Mureta baixinha: pula
            if (grounded && Math.random() < dt * 3) body.setLinvel({ x: v.x, y: 5.2, z: v.z }, true);
            continue;
          }
        }
        chosen = d;
        break;
      }
      if (chosen) c.dir.copy(chosen);
    }
    const target = chosen ? chosen.multiplyScalar(speed) : new THREE.Vector3();
    const m = 4;
    const fx = m * 12 * (target.x - v.x);
    const fz = m * 12 * (target.z - v.z);
    const fmax = m * (grounded ? 40 : 8);
    const fm = Math.hypot(fx, fz);
    const k = fm > fmax ? fmax / fm : 1;
    body.applyImpulse({ x: fx * k * dt, y: 0, z: fz * k * dt }, true);
  }

  sync(time) {
    copyPose(this.mesh, this.body);
    const c = this.cat;
    const door = this.mesh.userData.door;
    door.rotation.y = THREE.MathUtils.lerp(door.rotation.y, c.state === 'out' ? -1.9 : 0, 0.2);
    const face = this.mesh.userData.face;
    face.rotation.y = Math.sin(time * 0.7) * 0.4;
    this.syncCat(time);
  }

  syncCat(time) {
    const c = this.cat;
    if (c.state === 'out' && c.body) {
      const t = c.body.translation();
      const v = c.body.linvel();
      const sp = Math.hypot(v.x, v.z);
      this.catMesh.position.set(t.x, t.y - 0.02, t.z);
      if (sp > 0.3) this.catMesh.rotation.y = Math.atan2(v.x, v.z);
      c.phase += sp * 0.15;
      const { legs, tail } = this.catMesh.userData;
      legs.forEach((l, i) => (l.rotation.x = Math.sin(c.phase + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * Math.min(1, sp / 2) * 0.9));
      tail.forEach((s, i) => {
        s.rotation.x = -0.35 - (sp > 2 ? 0.25 : 0);
        s.rotation.z = Math.sin(time * 5 + i) * 0.25;
      });
    }
  }

  visualRoots() {
    return this.cat.state === 'out' ? [this.mesh, this.catMesh] : [this.mesh];
  }

  // A caixa quebra; o gato pula fora (ele tá bem!) e sai andando como se nada fosse.
  explode() {
    const t = this.body.translation();
    const v = this.body.linvel();
    if (this.cat.state === 'inside') this.escape([]);
    const out = debrisAt(this.R, this.world, this.root, t, v, [0xff8fab, 0xffc2d1, 0x9aa0a6], 12);
    this.world.removeRigidBody(this.body);
    this.root.remove(this.mesh);
    this.carrierGone = true;
    out.push({ body: this.cat.body, mesh: this.catMesh, step: (dt, ctx) => this.catAI(dt, ctx, []), sync: (time) => this.syncCat(time) });
    return out;
  }
}

const CLASSES = { tv: TV, colchao: Mattress, louca: Dishes, guarda: Wardrobe, gato: CatCarrier };

export function createFurniture(R, world, root, id, position, opts) {
  const C = CLASSES[id] || Furniture;
  return new C(R, world, root, id, position, opts);
}

// Cópia fantasma (transparente) do visual, pro fantasma do recorde.
export function ghostMesh(furniture) {
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.3, depthWrite: false });
  let g;
  if (furniture.id === 'colchao') {
    // O visual principal do colchão é só um gomo; o fantasma é o colchão inteiro reto
    const [hx, hy, hz] = furniture.def.half;
    g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2)));
  } else {
    g = furniture.mesh.clone(true);
  }
  g.traverse((o) => {
    if (o.isMesh) {
      o.material = ghostMat;
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });
  return g;
}
