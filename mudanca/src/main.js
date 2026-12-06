import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { buildLevel } from './level.js';
import { Player } from './player.js';
import { FURNITURE, createFurniture, syncFurniture, explodeFurniture } from './furniture.js';
import { readPlayer, endFrame } from './input.js';
import { sfx, unlockAudio } from './audio.js';
import { initFx, clearFx, updateFx, dust, confetti, windStreaks, popup } from './fx.js';

await RAPIER.init();

// ── Render ─────────────────────────────────────────────────────────
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
{
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#4fb0ff');
  grad.addColorStop(0.6, '#a9dcff');
  grad.addColorStop(1, '#e8f7ff');
  g.fillStyle = grad;
  g.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  scene.background = tex;
}
scene.fog = new THREE.Fog(0xcdeaff, 45, 120);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 300);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a6a, 1.4));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
sun.shadow.bias = -0.0005;
scene.add(sun);
scene.add(sun.target);
initFx(scene);

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 1 ? 70 : 50;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ── Configuração das entregas ──────────────────────────────────────
const GRAVITY = -20;
const DT = 1 / 60;
// Câmera levemente de lado pra mostrar profundidade; controles alinhados ao caminho
// (pra cima = seguir em frente), que é o que importa numa ponte estreita.
const CAM_YAW = 0.35;
const CAM_DIR = new THREE.Vector3(Math.sin(CAM_YAW), 0.95, Math.cos(CAM_YAW)).normalize();
const FWD = new THREE.Vector3(0, 0, -1);
const RIGHT = new THREE.Vector3(1, 0, 0);

const SEQUENCE = [
  { furniture: 'sofa' },
  { furniture: 'geladeira' },
  { furniture: 'piano', wind: true },
  { furniture: 'aquario', wind: true, wobbly: true },
];
function deliveryConfig(n) {
  if (n <= SEQUENCE.length) return { mult: 1, platformSpeed: 1, ...SEQUENCE[n - 1] };
  const ids = Object.keys(FURNITURE);
  const extra = n - SEQUENCE.length;
  return {
    furniture: ids[Math.floor(Math.random() * ids.length)],
    wind: true,
    wobbly: true,
    mult: 1 + 0.3 * extra,
    platformSpeed: Math.min(1.8, 1 + 0.15 * extra),
  };
}

const PLAYER_STYLE = [
  { name: 'Jogador 1', color: 0xff8c42, hat: 0x4aa8ff },
  { name: 'Jogador 2', color: 0xb46cff, hat: 0xffd23f },
];

const RECORD_KEY = 'mudanca.recorde';
function loadRecord() {
  try {
    return JSON.parse(localStorage.getItem(RECORD_KEY)) || { money: 0, deliveries: 0 };
  } catch {
    return { money: 0, deliveries: 0 };
  }
}

const fmt = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
const $ = (id) => document.getElementById(id);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ── Estado ─────────────────────────────────────────────────────────
const state = {
  mode: 'title', // title | playing | falling | win | lose | cashout
  playerCount: 2,
  delivery: 1,
  money: 0,
  cfg: deliveryConfig(1),
};

let world = null;
let root = null;
let level = null;
let players = [];
let npc = null;
let furniture = null;
let debris = [];
let pending = [];
let goalTimer = 0;
let warnedClient = false;
let wind = { t: 3, active: 0, dir: 1 };
let timeScale = 1;
let slowTimer = 0;
let focus = null;
let shake = 0;
let time = 0;
let lastDamagePopup = 0;
const camTarget = new THREE.Vector3(0, 0, -2);

