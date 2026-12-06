/* ==========================================================================
   OUI CHEF: the vertical flow. In a tower, food reaches a floor only by lift. Finished food rides the clean
   lift up; wares, waste and empties ride the returns lift down; the two never share a car. Each phase of the day
   sets how many carts may ride a run up: bulk at dawn, targeted before lunch, one-cart micro-runs in the peak,
   nothing up at night. Lunch is built before demand: it lands by the build time, not by service.
   Runs are planned backward from the moment each order must be on its floor, on the one lift they all share,
   and the planner then schedules each kitchen's work backward from its run.
   ========================================================================== */
const LOAD = 4, STOP = 3, MAX_CARTS = 4;                              // minutes to load a run; to unload at a stop; carts a car holds
const ride = (a, b) => Math.round(2 + Math.abs(a - b) * 0.25);       // minutes between two floors
const floorWord = f => f < 0 ? 'the lower level' : f === 0 ? 'the lobby' : `floor ${f}`;
const phaseAt = m => FLOW ? FLOW.phases.find(p => m >= p.from && m < p.to) || null : null;
/* a component made on the floor it is served on never rides: it is carried across the floor, not up the lift.
   A plan with no outlet, such as a recipe scaled on its own, has no floor to compare */
const sameFloor = (rid, outlet) => !!FLOW && !!OUTLETS[outlet] && KITCHENS[R(rid).kitchen].floor === OUTLETS[outlet].floor;
const dockKitchen = () => Object.keys(KITCHENS).filter(k => !KITCHENS[k].nonfood).sort((a, b) => KITCHENS[a].floor - KITCHENS[b].floor)[0];

/* the orders of a day, grouped into what one trip carries: one outlet, one service time, one kitchen it leaves from */
function liftGroups(day) {
  const out = {};
  S.demand.filter(d => d.day === day).forEach(d => {
    const r = R(d.item), o = OUTLETS[d.outlet];
    if (r.mto && KITCHENS[r.kitchen].floor === o.floor) {
      /* cooked to order on the floor it is served on: its components go up as one mise en place run from the dock,
         collecting on the hot floor on the way */
      const from = dockKitchen(), to = KITCHENS[r.kitchen].floor;
      if (KITCHENS[from].floor === to) return;
      const k = `${day}:${d.outlet}:${d.at}:mise`;
      const g = out[k] = out[k] || { key: k, day, outlet: d.outlet, at: d.at, mise: true, from, fromFloor: KITCHENS[from].floor, to, stops: 2, ds: [], lines: [], portions: 0, kg: 0 };
      g.ds.push(d.id); g.lines.push([d.item, d.q]); g.portions += d.q;
      g.kg += sum((r.lines || []).filter(l => !(l.r && sameFloor(l.r, d.outlet))), l => { const v = d.q * l.q / r.out, u = lineUnit(l); return u === 'kg' || u === 'L' ? v : v * 0.2; });
      return;
    }
    const from = r.kitchen, ff = KITCHENS[from].floor;
    if (ff === o.floor) return;                                      // made on the floor it is served on
    const k = `${day}:${d.outlet}:${d.at}:${from}`;
    const g = out[k] = out[k] || { key: k, day, outlet: d.outlet, at: d.at, mise: false, from, fromFloor: ff, to: o.floor, stops: o.stops || 1, ds: [], lines: [], portions: 0, kg: 0 };
    g.ds.push(d.id); g.lines.push([d.item, d.q]); g.portions += d.q;
  });
  return Object.values(out);
}
/* split a group's lines into runs of at most a car's carts, filling carts in order */
function chunks(g) {
  const per = FLOW.cart.portions;
  if (g.mise) return [{ ...g, carts: Math.max(1, Math.ceil(g.kg / FLOW.cart.kg - 1e-9)), part: 1, parts: 1 }];
  const carts = Math.max(1, Math.ceil(g.portions / per - 1e-9)), n = Math.ceil(carts / MAX_CARTS), out = [];
  const left = g.lines.map(([i, q]) => [i, q]);
  for (let c = 0; c < n; c++) {
    const lines = [];
    let room = Math.min(MAX_CARTS, carts - c * MAX_CARTS) * per;
    left.forEach(x => { if (room <= 0 || x[1] <= 0) return; const t = Math.min(x[1], room); lines.push([x[0], t]); x[1] -= t; room -= t; });
    const portions = sum(lines, x => x[1]);
    out.push({ ...g, lines, portions, carts: Math.max(1, Math.ceil(portions / per - 1e-9)), part: c + 1, parts: n });
  }
  return out;
}
/* the latest departure no later than lands-by allows, in a phase that lets that many carts ride, on a free lift */
function fitLift(cal, landBy, c) {
  const up = ride(c.fromFloor, c.to), off = LOAD + up + STOP * c.stops, back = ride(c.to, c.fromFloor);
  let s = landBy - off * MIN;
  for (let g = 0; g < 200; g++) {
    const p = phaseAt(minOf(s));
    if (!p) return { depart: s, land: s + off * MIN, off, bad: true };
    if (p.carts < c.carts) { s = atMin(dayOf(s), p.from) - MIN; continue; }
    const occ = Math.max(off + back, p.gap || 0) * MIN;
    const clash = cal.filter(x => x.a < s + occ && x.b > s);
    if (clash.length) { s = Math.min(...clash.map(x => x.a)) - occ; continue; }
    cal.push({ a: s, b: s + occ });
    return { depart: s, land: s + off * MIN, off, phase: p.id };
  }
  return { depart: s, land: s + off * MIN, off, bad: true };
}
/* every run of a day on lift A. Lunch is built before demand: what is served between the build time and the end
   of the peak lands by the build time. Mise en place lands an hour before service. */
