import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { buildLevel, TIERS, TOP_Y, tierAt } from './level.js';
import { Player } from './player.js';
import { FURNITURE, createFurniture, syncFurniture, explodeFurniture } from './furniture.js';
import { readPlayer, endFrame, onKey } from './input.js';
import { sfx, unlockAudio } from './audio.js';
import { initFx, clearFx, updateFx, dust, confetti, windStreaks, popup, splat } from './fx.js';

await RAPIER.init();

// ── Render ─────────────────────────────────────────────────────────
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
{
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#3fa7ff');
  grad.addColorStop(0.55, '#9fd8ff');
  grad.addColorStop(1, '#ffe7c2');
  g.fillStyle = grad;
  g.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  scene.background = tex;
}
scene.fog = new THREE.Fog(0xcfe9ff, 70, 160);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
scene.add(new THREE.HemisphereLight(0xdff1ff, 0x8a6a4a, 1.6));
const sun = new THREE.DirectionalLight(0xffe2b8, 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 80 });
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

// ── Constantes ─────────────────────────────────────────────────────
const GRAVITY = -16;
const DT = 1 / 60;
// Câmera de frente pro morro, um pouco de lado; controles alinhados ao mundo
// (A/D anda pelo trecho, W vai pro fundo/trecho de cima).
const CAM_DIR = new THREE.Vector3(0.2, 0.62, 1).normalize();
const FWD = new THREE.Vector3(0, 0, -1);
const RIGHT = new THREE.Vector3(1, 0, 0);

const PLAYER_STYLE = [
  { name: 'Jogador 1', color: 0xff8c42, hat: 0x4aa8ff },
  { name: 'Jogador 2', color: 0xb46cff, hat: 0xffd23f },
];

const BOSS = 'Seu Jurandir (chefe)';
const CLIENT = 'Dona Cleide';
const TIER_LINES = [
  null,
  [CLIENT, 'Cuidado com as melancias do Seu Tonho. Ele não gosta que pisa.'],
  [BOSS, 'Escadaria bonita, né? Não para pra tirar foto.'],
  [CLIENT, 'Pula as lajes com jeitinho, meu filho.'],
  [BOSS, 'Previsão do tempo: ventania. Segura firme.'],
  [BOSS, 'O elevador da obra é emprestado. Não conta pra ninguém.'],
  [CLIENT, 'A tábua é firme! (eu acho)'],
  [CLIENT, 'TÔ VENDO VOCÊS DAQUI!!'],
];
const FALL_LINES = [
  [BOSS, 'Eu vi isso.'],
  [BOSS, 'Vou descontar do salário.'],
  [CLIENT, 'O QUE FOI ESSE BARULHO??'],
  [BOSS, 'Calma, ninguém filmou. (filmaram)'],
  [CLIENT, 'Tô esperando desde terça...'],
  [BOSS, 'No meu tempo a gente subia com o sofá nas costas. E descalço.'],
  [CLIENT, 'Meu filho, é pra SUBIR.'],
  [BOSS, 'Esse aí caiu igual meu salário no fim do mês.'],
];
const DAMAGE_LINES = [
  (n) => [CLIENT, `ESSE ${n} ERA DA MINHA AVÓ!`],
  (n) => [BOSS, `Arranhou o ${n}? Arranhou não. Arranhou não, né?`],
  (n) => [CLIENT, `Cuidado com meu ${n}!!`],
];

const RECORD_KEY = 'mudanca.morro.v1';
function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(RECORD_KEY)) || {};
  } catch {
    return {};
  }
}
function saveRecords(r) {
  try {
    localStorage.setItem(RECORD_KEY, JSON.stringify(r));
  } catch {
    /* sem localStorage: sem recorde */
  }
}

const fmt = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
const fmtTime = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const $ = (id) => document.getElementById(id);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ── Estado ─────────────────────────────────────────────────────────
const state = {
  mode: 'title', // intro | title | playing | paused | falling | win | lose
  playerCount: 2,
  item: 'sofa',
  seenIntro: false,
};
const run = { time: 0, falls: 0, biggestFall: 0, maxTier: 0, maxHeight: 0 };

