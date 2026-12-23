/* ---------- helpers ---------- */
let S;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = (en, hi) => S && S.lang === 'hi' ? hi : en;
const T = a => L(a[0], a[1]);
const nm = p => L(p.en, p.hi), post = p => L(p.pe, p.ph);
const initials = p => p.en.replace(/^(Dr|Md)\.\s*/, '').split(/\s+/).filter((w, i, a) => !i || i === a.length - 1).map(w => w[0]).join('').toUpperCase();
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dt = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addD = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
const TODAY = iso(new Date());
const fd = (s, o = { day: 'numeric', month: 'short' }) => dt(s).toLocaleDateString(L('en-IN', 'hi-IN-u-nu-latn'), o);
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const dist = m => m < 1000 ? Math.round(m) + ' ' + L('m', 'मी') : (m / 1000).toFixed(1) + ' ' + L('km', 'किमी');
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const P = id => S.staff.find(s => s.id === id);
const me = () => P(S.user);
const isMgr = () => S.user && me().role !== 'staff';
const isAdmin = () => S.user && me().role === 'admin';
const $ = (q, r = document) => r.querySelector(q);

/* ---------- state ---------- */
const KEY = 'chc-nanpur-demo-2';
function fresh(lang) {
  const staff = seedStaff();
  const raw = TODAY_RAW.trim() + '\nns|13:52|21|150|7|ok\nsp|13:57|34|80|9|ok';
  const marks = raw.split('\n').map((r, i) => {
    const [pid, t, d, deg, acc, rev, fl, place] = r.split('|');
    return { id: 'm' + i, pid, kind: 'in', t, d: +d, deg: +deg, acc: +acc, rev, by: rev === 'ok' ? (pid === 'dk' ? '' : 'am') : '', flags: fl ? [fl] : [], place: place || '', verdict: fl === 'field' ? 'field' : fl === 'edge' ? 'edge' : 'in' };
  });
  return {
    v: 1, date: TODAY, lang: lang || 'en', route: 'home', user: null, staff, marks, edits: {}, leaveToday: ['rp'],
    reqs: [
      { id: 'r1', pid: 'jk', type: 'leave', from: addD(TODAY, 1), to: addD(TODAY, 2), reason: ['Family function at home', 'घर में पारिवारिक कार्यक्रम'], st: 'pending' },
      { id: 'r2', pid: 'rb', type: 'fix', from: addD(TODAY, -2), to: addD(TODAY, -2), reason: ['Phone battery was finished. I was in the office.', 'फ़ोन की बैटरी ख़त्म थी। मैं कार्यालय में उपस्थित था।'], st: 'pending' }],
    log: [
      { t: '08:43', who: 'am', x: ['Approved 6 photos from the morning shift', 'सुबह की शिफ़्ट की 6 फ़ोटो स्वीकृत कीं'] },
      { t: '08:41', who: 'dk', x: ['Logged in', 'लॉगिन किया'] }],
    cfg: { radius: 50, grace: 15, out: true, field: true, keep: 90, lat: '26.4397', lng: '85.6650' },
    sim: { x: 12, y: 16, acc: 8, net: true, clock: '09:05' },
    tab: 'home', flow: null, cat: 'all', q: '', view: 'list', filt: 'all', sel: null, month: TODAY.slice(0, 7), outbox: [], tour: -1, ans: {}
  };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && s.date === TODAY) { s.flow = null; s.tour = -1; return s; } } catch (e) { }
  return fresh();
}
const save = () => { try { const { flow, dlg, rejecting, ...k } = S; localStorage.setItem(KEY, JSON.stringify(k)); } catch (e) { } };
const log = (en, hi) => S.log.unshift({ t: S.sim.clock, who: S.user, x: [en, hi] });

/* ---------- rules ---------- */
const judge = (d, acc) => d <= S.cfg.radius ? 'in' : (d - acc <= S.cfg.radius && acc <= 50) ? 'edge' : 'out';
const here = () => ({ d: Math.hypot(S.sim.x, S.sim.y), deg: (Math.atan2(S.sim.x, S.sim.y) * 180 / Math.PI + 360) % 360 });
const seen = m => mins(m.t) <= mins(S.sim.clock) || m.live;
const markOf = (pid, kind = 'in') => S.marks.filter(m => m.pid === pid && m.kind === kind && seen(m)).pop();
const isLate = m => m.kind === 'in' && mins(m.t) > mins(SHIFTS[P(m.pid).shift].from) + S.cfg.grace;
function todayCode(p) {
  const e = S.edits[p.id + '|' + TODAY]; if (e) return e.c;
  if (S.leaveToday.includes(p.id)) return 'V';
  const m = markOf(p.id);
  if (m && m.rev !== 'rej') return m.verdict === 'field' ? 'F' : isLate(m) ? 'L' : 'P';
  return mins(S.sim.clock) >= mins(SHIFTS[p.shift].from) ? 'N' : 'D';
}
function code(p, day) {
  if (day === TODAY) return todayCode(p);
  if (day > TODAY || p.isNew) { const e = S.edits[p.id + '|' + day]; return e ? e.c : ''; }
  const e = S.edits[p.id + '|' + day]; if (e) return e.c;
  if (p.id === 'rb' && day === addD(TODAY, -2)) return 'A';
  const wd = dt(day).getDay(), r = hash(p.id + day);
  if (p.id === 'dk') return wd === 0 ? 'O' : 'P'; /* no invented lapses for a real, named person */
  if (p.shift === 'G' ? wd === 0 : wd === p.n % 7) return 'O';
  if (r < (p.id === 'rb' ? .09 : .025)) return 'A';
  if (r < .065) return 'V';
  if (r < (p.id === 'mk' ? .34 : .13)) return 'L';
  if (['md', 'rn', 'ar', 'kb'].includes(p.id) && r > .55) return 'F';
  return 'P';
}
const active = () => S.staff.filter(s => s.active);
const daysOf = m => { const [y, k] = m.split('-').map(Number); return Array.from({ length: new Date(y, k, 0).getDate() }, (_, i) => m + '-' + String(i + 1).padStart(2, '0')); };
const tally = (p, days) => days.reduce((a, d) => { const c = code(p, d); if (c) a[c] = (a[c] || 0) + 1; return a; }, {});
const mine = m => m.pid !== S.user;
const queue = () => S.marks.filter(m => m.rev === 'pending' && seen(m) && mine(m) && P(m.pid)).sort((a, b) => !!b.live - !!a.live);
const pendReq = () => S.reqs.filter(r => r.st === 'pending' && r.pid !== S.user);
const flagged = m => m.flags.some(f => f !== 'face');

