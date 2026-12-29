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


def toile():
    """navy line botanicals with small blossoms on cream, toile style"""
    S = 2
    im = Image.new('RGB', (W * S, H * S), '#f2ece0'); d = ImageDraw.Draw(im)
    r = np.random.default_rng(81); ink = '#24345c'
    for _ in range(34):
        x0, y0 = r.uniform(-100, W + 100) * S, r.uniform(-100, H + 100) * S
        ang = r.uniform(0, 2 * math.pi); length = r.uniform(380, 700) * S
        pts = [(x0 + math.cos(ang + 0.5 * math.sin(t * 4)) * t * length, y0 + math.sin(ang + 0.5 * math.sin(t * 4)) * t * length) for t in np.linspace(0, 1, 40)]
        d.line(pts, fill=ink, width=3 * S)
        for t in np.linspace(0.1, 1, 6):
            x, y = pts[min(39, int(t * 39))]
            if r.random() < 0.45:
                rr = r.uniform(16, 28) * S
                for k in range(5):
                    a = k * 2 * math.pi / 5 + r.uniform(0, 0.4)
                    cx, cy = x + math.cos(a) * rr * 0.7, y + math.sin(a) * rr * 0.7
                    d.ellipse([cx - rr * 0.5, cy - rr * 0.5, cx + rr * 0.5, cy + rr * 0.5], outline=ink, width=2 * S)
                d.ellipse([x - rr * 0.2, y - rr * 0.2, x + rr * 0.2, y + rr * 0.2], fill=ink)
            else:
                a = r.uniform(0, 2 * math.pi); L = r.uniform(40, 70) * S
                tip = (x + math.cos(a) * L, y + math.sin(a) * L)
                mid1 = (x + math.cos(a + 0.35) * L * 0.6, y + math.sin(a + 0.35) * L * 0.6)
                mid2 = (x + math.cos(a - 0.35) * L * 0.6, y + math.sin(a - 0.35) * L * 0.6)
                d.line([(x, y), mid1, tip, mid2, (x, y)], fill=ink, width=2 * S)
    return np.asarray(im.resize((W, H), Image.LANCZOS), np.float32)

def zebra():
    n = noise(420, 91, 3); m = noise(140, 92, 2)
    v = np.sin(xx * 0.018 + yy * 0.004 + n * 9 + m * 2.2)
    t = np.clip((v - 0.15) * 6, 0, 1)
    return mix(hexc('#efe6d6'), hexc('#2b211b'), t)

