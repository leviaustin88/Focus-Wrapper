/* ==========================================================================
   LiQUID platform: the UI kit every app is built from.
   The registries (SCREENS, TABS, SHEETS, A for taps, IN for typing), the corner keys, heads, folds, sheets,
   the toast, claim tags and each person's own settings.

   What an app supplies, by name:
     APP, VENUE, STAFF, me()          who and where
     KEY, seed(), loadState()         its state on this device (S, save and now are the platform's)
     ui                               its view state; the kit reads ui.screen, ui.tab, ui.sheet, ui.toast, ui.fold
     navBar()                         the row between the pearl and the lotus
     EV_GROUPS, ASK, PREF_DEFAULT     its ledger groups, its computed answers, its default views
   and may set any hook in SHELL below.
   ========================================================================== */

const SCREENS = {}, TABS = {}, SHEETS = {}, A = {}, IN = {};
const resetScroll = new Set();

const SHELL = {
  corner: ['invite', 'Invite'],                  // the top-right key: [action, label]
  ask: 'Ask LILLI',                              // the lotus
  askNote: 'Read from this device. No model is called in this prototype.',
  doorLine: () => esc(VENUE.name),               // the line under "Welcome back"
  ledgerBack: ['House', 'osOpen'],
  lookFor: look => look,                         // an app may change the look (a program's hours, a guest screen)
  beforeGo: () => {},
  viewKey: () => ui.screen + (ui.screen === 'main' ? ':' + ui.tab : ''),
  afterRender: () => {},
  live: () => ui.screen === 'main',              // refreshed every 20 seconds when nobody is typing
  boot: () => { if (S.user && STAFF[S.user]) { ui.screen = 'main'; ui.tab = pref('home'); } else S.user = null; },
};

/* ---------- the ten styles a person may wear. Daylight is the Lilli Lab pearl; the rest follow the brand sources named in styles.css ---------- */
const LOOKS = [['auto', 'Follow the device'], ['day', 'Daylight'], ['pearl', 'Black Pearl'], ['beyond', 'Beyond'], ['mariana', 'Mariana'], ['chromium', 'Chromium'], ['nacre', 'Nacre'], ['papyrus', 'Papyrus'], ['oldmoney', 'Old Money'], ['ivory', 'Ivory & Champagne']];

/* ---------- each person's own settings: which views, how dense, where they land ---------- */
const pref = k => { const p = (S.prefs && S.prefs[S.user]) || {}; return p[k] ?? (k === 'home' && me() ? me().home : PREF_DEFAULT[k]); };
const setPref = (k, v) => { S.prefs = S.prefs || {}; S.prefs[S.user] = { ...(S.prefs[S.user] || {}), [k]: v }; save(); };

/* ---------- small pieces ---------- */
const pill = (label, tone = '') => `<span class="pill ${tone}">${label}</span>`;
/* Every figure says what kind of claim it is. The weakest input decides the tag of anything computed from it. */
const TAG_TONE = { FORECAST: 'fc', INFERRED: 'fc', COMMITTED: 'cm', VERIFIED: 'cm', VALIDATED: 'cm', EXPERIMENTAL: 'ex', 'NOT RECORDED': 'nr' };
const tag = t => `<span class="tag ${TAG_TONE[t] || ''}">${t}</span>`;
const NUMW = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const numWord = n => NUMW[n] || String(n);

/* ---------- the corner keys ----------
   Composition E, the golden frame, at phone size: 21 margin, leaf 34, corner key 34, pearl 34, lotus 55 with a 34 glyph.
   Leaf opens the house (Lilli OS). The top-right key is the app's one way in. The pearl is you. The lotus answers.
   Never a fifth key, and no key leaves its corner. The row between pearl and lotus carries the tabs or the one
   primary action of the view.                                                                                   */
/* Tablet or computer held sideways: the tabs stand in a rail at the left edge, each with its icon, between the leaf and
   the pearl, so every view keeps its way around. The rail is navigation, not a key: the four corners stay as they are. */
const NAV_ICON = { book: 'book', floor: 'floor', guests: 'guests', checks: 'receipt', today: 'sun', make: 'pot', recipes: 'recipe', stock: 'box',
  outlets: 'store', labor: 'guests', menu: 'list', ready: 'clock', proof: 'shield', kits: 'box', learn: 'cap' };
const withIcons = html => html.replace(/(<button data-a="tab" data-t="(\w+)"[^>]*>)([\s\S]*?)<\/button>/g, (m, open, k, label) => `${open}<span class="ni">${I[NAV_ICON[k]] || ''}</span><span class="nl">${label}</span></button>`);
function keys(o = {}) {
  return `<div class="keys">
    ${o.mid === undefined ? '' : `<nav class="railnav" aria-label="Sections">${withIcons(navBar())}</nav>`}
    <button class="k-leaf" data-a="os" aria-label="The house"><img src="${BRAND.leaf}" alt=""></button>
    ${o.back ? `<button class="k-back" data-a="${o.back[1]}">‹ ${o.back[0]}</button>` : ''}
    <button class="k-invite" data-a="${SHELL.corner[0]}">${SHELL.corner[1]}</button>
    <button class="k-pearl" data-a="you" aria-label="You, ${esc(me().name)}"></button>
    <div class="k-mid${o.mid === undefined ? ' has-nav' : ''}">${o.mid ?? withIcons(navBar())}</div>
    ${o.sum ? `<div class="sumline">${o.sum}</div>` : ''}
    <button class="k-lotus" data-a="ask" aria-label="${SHELL.ask}">${LOTUS}</button>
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
  SHELL.beforeGo(screen);
  hideToast();
  ui.screen = screen; ui.sheet = null;
  if (o.tab) ui.tab = o.tab;
  ['list', 'main'].forEach(k => resetScroll.add(k));
  render();
}