function liftPlan(day) {
  if (!FLOW) return [];
  return memo('lift:' + day, () => {
    const peak = FLOW.phases.find(p => p.id === 'peak'), cal = [], runs = [];
    liftGroups(day).forEach(g => chunks(g).forEach(c => {
      let landBy = atMin(day, c.at) - (c.mise ? FLOW.mise : FLOW.stage) * MIN;
      if (c.at >= FLOW.buildBy && peak && c.at < peak.to) landBy = Math.min(landBy, atMin(day, FLOW.buildBy));
      runs.push({ ...c, landBy, id: c.key + ':' + c.part });
    }));
    runs.sort((a, b) => b.landBy - a.landBy || (a.id < b.id ? -1 : 1)).forEach(r => Object.assign(r, fitLift(cal, r.landBy, r)));
    runs.sort((a, b) => a.depart - b.depart).cal = cal;
    return runs;
  });
}
/* when an order must leave its kitchen, and when a dish cooked upstairs needs its components at the dock */
function shipDue(d) {
  if (d.shipAt) return d.shipAt;
  const plain = atMin(d.day, d.at) - 30 * MIN;
  if (!FLOW || !d.id) return plain;
  const rs = liftPlan(d.day).filter(r => !r.mise && r.ds.includes(d.id));
  return rs.length ? Math.min(...rs.map(r => r.depart)) - 10 * MIN : plain;
}
function miseDue(d, due) {
  if (!FLOW || !d.id) return due - 15 * MIN;
  const rs = liftPlan(d.day).filter(r => r.mise && r.ds.includes(d.id));
  return rs.length ? Math.min(...rs.map(r => r.depart)) - 10 * MIN : due - 15 * MIN;
}

/* ---------- live: what has gone, what is ready, and when each run will really land ---------- */
const runTr = run => S.transfers.find(x => x.run === run.id);
const runById = id => liftPlan(+String(id).split(':')[0]).find(r => r.id === id);
/* when a work order will be done if the kitchen starts each batch when it can: not before its plan, not before now,
   not before the components it is waiting on */
