"use client";

import Link from "next/link";
import { useState } from "react";
import { COURSE_NAME, lessons, modules } from "@/lib/html/course";
import { useIsClient } from "@/lib/html/hooks";
import { isLessonDone, resetProgress, useProgress } from "@/lib/html/progress";

const NAME_KEY = "html-do-zero:nome";
const totalMinutes = lessons.reduce((n, l) => n + l.minutes, 0);
const totalQuestions = lessons.reduce((n, l) => n + l.quiz.length, 0);

function Certificate() {
  const [name, setName] = useState(() => {
    try {
      return window.localStorage.getItem(NAME_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const today = new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  return (
    <section className="mb-12">
      <div className="hz-no-print mb-4 rounded-xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-900">
        <p className="text-xl font-bold">Você concluiu o curso inteiro! 🏆</p>
        <p className="mt-1">Escreva seu nome para gerar o certificado e imprima (ou salve em PDF pela janela de impressão).</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="nome-certificado">Seu nome</label>
          <input
            id="nome-certificado"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              try {
                window.localStorage.setItem(NAME_KEY, e.target.value);
              } catch {}
            }}
            placeholder="Seu nome completo"
            autoComplete="name"
            className="min-w-0 flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-stone-900"
          />
          <button type="button" onClick={() => window.print()} className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800">
            Imprimir certificado
          </button>
        </div>
      </div>
      <div className="rounded-2xl border-[6px] border-double border-violet-300 bg-white px-6 py-10 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-violet-600">Certificado de conclusão</p>
        <p className="mt-6 text-stone-600">Certificamos que</p>
        <p className="mt-2 font-serif text-3xl font-bold text-stone-900 sm:text-4xl">{name.trim() || "Seu nome aqui"}</p>
        <p className="mx-auto mt-4 max-w-xl text-stone-600">
          concluiu o curso <strong>{COURSE_NAME}</strong>, com {lessons.length} aulas, {totalQuestions} questões e {lessons.length} exercícios práticos de HTML e CSS, incluindo o projeto final.
        </p>
        <p className="mt-6 text-sm text-stone-500">{today}</p>
      </div>
    </section>
  );
}

export default function CourseHome() {
  const progress = useProgress();
  const isClient = useIsClient();
  const doneCount = lessons.filter((l) => isLessonDone(progress, l.slug)).length;
  const started = Object.keys(progress).length > 0;
  const nextLesson = lessons.find((l) => !isLessonDone(progress, l.slug));
  const allDone = doneCount === lessons.length;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20">
      <section className="hz-no-print py-12 sm:py-16">
        <p className="inline-flex rounded-full bg-violet-100 px-3 py-1 text-sm font-semibold text-violet-800">Curso gratuito · do zero absoluto</p>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-stone-900 sm:text-5xl">
          Aprenda HTML de verdade,<br className="hidden sm:block" /> uma tag de cada vez.
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-stone-600">
          Aulas curtas com exemplos do dia a dia (cardápio, loja, WhatsApp, receita de bolo), testes que explicam cada erro e exercícios que você escreve e o site corrige na hora.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/html/${(started && nextLesson ? nextLesson : lessons[0]).slug}`}
            className="rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white shadow-sm hover:bg-violet-700"
          >
            {isClient && started && nextLesson ? `Continuar: ${nextLesson.title} →` : "Começar a aula 1 →"}
          </Link>
          <Link href="/html/laboratorio" className="rounded-xl border border-stone-300 bg-white px-5 py-3 font-semibold text-stone-800 hover:bg-stone-50">
            🧪 Abrir o laboratório
          </Link>
        </div>
        <dl className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            [String(lessons.length), "aulas"],
            [String(totalQuestions), "perguntas com explicação"],
            [String(lessons.length), "exercícios corrigidos"],
            [`~${Math.round(totalMinutes / 60)}h`, "de conteúdo"],
          ].map(([value, label]) => (
            <div key={label} className="rounded-xl border border-stone-200 bg-white p-4">
              <dt className="sr-only">{label}</dt>
              <dd className="text-2xl font-bold text-stone-900">{value}</dd>
              <dd className="text-sm text-stone-500">{label}</dd>
            </div>
          ))}
        </dl>
      </section>

      {isClient && allDone && <Certificate />}

      <section className="hz-no-print mb-12 grid gap-4 sm:grid-cols-3">
        {[
          ["📖", "Leia", "Explicações em português simples, com exemplos que você pode editar e ver o resultado na hora."],
          ["🧠", "Teste", "Um quiz no fim de cada aula. Errou? A gente explica por que aquela alternativa está errada."],
          ["🛠️", "Pratique", "Um exercício por aula. O corretor aponta a linha do erro e o Conferir diz o que falta."],
        ].map(([icon, title, text]) => (
          <div key={title} className="rounded-xl border border-stone-200 bg-white p-5">
            <p className="text-2xl" aria-hidden>{icon}</p>
            <p className="mt-2 font-semibold text-stone-900">{title}</p>
            <p className="mt-1 text-sm leading-relaxed text-stone-600">{text}</p>
          </div>
        ))}
      </section>

      <section className="hz-no-print" aria-labelledby="conteudo">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 id="conteudo" className="text-2xl font-bold text-stone-900">Conteúdo do curso</h2>
          {isClient && started && (
            <p className="text-sm text-stone-600">
              {doneCount} de {lessons.length} aulas concluídas ({Math.round((doneCount / lessons.length) * 100)}%)
            </p>
          )}
        </div>
        <div className="space-y-4">
          {modules.map((m, mi) => {
            const mDone = m.lessons.filter((l) => isLessonDone(progress, l.slug)).length;
            return (
              <div key={m.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-5 py-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-violet-600">Módulo {mi + 1}</p>
                    <h3 className="text-lg font-bold text-stone-900">{m.title}</h3>
                    <p className="text-sm text-stone-500">{m.description}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${mDone === m.lessons.length ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-600"}`}>
                    {mDone}/{m.lessons.length}
                  </span>
                </div>
                <ul className="divide-y divide-stone-100">
                  {m.lessons.map((l) => {
                    const n = lessons.indexOf(l) + 1;
                    const p = progress[l.slug];
                    const done = isLessonDone(progress, l.slug);
                    return (
                      <li key={l.slug}>
                        <Link href={`/html/${l.slug}`} className="flex items-center gap-4 px-5 py-3 hover:bg-stone-50">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                              done ? "bg-emerald-500 text-white" : p ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-500"
                            }`}
                          >
                            {done ? "✓" : n}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-medium text-stone-900">{l.title}</span>
                            <span className="block truncate text-sm text-stone-500">{l.description}</span>
                          </span>
                          <span className="hidden shrink-0 text-xs text-stone-400 sm:block">
                            {p && !done ? (p.quiz ? "falta o exercício" : "falta o quiz") : `${l.minutes} min`}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
        {isClient && started && (
          <p className="mt-8 text-center text-sm text-stone-500">
            Seu progresso fica salvo neste navegador.{" "}
            <button
              type="button"
              className="underline hover:text-stone-700"
              onClick={() => {
                if (window.confirm("Apagar todo o progresso e os códigos dos exercícios? Isso não pode ser desfeito.")) resetProgress();
              }}
            >
              Apagar meu progresso
            </button>
          </p>
        )}
      </section>
    </div>
  );
}
