// Fantasma do recorde: grava o caminho do móvel (10 vezes por segundo) e, na próxima
// subida, mostra um vulto azul fazendo o caminho da melhor entrega.
import * as THREE from 'three';

const HZ = 10;

export class GhostRecorder {
  constructor() {
    this.data = [];
    this.next = 0;
  }
  // t: tempo da subida (s)
  sample(t, body) {
    if (t < this.next) return;
    this.next += 1 / HZ;
    const p = body.translation();
    const q = body.rotation();
    this.data.push(Math.round(p.x * 100), Math.round(p.y * 100), Math.round(p.z * 100), Math.round(q.x * 1000), Math.round(q.y * 1000), Math.round(q.z * 1000), Math.round(q.w * 1000));
  }
  export(time) {
    return { v: 1, hz: HZ, time, data: this.data };
  }
}

const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();

export class GhostPlayer {
  constructor(ghost, mesh) {
    this.g = ghost;
    this.mesh = mesh;
    this.n = Math.floor(ghost.data.length / 7);
  }
  update(t) {
    const d = this.g.data;
    const f = Math.max(0, t * this.g.hz);
    const i = Math.min(this.n - 1, Math.floor(f));
    const j = Math.min(this.n - 1, i + 1);
    const a = Math.min(1, f - i);
    const A = i * 7;
    const B = j * 7;
    this.mesh.position.set(
      THREE.MathUtils.lerp(d[A], d[B], a) / 100,
      THREE.MathUtils.lerp(d[A + 1], d[B + 1], a) / 100,
      THREE.MathUtils.lerp(d[A + 2], d[B + 2], a) / 100,
    );
    qa.set(d[A + 3], d[A + 4], d[A + 5], d[A + 6]).normalize();
    qb.set(d[B + 3], d[B + 4], d[B + 5], d[B + 6]).normalize();
    this.mesh.quaternion.copy(qa).slerp(qb, a);
    // Chegou: some devagarinho
    const done = t * this.g.hz > this.n + 10;
    this.mesh.visible = !done;
  }
}
