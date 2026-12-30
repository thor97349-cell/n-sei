"""Sintetiza todos os sons do jogo (nada gravado, nada baixado)."""
import numpy as np, sys, os, ctypes, subprocess, tempfile, wave
from scipy.signal import butter, sosfilt, lfilter, fftconvolve, resample_poly
SR = 44100; OUT = sys.argv[1]; r = np.random.default_rng(11); os.makedirs(OUT, exist_ok=True)
t_ = lambda s: np.arange(int(s * SR)) / SR
wn = lambda s: r.standard_normal(int(s * SR))
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def res(x, f, q): w = 2 * np.pi * f / SR; R = np.exp(-w / (2 * q)); return lfilter([1 - R], [1, -2 * R * np.cos(w), R * R], x)
def rosa(s): n = int(s * SR); X = np.fft.rfft(r.standard_normal(n)); f = np.arange(len(X)); X[1:] /= np.sqrt(f[1:]); X[0] = 0; x = np.fft.irfft(X, n); return x / x.std()
def modal(s, modos, exc=None):
    t = t_(s); o = np.zeros(len(t))
    for f, a, d in modos: o += a * np.sin(2 * np.pi * f * t + r.uniform(0, .6)) * np.exp(-t / d)
    if exc is not None: o = fftconvolve(o, exc)[:len(t)] / (np.abs(exc).sum() + 1e-9) * 3
    return o
def soma(*p):
    n = max(int(a * SR) + len(x) for a, x, *_ in p); o = np.zeros(n)
    for a, x, *g in p: i = int(a * SR); o[i:i + len(x)] += x * (g[0] if g else 1)
    return o
def fade(x, a=.003, b=.02): x = x.copy(); n = int(a * SR); m = int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 2; return x
def sala(x, rt=.5, mix=.2, lpf=5000, pre=.008): n = int(rt * 1.6 * SR); ir = lp(r.standard_normal(n) * np.exp(-6.9 * np.arange(n) / (rt * SR)), lpf); ir = np.r_[np.zeros(int(pre * SR)), ir]; ir /= np.sqrt((ir ** 2).sum()); return np.r_[x, np.zeros(len(ir) - 1)] + mix * fftconvolve(x, ir)
def salva(nome, x, pico=.8, kb=72, loop=0):
    if loop:   # emenda o fim no começo
        n = int(loop * SR); a = np.sqrt(np.linspace(0, 1, n)); x = np.r_[x[-n:] * a[::-1] + x[:n] * a, x[n:-n]]
    x = x / (np.abs(x).max() + 1e-9) * pico; w = tempfile.mktemp('.wav')
    with wave.open(w, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w, '-b:a', f'{kb}k', f'{OUT}/{nome}.mp3'], check=True); os.remove(w); durs[nome] = len(x) / SR
durs = {}
# ---- voz por formantes (só vira murmúrio ou sussurro) ----
import espeakng_loader as el
lib = ctypes.CDLL(el.get_library_path()); lib.espeak_Initialize(2, 0, str(os.path.dirname(el.get_data_path())).encode(), 0); buf = []
CB = ctypes.CFUNCTYPE(ctypes.c_int, ctypes.POINTER(ctypes.c_short), ctypes.c_int, ctypes.c_void_p); cb = CB(lambda w, n, e: (buf.append(np.ctypeslib.as_array(w, (n,)).copy()) if n > 0 and w else None, 0)[1]); lib.espeak_SetSynthCallback(cb)
def fala(txt, voz='pt-br', vel=140, tom=40, var=50):
    buf.clear(); lib.espeak_SetVoiceByName(voz.encode()); lib.espeak_SetParameter(1, vel, 0); lib.espeak_SetParameter(3, tom, 0); lib.espeak_SetParameter(4, var, 0); b = txt.encode(); lib.espeak_Synth(b, len(b) + 1, 0, 0, 0, 1, None, None); lib.espeak_Synchronize()
    return resample_poly(np.concatenate(buf).astype(float) / 32768, 2, 1)
