// Som 3D: cada fonte passa por HRTF; paredes e portas desviam o caminho e abafam.
import { SALA, COZ, AREA, COR, BAN, FIL, PAI, HALL, EXT, salaDe } from './motor.js';
const PORTAIS = [[SALA, COZ, 5.07, 1, null], [SALA, COR, 5.07, 3.67, null], [COZ, AREA, 8.02, 1.7, null], [COR, BAN, 6.87, 4.32, 'banheiro'], [COR, FIL, 8.67, 4.32, 'filho'], [COR, PAI, 10.67, 3.02, 'pais'], [SALA, HALL, -.07, 3.7, 'frente'], [COR, EXT, 12, 3.67, 'ext']];
export class Som {
  constructor() { this.buf = {}; this.loops = {}; this.vivos = new Set(); this.espelhado = false; this.pronto = false; this.log = []; }
  async baixa(base, prog) {
    const j = await (await fetch(base + 'sons.json')).json(); this.bruto = {}; prog && prog();
    for (const k in j) { const t = atob(j[k]), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); this.bruto[k] = u.buffer; }
  }
  async liga() {
    if (this.ctx) { this.ctx.resume(); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); c.resume();
    this.mestre = c.createGain(); this.mestre.gain.value = 0; const comp = c.createDynamicsCompressor(); comp.threshold.value = -9; comp.ratio.value = 5; comp.attack.value = .002; comp.release.value = .2; const lim = c.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 1.6, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .6 ? a : .6 + .3 * Math.tanh((a - .6) / .3)); } lim.curve = cv; const pre = c.createGain(); pre.gain.value = 1 / 1.6; this.mestre.connect(comp).connect(pre).connect(lim).connect(c.destination);   // nunca passa de 90% do volume: protege os ouvidos
    this.mundo = c.createGain(); this.mundo.connect(this.mestre); const conv = (rt, f, g) => { const n = rt * c.sampleRate | 0, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += (Math.random() * 2 - 1 - y) * (f * (1 - t * .7)); d[i] = y * Math.exp(-6.5 * t) * (i < 500 ? i / 500 : 1); } } const q = c.createConvolver(); q.buffer = b; const e = c.createGain(), s = c.createGain(); s.gain.value = 0; e.connect(q).connect(s).connect(this.mestre); s.max = g; return { e, s }; };
    this.rev = { seco: conv(.55, .5, .5), azulejo: conv(1.1, .8, .8), longo: conv(2.6, .35, 1.1) };
    await Promise.all(Object.keys(this.bruto).map(k => new Promise(ok => c.decodeAudioData(this.bruto[k], b => { this.buf[k] = b; ok(); }, () => ok())))); this.bruto = null; this.pronto = true; this.mestre.gain.linearRampToValueAtTime(1, c.currentTime + 1.5);
  }
  caminho(sx, sy, sz, L, ab) {   // menor caminho por portas até o ouvinte
    const a = salaDe(sx, sz), b = salaDe(L.x, L.z); if (a === b) return { d: 0, x: sx, y: sy, z: sz, m: 0 };
    let best = null; const vai = (r, x, z, d, m, vis, ult) => { if (best && d > best.d) return; if (r === b) { const f = d + Math.hypot(x - L.x, z - L.z); if (!best || f + m * 3 < best.d + best.m * 3) best = { d: f, px: ult[0], pz: ult[1], m }; return; } for (const p of PORTAIS) { const o = p[0] === r ? p[1] : p[1] === r ? p[0] : -1; if (o < 0 || vis.includes(o)) continue; if (p[4] === 'ext' && !ab('ext')) continue; const at = p[4] && p[4] !== 'ext' ? 1 - ab(p[4]) : 0; vai(o, p[2], p[3], d + Math.hypot(x - p[2], z - p[3]), m + .55 + at * 1.6, [...vis, o], [p[2], p[3]]); } };
    vai(a, sx, sz, 0, 0, [a], [sx, sz]); if (!best) return { d: 0, x: sx, y: sy, z: sz, m: 3 };
    // atravessa um pouco a parede: mistura direção real com a da porta
    const dx = best.px - L.x, dz = best.pz - L.z, h = Math.hypot(dx, dz) || .1, k = .75, rx = sx - L.x, rz = sz - L.z, rh = Math.hypot(rx, rz) || .1; const ux = dx / h * k + rx / rh * (1 - k), uz = dz / h * k + rz / rh * (1 - k), D = Math.min(best.d, rh * 1.8 + 1); return { x: L.x + ux * D, y: L.y + (sy - L.y) * .5, z: L.z + uz * D, m: best.m };
  }
  fonte(nome, o = {}) {
    if (o.log !== false) this.log.push([+(this.agora || 0).toFixed(1), nome]); if (!this.pronto || !this.buf[nome]) return { para() { }, vol() { }, pos() { }, o };
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), lp = c.createBiquadFilter(); s.buffer = this.buf[nome]; s.playbackRate.value = o.tom || 1; s.loop = !!o.loop; if (o.loop) { s.loopStart = .06; s.loopEnd = s.buffer.duration - .06; } lp.type = 'lowpass'; lp.frequency.value = o.filtro || 20000; g.gain.value = 0; s.connect(lp).connect(g); const f = { s, g, lp, o, v: o.vol ?? 1, x: o.x, y: o.y ?? 1, z: o.z, vivo: true, ini: true };
    if (o.x !== undefined) { const p = f.p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = o.ref || 1.2; p.rolloffFactor = o.rol || 1.15; g.connect(p).connect(this.mundo); f.env = c.createGain(); g.connect(f.env); for (const k in this.rev) f.env.connect(this.rev[k].e); f.env.gain.value = o.eco ?? .35; } else g.connect(o.direto ? this.mestre : this.mundo);
    this.ajusta(f, 0); s.start(0, o.de || 0); s.onended = () => { f.vivo = false; this.vivos.delete(f); g.disconnect(); f.env && f.env.disconnect(); f.p && f.p.disconnect(); }; this.vivos.add(f);
    f.para = (t = .4) => { if (!f.vivo) return; f.v = 0; f.morto = true; const n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, t / 3); try { s.stop(n + t * 1.6 + .05); } catch (e) { } }; f.vol = (v, t = .5) => { f.v = v; f.sua = t; }; f.pos = (x, y, z) => { f.x = x; f.y = y; f.z = z; }; f.filtra = q => { f.o.filtro = q; }; return f;
  }
  toca(nome, x, y, z, vol = 1, o = {}) { return this.fonte(nome, { x, y, z, vol, ...o }); }
  em(nome, vol = 1, o = {}) { return this.fonte(nome, { vol, ...o }); }
  ajusta(f, dt) {
    if (f.morto) return; const c = this.ctx, n = c.currentTime, k = f.ini ? .004 : f.sua ? f.sua / 3 : .06; let v = f.v, fr = f.o.filtro || 20000;
    if (f.p) { const q = f.o.livre ? { x: f.x, y: f.y, z: f.z, m: 0 } : this.caminho(f.x, f.y, f.z, this.L, this.ab); fr = Math.min(fr, 20000 * Math.pow(.2, q.m)); v *= Math.pow(.72, q.m); const p = f.p; if (p.positionX) { const kk = f.ini ? .001 : .05; if (f.ini) { p.positionX.value = q.x; p.positionY.value = q.y; p.positionZ.value = q.z; } else { p.positionX.setTargetAtTime(q.x, n, kk); p.positionY.setTargetAtTime(q.y, n, kk); p.positionZ.setTargetAtTime(q.z, n, kk); } } else p.setPosition(q.x, q.y, q.z); }
    if (f.ini) { f.g.gain.setValueAtTime(f.o.sobe ? 0 : v, n); if (f.o.sobe) { f.g.gain.setTargetAtTime(v, n, f.o.sobe / 3); f.seg = n + f.o.sobe; } f.lp.frequency.setValueAtTime(fr, n); f.ini = false; } else { if (!(f.seg > n)) f.g.gain.setTargetAtTime(v, n, k); f.lp.frequency.setTargetAtTime(fr, n, .08); }
  }
  passo(L, dir, ab, dt) {   // chamado a cada quadro
    this.L = L; this.ab = ab; if (!this.pronto) return; const l = this.ctx.listener, n = this.ctx.currentTime, e = this.espelhado; this.q = (this.q || 0) + dt; if (this.q < .03) return; this.q = 0;
    // no mundo espelhado a imagem é invertida: trocamos esquerda/direita invertendo o "para cima"
    const uy = e ? -1 : 1; if (l.positionX) { l.positionX.setTargetAtTime(L.x, n, .02); l.positionY.setTargetAtTime(L.y, n, .02); l.positionZ.setTargetAtTime(L.z, n, .02); l.forwardX.setTargetAtTime(dir.x, n, .02); l.forwardY.value = 0; l.forwardZ.setTargetAtTime(dir.z, n, .02); l.upY.value = uy; } else { l.setPosition(L.x, L.y, L.z); l.setOrientation(dir.x, 0, dir.z, 0, uy, 0); }
    for (const f of this.vivos) this.ajusta(f, dt); const r = salaDe(L.x, L.z), a = { seco: r <= AREA || r === FIL || r === PAI ? 1 : .3, azulejo: r === BAN ? 1 : r === COZ || r === AREA ? .45 : 0, longo: r === EXT || r === HALL ? 1 : r === COR ? .3 : 0 }; for (const k in a) this.rev[k].s.gain.setTargetAtTime(a[k] * this.rev[k].s.max, n, .25);
  }
}
