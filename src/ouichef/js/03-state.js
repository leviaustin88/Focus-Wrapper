/* ==========================================================================
   OUI CHEF: state, the kitchen's clock, and the demo morning.
   The demo opens at 9:10 AM on a busy Saturday-sized day and ticks in real time. The planner plans today and
   tomorrow from the demand below; the morning up to 9:10 AM is then played from that plan, so every batch,
   lot and event on screen comes from the same computation the app runs live.
   ========================================================================== */

const KEY = 'ouichef.v1' + (SITE_ID === 'hotel' ? '' : '.' + SITE_ID);
const me = () => STAFF[S.user];
/* each site's morning: its stock, its orders, its dawn run and what happened before 9:10 AM */
const SEEDS = {};

function seed() {
  const rng = mulberry32(8080);
  const real0 = Date.now();
  const d = new Date(); d.setHours(9, 10, 0, 0);
  const sim0 = d.getTime(), day0 = dayStart(sim0);
  const T = (h, m = 0, off = 0) => day0 + off * DAY + (h * 60 + m) * MIN;
  memoKey = '';
  S = {
    v: 3, site: SITE_ID, clock: { real0, sim0 }, day0, user: null, settings: { look: 'auto' }, prefs: {}, rev: 0,
    seq: { wo: 1200, lot: 4100, po: 5520, tr: 410, dm: 0 },
    demand: [], wos: [], lots: [], pos: [], transfers: [], waste: [], recovered: [], ahead: [], stations: {}, theme: null, decisions: {}, recipeState: {}, promises: [],
    floor: { all: 10, local: { combi: 15 } }, buffer: { all: 10, local: { ...PAR.local } },
    ird: SITE.ird ? { stationAt: sim0 + 4 * MIN, runners: [{ id: 'R1', at: sim0 + 12 * MIN }, { id: 'R2', at: sim0 + 26 * MIN }, { id: 'R3', at: sim0 + 19 * MIN }], trays: [] } : null,
    ledger: [],
  };
  const H = SEEDS[SITE_ID];
  const evs = SEED_EVS = [];
  const E = (type, at, o = {}) => evs.push({ type, o: { ...o, at } });

  /* places */
  Object.values(KITCHENS).concat(Object.values(OUTLETS)).forEach(p => E('place.registered', T(9, 0, -60), { place: p.place, payload: { name: p.n, parent: VENUE.place } }));

  /* stock at dawn, before the morning's production. Received lots carry their purchase and, when cold, a reading. */
  const recv = (m, prod, q, at, temp, o = {}) => { if (!MATERIALS[m]) return null; if (pinned(m) && !o.sub) prod = STD[m]; const l = makeLot({ m, prod, q, at, place: VENUE.place, temp: temp != null ? { c: temp, at, by: 'ana' } : null, src: o.src || 'PO-55' + (10 + Math.floor(rng() * 8)), qual: o.qual, safe: o.safe, qualBy: o.qualBy, safeBy: o.safeBy }); E('lot.received', at, { actor: STAFF.ana.pid, place: VENUE.place, thing: l.id, payload: { purchase: l.src, material: m, product: prod, qty: q, ...(temp != null ? { reading_c: temp } : {}) } }); return l; };
  const made = (r, q, at, o = {}) => { if (!R(r)) return null; return makeLot({ r, q, at, place: KITCHENS[R(r).kitchen].place, src: o.src || 'WO-11' + (70 + Math.floor(rng() * 20)), safeBy: o.safeBy, qualBy: o.qualBy }); };
  const dm = (day, outlet, item, q, at, basis, origin, o = {}) => S.demand.push({ id: 'D' + (++S.seq.dm), day, outlet, item, q, lo: o.lo ?? q, hi: o.hi ?? q, at, basis, origin, made: !!o.made, par: !!o.par, ...(o.ch ? { ch: o.ch } : {}) });
  const ctx = { rng, T, E, sim0, recv, made, dm };
  recv('chix', 'chix-m', 24, T(6, 5, -1), 2.8, { qual: 48, safe: 72 });
  recv('salmon', 'salmon-f', 30, T(6, 40, -1), 1.8, { qual: 48, safe: 72 });
  recv('bacon', 'bacon-m', 2.4, T(6, 5, -1), 3.1, { qual: 96, safe: 168 });
  recv('eggs', 'eggs-d', 150, T(6, 12, -1), null, { qual: 336, safe: 504 });
  recv('butter', 'butter-d', 9, T(6, 12, -2), 3.4, { qual: 336, safe: 720 });
  recv('milk', 'milk-d', 6, T(6, 12, -1), 3.0, { qual: 96, safe: 144 });
  recv('yogurt', 'yogurt-d', 3.5, T(6, 12, -2), 3.2, { qual: 168, safe: 240 });
  recv('feta', 'feta-d', 2.2, T(6, 12, -3), 3.6, { qual: 336, safe: 504 });
  recv('yeast', 'yeast-d', 0.4, T(6, 12, -2), 3.3, { qual: 168, safe: 240 });
  [['flour', 'flour-y', 40], ['sugar', 'sugar-y', 12], ['farro', 'farro-y', 9], ['chickpea', 'chickpea-y', 5], ['tahini', 'tahini-y', 2], ['sesame', 'sesame-y', 1.2], ['oats', 'oats-y', 6], ['almonds', 'almonds-y', 2], ['honey', 'honey-y', 3], ['oil', 'oil-y', 14], ['salt', 'salt-y', 8]]
    .forEach(([m, p, q]) => recv(m, p, q, T(8, 0, -4), null, { qual: 2160, safe: 4320 }));
  [['lemon', 'lemon-a', 6], ['herbs', 'herbs-a', 1.2], ['squash', 'squash-a', 16], ['onion', 'onion-a', 8], ['pepper', 'pepper-a', 9]].forEach(([m, p, q]) => recv(m, p, q, T(6, 30, -1), null, { qual: 96, safe: 168 }));
  recv('berries', 'berries-b', 2.6, T(7, 32, -2), null, { qualBy: T(11, 30), safeBy: T(12, 0, 1) });
  recv('muffin', 'muffin-k', 40, T(5, 30, -1), null, { qual: 48, safe: 96 });
  recv('flatbread', 'flatbread-k', 24, T(5, 30, -1), null, { qual: 48, safe: 96 });
  made('cfarro', 6, T(15, 0, -1));
  made('herbdress', 2, T(14, 0, -1));
  made('hollandaise', 1.2, T(6, 0), { safeBy: T(10, 0), qualBy: T(9, 0) });
  made('croissant', 20, T(6, 0));
  made('granola', 4, T(10, 0, -3));
  H.stock(ctx);

  /* demand: where it comes from, and how sure it is. Tomorrow's counters come from their pars. */
  H.demand(ctx);
  memoKey = '';
  pars().forEach(p => { const l = parLine(p); dm(1, l.outlet, l.item, l.q, l.at, l.basis, l.origin, { lo: l.lo, hi: l.hi, par: true }); });
  memoKey = '';

  /* plan both days at dawn on one set of calendars, so tomorrow's work cannot take today's oven */
  const cals = {}, used = {};
  const p0 = plan(S.demand.filter(x => x.day === 0 && !x.made), { day: 0, cals, used });
  const p1 = plan(S.demand.filter(x => x.day === 1), { day: 0, cals, used });
  [[p0, 0], [p1, 1]].forEach(([p, day]) => p.wos.sort((a, b) => a.start - b.start).forEach(w => {
    w.id = nextId('wo', 'WO-'); w.day = day; w.state = 'planned'; w.kitchen = R(w.rid).kitchen;
    S.wos.push(w);
    E('workorder.planned', T(H.planAt || 5), { place: KITCHENS[w.kitchen].place, thing: w.id, payload: { recipe: w.rid, version: R(w.rid).v, qty: r2(w.q), unit: R(w.rid).u, batches: w.batches.length, due: isoAt(w.due) } });
  }));
  /* the dawn run for today's counters, made from yesterday's components */
  const D = H.dawn;
  D.items.forEach((id, i) => {
    const q = sum(S.demand.filter(x => x.day === 0 && x.item === id && x.made), x => x.q), st = T(D.h, D.m + i * 15);
    if (!q) return;
    const w = { id: nextId('wo', 'WO-'), rid: id, day: 0, kitchen: R(id).kitchen, q, need: q, gross: q, have: 0, due: T(D.dueH, D.dueM), start: st, state: 'done', pegs: S.demand.filter(x => x.day === 0 && x.item === id && x.made), parents: [], dawn: true,
      batches: batchesFor(id, q).map((bq, j) => ({ n: j + 1, q: bq, start: st, unit: 0, state: 'done', startedAt: st, doneAt: st + R(id).dur * MIN, by: 'theo', yieldQ: bq })) };
    S.wos.push(w);
    E('workorder.planned', T(H.planAt || 5), { place: KITCHENS[w.kitchen].place, thing: w.id, payload: { recipe: id, version: R(id).v, qty: q, unit: 'portion', batches: w.batches.length, due: isoAt(w.due) } });
    w.batches.forEach(b => { E('batch.started', b.startedAt, { actor: STAFF.theo.pid, place: KITCHENS[w.kitchen].place, thing: w.id, payload: { batch: b.n, recipe: id, planned: b.q, unit: 'portion' } }); E('batch.completed', b.doneAt, { actor: STAFF.theo.pid, place: KITCHENS[w.kitchen].place, thing: w.id, payload: { batch: b.n, planned: b.q, measured: b.q, unit: 'portion' } }); });
  });
  /* the crew works ahead of the latest starts on a few things, and behind on one */
  const ahead = H.ahead(T);
  S.wos.filter(w => w.day === 0 && ahead[w.rid]).forEach(w => w.batches.forEach((b, i) => { if (ahead[w.rid][i]) b.start = ahead[w.rid][i]; }));
  S.wos.forEach(w => { w.batches.sort((a, b) => a.start - b.start).forEach((b, i) => b.n = i + 1); w.start = w.batches[0].start; });
  /* play the morning: what should have started has; what should be done is, with its measured yield */
  const steps = [], skip = H.skip || [];
  S.wos.filter(w => !w.dawn).forEach(w => w.batches.forEach(b => steps.push([w, b])));
  steps.sort((a, b) => a[1].start - b[1].start).forEach(([w, b]) => {
    const r = R(w.rid), end = b.start + r.dur * MIN;
    if (b.start > sim0 - 5 * MIN) return;
    if (w.day === 0 && skip.includes(w.rid + ':' + b.n)) return;
    const by = r.kitchen === 'pastry' ? 'june' : 'theo';
    batchStart(w, b, by, b.start);
    if (end <= sim0) {
      const y = w.rid === 'roastveg' && b.n === 1 ? r2(b.q * 0.9) : b.q;      // one batch came out short: the oven ran hot
      batchDone(w, b, by, end, y);
      if (r.cool && !(w.rid === 'cfarro' && b.n === 1)) logTemp(w, b, 3.8, by, end + 95 * MIN > sim0 ? end + 20 * MIN : end + 95 * MIN);
    }
  });

  /* transfers, purchases, waste and the rest of each site's morning */
  H.after(ctx);
  const wl = (id, q, reason, at, by) => { const isM = !!MATERIALS[id]; if (!isM && !R(id)) return; const l = makeLot(isM ? { m: id, prod: bestProduct(id).id, q, at: at - DAY, place: VENUE.place } : { r: id, q, at: at - DAY, place: KITCHENS[R(id).kitchen].place }); l.state = 'wasted'; const value = q * (isM ? bestProduct(id).price : costOf(id)); l.q = 0; S.waste.push({ lot: l.id, id, q, u: isM ? MATERIALS[id].u : R(id).u, reason, at, by, value }); E('waste.recorded', at, { actor: STAFF[by].pid, place: l.place, thing: l.id, payload: { qty: q, unit: isM ? MATERIALS[id].u : R(id).u, reason, value: r2(value) } }); };
  H.waste.forEach(([id, q, reason, h, m, off, by]) => wl(id, q, reason, T(h, m, off), by));

  /* purchases: yesterday's dairy order, running late */
  const po = { id: nextId('po', 'PO-'), sup: 'dairy', state: 'placed', deliverAt: T(10, 0), cutoff: T(12, 0, -1), approvedAt: T(11, 20, -1), approvedBy: 'lena', placedAt: T(11, 40, -1),
    lines: H.dairy.filter(([, p]) => PRODUCT[p]).map(([m, prod, cases]) => ({ m, prod, cases, qty: cases * PRODUCT[prod].pack })) };
  po.cost = sum(po.lines, l => l.qty * PRODUCT[l.prod].price);
  S.pos.push(po);
  E('purchase.approved', po.approvedAt, { actor: STAFF.lena.pid, thing: po.id, payload: { supplier: po.sup, value: r2(po.cost), lines: po.lines.map(l => [l.prod, l.cases]) } });
  E('purchase.placed', po.placedAt, { actor: STAFF.lena.pid, thing: po.id, payload: { supplier: po.sup, deliver: isoAt(po.deliverAt) } });
  E('delivery.confirmed', T(8, 45), { thing: po.id, payload: { arriving: isoAt(po.deliverAt), note: 'running late' } });

  /* the recipe record: a draft waiting for the culinary director */
  E('recipe.versioned', T(16, 30, -1), { actor: STAFF.sofia.pid, thing: 'herbdress', payload: { version: 4, change: 'Lemon zest added; yogurt from 1.4 to 1.3 kg', state: 'draft' } });

  SEED_EVS = null;
  evs.sort((x, y) => x.o.at - y.o.at).forEach(x => chainPush(S, mkEvent(x.type, { ...x.o, actor: x.o.actor }, rng)));
  memoKey = '';
  return S;
}

