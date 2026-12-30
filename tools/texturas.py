"""Gera as texturas do jogo (todas procedurais e contínuas) em duas folhas 4x4 de 512 px.
albedo.jpg = cor; normal.jpg = RG normal, B aspereza."""
import numpy as np, cv2, sys
from numpy.fft import fft2, ifft2, fftfreq
N = 512
rng = np.random.default_rng(7)
Y, X = np.mgrid[0:N, 0:N] / N


def ruido(beta=2.0, lo=1, hi=256, ax=1.0, ay=1.0):
    """ruído periódico com espectro 1/f^beta, normalizado em [0,1]"""
    fx = fftfreq(N)[None, :] * N * ax
    fy = fftfreq(N)[:, None] * N * ay
    f = np.sqrt(fx ** 2 + fy ** 2)
    amp = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, 1) ** (beta / 2), 0)
    n = np.real(ifft2(fft2(rng.standard_normal((N, N))) * amp))
    n = (n - n.mean()) / (n.std() + 1e-9)
    return np.clip(n * 0.22 + 0.5, 0, 1)


def normal(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    l = np.sqrt(dx * dx + dy * dy + 1)
    return -dx / l * .5 + .5, dy / l * .5 + .5


def cor(*c): return np.array(c, float)[None, None, :] / 255.
def mix(a, b, t): return a * (1 - t[..., None]) + b * t[..., None]
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


L = []
def add(alb, h, k, rough):
    nx, ny = normal(h, k)
    L.append((np.clip(alb, 0, 1), np.dstack([nx, ny, np.clip(rough, 0, 1) * np.ones((N, N))])))


# 0 parede pintada
r = ruido(1.2, 8, 200); g = ruido(2.6, 1, 12)
add(cor(232, 228, 220) * (0.93 + .09 * g + .03 * r)[..., None], ruido(1.3, 14, 180), .38, .75 + .1 * r)
# 1 papel de parede antigo
def papel():   # damasco: ogivas com folhagem, tudo por simetria
    o = np.zeros((N, N))
    for cx, cy in [(0, 0), (.5, .5), (1, 0), (0, 1), (1, 1)]:
        u, v = np.abs(X - cx), (Y - cy)
        rr = np.sqrt((u * 1.5) ** 2 + v ** 2); an = np.arctan2(v, u * 1.5)
        bulbo = sm(.012, 0, rr - (.075 + .03 * np.cos(4 * an) + .016 * np.cos(8 * an + .4)))
        nerv = sm(.006, 0, np.abs(u - .012 - .5 * np.maximum(v, 0) ** 2) - .004) * (np.abs(v) < .2)
        folha = np.zeros((N, N))
        for y0, sg in ((-.14, 1), (.13, -1), (-.05, 1)):
            for k in (1, .62):
                q = u - .10 * k; w = v - y0 * k * 1.25 - sg * .55 * q; folha = np.maximum(folha, sm(.01, 0, np.sqrt((q / .062) ** 2 + (w / .02) ** 2) * .03 - .026 * k))
        o = np.maximum(o, np.maximum(bulbo * .8, folha) * (1 - .7 * nerv))
    og = np.abs(np.cos(2 * np.pi * X) + np.cos(2 * np.pi * Y) * 1.0); o = np.maximum(o, sm(.05, 0, og - .045) * .7)
    return np.clip(o, 0, 1)
p = papel(); mancha = ruido(2.8, 1, 10); f = ruido(1, 20, 250)
a = mix(cor(178, 162, 122), cor(146, 122, 82), p) * (.82 + .28 * mancha + .07 * f)[..., None]
a = mix(a, cor(110, 88, 56), sm(.66, .95, mancha) * .4)
add(a, p * .4 + f * .1, .6, .85 - .2 * p)
# 2 taco (parquet em blocos)
def taco():
    n = 4; bl = N // n; alb = np.zeros((N, N, 3)); h = np.zeros((N, N)); ro = np.zeros((N, N))
    veio = ruido(1.6, 2, 256, ax=1.0, ay=.12); veio2 = ruido(1.2, 10, 256, ax=1, ay=.05)
    for i in range(n):
        for j in range(n):
            t = bl // 4
            for k in range(4):
                b = rng.uniform(.72, 1.1); hue = rng.uniform(-6, 9)
                oy, ox = rng.integers(0, N, 2)
                v = np.roll(np.roll(veio, oy, 0), ox, 1)[:t, :bl]; v2 = np.roll(np.roll(veio2, ox, 0), oy, 1)[:t, :bl]
                c = np.array([142 + hue, 88 + hue * .4, 48.]) / 255 * b
                pc = c[None, None] * (.72 + .42 * v + .2 * (v2 - .5))[..., None]
                e = np.minimum(np.minimum(np.arange(t), np.arange(t)[::-1])[:, None], np.minimum(np.arange(bl), np.arange(bl)[::-1])[None])
                gap = np.clip(e / 2.2, 0, 1)
                pc = pc * (.25 + .75 * gap)[..., None]
                hh = gap + .08 * v2 + rng.uniform(-.04, .04); rr = .32 + .2 * v + (1 - gap) * .5
                if (i + j) % 2: pc, hh, rr = pc.transpose(1, 0, 2), hh.T, rr.T; s = np.s_[i * bl:(i + 1) * bl, j * bl + k * t:j * bl + (k + 1) * t]
                else: s = np.s_[i * bl + k * t:i * bl + (k + 1) * t, j * bl:(j + 1) * bl]
                alb[s] = pc; h[s] = hh; ro[s] = rr
    gas = ruido(2.4, 1, 20)
    return alb * (.85 + .3 * gas)[..., None], h, ro + (gas - .5) * .35
al, h, ro = taco(); add(al, h, 1.2, ro)
# 3 piso cerâmico
def ladrilho(n, junta, c0, cj, var, seed=0):
    u, v = (X * n) % 1, (Y * n) % 1
    e = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)) / n * N
    j = sm(junta, junta + 2.2, e)
    ii = (np.floor(X * n) + n * np.floor(Y * n)).astype(int)
    b = rng.uniform(1 - var, 1 + var, n * n)[ii]
    tx, ty = rng.uniform(-.05, .05, n * n)[ii], rng.uniform(-.05, .05, n * n)[ii]
    return j, b, u * tx + v * ty
