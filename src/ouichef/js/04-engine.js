/* ==========================================================================
   OUI CHEF: the production kernel. Everything a screen shows is computed here from state, never typed in.
   The recipe graph (allergens, cost and clocks propagated), scaling, the planner (explosion level by level,
   netting, batch rounding, backward finite scheduling), capacity in five states, ordering by the resolution
   sequence, the in-room dining promise, and the proactive register.
   ========================================================================== */

/* ---------- formatting ---------- */
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;
const fmtNum = q => { const v = q >= 100 ? Math.round(q) : q >= 10 ? r1(q) : r2(q); return v.toLocaleString('en-US'); };
function fmtQ(q, u) {
  if (u === 'kg') return q < 1 ? `${Math.round(q * 1000).toLocaleString('en-US')} g` : `${fmtNum(q)} kg`;
  if (u === 'L') return q < 1 ? `${Math.round(q * 1000).toLocaleString('en-US')} ml` : `${fmtNum(q)} L`;
  if (u === 'portion') return plural(Math.round(q), 'portion');
  return fmtNum(q);
}
/* a quantity with the thing it counts, so a count of eggs reads "24 eggs", not "24" */
const COUNT_NOUN = { eggs: 'eggs', salmon: 'portions', muffin: 'muffins', flatbread: 'flatbreads', brioche: 'loaves', croissant: 'croissants', sourdough: 'loaves', scrub: 'jars', concmint: 'blocks', water: 'dispensers' };
const fmtQty = (q, u, id) => { if (u !== 'ea') return fmtQ(q, u); const n = COUNT_NOUN[id] || 'pieces'; return `${fmtNum(q)} ${q === 1 ? (n === 'loaves' ? 'loaf' : n.replace(/s$/, '')) : n}`; };
const D0 = () => S.day0;                                         // midnight that opens today's service day
const atMin = (day, min) => S.day0 + day * DAY + min * MIN;
const minOf = ms => Math.round((ms - S.day0) / MIN) % (24 * 60);
const dayOf = ms => Math.floor((ms - S.day0) / DAY);
const when = ms => { const d = dayOf(ms); return d === 0 ? fmtTime(ms) : d === 1 ? `${fmtTime(ms)} tomorrow` : d === -1 ? `${fmtTime(ms)} yesterday` : `${fmtTime(ms)} ${fmtDay(ms)}`; };
const inMin = ms => { const m = Math.round((ms - now()) / MIN); return m <= 0 ? 'now' : m < 60 ? `in ${m} min` : `in ${fmtDur(m)}`; };
const can = what => !!me() && MAY[what].includes(me().level);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const supShort = k => SUPPLIERS[k].n.replace('Sample ', '').replace(' supplier', '');

/* ---------- memo: computed once per change to the ledger and per minute of the clock ---------- */
let memoKey = '', memoBox = {};
function memo(name, fn) {
  const k = S.ledger.length + ':' + Math.floor(now() / MIN) + ':' + (S.rev || 0);
  if (k !== memoKey) { memoKey = k; memoBox = {}; }
  if (!(name in memoBox)) memoBox[name] = fn();
  return memoBox[name];
}

/* ---------- the recipe graph ---------- */
const R = id => RECIPES[id];
const lineName = l => l.m ? MATERIALS[l.m].n : R(l.r).n;
const lineUnit = l => l.m ? MATERIALS[l.m].u : R(l.r).u;
const lineId = l => l.m || l.r;
const SERVED = Object.values(RECIPES).filter(r => r.kind === 'item');
const PREPS = Object.values(RECIPES).filter(r => r.kind === 'prep');
/* parents before children: the order the planner walks the graph. A cycle is refused here, at load. */
const ORDER = (() => {
  const seen = {}, out = [];
  const visit = (id, path) => {
    if (path.includes(id)) throw new Error('recipe cycle: ' + [...path, id].join(' > '));
    if (seen[id]) return; seen[id] = 1;
    [...(R(id).lines || []), ...(R(id).adds || [])].filter(l => l.r).forEach(l => visit(l.r, [...path, id]));
    out.push(id);
  };
  Object.keys(RECIPES).forEach(id => visit(id, []));
  return out.reverse();
})();
const LEVEL = (() => { const lv = {}; ORDER.forEach(id => { const r = R(id); if (!(id in lv)) lv[id] = 0; [...(r.lines || []), ...(r.adds || [])].filter(l => l.r).forEach(l => { lv[l.r] = Math.max(lv[l.r] || 0, lv[id] + 1); }); }); return lv; })();

/* allergens, each with the path it arrives by: "Sesame · Garnish › Sesame seeds" */
function allergensOf(id) {
  return memo('al:' + id, () => {
    const out = {};
    (R(id).lines || []).forEach(l => {
      if (l.m) MATERIALS[l.m].al.forEach(a => (out[a] = out[a] || []).push([MATERIALS[l.m].n]));
      else Object.entries(allergensOf(l.r)).forEach(([a, paths]) => paths.forEach(p => (out[a] = out[a] || []).push([R(l.r).n, ...p])));
    });
    return out;
  });
}
const allergenList = id => Object.keys(allergensOf(id)).sort();

