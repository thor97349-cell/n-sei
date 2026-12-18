"use client";

import Link from "next/link";
import { findLesson, lessons } from "@/lib/html/course";
import { useIsClient } from "@/lib/html/hooks";
import { isLessonDone, useProgress } from "@/lib/html/progress";
import Blocks from "./Blocks";
import ExercisePanel from "./ExercisePanel";
import LessonNav from "./LessonNav";
import Quiz from "./Quiz";
import Rich from "./Rich";

export default function LessonView({ slug }: { slug: string }) {
  const found = findLesson(slug)!;
  const { lesson, number, module, moduleNumber, prev, next } = found;
  const progress = useProgress();
  const isClient = useIsClient();
  const p = progress[slug];
  const done = isLessonDone(progress, slug);

  return (
    <div className="mx-auto flex max-w-7xl gap-8 px-4 py-6 lg:py-10">
      <aside className="hz-no-print sticky top-20 hidden h-[calc(100vh-6rem)] w-72 shrink-0 overflow-y-auto pb-10 lg:block">
        <LessonNav current={slug} />
      </aside>

      <article className="min-w-0 flex-1 lg:max-w-3xl">
        <details className="hz-no-print mb-6 rounded-xl border border-stone-200 bg-white lg:hidden">
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-stone-700">📚 Todas as aulas</summary>
          <div className="max-h-[60vh] overflow-y-auto border-t border-stone-200 p-2">
            <LessonNav current={slug} />
          </div>
        </details>

        <p className="text-sm font-medium text-violet-700">
          Módulo {moduleNumber} · {module.title}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">{lesson.title}</h1>
        <p className="mt-2 text-lg text-stone-600">{lesson.description}</p>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-500">
          <span>Aula {number} de {lessons.length}</span>
          <span>⏱ ~{lesson.minutes} min</span>
          {done && <span className="font-semibold text-emerald-700">✓ Concluída</span>}
        </p>

        <div className="mt-6 rounded-xl border border-stone-200 bg-white p-4">
          <p className="mb-2 text-sm font-semibold text-stone-900">🎯 Nesta aula você vai aprender a:</p>
          <ul className="space-y-1 text-[15px] text-stone-700">
            {lesson.goals.map((g, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-violet-500" aria-hidden>→</span>
                {g}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <Blocks blocks={lesson.content} />
        </div>

        <section className="mt-10 rounded-xl bg-stone-900 p-5 text-stone-100 hz-dark">
          <h2 className="mb-3 text-lg font-bold">📌 Resumindo</h2>
          <ul className="space-y-2 text-[15px] leading-relaxed">
            {lesson.recap.map((r, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-violet-300" aria-hidden>✓</span>
                <span><Rich text={r} /></span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12" aria-labelledby="quiz-titulo">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 id="quiz-titulo" className="text-2xl font-bold text-stone-900">🧠 Teste rápido</h2>
            {p?.quiz && <span className="text-sm text-stone-500">Melhor resultado: {p.quiz.correct}/{p.quiz.total} de primeira</span>}
          </div>
          <p className="mb-5 text-stone-600">Escolha uma alternativa. Se errar, a gente explica o porquê e você tenta de novo.</p>
          <Quiz key={slug} slug={slug} questions={lesson.quiz} />
        </section>

        <section className="mt-12" aria-labelledby="exercicio-titulo">
          <h2 id="exercicio-titulo" className="mb-2 text-2xl font-bold text-stone-900">🛠️ Mão na massa</h2>
          <p className="mb-5 text-stone-600">
            Escreva o código no editor e veja o resultado ao vivo. O corretor aponta erros de digitação enquanto você escreve, e o botão <strong>Conferir</strong> diz exatamente o que falta.
          </p>
          {isClient ? (
            <ExercisePanel key={slug} slug={slug} exercise={lesson.exercise} done={Boolean(p?.exercise)} />
          ) : (
            <div className="h-80 animate-pulse rounded-xl bg-stone-200" />
          )}
        </section>

        {done && (
          <div className="mt-10 rounded-xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-900">
            <p className="text-lg font-semibold">Aula concluída! 🎉</p>
            <p className="mt-1">{next ? `Próxima: ${next.title}.` : "Essa era a última aula. Volte para a página inicial do curso para ver seu certificado!"}</p>
          </div>
        )}
        {!done && isClient && (p?.quiz || p?.exercise) && (
          <p className="mt-10 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Para concluir a aula, falta {p?.quiz ? "o exercício" : "o teste rápido"}.
          </p>
        )}

        <nav className="hz-no-print mt-10 grid gap-3 border-t border-stone-200 pt-6 sm:grid-cols-2" aria-label="Navegação entre aulas">
          {prev ? (
            <Link href={`/html/${prev.slug}`} className="rounded-xl border border-stone-200 bg-white p-4 hover:border-violet-300">
              <span className="text-xs text-stone-500">← Aula anterior</span>
              <span className="mt-0.5 block font-semibold text-stone-900">{prev.title}</span>
            </Link>
          ) : (
            <Link href="/html" className="rounded-xl border border-stone-200 bg-white p-4 hover:border-violet-300">
              <span className="text-xs text-stone-500">← Voltar</span>
              <span className="mt-0.5 block font-semibold text-stone-900">Início do curso</span>
            </Link>
          )}
          {next ? (
            <Link href={`/html/${next.slug}`} className="rounded-xl border border-violet-200 bg-violet-50 p-4 text-right hover:border-violet-400">
              <span className="text-xs text-violet-600">Próxima aula →</span>
              <span className="mt-0.5 block font-semibold text-violet-950">{next.title}</span>
            </Link>
          ) : (
            <Link href="/html" className="rounded-xl border border-violet-200 bg-violet-50 p-4 text-right hover:border-violet-400">
              <span className="text-xs text-violet-600">Fim do curso →</span>
              <span className="mt-0.5 block font-semibold text-violet-950">Ver meu progresso e certificado</span>
            </Link>
          )}
        </nav>
      </article>
    </div>
  );
}
