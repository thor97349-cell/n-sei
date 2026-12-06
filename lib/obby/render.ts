// Desenho do Obby 2D no canvas: cenário, blocos, perigos, personagens,
// partículas e HUD. Só lê o estado do motor, nunca o altera.

import {
  DEATH_TIME, PLATFORM_H, PLAYER_H, PLAYER_W, TILE,
  type GameEvent, type GameState, type Level,
} from "./engine";
import type { CharacterId, Difficulty } from "./types";

export const VIEW_W = 960;
export const VIEW_H = 560;

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  facil: "Fácil",
  medio: "Médio",
  dificil: "Difícil",
  extremo: "Extremo",
};

export const DIFFICULTY_COLOR: Record<Difficulty, string> = {
  facil: "#22c55e",
  medio: "#eab308",
  dificil: "#f97316",
  extremo: "#ef4444",
};

interface Theme {
  skyTop: string;
  skyBottom: string;
  hills: string;
  hillsFar: string;
  grass: string;
  grassLight: string;
  dirt: string;
  dirtDark: string;
}

const THEMES: Record<Difficulty, Theme> = {
  facil: {
    skyTop: "#38bdf8", skyBottom: "#e0f2fe", hills: "#86efac", hillsFar: "#bbf7d0",
    grass: "#16a34a", grassLight: "#4ade80", dirt: "#92400e", dirtDark: "#78350f",
  },
  medio: {
    skyTop: "#7c3aed", skyBottom: "#fdba74", hills: "#c2410c", hillsFar: "#fb923c",
    grass: "#65a30d", grassLight: "#a3e635", dirt: "#7c2d12", dirtDark: "#5b2110",
  },
  dificil: {
    skyTop: "#0f172a", skyBottom: "#4338ca", hills: "#312e81", hillsFar: "#3730a3",
    grass: "#0d9488", grassLight: "#2dd4bf", dirt: "#334155", dirtDark: "#1e293b",
  },
  extremo: {
    skyTop: "#1c0505", skyBottom: "#7f1d1d", hills: "#450a0a", hillsFar: "#641414",
    grass: "#57534e", grassLight: "#a8a29e", dirt: "#292524", dirtDark: "#1c1917",
  },
};

export interface CharacterLook {
  id: CharacterId;
  name: string;
  label: string;
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  shoes: string;
}

export const CHARACTERS: Record<CharacterId, CharacterLook> = {
  homem: {
    id: "homem", name: "Léo", label: "Homem",
    skin: "#c98d5e", hair: "#2b1a10", shirt: "#2563eb", pants: "#1e293b", shoes: "#0f172a",
  },
  mulher: {
    id: "mulher", name: "Bia", label: "Mulher",
    skin: "#f1c48f", hair: "#8a3315", shirt: "#db2777", pants: "#3b0764", shoes: "#1e1b4b",
  },
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  gravity: number;
}

export interface Fx {
  particles: Particle[];
  camX: number;
  camY: number;
  /** false até o primeiro quadro: a câmera começa já no jogador, sem deslizar. */
  camReady: boolean;
  shake: number;
  flash: number;
  /** Tempo desde que a fase começou (para a dica sumir). */
  age: number;
}

export function createFx(): Fx {
  return { particles: [], camX: 0, camY: 0, camReady: false, shake: 0, flash: 0, age: 0 };
}

function burst(fx: Fx, x: number, y: number, n: number, colors: string[], speed: number, gravity = 900) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    const max = 0.4 + Math.random() * 0.5;
    fx.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3,
      life: max, max, size: 3 + Math.random() * 4,
      color: colors[i % colors.length], gravity,
    });
  }
  if (fx.particles.length > 400) fx.particles.splice(0, fx.particles.length - 400);
}

