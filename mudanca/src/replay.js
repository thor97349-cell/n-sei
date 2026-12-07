// Replay: grava a pose de tudo que se mexe na cena (30 vezes por segundo, últimos 12 s)
// junto com os sons e efeitos. Depois toca de novo com câmera de cinema, câmera lenta
// na hora da pancada, medidor de queda e, se pedir, grava um vídeo pra compartilhar.
import * as THREE from 'three';
import { sfxRaw, audioStream } from './audio.js';
import { fxRaw, clearFx } from './fx.js';

const HZ = 30;
const KEEP = 12; // segundos guardados
const STRIDE = 11; // posição (3) + rotação (4) + escala (3) + visível (1)
const END_CARD = 2.4; // segundos do cartão final
const SLOW = 0.28;

function sameRoots(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function makeLayout(roots) {
  const nodes = [];
  const parentOf = new Map();
  for (const r of roots) {
    parentOf.set(r, r.parent);
    r.traverse((o) => nodes.push(o));
  }
  return { roots: roots.slice(), parentOf, nodes };
}

// ── Gravador ───────────────────────────────────────────────────────
export class Recorder {
  constructor() {
    this.reset();
  }

  reset() {
    this.frames = [];
    this.events = [];
    this.layout = null;
    this.next = 0;
  }

  // t: tempo da simulação. roots: visuais de primeiro nível. marks: { s: [x,y,z] do móvel, p: [[x,y,z], ...] }
  capture(t, roots, marks) {
    if (t < this.next) return;
    this.next = Math.max(this.next + 1 / HZ, t + 1 / HZ - 0.004);
    if (!this.layout || !sameRoots(this.layout.roots, roots)) this.layout = makeLayout(roots);
    const layout = this.layout;
    const n = layout.nodes.length;
    const f = this.frames.length >= KEEP * HZ ? this.frames.shift() : {};
    if (!f.data || f.data.length < n * STRIDE) f.data = new Float32Array(Math.ceil(n * STRIDE * 1.3));
    f.t = t;
    f.layout = layout;
    f.n = n;
    f.marks = marks;
    const d = f.data;
    for (let i = 0, o = 0; i < n; i++, o += STRIDE) {
      const nd = layout.nodes[i];
      const p = nd.position;
      const q = nd.quaternion;
      const s = nd.scale;
      d[o] = p.x;
      d[o + 1] = p.y;
      d[o + 2] = p.z;
      d[o + 3] = q.x;
      d[o + 4] = q.y;
      d[o + 5] = q.z;
      d[o + 6] = q.w;
      d[o + 7] = s.x;
      d[o + 8] = s.y;
      d[o + 9] = s.z;
      d[o + 10] = nd.visible ? 1 : 0;
    }
    this.frames.push(f);
  }

  log(t, kind, name, args) {
    this.events.push({ t, kind, name, args });
    if (this.events.length > 3000) {
      const cut = t - KEEP;
      this.events = this.events.filter((e) => e.t >= cut);
    }
  }

  get latest() {
    return this.frames.length ? this.frames[this.frames.length - 1].t : 0;
  }

  // Recorta um pedaço (cópia, pra não ser sobrescrito pelo anel).
  clip(t0, t1, info = {}) {
    const frames = [];
    for (const f of this.frames) {
      if (f.t < t0 || f.t > t1) continue;
      frames.push({ t: f.t, layout: f.layout, n: f.n, data: f.data.slice(0, f.n * STRIDE), marks: f.marks });
    }
    if (frames.length < 12) return null;
    const a = frames[0].t;
    const b = frames[frames.length - 1].t;
    const events = this.events.filter((e) => e.t >= a && e.t <= b);
    return { frames, events, t0: a, t1: b, ...info };
  }
}

// ── Tocador ────────────────────────────────────────────────────────
const MIMES = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4;codecs=avc1,mp4a',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];
function pickMime() {
  if (!window.MediaRecorder) return null;
  for (const m of MIMES) if (MediaRecorder.isTypeSupported?.(m)) return m;
  return '';
}

const smoothstep = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const qArr = [0, 0, 0, 1];
const tmp = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

const POP_COLORS = { red: '#ff5a5f', yellow: '#ffd23f', green: '#59e08a' };

export class Replay {
  // raycast(origem, direção, distância) -> distância até bater em algo fixo (ou null)
  constructor({ scene, camera, camDir, raycast }) {
    this.scene = scene;
    this.camera = camera;
    this.camDir = camDir;
    this.raycast = raycast;
    this.canvas = document.getElementById('replay-canvas');
    this.g = this.canvas.getContext('2d');
    this.active = false;
    this.speed = 1;
  }

  get canRecord() {
    return !!(window.MediaRecorder && this.canvas.captureStream && pickMime() !== null);
  }

  start(clip, { liveRoots = [], endCard = null, record = false, onEnd = null, onVideo = null }) {
    if (this.active) this.finish(true);
    this.clip = clip;
    this.endCard = endCard;
    this.onEnd = onEnd;
    this.onVideo = onVideo;
    this.time = clip.t0;
    this.idx = 0;
    this.eventIdx = 0;
    this.popups = [];
    this.endT = 0;
    this.clock = 0;
    this.speed = 1;
    this.active = true;

    // Guarda o estado de agora de tudo que o replay vai mexer
    this.union = new Set();
    for (const f of clip.frames) for (const r of f.layout.roots) this.union.add(r);
    this.saved = new Map();
    this.savedParents = new Map();
    for (const r of this.union) {
      this.savedParents.set(r, r.parent);
      r.traverse((o) => this.saved.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible }));
    }
    this.hiddenLive = new Map();
    for (const r of liveRoots) {
      if (this.union.has(r)) continue;
      this.hiddenLive.set(r, r.visible);
      r.visible = false;
    }
    const cam = this.camera;
    this.savedCam = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov };
    clearFx();
    document.getElementById('popups').style.visibility = 'hidden';

    // Pico e ponto de impacto do "personagem" do replay
    const impact = clip.impact ?? clip.t1;
    this.impact = impact;
    this.peakY = -Infinity;
    for (const f of clip.frames) {
      if (f.t > impact) break;
      const s = this.markOf(f);
      if (s) this.peakY = Math.max(this.peakY, s[1]);
    }
    this.impactPos = this.subjectAt(impact).clone();
    this.subject = this.subjectAt(clip.t0).clone();
    this.look = this.subject.clone();
    this.shot = 0;
    this.shotPos = null;
    this.camInit = false;

    // Tela do replay (mesma proporção da janela, até 1280 no lado maior)
    const aspect = window.innerWidth / window.innerHeight;
    let w;
    let h;
    if (aspect >= 1) {
      w = Math.min(1280, Math.round(window.innerWidth * Math.min(2, window.devicePixelRatio || 1)));
      h = Math.round(w / aspect);
    } else {
      h = Math.min(1280, Math.round(window.innerHeight * Math.min(2, window.devicePixelRatio || 1)));
      w = Math.round(h * aspect);
    }
    this.canvas.width = w - (w % 2);
    this.canvas.height = h - (h % 2);
    this.canvas.classList.remove('hidden');

    this.recording = false;
    if (record && this.canRecord) this.startRecording();
    this.applyAt(this.time);
  }

  startRecording() {
    const mime = pickMime();
    const stream = this.canvas.captureStream(30);
    const audio = audioStream();
    if (audio) for (const tr of audio.getAudioTracks()) stream.addTrack(tr);
    this.chunks = [];
    try {
      this.rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 6_000_000 } : undefined);
    } catch {
      this.rec = new MediaRecorder(stream);
    }
    const type = (this.rec.mimeType || mime || 'video/webm').split(';')[0];
    this.rec.ondataavailable = (e) => {
      if (e.data && e.data.size) this.chunks.push(e.data);
    };
    this.rec.onstop = () => {
      for (const tr of stream.getVideoTracks()) tr.stop();
      if (this.discard) return;
      const blob = new Blob(this.chunks, { type });
      this.onVideo?.(blob, type.includes('mp4') ? 'mp4' : 'webm');
    };
    this.discard = false;
    this.rec.start(200);
    this.recording = true;
  }

  markOf(f) {
    const m = f.marks;
    if (!m) return null;
    return this.clip.subject === 'f' || this.clip.subject == null ? m.s : m.p?.[this.clip.subject] || m.s;
  }

  subjectAt(t) {
    const F = this.clip.frames;
    let i = 0;
    while (i < F.length - 2 && F[i + 1].t <= t) i++;
    const A = this.markOf(F[i]);
    const B = this.markOf(F[Math.min(F.length - 1, i + 1)]) || A;
    const a = F[i + 1] && F[i + 1].t > F[i].t ? Math.min(1, Math.max(0, (t - F[i].t) / (F[i + 1].t - F[i].t))) : 0;
    if (!A) return tmp.set(0, 0, 0);
    return tmp.set(A[0] + (B[0] - A[0]) * a, A[1] + (B[1] - A[1]) * a, A[2] + (B[2] - A[2]) * a);
  }

  speedAt(t) {
    if (this.clip.impact == null) return 1;
    const i = this.impact;
    const down = smoothstep(i - 1.0, i - 0.3, t);
    const up = smoothstep(i + 0.55, i + 1.4, t);
    return 1 - (1 - SLOW) * down * (1 - up);
  }

  applyAt(t) {
    const F = this.clip.frames;
    while (this.idx < F.length - 2 && F[this.idx + 1].t <= t) this.idx++;
    const A = F[this.idx];
    const B = F[Math.min(F.length - 1, this.idx + 1)];
    const a = B.t > A.t ? Math.min(1, Math.max(0, (t - A.t) / (B.t - A.t))) : 0;
    const L = A.layout;
    for (const r of this.union) {
      if (L.parentOf.has(r)) {
        const par = L.parentOf.get(r);
        if (par && r.parent !== par) par.add(r);
      } else {
        r.visible = false;
      }
    }
    const lerp = B.layout === L && a > 0;
    const da = A.data;
    const db = B.data;
    for (let i = 0, o = 0; i < A.n; i++, o += STRIDE) {
      const nd = L.nodes[i];
      if (lerp) {
        nd.position.set(da[o] + (db[o] - da[o]) * a, da[o + 1] + (db[o + 1] - da[o + 1]) * a, da[o + 2] + (db[o + 2] - da[o + 2]) * a);
        THREE.Quaternion.slerpFlat(qArr, 0, da, o + 3, db, o + 3, a);
        nd.quaternion.fromArray(qArr);
        nd.scale.set(da[o + 7] + (db[o + 7] - da[o + 7]) * a, da[o + 8] + (db[o + 8] - da[o + 8]) * a, da[o + 9] + (db[o + 9] - da[o + 9]) * a);
      } else {
        nd.position.fromArray(da, o);
        nd.quaternion.fromArray(da, o + 3);
        nd.scale.fromArray(da, o + 7);
      }
      nd.visible = da[o + 10] > 0.5;
    }
    this.subjectNow = this.subjectAt(t).clone();
  }

  fireEvents(t0, t1) {
    const ev = this.clip.events;
    while (this.eventIdx < ev.length && ev[this.eventIdx].t <= t1) {
      const e = ev[this.eventIdx++];
      if (e.t < t0 - 1e-6 && t0 > this.clip.t0) continue;
      if (e.kind === 'sfx') sfxRaw[e.name]?.(...e.args);
      else if (e.kind === 'fx') {
        if (e.name === 'popup') this.addPopup(...e.args);
        else fxRaw[e.name]?.(...e.args);
      }
    }
  }

  addPopup(text, worldPos, { cls = '', offsetY = 0 } = {}) {
    let x = 0.5;
    let y = 0.35;
    if (worldPos) {
      tmp.copy(worldPos).project(this.camera);
      if (tmp.z > 1) return;
      x = (tmp.x + 1) / 2;
      y = (1 - tmp.y) / 2;
    }
    this.popups.push({ text, x, y, offsetY, cls, age: 0 });
  }

  // Câmera de cinema: segue de perto e, na hora da pancada, corta pra uma câmera parada
  // perto de onde caiu (escolhe um lugar com vista livre).
  updateCamera(dt) {
    const cam = this.camera;
    const s = this.subjectNow || this.impactPos;
    const sinceImpact = this.time - this.impact;
    if (this.shot === 0 && sinceImpact > -0.75 && this.clip.impact != null) {
      this.shot = 1;
      this.shotPos = this.pickShot(this.impactPos);
      if (this.shotPos) {
        cam.position.copy(this.shotPos);
        this.look.copy(this.impactPos);
      } else this.shot = 2;
    }
    if (this.shot === 1) {
      this.look.lerp(s, 1 - Math.exp(-5 * dt));
      cam.position.copy(this.shotPos);
      cam.lookAt(this.look);
      return;
    }
    // Seguindo: um pouco de lado e mais baixo que a câmera do jogo
    const dir = this.camDir.clone().applyAxisAngle(UP, 0.55);
    dir.y *= 0.45;
    dir.normalize();
    let dist = 8.5;
    const from = s.clone().add(new THREE.Vector3(0, 0.6, 0));
    const hit = this.raycast(from, dir, dist);
    if (hit != null) dist = Math.max(2.5, hit - 0.4);
    const want = from.clone().addScaledVector(dir, dist);
    if (!this.camInit) {
      cam.position.copy(want);
      this.look.copy(s);
      this.camInit = true;
    }
    cam.position.lerp(want, 1 - Math.exp(-3 * dt));
    this.look.lerp(s, 1 - Math.exp(-6 * dt));
    cam.lookAt(this.look);
  }

  pickShot(p) {
    const base = this.camDir.clone();
    base.y = 0;
    base.normalize();
    const target = p.clone().add(new THREE.Vector3(0, 0.6, 0));
    for (const a of [0.7, -0.7, 1.3, -1.3, 0.2, 2.0, -2.0]) {
      const d = base.clone().applyAxisAngle(UP, a);
      d.y = 0.32;
      d.normalize();
      const dist = 6.2;
      const hit = this.raycast(target, d, dist);
      if (hit == null) return target.clone().addScaledVector(d, dist);
    }
    return null;
  }

  update(dt) {
    if (!this.active) return;
    this.clock += dt;
    const c = this.clip;
    if (this.time < c.t1) {
      this.speed = this.speedAt(this.time);
      const prev = this.time;
      this.time = Math.min(c.t1, this.time + dt * this.speed);
      this.fireEvents(prev, this.time);
      this.applyAt(this.time);
    } else {
      this.speed = 1;
      this.endT += dt;
      if (this.endT > (this.endCard ? END_CARD : 0.4)) {
        this.finish(false);
        return;
      }
    }
    for (const p of this.popups) p.age += dt * Math.max(0.45, this.speed);
    this.popups = this.popups.filter((p) => p.age < 1.1);
    this.updateCamera(dt);
  }

  skip() {
    if (this.active) this.finish(true);
  }

  finish(cancelled) {
    if (!this.active) return;
    this.active = false;
    for (const [r, par] of this.savedParents) {
      if (r.parent !== par) {
        if (r.parent) r.parent.remove(r);
        if (par) par.add(r);
      }
    }
    for (const [o, s] of this.saved) {
      o.position.copy(s.p);
      o.quaternion.copy(s.q);
      o.scale.copy(s.s);
      o.visible = s.v;
    }
    for (const [r, v] of this.hiddenLive) r.visible = v;
    this.camera.position.copy(this.savedCam.p);
    this.camera.quaternion.copy(this.savedCam.q);
    this.saved = null;
    clearFx();
    document.getElementById('popups').style.visibility = '';
    this.canvas.classList.add('hidden');
    this.speed = 1;
    if (this.recording) {
      this.discard = cancelled;
      this.recording = false;
      try {
        this.rec.stop();
      } catch {
        /* já parado */
      }
    }
    const cb = this.onEnd;
    this.onEnd = null;
    cb?.(cancelled);
  }

  // Desenha o quadro (3D + letreiros) na tela do replay. Chamar logo depois do render.
  draw(glCanvas) {
    if (!this.active) return;
    const g = this.g;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const u = Math.min(W, H) / 20; // unidade de tamanho de letra
    g.drawImage(glCanvas, 0, 0, W, H);

    // Faixas pretas de cinema
    const bars = Math.min(1, this.clock / 0.35) * H * 0.07;
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, bars);
    g.fillRect(0, H - bars, W, bars);

    // Letreiros
    g.textBaseline = 'middle';
    const label = (text, x, y, size, color, align = 'left') => {
      g.font = `900 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
      g.textAlign = align;
      g.lineJoin = 'round';
      g.lineWidth = size * 0.2;
      g.strokeStyle = '#2b2140';
      g.fillStyle = '#2b2140';
      g.fillText(text, x, y + size * 0.1);
      g.strokeText(text, x, y);
      g.fillStyle = color;
      g.fillText(text, x, y);
    };
    const inCard = this.time >= this.clip.t1 && this.endCard;
    if (!inCard) {
      const blink = Math.floor(this.clock * 2) % 2 === 0;
      if (blink) {
        g.fillStyle = '#ff3b3b';
        g.beginPath();
        g.arc(u * 1.1, bars + u * 1.2, u * 0.32, 0, Math.PI * 2);
        g.fill();
      }
      label(this.recording ? 'GRAVANDO REPLAY' : 'REPLAY', u * 1.7, bars + u * 1.2, u * 0.9, '#ffffff');
      if (this.speed < 0.7) label(`CÂMERA LENTA  ${this.speed.toFixed(1).replace('.', ',')}x`, W - u * 0.8, bars + u * 1.2, u * 0.8, '#ffd23f', 'right');
      // Medidor de queda
      if (this.peakY > -Infinity && this.subjectNow && this.time <= this.impact + 1.6) {
        const drop = this.peakY - this.subjectNow.y;
        if (drop > 1.2) label(`QUEDA ${drop.toFixed(1).replace('.', ',')} m`, u * 0.8, H - bars - u * 1.3, u * 1.3, '#ffd23f');
      }
    }

    // Textos que saltam (os mesmos do jogo)
    for (const p of this.popups) {
      const k = p.age / 1.1;
      let scale = 1;
      let alpha = 1;
      let rise = 0;
      if (k < 0.15) {
        scale = 0.3 + (1.25 - 0.3) * (k / 0.15);
        alpha = k / 0.15;
      } else if (k < 0.3) scale = 1.25 - 0.25 * ((k - 0.15) / 0.15);
      if (k > 0.3) {
        rise = (k - 0.3) / 0.7;
        alpha = 1 - rise;
      }
      const big = p.cls.includes('big');
      const size = (big ? 1.75 : 1.0) * u * scale;
      const color = POP_COLORS[p.cls.split(' ').find((c) => POP_COLORS[c])] || '#ffffff';
      g.globalAlpha = Math.max(0, alpha);
      label(p.text, p.x * W, p.y * H + (p.offsetY / 40) * u - rise * u * 2.5, size, color, 'center');
      g.globalAlpha = 1;
    }

    // Marca d'água
    g.globalAlpha = 0.85;
    label('MUDANÇA NO MORRO', W - u * 0.7, H - bars - u * 0.9, u * 0.62, '#ff8c42', 'right');
    g.globalAlpha = 1;

    // Cartão final
    if (inCard) {
      const k = Math.min(1, this.endT / 0.35);
      g.fillStyle = `rgba(43, 33, 64, ${0.55 * k})`;
      g.fillRect(0, 0, W, H);
      const pop = 0.6 + 0.4 * Math.min(1, this.endT / 0.25) + Math.sin(Math.min(1, this.endT / 0.4) * Math.PI) * 0.08;
      label(this.endCard.title, W / 2, H * 0.42, u * 2.2 * pop, this.endCard.color || '#ff5a5f', 'center');
      if (this.endCard.subtitle) {
        g.globalAlpha = k;
        label(this.endCard.subtitle, W / 2, H * 0.42 + u * 2.3, u * 0.85, '#ffffff', 'center');
        g.globalAlpha = 1;
      }
      g.globalAlpha = k;
      label('MUDANÇA NO MORRO', W / 2, H * 0.42 - u * 2.4, u * 0.8, '#ff8c42', 'center');
      g.globalAlpha = 1;
    }
  }
}
