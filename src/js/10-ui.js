/* ==========================================================================
   UI state and shared components
   ========================================================================== */
let ui = {
  screen: 'login', tab: 'book', pin: '', pinErr: false,
  day: null, bookView: 'list', resFilter: 'all', tlInit: true,
  room: 'canopy', mineOnly: false,
  gq: '', gFilter: 'tonight', guestPid: null,
  checkId: null, seat: 1, course: 'auto', cat: 'zero', searching: false, q: '', checkView: 'course', checksTab: 'open', checksMine: false, checksQ: '', prev: null,
  nr: null, pay: null, ticketTs: null,
  ledgerGroup: 'all', ledgerOpen: null, verify: null, rulesOpen: false,
  sheet: null, toast: null,
};
const resetScroll = new Set();
const SCREENS = {}, TABS = {}, SHEETS = {}, A = {}, IN = {};

const avatar = (name, cls = '') => `<span class="avatar ${cls}">${esc(initials(name))}</span>`;
const pill = st => `<span class="pill ${st}">${STATUS_LABEL[st]}</span>`;
const algChips = list => (list || []).map(a => `<span class="alg">${I.warn}${esc(a)}</span>`).join('');
function guestFlags(g, o = {}) {
  if (!g) return '';
  let h = algChips(g.allergies);
  if (g.tags.includes('VIP')) h += `<span class="tagc vip">${I.star}VIP</span>`;
  if (g.member) h += `<span class="tagc vip">${esc(g.member.standing)}</span>`;
  (g.diet || []).slice(0, o.full ? 9 : 1).forEach(d => h += `<span class="tagc">${esc(d)}</span>`);
  if (o.full) g.tags.filter(t => t !== 'VIP').forEach(t => h += `<span class="tagc">${esc(t)}</span>`);
  else if (g.tags.includes('First visit')) h += `<span class="tagc">First visit</span>`;
  return h;
}
const gname = (g, size) => `<span>${esc(g ? g.name : 'Walk-in')}</span>${g ? seal(g, size || 15) : ''}`;

function mainHdr(title, sub) {
  const t = fmtT(now());
  return `<header class="hdr">
    <span class="mark" aria-hidden="true"></span>
    <div class="title"><h1>${title}</h1><p>${sub}</p></div>
    <div class="clock">${t[0]}<small>${t[1]} · Live</small></div>
    <button class="avatar" data-a="tab" data-t="more" aria-label="${esc(me().name)}">${esc(initials(me().name))}</button>
  </header>`;
}
function navBar() {
  const door = S.res.filter(r => r.status === 'arrived').length + S.wait.filter(w => ['waiting', 'notified'].includes(w.status)).length;
  const unsent = S.checks.filter(c => c.status === 'open' && isMine(c) && pending(c).length).length;
  const tabs = [['book', 'Book', I.book, door], ['floor', 'Floor', I.floor, 0], ['guests', 'Guests', I.guests, 0], ['checks', 'Checks', I.receipt, unsent], ['more', 'More', I.more, 0]];
  return `<nav class="nav">${tabs.map(([k, l, ic, n]) => `<button data-a="tab" data-t="${k}" aria-current="${ui.tab === k}">${ic}<span>${l}</span>${n ? `<i class="badge">${n}</i>` : ''}</button>`).join('')}</nav>`;
}
SCREENS.main = () => TABS[ui.tab]() + navBar();

const sheetHead = (title, sub, name) => `<div class="grab"></div><div class="sh-h"><div class="title"><h2 class="${name ? 'name' : ''}">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button class="ib" data-a="closeSheet" aria-label="Close">${I.x}</button></div>`;

function toast(msg, act, label, attrs = '') {
  clearTimeout(toast.t);
  ui.toast = { msg, act, label };
  const el = $('#toast');
  el.innerHTML = `<span>${msg}</span>${act ? `<button data-a="${act}" ${attrs}>${label}</button>` : ''}`;
  el.classList.add('show');
  toast.t = setTimeout(hideToast, act ? 5000 : 2600);
}
function hideToast() { clearTimeout(toast.t); ui.toast = null; const el = $('#toast'); el && el.classList.remove('show'); }
function go(screen, o = {}) {
  ui.screen = screen; ui.sheet = null;
  if (o.tab) ui.tab = o.tab;
  ['list', 'check', 'main', 'guest', 'newres'].forEach(k => resetScroll.add(k));
  render();
}
