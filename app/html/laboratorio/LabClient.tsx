"use client";

import Playground from "@/components/html/Playground";
import { useIsClient } from "@/lib/html/hooks";

// O laboratório lê o rascunho salvo no navegador, então só monta no cliente.
export default function LabClient() {
  const isClient = useIsClient();
  if (!isClient) return <div className="mx-auto mt-6 h-[480px] max-w-7xl animate-pulse rounded-xl bg-stone-200" />;
  return <Playground />;
}