let world = null;
let root = null;
let level = null;
let players = [];
let npc = null;
let furniture = null;
let debris = [];
let pending = [];
let goalTimer = 0;
let wind = { t: 5, active: 0 };
let timeScale = 1;
let slowTimer = 0;
let focus = null;
let shake = 0;
let time = 0;
let lastDamagePopup = 0;
let lastChat = 0;
let lastDamageLine = 0;
const camTarget = new THREE.Vector3(0, 12, -10);

// ── Mensagens de celular ───────────────────────────────────────────
function chat(who, text) {
  const box = $('chat');
  const el = document.createElement('div');
  el.className = 'msg' + (who === CLIENT ? ' client' : '');
  const b = document.createElement('b');
  b.textContent = who;
  const p = document.createElement('div');
  p.textContent = text;
  el.append(b, p);
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  sfx.ping();
  setTimeout(() => el.classList.add('out'), 5000);
  setTimeout(() => el.remove(), 5600);
  lastChat = time;
}

// ── Montagem da partida ────────────────────────────────────────────
function buildRun() {
  if (world) world.free();
  if (root) scene.remove(root);
  clearFx();
  $('popups').innerHTML = '';
  $('chat').innerHTML = '';
  root = new THREE.Group();
  scene.add(root);
  world = new RAPIER.World({ x: 0, y: GRAVITY, z: 0 });
  world.timestep = DT;
  world.numSolverIterations = 8;

  level = buildLevel(RAPIER, world, root);
  const sp = level.spawn;
  furniture = createFurniture(RAPIER, world, root, state.item, { x: sp.x, y: 0, z: sp.z }, {
    massScale: state.playerCount === 1 ? 0.65 : 1,
  });
  furniture.fall = { falling: false, peak: 0 };
  furniture.lastHit = -1;
  const hx = furniture.def.half[0];
  const xs = state.playerCount === 1 ? [-(hx + 0.85)] : [-(hx + 0.85), hx + 0.85];
  players = xs.map((dx, i) => {
    const p = new Player(RAPIER, world, root, { index: i, ...PLAYER_STYLE[i], position: { x: sp.x + dx, y: 0, z: sp.z } });
    p.fall = { falling: false, peak: 0 };
    return p;
  });
  const c = level.clientPos;
  npc = new Player(RAPIER, world, root, { index: 2, name: CLIENT, color: 0x59e08a, hat: 0xff5a5f, position: c });

  debris = [];
  pending = players.map(() => ({ jump: false, grab: false }));
  goalTimer = 0;
  wind = { t: 5, active: 0 };
  timeScale = 1;
  slowTimer = 0;
  focus = null;
  shake = 0;
  Object.assign(run, { time: 0, falls: 0, biggestFall: 0, maxTier: 0, maxHeight: 0 });
  camTarget.set(sp.x + 4, 2, sp.z);
  camera.position.copy(camTarget).addScaledVector(CAM_DIR, 14);
  updateHud();
}

// ── Telas ──────────────────────────────────────────────────────────
const SCREENS = ['screen-intro', 'screen-title', 'screen-win', 'screen-lose', 'screen-pause'];
function show(id) {
  for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id);
  $('hud').classList.toggle('hidden', !(state.mode === 'playing' || state.mode === 'falling' || state.mode === 'paused'));
}

function refreshTitle() {
  const rec = loadRecords();
  for (const b of document.querySelectorAll('[data-item]')) {
    b.classList.toggle('selected', b.dataset.item === state.item);
    const r = rec[b.dataset.item];
    b.querySelector('small').textContent = r?.time ? `recorde ${fmtTime(r.time)}` : r?.height ? `máx. ${Math.floor(r.height)} m` : b.dataset.hint;
  }
  for (const b of document.querySelectorAll('[data-players]')) b.classList.toggle('selected', Number(b.dataset.players) === state.playerCount);
}

