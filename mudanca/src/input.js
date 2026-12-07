// Teclado (2 jogadores no mesmo teclado) + controles (Gamepad API) + toque (jogador 1).
import { consumeTouch } from './touch.js';

const keys = new Set();
const pressedThisFrame = new Set();
const handlers = new Map();

// Atalho de tecla única (ex.: Esc para pausar).
export function onKey(code, fn) {
  handlers.set(code, fn);
}

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.code)) {
    e.preventDefault();
  }
  if (!keys.has(e.code)) {
    pressedThisFrame.add(e.code);
    const h = handlers.get(e.code);
    if (h) h();
  }
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

const LAYOUTS = [
  { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', jump: ['Space'], grab: ['KeyE', 'KeyF'] },
  { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', jump: ['Enter', 'NumpadEnter', 'Numpad0'], grab: ['ShiftRight', 'ControlRight', 'Slash'] },
];

const prevPadButtons = [{}, {}];

function padState(index) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const pad = pads && pads[index];
  if (!pad) return null;
  const dead = (v) => (Math.abs(v) < 0.18 ? 0 : v);
  const btn = (i) => !!(pad.buttons[i] && pad.buttons[i].pressed);
  const prev = prevPadButtons[index];
  const edge = (name, now) => {
    const was = prev[name];
    prev[name] = now;
    return now && !was;
  };
  return {
    x: dead(pad.axes[0] || 0),
    z: dead(pad.axes[1] || 0),
    jump: edge('jump', btn(0)),
    grab: edge('grab', btn(2) || btn(5) || btn(7)),
  };
}

// Lê a entrada do jogador `i` (0 ou 1). Com 1 jogador, o jogador 0 aceita os dois layouts.
export function readPlayer(i, playerCount) {
  const layouts = playerCount === 1 && i === 0 ? LAYOUTS : [LAYOUTS[i]];
  let x = 0;
  let z = 0;
  let jump = false;
  let grab = false;
  for (const l of layouts) {
    if (keys.has(l.left)) x -= 1;
    if (keys.has(l.right)) x += 1;
    if (keys.has(l.up)) z -= 1;
    if (keys.has(l.down)) z += 1;
    if (l.jump.some((k) => pressedThisFrame.has(k))) jump = true;
    if (l.grab.some((k) => pressedThisFrame.has(k))) grab = true;
  }
  const pad = padState(i);
  if (pad) {
    x += pad.x;
    z += pad.z;
    jump = jump || pad.jump;
    grab = grab || pad.grab;
  }
  if (i === 0) {
    const t = consumeTouch();
    x += t.x;
    z += t.z;
    jump = jump || t.jump;
    grab = grab || t.grab;
  }
  const len = Math.hypot(x, z);
  if (len > 1) {
    x /= len;
    z /= len;
  }
  return { x, z, jump, grab };
}

export function endFrame() {
  pressedThisFrame.clear();
}
