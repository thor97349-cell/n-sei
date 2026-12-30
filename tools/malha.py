"""Construtor de malhas: caixas chanfradas, tornos, cortinas e formas orgânicas (SDF)."""
import numpy as np
TILE = [1.6, .52, 1.0, 1.3, .8, 1.0, 1.0, .5, 2.0, 1.0, 1.0, 1.0, 1.1, 1.2, 2.0, .6]


def boxuv(p, n, layer):
    a = np.abs(n); k = np.argmax(a + [1e-4, 2e-4, 0], 1); u = np.empty((len(p), 2))
    m = k == 0; u[m] = np.c_[p[m, 2] * -np.sign(n[m, 0]), p[m, 1]]
    m = k == 1; u[m] = p[m][:, [0, 2]]
    m = k == 2; u[m] = np.c_[p[m, 0] * np.sign(n[m, 2]), p[m, 1]]
    return u / TILE[layer]


class M:
    def __init__(s): s.P, s.N, s.U, s.L, s.T, s.R, s.F, s.n = [], [], [], [], [], [], [], 0

    def add(s, p, n, f, room, layer, tint=(1, 1, 1), uv=None, rotuv=False, mat=None):
        p = np.asarray(p, float); n = np.asarray(n, float)
        uv = boxuv(p, n, layer) if uv is None else np.asarray(uv, float)
        if rotuv: uv = uv[:, ::-1]
        if mat is not None:
            p = p @ mat[:3, :3].T + mat[:3, 3]; n = n @ mat[:3, :3].T
        s.P.append(p); s.N.append(n); s.U.append(uv); s.L.append(np.full(len(p), layer)); s.T.append(np.tile(tint, (len(p), 1)))
        s.R.append(np.full(len(p), room)); s.F.append(np.asarray(f) + s.n); s.n += len(p)

    def quad(s, room, o, u, v, layer, tint=(1, 1, 1), sub=1):
        """retângulo: origem o, lados u e v; normal = u x v"""
        o, u, v = map(lambda a: np.asarray(a, float), (o, u, v)); n = np.cross(u, v); n /= np.linalg.norm(n)
        p = [o, o + u, o + u + v, o + v]
        s.add(p, [n] * 4, [[0, 1, 2], [0, 2, 3]], room, layer, tint)

    def box(s, room, a, b, layer, tint=(1, 1, 1), bev=.006, rotuv=False, mat=None, skip=()):
        a, b = np.minimum(a, b).astype(float), np.maximum(a, b).astype(float); bev = min(bev, .45 * (b - a).min())
        P, N, idx = [], [], {}
        for ax in range(3):
            for sg in (0, 1):
                u, v = (ax + 1) % 3, (ax + 2) % 3
                for cu in (0, 1):
                    for cv in (0, 1):
                        q = np.zeros(3); q[ax] = b[ax] if sg else a[ax]
                        q[u] = b[u] - bev if cu else a[u] + bev; q[v] = b[v] - bev if cv else a[v] + bev
                        n = np.zeros(3); n[ax] = 1 if sg else -1
                        c = [0, 0, 0]; c[ax] = sg; c[u] = cu; c[v] = cv
                        idx[(ax, *c)] = len(P); P.append(q); N.append(n)
        P = np.array(P); N = np.array(N); F = []
        def tri(i, j, k):
            g = np.cross(P[j] - P[i], P[k] - P[i])
            if g @ (N[i] + N[j] + N[k]) < 0: j, k = k, j
            F.append([i, j, k])
        for ax in range(3):
            u, v = (ax + 1) % 3, (ax + 2) % 3
            for sg in (0, 1):
                if (ax, sg) in skip: continue
                g = lambda cu, cv: idx[(ax, *[{ax: sg, u: cu, v: cv}[i] for i in range(3)])]
                tri(g(0, 0), g(1, 0), g(1, 1)); tri(g(0, 0), g(1, 1), g(0, 1))
        if bev > 0.0005:
            for ax in range(3):       # arestas paralelas a ax
                u, v = (ax + 1) % 3, (ax + 2) % 3
                for cu in (0, 1):
                    for cv in (0, 1):
                        h = lambda face, t: idx[(face, *[{ax: t, u: cu, v: cv}[i] for i in range(3)])]
                        A, B, C, D = h(u, 0), h(u, 1), h(v, 1), h(v, 0); tri(A, B, C); tri(A, C, D)
            for c in np.ndindex(2, 2, 2): tri(idx[(0, *c)], idx[(1, *c)], idx[(2, *c)])
        s.add(P, N, F, room, layer, tint, rotuv=rotuv, mat=mat)

    def lathe(s, room, pos, prof, layer, tint=(1, 1, 1), seg=20, mat=None, sx=1, sz=1):
        """prof: lista (raio, altura) de baixo para cima, por fora"""
        pr = np.array(prof, float); d = np.gradient(pr, axis=0); nn = np.c_[d[:, 1], -d[:, 0]]; nn /= np.linalg.norm(nn, axis=1)[:, None] + 1e-9
        P, N, U, F = [], [], [], []; k = len(pr); al = np.cumsum(np.r_[0, np.linalg.norm(np.diff(pr, axis=0), axis=1)])
        for i in range(seg + 1):
            t = i / seg * 2 * np.pi; c, q = np.cos(t), np.sin(t)
            for j in range(k):
                P.append([pr[j, 0] * c * sx, pr[j, 1], pr[j, 0] * q * sz]); N.append([nn[j, 0] * c, nn[j, 1], nn[j, 0] * q]); U.append([t * max(pr[:, 0]) / TILE[layer], al[j] / TILE[layer]])
                if i < seg and j < k - 1: a = i * k + j; F += [[a, a + 1, a + k], [a + 1, a + k + 1, a + k]]
        P = np.array(P) + np.array(pos)
        s.add(P, N, F, room, layer, tint, uv=U, mat=mat)

    def tube(s, room, a, b, r, layer, tint=(1, 1, 1), seg=10, r2=None):
        a, b = np.array(a, float), np.array(b, float); d = b - a; l = np.linalg.norm(d); d /= l
        q = np.array([1., 0, 0]) if abs(d[0]) < .8 else np.array([0, 0, 1.]); x = np.cross(d, q); x /= np.linalg.norm(x); z = np.cross(x, d)
        m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x, d, z, a; r2 = r if r2 is None else r2
        s.lathe(room, (0, 0, 0), [(0, 0), (r * .92, 0), (r, r * .1), (r2, l - r2 * .1), (r2 * .92, l), (0, l)], layer, tint, seg, mat=m)

    def curtain(s, room, a, b, y0, y1, amp, folds, layer, tint, seed=0, nrm=None):
        a, b = np.array(a, float), np.array(b, float); d = b - a; w = np.linalg.norm(d); d /= w; n = np.array([-d[1], d[0]])
        r = np.random.default_rng(seed); nu, nv = folds * 6 + 1, 7; ph = r.uniform(0, 6.28, 4)
        f = lambda t, v: amp * (np.sin(t * folds * 6.283 + .7 * np.sin(t * 9 + ph[0])) * (.55 + .45 * v) + .5 * np.sin(t * folds * 3.1 + ph[1] + v) * v)
        T, V = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); O = f(T, V); y = y1 + (y0 - y1) * V
        P = np.dstack([a[0] + d[0] * w * T + n[0] * O, y, a[1] + d[1] * w * T + n[1] * O])
        du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1); N = np.cross(dv, du); N /= np.linalg.norm(N, axis=2)[..., None]
        U = np.dstack([T * w * 1.4 / TILE[layer], y / TILE[layer]]); F = []
        for i in range(nu - 1):
            for j in range(nv - 1): q = i * nv + j; F += [[q, q + 1, q + nv], [q + 1, q + nv + 1, q + nv]]
        P, N, U, F = P.reshape(-1, 3), N.reshape(-1, 3), U.reshape(-1, 2), np.array(F)
        s.add(P, N, F, room, layer, tint, uv=U); s.add(P - N * .004, -N, F[:, ::-1], room, layer, tint, uv=U)

    def sdf(s, room, f, lo, hi, res, tris, layer, tint=(1, 1, 1), mat=None):
        from skimage.measure import marching_cubes; import fast_simplification as fs
        lo, hi = np.array(lo, float), np.array(hi, float); sh = np.ceil((hi - lo) / res).astype(int) + 1
        G = np.stack(np.meshgrid(*[lo[i] + np.arange(sh[i]) * res for i in range(3)], indexing='ij'), -1).reshape(-1, 3).astype(np.float32)
        V = f(G).reshape(sh); v, F, _, _ = marching_cubes(V, 0, spacing=(res,) * 3); v += lo
        if len(F) > tris: v, F = fs.simplify(v.astype(np.float32), F.astype(np.int32), target_reduction=1 - tris / len(F))
        v = v.astype(float); e = res * .7; n = np.stack([f((v + d).astype(np.float32)) - f((v - d).astype(np.float32)) for d in np.eye(3) * e], -1)
        n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9
        g = np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]]); fl = (g * n[F].sum(1)).sum(1) < 0; F = F.copy(); F[fl] = F[fl][:, ::-1]
        a = np.linalg.norm(np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]]), axis=1); F = F[a > 1e-9]
        s.add(v, n, F, room, layer, tint, mat=mat)

    def done(s):
        return dict(P=np.concatenate(s.P), N=np.concatenate(s.N), U=np.concatenate(s.U), L=np.concatenate(s.L), T=np.concatenate(s.T), R=np.concatenate(s.R), F=np.concatenate(s.F))