/* the cheapest usable unit of a material, and what each supplier's product really costs once trimmed */
const effCost = p => p.price / p.yld;
const cheapest = m => productsOf(m).slice().sort((a, b) => effCost(a) - effCost(b))[0];
/* where the site keeps a standard (organic oats, say), the standard is the product; elsewhere the cheapest usable */
const STD = SITE.standards || {};
const pinned = m => !!(STD[m] && PRODUCT[STD[m]]);
const bestProduct = m => pinned(m) ? PRODUCT[STD[m]] : cheapest(m);
/* cost of one unit of a recipe's output (a kg, a loaf, a portion), from the house's supply, or from the cheapest */
function costOf(id, pick = bestProduct, k = 'cost:') {
  return memo(k + id, () => {
    const r = R(id);
    const batch = sum(r.lines || [], l => l.q * (l.m ? effCost(pick(l.m)) : costOf(l.r, pick, k)));
    return batch / r.out;
  });
}
const costCheapest = id => costOf(id, cheapest, 'cheap:');
/* from raw to ready: the longest path through the components, in minutes */
function leadOf(id) {
  return memo('lead:' + id, () => { const r = R(id); return (r.dur || 0) + Math.max(0, ...(r.lines || []).filter(l => l.r).map(l => leadOf(l.r))); });
}
/* where a material or a recipe is used, directly and all the way up to what is served. An add-on counts. */
function usedIn(id) {
  return Object.values(RECIPES).filter(r => (r.lines || []).some(l => lineId(l) === id) || (r.adds || []).some(a => a.r === id));
}
const addOf = (r, id) => (r.adds || []).find(a => a.r === id);
/* the allergens a guest can add with an add-on: never the dish's own */
const addAllergens = r => (r.adds || []).map(a => ({ a, al: Object.keys(allergensOf(a.r)).filter(x => !allergensOf(r.id)[x]).sort() }));
function servedFrom(id) {
  const out = new Set(), walk = x => usedIn(x).forEach(r => { if (r.kind === 'item') out.add(r.id); walk(r.id); });
  if (R(id) && R(id).kind === 'item') out.add(id);
  walk(id);
  return [...out].map(R);
}
const outletsOf = id => [...new Set(servedFrom(id).flatMap(r => SERVED_AT[r.id] || []))];

/* ---------- scaling ----------
   Lines scale by multiplication inside the validated batch. Above it the job splits into validated batches,
   and each chef-validated line (salt, yeast) is set per batch by the chef, never multiplied past one batch.  */
function batchesFor(id, q) {
  const r = R(id), max = r.maxBatch || q, n = Math.max(1, Math.ceil(q / max - 1e-9));
  if (r.u === 'portion' || r.u === 'ea') { const base = Math.floor(q / n), extra = Math.round(q - base * n); return Array.from({ length: n }, (_, i) => base + (i < extra ? 1 : 0)); }
  return Array.from({ length: n }, () => r2(q / n));
}
function roundOut(id, q) {
  const r = R(id);
  let v = Math.max(q, r.minBatch || 0);
  if (r.round) v = Math.ceil(v / r.round - 1e-9) * r.round;
  if (r.u === 'ea' || r.u === 'portion') v = Math.ceil(v - 1e-9);
  return v;
}
function scale(id, q) {
  const r = R(id), batches = batchesFor(id, q), f = q / r.out;
  return {
    batches,
    lines: (r.lines || []).map(l => ({ l, q: l.q * f, per: l.q * batches[0] / r.out, chef: l.scale === 'chef' })),
    split: batches.length > 1,
  };
}

/* ---------- inventory ---------- */
const lotUsable = lot => lot.m ? lot.q * (lot.prod ? PRODUCT[lot.prod].yld : 1) : lot.q;
const lotName = lot => lot.m ? MATERIALS[lot.m].n : R(lot.r).n;
const lotUnit = lot => lot.m ? MATERIALS[lot.m].u : R(lot.r).u;
const lotOf = id => S.lots.find(l => l.id === id);
const liveLots = (id, at = now()) => S.lots.filter(l => (l.m || l.r) === id && l.state === 'available' && l.q > 1e-6 && l.safeBy > at);
const onHand = (id, at) => sum(liveLots(id, at), lotUsable);
/* the quality window and the safety window are two clocks, never one */
function lotWindow(l, t = now()) {
  if (l.safeBy <= t) return ['Past its safety window', 'coral'];
  if (l.qualBy <= t) return ['Past best quality, safe until ' + when(l.safeBy), 'amber'];
  if (l.safeBy - t < 2 * 3600000) return ['Safe until ' + when(l.safeBy), 'amber'];
  return ['Best by ' + when(l.qualBy), ''];
}

/* ---------- the planner ----------
   Demand by origin and commitment, exploded level by level. At each component the gross requirement is netted
   against what is on hand and still safe when it is needed, rounded to a batch the kitchen has validated, and
   scheduled backward from the moment it is needed on the one resource that limits it.                       */
