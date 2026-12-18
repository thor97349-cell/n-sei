"use client";

import Link from "next/link";
import { COURSE_NAME, lessons } from "@/lib/html/course";
import { isLessonDone, useProgress } from "@/lib/html/progress";

export default function TopBar() {
  const progress = useProgress();
  const done = lessons.filter((l) => isLessonDone(progress, l.slug)).length;
  const pct = Math.round((done / lessons.length) * 100);
  return (
    <header className="hz-no-print sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4">
        <Link href="/html" className="flex items-center gap-2 font-semibold text-stone-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 font-mono text-sm text-white">&lt;/&gt;</span>
          <span>{COURSE_NAME}</span>
        </Link>
        <div className="ml-auto flex items-center gap-4">
          <div className="hidden items-center gap-2 sm:flex" title={`${done} de ${lessons.length} aulas concluídas`}>
            <div className="h-2 w-28 overflow-hidden rounded-full bg-stone-200">
              <div className="h-full rounded-full bg-violet-600 transition-all" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs font-medium text-stone-500">{done}/{lessons.length}</span>
          </div>
          <Link href="/html/laboratorio" className="rounded-lg px-3 py-1.5 text-sm font-medium text-violet-700 hover:bg-violet-50">
            🧪 Laboratório
          </Link>
        </div>
      </div>
    </header>
  );
}
