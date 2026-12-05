/* ==========================================================================
   POCKET OPS: state, the clock, and the sample afternoon.
   The demo opens at 4:00 PM on a Monday to Thursday, when the front-of-house manager reviews tomorrow's proof,
   and ticks in real time. The house can move the clock to tomorrow's opening, so the whole cycle runs on one
   device: approve, publish at 5:00 PM, print and install with the opening shift, check, and release each outlet.
   ========================================================================== */

const KEY = 'pocketops.v1';
const me = () => STAFF[S.user];
const can = k => !!me() && MAY[k].includes(me().level);
const hasAuth = a => !!me() && me().auth.includes(a);
const mineOutlet = o => !!me() && me().outlets.includes(o);
const SEED_HOUR = 16;

function demoMoment() {
  const d = new Date(); d.setHours(16, 0, 0, 0);
  while (d.getDay() === 0 || d.getDay() >= 5) d.setDate(d.getDate() - 1);   // Monday to Thursday, so tomorrow is a weekday
  return d.getTime();
}

function seed() {
  const rng = mulberry32(4040), real0 = Date.now(), sim0 = demoMoment(), day0 = dayStart(sim0), at = h => day0 + h * 3600000;
  const S0 = {
    v: 1, clock: { real0, sim0 }, day0, user: null, settings: { look: 'auto' }, prefs: {}, rev: 0,
    next: JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(MASTERS).map(([id, m]) => [id, m.next || {}])))),
    appr: {}, confirmed: {}, pub: {}, deliv: {}, jobs: {}, alloc: [], trained: {}, demos: {}, controls: {}, walked: {}, released: {},
    obs: null, received: false, offline: { ...OFFLINE }, morning: {}, lastAct: SEED_HOUR, ledger: [],
  };
  const hash = m => sha256(JSON.stringify([m, { ...(MASTERS[m].cur || {}), ...S0.next[m] }])).slice(0, 12);
  const evs = [];
  /* this morning: each outlet opened, checked and released by its lead */
  OUTLET_IDS.forEach(o => { const O = OUTLETS[o], t = O.open - 0.2; S0.morning[o] = { at: at(t), by: LEADS[o] };
    evs.push(['controls.recorded', O.shift + 0.25, { actor: TM[LEADS[o]].pid, place: `plc_tower.${o}`, payload: { day: 'today', source: 'opening shift' } }]);
    evs.push(['outlet.released', t, { actor: TM[LEADS[o]].pid, place: `plc_tower.${o}`, payload: { day: 'today', gates: 'passed', exceptions: [] } }]); });
  /* the reading table's objects, reserved from the register late this morning */
  SEED_ALLOC.forEach(([a, qty, h]) => { S0.alloc.push({ asset: a, kit: 'reading', qty, at: at(h), by: 'ari' });
    evs.push(['asset.allocated', h, { actor: STAFF.ari.pid, thing: a, payload: { kit: 'reading', qty, from: ASSETS[a].store } }]); });
  /* the afternoon: changes submitted, validated, approved; one screen stops answering */
  Object.entries(MASTERS).forEach(([m, M]) => evs.push(['release.submitted', M.submitted, { actor: STAFF[M.owner].pid, thing: m, payload: { version: (M.cur ? M.cur.v + 1 : 1), fields: Object.keys(S0.next[m]) } }]));
  evs.push(['device.offline', OFFLINE['c-25b'], { place: 'plc_tower.conf', payload: { surface: 'c-25b', last_heartbeat: isoAt(at(OFFLINE['c-25b'] - 0.02)) } }]);
  Object.keys(MASTERS).forEach(m => evs.push(['release.validated', 15, { thing: m, payload: { recipe: 'checked', prices: 'checked', allergens: 'compared with the recipe' } }]));
  SEED_APPROVALS.forEach(([m, auth, by, h]) => { (S0.appr[m] = S0.appr[m] || []).push({ auth, by, at: at(h), hash: hash(m) });
    evs.push(['release.approved', h, { actor: STAFF[by].pid, thing: m, payload: { authority: auth, content: hash(m) } }]); });
  evs.push(['proof.generated', 15.5, { payload: { day: 'tomorrow', changes: Object.keys(MASTERS).length } }]);
  SEED_TRAINED.forEach(([d, p, h]) => { S0.trained[`${d}:${p}`] = { at: at(h) }; evs.push(['training.completed', h, { actor: TM[p].pid, thing: d, payload: { minutes: DELTAS.find(x => x.id === d).min } }]); });
  evs.sort((a, b) => a[1] - b[1]).forEach(([type, h, o], i) => {
    const e = chainPush(S0, mkEvent(type, { ...o, at: at(h) }, rng));
    const p = e.payload;
    if (type === 'release.approved') S0.appr[e.thing_id].find(x => x.auth === p.authority && !x.ev).ev = e.event_id;
    if (type === 'asset.allocated') S0.alloc.find(x => x.asset === e.thing_id && !x.ev).ev = e.event_id;
  });
  return S0;
}

function loadState() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  const stale = !S || S.v !== 1 || !S.clock || dayKey(Date.now()) !== dayKey(S.clock.real0) || (Date.now() - S.clock.real0) > 3.5 * 3600000;
  if (stale) { const keep = S ? { look: S.settings && S.settings.look, prefs: S.prefs } : null; S = seed(); if (keep) { if (keep.look) S.settings.look = keep.look; if (keep.prefs) S.prefs = keep.prefs; } save(); }
}
