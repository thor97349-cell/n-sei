// Motor de imagem: um único shader, luz pré-calculada por luminária + lanterna com sombra em tempo real.
import * as T from './lib/three.min.js';
export { T };
export const SALA = 0, COZ = 1, AREA = 2, COR = 3, BAN = 4, FIL = 5, PAI = 6, HALL = 7, EXT = 8, FIM = 9;
export const LIM = [[0, 0, 5.08, 4.3], [5.08, 0, 8.02, 3.02], [8.02, 0, 9.55, 3.02], [5.08, 3.02, 12, 4.32], [5.8, 4.32, 7.78, 6.7], [7.78, 4.32, 11.5, 7.7], [9.6, 0, 13.3, 3.02], [-3.3, 2.4, -.07, 5.1], [12, 3.02, 23, 4.4]];
export function salaDe(x, z) { for (let r = 0; r < 9; r++) { const l = LIM[r]; if (x >= l[0] && x < l[2] && z >= l[1] && z < l[3]) return r; } return x < 0 ? HALL : COR; }

const VERT = `
precision highp float;
in vec2 lm; in vec3 cor; in float cam;
uniform float troca[16];
out vec3 vP, vN, vC; out vec2 vU, vL; flat out float vCam;
void main(){ vec4 p = modelMatrix * vec4(position,1.); vP = p.xyz; vN = mat3(modelMatrix) * normal; vC = cor * 2.008; vU = uv; vL = lm; vCam = troca[int(cam+.5)]; gl_Position = projectionMatrix * viewMatrix * p; }`;
const FRAG = `
precision highp float; precision highp sampler2DArray; precision highp sampler2DShadow;
in vec3 vP, vN, vC; in vec2 vU, vL; flat in float vCam; out vec4 sai;
uniform vec3 olho; uniform float tempo, expo, grao, sat, cru; uniform vec2 tela; uniform vec3 tom;
uniform vec3 emi;
#ifdef DECAL
uniform sampler2D tD; uniform float brilho, asp;
#else
uniform sampler2DArray tA, tN;
#endif
#ifdef ESTATICO
uniform sampler2D l0, l1, l2; uniform vec3 G[9];
#else
uniform vec3 cubo[6];
#endif
uniform vec4 lP[2]; uniform vec3 lC[2];
uniform mat4 fM; uniform vec3 fP, fD, fC, bP, bC; uniform vec2 fA; uniform sampler2DShadow fS;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
#ifdef ESPELHO
uniform sampler2D tR; uniform mat4 rM; uniform float nevoa;
#endif
void main(){
  vec3 N = normalize(vN), V = normalize(olho - vP); float R; vec3 A; vec2 nt = vec2(0.);
#ifdef DECAL
  vec4 d = texture(tD, vU); if (d.a < .02) discard; A = d.rgb * d.rgb; R = asp;
#else
  vec3 uv3 = vec3(vU, vCam); A = texture(tA, uv3).rgb; A = A * A * vC; vec3 nm = texture(tN, uv3).rgb; R = clamp(nm.b, .08, 1.); nt = (nm.rg * 2. - 1.) * vec2(1., -1.);
  vec3 q0 = dFdx(vP), q1 = dFdy(vP); vec2 s0 = dFdx(vU), s1 = dFdy(vU); vec3 Tt = q0 * s1.y - q1 * s0.y, Bt = q1 * s0.x - q0 * s1.x; float tl = dot(Tt,Tt), bl = dot(Bt,Bt);
  if (tl > 1e-16 && bl > 1e-16) { float sg = sign(s0.x * s1.y - s0.y * s1.x); N = normalize(N + (Tt * inversesqrt(tl) * nt.x + Bt * inversesqrt(bl) * nt.y) * sg); }
#endif
  vec3 L;
#ifdef ESTATICO
  vec3 a = texture(l0, vL).rgb, b = texture(l1, vL).rgb, c = texture(l2, vL).rgb; a *= a; b *= b; c *= c;
  L = a.r*G[0] + a.g*G[1] + a.b*G[2] + b.r*G[3] + b.g*G[4] + b.b*G[5] + c.r*G[6] + c.g*G[7] + c.b*G[8];
  L *= 1. + .55 * (nt.x * .6 + nt.y * .8);
#else
  vec3 n2 = N * N; L = n2.x * (N.x > 0. ? cubo[0] : cubo[1]) + n2.y * (N.y > 0. ? cubo[2] : cubo[3]) + n2.z * (N.z > 0. ? cubo[4] : cubo[5]);
#endif
  float lu = dot(L, vec3(.3,.55,.15)); vec3 E = vec3(0.); float r4 = R * R; r4 = max(r4 * r4, .003);
  float F0 = .04 + .5 * pow(1. - max(dot(N, V), 0.), 5.) * (1. - R);
  for (int i = 0; i < 2; i++) { vec3 l = lP[i].xyz - vP; float d2 = dot(l, l); l *= inversesqrt(d2); vec3 h = normalize(l + V); float nh = max(dot(N, h), 0.), nl = max(dot(N, l), 0.); float dd = nh * nh * (r4 - 1.) + 1.; E += lC[i] * (r4 / (dd * dd) * .32 * F0 * 4. * nl / (.6 + d2)); }
  E *= clamp(lu * 14., 0., 1.);
  if (fA.y > 0.) {
    vec3 l = fP - vP; float d2 = dot(l, l), dl = sqrt(d2); l /= dl; float cs = dot(-l, fD);
    if (cs > fA.x) {
      vec4 q = fM * vec4(vP + vN * .012, 1.); q.xyz = q.xyz / q.w * .5 + .5; float an = hash(gl_FragCoord.xy) * 6.283, sh = 0.; vec2 e = vec2(cos(an), sin(an)) * (.0011 + .0012 * clamp(dl * .25, 0., 1.)); q.z -= .0006;
      sh = texture(fS, vec3(q.xy + e, q.z)) + texture(fS, vec3(q.xy - e, q.z)) + texture(fS, vec3(q.xy + vec2(-e.y, e.x), q.z)) + texture(fS, vec3(q.xy + vec2(e.y, -e.x), q.z)); sh *= .25;
      float t = clamp((cs - fA.x) / (1. - fA.x), 0., 1.); float ck = smoothstep(0., .34, t) * (.24 + .95 * smoothstep(.18, 1., t) * smoothstep(.18, 1., t) + .07 * smoothstep(.09, 0., abs(t - .42)));
      float nl = max(dot(N, l), 0.); vec3 f = fC * ck * sh / (.9 + d2); L += f * nl; vec3 h = normalize(l + V); float nh = max(dot(N, h), 0.), dd = nh * nh * (r4 - 1.) + 1.; E += f * nl * (r4 / (dd * dd) * .32 * F0 * 4.);
    }
    vec3 m = bP - vP; float md = dot(m, m); L += bC * max(.25 + .75 * dot(N, m) * inversesqrt(md), 0.) / (1. + 2.2 * md);
  }
  vec3 C = A * L + E + A * emi;
#ifdef DECAL
  C += A * brilho;
#endif
#ifdef ESPELHO
  vec4 rq = rM * vec4(vP, 1.); vec2 ru = rq.xy / rq.w * .5 + .5; vec3 rf = texture(tR, ru).rgb; rf = rf * rf; float w = nevoa * (1. - d.a * 0.); w *= 1. - .85 * (1. - d.r); C = mix(rf * vec3(.86,.93,.9), (min(L, vec3(.5)) * .55 + .001) * vec3(.8,.86,.88), clamp(w, .012, 1.));
  if (nevoa < 0.) { sai = vec4(0.); return; }
  C = max(C, 0.);
#endif
  if (cru > .5) { sai = vec4(sqrt(clamp(C, 0., 1.)), 1.); return; }
  C *= expo; float Y = dot(C, vec3(.3,.55,.15)); C = mix(vec3(Y), C, sat) * tom;
  C = clamp((C * (2.51 * C + .03)) / (C * (2.43 * C + .59) + .14), 0., 1.);
  vec2 u = gl_FragCoord.xy / tela - .5; float vg = 1. - dot(u, u) * 1.15; C *= vg * vg;
  C = pow(C, vec3(.4545)); float g = hash(gl_FragCoord.xy + fract(tempo) * 311.7) - .5; C += g * grao * (1. - .55 * dot(C, vec3(.333))) + g * .004;
  sai = vec4(C, 1.);
}`;
const VS = `precision highp float; void main(){ gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.); }`;
const FS = `precision highp float; out vec4 o; void main(){ o = vec4(1.); }`;