/** Transforma eventos do motor em efeitos visuais. */
export function applyEvents(fx: Fx, events: GameEvent[], character: CharacterId) {
  const look = CHARACTERS[character];
  for (const e of events) {
    switch (e.type) {
      case "jump":
      case "land":
        burst(fx, e.x, e.y, 6, ["#e5e7eb", "#d1d5db"], 120, 300);
        break;
      case "pad":
        burst(fx, e.x, e.y, 12, ["#facc15", "#fde047"], 260, 600);
        break;
      case "coin":
        burst(fx, e.x, e.y, 10, ["#fde047", "#facc15", "#fff7ae"], 180, 200);
        break;
      case "checkpoint":
        burst(fx, e.x, e.y, 18, ["#4ade80", "#bbf7d0", "#22c55e"], 240, 400);
        break;
      case "crumble":
        burst(fx, e.x, e.y, 8, ["#a16207", "#854d0e"], 120, 900);
        break;
      case "death":
        burst(fx, e.x, e.y, 26, [look.shirt, look.skin, look.hair, look.pants], 380);
        fx.shake = 0.3;
        break;
      case "respawn":
        fx.flash = 0.5;
        break;
      case "finish":
        burst(fx, e.x, e.y - TILE, 40, ["#facc15", "#22c55e", "#3b82f6", "#ef4444", "#ffffff"], 420, 500);
        break;
    }
  }
}

function updateFx(fx: Fx, dt: number) {
  fx.age += dt;
  fx.shake = Math.max(0, fx.shake - dt);
  fx.flash = Math.max(0, fx.flash - dt);
  for (const p of fx.particles) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
}

function updateCamera(fx: Fx, level: Level, s: GameState, dt: number) {
  const p = s.player;
  const lw = level.width * TILE;
  const lh = level.height * TILE;
  // Enquanto morto, a câmera já vai para o checkpoint.
  const px = p.alive ? p.x + PLAYER_W / 2 : s.respawn.x;
  const py = p.alive ? p.y + PLAYER_H / 2 : s.respawn.y - PLAYER_H / 2;
  let tx = px - VIEW_W / 2 + p.facing * 60;
  let ty = py - VIEW_H * 0.55;
  tx = lw <= VIEW_W ? (lw - VIEW_W) / 2 : Math.max(0, Math.min(lw - VIEW_W, tx));
  ty = lh <= VIEW_H ? lh - VIEW_H : Math.max(0, Math.min(lh - VIEW_H, ty));
  if (!fx.camReady) {
    fx.camX = tx;
    fx.camY = ty;
    fx.camReady = true;
    return;
  }
  const k = Math.min(1, dt * 7);
  fx.camX += (tx - fx.camX) * k;
  fx.camY += (ty - fx.camY) * k;
}

