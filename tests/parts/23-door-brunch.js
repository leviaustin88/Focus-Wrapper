/* The door is checked, a club can admit members only, bookings cover every open period first come first served,
   brunch runs heavy on weekends and limited midweek, and all five Lilli styles are there. */
module.exports = async ({ p, ok, tap, ev, voice, as }) => {
  const at = (y, m, d, h, mi) => p.evaluate(([y, m, d, h, mi]) => { S.clock.sim0 = new Date(y, m, d, h, mi).getTime(); S.clock.real0 = Date.now(); ctMemo = null; render(); }, [y, m, d, h, mi]);
  await as('alex'); await at(2026, 11, 3, 19, 7);        // a Thursday
  /* the door, with a human greeting, before any walk-in is seated */
  await p.evaluate(() => { A.toMain(); A.walkinOpen(); A.walkinParty({ n: '3' }); });
  ok(await ev(() => ui.sheet.type === 'doorCheck' && !!document.querySelector('.sheet [data-a=quidOpen][data-mode=door]') && !!document.querySelector('.sheet [data-in=doorName]')), 'a walk-in goes to the door check first: scan their QUID, or name the host');
  await voice('door check');
  ok(await ev(() => { ui.sheet.name = 'Sol'; A.doorHost(); const still = ui.sheet.type === 'doorCheck'; ui.sheet.name = 'Sol Ramos'; A.doorHost(); return still && ui.sheet.type === 'seat' && guestOf(ui.sheet.pid).name === 'Sol Ramos' && ui.sheet.checkpoint.method === 'named'; }), 'the host is named with a first and last name, then the party goes to a table');
  ok(await ev(() => { const t = TABLE_LIST.find(t => !openFor(t.id) && !S.dirty[t.id] && !S.linger[t.id] && t.cap >= 3); A.seatAt({ t: t.id }); const c = openFor(t.id); return c && guestOf(c.pid).name === 'Sol Ramos' && checkpointOf(c).method === 'named' && checkpointOf(c).words === 'Walk-in, host named at the door' && payersOf(c)[0].g.pid === c.pid; }), 'the table is the host’s: the checkpoint says so, and they are the one who pays');
  await p.evaluate(() => { toast('Seated.', 'openCheck', 'Check', 'data-id="0"'); hideToast(); }); await p.waitForTimeout(400);
  ok(await ev(() => { const el = document.getElementById('toast'), b = el.querySelector('button'), r = b.getBoundingClientRect(); return getComputedStyle(el).visibility === 'hidden' && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) !== b; }), 'a toast that has gone takes no taps: its button does not stay over the screen');
  ok(await ev(() => { const t = TABLE_LIST.find(t => !openFor(t.id) && !S.dirty[t.id] && !S.linger[t.id] && t.cap >= 2); A.tableOpen({ t: t.id }); A.seatAt({ t: t.id, kind: 'walkin', party: '2' }); const r = ui.sheet && ui.sheet.type === 'doorCheck' && ui.sheet.next.t === t.id && !openFor(t.id); ui.sheet = null; render(); return r; }), 'seating a walk-in from a table also stops at the door');
  await p.evaluate(() => { A.walkinOpen(); A.walkinParty({ n: '2' }); });
  await tap('.sheet [data-a=quidOpen][data-mode=door]'); await tap('[data-a=quidDemo]'); await tap('[data-a=quidGo]');
  ok(await ev(() => { const s = ui.sheet, e = S.ledger.filter(e => e.event_type === 'door.entered').pop(); return s.type === 'seat' && s.kind === 'walkin' && s.party === 2 && s.checkpoint.method === 'quid' && e.actor_id === s.pid && e.payload.at === 'door'; }), 'a QUID scanned at the door: the guest hosts the party, and the entry is an event');
  await voice('door quid');
  ok(await ev(() => { const t = TABLE_LIST.find(t => !openFor(t.id) && !S.dirty[t.id] && !S.linger[t.id] && t.cap >= 2), pid = ui.sheet.pid; A.seatAt({ t: t.id }); const c = openFor(t.id); return c && c.pid === pid && checkpointOf(c).method === 'quid'; }), 'and the table carries the checkpoint');
  await p.evaluate(() => { ui.sheet = null; render(); });
  /* a members club */
  await as('noor');
  ok(await ev(() => { A.proCh({ c: 'op' }); A.doorPolicySet({ v: 'members' }); const e = S.ledger[S.ledger.length - 1]; return doorPolicy() === 'members' && e.event_type === 'rule.changed' && e.payload.rule === 'door' && document.querySelector('.scroll').innerText.includes('Members club'); }), 'a GM seat makes the house a members club, and that is an event');
  await voice('members door');
  await as('alex');
  ok(await ev(() => { A.toMain(); A.walkinOpen(); A.walkinParty({ n: '2' }); const noName = !document.querySelector('.sheet [data-in=doorName]'); ui.sheet.name = 'Kim Lee'; A.doorHost(); const refused = ui.sheet.type === 'doorCheck'; ui.sheet = null; render(); return noName && refused; }), 'in a members club the door admits by QUID only');
  ok(await ev(() => { A.nrStart(); ui.nr.newName = 'Kim Lee'; ui.nr.newPhone = '5550100'; ui.nr.at = seatMinutes(now()).map(m => dayStart(now()) + m * MIN).find(t => t > now() + 60 * MIN); const n = S.res.length; A.nrSave(); const refused = S.res.length === n; A.toMain(); return refused; }), 'and a booking is made with a member’s QUID');
  await as('noor'); await p.evaluate(() => { A.doorPolicySet({ v: 'open' }); A.opType({ v: 'club' }); });
  ok(await ev(() => { const m = doorPolicy() === 'members'; A.doorPolicySet({ v: 'open' }); A.opType({ v: 'campus' }); S.pro.periods = null; return m; }), 'choosing a private or members club sets the members door');
  await as('sam');
  ok(await ev(() => { const n = S.ledger.length; A.doorPolicySet({ v: 'members' }); return doorPolicy() === 'open' && S.ledger.length === n; }), 'an associate cannot change the door');
  /* bookings cover every open period, first come, first served */
  await as('alex');
  ok(await ev(() => { const wd = seatMinutes(now()), sp = spansOf(now()); return JSON.stringify(sp) === '[[600,660],[1020,1740]]' && wd[0] === 600 && wd.includes(1665) && !wd.includes(1680) && wd.includes(1020) && wd.includes(1380); }), 'on a weekday the house books brunch and dinner through late night; the last seating is 75 minutes before the night ends');
  ok(await ev(() => { const sat = new Date(2026, 11, 5, 12).getTime(), sp = spansOf(sat); return JSON.stringify(sp) === '[[600,900],[1020,1740]]' && periodList(sat).every(p => p.id !== 'lunch') && periodList(sat).find(p => p.id === 'brunch').heavy; }), 'on a weekend brunch runs heavy until 3:00 PM, in place of lunch');
  ok(await ev(() => { const late = slotInfo(dayNoon(now()), 2).find(s => minuteOf(s.at) === 1500); return late && dayKey(late.at) === dayKey(now()) && new Date(late.at).getHours() === 1; }), 'a 1:00 AM late-night booking belongs to the evening before');
  await p.evaluate(() => { A.toMain(); A.tab({ t: 'book' }); A.nrStart(); });
  ok(await ev(() => { const eb = [...document.querySelectorAll('.eyebrow.lh')].map(e => e.textContent); return eb.some(t => t.startsWith('Dinner')) && eb.some(t => t.startsWith('Late night')) && document.querySelector('.scroll').innerText.includes('First come, first served'); }), 'new booking times are grouped by period, and the rule is said: first come, first served');
  await voice('new booking periods');
  await p.evaluate(() => { A.toMain(); A.tab({ t: 'book' }); A.pref({ k: 'pace', v: 'chart' }); A.bookView({ v: 'pace' }); });
  ok(await ev(() => { const chips = [...document.querySelectorAll('[data-a=pacePeriod]')].map(b => b.dataset.v); A.pacePeriod({ v: 'late' }); return chips.join() === 'brunch,dinner,late' && document.querySelectorAll('.pacechart .pb').length === pacing(now(), 'late').length; }), 'the pace chart shows one period at a time');
  await p.evaluate(() => { A.pacePeriod({ v: 'dinner' }); A.pref({ k: 'pace', v: 'words' }); A.bookView({ v: 'list' }); });
  /* brunch: weekends heavy, midweek limited with its own prices */
  await at(2026, 11, 3, 10, 15);
  ok(await ev(() => { const c = S.checks.find(c => c.status === 'open'); c.server = 'alex'; openOrder(c); const keep = [c.pid, c.seatPid]; c.pid = null; c.seatPid = {};
    const n = c.items.length; A.add({ i: 'shakshuka' }); const blocked = c.items.length === n; A.add({ i: 'ftoast' }); const l = c.items.find(x => x.iid === 'ftoast' && !x.sent);
    const r = periodNow().id === 'brunch' && periodNow().limited && programNow().id === 'midbrunch' && blocked && l && l.price === 12 && !document.documentElement.dataset.look; c.items = c.items.filter(x => x.sent); [c.pid, c.seatPid] = keep; return r; }), 'a weekday brunch is limited: the weekend dishes wait, and the midweek ones carry their own prices, with no change of look');
  await at(2026, 11, 5, 11, 30);
  ok(await ev(() => { const c = cur(), keep = [c.pid, c.seatPid]; c.pid = null; c.seatPid = {}; A.add({ i: 'shakshuka' }); A.add({ i: 'ftoast' }); const L = id => c.items.find(x => x.iid === id && !x.sent) || {};
    const r = periodNow().heavy && !programNow() && L('shakshuka').price === 17 && L('ftoast').price === 16; c.items = c.items.filter(x => x.sent); [c.pid, c.seatPid] = keep; return r; }), 'a Saturday brunch is the full menu at its own prices');
  await voice('weekend brunch');
  /* the five Lilli styles, for the house and for a program */
  await as('noor'); await at(2026, 11, 3, 19, 7);
  ok(await ev(() => ['beyond', 'pearl', 'oldmoney', 'ivory', 'mariana'].every(k => LOOKS.some(l => l[0] === k)) && LOOKS.find(l => l[0] === 'oldmoney')[1] === 'Old Money' && LOOKS.find(l => l[0] === 'ivory')[1] === 'Ivory & Champagne'), 'all five Lilli styles are offered: Beyond, Black Pearl, Old Money, Ivory & Champagne, Mariana');
  ok(await ev(() => { A.proCh({ c: 'service' }); A.programSet({ g: 'noshnom', k: 'look', v: 'oldmoney' }); A.lookPreview({ g: 'noshnom' }); const a = document.documentElement.dataset.look; const bg = getComputedStyle(document.body).backgroundColor; A.programSet({ g: 'noshnom', k: 'look', v: 'beyond' }); A.lookPreview({ g: 'noshnom' }); return a === 'oldmoney' && bg === 'rgb(6, 25, 27)'; }), 'a program can wear any of them');
  await voice('program look old money');
  await p.evaluate(() => { A.osOpen(); });
};
