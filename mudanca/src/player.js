// Personagem molenga: cápsula física em pé, braços que esticam até onde agarrou,
// olhos esbugalhados e tombo quando leva pancada.
import * as THREE from 'three';
import { mat } from './level.js';
import { sfx } from './audio.js';

const HALF_H = 0.35;
const RADIUS = 0.38;
const HAND_LOCAL = new THREE.Vector3(0, 0.15, 0.6);
const REACH = 1.0;
const tmpV = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class Player {
  constructor(R, world, root, { index, name, color, hat, position }) {
    this.R = R;
    this.world = world;
    this.index = index;
    this.name = name;
    this.body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(position.x, position.y + HALF_H + RADIUS + 0.05, position.z)
        .setLinearDamping(0.3)
        .setAngularDamping(3)
        .setCcdEnabled(true)
        .setCanSleep(false),
    );
    this.collider = world.createCollider(
      // Atrito baixo: quem freia e acelera é o controle, não o chão.
      R.ColliderDesc.capsule(HALF_H, RADIUS)
        .setDensity(6)
        .setFriction(0.05)
        .setFrictionCombineRule(R.CoefficientCombineRule.Min),
      this.body,
    );
    this.body.setEnabledRotations(false, true, false, true);
    this.yaw = 0; // de frente pra câmera no começo
    this.setYaw(this.yaw);

    this.grab = null; // { joint, target, localPoint }
    this.knocked = 0;
    this.grounded = false;
    this.wasGrounded = true;
    this.prevVel = { x: 0, y: 0, z: 0 };
    this.walkPhase = 0;
    this.squash = 1;
    this.squashVel = 0;
    this.pupil = new THREE.Vector2();
    this.pupilVel = new THREE.Vector2();
    this.grabCooldown = 0;
    this.lookAt = null;
    this.pitch = index === 0 ? 1 : 1.35;

    this.buildMesh(root, color, hat);
  }

  buildMesh(root, color, hatColor) {
    const g = new THREE.Group();
    const rig = new THREE.Group();
    g.add(rig);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(RADIUS, HALF_H * 2, 6, 12), mat(color));
    body.castShadow = true;
    rig.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(RADIUS * 0.75, 10, 8), mat(0xfffdf5));
    belly.position.set(0, -0.12, 0.12);
    belly.scale.set(1, 1, 0.8);
    rig.add(belly);

    // Olhos esbugalhados
    this.pupils = [];
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), mat(0xffffff, { roughness: 0.3 }));
      eye.position.set(sx * 0.15, 0.36, 0.3);
      rig.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mat(0x111111, { roughness: 0.2 }));
      pupil.position.set(0, 0, 0.11);
      eye.add(pupil);
      this.pupils.push(pupil);
    }
    // Boné
    const cap = new THREE.Mesh(new THREE.SphereGeometry(RADIUS * 1.02, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(hatColor));
    cap.position.y = HALF_H + 0.08;
    rig.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.35), mat(hatColor));
    brim.position.set(0, HALF_H + 0.1, 0.38);
    rig.add(brim);

    // Pernas
    this.legs = [];
    for (const sx of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx * 0.17, -HALF_H - 0.1, 0);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 4, 8), mat(0x2b2140));
      leg.position.y = -0.18;
      leg.castShadow = true;
      pivot.add(leg);
      rig.add(pivot);
      this.legs.push(pivot);
    }

    // Braços: cilindro esticável do ombro até a mão (em coordenadas de mundo).
    this.arms = [];
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 6), mat(color));
      arm.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(0xffe0bd));
      hand.castShadow = true;
      root.add(arm);
      root.add(hand);
      this.arms.push({ sx, arm, hand, cur: new THREE.Vector3() });
    }

    // Estrelinhas de tontura
    this.stars = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mat(0xffd23f, { emissive: 0x886600 }));
      s.position.set(Math.cos((i / 3) * Math.PI * 2) * 0.4, 0, Math.sin((i / 3) * Math.PI * 2) * 0.4);
      this.stars.add(s);
    }
    this.stars.position.y = HALF_H + 0.55;
    this.stars.visible = false;
    rig.add(this.stars);

    this.group = g;
    this.rig = rig;
    root.add(g);
  }

  setYaw(yaw) {
    tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    this.body.setRotation({ x: tmpQ.x, y: tmpQ.y, z: tmpQ.z, w: tmpQ.w }, true);
  }

  position() {
    return this.body.translation();
  }

  handWorld(out = new THREE.Vector3()) {
    const t = this.body.translation();
    const q = this.body.rotation();
    return out.copy(HAND_LOCAL).applyQuaternion(tmpQ.set(q.x, q.y, q.z, q.w)).add(tmpV.set(t.x, t.y, t.z));
  }

  // Ponto agarrado em coordenadas de mundo.
  grabWorld(out = new THREE.Vector3()) {
    const b = this.grab.target.body;
    const t = b.translation();
    const q = b.rotation();
    return out.copy(this.grab.localPoint).applyQuaternion(tmpQ.set(q.x, q.y, q.z, q.w)).add(tmpV.set(t.x, t.y, t.z));
  }

  tryGrab(candidates, onGrab) {
    if (this.grab) {
      this.release();
      sfx.release();
      return;
    }
    if (this.knocked > 0 || this.grabCooldown > 0) return;
    const hand = this.handWorld();
    const center = this.body.translation();
    let best = null;
    let bestD = Infinity;
    for (const c of candidates) {
      if (c.body === this.body) continue;
      const proj = c.collider.projectPoint(hand, true);
      if (!proj) continue;
      const p = proj.point;
      const d = Math.hypot(p.x - hand.x, p.y - hand.y, p.z - hand.z);
      const dc = Math.hypot(p.x - center.x, p.y - center.y, p.z - center.z);
      if ((d < REACH || dc < REACH + 0.3) && d < bestD) {
        bestD = d;
        best = { c, p };
      }
    }
    if (!best) return;
    const tb = best.c.body;
    const t = tb.translation();
    const q = tb.rotation();
    const local = new THREE.Vector3(best.p.x - t.x, best.p.y - t.y, best.p.z - t.z).applyQuaternion(
      tmpQ.set(q.x, q.y, q.z, q.w).invert(),
    );
    const joint = this.world.createImpulseJoint(
      this.R.JointData.spherical({ x: HAND_LOCAL.x, y: HAND_LOCAL.y, z: HAND_LOCAL.z }, { x: local.x, y: local.y, z: local.z }),
      this.body,
      tb,
      true,
    );
    this.grab = { joint, target: best.c, localPoint: local };
    sfx.hup(this.pitch);
    if (onGrab) onGrab(best.c);
  }

  release() {
    if (!this.grab) return;
    this.world.removeImpulseJoint(this.grab.joint, true);
    this.grab = null;
    this.grabCooldown = 0.2;
  }

  // Chamado quando o alvo agarrado some (ex.: móvel quebrou).
  dropIfTarget(target) {
    if (this.grab && this.grab.target === target) {
      this.grab = null;
    }
  }

  knock(events) {
    if (this.knocked > 0) return;
    this.release();
    this.knocked = 1.6;
    this.body.setEnabledRotations(true, true, true, true);
    this.body.applyTorqueImpulse(
      { x: (Math.random() - 0.5) * 1.5, y: (Math.random() - 0.5) * 0.5, z: (Math.random() - 0.5) * 1.5 },
      true,
    );
    sfx.ouch(this.pitch);
    events.push({ type: 'knock', player: this });
  }

  recover() {
    const t = this.body.translation();
    this.body.setTranslation({ x: t.x, y: t.y + 0.25, z: t.z }, true);
    this.setYaw(this.yaw);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setEnabledRotations(false, true, false, true);
  }

  checkGround() {
    const t = this.body.translation();
    const ray = new this.R.Ray({ x: t.x, y: t.y, z: t.z }, { x: 0, y: -1, z: 0 });
    const hit = this.world.castRay(ray, HALF_H + RADIUS + 0.15, true, undefined, undefined, this.collider, this.body);
    return !!hit;
  }

  // Passo de física. `move` já vem em coordenadas de mundo.
  step(dt, move, jump, gravity, events, slow) {
    this.grabCooldown = Math.max(0, this.grabCooldown - dt);
    const v = this.body.linvel();

    // Pancada forte = tombo (variação de velocidade que não veio do próprio jogador).
    const dvx = v.x - this.prevVel.x;
    const dvy = v.y - this.prevVel.y - gravity * dt;
    const dvz = v.z - this.prevVel.z;
    const impact = Math.hypot(dvx, dvy, dvz);
    if (impact > 11 && !slow) {
      this.knock(events);
    } else if (impact > 4.5) {
      events.push({ type: 'land', player: this, strength: impact });
    }

    this.wasGrounded = this.grounded;
    this.grounded = this.checkGround();
    if (this.grounded && !this.wasGrounded && v.y < -3) {
      this.squashVel -= 6;
    }

    if (this.knocked > 0) {
      this.knocked -= dt;
      if (this.knocked <= 0) {
        this.knocked = 0;
        this.recover();
      }
      const nv = this.body.linvel();
      this.prevVel = { x: nv.x, y: nv.y, z: nv.z };
      return;
    }

    const mass = this.body.mass() || 3.3;
    const holding = !!this.grab;
    const maxSpeed = holding ? 4.2 : 5.5;
    const accel = this.grounded ? 16 : 5;
    const k = Math.min(1, accel * dt);
    const ix = (move.x * maxSpeed - v.x) * k;
    const iz = (move.z * maxSpeed - v.z) * k;
    const moving = Math.hypot(move.x, move.z) > 0.1;
    // Parado no ar: não freia (deixa o embalo do pulo).
    if (moving || this.grounded) {
      this.body.applyImpulse({ x: ix * mass, y: 0, z: iz * mass }, true);
    }

    if (jump && this.grounded) {
      const jv = holding ? 5.2 : 7;
      this.body.setLinvel({ x: this.body.linvel().x, y: jv, z: this.body.linvel().z }, true);
      this.squashVel += 8;
      sfx.jump(this.pitch);
    }

    // Virar pro lado que anda (ou pro que está segurando).
    let targetYaw = this.yaw;
    if (holding) {
      const p = this.grabWorld();
      const t = this.body.translation();
      const dx = p.x - t.x;
      const dz = p.z - t.z;
      if (Math.hypot(dx, dz) > 0.2) targetYaw = Math.atan2(dx, dz);
    } else if (moving) {
      targetYaw = Math.atan2(move.x, move.z);
    } else if (this.lookAt) {
      const t = this.body.translation();
      targetYaw = Math.atan2(this.lookAt.x - t.x, this.lookAt.z - t.z);
    }
    const q = this.body.rotation();
    tmpQ.set(q.x, q.y, q.z, q.w);
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(tmpQ);
    this.yaw = Math.atan2(fwd.x, fwd.z);
    const d = angleDiff(this.yaw, targetYaw);
    this.body.setAngvel({ x: 0, y: d * 14, z: 0 }, true);

    const nv = this.body.linvel();
    this.prevVel = { x: nv.x, y: nv.y, z: nv.z };
  }

  // Visual (por quadro).
  sync(dt, time) {
    const t = this.body.translation();
    const q = this.body.rotation();
    this.group.position.set(t.x, t.y, t.z);
    this.group.quaternion.set(q.x, q.y, q.z, q.w);

    const v = this.body.linvel();
    const speed = Math.hypot(v.x, v.z);

    // Squash & stretch com mola
    this.squashVel += (1 - this.squash) * 120 * dt;
    this.squashVel *= Math.exp(-9 * dt);
    this.squash += this.squashVel * dt;
    const s = THREE.MathUtils.clamp(this.squash, 0.6, 1.4);
    this.rig.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));

    // Pernas
    this.walkPhase += speed * dt * 3.2;
    const swing = this.grounded && this.knocked <= 0 ? Math.sin(this.walkPhase) * Math.min(1, speed / 3) * 0.8 : 0.5;
    this.legs[0].rotation.x = swing;
    this.legs[1].rotation.x = -swing;
    // Gingado
    this.rig.rotation.z = this.grounded ? Math.sin(this.walkPhase) * Math.min(1, speed / 4) * 0.12 : 0;

    // Pupilas com mola (balançam quando acelera)
    const local = new THREE.Vector3(v.x, v.y, v.z).applyQuaternion(tmpQ.set(q.x, q.y, q.z, q.w).invert());
    const target = new THREE.Vector2(THREE.MathUtils.clamp(-local.x * 0.012, -0.05, 0.05), THREE.MathUtils.clamp(-local.y * 0.01, -0.05, 0.05));
    if (this.knocked > 0) target.set(Math.cos(time * 15) * 0.05, Math.sin(time * 15) * 0.05);
    this.pupilVel.addScaledVector(target.clone().sub(this.pupil), 300 * dt);
    this.pupilVel.multiplyScalar(Math.exp(-10 * dt));
    this.pupil.addScaledVector(this.pupilVel, dt);
    this.pupils.forEach((p, i) => p.position.set(this.pupil.x * (i ? 1 : 1), this.pupil.y, 0.11));

    this.stars.visible = this.knocked > 0;
    this.stars.rotation.y = time * 6;

    // Braços
    this.group.updateMatrixWorld(true);
    const grabP = this.grab ? this.grabWorld(new THREE.Vector3()) : null;
    for (const a of this.arms) {
      const shoulder = new THREE.Vector3(a.sx * (RADIUS + 0.02), 0.05, 0.05).applyMatrix4(this.group.matrixWorld);
      let target;
      if (grabP) {
        target = grabP.clone().add(new THREE.Vector3(a.sx * 0.12, 0, 0).applyQuaternion(this.group.quaternion));
      } else if (this.knocked > 0) {
        target = new THREE.Vector3(a.sx * 0.9, 0.5 + Math.sin(time * 20 + a.sx) * 0.2, 0).applyMatrix4(this.group.matrixWorld);
      } else if (!this.grounded) {
        target = new THREE.Vector3(a.sx * 0.75, 0.55, 0.1).applyMatrix4(this.group.matrixWorld);
      } else {
        const sw = Math.sin(this.walkPhase + (a.sx > 0 ? Math.PI : 0)) * Math.min(1, speed / 3) * 0.3;
        target = new THREE.Vector3(a.sx * (RADIUS + 0.12), -0.4, sw).applyMatrix4(this.group.matrixWorld);
      }
      if (a.cur.lengthSq() === 0) a.cur.copy(target);
      a.cur.lerp(target, Math.min(1, dt * (grabP ? 30 : 18)));
      const dir = a.cur.clone().sub(shoulder);
      const len = Math.max(0.05, dir.length());
      a.arm.position.copy(shoulder).addScaledVector(dir, 0.5);
      a.arm.scale.set(1, len, 1);
      a.arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      a.hand.position.copy(a.cur);
    }
  }

  destroyVisual(root) {
    root.remove(this.group);
    for (const a of this.arms) {
      root.remove(a.arm);
      root.remove(a.hand);
    }
  }
}
