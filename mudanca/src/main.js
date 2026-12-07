import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { buildLevel, TIERS, TOP_Y, tierAt } from './level.js';
import { Player } from './player.js';
import { FURNITURE, art, createFurniture, ghostMesh } from './furniture.js';
import { readPlayer, endFrame, onKey } from './input.js';
import { sfx, unlockAudio, setMuted, setSfxListener } from './audio.js';
import { initFx, clearFx, updateFx, dust, confetti, windStreaks, popup, splat, setFxLogger } from './fx.js';
import { load, save, addMoney, bump, loadGhost, saveGhost } from './progress.js';
import { ACHIEVEMENTS, achById, achProgress } from './achievements.js';
import { HATS, PATTERNS, COLORS, TOOLS, MAX_TOOLS, tuneFor, damageFactor, itemId } from './shop.js';
import { MODIFIERS, dailyFor, streak } from './daily.js';
import { createEnvironment } from './env.js';
import { GhostRecorder, GhostPlayer } from './ghost.js';
import { Recorder, Replay } from './replay.js';
import { initTouch, touch } from './touch.js';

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
scene.fog = new THREE.Fog(0xcfe9ff, 70, 160);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
const hemi = new THREE.HemisphereLight(0xdff1ff, 0x8a6a4a, 1.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe2b8, 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 80 });
sun.shadow.bias = -0.0005;
scene.add(sun);
scene.add(sun.target);
initFx(scene);
const env = createEnvironment(scene, hemi, sun, sfx);
env.apply({});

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

// ── Constantes e textos ────────────────────────────────────────────
const DT = 1 / 60;
// Câmera de frente pro morro, um pouco de lado; controles alinhados ao mundo
// (A/D anda pelo trecho, W vai pro fundo/trecho de cima).
const CAM_DIR = new THREE.Vector3(0.2, 0.62, 1).normalize();
const FWD = new THREE.Vector3(0, 0, -1);
const RIGHT = new THREE.Vector3(1, 0, 0);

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
const REPLAY_JOKES = ['o Seu Jurandir viu tudo', 'vai descontar do salário', 'ninguém filmou (filmaram)', 'a Dona Cleide ouviu lá de cima', 'e ainda faltava um tantão'];

// Frases com o nome do móvel no meio, no gênero certo
const the = (id, cap = false) => `${art(FURNITURE[id], cap)} ${FURNITURE[id].short}`; // "o sofá", "A geladeira"
const thisOne = (id) => `${FURNITURE[id].g === 'f' ? 'ESSA' : 'ESSE'} ${FURNITURE[id].short.toUpperCase()}`;
const mine = (id) => `${FURNITURE[id].g === 'f' ? 'minha' : 'meu'} ${FURNITURE[id].short}`;
const ITEM_TEXT = {
  aquario: { broke: 'virou farofa (os peixinhos foram pro balde)' },
  colchao: { broke: 'rasgou e virou nuvem de espuma' },
  louca: { broke: 'virou caco' },
  guarda: { broke: 'virou lenha' },
  tv: { broke: 'explodiu em mil pedacinhos de tubo' },
  gato: { subject: 'A caixa do Paçoca', broke: 'virou farofa (o Paçoca tá bem, saiu andando)', carry: 'o Paçoca (na caixinha dele)' },
};
const GENERIC_DAMAGE = [
  (id) => [CLIENT, `${thisOne(id)} ERA DA MINHA AVÓ!`],
  (id) => [BOSS, `Arranhou ${the(id)}? Arranhou não. Arranhou não, né?`],
  (id) => [CLIENT, `Cuidado com ${mine(id)}!!`],
];
const ITEM_DAMAGE = {
  aquario: [[CLIENT, 'OS PEIXINHOS!!']],
  piano: [[CLIENT, 'Depois tem que afinar, viu?']],
  louca: [[CLIENT, 'É A PORCELANA DA MINHA MÃE!!'], [BOSS, 'Prato quebrado sai do seu salário. Por unidade.']],
  tv: [[CLIENT, 'Essa TV ainda pega a novela!!'], [BOSS, 'Dá um tapa do lado que ela volta.']],
  guarda: [[CLIENT, 'Esse guarda-roupa veio de Minas na carroceria!']],
  colchao: [[BOSS, 'Colchão não quebra. Mas suja. Não suja.']],
  gato: [[CLIENT, 'O PAÇOCA TÁ AÍ DENTRO!!'], [CLIENT, 'Devagar que ele enjoa!']],
};
function damageLine(id) {
  const own = ITEM_DAMAGE[id] || [];
  if (id === 'gato' || (own.length && Math.random() < 0.6)) return pick(own);
  return pick(GENERIC_DAMAGE)(id);
}

const fmt = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
const fmtTime = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const fmtM = (m) => m.toFixed(m < 10 ? 1 : 0).replace('.', ',');
const $ = (id) => document.getElementById(id);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// ── Estado ─────────────────────────────────────────────────────────
const SAVE = load();
setMuted(SAVE.settings.muted);
const coarse = window.matchMedia?.('(pointer: coarse)').matches;

const state = {
  // intro | title | shop | ach | playing | paused | falling | replay | win | lose
  mode: 'title',
  playerCount: coarse ? 1 : 2,
  item: 'sofa',
  daily: null, // desafio de hoje, quando é ele que está sendo jogado
  shopPlayer: 0,
};
const run = { time: 0, falls: 0, biggestFall: 0, maxTier: 0, maxHeight: 0, catCatches: 0, limit: 0, warned: false };

let world = null;
let root = null;
let level = null;
let players = [];
let npc = null;
let furniture = null;
let debris = [];
let pending = [];
let runMods = new Set();
let gravity = -16;
let toolDamage = 1;
let toolTough = 1;
let freshWorld = false;
let goalTimer = 0;
let goalNag = 0;
let wind = { t: 5, active: 0 };
let timeScale = 1;
let focus = null;
let shake = 0;
let time = 0; // relógio de verdade
let simTime = 0; // relógio da física
let lastDamagePopup = -1;
let lastChat = -10;
let lastDamageLine = -20;
let lastMeowPopup = -5;
let loseInfo = null;
let loseTimer = 0;
let ghostRec = null;
let ghostPlayer = null;
let ghostObj = null;
let clips = { last: null, best: null, lose: null };
let pendingClips = [];
let lastMarkS = [0, 0, 0];
let afterVideoScreen = null;
const camTarget = new THREE.Vector3(0, 12, -10);

// ── Replay ─────────────────────────────────────────────────────────
const recorder = new Recorder();
const rayFlags = RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS;
const replay = new Replay({
  scene,
  camera,
  camDir: CAM_DIR,
  raycast(from, dir, max) {
    if (!world) return null;
    const hit = world.castRay(new RAPIER.Ray({ x: from.x, y: from.y, z: from.z }, { x: dir.x, y: dir.y, z: dir.z }), max, true, rayFlags);
    return hit ? hit.timeOfImpact : null;
  },
});
const logging = () => state.mode === 'playing' || state.mode === 'falling' || state.mode === 'win';
setSfxListener((name, args) => {
  if (logging()) recorder.log(simTime, 'sfx', name, args);
});
setFxLogger((name, args) => {
  if (logging()) recorder.log(simTime, 'fx', name, args);
});

