// Personagem: cápsula em pé pra andar (estável e controlável) que vira um boneco
// de pano de verdade (ragdoll com braços e pernas) quando leva pancada ou cai de alto.
// Segurar coisas é uma "mão de mola": puxa o ponto agarrado até a mão com força
// limitada, como um braço de verdade. Coisa pesada demais não sobe; esticou demais, escorrega.
import * as THREE from 'three';
import { mat } from './level.js';
import { sfx } from './audio.js';
import { patternTexture } from './textures.js';

const HALF_H = 0.35;
const RADIUS = 0.38;
const MASS = 70;
const HAND_LOCAL = new THREE.Vector3(0, 0.2, 0.62);
const REACH = 1.0;
// Mão de mola (rigidez e amortecimento máximos; coisa leve usa menos, senão voa)
const GRIP_K = 2200;
const GRIP_C = 300;
const ACCEL = 14; // quão rápido chega na velocidade alvo (1/s)
const COYOTE = 0.13;
const JUMP_BUFFER = 0.14;
// Ragdoll
const RAGDOLL_GROUP = (0x0002 << 16) | 0xfffd; // partes de ragdoll não colidem entre si

// Números do corpo. Ferramentas da lojinha e regras do desafio mexem aqui.
export const DEFAULT_TUNE = {
  gripMax: 1050, // N: ergue uns 65 kg com a gravidade do jogo
  slipDist: 1.35, // esticou mais que isso, a mão escorrega
  speed: 5.2,
  speedHold: 3.9,
  jumpV: 6.4,
  groundForce: 32, // aceleração máxima no chão (m/s²); na chuva cai muito
  airForce: 7,
  knockImpact: 10, // tranco (m/s) que derruba
  fallKnockV: 12.5, // caindo mais rápido que isso vira boneco
  recover: 1.5, // segundos mínimos no chão antes de levantar
};

const tmpQ = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
const v3 = (p) => new THREE.Vector3(p.x, p.y, p.z);
const quat = (q) => new THREE.Quaternion(q.x, q.y, q.z, q.w);
const smooth = (c, o = {}) => mat(c, { flatShading: false, roughness: 0.6, ...o });