function buildDelivery() {
  if (world) world.free();
  if (root) scene.remove(root);
  clearFx();
  document.getElementById('popups').innerHTML = '';
  root = new THREE.Group();
  scene.add(root);
  world = new RAPIER.World({ x: 0, y: GRAVITY, z: 0 });
  world.timestep = DT;

  const cfg = (state.cfg = deliveryConfig(state.delivery));
  level = buildLevel(RAPIER, world, root, {
    bridgeStiffness: cfg.wobbly ? 22 : 70,
    platformSpeed: cfg.platformSpeed,
  });
  furniture = createFurniture(RAPIER, world, root, cfg.furniture, { x: 0, y: 0, z: level.spawn.z }, {
    densityScale: state.playerCount === 1 ? 0.6 : 1,
  });
  const hx = furniture.def.half[0];
  const xs = state.playerCount === 1 ? [-(hx + 0.85)] : [-(hx + 0.85), hx + 0.85];
  players = xs.map(
    (x, i) => new Player(RAPIER, world, root, { index: i, ...PLAYER_STYLE[i], position: { x, y: 0, z: level.spawn.z } }),
  );
  npc = new Player(RAPIER, world, root, { index: 2, name: 'Cliente', color: 0x59e08a, hat: 0xff5a5f, position: { x: 2.7, y: 3, z: -60.3 } });

  debris = [];
  pending = players.map(() => ({ jump: false, grab: false }));
  goalTimer = 0;
  warnedClient = false;
  wind = { t: 4 + Math.random() * 3, active: 0, dir: 1 };
  timeScale = 1;
  slowTimer = 0;
  focus = null;
  shake = 0;
  camTarget.set(0, 0, -2);
  camera.position.copy(camTarget).addScaledVector(CAM_DIR, 12);
  updateHud();
}

// ── Telas ──────────────────────────────────────────────────────────
function show(id) {
  for (const s of ['screen-title', 'screen-win', 'screen-lose', 'screen-cashout']) $(s).classList.toggle('hidden', s !== id);
  $('hud').classList.toggle('hidden', id === 'screen-title' || id === 'screen-cashout');
}

function showTitle() {
  state.mode = 'title';
  const r = loadRecord();
  $('record').textContent = r.money > 0 ? `Recorde: ${fmt(r.money)} em ${r.deliveries} entrega${r.deliveries > 1 ? 's' : ''}` : '';
  show('screen-title');
}

function startRun(count) {
  state.playerCount = count;
  state.delivery = 1;
  state.money = 0;
  startDelivery();
}

function startDelivery() {
  buildDelivery();
  state.mode = 'playing';
  show(null);
  const cfg = state.cfg;
  popup(`ENTREGA ${state.delivery}: ${furniture.def.name.toUpperCase()}`, null, null, { cls: 'big yellow' });
  const mods = [cfg.wind && 'VENTO FORTE', cfg.wobbly && 'PONTE MAIS BAMBA', cfg.mult > 1 && `PAGA ${cfg.mult.toFixed(1)}x`].filter(Boolean);
  $('hud-modifier').classList.toggle('hidden', mods.length === 0);
  $('hud-modifier').textContent = mods.join(' · ');
}

for (const b of document.querySelectorAll('#screen-title [data-players]')) {
  b.addEventListener('click', () => {
    unlockAudio();
    startRun(Number(b.dataset.players));
  });
}
$('btn-continue').addEventListener('click', () => {
  state.delivery += 1;
  startDelivery();
});
$('btn-cashout').addEventListener('click', () => {
  const r = loadRecord();
  const done = state.delivery;
  let msg = `${done} entrega${done > 1 ? 's' : ''} feita${done > 1 ? 's' : ''}.`;
  if (state.money > r.money) {
    localStorage.setItem(RECORD_KEY, JSON.stringify({ money: state.money, deliveries: done }));
    msg += ' NOVO RECORDE!';
  } else {
    msg += ` Recorde: ${fmt(r.money)}.`;
  }
  $('cashout-money').textContent = fmt(state.money);
  $('cashout-record').textContent = msg;
  state.mode = 'cashout';
  sfx.coin();
  show('screen-cashout');
});
$('btn-retry').addEventListener('click', () => startRun(state.playerCount));
$('btn-again').addEventListener('click', showTitle);

// ── Regras: perder e ganhar ────────────────────────────────────────
function lose(reason, focusObj, sound) {
  if (state.mode !== 'playing') return;
  state.mode = 'falling';
  timeScale = 0.3;
  slowTimer = 1.8;
  focus = focusObj;
  shake = 0.6;
  sound();
  popup(pick(['NÃÃÃO!', 'XIII...', 'DEU RUIM!', 'ADEUS!']), null, null, { cls: 'big red' });
  const lost = state.money;
  const potential = furnitureValue();
  $('lose-reason').textContent = reason;
  $('lose-money').textContent = fmt(lost + potential);
  $('lose-detail').textContent = `${fmt(lost)} do bolso + ${fmt(potential)} do ${furniture.def.name.toLowerCase()}`;
  state.money = 0;
}

