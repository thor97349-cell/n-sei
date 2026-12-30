"""Junta geometria + luz pré-calculada em arquivos para o navegador."""
import sys, pickle, json, base64, numpy as np, cv2, numba as nb
SRC, B, OUT = sys.argv[1:4]
C = pickle.load(open(SRC, 'rb')); s = C['S']; d = pickle.load(open(B + '/uv2.pkl', 'rb')); vm, F, uv = d['vm'], d['F'].astype(np.int64), d['uv']
P, N, U, L, T, R = s['P'][vm], s['N'][vm], s['U'][vm], s['L'][vm], s['T'][vm], s['R'][vm]
lm = [np.load(f'{B}/lm{g}.npy').astype(np.float32) for g in range(9)]; SZ = lm[0].shape[0]; lm = [a if a.shape[0] == SZ else cv2.resize(a, (SZ, SZ)) for a in lm]
@nb.njit
def raster(F, uv, P, N, S):
    pm = np.full((S, S, 3), 1e6, np.float32); nm = np.zeros((S, S, 3), np.float32)
    for f in F:
        a, b, c = uv[f[0]] * S - .5, uv[f[1]] * S - .5, uv[f[2]] * S - .5
        x0, x1 = int(np.floor(min(a[0], b[0], c[0]))), int(np.ceil(max(a[0], b[0], c[0]))); y0, y1 = int(np.floor(min(a[1], b[1], c[1]))), int(np.ceil(max(a[1], b[1], c[1])))
        D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(D) < 1e-9: continue
        for y in range(max(y0, 0), min(y1, S - 1) + 1):
            for x in range(max(x0, 0), min(x1, S - 1) + 1):
                u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / D; v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D
                if u > -.02 and v > -.02 and u + v < 1.02:
                    for k in range(3): pm[y, x, k] = P[f[0], k] * (1 - u - v) + P[f[1], k] * u + P[f[2], k] * v; nm[y, x, k] = N[f[0], k] * (1 - u - v) + N[f[1], k] * u + N[f[2], k] * v
    return pm, nm
@nb.njit(parallel=True)
def atrous(I, pm, nm, passo, sp, sl):
    S = I.shape[0]; O = I.copy()
    for y in nb.prange(S):
        for x in range(S):
            if pm[y, x, 0] > 1e5: continue
            w = 0.; ac = 0.; c = I[y, x]
            for j in range(-2, 3):
                for i in range(-2, 3):
                    yy, xx = y + j * passo, x + i * passo
                    if yy < 0 or xx < 0 or yy >= S or xx >= S or pm[yy, xx, 0] > 1e5: continue
                    dp = (pm[y, x, 0] - pm[yy, xx, 0]) ** 2 + (pm[y, x, 1] - pm[yy, xx, 1]) ** 2 + (pm[y, x, 2] - pm[yy, xx, 2]) ** 2
                    dn = nm[y, x, 0] * nm[yy, xx, 0] + nm[y, x, 1] * nm[yy, xx, 1] + nm[y, x, 2] * nm[yy, xx, 2]
                    if dn < .85: continue
                    v = I[yy, xx]; dl = (v - c) / (.5 * (v + c) + .004); q = np.exp(-dp / sp - dl * dl / sl); w += q; ac += q * v
            if w > 0: O[y, x] = ac / w
    return O
pm, nm = raster(F, uv, P, N, SZ); val = pm[..., 0] < 1e5; print('ocupação', val.mean())
tx = np.median(np.linalg.norm(np.diff(pm, axis=1), axis=2)[val[:, 1:] & val[:, :-1]]); print('texel', tx)
esc = []; k3 = np.ones((3, 3), np.float32)
for g in range(9):
    a = np.nan_to_num(lm[g])
    viz = cv2.blur(val.astype(np.float32), (5, 5)) > .97; med = cv2.medianBlur(a, 5); a = np.where(viz, np.minimum(a, med * 1.45 + 1e-4), a)   # tira pontos estourados
    for i, st in enumerate((1, 2, 3)): a = atrous(a, pm, nm, st, (tx * st * 3) ** 2, [1.2, .35, .12][i])
    a[~val] = 0; m = val.astype(np.float32)
    for _ in range(4):   # dilata as bordas para não vazar preto
        w = cv2.filter2D(m, -1, k3); b = cv2.filter2D(a, -1, k3) / np.maximum(w, 1e-6); novo = (m == 0) & (w > 0); a[novo] = b[novo]; m[novo] = 1
    e = float(np.percentile(a[val & (a > 1e-5)], 99.7)); esc.append(e); lm[g] = np.sqrt(np.clip(a / e, 0, 1))
for k in range(3):
    im = np.dstack([lm[k * 3 + c] for c in (2, 1, 0)]); cv2.imwrite(f'{OUT}/luz{k}.webp', np.clip(im[::1] * 255 + np.random.rand(*im.shape) * .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
pos = np.load(B + '/pos.npy'); pr = np.stack([np.load(f'{B}/pr{g}.npy') / esc[g] for g in range(9)], -1)   # sonda, face, grupo
class Bin:
    def __init__(s): s.b = bytearray()
    def put(s, a): 
        while len(s.b) % 4: s.b.append(0)
        o = len(s.b); s.b += a.tobytes(); return o
bn = Bin()
def pack(P, N, U, L, T, F, uv2=None):
    nn = np.clip(np.round(N * 127), -127, 127).astype(np.int8); q = dict(n=len(P), t=len(F))
    q['p'] = bn.put(P.astype(np.float32)); q['nl'] = bn.put(np.c_[nn, L.astype(np.int8)]); q['u'] = bn.put(U.astype(np.float32)); q['c'] = bn.put(np.c_[np.clip(T * 127, 0, 255), np.zeros(len(T))].astype(np.uint8))
    if uv2 is not None: q['l'] = bn.put(np.clip(uv2 * 65535, 0, 65535).astype(np.uint16))
    q['f'] = bn.put(F.astype(np.uint16)); return q
meta = dict(salas=[], obj={}, col=C['col'], portas=C['portas'], luz=C['luz'], grupos=9)
for r in range(10):
    f = F[R[F[:, 0]] == r]; ids, inv = np.unique(f, return_inverse=True); meta['salas'].append(pack(P[ids], N[ids], U[ids], L[ids], T[ids], inv.reshape(-1, 3), uv[ids]) if len(ids) else None); print(r, len(ids), len(f))
for k, o in C['D'].items(): meta['obj'][k] = pack(o['P'], o['N'], o['U'], o['L'], o['T'], o['F'])
meta['sondas'] = dict(n=len(pos), p=bn.put(pos.astype(np.float32)), v=bn.put(np.clip(np.sqrt(np.clip(pr, 0, 4)) * 127, 0, 255).astype(np.uint8)))
open(OUT + '/mundo.json', 'w').write(json.dumps(dict(meta=meta, dados=base64.b64encode(bytes(bn.b)).decode()), separators=(',', ':'))); print('bytes', len(bn.b), 'escalas', esc)
