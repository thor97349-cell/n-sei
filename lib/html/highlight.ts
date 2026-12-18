// Realce de sintaxe simples para HTML (e o CSS dentro de <style>).
// Devolve HTML com <span class="hl-..."> para usar com dangerouslySetInnerHTML.

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const span = (cls: string, s: string) => (s ? `<span class="hl-${cls}">${esc(s)}</span>` : "");

function highlightAttrs(s: string): string {
  let out = "";
  const re = /("[^"]*"?|'[^']*'?)|([^\s=/"']+)(?=\s*=)|(=)|(\s+)|([^\s=]+)/g;
  for (const m of s.matchAll(re)) {
    if (m[1]) out += span("s", m[1]);
    else if (m[2]) out += span("a", m[2]);
    else if (m[3]) out += span("p", m[3]);
    else if (m[4]) out += m[4];
    else if (m[5]) out += span(m[5] === "/" ? "p" : "a", m[5]);
  }
  return out;
}

function highlightTag(tag: string): string {
  const m = /^(<\/?|<!)([a-zA-Z][\w-]*)?([\s\S]*?)(\/?>)?$/.exec(tag);
  if (!m) return esc(tag);
  return span("p", m[1]) + span("t", m[2] ?? "") + highlightAttrs(m[3] ?? "") + span("p", m[4] ?? "");
}

function highlightCss(css: string): string {
  let out = "";
  let depth = 0;
  const re = /(\/\*[\s\S]*?(?:\*\/|$))|([{}])|([\w-]+)(?=\s*:)|(;)|([^{}/;]+|\/)/g;
  for (const m of css.matchAll(re)) {
    if (m[1]) out += span("c", m[1]);
    else if (m[2]) {
      depth += m[2] === "{" ? 1 : -1;
      out += span("p", m[2]);
    } else if (m[3]) out += depth > 0 ? span("cp", m[3]) : span("cs", m[3]);
    else if (m[4]) out += span("p", m[4]);
    else if (m[5]) out += depth > 0 ? span("cv", m[5]) : span("cs", m[5]);
  }
  return out;
}

export function highlightHtml(code: string): string {
  let out = "";
  let i = 0;
  while (i < code.length) {
    if (code.startsWith("<!--", i)) {
      const end = code.indexOf("-->", i + 4);
      const stop = end === -1 ? code.length : end + 3;
      out += span("c", code.slice(i, stop));
      i = stop;
      continue;
    }
    if (code[i] === "<" && /[a-zA-Z/!]/.test(code[i + 1] ?? "")) {
      let end = code.indexOf(">", i);
      const nextLt = code.indexOf("<", i + 1);
      if (end === -1 || (nextLt !== -1 && nextLt < end)) end = (nextLt === -1 ? code.length : nextLt) - 1;
      const tag = code.slice(i, end + 1);
      out += highlightTag(tag);
      i = end + 1;
      if (/^<style\b/i.test(tag)) {
        const close = code.toLowerCase().indexOf("</style", i);
        const stop = close === -1 ? code.length : close;
        out += highlightCss(code.slice(i, stop));
        i = stop;
      }
      continue;
    }
    if (code[i] === "&") {
      const m = /^&#?[a-zA-Z0-9]+;/.exec(code.slice(i, i + 12));
      if (m) {
        out += span("e", m[0]);
        i += m[0].length;
        continue;
      }
    }
    out += esc(code[i]);
    i++;
  }
  // Uma quebra extra no fim evita que a última linha "pule" no editor.
  return out + "\n";
}