// ── Mensagens de celular e avisos ──────────────────────────────────
function chat(who, text) {
  const box = $('chat');
  const m = el('div', 'msg' + (who === CLIENT ? ' client' : ''));
  m.append(el('b', null, who), el('div', null, text));
  box.appendChild(m);
  while (box.children.length > 3) box.firstChild.remove();
  sfx.ping();
  setTimeout(() => m.classList.add('out'), 5000);
  setTimeout(() => m.remove(), 5600);
  lastChat = time;
}

function toast(kicker, title, detail, icon = '🏆') {
  const t = el('div', 'toast');
  const body = el('div');
  body.append(el('small', null, kicker), el('b', null, title), el('span', null, detail));
  t.append(el('div', 'toast-icon', icon), body);
  $('toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), 3800);
  setTimeout(() => t.remove(), 4400);
}

function unlock(id) {
  if (SAVE.ach[id]) return;
  const a = achById(id);
  if (!a) return;
  SAVE.ach[id] = Date.now();
  save();
  if (a.reward) addMoney(a.reward);
  toast('CONQUISTA', a.name, a.reward ? `+${fmt(a.reward)} na carteira` : a.desc);
  sfx.achievement();
  checkMoneyAch();
}
function checkMoneyAch() {
  if (SAVE.earned >= 30000) unlock('patrao');
}
function stat(name) {
  const v = bump(name);
  if (name === 'dog' && v >= 10) unlock('caramelo');
  if (name === 'melon' && v >= 10) unlock('melancia');
}

// ── Montagem da partida ────────────────────────────────────────────
function buildRun() {
  if (replay.active) replay.finish(true);
  if (world) world.free();
  if (root) scene.remove(root);
  clearFx();
  $('popups').innerHTML = '';
  $('chat').innerHTML = '';
  root = new THREE.Group();
  scene.add(root);

  runMods = new Set(state.daily ? state.daily.mods : []);
  const has = (m) => runMods.has(m);
  gravity = has('lua') ? -8 : -16;
  world = new RAPIER.World({ x: 0, y: gravity, z: 0 });
  world.timestep = DT;
  world.numSolverIterations = 8;
  env.apply({ night: has('noite'), rainy: has('chuva') });

  level = buildLevel(RAPIER, world, root, {
    night: has('noite'),
    dogs: has('cachorrada') ? [0, 2, 4] : [0],
    melonRate: has('melancia') ? 2.4 : 1,
    melonTiers: has('melancia') ? 3 : 2,
  });
  const sp = level.spawn;
  const massScale = (state.playerCount === 1 ? 0.65 : 1) * (has('pesado') ? 1.5 : 1);
  furniture = createFurniture(RAPIER, world, root, state.item, { x: sp.x, y: 0, z: sp.z }, { massScale });
  if (has('chuva')) furniture.setFriction(0.4);
  furniture.fall = { falling: false, peak: 0 };
  furniture.lastHit = -1;
  toolDamage = damageFactor(SAVE.tools);
  toolTough = 1 / toolDamage;
  players = [];
  makePlayers(state.playerCount);
  npc = new Player(RAPIER, world, root, { index: 2, name: CLIENT, look: { color: 0x59e08a, pattern: 'florida', hat: 'bone', hatColor: 0xff5a5f }, position: level.clientPos });

  debris = [];
  goalTimer = 0;
  goalNag = 0;
  wind = { t: has('ventania') ? 3 : 5, active: 0 };
  timeScale = 1;
  focus = null;
  shake = 0;
  simTime = 0;
  lastDamagePopup = -1;
  lastDamageLine = -20;
  Object.assign(run, { time: 0, falls: 0, biggestFall: 0, maxTier: 0, maxHeight: 0, catCatches: 0, limit: has('pressa') ? state.daily.limit : 0, warned: false });
  recorder.reset();
  clips = { last: null, best: null, lose: null };
  pendingClips = [];
  loseInfo = null;

  // Fantasma do recorde (só no jogo normal)
  ghostRec = state.daily ? null : new GhostRecorder();
  ghostPlayer = null;
  ghostObj = null;
  const g = !state.daily && SAVE.settings.ghost ? loadGhost(state.item) : null;
  if (g) {
    ghostObj = ghostMesh(furniture);
    ghostObj.visible = false;
    root.add(ghostObj);
    ghostPlayer = new GhostPlayer(g, ghostObj);
  }

  camTarget.set(sp.x + 4, 2, sp.z);
  camera.position.copy(camTarget).addScaledVector(CAM_DIR, 14);
  freshWorld = true;
  updateHud();
}

// Cria (ou recria, quando troca a roupa na lojinha) os jogadores ao lado do móvel.
function makePlayers(count) {
  for (const p of players) p.dispose();
  const sp = level.spawn;
  const hx = furniture.def.half[0];
  const xs = count === 1 ? [-(hx + 0.85)] : [-(hx + 0.85), hx + 0.85];
  const tune = tuneFor(SAVE.tools, runMods.has('chuva') ? { groundForce: 0.5, speed: 0.95 } : {});
  players = xs.map((dx, i) => {
    const p = new Player(RAPIER, world, root, { index: i, name: `Jogador ${i + 1}`, look: SAVE.looks[i], position: { x: sp.x + dx, y: 0, z: sp.z }, tune });
    p.fall = { falling: false, peak: 0 };
    if (runMods.has('noite')) p.addLantern();
    return p;
  });
  pending = players.map(() => ({ jump: false, grab: false }));
}

// ── Telas ──────────────────────────────────────────────────────────
const SCREENS = ['screen-intro', 'screen-title', 'screen-win', 'screen-lose', 'screen-pause', 'screen-shop', 'screen-ach', 'screen-video'];
let currentScreen = null;
function show(id) {
  currentScreen = id;
  for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id);
  const inRun = state.mode === 'playing' || state.mode === 'falling' || state.mode === 'paused';
  $('hud').classList.toggle('hidden', !inRun);
  $('chat').classList.toggle('hidden', state.mode === 'replay');
}

function buildItemGrid() {
  const grid = $('item-grid');
  grid.innerHTML = '';
  for (const [id, def] of Object.entries(FURNITURE)) {
    const b = el('button');
    b.dataset.item = id;
    b.append(el('span', null, def.name), el('small', null, def.hint));
    b.addEventListener('click', () => {
      sfx.click();
      state.item = id;
      refreshTitle();
    });
    grid.appendChild(b);
  }
}