function furnitureValue() {
  return Math.round((furniture.def.value * state.cfg.mult * Math.max(0, furniture.integrity)) / 100 / 10) * 10;
}

function win() {
  state.mode = 'win';
  const pay = furnitureValue();
  state.money += pay;
  confetti(new THREE.Vector3(level.goal.x, level.goal.y + 0.5, level.goal.z));
  sfx.win();
  setTimeout(() => sfx.coin(), 500);
  const ft = furniture.body.translation();
  popup(`+${fmt(pay)}`, new THREE.Vector3(ft.x, ft.y + 1, ft.z), camera, { cls: 'big green' });
  const npcT = npc.body.translation();
  const line = furniture.integrity > 85 ? 'PERFEITO!' : furniture.integrity > 50 ? 'TÁ... OK.' : 'TÁ TODO AMASSADO!!';
  popup(line, new THREE.Vector3(npcT.x, npcT.y + 1.3, npcT.z), camera, { cls: 'yellow' });
  npc.body.setLinvel({ x: 0, y: 6, z: 0 }, true);
  $('win-text').textContent = `${furniture.def.name} entregue com ${Math.round(furniture.integrity)}% inteiro. Pagamento: ${fmt(pay)}.`;
  $('win-money').textContent = fmt(state.money);
  updateHud();
  setTimeout(() => {
    if (state.mode === 'win') show('screen-win');
  }, 1600);
}