j, b, inc = ladrilho(4, 1.2, 0, 0, .05); g = ruido(2.2, 2, 80); suj = ruido(2.6, 1, 16)
a = mix(cor(118, 110, 98), cor(205, 196, 178) * b[..., None] * (.86 + .2 * g + .08 * suj)[..., None], j)
add(a, j + inc * 3, 1.1, .85 - j * .6 + .2 * (suj - .5))
# 4 azulejo branco
j, b, inc = ladrilho(4, .9, 0, 0, .025); g = ruido(2.6, 1, 12)
add(mix(cor(150, 146, 136), cor(226, 228, 222) * b[..., None] * (.93 + .1 * g)[..., None], j), j + inc * 4, 1.0, .8 - j * .65)
# 5 madeira de porta (veio vertical)
v = ruido(1.7, 1, 256, ax=.06, ay=1); v2 = ruido(1, 20, 256, ax=.03, ay=1); g = ruido(2.6, 1, 6)
add(cor(176, 132, 88) * (.62 + .5 * v + .2 * (v2 - .5) + .15 * g)[..., None], v2, .13, .45 + .2 * v)
# 6 madeira escura
v = ruido(1.7, 1, 256, ax=1, ay=.07); v2 = ruido(1, 20, 256, ax=1, ay=.03)
add(cor(104, 66, 42) * (.55 + .6 * v + .25 * (v2 - .5))[..., None], v2, .15, .4 + .25 * v)
# 7 tecido trama
t = .5 + .25 * np.sin(X * 2 * np.pi * 64) * np.sign(np.sin(Y * 2 * np.pi * 32)) + .25 * np.sin(Y * 2 * np.pi * 64); g = ruido(2, 2, 60); f = ruido(.6, 40, 256)
add(cor(205, 205, 205) * (.68 + .2 * t + .2 * g + .1 * f)[..., None], t * .6 + f * .5, 1.6, .95)
# 8 teto
g = ruido(2.6, 1, 10); add(cor(236, 234, 228) * (.92 + .12 * g)[..., None], ruido(1.5, 10, 140), .45, .9)
# 9 metal/esmaltado
r = ruido(1, 4, 256, ax=.02, ay=1); g = ruido(2.6, 1, 14)
add(cor(222, 222, 220) * (.93 + .06 * r + .06 * g)[..., None], ruido(1.2, 6, 60), .25, .22 + .15 * g)
# 10 liso
g = ruido(2.4, 1, 30); add(cor(230, 230, 230) * (.94 + .08 * g)[..., None], g, .3, .35 + .2 * g)
# 11 tapete
u, v = (X * 4) % 1, (Y * 4) % 1; d = np.abs(u - .5) + np.abs(v - .5); f = ruido(.6, 30, 256); g = ruido(2.4, 1, 14)
m = sm(.03, 0, np.abs(d - .38) - .04); m2 = sm(.03, 0, d - .14)
a = mix(mix(cor(112, 38, 34), cor(196, 168, 120), m), cor(38, 52, 72), m2) * (.7 + .3 * f + .15 * g)[..., None]
add(a, f, 3., .97)
# 12 lençol amassado
g = ruido(3.0, 1, 26); g2 = np.abs(ruido(2.4, 2, 30) - .5) * 2; f = ruido(.6, 60, 256)
add(cor(222, 222, 226) * (.82 + .16 * g + .08 * f)[..., None], g * 3 + g2 * 1.4 + f * .04, 1.0, .93)
# 13 granilite do hall
base = cor(178, 172, 160) * np.ones((N, N, 1)); hh = np.zeros((N, N))
for _ in range(2600):
    cx, cy = rng.integers(0, N, 2); s = rng.uniform(1.2, 5); c = np.array([[60, 56, 52], [225, 220, 210], [130, 96, 74], [110, 110, 108]][rng.integers(4)]) / 255
    pts = (np.array([[np.cos(t), np.sin(t)] for t in np.sort(rng.uniform(0, 6.28, 6))]) * s + [cx, cy]).astype(int)
    for ox in (-N, 0, N):
        for oy in (-N, 0, N):
            if -9 < cx + ox < N + 9 and -9 < cy + oy < N + 9: cv2.fillPoly(base, [pts + [ox, oy]], c.tolist())
