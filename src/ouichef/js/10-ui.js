/* ==========================================================================
   OUI CHEF: UI state, the tabs, and the pieces only a kitchen needs. The kit itself is the platform's (09-kit.js).
   ========================================================================== */
let ui = {
  screen: 'door', tab: 'today',
  makeView: 'board', makeKitchen: 'all', stockView: 'order', recipeView: 'map', recipeFrom: null,
  woId: null, recipeId: null, capRes: null, scaleQ: null, regAll: false, showDone: false,
  ledgerGroup: 'all', ledgerOpen: null, verify: null, osFrom: null, fold: {},
  sheet: null, toast: null,
};

/* Today, Make, Recipes, Stock. You are the pearl; Ask OUI CHEF is the lotus. */
function navBar() {
  const reg = register().filter(mine).length, todo = S.wos.filter(w => w.batches.some(b => (b.state === 'planned' || b.state === 'released') && b.start - now() < 45 * MIN)).length;
  const toApprove = can('approve') ? proposals().filter(g => g.del.cutoff - now() < 8 * 3600000).length : 0;
  return `<nav class="nav">${[['today', 'Today', reg], ['make', 'Make', todo], ['recipes', 'Recipes', 0], ['stock', 'Stock', toApprove]].map(([k, l, n]) =>
    `<button data-a="tab" data-t="${k}" aria-current="${ui.screen === 'main' && ui.tab === k}">${l}${n ? `<sup>${n}</sup>` : ''}</button>`).join('')}</nav>`;
}

/* ---------- small pieces ---------- */
const tabsRow = (act, cur, opts) => `<div class="tabs">${opts.map(([k, l, n]) => `<button data-a="${act}" data-v="${k}" aria-pressed="${cur === k}">${l}${n ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>`;
/* a time on the left of a row: the clock and its half of the day, or a word when there is no clock */
function tcol(ms, o = {}) {
  if (ms === Infinity || ms == null) return `<span class="t"><small>${o.none || 'OPEN'}</small></span>`;
  const t = fmtT(ms), d = dayOf(ms), late = o.late && ms <= now();
  return `<span class="t${late ? ' late' : ''}">${t[0]}<small>${late ? 'LATE' : t[1]}${d === 1 ? ' +1' : d > 1 ? ' +' + d : d === -1 ? ' YDAY' : d < -1 ? ' ' + d : ''}</small></span>`;
}
/* the state of a batch or a work order, in words */
const BSTATE = { planned: ['Planned', ''], released: ['Released', 'signal'], started: ['On the line', 'amber'], done: ['Done', 'sage'], failed: ['Failed', 'coral'] };
const bPill = st => pill(BSTATE[st][0], BSTATE[st][1]);
const woState = w => w.batches.every(b => b.state === 'done') ? 'done' : w.batches.some(b => b.state === 'started') ? 'started' : w.batches.some(b => b.state === 'done') ? 'started' : w.state === 'released' ? 'released' : 'planned';
const qtyOf = (id, q) => fmtQty(q, R(id).u, id);
const al = id => allergenList(id).map(a => pill(a, 'coral')).join('');
const unitWord = id => ({ kg: 'kg', L: 'L', portion: 'portion', ea: (COUNT_NOUN[id] || 'piece').replace(/s$/, '') })[R(id) ? R(id).u : MATERIALS[id].u];
const stepper = (act, k, val, o = {}) => `<div class="stepper">${o.lock ? '' : `<button class="ib" data-a="${act}" data-k="${k}" data-d="${-(o.step || 1)}" aria-label="Lower">${I.minus}</button>`}<span>${val}</span>${o.lock ? '' : `<button class="ib" data-a="${act}" data-k="${k}" data-d="${o.step || 1}" aria-label="Raise">${I.plus}</button>`}</div>`;
const kvf = (l, v) => `<div class="f"><span class="eyebrow">${l}</span><span class="v">${v}</span></div>`;
/* a bar of five states: committed, the reserve above the floor, the floor, and what is down */
function capBar(c) {
  const T = Math.max(1, c.validated), w = x => Math.max(0, x / T * 100).toFixed(2);
  const over = c.committed > c.available - c.floor;
  return `<div class="capbar" role="img" aria-label="${Math.round(c.committed)} of ${Math.round(c.available)} minutes committed"><i class="cm${over ? ' over' : ''}" style="width:${w(Math.min(c.committed, c.available))}%"></i><i class="rs" style="width:${w(Math.max(0, c.available - c.committed - c.floor))}%"></i><i class="fl" style="width:${w(Math.min(c.floor, Math.max(0, c.available - c.committed)))}%"></i><i class="dn" style="width:${w(c.down)}%"></i></div>`;
}
const nBatches = n => n === 1 ? '1 batch' : n + ' batches';
const lc = s => s.toLowerCase().replace(/\bgreek\b/, 'Greek');
const SHORT_DAY = ms => dayOf(ms) === 0 ? 'today' : dayOf(ms) === 1 ? 'tomorrow' : fmtDay(ms);
