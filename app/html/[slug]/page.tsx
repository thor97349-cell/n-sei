import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LessonView from "@/components/html/LessonView";
import { findLesson, lessons } from "@/lib/html/course";

export const dynamicParams = false;

export function generateStaticParams() {
  return lessons.map((l) => ({ slug: l.slug }));
}

export async function generateMetadata(props: PageProps<"/html/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const found = findLesson(slug);
  if (!found) return {};
  return { title: `Aula ${found.number}: ${found.lesson.title}`, description: found.lesson.description };
}

export default async function LessonPage(props: PageProps<"/html/[slug]">) {
  const { slug } = await props.params;
  if (!findLesson(slug)) notFound();
  return <LessonView slug={slug} />;
}
