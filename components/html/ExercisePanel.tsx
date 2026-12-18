"use client";

import { useMemo, useRef, useState } from "react";
import type { Exercise } from "@/lib/html/types";
import { diagnose } from "@/lib/html/diagnostics";
import { useDebounced } from "@/lib/html/hooks";
import { clearDraft, loadDraft, saveDraft, saveExercise } from "@/lib/html/progress";
import CodeEditor, { type CodeEditorHandle } from "./CodeEditor";
import CodeView from "./CodeView";
import DiagnosticsList from "./DiagnosticsList";
import Preview from "./Preview";
import Rich from "./Rich";

interface Result {
  label: string;
  ok: boolean;
  fail: string;
}

function runChecks(exercise: Exercise, src: string): Result[] {
  const doc = new DOMParser().parseFromString(src, "text/html");
  const flat = src.toLowerCase().replace(/\s+/g, " ");
  return exercise.checks.map((c) => {
    let ok = false;
    try {
      ok = c.test({ doc, src, flat });
    } catch {
      ok = false;
    }
    return { label: c.label, ok, fail: c.fail };
  });
}

/** Só é montado no navegador (lê o rascunho salvo no localStorage). */
export default function ExercisePanel({
  slug,
  exercise,
  done,
}: {
  slug: string;
  exercise: Exercise;
  done: boolean;
}) {
  const draftId = `aula:${slug}`;
  const [code, setCode] = useState(() => loadDraft(draftId) ?? exercise.starter);
  const [results, setResults] = useState<Result[] | null>(null);
  const [checkedCode, setCheckedCode] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [hintsShown, setHintsShown] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const editorRef = useRef<CodeEditorHandle>(null);

  const live = useDebounced(code, 300);
  const diagnostics = useMemo(() => diagnose(live), [live]);
  const passed = results !== null && results.every((r) => r.ok);
  const stale = checkedCode !== null && checkedCode !== code;

  function update(value: string) {
    setCode(value);
    saveDraft(draftId, value);
  }

  function check() {
    const r = runChecks(exercise, code);
    setResults(r);
    setCheckedCode(code);
    setAttempts((a) => a + 1);
    if (r.every((x) => x.ok)) saveExercise(slug);
  }

  function reset() {
    if (code !== exercise.starter && !window.confirm("Apagar o que você escreveu e começar de novo?")) return;
    setCode(exercise.starter);
    clearDraft(draftId);
    setResults(null);
    setCheckedCode(null);
  }

  function applySolution() {
    if (!window.confirm("Trocar o seu código pela solução? (Dica: tente entender cada linha depois!)")) return;
    update(exercise.solution);
  }

  const failed = results?.filter((r) => !r.ok) ?? [];
  // Se a primeira linha do enunciado termina em ":", ela vira a introdução da lista.
  const hasIntro = exercise.task.length > 1 && exercise.task[0].trim().endsWith(":");
  const intro = hasIntro ? exercise.task[0] : null;
  const items = hasIntro ? exercise.task.slice(1) : exercise.task;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-violet-600">Exercício</p>
        <h3 className="mb-2 text-lg font-semibold text-stone-900">{exercise.title}</h3>
        {intro && (
          <p className="mb-1 text-[15px] leading-relaxed text-stone-700">
            <Rich text={intro} />
          </p>
        )}
        <ul className="list-disc space-y-1 pl-5 text-[15px] leading-relaxed text-stone-700">
          {items.map((t, i) => (
            <li key={i}>
              <Rich text={t} />
            </li>
          ))}
        </ul>
        {done && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
            ✓ Você já concluiu este exercício. Pode treinar de novo à vontade.
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-stone-700">Seu código</p>
            <p className="hidden text-xs text-stone-400 sm:block">Tab = recuo · Ctrl+Enter = conferir</p>
          </div>
          <CodeEditor ref={editorRef} value={code} onChange={update} label="Editor do exercício" minHeight={280} onSubmit={check} />
        </div>
        <div className="min-w-0 space-y-2">
          <p className="text-sm font-semibold text-stone-700">Resultado ao vivo</p>
          <div className="overflow-hidden rounded-lg border border-stone-200">
            <Preview code={live} height={280} title="Resultado do seu código" />
          </div>
        </div>
      </div>

      <DiagnosticsList items={diagnostics} onJump={(line) => editorRef.current?.focusLine(line)} />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={check}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-violet-700"
        >
          Conferir meu código
        </button>
        <button
          type="button"
          onClick={() => setHintsShown((n) => Math.min(n + 1, exercise.hints.length))}
          disabled={hintsShown >= exercise.hints.length}
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
        >
          💡 {hintsShown === 0 ? "Quero uma dica" : hintsShown < exercise.hints.length ? "Mais uma dica" : "Sem mais dicas"}
        </button>
        <button
          type="button"
          onClick={() => setShowSolution((v) => !v)}
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
        >
          {showSolution ? "Esconder solução" : attempts >= 2 || done ? "Ver solução" : "Ver solução (tente antes!)"}
        </button>
        <button type="button" onClick={reset} className="ml-auto rounded-lg px-3 py-2 text-sm text-stone-500 hover:bg-stone-100 hover:text-stone-700">
          Recomeçar
        </button>
      </div>

      {hintsShown > 0 && (
        <div className="space-y-2">
          {exercise.hints.slice(0, hintsShown).map((hint, i) => (
            <div key={i} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <span className="font-semibold">Dica {i + 1}:</span> <Rich text={hint} />
            </div>
          ))}
        </div>
      )}

      {results && (
        <div
          aria-live="polite"
          className={`rounded-xl border p-4 ${passed ? "border-emerald-300 bg-emerald-50" : "border-stone-200 bg-white"}`}
        >
          {passed ? (
            <p className="mb-3 text-base font-semibold text-emerald-800">
              🎉 Perfeito! Tudo certo{attempts === 1 ? " de primeira" : ""}.
            </p>
          ) : (
            <p className="mb-3 text-base font-semibold text-stone-800">
              Quase lá: {results.length - failed.length} de {results.length} itens certos.
            </p>
          )}
          {stale && <p className="mb-3 text-xs text-stone-500">Você mudou o código depois de conferir. Clique em “Conferir” de novo para atualizar.</p>}
          <ul className="space-y-2">
            {results.map((r, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${r.ok ? "bg-emerald-500" : "bg-red-400"}`}>
                  {r.ok ? "✓" : "✗"}
                </span>
                <div>
                  <p className={r.ok ? "text-stone-600" : "font-medium text-stone-900"}>{r.label}</p>
                  {!r.ok && (
                    <p className="mt-0.5 text-stone-600">
                      <span className="font-medium text-red-700">Onde errou: </span>
                      <Rich text={r.fail} />
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {!passed && diagnostics.some((d) => d.severity === "error") && (
            <p className="mt-3 text-sm text-stone-600">
              👀 O corretor também encontrou erros de digitação no seu código (lista acima). Às vezes consertar um deles já resolve vários itens.
            </p>
          )}
        </div>
      )}

      {showSolution && (
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-3 py-1.5">
            <p className="text-xs font-medium text-stone-500">Uma solução possível (existem outras!)</p>
            <button type="button" onClick={applySolution} className="rounded-md px-2 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-100">
              Usar no editor
            </button>
          </div>
          <CodeView code={exercise.solution} />
        </div>
      )}
    </div>
  );
}
