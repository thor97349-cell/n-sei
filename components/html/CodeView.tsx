import { highlightHtml } from "@/lib/html/highlight";

/** Código colorido, só para leitura. */
export default function CodeView({ code, className = "" }: { code: string; className?: string }) {
  return (
    <pre
      className={`hz-code overflow-x-auto bg-slate-900 px-4 py-3 ${className}`}
      dangerouslySetInnerHTML={{ __html: highlightHtml(code) }}
    />
  );
}
