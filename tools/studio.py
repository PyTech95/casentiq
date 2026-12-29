"""Puts a rendered case (RGBA, 640x960) on a soft studio backdrop with a floor shadow, like a product photo.
    python3 tools/studio.py IN.png OUT.webp '#hex' [light|dark]"""
import sys
import numpy as np
from PIL import Image, ImageFilter

def tone(hex_, keep):
    c = np.array([int(hex_[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
    return c * keep + np.array([244, 241, 236], np.float32) * (1 - keep)

def studio(src, hue, keep=0.28, k=0.8):
    raw = (src if isinstance(src, Image.Image) else Image.open(src)).convert('RGBA'); w, h = raw.size
    sm = raw.resize((int(w * k), int(h * k)), Image.LANCZOS)
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); im.paste(sm, ((w - sm.width) // 2 - 8, int(h * 0.07)) if k < 1 else (0, 0))
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    top, bottom = tone(hue, keep * 0.8), tone(hue, keep * 1.5) * 0.93
    t = np.clip((yy / h - 0.15) / 0.85, 0, 1)[..., None] ** 1.4
    bg = top + (bottom - top) * t
    light = np.exp(-(((xx - w * 0.3) / (w * 0.9)) ** 2 + ((yy - h * 0.15) / (h * 0.8)) ** 2))[..., None]
    bg = bg * (0.93 + 0.1 * light)
    vig = 1 - 0.1 * ((((xx - w / 2) / w) ** 2 + ((yy - h / 2) / h) ** 2) * 2)[..., None]
    bg = np.clip(bg * vig + np.random.default_rng(1).normal(0, 1.6, (h, w, 1)), 0, 255)
    base = Image.fromarray(bg.astype(np.uint8)).convert('RGBA')
    a = np.asarray(im)[..., 3]
    ys, xs = np.nonzero(a > 10)
    # contact shadow under the case and a soft cast shadow to the lower right
    sh = Image.new('L', (w, h), 0)
    cast = Image.fromarray(a).filter(ImageFilter.GaussianBlur(22))
    sh.paste(cast, (34, 42))
    floor = Image.new('L', (w, h), 0); fy = ys.max() if len(ys) else h - 40
    from PIL import ImageDraw
    ImageDraw.Draw(floor).ellipse([xs.min() - 10, fy - 18, xs.max() + 30, fy + 22], fill=200)
    floor = floor.filter(ImageFilter.GaussianBlur(16))
    s = np.maximum(np.asarray(sh, np.float32) * 0.75, np.asarray(floor, np.float32) * 0.5) / 255
    shade = Image.fromarray((np.asarray(base, np.float32)[..., :3] * (1 - s[..., None] * 0.6)).astype(np.uint8)).convert('RGBA')
    shade.alpha_composite(im)
    return shade.convert('RGB')

if __name__ == '__main__':
    studio(sys.argv[1], sys.argv[3]).save(sys.argv[2], quality=84)
