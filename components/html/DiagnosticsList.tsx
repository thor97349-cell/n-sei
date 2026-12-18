import type { Diagnostic } from "@/lib/html/diagnostics";
import Rich from "./Rich";

export default function DiagnosticsList({
  items,
  onJump,
}: {
  items: Diagnostic[];
  onJump?: (line: number) => void;
}) {
  if (items.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
        <span aria-hidden>✓</span> Corretor: nenhum erro de digitação ou de estrutura encontrado.
      </div>
    );
  }
  const errors = items.filter((d) => d.severity === "error").length;
  return (
    <div className="rounded-lg border border-stone-200 bg-white text-sm" role="status">
      <p className="border-b border-stone-200 px-3 py-2 font-medium text-stone-700">
        Corretor: {errors > 0 ? `${errors} erro${errors > 1 ? "s" : ""}` : "nenhum erro"}
        {items.length - errors > 0 ? `, ${items.length - errors} aviso${items.length - errors > 1 ? "s" : ""}` : ""}
      </p>
      <ul className="divide-y divide-stone-100">
        {items.map((d, i) => (
          <li key={i} className="flex gap-3 px-3 py-2">
            <span
              className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold ${
                d.severity === "error" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"
              }`}
            >
              {d.severity === "error" ? "Erro" : "Aviso"}
            </span>
            <span className="text-stone-700">
              {onJump ? (
                <button
                  type="button"
                  onClick={() => onJump(d.line)}
                  className="mr-1 font-mono text-xs font-semibold text-violet-700 underline decoration-dotted hover:text-violet-900"
                >
                  linha {d.line}
                </button>
              ) : (
                <span className="mr-1 font-mono text-xs font-semibold text-violet-700">linha {d.line}</span>
              )}
              <Rich text={d.message} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
