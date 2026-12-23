/* Avatars are initials on a department colour. Maps use a rendered illustration of a health centre, not a survey. */
const catOf = id => CATS.find(c => c.id === id) || CATS[0];
const face = (p, cls = '') => `<span class="face ${cls}" style="--c:${catOf(p.cat).c}" aria-hidden="true"><b>${initials(p)}</b></span>`;
const faceG = (p, x, y, r, ring = '#fff', txt) => `<circle cx="${x}" cy="${y}" r="${r * 1.16}" fill="${ring}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${catOf(p.cat).c}"/><text x="${x}" y="${y + r * .31}" text-anchor="middle" font-size="${r * .86}" font-weight="600" fill="#fff">${txt || initials(p)}</text>`;
const SRC = {}; for (const k in IMG64) SRC[k] = URL.createObjectURL(new Blob([Uint8Array.from(atob(IMG64[k]), c => c.charCodeAt(0))], { type: 'image/webp' }));

/* Status icons, 16 px grid */
const SI = { P: '<path d="M4.500 8.300l2.400 2.400 4.700-5.200"/>', L: '<path d="M8 4.700V8l2.200 1.500"/>', F: '<path d="M8 12c-2.300-2.300-3.200-3.700-3.200-5a3.200 3.200 0 0 1 6.400 0c0 1.300-.9 2.700-3.200 5z"/>', V: '<path d="M5 8h6"/>', O: '<path d="M8 8h.01"/>', A: '<path d="M5.500 5.500l5 5M10.500 5.500l-5 5"/>', N: '<path d="M8 4.700v4M8 11.200h.01"/>', D: '<path d="M5 8h.01M8 8h.01M11 8h.01"/>' };
const sic = c => `<svg class="sic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="${ST[c][4]}"/><g fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">${SI[c]}</g></svg>`;

/* Sample selfie: initials in a viewfinder, with the stamp a real photo would carry. A real camera photo replaces it. */
function selfie(p, m = {}, stamp = true) {
  const who = m.flags && m.flags.includes('face') ? '??' : initials(p), bar = stamp && m.t ? `<span class="stamp"><b>${m.t}</b><span>${dist(m.d)}<i></i>GPS ±${dist(m.acc)}</span></span>` : '';
  if (m.url) return `<span class="selfie"><img src="${esc(m.url)}" alt="">${bar}</span>`;
  return `<span class="selfie sample"><i class="vf"></i><span class="face" style="--c:${who === '??' ? '#5b6472' : catOf(p.cat).c}"><b>${who === '??' ? '?' : who}</b></span><small>${who === '??' ? L('Different person', 'कोई और व्यक्ति') : L('Sample photo', 'नमूना फ़ोटो')}</small>${bar}</span>`;
}

/* Aerial base. Units are metres, north is up. */
const xy = (d, deg) => [d * Math.sin(deg * Math.PI / 180), -d * Math.cos(deg * Math.PI / 180)];
function ground(R, ext) {
  const near = ext <= 109, h = near ? 110 : 260, u = ext / 100;
  return `<rect x="${-ext}" y="${-ext}" width="${ext * 2}" height="${ext * 2}" fill="#8b9468"/><image href="${SRC[near ? 'top' : 'far']}" x="${-h}" y="${-h}" width="${h * 2}" height="${h * 2}" preserveAspectRatio="none"/>
  <path d="M${-ext} ${-ext}H${ext}V${ext}H${-ext}ZM${R} 0A${R} ${R} 0 1 0 ${-R} 0A${R} ${R} 0 1 0 ${R} 0Z" fill="#0b1220" fill-rule="evenodd" opacity=".46"/>
  <circle r="${R}" fill="none" stroke="#fff" stroke-width="${u * .9}"/><circle r="${R}" fill="none" stroke="#fff" stroke-width="${u * 2.6}" opacity=".5" stroke-dasharray="${u * .35} ${R * Math.PI / 36 - u * .35}"/>
  <path d="M${-u * 2.2} 0H${u * 2.2}M0 ${-u * 2.2}V${u * 2.2}" stroke="#fff" stroke-width="${u * .7}"/>`;
}
const tagG = (x, y, u, text, col) => { const w = u * (7 + text.length * 4.700); return `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="${-u * 5.200}" width="${w}" height="${u * 10.400}" rx="${u * 2.400}" fill="${col}"/><text y="${u * 2.700}" text-anchor="middle" font-size="${u * 7.600}" font-weight="600" fill="#fff">${text}</text></g>`; };

