/* ==========================================================================
   UI state, the tabs, and the pieces only a dining room needs. The kit itself is the platform's (09-kit.js).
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

/* ---------- each person's own settings: which views, how dense, where they land ---------- */
const PREF_DEFAULT = { home: 'book', plan: 'detail', floor: 'plan', pace: 'words', density: 'comfortable' };

/* ---------- small pieces ---------- */
const stPill = st => pill(STATUS_LABEL[st], STATUS_TONE[st]);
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

/* the row between the pearl and the lotus: the four tabs, each with what waits on it */
function navBar() {
  const door = S.res.filter(r => r.status === 'arrived').length + S.wait.filter(w => ['waiting', 'notified'].includes(w.status)).length;
  const unsent = S.checks.filter(c => c.status === 'open' && isMine(c) && pending(c).length).length;
  return `<nav class="nav">${[['book', 'Book', door], ['floor', 'Floor', 0], ['guests', 'Guests', 0], ['checks', 'Checks', unsent]].map(([k, l, n]) =>
    `<button data-a="tab" data-t="${k}" aria-current="${ui.screen === 'main' && ui.tab === k}">${l}${n ? `<sup>${n}</sup>` : ''}</button>`).join('')}</nav>`;
}
