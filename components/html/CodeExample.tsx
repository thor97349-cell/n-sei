"use client";

import { useMemo, useState } from "react";
import { diagnose } from "@/lib/html/diagnostics";
import { useDebounced } from "@/lib/html/hooks";
import CodeEditor from "./CodeEditor";
import CodeView from "./CodeView";
import DiagnosticsList from "./DiagnosticsList";
import Preview from "./Preview";

/** Exemplo de código da aula. "Experimentar" transforma num mini-editor ao vivo. */
export default function CodeExample({
  code,
  caption,
  preview = true,
}: {
  code: string;
  caption?: string;
  preview?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(code);
  const live = useDebounced(draft, 250);
  const diagnostics = useMemo(() => (editing ? diagnose(live) : []), [editing, live]);
  const lines = code.split("\n").length;
  const previewHeight = Math.min(360, Math.max(110, lines * 22 + 40));

  return (
    <figure className="my-6 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-3 py-1.5">
        <figcaption className="text-xs font-medium text-stone-500">{caption ?? (editing ? "Editando: mude à vontade" : "Exemplo")}</figcaption>
        <div className="flex gap-1">
          {editing && draft !== code && (
            <button type="button" onClick={() => setDraft(code)} className="rounded-md px-2 py-1 text-xs text-stone-600 hover:bg-stone-200">
              Desfazer mudanças
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="rounded-md bg-violet-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-violet-700"
          >
            {editing ? "Fechar editor" : "✏️ Experimentar"}
          </button>
        </div>
      </div>
      {editing ? (
        <div className="space-y-2 p-2">
          <CodeEditor value={draft} onChange={setDraft} label="Editor do exemplo" minHeight={120} maxHeight={420} />
          {diagnostics.length > 0 && <DiagnosticsList items={diagnostics} />}
        </div>
      ) : (
        <CodeView code={code} />
      )}
      {(preview || editing) && (
        <div className="border-t border-stone-200">
          <p className="bg-stone-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-stone-400">Resultado</p>
          <Preview code={editing ? live : code} height={previewHeight} />
        </div>
      )}
    </figure>
  );
}
