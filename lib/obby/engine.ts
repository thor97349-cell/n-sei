// Motor do Obby 2D: física, colisões, perigos e coleta. Não sabe nada de
// canvas nem de React — roda igual no navegador e nos testes (Node), e é
// determinístico: o mesmo estado + as mesmas teclas dão o mesmo resultado.

import type { Input, LevelDef, MoverDef } from "./types";

export const TILE = 40;
/** Passo fixo da simulação (120 Hz): a física não depende do FPS da tela. */
export const STEP = 1 / 120;
export const PLAYER_W = 24;
export const PLAYER_H = 36;
export const PLATFORM_H = 14;

const GRAVITY = 2400;
const JUMP_V = 820; // ~140 px de altura: sobe 3 blocos com folga
const PAD_V = 1250; // trampolim: ~8 blocos
const MOVE = 280;
const GROUND_ACC = 2600;
const AIR_ACC = 1700;
const GROUND_FRICTION = 3000;
const AIR_FRICTION = 900;
const MAX_FALL = 1000; // < TILE por passo: não atravessa blocos
const COYOTE = 0.1;
const JUMP_BUFFER = 0.12;
const JUMP_CUT = 0.45;
const FALL_DELAY = 0.45;
const FALL_RESPAWN = 2.6;
export const DEATH_TIME = 0.7;
const EPS = 0.001;

export interface Level {
  def: LevelDef;
  /** Em tiles. */
  width: number;
  height: number;
  grid: string[];
  /** Base dos pés do jogador no início, em px. */
  start: { x: number; y: number };
  coins: { tx: number; ty: number }[];
  checkpoints: { tx: number; ty: number }[];
  falls: { tx: number; ty: number }[];
  coinAt: Map<number, number>;
  checkpointAt: Map<number, number>;
  fallAt: Map<number, number>;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  coyote: number;
  jumpBuffer: number;
  canCut: boolean;
  jumpWasDown: boolean;
  facing: 1 | -1;
  /** Índice da plataforma móvel em que está de pé, ou -1. */
  riding: number;
  alive: boolean;
  deadTimer: number;
  /** Acumulador da animação de corrida. */
  runTime: number;
}

export interface MoverState {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
}

export interface FallState {
  /** 0 parado, 1 tremendo, 2 caiu. */
  phase: 0 | 1 | 2;
  timer: number;
  dropY: number;
  dropV: number;
}

export type GameEventType =
  | "jump"
  | "land"
  | "pad"
  | "coin"
  | "checkpoint"
  | "death"
  | "respawn"
  | "crumble"
  | "finish";

export interface GameEvent {
  type: GameEventType;
  x: number;
  y: number;
}

export interface GameState {
  time: number;
  deaths: number;
  finished: boolean;
  player: PlayerState;
  platforms: MoverState[];
  saws: MoverState[];
  falls: FallState[];
  coins: boolean[];
  coinsCollected: number;
  checkpoints: boolean[];
  respawn: { x: number; y: number };
  events: GameEvent[];
}

const key = (level: Level, tx: number, ty: number) => ty * level.width + tx;

