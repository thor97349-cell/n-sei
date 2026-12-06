// Robô que joga as fases usando o motor de verdade (lib/obby/engine.ts).
// Busca A* sobre "macro-ações" curtas (andar, pular segurando, pulinho),
// de checkpoint em checkpoint, agrupando estados parecidos. Se acha a
// chegada, a fase é comprovadamente possível de terminar; a sequência de
// teclas encontrada é devolvida.

import { createState, step, STEP, TILE } from "../../lib/obby/engine.ts";

const MACRO = 15; // passos por ação (0,125 s)
const ACTIONS = [];
for (const dir of [-1, 0, 1]) {
  for (const jump of ["none", "hold", "tap"]) ACTIONS.push({ dir, jump });
}

export function cloneState(s) {
  return {
    ...s,
    player: { ...s.player },
    platforms: s.platforms.map((m) => ({ ...m })),
    saws: s.saws.map((m) => ({ ...m })),
    falls: s.falls.map((f) => ({ ...f })),
    coins: s.coins.slice(),
    checkpoints: s.checkpoints.slice(),
    respawn: { ...s.respawn },
    events: [],
  };
}

export function inputFor(action, i) {
  return {
    left: action.dir < 0,
    right: action.dir > 0,
    jump: action.jump === "hold" || (action.jump === "tap" && i < 3),
  };
}

/** Roda uma macro-ação. Devolve false se o jogador morreu no caminho. */
export function runAction(level, s, action) {
  for (let i = 0; i < MACRO; i++) {
    step(level, s, inputFor(action, i));
    if (!s.player.alive) return false;
    if (s.finished) return true;
  }
  return true;
}

function stateKey(level, s) {
  const p = s.player;
  const parts = [
    Math.floor(p.x / 8),
    Math.floor(p.y / 8),
    p.grounded ? 1 : 0,
    Math.max(-12, Math.min(12, Math.round(p.vy / 160))),
    p.riding,
    p.jumpWasDown ? 1 : 0,
    p.canCut ? 1 : 0,
  ];
  // Só o que está perto importa para o futuro próximo: fase das plataformas,
  // das serras e dos blocos que caem perto do jogador.
  const near = (x, y, tiles) => Math.abs(x - p.x) < tiles * TILE && Math.abs(y - p.y) < tiles * TILE;
  // A fase de cada plataforma/serra perto do *trajeto* dela (não da posição
  // atual: senão o robô não consegue esperar uma plataforma que está longe).
  // Serras só contam bem de perto, para o número de estados não explodir.
  const movers = [[level.def.platforms ?? [], 8, 10], [level.def.saws ?? [], 4, 6]];
  for (const [defs, radius, buckets] of movers) {
    for (const d of defs) {
      if (d.dx === 0 && d.dy === 0) continue;
      const cx = Math.max(Math.min(p.x, (d.x + Math.max(0, d.dx)) * TILE), (d.x + Math.min(0, d.dx)) * TILE);
      const cy = Math.max(Math.min(p.y, (d.y + Math.max(0, d.dy)) * TILE), (d.y + Math.min(0, d.dy)) * TILE);
      if (near(cx, cy, radius)) {
        parts.push(Math.floor((((s.time / d.period + (d.phase ?? 0)) % 1) + 1) % 1 * buckets));
      }
    }
  }
  level.falls.forEach((f, i) => {
    if (near(f.tx * TILE, f.ty * TILE, 8)) parts.push(s.falls[i].phase);
  });
  return parts.join(",");
}

const checkpointCount = (s) => s.checkpoints.reduce((n, c) => n + (c ? 1 : 0), 0);