let today = dailyFor();
function refreshTitle() {
  for (const b of document.querySelectorAll('[data-item]')) {
    const id = b.dataset.item;
    b.classList.toggle('selected', id === state.item);
    b.classList.toggle('done', !!SAVE.delivered[id]);
    const r = SAVE.records[id];
    b.querySelector('small').textContent = r?.time ? `recorde ${fmtTime(r.time)}` : r?.height ? `máx. ${Math.floor(r.height)} m` : FURNITURE[id].hint;
  }
  for (const b of document.querySelectorAll('[data-players]')) b.classList.toggle('selected', Number(b.dataset.players) === state.playerCount);
  $('title-wallet').textContent = fmt(SAVE.wallet);
  $('ach-count').textContent = `${Object.keys(SAVE.ach).length}/${ACHIEVEMENTS.length}`;
  $('btn-mute').textContent = SAVE.settings.muted ? '🔇' : '🔊';
  $('btn-ghost').textContent = `👻 Fantasma do recorde: ${SAVE.settings.ghost ? 'ligado' : 'desligado'}`;
  // Desafio do dia
  today = dailyFor();
  $('daily-item').textContent = FURNITURE[today.item].name;
  const mods = $('daily-mods');
  mods.innerHTML = '';
  for (const m of today.mods) {
    const d = MODIFIERS[m];
    const chip = el('div', 'mod-chip');
    chip.append(el('b', null, `${d.icon} ${d.name}`), el('span', null, m === 'pressa' ? `Entrega em ${Math.round(today.limit / 60)} min.` : d.desc));
    mods.appendChild(chip);
  }
  const done = SAVE.daily[today.key];
  $('daily-status').textContent = done?.done ? `Feito hoje em ${fmtTime(done.time)} ✓` : done?.height ? `Hoje: chegou a ${Math.floor(done.height)} m` : 'Ainda não feito hoje';
  const st = streak(SAVE.daily);
  $('daily-streak').textContent = st > 1 ? `🔥 ${st} dias seguidos` : '';
}

function showTitle() {
  state.mode = 'title';
  state.daily = null;
  if (!freshWorld || runMods.size) buildRun();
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
  freshWorld = false;
  state.mode = 'playing';
  show(null);
  bump('runs');
  // Regras do desafio no topo da tela
  const hm = $('hud-mods');
  hm.innerHTML = '';
  if (state.daily) {
    for (const m of state.daily.mods) hm.appendChild(el('div', 'mod-pill', `${MODIFIERS[m].icon} ${MODIFIERS[m].name}`));
  }
  popup('SOBE!', null, null, { cls: 'big yellow' });
  const tx = ITEM_TEXT[state.item] || {};
  setTimeout(() => chat(BOSS, `Leva ${tx.carry || the(state.item)} lá no alto do morro. Quebrou, pagou.`), 700);
  if (state.daily) {
    const names = state.daily.mods.map((m) => MODIFIERS[m].name.toLowerCase()).join(' e ');
    setTimeout(() => chat(BOSS, `Serviço especial de hoje: ${names}. Paga em dobro.`), 2600);
    if (run.limit) setTimeout(() => chat(CLIENT, `A novela começa em ${Math.round(run.limit / 60)} minutos, hein!`), 4800);
  }
  if (ghostPlayer) setTimeout(() => popup(`👻 FANTASMA DO RECORDE: ${fmtTime(ghostPlayer.g.time)}`, null, null, { cls: 'yellow', offsetY: 70 }), 1300);
}

function startDaily() {
  state.daily = dailyFor();
  state.item = state.daily.item;
  if (!SAVE.settings.seenIntro) showIntro();
  else startRun();
}

function togglePause() {
  if (state.mode === 'playing') {
    state.mode = 'paused';
    $('btn-pause-replay').classList.toggle('hidden', !clips.last);
    $('btn-pause-mute').textContent = `Som: ${SAVE.settings.muted ? 'desligado' : 'ligado'}`;
    show('screen-pause');
  } else if (state.mode === 'paused') {
    state.mode = 'playing';
    show(null);
  }
}

function toggleMute() {
  SAVE.settings.muted = !SAVE.settings.muted;
  setMuted(SAVE.settings.muted);
  save();
  $('btn-mute').textContent = SAVE.settings.muted ? '🔇' : '🔊';
  $('btn-pause-mute').textContent = `Som: ${SAVE.settings.muted ? 'desligado' : 'ligado'}`;
}

// ── Lojinha ────────────────────────────────────────────────────────
function openShop() {
  unlockAudio();
  state.mode = 'shop';
  if (players.length < 2) makePlayers(2);
  renderShop();
  show('screen-shop');
}
function closeShop() {
  makePlayers(state.playerCount);
  state.mode = 'title';
  refreshTitle();
  show('screen-title');
}

let shopNote = '';
function shopMsg(text) {
  shopNote = text;
  $('shop-msg').textContent = text;
}

// Compra (se ainda não tem) e usa. Devolve false se não tinha dinheiro.
function buyOrUse(kind, item, apply) {
  const id = itemId(kind, item.id);
  const owned = item.price === 0 || SAVE.owned.includes(id);
  if (!owned) {
    if (SAVE.wallet < item.price) {
      sfx.release();
      shopMsg(`Falta ${fmt(item.price - SAVE.wallet)} pra ${item.name.toLowerCase()}. Bora fazer mais mudança!`);
      return false;
    }
    SAVE.wallet -= item.price;
    SAVE.owned.push(id);
    sfx.cash();
    shopMsg(`Comprou: ${item.name}!`);
  } else {
    sfx.click();
  }
  apply();
  save();
  return true;
}

function swatch(color, selected, onClick) {
  const b = el('button', 'swatch' + (selected ? ' selected' : ''));
  b.style.background = '#' + color.toString(16).padStart(6, '0');
  b.setAttribute('aria-label', 'cor');
  b.addEventListener('click', onClick);
  return b;
}

function shopItem(name, status, { using = false, locked = false, cant = false } = {}) {
  const b = el('button', 'shop-item' + (using ? ' selected' : '') + (locked ? ' locked' : '') + (cant ? ' cant' : ''));
  b.append(el('span', null, name), el('small', null, status));
  return b;
}

function renderShop() {
  const i = state.shopPlayer;
  const look = SAVE.looks[i];
  $('shop-wallet').textContent = fmt(SAVE.wallet);
  $('shop-msg').textContent = shopNote;
  for (const b of document.querySelectorAll('[data-shop-player]')) b.classList.toggle('selected', Number(b.dataset.shopPlayer) === i);
  const refresh = () => {
    makePlayers(2);
    renderShop();
  };
  const owns = (kind, it) => it.price === 0 || SAVE.owned.includes(itemId(kind, it.id));

  const hats = $('shop-hats');
  hats.innerHTML = '';
  for (const h of HATS) {
    const owned = owns('hat', h);
    const b = shopItem(h.name, look.hat === h.id ? 'usando' : owned ? 'usar' : fmt(h.price), { using: look.hat === h.id, locked: !owned, cant: !owned && SAVE.wallet < h.price });
    b.addEventListener('click', () => buyOrUse('hat', h, () => (look.hat = h.id)) && refresh());
    hats.appendChild(b);
  }
  const colors = $('shop-colors');
  colors.innerHTML = '';
  for (const c of COLORS) colors.appendChild(swatch(c, look.color === c, () => { sfx.click(); look.color = c; save(); refresh(); }));
  const pats = $('shop-patterns');
  pats.innerHTML = '';
  for (const p of PATTERNS) {
    const owned = owns('pattern', p);
    const b = shopItem(p.name, look.pattern === p.id ? 'usando' : owned ? 'usar' : fmt(p.price), { using: look.pattern === p.id, locked: !owned, cant: !owned && SAVE.wallet < p.price });
    b.addEventListener('click', () => buyOrUse('pattern', p, () => (look.pattern = p.id)) && refresh());
    pats.appendChild(b);
  }
  const hc = $('shop-hatcolors');
  hc.innerHTML = '';
  for (const c of COLORS) hc.appendChild(swatch(c, look.hatColor === c, () => { sfx.click(); look.hatColor = c; save(); refresh(); }));

  const tools = $('shop-tools');
  tools.innerHTML = '';
  $('shop-tools-count').textContent = `${SAVE.tools.length}/${MAX_TOOLS} no cinto`;
  for (const t of TOOLS) {
    const owned = SAVE.owned.includes(itemId('tool', t.id));
    const on = SAVE.tools.includes(t.id);
    const row = el('div', 'tool' + (on ? ' on' : ''));
    const info = el('div');
    info.append(el('b', null, t.name), el('span', null, t.desc));
    const b = el('button', on ? 'selected' : owned ? '' : SAVE.wallet < t.price ? 'cant' : '', on ? 'No cinto ✓' : owned ? 'Pôr no cinto' : fmt(t.price));
    b.addEventListener('click', () => {
      if (on) {
        sfx.click();
        SAVE.tools = SAVE.tools.filter((x) => x !== t.id);
        save();
        shopMsg(`${t.name} saiu do cinto.`);
        renderShop();
        return;
      }
      if (owned && SAVE.tools.length >= MAX_TOOLS) {
        sfx.release();
        shopMsg('O cinto só tem 2 espaços. Tira uma ferramenta primeiro.');
        return;
      }
      const ok = buyOrUse('tool', t, () => {
        if (SAVE.tools.length < MAX_TOOLS) SAVE.tools.push(t.id);
      });
      if (ok && SAVE.tools.length >= MAX_TOOLS && !SAVE.tools.includes(t.id)) shopMsg(`Comprou: ${t.name}! (o cinto tá cheio, troca quando quiser)`);
      renderShop();
    });
    row.append(info, b);
    tools.appendChild(row);
  }
}

