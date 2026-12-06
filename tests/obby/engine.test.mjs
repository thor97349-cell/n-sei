// Testes do motor e das fases do Obby 2D (npm run test:obby).
import assert from "node:assert/strict";
import test from "node:test";

import { createLevel, createState, giveUp, step, STEP, TILE, PLAYER_H, PLAYER_W } from "../../lib/obby/engine.ts";
import { LEVELS } from "../../lib/obby/levels.ts";
import { replay, solve } from "./solver.mjs";

const IDLE = { left: false, right: false, jump: false };
const run = (level, s, input, seconds) => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) step(level, s, input);
};
/** Fase pequena de teste: chão na linha 5 e o que vier em `rows`. */
const mini = (rows, extra = {}) =>
  createLevel({ id: "t", name: "t", difficulty: "facil", tip: "", map: rows, ...extra });

test("todas as fases são válidas", () => {
  const ids = new Set();
  for (const def of LEVELS) {
    assert.ok(!ids.has(def.id), `id repetido ${def.id}`);
    ids.add(def.id);
    const level = createLevel(def); // valida largura das linhas, S único, F, caracteres
    for (const m of [...(def.platforms ?? []), ...(def.saws ?? [])]) {
      for (const [x, y] of [[m.x, m.y], [m.x + m.dx, m.y + m.dy]]) {
        assert.ok(x >= 0 && x <= level.width && y >= 0 && y <= level.height, `${def.id}: objeto fora do mapa`);
      }
      assert.ok(m.period > 0);
    }
  }
  assert.deepEqual(
    LEVELS.map((l) => l.difficulty),
    ["facil", "facil", "medio", "medio", "dificil", "extremo"],
  );
});

test("mapa inválido é recusado", () => {
  assert.throws(() => mini(["S..", "##"]), /colunas/);
  assert.throws(() => mini(["S.F", "#?#"]), /desconhecido/);
  assert.throws(() => mini(["...", "##F"]), /'S'/);
  assert.throws(() => mini(["S..", "###"]), /chegada/);
});

for (const def of LEVELS) {
  test(`fase ${def.id} (${def.name}) pode ser terminada`, () => {
    const level = createLevel(def);
    const r = solve(level);
    assert.ok(r.ok, `robô não terminou a fase ${def.id}: ${JSON.stringify(r)}`);
    // Repetir as mesmas teclas do zero dá o mesmo resultado (motor determinístico).
    const s = replay(level, r.actions);
    assert.ok(s.finished, "replay não chegou ao fim");
    assert.equal(s.deaths, 0);
  });
}

test("fica de pé no chão e não atravessa paredes", () => {
  const level = mini([".....", ".S.#F", "#####"]);
  const s = createState(level);
  run(level, s, IDLE, 1);
  assert.equal(s.player.y + PLAYER_H, 2 * TILE);
  assert.ok(s.player.grounded);
  run(level, s, { ...IDLE, right: true }, 2);
  assert.equal(s.player.x + PLAYER_W, 3 * TILE);
  assert.ok(!s.finished);
});

test("pulo segurado vai mais alto que pulo rápido", () => {
  const level = mini(["......", "......", "......", "......", ".S...F", "######"]);
  const peak = (holdSteps) => {
    const s = createState(level);
    run(level, s, IDLE, 0.2);
    let top = s.player.y;
    for (let i = 0; i < 120; i++) {
      step(level, s, { ...IDLE, jump: i < holdSteps });
      top = Math.min(top, s.player.y);
    }
    return 5 * TILE - PLAYER_H - top;
  };
  const high = peak(120);
  const low = peak(2);
  assert.ok(high > 3 * TILE, `pulo alto ${high}`);
  assert.ok(low < high / 2, `pulo baixo ${low}`);
});

test("segurar o pulo não fica pulando sem parar", () => {
  const level = mini(["......", "......", "......", ".S...F", "######"]);
  const s = createState(level);
  run(level, s, IDLE, 0.2);
  let jumps = 0;
  for (let i = 0; i < 240; i++) {
    step(level, s, { ...IDLE, jump: true });
    jumps += s.events.filter((e) => e.type === "jump").length;
    s.events.length = 0;
  }
  assert.equal(jumps, 1);
});

test("espinho mata, conta queda e volta ao início", () => {
  const level = mini([".....", ".S^.F", "#####"]);
  const s = createState(level);
  run(level, s, { ...IDLE, right: true }, 0.6);
  assert.equal(s.deaths, 1);
  run(level, s, IDLE, 1);
  assert.ok(s.player.alive);
  assert.equal(s.player.x + PLAYER_W / 2, 1.5 * TILE);
  assert.equal(s.deaths, 1);
});

test("plataforma '-' é atravessada por baixo e segura por cima", () => {
  const level = mini(["......", "......", ".---..", "......", ".S...F", "######"]);
  const s = createState(level);
  run(level, s, IDLE, 0.2);
  run(level, s, { ...IDLE, jump: true }, 1);
  assert.ok(s.player.grounded);
  assert.equal(s.player.y + PLAYER_H, 2 * TILE);
});