function projDone(w, depth = 0) {
  const r = R(w.rid), t = now();
  if (w.batches.every(b => b.state === 'done' || b.state === 'failed')) return Math.max(...w.batches.map(b => b.doneAt || 0));
  const ids = new Set(w.pegs.map(p => p.id));
  const deps = depth > 6 ? [] : S.wos.filter(x => x !== w && (r.lines || []).some(l => l.r === x.rid) && x.pegs.some(p => ids.has(p.id)) && woState(x) !== 'done');
  const comp = Math.max(0, ...deps.map(x => projDone(x, depth + 1)));
  return Math.max(...w.batches.map(b => b.state === 'done' || b.state === 'failed' ? (b.doneAt || 0) : b.state === 'started' ? b.startedAt + r.dur * MIN : Math.max(b.start, comp, t) + r.dur * MIN));
}
/* the work a run waits on: the items it carries, or for mise en place, the components of what is cooked upstairs */
function runWos(run) {
  const ids = new Set(run.ds), items = new Set(run.lines.map(x => x[0]));
  return S.wos.filter(w => w.pegs.some(p => ids.has(p.id)) && (run.mise ? !items.has(w.rid) && KITCHENS[w.kitchen].floor !== run.to : items.has(w.rid)));
}
function runReady(run) { const ws = runWos(run); return ws.length ? Math.max(...ws.map(w => projDone(w))) : 0; }
/* a run can be sent once what it carries is made, within the hour before it leaves, while the lift carries food up */
function canSend(run) {
  const t = now(), p = phaseAt(minOf(t));
  return can('batch') && run.day === 0 && !runTr(run) && !run.bad && runReady(run) <= t && run.depart - t <= 60 * MIN && !!p && p.carts > 0;
}
/* an event added on the day: the run it would need on lift A, fitted around the runs already planned */
function liftFit(item, q, atM) {
  if (!FLOW) return null;
  const o = OUTLETS.conf ? 'conf' : SERVED_AT[item][0], O = OUTLETS[o], r = R(item), ff = KITCHENS[r.kitchen].floor;
  if (ff === O.floor) return null;
  const peak = FLOW.phases.find(p => p.id === 'peak');
  let landBy = atMin(0, atM) - FLOW.stage * MIN;
  if (atM >= FLOW.buildBy && peak && atM < peak.to && atMin(0, FLOW.buildBy) > now() + 30 * MIN) landBy = Math.min(landBy, atMin(0, FLOW.buildBy));
  const cal = (liftPlan(0).cal || []).slice();
  const g = { key: 'new', day: 0, outlet: o, at: atM, mise: false, from: r.kitchen, fromFloor: ff, to: O.floor, stops: O.stops || 1, ds: [], lines: [[item, q]], portions: q, kg: 0 };
  const runs = chunks(g).map(c => ({ ...c, landBy, ...fitLift(cal, landBy, c) }));
  return { runs, landBy, outlet: o, bad: runs.some(x => x.bad || x.depart < now()), depart: Math.min(...runs.map(x => x.depart)), carts: sum(runs, x => x.carts) };
}
function runProj(run) {
  const tr = runTr(run), t = now();
  if (tr) return { sent: true, received: tr.received || null, depart: tr.at, land: tr.received || tr.at + run.off * MIN, late: false, ready: tr.at };
  const ready = runReady(run);
  let depart = Math.max(run.depart, ready + 10 * MIN);
  if (run.depart < t) depart = Math.max(depart, t);
  const p = phaseAt(minOf(depart)), micro = !!p && p.carts < run.carts;
  const land = depart + run.off * MIN + (micro ? (run.carts - 1) * (p.gap || 20) * MIN : 0);
  return { sent: false, depart, land, ready, micro, late: land > run.landBy + 2 * MIN, slipped: depart > run.depart + MIN };
}
const runState = run => { const p = runProj(run); return p.sent ? (p.received ? ['Received ' + fmtTime(p.received), 'sage'] : ['Sent ' + fmtTime(p.depart), 'signal']) : p.late ? ['Lands late', 'coral'] : run.depart < now() ? ['Not sent', 'amber'] : ['Planned', '']; };
const runWhat = run => (run.mise ? 'components for ' : '') + run.lines.map(([i, q]) => `${q} × ${lc(R(i).n)}`).join(', ');
const runTo = run => run.mise ? `${KITCHENS[R(run.lines[0][0]).kitchen].n}, for ${OUTLETS[run.outlet].n}` : OUTLETS[run.outlet].n;