// ── Conquistas ─────────────────────────────────────────────────────
function openAch() {
  state.mode = 'ach';
  const list = $('ach-list');
  list.innerHTML = '';
  let total = 0;
  for (const a of ACHIEVEMENTS) {
    const done = !!SAVE.ach[a.id];
    if (done) total += a.reward;
    const row = el('div', 'ach' + (done ? ' done' : ''));
    row.appendChild(el('div', 'ach-icon', done ? '🏆' : '🔒'));
    const info = el('div', 'ach-info');
    info.append(el('b', null, a.name), el('span', null, a.desc));
    const pr = achProgress(a, SAVE);
    if (pr && !done) {
      const bar = el('div', 'ach-bar');
      const fill = el('div');
      fill.style.width = (pr.value / pr.goal) * 100 + '%';
      bar.appendChild(fill);
      info.append(bar, el('small', null, `${Math.floor(pr.value).toLocaleString('pt-BR')} / ${pr.goal.toLocaleString('pt-BR')}`));
    }
    row.append(info, el('div', 'ach-reward', done ? '✓' : `+${fmt(a.reward)}`));
    list.appendChild(row);
  }
  $('ach-summary').textContent = `${Object.keys(SAVE.ach).length} de ${ACHIEVEMENTS.length} · bônus ganho: ${fmt(total)}`;
  show('screen-ach');
}

// ── Botões ─────────────────────────────────────────────────────────
buildItemGrid();
document.querySelectorAll('[data-players]').forEach((b) =>
  b.addEventListener('click', () => {
    sfx.click();
    state.playerCount = Number(b.dataset.players);
    makePlayers(state.playerCount);
    refreshTitle();
  }),
);
document.querySelectorAll('[data-shop-player]').forEach((b) =>
  b.addEventListener('click', () => {
    sfx.click();
    state.shopPlayer = Number(b.dataset.shopPlayer);
    renderShop();
  }),
);
const click = (id, fn) => $(id).addEventListener('click', fn);
click('btn-start', () => {
  unlockAudio();
  state.daily = null;
  if (!SAVE.settings.seenIntro) showIntro();
  else startRun();
});
click('btn-daily', () => {
  unlockAudio();
  startDaily();
});
click('btn-intro-next', () => {
  if (introPage < 2) {
    introPage++;
    renderIntro();
  } else {
    SAVE.settings.seenIntro = true;
    save();
    startRun();
  }
});
click('btn-intro-skip', () => {
  SAVE.settings.seenIntro = true;
  save();
  startRun();
});
click('btn-win-again', () => {
  if (state.daily) state.daily = dailyFor();
  startRun();
});
click('btn-win-menu', showTitle);
click('btn-retry', () => {
  if (state.daily) state.daily = dailyFor();
  startRun();
});
click('btn-lose-menu', showTitle);
click('btn-resume', togglePause);
click('btn-restart', startRun);
click('btn-pause-menu', showTitle);
click('btn-pause-mute', toggleMute);
click('btn-mute', () => {
  unlockAudio();
  toggleMute();
});
click('btn-ghost', () => {
  SAVE.settings.ghost = !SAVE.settings.ghost;
  save();
  refreshTitle();
});
click('btn-shop', openShop);
click('btn-shop-back', closeShop);
click('btn-ach', openAch);
click('btn-ach-back', showTitle);
click('btn-replay-skip', () => replay.skip());
click('replay-canvas', () => {
  if (!replay.recording) replay.skip();
});
click('btn-lose-replay', () => clips.lose && playClip(clips.lose, { back: 'screen-lose' }));
click('btn-lose-video', () => clips.lose && playClip(clips.lose, { back: 'screen-lose', record: true }));
click('btn-win-replay', () => clips.best && playClip(clips.best, { back: 'screen-win' }));
click('btn-win-video', () => clips.best && playClip(clips.best, { back: 'screen-win', record: true }));
click('btn-pause-replay', () => clips.last && playClip(clips.last, { back: 'screen-pause' }));
click('btn-video-close', () => {
  const v = $('video-preview');
  v.pause();
  show(afterVideoScreen);
});
onKey('Escape', () => {
  if (replay.active && !replay.recording) replay.skip();
  else togglePause();
});
onKey('KeyP', togglePause);
onKey('KeyM', toggleMute);
window.addEventListener('keydown', (e) => {
  if (replay.active && !replay.recording && !['Escape', 'KeyM'].includes(e.code)) replay.skip();
});
initTouch({ onPause: togglePause });

// ── Replay: tocar e gravar vídeo ───────────────────────────────────
function liveRoots() {
  const out = [];
  for (const p of players) out.push(...p.visualRoots());
  if (npc) out.push(...npc.visualRoots());
  if (furniture && !furniture.broken) out.push(...furniture.visualRoots());
  for (const d of debris) out.push(d.mesh);
  if (level) out.push(...level.visualRoots());
  return out;
}

function marks() {
  let s = null;
  if (furniture && !furniture.broken) {
    const t = furniture.body.translation();
    s = [t.x, t.y, t.z];
  } else {
    let n = 0;
    let x = 0;
    let y = 0;
    let z = 0;
    for (const d of debris) {
      if (d.step || !d.body.isValid()) continue;
      const t = d.body.translation();
      x += t.x;
      y += t.y;
      z += t.z;
      n++;
    }
    if (n) s = [x / n, y / n, z / n];
  }
  if (s) lastMarkS = s;
  else s = lastMarkS;
  return {
    s,
    p: players.map((p) => {
      const t = p.body.translation();
      return [t.x, t.y, t.z];
    }),
  };
}