/* ---------- small pieces ---------- */
const chip = c => `<span class="st" style="--c:${ST[c][4]}">${sic(c)}${T(ST[c])}</span>`;
const I = {
  home: '<path d="M4 10.500L12 4l8 6.500V20h-5.500v-5.500h-5V20H4z"/>', cal: '<path d="M4.500 6h15v13.500h-15zM4.500 10.500h15M8.500 3.500V7M15.500 3.500V7"/>', note: '<path d="M6 3.500h8.500L18 7v13.500H6zM9 11.500h6M9 15h4"/>', user: '<circle cx="12" cy="8.500" r="4"/><path d="M4.500 20c.8-4 3.600-6 7.500-6s6.700 2 7.500 6"/>',
  cam: '<path d="M3.500 8h4l1.700-2.500h5.600L16.500 8h4v11h-17z"/><circle cx="12" cy="13" r="3.500"/>', net: '<path d="M3 10a13 13 0 0 1 18 0M6.200 13.500a8.500 8.500 0 0 1 11.600 0M9.400 17a4 4 0 0 1 5.200 0"/>', off: '<path d="M4 4l16 16M3 10a13 13 0 0 1 4.500-2.900M12 6.500a13 13 0 0 1 9 3.500M9.400 17a4 4 0 0 1 5.200 0"/>',
  today: '<path d="M4.500 4.500h6v7h-6zM13.500 4.500h6v4h-6zM13.500 11.500h6v8h-6zM4.500 14.500h6v5h-6z"/>', review: '<path d="M4 8V4.500h3.500M16.500 4.500H20V8M20 16v3.500h-3.500M7.500 19.500H4V16M8.500 12.200l2.500 2.500 4.800-5.400"/>', register: '<path d="M4 5h16v14H4zM4 9.700h16M4 14.300h16M9.500 5v14M14.800 5v14"/>', people: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.800 19.500c.6-3.600 3-5.300 6.200-5.300s5.600 1.700 6.200 5.300M15.500 5.300a3.500 3.500 0 0 1 0 6.400M17.500 14.600c2 .6 3.300 2.200 3.700 4.900"/>', rules: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 1.800V6M12 18v4.200M1.800 12H6M18 12h4.200"/>', log: '<path d="M12 7.500V12l3 2"/><circle cx="12" cy="12" r="8.200"/>',
  staff: '<path d="M9.500 4h5v5h-5zM4 15h5v5H4zM15 15h5v5h-5zM12 9v3.200M6.500 15v-2.800h11V15"/>', plan: '<path d="M6 4.500h12M6 9.500h12M6 14.500h7M6 19.500h4"/>', find: '<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>', out: '<path d="M14 4.500h5.500v15H14M4 12h11M11.500 8.500L15 12l-3.500 3.500"/>', next: '<path d="M9.500 6l6 6-6 6"/>', prev: '<path d="M14.500 6l-6 6 6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', pin: '<path d="M12 21c-4.500-4.700-6.500-7.900-6.500-11a6.500 6.500 0 0 1 13 0c0 3.100-2 6.300-6.500 11z"/><circle cx="12" cy="10" r="2.300"/>', down: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M4.500 20h15"/>', plus: '<path d="M12 5v14M5 12h14"/>', more: '<path d="M5 7h14M5 12h14M5 17h14"/>', tune: '<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>'
};
const ic = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const B = (a, label, cls = '', extra = '') => `<button type="button" class="b ${cls}" data-a="${a}" ${extra}>${label}</button>`;
const kbd = k => `<kbd>${k}</kbd>`, crumb = (h, sub_, right = '') => `<div class="hd"><div><h1>${h}</h1>${sub_ ? `<p>${sub_}</p>` : ''}</div>${right}</div>`;
const seg = (a, cur, opts, label) => `<div class="seg" role="group" aria-label="${esc(label)}">${opts.map(([v, t]) => `<button type="button" data-a="${a}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${t}</button>`).join('')}</div>`;
const sel = (id, opts, cur, extra = '') => `<select id="${id}" ${extra}>${opts.map(([v, t]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
let toastT;
function toast(msg, undo) {
  const t = $('#toast'); t.innerHTML = `<span>${msg}</span>${undo ? `<button type="button" data-a="undo">${L('Undo', 'वापस लें')}</button>` : ''}`; if (t.showPopover) { t.popover = 'manual'; if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } t.className = 'on'; toast.undo = undo;
  clearTimeout(toastT); toastT = setTimeout(() => t.className = '', undo ? 7000 : 3600);
}

/* ---------- the circle ---------- */
function markMap(big) {
  const R = S.cfg.radius, ext = Math.max(74, R * 1.48), u = ext / 100, { d } = here(), v = judge(d, S.sim.acc);
  const far = Math.max(Math.abs(S.sim.x), Math.abs(S.sim.y)) > ext - 10, k = far ? (ext - 12) / Math.max(Math.abs(S.sim.x), Math.abs(S.sim.y)) : 1;
  const x = S.sim.x * k, y = -S.sim.y * k, col = v === 'in' ? '#15803d' : v === 'edge' ? '#b45309' : '#c5283d', p = me() || P('sk');
  return `<svg class="map" id="${big || 'markmap'}" viewBox="${-ext} ${-ext} ${ext * 2} ${ext * 2}" data-ext="${ext}" tabindex="0" role="slider" aria-label="${L('Your position. Use arrow keys to move.', 'आपकी स्थिति। तीर कुंजियों से हिलाएँ।')}" aria-valuemin="0" aria-valuemax="999" aria-valuenow="${Math.round(d)}" aria-valuetext="${dist(d)}">
  ${ground(R, ext)}<g id="mk"><line x1="0" y1="0" x2="${x}" y2="${y}" stroke="#fff" stroke-width="${u * .9}" stroke-dasharray="${u * 2.4} ${u * 1.8}"/>
  ${far ? '' : `<circle cx="${x}" cy="${y}" r="${Math.min(S.sim.acc, 60)}" fill="${col}" opacity=".32"/><circle cx="${x}" cy="${y}" r="${Math.min(S.sim.acc, 60)}" fill="none" stroke="#fff" stroke-width="${u * .4}" opacity=".7"/>`}<g class="you">${faceG(p, x, y, u * 8, col)}</g>
  ${tagG(Math.max(-ext + u * 24, Math.min(ext - u * 24, x)), y > ext - u * 34 ? y - u * 18 : y + u * 18, u, dist(d), col)}</g></svg>`;
}
function presenceMap() {
  const R = S.cfg.radius, sm = innerWidth < 700, ext = sm ? Math.max(R * 1.13, 56) : Math.max(R * 1.3, 58), r = sm ? ext * .095 : 4.3 * ext / 65;
  const list = active().filter(p => S.cat === 'all' || p.cat === S.cat).map(p => ({ p, m: markOf(p.id), c: todayCode(p) })).filter(o => o.m && o.m.rev !== 'rej' && o.c !== 'F');
  const pts = list.map(o => { const [x, y] = xy(Math.min(o.m.d, ext - r * 1.5), o.m.deg); return { ...o, x, y }; });
  for (let k = 0; k < 90; k++) {
    for (const a of pts) {
      if (Math.abs(a.x + 1) < 20 + r && Math.abs(a.y + 1) < 12 + r) { a.y += a.y >= -1 ? 1 : -1; a.x += a.x >= 0 ? .4 : -.4; }
      for (const b of pts) if (a !== b) { const dx = a.x - b.x, dy = a.y - b.y, q = Math.hypot(dx, dy) || .1; if (q < r * 2.5) { a.x += dx / q * .7; a.y += dy / q * .7; } }
      const q = Math.hypot(a.x, a.y), lim = a.m.d <= R ? R - r * 1.25 : ext - r * 1.4; if (q > lim) { a.x *= lim / q; a.y *= lim / q; }
    }
  }
  return `<svg class="map pres" viewBox="${-ext} ${-ext} ${ext * 2} ${ext * 2}" role="group" aria-label="${L('Staff inside the circle now', 'अभी घेरे के अंदर कर्मी')}">${ground(R, ext)}
  ${pts.map(o => `<g class="pt" data-a="person" data-v="${o.p.id}" tabindex="0" role="button" aria-label="${esc(nm(o.p))}, ${T(ST[o.c])}, ${dist(o.m.d)}"><title>${esc(nm(o.p))}, ${dist(o.m.d)}, ${o.m.t}</title><circle cx="${o.x}" cy="${o.y}" r="${r * 1.3}" fill="transparent"/>${faceG(o.p, o.x, o.y, r, '#fff')}${o.m.rev === 'pending' ? `<circle cx="${o.x}" cy="${o.y}" r="${r * 1.42}" fill="none" stroke="#fff" stroke-width="${r * .16}" stroke-dasharray="${r * .42} ${r * .32}"/>` : ''}${o.c === 'L' ? `<circle cx="${o.x + r * .85}" cy="${o.y - r * .85}" r="${r * .42}" fill="#b45309" stroke="#fff" stroke-width="${r * .14}"/>` : ''}</g>`).join('')}
  ${tagG(0, R, ext / 150, dist(R), '#111827')}</svg>`;
}

/* ---------- shell ---------- */
const LOGO = '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12.200" fill="none" stroke="currentColor" stroke-width="2.200" stroke-dasharray="57 20" stroke-linecap="round" transform="rotate(-20 14 14)"/><circle cx="14" cy="14" r="4.600" fill="#2452e6"/></svg>';
const inShell = () => isMgr() && !['home', 'plan', 'login'].includes(S.route);
const link = (k, t, i, n) => `<button type="button" data-a="go" data-v="${k}" ${S.route === k ? 'aria-current="page"' : ''}>${i ? ic(i) : ''}<span>${t}</span>${n ? `<b>${n}</b>` : ''}</button>`;
const logo = () => `<button type="button" class="logo" data-a="go" data-v="home">${LOGO}<span>${L('Nanpur Haaziri', 'नानपुर हाज़िरी')}</span></button>`;
const langs = () => seg('lang', S.lang, [['en', 'EN'], ['hi', 'हिं']], 'Language / भाषा');
const note = () => `<div class="demo"><span>${L('Demo with sample data. All staff except Dr. Deepak Kumar are made up.', 'यह डेमो है। डॉ. दीपक कुमार को छोड़कर सभी कर्मी काल्पनिक हैं।')}</span><button type="button" data-a="reset">${L('Start over', 'फिर से शुरू करें')}</button></div>`;
const finder = () => `<button type="button" class="find" data-a="dlg" data-v="cmd" aria-label="${L('Search', 'खोजें')}">${ic('find')}<span>${L('Search', 'खोजें')}</span><kbd>${/Mac|iP/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd></button>`;
function header() {
  return `${note()}<header class="top">${logo()}<nav aria-label="${L('Main', 'मुख्य')}">${link('home', L('Home', 'मुख्य पृष्ठ')) + link('staff', L('Staff', 'कर्मी')) + link('plan', L('How it works', 'यह कैसे चलता है'))}${S.user && !isMgr() ? link('me', L('My attendance', 'मेरी हाज़िरी')) : ''}</nav>
  <div class="right">${finder()}${langs()}${isMgr() ? B('go', L('Dashboard', 'डैशबोर्ड'), 'pri', `data-v="${isAdmin() ? 'today' : 'review'}"`) : ''}${S.user ? `<button type="button" class="who" data-a="who" title="${L('Log out', 'लॉगआउट')}" aria-label="${innerWidth < 601 ? L('Profile', 'प्रोफ़ाइल') : L('Log out', 'लॉगआउट')}">${face(me())}${ic('out')}</button>` : B('go', L('Log in', 'लॉगिन'), 'pri', 'data-v="login"')}</div></header>`;
}
function sidebar() {
  const m = me();
  return `<aside class="side"><div class="sh">${logo()}${langs()}</div>${finder()}<nav aria-label="${L('Work', 'कार्य')}"><div>${link('today', L('Today', 'आज'), 'today') + link('review', L('Review', 'समीक्षा'), 'review', queue().length + pendReq().length) + link('register', L('Register', 'पंजी'), 'register')}</div>
  ${isAdmin() ? `<div><small>${L('Manage', 'प्रबंधन')}</small>${link('people', L('Accounts', 'खाते'), 'people') + link('rules', L('Rules', 'नियम'), 'rules') + link('log', L('Activity', 'गतिविधि'), 'log')}</div>` : ''}<div><small>${L('Centre', 'केंद्र')}</small>${link('staff', L('Staff', 'कर्मी'), 'staff') + link('me', L('My attendance', 'मेरी हाज़िरी'), 'user') + link('plan', L('How it works', 'यह कैसे चलता है'), 'plan')}</div></nav>
  <div class="ub">${face(m)}<span><strong>${esc(nm(m))}</strong><small>${esc(post(m))}</small></span><button type="button" data-a="logout" aria-label="${L('Log out', 'लॉगआउट')}" title="${L('Log out', 'लॉगआउट')}">${ic('out')}</button></div></aside>`;
}
/* phones: bottom bar for managers, the rest under More */
const TABS = () => [['today', L('Today', 'आज'), 'today'], ['review', L('Review', 'समीक्षा'), 'review'], ['register', L('Register', 'पंजी'), 'register'], isAdmin() ? ['people', L('Accounts', 'खाते'), 'people'] : ['staff', L('Staff', 'कर्मी'), 'staff']];
const MORE = () => [...(isAdmin() ? [['rules', L('Rules', 'नियम'), 'rules'], ['log', L('Activity', 'गतिविधि'), 'log'], ['staff', L('Staff', 'कर्मी'), 'staff']] : []), ['me', L('My attendance', 'मेरी हाज़िरी'), 'user'], ['plan', L('How it works', 'यह कैसे चलता है'), 'plan'], ['home', L('Home', 'मुख्य पृष्ठ'), 'home']];
const mtabs = () => { const t = TABS(), n = queue().length + pendReq().length; return `<nav class="ptabs mtab" aria-label="${L('Work', 'कार्य')}">${t.map(([k, x, i]) => `<button type="button" data-a="go" data-v="${k}" ${S.route === k ? 'aria-current="page"' : ''}>${ic(i)}${x}${k === 'review' && n ? `<b>${n}</b>` : ''}</button>`).join('')}<button type="button" data-a="dlg" data-v="more" ${t.some(x => x[0] === S.route) ? '' : 'aria-current="true"'}>${ic('more')}${L('More', 'और')}</button></nav>`; };
/* ---------- public pages ---------- */
function vHome() {
  const n = c => active().filter(s => s.cat === c.id), on = active().filter(p => ['P', 'L'].includes(todayCode(p))).length;
  return `<section class="hero"><div class="in"><h1>${L('Attendance for the whole CHC Nanpur team', 'सीएचसी नानपुर की पूरी टीम की हाज़िरी')}</h1><div>
  <p>${L('Reach the health centre, take one selfie, done. The photo and place go to the reviewer.', 'स्वास्थ्य केंद्र पहुँचें, एक सेल्फ़ी लें, बस। फ़ोटो और स्थान समीक्षक तक पहुँच जाते हैं।')}</p>
  <div class="row">${B('tour', L('Start the guided walkthrough', 'गाइड के साथ देखें'), 'pri big')}${B('go', L('Log in', 'लॉगिन करें'), 'big', 'data-v="login"')}</div></div></div>
  <div class="shot">${scene(S.staff)}<div class="live"><span><i></i>${S.sim.clock}</span><span><b>${on}</b> ${L('at the centre', 'केंद्र पर')}</span><span><b>${dist(S.cfg.radius)}</b> ${L('zone', 'घेरा')}</span></div><small class="ill">${L('Illustration, not the actual building', 'चित्रण, असली भवन नहीं')}</small></div></section>
  <section class="band"><h2>${L('Find staff by department', 'विभाग के अनुसार कर्मी देखें')}</h2><div class="cats" id="cats">${CATS.map(c => `<button type="button" data-a="cat" data-v="${c.id}"><span class="ct"><strong>${T([c.en, c.hi])}</strong><small>${T([c.enD, c.hiD])}</small></span><span class="fs">${n(c).slice(0, 4).map(p => face(p)).join('')}</span><b>${n(c).length}</b>${ic('next')}</button>`).join('')}</div></section>
  <section class="band dk1"><h2>${L('Three ways to use it', 'तीन तरह के उपयोगकर्ता')}</h2><div class="roles">${[
      ['sk', ['Staff', 'कर्मी'], ['Mark arrival and leaving, see your own record, ask for leave or a correction.', 'आने-जाने की हाज़िरी लगाएँ, अपना रिकॉर्ड देखें, छुट्टी या सुधार माँगें।'], 'cam'],
      ['am', ['Reviewer', 'समीक्षक'], ['Compare each selfie with the profile photo and approve it, or send it back with a reason.', 'हर सेल्फ़ी को प्रोफ़ाइल फ़ोटो से मिलाएँ, स्वीकार करें या कारण के साथ लौटाएँ।'], 'review'],
      ['dk', ['In-charge', 'प्रभारी'], ['See who is present, open the monthly register, create logins and set the rules.', 'कौन उपस्थित है देखें, मासिक पंजी खोलें, लॉगिन बनाएँ और नियम तय करें।'], 'today']]
      .map(([id, t, d, i]) => `<div>${ic(i)}<h3>${T(t)}</h3><p>${T(d)}</p>${B('as', L('Try as ' + t[0].toLowerCase(), t[1] + ' बनकर देखें'), 'inv', `data-v="${id}"`)}</div>`).join('')}</div></section>
  <footer class="foot">${logo()}<p>${L('Community Health Centre, Nanpur, Sitamarhi', 'सामुदायिक स्वास्थ्य केंद्र, नानपुर, सीतामढ़ी')}</p></footer>`;
}
const card = p => `<button type="button" class="pc" data-a="person" data-v="${p.id}">${face(p)}<strong>${esc(nm(p))}</strong><small>${esc(post(p))}</small></button>`;
function staffList() {
  const q = S.q.trim().toLowerCase();
  const l = active().filter(p => (S.cat === 'all' || p.cat === S.cat) && (!q || [p.en, p.hi, p.pe, p.ph].join(' ').toLowerCase().includes(q)));
  return l.length ? CATS.map(c => { const k = l.filter(p => p.cat === c.id); return k.length ? `<h3>${T([c.en, c.hi])} <span>${k.length}</span></h3><div class="pcs">${k.map(card).join('')}</div>` : ''; }).join('') : `<p class="empty">${L('No one matches. Try a shorter name.', 'कोई नहीं मिला। छोटा नाम लिखकर देखें।')}</p>`;
}
function orgTree() {
  const top = P('dk'), dir = active().filter(p => p.boss === 'dk'), kids = id => active().filter(p => p.boss === id), leads = dir.filter(p => kids(p.id).length), solo = dir.filter(p => !kids(p.id).length);
  return `<div class="org"><div class="topn">${card(top)}<p>${L('Everyone at the centre reports to the Medical Officer In-charge, directly or through a section lead.', 'केंद्र के सभी कर्मी सीधे या अपने अनुभाग प्रमुख के माध्यम से प्रभारी चिकित्सा पदाधिकारी को रिपोर्ट करते हैं।')}</p></div><div class="br">${leads.map(p => `<div style="--c:${catOf(p.cat).c}">${card(p)}<div class="kids">${kids(p.id).map(card).join('')}</div></div>`).join('')}
  <div style="--c:#64748b"><h3>${L('Report directly', 'सीधे रिपोर्ट करते हैं')}</h3><div class="kids">${solo.map(card).join('')}</div></div></div></div>`;
}
const vStaff = () => `<section class="band"><h1>${L('Staff of CHC Nanpur', 'सीएचसी नानपुर के कर्मी')}</h1>
  <div class="tools">${seg('view', S.view, [['list', L('Departments', 'विभाग')], ['org', L('Who reports to whom', 'कौन किसे रिपोर्ट करता है')]], L('View', 'दृश्य'))}
  ${S.view === 'list' ? `<label class="srch"><span class="vh">${L('Search', 'खोजें')}</span><input id="q" data-i="q" type="search" placeholder="${L('Search by name or post', 'नाम या पद से खोजें')}" value="${esc(S.q)}"></label>` : ''}</div>
  ${S.view === 'list' ? `<div class="chips">${[['all', L('All', 'सभी')], ...CATS.map(c => [c.id, T([c.en, c.hi])])].map(([v, t]) => `<button type="button" data-a="catf" data-v="${v}" aria-pressed="${S.cat === v}">${t}</button>`).join('')}</div><div id="list">${staffList()}</div>` : orgTree()}
  <p class="fine">${L('Phone numbers, photos taken for attendance, and locations are never shown on this public page.', 'फ़ोन नंबर, हाज़िरी की फ़ोटो और स्थान इस सार्वजनिक पृष्ठ पर कभी नहीं दिखते।')}</p></section>`;

function vLogin() {
  return `<section class="login"><div class="pane"><h1>${L('Log in', 'लॉगिन')}</h1><div class="note warn"><p>${L('This is a demo. Do not type a real password. Nothing you enter is sent anywhere.', 'यह डेमो है। असली पासवर्ड न लिखें। यहाँ लिखी कोई जानकारी कहीं नहीं भेजी जाती।')}</p></div><form data-f="login" novalidate>
  <label for="ph">${L('Phone number', 'फ़ोन नंबर')}</label><input id="ph" inputmode="numeric" autocomplete="off" maxlength="10" value="${esc(S.lph || '')}" placeholder="10 ${L('digits', 'अंक')}">
  <label for="pw">${L('Password', 'पासवर्ड')}</label><div class="pw"><input id="pw" type="password" autocomplete="off" value="${S.lph ? 'nanpur123' : ''}"><button type="button" data-a="eye">${L('Show', 'दिखाएँ')}</button></div>
  <p class="err" role="alert"></p><button class="b pri big" type="submit">${L('Log in', 'लॉगिन करें')}</button></form>
  <p class="fine">${L('Forgot the password? The in-charge can set a new one.', 'पासवर्ड भूल गए? प्रभारी नया पासवर्ड बना सकते हैं।')}</p></div>
  <div class="picks"><img src="${SRC.hero}" alt=""><div><h2>${L('Choose who you are for this demo', 'डेमो के लिए चुनें कि आप कौन हैं')}</h2>${[['sk', L('Staff', 'कर्मी')], ['am', L('Reviewer', 'समीक्षक')], ['dk', L('In-charge and admin', 'प्रभारी और एडमिन')]].map(([id, t]) => `<button type="button" class="pick" data-a="fill" data-v="${id}">${face(P(id))}<span><strong>${esc(nm(P(id)))}</strong><small>${t}, ${P(id).phone}</small></span>${ic('next')}</button>`).join('')}
  <p>${L('Choosing fills in the phone and password. Any staff member’s number works, with password', 'चुनने पर फ़ोन और पासवर्ड भर जाते हैं। किसी भी कर्मी का नंबर चलेगा, पासवर्ड')} <b>nanpur123</b>.</p></div></div></section>`;
}

/* ---------- staff phone ---------- */
function phone() {
  const p = me(), f = S.flow, body = f ? vFlow(p) : S.tab === 'rec' ? vRec(p) : S.tab === 'req' ? vReq(p) : S.tab === 'pro' ? vPro(p) : vMine(p);
  return `<div class="phone" id="phone"><div class="pbar"><b>${S.sim.clock}</b><span class="${S.sim.net ? '' : 'bad'}">${ic(S.sim.net ? 'net' : 'off')}${S.sim.net ? '' : L('No network', 'नेटवर्क नहीं')}</span></div><div class="pbody">${body}</div>
  ${f ? '' : `<nav class="ptabs" aria-label="${L('My pages', 'मेरे पृष्ठ')}">${[['home', L('Home', 'होम'), 'home'], ['rec', L('My record', 'रिकॉर्ड'), 'cal'], ['req', L('Requests', 'अनुरोध'), 'note'], ['pro', L('Profile', 'प्रोफ़ाइल'), 'user']].map(([k, t, i]) => `<button type="button" data-a="tab" data-v="${k}" ${S.tab === k ? 'aria-current="page"' : ''}>${ic(i)}${t}</button>`).join('')}</nav>`}</div>`;
}
function vMine(p) {
  const i = markOf(p.id), o = markOf(p.id, 'out'), rej = i && i.rev === 'rej', done = i && !rej, sh = SHIFTS[p.shift], c = todayCode(p);
  const btn = (k, t) => `<button type="button" class="mark ${k}" data-a="flow" data-v="${k}">${ic('cam')}<span>${t}</span></button>`, R = S.cfg.radius, h = here(), ins = judge(h.d, S.sim.acc) !== 'out', ext = R * 1.12, z = Math.min(1, ext * .9 / Math.max(h.d, 1)), card = `<div class="spot1"><svg viewBox="${-ext} ${-ext * .5} ${ext * 2} ${ext}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ground(R, ext)}<circle cx="${S.sim.x * z}" cy="${-S.sim.y * z * .5}" r="${R * .07}" fill="${ins ? '#15803d' : '#c5283d'}" stroke="#fff" stroke-width="${R * .025}"/></svg><span>${ic('pin')}<b>${dist(h.d)}</b>${ins ? L('Inside the zone', 'घेरे के अंदर') : L('Outside the zone', 'घेरे से बाहर')}</span></div>`;
  const w = Array.from({ length: 7 }, (_, k) => addD(TODAY, k - 6));
  return `<div class="hi">${face(p)}<div><strong>${L('Namaste, ', 'नमस्ते, ')}${esc(nm(p))}</strong><small>${fd(TODAY, { weekday: 'long', day: 'numeric', month: 'long' })}</small></div></div>
  ${rej ? `<div class="note bad"><b>${L('Your photo was sent back', 'आपकी फ़ोटो लौटाई गई')}</b><p>${esc(T(i.reason))}. ${L('Please mark again, or ask for a correction.', 'कृपया फिर से हाज़िरी लगाएँ या सुधार माँगें।')}</p></div>` : ''}
  ${c === 'V' ? `<div class="note"><b>${L('You are on leave today', 'आज आप छुट्टी पर हैं')}</b></div>` : !done ? card + btn('in', L('Mark attendance', 'हाज़िरी लगाएँ')) + `<p class="mid">${T([sh.en, sh.hi])} ${L('shift', 'शिफ़्ट')}, ${sh.from}–${sh.to}</p>`
      : `<div class="done">${chip(c === 'N' ? 'P' : c)}<div class="io"><div><small>${L('Came', 'आए')}</small><b>${i.t}</b></div><div><small>${L('Left', 'गए')}</small><b>${o ? o.t : '––:––'}</b></div></div><p>${i.queued ? L('Saved on this phone. It will be sent when the network returns.', 'फ़ोन में सुरक्षित है। नेटवर्क आने पर भेजी जाएगी।') : i.rev === 'pending' ? L('Photo is with the reviewer.', 'फ़ोटो समीक्षक के पास है।') : L('Photo approved.', 'फ़ोटो स्वीकृत।')}</p></div>${S.cfg.out && !o ? btn('out', L('Mark leaving', 'जाने की हाज़िरी')) : ''}`}
  <h3>${L('Last 7 days', 'पिछले 7 दिन')}</h3><div class="wk">${w.map(d => { const k = code(p, d) || 'O'; return `<div><small>${fd(d, { weekday: 'narrow' })}</small><span title="${T(ST[k])}">${sic(k)}</span><small>${dt(d).getDate()}</small></div>`; }).join('')}</div>`;
}
const gpsT = () => S.base ? L('Check my distance', 'मेरी दूरी जाँचें') : L('Use my real location', 'मेरा असली स्थान लें');
function vFlow(p) {
  const f = S.flow, { d } = here(), v = judge(d, S.sim.acc), back = `<button type="button" class="back" data-a="back">${ic('prev')}${L('Back', 'पीछे')}</button>`, dots = n => `<div class="dots" aria-label="${L('Step', 'चरण')} ${n} / 3">${[1, 2, 3].map(k => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</div>`;
  if (f.step === 1) {
    const M = { in: ['ok', L('You are at the health centre', 'आप स्वास्थ्य केंद्र पर हैं'), L(`${dist(d)} from the centre point. The limit is ${dist(S.cfg.radius)}.`, `केंद्र बिंदु से ${dist(d)} दूर। सीमा ${dist(S.cfg.radius)} है।`)],
      edge: ['warn', L('Just outside, but GPS is weak', 'थोड़ा बाहर, पर GPS कमज़ोर है'), L('You can continue. The reviewer will check this one.', 'आप आगे बढ़ सकते हैं। समीक्षक इसे देखेंगे।')],
      out: ['bad', L('You are outside the circle', 'आप घेरे से बाहर हैं'), L(`Move ${dist(Math.max(1, d - S.cfg.radius))} closer and check again.`, `${dist(Math.max(1, d - S.cfg.radius))} पास आएँ और फिर जाँचें।`)] }[v];
    return `${back}${dots(1)}<h2>${L('Where are you?', 'आप कहाँ हैं?')}</h2>${markMap()}<div id="after"><div class="note ${M[0]}" role="status"><b>${M[1]}</b><p>${M[2]}</p></div>
    ${v === 'out' ? '' : B('toSelfie', L('Next: take selfie', 'आगे: सेल्फ़ी लें'), 'pri big wide')}${B('gps', ic('pin') + gpsT(), 'big wide mob')}
    ${S.cfg.field && f.kind === 'in' ? (f.askField ? `<form data-f="field"><label for="fplace">${L('Where is your duty today?', 'आज आपकी ड्यूटी कहाँ है?')}</label>${sel('fplace', PLACES.map(x => [x[0], T(x)]), PLACES[0][0])}<button class="b pri big wide" type="submit">${L('Continue with field duty', 'क्षेत्र ड्यूटी से आगे बढ़ें')}</button></form>` : B('askField', L('I am on field duty', 'मैं क्षेत्र ड्यूटी पर हूँ'), 'big wide')) : ''}</div>`;
  }
  if (f.step === 2) return `${back}${dots(2)}<h2>${L('Take a selfie', 'सेल्फ़ी लें')}</h2><div class="view ${f.shot ? 'taken' : ''}">${f.shot ? (f.url ? `<img class="selfie" src="${f.url}" alt="${L('Your selfie', 'आपकी सेल्फ़ी')}">` : selfie(p, { verdict: f.field ? 'field' : 'in' })) : f.cam ? '<video id="vid" playsinline muted autoplay></video>' : selfie(p, { verdict: f.field ? 'field' : 'in' })}${f.shot ? '' : '<span class="oval"></span>'}</div>
    ${f.shot ? `${B('send', S.sim.net ? L('Send', 'भेजें') : L('Save on phone', 'फ़ोन में रखें'), 'pri big wide')}${B('retake', L('Take again', 'फिर से लें'), 'big wide')}` : `<p class="mid">${L('Keep your face inside the oval', 'चेहरा घेरे के अंदर रखें')}</p><button type="button" class="shutter" data-a="shoot" aria-label="${L('Take photo', 'फ़ोटो लें')}"></button>${f.cam ? '' : f.camFail ? `<label class="b big wide pickf">${ic('cam')}${L('Open the phone camera', 'फ़ोन का कैमरा खोलें')}<input type="file" accept="image/*" capture="user" data-i="file" class="vh"></label>` : B('cam', ic('cam') + L('Use my camera', 'मेरा कैमरा खोलें'), 'big wide mob')}`}`;
  const m = f.mark;
  return `${dots(3)}<div class="fin"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ring" cx="50" cy="50" r="44" fill="none" stroke="#15803d" stroke-width="4" pathLength="1" transform="rotate(-90 50 50)"/><path class="tick" d="M33 51.500l12 12 23-27" fill="none" stroke="#15803d" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>
  <h2>${m.kind === 'out' ? L('Leaving time saved', 'जाने का समय दर्ज हुआ') : L('Attendance marked', 'हाज़िरी लग गई')}</h2><p class="bigt">${m.t}</p><p>${m.verdict === 'field' ? L('Field duty: ', 'क्षेत्र ड्यूटी: ') + esc(T(PLACES.find(x => x[0] === m.place) || [m.place, m.place])) : L(`${dist(m.d)} from the centre point`, `केंद्र बिंदु से ${dist(m.d)}`)}</p>${m.kind === 'in' && isLate(m) ? chip('L') : ''}
  <div class="note ${m.queued ? 'warn' : 'ok'}"><b>${m.queued ? L('Saved on this phone', 'फ़ोन में सुरक्षित') : L('Sent to the reviewer', 'समीक्षक को भेजी गई')}</b><p>${m.queued ? L('It will go by itself when the network returns. The time stays ' + m.t + '.', 'नेटवर्क आने पर अपने आप जाएगी। समय ' + m.t + ' ही रहेगा।') : L('You will be told only if something is wrong.', 'कोई कमी होने पर ही आपको बताया जाएगा।')}</p></div>${B('closeFlow', L('Done', 'ठीक है'), 'pri big wide')}</div>`;
}
function calNav(a = 'mon') {
  const [y, m] = S.month.split('-').map(Number), prev = iso(new Date(y, m - 2, 1)).slice(0, 7), next = iso(new Date(y, m, 1)).slice(0, 7), min = iso(new Date(dt(TODAY).getFullYear(), dt(TODAY).getMonth() - 2, 1)).slice(0, 7);
  return `<div class="cnav"><button type="button" data-a="${a}" data-v="${prev}" ${prev < min ? 'disabled' : ''} aria-label="${L('Previous month', 'पिछला महीना')}">${ic('prev')}</button><b>${fd(S.month + '-01', { month: 'long', year: 'numeric' })}</b><button type="button" data-a="${a}" data-v="${next}" ${next > TODAY.slice(0, 7) ? 'disabled' : ''} aria-label="${L('Next month', 'अगला महीना')}">${ic('next')}</button></div>`;
}
function vRec(p) {
  const days = daysOf(S.month), t = tally(p, days), pad = (dt(days[0]).getDay() + 6) % 7;
  return `<h2>${L('My record', 'मेरा रिकॉर्ड')}</h2>${calNav()}<div class="cal">${[1, 2, 3, 4, 5, 6, 7].map(i => `<small>${fd('2024-01-0' + i, { weekday: 'narrow' })}</small>`).join('')}${'<span></span>'.repeat(pad)}${days.map(d => { const c = code(p, d); return `<button type="button" data-a="fixday" data-v="${d}" ${!c || 'OPFV'.includes(c) ? 'disabled' : ''} style="--c:${c ? ST[c][4] : '#e2e6eb'}" title="${c ? T(ST[c]) : ''}"><b>${dt(d).getDate()}</b><i></i></button>`; }).join('')}</div>
  <div class="sum">${['P', 'L', 'F', 'V', 'A'].map(c => `<div>${chip(c)}<b>${t[c] || 0}</b></div>`).join('')}</div><p class="mid">${L('Tap a late or absent day to ask for a correction.', 'सुधार माँगने के लिए “देर से” या “अनुपस्थित” दिन दबाएँ।')}</p>`;
}
const reqSt = s => ({ pending: L('Waiting', 'प्रतीक्षा में'), ok: L('Approved', 'स्वीकृत'), no: L('Declined', 'अस्वीकृत') }[s]);
const span = r => fd(r.from) + (r.to !== r.from ? ' – ' + fd(r.to) : '');
function vReq(p) {
  const l = S.reqs.filter(r => r.pid === p.id);
  return `<h2>${L('Requests', 'अनुरोध')}</h2>${B('dlg', L('Ask for leave', 'छुट्टी माँगें'), 'pri big wide', 'data-v="leave"')}${B('dlg', L('Ask for a correction', 'सुधार माँगें'), 'big wide', 'data-v="fix"')}
  <h3>${L('Sent by you', 'आपके भेजे हुए')}</h3>${l.length ? l.map(r => `<div class="rq"><b>${r.type === 'leave' ? L('Leave', 'छुट्टी') : L('Correction', 'सुधार')}, ${span(r)}</b><span class="tag ${r.st}">${reqSt(r.st)}</span><p>${esc(T(r.reason))}</p></div>`).join('') : `<p class="mid">${L('Nothing sent yet.', 'अभी कुछ नहीं भेजा।')}</p>`}`;
}
const vPro = p => `<div class="prof">${face(p)}<h2>${esc(nm(p))}</h2><p>${esc(post(p))}</p></div><dl>${[[L('Staff code', 'कर्मी कोड'), p.code], [L('Phone', 'फ़ोन'), p.phone], [L('Department', 'विभाग'), T([catOf(p.cat).en, catOf(p.cat).hi])], [L('Shift', 'शिफ़्ट'), T([SHIFTS[p.shift].en, SHIFTS[p.shift].hi]) + ', ' + SHIFTS[p.shift].from + '–' + SHIFTS[p.shift].to], [L('Reports to', 'रिपोर्ट'), p.boss && P(p.boss) ? nm(P(p.boss)) : L('Civil Surgeon, Sitamarhi', 'सिविल सर्जन, सीतामढ़ी')]].map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>${B('dlg', L('Change password', 'पासवर्ड बदलें'), 'big wide', 'data-v="mypw"')}${B('dlg', L('How my photo and location are used', 'मेरी फ़ोटो और स्थान का उपयोग'), 'big wide', 'data-v="priv"')}${B('logout', ic('out') + L('Log out', 'लॉगआउट'), 'big wide mob')}`;
const SPOTS = () => [['in', L('OPD', 'ओपीडी')], ['gate', L('Gate', 'गेट')], ['edge', L('Edge, weak GPS', 'किनारा, कमज़ोर GPS')], ['far', L('Market', 'बाज़ार')]];
const SP = { gate: [18, 32, 9], in: [12, 16, 8], edge: [44, 40, 22], far: [420, 480, 12] }, spotNow = () => Object.keys(SP).find(k => SP[k][0] === S.sim.x && SP[k][1] === S.sim.y && SP[k][2] === S.sim.acc) || '';
function ctlBody() {
  const cur = spotNow();
  return `<h2>${L('Change the situation', 'स्थिति बदलकर देखें')}</h2><p>${L('These controls are only in the demo. They show how the phone reacts.', 'ये बटन केवल डेमो में हैं। इनसे दिखता है कि फ़ोन क्या करेगा।')}</p>
  <h3>${L('Where the person is', 'व्यक्ति कहाँ है')}</h3>${seg('spot', cur, SPOTS(), L('Place', 'स्थान'))}<p class="hint">${S.flow && S.flow.step === 1 ? L('Or drag the marker on the map.', 'या नक़्शे पर चिह्न को खींचें।') : L('Open “Mark attendance” to see the map.', 'नक़्शा देखने के लिए “हाज़िरी लगाएँ” खोलें।')}</p>
  <h3>${L('Time', 'समय')}</h3>${seg('clock', S.sim.clock, [['09:05', '09:05'], ['09:40', '09:40 ' + L('late', 'देर')], ['17:05', '17:05 ' + L('going home', 'छुट्टी')]], L('Time', 'समय'))}
  <h3>${L('Mobile network', 'मोबाइल नेटवर्क')}</h3>${seg('net', S.sim.net ? 1 : 0, [[1, L('Working', 'चालू')], [0, L('No network', 'बंद')]], L('Network', 'नेटवर्क'))}
  <h3>${L('Try it on your own phone', 'अपने फ़ोन पर आज़माएँ')}</h3><p>${L('Make the spot you are standing on the centre, then walk away and check again. Your photo and location stay in this browser.', 'जहाँ आप खड़े हैं उसे केंद्र मानें, फिर दूर जाकर दोबारा जाँचें। फ़ोटो और स्थान इसी ब्राउज़र में रहते हैं।')}</p><div class="row">${B('gps', gpsT())}${B('cam', L('Use my camera', 'मेरा कैमरा खोलें'))}</div>`;
}
const simText = () => { const at = SPOTS().find(x => x[0] === spotNow()); return `${L('Demo', 'डेमो')}: ${S.sim.clock}, ${at ? at[1] : dist(here().d)}, ${S.sim.net ? L('network on', 'नेटवर्क चालू') : L('no network', 'नेटवर्क बंद')}`; };
function vMe() {
  const f = S.flow;
  return `<section class="stage">${isMgr() ? `<button type="button" class="back mob" data-a="go" data-v="${isAdmin() ? 'today' : 'review'}">${ic('prev')}${L('Dashboard', 'डैशबोर्ड')}</button>` : ''}${f && f.step > 1 ? '' : `<button type="button" class="simb mob" data-a="dlg" data-v="ctl">${ic('tune')}<span><strong>${L('Change the situation', 'स्थिति बदलकर देखें')}</strong><small>${simText()}</small></span>${ic('next')}</button>`}${phone()}<aside class="ctl" id="ctl">${ctlBody()}</aside></section>`;
}

