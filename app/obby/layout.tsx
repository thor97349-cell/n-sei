import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Obby Aventura 2D",
  description:
    "Jogo de obby em 2D: escolha entre dois personagens e vença seis fases com espinhos, lava, serras e plataformas móveis.",
};

export default function ObbyLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-slate-950">{children}</div>;
}
