/* ==========================================================================
   OUI CHEF: domain operations. What changes, and what the ledger records when it does.
   Lots are consumed first-expiring-first. A made batch becomes a lot with both of its clocks.
   Payloads carry ids, quantities and readings only: never a name.
   ========================================================================== */

let SEED_EVS = null;                                               // while the demo morning is written, events queue here
function put(type, o) {
  if (SEED_EVS) { SEED_EVS.push({ type, o }); return null; }
  return emit(type, { ...o, at: o.at || now() });
}
const nextId = (k, p) => p + (++S.seq[k]);
const actorOf = id => STAFF[id] ? STAFF[id].pid : null;

/* a lot: a quantity of one thing, in one place, with its two clocks */
function makeLot(o) {
  const life = o.r ? R(o.r).life : [o.qual || 72, o.safe || 120];
  const l = { id: nextId('lot', 'L-'), m: o.m || null, r: o.r || null, prod: o.prod || null, q: o.q, place: o.place, at: o.at,
    qualBy: o.qualBy || o.at + life[0] * 3600000, safeBy: o.safeBy || o.at + life[1] * 3600000, temp: o.temp || null, state: o.state || 'available', src: o.src || null, ...(o.from ? { from: o.from } : {}) };
  S.lots.push(l);
  return l;
}
/* take a usable quantity, first expiring first. Returns what was taken and what could not be. */
function consume(id, usable, at) {
  const lots = liveLots(id, at).sort((a, b) => a.safeBy - b.safeBy), took = [];
  let left = usable;
  for (const l of lots) {
    if (left <= 1e-9) break;
    const y = l.prod ? PRODUCT[l.prod].yld : 1, can = l.q * y, t = Math.min(can, left);
    l.q = r2(l.q - t / y); if (l.q < 1e-6) { l.q = 0; l.state = 'used'; }
    took.push([l.id, r2(t / y)]); left -= t;
  }
  return { took, short: Math.max(0, left) };
}

/* ---------- production ---------- */
const woById = id => S.wos.find(w => w.id === id);
function batchStart(w, b, by, at) {
  const r = R(w.rid), f = b.q / r.out, used = [], short = [];
  (r.lines || []).forEach(l => { const c = consume(lineId(l), l.q * f, at); used.push(...c.took); if (c.short > 1e-6) short.push([lineId(l), r2(c.short)]); });
  b.state = 'started'; b.startedAt = at; b.by = by; b.used = used;   // the lots that went in: what a label may claim is read from them
  if (w.state !== 'started') w.state = 'started';
  put('batch.started', { at, actor: actorOf(by), place: KITCHENS[r.kitchen].place, thing: w.id, payload: { batch: b.n, recipe: w.rid, version: r.v, planned: r2(b.q), unit: r.u } });
  if (used.length) put('lot.transformed', { at, actor: actorOf(by), place: KITCHENS[r.kitchen].place, thing: w.id, payload: { batch: b.n, consumed: used } });
  return short;
}
function batchDone(w, b, by, at, yieldQ) {
  const r = R(w.rid);
  b.state = 'done'; b.doneAt = at; b.yieldQ = yieldQ;
  const lot = r.kind === 'prep' ? makeLot({ r: w.rid, q: yieldQ, place: KITCHENS[r.kitchen].place, at, src: w.id, from: b.used }) : null;
  if (lot) b.lot = lot.id;
  if (w.batches.every(x => x.state === 'done' || x.state === 'failed')) w.state = 'done';
  put('batch.completed', { at, actor: actorOf(by), place: KITCHENS[r.kitchen].place, thing: w.id, payload: { batch: b.n, planned: r2(b.q), measured: r2(yieldQ), unit: r.u, ...(lot ? { lot: lot.id } : {}) } });
  return lot;
}
function logTemp(w, b, c, by, at) {
  b.temp = { c, at, by };
  const r = R(w.rid), ok = c <= 5;
  put('temp.logged', { at, actor: actorOf(by), place: KITCHENS[r.kitchen].place, thing: b.lot || w.id, payload: { point: 'cooling', reading_c: c, limit_c: 5, within: ok } });
  if (!ok) put('control.failed', { at, actor: actorOf(by), place: KITCHENS[r.kitchen].place, thing: b.lot || w.id, payload: { control: 'cooling to 5 °C in two hours', reading_c: c } });
  return ok;
}

/* ---------- material ---------- */
function receiveLine(po, line, o, by, at) {
  const M = MATERIALS[line.m], cold = M.limit != null;
  if (cold && o.temp != null && o.temp > M.limit) {
    put('lot.rejected', { at, actor: actorOf(by), place: VENUE.place, thing: po.id, payload: { material: line.m, product: line.prod, qty: line.qty, reading_c: o.temp, limit_c: M.limit } });
    put('control.failed', { at, actor: actorOf(by), place: VENUE.place, thing: po.id, payload: { control: `receiving at ${M.limit} °C or colder`, reading_c: o.temp } });
    line.rejected = true;
    return null;
  }
  const life = { meat: [48, 72], fish: [48, 72], dairy: [168, 240], prodA: [96, 168], prodB: [96, 168], dry: [2160, 4320], bake: [48, 96] }[PRODUCT[line.prod].sup] || [72, 120];
  const lot = makeLot({ m: line.m, prod: line.prod, q: o.qty ?? line.qty, place: VENUE.place, at, qual: life[0], safe: life[1], temp: cold && o.temp != null ? { c: o.temp, at, by } : null, src: po.id });
  line.lot = lot.id;
  put('lot.received', { at, actor: actorOf(by), place: VENUE.place, thing: lot.id, payload: { purchase: po.id, material: line.m, product: line.prod, qty: lot.q, ...(cold && o.temp != null ? { reading_c: o.temp } : {}) } });
  return lot;
}
function wasteLot(l, q, reason, by, at) {
  const take = Math.min(q, l.q);
  l.q = r2(l.q - take); if (l.q < 1e-6) { l.q = 0; l.state = 'wasted'; }
  const value = take * (l.m ? (l.prod ? PRODUCT[l.prod].price : effCost(bestProduct(l.m))) : costOf(l.r));
  S.waste.push({ lot: l.id, id: l.m || l.r, q: take, u: lotUnit(l), reason, at, by, value });
  put('waste.recorded', { at, actor: actorOf(by), place: l.place, thing: l.id, payload: { qty: r2(take), unit: lotUnit(l), reason, value: r2(value) } });
}