function showTitle() {
  state.mode = 'title';
  if (!world) buildRun();
  refreshTitle();
  show('screen-title');
}

let introPage = 0;
function showIntro() {
  state.mode = 'intro';
  introPage = 0;
  renderIntro();
  show('screen-intro');
}
function renderIntro() {
  document.querySelectorAll('.intro-card').forEach((c, i) => c.classList.toggle('hidden', i !== introPage));
  $('btn-intro-next').textContent = introPage === 2 ? 'Bora!' : 'Próximo';
}

function startRun() {
  unlockAudio();
  buildRun();
  state.mode = 'playing';
  show(null);
  popup('SOBE!', null, null, { cls: 'big yellow' });
  setTimeout(() => chat(BOSS, `Leva o ${furniture.def.name.toLowerCase()} lá no alto do morro. Quebrou, pagou.`), 700);
}

function togglePause() {
  if (state.mode === 'playing') {
    state.mode = 'paused';
    show('screen-pause');
  } else if (state.mode === 'paused') {
    state.mode = 'playing';
    show(null);
  }
}

document.querySelectorAll('[data-players]').forEach((b) =>
  b.addEventListener('click', () => {
    state.playerCount = Number(b.dataset.players);
    refreshTitle();
  }),
);
document.querySelectorAll('[data-item]').forEach((b) =>
  b.addEventListener('click', () => {
    state.item = b.dataset.item;
    refreshTitle();
  }),
);
$('btn-start').addEventListener('click', () => {
  unlockAudio();
  if (!state.seenIntro) showIntro();
  else startRun();
});
$('btn-intro-next').addEventListener('click', () => {
  if (introPage < 2) {
    introPage++;
    renderIntro();
  } else {
    state.seenIntro = true;
    startRun();
  }
});
$('btn-intro-skip').addEventListener('click', () => {
  state.seenIntro = true;
  startRun();
});
$('btn-win-again').addEventListener('click', startRun);
$('btn-win-menu').addEventListener('click', showTitle);
$('btn-retry').addEventListener('click', startRun);
$('btn-lose-menu').addEventListener('click', showTitle);
$('btn-resume').addEventListener('click', togglePause);
$('btn-restart').addEventListener('click', startRun);
$('btn-pause-menu').addEventListener('click', showTitle);
onKey('Escape', togglePause);
onKey('KeyP', togglePause);

// ── Regras ─────────────────────────────────────────────────────────
function furnitureHeight() {
  return Math.max(0, furniture.body.translation().y - furniture.def.half[1]);
}

function pay() {
  return Math.round((furniture.def.value * 3 * Math.max(0, furniture.integrity)) / 100 / 10) * 10;
}

function lose(reason, focusObj, sound) {
  if (state.mode !== 'playing') return;
  state.mode = 'falling';
  timeScale = 0.3;
  slowTimer = 1.8;
  focus = focusObj;
  shake = 0.6;
  sound();
  popup(pick(['NÃÃÃO!', 'XIII...', 'DEU RUIM!', 'JÁ ERA!']), null, null, { cls: 'big red' });
  $('lose-reason').textContent = reason;
  $('lose-stats').textContent = `Chegou a ${Math.floor(run.maxHeight)} m de ${TOP_Y} m · ${run.falls} queda${run.falls === 1 ? '' : 's'} · ${fmtTime(run.time)}`;
  saveBest({ height: run.maxHeight });
}

function saveBest({ height = 0, time: t = 0 }) {
  const rec = loadRecords();
  const r = rec[state.item] || {};
  let newRecord = false;
  if (height > (r.height || 0)) r.height = height;
  if (t && (!r.time || t < r.time)) {
    r.time = t;
    newRecord = true;
  }
  rec[state.item] = r;
  saveRecords(rec);
  return newRecord;
}