const KITCHEN_HOURS = SITE.HOURS;
const primaryOf = r => { const e = Object.entries(r.res || {}).filter(([k]) => k !== 'cooks' && k !== 'blast').sort((a, b) => b[1] - a[1])[0]; return e ? e[0] : null; };
function busyOf(rid, dayFrom) {
  const res = RESOURCES[rid], out = [];
  DOWN.filter(d => d.r === rid).forEach(d => { for (let day = dayFrom; day <= dayFrom + 1; day++) for (let u = 0; u < d.units; u++) out.push({ u, a: atMin(day, d.from), b: atMin(day, d.to) }); });
  return { units: res.units || 1, list: out };
}
/* latest start no later than s whose span fits a free unit; returns [start, unit] */
function fitBackward(cal, s, len) {
  for (let guard = 0; guard < 200; guard++) {
    let best = null;
    for (let u = 0; u < cal.units; u++) {
      const clash = cal.list.filter(x => x.u === u && x.a < s + len && x.b > s);
      if (!clash.length) return [s, u];
      const ns = Math.min(...clash.map(x => x.a)) - len;
      best = best === null ? ns : Math.max(best, ns);
    }
    s = best;
  }
  return [s, 0];
}
/* a start before the kitchen opens moves to the evening before: cook-chill components keep */
function openStart(s, dur, kitchen) {
  const [open, close] = KITCHEN_HOURS[kitchen] || Object.values(KITCHEN_HOURS)[0];
  const m = ((Math.round((s - S.day0) / MIN) % 1440) + 1440) % 1440;
  if (m >= open && m <= close) return s;
  const day = Math.floor((s - S.day0) / DAY) - (m < open ? 1 : 0);
  return atMin(day, close) - dur * MIN;
}

function plan(lines, o = {}) {
  const pick = o.pick || 'q', net = o.net !== false, used = o.used || {}, cals = o.cals || {};
  const need = {}, mats = {}, wos = [], covered = [];
  const take = (id, q, at) => {                                 // net against stock, without counting a lot twice
    if (!net) return 0;
    const avail = Math.max(0, onHand(id, at) - (used[id] || 0)), t = Math.min(avail, q);
    used[id] = (used[id] || 0) + t;
    return t;
  };
  const addNeed = (id, q, due, peg) => { if (q > 1e-9) (need[id] = need[id] || []).push({ q, due, peg }); };
  const addMat = (m, q, due, peg) => { if (q <= 1e-9) return; const x = mats[m] = mats[m] || { q: 0, due, pegs: [] }; x.q += q; x.due = Math.min(x.due, due); x.pegs.push(peg); };
  /* when an order must leave its kitchen: thirty minutes before service, or, in a tower, before its lift run */
  lines.forEach(d => addNeed(d.item, d[pick] ?? d.q, shipDue(d), { d }));
  const cal = rid => cals[rid] = cals[rid] || busyOf(rid, o.day || 0);
  for (const id of ORDER) {
    const reqs = need[id]; if (!reqs) continue;
    const r = R(id);
    /* add-ons are made ahead at the rate guests choose them, and are ready with the dish */
    if (r.adds) reqs.forEach(q => r.adds.forEach(a => addNeed(a.r, q.q * a.q * a.rate / 100, q.due - 15 * MIN, q.peg)));
    if (r.mto) {                                                  // made to order: its components must be ready at service, or at the lift that takes them there
      reqs.forEach(q => { const due = q.peg && q.peg.d ? miseDue(q.peg.d, q.due) : q.due - 15 * MIN;
        (r.lines || []).forEach(l => { const v = q.q * l.q / r.out, here = l.r && q.peg && q.peg.d && sameFloor(l.r, q.peg.d.outlet);
          l.r ? addNeed(l.r, v, here ? q.due - 15 * MIN : due, q.peg) : addMat(l.m, v, due, q.peg); }); });
      continue;
    }
    /* one work order per day the work would start: tomorrow morning's chicken is not tonight's */
    const groups = {};
    reqs.forEach(x => { const k = r.kind === 'item' ? 't' + x.due : 'd' + Math.floor((openStart(x.due - r.dur * MIN, r.dur, r.kitchen) - S.day0) / DAY); (groups[k] = groups[k] || []).push(x); });
    Object.values(groups).sort((a, b) => Math.min(...a.map(x => x.due)) - Math.min(...b.map(x => x.due))).forEach(g => {
      const gross = sum(g, x => x.q), due = Math.min(...g.map(x => x.due));
      const have = r.kind === 'prep' ? take(id, gross, due) : 0;
      const netQ = Math.max(0, gross - have);
      if (netQ < 1e-6) { covered.push({ id, gross, have, due }); return; }
      const out = r.kind === 'prep' ? roundOut(id, netQ) : Math.ceil(netQ - 1e-9);
      const sizes = batchesFor(id, out), prim = primaryOf(r), plen = prim ? r.res[prim] : r.dur;
      const batches = [];
      for (let i = sizes.length - 1; i >= 0; i--) {              // the last batch is placed first, as close to due as it fits
        let s = openStart(due - r.dur * MIN, r.dur, r.kitchen), u = 0;
        if (prim) {                                               // a batch pushed before the kitchen opens moves to the evening before, and is fitted again
          for (let k = 0; k < 4; k++) { [s, u] = fitBackward(cal(prim), s, plen * MIN); const s2 = openStart(s, r.dur, r.kitchen); if (s2 === s) break; s = s2; }
          cal(prim).list.push({ u, a: s, b: s + plen * MIN });
        }
        batches.unshift({ n: 0, q: sizes[i], start: s, unit: u, state: 'planned' });
      }
      batches.sort((a, b) => a.start - b.start).forEach((b, i) => b.n = i + 1);
      const start = batches[0].start;
      const pegs = [...new Set(g.flatMap(x => !x.peg ? [] : x.peg.d ? [x.peg.d] : x.peg.ds || []))];
      const parents = [...new Set(g.map(x => x.peg && x.peg.wo).filter(Boolean))];
      wos.push({ rid: id, q: out, need: netQ, gross, have, due, start, batches, pegs, parents });
      const f = out / r.out;
      (r.lines || []).forEach(l => {
        const v = l.q * f;
        if (l.r) addNeed(l.r, v, start - 15 * MIN, { wo: id, d: null, ds: pegs });
        else addMat(l.m, v, start, { wo: id });
      });
    });
  }
  return { wos, mats, covered };
}
/* the demand lines a work order serves, followed down through its parents */
const woDemand = w => w.pegs && w.pegs.length ? w.pegs : [];