/* ---------- manager pages ---------- */
function counts(list) { const o = {}; for (const p of list) { const c = todayCode(p); o[c] = (o[c] || 0) + 1; } return o; }
function vToday() {
  const all = active(), l = all.filter(p => S.cat === 'all' || p.cat === S.cat), n = counts(l), here_ = (n.P || 0) + (n.L || 0), due = l.length - (n.D || 0) - (n.V || 0) - (n.O || 0);
  const nots = l.filter(p => todayCode(p) === 'N'), q = queue(), fl = q.filter(flagged).length;
  const days = Array.from({ length: 14 }, (_, k) => addD(TODAY, k - 14)).map(d => { let a = 0, e = 0; for (const p of l) { const c = code(p, d); if (c && c !== 'O' && c !== 'V') { e++; if ('PLF'.includes(c)) a++; } } return { d, a, e, v: e ? Math.round(a / e * 100) : 0 }; });
  const order = ['P', 'L', 'F', 'V', 'D', 'N'];
  const pct = c => l.length ? n[c] / l.length * 100 : 0;
  return `<section class="band"><div class="hd"><div><h1>${L(`${here_ + (n.F || 0)} of ${due} on duty at ${S.sim.clock}`, `${S.sim.clock} बजे ${due} में से ${here_ + (n.F || 0)} ड्यूटी पर`)}</h1><p>${fd(TODAY, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>${sel('catsel', [['all', L('All departments', 'सभी विभाग')], ...CATS.map(c => [c.id, T([c.en, c.hi])])], S.cat, `data-i="cat" aria-label="${L('Department', 'विभाग')}"`)}</div>
  <div class="nums">${order.filter(c => n[c]).map(c => `<div style="--c:${ST[c][4]}">${chip(c)}<b data-n="${n[c]}">${n[c]}</b><i style="--w:${pct(c)}%"></i></div>`).join('')}</div>
  <div class="dash"><div class="mapbox" id="pres">${presenceMap()}<p class="fine">${L('Each marker stands where the phone reported it, moved slightly so markers do not overlap. A dashed ring means the photo is not reviewed yet. Illustration, not a survey map.', 'हर चिह्न वहीं है जहाँ फ़ोन ने बताया, बस थोड़ा खिसकाया गया ताकि एक-दूसरे को न ढकें। टूटी रेखा यानी फ़ोटो की समीक्षा बाकी है। यह चित्रण है, सर्वे नक़्शा नहीं।')}</p></div>
  <div class="col"><button type="button" class="alert" data-a="go" data-v="review"><b>${q.length}</b><span><strong>${L('photos to review', 'फ़ोटो समीक्षा के लिए')}</strong><small>${L(`${fl} need a closer look`, `${fl} को ध्यान से देखना है`)}</small></span>${ic('next')}</button>
  <h2>${L('Not marked yet', 'अब तक हाज़िरी नहीं')}<em>${nots.length}</em></h2>${nots.length ? `<ul class="nl">${nots.map(p => `<li><button type="button" data-a="person" data-v="${p.id}">${face(p)}<span><strong>${esc(nm(p))}</strong><small>${esc(post(p))}</small></span></button></li>`).join('')}</ul>` : `<p>${L('Everyone due has marked.', 'सभी की हाज़िरी लग चुकी है।')}</p>`}
  ${n.F ? `<h2>${L('On field duty', 'क्षेत्र ड्यूटी पर')}<em>${n.F}</em></h2><ul class="nl">${l.filter(p => todayCode(p) === 'F').map(p => { const m = markOf(p.id); return `<li><button type="button" data-a="person" data-v="${p.id}">${face(p)}<span><strong>${esc(nm(p))}</strong><small>${m ? esc(T(PLACES.find(x => x[0] === m.place) || [m.place, m.place])) + ', ' + dist(m.d) : ''}</small></span></button></li>`; }).join('')}</ul>` : ''}</div></div></section>
  <section class="band tint"><div class="two"><div><h2>${L('By department', 'विभाग के अनुसार')}</h2><div class="bars">${CATS.map(c => { const k = all.filter(p => p.cat === c.id), m = counts(k); return `<div class="br1"><span>${T([c.en, c.hi])}</span><div class="stack1">${order.filter(s => m[s]).map(s => `<i style="flex:${m[s]};--c:${ST[s][4]}" class="s${s}" title="${T(ST[s])}: ${m[s]}">${m[s]}</i>`).join('')}</div></div>`; }).join('')}</div><div class="leg">${order.map(chip).join('')}</div></div>
  <div><h2>${L('Attendance, last 14 days', 'पिछले 14 दिन की उपस्थिति')}</h2><div class="trw"><span>100%</span><span>50%</span><span>0</span><div class="tr" role="list">${days.map((x, i) => `<div role="listitem" tabindex="0" aria-label="${fd(x.d)}: ${x.v}%"><em>${fd(x.d, { weekday: 'short', day: 'numeric', month: 'short' })}<br><b>${x.v}%</b> ${x.a}/${x.e}</em><i style="height:${x.v}%"></i><small>${i % 2 ? '' : dt(x.d).getDate()}</small></div>`).join('')}</div></div><p class="fine">${L('Share of staff due that day who marked present, late or field duty. Leave and weekly off are not counted.', 'उस दिन अपेक्षित कर्मियों में से उपस्थित, देर से या क्षेत्र ड्यूटी वालों का हिस्सा। छुट्टी और साप्ताहिक अवकाश शामिल नहीं।')}</p></div></div></section>`;
}
const REJ = [['The face does not match the profile', 'चेहरा प्रोफ़ाइल से मेल नहीं खाता'], ['This is not a live photo', 'यह ताज़ा फ़ोटो नहीं है'], ['The photo is not clear', 'फ़ोटो साफ़ नहीं है'], ['The place could not be confirmed', 'स्थान की पुष्टि नहीं हुई']];
const flagName = m => { const f = m.flags.find(f => f !== 'face'); return f ? `<small class="fl">${T(FLAGS[f])}</small>` : `<small>${m.t}, ${dist(m.d)}</small>`; };
function vReview() {
  const all = queue(), l = S.filt === 'flag' ? all.filter(flagged) : all, rq = pendReq();
  if (!l.find(m => m.id === S.sel)) S.sel = l[0] ? l[0].id : null;
  const m = l.find(x => x.id === S.sel), clean = all.filter(x => !flagged(x)).length;
  let main = `<div class="empty"><h2>${L('Nothing left to review', 'समीक्षा के लिए कुछ बाकी नहीं')}</h2><p>${L('New photos appear here as staff mark attendance.', 'हाज़िरी लगते ही नई फ़ोटो यहाँ आएँगी।')}</p></div>`;
  if (m) {
    const p = P(m.pid), i = l.indexOf(m), fl = m.flags.filter(f => f !== 'face'), R = S.cfg.radius, ext = R * 1.5, [x, y] = xy(Math.min(m.d, ext * .86), m.deg), col = m.verdict === 'in' ? '#15803d' : m.verdict === 'edge' ? '#b45309' : '#1d5fd1';
    main = `<div class="cmp" id="cmp"><div class="hd"><div><h2>${esc(nm(p))}</h2><p>${esc(post(p))}</p></div><span class="cnt">${i + 1} / ${l.length}</span></div>
    ${fl.map(f => `<div class="note warn"><b>${T(FLAGS[f])}</b><p>${f === 'edge' && m.live ? L(`Reported ${dist(m.d)} away, but the GPS error is ${dist(m.acc)}. The person may well be inside.`, `दूरी ${dist(m.d)} दिखी, पर GPS में ${dist(m.acc)} तक की चूक संभव है। व्यक्ति अंदर भी हो सकता है।`) : L(FLAGS[f][2], FLAGS[f][3])}</p></div>`).join('')}
    <div class="pair"><figure><div class="ph pf">${face(p)}</div><figcaption>${L('Profile photo', 'प्रोफ़ाइल फ़ोटो')}</figcaption></figure><figure><div class="ph">${selfie(p, m)}</div><figcaption>${L('Selfie, today ', 'आज की सेल्फ़ी, ')}${m.t}</figcaption></figure>
    <figure><div class="ph"><svg viewBox="${-ext} ${-ext} ${ext * 2} ${ext * 2}">${ground(R, ext)}<circle cx="${x}" cy="${y}" r="${Math.min(m.acc, R * .6)}" fill="${col}" opacity=".2"/><circle cx="${x}" cy="${y}" r="${R * .09}" fill="${col}" stroke="#fff" stroke-width="${R * .03}"/></svg></div><figcaption>${m.verdict === 'field' ? esc(T(PLACES.find(z => z[0] === m.place) || [m.place, m.place])) + ', ' : ''}${dist(m.d)}, GPS ±${dist(m.acc)}</figcaption></figure></div>
    ${S.rejecting ? `<div class="why" role="group" aria-label="${L('Reason', 'कारण')}"><b>${L('Why send it back?', 'लौटाने का कारण?')}</b>${REJ.map((r, k) => B('reject', T(r), '', `data-v="${k}"`)).join('')}${B('norej', L('Cancel', 'रहने दें'), 'txt')}</div>` : `<div class="act">${B('approve', L('Approve', 'स्वीकार करें'), 'ok big')}${B('askrej', L('Send back', 'लौटाएँ'), 'bad big')}<p class="fine">${kbd('A')} ${L('approve', 'स्वीकार')} ${kbd('R')} ${L('send back', 'लौटाएँ')}</p></div>`}</div>`;
  }
  return `<section class="band"><div class="hd"><h1>${L(`${all.length} photos to review`, `${all.length} फ़ोटो की समीक्षा बाकी`)}</h1>${seg('filt', S.filt, [['all', L('All', 'सभी') + ' ' + all.length], ['flag', L('Closer look', 'ध्यान दें') + ' ' + all.filter(flagged).length]], L('Filter', 'छाँटें'))}</div>
  <div class="rev"><div class="ql">${l.map(x => `<button type="button" data-a="pick" data-v="${x.id}" ${x.id === S.sel ? 'aria-current="true"' : ''}>${face(P(x.pid))}<span><strong>${esc(nm(P(x.pid)))}</strong>${flagName(x)}</span></button>`).join('')}${clean > 1 ? B('dlg', L(`Check ${clean} normal photos together`, `${clean} सामान्य फ़ोटो एक साथ देखें`), 'wide', 'data-v="bulk"') : ''}</div>${main}</div></section>
  <section class="band tint" id="reqs"><h2>${L('Leave and correction requests', 'छुट्टी और सुधार के अनुरोध')}</h2>${rq.length ? `<div class="rqs">${rq.map(r => `<div class="rq">${face(P(r.pid))}<div><b>${esc(nm(P(r.pid)))}</b><small>${r.type === 'leave' ? L('Leave', 'छुट्टी') : L('Correction', 'सुधार')}, ${span(r)}</small><p>${esc(T(r.reason))}</p><div class="row">${B('reqok', L('Approve', 'स्वीकार करें'), 'ok', `data-v="${r.id}"`)}${B('reqno', L('Decline', 'अस्वीकार'), '', `data-v="${r.id}"`)}</div></div></div>`).join('')}</div>` : `<p>${L('No requests waiting.', 'कोई अनुरोध बाकी नहीं।')}</p>`}</section>`;
}
function vRegister() {
  const days = daysOf(S.month), l = active().filter(p => S.cat === 'all' || p.cat === S.cat);
  return `<section class="band wide"><div class="hd"><h1>${L('Monthly register', 'मासिक उपस्थिति पंजी')}</h1><div class="row np">${B('csv', ic('down') + L('Download for Excel', 'एक्सेल के लिए डाउनलोड'), 'pri')}${B('print', L('Print', 'प्रिंट'))}</div></div>
  <div class="tools">${calNav()}${sel('catsel', [['all', L('All departments', 'सभी विभाग')], ...CATS.map(c => [c.id, T([c.en, c.hi])])], S.cat, `data-i="cat" aria-label="${L('Department', 'विभाग')}"`)}<div class="leg">${['P', 'L', 'F', 'V', 'O', 'A'].map(c => `<span class="lg"><i class="c${c}">${L(ST[c][2], ST[c][3])}</i>${T(ST[c])}</span>`).join('')}</div></div>
  <div class="scroll" id="reg"><table class="reg"><thead><tr><th scope="col">${L('Name', 'नाम')}</th>${days.map(d => `<th scope="col" class="${d === TODAY ? 'td' : dt(d).getDay() ? '' : 'su'}">${dt(d).getDate()}<small>${fd(d, { weekday: 'narrow' })}</small></th>`).join('')}<th scope="col" class="t">${L('Worked', 'कार्य')}</th><th scope="col" class="t">${T(ST.L)}</th><th scope="col" class="t">${T(ST.A)}</th></tr></thead><tbody>${l.map((p, r) => { const t = tally(p, days); return `<tr><th scope="row"><span style="--c:${catOf(p.cat).c}">${esc(nm(p))}</span></th>${days.map((d, k) => { const c = code(p, d), e = S.edits[p.id + '|' + d]; return `<td>${c ? `<button type="button" class="c${c}${e ? ' ed' : ''}" data-a="cell" data-v="${p.id}|${d}" tabindex="${r || k ? -1 : 0}" aria-label="${esc(nm(p))}, ${fd(d)}, ${T(ST[c])}">${L(ST[c][2], ST[c][3])}</button>` : ''}</td>`; }).join('')}<td class="t">${(t.P || 0) + (t.L || 0) + (t.F || 0)}</td><td class="t">${t.L || 0}</td><td class="t">${t.A || 0}</td></tr>`; }).join('')}</tbody></table></div>
  <p class="fine">${L('Select any day to correct it. A reason is needed, and every change is kept in Activity. Corrected days have a dot.', 'सुधारने के लिए कोई भी दिन चुनें। कारण ज़रूरी है और हर बदलाव “गतिविधि” में दर्ज होता है। सुधारे गए दिन पर बिंदु दिखता है।')}</p></section>`;
}
const vPeople = () => `<section class="band"><div class="hd"><h1>${L('Staff accounts', 'कर्मियों के खाते')}</h1>${B('dlg', ic('plus') + L('Add staff member', 'नया कर्मी जोड़ें'), 'pri', 'data-v="add" id="addbtn"')}</div>
  <label class="srch"><span class="vh">${L('Search', 'खोजें')}</span><input id="q2" data-i="q2" type="search" placeholder="${L('Search by name, post or phone', 'नाम, पद या फ़ोन से खोजें')}" value="${esc(S.q)}"></label><div id="acc">${accRows()}</div></section>`;
