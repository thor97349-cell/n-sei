// "Corretor" de HTML para iniciantes.
//
// O navegador nunca reclama de HTML errado: ele tenta adivinhar o que você
// quis dizer e segue em frente. Isso é ótimo para quem visita o site, mas
// péssimo para quem está aprendendo, porque o erro passa despercebido.
// Este módulo lê o código como texto e aponta, com linha e explicação em
// português, os erros mais comuns de quem está começando.

export type Severity = "error" | "warning";

export interface Diagnostic {
  line: number;
  severity: Severity;
  message: string;
}

const VOID = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
  "meta", "param", "source", "track", "wbr",
]);

// Tags cujo fechamento o HTML permite omitir. Avisamos, mas sem tratar como erro.
const OPTIONAL_CLOSE = new Set([
  "li", "p", "td", "th", "tr", "thead", "tbody", "tfoot", "option",
  "optgroup", "dt", "dd", "colgroup", "html", "head", "body",
]);

const RAW_TEXT = new Set(["script", "style", "textarea", "title"]);

const BLOCK_IN_P = new Set([
  "div", "ul", "ol", "dl", "table", "h1", "h2", "h3", "h4", "h5", "h6",
  "section", "article", "header", "footer", "nav", "form", "p",
  "blockquote", "pre", "figure", "main", "aside", "hr", "fieldset",
]);

const OBSOLETE: Record<string, string> = {
  center: "Para centralizar, use CSS: `text-align: center`.",
  font: "Para mudar fonte, cor e tamanho, use CSS.",
  marquee: "Texto correndo na tela não faz mais parte do HTML.",
  big: "Para aumentar o texto, use CSS (`font-size`).",
  strike: "Use `<del>` (texto removido) ou `<s>` (não vale mais).",
  tt: "Use `<code>` para trechos de código.",
  blink: "Essa tag nunca foi padrão e não funciona em nenhum navegador atual.",
  frame: "Use `<iframe>`.",
  frameset: "Use `<iframe>` ou um layout com CSS.",
};

const KNOWN = new Set([
  "a", "abbr", "address", "area", "article", "aside", "audio", "b", "base",
  "bdi", "bdo", "blockquote", "body", "br", "button", "canvas", "caption",
  "cite", "code", "col", "colgroup", "data", "datalist", "dd", "del",
  "details", "dfn", "dialog", "div", "dl", "dt", "em", "embed", "fieldset",
  "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5",
  "h6", "head", "header", "hgroup", "hr", "html", "i", "iframe", "img",
  "input", "ins", "kbd", "label", "legend", "li", "link", "main", "map",
  "mark", "menu", "meta", "meter", "nav", "noscript", "object", "ol",
  "optgroup", "option", "output", "p", "param", "picture", "pre",
  "progress", "q", "rp", "rt", "ruby", "s", "samp", "script", "search",
  "section", "select", "slot", "small", "source", "span", "strong",
  "style", "sub", "summary", "sup", "table", "tbody", "td", "template",
  "textarea", "tfoot", "th", "thead", "time", "title", "tr", "track", "u",
  "ul", "var", "video", "wbr",
  // SVG mais comum
  "svg", "path", "circle", "rect", "g", "line", "polygon", "polyline",
  "ellipse", "text", "defs", "use", "lineargradient", "stop",
]);