// ── Chapéus ─────────────────────────────────────────────────────────
// Cada um monta o chapéu num grupo posicionado no topo da cabeça.
function buildHat(kind, color) {
  const g = new THREE.Group();
  const top = HALF_H + 0.1;
  const add = (geo, m, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    g.add(mesh);
    return mesh;
  };
  if (kind === 'palha') {
    add(new THREE.CylinderGeometry(0.62, 0.66, 0.03, 24), smooth(0xe8c873), 0, top + 0.12, 0);
    add(new THREE.CylinderGeometry(0.27, 0.31, 0.24, 20), smooth(0xe8c873), 0, top + 0.25, 0);
    add(new THREE.CylinderGeometry(0.315, 0.315, 0.06, 20), smooth(0xd6323a), 0, top + 0.17, 0);
  } else if (kind === 'capacete') {
    add(new THREE.SphereGeometry(RADIUS * 1.08, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), smooth(0xffc400, { roughness: 0.35 }), 0, top - 0.02, 0);
    add(new THREE.CylinderGeometry(0.47, 0.47, 0.03, 24), smooth(0xffc400, { roughness: 0.35 }), 0, top + 0.02, 0.04);
    add(new THREE.BoxGeometry(0.06, 0.06, 0.42), smooth(0xffd84d, { roughness: 0.35 }), 0, top + 0.4, 0);
    add(new THREE.CylinderGeometry(0.06, 0.07, 0.07, 12), mat(0xfff6c8, { emissive: 0xfff0a0, emissiveIntensity: 0.8 }), 0, top + 0.25, 0.36).rotation.x = Math.PI / 2;
  } else if (kind === 'gorro') {
    const dome = add(new THREE.SphereGeometry(RADIUS * 1.05, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), smooth(color), 0, top - 0.04, 0);
    dome.scale.y = 1.3;
    add(new THREE.CylinderGeometry(RADIUS * 1.07, RADIUS * 1.07, 0.1, 18), smooth(0xffffff), 0, top - 0.02, 0);
    add(new THREE.SphereGeometry(0.11, 10, 8), smooth(0xffffff), 0, top + 0.5, 0);
  } else if (kind === 'cowboy') {
    const brim = add(new THREE.CylinderGeometry(0.6, 0.6, 0.03, 24), smooth(0x8b5a2b), 0, top + 0.12, 0);
    brim.scale.set(1, 1, 0.85);
    add(new THREE.CylinderGeometry(0.24, 0.3, 0.3, 16), smooth(0x8b5a2b), 0, top + 0.28, 0);
    add(new THREE.CylinderGeometry(0.305, 0.305, 0.05, 16), smooth(0x2b2140), 0, top + 0.17, 0);
    for (const sx of [-1, 1]) {
      const side = add(new THREE.BoxGeometry(0.22, 0.03, 0.6), smooth(0x8b5a2b), sx * 0.5, top + 0.18, 0);
      side.rotation.z = sx * 0.55;
    }
  } else if (kind === 'chef') {
    add(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 18), smooth(0xffffff), 0, top + 0.2, 0);
    const puff = add(new THREE.SphereGeometry(0.38, 16, 10), smooth(0xffffff), 0, top + 0.45, 0);
    puff.scale.y = 0.75;
  } else if (kind === 'coroa') {
    const gold = mat(0xffcc33, { flatShading: false, roughness: 0.25, metalness: 0.6, emissive: 0x553300, emissiveIntensity: 0.4 });
    add(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 18, 1, true), gold, 0, top + 0.18, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      add(new THREE.ConeGeometry(0.07, 0.18, 6), gold, Math.cos(a) * 0.27, top + 0.33, Math.sin(a) * 0.27);
      add(new THREE.SphereGeometry(0.035, 8, 6), mat([0xff3355, 0x33aaff, 0x55ff88][i % 3], { emissive: 0x331111 }), Math.cos(a) * 0.3, top + 0.18, Math.sin(a) * 0.3);
    }
  } else if (kind === 'unicornio') {
    add(new THREE.TorusGeometry(0.33, 0.035, 8, 24), smooth(0xffffff), 0, top + 0.02, 0).rotation.x = Math.PI / 2;
    const horn = add(new THREE.ConeGeometry(0.09, 0.45, 12), mat(0xffd6f5, { flatShading: false, emissive: 0x442244, roughness: 0.3 }), 0, top + 0.35, 0.18);
    horn.rotation.x = 0.35;
    for (const sx of [-1, 1]) {
      const ear = add(new THREE.ConeGeometry(0.07, 0.16, 8), smooth(0xffffff), sx * 0.24, top + 0.16, 0.02);
      ear.rotation.z = -sx * 0.4;
    }
  } else {
    // Boné da firma
    add(new THREE.SphereGeometry(RADIUS * 1.03, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), smooth(color), 0, top, 0);
    const brim = add(new THREE.BoxGeometry(0.5, 0.04, 0.32), smooth(color), 0, top + 0.02, 0.38);
    brim.rotation.x = 0.12;
  }
  return g;
}

export class Player {
  // look: { color, pattern, hat, hatColor }; tune: números do corpo (DEFAULT_TUNE + ajustes)
  constructor(R, world, root, { index, name, look, position, tune = {} }) {
    this.R = R;
    this.world = world;
    this.root = root;
    this.index = index;
    this.name = name;
    this.look = { color: 0xff8c42, pattern: null, hat: 'bone', hatColor: 0x4aa8ff, ...look };
    this.tune = { ...DEFAULT_TUNE, ...tune };
    this.capsule = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(position.x, position.y + HALF_H + RADIUS + 0.05, position.z)
        .setLinearDamping(0.1)
        .setAngularDamping(4)
        .setCcdEnabled(true)
        .setCanSleep(false),
    );
    // Atrito quase zero: quem freia e acelera é o controle, não o chão.
    this.capsuleCollider = world.createCollider(
      R.ColliderDesc.capsule(HALF_H, RADIUS).setMass(MASS).setFriction(0.05).setFrictionCombineRule(R.CoefficientCombineRule.Min),
      this.capsule,
    );
    this.capsule.setEnabledRotations(false, true, false, true);
    this.yaw = 0;
    this.setYaw(0);