/* ---------- capacity: five states per resource, from now to the end of its day ----------
   theoretical = units × minutes left; validated keeps the minutes the house has proven; available takes out what
   is down; committed is what the board has already asked of it; the flexible reserve is what is left.        */
function rosterUnits(res, m) { if (!res.roster) return res.units; const s = res.roster.find(([a, b]) => m >= a && m < b); return s ? s[2] : 0; }
function resLoad(rid, from, to) {
  const out = [];
  S.wos.forEach(w => { const r = R(w.rid); const m = (r.res || {})[rid]; if (!m) return;
    w.batches.forEach(b => {
      if (b.state === 'done' || b.state === 'failed') return;
      const off = rid === 'blast' ? (r.dur - m) : 0, a = b.start + off * MIN, bb = a + m * MIN;
      const s = Math.max(a, from), e = Math.min(bb, to);
      if (e > s) out.push({ w, b, a: s, b2: e, min: (e - s) / MIN });
    }); });
  return out;
}
function capacity(rid, extra = 0) {
  const res = RESOURCES[rid], t = now(), m0 = Math.max(res.from, minOf(t)), from = atMin(0, m0), to = atMin(0, res.to);
  let theo = 0;
  for (let m = m0; m < res.to; m += 15) theo += rosterUnits(res, m) * Math.min(15, res.to - m);
  const validated = theo * res.valid / 100;
  const down = sum(DOWN.filter(d => d.r === rid), d => Math.max(0, Math.min(d.to, res.to) - Math.max(d.from, m0)) * d.units) * res.valid / 100;
  const available = Math.max(0, validated - down);
  const committed = sum(resLoad(rid, from, to), x => x.min);
  const floorPer = floorFor(rid), floor = available * floorPer / 100;
  const reserve = available - committed;
  return { rid, n: res.n, theo, validated, down, available, committed, reserve, floor, floorPer, head: reserve - floor - extra, extra, ratio: available ? (reserve - floor) / available : 0, from, to };
}
const floorFor = rid => (S.floor.local[rid] ?? S.floor.all);
function binding() {
  return memo('binding', () => Object.keys(RESOURCES).map(k => capacity(k)).filter(c => c.available > 0).sort((a, b) => a.ratio - b.ratio)[0]);
}
/* load by the hour, for a chart: committed minutes against available minutes */
function hourly(rid) {
  const res = RESOURCES[rid], out = [];
  for (let h = Math.floor(res.from / 60); h * 60 < res.to; h++) {
    const a = atMin(0, h * 60), b = a + 60 * MIN;
    const downU = sum(DOWN.filter(d => d.r === rid && d.from < (h + 1) * 60 && d.to > h * 60), d => d.units * (Math.min(d.to, (h + 1) * 60) - Math.max(d.from, h * 60)) / 60);
    const avail = (rosterUnits(res, h * 60) - downU) * 60 * res.valid / 100;
    const load = sum(resLoad(rid, a, b), x => x.min);
    out.push({ h, a, avail, load });
  }
  return out;
}

/* ---------- what if: an added event, checked against every resource it touches ---------- */
/* the earliest of the given times today at which an added event fits */
const earliestFit = (item, q, times) => times.find(m => atMin(0, m) > now() && ['fits', 'floor'].includes(whatIf(item, q, m).verdict));
/* every resource's calendar as the board now holds it: what is down, and every batch not yet done */
function boardCals() {
  const cals = {};
  Object.keys(RESOURCES).forEach(k => { const c = busyOf(k, 0); S.wos.forEach(w => w.batches.forEach(b => { const r = R(w.rid), p = primaryOf(r); if (p === k && b.state !== 'done') c.list.push({ u: b.unit || 0, a: b.start, b: b.start + r.res[p] * MIN }); })); cals[k] = c; });
  return cals;
}
/* the extra minutes a plan asks of each resource, checked against what each has left */
function verdictOf(p) {
  const add = {};
  p.wos.forEach(w => { const r = R(w.rid); Object.entries(r.res || {}).forEach(([k, m]) => add[k] = (add[k] || 0) + m * w.batches.length); });
  const rows = Object.entries(add).map(([k, m]) => capacity(k, m)).sort((a, b) => a.head / Math.max(1, a.available) - b.head / Math.max(1, b.available));
  const late = p.wos.filter(w => w.start < now()).sort((a, b) => a.start - b.start), worst = rows[0];
  return { rows, worst, late, verdict: late.length ? 'late' : !worst || worst.head >= 0 ? 'fits' : worst.reserve - worst.extra >= 0 ? 'floor' : 'no' };
}
function whatIf(item, q, atM) {
  const cals = boardCals();
  const lift = liftFit(item, q, atM);
  const p = plan([{ day: 0, item, q, at: atM, basis: 'COMMITTED', ...(lift && !lift.bad ? { shipAt: lift.depart - 10 * MIN } : {}) }], { net: false, cals });
  const v = verdictOf(p);
  return { p, ...v, verdict: v.verdict === 'late' ? 'late' : lift && lift.bad ? 'lift' : v.verdict, lift };
}