function win() {
  state.mode = 'win';
  const earned = pay();
  confetti(new THREE.Vector3(level.goal.x, level.goal.y + 0.5, level.goal.z));
  sfx.win();
  setTimeout(() => sfx.coin(), 500);
  const ft = furniture.body.translation();
  popup(`+${fmt(earned)}`, new THREE.Vector3(ft.x, ft.y + 1, ft.z), camera, { cls: 'big green' });
  npc.body.setLinvel({ x: 0, y: 5, z: 0 }, true);
  const i = furniture.integrity;
  const line = i > 85 ? 'PERFEITO! Vou indicar pra todo mundo da rua!' : i > 50 ? 'Tá... ok. Tem um amassadinho aqui, ó.' : 'TÁ TODO AMASSADO!! Mas pelo menos chegou.';
  const isRecord = saveBest({ height: TOP_Y, time: run.time });
  $('win-line').textContent = `${CLIENT}: "${line}"`;
  $('win-stats').innerHTML = '';
  const rows = [
    ['Tempo', fmtTime(run.time) + (isRecord ? ' · RECORDE!' : '')],
    ['Quedas', String(run.falls)],
    ['Maior queda', `${run.biggestFall.toFixed(1)} m`],
    [`${furniture.def.name} inteiro`, `${Math.round(i)}%`],
    ['Pagamento', fmt(earned)],
  ];
  for (const [k, v] of rows) {
    const row = document.createElement('div');
    const a = document.createElement('span');
    a.textContent = k;
    const b = document.createElement('b');
    b.textContent = v;
    row.append(a, b);
    $('win-stats').appendChild(row);
  }
  setTimeout(() => {
    if (state.mode === 'win') show('screen-win');
  }, 2000);
}

// Derruba o jogador (vira boneco de pano) com um tranco de `speed` m/s na direção `dir`.
function knockPlayer(p, dir, speed, events) {
  const m = 48;
  p.knock(events, { x: dir.x * speed * m, y: 3.5 * m, z: dir.z * speed * m });
}

function damageFurniture(amount, pos) {
  furniture.integrity -= amount;
  shake = Math.max(shake, Math.min(0.5, amount / 30));
  sfx.thud(amount / 20);
  if (time - lastDamagePopup > 0.25) {
    lastDamagePopup = time;
    popup(`-${Math.max(1, Math.round(amount))}%`, pos, camera, { cls: 'red' });
    if (amount > 10) popup(pick(['CRASH!', 'PLOFT!', 'TUNC!', 'CATAPLOFT!']), pos, camera, { cls: 'yellow big', offsetY: -50 });
  }
  if (amount > 12 && time - lastDamageLine > 12) {
    lastDamageLine = time;
    chat(...pick(DAMAGE_LINES)(furniture.def.name.toUpperCase()));
  }
  if (furniture.integrity <= 0) {
    furniture.integrity = 0;
    for (const p of players) p.dropIfTarget(furniture);
    furniture.broken = true;
    debris = explodeFurniture(RAPIER, world, root, furniture);
    const h = Math.floor(Math.max(0, pos.y));
    lose(`O ${furniture.def.name.toLowerCase()} virou farofa a ${h} m de altura.`, pos, () => sfx.smash());
  }
}

// Detecta quedas (pela velocidade vertical): mede de onde caiu até onde parou.
function trackFall(f, y, vy, onLand) {
  if (!f.falling) {
    f.peak = y;
    if (vy < -4) f.falling = true;
  } else if (vy > -1) {
    f.falling = false;
    const drop = f.peak - y;
    if (drop > 2.5) onLand(drop);
    f.peak = y;
  }
}

function onFall(drop, who, pos) {
  run.falls++;
  run.biggestFall = Math.max(run.biggestFall, drop);
  const m = drop.toFixed(drop < 10 ? 1 : 0);
  popup(who ? `${who} CAIU ${m} m!` : `CAIU ${m} m!`, pos, camera, { cls: 'big yellow', offsetY: -30 });
  if (drop > 3 && time - lastChat > 7) chat(...pick(FALL_LINES));
}

