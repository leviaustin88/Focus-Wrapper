/* ==========================================================================
   UI state, the corner keys, and shared pieces
   ========================================================================== */
let ui = {
  screen: 'door', tab: 'book',
  day: null, bookView: 'list', tlInit: true, showDone: false,
  room: 'dining', mineOnly: false, floorView: 'plan', paceSel: null,
  gq: '', guestPid: null, guestFrom: null,
  checkId: null, seat: 1, course: 'auto', cat: 'zero', searching: false, q: '', checkView: 'course', checksTab: 'open',
  nr: null, pay: null, ticketTs: null,
  ledgerGroup: 'all', ledgerOpen: null, verify: null, osFrom: null, proCh: 'welcome', proSvc: null, stTab: 'schedule', fold: {}, preDay: 'today', preFrom: 'os',
  sheet: null, toast: null,
};
const resetScroll = new Set();
const SCREENS = {}, TABS = {}, SHEETS = {}, A = {}, IN = {};

/* ---------- each person's own settings: which views, how dense, where they land ---------- */
const PREF_DEFAULT = { plan: 'detail', floor: 'plan', pace: 'words', density: 'comfortable' };
const pref = k => { const p = (S.prefs && S.prefs[S.user]) || {}; return p[k] ?? (k === 'home' ? (me() ? me().home : 'book') : PREF_DEFAULT[k]); };
const setPref = (k, v) => { S.prefs = S.prefs || {}; S.prefs[S.user] = { ...(S.prefs[S.user] || {}), [k]: v }; save(); };

/* ---------- small pieces ---------- */
const pill = (label, tone = '') => `<span class="pill ${tone}">${label}</span>`;
const stPill = st => pill(STATUS_LABEL[st], STATUS_TONE[st]);
const tag = t => `<span class="tag ${t === 'FORECAST' ? 'fc' : t === 'COMMITTED' ? 'cm' : ''}">${t}</span>`;
/* A pearl beside a name means a QUID. A dashed ANON tag means the person has not claimed one. */
const qmark = g => !g ? '' : g.quid ? '<i class="qdot" role="img" aria-label="QUID"></i>' : '<span class="anon-tag">ANON</span>';
const gname = g => `${esc(g ? g.name : 'Walk-in')}${qmark(g)}`;
const quidLine = g => `<span class="quid ${g.quid ? '' : 'anon'}">${quidFmt(gid(g))}</span>`;
const algPills = g => g ? g.allergies.map(a => pill('Allergy · ' + esc(a), 'coral')).join('') : '';
function guestFlags(g) {
  if (!g) return '';
  let h = algPills(g);
  if (g.tags.includes('VIP')) h += pill('VIP');
  if (!g.visits) h += pill('First visit', 'dashed');
  return h;
}
/* the allergy field, written out in each of its four states */
function allergyField(g) {
  const st = allergyState(g);
  if (st === 'some') return algPills(g) + `<span class="small" style="width:100%">Stated by ${esc(g.asked ? g.asked.by : 'the guest')}${g.asked ? ' · ' + fmtDM(g.asked.at) : ''}</span>`;
  if (st === 'none') return `<span>None</span><span class="small" style="width:100%">Checked ${fmtDM(g.asked.at)} · by ${esc(g.asked.by)}</span>`;
  if (st === 'unshared') return `<span class="blank">Not shared with this venue</span>`;
  return `<span class="blank">Not asked</span>`;
}
/* the one line a server needs about a table: what is next, by when, and how it stands */
function nextLine(ch) {
  const up = nextUp(ch);
  return `<button class="strip" data-a="stepsOpen" data-id="${ch.id}"><span class="eyebrow" style="letter-spacing:.3em">Next</span>
    <span class="x"><span class="nx">${up.label}${up.due && up.kind !== 'hold' ? ` <span class="mono muted">by ${fmtT(up.due)[0]}</span>` : ''}</span></span>${pill(up.state, up.tone)}${I.chev}</button>`;
}
const NUMW = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const numWord = n => NUMW[n] || String(n);