// Erros típicos de quem pensa em português.
const PT_TAGS: Record<string, string> = {
  titulo: "`<h1>` (título que aparece na página) ou `<title>` (nome que aparece na aba)",
  título: "`<h1>` (título que aparece na página) ou `<title>` (nome que aparece na aba)",
  paragrafo: "`<p>`",
  parágrafo: "`<p>`",
  texto: "`<p>`",
  negrito: "`<strong>`",
  italico: "`<em>`",
  itálico: "`<em>`",
  imagem: "`<img>`",
  foto: "`<img>`",
  lista: "`<ul>` (lista com marcadores) ou `<ol>` (lista numerada)",
  item: "`<li>`",
  tabela: "`<table>`",
  linha: "`<tr>` (linha de tabela)",
  coluna: "`<td>` (célula de tabela)",
  celula: "`<td>`",
  célula: "`<td>`",
  botao: "`<button>`",
  botão: "`<button>`",
  formulario: "`<form>`",
  formulário: "`<form>`",
  cabecalho: "`<header>`",
  cabeçalho: "`<header>`",
  rodape: "`<footer>`",
  rodapé: "`<footer>`",
  quebra: "`<br>`",
  corpo: "`<body>`",
  cabeca: "`<head>`",
  cabeça: "`<head>`",
  entrada: "`<input>`",
  caixa: "`<div>`",
  secao: "`<section>`",
  seção: "`<section>`",
  artigo: "`<article>`",
};

// Atributos digitados errado com frequência.
const ATTR_TYPOS: Record<string, string> = {
  herf: "href", hfre: "href", hre: "href", hrf: "href", ref: "href",
  scr: "src", srs: "src", sorce: "src",
  atl: "alt", alr: "alt",
  clas: "class", classe: "class", calss: "class",
  tipe: "type", typ: "type", tipo: "type",
  nome: "name", nmae: "name",
  valor: "value", vaule: "value",
  palceholder: "placeholder", placholder: "placeholder", placeholer: "placeholder",
  requried: "required", requerid: "required", obrigatorio: "required",
  widht: "width", heigth: "height", hight: "height",
  taget: "target", traget: "target",
  fro: "for",
};

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}

function suggestTag(name: string): string | null {
  let best: string | null = null;
  let bestDist = name.length <= 3 ? 1 : 2;
  for (const known of KNOWN) {
    const d = levenshtein(name, known);
    if (d <= bestDist && (best === null || d < bestDist)) {
      best = known;
      bestDist = d;
    }
  }
  return best;
}

interface Open {
  name: string;
  line: number;
}

