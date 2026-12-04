/* On the floor: asked twice, two tables at once, and sold out with a note for next time. */
module.exports = async ({ p, ok, tap, ev, voice, as }) => {
  await as('sam'); await p.evaluate(() => A.toMain());
  const [a, b] = await ev(() => S.checks.filter(c => c.status === 'open' && c.server === 'sam').map(c => ({ id: c.id, t: c.table })));
  ok(!!a && !!b, 'the server has two tables open');
  /* asked twice */
  ok(await p.evaluate(a => { const ch = checkById(a.id), n0 = (ch.promises || []).filter(x => !x.done).length; A.promise({ id: a.id, k: 'water' }); const pr = ch.promises.find(x => x.kind === 'water' && !x.done); return ch.promises.filter(x => !x.done).length === n0 + 1 && !pr.twice && Math.round((pr.due - pr.at) / MIN) === PROMISES.water[1]; }, a), 'a first ask is a promise with its own window');
  ok(await p.evaluate(a => { const ch = checkById(a.id), pr = ch.promises.find(x => x.kind === 'water' && !x.done), due0 = pr.due, n = ch.promises.length, left = due0 - now(); A.promise({ id: a.id, k: 'water' }); const e = S.ledger[S.ledger.length - 1], up = nextUp(ch);
    return ch.promises.length === n && !!pr.twice && Math.abs((pr.due - now()) - left / 2) < 1500 && e.event_type === 'promise.repeated' && e.payload.kind === 'water' && Math.abs(e.payload.to_sec * 2 - e.payload.from_sec) <= 1 && up.twice === true && up.label === 'Asked twice: water' && up.tone !== 'sage' && paceRows(true)[0].t === a.t; }, a), 'a second ask makes no second promise: it halves what was left, is an event, and goes first');
  ok(await p.evaluate(a => { const n = S.ledger.length; A.promise({ id: a.id, k: 'water' }); return S.ledger.length === n; }, a), 'a third ask changes nothing more');
  await p.evaluate(a => A.stepsOpen({ id: a.id }), a);
  ok(await ev(() => ui.sheet && document.querySelector('.sheet').innerText.includes('Asked twice')), 'asked twice is written out on the table');
  await voice('steps asked twice');
  await tap('.sheet [data-a=askedOnce]');
  ok(await p.evaluate(a => { const ch = checkById(a.id), pr = ch.promises.find(x => x.kind === 'water' && !x.done), e = S.ledger[S.ledger.length - 1]; return !pr.twice && Math.round((pr.due - pr.at) / MIN) === PROMISES.water[1] && e.event_type === 'event.reversed' && askedTwiceTonight() === 0; }, a), 'a slip can be undone: the event is reversed and the window goes back');
  await tap('.sheet [data-a=closeSheet]');
  /* two tables at once */
  ok(await p.evaluate(b => { const before = collision(); A.promise({ id: b.id, k: 'water' }); const c = collision(); return !before && !!c && c.tables.length === 2 && c.tables.includes(b.t) && c.until - c.at <= 2 * MIN && c.at > now(); }, b), 'two tables due inside the same two minutes are found before it happens');
  await p.evaluate(() => { A.toMain(); A.tab({ t: 'floor' }); });
  ok(await p.evaluate(({ a, b }) => { const t = document.querySelector('.callout.amber'); return !!t && t.innerText.includes(String(a.t)) && t.innerText.includes(String(b.t)) && t.innerText.includes('Hand one to the captain') && !!document.querySelector('[data-a=handoffAsk]'); }, { a, b }), 'the floor names both tables and the time, in words');
  await voice('floor collision');
  await tap('[data-a=handoffAsk]');
  ok(await ev(() => { const e = S.ledger[S.ledger.length - 1], n = S.ledger.length; A.handoffAsk(); return S.handoffs.length === 1 && e.event_type === 'handoff.requested' && e.payload.tables.length === 2 && e.actor_id === STAFF.sam.pid && S.ledger.length === n && !document.querySelector('[data-a=handoffAsk]'); }), 'asking the captain is one tap and one event');
  await as('riley'); await p.evaluate(() => { A.toMain(); A.tab({ t: 'floor' }); });
  ok(await ev(() => !document.querySelector('.callout.quiet') && !can('handoff')), 'another associate is not asked');
  await as('jordan'); await p.evaluate(() => { A.toMain(); A.tab({ t: 'floor' }); });
  ok(await ev(() => { const t = document.querySelector('.callout.quiet'); return !!t && t.innerText.includes('Sam asked for a hand') && document.querySelectorAll('.callout.quiet [data-a=pickup]').length === 2; }), 'the captain sees who asked and can take either table');
  await voice('floor hand-off');
  await tap('.callout.quiet [data-a=pickup]');
  ok(await p.evaluate(({ a, b }) => [a, b].filter(x => checkById(x.id).server === 'jordan').length === 1 && handoffs().length === 0, { a, b }), 'taking one table closes the request');
  /* the house count */
  await as('sam');
  ok(await p.evaluate(b => { const ch = checkById(b.id).server === 'sam' ? checkById(b.id) : S.checks.find(c => c.status === 'open' && c.server === 'sam'); const k = (ch.promises || []).find(x => !x.done) ? ch.promises.find(x => !x.done).kind : 'answer'; if (!(ch.promises || []).find(x => !x.done)) A.promise({ id: ch.id, k }); A.promise({ id: ch.id, k }); A.os(); return askedTwiceTonight() === 1 && !document.querySelector('[data-twice]'); }, b), 'an associate does not see the asked-twice count');
  await as('noor');
  ok(await ev(() => { const f = document.querySelector('[data-twice]'); return !!f && f.querySelector('b').textContent === '1'; }), 'a seat sees tonight’s asked-twice moments on the house screen, less the one that was undone');
  await voice('house asked twice');
  /* sold out */
  await as('sam');
  ok(await ev(() => { const n = S.ledger.length; A.soldOutSet({ i: 'oysters', v: '1' }); return !isSoldOut('oysters') && S.ledger.length === n && !can('soldout'); }), 'an associate cannot mark an item sold out');
  await as('jordan');
  const chk = await ev(() => { const c = S.checks.find(c => c.status === 'open' && c.pid && guestOf(c.pid)); return c && { id: c.id, server: c.server, pid: c.pid }; });
  await p.evaluate(chk => { const c = checkById(chk.id); c.server = 'jordan'; openOrder(c); ui.cat = ITEMS.oysters.cat; render(); }, chk);
  await tap('[data-a=soldOutOpen]');
  await p.evaluate(() => A.soldOutCat({ c: ITEMS.oysters.cat }));
  await tap('.sheet [data-a=soldOutSet][data-i=oysters]');
  ok(await ev(() => { const e = S.ledger[S.ledger.length - 1]; return !!isSoldOut('oysters') && e.event_type === 'item.sold_out' && e.thing_id === 'itm_oysters' && document.querySelector('.sheet').innerText.includes('Sold out since'); }), 'a team lead marks an item sold out, and that is an event');
  await voice('sold out sheet'); await tap('.sheet [data-a=closeSheet]');
  ok(await ev(() => { const row = [...document.querySelectorAll('.item.gone')].find(x => x.innerText.includes('Sold out tonight')); return !!row && row.querySelector('[data-a=custom]').disabled; }), 'the item stays on the menu and says sold out tonight');
  await voice('order sold out');
  ok(await p.evaluate(chk => { const c = checkById(chk.id), n = c.items.length; A.add({ i: 'oysters' }); return c.items.length === n && ui.sheet && ui.sheet.type === 'soldItem'; }, chk), 'it cannot be added to an order');
  await p.evaluate(() => A.soldItem({ i: 'oysters', s: '0' }));
  await voice('sold item sheet');
  await tap('.sheet [data-a=wantNext]');
  ok(await p.evaluate(chk => { const g = guestOf(chk.pid), e = S.ledger[S.ledger.length - 1]; return g.notes.includes('Wanted the ' + ITEMS.oysters.n) && g.notes.includes('sold out') && e.event_type === 'preference.captured' && e.actor_id === g.pid && e.payload.reason === 'sold_out' && !JSON.stringify(e.payload).includes(g.name); }, chk), 'the wish is one line on the guest’s own record, and the ledger names nobody');
  ok(await p.evaluate(chk => { const g = guestOf(chk.pid), len = g.notes.length; A.soldItem({ i: 'oysters', s: '0' }); const dis = document.querySelector('.sheet [data-a=wantNext]').disabled; ui.sheet = null; render(); return dis && g.notes.length === len; }, chk), 'and is not written twice');
  ok(await ev(() => { A.soldOutSet({ i: 'oysters', v: '0' }); const e = S.ledger[S.ledger.length - 1]; return !isSoldOut('oysters') && e.event_type === 'item.restored'; }), 'bringing it back is an event too');
  ok(await ev(() => { A.soldOutSet({ i: 'oysters', v: '1' }); A.resetDemoGo(); return !isSoldOut('oysters') && !(S.handoffs || []).length; }), 'a fresh night clears what was sold out');
};
