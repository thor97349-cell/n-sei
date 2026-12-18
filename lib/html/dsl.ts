// Atalhos para escrever as aulas de forma enxuta.
import type { Block, RichText } from "./types";

export const p = (text: RichText): Block => ({ type: "p", text });
export const h = (text: string): Block => ({ type: "h", text });
export const ul = (...items: RichText[]): Block => ({ type: "list", items });
export const ol = (...items: RichText[]): Block => ({ type: "list", items, ordered: true });
export const tip = (text: RichText): Block => ({ type: "tip", text });
export const warn = (text: RichText): Block => ({ type: "warn", text });
export const daily = (title: string, text: RichText): Block => ({ type: "daily", title, text });
export const table = (head: string[], ...rows: RichText[][]): Block => ({ type: "table", head, rows });

/** Exemplo de código com o resultado renderizado logo abaixo. */
export const code = (code: string, caption?: string): Block => ({ type: "code", code: code.trim(), caption });

/** Exemplo de código sem o resultado (para trechos que não fazem sentido sozinhos). */
export const snippet = (code: string, caption?: string): Block => ({
  type: "code",
  code: code.trim(),
  caption,
  preview: false,
});