export class Motor {
  constructor(canvas) {
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    this.r.outputColorSpace = T.LinearSRGBColorSpace; this.r.toneMapping = T.NoToneMapping; this.r.autoClear = true; this.r.setClearColor(0, 1);
    this.cena = new T.Scene(); this.cam = new T.PerspectiveCamera(64, 4 / 3, .04, 40); this.cam.rotation.order = 'YXZ';
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.6); this.objs = []; this.salas = []; this.portas = {}; this.geo = {};
    this.luz = { sala: 0, abajur: 0, tv: 0, coz: 0, area: 0, corr: 0, ban: 0, pai: 0, janela: 1, fil: 0, hall: 0, ext: 0 };
    this.cor = [[1, .8, .56], [1, .66, .36], [.5, .66, 1], [1, .9, .72], [1, .78, .5], [.92, .97, 1], [1, .68, .4], [.36, .48, .78], [1, .84, .62]].map(c => new T.Vector3(...c)); this.forca = [.55, .5, .28, .6, .42, .6, .34, .085, .5];
    this.G = Array.from({ length: 10 }, () => Array.from({ length: 9 }, () => new T.Vector3()));
    this.lan = { on: 0, p: new T.Vector3(), d: new T.Vector3(0, 0, -1), ang: .5, c: new T.Vector3(1, .93, .8), forca: 7, batePos: new T.Vector3(), bate: 0 };
    this.fcam = new T.PerspectiveCamera(60, 1, .06, 24);
    const dt = new T.DepthTexture(1024, 1024, T.UnsignedIntType); dt.compareFunction = T.LessCompare; dt.minFilter = dt.magFilter = T.LinearFilter;
    this.frt = new T.WebGLRenderTarget(1024, 1024, { depthTexture: dt, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    this.matS = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VS, fragmentShader: FS, colorWrite: false, side: T.DoubleSide });
    this.comum = { olho: { value: new T.Vector3() }, tempo: { value: 0 }, expo: { value: 1.5 }, grao: { value: .05 }, cru: { value: 0 }, sat: { value: .92 }, tela: { value: new T.Vector2(1, 1) }, tom: { value: new T.Vector3(1, 1, 1) }, lP: { value: [new T.Vector4(), new T.Vector4()] }, lC: { value: [new T.Vector3(), new T.Vector3()] }, fM: { value: new T.Matrix4() }, fP: { value: new T.Vector3() }, fD: { value: new T.Vector3() }, fC: { value: new T.Vector3() }, bP: { value: new T.Vector3() }, bC: { value: new T.Vector3() }, fA: { value: new T.Vector2(.8, 0) }, fS: { value: dt } };
    this.rrt = new T.WebGLRenderTarget(1024, 768, { depthBuffer: true, samples: 4 }); this.rcam = new T.PerspectiveCamera(); this.rM = { value: new T.Matrix4() }; this.espelhoLigado = false;
    this.v = new T.Vector3(); this.fr = new T.Frustum(); this.m4 = new T.Matrix4();
  }
  async carrega(base, prog) {
    const img = async u => { const b = await (await fetch(base + u)).blob(); prog(); try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; } };
    const [mj, a, n, l0, l1, l2] = await Promise.all([fetch(base + 'mundo.json').then(r => r.json()).then(j => (prog(), j)), img('albedo.jpg'), img('normal.jpg'), img('luz0.webp'), img('luz1.webp'), img('luz2.webp')]);
    this.meta = mj.meta; const s = atob(mj.dados), B = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) B[i] = s.charCodeAt(i); this.buf = B.buffer;
    const an = Math.min(4, this.r.capabilities.getMaxAnisotropy());
    const vetor = im => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d', { willReadFrequently: true }), D = new Uint8Array(512 * 512 * 4 * 16); for (let i = 0; i < 16; i++) { x.drawImage(im, i % 4 * 512, (i >> 2) * 512, 512, 512, 0, 0, 512, 512); D.set(x.getImageData(0, 0, 512, 512).data, i * 512 * 512 * 4); } const t = new T.DataArrayTexture(D, 512, 512, 16); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; return t; };
    const lm = im => { const t = new T.Texture(im); t.flipY = false; t.minFilter = T.LinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
    Object.assign(this.comum, { tA: { value: vetor(a) }, tN: { value: vetor(n) }, l0: { value: lm(l0) }, l1: { value: lm(l1) }, l2: { value: lm(l2) } });
    this.meta.salas.forEach((q, r) => { if (!q) return; const g = this.geom(q); const m = this.mat({ ESTATICO: 1 }, { G: { value: this.G[r] } }); const o = new T.Mesh(g, m); o.matrixAutoUpdate = false; o.userData.sala = r; this.cena.add(o); this.salas[r] = o; });
    for (const k in this.meta.obj) this.geo[k] = this.geom(this.meta.obj[k]);
    const S = this.meta.sondas; this.sp = new Float32Array(this.buf, S.p, S.n * 4); this.sv = new Uint8Array(this.buf, S.v, S.n * 54); this.sn = S.n;
    this.salas[EXT].visible = false;
  }
  geom(q) {
    const g = new T.BufferGeometry(), B = this.buf, nl = new Int8Array(B, q.nl, q.n * 4), N = new Int8Array(q.n * 4), L = new Uint8Array(q.n * 4); for (let i = 0; i < q.n; i++) { N[i * 4] = nl[i * 4]; N[i * 4 + 1] = nl[i * 4 + 1]; N[i * 4 + 2] = nl[i * 4 + 2]; L[i * 4] = nl[i * 4 + 3]; }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(B, q.p, q.n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('cam', new T.BufferAttribute(L, 4, false)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(B, q.u, q.n * 2), 2)); g.setAttribute('cor', new T.BufferAttribute(new Uint8Array(B, q.c, q.n * 4), 4, true));
    g.setAttribute('lm', q.l !== undefined ? new T.BufferAttribute(new Uint16Array(B, q.l, q.n * 2), 2, true) : new T.BufferAttribute(new Uint8Array(q.n * 4), 4, true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(B, q.f, q.t * 3), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  mat(def, uni) { return new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG, defines: def, uniforms: { ...this.comum, emi: { value: new T.Vector3() }, troca: { value: Array.from({ length: 16 }, (_, i) => i) }, ...uni } }); }
  /** cria objeto móvel, iluminado pelas sondas */
  obj(g, x = 0, y = 0, z = 0, ry = 0, op = {}) {
    const u = { cubo: { value: Array.from({ length: 6 }, () => new T.Vector3()) } }, d = {}; if (op.tex) { d.DECAL = 1; u.tD = { value: op.tex }; u.brilho = { value: op.brilho || 0 }; u.asp = { value: op.asp || .6 }; } if (op.def) Object.assign(d, op.def); if (op.uni) Object.assign(u, op.uni);
    const o = new T.Mesh(typeof g === 'string' ? this.geo[g] : g, this.mat(d, u)); o.position.set(x, y, z); o.rotation.y = ry; if (op.lado) o.material.side = T.DoubleSide; const e = { o, sondas: null, lx: 1e9, ly: 0, lz: 0, la: 0, raio: op.raio || .3, sombra: op.sombra !== false && !op.tex, centro: op.centro || null, fixa: op.fixa }; o.userData.e = e; if (op.pai) op.pai.add(o); else this.cena.add(o); this.objs.push(e); return o;
  }
  tira(o) { const i = this.objs.indexOf(o.userData.e); if (i >= 0) this.objs.splice(i, 1); o.removeFromParent(); }
  quad(w, h) { const g = new T.PlaneGeometry(w, h); const n = g.attributes.position.count; g.setAttribute('cor', new T.BufferAttribute(new Uint8Array(n * 4).fill(127), 4, true)); g.setAttribute('cam', new T.BufferAttribute(new Uint8Array(n * 4), 4)); g.setAttribute('lm', new T.BufferAttribute(new Uint8Array(n * 4), 4, true)); return g; }
  tex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; }
  ab(n) { const p = this.portas[n]; return p ? Math.min(1, Math.abs(p.a) / .9) : 1; }
  pesos() {
    const L = this.luz, ob = this.ab('banheiro'), of = this.ab('filho'), op = this.ab('pais'); const f = this.forca, G = this.G, C = this.cor;
    const base = [L.sala, L.abajur, L.tv, L.coz, L.corr, L.ban, L.pai, L.janela, 0], sq = v => v * v * (3 - 2 * v), b2 = sq(ob), f2 = sq(of), p2 = sq(op);
    for (let r = 0; r < 10; r++) {
      const k = r === BAN ? b2 : r === FIL ? f2 : r === PAI ? p2 : r >= HALL && r !== FIM ? 0 : 1;
      for (let g = 0; g < 9; g++) { let w = base[g] * k; if (g === 5) w = base[5] * (r === BAN ? 1 : b2 * k); if (g === 6) w = base[6] * (r === PAI ? 1 : p2 * k); if (g === 7) w = base[7]; if (g === 3 && r === AREA) w = L.area; if (g === 8) w = r === FIL ? L.fil : r === COR || r === FIM ? L.fil * f2 : r === HALL ? L.hall : r === EXT ? L.ext : 0; if (r === EXT && g === 4) w = 0; G[r][g].copy(C[g]).multiplyScalar(w * f[g]); }
    }
  }
  /** mistura as sondas mais próximas (guarda a mistura enquanto o objeto não se move) */
  sondar(e) {
    const o = e.o, w = o.matrixWorld.elements; let x = w[12], y = w[13], z = w[14]; if (e.centro) { this.v.set(...e.centro).applyMatrix4(o.matrixWorld); x = this.v.x; y = this.v.y; z = this.v.z; }
    if (!e.sondas || Math.abs(x - e.lx) + Math.abs(y - e.ly) + Math.abs(z - e.lz) > .03 || Math.abs(o.rotation.y - e.la) > .05) {
      e.lx = x; e.ly = y; e.lz = z; e.la = o.rotation.y; e.sondas = e.sondas || new Float32Array(54); e.sr = e.sr || new Int8Array(6); e.sondas.fill(0); const s = e.sondas, P = this.sp, V = this.sv;
      for (let f = 0; f < 6; f++) {
        const ax = f >> 1, sg = f & 1 ? -1 : 1, px = x + (ax === 0 ? sg * e.raio : 0), py = y + (ax === 1 ? sg * e.raio : 0), pz = z + (ax === 2 ? sg * e.raio : 0); const r = e.fixa ?? salaDe(px, pz); e.sr[f] = r; let tw = 0;
        for (let i = 0; i < this.sn; i++) { if (P[i * 4 + 3] !== r) continue; const dx = P[i * 4] - px, dy = P[i * 4 + 1] - py, dz = P[i * 4 + 2] - pz, d = dx * dx + dy * dy + dz * dz + .03; if (d > 4) continue; const q = 1 / (d * d); tw += q; for (let g = 0; g < 9; g++) { const v = V[i * 54 + f * 9 + g] / 127; s[f * 9 + g] += v * v * q; } }
        if (tw) for (let g = 0; g < 9; g++) s[f * 9 + g] /= tw;
      }
    }
    const c = o.material.uniforms.cubo.value; for (let f = 0; f < 6; f++) { const v = c[f].set(0, 0, 0), G = this.G[e.sr[f]]; for (let g = 0; g < 9; g++) v.addScaledVector(G[g], e.sondas[f * 9 + g]); }
  }
  tamanho(w, h) { this.w = w; this.h = h; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  /** salas alcançáveis pela vista (portas fechadas cortam) */
  alcance(r) {
    const v = new Set([r]), add = a => v.add(a), ob = this.ab('banheiro') > .01, of = this.ab('filho') > .01, op = this.ab('pais') > .01, fr = this.ab('frente') > .01;
    const pub = r <= COR || r === EXT || (r === BAN && ob) || (r === FIL && of) || (r === PAI && op) || (r === HALL && fr);
    if (pub) { add(SALA); add(COR); add(FIM); if (r <= AREA) { add(COZ); add(AREA); } else if (r === COR || r === EXT) add(COZ); if (ob) add(BAN); if (of) add(FIL); if (op) add(PAI); if (fr) add(HALL); if (this.extAtiva) add(EXT); } return v;
  }
  desenha(t, forcada) {
    const C = this.comum, cam = this.cam; cam.updateMatrixWorld(); C.olho.value.setFromMatrixPosition(cam.matrixWorld); C.tempo.value = t; this.r.getDrawingBufferSize(C.tela.value); this.pesos();
    const r = forcada ?? salaDe(cam.position.x, cam.position.z), al = this.alcance(r); this.visiveis = al;
    for (let i = 0; i < 10; i++) if (this.salas[i]) this.salas[i].visible = al.has(i) && !(i === FIM && this.extAtiva) && !(i === FIM && this.fimSumiu);
    // brilhos especulares das lâmpadas da sala atual
    const f = this.meta.luz, L = this.luz, src = { [SALA]: [[f.sala, L.sala, 0], [[.4, .42], L.abajur, 1, 1.7]], [COZ]: [[f.coz, L.coz, 3], [f.sala, L.sala, 0]], [AREA]: [[f.area, L.area, 3], [f.coz, L.coz, 3]], [COR]: [[f.corr, L.corr, 4], [f.corr2, L.corr, 4]], [BAN]: [[f.ban, L.ban, 5], [f.corr, 0, 4]], [FIL]: [[f.fil, L.fil, 8], [f.fil, 0, 8]], [PAI]: [[[12.94, .26], L.pai, 6, .9], [f.pai, 0, 6]], [HALL]: [[f.hall, L.hall, 8], [f.hall, 0, 8]], [EXT]: [[[cam.position.x > 14.75 ? cam.position.x > 17.25 ? 18.5 : 16 : 13.5, 3.67], L.ext, 8, 2.1], [f.hall, 0, 8]] }[r] || [];
    src.forEach((s, i) => { C.lP.value[i].set(s[0][0], s[3] || 2.45, s[0][1], 1); C.lC.value[i].copy(this.cor[s[2]]).multiplyScalar(s[1] * 2.4); });
    this.cena.updateMatrixWorld(); this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.m4);
    for (const e of this.objs) if (e.o.visible) this.sondar(e);
    const la = this.lan; C.fA.value.set(Math.cos(la.ang), la.on);
    if (la.on > .003 || !this.sombraIni) { this.sombraIni = true;
      const fc = this.fcam; fc.fov = la.ang * 2 * 57.3 + 3; fc.position.copy(la.p); fc.up.set(0, 1, 0); fc.lookAt(this.v.copy(la.p).add(la.d)); fc.updateProjectionMatrix(); fc.updateMatrixWorld(); C.fM.value.multiplyMatrices(fc.projectionMatrix, fc.matrixWorldInverse); C.fP.value.copy(la.p); C.fD.value.copy(la.d); C.fC.value.copy(la.c).multiplyScalar(la.forca * la.on); C.bP.value.copy(la.batePos); C.bC.value.copy(la.c).multiplyScalar(la.bate * la.on);
      const esc = []; for (const e of this.objs) if (e.o.visible && !e.sombra) { e.o.visible = false; esc.push(e.o); }
      const cor = this.naoSombra || []; for (const o of cor) if (o.visible) { o.visible = false; esc.push(o); } const mo = []; for (const o of this.soSombra || []) if (!o.visible) { o.visible = true; mo.push(o); }
      this.cena.overrideMaterial = this.matS; this.r.setRenderTarget(this.frt); this.r.clear(); this.r.render(this.cena, fc); this.r.setRenderTarget(null); this.cena.overrideMaterial = null; esc.forEach(o => o.visible = true); mo.forEach(o => o.visible = false);
    }
    if (this.espelhoLigado && (r === BAN || (al.has(BAN) && cam.position.x > 5.8 && cam.position.x < 8 && cam.position.z > 3))) this.reflexo();
    this.r.render(this.cena, cam);
  }
  reflexo() {   // espelho do banheiro: plano z = 6.574 voltado para o norte
    const zm = 6.574, c = this.cam, v = this.rcam, p = c.position; if (p.z > zm) return; v.position.set(p.x, p.y, 2 * zm - p.z); const d = c.getWorldDirection(this.v); v.up.set(0, 1, 0); v.lookAt(v.position.x + d.x, v.position.y + d.y, v.position.z - d.z); v.updateMatrixWorld(); v.projectionMatrix.copy(c.projectionMatrix); v.projectionMatrixInverse.copy(c.projectionMatrixInverse);
    this.rM.value.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse);
    // recorta o que está atrás do espelho
    const n = new T.Vector3(0, 0, -1).transformDirection(v.matrixWorldInverse), q = new T.Vector3(p.x, p.y, zm).applyMatrix4(v.matrixWorldInverse), pl = new T.Vector4(n.x, n.y, n.z, -q.dot(n)), P = v.projectionMatrix, e = P.elements, k = new T.Vector4((Math.sign(pl.x) + e[8]) / e[0], (Math.sign(pl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); pl.multiplyScalar(2 / pl.dot(k)); e[2] = pl.x; e[6] = pl.y; e[10] = pl.z + 1 - .002; e[14] = pl.w;
    const mo = (this.soEspelho || []); mo.forEach(o => o.visible = true); this.espelho.visible = false; const C = this.comum, ol = C.olho.value.clone(), te = C.tela.value.clone(), ex = C.expo.value, g = C.grao.value; C.olho.value.copy(v.position); C.tela.value.set(512, 576); C.grao.value = 0; C.cru.value = 1;
    this.r.setRenderTarget(this.rrt); this.r.clear(); this.r.render(this.cena, v); this.r.setRenderTarget(null); C.olho.value.copy(ol); C.tela.value.copy(te); C.expo.value = ex; C.grao.value = g; C.cru.value = 0; this.espelho.visible = true; mo.forEach(o => o.visible = false);
  }
}
