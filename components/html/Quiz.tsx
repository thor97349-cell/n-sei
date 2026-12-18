"use client";

import { useState } from "react";
import type { QuizQuestion } from "@/lib/html/types";
import { seededOrder } from "@/lib/html/hooks";
import { saveQuiz } from "@/lib/html/progress";
import CodeView from "./CodeView";
import Rich from "./Rich";

const LETTERS = "ABCDEFG";

// Para cada pergunta guardamos as alternativas já tentadas, na ordem.
type Attempts = number[][];

export default function Quiz({ slug, questions }: { slug: string; questions: QuizQuestion[] }) {
  const [attempts, setAttempts] = useState<Attempts>(() => questions.map(() => []));
  const [round, setRound] = useState(0);

  const solved = (i: number) => attempts[i].includes(questions[i].answer);
  const allSolved = questions.every((_, i) => solved(i));
  const firstTry = questions.filter((q, i) => attempts[i][0] === q.answer).length;

  function pick(qi: number, option: number) {
    if (solved(qi) || attempts[qi].includes(option)) return;
    const next = attempts.map((a, i) => (i === qi ? [...a, option] : a));
    setAttempts(next);
    if (questions.every((q, i) => next[i].includes(q.answer))) {
      saveQuiz(slug, questions.filter((q, i) => next[i][0] === q.answer).length, questions.length);
    }
  }

  function restart() {
    setAttempts(questions.map(() => []));
    setRound((r) => r + 1);
  }

  return (
    <div className="space-y-6">
      {questions.map((q, qi) => {
        const order = seededOrder(q.options.length, `${slug}:${qi}:${round}`);
        const tried = attempts[qi];
        const last = tried[tried.length - 1];
        const isSolved = solved(qi);
        const wrongCount = tried.filter((o) => o !== q.answer).length;
        return (
          <fieldset key={`${round}-${qi}`} className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
            <legend className="sr-only">Pergunta {qi + 1}</legend>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-violet-600">
              Pergunta {qi + 1} de {questions.length}
            </p>
            <p className="mb-3 text-[15px] font-medium leading-relaxed text-stone-900">
              <Rich text={q.question} />
            </p>
            {q.code && <CodeView code={q.code} className="mb-3 rounded-lg" />}
            <div className="grid gap-2">
              {order.map((oi, pos) => {
                const wasTried = tried.includes(oi);
                const correct = oi === q.answer;
                const revealCorrect = correct && (isSolved || wrongCount >= 2);
                let style = "border-stone-200 hover:border-violet-400 hover:bg-violet-50";
                if (wasTried && correct) style = "border-emerald-500 bg-emerald-50";
                else if (wasTried) style = "border-red-300 bg-red-50 opacity-80";
                else if (revealCorrect) style = "border-emerald-400 border-dashed";
                else if (isSolved) style = "border-stone-200 opacity-60";
                return (
                  <button
                    key={oi}
                    type="button"
                    onClick={() => pick(qi, oi)}
                    disabled={isSolved || wasTried}
                    aria-pressed={wasTried}
                    className={`flex items-start gap-3 rounded-lg border-2 px-3 py-2.5 text-left text-sm transition-colors disabled:cursor-default ${style}`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        wasTried && correct ? "bg-emerald-500 text-white" : wasTried ? "bg-red-400 text-white" : "bg-stone-100 text-stone-500"
                      }`}
                    >
                      {wasTried ? (correct ? "✓" : "✗") : LETTERS[pos]}
                    </span>
                    <span className="text-stone-800"><Rich text={q.options[oi]} /></span>
                  </button>
                );
              })}
            </div>
            <div aria-live="polite">
              {last !== undefined && (
                last === q.answer ? (
                  <div className="mt-3 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900">
                    <p className="font-semibold">{wrongCount === 0 ? "Acertou de primeira! 🎉" : "Isso, agora sim! ✅"}</p>
                    <p className="mt-0.5"><Rich text={q.explain} /></p>
                  </div>
                ) : (
                  <div className="mt-3 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-900">
                    <p className="font-semibold">Não é essa. Por quê?</p>
                    <p className="mt-0.5"><Rich text={q.why?.[last] ?? "Releia a pergunta com calma e tente outra alternativa."} /></p>
                    <p className="mt-1.5 text-red-700">
                      {wrongCount >= 2 ? "A resposta certa está marcada com borda verde tracejada. Clique nela para ver a explicação." : "Tente outra alternativa!"}
                    </p>
                  </div>
                )
              )}
            </div>
          </fieldset>
        );
      })}
      {allSolved && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-violet-200 bg-violet-50 p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-violet-900">
            <strong className="font-semibold">Quiz concluído!</strong> Você acertou {firstTry} de {questions.length} de primeira.
            {firstTry === questions.length ? " Mandou muito bem! 🏆" : " Os erros fazem parte: foi com eles que você aprendeu."}
          </p>
          <button type="button" onClick={restart} className="shrink-0 rounded-lg border border-violet-300 bg-white px-3 py-1.5 text-sm font-medium text-violet-700 hover:bg-violet-100">
            Refazer o quiz
          </button>
        </div>
      )}
    </div>
  );
}