/** Fila de prioridade mínima (heap binário). */
class Heap {
  items = [];
  push(item) {
    const a = this.items;
    a.push(item);
    for (let i = a.length - 1; i > 0; ) {
      const parent = (i - 1) >> 1;
      if (a[parent].f <= a[i].f) break;
      [a[parent], a[i]] = [a[i], a[parent]];
      i = parent;
    }
  }
  pop() {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      for (let i = 0; ; ) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
  get size() {
    return this.items.length;
  }
}

/**
 * A* a partir de `start` até tocar um checkpoint novo ou a chegada.
 * Custo = tempo de jogo; estimativa = distância até o alvo mais perto.
 */
function searchSection(level, start, maxStates) {
  const targets = [];
  level.checkpoints.forEach((c, i) => {
    if (!start.checkpoints[i]) targets.push({ x: (c.tx + 0.5) * TILE, y: (c.ty + 0.5) * TILE });
  });
  level.grid.forEach((row, ty) => {
    for (let tx = row.indexOf("F"); tx >= 0; tx = row.indexOf("F", tx + 1)) {
      targets.push({ x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE });
    }
  });
  const goalCount = checkpointCount(start) + 1;
  const reached = (s) => s.finished || checkpointCount(s) >= goalCount;
  const score = (s) => {
    let d = Infinity;
    for (const t of targets) d = Math.min(d, Math.hypot(s.player.x - t.x, s.player.y - t.y));
    return s.time * 280 + 1.5 * d;
  };
  const seen = new Set([stateKey(level, start)]);
  // Todos os nós ficam guardados (com o pai) para reconstruir o caminho.
  const nodes = [{ s: start, parent: -1, action: null }];
  const open = new Heap();
  open.push({ f: score(start), index: 0 });
  const best = { x: -Infinity, y: Infinity }; // até onde chegou (em tiles), para depurar
  while (open.size) {
    const { index } = open.pop();
    const node = nodes[index];
    for (const action of ACTIONS) {
      // Apertar pulo subindo no ar, sem estar segurando, não muda nada: corta o ramo.
      if (action.jump !== "none" && !node.s.player.grounded && !node.s.player.jumpWasDown && node.s.player.vy < 0) {
        continue;
      }
      const s = cloneState(node.s);
      if (!runAction(level, s, action)) continue;
      if (reached(s)) {
        const actions = [action];
        for (let n = node; n.parent !== -1; n = nodes[n.parent]) actions.push(n.action);
        actions.reverse();
        return { ok: true, actions, state: s, explored: nodes.length };
      }
      const k = stateKey(level, s);
      if (seen.has(k)) continue;
      seen.add(k);
      best.x = Math.max(best.x, Math.floor(s.player.x / TILE));
      best.y = Math.min(best.y, Math.floor(s.player.y / TILE));
      nodes.push({ s, parent: index, action });
      open.push({ f: score(s), index: nodes.length - 1 });
      if (nodes.length > maxStates) break;
    }
    if (nodes.length > maxStates) break;
    if (index !== 0) node.s = null; // libera memória do que já foi expandido
  }
  return { ok: false, explored: nodes.length, best };
}

/**
 * Joga a fase inteira, de checkpoint em checkpoint, numa partida contínua
 * (sem teletransporte: a sequência de teclas devolvida termina a fase do zero).
 * @returns {{ok: boolean, actions?: object[], time?: number, explored: number, section?: number, best?: object}}
 */
export function solve(level, { maxStates = 400_000 } = {}) {
  let s = createState(level);
  const actions = [];
  let explored = 0;
  for (;;) {
    const r = searchSection(level, s, maxStates);
    explored += r.explored;
    if (!r.ok) return { ok: false, explored, section: checkpointCount(s), best: r.best };
    actions.push(...r.actions);
    s = r.state;
    if (s.finished) return { ok: true, actions, time: actions.length * MACRO * STEP, explored };
  }
}

/** Reproduz uma solução do zero, num estado novo: confere o determinismo. */
export function replay(level, actions) {
  const s = createState(level);
  for (const a of actions) {
    for (let i = 0; i < MACRO; i++) step(level, s, inputFor(a, i));
  }
  return s;
}
