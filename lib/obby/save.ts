// Progresso do Obby 2D guardado no navegador (localStorage).

import type { CharacterId } from "./types";

export interface LevelRecord {
  /** Melhor tempo, em segundos. */
  time: number;
  /** Menos quedas numa mesma vitória. */
  deaths: number;
  /** Mais moedas numa mesma vitória. */
  coins: number;
}

export interface SaveData {
  character: CharacterId | null;
  /** Índice da fase mais avançada liberada (0 = só a primeira). */
  unlocked: number;
  best: Record<string, LevelRecord>;
}

const KEY = "obby2d:v1";

export const emptySave = (): SaveData => ({ character: null, unlocked: 0, best: {} });

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

/** Lê o progresso; qualquer coisa estranha (JSON quebrado, valores editados) vira padrão. */
export function loadSave(levelCount: number): SaveData {
  const save = emptySave();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!raw || typeof raw !== "object") return save;
    if (raw.character === "homem" || raw.character === "mulher") save.character = raw.character;
    if (isNum(raw.unlocked)) save.unlocked = Math.min(Math.floor(raw.unlocked), levelCount - 1);
    if (raw.best && typeof raw.best === "object") {
      for (const [id, r] of Object.entries(raw.best as Record<string, Partial<LevelRecord>>)) {
        if (r && isNum(r.time) && isNum(r.deaths) && isNum(r.coins)) {
          save.best[id] = { time: r.time, deaths: r.deaths, coins: r.coins };
        }
      }
    }
  } catch {
    // localStorage indisponível (modo privado) ou JSON inválido: começa do zero.
  }
  return save;
}

export function writeSave(save: SaveData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Sem espaço ou bloqueado: o jogo continua, só não guarda.
  }
}

/** Junta um resultado ao recorde (cada número no seu melhor). */
export function mergeRecord(old: LevelRecord | undefined, run: LevelRecord): LevelRecord {
  if (!old) return run;
  return {
    time: Math.min(old.time, run.time),
    deaths: Math.min(old.deaths, run.deaths),
    coins: Math.max(old.coins, run.coins),
  };
}
