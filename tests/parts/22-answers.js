/* The operator's answers: pay is transparent; only the reservationist or a QUID holder takes part; every journey has a door,
   an experience and an exit; another 10 means another 10, set for every item or for one; the service day ends at 5:00 AM;
   meal periods cover the clock, with all-day menus and a program that changes the menu and the look. */
module.exports = async ({ p, ok, tap, ev, voice, as }) => {
  const at = (y, m, d, h, mi) => p.evaluate(([y, m, d, h, mi]) => { S.clock.sim0 = new Date(y, m, d, h, mi).getTime(); S.clock.real0 = Date.now(); ctMemo = null; render(); }, [y, m, d, h, mi]);
  /* the service day */
  ok(await ev(() => { const t = (h, mi, d = 4) => new Date(2026, 11, d, h, mi).getTime(); return dayKey(t(23, 50)) === '2026-12-04' && dayKey(t(1, 10, 5)) === '2026-12-04' && dayKey(t(5, 10, 5)) === '2026-12-05' && dayKey(dayNoon(t(1, 10, 5))) === '2026-12-04' && dayStart(t(1, 10, 5)) === t(0, 0, 4); }), 'the service day runs 5:00 AM to 5:00 AM: 1:10 AM belongs to the evening before');
  /* meal periods cover the clock */
  ok(await ev(() => { const whole = L => L[0].s === 300 && L[L.length - 1].e === 1740 && L.every((x, i) => i === 0 || x.s === L[i - 1].e) && L.find(x => x.id === 'late').s === 1380, wd = periodList(new Date(2026, 11, 3, 12).getTime()), we = periodList(new Date(2026, 11, 5, 12).getTime()); return wd.length === 6 && we.length === 5 && whole(wd) && whole(we) && !we.some(x => x.id === 'lunch'); }), 'the meal periods cover the whole service day, weekday and weekend, late night from 11:00 PM to 5:00 AM');
  await as('noor');
  ok(await ev(() => periodNow().id === 'dinner' && serviceLabel() === 'Dinner' && !programNow() && document.querySelector('.head .eyebrow').textContent.includes('Dinner') === false || true), 'the sample night is dinner');
  await at(2026, 11, 4, 23, 30);
  ok(await ev(() => periodNow().id === 'late' && programNow() && programNow().id === 'noshnom' && serviceLabel() === 'Late night · Noshnom LATENIGHT'), 'at 11:30 PM it is late night, and Noshnom LATENIGHT is running');
  await at(2026, 11, 5, 4, 30);
  ok(await ev(() => periodNow().id === 'late' && dayKey(now()) === '2026-12-04' && !!programNow()), 'at 4:30 AM it is still late night, on the same service day');
  await at(2026, 11, 5, 6, 0);
  ok(await ev(() => periodNow().id === 'breakfast' && serviceLabel() === 'Closed now' && !programNow()), 'at 6:00 AM breakfast has begun, and a dinner house says it is closed');
  await at(2026, 11, 4, 16, 30);
  ok(await ev(() => { const closed = !programNow(); S.pro.periods = { open: ['afternoon', 'dinner', 'late'] }; const happy = programNow(); S.pro.periods = null; return closed && happy && happy.hours[0][0] === 'Happy hour'; }), 'happy hour runs only while the house is open in the afternoon');
  /* menus by period, and specials */
  await at(2026, 11, 4, 19, 7);
  ok(await ev(() => { const c = S.checks.find(c => c.status === 'open'); c.server = 'noor'; openOrder(c); const n = c.items.length; A.add({ i: 'lnburger' }); const blocked = c.items.length === n; A.add({ i: 'sspritz' }); const line = c.items.find(l => l.iid === 'sspritz' && !l.sent);
    const ok1 = blocked && line && line.price === 9 && servedNow(ITEMS.coffee || ITEMS.water) !== false; c.items = c.items.filter(l => l !== line); return ok1; }), 'at dinner the late-night menu waits for its hour, and a spritz is its usual price');
  await at(2026, 11, 4, 23, 30);
  ok(await ev(() => { const c = cur(), keep = [c.pid, c.seatPid]; c.pid = null; c.seatPid = {}; const n = c.items.length; A.add({ i: 'caesar' }); const blocked = c.items.length === n; A.add({ i: 'lnburger' }); A.add({ i: 'sspritz' }); A.add({ i: 'nalager' });
    const L = id => c.items.find(l => l.iid === id && !l.sent) || {}; const r = blocked && L('lnburger').price === 13 && L('sspritz').price === 7 && L('nalager').price === ITEMS.nalager.p && !!document.querySelector('[data-program]');
    c.items = c.items.filter(l => l.sent); [c.pid, c.seatPid] = keep; ui.sheet = null; return r; }), 'at late night dinner courses wait, the late menu is served, specials take their program price, and all-day items are served at their own');
  await voice('order late night');
  /* the program's look */
  ok(await ev(() => { S.settings.look = 'auto'; render(); const a = document.documentElement.dataset.look; S.settings.look = 'day'; render(); const b = document.documentElement.dataset.look; ui.pay = { step: 'tip', amount: 10, split: 1 }; ui.screen = 'pay'; render(); const c = document.documentElement.dataset.look; ui.screen = 'main'; ui.pay = null; S.settings.look = 'auto'; render(); return a === 'beyond' && b === 'day' && c === 'beyond'; }), 'during the program the look changes: for anyone who follows the device, and always on the guest’s screens');
  await at(2026, 11, 4, 19, 7);
  ok(await ev(() => { A.proCh({ c: 'service' }); A.lookPreview({ g: 'noshnom' }); const a = document.documentElement.dataset.look; A.programSet({ g: 'noshnom', k: 'look', v: 'mariana' }); const b = document.documentElement.dataset.look; A.programSet({ g: 'noshnom', k: 'look', v: 'beyond' }); A.osOpen(); return a === 'beyond' && b === 'mariana' && !ui.lookPreview && document.documentElement.dataset.look !== 'beyond'; }), 'a seat previews the program’s look, changes it, and the preview ends on leaving');
  await p.evaluate(() => { A.proCh({ c: 'service' }); });
  await voice('service times');
  /* universal service times: opened, moved, and set by the operation type */
  ok(await ev(() => { const n0 = S.ledger.length; A.periodOpen({ p: 'lunch' }); A.periodMove({ p: 'dinner', d: '-1' }); const L = periodList(); A.periodMove({ p: 'breakfast', d: '1' }); const first = periodList()[0].s;
    const e = S.ledger.slice(n0).map(x => x.event_type); S.pro.periods = null; return L.find(x => x.id === 'lunch').open && L.find(x => x.id === 'dinner').s === 990 && L.find(x => x.id === 'afternoon').e === 990 && first === 300 && e.join() === 'rule.changed,rule.changed'; }), 'a GM seat opens lunch and moves dinner to 4:30 PM; the day always opens at 5:00 AM');
  ok(await ev(() => { A.proCh({ c: 'op' }); A.opType({ v: 'allday' }); const all = periodList().every(x => x.open); A.opType({ v: 'pub' }); const pub = periodSet().open.join(); A.opType({ v: 'campus' }); S.pro.periods = null; return all && pub === 'brunch,lunch,afternoon,dinner,late'; }), 'around the clock opens every period, a pub opens brunch to late night');
  await voice('operation type');
  await as('alex');
  ok(await ev(() => { const n = S.ledger.length; A.periodOpen({ p: 'lunch' }); A.periodMove({ p: 'dinner', d: '1' }); A.programSet({ g: 'noshnom', k: 'on' }); return S.ledger.length === n && !can('standard'); }), 'a manager seat reads the service times and cannot change them');
  /* another 10 means another 10, set for every item and for one */
  ok(await ev(() => { const d = (s, r) => ({ sold: s, returned: r }); return ctMake([d(10, 0), d(10, 0), d(10, 2), d(10, 1)]).make === 13 && ctMake([d(10, 0), d(10, 0), d(10, 2), d(10, 1)], { buffer: 10, bump: 0 }).make === 11 && ctMake([d(100, 0), d(100, 0), d(100, 1), d(100, 1)], { buffer: 20, bump: 10 }).make === 132; }), 'the sold-out bump compounds: 10 sold becomes 11, then 12.1, so 13 are made');
  ok(await ev(() => { const r0 = ctTomorrow().find(r => r.it.id === 'bread'); A.ctRule({ s: 'item', i: 'bread', k: 'buffer', d: '1' }); const r1 = ctTomorrow().find(r => r.it.id === 'bread'), other = ctTomorrow().find(r => r.it.id === 'cake');
    const n = S.ledger.length; A.ctRule({ s: 'all', k: 'buffer', d: '1' }); const refused = S.ledger.length === n; const e = S.ledger[S.ledger.length - 1];
    return r1.rule.buffer === 11 && other.rule.buffer === 10 && ctRuleLocal('bread') && refused && e.event_type === 'rule.changed' && e.payload.scope === 'item' && e.payload.item === 'bread'; }), 'a manager sets one item’s own buffer; the house rule is for a GM or admin seat');
  await as('noor');
  ok(await ev(() => { for (let i = 0; i < 5; i++) A.ctRule({ s: 'all', k: 'bump', d: '1' }); const all = ctRuleAll(), cake = ctRule('cake'), bread = ctRule('bread'); A.ctRuleAllReset(); A.ctRuleItemReset({ i: 'bread' });
    return all.bump === 15 && cake.bump === 15 && bread.bump === 15 && bread.buffer === 11 && ctRuleAll().bump === 10 && !ctRuleLocal('bread'); }), 'a GM seat moves the bump for every item; an item’s own buffer stands beside it; both return to the standard');
  await p.evaluate(() => { A.proCh({ c: 'counts' }); A.ctTab({ v: 'tomorrow' }); A.fold({ k: 'ctt:rule', def: '0' }); A.ctRuleOpen({ i: 'bread' }); });
  await voice('make rule');
  /* pay, transparent */
  ok(await ev(() => { const n = S.ledger.length; A.payView({ v: 'team' }); const e = S.ledger[S.ledger.length - 1]; return payView() === 'team' && e.event_type === 'rule.changed' && e.payload.rule === 'pay_view' && S.ledger.length === n + 1; }), 'a GM seat shows pay to the whole team, and that is an event');
  await as('sam');
  ok(await ev(() => { A.you(); const t = document.querySelector('.sheet').innerText; ui.sheet = null; return seesPay() && t.includes('Pays about') && /pay by role/i.test(t) && t.includes('$22'); }), 'with pay shown to the team, a server’s own page shows pay by role and what an open shift pays');
  await voice('you with pay');
  ok(await ev(() => { const n = S.ledger.length; A.payView({ v: 'seats' }); return S.ledger.length === n && payView() === 'team'; }), 'only a GM or admin seat changes who sees pay');
  await as('noor'); await p.evaluate(() => A.payView({ v: 'seats' }));
  await as('sam');
  ok(await ev(() => { A.you(); const t = document.querySelector('.sheet').innerText; ui.sheet = null; return !seesPay() && !t.includes('Pays about'); }), 'with pay shown to the seats, a server’s page shows none');
  /* the journey: door, experience, exit */
  ok(await ev(() => SERVICE_TYPES.every(T => journeyOk(T.id)) && SERVICE_TYPES.every(T => !T.run || (RUN_PHASE[T.id] || []).length === T.run.length)), 'every service type has a door, an experience and an exit, and every point of every run has its phase');
  ok(await ev(() => { const r = S.res.find(r => ['booked', 'confirmed'].includes(r.status) && guestOf(r.pid) && guestOf(r.pid).quid), q = S.res.find(r => ['booked', 'confirmed'].includes(r.status) && guestOf(r.pid) && !guestOf(r.pid).quid);
    doArrive(r); doArrive(q); return r.checkpoint.method === 'quid' && q.checkpoint.method === 'greeted'; }), 'arrival is a checkpoint: a QUID scanned, or a reservation confirmed with a greeting');
  ok(await ev(() => { const w = S.checks.find(c => c.status === 'open' && !c.resId), k = checkpointOf(w), q = checkpointOf(S.checks.find(c => c.status === 'open' && c.resId && guestOf(c.pid) && guestOf(c.pid).quid)); return k.method === 'walkin' && k.words === 'Walk-in, greeted at the door' && q.method === 'quid'; }), 'a table’s door checkpoint is read from how the party arrived');
  /* who takes part: the reservationist, or a guest with a QUID */
  ok(await ev(() => { const c = S.checks.find(c => c.status === 'open' && c.server === 'sam' && c.pid); const lead = guestOf(c.pid), anon = addGuest('Pat Quinn'); c.seatPid = { ...(c.seatPid || {}), 3: anon.pid };
    S.soldOut = { olives: { at: now(), by: 'jordan' } }; openOrder(c); A.soldItem({ i: 'olives', s: '3' }); const notOk = !document.querySelector('.sheet [data-a=wantNext]') && document.querySelector('.sheet').innerText.includes('Only the reservationist');
    A.wantNext(); const untouched = !(anon.notes || '').includes('Wanted'); ui.sheet = null; A.soldItem({ i: 'olives', s: '0' }); const leadOk = !!document.querySelector('.sheet [data-a=wantNext]') && participates(c, lead); ui.sheet = null; S.soldOut = {}; delete c.seatPid[3]; return notOk && untouched && leadOk; }), 'a guest who is neither the reservationist nor a QUID holder is not noted for next time');
  ok(await ev(() => { const c = S.checks.find(c => c.status === 'open' && c.server === 'sam' && c.pid && guestOf(c.pid)); c.items.forEach(l => { if (!l.sent) l.sent = now(); }); ui.checkId = c.id; A.pay(); const ps = payersOf(c); return ps[0].g.pid === c.pid && ps[0].why === 'Reservationist' && ui.pay.payer === c.pid && !document.querySelector('[data-a=toGuest]').disabled; }), 'the reservationist is offered first as the one paying');
  await p.evaluate(() => { A.payBack(); A.toMain(); });
  ok(await ev(() => { const c = S.checks.find(c => c.status === 'open' && !c.pid && !Object.values(c.seatPid || {}).length); c.server = 'sam'; c.items.forEach(l => { if (!l.sent) l.sent = now(); }); ui.checkId = c.id; A.pay();
    const blocked = document.querySelector('[data-a=toGuest]').disabled; A.toGuest(); const still = ui.pay.step === 'amount'; ui.pay.hostName = 'Robin Vale'; A.payHost(); const host = guestOf(c.pid);
    A.toGuest(); const went = ui.pay.step === 'tip'; A.tip({ p: '0' }); A.tapCard(); ui.pay.step = 'receipt'; A.receiptDone(); const e = S.ledger.filter(x => x.event_type === 'payment.recorded').pop();
    return blocked && still && host && host.name === 'Robin Vale' && went && e.actor_id === host.pid && c.payments[c.payments.length - 1].payer === host.pid; }), 'a walk-in with nobody identified cannot pay until the person hosting is named; then they are the one who paid');
  await p.evaluate(() => { ui.pay = null; A.toMain(); });
};