// ── Passo de física ────────────────────────────────────────────────
function physicsStep(dt) {
  level.update(dt);
  const events = [];
  const active = state.mode === 'playing';

  // Vento: rajadas laterais periódicas
  if (state.cfg.wind && active) {
    if (wind.active > 0) {
      wind.active -= dt;
      const push = (body, accel) => {
        const m = body.mass();
        body.applyImpulse({ x: wind.dir * accel * m * dt, y: 0, z: 0 }, true);
      };
      if (furniture.body) push(furniture.body, 7);
      for (const p of players) push(p.body, 4);
    } else {
      wind.t -= dt;
      if (wind.t <= 0) {
        wind.active = 1.6;
        wind.dir = Math.random() < 0.5 ? -1 : 1;
        wind.t = 5 + Math.random() * 4;
        sfx.wind();
        popup(wind.dir > 0 ? 'RAJADA →' : '← RAJADA', null, null, { cls: 'yellow', offsetY: -60 });
        windStreaks(camTarget, wind.dir);
      }
    }
  }

  const candidates = [];
  if (furniture && !furniture.broken) candidates.push(furniture);
  for (const p of players) candidates.push({ body: p.body, collider: p.collider });

  players.forEach((p, i) => {
    const input = active ? readInputCache[i] : { x: 0, z: 0 };
    const move = new THREE.Vector3().addScaledVector(RIGHT, input.x).addScaledVector(FWD, -input.z);
    if (pending[i].grab) {
      pending[i].grab = false;
      p.tryGrab(candidates, (target) => {
        if (target === furniture) furniture.grace = 0.3;
      });
    }
    p.step(dt, move, pending[i].jump, GRAVITY, events, timeScale < 1);
    pending[i].jump = false;
  });
  if (furniture && !furniture.broken) {
    const ft = furniture.body.translation();
    npc.lookAt = ft;
  }
  npc.step(dt, { x: 0, z: 0 }, false, GRAVITY, [], true);

  world.step();

  // Pancadas no móvel = estrago
  if (furniture && !furniture.broken) {
    const v = furniture.body.linvel();
    const pv = furniture.prevVel;
    const dv = Math.hypot(v.x - pv.x, v.y - pv.y - GRAVITY * dt, v.z - pv.z);
    furniture.prevVel = { x: v.x, y: v.y, z: v.z };
    const grabbed = players.some((p) => p.grab && p.grab.target === furniture);
    const threshold = grabbed ? 4.5 : 3.2;
    if (furniture.grace > 0) {
      furniture.grace -= dt;
    } else if (dv > threshold && active) {
      const dmg = (dv - threshold) * 7 * furniture.def.fragility;
      furniture.integrity -= dmg;
      const t = furniture.body.translation();
      const pos = new THREE.Vector3(t.x, t.y, t.z);
      shake = Math.max(shake, Math.min(0.5, dmg / 30));
      sfx.thud(dmg / 20);
      dust(new THREE.Vector3(t.x, t.y - furniture.def.half[1], t.z), Math.min(2, dmg / 8));
      if (time - lastDamagePopup > 0.25) {
        lastDamagePopup = time;
        popup(`-${Math.max(1, Math.round(dmg))}%`, pos, camera, { cls: 'red' });
        if (dmg > 10) popup(pick(['CRASH!', 'PLOFT!', 'TUNC!', 'CATAPLOFT!']), pos, camera, { cls: 'yellow big', offsetY: -50 });
      }
      if (furniture.integrity <= 0) {
        furniture.integrity = 0;
        for (const p of players) p.dropIfTarget(furniture);
        furniture.broken = true;
        debris = explodeFurniture(RAPIER, world, root, furniture);
        lose(`O ${furniture.def.name.toLowerCase()} virou farofa.`, pos, () => sfx.smash());
      }
    }
  }

  for (const e of events) {
    const t = e.player.body.translation();
    if (e.type === 'knock') {
      popup(pick(['AI!', 'UÉ?!', 'OPA!', 'MEU DEUS', 'AAI']), new THREE.Vector3(t.x, t.y + 1, t.z), camera, { cls: 'yellow' });
      shake = Math.max(shake, 0.3);
      dust(new THREE.Vector3(t.x, t.y - 0.6, t.z), 1.2);
    } else if (e.type === 'land' && e.player.grounded) {
      dust(new THREE.Vector3(t.x, t.y - 0.7, t.z), 0.5);
    }
  }

  if (!active) return;

  // Caiu no abismo?
  if (furniture && !furniture.broken) {
    const t = furniture.body.translation();
    if (t.y < -4) {
      lose(`O ${furniture.def.name.toLowerCase()} caiu no abismo.`, furniture.body, () => sfx.scream());
      return;
    }
    // Chegou no tapete?
    const g = level.goal;
    const inside = Math.abs(t.x - g.x) < g.hx && Math.abs(t.z - g.z) < g.hz && t.y > g.y && t.y < g.y + 2.5;
    goalTimer = inside ? goalTimer + dt : 0;
    if (goalTimer > 0.5) {
      win();
      return;
    }
    if (!warnedClient && t.z < -48) {
      warnedClient = true;
      const nt = npc.body.translation();
      popup(`CUIDADO COM MEU ${furniture.def.name.toUpperCase()}!`, new THREE.Vector3(nt.x, nt.y + 1.3, nt.z), camera, { cls: 'yellow' });
    }
  }
  for (const p of players) {
    if (p.body.translation().y < -4) {
      lose(`${p.name} caiu no abismo.`, p.body, () => sfx.scream());
      return;
    }
  }
}

// ── Câmera ─────────────────────────────────────────────────────────
const tmp = new THREE.Vector3();
function updateCamera(dt) {
  const pts = [];
  if (focus) {
    const f = focus.translation ? focus.translation() : focus;
    pts.push(new THREE.Vector3(f.x, Math.max(f.y, -10), f.z));
  } else if (state.mode === 'title') {
    pts.push(new THREE.Vector3(0, 1, -12));
  } else {
    for (const p of players) {
      const t = p.body.translation();
      if (t.y > -6) pts.push(new THREE.Vector3(t.x, t.y, t.z));
    }
    if (furniture && !furniture.broken) {
      const t = furniture.body.translation();
      const fp = new THREE.Vector3(t.x, t.y, t.z);
      pts.push(fp, fp);
    }
  }
  const c = new THREE.Vector3();
  pts.forEach((p) => c.add(p));
  if (pts.length) c.divideScalar(pts.length);
  let spread = 0;
  for (const p of pts) spread = Math.max(spread, p.distanceTo(c));
  camTarget.lerp(c, 1 - Math.exp(-5 * dt));

  let dist = THREE.MathUtils.clamp(11 + spread * 0.9, 11, 22);
  if (state.mode === 'title') {
    dist = 24;
  }
  const dir = CAM_DIR.clone();
  if (state.mode === 'title') dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(time * 0.2) * 0.4);
  tmp.copy(camTarget).addScaledVector(dir, dist);
  // Na queda a câmera para onde está e só acompanha com o olhar (vê sumir no abismo).
  if (!focus) camera.position.lerp(tmp, 1 - Math.exp(-4 * dt));
  shake = Math.max(0, shake - dt * 1.5);
  camera.lookAt(camTarget);
  if (shake > 0) {
    camera.position.x += (Math.random() - 0.5) * shake;
    camera.position.y += (Math.random() - 0.5) * shake;
  }

  sun.position.copy(camTarget).add(new THREE.Vector3(6, 14, 8));
  sun.target.position.copy(camTarget);
}