# ---- primitivas SDF ----
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def rbox(p, c, h, r): q = np.abs(p - np.array(c, np.float32)) - (np.array(h, np.float32) - r); return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def cap(p, a, b, r, r2=None):
    a, b = np.array(a, np.float32), np.array(b, np.float32); r2 = r if r2 is None else r2; ba = b - a; h = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(p - a - h[:, None] * ba, axis=1) - (r + (r2 - r) * h)
def ell(p, c, r): r = np.array(r, np.float32); q = (p - np.array(c, np.float32)) / r; k = np.linalg.norm(q, axis=1); return (k - 1) * r.min() * .9
def wob(p, f, a, s=0): return a * (np.sin(p[:, 0] * f + s) * np.sin(p[:, 1] * f * 1.3 + 1.7 * s) * np.sin(p[:, 2] * f * .9 + 2.3 + s) + .5 * np.sin(p[:, 0] * f * 2.3 + p[:, 2] * f * 1.9 + s) * np.sin(p[:, 1] * f * 2.1))
def almofada(p, c, h, r, puff=.02, s=0):
    q = p - np.array(c, np.float32); h = np.array(h); ax = int(np.argmin(h)); o = [i for i in range(3) if i != ax]
    inch = puff * (1 - np.clip(np.abs(q[:, o[0]] / h[o[0]]), 0, 1) ** 3) * (1 - np.clip(np.abs(q[:, o[1]] / h[o[1]]), 0, 1) ** 3)
    return rbox(p, c, h, r) - inch + wob(p, 14, .004, s)
def T(x=0, y=0, z=0, ry=0, rx=0, rz=0):
    c, s = np.cos(ry), np.sin(ry); m = np.eye(4); R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    c, s = np.cos(rx), np.sin(rx); R = R @ np.array([[1, 0, 0], [0, c, -s], [0, s, c]]); c, s = np.cos(rz), np.sin(rz); R = R @ np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
    m[:3, :3] = R; m[:3, 3] = (x, y, z); return m
