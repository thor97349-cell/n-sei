// Lojinha do Seu Jurandir: chapéus, camisas e ferramentas (até 2 no cinto).
import { DEFAULT_TUNE } from './player.js';

export const HATS = [
  { id: 'bone', name: 'Boné da firma', price: 0 },
  { id: 'palha', name: 'Chapéu de palha', price: 400 },
  { id: 'gorro', name: 'Gorro de lã', price: 600 },
  { id: 'capacete', name: 'Capacete de obra', price: 900 },
  { id: 'cowboy', name: 'Chapéu de peão', price: 1500 },
  { id: 'chef', name: 'Chapéu de chef', price: 2000 },
  { id: 'unicornio', name: 'Unicórnio', price: 3500 },
  { id: 'coroa', name: 'Coroa', price: 12000 },
];

export const PATTERNS = [
  { id: null, name: 'Lisa', price: 0 },
  { id: 'listrada', name: 'Listrada', price: 500 },
  { id: 'xadrez', name: 'Xadrez de festa junina', price: 800 },
  { id: 'florida', name: 'Florida de turista', price: 1200 },
];

// Cores da camisa e do boné: de graça
export const COLORS = [0xff8c42, 0xb46cff, 0x4aa8ff, 0x59e08a, 0xff5a5f, 0xffd23f, 0xff8fab, 0x3a3a4a, 0xf4f4f4];

export const TOOLS = [
  { id: 'cafe', name: 'Garrafa de café', desc: 'Levanta do tombo 40% mais rápido.', price: 1000, tune: { recover: 0.6 } },
  { id: 'luvas', name: 'Luvas de borracha', desc: 'Mão 20% mais firme: escorrega menos.', price: 1500, tune: { gripMax: 1.2, slipDist: 1.12 } },
  { id: 'botina', name: 'Botina de obra', desc: 'Pisa firme: precisa de mais tranco pra cair.', price: 2000, tune: { groundForce: 1.15, knockImpact: 1.3, fallKnockV: 1.12 } },
  { id: 'cinta', name: 'Cinta lombar', desc: 'Anda 12% mais rápido carregando.', price: 2500, tune: { speedHold: 1.12 } },
  { id: 'bolha', name: 'Plástico-bolha', desc: 'O móvel leva 25% menos estrago.', price: 3000, damage: 0.75 },
  { id: 'mola', name: 'Tênis de mola', desc: 'Pulo 12% mais alto.', price: 4000, tune: { jumpV: 1.12 } },
];
export const MAX_TOOLS = 2;

export const itemId = (kind, id) => `${kind}:${id}`;
export const isFree = (price) => price === 0;

// Números do corpo com as ferramentas equipadas (e um ajuste extra, ex.: chuva).
export function tuneFor(tools, extra = {}) {
  const t = { ...DEFAULT_TUNE };
  for (const id of tools) {
    const tool = TOOLS.find((x) => x.id === id);
    if (tool?.tune) for (const [k, f] of Object.entries(tool.tune)) t[k] *= f;
  }
  for (const [k, f] of Object.entries(extra)) t[k] *= f;
  return t;
}

export function damageFactor(tools) {
  return tools.reduce((f, id) => f * (TOOLS.find((x) => x.id === id)?.damage || 1), 1);
}
