// Índice do curso "HTML do Zero": módulos, aulas e navegação.
import type { Lesson, Module } from "./types";
import { primeirosPassos } from "./lessons/m1-primeiros-passos";
import { texto } from "./lessons/m2-texto";
import { linksEMidia } from "./lessons/m3-links-midia";
import { organizando } from "./lessons/m4-organizando";
import { formularios } from "./lessons/m5-formularios";
import { profissional } from "./lessons/m6-profissional";
import { cssBonus, projeto } from "./lessons/m7-css-e-projeto";

export const COURSE_NAME = "HTML do Zero";

export const modules: Module[] = [
  { id: "primeiros-passos", title: "Primeiros passos", description: "O que é HTML, tags e a estrutura de uma página.", lessons: primeirosPassos },
  { id: "texto", title: "Trabalhando com texto", description: "Títulos, parágrafos, destaques e símbolos especiais.", lessons: texto },
  { id: "links-midia", title: "Links e mídia", description: "Links, imagens, vídeos, áudios e mapas.", lessons: linksEMidia },
  { id: "organizando", title: "Organizando o conteúdo", description: "Listas, tabelas e caixas.", lessons: organizando },
  { id: "formularios", title: "Formulários", description: "Login, cadastro, pedidos e validação.", lessons: formularios },
  { id: "profissional", title: "HTML profissional", description: "Semântica, acessibilidade, SEO e boas práticas.", lessons: profissional },
  { id: "css", title: "Bônus: CSS", description: "Dê cor, forma e layout ao seu HTML.", lessons: cssBonus },
  { id: "projeto", title: "Projeto final", description: "Construa o site completo de um pequeno negócio.", lessons: projeto },
];

export const lessons: Lesson[] = modules.flatMap((m) => m.lessons);

export function findLesson(slug: string) {
  const index = lessons.findIndex((l) => l.slug === slug);
  if (index === -1) return null;
  const lesson = lessons[index];
  const moduleIndex = modules.findIndex((m) => m.lessons.includes(lesson));
  return {
    lesson,
    index,
    number: index + 1,
    module: modules[moduleIndex],
    moduleNumber: moduleIndex + 1,
    prev: lessons[index - 1] ?? null,
    next: lessons[index + 1] ?? null,
  };
}
