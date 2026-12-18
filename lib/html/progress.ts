// Progresso do curso salvo no navegador (localStorage). Sem login: cada
// navegador guarda o seu.
import { useSyncExternalStore } from "react";

const KEY = "html-do-zero:progresso:v1";
const DRAFT_PREFIX = "html-do-zero:rascunho:";

export interface LessonProgress {
  /** Melhor resultado no quiz (acertos de primeira). */
  quiz?: { correct: number; total: number };
  exercise?: boolean;
}

export type Progress = Record<string, LessonProgress>;

const EMPTY: Progress = {};
let cache: Progress | null = null;
const listeners = new Set<() => void>();

function read(): Progress {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
    cache = parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    cache = {};
  }
  return cache!;
}

function write(next: Progress) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Modo anônimo ou armazenamento cheio: o progresso vale só nesta aba.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function saveQuiz(slug: string, correct: number, total: number) {
  const p = read();
  const prev = p[slug]?.quiz;
  if (prev && prev.correct >= correct) {
    if (prev.total === total) return;
  }
  write({ ...p, [slug]: { ...p[slug], quiz: { correct: Math.max(correct, prev?.correct ?? 0), total } } });
}

export function saveExercise(slug: string) {
  const p = read();
  if (p[slug]?.exercise) return;
  write({ ...p, [slug]: { ...p[slug], exercise: true } });
}

export function isLessonDone(p: Progress, slug: string) {
  return Boolean(p[slug]?.quiz && p[slug]?.exercise);
}

export function resetProgress() {
  try {
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(DRAFT_PREFIX)) window.localStorage.removeItem(key);
    }
  } catch {}
  write({});
}

export function loadDraft(id: string): string | null {
  try {
    return window.localStorage.getItem(DRAFT_PREFIX + id);
  } catch {
    return null;
  }
}

export function saveDraft(id: string, code: string) {
  try {
    window.localStorage.setItem(DRAFT_PREFIX + id, code);
  } catch {}
}

export function clearDraft(id: string) {
  try {
    window.localStorage.removeItem(DRAFT_PREFIX + id);
  } catch {}
}