// ── Passo de física ────────────────────────────────────────────────
function physicsStep(dt) {
  const events = [];
  const hits = [];
  const active = state.mode === 'playing';
  if (active) run.time += dt;

  const actors = [];
  if (furniture && !furniture.broken) {
    const h = furniture.def.half;
    actors.push({ kind: 'furniture', body: furniture.body, radius: Math.max(h[0], h[2]), halfY: h[1] });
  }
  for (const p of players) actors.push({ kind: 'player', player: p, body: p.body, radius: 0.38, halfY: 0.73 });
  const furnitureTier = furniture && !furniture.broken ? tierAt(furniture.body.translation().z) : 0;
  level.update(dt, { list: active ? actors : [], furnitureTier }, hits);

  // Ventania do trecho 4 pra cima: empurra pra beira (pra frente).
  const highUp = furniture && !furniture.broken && furniture.body.translation().y > 15.5;
  if (active && highUp) {
    if (wind.active > 0) {
      wind.active -= dt;
      const push = (body, accel) => body.applyImpulse({ x: 0, y: 0, z: accel * body.mass() * dt }, true);
      push(furniture.body, 6);
      for (const p of players) push(p.body, 3.5);
    } else {
      wind.t -= dt;
      if (wind.t <= 0) {
        wind.active = 1.5;
        wind.t = 5 + Math.random() * 4;
        sfx.wind();
        popup('VENTANIA ↓', null, null, { cls: 'yellow', offsetY: -60 });
        windStreaks(camTarget, 1);
      }
    }
  }

  const candidates = [];
  if (furniture && !furniture.broken) candidates.push(furniture);
  for (const p of players) candidates.push({ body: p.body, collider: p.collider, player: p });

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
    p.holdStep(dt, events);
    pending[i].jump = false;
  });
  // Móvel segurado gira menos (as mãos seguram o balanço).
  if (furniture && !furniture.broken) {
    const holders = players.filter((p) => p.grab && p.grab.target === furniture).length;
    furniture.body.setAngularDamping(holders ? 1.5 + holders : 0.3);
  }
  if (furniture && !furniture.broken) npc.lookAt = furniture.body.translation();
  npc.step(dt, { x: 0, z: 0 }, false, GRAVITY, [], true);

  world.step();

  // Pancadas no móvel = estrago
  if (furniture && !furniture.broken) {
    const v = furniture.body.linvel();
    const pv = furniture.prevVel;
    const dv = Math.hypot(v.x - pv.x, v.y - pv.y - GRAVITY * dt, v.z - pv.z);
    furniture.prevVel = { x: v.x, y: v.y, z: v.z };
    const t = furniture.body.translation();
    const pos = new THREE.Vector3(t.x, t.y, t.z);
    const grabbed = players.some((p) => p.grab && p.grab.target === furniture);
    const threshold = grabbed ? 4.5 : 3.5;
    if (furniture.grace > 0) {
      furniture.grace -= dt;
    } else if (dv > threshold && active && time - furniture.lastHit > 0.2) {
      // No máximo uma pancada a cada 0,2 s (rolando ladeira abaixo não vira 60 pancadas por segundo).
      furniture.lastHit = time;
      dust(new THREE.Vector3(t.x, t.y - furniture.def.half[1], t.z), Math.min(2, dv / 6));
      damageFurniture((dv - threshold) * 4 * furniture.def.fragility, pos);
    }
    if (active && !furniture.broken) {
      trackFall(furniture.fall, t.y, v.y, (drop) => onFall(drop, furniture.def.name.toUpperCase(), pos));
      run.maxHeight = Math.max(run.maxHeight, furnitureHeight());
    }
  }

  for (const p of players) {
    const t = p.body.translation();
    if (active) trackFall(p.fall, t.y, p.body.linvel().y, (drop) => onFall(drop, players.length > 1 ? p.name.toUpperCase() : null, new THREE.Vector3(t.x, t.y + 1, t.z)));
  }

  // Cachorro e melancias
  for (const h of hits) {
    if (h.kind === 'splat') {
      splat(h.pos);
      continue;
    }
    if (!active) continue;
    if (h.target.kind === 'player') {
      knockPlayer(h.target.player, h.dir, h.kind === 'dog' ? 4 : 5, events);
      const t = h.target.body.translation();
      popup(h.kind === 'dog' ? pick(['AU AU!', 'AUUU!', 'RRRAU!']) : 'SPLASH!', new THREE.Vector3(t.x, t.y + 1.2, t.z), camera, { cls: 'yellow' });
      if (h.kind === 'dog') sfx.bark();
    } else if (furniture && !furniture.broken) {
      const m = furniture.body.mass();
      furniture.body.applyImpulse({ x: h.dir.x * 1.2 * m, y: 0.6 * m, z: h.dir.z * 1.2 * m }, true);
      if (h.kind === 'dog') sfx.bark();
      damageFurniture(h.kind === 'dog' ? 3 : 5 * furniture.def.fragility, h.pos);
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
    } else if (e.type === 'slip') {
      popup(pick(['ESCORREGOU!', 'SOLTOU!', 'OPS!']), new THREE.Vector3(t.x, t.y + 1, t.z), camera, { cls: 'yellow' });
      sfx.release();
    }
  }

  if (!active || !furniture || furniture.broken) return;

  // Progresso, vitória e coisas que saíram do mapa
  const t = furniture.body.translation();
  const tier = tierAt(t.z);
  if (tier > run.maxTier && t.y > tier * 4 - 1) {
    run.maxTier = tier;
    popup(`TRECHO ${tier + 1}: ${TIERS[tier].name.toUpperCase()}`, null, null, { cls: 'big yellow' });
    if (TIER_LINES[tier]) setTimeout(() => chat(...TIER_LINES[tier]), 600);
  }
  const g = level.goal;
  const inside = Math.abs(t.x - g.x) < g.hx && Math.abs(t.z - g.z) < g.hz && t.y > g.y && t.y < g.y + 2.5;
  goalTimer = inside ? goalTimer + dt : 0;
  if (goalTimer > 0.6) {
    win();
    return;
  }
  if (t.y < -5) {
    lose(`O ${furniture.def.name.toLowerCase()} saiu voando do mapa.`, furniture.body, () => sfx.scream());
    return;
  }
  for (const p of players) {
    const pt = p.body.translation();
    if (pt.y < -5) {
      // Saiu do mapa: volta pra rua, perto do caminhão.
      p.resetTo(level.spawn.x, 2, level.spawn.z + 3);
    }
  }
}

