import type { Metadata } from "next";
import TopBar from "@/components/html/TopBar";
import "./html.css";

export const metadata: Metadata = {
  title: {
    default: "HTML do Zero — Curso gratuito de HTML",
    template: "%s · HTML do Zero",
  },
  description:
    "Aprenda HTML do zero com aulas curtas, exemplos do dia a dia, testes que explicam cada erro e exercícios corrigidos na hora. Bônus de CSS e projeto final.",
};

export default function HtmlCourseLayout({ children }: LayoutProps<"/html">) {
  return (
    <div className="hz-root min-h-screen">
      <TopBar />
      <main id="conteudo-principal">{children}</main>
    </div>
  );
}