test("trampolim lança bem mais alto que o pulo", () => {
  const level = mini(Array(12).fill("......").concat([".S...F", "###J##"]));
  const s = createState(level);
  run(level, s, IDLE, 0.2);
  let top = s.player.y;
  for (let i = 0; i < 240; i++) {
    step(level, s, { ...IDLE, right: s.player.x < 3 * TILE + 4 });
    top = Math.min(top, s.player.y);
  }
  assert.ok(13 * TILE - PLAYER_H - top > 7 * TILE);
});

test("bloco que cai some e volta depois", () => {
  const level = mini(["......", "......", "......", ".S....", "#X####", "LLLLLF", "######"]);
  const s = createState(level);
  run(level, s, IDLE, 0.3);
  assert.equal(s.falls[0].phase, 1); // pisou: tremendo
  run(level, s, IDLE, 0.4);
  assert.equal(s.falls[0].phase, 2); // caiu, e o jogador junto (na lava)
  assert.equal(s.deaths, 1);
  run(level, s, IDLE, 0.8);
  // Ao renascer, todos os blocos voltam (e este já treme de novo: está sob o jogador).
  assert.ok(s.player.alive);
  assert.equal(s.player.y + PLAYER_H, 4 * TILE);
  assert.notEqual(s.falls[0].phase, 2);
});

test("bloco que cai não reaparece dentro do jogador", () => {
  const level = mini(["......", "......", "......", ".S....", "#X####", "#.###F", "######"]);
  const s = createState(level);
  run(level, s, IDLE, 0.8);
  assert.equal(s.falls[0].phase, 2);
  // Mantém o jogador dentro do espaço do bloco quando o tempo de voltar acaba.
  for (let i = 0; i < Math.round(3 / STEP); i++) {
    s.player.x = TILE + 8;
    s.player.y = 4 * TILE;
    s.player.vy = 0;
    step(level, s, IDLE);
  }
  assert.equal(s.falls[0].phase, 2, "bloco reapareceu dentro do jogador");
  assert.ok(s.player.alive);
  run(level, s, IDLE, 0.5); // jogador cai para o buraco de baixo; o bloco pode voltar
  assert.equal(s.falls[0].phase, 0);
  assert.ok(s.player.alive);
});

test("checkpoint antigo não faz voltar para trás", () => {
  const level = mini([".............", ".SC..C......F", "#############"]);
  const s = createState(level);
  run(level, s, { ...IDLE, right: true }, 1.2);
  assert.ok(s.checkpoints[0] && s.checkpoints[1]);
  const after = s.respawn.x;
  run(level, s, { ...IDLE, left: true }, 1);
  assert.equal(s.respawn.x, after);
  giveUp(s);
  run(level, s, IDLE, 1);
  assert.equal(s.player.x + PLAYER_W / 2, after);
});

test("moedas contam uma vez e a chegada termina a fase", () => {
  const level = mini([".......", ".S**.F.", "#######"]);
  const s = createState(level);
  run(level, s, { ...IDLE, right: true }, 3);
  assert.equal(s.coinsCollected, 2);
  assert.ok(s.finished);
  const t = s.time;
  run(level, s, { ...IDLE, right: true }, 1);
  assert.equal(s.time, t, "cronômetro continua depois de terminar");
});

test("plataforma móvel carrega o jogador", () => {
  const level = mini(
    ["..........", "..........", "..........", "S........F", "##......##"],
    { platforms: [{ x: 2, y: 4, w: 2, dx: 4, dy: 0, period: 4 }] },
  );
  const s = createState(level);
  s.player.x = 2 * TILE + 10;
  s.player.y = 4 * TILE - PLAYER_H - 1;
  run(level, s, IDLE, 2);
  assert.ok(s.player.alive);
  assert.equal(s.player.riding, 0);
  assert.ok(Math.abs(s.player.x - (s.platforms[0].x + 10)) < 1);
});

test("cair do mapa mata", () => {
  const level = mini(["......", ".S...F", "##..##"]);
  const s = createState(level);
  run(level, s, { ...IDLE, right: true }, 0.4);
  run(level, s, IDLE, 1.5);
  assert.ok(s.deaths >= 1);
});

test("segurar pulo durante a morte não pula sozinho ao voltar", () => {
  const level = mini([".....", ".S^.F", "#####"]);
  const s = createState(level);
  run(level, s, { ...IDLE, right: true }, 0.6);
  assert.equal(s.deaths, 1);
  let jumped = false;
  for (let i = 0; i < 240; i++) {
    step(level, s, { ...IDLE, jump: true });
    if (s.player.alive && s.events.some((e) => e.type === "jump")) jumped = true;
    s.events.length = 0;
  }
  assert.ok(!jumped);
});