// ── Câmera ─────────────────────────────────────────────────────────
const tmp = new THREE.Vector3();
function updateCamera(dt) {
  const pts = [];
  let titleView = state.mode === 'title' || state.mode === 'intro';
  if (focus) {
    const f = focus.translation ? focus.translation() : focus;
    pts.push(new THREE.Vector3(f.x, f.y, f.z));
  } else if (titleView) {
    pts.push(new THREE.Vector3(0, 13, -13));
  } else {
    for (const p of players) {
      const t = p.body.translation();
      pts.push(new THREE.Vector3(t.x, t.y, t.z));
    }
    if (furniture && !furniture.broken) {
      const t = furniture.body.translation();
      const fp = new THREE.Vector3(t.x, t.y, t.z);
      pts.push(fp, fp, fp);
    }
  }
  const c = new THREE.Vector3();
  pts.forEach((p) => c.add(p));
  if (pts.length) c.divideScalar(pts.length);
  let spread = 0;
  for (const p of pts) spread = Math.max(spread, p.distanceTo(c));
  camTarget.lerp(c, 1 - Math.exp(-4 * dt));

  let dist = THREE.MathUtils.clamp(13 + spread * 0.8, 13, 28);
  const dir = CAM_DIR.clone();
  if (titleView) {
    dist = 46;
    dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(time * 0.15) * 0.35);
  }
  tmp.copy(camTarget).addScaledVector(dir, dist);
  if (!focus) camera.position.lerp(tmp, 1 - Math.exp(-3.5 * dt));
  shake = Math.max(0, shake - dt * 1.5);
  camera.lookAt(camTarget);
  if (shake > 0) {
    camera.position.x += (Math.random() - 0.5) * shake;
    camera.position.y += (Math.random() - 0.5) * shake;
  }
  sun.position.copy(camTarget).add(new THREE.Vector3(8, 18, 12));
  sun.target.position.copy(camTarget);
}