// ── HUD ────────────────────────────────────────────────────────────
function updateHud() {
  if (!furniture) return;
  $('hud-n').textContent = state.delivery;
  $('hud-item').textContent = furniture.def.name;
  $('hud-value').textContent = fmt(furnitureValue());
  const i = Math.max(0, furniture.integrity);
  const bar = $('hud-integrity');
  bar.style.width = i + '%';
  bar.style.background = i > 60 ? '#3fc56b' : i > 30 ? '#ffd23f' : '#ff5a5f';
  $('hud-integrity-text').textContent = `Inteiro: ${Math.round(i)}%`;
  $('hud-money').textContent = fmt(state.money);
}

// ── Loop ───────────────────────────────────────────────────────────
let readInputCache = [];
let acc = 0;
let last = performance.now();
let hudTimer = 0;

function frame(now) {
  const realDt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += realDt;

  readInputCache = players.map((_, i) => readPlayer(i, state.playerCount));
  if (state.mode === 'playing') {
    readInputCache.forEach((inp, i) => {
      if (inp.jump) pending[i].jump = true;
      if (inp.grab) pending[i].grab = true;
    });
  }

  if (state.mode === 'falling') {
    slowTimer -= realDt;
    if (slowTimer <= 0) {
      state.mode = 'lose';
      timeScale = 1;
      sfx.sadTrombone();
      show('screen-lose');
    }
  }

  acc += realDt * timeScale;
  let steps = 0;
  while (acc >= DT && steps < 4) {
    physicsStep(DT);
    acc -= DT;
    steps++;
  }
  if (steps === 4) acc = 0;

  for (const p of players) p.sync(realDt, time);
  npc.sync(realDt, time);
  if (furniture && !furniture.broken) syncFurniture(furniture, time);
  for (const d of debris) {
    const t = d.body.translation();
    const q = d.body.rotation();
    d.mesh.position.set(t.x, t.y, t.z);
    d.mesh.quaternion.set(q.x, q.y, q.z, q.w);
  }
  for (const d of level.dynamics) {
    const t = d.body.translation();
    const q = d.body.rotation();
    d.mesh.position.set(t.x, t.y, t.z);
    d.mesh.quaternion.set(q.x, q.y, q.z, q.w);
  }
  updateFx(realDt);
  updateCamera(realDt);

  hudTimer -= realDt;
  if (hudTimer <= 0) {
    hudTimer = 0.1;
    updateHud();
  }

  renderer.render(scene, camera);
  endFrame();
  requestAnimationFrame(frame);
}

buildDelivery();
showTitle();
requestAnimationFrame(frame);

// Ganchos para testes automatizados (?debug).
if (new URLSearchParams(location.search).has('debug')) {
  window.__game = {
    state,
    get players() { return players; },
    get furniture() { return furniture; },
    get level() { return level; },
    startRun,
    // Leva o móvel e os jogadores (soltos) para (x, y, z) com o móvel no meio.
    teleport(x, y, z) {
      for (const p of players) p.release();
      const hx = furniture.def.half[0];
      furniture.body.setTranslation({ x, y: y + furniture.def.half[1] + 0.05, z }, true);
      furniture.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      furniture.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      furniture.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      furniture.prevVel = { x: 0, y: 0, z: 0 };
      furniture.grace = 0.5;
      players.forEach((p, i) => {
        p.body.setTranslation({ x: x + (i ? 1 : -1) * (hx + 0.85), y: y + 0.8, z }, true);
        p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        p.prevVel = { x: 0, y: 0, z: 0 };
      });
    },
  };
}