# ---- passos ----
def passo(piso, peso=1., i=0):
    v = r.uniform(.92, 1.08)
    if piso == 'taco':
        ex = np.r_[wn(.004), np.zeros(8)] ; c = modal(.32, [(74 * v, 1.3 * peso, .06), (118 * v, 1., .05), (196 * v, .5, .035), (331 * v, .3, .022), (540 * v, .16, .014), (910 * v, .08, .009)], ex); pont = modal(.25, [(92 * v, .7, .045), (240 * v, .35, .02), (700 * v, .09, .01)], ex); at = bp(wn(.12), 900, 5200) * np.exp(-t_(.12) / .02) * .05
        x = soma((0, c), (.085 + r.uniform(0, .02), pont, .55), (.02, at))
        if i % 3 == 1: x = soma((0, x), (.05, range_(.18, 260 * v, .3), .12))
    else:
        c = modal(.2, [(150 * v, 1 * peso, .03), (420 * v, .4, .015), (1250 * v, .35, .007), (2700 * v, .22, .004)], np.r_[wn(.0015), np.zeros(4)]); at = bp(wn(.1), 1800, 8000) * np.exp(-t_(.1) / .014) * .1
        x = soma((0, c), (.08 + r.uniform(0, .02), c * .5 + 0), (.012, at))
    return fade(x)
def range_(s, f0, asp=.5, modos=None):
    """rangido por adesão e escorregamento: pulsos irregulares excitando a madeira"""
    n = int(s * SR); t = np.arange(n) / SR; env = np.sin(np.pi * np.clip(t / s, 0, 1)) ** .6; taxa = (38 + 60 * np.interp(t, np.linspace(0, s, 7), r.uniform(.1, 1, 7))) * (1 + .1 * lp(r.standard_normal(n), 20) * 20)
    ph = np.cumsum(np.maximum(taxa, 5)) / SR; p = np.diff(np.floor(ph), prepend=0) > 0; e = p * r.uniform(.3, 1, n) * env; e = lp(e, 6000) + .02 * asp * r.standard_normal(n) * env * lp(p.astype(float), 60)
    des = np.interp(t, np.linspace(0, s, 5), r.uniform(.94, 1.07, 5)); o = np.zeros(n)
    for m, a, q in modos or ((1, 1, 22), (2.13, .7, 26), (3.4, .5, 30), (5.2, .35, 30), (7.7, .2, 25)): o += a * res(e, f0 * m * des.mean(), q)
    return fade(o / (np.abs(o).max() + 1e-9), .01, .05)
