#!/usr/bin/env python3
"""Joins demo/src into one file, demo/index.html, that opens offline with no server."""
import base64, pathlib
root = pathlib.Path(__file__).parent; src = root / 'src'
DEV, LAT = 'U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122'
faces = [('Mukta', w, f'mukta-{s}-{w}-normal', r) for w in ('400', '700') for s, r in (('devanagari', DEV), ('latin', LAT))]
faces += [('Anek Devanagari', '100 800', f'anek-devanagari-{s}-wght-normal', r) for s, r in (('devanagari', DEV), ('latin', LAT))]
css = ''.join("@font-face{font-family:'%s';font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}\n" % (n, w, base64.b64encode((src / 'fonts' / (f + '.woff2')).read_bytes()).decode(), r) for n, w, f, r in faces)
html = (src / 'index.html').read_text()
html = html.replace('/*FONTS*/', css).replace('/*CSS*/', (src / 'styles.css').read_text())
html = html.replace('/*JS*/', '\n'.join((src / f).read_text() for f in ('data.js', 'art.js', 'app.js')))
(root / 'index.html').write_text(html); print('demo/index.html', len(html) // 1024, 'KB')
