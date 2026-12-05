/* ==========================================================================
   OUI CHEF: pars for tomorrow. What each counter should start with, from the last eight same weekdays (the
   recent ones weigh more), moved by tomorrow's driver (rooms occupied, desks booked), then raised by the house
   buffer and by the outlet's own, compounded: ten and then five is 1.10 × 1.05, not fifteen. The pars feed
   tomorrow's plan, and through it tomorrow's orders. A person sends a changed par to the plan.
   ========================================================================== */
const PAR = SITE.PAR;
const WEEKS = 8;
const wAvg = h => sum(h.map((x, i) => x * (i + 1)), x => x) / (h.length * (h.length + 1) / 2);
const mean = h => sum(h, x => x) / h.length;
const driverF = () => PAR.driver.now / PAR.driver.avg;
const bufAll = () => S.buffer.all;
const bufOf = o => S.buffer.local[o] ?? 0;
const PAR_RISK = { stockout: ['Stockout risk', 'coral'], high: ['High demand', 'amber'], low: ['Low demand', 'signal'], normal: ['Normal', ''] };
function parOf([outlet, item, at, hist, soldOut]) {
  const m = mean(hist), w = wAvg(hist), f = driverF(), fc = Math.round(w * f), U = bufAll(), L = bufOf(outlet);
  const par = Math.ceil(fc * (1 + U / 100) * (1 + L / 100) - 1e-9);
  const risk = soldOut >= 2 ? 'stockout' : fc >= m * 1.1 ? 'high' : fc <= m * 0.92 ? 'low' : 'normal';
  const d = S.demand.find(x => x.day === 1 && x.par && x.outlet === outlet && x.item === item);
  return { key: outlet + ':' + item, outlet, item, at, hist, soldOut, m, w, f, fc, U, L, par, risk, planned: d ? d.q : null, d };
}
const pars = () => memo('pars', () => PAR.lines.map(parOf));
const parsChanged = () => pars().filter(p => p.planned != null && p.planned !== p.par);
/* a par as a line of tomorrow's demand */
const parLine = p => ({ day: 1, outlet: p.outlet, item: p.item, q: p.par, lo: Math.min(p.fc, p.par), hi: p.par, at: p.at, basis: 'FORECAST', par: true,
  origin: `Par: ${p.fc} forecast from the last ${WEEKS} ${fmtWeekday(atMin(1, 0))}s and ${lc(PAR.driver.n)}, with the house buffer of ${p.U}${p.L ? ` and the outlet’s ${p.L}` : ''}.` });
function fmtWeekday(ms) { return new Date(ms).toLocaleDateString('en-US', { weekday: 'long' }); }

/* send the pars to tomorrow's plan: the par lines take the new numbers, tomorrow's work that has not started is
   planned again on what today leaves free, and the orders follow on their own. Work already started is kept. */
function replanTomorrow(by) {
  const ch = parsChanged();
  ch.forEach(p => { Object.assign(p.d, { q: p.par, lo: Math.min(p.fc, p.par), hi: p.par, origin: parLine(p).origin });
    emit('par.set', { actor: actorOf(by), place: OUTLETS[p.outlet].place, payload: { item: p.item, from: p.planned, to: p.par, forecast: p.fc, buffer_all: p.U, buffer_local: p.L } }); });
  S.rev = (S.rev || 0) + 1;                                          // tomorrow's runs are fitted again on the new numbers
  const drop = S.wos.filter(w => w.day === 1 && w.batches.every(b => b.state === 'planned'));
  S.wos = S.wos.filter(w => !drop.includes(w));
  drop.forEach(w => emit('workorder.cancelled', { actor: actorOf(by), place: KITCHENS[w.kitchen].place, thing: w.id, payload: { recipe: w.rid, reason: 'replanned from pars' } }));
  /* what is already booked on each resource, what today's open work will still draw, and what kept work will make */
  const cals = {};
  Object.keys(RESOURCES).forEach(k => { const c = busyOf(k, 0); S.wos.forEach(w => w.batches.forEach(b => { const r = R(w.rid), p = primaryOf(r); if (p === k && b.state !== 'done') c.list.push({ u: b.unit || 0, a: b.start, b: b.start + r.res[p] * MIN }); })); cals[k] = c; });
  const used = {};
  S.wos.forEach(w => { const r = R(w.rid);
    w.batches.filter(b => b.state === 'planned' || b.state === 'released').forEach(b => (r.lines || []).filter(l => l.r).forEach(l => used[l.r] = (used[l.r] || 0) + l.q * b.q / r.out));
    if (w.day === 1 && r.kind === 'prep') used[w.rid] = (used[w.rid] || 0) - w.q; });
  const keptItems = {};
  S.wos.filter(w => w.day === 1 && R(w.rid).kind === 'item').forEach(w => w.pegs.forEach(p => keptItems[p.id] = (keptItems[p.id] || 0) + w.q));
  const lines = S.demand.filter(d => d.day === 1).map(d => ({ ...d, q: Math.max(0, d.q - (keptItems[d.id] || 0)) })).filter(d => d.q > 0);
  const p1 = plan(lines, { day: 0, cals, used });
  p1.wos.sort((a, b) => a.start - b.start).forEach(w => {
    w.id = nextId('wo', 'WO-'); w.day = 1; w.state = 'planned'; w.kitchen = R(w.rid).kitchen;
    w.pegs = w.pegs.map(p => S.demand.find(d => d.id === p.id) || p);
    S.wos.push(w);
    emit('workorder.planned', { place: KITCHENS[w.kitchen].place, thing: w.id, payload: { recipe: w.rid, version: R(w.rid).v, qty: r2(w.q), unit: R(w.rid).u, batches: w.batches.length, due: isoAt(w.due) } });
  });
  return { changed: ch.length, dropped: drop.length, added: p1.wos.length };
}

/* the register's part: pars that no longer match tomorrow's plan */
function parRegister(add, t) {
  const ch = parsChanged();
  if (!ch.length) return;
  add({ id: 'pars:' + ch.map(p => p.key + '=' + p.par).join(','), cls: 'waste', by: atMin(0, 14 * 60), who: ['sous', 'exec'],
    title: `Send ${plural(ch.length, 'changed par')} to tomorrow’s plan`,
    why: `${ch.slice(0, 3).map(p => `${lc(R(p.item).n)} at ${OUTLETS[p.outlet].n}, ${p.planned} to ${p.par}`).join('; ')}${ch.length > 3 ? ` and ${plural(ch.length - 3, 'more')}` : ''}. The board and the orders still carry the old numbers.`,
    tag: 'FORECAST', act: ['parsGo', 'See the pars', ''] });
}