/* Home picture with the live 50 m zone. HERO holds ground points projected through the render camera. */
function scene(staff) {
  const by = id => staff.find(s => s.id === id) || staff[0], k = innerWidth < 700 ? 1.75 : 1, H = HERO.h, rg = HERO.ring;
  const seg = v => { let d = '', on = false; for (let i = 0; i <= rg.length; i++) { const p = rg[i % rg.length], q = rg[(i + 1) % rg.length]; if (i < rg.length && !!(p[2] && q[2]) === !!v) { d += (on ? '' : `M${p[0]} ${p[1]}`) + `L${q[0]} ${q[1]}`; on = true; } else on = false; } return d; };
  const all = 'M' + rg.map(p => p[0] + ' ' + p[1]).join('L') + 'Z', pin = (id, key, i) => { const p = by(id), [x, y] = HERO.pts[key], r = 11 * k; return `<g class="pin" style="--i:${i}"><path d="M${x} ${y}V${y - 20 * k}" stroke="#fff" stroke-width="${1.6 * k}"/><circle cx="${x}" cy="${y}" r="${2.4 * k}" fill="#fff"/>${faceG(p, x, y - 20 * k - r, r)}</g>`; };
  return `<div class="scene"><svg viewBox="0 0 1000 ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${L('Illustration of a health centre from the air, with a 50 metre circle around it and staff markers inside', 'ऊपर से दिखता स्वास्थ्य केंद्र, चारों ओर 50 मीटर का घेरा और अंदर कर्मियों के चिह्न')}">
  <image href="${SRC.hero}" width="1000" height="${H}" preserveAspectRatio="none"/><path d="${all}" fill="#fff" opacity=".10"/><path class="rh" d="${seg(0)}" fill="none" stroke="#fff" stroke-width="1.200" opacity=".45" stroke-dasharray="3 4"/><path class="rv" pathLength="1" d="${seg(1)}" fill="none" stroke="#fff" stroke-width="${2.6 * k}" stroke-linejoin="round" stroke-linecap="round"/>
  ${pin('sj', 'a', 0)}${pin('dr', 'c', 2)}${pin('nj', 'd', 3)}<g id="walk" data-k="${k}"></g></svg></div>`;
}
/* One person walks in from the road; the distance and verdict are computed from the real positions. */
let walkRaf;
function walk() {
  cancelAnimationFrame(walkRaf); const g = $('#walk'); if (!g) return; const p = P('sk') || S.staff[1], N = HERO.path.length - 1, k = +g.dataset.k, r = 14 * k, still = matchMedia('(prefers-reduced-motion:reduce)').matches; let t0, last = '';
  const draw = f => { const i = Math.min(N - 1, Math.floor(f)), a = HERO.path[i], b = HERO.path[i + 1], q = f - i, x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q, d = Math.round(a[2] + (b[2] - a[2]) * q), ok = d <= 50, c = ok ? '#15803d' : '#c5283d', key = d + '|' + S.lang;
    if (key !== last) { last = key; g.innerHTML = `<ellipse rx="${9 * k}" ry="${4 * k}" fill="${c}" opacity=".35"/><circle r="${2.6 * k}" fill="#fff"/><path d="M0 0V${-22 * k}" stroke="#fff" stroke-width="${1.8 * k}"/>${faceG(p, 0, -22 * k - r, r, c)}<g transform="translate(${r * 1.5} ${-22 * k - r})"><rect y="${-13 * k}" width="${(S.lang === 'hi' ? 92 : 84) * k}" height="${26 * k}" rx="${5 * k}" fill="#fff"/><text x="${9 * k}" y="${4.600 * k}" font-size="${12.500 * k}" font-weight="600" fill="${c}">${dist(d)}<tspan dx="${5 * k}" font-weight="500" font-size="${11 * k}" fill="#3b4452">${ok ? L('inside', 'अंदर') : L('outside', 'बाहर')}</tspan></text></g>`; }
    g.setAttribute('transform', `translate(${x} ${y})`); };
  if (still) return draw(N);
  const D = 7600, hold = 2600, step = t => { if (!g.isConnected) return; t0 ??= t; const e = (t - t0) % (D + hold), u = Math.min(1, e / D); draw((u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2) * N); g.style.opacity = Math.min(1, e / 400, (D + hold - e) / 400); walkRaf = requestAnimationFrame(step); };
  walkRaf = requestAnimationFrame(step);
}