function accRows() {
  const q = S.q.trim().toLowerCase(), l = S.staff.filter(p => !q || [p.en, p.hi, p.pe, p.ph, p.phone].join(' ').toLowerCase().includes(q));
  const R = { admin: L('Admin', 'एडमिन'), reviewer: L('Reviewer', 'समीक्षक'), staff: L('Staff', 'कर्मी') };
  return l.length ? `<table class="stack acc"><thead><tr><th>${L('Name', 'नाम')}</th><th>${L('Phone (login)', 'फ़ोन (लॉगिन)')}</th><th>${L('Shift', 'शिफ़्ट')}</th><th>${L('Access', 'भूमिका')}</th><th>${L('Account', 'खाता')}</th></tr></thead><tbody>${l.map(p => `<tr class="${p.active ? '' : 'off'}"><td><span class="nmc">${face(p)}<span><strong>${esc(nm(p))}</strong><small>${esc(post(p))}</small></span></span></td><td>${p.phone}</td><td>${T([SHIFTS[p.shift].en, SHIFTS[p.shift].hi])}</td><td><span class="rl r-${p.role}">${R[p.role]}</span></td><td><span class="row">${B('pwd', L('New password', 'नया पासवर्ड'), 'sm', `data-v="${p.id}"`)}${p.role === 'admin' ? '' : B('onoff', p.active ? L('Stop login', 'लॉगिन रोकें') : L('Allow login', 'लॉगिन चालू करें'), 'sm', `data-v="${p.id}"`)}</span></td></tr>`).join('')}</tbody></table>` : `<p class="empty">${L('No one matches.', 'कोई नहीं मिला।')}</p>`;
}
function rulePrev() {
  const ms = S.marks.filter(m => m.kind === 'in' && m.verdict !== 'field' && seen(m)), ins = ms.filter(m => m.d <= S.cfg.radius).length, R = S.cfg.radius, ext = Math.max(92, R * 1.2);
  return `<svg class="map" viewBox="${-ext} ${-ext} ${ext * 2} ${ext * 2}" role="img" aria-label="${dist(R)}">${ground(R, ext)}${ms.map(m => { const [x, y] = xy(m.d, m.deg); return `<circle cx="${x}" cy="${y}" r="${ext * .024}" fill="${m.d <= R ? '#15803d' : '#c5283d'}" stroke="#fff" stroke-width="${ext * .007}"/>`; }).join('')}${tagG(0, R, ext / 150, dist(R), '#111827')}</svg><p class="big1">${L(`${ins} of today’s ${ms.length} marks at the centre fall inside ${dist(R)}`, `केंद्र पर आज की ${ms.length} हाज़िरी में से ${ins} ${dist(R)} के अंदर हैं`)}</p>`;
}
const vRules = () => `<section class="band"><div class="hd"><div><h1>${L('Place and time rules', 'स्थान और समय के नियम')}</h1></div></div><div class="rules"><div class="set">
  <div class="opt"><label for="rad">${L('Allowed distance', 'मान्य दूरी')}</label><output id="rado">${dist(S.cfg.radius)}</output><input id="rad" data-i="rad" type="range" min="25" max="200" step="5" value="${S.cfg.radius}" style="--p:${(S.cfg.radius - 25) / 1.75}%"><p class="fine">${L('You asked for 50 m. Inside a building GPS can be off by 20 m or more, so test it in the ward and labour room first.', 'आपने 50 मीटर कहा है। भवन के अंदर GPS में 20 मीटर या अधिक की चूक हो सकती है, इसलिए पहले वार्ड और प्रसव कक्ष में जाँचें।')}</p></div>
  <div class="opt"><label for="gra">${L('Late after', 'इसके बाद देर')}</label><output id="grao">${S.cfg.grace} ${L('min', 'मिनट')}</output><input id="gra" data-i="gra" type="range" min="0" max="60" step="5" value="${S.cfg.grace}" style="--p:${S.cfg.grace / .6}%"><p class="fine" id="late">${lateText()}</p></div>
  <div class="opt"><label class="tg"><span>${L('Mark leaving time too', 'जाने का समय भी दर्ज करें')}</span><input type="checkbox" role="switch" id="cout" data-i="cout" ${S.cfg.out ? 'checked' : ''}></label><label class="tg"><span>${L('Allow field duty outside the circle', 'घेरे के बाहर क्षेत्र ड्यूटी की अनुमति')}</span><input type="checkbox" role="switch" id="cfield" data-i="cfield" ${S.cfg.field ? 'checked' : ''}></label></div>
  <div class="opt ln"><label for="keep">${L('Delete photos after', 'फ़ोटो हटाएँ')}</label>${sel('keep', [['30', L('30 days', '30 दिन बाद')], ['90', L('90 days', '90 दिन बाद')], ['180', L('180 days', '180 दिन बाद')]], String(S.cfg.keep), 'data-i="keep"')}</div>
  <div class="opt"><div class="ll"><div><label for="lat">${L('Centre point, latitude', 'केंद्र बिंदु, अक्षांश')}</label><input id="lat" data-i="lat" inputmode="decimal" value="${esc(S.cfg.lat)}"></div><div><label for="lng">${L('Longitude', 'देशांतर')}</label><input id="lng" data-i="lng" inputmode="decimal" value="${esc(S.cfg.lng)}"></div></div><p class="fine">${L('This is Nanpur village from Wikidata, not the building. Measure the real point at the CHC.', 'यह विकिडेटा से नानपुर गाँव का बिंदु है, भवन का नहीं। असली बिंदु सीएचसी पर मापें।')}</p></div></div><div id="rprev">${rulePrev()}</div></div></section>`;