// back: tela pra voltar no fim; record: grava vídeo
function playClip(clip, { back = null, record = false, onDone = null } = {}) {
  const prevMode = state.mode;
  state.mode = 'replay';
  show(null);
  const skip = $('btn-replay-skip');
  skip.textContent = record ? 'Cancelar gravação' : 'Pular ▶▶';
  skip.classList.remove('hidden');
  replay.start(clip, {
    liveRoots: liveRoots(),
    endCard: clip.endCard,
    record,
    onEnd: () => {
      skip.classList.add('hidden');
      state.mode = prevMode === 'replay' ? 'lose' : prevMode;
      if (onDone) onDone();
      else show(back);
    },
    onVideo: (blob, ext) => showVideo(blob, ext, back),
  });
}

let videoUrl = null;
function showVideo(blob, ext, back) {
  if (videoUrl) URL.revokeObjectURL(videoUrl);
  videoUrl = URL.createObjectURL(blob);
  afterVideoScreen = back;
  const v = $('video-preview');
  v.src = videoUrl;
  v.play().catch(() => {});
  const name = `mudanca-no-morro-${Date.now().toString(36)}.${ext}`;
  const file = new File([blob], name, { type: blob.type });
  const share = $('btn-video-share');
  const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  share.classList.toggle('hidden', !canShare);
  share.onclick = () => navigator.share({ files: [file], title: 'Mudança no Morro', text: 'Olha o tombo que eu levei subindo o morro 😂' }).catch(() => {});
  const dl = $('btn-video-download');
  dl.href = videoUrl;
  dl.download = name;
  $('video-note').textContent = ext === 'mp4' ? 'Vídeo em MP4, pronto pro zap.' : 'Vídeo em WebM (abre no navegador e no WhatsApp Web).';
  show('screen-video');
}

// ── Regras ─────────────────────────────────────────────────────────
function furnitureHeight() {
  return Math.max(0, furniture.body.translation().y - furniture.def.half[1]);
}

function pay() {
  return Math.round((furniture.def.value * 3 * Math.max(0, furniture.integrity)) / 100 / 10) * 10;
}

function saveBest({ height = 0, time: t = 0 }) {
  if (state.daily) {
    const r = SAVE.daily[state.daily.key] || {};
    if (height > (r.height || 0)) r.height = height;
    SAVE.daily[state.daily.key] = r;
    save();
    return false;
  }
  const r = SAVE.records[state.item] || {};
  let newRecord = false;
  if (height > (r.height || 0)) r.height = height;
  if (t && (!r.time || t < r.time)) {
    r.time = t;
    newRecord = true;
  }
  SAVE.records[state.item] = r;
  save();
  return newRecord;
}

function lose(reason, focusObj, sound, { replay: wantReplay = true } = {}) {
  if (state.mode !== 'playing') return;
  state.mode = 'falling';
  loseInfo = { reason, at: simTime, replay: wantReplay };
  loseTimer = 0;
  timeScale = 0.35;
  focus = focusObj;
  shake = 0.6;
  sound();
  popup(pick(['NÃÃÃO!', 'XIII...', 'DEU RUIM!', 'JÁ ERA!']), null, null, { cls: 'big red' });
  $('lose-reason').textContent = reason;
  $('lose-stats').textContent = `Chegou a ${Math.floor(run.maxHeight)} m de ${TOP_Y} m · ${run.falls} queda${run.falls === 1 ? '' : 's'} · ${fmtTime(run.time)}`;
  saveBest({ height: run.maxHeight });
  if (run.maxTier >= 7) unlock('natrave');
}

// Depois da câmera lenta: replay automático (pulável) e a tela de derrota.
function finishLose() {
  state.mode = 'lose';
  timeScale = 1;
  const clip = loseInfo.replay
    ? recorder.clip(loseInfo.at - 5.5, simTime, { impact: loseInfo.at, subject: 'f', endCard: { title: 'PERDEU TUDO', subtitle: loseInfo.reason, color: '#ff5a5f' } })
    : null;
  clips.lose = clip;
  $('lose-replay-row').classList.toggle('hidden', !clip);
  $('btn-lose-video').classList.toggle('hidden', !replay.canRecord);
  const showLose = () => {
    state.mode = 'lose';
    show('screen-lose');
    sfx.sadTrombone();
  };
  if (clip) {
    // O automático começa mais perto da pancada (o vídeo pega um pouco mais)
    const short = { ...clip, frames: clip.frames.filter((f) => f.t >= loseInfo.at - 3.2) };
    short.t0 = short.frames[0].t;
    short.events = clip.events.filter((e) => e.t >= short.t0);
    playClip(short, { onDone: showLose });
  } else showLose();
}

function win() {
  state.mode = 'win';
  const def = furniture.def;
  const id = state.item;
  const d = furniture.onDeliver();
  const ft = furniture.body.translation();
  if (d?.lost) {
    furniture.integrity = Math.max(0, furniture.integrity - d.amount);
    popup(`${d.lost} ${d.lost === 1 ? 'PEÇA FICOU' : 'PEÇAS FICARAM'} PELO CAMINHO`, new THREE.Vector3(ft.x, ft.y + 1.5, ft.z), camera, { cls: 'red', offsetY: -60 });
  }
  const i = Math.max(0, furniture.integrity);
  const base = pay();
  const mult = state.daily ? 2 : 1;
  const earned = base * mult;
  addMoney(earned);
  confetti(new THREE.Vector3(level.goal.x, level.goal.y + 0.5, level.goal.z));
  sfx.win();
  setTimeout(() => sfx.coin(), 500);
  popup(`+${fmt(earned)}`, new THREE.Vector3(ft.x, ft.y + 1, ft.z), camera, { cls: 'big green' });
  npc.body.setLinvel({ x: 0, y: 5, z: 0 }, true);

  let isRecord = false;
  if (state.daily) {
    const r = SAVE.daily[state.daily.key] || {};
    r.done = true;
    r.height = TOP_Y;
    if (!r.time || run.time < r.time) r.time = run.time;
    SAVE.daily[state.daily.key] = r;
    save();
  } else {
    isRecord = saveBest({ height: TOP_Y, time: run.time });
    if (isRecord && ghostRec) saveGhost(id, ghostRec.export(run.time));
  }
  SAVE.delivered[id] = (SAVE.delivered[id] || 0) + 1;
  save();

  // Conquistas da entrega
  unlock('primeira');
  if (run.falls === 0) unlock('semqueda');
  if (i >= 99.5) unlock('intacto');
  if (run.time < 180) unlock('rapido');
  if (id === 'piano') unlock('piano');
  if (id === 'piano' && state.playerCount === 1) unlock('pianosolo');
  if (id === 'aquario' && i > 80) unlock('aquario');
  if (id === 'louca' && d && d.intact === d.total) unlock('louca');
  if (id === 'gato' && run.catCatches >= 3) unlock('gato');
  if (id === 'guarda' && furniture.doors.every((x) => !x.attached)) unlock('semporta');
  if (id === 'tv' && i > 50) unlock('tv');
  if (state.daily) unlock('diario');
  if (Object.keys(SAVE.delivered).length >= Object.keys(FURNITURE).length) unlock('todos');
  checkMoneyAch();

  let line = i > 85 ? 'PERFEITO! Vou indicar pra todo mundo da rua!' : i > 50 ? 'Tá... ok. Tem um amassadinho aqui, ó.' : 'TÁ TODO AMASSADO!! Mas pelo menos chegou.';
  if (id === 'gato' && furniture.cat.escapes > 0) line = `O Paçoca chegou! Meio tonto, mas chegou. (fugiu ${furniture.cat.escapes} ${furniture.cat.escapes === 1 ? 'vez' : 'vezes'}, eu contei)`;
  if (id === 'guarda' && furniture.doors.every((x) => !x.attached)) line = 'Cadê as portas do meu guarda-roupa?? CADÊ??';
  $('win-line').textContent = `${CLIENT}: "${line}"`;
  $('win-stats').innerHTML = '';
  const rows = [
    ['Tempo', fmtTime(run.time) + (isRecord ? ' · RECORDE!' : '')],
    ['Quedas', String(run.falls)],
    ['Maior queda', `${fmtM(run.biggestFall)} m`],
    [id === 'gato' ? 'Caixa do Paçoca inteira' : `${def.name} inteir${art(def)}`, `${Math.round(i)}%`],
  ];
  if (d && id === 'louca') rows.push(['Peças inteiras', `${d.intact} de ${d.total}`]);
  if (id === 'gato') rows.push(['Fugas do Paçoca', String(furniture.cat.escapes)]);
  if (id === 'guarda') rows.push(['Portas', `${furniture.doors.filter((x) => x.attached).length} de 2`]);
  rows.push(['Pagamento', fmt(earned) + (mult > 1 ? ' (desafio: x2)' : '')], ['Carteira', fmt(SAVE.wallet)]);
  for (const [k, v] of rows) {
    const row = el('div');
    row.append(el('span', null, k), el('b', null, v));
    $('win-stats').appendChild(row);
  }
  $('win-replay-row').classList.toggle('hidden', !clips.best);
  $('btn-win-video').classList.toggle('hidden', !replay.canRecord);
  ghostRec = null;
  setTimeout(() => {
    if (state.mode === 'win') show('screen-win');
  }, 2000);
}