export function diagnose(src: string): Diagnostic[] {
  const out: Diagnostic[] = [];
  const lineStarts = [0];
  for (let k = 0; k < src.length; k++) if (src[k] === "\n") lineStarts.push(k + 1);
  const lineOf = (index: number) => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
  const add = (index: number, severity: Severity, message: string) =>
    out.push({ line: lineOf(index), severity, message });

  const stack: Open[] = [];
  const ids = new Map<string, number>();
  let i = 0;

  while (i < src.length) {
    const lt = src.indexOf("<", i);
    if (lt === -1) break;

    // Comentário
    if (src.startsWith("<!--", lt)) {
      const end = src.indexOf("-->", lt + 4);
      if (end === -1) {
        add(lt, "error", "Este comentário `<!--` nunca foi fechado. Tudo depois dele ficou escondido! Feche com `-->`.");
        break;
      }
      i = end + 3;
      continue;
    }

    // <!DOCTYPE html> e afins
    if (src.startsWith("<!", lt)) {
      const end = src.indexOf(">", lt);
      i = end === -1 ? src.length : end + 1;
      continue;
    }

    const head = /^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)/.exec(src.slice(lt, lt + 40));
    if (!head) {
      const spaced = /^<\s+\/?([a-zA-Z][a-zA-Z0-9]*)\s*\/?>/.exec(src.slice(lt, lt + 40));
      if (spaced) {
        add(lt, "error", `Tem um espaço logo depois do \`<\`. O navegador não entende \`< ${spaced[1]}>\`: escreva \`<${spaced[1]}>\`, tudo grudado.`);
      } else {
        add(lt, "warning", "Um `<` solto no texto pode confundir o navegador. Para mostrar o símbolo na página, escreva `&lt;`.");
      }
      i = lt + 1;
      continue;
    }

    const closing = head[1] === "/";
    const rawName = head[2];
    const name = rawName.toLowerCase();

    // Onde a tag termina?
    const gt = src.indexOf(">", lt + 1);
    const nextLt = src.indexOf("<", lt + 1);
    let tagText: string;
    if (gt === -1 || (nextLt !== -1 && nextLt < gt)) {
      add(lt, "error", `Faltou o \`>\` para fechar a tag \`<${closing ? "/" : ""}${rawName}\`. Toda tag começa com \`<\` e termina com \`>\`.`);
      const stop = nextLt === -1 ? src.length : nextLt;
      tagText = src.slice(lt, stop) + ">";
      i = stop;
    } else {
      tagText = src.slice(lt, gt + 1);
      i = gt + 1;
    }

    if ((tagText.match(/"/g)?.length ?? 0) % 2 === 1) {
      add(lt, "error", `As aspas de algum atributo em \`<${rawName}>\` foram abertas e não foram fechadas. Confira se todo \`"\` tem um par.`);
    }

    if (closing) {
      if (VOID.has(name)) {
        add(lt, "warning", `\`</${name}>\` não existe: \`<${name}>\` é uma tag vazia e não tem fechamento. Pode apagar o \`</${name}>\`.`);
        continue;
      }
      const top = stack[stack.length - 1];
      if (top && top.name === name) {
        stack.pop();
        continue;
      }
      const pos = stack.map((o) => o.name).lastIndexOf(name);
      if (pos === -1) {
        add(lt, "error", `\`</${name}>\` fecha uma tag que não está aberta. Ou falta um \`<${name}>\` antes, ou este fechamento está sobrando (ou repetido).`);
        continue;
      }
      while (stack.length > pos + 1) {
        const inner = stack.pop()!;
        if (OPTIONAL_CLOSE.has(inner.name)) {
          add(lt, "warning", `O \`<${inner.name}>\` da linha ${inner.line} não foi fechado antes de \`</${name}>\`. O navegador fecha sozinho, mas o certo é escrever \`</${inner.name}>\`.`);
        } else {
          add(lt, "error", `Ordem errada: antes de \`</${name}>\` você precisava fechar o \`<${inner.name}>\` aberto na linha ${inner.line}. Tags se fecham na ordem inversa: a última que abriu é a primeira que fecha.`);
        }
      }
      stack.pop();
      continue;
    }

    // Tag de abertura
    if (name in OBSOLETE) {
      add(lt, "warning", `\`<${name}>\` é uma tag antiga, que não faz mais parte do HTML. ${OBSOLETE[name]}`);
    } else if (/^h[7-9]$/.test(name)) {
      add(lt, "error", `\`<${name}>\` não existe: os títulos vão só de \`<h1>\` até \`<h6>\`.`);
    } else if (name in PT_TAGS) {
      add(lt, "error", `\`<${rawName}>\` não é uma tag do HTML (as tags são em inglês). Você quis dizer ${PT_TAGS[name]}?`);
    } else if (!KNOWN.has(name) && !name.includes("-")) {
      const s = suggestTag(name);
      add(lt, "error", s
        ? `\`<${rawName}>\` não existe no HTML. Será que você quis dizer \`<${s}>\`?`
        : `\`<${rawName}>\` não existe no HTML. Confira se o nome da tag está certo.`);
    }

    // Atributos
    const inner = tagText.slice(1 + rawName.length, -1).replace(/\/$/, "");
    const attrRe = /(?:^|\s)([a-zA-Z_:@][-\w:.]*)\s*(?:=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?/g;
    const attrs = new Map<string, string>();
    for (const m of inner.matchAll(attrRe)) {
      const attr = m[1].toLowerCase();
      const value = /=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/.exec(m[0]);
      attrs.set(attr, value ? (value[1] ?? value[2] ?? value[3] ?? "") : "");
      if (attr in ATTR_TYPOS) {
        // Conta como se estivesse certo, para não gerar um segundo aviso de "falta X".
        attrs.set(ATTR_TYPOS[attr], "");
        add(lt, "error", `O atributo \`${m[1]}\` em \`<${name}>\` está escrito errado. O certo é \`${ATTR_TYPOS[attr]}\`.`);
      }
    }
    const id = attrs.get("id");
    if (id) {
      if (ids.has(id)) {
        add(lt, "warning", `O \`id="${id}"\` já foi usado na linha ${ids.get(id)}. Um id é como um CPF: não pode se repetir na mesma página. Para repetir, use \`class\`.`);
      } else {
        ids.set(id, lineOf(lt));
      }
    }
    if (name === "img") {
      if (!attrs.has("src")) add(lt, "warning", "Esta `<img>` está sem `src`, então nenhuma imagem vai aparecer.");
      if (!attrs.has("alt")) add(lt, "warning", "Esta `<img>` está sem `alt`. O texto alternativo é lido para pessoas cegas e aparece se a imagem não carregar.");
    }
    if (name === "link" && !attrs.has("rel")) {
      add(lt, "warning", "Para criar um link clicável, use `<a href=\"...\">texto</a>`. A tag `<link>` serve só para ligar arquivos (como CSS) no `<head>` e precisa de `rel`.");
    }
    if (name === "a" && !attrs.has("href") && !attrs.has("id") && !attrs.has("name")) {
      add(lt, "warning", "Este `<a>` está sem `href`, então não leva a lugar nenhum. Exemplo: `<a href=\"https://...\">`.");
    }

    // Regras de aninhamento
    if (BLOCK_IN_P.has(name) && stack.some((o) => o.name === "p")) {
      add(lt, "warning", `\`<${name}>\` não pode ficar dentro de um \`<p>\`. O navegador fecha o parágrafo antes e a página fica diferente do esperado. Feche o \`</p>\` antes.`);
    }
    if (name === "a" && stack.some((o) => o.name === "a")) {
      add(lt, "error", "Não dá para colocar um link (`<a>`) dentro de outro link. Feche o primeiro `</a>` antes de abrir o segundo.");
    }
    if (name === "li" && !stack.some((o) => ["ul", "ol", "menu"].includes(o.name))) {
      add(lt, "warning", "`<li>` é um item de lista e precisa ficar dentro de `<ul>` ou `<ol>`.");
    }
    if (["td", "th", "tr"].includes(name) && !stack.some((o) => o.name === "table")) {
      add(lt, "warning", `\`<${name}>\` é parte de uma tabela e precisa ficar dentro de \`<table>\`.`);
    }

    const selfClosing = /\/\s*>$/.test(tagText);
    if (VOID.has(name) || selfClosing) continue;

    stack.push({ name, line: lineOf(lt) });

    if (RAW_TEXT.has(name)) {
      const close = src.toLowerCase().indexOf(`</${name}`, i);
      if (close === -1) {
        stack.pop();
        add(lt, "error", `O \`<${name}>\` nunca foi fechado. Faltou escrever \`</${name}>\`.`);
        break;
      }
      i = close;
    }
  }

  for (const open of stack) {
    if (["html", "head", "body"].includes(open.name)) {
      add(lineStarts[open.line - 1], "warning", `O \`<${open.name}>\` da linha ${open.line} não foi fechado. Não esqueça do \`</${open.name}>\`.`);
    } else if (OPTIONAL_CLOSE.has(open.name)) {
      add(lineStarts[open.line - 1], "warning", `O \`<${open.name}>\` da linha ${open.line} não foi fechado. O navegador perdoa, mas o certo é escrever \`</${open.name}>\`.`);
    } else {
      add(lineStarts[open.line - 1], "error", `O \`<${open.name}>\` aberto na linha ${open.line} nunca foi fechado. Faltou escrever \`</${open.name}>\`.`);
    }
  }

  out.sort((a, b) => (a.severity === b.severity ? a.line - b.line : a.severity === "error" ? -1 : 1));
  const seen = new Set<string>();
  return out.filter((d) => {
    const key = `${d.line}:${d.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 10);
}
