import type { Block } from "@/lib/html/types";
import CodeExample from "./CodeExample";
import Rich from "./Rich";

function Callout({ tone, title, text }: { tone: "tip" | "warn" | "daily"; title: string; text: string }) {
  const styles = {
    tip: "border-sky-200 bg-sky-50 text-sky-950",
    warn: "border-amber-200 bg-amber-50 text-amber-950",
    daily: "border-violet-200 bg-violet-50 text-violet-950",
  }[tone];
  const icon = { tip: "💡", warn: "⚠️", daily: "🏠" }[tone];
  return (
    <aside className={`my-5 rounded-xl border px-4 py-3 text-[15px] leading-relaxed ${styles}`}>
      <p className="mb-0.5 font-semibold">
        <span aria-hidden className="mr-1.5">{icon}</span>
        {title}
      </p>
      <p><Rich text={text} /></p>
    </aside>
  );
}

export default function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "p":
            return <p key={i} className="my-4 text-[16px] leading-relaxed text-stone-700"><Rich text={b.text} /></p>;
          case "h":
            return <h2 key={i} className="mb-3 mt-10 text-xl font-bold text-stone-900">{b.text}</h2>;
          case "list": {
            const Tag = b.ordered ? "ol" : "ul";
            return (
              <Tag key={i} className={`my-4 space-y-1.5 pl-6 text-[16px] leading-relaxed text-stone-700 ${b.ordered ? "list-decimal" : "list-disc"}`}>
                {b.items.map((item, j) => <li key={j} className="pl-1"><Rich text={item} /></li>)}
              </Tag>
            );
          }
          case "code":
            return <CodeExample key={i} code={b.code} caption={b.caption} preview={b.preview !== false} />;
          case "tip":
            return <Callout key={i} tone="tip" title="Dica" text={b.text} />;
          case "warn":
            return <Callout key={i} tone="warn" title="Atenção" text={b.text} />;
          case "daily":
            return <Callout key={i} tone="daily" title={`No dia a dia: ${b.title}`} text={b.text} />;
          case "table":
            return (
              <div key={i} className="my-5 overflow-x-auto rounded-xl border border-stone-200 bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="bg-stone-50 text-stone-600">
                    <tr>{b.head.map((c, j) => <th key={j} scope="col" className="px-3 py-2 font-semibold">{c}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {b.rows.map((row, j) => (
                      <tr key={j}>{row.map((c, k) => <td key={k} className="px-3 py-2 align-top text-stone-700"><Rich text={c} /></td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </>
  );
}