/* ---------- ordering: the resolution sequence ----------
   1 demand by origin and commitment · 2 explode level by level · 3 net against stock still safe when needed and
   against what is already on order · 4 add safety stock · 5 batch rounding (done in the plan) · 6 back through the
   supplier's usable yield · 7 the supplier with the lowest usable cost that lands in time · 8 whole cases, and
   the latest decision time. A person approves.                                                                */
/* the materials still to be used: by planned batches, and by made-to-order items still to be served */
function materialCalls() {
  const out = {}, add = (m, q, due, fc, src) => (out[m] = out[m] || []).push({ q, due, fc, src });
  S.wos.forEach(w => w.batches.filter(b => b.state === 'planned' || b.state === 'released').forEach(b => {
    const r = R(w.rid), fc = w.day === 1 || w.pegs.some(d => d.basis === 'FORECAST');
    (r.lines || []).filter(l => l.m).forEach(l => add(l.m, l.q * b.q / r.out, b.start, fc, w.id));
  }));
  S.demand.filter(d => !d.made && R(d.item).mto && atMin(d.day, d.at) > now()).forEach(d => {
    const r = R(d.item); (r.lines || []).filter(l => l.m).forEach(l => add(l.m, d.q * l.q / r.out, atMin(d.day, d.at) - 30 * MIN, d.basis === 'FORECAST', d.id));
  });
  return out;
}
function requirements() {
  return memo('req', () => {
    const calls = materialCalls(), midnight = atMin(1, 0);
    /* the range: tomorrow's demand planned at its low and its high, against its point */
    const tom = S.demand.filter(d => d.day === 1);
    const P = ['q', 'lo', 'hi'].map(pick => plan(tom, { pick, day: 1 }).mats);
    const out = [];
    Object.entries(calls).forEach(([m, cs]) => {
      const M = MATERIALS[m];
      if (M.recovered) return;                                        // the building supplies it, not an order
      cs.sort((a, b) => a.due - b.due);
      const todayCalls = cs.filter(c => c.due < midnight), later = cs.filter(c => c.due >= midnight);
      const today = sum(todayCalls, c => c.q), tomorrow = sum(later, c => c.q), gross = today + tomorrow;
      const due = cs[0].due, dueLater = later.length ? later[0].due : due;
      const have = onHand(m, due), coming = onOrder(m, Infinity), comingToday = onOrder(m, midnight);
      const short = today > 0 ? Math.max(0, today - onHand(m, todayCalls.length ? todayCalls[0].due : due) - comingToday) : 0;
      const safety = M.safety, netQ = Math.max(0, gross + safety - have - coming);
      const dq = P[0][m] ? P[0][m].q : 0, lo = Math.max(0, netQ + (P[1][m] ? P[1][m].q : 0) - dq), hi = Math.max(0, netQ + (P[2][m] ? P[2][m].q : 0) - dq);
      const needBy = short > 1e-6 || !later.length ? due : dueLater;
      out.push({ m, M, today, tomorrow, gross, have, coming, safety, net: netQ, lo: Math.min(lo, netQ), hi: Math.max(hi, netQ), due, needBy, short, forecast: cs.some(c => c.fc), calls: cs });
    });
    return out.sort((a, b) => a.needBy - b.needBy);
  });
}
/* scheduled receipts: approved or placed, not yet received, landing by a time */
function onOrder(m, by) {
  return sum(S.pos.filter(p => p.state === 'placed' || p.state === 'approved'), p => p.deliverAt <= by ? sum(p.lines.filter(l => l.m === m && !l.lot && !l.rejected), l => l.qty * PRODUCT[l.prod].yld) : 0);
}
/* when a supplier's next delivery lands, and the cutoff that buys it */
function nextDelivery(sup, needBy) {
  const s = SUPPLIERS[sup], t = now();
  for (let day = 0; day <= 7; day++) {
    const dAt = atMin(day, s.deliver), cut = atMin(day - s.lead, s.cutoff);
    const wd = new Date(dAt).getDay();
    if (!s.days.includes(wd) || cut <= t) continue;
    return { at: dAt, cutoff: cut, inTime: dAt + RECEIVE_BUFFER * MIN <= needBy };
  }
  return null;
}
function chooseProduct(m, needBy) {
  const opts = (pinned(m) ? [PRODUCT[STD[m]]] : productsOf(m)).map(p => ({ p, eff: effCost(p), del: nextDelivery(p.sup, needBy) })).filter(x => x.del);
  const inTime = opts.filter(x => x.del.inTime).sort((a, b) => a.eff - b.eff);
  return { pick: inTime[0] || opts.sort((a, b) => a.del.at - b.del.at)[0], opts };
}
function proposals() {
  return memo('props', () => {
    const lines = requirements().filter(x => x.net > 1e-6).map(x => {
      const ch = chooseProduct(x.m, x.needBy);
      if (!ch.pick) return null;
      const p = ch.pick.p, purchase = x.net / p.yld, cases = Math.ceil(purchase / p.pack - 1e-9);
      return { ...x, p, purchase, cases, qty: cases * p.pack, cost: cases * p.pack * p.price, del: ch.pick.del, opts: ch.opts,
        loCases: Math.ceil(x.lo / p.yld / p.pack - 1e-9), hiCases: Math.ceil(x.hi / p.yld / p.pack - 1e-9) };
    }).filter(Boolean);
    const by = {};
    lines.forEach(l => { const k = l.p.sup + '@' + l.del.at; (by[k] = by[k] || { sup: l.p.sup, del: l.del, lines: [] }).lines.push(l); });
    return Object.values(by).map(g => ({ ...g, key: g.sup + '-' + minOf(g.del.at) + '-' + dayOf(g.del.at), cost: sum(g.lines, l => l.cost), forecast: g.lines.some(l => l.forecast) }))
      .sort((a, b) => a.del.cutoff - b.del.cutoff);
  });
}