// Derruba o jogador (vira boneco de pano) com um tranco de `speed` m/s na direção `dir`.
function knockPlayer(p, dir, speed, events) {
  const m = 48;
  p.knock(events, { x: dir.x * speed * m, y: 3.5 * m, z: dir.z * speed * m });
}

function damageFurniture(amount, pos, events, { sound = 'thud', label = null } = {}) {
  if (!furniture || furniture.broken) return;
  if (sound === 'thud') amount *= toolDamage;
  furniture.integrity -= amount;
  shake = Math.max(shake, Math.min(0.5, amount / 30));
  if (sound === 'thud') sfx.thud(amount / 20);
  else if (sound === 'glass') sfx.glass();
  furniture.onHit(amount, events);
  if (furniture.id === 'tv' && amount > 1) sfx.tvStatic();
  if (label || simTime - lastDamagePopup > 0.25) {
    lastDamagePopup = simTime;
    popup(label || `-${Math.max(1, Math.round(amount))}%`, pos, camera, { cls: 'red' });
    if (!label && amount > 10) popup(pick(['CRASH!', 'PLOFT!', 'TUNC!', 'CATAPLOFT!']), pos, camera, { cls: 'yellow big', offsetY: -50 });
  }
  if (amount > 12 && simTime - lastDamageLine > 12) {
    lastDamageLine = simTime;
    chat(...damageLine(furniture.id));
  }
  if (furniture.integrity <= 0) breakFurniture(pos);
}

