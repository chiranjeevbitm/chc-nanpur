"""Adds distance haze and saves the web images. python finish.py <render dir> <img dir>"""
import sys, pathlib, numpy as np
from PIL import Image, ImageFilter
a, b = map(pathlib.Path, sys.argv[1:3]); b.mkdir(exist_ok=True)
im = np.asarray(Image.open(a / 'hero.png').convert('RGB')).astype('f4'); h, w, _ = im.shape
t = np.clip(1 - np.arange(h) / (h * .52), 0, 1)[:, None, None] ** 1.5 * .38; im = im * (1 - t) + np.array([214, 222, 226]) * t
rng = np.random.default_rng(1); im = np.clip(im + rng.normal(0, 1.6, (h, w, 1)), 0, 255)
Image.fromarray(im.astype('u1')).save(b / 'hero.webp', quality=80, method=6)
for k, q in (('top', 74), ('far', 70)): Image.open(a / (k + '.png')).convert('RGB').save(b / (k + '.webp'), quality=q, method=6)
(b / 'hero.json').write_text((lambda d: __import__('json').dumps({**d, 'h': round(1000 * h / w, 1)}, separators=(',', ':')))(__import__('json').loads((a / 'hero.json').read_text())))
for f in sorted(b.iterdir()): print(f.name, f.stat().st_size // 1024, 'KB')