for i in range(6): salva(f'taco{i}', passo('taco', 1, i), .75, 64)
for i in range(4): salva(f'piso{i}', passo('piso', 1, i), .6, 64)
for i in range(4): x = passo('taco', 1.7, i); salva(f'pesado{i}', sala(lp(x, 900) * 1.2, .4, .15, 1200), .8, 56)
salva('corridinha', sala(soma(*[(k * .165 + r.uniform(0, .015), passo('taco', .8), .6 + .4 * np.sin(np.pi * (k + 1) / 8)) for k in range(7)]), .5, .3), .85)
for i, (d, f) in enumerate(((1.1, 310), (.8, 420), (1.6, 240), (.55, 520))): salva(f'rangido{i}', sala(range_(d, f), .5, .2), .6, 64)
# ---- portas ----
bat = lambda g=1.: soma((0, modal(.6, [(62, 1.4, .11), (97, 1.1, .09), (151, .8, .07), (233, .5, .05), (410, .25, .03), (820, .12, .015)], np.r_[wn(.006), np.zeros(9)]), g), (.012, modal(.12, [(1900, .3, .012), (3100, .2, .008)], wn(.002)), .5 * g))
trinco = lambda: soma((0, modal(.09, [(1450, .5, .01), (2600, .4, .007), (4300, .25, .005)], wn(.0015))), (.035, modal(.08, [(900, .5, .012), (2100, .3, .008)], wn(.002)), .7))
salva('abre', sala(soma((0, trinco(), .6), (.09, range_(.85, 290), .3)), .4, .18), .55); salva('fecha', sala(soma((0, range_(.4, 330), .22), (.36, bat(), 1), (.37, trinco(), .3)), .5, .2), .75)
salva('fechaDevagar', sala(soma((0, range_(1.5, 270), .4), (1.45, lp(bat(.3), 700)), (1.62, trinco(), .35)), .5, .25), .6); salva('bate', sala(soma((0, bat(1.3)), (.0, bp(wn(.18), 150, 1500) * np.exp(-t_(.18) / .03), .4)), .9, .4), .95)
salva('chave', sala(soma(*[(a, modal(.1, [(f, .5, .012), (f * 1.7, .35, .008), (f * 2.9, .2, .006)], wn(.0012)), g) for a, f, g in ((0, 2300, .3), (.05, 2700, .25), (.11, 2100, .3), (.3, 1300, .8), (.33, 700, 1), (.56, 1200, .8), (.6, 640, 1))]), .3, .15), .6)
salva('trancada', sala(soma(*[(a + r.uniform(0, .01), soma((0, trinco(), .7), (.005, bat(.35)))) for a in (0, .11, .3, .39)]), .4, .2), .6)
toc = lambda g: soma((0, modal(.4, [(108, 1.2, .06), (171, 1, .05), (284, .7, .035), (465, .4, .02), (890, .18, .01)], np.r_[wn(.003), np.zeros(5)]), g), (0, bp(wn(.02), 500, 3000) * np.exp(-t_(.02) / .004), .25 * g))
salva('batidas', sala(soma((0, toc(.8)), (.62, toc(.9)), (1.24, toc(1.))), .9, .35, 3000), .9); salva('batidasSuaves', sala(soma((0, toc(.5)), (.7, toc(.55)), (1.4, toc(.5))), .9, .5, 1800), .5)
salva('janela', sala(soma((0, bp(wn(1.0), 300, 3800) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 31 * t_(1.0)))) * np.sin(np.pi * t_(1.0)) ** .5 * .25), (0, range_(1.0, 610), .12), (1.0, modal(.4, [(180, 1, .05), (520, .6, .03), (1330, .4, .03), (2900, .3, .025)], wn(.004)), 1)), .3, .15), .65)
salva('janelaBate', sala(modal(.5, [(150, 1, .05), (390, .5, .04), (1210, .3, .05), (2550, .2, .04)], wn(.004)), .4, .2), .5)
salva('clique', modal(.08, [(1700, .6, .006), (3300, .5, .004), (520, .5, .012)], wn(.001)), .45, 48); salva('disjuntor', sala(soma((0, bat(.5)), (0, modal(.1, [(800, 1, .012), (2200, .6, .008)], wn(.002)), 1.2)), .4, .2), .85)
salva('gaveta', sala(soma((0, bp(wn(.45), 200, 1800) * np.sin(np.pi * t_(.45) / .45) * .3), (0, range_(.45, 480), .2), (.44, bat(.35)), (.47, modal(.15, [(3100, .2, .03), (4700, .15, .02)], wn(.002)), .4)), .3, .15), .6)
salva('armario', sala(soma((0, range_(1.9, 215), 1), (0, range_(1.9, 350), .4)), .5, .25), .6)
x = [(0, modal(1.6, [(f * r.uniform(.98, 1.02), a, d) for f, a, d in ((412, .8, .35), (873, .9, .5), (1490, .7, .42), (2320, .5, .3), (3380, .35, .2), (4610, .2, .12))], wn(.002)))]; a = .19
for k in range(9): x.append((a, modal(.9, [(f * r.uniform(.96, 1.05), g, d) for f, g, d in ((430, .7, .2), (905, .8, .3), (1530, .6, .25), (2410, .4, .16), (3500, .3, .1))], wn(.002)), .75 * .8 ** k)); a += .2 * .8 ** k + .02
salva('panela', sala(soma(*x), 1.0, .3), .95, 96)
salva('papel', fade(hp(wn(.5), 1500) * np.abs(lp(r.standard_normal(int(.5 * SR)), 30)) * 14 * np.sin(np.pi * t_(.5) / .5), .01, .08), .3, 56)
vib = np.sin(2 * np.pi * 168 * t_(.9)) * (np.sin(2 * np.pi * 168 * t_(.9) * 2) * .3 + 1) * ((t_(.9) % .45) < .26); salva('mensagem', fade(lp(vib + .2 * bp(wn(.9), 300, 900) * np.abs(vib), 1800), .005, .02), .35, 56)
tb = t_(2.0); g = ((tb % .043) < .02) * 1.; hit = np.diff(g, prepend=0) > 0; e = hit * 1.; sino = sum(a * res(e, f, 220) for f, a in ((1510, 1), (1690, .9), (3105, .6), (3490, .5), (5200, .25))); sino *= np.minimum(1, (2 - tb) * 5); salva('telefone', sala(np.r_[sino, np.zeros(int(.3 * SR))], 1.1, .25), .7)
salva('gancho', sala(soma((0, modal(.12, [(620, .7, .015), (1500, .4, .01)], wn(.002))), (.09, modal(.1, [(800, .5, .012), (2100, .3, .008)], wn(.002)), .7)), .3, .1), .5)
# telefone: linha + passos de quem está ouvindo
li = bp(rosa(13), 300, 3200) * .035 + .02 * np.sin(2 * np.pi * 120 * t_(13)); li *= 1 + .5 * lp(r.standard_normal(len(li)), 3) * 25; pas = soma(*[(1.6 + k * .62, passo('taco', 1, k)) for k in range(7)], (6.4, range_(1.2, 280), .3), (9.2, toc(1)), (9.95, toc(1)), (10.7, toc(1.1))); o = li.copy(); o[:len(pas)] += bp(pas, 280, 2600)[:len(o)] * 1.3; salva('linha', np.tanh(fade(o, .2, .05) * 2.5), .6)
# ---- respiração / corpo ----
def resp(s, inn, f=1.): n = int(s * SR); t = np.arange(n) / n; e = np.sin(np.pi * t ** (.7 if inn else .45)) ** 1.5; x = r.standard_normal(n); return (res(x, (950 if inn else 620) * f, 3) + .6 * res(x, (1900 if inn else 1350) * f, 4) + .3 * res(x, 3100 * f, 5) + .02 * x) * e
salva('respira0', fade(soma((0, resp(1.3, 1)), (1.5, resp(1.8, 0), .9))), .4, 64); salva('respira1', fade(soma((0, resp(1.7, 1, .85)), (1.9, resp(2.4, 0, .8), 1))), .4, 64); salva('respiraRapida', fade(soma(*[(k * .85, soma((0, resp(.38, 1, 1.25)), (.42, resp(.4, 0, 1.2), .8)), r.uniform(.7, 1)) for k in range(7)])), .4, 64)
salva('coracao', lp(soma((0, modal(.3, [(48, 1, .06), (72, .5, .04)])), (.17, modal(.3, [(58, .7, .05), (85, .3, .03)]))), 180), .8, 48)
# susto na voz: puxada de ar e grito curto
def voz(s, f0, forms, sopro): n = int(s * SR); t = np.arange(n) / SR; f = np.interp(t, np.linspace(0, s, len(f0)), f0) * (1 + .012 * lp(r.standard_normal(n), 40) * 14 + .012 * np.sin(2 * np.pi * 6.1 * t)); ph = np.cumsum(f) / SR; g = (ph % 1); p = np.where(g < .6, np.sin(np.pi * g / .6) ** 2, 0); p = np.diff(p, prepend=0) * 18 + sopro * r.standard_normal(n); return sum(a * res(p, F, q) for F, a, q in forms)
gr = voz(1.25, [430, 720, 860, 840, 790, 640, 430], ((980, 1, 7), (1650, .9, 9), (3000, .8, 11), (4300, .5, 12), (6000, .3, 9)), .35); e = np.interp(t_(1.25), [0, .04, .25, .8, 1.25], [0, 1, .95, .75, 0]); gr = np.tanh(gr / np.abs(gr).max() * 3.2) * e
salva('grito', sala(soma((0, resp(.3, 1, 1.3), 6), (.3, gr, 1)), .9, .3), .92, 96)
# ---- ambientes (contínuos) ----
n = int(15 * SR); ch = hp(rosa(15), 500) * .35 + lp(rosa(15), 420) * .35
for _ in range(1500): i = r.integers(0, n - 900); f = r.uniform(900, 4200); k = np.arange(700) / SR; ch[i:i + 700] += np.sin(2 * np.pi * f * k) * np.exp(-k / r.uniform(.001, .005)) * r.exponential(.5)
salva('chuva', ch, .5, 80, 1.5); t = t_(9); salva('geladeira', (np.sin(2 * np.pi * 60 * t) * .5 + np.sin(2 * np.pi * 120 * t + .3) + .4 * np.sin(2 * np.pi * 180 * t) + .25 * np.sin(2 * np.pi * 240 * t + 1) + .12 * np.sin(2 * np.pi * 361 * t)) * (1 + .08 * np.sin(2 * np.pi * .7 * t)) + .16 * lp(rosa(9), 700), .4, 56, 1)
v = rosa(24); t = t_(24); m = .5 + .5 * np.sin(2 * np.pi * t / 24 * 2 - 1.2) * np.sin(2 * np.pi * t / 24 * 3); salva('vento', (res(v, 210, 5) * m + res(v, 340, 8) * m ** 2 * .8 + res(v, 545, 12) * m ** 3 * .5), .5, 64, 2)
t = t_(26); dr = sum(a * np.sin(2 * np.pi * f * t + 3 * np.sin(2 * np.pi * t * h / 26)) * (.6 + .4 * np.sin(2 * np.pi * t * k / 26 + f)) for f, a, h, k in ((41.2, 1, 1, 2), (43.7, .8, 2, 1), (61.7, .5, 1, 3), (87.3, .25, 3, 2), (92.5, .2, 2, 5))) + .5 * lp(rosa(26), 120); salva('grave', dr, .7, 64, 3)
ag = sum(a * np.sin(2 * np.pi * f * t + 2 * np.sin(2 * np.pi * t * h / 26 * 3)) * (.5 + .5 * np.sin(2 * np.pi * t * h / 26 + f)) for f, a, h in ((587, .6, 3), (622, .6, 2), (880, .35, 5), (933, .3, 4), (1319, .15, 7))) + res(rosa(26), 740, 40) * .4; salva('agudo', lp(ag, 3000), .35, 56, 3)
salva('torneira', res(wn(8), 700, 3) + res(wn(8), 1900, 4) * .8 + hp(wn(8), 2500) * .05 + res(np.abs(lp(wn(8), 25)) * wn(8) * 6, 480, 6), .45, 72, 1); x = np.zeros(int(.5 * SR)); k = t_(.12); x[:len(k)] = np.sin(2 * np.pi * (900 + 5200 * k) * k) * np.exp(-k / .02); salva('pingo', sala(x, 1.2, .35), .4, 56)
salva('fogo', lp(bp(rosa(7), 300, 2600) * (.8 + .2 * lp(r.standard_normal(7 * SR), 12) * 12), 2600), .35, 64, 1); salva('estatica', bp(wn(8), 700, 9000) * (.8 + .4 * lp(r.standard_normal(8 * SR), 8) * 12) + .1 * np.sin(2 * np.pi * 60 * t_(8)), .35, 80, 1)
tx = ["Boa noite. A chuva continua forte na região, e a previsão é de mais água durante toda a madrugada.", "Os motoristas devem evitar a rodovia, que segue interditada nos dois sentidos desde o fim da tarde.", "Voltamos já, já, com mais informações. Não saia daí."]
tv = soma((0, fala(tx[0], vel=165, tom=32)), (7.0, fala(tx[1], 'pt-br+f3', 170, 55)), (14.2, fala(tx[2], vel=160, tom=35))); tv = tv[:19 * SR] if len(tv) > 19 * SR else np.r_[tv, np.zeros(19 * SR - len(tv))]; tv = sala(bp(tv, 180, 1500), .35, .5, 1400)[:19 * SR]; salva('tv', np.tanh(tv / np.abs(tv).max() * 2.5) + .01 * bp(wn(19), 300, 1500), .5, 64, .6)
tv2 = np.interp(np.arange(0, len(tv), .82), np.arange(len(tv)), tv)[::-1]; salva('tvErrada', np.tanh(lp(tv2, 1100) / np.abs(tv2).max() * 2.5) + .03 * bp(wn(len(tv2) / SR + 1), 700, 6000)[:len(tv2)], .45, 64, .8)
# ---- cidade e vizinhos ----
def lat(f): n = int(.2 * SR); x = voz(.2, [f, f * 1.35, f * .85], ((620, 1, 5), (1250, .8, 7), (2500, .3, 9)), .5); return x * np.interp(np.arange(n) / n, [0, .08, .5, 1], [0, 1, .7, 0])
salva('cachorro', sala(lp(soma((0, lat(330)), (.42, lat(340)), (.95, lat(320)), (2.2, lat(335)), (2.55, lat(325))), 1500), 1.6, .9, 1200, .06), .4, 56)
t = t_(9); f = 75 + 25 * np.sin(np.pi * t / 9) - 8 * (t / 9); ph = np.cumsum(f) / SR; mo = sum(np.sin(2 * np.pi * ph * k) / k for k in range(1, 9)) + .4 * bp(wn(9), 100, 900); salva('moto', lp(mo, 520) * np.sin(np.pi * t / 9) ** 3, .35, 56)
t = t_(9); tr = lp(rosa(9), 95) * np.interp(t, [0, .3, 1.2, 2.2, 3.4, 9], [0, 1, .5, .8, .35, 0]) + lp(rosa(9), 45) * np.interp(t, [0, 1, 4, 9], [0, 1, .6, 0]); salva('trovao', fade(tr, .05, .5), .85, 64)
salva('arrasta', lp(sala(soma((0, range_(2.3, 120, 1), 1), (0, bp(wn(2.3), 60, 260) * np.abs(lp(r.standard_normal(int(2.3 * SR)), 14)) * 16, .5), (2.35, bat(.8))), .7, .4, 700), 420), .7, 56); salva('bolinha', lp(sala(soma(*[(a, modal(.2, [(720, 1, .02), (1650, .5, .012)], wn(.001)), g) for a, g in zip(np.cumsum([0, .42, .34, .27, .21, .16, .12, .09, .07, .05, .04]), .85 ** np.arange(11))]), .7, .4), 1300), .4, 56)
t = t_(3.2); que = (np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, 3.2], [120, 22])) / SR) + .5 * np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, 3.2], [240, 40])) / SR)) * np.interp(t, [0, .05, 3.2], [0, 1, 0]); salva('semLuz', sala(soma((0, bat(.8)), (0, que, .6)), .8, .2), .85); salva('comLuz', sala(np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, 1.6, 3.2], [30, 118, 120])) / SR) * np.interp(t, [0, 1.4, 3.2], [0, .8, 0]) + .2 * modal(3.2, [(120, .5, 1)]), .5, .2), .4, 56)
t = t_(5.5); salva('cresce', fade((sum(np.sin(2 * np.pi * f * t * (1 + .02 * t / 5.5)) for f in (55, 58.3, 82.4, 110.9, 116.5)) + 1.3 * res(rosa(5.5), 300, 3)) * (t / 5.5) ** 2.6, .01, .06), .8, 72); t = t_(4); salva('golpe', sala(soma((0, sum(a * np.sin(2 * np.pi * np.cumsum(f * (1 + .6 * np.exp(-t * 14))) / SR) for f, a in ((36, 1), (54.5, .6), (77, .35))) * np.exp(-t / 1.1)), (0, sum(np.sin(2 * np.pi * f * t) * np.exp(-t / .9) for f in (311, 329.6, 466, 494)) * .1), (0, lp(wn(.3), 900) * np.exp(-t_(.3) / .05), .8)), 2., .35), .95, 80)
bz = np.sign(np.sin(2 * np.pi * 118 * t_(.42))) * .6 + np.sin(2 * np.pi * 944 * t_(.42)) * .3; salva('interfone', sala(soma((0, fade(bp(bz, 250, 3500), .004, .02)), (.62, fade(bp(bz, 250, 3500), .004, .02))), .5, .2), .6, 64)
po = fala('Boa noite. Eles tão subindo.', vel=120, tom=8, var=25); po = np.interp(np.arange(0, len(po), .93), np.arange(len(po)), po); po = bp(po, 380, 2400, 3); po = np.tanh(po / np.abs(po).max() * 5); po = soma((.9, po * .5), (0, bp(rosa(len(po) / SR + 2.2), 400, 3000) * .06), (0, modal(.1, [(800, .5, .01), (2100, .3, .008)], wn(.002)), .4)); salva('porteiro', po, .5, 64)
t = t_(9); mt = (sum(np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, .8, 5.4, 6.4, 9], [20, 58, 58, 24, 20])) / SR * k) / k for k in (1, 2, 3, 5)) + .5 * lp(rosa(9), 260)) * np.interp(t, [0, .8, 5.4, 6.5, 9], [0, .6, .8, 0, 0]); salva('elevador', sala(soma((0, lp(mt, 500), .5), (6.6, modal(1.4, [(880, .6, .4), (1760, .25, .25)]), .4), (7.3, bp(wn(1.3), 120, 900) * np.sin(np.pi * t_(1.3) / 1.3) * .35), (8.5, bat(.5))), 1.4, .4, 2500), .7, 64)
salva('lencol', fade(hp(lp(wn(1.1), 3500), 400) * np.abs(lp(r.standard_normal(int(1.1 * SR)), 12)) * 18 * np.sin(np.pi * t_(1.1) / 1.1), .02, .1), .35, 56)
sus = fala('volta', 'pt-br+whisper', 95, 30); salva('sussurro', sala(hp(sus, 300), .8, .5), .4, 56); lon = fala('não abre', 'pt-br+whisperf', 100, 45); salva('sussurro2', sala(hp(lon, 300), .8, .5), .4, 56)
# relógio
for k, f in enumerate((1, .86)): salva('tique' if k == 0 else 'taque', sala(modal(.12, [(1250 * f, .5, .008), (2450 * f, .5, .006), (3900 * f, .3, .004), (310 * f, .5, .02)], wn(.001)), .3, .12), .35, 48)
# ---- música (caixinha/piano) ----
def nota(m, d=3.2, g=1.): f = 440 * 2 ** ((m - 69) / 12); t = t_(d); return g * sum(a * np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * t) * np.exp(-t * (1.1 + .55 * h) * (f / 330) ** .4) for h, a in ((1, 1), (2, .45), (3, .22), (4, .12), (5, .05))) * np.minimum(1, t / .004)
def peca(sq, b=.62, tr=0, g=1): return [(k * b + r.uniform(0, .018), nota(m + tr, 4.5, g * r.uniform(.8, 1)), 1) for k, m in sq]
mel = [(0, 69), (1, 72), (2, 76), (3, 74), (4, 72), (6, 69), (7, 67), (8, 69), (12, 69), (13, 72), (14, 77), (15, 76), (16, 74), (18, 72), (19, 71), (20, 72), (24, 76), (25, 77), (26, 79), (27, 77), (28, 76), (30, 72), (31, 69), (32, 74), (36, 72), (37, 71), (38, 69), (39, 68), (40, 69), (44, 69)]
bx = [(k + j * 1.0, n) for k, ac in ((0, (45, 52, 57)), (4, (41, 48, 57)), (8, (45, 52, 57)), (12, (50, 57, 62)), (16, (43, 50, 59)), (20, (48, 52, 60)), (24, (48, 55, 60)), (28, (45, 52, 60)), (32, (50, 57, 62)), (36, (52, 56, 62)), (40, (45, 52, 57)), (44, (45, 52, 64))) for j, n in enumerate(ac)]
mu = sala(soma(*peca(mel, g=.9), *peca(bx, g=.6)), 2.8, .45, 4000); salva('final', fade(mu, .01, 2), .7, 96)
cx = sala(hp(soma(*peca([m for m in mel if m[0] < 21], b=.74, tr=12, g=.8)), 500), 1.4, .4, 3000); w = np.arange(len(cx)) + 60 * np.sin(2 * np.pi * np.arange(len(cx)) / SR * .55); salva('caixinha', lp(np.interp(w, np.arange(len(cx)), cx), 3200), .4, 64)
import json; json.dump({k: round(v, 3) for k, v in durs.items()}, open(OUT + '/lista.json', 'w')); print(len(durs), 'sons', round(sum(durs.values())), 's')
