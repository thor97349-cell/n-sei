// Efeitos sonoros sintetizados na hora (Web Audio), sem arquivos de áudio.
// Todo som passa pelo `master`; dele sai pra caixa de som (com mudo) e pra gravação do vídeo.

let ctx = null;
let master = null;
let out = null;
let recDest = null;
let muted = false;

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    out = ctx.createGain();
    out.gain.value = muted ? 0 : 1;
    master.connect(out).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export function setMuted(m) {
  muted = m;
  if (out) out.gain.value = m ? 0 : 1;
}

// Trilha de áudio pro vídeo do replay (grava mesmo no mudo).
export function audioStream() {
  if (!ctx || !ctx.createMediaStreamDestination) return null;
  if (!recDest) {
    recDest = ctx.createMediaStreamDestination();
    master.connect(recDest);
  }
  return recDest.stream;
}

function tone({ type = 'sine', from = 440, to = from, dur = 0.2, vol = 0.3, delay = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise({ dur = 0.2, vol = 0.3, freq = 1200, delay = 0, type = 'lowpass', attack = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  const g = ctx.createGain();
  if (attack > 0) {
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
  } else {
    g.gain.setValueAtTime(vol, t);
  }
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

// Voz de gato: oscilador com a altura subindo e descendo ("mi-au") passando por um filtro de vogal.
function meowVoice({ base = 620, dur = 0.5, vol = 0.12, angry = false, delay = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(base * 0.8, t);
  osc.frequency.linearRampToValueAtTime(base * 1.5, t + dur * 0.3);
  osc.frequency.linearRampToValueAtTime(base * (angry ? 1.2 : 0.75), t + dur);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 3;
  f.frequency.setValueAtTime(900, t);
  f.frequency.linearRampToValueAtTime(1800, t + dur * 0.35);
  f.frequency.linearRampToValueAtTime(700, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.05);
  g.gain.setValueAtTime(vol, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  if (angry) {
    // Tremidinho de bravo
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 18;
    lg.gain.value = 40;
    lfo.connect(lg).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + dur + 0.02);
  }
  osc.connect(f).connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

const rand = (a, b) => a + Math.random() * (b - a);

const raw = {
  jump(pitch = 1) {
    tone({ type: 'square', from: 260 * pitch, to: 520 * pitch, dur: 0.12, vol: 0.12 });
  },
  hup(pitch = 1) {
    // "Hup!" de esforço ao agarrar.
    tone({ type: 'sawtooth', from: 180 * pitch, to: 120 * pitch, dur: 0.09, vol: 0.12 });
  },
  release() {
    tone({ type: 'triangle', from: 500, to: 300, dur: 0.08, vol: 0.1 });
  },
  thud(strength = 1) {
    const s = Math.min(1, strength);
    noise({ dur: 0.15 + 0.15 * s, vol: 0.15 + 0.35 * s, freq: 500 + 300 * s });
    tone({ type: 'sine', from: 120, to: 50, dur: 0.2, vol: 0.25 * s });
  },
  crack() {
    noise({ dur: 0.35, vol: 0.45, freq: 3000 });
    tone({ type: 'square', from: 900, to: 200, dur: 0.15, vol: 0.12 });
  },
  boing() {
    tone({ type: 'sine', from: 180, to: 520, dur: 0.25, vol: 0.25 });
    tone({ type: 'sine', from: 520, to: 300, dur: 0.2, vol: 0.15, delay: 0.2 });
  },
  ouch(pitch = 1) {
    tone({ type: 'sawtooth', from: 620 * pitch, to: 240 * pitch, dur: 0.25, vol: 0.13 });
  },
  scream() {
    // "AAAAAAA" caindo no abismo.
    const p = rand(0.9, 1.2);
    tone({ type: 'sawtooth', from: 700 * p, to: 120 * p, dur: 1.6, vol: 0.14 });
    tone({ type: 'square', from: 706 * p, to: 125 * p, dur: 1.6, vol: 0.06 });
  },
  smash() {
    noise({ dur: 0.9, vol: 0.6, freq: 2500 });
    tone({ type: 'sine', from: 90, to: 30, dur: 0.6, vol: 0.4 });
    for (let i = 0; i < 5; i++) tone({ type: 'triangle', from: rand(1500, 3500), to: rand(800, 1500), dur: 0.08, vol: 0.06, delay: 0.05 + i * 0.07 });
  },
  glass() {
    // Prato quebrando: estalo agudo e caquinhos tilintando
    noise({ dur: 0.25, vol: 0.35, freq: 4500, type: 'highpass' });
    for (let i = 0; i < 6; i++) tone({ type: 'triangle', from: rand(2500, 5200), to: rand(2000, 4000), dur: 0.06 + Math.random() * 0.08, vol: 0.05, delay: 0.03 + i * rand(0.03, 0.07) });
  },
  door() {
    // Dobradiça arrebentando + porta caindo
    noise({ dur: 0.3, vol: 0.4, freq: 2200 });
    tone({ type: 'sawtooth', from: 240, to: 140, dur: 0.35, vol: 0.08, delay: 0.05 });
    noise({ dur: 0.25, vol: 0.3, freq: 600, delay: 0.45 });
  },
  tvStatic() {
    noise({ dur: 0.4, vol: 0.12, freq: 6000, type: 'highpass' });
  },
  meow(angry = false) {
    meowVoice({ base: rand(560, 720), dur: angry ? 0.6 : 0.45, vol: angry ? 0.12 : 0.09, angry });
  },
  purr() {
    // Gato voltando pra caixa, satisfeito
    meowVoice({ base: 520, dur: 0.3, vol: 0.07 });
    meowVoice({ base: 640, dur: 0.25, vol: 0.06, delay: 0.32 });
  },
  thunder(far = 0.5) {
    noise({ dur: 2.2 + far, vol: 0.5 - far * 0.25, freq: 180 + (1 - far) * 250, attack: 0.08 });
    noise({ dur: 0.6, vol: 0.3 * (1 - far), freq: 900, delay: 0.05 });
  },
  sadTrombone() {
    [392, 370, 349, 330].forEach((f, i) => {
      tone({ type: 'sawtooth', from: f, to: i === 3 ? f * 0.85 : f, dur: i === 3 ? 0.9 : 0.4, vol: 0.13, delay: i * 0.42 });
    });
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'square', from: f, dur: 0.18, vol: 0.12, delay: i * 0.1 }));
    tone({ type: 'triangle', from: 1047, to: 1050, dur: 0.6, vol: 0.12, delay: 0.4 });
  },
  coin() {
    tone({ type: 'square', from: 988, dur: 0.07, vol: 0.1 });
    tone({ type: 'square', from: 1319, dur: 0.25, vol: 0.1, delay: 0.07 });
  },
  cash() {
    // Caixa registradora: "trim-tchim!"
    noise({ dur: 0.08, vol: 0.2, freq: 3000 });
    tone({ type: 'square', from: 1568, dur: 0.08, vol: 0.08, delay: 0.05 });
    tone({ type: 'square', from: 2093, dur: 0.3, vol: 0.08, delay: 0.12 });
    tone({ type: 'sine', from: 2637, dur: 0.6, vol: 0.06, delay: 0.12 });
  },
  achievement() {
    [784, 988, 1175, 1568].forEach((f, i) => tone({ type: 'triangle', from: f, dur: 0.22, vol: 0.12, delay: i * 0.08 }));
    tone({ type: 'sine', from: 3136, to: 3140, dur: 0.5, vol: 0.05, delay: 0.32 });
  },
  click() {
    tone({ type: 'triangle', from: 700, to: 500, dur: 0.05, vol: 0.06 });
  },
  ping() {
    // Notificação de mensagem no celular
    tone({ type: 'sine', from: 1320, dur: 0.08, vol: 0.08 });
    tone({ type: 'sine', from: 1760, dur: 0.12, vol: 0.08, delay: 0.09 });
  },
  bark() {
    tone({ type: 'sawtooth', from: 520, to: 300, dur: 0.09, vol: 0.14 });
    tone({ type: 'sawtooth', from: 560, to: 320, dur: 0.1, vol: 0.14, delay: 0.16 });
  },
  wind() {
    noise({ dur: 1.5, vol: 0.12, freq: 400 });
  },
};

// O replay escuta todo som tocado (nome + argumentos) pra tocar de novo igualzinho.
let listener = null;
export function setSfxListener(fn) {
  listener = fn;
}
export const sfxRaw = raw;
export const sfx = {};
for (const k of Object.keys(raw)) {
  sfx[k] = (...args) => {
    if (listener) listener(k, args);
    raw[k](...args);
  };
}
