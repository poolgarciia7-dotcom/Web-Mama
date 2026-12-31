# Monta el Reel (1080 × 1920, 30 fps, con música y efectos) a partir del guion.
#   python3 reel.py <guion.json> <carpeta de rótulos> <salida.mp4> [t1,t2,…]   (con tiempos: solo una hoja de fotogramas, para revisar)
# Lo llama scripts/reel/hacer.mjs. Necesita numpy, opencv-python-headless y ffmpeg.
import json, os, subprocess, sys
from multiprocessing import Pool
import cv2, numpy as np

G = json.load(open(sys.argv[1])); TX, SALIDA = sys.argv[2:4]
AQUI = os.path.dirname(os.path.abspath(__file__)); FF = os.environ.get('FFMPEG', 'ffmpeg')
W, H, FPS = 1080, 1920, 30
B = G['cancion']['golpe']; ESC = G['escenas']
g = 0
for e in ESC: e['a'] = g * B; g += e['golpes']; e['b'] = g * B
DUR = g * B; N = int(DUR * FPS)
TINTE = np.array([17, 30, 50], np.float32)
eo = lambda x: 1 - (1 - np.clip(x, 0, 1)) ** 4
ei = lambda x: np.clip(x, 0, 1) ** 3
suave = lambda z: z * z * (3 - 2 * z)

def color(im):
    """Mismo tono cálido en todas las fotos, sin cambiar el color del mueble (como mucho un 7 %)."""
    f = im.astype(np.float32) / 255
    p = cv2.resize(f, (160, 160), interpolation=cv2.INTER_AREA).reshape(-1, 3)
    claros = p[(p.max(1) - p.min(1) < .16) & (p.mean(1) > .45)]          # paredes, techos…
    k = np.ones(3, np.float32)
    if len(claros) > 600:
        m = claros.mean(0); quiero = m.mean() * np.array([.955, 1, 1.03]); k = np.clip(quiero / m, .93, 1.07)
    f = np.clip(f * k.astype(np.float32), 0, 1); f = f + .10 * (f - .5) * (1 - np.abs(2 * f - 1))
    gr = f.mean(2, keepdims=True); f = np.clip(gr + (f - gr) * 1.05, 0, 1) ** .93
    f = f + .4 * (f - cv2.GaussianBlur(f, (0, 0), 1.6))
    return (np.clip(f, 0, 1) * 255).astype(np.uint8)

