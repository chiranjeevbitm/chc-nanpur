/* Drawn faces and scenes, so the demo needs no photos of real people. */
const SKIN = ['#c98d62', '#b57a50', '#9c6540', '#d9a077', '#86532f'];
const HAIR = ['#1f1618', '#2b1d1a', '#15121a', '#3a3036'];
const dark = (h, k = .82) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
function bust(p, o = {}) {
  const n = o.other ? p.n + 7 : p.n, s = SKIN[(n * 7 + 3) % 5], h = HAIR[n % 4], sh = dark(s), f = p.g === 'f', wide = (n % 3) - 1;
  if (p.g === '-') return `<path d="M6 100C8 78 28 71 42 68h16c14 3 34 10 36 32Z" fill="#fff"/><path d="M36 69l14 31 14-31" fill="#2d2a6e"/>${p.cat === 'doc' ? '<path d="M34 71c-3 12 1 20 9 21M66 71c4 12 2 18-2 22" fill="none" stroke="#211a3a" stroke-width="2.6"/><circle cx="64" cy="94" r="3.6" fill="#211a3a"/>' : ''}<circle cx="50" cy="38" r="25" fill="#2d2a6e"/><text x="50" y="47" text-anchor="middle" font-family="Anek Devanagari,sans-serif" font-weight="700" font-size="25" fill="#fff">${esc(initials(p))}</text>`;
  const U = { doc: ['#ffffff', ['#4d7ea8', '#a8476a', '#4b8a6a'][n % 3]], nur: ['#eef4fb', '#2d6cb0'], anm: ['#ffffff', '#2456a6'], tec: ['#ffffff', '#5a8f7a'], bpm: [['#7b5ea7', '#3f7f8c', '#b0563e', '#46618f'][n % 4], '#fff'], off: [['#c9a24a', '#8a4f6d'][n % 2], '#fff'], sup: ['#4a6b8a', '#e9a63a'] }[p.cat] || ['#7b5ea7', '#fff'];
  let g = '';
  if (f) g += n % 2 ? `<path d="M29 42C24 12 76 12 71 42c2 14 5 24 3 34H26c-2-10 1-20 3-34Z" fill="${h}"/>` : `<circle cx="50" cy="13" r="8" fill="${dark(h, .8)}"/><path d="M30 44C26 12 74 12 70 44l-3 14H33Z" fill="${h}"/>`;
  g += `<path d="M41 50h18v20c0 8-18 8-18 0Z" fill="${sh}"/>`;
  g += `<path d="M5 102C7 79 26 73 41 67c3 7 15 7 18 0 15 6 34 12 36 35Z" fill="${U[0]}"/>`;
  if (p.cat === 'doc' || p.cat === 'tec') g += `<path d="M41 67c3 7 15 7 18 0l4 3-13 32-13-32Z" fill="${U[1]}"/><path d="M37 70l13 32M63 70L50 102" stroke="${dark('#e6e6ee', .9)}" stroke-width="1.6" fill="none"/>`;
  if (p.cat === 'doc') g += `<path d="M33 71c-4 14 1 20 8 21M67 71c4 12 2 16-2 20" fill="none" stroke="#211a3a" stroke-width="2.4"/><circle cx="64" cy="92" r="3.4" fill="#211a3a"/>`;
  if (p.cat === 'nur') g += `<path d="M41 67l9 14 9-14" fill="none" stroke="${U[1]}" stroke-width="3"/><rect x="66" y="84" width="13" height="8" rx="1.5" fill="${U[1]}"/>`;
  if (p.cat === 'anm') g += f ? `<path d="M41 67c3 7 15 7 18 0l4 2-13 15-13-15Z" fill="${U[1]}"/><path d="M64 69C74 74 40 90 26 102h16c12-10 36-20 30-30Z" fill="${U[1]}"/>` : `<path d="M41 67l9 13 9-13" fill="none" stroke="${U[1]}" stroke-width="3.4"/>`;
  if (['bpm', 'off', 'sup'].includes(p.cat)) g += f ? `<path d="M41 67c3 7 15 7 18 0l3 2-12 13-12-13Z" fill="${sh}"/><path d="M62 69c12 6-22 20-40 33h15c14-12 40-20 33-30Z" fill="${dark(U[0], .72)}"/>` : `<path d="M41 67l9 10 9-10 4 3-9 13-4-4-4 4-9-13Z" fill="${dark(U[0], .8)}"/><path d="M50 80v22" stroke="${dark(U[0], .72)}" stroke-width="1.5"/>`;
  if (p.cat === 'sup') g += `<rect x="64" y="85" width="14" height="4" rx="1" fill="${U[1]}"/>`;
  g += `<ellipse cx="31.5" cy="42" rx="3.6" ry="5.4" fill="${sh}"/><ellipse cx="68.5" cy="42" rx="3.6" ry="5.4" fill="${sh}"/>`;
  g += `<path d="M${32 - wide} 36C32 16 68 16 ${68 + wide} 36c1 15-7 27-18 27s-19-12-18-27Z" fill="${s}"/><path d="M60 20c10 4 9 14 8 22-1 12-8 21-18 21 9-5 14-14 14-26 0-8-1-13-4-17Z" fill="${sh}" opacity=".35"/>`;
  g += f ? `<path d="M30 43C27 15 45 13 50 14c6-1 23 1 20 29-2-11-9-19-20-21-11 2-18 10-20 21Z" fill="${h}"/>`
    : n % 3 ? `<path d="M30 38C26 12 44 10 54 12c16 0 19 14 16 26-1-7-4-11-10-13-10 3-20 1-25 3-3 3-4 6-5 10Z" fill="${h}"/>` : `<path d="M30 37C28 13 42 11 50 11s22 2 20 26c-2-8-4-13-9-14-7-2-16-2-22 0-5 1-7 6-9 14Z" fill="${h}"/>`;
  g += `<path d="M37 37q5-3.4 9-.6M54 36.4q4-2.8 9 .6" stroke="${h}" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="42" cy="42" rx="2.1" ry="2.5" fill="#1c1420"/><ellipse cx="58" cy="42" rx="2.1" ry="2.5" fill="#1c1420"/><path d="M50 43q-2.6 6 .8 7" stroke="${dark(s, .7)}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  if (f) g += `<path d="M44 55q6 5 12 0-6-2.4-12 0Z" fill="#a33b45"/>` + (n % 3 ? `<circle cx="50" cy="31" r="1.7" fill="#b3123f"/>` : '');
  else g += `<path d="M44.5 55q5.5 4 11 0" stroke="#7a3532" stroke-width="2" fill="none" stroke-linecap="round"/>` + (n % 2 ? `<path d="M42 52.6q8-4.6 16 0-8 .6-16 0Z" fill="${h}"/>` : '');
  if (n % 5 === 1) g += `<g fill="none" stroke="#211a3a" stroke-width="1.6"><rect x="35.5" y="38" width="12.5" height="9" rx="3.6"/><rect x="52" y="38" width="12.5" height="9" rx="3.6"/><path d="M48 41h4"/></g>`;
  return g;
}
const catOf = id => CATS.find(c => c.id === id) || CATS[0];
const face = (p, cls = '') => `<svg class="face ${cls}" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="100" fill="${catOf(p.cat).c}"/>${bust(p)}</svg>`;
const faceG = (p, x, y, r, ring = '#fff', dim) => `<g transform="translate(${x - r} ${y - r}) scale(${r / 50})"${dim ? ' opacity=".45"' : ''}><circle cx="50" cy="50" r="57" fill="${ring}"/><g clip-path="url(#cc)"><rect width="100" height="100" fill="${catOf(p.cat).c}"/>${bust(p)}</g></g>`;
/* A selfie: same face, held closer, with a room or field behind it */
function selfie(p, m = {}) {
  if (m.url) return `<img class="selfie" src="${esc(m.url)}" alt="">`;
  const field = m.verdict === 'field', t = ((p.n * 5) % 9) - 4, other = m.flags && m.flags.includes('face');
  const bg = field ? `<rect width="100" height="125" fill="#bfe0ee"/><circle cx="82" cy="20" r="9" fill="#fff2b8"/><path d="M0 72q26-12 52-2t48-4v59H0Z" fill="#7fae5d"/><path d="M0 88q40-10 100 2v35H0Z" fill="#5f9148"/><path d="M12 74V44" stroke="#6b4a2c" stroke-width="3"/><circle cx="12" cy="40" r="13" fill="#4b7f3d"/>`
    : `<rect width="100" height="125" fill="${['#e9dfc9', '#d5e2dd', '#e4d8e2'][p.n % 3]}"/><rect y="84" width="100" height="41" fill="${['#c98f5b', '#6f9c94', '#9a7da6'][p.n % 3]}"/><rect x="${p.n % 2 ? 66 : 8}" y="12" width="26" height="34" fill="#fff"/><rect x="${p.n % 2 ? 69 : 11}" y="15" width="20" height="28" fill="#a9d3e6"/><path d="M${p.n % 2 ? 79 : 21} 15v28M${p.n % 2 ? 69 : 11} 29h20" stroke="#fff" stroke-width="2"/>`;
  return `<svg class="selfie" viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${bg}<g transform="translate(-14 18) rotate(${t} 64 60) scale(1.28)">${bust(p, { other })}</g></svg>`;
}
/* Plan-view circle. Units are metres, north is up. */
const xy = (d, deg) => [d * Math.sin(deg * Math.PI / 180), -d * Math.cos(deg * Math.PI / 180)];
function ground(R, ext) {
  const tree = (x, y, r) => `<circle cx="${x + 1}" cy="${y + 1.4}" r="${r}" fill="#211a3a" opacity=".13"/><circle cx="${x}" cy="${y}" r="${r}" fill="#6fa35a"/><circle cx="${x - r * .25}" cy="${y - r * .3}" r="${r * .55}" fill="#8bbb70"/>`;
  return `<rect x="${-ext}" y="${-ext}" width="${ext * 2}" height="${ext * 2}" fill="#e9e4ef"/>
  <circle r="${R}" fill="#ffd45c"/><circle r="${R}" fill="none" stroke="#211a3a" stroke-width=".9" stroke-dasharray="3 2.2"/>
  ${R > 34 ? `<circle r="${R / 2}" fill="none" stroke="#211a3a" stroke-width=".35" opacity=".35"/>` : ''}
  <path d="M-3 ${ext}L-3 10H3L3 ${ext}Z" fill="#fff" opacity=".85"/>
  <g><path d="M-19-10h40v22h-40z" fill="#211a3a" opacity=".16"/><path d="M-21-13h40v23h-40z" fill="#fff"/><path d="M-21-13h40v5h-40z" fill="#c81d5b"/><path d="M-6-4H4V6H-6z" fill="#e9e4ef"/><path d="M8-1h7M11.5-4.500v7" stroke="#c81d5b" stroke-width="2.200"/></g>
  ${tree(-34, 22, 5)}${tree(33, -26, 6)}${tree(30, 28, 4)}${tree(-ext + 14, -ext + 18, 8)}${tree(ext - 16, ext - 26, 7)}${tree(ext - 12, -ext + 34, 6)}`;
}
/* Mithila-style border: fish, lotus and leaf in line work */
const border = (cls = '') => `<svg class="border ${cls}" aria-hidden="true" height="44" width="100%"><rect width="100%" height="44" fill="#211a3a"/><rect width="100%" height="44" fill="url(#mith)"/></svg>`;
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><clipPath id="cc"><circle cx="50" cy="50" r="50"/></clipPath>
<pattern id="mith" width="150" height="44" patternUnits="userSpaceOnUse"><path d="M0 3h150M0 41h150" stroke="#f6b51e" stroke-width="1.500"/><path d="M0 7l5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5" fill="none" stroke="#c81d5b" stroke-width="1.300"/>
<g fill="none" stroke="#f6b51e" stroke-width="1.500"><path fill="#c81d5b" d="M12 26c10-11 28-11 38 0-10 11-28 11-38 0Z"/><path d="M50 26l12-8c-3 5-3 11 0 16Z" fill="#f6b51e"/><circle cx="21" cy="24" r="1.800" fill="#fff" stroke="none"/><path d="M28 19q4 7 0 14M34 18q4 8 0 16M40 20q3 6 0 12"/></g>
<g stroke="#f6b51e" stroke-width="1.300" fill="#fff"><path d="M105 36c-16-2-20-10-21-15 9 0 16 5 21 15Z" fill="#c81d5b"/><path d="M105 36c16-2 20-10 21-15-9 0-16 5-21 15Z" fill="#c81d5b"/><path d="M105 36c-9-6-10-15-6-20 5 4 7 12 6 20Z"/><path d="M105 36c9-6 10-15 6-20-5 4-7 12-6 20Z"/><path d="M105 36c-4-9-3-17 0-22 3 5 4 13 0 22Z" fill="#f6b51e"/></g><circle cx="138" cy="27" r="3" fill="#f6b51e"/><circle cx="73" cy="27" r="2.500" fill="#c81d5b"/></pattern></defs></svg>`;
/* Home picture: the health centre inside its 50 m circle */
function scene(staff) {
  const by = id => staff.find(s => s.id === id) || staff[0];
  const pin = (id, x, y, r = 34, out) => { const p = by(id); return `<ellipse cx="${x}" cy="${y + 2}" rx="${r * .5}" ry="${r * .15}" fill="#211a3a" opacity=".28"/><path d="M${x - r * .5} ${y - r * .95}L${x} ${y}L${x + r * .5} ${y - r * .95}Z" fill="${out ? '#8d86a0' : '#fff'}"/>${faceG(p, x, y - r * 1.75, r * .9, out ? '#8d86a0' : '#fff')}<g transform="translate(${x + r * .72} ${y - r * 2.45})"><circle r="${r * .34}" fill="${out ? '#bf2743' : '#1c7a4a'}"/><path d="${out ? 'M-4-4L4 4M4-4L-4 4' : 'M-5 0L-1.500 4L5-4'}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></g>`; };
  const win = (x, y) => `<rect x="${x}" y="${y}" width="44" height="52" fill="#2d2a6e"/><path d="M${x} ${y}h44v18L${x} ${y + 40}Z" fill="#5a62ad"/><path d="M${x + 22} ${y}v52M${x} ${y + 26}h44" stroke="#fff" stroke-width="4"/><rect x="${x - 5}" y="${y + 52}" width="54" height="6" fill="#d9d2e2"/>`;
  const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0C-2-60-4-110 6-160l9 2C6-110 8-50 9 0Z" fill="#7b4c2e"/><g fill="#3f7d4a"><path d="M10-160C-20-196-62-190-80-160c30-12 60-10 90 0Z"/><path d="M10-160C36-200 84-194 98-158c-30-14-58-12-88-2Z"/><path d="M10-160C-24-172-60-150-66-114c20-26 44-40 76-46Z"/><path d="M10-160c34-8 66 14 70 50-20-28-42-42-70-50Z"/></g><path d="M10-160C0-196 4-216 26-232c0 26-2 50-16 72Z" fill="#5a9a5c"/></g>`;
  return `<svg class="scene" viewBox="0 0 1200 520" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${L('The health centre inside a 50 metre circle, with staff standing in it', '50 मीटर के घेरे में स्वास्थ्य केंद्र और उसमें खड़े कर्मी')}">
  <path d="M0 236q160-60 340-24t330-14 300 6 230 10v306H0Z" fill="#eaa015"/><path d="M0 262q240-34 600-14t600-4v276H0Z" fill="#7fae5d"/><path d="M0 300q300-26 620-10t580 2v228H0Z" fill="#96c070"/>
  ${palm(168, 300, .86)}${palm(1058, 304, 1)}
  <ellipse cx="600" cy="398" rx="500" ry="112" fill="#211a3a" opacity=".12"/><ellipse cx="600" cy="390" rx="500" ry="112" fill="#ffd45c"/><ellipse cx="600" cy="390" rx="500" ry="112" fill="none" stroke="#211a3a" stroke-width="5" stroke-dasharray="20 13"/><ellipse cx="600" cy="390" rx="330" ry="72" fill="none" stroke="#211a3a" stroke-width="1.500" opacity=".3"/>
  <path d="M556 372h88l70 130H486Z" fill="#f3ead2"/>
  <path d="M330 374h560l40 14H350Z" fill="#211a3a" opacity=".2"/>
  <rect x="330" y="176" width="540" height="198" fill="#fff"/><path d="M790 176h80v198h-80Z" fill="#e3dcea"/><rect x="316" y="160" width="568" height="22" fill="#c81d5b"/><rect x="316" y="178" width="568" height="7" fill="#8f1240"/><rect x="330" y="348" width="540" height="26" fill="#2d2a6e"/>
  ${win(358, 236)}${win(430, 236)}${win(728, 236)}${win(804, 236)}
  <rect x="506" y="112" width="188" height="262" fill="#fff"/><path d="M670 112h24v262h-24Z" fill="#e3dcea"/><rect x="494" y="98" width="212" height="20" fill="#c81d5b"/><rect x="494" y="114" width="212" height="6" fill="#8f1240"/>
  <circle cx="600" cy="152" r="23" fill="#c81d5b"/><path d="M600 139v26M587 152h26" stroke="#fff" stroke-width="8"/>
  <rect x="478" y="186" width="244" height="50" fill="#2d2a6e"/><text x="600" y="207" text-anchor="middle" fill="#fff" font-family="Anek Devanagari,sans-serif" font-weight="600" font-size="17">सामुदायिक स्वास्थ्य केंद्र, नानपुर</text><text x="600" y="227" text-anchor="middle" fill="#ffd45c" font-family="Anek Devanagari,sans-serif" font-weight="600" font-size="14">Community Health Centre, Nanpur</text>
  <rect x="546" y="252" width="108" height="122" fill="#2d2a6e"/><path d="M552 258h45v116h-45zM603 258h45v116h-45z" fill="#5a62ad"/><path d="M552 258h45v40l-45 40zM603 258h45v40l-45 40z" fill="#7e86cb"/>
  <path d="M536 374h128v8H536zM526 382h148v8H526z" fill="#d9d2e2"/>
  <g transform="translate(906 322)"><ellipse cx="62" cy="62" rx="74" ry="9" fill="#211a3a" opacity=".22"/><path d="M0 8h86v50H0zM86 20h20l20 20v18H86z" fill="#fff"/><path d="M92 25h12l14 15H92z" fill="#5a62ad"/><path d="M0 38h126v8H0z" fill="#c81d5b"/><path d="M36 14v18M27 23h18" stroke="#c81d5b" stroke-width="6"/><rect x="60" y="2" width="16" height="6" fill="#2d2a6e"/><g fill="#211a3a"><circle cx="24" cy="60" r="11"/><circle cx="100" cy="60" r="11"/></g><g fill="#cfc8da"><circle cx="24" cy="60" r="4.500"/><circle cx="100" cy="60" r="4.500"/></g></g>
  ${pin('sk', 250, 430, 38)}${pin('sj', 392, 470, 42)}${pin('dr', 806, 474, 42)}${pin('rk', 962, 440, 36)}${pin('fa', 1140, 476, 34, 1)}
  <g transform="translate(600 500)"><rect x="-58" y="-17" width="116" height="32" rx="16" fill="#211a3a"/><text y="6" text-anchor="middle" fill="#fff" font-family="Mukta,sans-serif" font-weight="700" font-size="18">${L('50 metres', '50 मीटर')}</text></g></svg>`;
}
