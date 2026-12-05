/* ==========================================================================
   OUI CHEF: the food hall. Concepts sharing one floor, the channels guests order by, and the dayparts each
   concept opens for. Order ahead is counted as it arrives and read against how fast it usually arrives: running
   ahead raises the plan while the hubs can still make it, and caps the channel when they cannot, so every pickup
   promised is kept. The kitchen time each concept takes is read from the work pegged to its orders. A station
   opens when a person signs its setup; a composed dish is checked against its build; the cookbook shelf changes
   its theme each month. Only where a site has a hall.
   ========================================================================== */
const HALL = SITE.hall || null;
const CHANNELS = { walkin: ['Walk-in', ''], ahead: ['Order ahead', 'signal'], cater: ['Catering', ''], book: ['Reservations', ''] };
const chOf = d => d.ch || (d.outlet === 'conf' ? 'cater' : d.outlet === 'exec' ? 'book' : 'walkin');
const chWord = d => HALL && d.outlet === HALL.outlet ? (d.ch === 'ahead' ? ', ordered ahead' : d.ch === 'cater' ? ', catering' : '') : '';
const conceptOf = item => HALL ? Object.keys(HALL.concepts).find(k => HALL.concepts[k].items.includes(item)) || null : null;
const daypart = id => HALL.dayparts.find(p => p.id === id);
const daypartAt = m => HALL ? HALL.dayparts.find(p => m >= p.from && m < p.to) || null : null;
const hallDemand = (day = 0) => HALL ? S.demand.filter(d => d.day === day && d.outlet === HALL.outlet) : [];

/* ---------- order ahead ---------- */
/* of every 100 lunch orders, how many are usually in by a minute of the day; and read backward, the minute by
   which a share is usually in */
function aheadShare(m) {
  const c = HALL.ahead.curve;
  if (m <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) if (m <= c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i]; return x + (y - x) * (m - a) / (b - a); }
  return 100;
}
function aheadAt(share) {
  const c = HALL.ahead.curve;
  for (let i = 1; i < c.length; i++) if (share <= c[i][1]) { const [a, x] = c[i - 1], [b, y] = c[i]; return a + (b - a) * (share - x) / (y - x); }
  return c[c.length - 1][0];
}
const aheadSlots = () => { const sl = HALL.ahead.slots, out = []; for (let m = sl.from; m <= sl.to; m += sl.step) out.push(m); return out; };
/* the day's orders, each arriving when the curve says that share of the day's total is in. Pickup slots are taken
   first come, first served: the slot asked for, or the next one with a cubby free. */
function seedAhead(finals, day0) {
  const rng = mulberry32(5150), sl = HALL.ahead.slots, slots = aheadSlots(), tot = sum(sl.weights, x => x), out = [];
  const ask = () => { let x = rng() * tot; for (let i = 0; i < slots.length; i++) { x -= sl.weights[i] || 0; if (x <= 0) return i; } return slots.length - 1; };
  Object.entries(finals).forEach(([item, n]) => { for (let k = 1; k <= n; k++) out.push({ item, at: day0 + aheadAt((k - 0.5) / n * 100) * MIN + Math.round(rng() * 40) * 1000 }); });
  out.sort((a, b) => a.at - b.at);
  const taken = slots.map(() => 0);
  out.forEach((o, i) => { let s = ask(); while (s < slots.length - 1 && taken[s] >= sl.cubbies) s++; taken[s]++; o.slot = slots[s]; o.id = 'OA-' + (3100 + i); });
  return out;
}
const aheadLines = () => HALL ? S.demand.filter(d => d.day === 0 && d.outlet === HALL.outlet && d.ch === 'ahead') : [];
/* the orders in so far for a line: placed by now, and none past its cap */
function aheadIn(d) {
  const xs = (S.ahead || []).filter(o => o.item === d.item && o.at <= now());
  return d.cap != null ? xs.slice(0, d.cap) : xs;
}
const PACE = { ahead: ['Running ahead', 'amber'], on: ['On pace', 'sage'], behind: ['Running behind', 'signal'], early: ['Too early to read', ''], capped: ['Capped', 'signal'], closed: ['All in', 'sage'] };
/* how the orders are running: in so far, what a usual day has by now, and where that points */
function paceOf(d) {
  const t = now(), share = dayOf(t) > 0 ? 100 : aheadShare(minOf(t)), got = aheadIn(d).length, usual = Math.round(d.q * share / 100);
  const proj = share >= 100 ? got : share >= 15 && got >= 3 ? Math.ceil(got / (share / 100) - 1e-9) : null;
  const state = d.cap != null ? 'capped' : share >= 100 ? 'closed' : proj == null ? 'early' : proj > d.q * 1.15 && proj - d.q >= 3 ? 'ahead' : proj < d.q * 0.85 ? 'behind' : 'on';
  return { d, share: Math.floor(share), got, usual, proj, state, raise: state === 'ahead' ? proj - d.q : 0 };
}
/* what raising a line asks of the hubs: the extra, planned on the board as it stands, without netting stock (what
   is on hand is already promised), and the latest moment its first batch can start */