def foco(im):
    """Dónde está el mueble, a ojo: lo que más destaca del fondo, con preferencia por el centro y abajo."""
    p = cv2.resize(im, (120, 120), interpolation=cv2.INTER_AREA).astype(np.float32); q = cv2.cvtColor((p).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
    borde = np.concatenate([q[:14].reshape(-1, 3), q[:, :6].reshape(-1, 3), q[:, -6:].reshape(-1, 3)]); d = np.linalg.norm(q - np.median(borde, 0), axis=2)
    gx = cv2.Sobel(q[..., 0], cv2.CV_32F, 1, 0); gy = cv2.Sobel(q[..., 0], cv2.CV_32F, 0, 1)
    s = d / (d.mean() + 1) + .7 * np.hypot(gx, gy) / (np.hypot(gx, gy).mean() + 1); s = cv2.GaussianBlur(s, (0, 0), 7)
    y, x = np.mgrid[0:120, 0:120] / 119; s *= np.exp(-((x - .5) / .38) ** 2 - ((y - .6) / .34) ** 2); s = s ** 2
    return float((s * x).sum() / s.sum()), float((s * y).sum() / s.sum())

class Foto:
    """La foto con la pared alargada hacia arriba y el suelo hacia abajo, para enseñar el mueble entero en vertical."""
    def __init__(s, ruta):
        im = cv2.imread(ruta)
        if im is None: raise SystemExit(f'No se puede leer {ruta}')
        k = 2000 / max(im.shape[:2])
        if k < 1: im = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
        im = color(im); s.h, s.w = im.shape[:2]; s.fx, s.fy = foco(im)
        s.arriba = int(s.w * 1.5); s.abajo = int(s.w * 1.1)
        f = im.astype(np.float32); rng = np.random.default_rng(1)
        def alargar(borde, n, luz, niveles, sube):
            t = borde.mean(0, keepdims=True); out = np.zeros((n, s.w, 3), np.float32); y = np.arange(n) / s.w
            tiras = [cv2.copyMakeBorder(t, 0, 0, s.w // 2, s.w // 2, cv2.BORDER_REFLECT) for _ in niveles]
            tiras = [cv2.GaussianBlur(np.repeat(b, 3, 0), (0, 0), sigmaX=max(.6, v * s.w), sigmaY=.1)[1:2, s.w // 2:s.w // 2 + s.w] for b, v in zip(tiras, niveles)]
            pos = np.clip(y / sube * 3, 0, 3)
            for i in range(3):
                z = np.clip(1 - np.abs(pos - i), 0, 1)[:, None, None]; out += tiras[i] * z
            out += tiras[3] * np.clip(pos - 2, 0, 1)[:, None, None]
            return (out + cv2.GaussianBlur(rng.standard_normal((n, s.w)).astype(np.float32), (0, 0), 1.1)[..., None] * 3.5) * (1 - luz * np.clip(y / 1.2, 0, 1))[:, None, None]
        m = max(4, s.h // 60)
        sup = alargar(f[:m], s.arriba, .35, (.002, .02, .08, .25), .28)[::-1]; inf = alargar(f[-m:], s.abajo, .75, (.012, .05, .14, .3), .09)
        z = s.h // 22; r = suave(np.linspace(0, 1, z))[:, None, None]
        f[:z] = f[:z] * r + sup[-1:] * (1 - r); f[-z:] = f[-z:] * r[::-1] + inf[:1] * (1 - r[::-1])
        s.L = np.clip(np.concatenate([sup, f, inf]), 0, 255).astype(np.uint8); s.M = cv2.resize(s.L, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)
        s.todo = s.w * H / W; s.lleno = min(s.h, s.todo)                 # alto de encuadre para verla entera / para llenar la pantalla
    def ver(s, c):
        cx, cy, h = c; h = min(h, s.todo); q = H / h; mw = h * W / H / 2
        cx = np.clip(cx, mw, s.w - mw); im, k = (s.L, 1) if q > .55 else (s.M, .5); e = q / k
        M = np.float32([[e, 0, W / 2 - cx * q], [0, e, H / 2 - (cy + s.arriba) * q]])
        return cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_CUBIC if e > 1 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    def entera(s, k=1.):
        h = s.todo * k; fr = s.h / h; c = min(.65, max(.5, 1 - fr / 2)); return (s.w / 2, s.h / 2 - (c - .5) * h, h)
    def cerca(s, k, dx=0., dy=0., en=.64):
        h = max(s.lleno * k, min(s.lleno, 620)); cy = (s.fy + dy) * s.h - (en - .5) * h
        return ((s.fx + dx) * s.w, min(cy, s.h - h / 2) if h <= s.h * 1.02 else cy, h)

usadas = sorted({e['foto'] for e in ESC}); FOTOS = {i: Foto(G['fotos'][i]) for i in usadas}

def planos(e):
    f = FOTOS[e['foto']]; t = e['tipo']
    lado = -1 if f.fx > .5 else 1
    if t == 'gancho': return f.entera(1), f.cerca(.90)
    if t == 'detalle': return (f.cerca(.62, .10 * lado, .04), f.cerca(.56, -.02 * lado, 0)) if e.get('alReves') else (f.cerca(.72, -.08), f.cerca(.62, .04, .02))
    if t == 'medidas': return f.cerca(1.12, .30 * lado), f.cerca(1.04, .12 * lado)
    if t == 'colores': return f.cerca(.80, .12 * lado, .12), f.cerca(.72, .02 * lado, .14)
    if t in ('oferta', 'precio'): return f.entera(.90), f.entera(1)
    return f.cerca(1.08, .02), f.cerca(.86)
for e in ESC: e['p'], e['q'] = planos(e)
ENTRA = {'detalle': 'zoom', 'medidas': 'lado', 'colores': 'baja', 'oferta': 'zoom', 'precio': 'zoom', 'cierre': 'lado'}

def camara(t):
    i = next((k for k, e in enumerate(ESC) if t < e['b']), len(ESC) - 1); e = ESC[i]; x = (t - e['a']) / (e['b'] - e['a'])
    if i == 0:                                  # del mueble entero al mejor ángulo en un segundo, y sigue acercándose
        z = .88 * eo(t / 1.15) + .12 * x; p = e['p']; q = e['q']
    else: z = x; p, q = e['p'], e['q']
    cx, cy, h = (np.array(p) * (1 - z) + np.array(q) * z)
    if i:
        r = 1 - eo((t - e['a']) / .27); como = ENTRA[e['tipo']]
        if como == 'zoom': h *= 1 + .35 * r if e['tipo'] == 'detalle' else 1 - .25 * r
        elif como == 'lado': cx -= .22 * h * r
        else: cy -= .4 * h * r
    if i < len(ESC) - 1:
        r = ei(1 - (e['b'] - t) / .13); como = ENTRA[ESC[i + 1]['tipo']]
        if como == 'zoom': h *= 1 - .28 * r
        elif como == 'lado': cx += .12 * h * r
        else: cy += .2 * h * r
    return i, (cx, cy, h)

yy = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
velo = lambda c, an, f: f * np.exp(-((yy - c) / an) ** 2)
VELO = {'gancho': velo(.27, .24, .50), 'detalle': velo(.26, .22, .50), 'medidas': velo(.41, .33, .60), 'colores': velo(.36, .32, .62), 'oferta': velo(.31, .28, .56), 'precio': velo(.30, .24, .54)}
R = {}
def capa(n):
    if n not in R:
        ruta = f'{TX}/{n}.png'; a = cv2.imread(ruta, cv2.IMREAD_UNCHANGED) if os.path.exists(ruta) else None
        if a is None: R[n] = None
        else:
            ys = np.where(a[..., 3].any(1))[0]; y0, y1 = ys[0], ys[-1] + 1
            R[n] = (y0, a[y0:y1, :, :3].astype(np.float32), a[y0:y1, :, 3:].astype(np.float32) / 255)
    return R[n]
def pon(im, n, t, ini, fin, dy=46, esc=0.):
    if t < ini or t > fin or capa(n) is None: return
    y0, c, a = capa(n); e = eo((t - ini) / .34); o = min(1, (t - ini + .034) / .14) * np.clip((fin - t) / .1, 0, 1); d = dy * (1 - e); z = 1 + esc * (1 - e)
    if abs(z - 1) > .001 or d > .05:
        P = 60; h = c.shape[0]; pm = cv2.copyMakeBorder(np.dstack([c * a, a]), P, P, 0, 0, cv2.BORDER_CONSTANT)
        pm = cv2.warpAffine(pm, np.float32([[z, 0, W / 2 * (1 - z)], [0, z, (h / 2 + P) * (1 - z) + d]]), (W, h + 2 * P))
        s = im[y0 - P:y0 + h + P]; s[:] = s * (1 - pm[..., 3:] * o) + pm[..., :3] * o
    else: s = im[y0:y0 + c.shape[0]]; s[:] = s * (1 - a * o) + c * a * o
def traza(im, pts, x, o=1., g=5):
    pts = np.float32(pts); L = np.linalg.norm(np.diff(pts, axis=0), axis=1); q = L.sum() * np.clip(x, 0, 1); m = np.zeros((H, W), np.uint8)
    for a, b, l in zip(pts[:-1], pts[1:], L):
        if q <= 0: break
        e = a + (b - a) * min(1, q / max(l, 1e-6)); cv2.line(m, tuple(int(v * 16) for v in a), tuple(int(v * 16) for v in e), 255, g, cv2.LINE_AA, 4); q -= l
    m = (m.astype(np.float32) / 255 * o)[..., None]; im[:] = im * (1 - m) + 255 * m
def disco(im, cx, cy, r, bgr, z, o):
    if z <= 0: return
    for rad, col in ((r * z + 7, (255, 255, 255)), (r * z, bgr)):
        m = np.zeros((H, W), np.uint8); cv2.circle(m, (int(cx * 16), int(cy * 16)), int(rad * 16), 255, -1, cv2.LINE_AA, 4)
        m = (m.astype(np.float32) / 255 * o)[..., None]; im[:] = im * (1 - m) + np.array(col, np.float32) * m
def rebote(x): x = np.clip(x, 0, 1); return 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2
def bgr(c):
    c = c.lstrip('#'); c = ''.join(x * 2 for x in c) if len(c) < 6 else c; return tuple(int(c[k:k + 2], 16) for k in (4, 2, 0))
# Logo de un solo color, en crema
LG = cv2.imread(os.path.join(AQUI, '../../src/assets/logo.png'), cv2.IMREAD_UNCHANGED).astype(np.float32)
al = cv2.GaussianBlur(np.clip((LG[..., 3] / 255 - .45) / .4, 0, 1), (0, 0), .8)[..., None]
LGC = cv2.resize(np.dstack([np.array([226, 238, 246], np.float32) * al, al]), (620, round(620 * LG.shape[0] / LG.shape[1])), interpolation=cv2.INTER_AREA)

def graficos(im, k, e, t):
    a, b, o = e['a'], e['b'], float(np.clip((e['b'] - t) / .1, 0, 1)); tipo = e['tipo']; n = f'{k}-'
    antes = .5 if k == 0 else 0                  # el gancho ya está puesto en el primer fotograma
    pon(im, n + 't0', t + antes, a, b + antes); pon(im, n + 't1', t + antes, a + (0 if k == 0 else .12), b + antes)
    if tipo == 'medidas':
        d = lambda s, l: eo((t - a - s) / l)
        if e['forma'] == 'L':
            X0, X1, Y, Z = 230, 790, 740, 1068; C = 632; F = Y + 164
            traza(im, [(X0, Y), (X1, Y), (X1, Z), (C, Z), (C, F), (X0, F), (X0, Y)], d(.05, .75), o, 6)
            traza(im, [(C, Y), (C, F)], d(.35, .4), o * .7, 4); traza(im, [(431, Y), (431, F)], d(.4, .4), o * .7, 4)
            for q in (((510, 700), (X0, 700), (X0, 688), (X0, 712)), ((510, 700), (X1, 700), (X1, 688), (X1, 712)), ((822, 835), (822, Y), (810, Y), (834, Y)), ((822, 895), (822, Z), (810, Z), (834, Z)), ((252, 1137), (252, 1090), (240, 1090), (264, 1090)), ((252, 1137), (252, 1184), (240, 1184), (264, 1184))):
                traza(im, q[:2], d(.45, .4), o, 3)
                if d(.45, .4) > .9: traza(im, q[2:], 1, o, 3)
        else:
            for j, q in enumerate(e['dibujo']['trazos']): traza(im, q, d(.05 + .2 * j, .6), o, 6 if j == 0 else 4)
        for j, q in enumerate(('ancho', 'fondo', 'alto')): pon(im, n + q, t, a + .45 + .1 * j, b, 16)
    elif tipo == 'colores':
        m = len(e['colores']); paso, r, y = {2: (420, 130, 790), 3: (285, 105, 780)}.get(m, (215, 84, 780))
        for j, c in enumerate(e['colores']):
            s = a + .1 + .18 * j; disco(im, 540 + (j - (m - 1) / 2) * paso, y, r, bgr(c['color']), rebote((t - s) / .35) if t > s else 0, o); pon(im, f'{n}c{j}', t, s + .05, b, 20)
    elif tipo == 'oferta':
        c = a + B
        if t < c: pon(im, n + 'v0', t, a, b + 1, 60)
        else:
            pon(im, f'{n}v{int(round(10 * eo((t - c) / .6)))}', t + 1, 0, b + 1, 0); pon(im, n + 'antes', t, c, b, 40)
            if t > c + .2: x0, x1 = e['cajaAntes']; traza(im, [(x0 - 22, 382), (x1 + 20, 364)], eo((t - c - .2) / .25), o, 6)
        pon(im, n + 'ahorro', t, a + 2 * B, b, 30, .2); pon(im, n + 'nota', t, a + 2.5 * B, b, 20)
    elif tipo == 'precio':
        pon(im, n + 'precio', t, a + .05, b, 40, .18); pon(im, n + 'nota', t, a + B, b, 20)
    elif tipo == 'cierre':
        e1 = eo((t - a) / .4); y = int(530 + 30 * (1 - e1)); hh = LGC.shape[0]; s = im[y:y + hh, 230:850]; q = min(1, (t - a) / .15); s[:] = s * (1 - LGC[..., 3:] * q) + LGC[..., :3] * q
        pon(im, n + 'cta', t, a + .12, 99); pon(im, n + 'sitio', t, a + .5 * B, 99, 24); pon(im, n + 'sitio2', t, a + .5 * B + .12, 99, 24)

def cuadro(n):
    t = n / FPS; i, c = camara(t); i1, c1 = camara(min(t + .6 / FPS, DUR - .001)); f = FOTOS[ESC[i]['foto']]; e = ESC[i]
    mov = (abs(c1[0] - c[0]) + abs(c1[1] - c[1]) + abs(c1[2] - c[2]) * .5) * H / c[2] if i1 == i else 0
    k = int(np.clip(mov / 4, 1, 26)); im = np.zeros((H, W, 3), np.float32)
    for j in range(k):
        i2, c2 = camara(t + j / k * .6 / FPS); im += f.ver(c2 if i2 == i else c)
    im /= k
    if e['tipo'] == 'cierre':
        im = cv2.GaussianBlur(im, (0, 0), 1 + 5 * eo((t - e['a']) / .6)); o = .60 * eo((t - e['a']) / .3 + .25); im = im * (1 - o) + TINTE * .4 * o
    else:
        if e['tipo'] == 'colores': im = cv2.GaussianBlur(im, (0, 0), 5)
        v = VELO[e['tipo']]; im = im * (1 - v) + TINTE * v
    graficos(im, i, e, t)
    return np.clip(im, 0, 255).astype(np.uint8)

def sonido():
    sr = 48000; n = int(DUR * sr); rng = np.random.default_rng(4)
    m = np.frombuffer(subprocess.run([FF, '-v', 'error', '-i', os.path.join(AQUI, 'musica', G['cancion']['archivo']), '-t', str(DUR), '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)[:n].copy()
    if len(m) < n: m = np.pad(m, ((0, n - len(m)), (0, 0)))
    m *= .133 / np.sqrt((m ** 2).mean()); fx = np.zeros(n + 2 * sr, np.float32)
    def pega(t, s, v):
        i = int(t * sr)
        if i < 0: s = s[-i:]; i = 0
        fx[i:i + len(s)] += (s * v).astype(np.float32)
    def soplo(d=.42):
        k = int(d * sr); r = rng.standard_normal(k); u = np.linspace(0, 1, k); f = 500 + 3300 * np.sin(np.pi * u) ** 2; y = np.zeros(k); lo = bp = 0.
        for j in range(k): w = 2 * np.sin(np.pi * f[j] / sr); lo += w * bp; bp += w * (r[j] - lo - .9 * bp); y[j] = bp
        y *= np.where(u < .55, (u / .55) ** 2.2, ((1 - u) / .45) ** 1.6); return y / np.abs(y).max()
    def pop(f): u = np.arange(int(.09 * sr)) / sr; return np.sin(2 * np.pi * (f * u + f * .05 * (1 - np.exp(-u * 60)))) * np.exp(-u * 48) * np.minimum(1, u * 900)
    pega(-.12, soplo(), .10)
    for e in ESC[1:]: pega(e['a'] - .23, soplo(), .12)
    for e in ESC:
        if e['tipo'] == 'colores':
            for j in range(len(e['colores'])): pega(e['a'] + .1 + .18 * j, pop(560 + 140 * j), .18)
        if e['tipo'] == 'oferta':
            for j in range(8): pega(e['a'] + B + .6 * (j / 8) ** 1.8, pop(1500)[:1400], .04)
            pega(e['a'] + 2 * B, pop(480), .24)
        if e['tipo'] == 'precio': pega(e['a'] + .08, pop(480), .22)
    x = m + fx[:n, None]; f = int(.9 * sr); x[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.4; x[:480] *= np.linspace(0, 1, 480)[:, None]
    return (np.tanh(x * 1.05) / 1.05).astype(np.float32), sr

if __name__ == '__main__':
    cv2.setNumThreads(1); nucleos = os.cpu_count() or 2
    if len(sys.argv) > 4:
        with Pool(nucleos) as p: fr = p.map(cuadro, [min(N - 1, int(round(float(v) * FPS))) for v in sys.argv[4].split(',')])
        cv2.imwrite(SALIDA, np.hstack([cv2.resize(f, (360, 640), interpolation=cv2.INTER_AREA) for f in fr])); sys.exit()
    x, sr = sonido(); crudo = SALIDA + '.f32'; x.tofile(crudo)
    p = subprocess.Popen([FF, '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', crudo,
        '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-vf', 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
        '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '18', '-g', '60', '-flags', '+cgop', '-c:a', 'aac', '-b:a', '128k', '-t', f'{N / FPS:.3f}', '-movflags', '+faststart', SALIDA], stdin=subprocess.PIPE)
    with Pool(nucleos) as q:
        for f in q.imap(cuadro, range(N), 4): p.stdin.write(f.tobytes())
    p.stdin.close(); mal = p.wait(); os.remove(crudo)
    if mal: raise SystemExit('ffmpeg no ha podido montar el vídeo')
    # Portada: un fotograma quieto del gancho, con el texto ya puesto
    cv2.imwrite(os.path.splitext(SALIDA)[0] + '.jpg', cuadro(int(1.6 * FPS)), [cv2.IMWRITE_JPEG_QUALITY, 92])