function breakFurniture(pos) {
  if (furniture.broken) return;
  furniture.integrity = 0;
  for (const p of players) p.dropIf((t) => t.owner === furniture);
  furniture.broken = true;
  debris = furniture.explode();
  const h = Math.floor(Math.max(0, pos.y));
  const tx = ITEM_TEXT[furniture.id] || {};
  stat('broken');
  unlock('farofa');
  lose(`${tx.subject || the(furniture.id, true)} ${tx.broke || 'virou farofa'} a ${h} m de altura.`, new THREE.Vector3(pos.x, pos.y, pos.z), () => sfx.smash());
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

// subject: 'f' (móvel) ou o número do jogador, pro replay saber quem seguir
function onFall(drop, who, pos, subject) {
  run.falls++;
  run.biggestFall = Math.max(run.biggestFall, drop);
  popup(who ? `${who} CAIU ${fmtM(drop)} m!` : `CAIU ${fmtM(drop)} m!`, pos, camera, { cls: 'big yellow', offsetY: -30 });
  if (drop > 3 && time - lastChat > 7) chat(...pick(FALL_LINES));
  if (drop > 10) unlock('queda10');
  if (drop > 20) unlock('queda20');
  stat('falls');
  if (drop >= 3) {
    const name = subject === 'f' ? the(state.item, true) : players[subject]?.name || 'Alguém';
    pendingClips.push({ at: simTime + 1.6, impact: simTime, subject, drop, subtitle: `${name} · ${pick(REPLAY_JOKES)}` });
  }
}

// Guarda os tombos pro replay (o último e o maior).
function cutPendingClips() {
  for (let i = pendingClips.length - 1; i >= 0; i--) {
    const pc = pendingClips[i];
    if (simTime < pc.at && state.mode === 'playing') continue;
    pendingClips.splice(i, 1);
    const clip = recorder.clip(pc.impact - 4.5, simTime, {
      impact: pc.impact,
      subject: pc.subject,
      drop: pc.drop,
      endCard: { title: `QUEDA DE ${fmtM(pc.drop)} m`, subtitle: pc.subtitle, color: '#ffd23f' },
    });
    if (!clip) continue;
    clips.last = clip;
    if (!clips.best || pc.drop > clips.best.drop) clips.best = clip;
  }
}

function handleEvent(e, events) {
  const at = (p, dy) => {
    const t = p.body.translation();
    return new THREE.Vector3(t.x, t.y + dy, t.z);
  };
  switch (e.type) {
    case 'knock':
      popup(pick(['AI!', 'UÉ?!', 'OPA!', 'MEU DEUS', 'AAI']), at(e.player, 1), camera, { cls: 'yellow' });
      shake = Math.max(shake, 0.3);
      dust(at(e.player, -0.6), 1.2);
      break;
    case 'land':
      if (e.player.grounded) dust(at(e.player, -0.7), 0.5);
      break;
    case 'slip':
      popup(pick(['ESCORREGOU!', 'SOLTOU!', 'OPS!']), at(e.player, 1), camera, { cls: 'yellow' });
      sfx.release();
      break;
    case 'piece':
      damageFurniture(e.amount, e.pos, events, { sound: 'glass', label: e.text });
      dust(e.pos, 0.6, 0xffffff);
      if (furniture && !furniture.broken && furniture.id === 'louca' && furniture.aliveItems.length === 0) breakFurniture(e.pos);
      break;
    case 'door':
      popup('A PORTA!!', e.pos, camera, { cls: 'big red' });
      sfx.door();
      shake = Math.max(shake, 0.35);
      if (time - lastChat > 4) chat(CLIENT, 'A PORTA DO MEU GUARDA-ROUPA!!');
      break;
    case 'cat-out':
      popup('O PAÇOCA FUGIU!', e.pos, camera, { cls: 'big red' });
      sfx.meow(true);
      if (time - lastChat > 4) chat(CLIENT, pick(['MEU GATO!! Pega o Paçoca!!', 'O Paçoca não pode ficar solto, ele morde o cachorro!', 'PAÇOCA, VOLTA AQUI!']));
      break;
    case 'cat-in':
      run.catCatches++;
      popup('PEGOU O PAÇOCA!', e.pos, camera, { cls: 'big green' });
      sfx.purr();
      sfx.coin();
      break;
    case 'cat-back':
      popup('O PAÇOCA VOLTOU SOZINHO', e.pos, camera, { cls: 'yellow' });
      sfx.purr();
      break;
    case 'meow':
      sfx.meow(e.held);
      if (time - lastMeowPopup > 2.5) {
        lastMeowPopup = time;
        popup(e.held ? 'MIAAAU!!' : 'miau', new THREE.Vector3(e.pos.x, e.pos.y + 0.6, e.pos.z), camera, { cls: e.held ? 'yellow' : '' });
      }
      break;
    default:
  }
}

// ── Passo de física ────────────────────────────────────────────────
function physicsStep(dt) {
  simTime += dt;
  const events = [];
  const hits = [];
  const active = state.mode === 'playing';
  if (active) run.time += dt;
  const alive = () => furniture && !furniture.broken;

  const actors = [];
  if (alive()) {
    const h = furniture.def.half;
    actors.push({ kind: 'furniture', body: furniture.body, radius: Math.max(h[0], h[2]), halfY: h[1] });
  }
  for (const p of players) actors.push({ kind: 'player', player: p, body: p.body, radius: 0.38, halfY: 0.73 });
  const furnitureTier = alive() ? tierAt(furniture.body.translation().z) : 0;
  level.update(dt, { list: active ? actors : [], furnitureTier }, hits);

  // Ventania: do trecho 4 pra cima (ou no morro todo, no desafio), empurra pra beira.
  const windAll = runMods.has('ventania');
  if (active && alive() && (windAll || furniture.body.translation().y > 15.5)) {
    if (wind.active > 0) {
      wind.active -= dt;
      const k = windAll ? 1.3 : 1;
      const wf = (furniture.def.wind || 1) * k;
      for (const b of furniture.bodies) {
        const m = b.mass() * dt;
        // Colchão é vela: além de empurrar, levanta um pouco
        b.applyImpulse({ x: 0, y: furniture.id === 'colchao' ? 4 * m : 0, z: 6 * wf * m }, true);
      }
      for (const p of players) p.body.applyImpulse({ x: 0, y: 0, z: 3.5 * k * p.body.mass() * dt }, true);
    } else {
      wind.t -= dt;
      if (wind.t <= 0) {
        wind.active = 1.5;
        wind.t = windAll ? 3 + Math.random() * 3 : 5 + Math.random() * 4;
        sfx.wind();
        popup('VENTANIA ↓', null, null, { cls: 'yellow', offsetY: -60 });
        windStreaks(camTarget, 1);
      }
    }
  }

  const ctx = { players, gravity, active, time: simTime, tough: toolTough };
  if (alive()) furniture.preStep(dt, ctx, events);

  const candidates = [];
  if (alive()) candidates.push(...furniture.grabTargets());
  for (const p of players) candidates.push({ body: p.body, collider: p.collider, player: p });

  players.forEach((p, i) => {
    const input = active ? readInputCache[i] || { x: 0, z: 0 } : { x: 0, z: 0 };
    const move = new THREE.Vector3().addScaledVector(RIGHT, input.x).addScaledVector(FWD, -input.z);
    if (pending[i].grab) {
      pending[i].grab = false;
      p.tryGrab(candidates, (target) => {
        if (target.owner === furniture) furniture.grace = Math.max(furniture.grace, 0.3);
      });
    }
    p.step(dt, move, pending[i].jump, gravity, events, timeScale < 1);
    p.holdStep(dt, events);
    pending[i].jump = false;
  });
  // Móvel segurado gira menos (as mãos seguram o balanço).
  if (alive()) furniture.setHeld(players.filter((p) => p.grab && p.grab.target.owner === furniture).length);
  if (alive()) npc.lookAt = furniture.body.translation();
  npc.step(dt, { x: 0, z: 0 }, false, gravity, [], true);

  world.step();

  if (alive()) furniture.postStep(dt, ctx, events);
  for (const d of debris) d.step?.(dt, ctx);

  // Pancadas no móvel = estrago
  if (alive()) {
    const v = furniture.body.linvel();
    const pv = furniture.prevVel;
    const dv = Math.hypot(v.x - pv.x, v.y - pv.y - gravity * dt, v.z - pv.z);
    furniture.prevVel = { x: v.x, y: v.y, z: v.z };
    const t = furniture.body.translation();
    const pos = new THREE.Vector3(t.x, t.y, t.z);
    const grabbed = players.some((p) => p.grab && p.grab.target.owner === furniture);
    const threshold = grabbed ? 4.5 : 3.5;
    if (furniture.grace > 0) {
      furniture.grace -= dt;
    } else if (dv > threshold && active && simTime - furniture.lastHit > 0.2) {
      // No máximo uma pancada a cada 0,2 s (rolando ladeira abaixo não vira 60 pancadas por segundo).
      furniture.lastHit = simTime;
      dust(new THREE.Vector3(t.x, t.y - furniture.def.half[1], t.z), Math.min(2, dv / 6));
      damageFurniture((dv - threshold) * 4 * furniture.def.fragility, pos, events);
    }
    if (active && alive()) {
      trackFall(furniture.fall, t.y, v.y, (drop) => onFall(drop, furniture.def.name.toUpperCase(), pos, 'f'));
      run.maxHeight = Math.max(run.maxHeight, furnitureHeight());
      if (ghostRec) ghostRec.sample(run.time, furniture.body);
    }
  }

  players.forEach((p, i) => {
    const t = p.body.translation();
    if (active) trackFall(p.fall, t.y, p.body.linvel().y, (drop) => onFall(drop, players.length > 1 ? p.name.toUpperCase() : null, new THREE.Vector3(t.x, t.y + 1, t.z), i));
  });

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
      stat(h.kind === 'dog' ? 'dog' : 'melon');
    } else if (alive()) {
      const m = furniture.body.mass();
      furniture.body.applyImpulse({ x: h.dir.x * 1.2 * m, y: 0.6 * m, z: h.dir.z * 1.2 * m }, true);
      if (h.kind === 'dog') sfx.bark();
      damageFurniture(h.kind === 'dog' ? 3 : 5 * furniture.def.fragility, h.pos, events);
    }
  }

  for (const e of events) handleEvent(e, events);

  cutPendingClips();
  if (!active || !alive()) return;

  // Antes da novela: acabou o tempo
  if (run.limit) {
    const left = run.limit - run.time;
    if (left < 60 && !run.warned) {
      run.warned = true;
      chat(CLIENT, 'Falta 1 minuto pra novela, hein!');
    }
    if (left <= 0) {
      chat(CLIENT, 'A novela começou. Volta amanhã.');
      lose('A novela começou e a Dona Cleide não abre a porta nem por decreto.', furniture.body, () => sfx.boing(), { replay: false });
      return;
    }
  }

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
  if (inside && !furniture.ready()) {
    goalTimer = 0;
    goalNag -= dt;
    if (goalNag <= 0) {
      goalNag = 2.5;
      popup('FALTA O PAÇOCA!', new THREE.Vector3(t.x, t.y + 1.2, t.z), camera, { cls: 'big red' });
      if (time - lastChat > 6) chat(CLIENT, 'Cadê o Paçoca?? Sem o Paçoca eu não pago!');
    }
  } else {
    goalTimer = inside ? goalTimer + dt : 0;
  }
  if (goalTimer > 0.6) {
    win();
    return;
  }
  if (t.y < -5) {
    lose(`${(ITEM_TEXT[furniture.id] || {}).subject || the(furniture.id, true)} saiu voando do mapa.`, furniture.body, () => sfx.scream());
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
  if (state.mode === 'shop') {
    // Lojinha: câmera de provador, de frente pro jogador escolhido
    const p = players[state.shopPlayer] || players[0];
    const t = p.body.translation();
    const portrait = window.innerWidth < window.innerHeight;
    const target = new THREE.Vector3(t.x + (portrait ? 0 : 0.95), t.y + (portrait ? -0.75 : 0.2), t.z);
    const want = new THREE.Vector3(t.x + 0.7, t.y + 2.3, t.z + (portrait ? 5.2 : 4.0));
    camTarget.lerp(target, 1 - Math.exp(-6 * dt));
    camera.position.lerp(want, 1 - Math.exp(-5 * dt));
    camera.lookAt(camTarget);
    for (const pl of players) pl.lookAt = camera.position;
    return;
  }
  const pts = [];
  const titleView = state.mode === 'title' || state.mode === 'intro' || state.mode === 'ach';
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
  const best = state.daily ? SAVE.daily[state.daily.key]?.height || 0 : SAVE.records[state.item]?.height || 0;
  $('hud-height-best').style.bottom = Math.min(100, (best / TOP_Y) * 100) + '%';
  $('hud-height-best').classList.toggle('hidden', best <= 0);
  const tier = furniture.broken ? 0 : tierAt(furniture.body.translation().z);
  $('hud-tier').textContent = `Trecho ${tier + 1}/8 · ${TIERS[tier].name}`;
  $('hud-falls').textContent = `Quedas: ${run.falls}`;
  const tEl = $('hud-time');
  if (run.limit) {
    const left = Math.max(0, run.limit - run.time);
    tEl.textContent = `⏰ ${fmtTime(left)}`;
    tEl.classList.toggle('danger', left < 60);
  } else {
    tEl.textContent = fmtTime(run.time);
    tEl.classList.remove('danger');
  }
  $('hud-ghost').textContent = ghostPlayer ? `👻 recorde ${fmtTime(ghostPlayer.g.time)}` : '';
  if (furniture.id === 'louca' && !furniture.broken) $('hud-extra').textContent = `Peças: ${furniture.aliveItems.length} de ${furniture.items.length}`;
  else if (furniture.id === 'gato' && !furniture.broken) $('hud-extra').textContent = furniture.cat.state === 'out' ? '🐈 O PAÇOCA FUGIU!' : '🐈 Paçoca na caixa';
  else if (furniture.id === 'guarda' && !furniture.broken) $('hud-extra').textContent = `Portas: ${furniture.doors.filter((d) => d.attached).length} de 2`;
  else $('hud-extra').textContent = '';
  $('hud-extra').classList.toggle('danger', furniture.id === 'gato' && furniture.cat?.state === 'out');
}