function drawBackground(ctx: CanvasRenderingContext2D, theme: Theme, camX: number, camY: number, t: number, dark: boolean) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, theme.skyTop);
  g.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (dark) {
    // Estrelas
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    for (let i = 0; i < 40; i++) {
      const x = (((i * 197) % VIEW_W) - camX * 0.05 + VIEW_W * 4) % VIEW_W;
      const y = (i * 89) % (VIEW_H * 0.6);
      const tw = 1 + Math.sin(t * 2 + i) * 0.5;
      ctx.fillRect(x, y, 1.5 * tw, 1.5 * tw);
    }
  } else {
    // Nuvens
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let i = 0; i < 6; i++) {
      const x = (((i * 260 + t * 8) - camX * 0.15) % (VIEW_W + 300) + VIEW_W + 300) % (VIEW_W + 300) - 150;
      const y = 50 + ((i * 53) % 140);
      for (const [ox, oy, rx, ry] of [[0, 0, 50, 16], [30, -10, 34, 16], [-28, -4, 28, 12]]) {
        ctx.beginPath(); // um caminho por elipse: juntas, elas ganham uma "cauda"
        ctx.ellipse(x + ox, y + oy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const hills = (color: string, parallax: number, base: number, amp: number, freq: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, VIEW_H);
    for (let x = 0; x <= VIEW_W; x += 16) {
      const wx = x + camX * parallax;
      const y = base - camY * parallax * 0.3 - (Math.sin(wx * freq) * 0.6 + Math.sin(wx * freq * 2.3 + 1) * 0.4) * amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.fill();
  };
  hills(theme.hillsFar, 0.2, VIEW_H * 0.62, 50, 0.006);
  hills(theme.hills, 0.4, VIEW_H * 0.75, 40, 0.009);
}

const SOLID = "#JX";

function drawTiles(ctx: CanvasRenderingContext2D, level: Level, s: GameState, theme: Theme, camX: number, camY: number, t: number) {
  const c0 = Math.max(0, Math.floor(camX / TILE) - 1);
  const c1 = Math.min(level.width - 1, Math.floor((camX + VIEW_W) / TILE) + 1);
  const r0 = Math.max(0, Math.floor(camY / TILE) - 2);
  const r1 = Math.min(level.height - 1, Math.floor((camY + VIEW_H) / TILE) + 1);
  const at = (tx: number, ty: number) =>
    tx < 0 || tx >= level.width || ty < 0 || ty >= level.height ? "." : level.grid[ty][tx];

  for (let ty = r0; ty <= r1; ty++) {
    for (let tx = c0; tx <= c1; tx++) {
      const c = level.grid[ty][tx];
      const x = tx * TILE - camX;
      const y = ty * TILE - camY;
      switch (c) {
        case "#": {
          ctx.fillStyle = theme.dirt;
          ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = theme.dirtDark;
          ctx.fillRect(x + 6 + ((tx * 7) % 20), y + 14 + ((ty * 5) % 14), 6, 4);
          ctx.fillRect(x + 22 - ((tx * 3) % 12), y + 28 - ((ty * 11) % 10), 5, 3);
          if (!SOLID.includes(at(tx, ty - 1))) {
            ctx.fillStyle = theme.grass;
            ctx.fillRect(x, y, TILE, 10);
            ctx.fillStyle = theme.grassLight;
            ctx.fillRect(x, y, TILE, 4);
          }
          break;
        }
        case "-": {
          ctx.fillStyle = "#a16207";
          ctx.fillRect(x, y, TILE, 12);
          ctx.fillStyle = "#ca8a04";
          ctx.fillRect(x, y, TILE, 4);
          ctx.fillStyle = "#713f12";
          ctx.fillRect(x + 4, y + 12, 4, 6);
          ctx.fillRect(x + TILE - 8, y + 12, 4, 6);
          break;
        }
        case "^":
        case "v": {
          const up = c === "^";
          ctx.fillStyle = "#cbd5e1";
          ctx.strokeStyle = "#475569";
          ctx.lineWidth = 1.5;
          for (let i = 0; i < 2; i++) {
            const bx = x + 2 + i * 18;
            ctx.beginPath();
            if (up) {
              ctx.moveTo(bx, y + TILE);
              ctx.lineTo(bx + 9, y + 14);
              ctx.lineTo(bx + 18, y + TILE);
            } else {
              ctx.moveTo(bx, y);
              ctx.lineTo(bx + 9, y + TILE - 14);
              ctx.lineTo(bx + 18, y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          break;
        }
        case "L": {
          const top = at(tx, ty - 1) !== "L";
          ctx.fillStyle = "#dc2626";
          ctx.fillRect(x, y + (top ? 12 : 0), TILE, TILE - (top ? 12 : 0));
          if (top) {
            ctx.fillStyle = "#f97316";
            ctx.beginPath();
            ctx.moveTo(x, y + TILE);
            for (let i = 0; i <= 8; i++) {
              const wx = x + (i * TILE) / 8;
              ctx.lineTo(wx, y + 10 + Math.sin(t * 3 + (tx * TILE + (i * TILE) / 8) * 0.08) * 3);
            }
            ctx.lineTo(x + TILE, y + TILE);
            ctx.fill();
            ctx.fillStyle = "#fde047";
            ctx.fillRect(x + ((tx * 13 + Math.floor(t * 2) * 7) % 30), y + 20, 4, 4);
          }
          break;
        }
        case "X": {
          const f = s.falls[level.fallAt.get(ty * level.width + tx)!];
          let ox = 0;
          let oy = 0;
          let alpha = 1;
          if (f.phase === 1) ox = Math.sin(t * 80) * 2;
          if (f.phase === 2) {
            oy = f.dropY;
            alpha = Math.max(0, 1 - f.dropY / 300);
            if (alpha <= 0) {
              // Contorno tracejado mostra onde o bloco vai voltar.
              ctx.strokeStyle = "rgba(255,255,255,0.25)";
              ctx.setLineDash([4, 4]);
              ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
              ctx.setLineDash([]);
              break;
            }
          }
          ctx.globalAlpha = alpha;
          ctx.fillStyle = "#b45309";
          ctx.fillRect(x + ox, y + oy, TILE, TILE);
          ctx.fillStyle = "#d97706";
          ctx.fillRect(x + ox + 3, y + oy + 3, TILE - 6, TILE - 6);
          ctx.strokeStyle = "#78350f";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + ox + 8, y + oy + 4);
          ctx.lineTo(x + ox + 18, y + oy + 18);
          ctx.lineTo(x + ox + 12, y + oy + 30);
          ctx.moveTo(x + ox + 18, y + oy + 18);
          ctx.lineTo(x + ox + 32, y + oy + 22);
          ctx.stroke();
          ctx.globalAlpha = 1;
          break;
        }
        case "J": {
          ctx.fillStyle = "#475569";
          ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#facc15";
          ctx.fillRect(x + 2, y, TILE - 4, 10);
          ctx.fillStyle = "#a16207";
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(x + 8 + i * 9, y + 8);
            ctx.lineTo(x + 12 + i * 9, y + 2);
            ctx.lineTo(x + 16 + i * 9, y + 8);
            ctx.fill();
          }
          break;
        }
        case "C": {
          const on = s.checkpoints[level.checkpointAt.get(ty * level.width + tx)!];
          ctx.fillStyle = "#e5e7eb";
          ctx.fillRect(x + 8, y - 20, 4, TILE + 20);
          ctx.fillStyle = on ? "#22c55e" : "#ef4444";
          const wave = Math.sin(t * 5 + tx) * 2;
          ctx.beginPath();
          ctx.moveTo(x + 12, y - 20);
          ctx.lineTo(x + 34, y - 12 + wave);
          ctx.lineTo(x + 12, y - 2);
          ctx.fill();
          ctx.fillStyle = "#94a3b8";
          ctx.fillRect(x + 4, y + TILE - 4, 12, 4);
          break;
        }
        case "F": {
          ctx.fillStyle = "rgba(250,204,21,0.25)";
          ctx.beginPath();
          ctx.ellipse(x + TILE / 2, y, 34 + Math.sin(t * 4) * 4, 50, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#e5e7eb";
          ctx.fillRect(x + 6, y - TILE - 10, 5, TILE * 2 + 10);
          const size = 8;
          for (let j = 0; j < 3; j++) {
            for (let i = 0; i < 4; i++) {
              ctx.fillStyle = (i + j) % 2 ? "#111827" : "#ffffff";
              ctx.fillRect(x + 11 + i * size, y - TILE - 10 + j * size + Math.sin(t * 5 + i) * 1.5, size, size);
            }
          }
          break;
        }
        case "*": {
          if (s.coins[level.coinAt.get(ty * level.width + tx)!]) break;
          const w = Math.abs(Math.cos(t * 3 + tx * 0.7)) * 11 + 2;
          const bob = Math.sin(t * 4 + tx) * 3;
          ctx.fillStyle = "#facc15";
          ctx.strokeStyle = "#a16207";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(x + TILE / 2, y + TILE / 2 + bob, w, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          break;
        }
      }
    }
  }
}

function drawMovers(ctx: CanvasRenderingContext2D, level: Level, s: GameState, camX: number, camY: number, t: number) {
  (level.def.platforms ?? []).forEach((d, i) => {
    const m = s.platforms[i];
    const x = m.x - camX;
    const y = m.y - camY;
    const w = d.w * TILE;
    ctx.fillStyle = "#64748b";
    ctx.fillRect(x, y, w, PLATFORM_H);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(x, y, w, 4);
    ctx.fillStyle = "#facc15";
    for (let k = 0; k < w; k += 16) ctx.fillRect(x + k + 2, y + PLATFORM_H - 4, 8, 4);
  });
  (level.def.saws ?? []).forEach((d, i) => {
    const m = s.saws[i];
    const r = d.r * TILE;
    const cx = m.x - camX;
    const cy = m.y - camY;
    if (cx < -r || cx > VIEW_W + r || cy < -r || cy > VIEW_H + r) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 10);
    ctx.fillStyle = "#9ca3af";
    ctx.beginPath();
    const teeth = 12;
    for (let k = 0; k < teeth * 2; k++) {
      const a = (k / (teeth * 2)) * Math.PI * 2;
      const rr = k % 2 ? r * 0.78 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e5e7eb";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#374151";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

export interface CharacterPose {
  facing: 1 | -1;
  /** Fase da corrida (0 = parado). */
  run: number;
  moving: boolean;
  air: boolean;
}

/**
 * Desenha o personagem com os pés em (x, y). Usado no jogo e nas telas de
 * escolha (com `scale` maior).
 */
export function drawCharacter(ctx: CanvasRenderingContext2D, id: CharacterId, x: number, y: number, pose: CharacterPose, scale = 1) {
  const c = CHARACTERS[id];
  const swing = pose.air ? 0.7 : pose.moving ? Math.sin(pose.run * Math.PI * 2 * 1.4) * 0.7 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pose.facing * scale, scale);

  const limb = (px: number, py: number, w: number, h: number, angle: number, color: string, tip?: string) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.fillRect(-w / 2, 0, w, h);
    if (tip) {
      ctx.fillStyle = tip;
      ctx.fillRect(-w / 2, h - 3, w, 3);
    }
    ctx.restore();
  };

  // Cabelo comprido fica atrás do corpo
  if (id === "mulher") {
    ctx.fillStyle = c.hair;
    ctx.fillRect(-9, -36, 13, 22);
    ctx.fillRect(-13, -33, 5, 14); // rabo de cavalo
  }
  // Perna e braço de trás
  limb(-2, -12, 6, 12, -swing, c.pants, c.shoes);
  limb(-1, -24, 5, 12, pose.air ? -2.4 : swing, c.shirt, c.skin);
  // Corpo
  ctx.fillStyle = c.shirt;
  ctx.fillRect(-8, -25, 16, 14);
  if (id === "homem") {
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(-8, -14, 16, 3);
  } else {
    ctx.fillStyle = "#f9a8d4";
    ctx.fillRect(-3, -25, 6, 3);
  }
  // Perna e braço da frente
  limb(2, -12, 6, 12, swing, c.pants, c.shoes);
  limb(1, -24, 5, 12, pose.air ? -2.1 : -swing, c.shirt, c.skin);
  // Cabeça
  ctx.fillStyle = c.skin;
  ctx.fillRect(-8, -38, 16, 14);
  ctx.fillStyle = "#111827";
  ctx.fillRect(3, -33, 2, 3);
  ctx.fillRect(-1, -33, 2, 3);
  ctx.fillStyle = "#9a3412";
  ctx.fillRect(0, -27, 4, 1.5);
  // Cabelo
  ctx.fillStyle = c.hair;
  if (id === "homem") {
    ctx.fillRect(-9, -40, 17, 5);
    ctx.fillRect(-9, -40, 5, 9);
  } else {
    ctx.fillRect(-9, -41, 18, 6);
    ctx.fillRect(-9, -41, 6, 18);
    ctx.fillStyle = "#f472b6"; // laço
    ctx.fillRect(-12, -38, 5, 5);
  }
  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, s: GameState, fx: Fx, character: CharacterId, camX: number, camY: number) {
  const p = s.player;
  if (!p.alive) return;
  if (fx.flash > 0 && Math.floor(fx.flash * 20) % 2 === 0) return; // pisca ao renascer
  drawCharacter(ctx, character, p.x + PLAYER_W / 2 - camX, p.y + PLAYER_H - camY + 2, {
    facing: p.facing,
    run: p.runTime,
    moving: Math.abs(p.vx) > 20,
    air: !p.grounded,
  });
}

export function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, "0")}`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHud(ctx: CanvasRenderingContext2D, level: Level, s: GameState, fx: Fx) {
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.textBaseline = "middle";

  const label = DIFFICULTY_LABEL[level.def.difficulty];
  const title = `${level.def.id}. ${level.def.name}`;
  const titleW = ctx.measureText(title).width;
  ctx.font = "bold 12px system-ui, sans-serif";
  const badgeW = ctx.measureText(label).width + 16;
  ctx.fillStyle = "rgba(15,23,42,0.6)";
  roundRect(ctx, 12, 12, titleW + badgeW + 36, 34, 10);
  ctx.fill();
  ctx.fillStyle = DIFFICULTY_COLOR[level.def.difficulty];
  roundRect(ctx, 24, 20, badgeW, 18, 9);
  ctx.fill();
  ctx.fillStyle = "#0f172a";
  ctx.fillText(label, 32, 29.5);
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(title, 24 + badgeW + 10, 29.5);

  const items = [
    `Tempo ${formatTime(s.time)}`,
    `Quedas ${s.deaths}`,
    `Moedas ${s.coinsCollected}/${level.coins.length}`,
  ];
  ctx.font = "bold 15px system-ui, sans-serif";
  let x = VIEW_W - 12;
  for (let i = items.length - 1; i >= 0; i--) {
    const w = ctx.measureText(items[i]).width + 24;
    x -= w;
    ctx.fillStyle = "rgba(15,23,42,0.6)";
    roundRect(ctx, x, 12, w, 34, 10);
    ctx.fill();
    ctx.fillStyle = i === 2 ? "#fde047" : "#ffffff";
    ctx.fillText(items[i], x + 12, 29.5);
    x -= 8;
  }

  // Dica da fase nos primeiros segundos
  const tipAlpha = Math.max(0, Math.min(1, 7 - fx.age));
  if (tipAlpha > 0) {
    ctx.globalAlpha = tipAlpha;
    ctx.font = "15px system-ui, sans-serif";
    const w = Math.min(VIEW_W - 40, ctx.measureText(level.def.tip).width + 32);
    ctx.fillStyle = "rgba(15,23,42,0.7)";
    roundRect(ctx, (VIEW_W - w) / 2, VIEW_H - 54, w, 36, 10);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(level.def.tip, VIEW_W / 2, VIEW_H - 36, VIEW_W - 60);
    ctx.textAlign = "left";
    ctx.globalAlpha = 1;
  }

  if (!s.player.alive) {
    const k = 1 - s.player.deadTimer / DEATH_TIME;
    ctx.fillStyle = `rgba(127,29,29,${0.25 * (1 - k)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

/** Desenha um quadro. `dt` é o tempo real desde o quadro anterior (efeitos e câmera). */
export function render(
  ctx: CanvasRenderingContext2D, level: Level, s: GameState, fx: Fx, character: CharacterId, dt: number,
) {
  updateFx(fx, dt);
  updateCamera(fx, level, s, dt);
  const theme = THEMES[level.def.difficulty];
  const t = s.time;
  const shakeX = fx.shake > 0 ? (Math.random() - 0.5) * 10 * fx.shake : 0;
  const shakeY = fx.shake > 0 ? (Math.random() - 0.5) * 10 * fx.shake : 0;
  const camX = Math.round(fx.camX + shakeX);
  const camY = Math.round(fx.camY + shakeY);

  drawBackground(ctx, theme, camX, camY, fx.age, level.def.difficulty === "dificil" || level.def.difficulty === "extremo");
  drawTiles(ctx, level, s, theme, camX, camY, t);
  drawMovers(ctx, level, s, camX, camY, t);
  drawPlayer(ctx, s, fx, character, camX, camY);
  for (const p of fx.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - camX - p.size / 2, p.y - camY - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, level, s, fx);
}

/** Desenha a fase inteira, sem HUD, numa escala qualquer (pré-visualização). */
export function renderOverview(ctx: CanvasRenderingContext2D, level: Level, s: GameState) {
  const theme = THEMES[level.def.difficulty];
  const g = ctx.createLinearGradient(0, 0, 0, level.height * TILE);
  g.addColorStop(0, theme.skyTop);
  g.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, level.width * TILE, level.height * TILE);
  // drawTiles recorta pela janela VIEW_W x VIEW_H: desenha em faixas.
  for (let y = 0; y < level.height * TILE; y += VIEW_H) {
    for (let x = 0; x < level.width * TILE; x += VIEW_W) {
      ctx.save();
      ctx.translate(x, y);
      drawTiles(ctx, level, s, theme, x, y, 0);
      drawMovers(ctx, level, s, x, y, 0);
      ctx.restore();
    }
  }
}
