"use client";

import { useImperativeHandle, useMemo, useRef, type KeyboardEvent, type Ref } from "react";
import { highlightHtml } from "@/lib/html/highlight";

export interface CodeEditorHandle {
  /** Coloca o cursor no começo da linha (contando a partir de 1). */
  focusLine: (line: number) => void;
}

const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const LINE_HEIGHT = 20.8; // 13px × 1.6
const PADDING = 24;

export default function CodeEditor({
  value,
  onChange,
  label,
  minHeight = 200,
  maxHeight = 560,
  onSubmit,
  ref,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  minHeight?: number;
  maxHeight?: number;
  /** Ctrl+Enter */
  onSubmit?: () => void;
  ref?: Ref<CodeEditorHandle>;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  // Depois de Esc, o próximo Tab sai do editor em vez de inserir espaços
  // (para quem navega só com o teclado não ficar preso aqui dentro).
  const escaped = useRef(false);

  const html = useMemo(() => highlightHtml(value), [value]);
  const lineCount = value.split("\n").length;
  const height = Math.min(maxHeight, Math.max(minHeight, lineCount * LINE_HEIGHT + PADDING + 12));

  useImperativeHandle(ref, () => ({
    focusLine(line: number) {
      const ta = textareaRef.current;
      if (!ta) return;
      const lines = ta.value.split("\n");
      const pos = lines.slice(0, Math.max(0, line - 1)).reduce((n, l) => n + l.length + 1, 0);
      ta.focus();
      ta.setSelectionRange(pos, pos + (lines[line - 1]?.length ?? 0));
      ta.scrollTop = Math.max(0, (line - 3) * LINE_HEIGHT);
    },
  }));

  function syncScroll() {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) gutterRef.current.scrollTop = ta.scrollTop;
  }

  // Insere texto mantendo o "desfazer" (Ctrl+Z) do navegador funcionando.
  function insert(text: string) {
    const ta = textareaRef.current!;
    const ok =
      typeof document.execCommand === "function" &&
      (text === "" ? document.execCommand("delete") : document.execCommand("insertText", false, text));
    if (!ok) {
      ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, "end");
      onChange(ta.value);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    const ta = e.currentTarget;
    if (e.key === "Escape") {
      escaped.current = true;
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      onSubmit?.();
      return;
    }
    if (e.key === "Tab") {
      if (escaped.current) {
        escaped.current = false;
        return;
      }
      e.preventDefault();
      const { selectionStart: start, selectionEnd: end, value: v } = ta;
      const lineStart = v.lastIndexOf("\n", start - 1) + 1;
      if (e.shiftKey) {
        // Tira até dois espaços do começo da linha.
        const remove = /^ {1,2}/.exec(v.slice(lineStart))?.[0].length ?? 0;
        if (remove) {
          ta.setSelectionRange(lineStart, lineStart + remove);
          insert("");
          ta.setSelectionRange(Math.max(lineStart, start - remove), Math.max(lineStart, end - remove));
        }
      } else if (start !== end && v.slice(start, end).includes("\n")) {
        // Recuo de várias linhas selecionadas.
        const block = v.slice(lineStart, end);
        const indented = block.replace(/^/gm, "  ");
        ta.setSelectionRange(lineStart, end);
        insert(indented);
        ta.setSelectionRange(start + 2, end + (indented.length - block.length));
      } else {
        insert("  ");
      }
      return;
    }
    escaped.current = false;
    if (e.key === "Enter" && !e.shiftKey) {
      // Mantém o recuo da linha atual e acrescenta um nível depois de uma tag aberta.
      const { selectionStart: start, value: v } = ta;
      const lineStart = v.lastIndexOf("\n", start - 1) + 1;
      const current = v.slice(lineStart, start);
      let indent = /^\s*/.exec(current)?.[0] ?? "";
      const opened = /<([a-zA-Z][\w-]*)\b[^<>]*>\s*$/.exec(current);
      if (opened && !VOID_TAGS.has(opened[1].toLowerCase()) && !/\/>\s*$/.test(current)) {
        indent += "  ";
      }
      e.preventDefault();
      insert("\n" + indent);
    }
  }

  return (
    <div
      className="hz-code flex overflow-hidden rounded-lg bg-slate-900 ring-1 ring-slate-800"
      style={{ height }}
    >
      <div
        ref={gutterRef}
        aria-hidden
        className="select-none overflow-hidden border-r border-slate-800 py-3 pl-2 pr-2 text-right text-slate-500"
        style={{ minWidth: lineCount >= 100 ? 44 : 36 }}
      >
        {Array.from({ length: lineCount }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
        <div style={{ height: 40 }} />
      </div>
      <div className="hz-editor">
        <pre ref={preRef} aria-hidden dangerouslySetInnerHTML={{ __html: html }} />
        <textarea
          ref={textareaRef}
          value={value}
          aria-label={label}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          onChange={(e) => onChange(e.target.value)}
          onScroll={syncScroll}
          onKeyDown={handleKeyDown}
        />
      </div>
    </div>
  );
}
