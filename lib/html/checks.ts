// Atalhos para escrever as conferências dos exercícios.
import type { CheckContext } from "./types";

type Test = (ctx: CheckContext) => boolean;

const norm = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

/** Existe ao menos um elemento que casa com o seletor CSS. */
export const has = (selector: string): Test => ({ doc }) => doc.querySelector(selector) !== null;

/** Existem ao menos `n` elementos que casam com o seletor. */
export const atLeast = (selector: string, n: number): Test => ({ doc }) =>
  doc.querySelectorAll(selector).length >= n;

/** Algum elemento do seletor tem texto (não vazio, ou que casa com `re`). */
export const withText = (selector: string, re: RegExp = /\S/): Test => ({ doc }) =>
  Array.from(doc.querySelectorAll(selector)).some((el) => re.test(norm(el.textContent)));

/** Algum elemento do seletor tem o atributo (não vazio, ou que casa com `re`). */
export const withAttr = (selector: string, attr: string, re: RegExp = /\S/): Test => ({ doc }) =>
  Array.from(doc.querySelectorAll(selector)).some((el) => {
    const value = el.getAttribute(attr);
    return value !== null && re.test(value.trim());
  });

/** O código digitado casa com a expressão (útil para doctype, CSS, entidades...). */
export const source = (re: RegExp): Test => ({ src }) => re.test(src);

/** Todas as conferências passam. */
export const all = (...tests: Test[]): Test => (ctx) => tests.every((t) => t(ctx));

/** Texto visível do <body>, com espaços normalizados. */
export const bodyText = (doc: Document) => norm(doc.body?.textContent);

/** Conteúdo de todas as tags <style>, para conferir CSS. */
export const css = (doc: Document) =>
  Array.from(doc.querySelectorAll("style")).map((s) => s.textContent ?? "").join("\n");

/** Existe uma regra CSS para o seletor com a propriedade (e valor opcional). */
export const cssRule = (selector: RegExp, prop: string, value: RegExp = /\S/): Test => ({ doc }) => {
  const text = css(doc).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of text.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const selectors = m[1].split(",").map((s) => s.trim());
    if (!selectors.some((s) => selector.test(s))) continue;
    for (const decl of m[2].split(";")) {
      const [p, ...v] = decl.split(":");
      if (p && p.trim().toLowerCase() === prop && value.test(v.join(":").trim())) return true;
    }
  }
  return false;
};

/** Todo campo do seletor tem um rótulo: <label for>, <label> em volta ou aria-label. */
export const labelled = (selector: string): Test => ({ doc }) => {
  const fields = Array.from(doc.querySelectorAll(selector));
  return fields.length > 0 && fields.every((el) => {
    if (el.getAttribute("aria-label")?.trim()) return true;
    if (el.closest("label")) return true;
    const id = el.getAttribute("id");
    return Boolean(id && doc.querySelector(`label[for="${CSS.escape(id)}"]`));
  });
};