/* ---------- in-room dining: the promise from six availabilities ----------
   the item, the station, a cook, a clean tray, a runner, and the lift. promise = max(cook + assembly, runner) + travel */
const travelTo = floor => Math.round(2 + floor * 2 / 7);
function irdPromise(item, floor) {
  const r = R(item), t = now();
  const station = Math.max(0, Math.round((S.ird.stationAt - t) / MIN));
  const ready = station + (r.cook || 0) + (r.assemble || 0);
  const runner = Math.min(...S.ird.runners.map(x => Math.max(0, Math.round((x.at - t) / MIN))));
  const trays = S.ird.trays.filter(x => x.state === 'clean').length;
  const portions = Math.floor(Math.min(...(r.lines || []).map(l => {
    const have = l.m ? onHand(l.m) : onHand(l.r);
    return have / (l.q / r.out);
  })));
  const travel = travelTo(floor), wait = Math.max(ready, runner), total = wait + travel;
  return { item, floor, station, ready, runner, trays, portions, travel, total, bound: runner > ready ? 'runner' : 'kitchen' };
}
const TRAY_LIMIT = 90;                                             // minutes a tray may stay out before it is collected

/* ---------- the proactive register ----------
   Raised only where something has a consequence and a person can still act. Ordered by consequence:
   safety, then the guest's promise, then money, then waste, then the recipe record. Each says what, by when,
   from what evidence, and what to do. Accepting or setting one aside is written down as a decision.          */