function raiseCheck(d, extra) {
  return memo('raise:' + d.id + ':' + extra, () => {
    const p = plan([{ ...d, q: extra }], { net: false, cals: boardCals() });
    return { p, ...verdictOf(p), by: p.wos.length ? Math.min(...p.wos.map(w => w.start)) : null };
  });
}
/* raise an order-ahead line to where it points, and plan the extra now */
function raiseAhead(d, by) {
  const pc = paceOf(d), from = d.q, extra = pc.raise;
  d.q = pc.proj; d.hi = Math.max(d.hi, d.q); d.raised = { from, at: now(), by };
  S.rev = (S.rev || 0) + 1;                                          // the lift plan is fitted again with it
  const p = plan([{ ...d, q: extra }], { net: false, cals: boardCals(), day: 0 });
  p.wos.sort((a, b) => a.start - b.start).forEach(w => {
    w.id = nextId('wo', 'WO-'); w.day = 0; w.state = 'planned'; w.kitchen = R(w.rid).kitchen; w.added = true;
    w.pegs = w.pegs.map(x => S.demand.find(y => y.id === x.id) || x);
    S.wos.push(w);
    emit('workorder.planned', { place: KITCHENS[w.kitchen].place, thing: w.id, payload: { recipe: w.rid, version: R(w.rid).v, qty: r2(w.q), unit: R(w.rid).u, batches: w.batches.length, due: isoAt(w.due) } });
  });
  emit('demand.revised', { actor: actorOf(by), place: OUTLETS[d.outlet].place, payload: { item: d.item, channel: 'ahead', from, to: d.q, orders: pc.got, usual_share: pc.share, workorders: p.wos.map(w => w.id) } });
  return { from, to: d.q, wos: p.wos };
}
/* cap a line: the app takes no order past it. Never below the orders already in: those are promises. */
function capAhead(d, by) {
  const cap = Math.max(d.q, aheadIn(d).length);
  d.cap = cap;
  emit('availability.changed', { actor: actorOf(by), place: OUTLETS[d.outlet].place, thing: d.item, payload: { channel: 'ahead', cap, planned: d.q } });
  return cap;
}
/* the pickup shelf: orders in for each slot, against its cubbies */
function slotLoad() {
  const xs = aheadLines().flatMap(d => aheadIn(d));
  return aheadSlots().map(m => ({ m, n: xs.filter(o => o.slot === m).length, cubbies: HALL.ahead.slots.cubbies }));
}

/* ---------- the kitchen time each concept takes ---------- */
/* how much of a recipe goes into one unit of another: through its lines, and its add-ons at their rate */
function useOf(item, rid, depth = 0) {
  if (item === rid) return 1;
  const r = R(item);
  if (!r || depth > 6) return 0;
  return sum(r.lines || [], l => l.r ? l.q / r.out * useOf(l.r, rid, depth + 1) : 0) + sum(r.adds || [], a => a.q * a.rate / 100 * useOf(a.r, rid, depth + 1));
}
/* minutes on each resource today, split across the orders each work order is pegged to, by how much of it each
   order takes; and for what is built to order, the minutes at the counter */
