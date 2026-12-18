// Tipos do curso "HTML do Zero" (/html).
//
// O conteúdo das aulas fica em lib/html/lessons/*. Os exercícios trazem
// funções de correção, então esses módulos só podem ser importados por
// componentes de cliente (funções não atravessam a fronteira server → client).

/** Texto com formatação leve: `código` e **negrito**. */
export type RichText = string;

export type Block =
  | { type: "p"; text: RichText }
  | { type: "h"; text: string }
  | { type: "list"; items: RichText[]; ordered?: boolean }
  | {
      type: "code";
      code: string;
      /** Legenda curta acima do código. */
      caption?: string;
      /** Mostra o resultado renderizado abaixo do código (padrão: true). */
      preview?: boolean;
    }
  | { type: "tip"; text: RichText }
  | { type: "warn"; text: RichText }
  | { type: "daily"; title: string; text: RichText }
  | { type: "table"; head: string[]; rows: RichText[][] };

export interface QuizQuestion {
  question: RichText;
  /** Código opcional mostrado junto com a pergunta. */
  code?: string;
  options: RichText[];
  /** Índice da alternativa certa. */
  answer: number;
  /** Por que a certa está certa. */
  explain: RichText;
  /** Por que cada alternativa errada está errada (mesmo índice de options). */
  why?: (RichText | undefined)[];
}

export interface CheckContext {
  /** Documento já interpretado pelo navegador (DOMParser). */
  doc: Document;
  /** Código exatamente como a pessoa digitou. */
  src: string;
  /** Código em minúsculas e com espaços colapsados, para buscas simples. */
  flat: string;
}

export interface Check {
  /** O que está sendo conferido, em linguagem simples. */
  label: string;
  test: (ctx: CheckContext) => boolean;
  /** Explicação mostrada quando a conferência falha: o que faltou e como arrumar. */
  fail: RichText;
}

export interface Exercise {
  title: string;
  /** Enunciado: o que a pessoa deve construir. */
  task: RichText[];
  starter: string;
  checks: Check[];
  hints: RichText[];
  solution: string;
}

export interface Lesson {
  slug: string;
  title: string;
  description: string;
  minutes: number;
  goals: string[];
  content: Block[];
  recap: RichText[];
  quiz: QuizQuestion[];
  exercise: Exercise;
}

export interface Module {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
}