/* ---------- the corner keys ----------
   Composition E, the golden frame, at phone size: 21 margin, leaf 34, invite 34, pearl 34, lotus 55 with a 34 glyph.
   Leaf opens the house (Lilli OS). Invite brings a guest in. The pearl is you. The lotus is LILLI.
   Never a fifth key, and no key leaves its corner. The row between pearl and lotus carries the tabs or the one
   primary action of the view.                                                                                   */
function navBar() {
  const door = S.res.filter(r => r.status === 'arrived').length + S.wait.filter(w => ['waiting', 'notified'].includes(w.status)).length;
  const unsent = S.checks.filter(c => c.status === 'open' && isMine(c) && pending(c).length).length;
  return `<nav class="nav">${[['book', 'Book', door], ['floor', 'Floor', 0], ['guests', 'Guests', 0], ['checks', 'Checks', unsent]].map(([k, l, n]) =>
    `<button data-a="tab" data-t="${k}" aria-current="${ui.screen === 'main' && ui.tab === k}">${l}${n ? `<sup>${n}</sup>` : ''}</button>`).join('')}</nav>`;
}
function keys(o = {}) {
  return `<div class="keys">
    <button class="k-leaf" data-a="os" aria-label="The house"><img src="${BRAND.leaf}" alt=""></button>
    ${o.back ? `<button class="k-back" data-a="${o.back[1]}">‹ ${o.back[0]}</button>` : ''}
    <button class="k-invite" data-a="invite">Invite</button>
    <button class="k-pearl" data-a="you" aria-label="You, ${esc(me().name)}"></button>
    <div class="k-mid">${o.mid ?? navBar()}</div>
    ${o.sum ? `<div class="sumline">${o.sum}</div>` : ''}
    <button class="k-lotus" data-a="ask" aria-label="Ask LILLI">${LOTUS}</button>
  </div>`;
}
const page = (inner, o) => `<div class="page">${inner}</div>${keys(o)}`;
const head = (eyebrow, title, o = {}) => `<header class="head"><p class="eyebrow">${eyebrow}</p><h1 class="display">${title}</h1>
  ${o.aside ? `<p class="aside" aria-hidden="true">${o.aside}</p>` : ''}
  <div class="sub">${o.asof === false ? '' : `<span class="asof">As of ${fmtAsOf(now())}</span>`}${o.sub || ''}</div></header>`;
SCREENS.main = () => TABS[ui.tab]();

/* A section that opens and closes. The header carries the totals, so a closed list still reads. */
const foldOpen = (k, def) => (ui.fold && k in ui.fold) ? ui.fold[k] : !!def;
const fold = (k, eyebrow, right, body, o = {}) => { const open = foldOpen(k, o.def);
  return `<div class="fold${open ? ' open' : ''}"><button class="foldh" data-a="fold" data-k="${k}" data-def="${o.def ? 1 : 0}" aria-expanded="${open}"><span class="fh-l"><span class="eyebrow">${eyebrow}</span>${o.sub ? `<span class="fh-s">${o.sub}</span>` : ''}</span><span class="fh-r">${right}</span>${I.chev}</button>${open ? `<div class="foldb">${body}</div>` : ''}</div>`; };
const sheetHead = (title, sub, eyebrow) => `<div class="sh-h"><div>${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}<h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button class="ib" data-a="closeSheet" aria-label="Close">${I.x}</button></div>`;

function toast(msg, act, label, attrs = '') {
  clearTimeout(toast.t);
  ui.toast = { msg, act, label };
  const el = $('#toast');
  el.innerHTML = `<span>${msg}</span>${act ? `<button data-a="${act}" ${attrs}>${label}</button>` : ''}`;
  el.classList.add('show');
  toast.t = setTimeout(hideToast, act ? 5000 : 2800);
}
function hideToast() { clearTimeout(toast.t); ui.toast = null; const el = $('#toast'); el && el.classList.remove('show'); }
function go(screen, o = {}) {
  if (screen !== 'proch' && ui.lookPreview) { ui.lookPreview = null; }                     // a preview of a program's look ends when you leave it
  hideToast();
  ui.screen = screen; ui.sheet = null;
  if (o.tab) ui.tab = o.tab;
  ['list', 'main'].forEach(k => resetScroll.add(k));
  render();
}