function conceptLoad() {
  return memo('cload', () => {
    const blank = () => ({ mins: {}, counter: 0, portions: 0, ch: {} }), out = {}, rest = blank(), tot = {};
    Object.keys(HALL.concepts).forEach(k => out[k] = blank());
    const box = d => { const k = d.outlet === HALL.outlet ? conceptOf(d.item) : null; return k ? out[k] : rest; };
    S.demand.filter(d => d.day === 0).forEach(d => { const o = box(d), r = R(d.item); o.portions += d.q; o.ch[chOf(d)] = (o.ch[chOf(d)] || 0) + d.q; if (r.mto) o.counter += d.q * ((r.cook || 0) + (r.assemble || 0)); });
    S.wos.forEach(w => {
      const r = R(w.rid), n = w.batches.filter(b => dayOf(b.start) === 0 && b.state !== 'failed').length;
      if (!n) return;
      const pegs = (w.pegs || []).map(p => S.demand.find(d => d.id === p.id) || p), wt = pegs.map(d => d.q * useOf(d.item, w.rid)), all = sum(wt, x => x);
      Object.entries(r.res || {}).forEach(([k, m]) => {
        const mins = m * n; tot[k] = (tot[k] || 0) + mins;
        if (!all) { rest.mins[k] = (rest.mins[k] || 0) + mins; return; }
        pegs.forEach((d, i) => { const o = box(d); o.mins[k] = (o.mins[k] || 0) + mins * wt[i] / all; });
      });
    });
    return { out, rest, tot };
  });
}
const equipMin = o => sum(Object.entries(o.mins).filter(([k]) => k !== 'cooks'), ([, v]) => v);

/* ---------- stations: a setup sheet, signed before it opens ---------- */
function stations() {
  if (!HALL) return [];
  return [...Object.entries(HALL.concepts).map(([key, c]) => ({ key, n: c.n, line: c.line, setup: c.setup, kind: 'concept', c,
    by: Math.min(...c.open.map(id => daypart(id).from)) - 15, until: Math.max(...c.open.map(id => daypart(id).to)), opens: daypart(c.open[0]) })),
    { key: 'shelf', n: HALL.shelf.n, line: HALL.shelf.line, setup: HALL.shelf.setup, kind: 'shelf', by: HALL.shelf.by, until: HALL.dayparts[HALL.dayparts.length - 1].to }];
}
const stationOf = key => stations().find(s => s.key === key);
const isSet = key => { const x = (S.stations || {})[key]; return !!x && x.day === S.day0; };
function signStation(key, by, at) {
  const st = stationOf(key);
  S.stations[key] = { day: S.day0, at, by };
  put('station.opened', { at, actor: actorOf(by), place: OUTLETS[HALL.outlet].place, payload: { station: key, placed: st.setup.place.length, checks: st.setup.kit.length } });
}
/* the cookbook shelf's theme: due on the first of each month */
const monthStart = ms => { const d = new Date(ms); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime(); };
const monthName = ms => new Date(ms).toLocaleDateString('en-US', { month: 'long' });
const themeDue = () => !!(HALL && S.theme && S.theme.at < monthStart(now()));
const nextTheme = () => (S.theme.i + 1) % HALL.shelf.themes.length;
function changeTheme(by, at) {
  const from = S.theme.i, to = nextTheme();
  S.theme = { i: to, at, by };
  put('theme.changed', { at, actor: actorOf(by), place: OUTLETS[HALL.outlet].place, payload: { station: 'shelf', from: HALL.shelf.themes[from], to: HALL.shelf.themes[to] } });
}

/* ---------- a build rule: the parts a composed dish must have ---------- */
const roleOf = m => (SITE.mrole || {})[m] || null;
/* the fruits sorted by weight: the two heaviest are its primaries, the rest its accents. An accent weighs at most
   half the lighter primary, or it is not an accent. */