/* Step pictures for "How it works" */
const mini = c => `<svg viewBox="0 0 160 100" aria-hidden="true">${c}</svg>`, INK = '#111827', LN = '#cdd4dd';
const markMini = () => mini(`<circle cx="80" cy="50" r="38" fill="#eaf0ff" stroke="#2452e6" stroke-width="1.500"/><circle cx="80" cy="50" r="20" fill="none" stroke="#2452e6" opacity=".35"/><path d="M80 50l17-14" stroke="${INK}" stroke-width="1.500" stroke-dasharray="3 3"/><circle cx="80" cy="50" r="3" fill="${INK}"/><circle cx="97" cy="36" r="7" fill="#15803d" stroke="#fff" stroke-width="2"/>`);
const selfieMini = () => mini(`<rect x="50" y="8" width="60" height="84" rx="9" fill="${INK}"/><g fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round"><path d="M59 26v-7h7M94 19h7v7M101 66v7h-7M66 73h-7v-7"/></g><circle cx="80" cy="46" r="15" fill="${CATS[2].c}"/><text x="80" y="51" text-anchor="middle" font-size="13" font-weight="600" fill="#fff">SK</text><circle cx="80" cy="83" r="4" fill="#fff"/>`);
const chkMini = () => mini([0, 1, 2].map(i => `<rect x="30" y="${14 + i * 26}" width="100" height="20" rx="4" fill="#fff" stroke="${LN}"/><circle cx="42" cy="${24 + i * 26}" r="5.500" fill="#15803d"/><path d="M39.500 ${24.200 + i * 26}l1.800 1.800 3.400-3.800" stroke="#fff" stroke-width="1.400" fill="none"/><path d="M54 ${24 + i * 26}h${[52, 38, 60][i]}" stroke="${LN}" stroke-width="4" stroke-linecap="round"/>`).join(''));
const eyeMini = () => mini(`<rect x="28" y="16" width="46" height="54" rx="5" fill="#fff" stroke="${LN}"/><rect x="86" y="16" width="46" height="54" rx="5" fill="#fff" stroke="${LN}"/>${[51, 109].map(x => `<circle cx="${x}" cy="43" r="14" fill="${CATS[2].c}"/><text x="${x}" y="47.500" text-anchor="middle" font-size="12" font-weight="600" fill="#fff">SK</text>`).join('')}<rect x="58" y="78" width="44" height="14" rx="4" fill="#15803d"/><path d="M75 85l3.500 3.500 6-7" stroke="#fff" stroke-width="2" fill="none"/>`);
const regMini = () => mini(`<rect x="22" y="12" width="116" height="76" rx="5" fill="#fff" stroke="${LN}"/>${Array.from({ length: 32 }, (_, i) => `<rect x="${30 + (i % 8) * 12.800}" y="${20 + (i / 8 | 0) * 16}" width="10" height="12" rx="2" fill="${{ 9: '#b45309', 22: '#c5283d', 12: '#1d5fd1' }[i] || '#15803d'}" opacity="${{ 9: 1, 22: 1, 12: 1 }[i] || .22}"/>`).join('')}`);
