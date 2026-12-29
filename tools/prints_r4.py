"""Round 4 prints: thirty more original Casentiq designs. Imported by tools/prints.py."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from prints import W, H, noise, mix, hexc, marble, xx, yy

S = 2  # supersample for drawn shapes

def canvas(bg):
    im = Image.new('RGB', (W * S, H * S), bg); return im, ImageDraw.Draw(im)

def done(im, grain=0.06, seed=1):
    a = np.asarray(im.resize((W, H), Image.LANCZOS), np.float32)
    return a * (1 - grain / 2 + noise(400, seed, 2)[..., None] * grain)

def ramp(t, stops):
    img = np.zeros((H, W, 3), np.float32)
    for (a, ca), (b, cb) in zip(stops, stops[1:]):
        k = np.clip((t - a) / (b - a), 0, 1); sel = (t >= a) & (t <= b)
        img[sel] = mix(hexc(ca), hexc(cb), k)[sel]
    return img

def scatter(n, seed, minsep, margin=0):
    r = np.random.default_rng(seed); pts = []
    for _ in range(n * 40):
        if len(pts) >= n: break
        p = r.uniform(-margin, 1 + margin, 2) * [W * S, H * S]
        if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > (minsep * S) ** 2 for q in pts): pts.append(p)
    return pts, r

def flower(d, x, y, rr, petals, col, centre, rot=0.0, petal=0.55):
    for k in range(petals):
        a = rot + k * 2 * math.pi / petals
        cx, cy = x + math.cos(a) * rr * 0.62, y + math.sin(a) * rr * 0.62
        pr = rr * petal
        d.ellipse([cx - pr, cy - pr, cx + pr, cy + pr], fill=col)
    d.ellipse([x - rr * 0.28, y - rr * 0.28, x + rr * 0.28, y + rr * 0.28], fill=centre)

def rose(d, x, y, rr, dark, mid, light, r):
    d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=mid)
    for k in range(5):
        f = 1 - k * 0.17; a = r.uniform(0, 6.28)
        ox, oy = math.cos(a) * rr * 0.12, math.sin(a) * rr * 0.12
        d.arc([x + ox - rr * f, y + oy - rr * f, x + ox + rr * f, y + oy + rr * f], math.degrees(a), math.degrees(a) + 230, fill=dark if k % 2 else light, width=max(2, int(rr * 0.09)))

def leaf(d, x, y, L, ang, col, w=0.32):
    pts = []
    for t in np.linspace(0, 1, 14):
        pts.append((x + math.cos(ang) * L * t - math.sin(ang) * L * w * math.sin(t * math.pi), y + math.sin(ang) * L * t + math.cos(ang) * L * w * math.sin(t * math.pi)))
    for t in np.linspace(1, 0, 14):
        pts.append((x + math.cos(ang) * L * t + math.sin(ang) * L * w * math.sin(t * math.pi), y + math.sin(ang) * L * t - math.cos(ang) * L * w * math.sin(t * math.pi)))
    d.polygon(pts, fill=col)

def bow(d, x, y, s, col, knot):
    d.polygon([(x, y), (x - s, y - s * 0.6), (x - s * 0.9, y + s * 0.55)], fill=col)
    d.polygon([(x, y), (x + s, y - s * 0.6), (x + s * 0.9, y + s * 0.55)], fill=col)
    d.polygon([(x - s * 0.1, y), (x - s * 0.5, y + s * 1.3), (x - s * 0.2, y + s * 1.2)], fill=col)
    d.polygon([(x + s * 0.1, y), (x + s * 0.5, y + s * 1.3), (x + s * 0.2, y + s * 1.2)], fill=col)
    d.ellipse([x - s * 0.22, y - s * 0.22, x + s * 0.22, y + s * 0.22], fill=knot)

def heart(d, x, y, s, col, rot=0.0):
    pts = []
    for t in np.linspace(0, 2 * math.pi, 60):
        hx = 16 * math.sin(t) ** 3; hy = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        rx, ry = hx * math.cos(rot) - hy * math.sin(rot), hx * math.sin(rot) + hy * math.cos(rot)
        pts.append((x + rx * s / 16, y + ry * s / 16))
    d.polygon(pts, fill=col)

# ---------- marble and stone ----------
def turb(scale, seed, oct=6):
    r=np.random.default_rng(seed); out=np.zeros((H,W),np.float32); amp=1; tot=0
    for o in range(oct):
        gw,gh=max(2,int(W/scale*2**o)),max(2,int(H/scale*2**o))
        g=np.asarray(Image.fromarray((r.random((gh,gw))*255).astype(np.uint8)).resize((W,H),Image.BICUBIC),np.float32)/255
        out+=np.abs(g-.5)*2*amp; tot+=amp; amp*=0.5
    return out/tot
def stone(base, base2, vein, seed, angle=0.8, k=0.0075, T=4.5, p=0.35, strength=0.95, accent=None, dark=False):
    t = turb(520, seed, 6)
    u = (xx*math.cos(angle)+yy*math.sin(angle))*k + t*T
    v = np.abs(np.sin(u))                       # 0 at vein
    veins = 1 - np.clip(v / 0.5, 0, 1) ** p     # broad soft falloff with a sharp core
    core = 1 - np.clip(v / 0.05, 0, 1)
    t2 = turb(220, seed+3, 5)
    u2 = (xx*math.cos(angle-0.7)+yy*math.sin(angle-0.7))*k*2.2 + t2*T*1.4
    hair = (1 - np.clip(np.abs(np.sin(u2))/0.03,0,1)) * (noise(400, seed+4, 3) > .5)
    cloud = noise(800, seed+5, 6)
    img = mix(hexc(base), hexc(base2), np.clip(cloud*1.4-.25,0,1))
    img = mix(img, hexc(vein), np.clip(veins*0.55*strength,0,1))
    img = mix(img, hexc(vein), np.clip(core*strength,0,1))
    img = mix(img, hexc(vein), hair*0.5)
    if accent: img = mix(img, hexc(accent), core * (noise(150, seed+6, 3) > .55) * 0.9)
    return img * (0.975 + noise(30, seed+7, 3)[...,None]*0.05)

def emerald(): return stone('#0d3527','#1f5c45','#e7dfc8', 31, angle=0.95, p=0.55, strength=0.85)
def ivoryvein(): return stone('#f4efe7','#e2d9cb','#9a8b74', 41, angle=1.15, p=0.7, strength=0.8, accent='#b8935a')
def merlot(): return stone('#3b0e18','#5a1a28','#dcb8a6', 51, angle=0.55, p=0.6, strength=0.8)

def walnut():
    r = np.random.default_rng(63)
    t = turb(300, 61, 6)
    eyes = np.zeros((H, W), np.float32)
    for _ in range(90):
        cx, cy, rad = r.uniform(0, W), r.uniform(0, H), r.uniform(10, 45)
        eyes += np.exp(-((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * rad ** 2))
    fib = np.sin(yy * 0.05 + t * 14 + eyes * 6) * 0.5 + 0.5
    fine = np.sin(yy * 0.4 + t * 40) * 0.5 + 0.5
    v = np.clip(fib * 0.65 + fine * 0.15 + noise(90, 64, 4) * 0.35 - eyes * 0.35, 0, 1)
    img = ramp(v, [(0, '#2a160b'), (0.35, '#5a3520'), (0.65, '#8a5a34'), (0.85, '#b07a48'), (1, '#c99a66')])
    dots = (np.clip(eyes - 0.75, 0, 1) * 3)
    img = mix(img, hexc('#1a0d06'), np.clip(dots, 0, 0.85))
    return img * (0.95 + noise(6, 65, 2)[..., None] * 0.08)

# ---------- garden ----------
def midnightpeony():
    im, d = canvas('#18233f'); pts, r = scatter(26, 71, 190, 0.05)
    for x, y in pts:
        for a in r.uniform(0, 6.28, 2): leaf(d, x, y, r.uniform(110, 170) * S, a, '#22345c')
        rr = r.uniform(70, 110) * S
        for k, col in enumerate(('#2c4374', '#3a5590', '#4a68a8')):
            flower(d, x, y, rr * (1 - k * 0.25), 7, col, '#5e7cbc', rot=k * 0.4 + r.uniform(0, 1))
    return done(im.filter(ImageFilter.GaussianBlur(1.2)), seed=72)

def rosegarden():
    im, d = canvas('#f5e3e1'); pts, r = scatter(34, 81, 150, 0.05)
    for x, y in pts:
        for a in r.uniform(0, 6.28, 3): leaf(d, x, y, r.uniform(70, 110) * S, a, '#7c8f6a')
        tone = r.random()
        rose(d, x, y, r.uniform(48, 74) * S, '#8e1f33' if tone > .5 else '#b8485e', '#c8344c' if tone > .5 else '#e48a99', '#f3b4be', r)
    return done(im, seed=82)

def rosebud():
    im, d = canvas('#f8efe6'); pts, r = scatter(40, 91, 150, 0.03)
    for i, (x, y) in enumerate(pts):
        if i % 3 == 0: bow(d, x, y, 46 * S, '#d98a9b', '#c06a7d')
        else:
            leaf(d, x, y, 70 * S, r.uniform(0, 6.28), '#9aa784'); leaf(d, x, y, 60 * S, r.uniform(0, 6.28), '#9aa784')
            rose(d, x, y, 42 * S, '#a8455a', '#d9728a', '#f2c2cc', r)
    return done(im, seed=92)

def bluelace():
    im, d = canvas('#dfe7f2'); step = 300 * S
    for j in range(-1, H * S // step + 2):
        for i in range(-1, W * S // step + 2):
            cx, cy = i * step + (step // 2 if j % 2 else 0), j * step
            for k, rr in enumerate((130, 104, 78, 52, 26)):
                rr *= S; n = 18 + k * 2
                for t in range(n):
                    a = t * 2 * math.pi / n; px, py = cx + math.cos(a) * rr, cy + math.sin(a) * rr
                    s = (11 - k) * S
                    d.ellipse([px - s, py - s, px + s, py + s], outline='#5f7fae', width=2 * S)
                d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline='#8ea4c8', width=S)
            d.ellipse([cx - 12 * S, cy - 12 * S, cx + 12 * S, cy + 12 * S], fill='#5f7fae')
    return done(im, seed=102)

def paintedmeadow():
    im, d = canvas('#f2ede4'); pts, r = scatter(30, 111, 165, 0.05)
    for x, y in pts:
        for a in r.uniform(0, 6.28, 4):
            L = r.uniform(60, 120) * S; d.line([(x, y), (x + math.cos(a) * L, y + math.sin(a) * L)], fill='#5c7a5a', width=7 * S)
        col = ['#c2362f', '#2f5aa8', '#d9573f', '#3f6fc2'][r.integers(4)]
        rr = r.uniform(50, 80) * S
        for k in range(6):
            a = k * 1.047 + r.uniform(-.2, .2); L = rr * r.uniform(.8, 1.1)
            d.line([(x, y), (x + math.cos(a) * L, y + math.sin(a) * L)], fill=col, width=int(rr * 0.55))
        d.ellipse([x - rr * .2, y - rr * .2, x + rr * .2, y + rr * .2], fill='#f1c75a')
    return done(im.filter(ImageFilter.GaussianBlur(2.2)), grain=0.1, seed=112)

def ditsyblush():
    im, d = canvas('#f6d9dc'); pts, r = scatter(420, 121, 46, 0.02)
    for x, y in pts:
        flower(d, x, y, r.uniform(11, 17) * S, 5, ['#ffffff', '#e8909f', '#f5b8c2'][r.integers(3)], '#e0a740', rot=r.uniform(0, 6))
    return done(im, seed=122)

# ---------- patterns ----------
def dots(bg, cols, step, rad, seed, jitter=0.0, stagger=True):
    im, d = canvas(bg); r = np.random.default_rng(seed); s = step * S
    for j in range(-1, H * S // s + 2):
        for i in range(-1, W * S // s + 2):
            x = i * s + (s // 2 if stagger and j % 2 else 0) + r.uniform(-jitter, jitter) * s; y = j * s + r.uniform(-jitter, jitter) * s
            c = cols[r.integers(len(cols))]; rr = rad * S * (r.uniform(0.85, 1.15) if jitter else 1)
            d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=c)
    return im

def bubblegum(): return done(dots('#f7c6d4', ['#ee7fa3'], 150, 44, 131), seed=132)
def berrydot():
    im = dots('#f9dde4', ['#8c1d4a', '#e5739a'], 110, 22, 141, jitter=0.25); return done(im, seed=142)
def confettidot(): return done(dots('#f4efe7', ['#d9776a', '#e8b84f', '#7fa37a', '#6c8cc4', '#b48ac2'], 120, 26, 151, jitter=0.3), seed=152)
def frostblackdot(): return done(dots('#e9edf0', ['#141414'], 96, 17, 161), grain=0.04, seed=162)
def frostwhitedot():
    im = dots('#bfcbd4', ['#ffffff'], 96, 17, 171); return done(im, grain=0.04, seed=172)
def hollydot(): return done(dots('#1f4a35', ['#f4efe2', '#b8323a'], 104, 20, 181, jitter=0.18), seed=182)

def stripes(cols, widths, angle=0.0):
    u = xx * math.cos(angle) + yy * math.sin(angle); total = sum(widths)
    idx = np.zeros((H, W), np.int32); m = u % total; acc = 0
    for k, w in enumerate(widths): idx[(m >= acc) & (m < acc + w)] = k; acc += w
    pal = np.array([hexc(c) for c in cols], np.float32)
    return pal[idx] * weave()

def icecream(): return stripes(['#f4c6cc', '#f7eee2', '#7b4a34', '#f7eee2'], [90, 26, 60, 26])
def burgundystripe(): return stripes(['#f3ece2', '#6d1a2a'], [60, 34])
def sundaystripe(): return stripes(['#fbfaf6', '#c9d6e6'], [44, 44])

WEAVE = None
def weave():
    global WEAVE
    if WEAVE is None:
        a = (np.sin(xx * 1.9) * np.sin(yy * 1.9) * 0.5 + 0.5); WEAVE = (0.9 + a * 0.1 + (noise(5, 3, 2) - .5) * 0.08)[..., None]
    return WEAVE

def gingham(bg, c1, c2, size):
    a = ((xx // size) % 2).astype(np.float32); b = ((yy // size) % 2).astype(np.float32)
    w = hexc(bg); img = np.zeros((H, W, 3), np.float32) + w
    img = mix(img, hexc(c1), a * 0.55 + b * 0.55 - a * b * 0.1 * 0)
    img = mix(img, hexc(c2), a * b)
    return img * weave()

def blackgingham(): return gingham('#f3ecdf', '#8a857c', '#1d1b19', 64)
def bluegingham(): return gingham('#f7f7f4', '#9db6d9', '#3e66a8', 58)
def cranberrygingham(): return gingham('#f8f1ea', '#d98a8c', '#9b1c2c', 70)

def heritageplaid():
    base = np.zeros((H, W, 3), np.float32) + hexc('#1e3d2c')
    def band(u, period, off, w): return (((u + off) % period) < w).astype(np.float32)
    for u in (xx, yy):
        base = mix(base, hexc('#8e1b23'), band(u, 260, 0, 110) * 0.7)
        base = mix(base, hexc('#0f1f18'), band(u, 260, 140, 40) * 0.6)
        base = mix(base, hexc('#d9b45a'), band(u, 260, 200, 8) * 0.8)
        base = mix(base, hexc('#f1e9d8'), band(u, 130, 60, 4) * 0.5)
    twill = (((xx + yy) // 4) % 2).astype(np.float32)
    return base * (0.93 + twill[..., None] * 0.07) * weave()

def littlehearts():
    im, d = canvas('#f7efe6'); s = 120 * S
    for j in range(-1, H * S // s + 2):
        for i in range(-1, W * S // s + 2):
            heart(d, i * s + (s // 2 if j % 2 else 0), j * s, 22 * S, '#c42a35', rot=0.25 if (i + j) % 2 else -0.25)
    return done(im, seed=192)

def butter():
    n = noise(500, 201, 3)
    img = mix(hexc('#f5df8f'), hexc('#f9e9ad'), n)
    return img * (0.98 + noise(4, 202, 1)[..., None] * 0.04)

# ---------- animals and sky ----------
def blondetortoise():
    n = noise(240, 211, 4); m = noise(64, 212, 3)
    t = np.clip((n * 0.85 + m * 0.3 - 0.42) * 2.4, 0, 1)
    return ramp(t, [(0, '#f6e7c8'), (0.4, '#e3c48d'), (0.7, '#b98a4c'), (0.9, '#7a5228'), (1, '#4e3216')])

def fawnspot():
    base = mix(hexc('#a8683b'), hexc('#c38552'), noise(500, 221, 3))
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im); r = np.random.default_rng(222)
    for _ in range(700):
        x, y = r.uniform(0, W), r.uniform(0, H); w, h = r.uniform(8, 20), r.uniform(6, 14)
        d.ellipse([x - w, y - h, x + w, y + h], fill=255)
    m = np.asarray(im.filter(ImageFilter.GaussianBlur(2.5)), np.float32) / 255
    return mix(base, hexc('#f3e6d0'), m * 0.9)

def horseshoe():
    im, d = canvas('#ece3d3'); pts, r = scatter(36, 231, 150, 0.05)
    for x, y in pts:
        a = r.uniform(-0.6, 0.6); R = 44 * S
        d.arc([x - R, y - R, x + R, y + R], 160 + math.degrees(a), 380 + math.degrees(a), fill='#6b4a2e', width=16 * S)
        for k in range(6):
            t = math.radians(215 + k * 22 + math.degrees(a)) - math.pi
            px, py = x + math.cos(t) * R, y + math.sin(t) * R
            d.ellipse([px - 3 * S, py - 3 * S, px + 3 * S, py + 3 * S], fill='#ece3d3')
    for x, y in scatter(60, 233, 90)[0]:
        d.regular_polygon((x, y, 7 * S), 4, rotation=45, fill='#b8925e')
    return done(im, seed=234)

def swanlake():
    im, d = canvas('#cfdde6'); pts, r = scatter(16, 241, 250, 0.05)
    for x, y in pts:
        f = -1 if r.random() < .5 else 1; s = r.uniform(1.2, 1.5) * S
        d.ellipse([x - 70 * s, y - 26 * s, x + 70 * s, y + 30 * s], fill='#fbfaf7')
        d.polygon([(x + f * 40 * s, y - 10 * s), (x + f * 90 * s, y - 50 * s), (x + f * 60 * s, y)], fill='#fbfaf7')
        neck = [(x - f * (50 - 8 * math.sin(t * 3)) * s, y - t * 90 * s) for t in np.linspace(0, 1, 20)]
        d.line(neck, fill='#fbfaf7', width=int(14 * s))
        hx, hy = neck[-1]; d.ellipse([hx - 12 * s, hy - 10 * s, hx + 12 * s, hy + 10 * s], fill='#fbfaf7')
        d.polygon([(hx - f * 10 * s, hy - 2 * s), (hx - f * 30 * s, hy + 6 * s), (hx - f * 8 * s, hy + 8 * s)], fill='#d8893b')
        d.arc([x - 90 * s, y + 20 * s, x + 90 * s, y + 50 * s], 10, 170, fill='#9fb6c6', width=int(4 * s))
        if r.random() < .4: bow(d, x + f * 10 * s, y - 50 * s, 16 * s, '#e29aa8', '#c97586')
    return done(im, seed=242)

def starlit():
    im, d = canvas('#1d2440'); r = np.random.default_rng(251)
    for _ in range(260):
        x, y, s = r.uniform(0, W * S), r.uniform(0, H * S), r.uniform(4, 16) * S
        d.polygon([(x, y - s), (x + s * .25, y - s * .25), (x + s, y), (x + s * .25, y + s * .25), (x, y + s), (x - s * .25, y + s * .25), (x - s, y), (x - s * .25, y - s * .25)], fill=['#e8c77a', '#f3ead2'][r.integers(2)])
    return done(im, seed=252)

R4 = {
 'emerald': emerald, 'ivoryvein': ivoryvein, 'merlot': merlot, 'walnut': walnut,
 'midnightpeony': midnightpeony, 'rosegarden': rosegarden, 'rosebud': rosebud, 'bluelace': bluelace, 'paintedmeadow': paintedmeadow, 'ditsyblush': ditsyblush,
 'bubblegum': bubblegum, 'icecream': icecream, 'blackgingham': blackgingham, 'bluegingham': bluegingham, 'littlehearts': littlehearts, 'butter': butter,
 'blondetortoise': blondetortoise, 'fawnspot': fawnspot, 'horseshoe': horseshoe, 'starlit': starlit,
 'frostblackdot': frostblackdot, 'frostwhitedot': frostwhitedot,
 'cranberrygingham': cranberrygingham, 'heritageplaid': heritageplaid, 'hollydot': hollydot,
 'swanlake': swanlake, 'burgundystripe': burgundystripe, 'sundaystripe': sundaystripe, 'confettidot': confettidot, 'berrydot': berrydot,
}