export function createLevel(def: LevelDef): Level {
  const height = def.map.length;
  const width = def.map[0]?.length ?? 0;
  if (!height || !width) throw new Error(`Fase ${def.id}: mapa vazio`);
  const level: Level = {
    def,
    width,
    height,
    grid: def.map,
    start: { x: 0, y: 0 },
    coins: [],
    checkpoints: [],
    falls: [],
    coinAt: new Map(),
    checkpointAt: new Map(),
    fallAt: new Map(),
  };
  let starts = 0;
  def.map.forEach((row, ty) => {
    if (row.length !== width) {
      throw new Error(`Fase ${def.id}: linha ${ty} tem ${row.length} colunas, esperado ${width}`);
    }
    for (let tx = 0; tx < width; tx++) {
      const c = row[tx];
      const k = key(level, tx, ty);
      if (c === "S") {
        starts++;
        level.start = { x: tx * TILE + TILE / 2, y: (ty + 1) * TILE };
      } else if (c === "*") {
        level.coinAt.set(k, level.coins.length);
        level.coins.push({ tx, ty });
      } else if (c === "C") {
        level.checkpointAt.set(k, level.checkpoints.length);
        level.checkpoints.push({ tx, ty });
      } else if (c === "X") {
        level.fallAt.set(k, level.falls.length);
        level.falls.push({ tx, ty });
      } else if (!".#-^vLJF".includes(c)) {
        throw new Error(`Fase ${def.id}: caractere desconhecido '${c}' em (${tx},${ty})`);
      }
    }
  });
  if (starts !== 1) throw new Error(`Fase ${def.id}: precisa de exatamente um 'S'`);
  if (!def.map.some((r) => r.includes("F"))) throw new Error(`Fase ${def.id}: sem chegada 'F'`);
  return level;
}

function moverOffset(def: MoverDef, time: number) {
  const u = (1 - Math.cos(2 * Math.PI * (time / def.period + (def.phase ?? 0)))) / 2;
  return { x: (def.x + def.dx * u) * TILE, y: (def.y + def.dy * u) * TILE };
}

function placeMovers(level: Level, s: GameState, first: boolean) {
  const sets: [MoverDef[], MoverState[]][] = [
    [level.def.platforms ?? [], s.platforms],
    [level.def.saws ?? [], s.saws],
  ];
  for (const [defs, states] of sets) {
    defs.forEach((d, i) => {
      const pos = moverOffset(d, s.time);
      const m = states[i];
      m.prevX = first ? pos.x : m.x;
      m.prevY = first ? pos.y : m.y;
      m.x = pos.x;
      m.y = pos.y;
    });
  }
}

export function createState(level: Level): GameState {
  const s: GameState = {
    time: 0,
    deaths: 0,
    finished: false,
    player: {
      x: level.start.x - PLAYER_W / 2,
      y: level.start.y - PLAYER_H,
      vx: 0,
      vy: 0,
      grounded: false,
      coyote: 0,
      jumpBuffer: 0,
      canCut: false,
      jumpWasDown: false,
      facing: 1,
      riding: -1,
      alive: true,
      deadTimer: 0,
      runTime: 0,
    },
    platforms: (level.def.platforms ?? []).map(() => ({ x: 0, y: 0, prevX: 0, prevY: 0 })),
    saws: (level.def.saws ?? []).map(() => ({ x: 0, y: 0, prevX: 0, prevY: 0 })),
    falls: level.falls.map(() => ({ phase: 0, timer: 0, dropY: 0, dropV: 0 })),
    coins: level.coins.map(() => false),
    coinsCollected: 0,
    checkpoints: level.checkpoints.map(() => false),
    respawn: { ...level.start },
    events: [],
  };
  placeMovers(level, s, true);
  return s;
}

export function tileAt(level: Level, tx: number, ty: number): string {
  if (tx < 0 || tx >= level.width) return "#"; // paredes invisíveis nas laterais
  if (ty < 0 || ty >= level.height) return ".";
  return level.grid[ty][tx];
}

export function isSolid(level: Level, s: GameState, tx: number, ty: number): boolean {
  const c = tileAt(level, tx, ty);
  if (c === "#" || c === "J") return true;
  if (c === "X") return s.falls[level.fallAt.get(key(level, tx, ty))!].phase !== 2;
  return false;
}

const overlaps = (
  ax: number, ay: number, aw: number, ah: number,
  bx: number, by: number, bw: number, bh: number,
) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

function approach(v: number, target: number, delta: number) {
  return v < target ? Math.min(v + delta, target) : Math.max(v - delta, target);
}

function emit(s: GameState, type: GameEventType, x: number, y: number) {
  s.events.push({ type, x, y });
}