// ── HUD ────────────────────────────────────────────────────────────
function updateHud() {
  if (!furniture) return;
  $('hud-item').textContent = furniture.def.name;
  const i = Math.max(0, furniture.integrity);
  const bar = $('hud-integrity');
  bar.style.width = i + '%';
  bar.style.background = i > 60 ? '#3fc56b' : i > 30 ? '#ffd23f' : '#ff5a5f';
  $('hud-integrity-text').textContent = `Inteiro: ${Math.round(i)}%`;
  const h = furniture.broken ? 0 : furnitureHeight();
  $('hud-height').textContent = `${Math.floor(h)} m`;
  $('hud-height-fill').style.height = Math.min(100, (h / TOP_Y) * 100) + '%';
  const best = loadRecords()[state.item]?.height || 0;
  $('hud-height-best').style.bottom = Math.min(100, (best / TOP_Y) * 100) + '%';
  $('hud-height-best').classList.toggle('hidden', best <= 0);
  const tier = furniture.broken ? 0 : tierAt(furniture.body.translation().z);
  $('hud-tier').textContent = `Trecho ${tier + 1}/8 · ${TIERS[tier].name}`;
  $('hud-falls').textContent = `Quedas: ${run.falls}`;
  $('hud-time').textContent = fmtTime(run.time);
}

// ── Loop ───────────────────────────────────────────────────────────
let readInputCache = [];
let debugInput = null; // testes automatizados podem dirigir os jogadores
let acc = 0;
let last = performance.now();
let hudTimer = 0;

function frame(now) {
  const realDt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += realDt;

  readInputCache = players.map((_, i) => {
    const d = debugInput && debugInput[i];
    if (!d) return readPlayer(i, state.playerCount);
    const out = { ...d };
    d.jump = d.grab = false; // pulos e pegadas do teste valem um quadro só
    return out;
  });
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

  if (state.mode !== 'paused') {
    acc += realDt * timeScale;
    let steps = 0;
    while (acc >= DT && steps < 4) {
      physicsStep(DT);
      acc -= DT;
      steps++;
    }
    if (steps === 4) acc = 0;
  }

  for (const p of players) {
    p.sync(realDt, time);
    // Poeirinha dos passos
    if (!p.ragdoll && p.grounded && state.mode === 'playing') {
      const v = p.body.linvel();
      p.stepDust = (p.stepDust || 0) - realDt * Math.hypot(v.x, v.z);
      if (p.stepDust <= 0) {
        p.stepDust = 1.6;
        const t = p.body.translation();
        dust(new THREE.Vector3(t.x, t.y - 0.72, t.z), 0.15, 0xd8cbb5);
      }
    }
  }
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
  level.sync(time);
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

showTitle();
requestAnimationFrame(frame);

// Ganchos para testes automatizados (?debug).
if (new URLSearchParams(location.search).has('debug')) {
  window.__game = {
    state,
    run,
    get players() { return players; },
    get furniture() { return furniture; },
    get level() { return level; },
    startRun,
    setInput(arr) {
      debugInput = arr;
    },
    // Leva o móvel e os jogadores (soltos) para (x, y, z), móvel no meio, jogadores dos lados em x.
    teleport(x, y, z) {
      for (const p of players) p.release();
      const hx = furniture.def.half[0];
      furniture.body.setTranslation({ x, y: y + furniture.def.half[1] + 0.05, z }, true);
      furniture.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      furniture.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      furniture.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      furniture.prevVel = { x: 0, y: 0, z: 0 };
      furniture.fall.peak = y;
      furniture.grace = 0.5;
      players.forEach((p, i) => {
        p.resetTo(x + (i ? 1 : -1) * (hx + 0.85), y + 0.8, z);
        p.fall.peak = y;
      });
    },
  };
}