/* of every 100 portions that ride the lift today, how many are at their floor by the build time: planned, and as it now looks */
function buildShare() {
  return memo('build', () => {
    const runs = liftPlan(0).filter(r => !r.mise), tot = sum(runs, r => r.portions), by = atMin(0, FLOW.buildBy);
    if (!tot) return null;
    const share = f => Math.round(sum(runs.filter(f), r => r.portions) / tot * 100);
    const late = runs.filter(r => { const p = runProj(r); return !p.sent && p.land > by && r.land <= by; });
    return { tot, planned: share(r => r.land <= by), proj: share(r => runProj(r).land <= by), landed: share(r => { const p = runProj(r); return p.sent && p.received && p.received <= by; }), late, by };
  });
}
/* lift B: returns from each outlet once its service is over, and the dock's runs for waste and empties */
function returnsPlan() {
  const by = {};
  S.demand.filter(d => d.day === 0).forEach(d => { const o = d.outlet; by[o] = Math.max(by[o] || 0, d.at); });
  const q15 = m => Math.ceil(m / 15) * 15;
  const rs = Object.entries(by).map(([o, at]) => ({ what: `Returns from ${OUTLETS[o].n}`, from: OUTLETS[o].floor, at: atMin(0, q15(at + (at < 10 * 60 + 30 ? 120 : 150))) }));
  rs.push({ what: 'Waste and empties to the dock', from: null, at: atMin(0, 15 * 60 + 30) }, { what: 'Night reset: everything still out comes down', from: null, at: atMin(0, 21 * 60 + 15) });
  return rs.sort((a, b) => a.at - b.at);
}

/* the register's part: a run to send, a run that will land late, a build target that slips */
function flowRegister(add, t) {
  liftPlan(0).forEach(run => {
    const p = runProj(run);
    if (p.sent) return;
    if (p.late) add({ id: 'runlate:' + run.id, cls: 'promise', by: run.landBy, who: ['sous', 'exec'],
      title: `${cap(run.mise ? 'mise en place' : run.lines.length === 1 ? lc(R(run.lines[0][0]).n) : 'lunch')} for ${OUTLETS[run.outlet].n} will miss the ${fmtTime(run.depart)} lift`,
      why: `${p.ready ? `Ready about ${fmtTime(p.ready)} on ${floorWord(run.fromFloor)}. ` : ''}${p.micro ? `Inside the peak only one cart rides at a time, so ${run.carts} carts land by ${fmtTime(p.land)}.` : `It lands about ${fmtTime(p.land)}, ${Math.round((p.land - run.landBy) / MIN)} minutes after it is needed.`} Start what it waits on, or move it to an earlier lift.`,
      tag: 'CALCULATED', act: ['runOpen', 'Open the run', run.id] });
    else if (run.depart - t <= 35 * MIN) add({ id: 'run:' + run.id, cls: 'promise', by: run.depart, who: ['cook', 'sous', 'exec'],
      title: `${run.depart < t ? 'Late to leave' : 'Send'}: the ${fmtTime(run.depart)} lift to ${runTo(run)}`,
      why: `${plural(run.carts, 'cart')} from ${floorWord(run.fromFloor)} to ${floorWord(run.to)}: ${runWhat(run)}. Needed there by ${fmtTime(run.landBy)}.`,
      tag: 'CALCULATED', act: ['runOpen', 'Open the run', run.id] });
  });
  const b = buildShare();
  if (b && t < b.by && b.proj < FLOW.buildShare) add({ id: 'build:' + b.proj, cls: 'promise', by: b.by, who: ['sous', 'exec'],
    title: `The build slips: ${b.proj} of every 100 portions at their floor by ${fmtTime(b.by)}`,
    why: `The target is ${FLOW.buildShare}. ${b.late.length ? `Late: ${b.late.map(r => `${lc(runWhat(r))} for ${OUTLETS[r.outlet].n}`).join('; ')}.` : ''}`,
    tag: 'CALCULATED', act: ['flowOpen', 'See the flow', ''] });
}