function die(s: GameState) {
  const p = s.player;
  if (!p.alive) return;
  p.alive = false;
  p.deadTimer = DEATH_TIME;
  p.riding = -1;
  s.deaths++;
  emit(s, "death", p.x + PLAYER_W / 2, p.y + PLAYER_H / 2);
  p.vx = 0;
  p.vy = 0;
}

/** Volta ao último checkpoint. Também usado pelo botão "reiniciar do checkpoint". */
export function respawn(s: GameState) {
  const p = s.player;
  p.x = s.respawn.x - PLAYER_W / 2;
  p.y = s.respawn.y - PLAYER_H;
  p.vx = 0;
  p.vy = 0;
  p.grounded = false;
  p.coyote = 0;
  p.jumpBuffer = 0;
  p.canCut = false;
  p.riding = -1;
  p.alive = true;
  p.deadTimer = 0;
  for (const f of s.falls) {
    f.phase = 0;
    f.timer = 0;
    f.dropY = 0;
    f.dropV = 0;
  }
  emit(s, "respawn", s.respawn.x, s.respawn.y - PLAYER_H / 2);
}

/** Desistir e voltar ao checkpoint (tecla R): conta como uma queda. */
export function giveUp(s: GameState) {
  if (s.finished || !s.player.alive) return;
  die(s);
}

function updateFalls(level: Level, s: GameState) {
  const p = s.player;
  s.falls.forEach((f, i) => {
    if (f.phase === 1) {
      f.timer -= STEP;
      if (f.timer <= 0) {
        f.phase = 2;
        f.timer = FALL_RESPAWN;
        f.dropV = 0;
        f.dropY = 0;
        const { tx, ty } = level.falls[i];
        emit(s, "crumble", (tx + 0.5) * TILE, (ty + 0.5) * TILE);
      }
    } else if (f.phase === 2) {
      f.dropV += GRAVITY * STEP;
      f.dropY += f.dropV * STEP;
      f.timer -= STEP;
      const { tx, ty } = level.falls[i];
      // Não reaparece dentro do jogador (ele ficaria preso no bloco).
      if (f.timer <= 0 && !overlaps(p.x, p.y, PLAYER_W, PLAYER_H, tx * TILE, ty * TILE, TILE, TILE)) {
        f.phase = 0;
        f.dropY = 0;
        f.dropV = 0;
      }
    }
  });
}

function moveX(level: Level, s: GameState, dx: number) {
  const p = s.player;
  p.x += dx;
  const maxX = level.width * TILE - PLAYER_W;
  if (p.x < 0) {
    p.x = 0;
    p.vx = 0;
  } else if (p.x > maxX) {
    p.x = maxX;
    p.vx = 0;
  }
  const r0 = Math.floor(p.y / TILE);
  const r1 = Math.floor((p.y + PLAYER_H - EPS) / TILE);
  if (dx > 0) {
    const col = Math.floor((p.x + PLAYER_W - EPS) / TILE);
    for (let r = r0; r <= r1; r++) {
      if (isSolid(level, s, col, r)) {
        p.x = col * TILE - PLAYER_W;
        p.vx = 0;
        return;
      }
    }
  } else if (dx < 0) {
    const col = Math.floor(p.x / TILE);
    for (let r = r0; r <= r1; r++) {
      if (isSolid(level, s, col, r)) {
        p.x = (col + 1) * TILE;
        p.vx = 0;
        return;
      }
    }
  }
}