function buildCheck(id) {
  const r = R(id), B = SITE.builds[r.build];
  const ls = (r.lines || []).filter(l => l.m).map(l => ({ m: l.m, kg: kgOf(l.m, l.q), role: roleOf(l.m) }));
  const fruit = ls.filter(x => x.role === 'fruit').sort((a, b) => b.kg - a.kg), p2 = fruit[1] ? fruit[1].kg : 0;
  const got = { primary: fruit.slice(0, 2), accent: fruit.slice(2), herb: ls.filter(x => x.role === 'herb'), floral: ls.filter(x => x.role === 'floral'), citrus: ls.filter(x => x.role === 'citrus') };
  const heavy = got.accent.filter(x => x.kg > p2 / 2 + 1e-9);
  const rows = B.need.map(([k, n, label]) => { const have = got[k], ok = have.length === n && !(k === 'accent' && heavy.length);
    return { k, n, label, have, ok, why: ok ? '' : k === 'accent' && heavy.length && have.length === n ? `${andList(heavy.map(x => labelName(x.m)))} weigh${heavy.length === 1 ? 's' : ''} too much for an accent` : `${have.length ? andList(have.map(x => labelName(x.m))) : 'none'}, where the build takes ${numWord(n)}` }; });
  const bad = rows.filter(x => !x.ok);
  return { ok: !bad.length, B, rows, opt: B.optional.map(([k, label]) => ({ k, label, have: got[k] })), why: bad.length ? bad.map(x => `${x.label}: ${x.why}`).join('. ') : 'Every part of the build is there' };
}

/* ---------- the register's part ---------- */
function hallRegister(add, t) {
  if (!HALL) return;
  /* order ahead running ahead: raise the plan while the hubs can make it, or cap the channel */
  aheadLines().forEach(d => {
    const pc = paceOf(d);
    if (pc.state !== 'ahead') return;
    const x = raiseCheck(d, pc.raise), n = lc(R(d.item).n) + 's', can2 = ['fits', 'floor'].includes(x.verdict) && x.by > t;
    add({ id: 'pace:' + d.id + ':' + pc.proj, cls: 'promise', by: can2 ? x.by : atMin(0, d.at), who: ['sous', 'exec'],
      title: can2 ? `Raise the order-ahead plan for ${n} by ${fmtTime(x.by)}` : `Cap order ahead for ${n} at ${Math.max(d.q, pc.got)}`,
      why: `${pc.got} ordered by ${fmtTime(t)}. A usual day has ${pc.share} of every 100 in by now, so this points to ${pc.proj}, against ${d.q} planned. ${can2 ? `The extra ${pc.raise} need ${andList(x.p.wos.map(w => lc(R(w.rid).n)))} started by then.` : 'It is too late to make more: a cap keeps every pickup promised.'}`,
      tag: 'FORECAST', act: ['paceOpen', 'See the pace', d.id] });
  });
  /* a station that opens soon and is not set */
  stations().forEach(st => {
    const at = atMin(0, st.by);
    if (isSet(st.key) || t < at - 45 * MIN || t >= atMin(0, st.until)) return;
    const what = `the ${lc(st.n)}${st.kind === 'shelf' ? '' : ' station'}`;
    add({ id: 'setup:' + st.key, cls: 'promise', by: at, who: ['cook', 'sous', 'exec'],
      title: t > at ? `Not set: ${what}, due ${fmtTime(at)}` : `Set ${what} by ${fmtTime(at)}`,
      why: `${st.opens ? `${st.opens.n} opens at ${fmtTime(atMin(0, st.opens.from))}. ` : ''}${plural(st.setup.place.length, 'thing')} to place and ${plural(st.setup.kit.length, 'check')}, signed when done.`,
      tag: 'NOT RECORDED', act: ['stationOpen', 'Open the setup', st.key] });
  });
  /* the cookbook shelf still shows last month's theme */
  if (themeDue()) add({ id: 'theme:' + monthStart(t), cls: 'record', by: Infinity, who: ['sous', 'exec', 'director'],
    title: `The cookbook shelf still shows ${monthName(S.theme.at)}’s theme`,
    why: `${HALL.shelf.themes[S.theme.i]}, set ${fmtDay(S.theme.at)}. A new month opens a new theme: next is ${lc(HALL.shelf.themes[nextTheme()])}, with its books and a recipe card from the kitchen.`,
    tag: 'OBSERVED', act: ['stationOpen', 'Open the shelf', 'shelf'] });
  /* a composed dish that no longer meets its build */
  Object.values(RECIPES).filter(r => r.build && SITE.builds && SITE.builds[r.build]).forEach(r => {
    const x = buildCheck(r.id);
    if (!x.ok) add({ id: 'build:' + r.id, cls: 'record', by: Infinity, who: ['director', 'exec'],
      title: `${r.n} no longer meets its build`, why: `${x.why}. Everything on the line is made from this recipe until it is fixed.`,
      tag: 'CALCULATED', act: ['recipeOpen', 'Open the recipe', r.id] });
  });
}
