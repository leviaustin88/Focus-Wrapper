/* ==========================================================================
   OUI CHEF: every tap. Each act that changes the kitchen is signed by the person who made it and written to
   the ledger. The generic taps (the door, the ledger, folds, looks) are the platform's (09c-house.js).
   ========================================================================== */

/* a sheet opened from inside another steps back to it when closed */
function openSheet(type, o = {}, stack = false) { ui.sheet = { type, k: o.id || '', ...o, back: stack && ui.sheet ? ui.sheet : null }; hideToast(); render(); }
const changed = () => { S.rev = (S.rev || 0) + 1; save(); };
const sign = () => me().pid;
const tempSheet = o => ({ c: 4, ...o });

/* a planned work order picked up early or late: nothing else moves, the board shows it */
function startBatch(w, b) {
  const short = batchStart(w, b, S.user, now());
  changed();
  return short;
}

Object.assign(A, {
  /* ----- the door and the frame ----- */
  signin(d) {
    if (!STAFF[d.id]) return;
    S.user = d.id; ui.tab = pref('home'); ui.regAll = false; applyLook();
    emit('session.started', { actor: me().pid, place: VENUE.place, payload: { kind: 'staff', method: 'passkey', simulated: true } });
    save(); go('main');
    const n = register().filter(mine).length;
    toast(`Good morning, ${esc(firstName(me().name))}. ${n ? plural(n, 'item') + ' for you.' : 'Nothing waits for you.'}`);
  },
  tab(d) { ui.tab = d.t; go('main'); },
  os() { if (ui.screen === 'os') return A.osBack(); ui.osFrom = ui.screen; go('os'); },
  osOpen() { go('os'); },
  osBack() { const f = ui.osFrom; go(f && SCREENS[f] && !['os', 'ledger', 'door'].includes(f) ? f : 'main'); },
  closeSheet() { const b = ui.sheet && ui.sheet.back; ui.sheet = b || null; render(); },
  scan() { openSheet('scan'); },
  settingsOpen() { openSheet('settings', {}, true); },
  resetDemo() { openSheet('confirmReset'); },
  resetDemoGo() { const u = S.user, look = S.settings.look, prefs = S.prefs, floor = S.floor, buffer = S.buffer; S = seed(); S.user = u; S.settings.look = look; S.prefs = prefs || {}; S.floor = floor; if (buffer) S.buffer = buffer; save(); ui.verify = null; ui.tab = pref('home'); go('main'); toast('A fresh morning. It is 9:10 AM.'); },

  /* ----- Today ----- */
  regAll(d) { ui.regAll = d.v === '1'; render(); },
  regAside(d) {
    const it = register().find(x => x.id === d.id); if (!it) return;
    const ev = emit('decision.recorded', { actor: sign(), payload: { item: it.id, class: it.cls, choice: 'set aside' } });
    S.decisions[it.id] = { day: S.day0, at: now(), by: S.user, choice: 'Set aside', title: it.title, ev };
    changed(); toast('Set aside for today.', 'regBack', 'Undo', `data-id="${esc(it.id)}"`); render();
  },
  regBack(d) { const x = S.decisions[d.id]; if (!x) return; reverseEvent(x.ev, 'brought back'); delete S.decisions[d.id]; changed(); hideToast(); render(); },
  outletOpen(d) { openSheet('outlet', { id: d.id, day: +d.day || 0 }); },

  /* ----- Make ----- */
  makeView(d) { ui.makeView = d.v; resetScroll.add('main'); render(); },
  makeKitchen(d) { ui.makeKitchen = d.v; render(); },
  makeKitchenGo(d) { ui.makeKitchen = d.v; ui.makeView = 'board'; resetScroll.add('main'); render(); },
  kitchenGo(d) { ui.makeKitchen = d.v; ui.makeView = 'board'; ui.tab = 'make'; go('main'); },
  woOpen(d) { openSheet('wo', { id: d.id }); },
  woRelease(d) { const w = woById(d.id); w.released = true; w.state = 'released'; w.batches.forEach(b => { if (b.state === 'planned') b.state = 'released'; });
    emit('workorder.released', { actor: sign(), place: KITCHENS[w.kitchen].place, thing: w.id, payload: { recipe: w.rid, qty: r2(w.q) } }); changed(); toast(`${w.id} released to the line.`); render(); },
  batchStart(d) {
    if (!can('batch')) return;
    const w = woById(d.id), b = w.batches.find(x => x.n === +d.n);
    if (!b || (b.state !== 'planned' && b.state !== 'released')) return;
    const short = startBatch(w, b);
    toast(short.length ? `Started, short of ${short.map(([id, q]) => fmtQty(q, (MATERIALS[id] || R(id)).u, id) + ' ' + lc((MATERIALS[id] || R(id)).n)).join(', ')}.` : `Batch ${b.n} started. Ready at ${fmtTime(readyAt(w, b))}.`);
    render();
  },
  finishOpen(d) { const w = woById(d.id), b = w.batches.find(x => x.n === +d.n); openSheet('finish', { id: w.id, n: b.n, q: b.q }, !!ui.sheet); },
  finishQ(d) { const w = woById(ui.sheet.id), u = R(w.rid).u; ui.sheet.q = Math.max(0, u === 'kg' ? r1(ui.sheet.q + +d.d) : ui.sheet.q + +d.d); render(); },
  batchDone(d) {
    const w = woById(d.id), b = w.batches.find(x => x.n === +d.n), q = ui.sheet.q;
    batchDone(w, b, S.user, now(), q); changed();
    if (R(w.rid).cool) { ui.sheet = { type: 'temp', k: 'cool:' + w.id, point: 'cooling', id: w.id + ':' + b.n, title: `Cooling: ${lc(R(w.rid).n)}, batch ${b.n}`, sub: 'Due within two hours. Log it now if it is cold, or come back to it.', limit: 5, c: 8, back: null }; toast(`Batch ${b.n} done: ${qtyOf(w.rid, q)}.`); render(); }
    else { ui.sheet = null; toast(`Batch ${b.n} done: ${qtyOf(w.rid, q)}.`); render(); }
  },
  tempOpen(d) {
    if (d.id.startsWith('lot:')) { const l = lotOf(d.id.slice(4)), M = MATERIALS[l.m]; return openSheet('temp', tempSheet({ point: 'receiving', id: d.id, title: `Receiving: ${lc(M.n)}`, sub: `Lot ${l.id}, received ${when(l.at)}. A late reading is written with its own time.`, limit: M.limit, c: 3 }), !!ui.sheet); }
    const [wid, n] = d.id.split(':'), w = woById(wid);
    openSheet('temp', tempSheet({ point: 'cooling', id: d.id, title: `Cooling: ${lc(R(w.rid).n)}, batch ${n}`, sub: `Out at ${fmtTime(w.batches.find(b => b.n === +n).doneAt)}. 5 °C or colder within two hours.`, limit: 5 }), !!ui.sheet);
  },
  tempC(d) { ui.sheet.c = Math.max(-5, Math.min(30, ui.sheet.c + +d.d)); render(); },
  tempSave() {
    const s = ui.sheet, c = s.c;
    if (s.point === 'cooling') {
      const [wid, n] = s.id.split(':'), w = woById(wid), b = w.batches.find(x => x.n === +n);
      const ok = logTemp(w, b, c, S.user, now());
      if (!ok && b.lot) { const l = lotOf(b.lot); l.state = 'held'; emit('hold.placed', { actor: sign(), place: l.place, thing: l.id, payload: { reason: 'cooling over 5 °C' } }); }
      changed(); ui.sheet = s.back || null; toast(ok ? `${c.toFixed(1)} °C recorded.` : `${c.toFixed(1)} °C recorded as a failed control. The batch is on hold.`); return render();
    }
    const l = lotOf(s.id.slice(4)), M = MATERIALS[l.m], ok = c <= M.limit;
    l.temp = { c, at: now(), by: S.user, late: true };
    emit('temp.logged', { actor: sign(), place: l.place, thing: l.id, payload: { point: 'receiving', reading_c: c, limit_c: M.limit, within: ok, recorded_late: true } });
    if (!ok) { l.state = 'held'; emit('control.failed', { actor: sign(), place: l.place, thing: l.id, payload: { control: `receiving at ${M.limit} °C or colder`, reading_c: c } }); emit('hold.placed', { actor: sign(), place: l.place, thing: l.id, payload: { reason: 'over the receiving limit' } }); }
    changed(); ui.sheet = s.back || null; toast(ok ? `${c.toFixed(1)} °C recorded, late, with its own time.` : `Over ${M.limit} °C. The lot is on hold.`); render();
  },
  capOpen(d) { openSheet('cap', { id: d.id }); },
  floorStep(d) {
    const k = d.k;
    if (k === 'all') { if (!can('floorAll')) return; const v = Math.max(0, Math.min(40, S.floor.all + +d.d)); S.floor.all = v; emit('reserve.changed', { actor: sign(), payload: { scope: 'house', floor: v } }); }
    else { if (!can('floorLocal')) return; const v = Math.max(0, Math.min(40, floorFor(k) + +d.d)); S.floor.local[k] = v; emit('reserve.changed', { actor: sign(), payload: { scope: k, floor: v } }); }
    changed(); render();
  },
  floorClear(d) { delete S.floor.local[d.k]; emit('reserve.changed', { actor: sign(), payload: { scope: d.k, floor: null, follows: 'house' } }); changed(); render(); },
  whatIfOpen() { openSheet('whatif', { item: 'bowlconf', q: 30, at: 12 * 60 + 30 }, !!ui.sheet); },
  wiSet(d) { ui.sheet[d.k] = d.k === 'at' ? +d.v : d.v; render(); },
  wiQ(d) { ui.sheet.q = Math.max(10, Math.min(300, ui.sheet.q + +d.d)); render(); },
  reserve() {
    if (!can('reserve')) return;
    const s = ui.sheet, x = whatIf(s.item, s.q, s.at);
    if (x.verdict === 'no' || x.verdict === 'late' || x.verdict === 'lift') return;
    const dm = { id: 'D' + (++S.seq.dm), day: 0, outlet: 'conf', item: s.item, q: s.q, lo: s.q, hi: s.q, at: s.at, basis: 'COMMITTED', origin: `Added by ${me().name}, checked against capacity${FLOW ? ' and the lift' : ''}.`, made: false };
    S.demand.push(dm);
    S.rev = (S.rev || 0) + 1;                                          // the lift plan is fitted again with it
    const cals = {};
    Object.keys(RESOURCES).forEach(k => { const c = busyOf(k, 0); S.wos.forEach(w => w.batches.forEach(b => { const r = R(w.rid), p = primaryOf(r); if (p === k && b.state !== 'done') c.list.push({ u: b.unit || 0, a: b.start, b: b.start + r.res[p] * MIN }); })); cals[k] = c; });
    const p = plan([dm], { net: false, cals, day: 0 });
    p.wos.sort((a, b) => a.start - b.start).forEach(w => {
      w.id = nextId('wo', 'WO-'); w.day = 0; w.state = 'planned'; w.kitchen = R(w.rid).kitchen; w.added = true; S.wos.push(w);
      emit('workorder.planned', { place: KITCHENS[w.kitchen].place, thing: w.id, payload: { recipe: w.rid, version: R(w.rid).v, qty: r2(w.q), unit: R(w.rid).u, batches: w.batches.length, due: isoAt(w.due) } });
    });
    emit('capacity.reserved', { actor: sign(), place: OUTLETS.conf.place, payload: { item: s.item, qty: s.q, at: isoAt(atMin(0, s.at)), verdict: x.verdict, workorders: p.wos.map(w => w.id) } });
    changed(); ui.sheet = null; ui.tab = 'make'; ui.makeView = 'board'; go('main'); toast(`Reserved. ${plural(p.wos.length, 'work order')} added to the board.`);
  },
  trOpen(d) { openSheet('tr', { id: d.id }, !!ui.sheet); },

  /* ----- the flow and the pars ----- */
  flowOpen() { ui.tab = 'make'; ui.makeView = FLOW ? 'flow' : 'board'; ui.sheet = null; resetScroll.add('main'); go('main'); },
  runOpen(d) { openSheet('run', { id: d.id }, !!ui.sheet); },
  runSend(d) {
    const run = runById(d.id); if (!run || !canSend(run)) return;
    const tr = { id: nextId('tr', 'TR-0'), run: run.id, lift: 'A', carts: run.carts, from: run.from, to: run.outlet, lines: run.lines.map(x => [...x]), at: now(), received: null, by: S.user };
    S.transfers.push(tr);
    emit('transfer.dispatched', { actor: sign(), place: KITCHENS[run.from].place, thing: tr.id, payload: { to: OUTLETS[run.outlet].place, lines: tr.lines, lift: 'A', carts: run.carts } });
    changed(); if (ui.sheet && ui.sheet.type === 'run') ui.sheet = ui.sheet.back || null;
    toast(`${tr.id} on lift A. ${OUTLETS[run.outlet].n} records it when it lands.`); render();
  },
  parsGo() { ui.tab = 'make'; ui.makeView = 'pars'; ui.sheet = null; resetScroll.add('main'); go('main'); },
  parOpen(d) { openSheet('par', { id: d.id }); },
  bufStep(d) {
    const all = d.k === 'all';
    if (all ? !can('bufAll') : !can('bufLocal') || !OUTLETS[d.k]) return;
    const v = Math.max(0, Math.min(30, (all ? bufAll() : bufOf(d.k)) + +d.d));
    if (all) S.buffer.all = v; else if (v) S.buffer.local[d.k] = v; else delete S.buffer.local[d.k];
    emit('buffer.changed', { actor: sign(), place: all ? VENUE.place : OUTLETS[d.k].place, payload: { scope: all ? 'house' : d.k, buffer: v } });
    changed(); render();
  },
  parsSend() {
    if (!can('pars') || !parsChanged().length) return;
    const x = replanTomorrow(S.user); changed(); if (ui.sheet && ui.sheet.type === 'par') ui.sheet = null;
    toast(`${plural(x.changed, 'par')} sent. Tomorrow is planned again: ${plural(x.added, 'work order')}, and the orders follow.`); render();
  },
  siteOpen(d) { if (SITES[d.v] && d.v !== SITE_ID) openSheet('site', { id: d.v }); },
  siteGo(d) { if (!SITES[d.v]) return; try { localStorage.setItem(SITE_KEY, d.v); } catch (e) { return; } location.reload(); },
  trReceive(d) { const x = S.transfers.find(y => y.id === d.id); x.received = now(); x.recBy = S.user;
    emit('transfer.received', { actor: sign(), place: OUTLETS[x.to].place, thing: x.id, payload: { lines: x.lines, by_outlet: false } }); changed(); ui.sheet = ui.sheet.back || null; toast(`${x.id} recorded as received, signed by you.`); render(); },
  irdOpen() { ui.tab = 'make'; ui.makeView = 'ird'; go('main'); },
  irdItem(d) { ui.irdItem = d.v; render(); },
  irdFloor(d) { ui.irdFloor = Math.max(1, Math.min(20, (ui.irdFloor || 14) + +d.d)); render(); },
  irdPromise() { const item = ui.irdItem || 'benedict', floor = ui.irdFloor || 14, p = irdPromise(item, floor);
    emit('fulfillment.promised', { actor: sign(), place: OUTLETS.ird.place, payload: { item, floor, minutes: p.total, bound_by: p.bound } }); changed(); toast(`${p.total} minutes promised to floor ${floor}.`); render(); },
  traysCollect() { const t = now(), late = S.ird.trays.filter(x => x.state === 'out' && t - x.out > TRAY_LIMIT * MIN);
    late.forEach(x => { x.state = 'dirty'; emit('tray.collected', { actor: sign(), place: OUTLETS.ird.place, thing: x.id, payload: { floor: x.floor, out_min: Math.round((t - x.out) / MIN) } }); });
    changed(); toast(`${plural(late.length, 'tray')} collected.`); render(); },
  traysWash() { const n = S.ird.trays.filter(x => x.state === 'dirty'); n.forEach(x => x.state = 'clean');
    emit('availability.changed', { actor: sign(), place: OUTLETS.ird.place, thing: 'trays', payload: { clean: S.ird.trays.filter(x => x.state === 'clean').length } }); changed(); toast(`${plural(n.length, 'tray')} back in the cycle.`); render(); },

  /* ----- Recipes ----- */
  recipeList(d) { ui.recipeList = d.v; resetScroll.add('main'); render(); },
  recipeOpen(d) { if (!R(d.id)) return; if (ui.screen !== 'recipe') ui.recipeFrom = { screen: ui.screen, tab: ui.tab }; ui.recipeId = d.id; ui.recipeView = 'map'; ui.scaleQ = null; ui.sheet = null; go('recipe'); },
  recipeBack() { const f = ui.recipeFrom; ui.recipeFrom = null; if (f && f.screen === 'main') { ui.tab = f.tab; go('main'); } else { ui.tab = 'recipes'; go('main'); } },
  recipeView(d) { ui.recipeView = d.v; render(); },
  scaleQ(d) { const r = R(ui.recipeId), q = ui.scaleQ ?? (r.kind === 'item' ? 120 : r.out * 2); ui.scaleQ = Math.max(r.kind === 'item' ? 10 : r.u === 'kg' ? r.out / 2 : r.round || 1, r2(q + +d.d)); render(); },
  verApprove(d) { if (!can('recipe')) return; S.recipeState[d.id + ':' + d.v] = 'approved';
    emit('recipe.approved', { actor: sign(), thing: d.id, payload: { version: +d.v } }); changed(); toast(`Version ${d.v} approved. It is made from the next batch.`); render(); },
  matOpen(d) { openSheet('mat', { id: d.id }, !!ui.sheet); },

  /* ----- Stock ----- */
  stockView(d) { ui.stockView = d.v; resetScroll.add('main'); render(); },
  stockOrders() { ui.tab = 'stock'; ui.stockView = 'order'; go('main'); },
  reqOpen(d) { openSheet('req', { id: d.id }, !!ui.sheet); },
  poOpen(d) { openSheet('po', { id: d.id }, !!ui.sheet); },
  poSent(d) { openSheet('poSent', { id: d.id }, ui.sheet && ui.sheet.type === 'scan' ? false : !!ui.sheet); },
  poApprove(d) {
    const g = propByKey(d.id); if (!g || !can('approve') || overLimit(g.cost)) return;
    const po = { id: nextId('po', 'PO-'), sup: g.sup, state: 'approved', deliverAt: g.del.at, cutoff: g.del.cutoff, approvedAt: now(), approvedBy: S.user, placedAt: null,
      lines: g.lines.map(l => ({ m: l.m, prod: l.p.id, cases: l.cases, qty: l.qty })), cost: g.cost, forecast: g.forecast };
    S.pos.push(po);
    emit('purchase.approved', { actor: sign(), thing: po.id, payload: { supplier: po.sup, value: r2(po.cost), lines: po.lines.map(l => [l.prod, l.cases]), forecast: g.forecast } });
    changed(); ui.sheet = null; toast(`${po.id} approved, ${money(po.cost)}. Send it before ${fmtTime(po.cutoff)}.`, can('place') ? 'poSend' : null, 'Send now', `data-id="${po.id}"`); render();
  },
  poSend(d) { const p = poById(d.id); if (!p || !can('place') || p.state !== 'approved') return; p.state = 'placed'; p.placedAt = now();
    emit('purchase.placed', { actor: sign(), thing: p.id, payload: { supplier: p.sup, deliver: isoAt(p.deliverAt) } }); changed(); if (ui.sheet && ui.sheet.type === 'poSent') ui.sheet = null; hideToast(); toast(`${p.id} sent. Delivers ${when(p.deliverAt)}.`); render(); },
  receiveOpen(d) { openSheet('receive', { id: d.id, c: 3 }, !!ui.sheet); },
  recvC(d) { ui.sheet.c = Math.max(-5, Math.min(30, ui.sheet.c + +d.d)); render(); },
  recvLine(d) {
    const p = poById(ui.sheet.id), line = p.lines.find(l => !l.lot && !l.rejected), M = MATERIALS[line.m], cold = M.limit != null;
    if (d.ok === '1') receiveLine(p, line, { temp: cold ? ui.sheet.c : null }, S.user, now());
    else { line.rejected = true; emit('lot.rejected', { actor: sign(), place: VENUE.place, thing: p.id, payload: { material: line.m, product: line.prod, qty: line.qty, ...(cold ? { reading_c: ui.sheet.c, limit_c: M.limit } : {}) } });
      if (cold && ui.sheet.c > M.limit) emit('control.failed', { actor: sign(), place: VENUE.place, thing: p.id, payload: { control: `receiving at ${M.limit} °C or colder`, reading_c: ui.sheet.c } }); }
    changed(); ui.sheet.c = 3;
    if (!p.lines.some(l => !l.lot && !l.rejected)) { ui.sheet = null; toast(`${p.id} received. ${p.lines.filter(l => l.rejected).length ? plural(p.lines.filter(l => l.rejected).length, 'line') + ' refused.' : 'Every line accepted.'}`); }
    render();
  },
  lotOpen(d) { openSheet('lot', { id: d.id }, !!ui.sheet && ui.sheet.type !== 'scan'); },
  lotHold(d) { const l = lotOf(d.id); l.state = 'held'; emit('hold.placed', { actor: sign(), place: l.place, thing: l.id, payload: { reason: 'held by a chef' } }); changed(); toast(`${l.id} on hold. It is not used until released.`); render(); },
  lotRelease(d) { const l = lotOf(d.id); l.state = 'available'; emit('hold.released', { actor: sign(), place: l.place, thing: l.id, payload: {} }); changed(); toast(`${l.id} released.`); render(); },
  wasteOpen(d) { const l = d.id ? lotOf(d.id) : null; openSheet('waste', l ? { lot: l.id, q: l.q, reason: l.safeBy <= now() ? 'Past its safety window' : null } : { lot: null }, !!ui.sheet); },
  wastePick(d) { const l = lotOf(d.id); ui.sheet.lot = l.id; ui.sheet.q = l.q; ui.sheet.reason = l.safeBy <= now() ? 'Past its safety window' : null; render(); },
  wasteQ(d) { const l = lotOf(ui.sheet.lot), u = lotUnit(l); ui.sheet.q = Math.max(u === 'kg' || u === 'L' ? 0.1 : 1, Math.min(l.q, r2(ui.sheet.q + +d.d))); render(); },
  wasteReason(d) { ui.sheet.reason = d.v; render(); },
  wasteSave() { const s = ui.sheet, l = lotOf(s.lot); if (!s.reason) return; const q = s.q; wasteLot(l, q, s.reason, S.user, now()); changed(); ui.sheet = null; toast(`${fmtQty(q, lotUnit(l), l.m || l.r)} of ${lc(lotName(l))} recorded as waste.`); render(); },
});

SHEETS.confirmReset = () => sheetHead('Restart the morning', 'Everything goes back to 9:10 AM: the plan, the stock, the orders and the ledger. Changes made in this demo are cleared.') + `
  <div class="sh-f" style="border-top:0"><button class="btn grow" data-a="closeSheet">Keep going</button><button class="btn primary grow" data-a="resetDemoGo">Restart</button></div>`;
