import type { Metadata } from "next";
import LabClient from "./LabClient";

export const metadata: Metadata = {
  title: "Laboratório",
  description: "Editor de HTML livre com resultado ao vivo e corretor de erros.",
};

export default function LaboratorioPage() {
  return <LabClient />;
}