const lateText = () => { const n = S.marks.filter(m => seen(m) && isLate(m)).length; return L(`With this rule, ${n} ${n === 1 ? 'person is' : 'people are'} late today.`, `इस नियम से आज ${n} कर्मी देर से हैं।`); };
const vLog = () => `<section class="band"><h1>${L('Activity', 'गतिविधि')}</h1><p>${L('Every approval, correction and rule change is listed here and cannot be edited.', 'हर स्वीकृति, सुधार और नियम बदलाव यहाँ दर्ज होता है और इसे बदला नहीं जा सकता।')}</p><ol class="logl">${S.log.map(x => `<li><time>${x.t}</time>${x.who && P(x.who) ? face(P(x.who)) : ''}<span><strong>${x.who && P(x.who) ? esc(nm(P(x.who))) : ''}</strong>${esc(T(x.x))}</span></li>`).join('')}</ol></section>`;

/* ---------- plan ---------- */
const FLOWSTEPS = [
  [['Phone reads the place', 'फ़ोन स्थान पढ़ता है'], ['Only while marking. Never in the background.', 'सिर्फ़ हाज़िरी लगाते समय। बाद में कभी नहीं।']],
  [['Live selfie', 'ताज़ा सेल्फ़ी'], ['Camera only. Old photos from the gallery cannot be used.', 'केवल कैमरे से। गैलरी की पुरानी फ़ोटो नहीं चलेगी।']],
  [['Server checks', 'सर्वर जाँचता है'], ['Distance, time and repeated photos are checked on the server, not on the phone.', 'दूरी, समय और दोहराई फ़ोटो की जाँच सर्वर पर होती है, फ़ोन पर नहीं।']],
  [['Reviewer looks', 'समीक्षक देखते हैं'], ['A person approves the photo or sends it back with a reason.', 'एक व्यक्ति फ़ोटो स्वीकार करता है या कारण के साथ लौटाता है।']],
  [['Register fills itself', 'पंजी अपने आप भरती है'], ['The in-charge sees today live and the month as a register.', 'प्रभारी आज की स्थिति और महीने की पंजी देखते हैं।']]];
const LESSONS = [
  [['Bihar ANMs protested a face-scan app in 2024: two scans a day in areas with weak network.', '2024 में बिहार की एएनएम ने फ़ेस-स्कैन ऐप का विरोध किया: कमज़ोर नेटवर्क में दिन में दो बार स्कैन।'], ['Works without network and sends later. Field duty is a normal choice.', 'बिना नेटवर्क चलता है, बाद में भेजता है। क्षेत्र ड्यूटी एक सामान्य विकल्प है।'], 'MediaNama', 'https://www.medianama.com/2024/09/223-midwives-in-bihar-protest-use-of-biometric-attendance/'],
  [['Telangana staff passed a face app with old photos. One used a photo of the Chief Minister.', 'तेलंगाना में पुरानी फ़ोटो से हाज़िरी लगी। एक ने मुख्यमंत्री की फ़ोटो लगाई।'], ['Live camera only, repeated photos are flagged, and a person looks at each one.', 'केवल ताज़ा फ़ोटो, दोहराई फ़ोटो पर चेतावनी, और हर फ़ोटो कोई व्यक्ति देखता है।'], 'Telangana Today', 'https://telanganatoday.com/panchayat-secretaries-mark-attendance-with-cms-photos-shirtless-selfies-on-facial-recognition-app'],
  [['Haryana health staff resisted a location app over privacy and use of personal phones.', 'हरियाणा के स्वास्थ्य कर्मियों ने निजता और निजी फ़ोन को लेकर लोकेशन ऐप का विरोध किया।'], ['No Aadhaar or bank details. A plain notice says what is kept and for how long.', 'आधार या बैंक की जानकारी नहीं। साफ़ सूचना कि क्या और कब तक रखा जाता है।'], 'The Tribune', 'https://www.tribuneindia.com/news/haryana/geo-fencing-attendance-app-faces-resistance-from-health-employees'],
  [['Rural job scheme workers were marked absent by app errors and had no way to fix it.', 'ग्रामीण रोज़गार योजना में ऐप की गलती से मज़दूर अनुपस्थित हुए और सुधार का रास्ता नहीं था।'], ['Anyone can ask for a correction from their own record.', 'हर कर्मी अपने रिकॉर्ड से सुधार माँग सकता है।'], 'Slate', 'https://slate.com/technology/2023/04/digital-india-mgnrega-protest.html']];
const DECIDE = [
  ['use', ['What is this record for?', 'यह रिकॉर्ड किस काम का है?'], [['Internal monitoring only', 'केवल आंतरिक निगरानी'], ['Also for salary, with district approval', 'वेतन के लिए भी, ज़िले की स्वीकृति से']], ['Bihar already links salary to its own biometric attendance, so we suggest starting with monitoring.', 'बिहार में वेतन पहले से सरकारी बायोमेट्रिक हाज़िरी से जुड़ा है, इसलिए निगरानी से शुरुआत बेहतर है।']],
  ['rev', ['Who checks the photos each day?', 'रोज़ फ़ोटो कौन देखेगा?'], [['Block Health Manager', 'प्रखंड स्वास्थ्य प्रबंधक'], ['Dr. Deepak Kumar', 'डॉ. दीपक कुमार'], ['Someone else', 'कोई और']], ['No one can approve their own photo.', 'कोई अपनी फ़ोटो स्वयं स्वीकार नहीं कर सकता।']],
  ['who', ['Who is included?', 'कौन-कौन शामिल होंगे?'], [['Staff at the CHC only', 'केवल सीएचसी के कर्मी'], ['CHC and sub-centre staff', 'सीएचसी और उपकेंद्र के कर्मी'], ['Everyone, with ASHAs', 'सभी, आशा सहित']], ['Sub-centre staff need field duty or their own circle.', 'उपकेंद्र कर्मियों को क्षेत्र ड्यूटी या अलग घेरा चाहिए।']],
  ['late', ['When is someone late?', 'देर कब मानी जाए?'], [['After 10 minutes', '10 मिनट बाद'], ['After 15 minutes', '15 मिनट बाद'], ['After 30 minutes', '30 मिनट बाद']], ['Shift timings in this demo are examples.', 'इस डेमो में शिफ़्ट का समय केवल उदाहरण है।']],
  ['phone', ['If someone has no smartphone?', 'जिसके पास स्मार्टफ़ोन नहीं?'], [['Reviewer enters it with a reason', 'समीक्षक कारण के साथ दर्ज करें'], ['One shared phone at the CHC', 'सीएचसी पर एक साझा फ़ोन']], ['The first is already in the register of this demo.', 'पहला विकल्प इस डेमो की पंजी में है।']]];
const vPlan = () => `<section class="band first"><h1>${L('How one attendance travels', 'एक हाज़िरी का सफ़र')}</h1><ol class="fl5">${FLOWSTEPS.map(([a, b], i) => `<li>${[markMini(), selfieMini(), chkMini(), eyeMini(), regMini()][i]}<h3>${T(a)}</h3><p>${T(b)}</p></li>`).join('')}</ol>
  <table class="verd"><thead><tr><th>${L('Phone says', 'फ़ोन बताता है')}</th><th>${L('What happens', 'क्या होता है')}</th></tr></thead><tbody><tr><td>${sic('P')}<b>${L('Within 50 m', '50 मीटर के अंदर')}</b></td><td>${L('Marked present. The photo goes to the reviewer.', 'उपस्थिति दर्ज। फ़ोटो समीक्षक के पास जाती है।')}</td></tr><tr><td>${sic('L')}<b>${L('Just outside, weak GPS', 'थोड़ा बाहर, कमज़ोर GPS')}</b></td><td>${L('Accepted, with a note for the reviewer.', 'स्वीकार, समीक्षक के लिए टिप्पणी के साथ।')}</td></tr><tr><td>${sic('A')}<b>${L('Clearly outside', 'साफ़ तौर पर बाहर')}</b></td><td>${L('Not accepted. Come closer, or choose field duty.', 'स्वीकार नहीं। पास आएँ या क्षेत्र ड्यूटी चुनें।')}</td></tr></tbody></table></section>
  <section class="band"><h2>${L('What went wrong elsewhere, and our answer', 'दूसरी जगह क्या गड़बड़ हुई, और हमारा उपाय')}</h2><div class="less">${LESSONS.map(([a, b, n, u]) => `<div><p>${T(a)} <a href="${u}" target="_blank" rel="noopener">${n}</a></p><p>${T(b)}</p></div>`).join('')}</div>
  <p class="fine">${L('News pages were read as search extracts, not in full. Staff posts follow State Health Society Bihar documents and reports of Bihar’s 47-post CHC pattern. The number of people here is a sample, not the sanctioned strength of Nanpur.', 'समाचार पृष्ठ खोज के अंश के रूप में पढ़े गए, पूरे नहीं। पद राज्य स्वास्थ्य समिति बिहार के दस्तावेज़ों और 47 पदों वाले सीएचसी ढाँचे की ख़बरों पर आधारित हैं। यहाँ कर्मियों की संख्या उदाहरण है, नानपुर का स्वीकृत बल नहीं।')}</p></section>
  <section class="band tint"><h2>${L('What we would build', 'हम क्या बनाएँगे')}</h2><div class="arch">${[
    [['Staff phone', 'कर्मी का फ़ोन'], ['A website that installs like an app. Camera, location, saves without network.', 'वेबसाइट जो ऐप की तरह चलती है। कैमरा, स्थान, बिना नेटवर्क भी सुरक्षित।']],
    [['Server', 'सर्वर'], ['Checks login, distance and time. Keeps its own clock.', 'लॉगिन, दूरी और समय जाँचता है। अपनी घड़ी रखता है।']],
    [['Records and photos', 'रिकॉर्ड और फ़ोटो'], ['Private database and photo store. Staff can open only their own.', 'निजी डेटाबेस और फ़ोटो भंडार। कर्मी केवल अपना देख सकते हैं।']],
    [['Reviewer and in-charge', 'समीक्षक और प्रभारी'], ['Same website on a phone or office computer.', 'वही वेबसाइट, फ़ोन या कार्यालय के कंप्यूटर पर।']]].map(([a, b]) => `<div><h3>${T(a)}</h3><p>${T(b)}</p></div>`).join('')}</div>
  <p>${L('One limit to know: a website cannot reliably catch a fake-GPS app. The reviewer is the safeguard. An Android app could add that check later.', 'एक सीमा: वेबसाइट नक़ली GPS ऐप को पक्के तौर पर नहीं पकड़ सकती। समीक्षक ही सुरक्षा हैं। बाद में एंड्रॉइड ऐप से यह जाँच जुड़ सकती है।')}</p></section>
  <section class="band" id="decide"><h2>${L('Five decisions before we build', 'बनाने से पहले पाँच निर्णय')}</h2><p>${L('Choose here, then copy the answers and send them back.', 'यहाँ चुनें, फिर उत्तर कॉपी करके भेजें।')}</p><div class="dec">${DECIDE.map(([k, q, o, h]) => `<fieldset><legend>${T(q)}</legend><p>${T(h)}</p>${o.map((x, i) => `<label><input type="radio" name="d-${k}" data-i="ans" data-k="${k}" value="${i}" ${S.ans[k] === i ? 'checked' : ''}><span>${T(x)}</span></label>`).join('')}</fieldset>`).join('')}</div>${B('copyans', L('Copy my answers', 'मेरे उत्तर कॉपी करें'), 'pri big')}</section>`;