def bloom():
    """soft watercolour blooms in blush, butter and sage"""
    img = np.zeros((H, W, 3), np.float32) + hexc('#f6f0e8')
    r = np.random.default_rng(101)
    for col in ('#e9b8b0', '#efd9a2', '#b9c7a8', '#d99a95'):
        lay = Image.new('L', (W // 2, H // 2), 0); d = ImageDraw.Draw(lay)
        for _ in range(24):
            x, y = r.random(2) * [W // 2, H // 2]; rr = r.uniform(18, 34)
            for k in range(6):
                a = k * math.pi / 3 + r.uniform(0, 0.3)
                cx, cy = x + math.cos(a) * rr * 0.75, y + math.sin(a) * rr * 0.75
                d.ellipse([cx - rr * 0.55, cy - rr * 0.55, cx + rr * 0.55, cy + rr * 0.55], fill=200)
        lay = lay.filter(ImageFilter.GaussianBlur(1.6)).resize((W, H), Image.BICUBIC)
        m = np.asarray(lay, np.float32) / 255 * (0.75 + noise(200, r.integers(1000), 3) * 0.4)
        img = mix(img, hexc(col), np.clip(m, 0, 0.9))
    for _ in range(40):
        pass
    return img

def dusk():
    t = np.clip(yy / H + (noise(700, 111, 2) - 0.5) * 0.25, 0, 1)
    stops = [(0, '#f3c6b8'), (0.45, '#f0b6c4'), (0.75, '#c9b3e0'), (1, '#9fa8d8')]
    img = np.zeros((H, W, 3), np.float32)
    for (a, ca), (b, cb) in zip(stops, stops[1:]):
        k = np.clip((t - a) / (b - a), 0, 1); sel = (t >= a) & (t <= b)
        img[sel] = mix(hexc(ca), hexc(cb), k)[sel]
    grain = np.random.default_rng(112).normal(0, 6, (H, W, 1))
    return img + grain

def travertine():
    n = noise(300, 121, 4)
    bands = np.sin(yy * 0.035 + n * 6) * 0.5 + 0.5
    img = mix(hexc('#e7dccb'), hexc('#cdbb9f'), bands * 0.7)
    r = np.random.default_rng(122)
    pores = Image.new('L', (W, H), 0); d = ImageDraw.Draw(pores)
    for _ in range(900):
        x, y = r.random(2) * [W, H]; w = r.uniform(3, 18); h = r.uniform(1.5, 4)
        d.ellipse([x - w, y - h, x + w, y + h], fill=255)
    p = np.asarray(pores.filter(ImageFilter.GaussianBlur(1)), np.float32) / 255
    return mix(img, hexc('#a8936f'), p * 0.55)

def cafedot():
    im = Image.new('RGB', (W * 2, H * 2), '#e3c9b8'); d = ImageDraw.Draw(im)
    step = 96
    for j, y in enumerate(range(0, H * 2 + step, step)):
        for x in range((j % 2) * step // 2, W * 2 + step, step):
            d.ellipse([x - 17, y - 17, x + 17, y + 17], fill='#fffaf4')
    return np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) * (0.96 + noise(500, 131, 2)[..., None] * 0.08)

def croc():
    """embossed croc-leather scales in deep forest green"""
    r = np.random.default_rng(141)
    pts = np.stack([r.random(420) * W, r.random(420) * H], 1)
    gy, gx = np.mgrid[0:H:2, 0:W:2]
    from numpy.linalg import norm
    best = np.full(gx.shape, 1e9); second = np.full(gx.shape, 1e9)
    for px, py in pts:
        dd = np.hypot((gx - px) * 1.0, (gy - py) * 1.4)
        second = np.where(dd < best, best, np.minimum(second, dd)); best = np.minimum(best, dd)
    edge = np.clip((second - best) / 10, 0, 1)
    e = np.asarray(Image.fromarray((edge * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
    shade = np.asarray(Image.fromarray((np.clip(best / 30, 0, 1) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
    base = mix(hexc('#1f3b2e'), hexc('#2f5644'), 1 - shade)
    return mix(hexc('#0f1f17'), base, e)

def linen():
    """thin olive pinstripes on woven oat"""
    weave = noise(6, 151, 2) * 0.5 + noise(3, 152, 1) * 0.5
    img = mix(hexc('#ebe3d3'), hexc('#d8cdb7'), weave)
    stripe = ((xx % 46) < 5).astype(np.float32)
    return mix(img, hexc('#6b6f4e'), stripe * 0.85)

PRINTS = {
    'carrara': lambda: marble('#efede8', '#8c8f94', '#c3c5c8', 1),
    'nerogold': lambda: marble('#151515', '#c9a25a', '#4a4239', 3, angle=0.7, warp=10),
    'rosequartz': lambda: marble('#f1d9d6', '#fbf2ef', '#d7a9a6', 5, angle=1.1, sharp=8),
    'tortoise': tortoise,
    'leopard': leopard,
    'wavecheck': wavecheck,
    'fernline': leaves,
    'pearl': pearl,
    'toile': toile,
    'sagemarble': lambda: marble('#dfe5dc', '#7d9180', '#b5c2b4', 9, angle=0.6, sharp=9),
    'zebra': zebra,
    'bloom': bloom,
    'dusk': dusk,
    'travertine': travertine,
    'cafedot': cafedot,
    'croc': croc,
    'linen': lambda: linen(),
}

if __name__ == '__main__':
    sys.path.insert(0, __import__('os').path.dirname(__file__))
    from prints_r4 import R4
    PRINTS.update(R4)
    out = sys.argv[1]
    for k, f in PRINTS.items():
        if len(sys.argv) > 2 and k not in sys.argv[2:]: continue
        a = np.clip(f(), 0, 255).astype(np.uint8)
        Image.fromarray(a).save(f'{out}/{k}.png')
        print(k)