add(cv2.GaussianBlur(base, (3, 3), 0) * (.86 + .2 * ruido(2.6, 1, 10))[..., None], hh, 1, .3 + .3 * ruido(2.4, 1, 20))
# 14 parede úmida, descascando
m = ruido(2.6, 1, 60); m2 = ruido(3, 1, 8); esc = sm(.5, .72, m2 * .7 + m * .3); desc = sm(.62, .64, m)
a = cor(214, 204, 184) * (.8 + .25 * m2)[..., None]; a = mix(a, cor(88, 82, 62), esc * .8); a = mix(a, cor(120, 104, 88) * (.7 + .5 * f)[..., None], desc)
add(a, 1 - desc * .8 + .1 * f, 1.6, .85)
# 15 couro/plástico escuro
g = ruido(1.2, 20, 160); add(cor(200, 200, 200) * (.8 + .25 * ruido(2.4, 1, 20))[..., None], g, 1.6, .5 + .2 * g)

A = np.zeros((2048, 2048, 3)); B = np.zeros((2048, 2048, 3))
for i, (a, n) in enumerate(L):
    y, x = i // 4 * N, i % 4 * N
    A[y:y + N, x:x + N] = a; B[y:y + N, x:x + N] = n
out = sys.argv[1]
cv2.imwrite(out + '/albedo.jpg', (A[..., ::-1] * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88])
cv2.imwrite(out + '/normal.jpg', (B[..., ::-1] * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88])
