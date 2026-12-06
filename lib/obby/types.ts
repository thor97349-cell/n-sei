// Tipos do Obby 2D. Este arquivo só tem tipos: o motor e as fases importam
// com `import type`, o que deixa os testes rodarem direto no Node.

export type Difficulty = "facil" | "medio" | "dificil" | "extremo";

export type CharacterId = "homem" | "mulher";

/** Algo que vai e volta entre dois pontos (em tiles), suavemente. */
export interface MoverDef {
  /** Posição inicial, em tiles. */
  x: number;
  y: number;
  /** Deslocamento até o outro extremo, em tiles. */
  dx: number;
  dy: number;
  /** Segundos para ir e voltar. */
  period: number;
  /** Fase inicial, de 0 a 1. */
  phase?: number;
}

/** Plataforma móvel: só colide por cima (dá para pular através dela). */
export interface PlatformDef extends MoverDef {
  /** Largura em tiles. `x`,`y` é o canto superior esquerdo. */
  w: number;
}

/** Serra giratória: encostou, perdeu. `x`,`y` é o centro, em tiles. */
export interface SawDef extends MoverDef {
  /** Raio em tiles. */
  r: number;
}

/**
 * Mapa em texto, uma string por linha, todas do mesmo tamanho:
 *   .  vazio            #  bloco          -  plataforma (atravessável por baixo)
 *   ^  espinho (chão)   v  espinho (teto) L  lava
 *   X  bloco que cai    J  trampolim      *  moeda
 *   C  checkpoint       S  início         F  chegada
 */
export interface LevelDef {
  id: string;
  name: string;
  difficulty: Difficulty;
  tip: string;
  map: string[];
  platforms?: PlatformDef[];
  saws?: SawDef[];
}

export interface Input {
  left: boolean;
  right: boolean;
  jump: boolean;
}
