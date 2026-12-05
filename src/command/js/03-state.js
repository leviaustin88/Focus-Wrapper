/* ==========================================================================
   F&BI COMMAND: state, the clock, and the sample day.
   The demo opens at 1:40 PM on a weekday (the tower is an office building: on a weekend it plays the Friday before)
   and ticks in real time. The sample holds eight weeks of the same weekday for every outlet, the same weekday last
   year, and the whole of today as it will happen. The app reads today only up to the clock: sales arrive hour by
   hour, as a point of sale would send them, and every forecast is made from what has arrived.
   ========================================================================== */

const KEY = 'command.v1';
const me = () => STAFF[S.user];
const can = k => !!me() && MAY[k].includes(me().level);
const mineOutlet = o => !!me() && me().outlets.includes(o);
const SEED_HOUR = 13 + 40 / 60;

function demoMoment() {
  const d = new Date(); d.setHours(13, 40, 0, 0);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() - 1);
  return d.getTime();
}

function seed() {
  const rng = mulberry32(2026), real0 = Date.now(), sim0 = demoMoment(), day0 = dayStart(sim0);
  const N = a => 1 + (rng() * 2 - 1) * a;
  const hist = {}, ly = {}, day = {}, budget = {};
  for (const [id, o] of Object.entries(OUTLETS)) {
    budget[id] = Math.round(o.base * o.bud / 100) * 100;
    if (o.events) {
      const slots = { 8: 0.1, 12: 0.45, 15: 0.08, 17: 0.37 };
      hist[id] = [...Array(8)].map(() => { const g = N(0.15), hours = {}, txn = {}; Object.entries(slots).forEach(([h, p]) => { hours[h] = Math.round(o.base * p * g); txn[h] = Math.round(hours[h] / 42); }); return { hours, txn }; });
      const lyh = {}, lyt = {}; Object.entries(slots).forEach(([h, p]) => { lyh[h] = Math.round(o.base * p / (1 + o.yoy / 100) * N(0.08)); lyt[h] = Math.round(lyh[h] / 41); });
      ly[id] = { hours: lyh, txn: lyt };
      const hours = {}, txn = {}; EVENTS.forEach(e => { const h = Math.floor(e.at); hours[h] = (hours[h] || 0) + e.guests * e.pp; txn[h] = (txn[h] || 0) + e.guests; });
      day[id] = { hours, txn };
      continue;
    }
    const tot = sum(Object.values(o.prof), x => x);
    hist[id] = [...Array(8)].map((_, w) => {
      const g = (1 - (7 - w) * 0.004) * N(0.05), hours = {}, txn = {};
      Object.entries(o.prof).forEach(([h, p]) => { const v = o.base * p / tot * g * N(0.1); hours[h] = Math.round(v * 100) / 100; txn[h] = Math.max(1, Math.round(v / (o.check * N(0.04)))); });
      return { hours, txn };
    });
    const u = h => sum(hist[id], w => w.hours[h] || 0) / 8, lyh = {}, lyt = {}, hours = {}, txn = {};
    const cf = id === 'bistro' ? 0.97 : id === 'market' ? 1.02 : 1;
    Object.keys(o.prof).forEach(h => {
      lyh[h] = Math.round(u(h) / (1 + o.yoy / 100) * N(0.06) * 100) / 100; lyt[h] = Math.max(1, Math.round(lyh[h] / (o.check * 0.98)));
      hours[h] = Math.round(u(h) * o.today * N(0.07) * 100) / 100; txn[h] = Math.max(1, Math.round(hours[h] / (o.check * cf * N(0.03))));
    });
    ly[id] = { hours: lyh, txn: lyt };
    day[id] = { hours, txn };
  }
  /* items: eight weeks of units, today's demand, and for grab and go a par of the usual day and five more of every 100 */
  const weeks = {}, demand = {}, par = {};
  Object.values(ITEMS).forEach(it => {
    const w = []; for (let i = 0; i < 8; i++) w.push(it.u0 * Math.pow(1 + it.c / 1000, i) * N(0.04));
    if (it.run === 'fall') for (let i = 5; i < 8; i++) w[i] = w[i - 1] * 0.93 * N(0.01);
    if (it.run === 'rise') for (let i = 5; i < 8; i++) w[i] = w[i - 1] * 1.07 * N(0.01);
    weeks[it.id] = w.map(Math.round);
    const usualDay = sum(weeks[it.id].slice(4), x => x) / 4 / 5;
    demand[it.id] = Math.round(usualDay * (ITEM_TODAY[it.id] || 1) * N(0.06));
    if (it.par) par[it.id] = Math.ceil(usualDay * 1.05);
  });
  /* breaks: written by the time clock for everyone whose break has come due, but three */
  const breaks = {};
  TEAM.forEach(m => { if (m.end - m.start >= BREAK_SHIFT && !CLOCK_SKIPS.includes(m.name) && breakAt(m) <= SEED_HOUR && breakAt(m) < m.end) breaks[m.id] = day0 + breakAt(m) * 3600000; });
  const S0 = {
    v: 1, clock: { real0, sim0 }, day0, user: null, settings: { look: 'auto' }, prefs: {}, rev: 0,
    hist, ly, day, budget, weeks, demand, par, breaks, moves: [], alerts: {}, flags: {}, closed: {}, served: {}, missed: {}, offers: {}, ledger: [],
  };
  /* the morning as the point of sale, the banquet system and the time clock sent it, in the order it happened */
  const evs = [];
  for (const [id, o] of Object.entries(OUTLETS)) {
    if (o.events) { EVENTS.filter(e => e.at <= SEED_HOUR).forEach(e => (S0.served[e.id] = true) && evs.push(['event.served', day0 + e.at * 3600000, { place: `plc_tower.${id}`, thing: e.id, payload: { guests: e.guests, revenue: e.guests * e.pp, floor: e.floor } }])); continue; }
    Object.keys(day[id].hours).map(Number).filter(h => h + 1 <= SEED_HOUR).forEach(h => {
      evs.push(['sales.closed', day0 + (h + 1) * 3600000, { place: `plc_tower.${id}`, payload: { hour: h, sales: day[id].hours[h], transactions: day[id].txn[h] } }]);
      S0.closed[id] = h;
    });
  }
  Object.entries(breaks).forEach(([mid, at]) => evs.push(['break.recorded', at, { actor: TM[mid].pid, place: `plc_tower.${TM[mid].outlet}`, thing: TM[mid].pid, payload: { source: 'time clock' } }]));
  evs.sort((a, b) => a[1] - b[1]).forEach(([type, at, o]) => chainPush(S0, mkEvent(type, { ...o, at }, rng)));
  return S0;
}

function loadState() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  const stale = !S || S.v !== 1 || !S.clock || dayKey(Date.now()) !== dayKey(S.clock.real0) || (Date.now() - S.clock.real0) > 3.5 * 3600000;
  if (stale) { const keep = S ? { look: S.settings && S.settings.look, prefs: S.prefs } : null; S = seed(); if (keep) { if (keep.look) S.settings.look = keep.look; if (keep.prefs) S.prefs = keep.prefs; } save(); }
}
