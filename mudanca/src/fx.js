// Partículas (poeira, confete, folhas) e textos que saltam na tela.
import * as THREE from 'three';

const particles = [];
const geoCube = new THREE.BoxGeometry(1, 1, 1);
const geoSphere = new THREE.IcosahedronGeometry(1, 0);
const matCache = new Map();
function pmat(color) {
  if (!matCache.has(color)) matCache.set(color, new THREE.MeshBasicMaterial({ color, transparent: true }));
  return matCache.get(color).clone();
}

let scene = null;
export function initFx(s) {
  scene = s;
}

// O replay escuta os efeitos (nome + argumentos) pra repetir na hora certa.
let logger = null;
export function setFxLogger(fn) {
  logger = fn;
}
const v3 = (p) => new THREE.Vector3(p.x, p.y, p.z);

export function clearFx() {
  for (const p of particles) {
    scene.remove(p.mesh);
    p.mesh.material.dispose();
  }
  particles.length = 0;
}

function spawn({ pos, vel, color, size, life, gravity = -9, shape = 'sphere', spin = 0 }) {
  const mesh = new THREE.Mesh(shape === 'cube' ? geoCube : geoSphere, pmat(color));
  mesh.position.copy(pos);
  mesh.scale.setScalar(size);
  scene.add(mesh);
  particles.push({ mesh, vel, life, maxLife: life, gravity, size, spin, rot: new THREE.Vector3(Math.random(), Math.random(), Math.random()) });
}

function dustRaw(pos, strength = 1, color = 0xf3ecdb) {
  const n = Math.round(5 + strength * 6);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1 + Math.random() * 2 * strength;
    spawn({
      pos: new THREE.Vector3(pos.x, pos.y + 0.1, pos.z),
      vel: new THREE.Vector3(Math.cos(a) * sp, 0.5 + Math.random() * 1.5, Math.sin(a) * sp),
      color,
      size: 0.1 + Math.random() * 0.15 * strength,
      life: 0.5 + Math.random() * 0.4,
      gravity: -2,
    });
  }
}

function confettiRaw(pos, count = 120) {
  const colors = [0xff5a5f, 0xffd23f, 0x59e08a, 0x4aa8ff, 0xb46cff, 0xff8c42];
  for (let i = 0; i < count; i++) {
    spawn({
      pos: new THREE.Vector3(pos.x + (Math.random() - 0.5), pos.y, pos.z + (Math.random() - 0.5)),
      vel: new THREE.Vector3((Math.random() - 0.5) * 8, 6 + Math.random() * 7, (Math.random() - 0.5) * 8),
      color: colors[i % colors.length],
      size: 0.08 + Math.random() * 0.06,
      life: 2 + Math.random() * 1.5,
      gravity: -7,
      shape: 'cube',
      spin: 12,
    });
  }
}

// Melancia estourando: pedaços vermelhos e verdes.
function splatRaw(pos) {
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 2 + Math.random() * 4;
    spawn({
      pos: new THREE.Vector3(pos.x, pos.y + 0.2, pos.z),
      vel: new THREE.Vector3(Math.cos(a) * sp, 2 + Math.random() * 4, Math.sin(a) * sp),
      color: i % 4 === 0 ? 0x2d6a4f : i % 4 === 1 ? 0x111111 : 0xff4d6d,
      size: 0.06 + Math.random() * 0.1,
      life: 0.8 + Math.random() * 0.5,
      gravity: -14,
      shape: 'cube',
      spin: 8,
    });
  }
}

function windStreaksRaw(center, dir) {
  for (let i = 0; i < 25; i++) {
    spawn({
      pos: new THREE.Vector3(center.x + (Math.random() - 0.5) * 16, center.y + Math.random() * 4, center.z - dir * (6 + Math.random() * 3)),
      vel: new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), dir * (14 + Math.random() * 6)),
      color: i % 3 ? 0xffffff : 0x7ed957,
      size: 0.06 + Math.random() * 0.05,
      life: 1.2,
      gravity: 0,
      shape: i % 3 ? 'sphere' : 'cube',
      spin: 6,
    });
  }
}

export function dust(pos, strength = 1, color = 0xf3ecdb) {
  logger?.('dust', [v3(pos), strength, color]);
  dustRaw(pos, strength, color);
}
export function confetti(pos, count = 120) {
  logger?.('confetti', [v3(pos), count]);
  confettiRaw(pos, count);
}
export function splat(pos) {
  logger?.('splat', [v3(pos)]);
  splatRaw(pos);
}
export function windStreaks(center, dir) {
  logger?.('windStreaks', [v3(center), dir]);
  windStreaksRaw(center, dir);
}
export const fxRaw = { dust: dustRaw, confetti: confettiRaw, splat: splatRaw, windStreaks: windStreaksRaw };

export function updateFx(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      p.mesh.material.dispose();
      particles.splice(i, 1);
      continue;
    }
    p.vel.y += p.gravity * dt;
    p.vel.multiplyScalar(Math.exp(-1.2 * dt));
    p.mesh.position.addScaledVector(p.vel, dt);
    if (p.spin) {
      p.mesh.rotation.x += p.rot.x * p.spin * dt;
      p.mesh.rotation.y += p.rot.y * p.spin * dt;
    }
    const f = p.life / p.maxLife;
    p.mesh.material.opacity = Math.min(1, f * 2);
    if (!p.spin) p.mesh.scale.setScalar(p.size * (0.4 + 0.6 * f));
  }
}

// Texto que salta da posição de um objeto no mundo.
const popupLayer = () => document.getElementById('popups');
const proj = new THREE.Vector3();
export function popup(text, worldPos, camera, { cls = '', offsetY = 0 } = {}) {
  logger?.('popup', [text, worldPos ? v3(worldPos) : null, { cls, offsetY }]);
  const el = document.createElement('div');
  el.className = 'popup ' + cls;
  el.textContent = text;
  if (worldPos && camera) {
    proj.copy(worldPos).project(camera);
    el.style.left = ((proj.x + 1) / 2) * 100 + '%';
    el.style.top = `calc(${((1 - proj.y) / 2) * 100}% + ${offsetY}px)`;
  } else {
    el.style.left = '50%';
    el.style.top = `calc(35% + ${offsetY}px)`;
  }
  popupLayer().appendChild(el);
  setTimeout(() => el.remove(), 1200);
}