function moveY(level: Level, s: GameState, dy: number) {
  const p = s.player;
  const bottomBefore = p.y + PLAYER_H;
  p.y += dy;
  const c0 = Math.floor(p.x / TILE);
  const c1 = Math.floor((p.x + PLAYER_W - EPS) / TILE);
  const wasGrounded = p.grounded;
  const impact = p.vy;
  p.grounded = false;

  if (dy < 0) {
    const row = Math.floor(p.y / TILE);
    for (let c = c0; c <= c1; c++) {
      if (isSolid(level, s, c, row)) {
        p.y = (row + 1) * TILE;
        p.vy = 0;
        p.canCut = false;
        break;
      }
    }
    p.riding = -1;
    return;
  }

  // Caindo (ou parado): procura o chão mais alto que os pés cruzaram.
  const bottom = p.y + PLAYER_H;
  const row = Math.floor((bottom - EPS) / TILE);
  const rowTop = row * TILE;
  let landTop = Infinity;
  let landPlatform = -1;
  let pad = false;
  const crumbles: number[] = [];
  if (bottom > rowTop) {
    for (let c = c0; c <= c1; c++) {
      const t = tileAt(level, c, row);
      const solid = isSolid(level, s, c, row);
      const oneWay = t === "-" && bottomBefore <= rowTop + 0.5;
      if (solid || oneWay) {
        landTop = rowTop;
        if (t === "J") pad = true;
        if (t === "X") crumbles.push(level.fallAt.get(key(level, c, row))!);
      }
    }
  }
  s.platforms.forEach((m, i) => {
    const w = (level.def.platforms ?? [])[i].w * TILE;
    if (p.x + PLAYER_W <= m.x || p.x >= m.x + w) return;
    if (bottomBefore <= Math.max(m.prevY, m.y) + 0.5 && bottom >= m.y && m.y < landTop) {
      landTop = m.y;
      landPlatform = i;
    }
  });
  if (landTop === Infinity) {
    p.riding = -1;
    return;
  }

  p.y = landTop - PLAYER_H;
  p.vy = 0;
  p.grounded = true;
  p.riding = landPlatform;
  if (landPlatform === -1) {
    for (const i of crumbles) {
      if (s.falls[i].phase === 0) {
        s.falls[i].phase = 1;
        s.falls[i].timer = FALL_DELAY;
      }
    }
    if (pad) {
      p.vy = -PAD_V;
      p.grounded = false;
      p.coyote = 0;
      p.canCut = false;
      emit(s, "pad", p.x + PLAYER_W / 2, landTop);
      return;
    }
  }
  if (!wasGrounded && impact > 300) emit(s, "land", p.x + PLAYER_W / 2, landTop);
}

function circleHitsRect(cx: number, cy: number, r: number, x: number, y: number, w: number, h: number) {
  const nx = Math.max(x, Math.min(cx, x + w));
  const ny = Math.max(y, Math.min(cy, y + h));
  return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
}

