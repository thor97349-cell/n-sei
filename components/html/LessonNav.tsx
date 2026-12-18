"use client";

import Link from "next/link";
import { lessons, modules } from "@/lib/html/course";
import { isLessonDone, useProgress, type Progress } from "@/lib/html/progress";

function Status({ progress, slug }: { progress: Progress; slug: string }) {
  if (isLessonDone(progress, slug)) {
    return <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[11px] font-bold text-white" aria-label="concluída">✓</span>;
  }
  const p = progress[slug];
  if (p?.quiz || p?.exercise) {
    return <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-amber-400 text-[10px] text-amber-600" aria-label="em andamento">½</span>;
  }
  return <span className="h-5 w-5 shrink-0 rounded-full border-2 border-stone-300" aria-hidden />;
}

/** Lista de todos os módulos e aulas, com o progresso de cada uma. */
export default function LessonNav({ current }: { current?: string }) {
  const progress = useProgress();
  return (
    <nav aria-label="Aulas do curso" className="space-y-5">
      {modules.map((m, mi) => (
        <div key={m.id}>
          <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Módulo {mi + 1} · {m.title}
          </p>
          <ul className="space-y-0.5">
            {m.lessons.map((l) => {
              const n = lessons.indexOf(l) + 1;
              const active = l.slug === current;
              return (
                <li key={l.slug}>
                  <Link
                    href={`/html/${l.slug}`}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm ${
                      active ? "bg-violet-100 font-semibold text-violet-900" : "text-stone-700 hover:bg-stone-100"
                    }`}
                  >
                    <Status progress={progress} slug={l.slug} />
                    <span className="min-w-0 flex-1 truncate">
                      <span className="mr-1 text-stone-400">{n}.</span>
                      {l.title}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