const CONSEQUENCE = { safety: ['Safety', 'coral', 0], promise: ['Guest promise', 'amber', 1], money: ['Money', 'signal', 2], waste: ['Waste', 'sage', 3], record: ['Record', '', 4] };
function register() {
  return memo('register', () => {
    const t = now(), out = [];
    const add = (o) => { if (!(S.decisions[o.id] && S.decisions[o.id].day === S.day0)) out.push(o); };
    /* safety: a lot at or past its safety window */
    S.lots.filter(l => l.state === 'available' && l.q > 1e-6 && l.safeBy - t < 90 * MIN).forEach(l => add({
      id: 'safe:' + l.id, cls: 'safety', by: l.safeBy, who: ['cook', 'sous', 'exec'],
      title: l.safeBy <= t ? `Discard ${lc(lotName(l))} now` : `Use or discard ${lc(lotName(l))} by ${fmtTime(l.safeBy)}`,
      why: `${fmtQty(l.q, lotUnit(l), l.m || l.r)} from ${when(l.at)}. ${l.r && R(l.r).hot ? 'Hot held: four hours at most.' : 'Its safety window ends then.'}`,
      tag: 'OBSERVED', act: ['lotOpen', 'Open the lot', l.id] }));
    /* safety: a cooling log that is due or missing */
    S.wos.forEach(w => w.batches.filter(b => b.state === 'done' && R(w.rid).cool && !b.temp).forEach(b => {
      const due = b.doneAt + 120 * MIN;
      add({ id: 'cool:' + w.id + ':' + b.n, cls: 'safety', by: due, who: ['cook', 'sous', 'exec'],
        title: `${due < t ? 'Cooling temperature not recorded' : 'Log the cooling temperature'}: ${lc(R(w.rid).n)}, batch ${b.n}`,
        why: `Out of the oven at ${fmtTime(b.doneAt)}. It must read 5 °C or colder within two hours.`, tag: 'NOT RECORDED', act: ['tempOpen', 'Log it', w.id + ':' + b.n] });
    }));
    /* safety: a received cold lot with no temperature */
    S.lots.filter(l => l.state === 'available' && l.m && MATERIALS[l.m].limit != null && !l.temp && l.src && l.src.startsWith('PO')).forEach(l => add({
      id: 'rtemp:' + l.id, cls: 'safety', by: l.at + 24 * 60 * MIN, who: ['cook', 'sous', 'exec', 'purchasing'],
      title: `Receiving temperature not recorded: ${lc(MATERIALS[l.m].n)}`,
      why: `Lot ${l.id}, received ${when(l.at)}. The cold chain cannot be shown without it.`, tag: 'NOT RECORDED', act: ['lotOpen', 'Open the lot', l.id] }));
    /* the guest's promise: a batch late to start, or about to be. Batches of one work order due together are one item. */
    S.wos.forEach(w => {
      const due = w.batches.filter(b => (b.state === 'planned' || b.state === 'released') && b.start - t <= 45 * MIN);
      if (!due.length) return;
      const b0 = due[0], lateNow = b0.start < t, ns = due.map(b => b.n);
      const which = w.batches.length > 1 ? `, ${ns.length > 1 ? 'batches ' + ns.slice(0, -1).join(', ') + ' and ' + ns[ns.length - 1] : 'batch ' + ns[0]}` : '';
      add({ id: 'start:' + w.id + ':' + ns.join('.'), cls: 'promise', by: b0.start, who: ['cook', 'sous', 'exec'],
        title: `${lateNow ? 'Late to start' : 'Start'}: ${lc(R(w.rid).n)}${which}${lateNow ? '' : ' by ' + fmtTime(b0.start)}`,
        why: `${fmtQty(sum(due, b => b.q), R(w.rid).u, w.rid)} ${pegLine(w)}. Needed on the line by ${when(w.due)}.`, tag: 'CALCULATED', act: ['woOpen', 'Open the work order', w.id] });
    });
    /* the guest's promise: shortages for today */
    requirements().filter(x => x.short > 1e-6).forEach(x => add({
      id: 'short:' + x.m, cls: 'promise', by: x.due, who: ['sous', 'exec', 'purchasing'],
      title: `Short of ${lc(x.M.n)} for today`,
      why: `${fmtQ(x.today, x.M.u)} needed, ${fmtQ(x.have, x.M.u)} on hand and safe. No delivery lands in time.`, tag: 'CALCULATED', act: ['reqOpen', 'See the requirement', x.m] }));
    /* the guest's promise: a transfer nobody has confirmed */
    S.transfers.filter(x => !x.received && t - x.at > 60 * MIN).forEach(x => add({
      id: 'tr:' + x.id, cls: 'promise', by: x.at + 60 * MIN, who: ['sous', 'exec'],
      title: `${OUTLETS[x.to].n} has not confirmed the ${fmtTime(x.at)} transfer`,
      why: `${x.lines.map(([i, q]) => `${q} × ${lc(R(i).n)}`).join(', ')}. Nobody at the counter has recorded it as received.`, tag: 'OBSERVED', act: ['trOpen', 'Open the transfer', x.id] }));
    /* the guest's promise: the binding resource has no room above its floor */
    const bc = binding();
    if (bc && bc.head < 0) add({ id: 'cap:' + bc.rid, cls: 'promise', by: t + 60 * MIN, who: ['sous', 'exec'],
      title: `${bc.n} are over their reserve floor`, why: `${Math.round(bc.committed)} of ${Math.round(bc.available)} minutes left today are committed. The floor keeps ${Math.round(bc.floor)}.`, tag: 'CALCULATED', act: ['capOpen', 'See capacity', bc.rid] });
    /* the guest's promise: an hour in the next four where a resource is asked for a fifth more than it holds, or worse */
    Object.keys(RESOURCES).forEach(k => {
      const res = RESOURCES[k], h = hourly(k).find(x => x.a + 3600000 > t && x.a < t + 4 * 3600000 && x.load > x.avail * 1.2);
      if (!h) return;
      const who = [...new Set(resLoad(k, h.a, h.a + 3600000).map(x => lc(R(x.w.rid).n)))];
      add({ id: 'over:' + k + ':' + h.h, cls: 'promise', by: h.a, who: ['sous', 'exec'],
        title: `${res.n}: more asked than it holds at ${fmtTime(h.a)}`,
        why: `${Math.round(h.load)} minutes asked of ${Math.round(h.avail)} in that hour, by ${who.join(', ')}. ${res.relief || 'Move a batch to a quieter hour.'}`,
        tag: 'CALCULATED', act: ['capOpen', 'See capacity', k] });
    });
    /* money: purchases to decide before a supplier's cutoff. Within two hours each is its own item; the rest of the day is one. */
    const pr = proposals().filter(g => g.del.cutoff - t <= 8 * 3600000), soon = pr.filter(g => g.del.cutoff - t <= 2 * 3600000), rest = pr.filter(g => !soon.includes(g));
    soon.forEach(g => add({ id: 'po:' + g.key, cls: 'money', by: g.del.cutoff, who: ['purchasing', 'exec'],
      title: `Order from ${supShort(g.sup)} by ${fmtTime(g.del.cutoff)}`,
      why: `${g.lines.map(l => lc(l.M.n)).join(', ')}. Delivers ${when(g.del.at)}. ${money(g.cost)}.${g.forecast ? ' Part of it rests on a forecast.' : ''}`,
      tag: g.forecast ? 'FORECAST' : 'CALCULATED', act: ['poOpen', 'Review the order', g.key] }));
    if (rest.length) {
      const wide = rest.flatMap(g => g.lines).filter(l => l.hiCases > l.loCases).sort((a, b) => (b.hiCases - b.loCases) * b.p.pack * b.p.price - (a.hiCases - a.loCases) * a.p.pack * a.p.price)[0];
      add({ id: 'pos:' + rest.map(g => g.key).join(','), cls: 'money', by: rest[0].del.cutoff, who: ['purchasing', 'exec'],
        title: `${cap(numWord(rest.length))} ${rest.length === 1 ? 'order closes' : 'orders close'} today, the first at ${fmtTime(rest[0].del.cutoff)}`,
        why: `${rest.map(g => `${supShort(g.sup)} ${fmtTime(g.del.cutoff)}`).join(', ')}. ${money(sum(rest, g => g.cost))} in all.${wide ? ` The widest range is ${lc(wide.M.n)}: ${wide.loCases} to ${plural(wide.hiCases, 'case')} on tomorrow’s forecast.` : ''}`,
        tag: rest.some(g => g.forecast) ? 'FORECAST' : 'CALCULATED', act: ['stockOrders', 'Review the orders', ''] });
    }
    /* the guest's promise: a delivery that has not come */
    S.pos.filter(p => p.state === 'placed' && p.deliverAt + 30 * MIN < t && p.lines.some(l => !l.lot && !l.rejected)).forEach(p => add({
      id: 'late:' + p.id, cls: 'promise', by: p.deliverAt, who: ['purchasing', 'sous', 'exec'],
      title: `The ${supShort(p.sup)} delivery has not arrived`, why: `${p.id} was due ${when(p.deliverAt)}: ${p.lines.map(l => lc(MATERIALS[l.m].n)).join(', ')}.`, tag: 'OBSERVED', act: ['poSent', 'Open it', p.id] }));
    /* money: approved but not sent */
    S.pos.filter(p => p.state === 'approved').forEach(p => add({ id: 'send:' + p.id, cls: 'money', by: p.cutoff, who: ['purchasing', 'exec'],
      title: `Send ${p.id} to the ${supShort(p.sup)} supplier`, why: `Approved ${when(p.approvedAt)}. Cutoff ${when(p.cutoff)}.`, tag: 'COMMITTED', act: ['poSent', 'Open it', p.id] }));
    /* waste: past best quality but still safe: use it first */
    S.lots.filter(l => l.state === 'available' && l.q > 1e-6 && l.qualBy <= t + 3 * 3600000 && l.safeBy > t + 90 * MIN).forEach(l => add({
      id: 'qual:' + l.id, cls: 'waste', by: l.qualBy, who: ['cook', 'sous', 'exec'],
      title: `Use ${lc(lotName(l))} first`, why: `${fmtQty(l.q, lotUnit(l), l.m || l.r)}. Best quality ends ${when(l.qualBy)}; safe until ${when(l.safeBy)}.`, tag: 'OBSERVED', act: ['lotOpen', 'Open the lot', l.id] }));
    /* waste: trays out too long */
    const late = S.ird ? S.ird.trays.filter(x => x.state === 'out' && t - x.out > TRAY_LIMIT * MIN) : [];
    if (late.length) add({ id: 'trays:' + late.map(x => x.id).join(','), cls: 'waste', by: t, who: ['sous', 'exec', 'cook'],
      title: `Collect ${plural(late.length, 'tray')}`, why: `Out more than ${TRAY_LIMIT} minutes, on floors ${[...new Set(late.map(x => x.floor))].sort((a, b) => a - b).join(', ')}. ${S.ird.trays.filter(x => x.state === 'clean').length} of ${S.ird.trays.length} are clean.`, tag: 'OBSERVED', act: ['irdOpen', 'See the trays', ''] });
    /* waste: a batch that yielded short */
    S.wos.forEach(w => w.batches.filter(b => b.state === 'done' && b.yieldQ != null && b.yieldQ < b.q * 0.95).forEach(b => add({
      id: 'yield:' + w.id + ':' + b.n, cls: 'waste', by: b.doneAt, who: ['sous', 'exec', 'director'],
      title: `${R(w.rid).n} yielded short`, why: `Batch ${b.n}: ${fmtQ(b.yieldQ, R(w.rid).u)} of ${fmtQ(b.q, R(w.rid).u)} planned. The recipe’s yield may need a new test.`, tag: 'OBSERVED', act: ['woOpen', 'Open the work order', w.id] })));
    /* the vertical flow and tomorrow's pars, where the site has them */
    if (FLOW) flowRegister(add, t);
    parRegister(add, t);
    claimRegister(add, t);
    hallRegister(add, t);
    /* the record: a recipe version waiting for approval */
    Object.entries(VERSIONS).forEach(([id, vs]) => vs.filter(v => S.recipeState[id + ':' + v[0]] === 'draft' || (!S.recipeState[id + ':' + v[0]] && v[2] === 'draft')).forEach(v => add({
      id: 'ver:' + id + ':' + v[0], cls: 'record', by: Infinity, who: ['director', 'exec'],
      title: `${R(id).n}, version ${v[0]}, waits for approval`, why: `${v[1]}. ${plural(servedFrom(id).length, 'served item')} would change.`, tag: 'EXPERIMENTAL', act: ['recipeOpen', 'Open the recipe', id] })));
    return out.sort((a, b) => CONSEQUENCE[a.cls][2] - CONSEQUENCE[b.cls][2] || a.by - b.by);
  });
}
const mine = item => item.who.includes(me().level);
/* what a work order is for: its earliest order, and how many more */
function pegLine(w) {
  const ps = (w.pegs || []).slice().sort((a, b) => atMin(a.day, a.at) - atMin(b.day, b.at));
  if (!ps.length) return `due ${when(w.due)}`;
  const p = ps[0], more = ps.length - 1;
  return `for ${OUTLETS[p.outlet].n}, ${when(atMin(p.day, p.at))}${more ? ` and ${plural(more, 'more order')}` : ''}`;
}