function checkTouches(level: Level, s: GameState) {
  const p = s.player;
  // Caixa de dano um pouco menor que o desenho: encostar de raspão não mata.
  const hx = p.x + 3;
  const hy = p.y + 3;
  const hw = PLAYER_W - 6;
  const hh = PLAYER_H - 4;
  const c0 = Math.floor(p.x / TILE);
  const c1 = Math.floor((p.x + PLAYER_W) / TILE);
  const r0 = Math.floor(p.y / TILE);
  const r1 = Math.floor((p.y + PLAYER_H) / TILE) + 1; // a bandeira de chegada é mais alta que um tile
  for (let ty = r0; ty <= r1; ty++) {
    for (let tx = c0; tx <= c1; tx++) {
      const c = tileAt(level, tx, ty);
      const x = tx * TILE;
      const y = ty * TILE;
      if (c === "^" && overlaps(hx, hy, hw, hh, x + 7, y + 18, TILE - 14, TILE - 18)) return die(s);
      if (c === "v" && overlaps(hx, hy, hw, hh, x + 7, y, TILE - 14, TILE - 18)) return die(s);
      if (c === "L" && overlaps(hx, hy, hw, hh, x, y + 12, TILE, TILE - 12)) return die(s);
      if (c === "*") {
        const i = level.coinAt.get(key(level, tx, ty))!;
        if (!s.coins[i] && overlaps(p.x, p.y, PLAYER_W, PLAYER_H, x + 8, y + 8, TILE - 16, TILE - 16)) {
          s.coins[i] = true;
          s.coinsCollected++;
          emit(s, "coin", x + TILE / 2, y + TILE / 2);
        }
      } else if (c === "C") {
        const i = level.checkpointAt.get(key(level, tx, ty))!;
        // Só checkpoints novos movem o ponto de volta: voltar a um antigo não "regride".
        if (!s.checkpoints[i] && overlaps(p.x, p.y, PLAYER_W, PLAYER_H, x + 6, y - 20, TILE - 12, TILE + 20)) {
          s.checkpoints[i] = true;
          s.respawn = { x: x + TILE / 2, y: y + TILE };
          emit(s, "checkpoint", x + TILE / 2, y);
        }
      } else if (c === "F") {
        if (overlaps(p.x, p.y, PLAYER_W, PLAYER_H, x + 4, y - TILE, TILE - 8, TILE * 2)) {
          s.finished = true;
          p.vx = 0;
          emit(s, "finish", x + TILE / 2, y);
          return;
        }
      }
    }
  }
  (level.def.saws ?? []).forEach((d, i) => {
    const m = s.saws[i];
    if (p.alive && circleHitsRect(m.x, m.y, d.r * TILE * 0.85, hx, hy, hw, hh)) die(s);
  });
  if (!p.alive) return;
  if (p.y > level.height * TILE + 80) return die(s);
  // Esmagado (ex.: um bloco reapareceu ou uma plataforma empurrou contra o teto).
  for (let ty = Math.floor((p.y + 1) / TILE); ty <= Math.floor((p.y + PLAYER_H - 1) / TILE); ty++) {
    for (let tx = Math.floor((p.x + 1) / TILE); tx <= Math.floor((p.x + PLAYER_W - 1) / TILE); tx++) {
      if (isSolid(level, s, tx, ty)) return die(s);
    }
  }
}

/** Avança a simulação um passo fixo (STEP segundos). */
export function step(level: Level, s: GameState, input: Input) {
  if (s.finished) return;
  s.time += STEP;
  placeMovers(level, s, false);
  updateFalls(level, s);

  const p = s.player;
  if (!p.alive) {
    p.jumpWasDown = input.jump; // segurar pulo durante a morte não pula sozinho ao voltar
    p.deadTimer -= STEP;
    if (p.deadTimer <= 0) respawn(s);
    return;
  }

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) p.facing = dir as 1 | -1;
  const rate = dir !== 0 ? (p.grounded ? GROUND_ACC : AIR_ACC) : p.grounded ? GROUND_FRICTION : AIR_FRICTION;
  p.vx = approach(p.vx, dir * MOVE, rate * STEP);

  const pressed = input.jump && !p.jumpWasDown;
  p.jumpWasDown = input.jump;
  p.jumpBuffer = pressed ? JUMP_BUFFER : Math.max(0, p.jumpBuffer - STEP);
  if (p.jumpBuffer > 0 && (p.grounded || p.coyote > 0)) {
    p.vy = -JUMP_V;
    p.grounded = false;
    p.coyote = 0;
    p.jumpBuffer = 0;
    p.canCut = true;
    p.riding = -1;
    emit(s, "jump", p.x + PLAYER_W / 2, p.y + PLAYER_H);
  }
  // Soltar o botão cedo dá um pulo mais baixo.
  if (!input.jump && p.canCut && p.vy < 0) {
    p.vy *= JUMP_CUT;
    p.canCut = false;
  }
  if (p.vy >= 0) p.canCut = false;
  p.vy = Math.min(p.vy + GRAVITY * STEP, MAX_FALL);

  let carryX = 0;
  if (p.riding >= 0) {
    const m = s.platforms[p.riding];
    carryX = m.x - m.prevX;
    p.y = m.y - PLAYER_H;
  }
  moveX(level, s, p.vx * STEP + carryX);
  moveY(level, s, p.vy * STEP);
  p.coyote = p.grounded ? COYOTE : Math.max(0, p.coyote - STEP);
  if (p.grounded) p.runTime += (STEP * Math.abs(p.vx)) / MOVE;

  checkTouches(level, s);
}
