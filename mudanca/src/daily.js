// Desafio do dia: todo dia um móvel e duas regras malucas, iguais pra todo mundo
// (sorteadas pela data). Paga em dobro.
import { mulberry32 } from './level.js';
import { FURNITURE } from './furniture.js';

export const MODIFIERS = {
  chuva: { name: 'Chuva', icon: '🌧️', desc: 'Chão molhado: tudo escorrega.' },
  noite: { name: 'Noite', icon: '🌙', desc: 'Mudança de madrugada. Cada um com sua lanterna.' },
  ventania: { name: 'Ventania', icon: '💨', desc: 'Vento forte no morro inteiro, não só lá em cima.' },
  lua: { name: 'Gravidade de lua', icon: '🌕', desc: 'Ninguém sabe explicar. Pula alto e cai devagar.' },
  cachorrada: { name: 'Cachorrada', icon: '🐕', desc: 'O caramelo chamou os amigos.' },
  pressa: { name: 'Antes da novela', icon: '⏰', desc: 'Tem que entregar antes da novela começar.' },
  melancia: { name: 'Feira de melancia', icon: '🍉', desc: 'O Seu Tonho encheu o carrinho.' },
  pesado: { name: 'Cheio de coisa', icon: '🧱', desc: 'Deixaram tudo dentro: pesa 50% a mais.' },
};

export function dateKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function dailyFor(key = dateKey()) {
  const rng = mulberry32(hash('morro:' + key));
  const items = Object.keys(FURNITURE);
  const item = items[Math.floor(rng() * items.length)];
  const pool = Object.keys(MODIFIERS);
  const mods = [];
  while (mods.length < 2) {
    const m = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    mods.push(m);
  }
  // Tempo da novela: mais folga pra coisa pesada
  const heavy = ['piano', 'guarda', 'geladeira'].includes(item) || mods.includes('pesado');
  return { key, item, mods, limit: heavy ? 390 : 300 };
}

// Dias seguidos com desafio feito (contando hoje ou ontem como último)
export function streak(daily, today = new Date()) {
  let n = 0;
  const d = new Date(today);
  if (!daily[dateKey(d)]?.done) d.setDate(d.getDate() - 1);
  while (daily[dateKey(d)]?.done) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
