"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import CharacterPreview from "@/components/obby/CharacterPreview";
import { createLevel, createState, giveUp, step, STEP, type GameState, type Level } from "@/lib/obby/engine";
import { LEVELS } from "@/lib/obby/levels";
import {
  applyEvents, CHARACTERS, createFx, DIFFICULTY_COLOR, DIFFICULTY_LABEL, formatTime, render,
  VIEW_H, VIEW_W, type Fx,
} from "@/lib/obby/render";
import { emptySave, loadSave, mergeRecord, writeSave, type SaveData } from "@/lib/obby/save";
import type { CharacterId, Input } from "@/lib/obby/types";

type Screen = "menu" | "character" | "levels" | "play" | "complete";

interface Game {
  index: number;
  level: Level;
  state: GameState;
  fx: Fx;
  /** Momento (performance.now) em que tocou a chegada. */
  finishedAt: number | null;
  reported: boolean;
}

interface Result {
  index: number;
  time: number;
  deaths: number;
  coins: number;
  totalCoins: number;
  newRecord: boolean;
}

const noopSubscribe = () => () => {};
// localStorage e matchMedia só existem no cliente: esperamos a hidratação.
const useIsClient = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

function subscribeCoarse(cb: () => void) {
  const mq = window.matchMedia("(pointer: coarse)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const useCoarsePointer = () =>
  useSyncExternalStore(subscribeCoarse, () => window.matchMedia("(pointer: coarse)").matches, () => false);

function subscribePortrait(cb: () => void) {
  const mq = window.matchMedia("(orientation: portrait)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const usePortrait = () =>
  useSyncExternalStore(subscribePortrait, () => window.matchMedia("(orientation: portrait)").matches, () => false);

const KEYS: Record<string, keyof Input> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "jump",
  KeyW: "jump",
  Space: "jump",
};

const noInput = (): Input => ({ left: false, right: false, jump: false });

const COIN_COUNTS = LEVELS.map((def) => createLevel(def).coins.length);

export default function ObbyGame() {
  const isClient = useIsClient();
  const coarse = useCoarsePointer();
  const portrait = usePortrait();
  const [save, setSave] = useState<SaveData | null>(null);
  const [screen, setScreen] = useState<Screen>("menu");
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const keysRef = useRef<Input>(noInput());
  const touchRef = useRef<Input>(noInput());
  const pausedRef = useRef(false);
  const characterRef = useRef<CharacterId>("homem");
  const onFinishRef = useRef<(g: Game) => void>(() => {});

  if (isClient && save === null) setSave(loadSave(LEVELS.length));
  const data = save ?? emptySave();
  const character: CharacterId = data.character ?? "homem";

  useEffect(() => {
    characterRef.current = character;
  }, [character]);

  const updateSave = useCallback((fn: (s: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = fn(prev ?? emptySave());
      writeSave(next);
      return next;
    });
  }, []);

  const setPause = useCallback((value: boolean) => {
    pausedRef.current = value;
    setPaused(value);
    // Solta tudo: senão uma tecla segurada ao pausar fica "presa" ao voltar.
    keysRef.current = noInput();
    touchRef.current = noInput();
    // Tira o foco do botão clicado: senão Espaço "clica" nele de novo durante o jogo.
    if (!value) (document.activeElement as HTMLElement | null)?.blur?.();
  }, []);

  const startLevel = useCallback(
    (index: number) => {
      const level = createLevel(LEVELS[index]);
      gameRef.current = { index, level, state: createState(level), fx: createFx(), finishedAt: null, reported: false };
      setCurrentIndex(index);
      setResult(null);
      setPause(false);
      setScreen("play");
    },
    [setPause],
  );

  useEffect(() => {
    onFinishRef.current = (g: Game) => {
      const s = g.state;
      const run = { time: s.time, deaths: s.deaths, coins: s.coinsCollected };
      const old = data.best[g.level.def.id];
      setResult({
        index: g.index,
        ...run,
        totalCoins: g.level.coins.length,
        newRecord: !old || run.time < old.time,
      });
      updateSave((prev) => ({
        ...prev,
        unlocked: Math.max(prev.unlocked, Math.min(g.index + 1, LEVELS.length - 1)),
        best: { ...prev.best, [g.level.def.id]: mergeRecord(prev.best[g.level.def.id], run) },
      }));
      setScreen("complete");
    };
  }, [data.best, updateSave]);

  // Laço do jogo: simulação em passo fixo + desenho a cada quadro.
  useEffect(() => {
    if (screen !== "play") return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = VIEW_W * dpr;
    canvas.height = VIEW_H * dpr;

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const g = gameRef.current;
      if (!g) return;
      // Limite evita "espiral" de passos depois de a aba ficar parada.
      let dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      if (pausedRef.current) dt = 0;
      acc += dt;
      const k = keysRef.current;
      const t = touchRef.current;
      const input: Input = { left: k.left || t.left, right: k.right || t.right, jump: k.jump || t.jump };
      while (acc >= STEP) {
        acc -= STEP;
        step(g.level, g.state, input);
        if (g.state.finished) {
          acc = 0;
          break;
        }
      }
      applyEvents(g.fx, g.state.events, characterRef.current);
      g.state.events.length = 0;
      if (g.state.finished && g.finishedAt === null) g.finishedAt = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render(ctx, g.level, g.state, g.fx, characterRef.current, dt);
      if (g.finishedAt !== null && !g.reported && now - g.finishedAt > 1200) {
        g.reported = true;
        onFinishRef.current(g);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [screen, currentIndex]);

  // Teclado
  useEffect(() => {
    if (screen !== "play") return;
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "Escape" || e.code === "KeyP") {
        e.preventDefault();
        if (!e.repeat && !gameRef.current?.state.finished) setPause(!pausedRef.current);
        return;
      }
      if (pausedRef.current) return;
      if (e.code === "KeyR") {
        if (!e.repeat && gameRef.current) giveUp(gameRef.current.state);
        return;
      }
      const action = KEYS[e.code];
      if (action) {
        e.preventDefault(); // setas e Espaço não rolam a página
        keysRef.current[action] = true;
      }
    };
    const up = (e: KeyboardEvent) => {
      const action = KEYS[e.code];
      if (action) {
        e.preventDefault();
        keysRef.current[action] = false;
      }
    };
    // Trocar de aba/janela: pausa e solta as teclas (o keyup não chega).
    const blur = () => {
      if (!gameRef.current?.state.finished) setPause(true);
    };
    const visibility = () => {
      if (document.hidden) blur();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", visibility);
      keysRef.current = noInput();
    };
  }, [screen, setPause]);

  const chooseCharacter = (id: CharacterId) => updateSave((prev) => ({ ...prev, character: id }));

  const setTouch = useCallback((action: keyof Input, down: boolean) => {
    touchRef.current[action] = down;
  }, []);

  if (!isClient) {
    return <div className="flex min-h-screen items-center justify-center text-slate-400">Carregando…</div>;
  }

  const levelDef = LEVELS[currentIndex];
  const ratio = VIEW_W / VIEW_H;
  // No celular os botões ficam fora da tela do jogo, para não esconder o personagem:
  // nas laterais (deitado) ou embaixo (em pé).
  const canvasWidth = !coarse
    ? `min(100%, calc((100dvh - 2rem) * ${ratio}))`
    : portrait
      ? `min(100%, calc((100dvh - 9rem) * ${ratio}))`
      : `min(calc(100% - 22rem), calc((100dvh - 2rem) * ${ratio}))`;
  const padsHidden = screen !== "play" || paused ? "invisible" : "";
  const moveButtons = (
    <div className={`flex shrink-0 gap-3 ${padsHidden}`}>
      <TouchButton action="left" label="Esquerda" symbol="◀" size="h-16 w-16 text-2xl" onChange={setTouch} />
      <TouchButton action="right" label="Direita" symbol="▶" size="h-16 w-16 text-2xl" onChange={setTouch} />
    </div>
  );
  const jumpButton = (
    <div className={`flex shrink-0 ${padsHidden}`}>
      <TouchButton action="jump" label="Pular" symbol="⤒" size="h-20 w-20 text-3xl" onChange={setTouch} />
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 px-3 py-4 text-white">
      {screen === "menu" && (
        <div className="flex max-w-xl flex-col items-center gap-6 text-center">
          <div className="flex items-end gap-2">
            <CharacterPreview id="homem" />
            <CharacterPreview id="mulher" />
          </div>
          <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
            Obby <span className="text-yellow-400">Aventura</span> 2D
          </h1>
          <p className="text-slate-300">
            Pule espinhos, desvie de serras, atravesse lava e chegue à bandeira. Seis fases, do fácil ao extremo.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              className="rounded-full bg-yellow-400 px-8 py-3 text-lg font-bold text-slate-900 hover:bg-yellow-300"
              onClick={() => setScreen(data.character ? "levels" : "character")}
            >
              Jogar
            </button>
            <button
              type="button"
              className="rounded-full border border-slate-600 px-8 py-3 text-lg font-semibold hover:bg-slate-800"
              onClick={() => setScreen("character")}
            >
              Personagem
            </button>
          </div>
          <div className="rounded-xl bg-slate-900 px-5 py-4 text-left text-sm text-slate-300">
            <p className="mb-1 font-semibold text-white">Como jogar</p>
            <p>← → ou A / D: andar · Espaço, ↑ ou W: pular (segure para ir mais alto)</p>
            <p>Esc ou P: pausar · R: voltar ao último checkpoint</p>
            <p>No celular, use os botões na tela.</p>
          </div>
        </div>
      )}

      {screen === "character" && (
        <div className="flex flex-col items-center gap-6">
          <h2 className="text-3xl font-bold">Escolha seu personagem</h2>
          <div className="flex flex-col gap-4 sm:flex-row">
            {(Object.keys(CHARACTERS) as CharacterId[]).map((id) => {
              const c = CHARACTERS[id];
              const selected = data.character === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => chooseCharacter(id)}
                  className={`flex w-56 flex-col items-center gap-2 rounded-2xl border-4 p-5 transition ${
                    selected ? "border-yellow-400 bg-slate-800" : "border-slate-700 bg-slate-900 hover:border-slate-500"
                  }`}
                >
                  <CharacterPreview id={id} running={selected} />
                  <span className="text-2xl font-bold">{c.name}</span>
                  <span className="text-slate-400">{c.label}</span>
                  {selected && <span className="text-sm font-semibold text-yellow-400">Selecionado</span>}
                </button>
              );
            })}
          </div>
          <p className="text-sm text-slate-400">Os dois têm a mesma velocidade e o mesmo pulo.</p>
          <div className="flex gap-3">
            <button
              type="button"
              className="rounded-full border border-slate-600 px-6 py-2 hover:bg-slate-800"
              onClick={() => setScreen("menu")}
            >
              Voltar
            </button>
            <button
              type="button"
              disabled={!data.character}
              className="rounded-full bg-yellow-400 px-6 py-2 font-bold text-slate-900 hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => setScreen("levels")}
            >
              Continuar
            </button>
          </div>
        </div>
      )}

      {screen === "levels" && (
        <div className="flex w-full max-w-4xl flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-3xl font-bold">Fases</h2>
            <button
              type="button"
              className="rounded-full border border-slate-600 px-4 py-2 text-sm hover:bg-slate-800"
              onClick={() => setScreen("character")}
            >
              Personagem: {CHARACTERS[character].name}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LEVELS.map((def, i) => {
              const locked = i > data.unlocked;
              const best = data.best[def.id];
              const coins = COIN_COUNTS[i];
              return (
                <button
                  key={def.id}
                  type="button"
                  disabled={locked}
                  onClick={() => startLevel(i)}
                  className="flex flex-col gap-2 rounded-2xl border-2 border-slate-700 bg-slate-900 p-4 text-left transition hover:border-yellow-400 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-slate-700"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-400">Fase {def.id}</span>
                    <span
                      className="rounded-full px-2 py-0.5 text-xs font-bold text-slate-900"
                      style={{ background: DIFFICULTY_COLOR[def.difficulty] }}
                    >
                      {DIFFICULTY_LABEL[def.difficulty]}
                    </span>
                  </div>
                  <span className="text-xl font-bold">{locked ? "🔒 " : ""}{def.name}</span>
                  <span className="text-sm text-slate-400">
                    {locked
                      ? "Termine a fase anterior para liberar."
                      : best
                        ? `Recorde ${formatTime(best.time)} · ${best.coins}/${coins} moedas · ${best.deaths} quedas`
                        : "Ainda não terminada"}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="self-start rounded-full border border-slate-600 px-6 py-2 hover:bg-slate-800"
            onClick={() => setScreen("menu")}
          >
            Menu
          </button>
        </div>
      )}

      {(screen === "play" || screen === "complete") && (
        <div
          className={
            coarse ? `flex w-full items-center justify-center gap-4 ${portrait ? "flex-col" : ""}` : "contents"
          }
        >
        {coarse && !portrait && moveButtons}
        <div
          className="relative overflow-hidden rounded-xl shadow-2xl"
          style={{ width: canvasWidth, aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
        >
          <canvas ref={canvasRef} className="block h-full w-full" aria-label={`Fase ${levelDef.id}: ${levelDef.name}`} />

          {screen === "play" && !paused && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Pausar"
              className={`absolute rounded-full bg-slate-900/60 font-semibold hover:bg-slate-900/80 ${
                coarse ? "left-1/2 top-[10%] -translate-x-1/2 px-2 py-0.5 text-xs" : "bottom-3 left-3 px-3 py-1 text-sm"
              }`}
              onClick={() => setPause(true)}
            >
              ❚❚ Pausar
            </button>
          )}

          {screen === "play" && paused && (
            <Overlay title="Pausado">
              <OverlayButton primary onClick={() => setPause(false)}>Continuar</OverlayButton>
              <OverlayButton onClick={() => startLevel(currentIndex)}>Reiniciar fase</OverlayButton>
              <OverlayButton onClick={() => setScreen("levels")}>Escolher fase</OverlayButton>
            </Overlay>
          )}

          {screen === "complete" && result && (
            <Overlay title={result.index === LEVELS.length - 1 ? "Você zerou o Obby! 🏆" : "Fase concluída!"}>
              <div className="mb-2 grid grid-cols-3 gap-3 text-center">
                <Stat label="Tempo" value={formatTime(result.time)} />
                <Stat label="Quedas" value={String(result.deaths)} />
                <Stat label="Moedas" value={`${result.coins}/${result.totalCoins}`} />
              </div>
              {result.newRecord && <p className="font-semibold text-yellow-400">Novo recorde de tempo!</p>}
              {result.index < LEVELS.length - 1 && (
                <OverlayButton primary onClick={() => startLevel(result.index + 1)}>
                  Próxima fase
                </OverlayButton>
              )}
              <OverlayButton primary={result.index === LEVELS.length - 1} onClick={() => startLevel(result.index)}>
                Jogar de novo
              </OverlayButton>
              <OverlayButton onClick={() => setScreen("levels")}>Escolher fase</OverlayButton>
            </Overlay>
          )}
        </div>
        {coarse && !portrait && jumpButton}
        {coarse && portrait && (
          <div className="flex w-full items-center justify-between">
            {moveButtons}
            {jumpButton}
          </div>
        )}
        </div>
      )}
    </div>
  );
}

function TouchButton({ action, label, symbol, size, onChange }: {
  action: keyof Input;
  label: string;
  symbol: string;
  size: string;
  onChange: (action: keyof Input, down: boolean) => void;
}) {
  const set = (down: boolean) => (e: React.PointerEvent) => {
    e.preventDefault();
    onChange(action, down);
  };
  return (
    <button
      type="button"
      aria-label={label}
      className={`select-none touch-none rounded-full bg-white/20 font-bold text-white backdrop-blur active:bg-white/40 ${size}`}
      onPointerDown={(e) => {
        // Captura: arrastar o dedo para fora do botão não deixa a tecla "presa".
        e.currentTarget.setPointerCapture?.(e.pointerId);
        set(true)(e);
      }}
      onPointerUp={set(false)}
      onPointerCancel={set(false)}
      onLostPointerCapture={() => onChange(action, false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {symbol}
    </button>
  );
}

function Overlay({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="flex w-full max-w-sm flex-col items-stretch gap-3 rounded-2xl bg-slate-900 p-6 text-center shadow-xl">
        <h2 className="mb-2 text-2xl font-bold">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function OverlayButton({ primary, onClick, children }: { primary?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        primary
          ? "rounded-full bg-yellow-400 px-6 py-2 font-bold text-slate-900 hover:bg-yellow-300"
          : "rounded-full border border-slate-600 px-6 py-2 hover:bg-slate-800"
      }
    >
      {children}
    </button>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-800 px-2 py-3">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="text-lg font-bold">{value}</div>
    </div>
  );
}