// ── Loop ───────────────────────────────────────────────────────────
let readInputCache = [];
let debugInput = null; // testes automatizados podem dirigir os jogadores
let acc = 0;
let last = performance.now();
let hudTimer = 0;
let touchShown = null;

function syncVisuals(dt) {
  for (const p of players) {
    p.sync(dt, time);
    // Poeirinha dos passos
    if (!p.ragdoll && p.grounded && state.mode === 'playing') {
      const v = p.body.linvel();
      p.stepDust = (p.stepDust || 0) - dt * Math.hypot(v.x, v.z);
      if (p.stepDust <= 0) {
        p.stepDust = 1.6;
        const t = p.body.translation();
        dust(new THREE.Vector3(t.x, t.y - 0.72, t.z), 0.15, runMods.has('chuva') ? 0x9fb6c9 : 0xd8cbb5);
      }
    }
  }
  npc.sync(dt, time);
  if (furniture && !furniture.broken) furniture.sync(time);
  for (const d of debris) {
    if (d.sync) {
      d.sync(time);
      continue;
    }
    if (!d.body.isValid()) continue;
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
  if (ghostObj) {
    const on = state.mode === 'playing' || state.mode === 'falling';
    if (on) ghostPlayer.update(run.time);
    else ghostObj.visible = false;
  }
}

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
    loseTimer += realDt;
    timeScale = loseTimer < 1.1 ? 0.35 : 1;
    if (simTime - loseInfo.at >= 1.9 || loseTimer > 5) finishLose();
  }

  const replaying = replay.active;
  if (!replaying && state.mode !== 'paused') {
    acc += realDt * timeScale;
    let steps = 0;
    while (acc >= DT && steps < 4) {
      physicsStep(DT);
      acc -= DT;
      steps++;
    }
    if (steps === 4) acc = 0;
  }

  if (replay.active) {
    replay.update(realDt);
    level.animate(time);
  } else {
    syncVisuals(realDt);
    if (logging()) recorder.capture(simTime, liveRoots(), marks());
  }
  updateFx(realDt * (replay.active ? replay.speed : 1));
  env.update(realDt, replay.active ? replay.look : camTarget, state.mode === 'playing');
  if (!replay.active) updateCamera(realDt);

  hudTimer -= realDt;
  if (hudTimer <= 0) {
    hudTimer = 0.1;
    updateHud();
  }
  const wantTouch = touch.enabled && state.mode === 'playing';
  if (wantTouch !== touchShown) {
    touchShown = wantTouch;
    $('touch').classList.toggle('hidden', !wantTouch);
  }

  renderer.render(scene, camera);
  if (replay.active) replay.draw(renderer.domElement);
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
    SAVE,
    recorder,
    replay,
    get clips() {
      return clips;
    },
    get players() {
      return players;
    },
    get furniture() {
      return furniture;
    },
    get level() {
      return level;
    },
    get simTime() {
      return simTime;
    },
    get debris() {
      return debris;
    },
    startRun,
    startDaily,
    showTitle,
    openShop,
    openAch,
    playClip,
    unlock,
    damage(amount) {
      const t = furniture.body.translation();
      damageFurniture(amount, new THREE.Vector3(t.x, t.y, t.z), []);
    },
    setInput(arr) {
      debugInput = arr;
    },
    // Leva o móvel e os jogadores (soltos) para (x, y, z), móvel no meio, jogadores dos lados em x.
    teleport(x, y, z) {
      for (const p of players) p.release();
      const hx = furniture.def.half[0];
      furniture.reset(x, y, z);
      furniture.fall.peak = y;
      players.forEach((p, i) => {
        p.resetTo(x + (i ? 1 : -1) * (hx + 0.85), y + 0.8, z);
        p.fall.peak = y;
      });
    },
  };
}
