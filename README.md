# CHC Nanpur attendance

Selfie and location attendance for the staff of CHC Nanpur, in Hindi and English.
**Status: demo for review. No real system has been built yet.**

- [`demo/index.html`](demo/index.html): the interactive demo. One file, opens in any browser, works offline.
- [`docs/research.md`](docs/research.md): staffing, similar systems, architecture, and open decisions.

## Using the demo

Open the file and choose **Start the guided walkthrough** (14 steps), or log in yourself.
The password for everyone is `nanpur123`.

| Role | Phone |
|---|---|
| Staff (ANM) | 5550000115 |
| Reviewer (Block Health Manager) | 5550000126 |
| In-charge and admin | 5550000101 |

All staff except Dr. Deepak Kumar are made up. Anything entered stays in that browser.

## Changing the demo

GitHub Pages should serve the branch `demo` from `/ (root)`, so each push there updates the live demo.

Edit the files in `demo/src`, then run `python3 demo/build.py` to rebuild `demo/index.html`.
Fonts are Geist and IBM Plex Sans Devanagari, under the SIL Open Font License (`demo/src/fonts`).

Avatars are initials, with one colour per department. No photos of people are used.
The aerial pictures are computer renders of an invented building, not the real CHC. To redo them, `pip install bpy pillow`, run
`demo/render/site.py` for `hero`, `top` and `far`, then `demo/render/finish.py`.
