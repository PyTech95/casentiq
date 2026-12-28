"""Dev tool: draws the original Casentiq prints added in round 3 (marble, tortoiseshell and other
grown-up patterns). Run:  python3 tools/prints.py OUT_DIR   -> OUT_DIR/<id>.png at 1024x2140."""
import math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1024, 2140
rng = np.random.default_rng(7)

def noise(scale, seed, octaves=5):
    """fractal value noise in 0..1, made by layering upscaled random grids"""
    r = np.random.default_rng(seed)
    out = np.zeros((H, W), np.float32); amp = 1.0; tot = 0
    for o in range(octaves):
        gw, gh = max(2, int(W / scale * 2 ** o)), max(2, int(H / scale * 2 ** o))
        g = Image.fromarray((r.random((gh, gw)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
        out += np.asarray(g, np.float32) / 255 * amp; tot += amp; amp *= 0.5
    return out / tot

def mix(a, b, t):
    a, b = np.array(a, np.float32), np.array(b, np.float32)
    return a + (b - a) * t[..., None]

def hexc(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

def marble(base, vein, vein2, seed, angle=0.9, freq=0.011, warp=9.0, sharp=10):
    n = noise(520, seed, 3); n2 = noise(220, seed + 1, 3)
    v = np.sin((xx * math.cos(angle) + yy * math.sin(angle)) * freq + n * warp + n2 * 2.5)
    main = np.exp(-np.abs(v) * sharp)
    fine = np.exp(-np.abs(np.sin((xx * 0.7 + yy) * freq * 2.3 + noise(300, seed + 2, 3) * warp * 1.4)) * sharp * 2.4) * 0.45
    cloud = noise(600, seed + 3, 4)
    img = mix(hexc(base), [min(255, c + 10) for c in hexc(base)], cloud)
    img = mix(img, hexc(vein2), np.clip(fine, 0, 1))
    img = mix(img, hexc(vein), np.clip(main, 0, 1))
    return img

def tortoise():
    n = noise(260, 21, 4); m = noise(70, 22, 3)
    t = np.clip((n * 0.85 + m * 0.3 - 0.4) * 2.6, 0, 1)
    stops = [(0, '#f1c27a'), (0.35, '#c97b2e'), (0.6, '#7a3a12'), (0.8, '#3d1a08'), (1, '#1c0b04')]
    img = np.zeros((H, W, 3), np.float32)
    for (a, ca), (b, cb) in zip(stops, stops[1:]):
        k = np.clip((t - a) / (b - a), 0, 1); sel = (t >= a) & (t <= b)
        img[sel] = mix(hexc(ca), hexc(cb), k)[sel]
    return img

def leopard():
    im = Image.new('RGB', (W, H), '#e9d9c1'); d = ImageDraw.Draw(im)
    pts = []
    r = np.random.default_rng(31)
    for _ in range(6000):
        p = r.random(2) * [W, H]
        if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > 105 ** 2 for q in pts): pts.append(p)
    for x, y in pts:
        s = r.uniform(28, 46)
        d.ellipse([x - s * 0.8, y - s * 0.6, x + s * 0.8, y + s * 0.6], fill='#b9874f')
        for k in range(r.integers(3, 6)):
            a0 = r.uniform(0, 360); span = r.uniform(40, 80)
            d.arc([x - s, y - s * 0.8, x + s, y + s * 0.8], a0, a0 + span, fill='#2a1d14', width=int(r.uniform(9, 14)))
    for _ in range(260):
        x, y = r.random(2) * [W, H]; s = r.uniform(5, 11)
        d.ellipse([x - s, y - s * 0.8, x + s, y + s * 0.8], fill='#2a1d14')
    return np.asarray(im.filter(ImageFilter.GaussianBlur(1.1)), np.float32)

def wavecheck():
    n = noise(500, 41, 3)
    u = (xx + np.sin(yy / 140) * 46 + n * 60) / 128
    v = (yy + np.sin(xx / 150) * 40 + n * 60) / 128
    c = ((np.floor(u) + np.floor(v)) % 2).astype(np.float32)
    c = np.asarray(Image.fromarray((c * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.4)), np.float32) / 255
    return mix(hexc('#f1e7d8'), hexc('#8b6b52'), c)

def leaves():
    S = 2
    im = Image.new('RGB', (W * S, H * S), '#f3eee4'); d = ImageDraw.Draw(im)
    r = np.random.default_rng(61); ink = '#3b4a3a'
    def leaf(x, y, ang, L):
        ca, sa = math.cos(ang), math.sin(ang)
        pts_l, pts_r = [], []
        for i in range(31):
            t = i / 30; w = math.sin(math.pi * t) * L * 0.28
            px, py = t * L, 0
            pts_l.append((x + (px * ca - w * sa), y + (px * sa + w * ca)))
            pts_r.append((x + (px * ca + w * sa), y + (px * sa - w * ca)))
        d.line(pts_l, fill=ink, width=3 * S); d.line(pts_r, fill=ink, width=3 * S)
        d.line([(x, y), (x + L * ca, y + L * sa)], fill=ink, width=2 * S)
        for i in range(1, 6):
            t = i / 6; bx, by = x + t * L * ca, y + t * L * sa
            for sgn in (1, -1):
                w = math.sin(math.pi * t) * L * 0.22
                ex = bx + (L * 0.1) * ca - sgn * w * sa; ey = by + (L * 0.1) * sa + sgn * w * ca
                d.line([(bx, by), (ex, ey)], fill=ink, width=1 * S + 1)
    for _ in range(14):
        x0, y0 = r.uniform(-100, W + 100) * S, r.uniform(-100, H + 100) * S
        ang = r.uniform(0, 2 * math.pi); length = r.uniform(500, 900) * S
        pts = [(x0 + math.cos(ang + 0.4 * math.sin(t * 3)) * t * length, y0 + math.sin(ang + 0.4 * math.sin(t * 3)) * t * length) for t in np.linspace(0, 1, 40)]
        d.line(pts, fill=ink, width=3 * S)
        for t in np.linspace(0.08, 0.95, 7):
            i = int(t * 39); x, y = pts[i]
            nx, ny = pts[min(39, i + 1)]; base_ang = math.atan2(ny - y, nx - x)
            side = 1 if (i % 2) else -1
            leaf(x, y, base_ang + side * r.uniform(0.6, 1.0), r.uniform(70, 120) * S)
    for _ in range(40):
        x, y = r.uniform(0, W * S), r.uniform(0, H * S); s = r.uniform(5, 10) * S
        d.ellipse([x - s, y - s, x + s, y + s], fill='#c98f6b')
    return np.asarray(im.resize((W, H), Image.LANCZOS), np.float32)

def pearl():
    n = noise(520, 71, 4); m = noise(200, 72, 3)
    t = np.sin((xx * 0.004 + yy * 0.006) * 6 + n * 7 + m * 2) * 0.5 + 0.5
    s = np.sin((xx * 0.006 - yy * 0.003) * 5 + n * 5) * 0.5 + 0.5
    a = mix(hexc('#f6e9ee'), hexc('#e4d6f2'), t)
    a = mix(a, hexc('#f4ead6'), s * 0.6)
    sheen = np.exp(-np.abs(np.sin((xx + yy) * 0.006 + n * 8)) * 6) * 0.35
    return mix(a, [255, 255, 255], sheen)

PRINTS = {
    'carrara': lambda: marble('#efede8', '#8c8f94', '#c3c5c8', 1),
    'nerogold': lambda: marble('#151515', '#c9a25a', '#4a4239', 3, angle=0.7, warp=10),
    'rosequartz': lambda: marble('#f1d9d6', '#fbf2ef', '#d7a9a6', 5, angle=1.1, sharp=8),
    'tortoise': tortoise,
    'leopard': leopard,
    'wavecheck': wavecheck,
    'fernline': leaves,
    'pearl': pearl,
}

if __name__ == '__main__':
    out = sys.argv[1]
    for k, f in PRINTS.items():
        if len(sys.argv) > 2 and k not in sys.argv[2:]: continue
        a = np.clip(f(), 0, 255).astype(np.uint8)
        Image.fromarray(a).save(f'{out}/{k}.png')
        print(k)
