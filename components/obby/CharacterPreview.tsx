"use client";

import { useEffect, useRef } from "react";
import { drawCharacter } from "@/lib/obby/render";
import type { CharacterId } from "@/lib/obby/types";

const W = 120;
const H = 150;

/** Personagem correndo no lugar, para as telas de escolha. */
export default function CharacterPreview({ id, running = true }: { id: CharacterId; running?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    let raf = 0;
    const start = performance.now();
    const frame = (now: number) => {
      const t = (now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath();
      ctx.ellipse(W / 2, H - 14, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCharacter(ctx, id, W / 2, H - 14, { facing: 1, run: t * 1.2, moving: running, air: false }, 3);
      if (running) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [id, running]);

  return <canvas ref={ref} style={{ width: W, height: H }} aria-hidden="true" />;
}
