#!/usr/bin/env python3
"""Joins demo/src into one file, demo/index.html, that opens offline with no server."""
import base64, json, pathlib
root = pathlib.Path(__file__).parent; src = root / 'src'
DEV, LAT = 'U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122'
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
faces = [('Geist', '100 900', 'geist-latin-wght-normal', LAT)] + [('Plex Deva', w, f'ibm-plex-sans-devanagari-devanagari-{w}-normal', DEV) for w in ('400', '500', '600')]
css = ''.join("@font-face{font-family:'%s';font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}\n" % (n, w, b64(src / 'fonts' / (f + '.woff2')), r) for n, w, f, r in faces)
data = 'const IMG64=%s;\nconst HERO=%s;\n' % (json.dumps({k: b64(src / 'img' / (k + '.webp')) for k in ('hero', 'top', 'far')}), (src / 'img' / 'hero.json').read_text())
html = (src / 'index.html').read_text()
html = html.replace('/*FONTS*/', css).replace('/*CSS*/', (src / 'styles.css').read_text())
html = html.replace('/*JS*/', data + '\n'.join((src / f).read_text() for f in ('data.js', 'art.js', 'app.js')))
(root / 'index.html').write_text(html); print('demo/index.html', len(html) // 1024, 'KB')