/* ---------- the hotel's morning ---------- */
SEEDS.hotel = {
  stock() {},
  demand({ dm }) {
    dm(0, 'conf', 'bowlconf', 112, 12 * 60 + 30, 'COMMITTED', 'Banquet event order 2207. Guarantee received.');
    dm(0, 'conf', 'bowlplant', 8, 12 * 60 + 30, 'COMMITTED', 'Banquet event order 2207. Eight plant-based, stated by the organizer.');
    dm(0, 'rest', 'salmonplate', 18, 18 * 60, 'FORECAST', 'Sample House book on TABLESIDE: 62 covers booked, sample.', { lo: 13, hi: 24 });
    dm(0, 'ird', 'benedict', 14, 11 * 60, 'FORECAST', 'In-room dining, late breakfast. 352 of 400 rooms occupied; 21 ordered so far.', { lo: 9, hi: 18 });
    dm(0, 'ird', 'salmonplate', 6, 19 * 60, 'FORECAST', 'In-room dining, evening.', { lo: 3, hi: 9 });
    [['market', 18, 15, 12, 20], ['cafeN', 9, 8, 6, 8], ['cafeS', 9, 7, 6, 8]].forEach(([o, w, s, g, c]) => {
      dm(0, o, 'wrap', w, 8 * 60, 'COMMITTED', 'Par less the count at close.', { made: true }); dm(0, o, 'salad', s, 8 * 60, 'COMMITTED', 'Par less the count at close.', { made: true });
      dm(0, o, 'granolacup', g, 8 * 60, 'COMMITTED', 'Par less the count at close.', { made: true }); dm(0, o, 'croiss', c, 8 * 60, 'COMMITTED', 'Par less the count at close.', { made: true });
    });
    dm(1, 'conf', 'bowlconf', 130, 12 * 60 + 30, 'FORECAST', 'Banquet event order 2208. Guarantee due 10 AM tomorrow.', { lo: 111, hi: 150 });
    dm(1, 'conf', 'bowlplant', 10, 12 * 60 + 30, 'FORECAST', 'Banquet event order 2208. Guarantee due 10 AM tomorrow.', { lo: 8, hi: 12 });
    dm(1, 'rest', 'ftoast', 18, 11 * 60, 'FORECAST', 'Brunch, from the last four weeks at this hour.', { lo: 12, hi: 22 });
    dm(1, 'rest', 'salmonplate', 20, 18 * 60, 'FORECAST', 'Dinner, from the last four weeks and the book so far.', { lo: 14, hi: 26 });
    dm(1, 'ird', 'benedict', 30, 7 * 60 + 30, 'FORECAST', 'In-room dining breakfast. 340 rooms expected.', { lo: 24, hi: 36 });
    dm(1, 'ird', 'croiss', 30, 7 * 60 + 30, 'FORECAST', 'In-room dining breakfast.', { lo: 24, hi: 36 });
    dm(1, 'ird', 'ftoast', 14, 7 * 60 + 30, 'FORECAST', 'In-room dining breakfast.', { lo: 10, hi: 18 });
  },
  dawn: { items: ['wrap', 'salad', 'granolacup'], h: 6, m: 10, dueH: 7, dueM: 40 },
  ahead: T => ({ cfarro: [T(6, 40), T(7, 0)], garnish: [T(7, 30)], roastveg: [T(6, 50)] }),
  after({ T, sim0 }) {
    /* transfers from the commissary to the counters */
    [['market', T(8, 2)], ['cafeN', T(8, 10)], ['cafeS', null]].forEach(([to, rec]) => {
      const lines = ['wrap', 'salad', 'granolacup', 'croiss'].map(i => [i, (S.demand.find(x => x.day === 0 && x.outlet === to && x.item === i) || {}).q || 0]).filter(x => x[1]);
      const tr = { id: nextId('tr', 'TR-0'), from: 'comm', to, lines, at: T(7, 50), received: rec, by: 'theo' };
      S.transfers.push(tr);
      put('transfer.dispatched', { at: tr.at, actor: STAFF.theo.pid, place: KITCHENS.comm.place, thing: tr.id, payload: { to: OUTLETS[to].place, lines } });
      if (rec) put('transfer.received', { at: rec, actor: null, place: OUTLETS[to].place, thing: tr.id, payload: { lines, by_outlet: true } });
    });
    /* in-room dining trays: 60 in the cycle */
    const floors = [3, 5, 6, 8, 9, 11, 12, 14, 15, 17, 18, 20];
    for (let i = 1; i <= 60; i++) {
      const id = 'T-' + pad2(i);
      if (i <= 34) S.ird.trays.push({ id, state: 'clean' });
      else if (i <= 54) { const ago = i <= 40 ? 95 + (i - 35) * 11 : 20 + (i - 41) * 5; S.ird.trays.push({ id, state: 'out', floor: floors[i % floors.length], out: sim0 - ago * MIN }); }
      else S.ird.trays.push({ id, state: 'dirty' });
    }
  },
  waste: [['salad', 6, 'Overproduction', 15, 10, -1, 'theo'], ['cfarro', 1.5, 'Past its safety window', 7, 0, -2, 'ana'], ['croissant', 4, 'Dropped', 6, 20, 0, 'june'], ['herbs', 0.3, 'Quality: wilted', 16, 0, -3, 'theo'],
    ['roastchix', 2.2, 'Past its safety window', 6, 30, -1, 'ana'], ['salmon', 4, 'Quality', 21, 0, -2, 'theo'], ['bowlconf', 9, 'Overproduction', 14, 0, -1, 'ana']],
  dairy: [['yogurt', 'yogurt-d', 2], ['eggs', 'eggs-d', 1], ['butter', 'butter-d', 1]],
};

function loadState() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  const stale = !S || S.v !== 3 || (S.site || 'hotel') !== SITE_ID || !S.buffer || !S.clock || dayKey(Date.now()) !== dayKey(S.clock.real0) || (Date.now() - S.clock.real0) > 3.5 * 3600000;
  if (stale) {
    const keep = S && (S.v === 1 || S.v === 2) ? { look: S.settings && S.settings.look, prefs: S.prefs, floor: S.floor, buffer: S.buffer } : null;
    S = seed();
    if (keep) { if (keep.look) S.settings.look = keep.look; if (keep.prefs) S.prefs = keep.prefs; if (keep.floor) S.floor = keep.floor; if (keep.buffer) S.buffer = keep.buffer; }
    save();
  }
}