/* ---------- dialogs ---------- */
function dialog() {
  const d = S.dlg; if (!d) return ''; const x = `<button type="button" class="x" data-a="close" aria-label="${L('Close', 'बंद करें')}">${ic('x')}</button>`, err = '<p class="err" role="alert"></p>', sub = (t) => `<button class="b pri big wide" type="submit">${t}</button>`;
  if (d.t === 'cmd') return `<div class="cq">${ic('find')}<input id="cq" data-i="cq" type="search" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="cl" aria-label="${L('Search', 'खोजें')}" placeholder="${L('Search staff or go to a page', 'कर्मी खोजें या पृष्ठ पर जाएँ')}">${kbd('Esc')}</div><div id="cl" role="listbox">${cmdList('')}</div>`;
  if (d.t === 'ctl') return `${x}<div class="ctl">${ctlBody()}</div>`;
  if (d.t === 'more') return `${x}<h2>${L('More', 'और')}</h2><div class="mr">${MORE().map(([k, t, i]) => `<button type="button" data-a="jump" data-v="${k}" ${S.route === k ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span></button>`).join('')}<button type="button" data-a="logout">${ic('out')}<span>${L('Log out', 'लॉगआउट')}</span></button></div>`;
  if (d.t === 'person') {
    const p = P(d.id), c = todayCode(p), ch = []; let b = p; while (b && b.boss && P(b.boss)) { b = P(b.boss); ch.push(b); }
    const days = Array.from({ length: 30 }, (_, i) => addD(TODAY, -i - 1)), t = tally(p, days), due = days.length - (t.O || 0) - (t.V || 0), m = markOf(p.id);
    return `${x}<div class="prof">${face(p)}<h2>${esc(nm(p))}</h2><p>${esc(post(p))}</p>${isMgr() ? chip(c) : ''}</div><dl><dt>${L('Department', 'विभाग')}</dt><dd>${T([catOf(p.cat).en, catOf(p.cat).hi])}</dd><dt>${L('Reports to', 'रिपोर्ट')}</dt><dd>${ch.length ? ch.map(z => esc(nm(z))).join(' › ') : L('Civil Surgeon, Sitamarhi', 'सिविल सर्जन, सीतामढ़ी')}</dd>${isMgr() ? `${m ? `<dt>${L('Marked today', 'आज की हाज़िरी')}</dt><dd>${m.t}, ${dist(m.d)}</dd>` : ''}<dt>${L('Phone', 'फ़ोन')}</dt><dd>${p.phone}</dd>${p.isNew ? '' : `<dt>${L('Last 30 days', 'पिछले 30 दिन')}</dt><dd>${L(`Worked ${(t.P || 0) + (t.L || 0) + (t.F || 0)} of ${due} duty days, late ${t.L || 0}`, `${due} ड्यूटी दिनों में ${(t.P || 0) + (t.L || 0) + (t.F || 0)} दिन कार्य, ${t.L || 0} दिन देर`)}</dd>`}` : ''}</dl>`;
  }
  if (d.t === 'leave' || d.t === 'fix') { const fx = d.t === 'fix';
    return `${x}<h2>${fx ? L('Ask for a correction', 'सुधार माँगें') : L('Ask for leave', 'छुट्टी माँगें')}</h2><form data-f="req" novalidate><label for="rf">${fx ? L('Which day?', 'कौन-सा दिन?') : L('From', 'कब से')}</label><input id="rf" type="date" value="${d.day || (fx ? addD(TODAY, -1) : addD(TODAY, 1))}" ${fx ? `max="${TODAY}"` : `min="${TODAY}"`}>${fx ? '' : `<label for="rt">${L('Until', 'कब तक')}</label><input id="rt" type="date" value="${addD(TODAY, 1)}" min="${TODAY}">`}<label for="rr">${L('Reason', 'कारण')}</label><textarea id="rr" rows="3" maxlength="200"></textarea>${err}${sub(L('Send request', 'अनुरोध भेजें'))}</form>`; }
  if (d.t === 'cell') { const [id, day] = d.id.split('|'), p = P(id), c = code(p, day), e = S.edits[d.id];
    return `${x}<h2>${esc(nm(p))}</h2><p>${fd(day, { weekday: 'long', day: 'numeric', month: 'long' })}</p>${e ? `<p class="fine">${L('Corrected already: ', 'पहले सुधारा गया: ')}${esc(T(e.r))}</p>` : ''}<form data-f="cell" novalidate><fieldset class="pickst"><legend>${L('Change to', 'बदलें')}</legend>${['P', 'L', 'F', 'V', 'O', 'A'].map(k => `<label><input type="radio" name="cst" value="${k}" ${k === c ? 'checked' : ''}><span>${chip(k)}</span></label>`).join('')}</fieldset><label for="cr">${L('Reason (required)', 'कारण (ज़रूरी)')}</label><input id="cr" maxlength="120">${err}${sub(L('Save correction', 'सुधार सहेजें'))}</form>`; }
  if (d.t === 'add') return `${x}<h2>${L('Add staff member', 'नया कर्मी जोड़ें')}</h2><form data-f="add" class="g2" novalidate><div><label for="ae">${L('Name in English', 'नाम अंग्रेज़ी में')}</label><input id="ae" maxlength="40"></div><div><label for="ah">${L('Name in Hindi', 'नाम हिंदी में')}</label><input id="ah" maxlength="40"></div><div><label for="ap">${L('Phone (this is the login)', 'फ़ोन (यही लॉगिन है)')}</label><input id="ap" inputmode="numeric" maxlength="10"></div><div><label for="ao">${L('Post', 'पद')}</label><input id="ao" maxlength="50"></div><div><label for="ac">${L('Department', 'विभाग')}</label>${sel('ac', CATS.map(c => [c.id, T([c.en, c.hi])]), 'nur')}</div><div><label for="as">${L('Shift', 'शिफ़्ट')}</label>${sel('as', Object.entries(SHIFTS).map(([k, s]) => [k, T([s.en, s.hi]) + ' ' + s.from + '–' + s.to]), 'G')}</div><div><label for="ab">${L('Reports to', 'किसे रिपोर्ट')}</label>${sel('ab', S.staff.filter(p => p.id === 'dk' || S.staff.some(q => q.boss === p.id)).map(p => [p.id, nm(p)]), 'dk')}</div><div><label for="aw">${L('First password', 'पहला पासवर्ड')}</label><input id="aw" value="${newPw()}" maxlength="24"></div><div class="full">${err}${sub(L('Create login', 'लॉगिन बनाएँ'))}</div></form>`;
  if (d.t === 'pw' || d.t === 'mypw') return `${x}<h2>${d.t === 'pw' ? L('New password for ', 'नया पासवर्ड: ') + esc(nm(P(d.id))) : L('Change password', 'पासवर्ड बदलें')}</h2><p>${d.t === 'pw' ? L('Tell them this password in person. You can replace a password but never see the one they choose.', 'यह पासवर्ड उन्हें स्वयं बताएँ। आप पासवर्ड बदल सकते हैं, पर उनका चुना पासवर्ड देख नहीं सकते।') : L('Use at least 8 characters.', 'कम से कम 8 अक्षर रखें।')}</p><form data-f="pw" novalidate><label for="np">${L('New password', 'नया पासवर्ड')}</label><input id="np" value="${d.t === 'pw' ? newPw() : ''}" maxlength="24" autocomplete="off">${err}${sub(L('Save password', 'पासवर्ड सहेजें'))}</form>`;
  if (d.t === 'bulk') { const l = queue().filter(m => !flagged(m)); return `${x}<h2>${L('Normal photos', 'सामान्य फ़ोटो')}</h2><p>${L('Profile on the left, today on the right. Untick anyone who does not match.', 'बाएँ प्रोफ़ाइल, दाएँ आज की फ़ोटो। जो मेल न खाए उस पर से निशान हटाएँ।')}</p><form data-f="bulk"><div class="bulk">${l.map(m => `<label><input type="checkbox" value="${m.id}" checked><span class="duo">${face(P(m.pid))}${selfie(P(m.pid), m)}</span><b>${esc(nm(P(m.pid)))}</b></label>`).join('')}</div>${sub(L('Approve ticked photos', 'निशान वाली फ़ोटो स्वीकार करें'))}</form>`; }
  if (d.t === 'priv') return `${x}<h2>${L('Your photo and location', 'आपकी फ़ोटो और स्थान')}</h2><ul class="pl">${[L('Location is read only when you mark attendance.', 'स्थान केवल हाज़िरी लगाते समय पढ़ा जाता है।'), L('Your photo is seen only by the reviewer and the in-charge.', 'फ़ोटो केवल समीक्षक और प्रभारी देखते हैं।'), L(`Photos are deleted after ${S.cfg.keep} days.`, `फ़ोटो ${S.cfg.keep} दिन बाद हटा दी जाती है।`), L('No Aadhaar or bank details are collected.', 'आधार या बैंक की जानकारी नहीं ली जाती।'), L('If something is wrong, ask for a correction from My record.', 'गलती हो तो “रिकॉर्ड” से सुधार माँगें।')].map(t => `<li>${t}</li>`).join('')}</ul>`;
  return '';
}
function cmdList(q) {
  q = q.trim().toLowerCase(); const g = isMgr() ? [['today', ['Today', 'आज'], 'today'], ['review', ['Review', 'समीक्षा'], 'review'], ['register', ['Register', 'पंजी'], 'register'], ...(isAdmin() ? [['people', ['Accounts', 'खाते'], 'people'], ['rules', ['Rules', 'नियम'], 'rules'], ['log', ['Activity', 'गतिविधि'], 'log']] : [])] : [];
  const pg = [...g, ...(S.user ? [['me', ['My attendance', 'मेरी हाज़िरी'], 'user']] : [['login', ['Log in', 'लॉगिन'], 'user']]), ['staff', ['Staff', 'कर्मी'], 'staff'], ['plan', ['How it works', 'यह कैसे चलता है'], 'plan'], ['home', ['Home', 'मुख्य पृष्ठ'], 'home']].filter(x => !q || x[1].join(' ').toLowerCase().includes(q));
  const pp = active().filter(p => !q || [p.en, p.hi, p.pe, p.ph].join(' ').toLowerCase().includes(q)).slice(0, q ? 7 : 4), row = (a, v, i, t, s_) => `<button type="button" role="option" tabindex="-1" data-a="${a}" data-v="${v}">${i}<span>${t}</span><small>${s_}</small></button>`;
  const r = (pg.length ? `<h3>${L('Pages', 'पृष्ठ')}</h3>` + pg.map(x => row('jump', x[0], ic(x[2]), T(x[1]), '')).join('') : '') , w = pp.length ? `<h3>${L('Staff', 'कर्मी')}</h3>` + pp.map(p => row('person', p.id, face(p), esc(nm(p)), esc(post(p)))).join('') : '';
  return ((q ? w + r : r + w) || `<p class="empty">${L('No one matches. Try a shorter name.', 'कोई नहीं मिला। छोटा नाम लिखकर देखें।')}</p>`).replace('role="option"', 'role="option" aria-selected="true"');
}
const newPw = () => ['kamal', 'aam', 'nadi', 'suraj', 'machhli', 'dhan'][Math.random() * 6 | 0] + (1000 + Math.random() * 9000 | 0);

/* ---------- tour ---------- */
const login = id => { if (S.user !== id) { stopCam(); S.user = id; S.flow = null; S.tab = 'home'; } };
const resetSk = () => { S.marks = S.marks.filter(m => m.pid !== 'sk'); S.sim = { ...S.sim, x: 12, y: 16, acc: 8, net: true, clock: '09:05' }; delete S.edits['sk|' + TODAY]; S.outbox = []; };
const TOUR = [
  { go() { S.route = 'home'; S.user = null; }, s: '#cats', t: ['One site for the whole centre', 'पूरे केंद्र के लिए एक साइट'], x: ['The first page shows seven departments. Choose any one to see its people.', 'पहले पृष्ठ पर सात विभाग हैं। किसी को भी चुनकर उसके कर्मी देखें।'] },
  { go() { S.route = 'staff'; S.view = 'org'; S.user = null; }, s: '.topn', t: ['Everyone has a profile', 'हर कर्मी की प्रोफ़ाइल'], x: ['Here is who reports to whom, up to Dr. Deepak Kumar. Switch to Departments to search by name.', 'यहाँ दिखता है कि कौन किसे रिपोर्ट करता है, डॉ. दीपक कुमार तक। नाम से खोजने के लिए “विभाग” चुनें।'] },
  { go() { S.route = 'login'; S.user = null; S.lph = P('sk').phone; }, s: '.pane', t: ['Log in with phone and password', 'फ़ोन और पासवर्ड से लॉगिन'], x: ['The in-charge creates the login. Here Sunita, a made-up ANM, is about to log in.', 'लॉगिन प्रभारी बनाते हैं। यहाँ काल्पनिक एएनएम सुनीता लॉगिन कर रही हैं।'] },
  { go() { login('sk'); resetSk(); S.route = 'me'; S.flow = { step: 1, kind: 'in' }; }, s: '#markmap', t: ['Step 1: the 50 metre check', 'चरण 1: 50 मीटर की जाँच'], x: ['The phone finds the distance. Drag the marker out of the circle and watch the answer change.', 'फ़ोन दूरी पता करता है। चिह्न को घेरे से बाहर खींचें और देखें कि उत्तर कैसे बदलता है।'] },
  { go() { login('sk'); resetSk(); S.route = 'me'; S.sim.x = 420; S.sim.y = 480; S.flow = { step: 1, kind: 'in', askField: true }; }, s: '#phone .note', t: ['Outside the circle', 'घेरे से बाहर'], x: ['From the market, attendance is not accepted. Staff on village duty choose the place, and the reviewer checks it.', 'बाज़ार से हाज़िरी स्वीकार नहीं होती। गाँव की ड्यूटी वाले स्थान चुनते हैं और समीक्षक जाँचते हैं।'] },
  { go() { login('sk'); resetSk(); S.route = 'me'; S.flow = { step: 2, kind: 'in' }; }, s: '.view', t: ['Step 2: one selfie', 'चरण 2: एक सेल्फ़ी'], x: ['Camera only, no old photos. Press the round button, or choose “Use my camera” to try your own.', 'केवल कैमरे से, पुरानी फ़ोटो नहीं। गोल बटन दबाएँ, या “मेरा कैमरा खोलें” से अपना आज़माएँ।'] },
  { go() { login('sk'); resetSk(); S.route = 'me'; S.flow = { step: 2, kind: 'in', shot: true }; doSend(); }, s: '.fin', t: ['Done, and sent for review', 'हो गया, समीक्षा के लिए भेजा'], x: ['Sunita sees the time and distance. With no network, it is saved on the phone and sent later.', 'सुनीता को समय और दूरी दिखती है। नेटवर्क न हो तो फ़ोन में रहती है और बाद में जाती है।'] },
  { go() { if (!markOf('sk')) { login('sk'); resetSk(); S.flow = { step: 2, kind: 'in', shot: true }; doSend(); } login('am'); S.route = 'review'; S.filt = 'all'; S.rejecting = false; const m = markOf('sk'); if (m && m.rev === 'pending') S.sel = m.id; }, s: '#cmp', t: ['The reviewer compares', 'समीक्षक मिलान करते हैं'], x: ['Sunita’s selfie has arrived beside the profile photo and place. Approve it, or send it back with a reason.', 'सुनीता की सेल्फ़ी प्रोफ़ाइल फ़ोटो और स्थान के साथ आ गई है। स्वीकार करें या कारण के साथ लौटाएँ।'] },
  { go() { login('am'); S.route = 'review'; S.filt = 'all'; S.rejecting = false; const m = queue().find(m => m.pid === 'jk'); if (m) S.sel = m.id; }, s: '#cmp .pair', t: ['Why a person must look', 'किसी व्यक्ति का देखना क्यों ज़रूरी है'], x: ['Place and time are right here, but the two photos do not match. This is a different person.', 'यहाँ स्थान और समय सही हैं, पर दोनों फ़ोटो मेल नहीं खातीं। यह कोई और व्यक्ति है।'] },
  { go() { login('dk'); S.route = 'today'; S.cat = 'all'; }, s: '#pres', t: ['The in-charge sees everyone', 'प्रभारी सबको देखते हैं'], x: ['Every marker in the circle is someone who has marked. Press one for details. People who have not marked are listed beside it.', 'घेरे में दिख रहे हर कर्मी की हाज़िरी लग चुकी है। विवरण के लिए चिह्न दबाएँ। बाकी नाम साथ की सूची में हैं।'] },
  { go() { login('dk'); S.route = 'register'; S.cat = 'all'; S.month = TODAY.slice(0, 7); }, s: '#reg', t: ['The register fills itself', 'पंजी अपने आप भरती है'], x: ['The familiar monthly register, ready for Excel or print. Select a day to correct it with a reason.', 'जानी-पहचानी मासिक पंजी, एक्सेल या प्रिंट के लिए तैयार। कारण के साथ सुधारने के लिए दिन चुनें।'] },
  { go() { login('dk'); S.route = 'people'; S.q = ''; }, s: '#addbtn', t: ['The in-charge controls logins', 'लॉगिन प्रभारी के हाथ में'], x: ['Add a person, give a new password, or stop a login. Add yourself, then log in with that number.', 'कर्मी जोड़ें, नया पासवर्ड दें या लॉगिन रोकें। अपना नाम जोड़कर उसी नंबर से लॉगिन करें।'] },
  { go() { login('dk'); S.route = 'rules'; }, s: '#rprev', t: ['Change the 50 metre rule', '50 मीटर का नियम बदलें'], x: ['Move the slider to see how many of today’s marks would be inside a smaller or larger circle.', 'स्लाइडर हिलाकर देखें कि छोटे या बड़े घेरे में आज की कितनी हाज़िरी आएगी।'] },
  { go() { S.route = 'plan'; }, s: '#decide', t: ['Your decisions', 'आपके निर्णय'], x: ['That is the full system. Five answers from you are needed before development starts.', 'यही पूरी व्यवस्था है। बनाना शुरू करने से पहले आपके पाँच उत्तर चाहिए।'] }];
function dock() {
  if (S.tour < 0) return ''; const s = TOUR[S.tour], n = TOUR.length;
  return `<div class="dock" role="region" aria-label="${L('Walkthrough', 'गाइड')}"><div class="pg"><i style="width:${(S.tour + 1) / n * 100}%"></i></div><div class="dk"><div aria-live="polite"><strong>${T(s.t)}</strong><p>${T(s.x)}</p></div><div class="row"><small>${S.tour + 1} / ${n}</small>${B('tprev', L('Back', 'पीछे'), '', S.tour ? '' : 'disabled')}${B('tnext', S.tour === n - 1 ? L('Finish', 'समाप्त') : L('Next', 'आगे'), 'inv')}${B('tend', L('Close', 'बंद करें'), 'txt')}</div></div></div>`;
}
function tourTo(i) { S.dlg = null; S.tour = i; TOUR[i].go(); render(true); }

/* ---------- actions ---------- */
let stream;
const stopCam = () => { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } };
function doSend() {
  const f = S.flow, h = here(), v = f.field ? 'field' : judge(h.d, S.sim.acc), fl = []; if (v === 'edge') fl.push('edge'); if (v === 'field') fl.push('field'); if (!S.sim.net) fl.push('latesent');
  const m = { id: 'x' + Date.now() + (Math.random() * 99 | 0), pid: S.user, kind: f.kind, t: S.sim.clock, d: h.d, deg: h.deg, acc: S.sim.acc, rev: S.sim.net ? 'pending' : 'wait', queued: !S.sim.net, by: '', flags: fl, place: f.place || '', verdict: v, url: f.url, live: true };
  S.marks = S.marks.filter(x => !(x.pid === S.user && x.kind === f.kind)); S.marks.push(m); f.mark = m; f.step = 3;
}
const A = {
  go(v) { if (v !== 'login') S.lph = ''; S.route = v; S.flow = null; S.q = ''; if (v === 'today' || v === 'register') S.cat = 'all'; if (v === 'staff') S.cat = 'all'; stopCam(); render(true); },
  lang(v) { S.lang = v; document.documentElement.lang = v; render(); }, view(v) { S.view = v; render(); }, cat(v) { S.route = 'staff'; S.view = 'list'; S.cat = v; S.q = ''; render(true); }, catf(v) { S.cat = v; render(); },
  as(v) { login(v); S.route = v === 'sk' ? 'me' : v === 'am' ? 'review' : 'today'; S.cat = 'all'; render(true); },
  fill(v) { S.lph = P(v).phone; render(); $('form[data-f=login] [type=submit]').focus(); }, eye(v, el) { const i = $('#pw'), s = i.type === 'password'; i.type = s ? 'text' : 'password'; el.textContent = s ? L('Hide', 'छिपाएँ') : L('Show', 'दिखाएँ'); },
  who() { if (innerWidth > 600) return A.logout(); if (isMgr()) return A.dlg('more'); stopCam(); S.flow = null; S.route = 'me'; S.tab = 'pro'; render(true); },
  logout() { stopCam(); S.dlg = null; S.user = null; S.route = 'home'; S.flow = null; S.lph = ''; render(true); },
  reset() { stopCam(); const l = S.lang; S = fresh(l); render(true); toast(L('Demo data is back to the start.', 'डेमो डेटा शुरुआत पर लौट आया।')); },
  tab(v) { S.tab = v; render(); }, flow(v) { S.flow = { step: 1, kind: v }; render(); }, back() { stopCam(); if (S.flow.step === 2) S.flow = { step: 1, kind: S.flow.kind }; else S.flow = null; render(); },
  toSelfie() { S.flow.step = 2; render(); }, askField() { S.flow.askField = true; render(); $('#fplace').focus(); },
  shoot() { const f = S.flow, v = $('#vid'); if (v && v.videoWidth) { const c = document.createElement('canvas'); c.width = 320; c.height = 400; const s = Math.max(320 / v.videoWidth, 400 / v.videoHeight), w = v.videoWidth * s, h = v.videoHeight * s, g = c.getContext('2d'); g.translate(320, 0); g.scale(-1, 1); g.drawImage(v, (320 - w) / 2, (400 - h) / 2, w, h); f.url = c.toDataURL('image/jpeg', .7); stopCam(); f.cam = false; } else if (f.cam) return; f.shot = true; render(); },
  retake() { const c = !!S.flow.url; S.flow.shot = false; S.flow.url = ''; render(); if (c && !S.flow.camFail) A.cam(); }, send() { doSend(); render(); }, closeFlow() { S.flow = null; S.tab = 'home'; render(); },
  spot(v) { [S.sim.x, S.sim.y, S.sim.acc] = SP[v]; S.dlg = null; render(); }, clock(v) { S.sim.clock = v; S.dlg = null; render(); },
  net(v) { S.dlg = null; S.sim.net = v === '1'; const w = S.marks.filter(m => m.queued); if (S.sim.net && w.length) { w.forEach(m => { m.queued = false; m.rev = 'pending'; }); toast(L('Network is back. Saved attendance sent.', 'नेटवर्क आ गया। सुरक्षित हाज़िरी भेज दी गई।')); } render(); },
  gps() {
    if (S.dlg) { S.dlg = null; render(); }
    if (!navigator.geolocation) return toast(L('This browser cannot give a location.', 'यह ब्राउज़र स्थान नहीं दे सकता।'));
    toast(L('Finding your location…', 'स्थान खोजा जा रहा है…'));
    navigator.geolocation.getCurrentPosition(p => { const c = p.coords, first = !S.base; if (S.route !== 'me') return; if (first) S.base = { lat: c.latitude, lng: c.longitude }; const k = 111320; S.sim.y = (c.latitude - S.base.lat) * k; S.sim.x = (c.longitude - S.base.lng) * k * Math.cos(S.base.lat * Math.PI / 180); S.sim.acc = Math.round(c.accuracy); if (!S.flow || S.flow.step !== 1) S.flow = { step: 1, kind: markOf(S.user) ? 'out' : 'in' }; render(); toast(first ? L(`Centre set. Your GPS error is about ${dist(c.accuracy)}.`, `केंद्र तय हुआ। GPS की चूक लगभग ${dist(c.accuracy)} है।`) : L(`You are ${dist(here().d)} from the centre. GPS error about ${dist(c.accuracy)}.`, `आप केंद्र से ${dist(here().d)} दूर हैं। GPS की चूक लगभग ${dist(c.accuracy)} है।`)); },
      e => toast(e.code === 1 ? L('Location permission was not given. Allow it in the browser and try again.', 'स्थान की अनुमति नहीं मिली। ब्राउज़र में अनुमति देकर फिर कोशिश करें।') : L('Could not get a location. Try near a window.', 'स्थान नहीं मिला। खिड़की के पास कोशिश करें।')), { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
  },
  async cam() {
    if (S.dlg) { S.dlg = null; render(); }
    try { if (!navigator.mediaDevices) throw 0; stopCam(); stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }); if (S.route !== 'me') return stopCam(); S.flow = { ...(S.flow && S.flow.step < 3 ? S.flow : { kind: markOf(S.user) ? 'out' : 'in' }), step: 2, cam: true, shot: false, url: '' }; render(); }
    catch (e) { stopCam(); if (S.route === 'me') { S.flow = { ...(S.flow && S.flow.step < 3 ? S.flow : { kind: markOf(S.user) ? 'out' : 'in' }), step: 2, cam: false, camFail: true, shot: false, url: '' }; render(); } toast(L('The camera did not open. Allow camera access, or continue with the sample photo.', 'कैमरा नहीं खुला। अनुमति दें या नमूना फ़ोटो से आगे बढ़ें।')); }
  },
  jump(v) { S.dlg = null; $('#dlg').close(); A.go(v); }, mon(v) { S.month = v; render(); }, fixday(v) { S.dlg = { t: 'fix', day: v }; render(); }, dlg(v) { S.dlg = { t: v }; render(); }, person(v) { S.dlg = { t: 'person', id: v }; render(); }, close() { S.dlg = null; render(); },
  pick(v) { S.sel = v; S.rejecting = false; render(); if (innerWidth < 1181) $('#cmp').scrollIntoView({ block: 'start' }); }, filt(v) { S.filt = v; S.sel = null; S.rejecting = false; render(); }, askrej() { S.rejecting = true; render(); }, norej() { S.rejecting = false; render(); },
  approve() { decide('ok'); }, reject(v) { decide('rej', REJ[v]); },
  undo() { if (toast.undo) { toast.undo(); toast.undo = null; $('#toast').className = ''; render(); } },
  reqok(v) { const r = S.reqs.find(x => x.id === v); r.st = 'ok'; for (let d = r.from; d <= r.to; d = addD(d, 1)) S.edits[r.pid + '|' + d] = { c: r.type === 'leave' ? 'V' : 'P', r: r.reason }; const p = P(r.pid); log(`Approved ${r.type === 'leave' ? 'leave' : 'a correction'} for ${p.en}`, `${p.hi}: ${r.type === 'leave' ? 'छुट्टी' : 'सुधार'} स्वीकृत`); render(); toast(L('Approved. The register is updated.', 'स्वीकृत। पंजी में दर्ज हुआ।')); },
  reqno(v) { const r = S.reqs.find(x => x.id === v), p = P(r.pid); r.st = 'no'; log(`Declined a request from ${p.en}`, `${p.hi} का अनुरोध अस्वीकृत`); render(); toast(L('Declined. The staff member will see this.', 'अस्वीकृत। कर्मी को यह दिखेगा।')); },
  cell(v) { S.dlg = { t: 'cell', id: v }; render(); }, pwd(v) { S.dlg = { t: 'pw', id: v }; render(); },
  onoff(v) { const p = P(v); p.active = !p.active; log(`${p.active ? 'Allowed' : 'Stopped'} login for ${p.en}`, `${p.hi} का लॉगिन ${p.active ? 'चालू किया' : 'रोका'}`); render(); toast(p.active ? L('Login is allowed again.', 'लॉगिन फिर चालू है।') : L('Login stopped. Past records are kept.', 'लॉगिन रोक दिया। पुराना रिकॉर्ड सुरक्षित है।'), () => { p.active = !p.active; log(`${p.active ? 'Allowed' : 'Stopped'} login for ${p.en}`, `${p.hi} का लॉगिन ${p.active ? 'चालू किया' : 'रोका'}`); }); },
  csv() {
    const days = daysOf(S.month), q = v => '"' + String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"', l = active().filter(p => S.cat === 'all' || p.cat === S.cat);
    const rows = [[L('Code', 'कोड'), L('Name', 'नाम'), L('Post', 'पद'), ...days.map(d => dt(d).getDate()), L('Worked', 'कार्य'), T(ST.L), T(ST.A)], ...l.map(p => { const t = tally(p, days); return [p.code, nm(p), post(p), ...days.map(d => { const c = code(p, d); return c ? L(ST[c][2], ST[c][3]) : ''; }), (t.P || 0) + (t.L || 0) + (t.F || 0), t.L || 0, t.A || 0]; })];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = `chc-nanpur-register-${S.month}-demo.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast(L('Register downloaded.', 'पंजी डाउनलोड हुई।'));
  },
  print() { window.print(); },
  copyans() { const t = 'CHC Nanpur attendance: decisions\n' + DECIDE.map(([k, q, o]) => `- ${q[0]} ${S.ans[k] === undefined ? '(not decided)' : o[S.ans[k]][0]}`).join('\n'); const ok = () => toast(L('Answers copied.', 'उत्तर कॉपी हुए।')); const old = () => { const x = document.createElement('textarea'); x.value = t; document.body.append(x); x.select(); document.execCommand('copy'); x.remove(); ok(); }; navigator.clipboard ? navigator.clipboard.writeText(t).then(ok, old) : old(); },
  tour() { tourTo(0); }, tnext() { S.tour === TOUR.length - 1 ? A.tend() : tourTo(S.tour + 1); }, tprev() { if (S.tour > 0) tourTo(S.tour - 1); }, tend() { S.tour = -1; render(); }
};
function decide(rev, reason) {
  const m = S.marks.find(x => x.id === S.sel); if (!m) return; const l = (S.filt === 'flag' ? queue().filter(flagged) : queue()), i = l.indexOf(m), p = P(m.pid);
  m.rev = rev; m.by = S.user; m.reason = reason; S.rejecting = false; const nx = l[i + 1] || l[i - 1]; S.sel = nx ? nx.id : null;
  rev === 'ok' ? log(`Approved the photo of ${p.en}`, `${p.hi} की फ़ोटो स्वीकृत`) : log(`Sent back the photo of ${p.en}: ${reason[0]}`, `${p.hi} की फ़ोटो लौटाई: ${reason[1]}`);
  render(); toast(rev === 'ok' ? L(`${esc(p.en)} approved.`, `${esc(p.hi)}: स्वीकृत।`) : L(`Sent back to ${esc(p.en)} with the reason.`, `कारण के साथ ${esc(p.hi)} को लौटाई।`), () => { m.rev = 'pending'; delete m.reason; S.sel = m.id; log(`Took back the decision on ${p.en}’s photo`, `${p.hi} की फ़ोटो पर निर्णय वापस लिया`); });
}
const val = id => $('#' + id).value.trim(), fail = (f, m, id) => { $('.err', f).textContent = m; if (id) $('#' + id).focus(); };
const F = {
  login(f) { const p = S.staff.find(s => s.phone === val('ph')); if (!/^\d{10}$/.test(val('ph'))) return fail(f, L('Enter a 10-digit phone number.', '10 अंकों का फ़ोन नंबर लिखें।'), 'ph'); if (!p || p.pass !== $('#pw').value) return fail(f, L('Phone number or password is not right.', 'फ़ोन नंबर या पासवर्ड सही नहीं है।'), 'pw'); if (!p.active) return fail(f, L('This login has been stopped. Please meet the in-charge.', 'यह लॉगिन रोका गया है। कृपया प्रभारी से मिलें।')); login(p.id); S.lph = ''; S.route = p.role === 'admin' ? 'today' : p.role === 'reviewer' ? 'review' : 'me'; S.cat = 'all'; log('Logged in', 'लॉगिन किया'); render(true); },
  field() { S.flow.field = true; S.flow.place = val('fplace'); S.flow.step = 2; render(); },
  req(f) { const t = S.dlg.t, a = val('rf'), b = t === 'fix' ? a : val('rt'), r = val('rr'); if (!a || !b || b < a) return fail(f, L('Check the dates.', 'तारीख़ें जाँचें।'), 'rf'); if (t === 'fix' ? a > TODAY : a < TODAY) return fail(f, L('Check the dates.', 'तारीख़ें जाँचें।'), 'rf'); if (dt(b) - dt(a) > 60 * 864e5) return fail(f, L('Leave can be up to 60 days here.', 'यहाँ 60 दिन तक की छुट्टी माँग सकते हैं।'), 'rt'); if (!r) return fail(f, L('Write a short reason.', 'छोटा-सा कारण लिखें।'), 'rr'); S.reqs.unshift({ id: 'r' + Date.now(), pid: S.user, type: t, from: a, to: b, reason: [r, r], st: 'pending' }); S.dlg = null; S.tab = 'req'; render(); toast(L('Request sent to the reviewer.', 'अनुरोध समीक्षक को भेजा गया।')); },
  cell(f) { const c = f.querySelector('[name=cst]:checked'), r = val('cr'), [id, day] = S.dlg.id.split('|'), p = P(id); if (!c) return fail(f, L('Choose a status.', 'स्थिति चुनें।')); if (!r) return fail(f, L('Write the reason for this change.', 'बदलाव का कारण लिखें।'), 'cr'); S.edits[S.dlg.id] = { c: c.value, r: [r, r] }; const o = dt(day), e = o.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), h = o.toLocaleDateString('hi-IN-u-nu-latn', { day: 'numeric', month: 'short' }); log(`Changed ${p.en}, ${e}, to ${ST[c.value][0]}: ${r}`, `${p.hi}, ${h}: ${ST[c.value][1]} किया। ${r}`); S.dlg = null; render(); toast(L('Correction saved.', 'सुधार सहेजा गया।')); },
  add(f) { const en = val('ae'), ph = val('ap'), po = val('ao'), w = $('#aw').value; if (!en) return fail(f, L('Enter the name.', 'नाम लिखें।'), 'ae'); if (!/^\d{10}$/.test(ph)) return fail(f, L('Enter a 10-digit phone number.', '10 अंकों का फ़ोन नंबर लिखें।'), 'ap'); if (S.staff.some(s => s.phone === ph)) return fail(f, L('This phone number already has a login.', 'इस नंबर से पहले ही लॉगिन है।'), 'ap'); if (!po) return fail(f, L('Enter the post.', 'पद लिखें।'), 'ao'); if (w.length < 8) return fail(f, L('Password needs at least 8 characters.', 'पासवर्ड में कम से कम 8 अक्षर हों।'), 'aw'); const n = S.staff.length; S.staff.push({ id: 'u' + Date.now(), en, hi: val('ah') || en, pe: po, ph: po, cat: val('ac'), g: '-', shift: val('as'), boss: val('ab'), role: 'staff', n, phone: ph, pass: w, active: true, isNew: true, code: 'NP-' + String(n + 1).padStart(3, '0') }); log(`Created a login for ${en}`, `${val('ah') || en} का लॉगिन बनाया`); S.dlg = null; render(); toast(L(`Login created. Phone ${ph}, password ${esc(w)}`, `लॉगिन बना। फ़ोन ${ph}, पासवर्ड ${esc(w)}`)); },
  pw(f) { const w = $('#np').value, p = S.dlg.t === 'pw' ? P(S.dlg.id) : me(); if (w.length < 8) return fail(f, L('Password needs at least 8 characters.', 'पासवर्ड में कम से कम 8 अक्षर हों।'), 'np'); p.pass = w; if (S.dlg.t === 'pw') log(`Set a new password for ${p.en}`, `${p.hi} का नया पासवर्ड बनाया`); S.dlg = null; render(); toast(L('Password saved.', 'पासवर्ड सहेजा गया।')); },
  bulk(f) { const ids = [...f.querySelectorAll('input:checked')].map(i => i.value); S.marks.forEach(m => { if (ids.includes(m.id)) { m.rev = 'ok'; m.by = S.user; } }); if (ids.length) log(`Approved ${ids.length} photos`, `${ids.length} फ़ोटो स्वीकृत कीं`); S.dlg = null; S.sel = null; render(); toast(L(`${ids.length} photos approved.`, `${ids.length} फ़ोटो स्वीकृत।`)); }
};
const IN = {
  file(v, e) { const f = e.files[0]; if (!f || !S.flow) return; const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 320; c.height = 400; const k = Math.max(320 / im.width, 400 / im.height), w = im.width * k, h = im.height * k; c.getContext('2d').drawImage(im, (320 - w) / 2, (400 - h) / 2, w, h); URL.revokeObjectURL(u); if (!S.flow || S.flow.step !== 2) return; S.flow.url = c.toDataURL('image/jpeg', .7); S.flow.shot = true; render(); }; im.onerror = () => toast(L('The photo is not clear', 'फ़ोटो साफ़ नहीं है')); im.src = u; },
  cq(v) { $('#cl').innerHTML = cmdList(v); },
  q(v) { S.q = v; $('#list').innerHTML = staffList(); }, q2(v) { S.q = v; $('#acc').innerHTML = accRows(); }, cat(v) { S.cat = v; render(); },
  rad(v, e) { S.cfg.radius = +v; e.style.setProperty('--p', (v - 25) / 1.75 + '%'); $('#rado').textContent = dist(+v); $('#rprev').innerHTML = rulePrev(); }, gra(v, e) { S.cfg.grace = +v; e.style.setProperty('--p', v / .6 + '%'); $('#grao').textContent = v + ' ' + L('min', 'मिनट'); $('#late').textContent = lateText(); },
  cout(v, e) { S.cfg.out = e.checked; }, cfield(v, e) { S.cfg.field = e.checked; }, keep(v) { S.cfg.keep = +v; }, lat(v) { S.cfg.lat = v; }, lng(v) { S.cfg.lng = v; }, ans(v, e) { S.ans[e.dataset.k] = +v; }
};

/* ---------- render ---------- */
const V = { home: vHome, staff: vStaff, plan: vPlan, login: vLogin, me: vMe, today: vToday, review: vReview, register: vRegister, people: vPeople, rules: vRules, log: vLog };
/* Back button and back swipe: one history entry per screen, step or sheet */
const place = () => ({ route: S.route, view: S.route === 'staff' ? S.view : '', tab: S.route === 'me' ? S.tab : '', step: S.route === 'me' && S.flow ? S.flow.step : 0, dlg: S.dlg ? S.dlg.t : '', tour: S.tour }), same = (a, b) => Object.keys(a).every(k => a[k] === b[k]);
let popping;
function remember() {
  if (popping) return; const n = place(), o = history.state;
  try { if (!o || !o.route) history.replaceState(n, ''); else if (!same(n, o)) history[n.route === o.route && n.tour === o.tour && (o.dlg && !n.dlg || n.step < o.step) ? 'replaceState' : 'pushState'](n, ''); } catch (e) { }
}
addEventListener('popstate', e => {
  const o = e.state; if (!o || !o.route) return; const was = place(); popping = true; S.rejecting = false;
  if (o.tour >= 0) { if (o.tour !== S.tour) tourTo(o.tour); } else {
    S.tour = -1; S.dlg = null; S.route = o.route; if (o.view) S.view = o.view; if (o.tab) S.tab = o.tab; if (o.step !== 2) stopCam();
    if (!o.step || !S.flow || o.step > S.flow.step || S.flow.step === 3) S.flow = null; else if (o.step < S.flow.step) S.flow = { step: o.step, kind: S.flow.kind }; if (!S.flow) stopCam(); render(was.route !== S.route);
  }
  popping = false; if (same(was, place())) history.back(); else try { history.replaceState(place(), ''); } catch (e) { }
});
function countUp() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const t0 = performance.now(), l = [...document.querySelectorAll('[data-n]')];
  const f = t => { const u = Math.min(1, (t - t0) / 520), e = 1 - (1 - u) ** 3; l.forEach(x => x.textContent = Math.round(x.dataset.n * e)); if (u < 1 && l[0] && l[0].isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f);
}
function render(top) {
  const r = S.route; if (['me'].includes(r) && !S.user || ['today', 'review', 'register'].includes(r) && !isMgr() || ['people', 'rules', 'log'].includes(r) && !isAdmin()) S.route = S.user ? 'me' : 'login';
  const app = $('#app'), rg = $('#reg'), sl = rg && [rg.scrollLeft, rg.scrollTop], fa = document.activeElement, key = fa && fa.dataset && fa.dataset.a ? `[data-a="${fa.dataset.a}"]${fa.dataset.v ? `[data-v="${CSS.escape(fa.dataset.v)}"]` : ''}` : fa && fa.id ? '#' + fa.id : '';
  document.documentElement.lang = S.lang; const moved = render.at !== S.route; render.at = S.route;
  app.innerHTML = (inShell() ? `<div class="shell">${sidebar()}<div class="wk1">${note()}<main class="r-${S.route}${moved ? ' enter' : ''}">${V[S.route]()}</main></div>${S.route === 'me' ? '' : mtabs()}</div>` : header() + `<main class="r-${S.route}${moved ? ' enter' : ''}">${V[S.route]()}</main>`) + dock();
  if (S.route === 'home') walk(); if (moved && S.route === 'today') countUp();
  document.body.classList.toggle('touring', S.tour >= 0); document.body.classList.toggle('bar', S.tour < 0 && (S.route === 'me' ? !S.flow : inShell())); remember(); document.title = L('Nanpur Haaziri', 'नानपुर हाज़िरी');
  const D = $('#dlg'); if (S.dlg) { D.innerHTML = dialog(); D.className = 'd-' + S.dlg.t; if (!D.open) D.showModal(); } else if (D.open) D.close();
  const g = $('#reg'); if (g && sl && !top) { g.scrollLeft = sl[0]; g.scrollTop = sl[1]; } else if (g) { const t = $('.td', g); if (t) g.scrollLeft = t.offsetLeft + t.offsetWidth - g.clientWidth + 8; }
  const v = $('#vid'); if (v && stream) { v.srcObject = stream; v.play().catch(() => { }); }
  if (top) scrollTo(0, 0); else if (key && !S.dlg) { const e = $(key); if (e) e.focus({ preventScroll: true }); }
  const cur = $('.side nav [aria-current]'), sn = $('.side nav'); if (cur && sn.scrollWidth > sn.clientWidth) sn.scrollLeft = cur.offsetLeft - 40;
  if (S.tour >= 0) { const e = $(TOUR[S.tour].s); if (e) { e.classList.add('spot'); if (top) requestAnimationFrame(() => { const b = e.getBoundingClientRect(), dk = $('.dock').offsetHeight, room = innerHeight - dk; scrollTo(0, Math.max(0, scrollY + b.top - Math.max(16, (room - b.height) / 2))); }); } }
  save();
}
addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { A[b.dataset.a](b.dataset.v, b); } else if (e.target.id === 'dlg') A.close(); });
addEventListener('submit', e => { e.preventDefault(); const f = e.target; if (f.dataset.f) F[f.dataset.f](f); });
addEventListener('input', e => { const k = e.target.dataset.i; if (k && k !== 'cat') { IN[k](e.target.value, e.target); save(); } });
addEventListener('change', e => { const k = e.target.dataset.i; if (k === 'cat') IN.cat(e.target.value); if (['rad', 'gra', 'cout', 'cfield', 'keep', 'lat', 'lng'].includes(k)) { log(`Changed the rules: ${S.cfg.radius} m, late after ${S.cfg.grace} min`, `नियम बदले: ${S.cfg.radius} मी, ${S.cfg.grace} मिनट बाद देर`); save(); } });
let drag;
const moveTo = (e, s) => { const b = s.getBoundingClientRect(), x = +s.dataset.ext; S.sim.x = Math.max(-x, Math.min(x, (e.clientX - b.left) / b.width * 2 * x - x)); S.sim.y = -Math.max(-x, Math.min(x, (e.clientY - b.top) / b.height * 2 * x - x)); if (S.sim.acc > 30) S.sim.acc = 8; };
const dragTo = (e, s) => { moveTo(e, s); const t = document.createElement('div'); t.innerHTML = vFlow(me()); for (const q of ['#mk', '#after']) { const a = $(q), b = $(q, t); if (a && b && a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML; } };
addEventListener('pointerdown', e => { const s = e.target.closest('#markmap'); if (s && e.isPrimary) { drag = true; dragTo(e, s); e.preventDefault(); } });
addEventListener('pointermove', e => { const s = drag && e.isPrimary && $('#markmap'); if (s) dragTo(e, s); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (!drag) return; drag = false; const c = $('#ctl'), b = $('.simb small'); if (c) c.innerHTML = ctlBody(); if (b) b.textContent = simText(); save(); });
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (S.dlg && S.dlg.t === 'cmd') A.close(); else if (!S.dlg) A.dlg('cmd'); return; }
  if (e.target.id === 'cq' && ['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) { e.preventDefault(); const l = [...document.querySelectorAll('#cl [role=option]')], i = l.findIndex(x => x.ariaSelected === 'true'); if (!l.length) return; if (e.key === 'Enter') return l[i].click(); const n = (i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; l[i].setAttribute('aria-selected', 'false'); l[n].setAttribute('aria-selected', 'true'); l[n].scrollIntoView({ block: 'nearest' }); return; }
  const t = e.target, ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (t.id === 'markmap' && ar) { e.preventDefault(); S.sim.x += ar[0] * 5; S.sim.y += ar[1] * 5; render(); $('#markmap').focus({ preventScroll: true }); return; }
  if (ar && t.dataset && t.dataset.a === 'cell') { e.preventDefault(); const c = t.parentNode, tr = c.parentNode, r = ar[1] ? (ar[1] > 0 ? tr.previousElementSibling : tr.nextElementSibling) : tr, n = r && r.cells[c.cellIndex + (ar[1] ? 0 : ar[0])], b = n && n.querySelector('button'); if (b) { t.tabIndex = -1; b.tabIndex = 0; b.focus(); } return; }
  if ((e.key === 'Enter' || e.key === ' ') && t.classList && t.classList.contains('pt')) { e.preventDefault(); A.person(t.dataset.v); return; }
  if (S.route === 'review' && !S.dlg && S.sel && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(t.tagName)) { if (e.key.toLowerCase() === 'a') A.approve(); if (e.key.toLowerCase() === 'r') A.askrej(); }
});
let rw = innerWidth < 700; addEventListener('resize', () => { if (['home', 'today'].includes(S.route) && rw !== innerWidth < 700) { rw = innerWidth < 700; render(); } });
$('#dlg').addEventListener('cancel', e => { e.preventDefault(); A.close(); });
history.scrollRestoration = 'manual'; S = load(); document.documentElement.lang = S.lang; render();