    this.grab = null; // { target, localPoint }
    this.ragdoll = null;
    this.knocked = 0;
    this.grounded = false;
    this.wasGrounded = true;
    this.airTime = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.prevVel = { x: 0, y: 0, z: 0 };
    this.walkPhase = 0;
    this.squash = 1;
    this.squashVel = 0;
    this.pupil = new THREE.Vector2();
    this.pupilVel = new THREE.Vector2();
    this.blink = 2 + Math.random() * 3;
    this.grabCooldown = 0;
    this.lookAt = null;
    this.strain = 0; // quanto está fazendo força (0..1), pro rosto
    this.pitch = index === 0 ? 1 : index === 1 ? 1.35 : 1.7;

    this.buildMesh();
  }

  // Corpo físico ativo (cápsula ou o tronco do ragdoll) e seu colisor.
  get body() {
    return this.ragdoll ? this.ragdoll.core : this.capsule;
  }
  get collider() {
    return this.ragdoll ? this.ragdoll.coreCollider : this.capsuleCollider;
  }

  buildMesh() {
    const root = this.root;
    const { color, pattern, hat, hatColor } = this.look;
    const g = new THREE.Group();
    const rig = new THREE.Group();
    g.add(rig);
    const shirt = pattern
      ? new THREE.MeshStandardMaterial({ map: patternTexture(pattern, color), roughness: 0.65 })
      : smooth(color);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(RADIUS, HALF_H * 2, 8, 16), shirt);
    body.castShadow = true;
    rig.add(body);
    // Calça (metade de baixo)
    const pants = new THREE.Mesh(new THREE.CylinderGeometry(RADIUS + 0.008, RADIUS + 0.008, 0.32, 16, 1, true), smooth(0x2b3a67));
    pants.position.y = -0.2;
    rig.add(pants);
    const pantsBottom = new THREE.Mesh(new THREE.SphereGeometry(RADIUS + 0.008, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), smooth(0x2b3a67));
    pantsBottom.position.y = -0.36;
    rig.add(pantsBottom);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(RADIUS + 0.01, 0.025, 6, 20), smooth(0x5a3a1a));
    belt.rotation.x = Math.PI / 2;
    belt.position.y = -0.04;
    rig.add(belt);
    // Crachá da firma
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.02), smooth(0xffffff));
    badge.position.set(0.13, 0.08, 0.37);
    badge.rotation.y = 0.35;
    rig.add(badge);
    const badgeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.022), smooth(0xff5a5f));
    badgeStripe.position.set(0.13, 0.11, 0.371);
    badgeStripe.rotation.y = 0.35;
    rig.add(badgeStripe);

    // Rosto: olhos esbugalhados, pálpebra, sobrancelha, boca
    this.eyes = [];
    this.pupils = [];
    this.brows = [];
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), smooth(0xffffff, { roughness: 0.2 }));
      eye.position.set(sx * 0.14, 0.38, 0.29);
      rig.add(eye);
      this.eyes.push(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), smooth(0x111111, { roughness: 0.1 }));
      pupil.position.set(0, 0, 0.105);
      eye.add(pupil);
      this.pupils.push(pupil);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.03), smooth(0x3b2a1a));
      brow.position.set(sx * 0.14, 0.55, 0.33);
      rig.add(brow);
      this.brows.push({ mesh: brow, sx });
    }
    this.mouth = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6), smooth(0x5a1a1a));
    this.mouth.position.set(0, 0.2, 0.36);
    this.mouth.scale.set(1.2, 0.35, 0.5);
    rig.add(this.mouth);
    rig.add(buildHat(hat, hatColor));

    // Pernas com sapato
    this.legs = [];
    for (const sx of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx * 0.17, -HALF_H - 0.12, 0);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.18, 4, 8), smooth(0x2b3a67));
      leg.position.y = -0.16;
      leg.castShadow = true;
      pivot.add(leg);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.3), smooth(0x222222));
      shoe.position.set(0, -0.3, 0.05);
      shoe.castShadow = true;
      pivot.add(shoe);
      rig.add(pivot);
      this.legs.push(pivot);
    }

    // Braços: cilindro do ombro até a mão (em coordenadas de mundo)
    this.arms = [];
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 8), pattern ? shirt : smooth(color));
      arm.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), smooth(0xffd2a6));
      hand.castShadow = true;
      root.add(arm);
      root.add(hand);
      this.arms.push({ sx, arm, hand, cur: new THREE.Vector3() });
    }

    // Pernas soltas do ragdoll (só aparecem quando ele está mole)
    this.ragLegs = [];
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Group();
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 4, 8), smooth(0x2b3a67));
      leg.castShadow = true;
      m.add(leg);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.3), smooth(0x222222));
      shoe.position.set(0, -0.22, 0.05);
      m.add(shoe);
      m.visible = false;
      root.add(m);
      this.ragLegs.push(m);
    }

    // Estrelinhas de tontura
    this.stars = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mat(0xffd23f, { emissive: 0x886600 }));
      s.position.set(Math.cos((i / 3) * Math.PI * 2) * 0.4, 0, Math.sin((i / 3) * Math.PI * 2) * 0.4);
      this.stars.add(s);
    }
    this.stars.position.y = HALF_H + 0.6;
    this.stars.visible = false;
    rig.add(this.stars);

    this.group = g;
    this.rig = rig;
    root.add(g);
  }

  // Lanterna na testa (modo noite).
  addLantern() {
    const spot = new THREE.SpotLight(0xfff0c8, 60, 22, 0.62, 0.55, 1.4);
    spot.position.set(0, 0.55, 0.25);
    spot.target.position.set(0, -1.2, 5);
    this.rig.add(spot, spot.target);
    const glow = new THREE.PointLight(0xffc98a, 4, 4, 1.5);
    glow.position.set(0, 0.6, 0.6);
    this.rig.add(glow);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.08, 12), mat(0xffffff, { emissive: 0xfff3c0, emissiveIntensity: 2 }));
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 0.52, 0.36);
    this.rig.add(lamp);
  }

  // Peças visuais soltas no mundo (pro replay gravar).
  visualRoots() {
    const out = [this.group];
    for (const a of this.arms) out.push(a.arm, a.hand);
    out.push(...this.ragLegs);
    return out;
  }

  // Tira o boneco do mundo (a lojinha troca a roupa criando um novo).
  dispose() {
    if (this.ragdoll) {
      for (const l of this.ragdoll.limbs) this.world.removeRigidBody(l.b);
      this.world.removeRigidBody(this.ragdoll.core);
      this.ragdoll = null;
    }
    this.world.removeRigidBody(this.capsule);
    for (const r of this.visualRoots()) this.root.remove(r);
  }

  setYaw(yaw) {
    tmpQ.setFromAxisAngle(UP, yaw);
    this.capsule.setRotation({ x: tmpQ.x, y: tmpQ.y, z: tmpQ.z, w: tmpQ.w }, true);
  }

  handWorld(out = new THREE.Vector3()) {
    const b = this.body;
    return out.copy(HAND_LOCAL).applyQuaternion(quat(b.rotation())).add(v3(b.translation()));
  }

  grabWorld(out = new THREE.Vector3()) {
    const b = this.grab.target.body;
    return out.copy(this.grab.localPoint).applyQuaternion(quat(b.rotation())).add(v3(b.translation()));
  }

  // Candidatos: { body, colliders|collider, owner?, player?, massEff? }
  tryGrab(candidates, onGrab) {
    if (this.grab) {
      this.release();
      sfx.release();
      return;
    }
    if (this.ragdoll || this.grabCooldown > 0) return;
    const hand = this.handWorld();
    const center = v3(this.body.translation());
    let best = null;
    let bestD = Infinity;
    for (const c of candidates) {
      if (c.body === this.body || (c.player && c.player === this)) continue;
      for (const col of c.colliders || [c.collider]) {
        const proj = col.projectPoint(hand, true);
        if (!proj) continue;
        const p = v3(proj.point);
        const d = p.distanceTo(hand);
        const dc = p.distanceTo(center);
        // Coisa pequena (prato, gato) conta um pouquinho mais perto, pra preferir o móvel
        const score = d + (c.small ? 0.15 : 0);
        if ((d < REACH || dc < REACH + 0.3) && score < bestD) {
          bestD = score;
          best = { c, p };
        }
      }
    }
    if (!best) return;
    const tb = best.c.body;
    const local = best.p.clone().sub(v3(tb.translation())).applyQuaternion(quat(tb.rotation()).invert());
    this.grab = { target: best.c, localPoint: local };
    sfx.hup(this.pitch);
    if (onGrab) onGrab(best.c);
  }

  release() {
    this.grab = null;
    this.grabCooldown = 0.2;
  }

  // Solta se estiver segurando algo que satisfaz `pred(target)`.
  dropIf(pred) {
    if (this.grab && pred(this.grab.target)) this.grab = null;
  }

  // Força da mão de mola (chamado antes do passo da física).
  holdStep(dt, events) {
    if (!this.grab) {
      this.strain = Math.max(0, this.strain - dt * 3);
      return;
    }
    const t = this.grab.target;
    // Alvo é um jogador que trocou de corpo (virou ragdoll ou levantou), ou corpo que sumiu: solta.
    if ((t.player && t.player.body !== t.body) || t.gone || !t.body.isValid?.()) {
      this.grab = null;
      return;
    }
    const hand = this.handWorld();
    const grip = this.grabWorld();
    const delta = hand.clone().sub(grip);
    const dist = delta.length();
    if (dist > this.tune.slipDist) {
      this.grab = null;
      this.grabCooldown = 0.4;
      events.push({ type: 'slip', player: this, target: t });
      return;
    }
    // Coisa leve ganha mola mais mole (senão um prato sai voando a 2000 m/s²)
    const m = t.massEff || t.body.mass() || 1;
    const k = Math.min(GRIP_K, m * 150);
    const c = Math.min(GRIP_C, 2 * Math.sqrt(k * m));
    const fmax = Math.min(this.tune.gripMax, m * 60);
    const vHand = v3(this.body.linvel());
    const vGrip = v3(t.body.velocityAtPoint(grip));
    const force = delta.multiplyScalar(k).add(vHand.sub(vGrip).multiplyScalar(c));
    const mag = force.length();
    if (mag > fmax) force.multiplyScalar(fmax / mag);
    this.strain = THREE.MathUtils.lerp(this.strain, Math.min(1, mag / this.tune.gripMax), 0.2);
    const imp = force.multiplyScalar(dt);
    t.body.applyImpulseAtPoint({ x: imp.x, y: imp.y, z: imp.z }, { x: grip.x, y: grip.y, z: grip.z }, true);
    this.body.applyImpulse({ x: -imp.x, y: -imp.y, z: -imp.z }, true);
  }

  // ── Ragdoll ───────────────────────────────────────────────────────
  knock(events, impulse = null) {
    if (this.ragdoll) return;
    const R = this.R;
    const world = this.world;
    this.release();
    const t = this.capsule.translation();
    const q = quat(this.capsule.rotation());
    const v = this.capsule.linvel();
    const at = (local) => v3(local).applyQuaternion(q).add(v3(t));
    const groups = RAGDOLL_GROUP;
    const make = (pos, rot, colliderDesc) => {
      const b = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(pos.x, pos.y, pos.z)
          .setRotation({ x: rot.x, y: rot.y, z: rot.z, w: rot.w })
          .setLinvel(v.x, v.y, v.z)
          .setLinearDamping(0.1)
          .setAngularDamping(0.8)
          .setCcdEnabled(true),
      );
      const c = world.createCollider(colliderDesc.setCollisionGroups(groups).setFriction(0.8).setRestitution(0.15), b);
      return { b, c };
    };
    const core = make(at({ x: 0, y: 0, z: 0 }), q, R.ColliderDesc.capsule(HALF_H, RADIUS).setMass(48));
    const limbs = [];
    const joint = (a, b, anchorA, anchorB) => world.createImpulseJoint(R.JointData.spherical(anchorA, anchorB), a, b, true);
    for (const sx of [-1, 1]) {
      const leg = make(at({ x: sx * 0.17, y: -0.62, z: 0 }), q, R.ColliderDesc.capsule(0.12, 0.1).setMass(7));
      joint(core.b, leg.b, { x: sx * 0.17, y: -0.42, z: 0 }, { x: 0, y: 0.2, z: 0 });
      limbs.push({ kind: 'leg', sx, ...leg });
    }
    for (const sx of [-1, 1]) {
      const arm = make(at({ x: sx * 0.44, y: -0.15, z: 0 }), q, R.ColliderDesc.capsule(0.18, 0.075).setMass(4));
      joint(core.b, arm.b, { x: sx * 0.42, y: 0.08, z: 0 }, { x: 0, y: 0.23, z: 0 });
      limbs.push({ kind: 'arm', sx, ...arm });
    }
    // Giro e tranco pra parecer pancada
    core.b.applyTorqueImpulse({ x: (Math.random() - 0.5) * 30, y: (Math.random() - 0.5) * 10, z: (Math.random() - 0.5) * 30 }, true);
    if (impulse) core.b.applyImpulse(impulse, true);
    for (const l of limbs) l.b.applyImpulse({ x: (Math.random() - 0.5) * 6, y: 2 + Math.random() * 3, z: (Math.random() - 0.5) * 6 }, true);

    this.capsule.setEnabled(false);
    this.ragdoll = { core: core.b, coreCollider: core.c, limbs, time: 0 };
    this.knocked = 1;
    this.legs.forEach((l) => (l.visible = false));
    this.ragLegs.forEach((l) => (l.visible = true));
    sfx.ouch(this.pitch);
    events.push({ type: 'knock', player: this });
  }

  recover() {
    const rd = this.ragdoll;
    const t = rd.core.translation();
    const v = rd.core.linvel();
    // Levanta de frente pra onde o tronco apontava
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(quat(rd.core.rotation()));
    if (Math.hypot(fwd.x, fwd.z) > 0.2) this.yaw = Math.atan2(fwd.x, fwd.z);
    for (const l of rd.limbs) this.world.removeRigidBody(l.b);
    this.world.removeRigidBody(rd.core);
    this.ragdoll = null;
    this.knocked = 0;
    this.capsule.setEnabled(true);
    this.capsule.setTranslation({ x: t.x, y: t.y + 0.4, z: t.z }, true);
    this.capsule.setLinvel({ x: v.x * 0.3, y: Math.max(0, v.y * 0.3), z: v.z * 0.3 }, true);
    this.capsule.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.setYaw(this.yaw);
    this.prevVel = { x: 0, y: 0, z: 0 };
    this.legs.forEach((l) => (l.visible = true));
    this.ragLegs.forEach((l) => (l.visible = false));
    this.squashVel = 6;
  }

  // Põe o jogador num lugar (debug / saiu do mapa).
  resetTo(x, y, z) {
    if (this.ragdoll) this.recover();
    this.release();
    this.capsule.setTranslation({ x, y, z }, true);
    this.capsule.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.prevVel = { x: 0, y: 0, z: 0 };
  }

  checkGround() {
    const t = this.capsule.translation();
    const ray = new this.R.Ray({ x: t.x, y: t.y, z: t.z }, { x: 0, y: -1, z: 0 });
    const hit = this.world.castRay(ray, HALF_H + RADIUS + 0.15, true, this.R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.capsuleCollider, this.capsule);
    return !!hit;
  }

  // Passo de física. `move` em coordenadas de mundo.
  step(dt, move, jumpPressed, gravity, events, slow) {
    const T = this.tune;
    this.grabCooldown = Math.max(0, this.grabCooldown - dt);
    if (jumpPressed) this.jumpBuffer = JUMP_BUFFER;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (this.ragdoll) {
      const rd = this.ragdoll;
      rd.time += dt;
      const v = rd.core.linvel();
      const speed = Math.hypot(v.x, v.y, v.z);
      if ((rd.time > T.recover && speed < 1.8) || rd.time > T.recover + 2.5) this.recover();
      return;
    }

    const v = this.capsule.linvel();
    // Pancada forte (variação de velocidade que não veio do próprio jogador) = vira boneco
    const impact = Math.hypot(v.x - this.prevVel.x, v.y - this.prevVel.y - gravity * dt, v.z - this.prevVel.z);
    if (!slow && impact > T.knockImpact) {
      this.knock(events);
      return;
    }
    if (impact > 4) events.push({ type: 'land', player: this, strength: impact });
    // Caindo rápido = esperneia como boneco de pano
    if (!slow && v.y < -T.fallKnockV) {
      this.knock(events);
      return;
    }

    this.wasGrounded = this.grounded;
    this.grounded = this.checkGround();
    this.airTime = this.grounded ? 0 : this.airTime + dt;
    this.coyote = this.grounded ? COYOTE : Math.max(0, this.coyote - dt);
    if (this.grounded && !this.wasGrounded && v.y < -3) this.squashVel -= 6;

    const holding = !!this.grab;
    const maxSpeed = holding ? T.speedHold : T.speed;
    const moving = Math.hypot(move.x, move.z) > 0.1;
    if (moving || this.grounded) {
      const fx = MASS * ACCEL * (move.x * maxSpeed - v.x);
      const fz = MASS * ACCEL * (move.z * maxSpeed - v.z);
      const fmax = MASS * (this.grounded ? T.groundForce : T.airForce);
      const fm = Math.hypot(fx, fz);
      const k = fm > fmax ? fmax / fm : 1;
      this.capsule.applyImpulse({ x: fx * k * dt, y: 0, z: fz * k * dt }, true);
    }

    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.jumpBuffer = 0;
      this.coyote = 0;
      const lv = this.capsule.linvel();
      this.capsule.setLinvel({ x: lv.x, y: T.jumpV, z: lv.z }, true);
      this.squashVel += 8;
      sfx.jump(this.pitch);
      events.push({ type: 'jump', player: this });
    }

    // Virar pro lado que anda (ou pro que está segurando)
    let targetYaw = this.yaw;
    if (holding) {
      const p = this.grabWorld();
      const t = this.capsule.translation();
      if (Math.hypot(p.x - t.x, p.z - t.z) > 0.2) targetYaw = Math.atan2(p.x - t.x, p.z - t.z);
    } else if (moving) {
      targetYaw = Math.atan2(move.x, move.z);
    } else if (this.lookAt) {
      const t = this.capsule.translation();
      targetYaw = Math.atan2(this.lookAt.x - t.x, this.lookAt.z - t.z);
    }
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(quat(this.capsule.rotation()));
    this.yaw = Math.atan2(fwd.x, fwd.z);
    this.capsule.setAngvel({ x: 0, y: angleDiff(this.yaw, targetYaw) * 12, z: 0 }, true);

    const nv = this.capsule.linvel();
    this.prevVel = { x: nv.x, y: nv.y, z: nv.z };
  }

  // Visual (por quadro).
  sync(dt, time) {
    const b = this.body;
    const t = b.translation();
    const q = b.rotation();
    this.group.position.set(t.x, t.y, t.z);
    this.group.quaternion.set(q.x, q.y, q.z, q.w);
    const v = b.linvel();
    const speed = Math.hypot(v.x, v.z);
    const rag = !!this.ragdoll;

    // Squash & stretch
    this.squashVel += (1 - this.squash) * 120 * dt;
    this.squashVel *= Math.exp(-9 * dt);
    this.squash += this.squashVel * dt;
    const s = rag ? 1 : THREE.MathUtils.clamp(this.squash, 0.65, 1.35);
    this.rig.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));

    // Pernas e gingado
    this.walkPhase += speed * dt * 3.4;
    const swing = this.grounded ? Math.sin(this.walkPhase) * Math.min(1, speed / 3) * 0.8 : 0.6;
    this.legs[0].rotation.x = swing;
    this.legs[1].rotation.x = -swing;
    this.rig.rotation.z = !rag && this.grounded ? Math.sin(this.walkPhase) * Math.min(1, speed / 4) * 0.1 : 0;
    this.rig.rotation.x = !rag && this.grab ? 0.12 * this.strain : 0;

    // Olhos: pupilas com mola, piscar, cara de esforço / susto
    const local = v3(v).applyQuaternion(quat(q).invert());
    const target = new THREE.Vector2(THREE.MathUtils.clamp(-local.x * 0.012, -0.05, 0.05), THREE.MathUtils.clamp(-local.y * 0.01, -0.05, 0.05));
    if (rag) target.set(Math.cos(time * 15) * 0.05, Math.sin(time * 15) * 0.05);
    this.pupilVel.addScaledVector(target.clone().sub(this.pupil), 300 * dt);
    this.pupilVel.multiplyScalar(Math.exp(-10 * dt));
    this.pupil.addScaledVector(this.pupilVel, dt);
    this.pupils.forEach((p) => p.position.set(this.pupil.x, this.pupil.y, 0.105));
    this.blink -= dt;
    const closed = this.blink < 0.12 || (this.strain > 0.85 && !rag);
    if (this.blink < 0) this.blink = 2.5 + Math.random() * 3;
    this.eyes.forEach((e) => (e.scale.y = closed ? 0.15 : rag ? 1.25 : 1));
    const worried = rag || this.strain > 0.6;
    this.brows.forEach(({ mesh, sx }) => {
      mesh.rotation.z = worried ? sx * 0.45 : sx * -0.1;
      mesh.position.y = worried ? 0.57 : 0.55;
    });
    this.mouth.scale.set(rag ? 0.9 : this.strain > 0.6 ? 1.6 : 1.2, rag ? 1.1 : this.strain > 0.6 ? 0.25 : 0.35, 0.5);

    this.stars.visible = rag && this.ragdoll.time > 0.5;
    this.stars.rotation.y = time * 6;

    // Pernas do ragdoll
    if (rag) {
      const legs = this.ragdoll.limbs.filter((l) => l.kind === 'leg');
      legs.forEach((l, i) => {
        const lt = l.b.translation();
        const lq = l.b.rotation();
        this.ragLegs[i].position.set(lt.x, lt.y, lt.z);
        this.ragLegs[i].quaternion.set(lq.x, lq.y, lq.z, lq.w);
      });
    }

    // Braços
    this.group.updateMatrixWorld(true);
    const grabP = this.grab ? this.grabWorld(new THREE.Vector3()) : null;
    for (const a of this.arms) {
      const shoulder = new THREE.Vector3(a.sx * (RADIUS + 0.02), 0.08, 0.05).applyMatrix4(this.group.matrixWorld);
      let target;
      if (rag) {
        const limb = this.ragdoll.limbs.find((l) => l.kind === 'arm' && l.sx === a.sx);
        target = new THREE.Vector3(0, -0.2, 0).applyQuaternion(quat(limb.b.rotation())).add(v3(limb.b.translation()));
      } else if (grabP) {
        target = grabP.clone().add(new THREE.Vector3(a.sx * 0.13, 0, 0).applyQuaternion(this.group.quaternion));
      } else if (!this.grounded) {
        target = new THREE.Vector3(a.sx * 0.75, 0.55, 0.1).applyMatrix4(this.group.matrixWorld);
      } else {
        const sw = Math.sin(this.walkPhase + (a.sx > 0 ? Math.PI : 0)) * Math.min(1, speed / 3) * 0.3;
        target = new THREE.Vector3(a.sx * (RADIUS + 0.12), -0.38, sw).applyMatrix4(this.group.matrixWorld);
      }
      if (a.cur.lengthSq() === 0) a.cur.copy(target);
      a.cur.lerp(target, Math.min(1, dt * (grabP || rag ? 35 : 18)));
      const dir = a.cur.clone().sub(shoulder);
      const len = Math.max(0.05, dir.length());
      a.arm.position.copy(shoulder).addScaledVector(dir, 0.5);
      a.arm.scale.set(1, len, 1);
      a.arm.quaternion.setFromUnitVectors(UP, dir.normalize());
      a.hand.position.copy(a.cur);
    }
  }
}
