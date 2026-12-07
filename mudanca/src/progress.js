// Progresso salvo no navegador: carteira, recordes, conquistas, lojinha, desafio do dia.
// Tudo num JSON só no localStorage (o fantasma do recorde fica numa chave por móvel).

const KEY = 'mudanca.save.v2';
const OLD_KEY = 'mudanca.morro.v1'; // recordes da versão antiga

export const DEFAULT_LOOKS = [
  { color: 0xff8c42, pattern: null, hat: 'bone', hatColor: 0x4aa8ff },
  { color: 0xb46cff, pattern: null, hat: 'bone', hatColor: 0xffd23f },
];

function fresh() {
  return {
    v: 2,
    wallet: 0,
    earned: 0, // total que já ganhou (pra conquista)
    records: {}, // móvel -> { time, height }
    delivered: {}, // móvel -> quantas vezes entregou
    owned: [], // coisas compradas na lojinha
    looks: DEFAULT_LOOKS.map((l) => ({ ...l })),
    tools: [], // ferramentas equipadas (até 2)
    ach: {}, // conquista -> data
    stats: { dog: 0, melon: 0, falls: 0, broken: 0, runs: 0 },
    daily: {}, // 'AAAA-MM-DD' -> { done, time, height }
    settings: { ghost: true, muted: false, seenIntro: false },
  };
}

let data = null;

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function load() {
  if (data) return data;
  const base = fresh();
  const saved = read(KEY);
  if (saved && typeof saved === 'object') {
    // Junta com o padrão (campos novos de versões futuras ganham valor padrão)
    for (const k of Object.keys(base)) {
      if (saved[k] === undefined) continue;
      if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) base[k] = { ...base[k], ...saved[k] };
      else base[k] = saved[k];
    }
    if (!Array.isArray(base.looks) || base.looks.length < 2) base.looks = DEFAULT_LOOKS.map((l) => ({ ...l }));
  } else {
    const old = read(OLD_KEY);
    if (old && typeof old === 'object') base.records = old;
  }
  data = base;
  return data;
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* sem localStorage (modo anônimo antigo): joga sem salvar */
  }
}

export function addMoney(v) {
  const d = load();
  d.wallet += v;
  if (v > 0) d.earned += v;
  save();
}

export function bump(stat, n = 1) {
  const d = load();
  d.stats[stat] = (d.stats[stat] || 0) + n;
  save();
  return d.stats[stat];
}

// Fantasma do recorde (um por móvel)
const ghostKey = (item) => 'mudanca.ghost.' + item;
export function loadGhost(item) {
  const g = read(ghostKey(item));
  return g && Array.isArray(g.data) && g.data.length ? g : null;
}
export function saveGhost(item, ghost) {
  try {
    localStorage.setItem(ghostKey(item), JSON.stringify(ghost));
  } catch {
    /* cheio: fica sem fantasma */
  }
}
