"use client";

import { useMemo, useRef, useState } from "react";
import { diagnose } from "@/lib/html/diagnostics";
import { useDebounced } from "@/lib/html/hooks";
import { loadDraft, saveDraft } from "@/lib/html/progress";
import CodeEditor, { type CodeEditorHandle } from "./CodeEditor";
import DiagnosticsList from "./DiagnosticsList";
import Preview from "./Preview";

const DRAFT_ID = "laboratorio";

const TEMPLATES: Record<string, { label: string; code: string }> = {
  esqueleto: {
    label: "Esqueleto de página",
    code: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Minha página</title>
</head>
<body>
  <h1>Olá!</h1>
  <p>Comece a escrever aqui.</p>
</body>
</html>
`,
  },
  cartao: {
    label: "Cartão de visita",
    code: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Ana Souza — Confeiteira</title>
  <style>
    body { font-family: sans-serif; background: #fdf2f8; display: flex; justify-content: center; padding: 32px; }
    .cartao { background: white; padding: 24px; border-radius: 16px; box-shadow: 0 4px 16px rgba(0,0,0,.08); text-align: center; max-width: 280px; }
    .cartao img { border-radius: 50%; }
    a { color: #be185d; }
  </style>
</head>
<body>
  <div class="cartao">
    <img src="imagens/perfil.svg" alt="Foto da Ana Souza" width="96" height="96">
    <h1>Ana Souza</h1>
    <p>Bolos e doces por encomenda</p>
    <p><a href="https://wa.me/5511999990000">WhatsApp</a> · <a href="mailto:ana@exemplo.com">E-mail</a></p>
  </div>
</body>
</html>
`,
  },
  cardapio: {
    label: "Cardápio",
    code: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Cardápio — Lanchonete do Zé</title>
  <style>
    body { font-family: sans-serif; max-width: 480px; margin: 24px auto; padding: 0 16px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 8px; border-bottom: 1px solid #ddd; text-align: left; }
    td:last-child, th:last-child { text-align: right; }
  </style>
</head>
<body>
  <h1>🍔 Lanchonete do Zé</h1>
  <table>
    <caption>Lanches</caption>
    <thead>
      <tr><th>Lanche</th><th>Preço</th></tr>
    </thead>
    <tbody>
      <tr><td>X-burger</td><td>R$ 18,00</td></tr>
      <tr><td>X-salada</td><td>R$ 20,00</td></tr>
      <tr><td>X-tudo</td><td>R$ 28,00</td></tr>
    </tbody>
  </table>
  <p><a href="https://wa.me/5511999990000">Peça pelo WhatsApp</a></p>
</body>
</html>
`,
  },
  vazio: { label: "Em branco", code: "" },
};

export default function Playground() {
  const [code, setCode] = useState(() => loadDraft(DRAFT_ID) ?? TEMPLATES.esqueleto.code);
  const live = useDebounced(code, 300);
  const diagnostics = useMemo(() => diagnose(live), [live]);
  const editorRef = useRef<CodeEditorHandle>(null);

  function update(value: string) {
    setCode(value);
    saveDraft(DRAFT_ID, value);
  }

  function loadTemplate(key: string) {
    const t = TEMPLATES[key];
    if (!t) return;
    if (code.trim() && code !== t.code && !window.confirm(`Trocar o seu código pelo modelo "${t.label}"?`)) return;
    update(t.code);
  }

  function download() {
    const blob = new Blob([code], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "index.html";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">🧪 Laboratório</h1>
          <p className="text-stone-600">Espaço livre para testar o que quiser. Seu código fica salvo neste navegador.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="modelo" className="text-sm text-stone-600">Modelo:</label>
          <select
            id="modelo"
            value=""
            onChange={(e) => loadTemplate(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm"
          >
            <option value="" disabled>Escolher…</option>
            {Object.entries(TEMPLATES).map(([key, t]) => (
              <option key={key} value={key}>{t.label}</option>
            ))}
          </select>
          <button type="button" onClick={download} className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-violet-700">
            ⬇ Baixar index.html
          </button>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <CodeEditor ref={editorRef} value={code} onChange={update} label="Editor do laboratório" minHeight={480} maxHeight={720} />
        <div className="overflow-hidden rounded-lg border border-stone-200">
          <Preview code={live} height={480} title="Resultado do laboratório" />
        </div>
      </div>
      <div className="mt-4">
        <DiagnosticsList items={diagnostics} onJump={(line) => editorRef.current?.focusLine(line)} />
      </div>
      <p className="mt-4 text-sm text-stone-500">
        Imagens disponíveis para testar: <code className="hz-inline-code">imagens/gato.svg</code>, <code className="hz-inline-code">imagens/pizza.svg</code>,{" "}
        <code className="hz-inline-code">imagens/padaria.svg</code>, <code className="hz-inline-code">imagens/pao.svg</code>,{" "}
        <code className="hz-inline-code">imagens/perfil.svg</code>, <code className="hz-inline-code">imagens/logo.svg</code> e{" "}
        <code className="hz-inline-code">imagens/mapa.svg</code>.
      </p>
    </div>
  );
}
