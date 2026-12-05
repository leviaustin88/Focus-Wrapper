/* OUI CHEF walkthrough: the door, the register, production, capacity, recipes, ordering, receiving, waste and the ledger.
   Run: node build.mjs && node tests/ouichef.js */
const { chromium } = require('playwright');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL ' + m); } };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../ouichef.html'));
  await p.evaluate(() => localStorage.clear()); await p.reload();
  const tap = async sel => { await p.locator(sel).first().click(); await p.waitForTimeout(40); };
  const ev = (f, a) => p.evaluate(f, a);
  const voice = async where => {
    const t = await p.evaluate(() => document.querySelector('#shell').innerText);
    ok(!/undefined|NaN|\[object|null|Infinity/.test(t), `${where}: stray value in text: ${(t.match(/.{20}(undefined|NaN|\[object|null|Infinity).{20}/) || [''])[0]}`);
    ok(!/!/.test(t), `${where}: exclamation mark`);
    ok(!/\bactually\b|sustainab|regenerat|\bvegan\b|unlock|supercharge|recognis|colour/i.test(t), `${where}: off-voice word`);
    ok(!/%/.test(t), `${where}: percentage`);
    ok(!/ — |^—$|····/m.test(t), `${where}: a dash standing in for a value, or a truncated id`);
    if (where !== 'ledger') ok(!/plc_|tnt_sample\.|\bper_/.test(t.replace(/tnt_sample · NODE-BOH-000/, '')), `${where}: a raw id where a name belongs`);   // the ledger shows ids by design
  };
  const targets = async where => {
    const small = await p.evaluate(() => [...document.querySelectorAll('button,[role=button]')].filter(e => e.getClientRects().length && !e.closest('.json')).map(e => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'); const ext = a.content !== 'none' && a.position === 'absolute' ? [parseFloat(a.top) || 0, parseFloat(a.left) || 0] : [0, 0]; return { a: e.dataset.a, w: r.width - 2 * Math.min(0, ext[1]), h: r.height - 2 * Math.min(0, ext[0]) }; }).filter(x => x.h < 43.5).map(x => x.a + ':' + Math.round(x.h)));
    ok(small.length === 0, `${where}: tap targets under 44 high: ` + [...new Set(small)].join(' '));
  };
  const last = () => ev(() => S.ledger[S.ledger.length - 1].event_type);
  const has = (type, f = '() => true') => ev(`S.ledger.some(e => e.event_type === '${type}' && (${f})(e))`);
  const signAs = async id => { await ev(() => { if (S.user) A.signout(); ui.sheet = null; }); await tap('[data-a=doorQuid]'); await tap(`[data-a=signin][data-id=${id}]`); await ev(() => hideToast()); };

  /* the door */
  await voice('door');
  ok(await p.title() === 'OUI CHEF' && (await p.locator('.door .place').innerText()).trim() === 'OUI CHEF', 'the app is named OUI CHEF on the door and in the title');
  ok(await p.locator('.k-leaf').count() === 0, 'no corner keys before sign-in');
  ok(await p.locator('.door a.pwlink[href="https://gotquid.com"]').count() === 1, 'Powered by LiQUID on the door');
  ok((await p.locator('.door .venue').innerText()).includes('back of house'), 'the door names the back of house');
  await tap('[data-a=doorQuid]'); await voice('passkey');
  ok(await p.locator('[data-a=signin]').count() === 6, 'six seats at the door');
  ok(await ev(() => Object.values(STAFF).every(s => /^[A-Z][a-z]+ [A-Z]\.$/.test(s.name))), 'staff carry first name and last initial only');
  await tap('[data-a=signin][data-id=ana]'); await ev(() => hideToast());
  ok(await ev(() => S.user === 'ana' && ui.screen === 'main' && ui.tab === 'today'), 'the sous chef lands on Today');
  ok(await last() === 'session.started', 'session.started written');
  /* the frame */
  const box = async s => p.locator(s).boundingBox();
  const leaf = await box('.k-leaf img'), key = await box('.k-invite'), pearl = await box('.k-pearl'), lotus = await box('.k-lotus');
  ok(Math.round(leaf.x) === 21 && Math.round(leaf.y) === 21 && Math.round(leaf.height) === 34, 'leaf at 21,21, 34 tall');
  ok(Math.round(390 - key.x - key.width) === 21 && Math.round(key.height) === 34 && (await p.locator('.k-invite').innerText()).trim().toUpperCase() === 'SCAN', 'the corner key is Scan, top right');
  ok(Math.round(pearl.width) === 34 && Math.round(lotus.width) === 55 && Math.abs((pearl.y + pearl.height / 2) - (lotus.y + lotus.height / 2)) < .6, 'pearl and lotus on one line');
  ok(await p.locator('.k-lotus').getAttribute('aria-label') === 'Ask OUI CHEF', 'the lotus asks OUI CHEF');
  ok(await p.locator('.keys > button').count() === 4, 'exactly four keys');
  await voice('today'); await targets('today');

  /* the register: consequence first, every item with evidence and an act */
  const reg = await ev(() => register().map(i => [i.cls, i.title, i.tag, i.act[0]]));
  const order = reg.map(r => ['safety', 'promise', 'money', 'waste', 'record'].indexOf(r[0]));
  ok(order.every((x, i) => i === 0 || x >= order[i - 1]), 'register ordered by consequence');
  ok(reg.some(r => /hollandaise by 10:00 AM/.test(r[1])) && reg.some(r => /cooling temperature: cooked farro, batch 1/.test(r[1])) && reg.some(r => /Receiving temperature not recorded: eggs/.test(r[1]) && r[2] === 'NOT RECORDED'), 'safety: the hot-held sauce, the cooling log and the missing receiving reading');
  ok(reg.some(r => /South café has not confirmed/.test(r[1])) && reg.some(r => /^Start: roasted vegetables, batches 2 and 3/.test(r[1])), 'promise: the unconfirmed transfer and batches due, grouped');
  ok(reg.some(r => /Blast chiller: more asked than it holds/.test(r[1])), 'promise: the blast chiller booked past its shelves');
  ok(reg.some(r => /orders close today/.test(r[1]) && r[2] === 'FORECAST'), 'money: the day’s orders, tagged as resting on a forecast');
  ok(reg.some(r => /yielded short/.test(r[1])) && reg.some(r => /Collect 6 trays/.test(r[1])) && reg.some(r => /Use mixed berries first/.test(r[1])), 'waste: short yield, trays, berries past best quality');
  ok(reg.some(r => r[0] === 'record' && /version 4, waits for approval/.test(r[1]) && r[2] === 'EXPERIMENTAL'), 'record: the dressing draft, experimental');
  ok(await ev(() => register().every(i => i.why && i.act && A[i.act[0]])), 'every item has its evidence and an act that exists');
  ok(await ev(() => register().filter(mine).length < register().length && !register().filter(mine).some(i => i.cls === 'record')), 'For you narrows to the sous chef’s seat');
  /* set aside, written as a decision, and brought back */
  const firstId = await ev(() => register().filter(mine)[0].id);
  await tap('.row.reg [data-a=regAside]');
  ok(await last() === 'decision.recorded' && await ev(id => !register().some(i => i.id === id), firstId), 'set aside is a decision.recorded and the item leaves');
  await tap('#toast [data-a=regBack]');
  ok(await last() === 'event.reversed' && await ev(id => register().some(i => i.id === id), firstId), 'undo reverses the decision; the item returns');
  /* the cooling log, from the register */
  await p.locator('.row.reg', { hasText: 'cooling temperature: cooked farro' }).locator('.row-main').click(); await voice('temp sheet'); await targets('temp sheet');
  await tap('[data-a=tempSave]');
  ok(await has('temp.logged', "e => e.payload.point === 'cooling' && e.payload.within") && await ev(() => !register().some(i => /cooked farro, batch 1/.test(i.title))), 'cooling temperature logged; the item clears');
  /* the eggs: a late receiving reading, written with its own time */
  await p.locator('.row.reg', { hasText: 'Receiving temperature not recorded' }).locator('.row-main').click(); await voice('lot sheet');
  await tap('.sheet [data-a=tempOpen]'); await tap('[data-a=tempSave]');
  ok(await has('temp.logged', "e => e.payload.point === 'receiving' && e.payload.recorded_late") && await ev(() => !register().some(i => /Receiving temperature not recorded/.test(i.title))), 'a late receiving reading is marked late');
  await ev(() => { ui.sheet = null; render(); });
  /* the transfer the café never confirmed */
  await p.locator('.row.reg', { hasText: 'South café' }).locator('.row-main').click(); await voice('transfer');
  await tap('[data-a=trReceive]');
  ok(await has('transfer.received', 'e => e.payload.by_outlet === false') && await ev(() => S.transfers.every(x => x.received)), 'transfer recorded as received, signed by the sous chef');
  /* the outlets */
  await ev(() => document.querySelector('[data-scroll=main]').scrollTop = 4000);
  await tap('[data-a=outletOpen][data-id=conf]'); await voice('outlet sheet');
  ok((await p.locator('.sheet').innerText()).includes('Banquet event order 2207'), 'the conference lunch says where its number comes from');
  await ev(() => { ui.sheet = null; render(); });

  /* Make: start and finish a batch */
  await tap('[data-a=tab][data-t=make]'); await voice('board'); await targets('board');
  const rv = await ev(() => S.wos.find(w => w.rid === 'roastveg' && w.day === 0).id);
  const peppers0 = await ev(() => onHand('pepper'));
  await p.locator(`[data-a=batchStart][data-id=${rv}]`).first().click();
  ok(await has('batch.started', `e => e.thing_id === '${rv}'`) && await has('lot.transformed', `e => e.thing_id === '${rv}'`), 'batch.started and lot.transformed written');
  ok(await ev(p0 => onHand('pepper') < p0 - 0.5, peppers0), 'starting consumes stock, first expiring first');
  await p.locator(`[data-a=finishOpen][data-id=${rv}]`).first().click(); await voice('finish sheet'); await targets('finish sheet');
  await tap('[data-a=finishQ][data-d="-0.1"]');
  await tap('[data-a=batchDone]');
  ok(await has('batch.completed', `e => e.thing_id === '${rv}' && e.payload.measured < e.payload.planned`), 'batch.completed carries the measured yield');
  ok(await ev(() => ui.sheet && ui.sheet.type === 'temp' && ui.sheet.point === 'cooling'), 'a cooled batch asks for its cooling temperature next');
  await tap('[data-a=tempC][data-d="0.5"]'); await tap('[data-a=tempC][data-d="0.5"]');
  await tap('[data-a=tempSave]');
  ok(await has('control.failed') && await has('hold.placed'), 'over 5 °C writes a failed control and holds the lot');
  await tap('[data-a=woOpen]'); await voice('wo sheet'); await ev(() => { ui.sheet = null; render(); });
  /* capacity, and an added event */
  await tap('[data-a=makeView][data-v=cap]'); await voice('capacity'); await targets('capacity');
  await tap('[data-a=capOpen][data-id=blast]'); await voice('cap sheet');
  ok(await p.locator('.hours > div').count() === 16, 'the blast chiller by the hour, 6 AM to 10 PM');
  ok(await p.locator('.sheet [data-a=floorStep]').count() === 0, 'a sous chef cannot set the floor');
  await tap('.sheet-f [data-a=whatIfOpen], .sh-f [data-a=whatIfOpen]'); await voice('what if'); await targets('what if');
  ok((await p.locator('.sheet .callout').innerText()).includes('earliest it fits today is 2:00 PM'), 'thirty bowls at 12:30 are too late; the earliest fit is named');
  await tap('[data-a=wiSet][data-k=at][data-v="840"]');
  const wos0 = await ev(() => S.wos.length);
  await tap('[data-a=reserve]');
  ok(await has('capacity.reserved') && await ev(w0 => S.wos.length > w0 && S.wos.some(w => w.added), wos0), 'reserved: work orders added to the board, signed');
  ok(await ev(() => S.demand.some(d => d.basis === 'COMMITTED' && /Added by Ana R\./.test(d.origin))), 'the added event is committed demand with who added it');
  await tap('[data-a=makeView][data-v=net]'); await voice('network'); await targets('network');
  await tap('[data-a=makeView][data-v=ird]'); await voice('in-room'); await targets('in-room');
  ok(await ev(() => { const x = irdPromise('benedict', 14); return x.total === Math.max(x.ready, x.runner) + x.travel; }), 'the promise is the later of kitchen and runner, plus the lift');
  await tap('[data-a=irdPromise]'); ok(await last() === 'fulfillment.promised', 'a promise is written');
  await tap('[data-a=traysCollect]');
  ok(await ev(() => S.ledger.filter(e => e.event_type === 'tray.collected').length === 6), 'six trays collected, one event each');

  /* Recipes: the graph */
  await tap('[data-a=tab][data-t=recipes]'); await voice('recipes'); await targets('recipes');
  ok(await ev(() => JSON.stringify(allergenList('bowlplant')) === '["Sesame","Wheat"]' && allergenList('bowl').includes('Milk')), 'the plant-based variant drops the yogurt’s milk and keeps sesame and wheat');
  await tap('[data-a=recipeOpen][data-id=bowlplant]'); await voice('recipe map');
  ok((await p.locator('.page').innerText()).includes('Lemon-tahini dressing › Tahini'), 'allergens carry the path they arrive by');
  ok(await p.locator('.pill', { hasText: 'Swapped in' }).count() === 2, 'the variant shows its two swaps');
  await tap('[data-a=recipeView][data-v=scale]'); await voice('scale'); await targets('scale');
  ok((await p.locator('.callout').innerText()).includes('3 batches'), '120 portions split into three validated batches');
  await ev(() => A.recipeOpen({ id: 'roastchix' })); await tap('[data-a=recipeView][data-v=scale]');
  ok(await p.locator('.ln', { hasText: 'Set by the chef per batch' }).count() === 1, 'salt is set by the chef, never multiplied');
  await tap('[data-a=recipeView][data-v=used]'); await voice('where used');
  await tap('[data-a=recipeBack]');
  await tap('[data-a=recipeList][data-v=mat]'); await voice('materials');
  ok(await ev(() => bestProduct('kale').id === 'kale-b' && money(effCost(PRODUCT['kale-a'])) === '$12.31' && money(effCost(PRODUCT['kale-b'])) === '$10.59'), 'the dearer case is cheaper once trimmed: $12.31 against $10.59 usable');
  await tap('[data-a=matOpen][data-id=kale]'); await voice('material sheet');
  await ev(() => { ui.sheet = null; render(); });

  /* Stock as the sous chef: no approve */
  await tap('[data-a=tab][data-t=stock]'); await voice('order'); await targets('order');
  ok(await p.locator('[data-a=poApprove]').count() === 0, 'a sous chef sees orders but does not approve them');
  await tap('[data-a=reqOpen][data-id=chix]'); await voice('requirement');
  ok(await p.locator('.seq').count() === 8, 'the requirement shows the eight steps of the resolution sequence');
  await ev(() => { ui.sheet = null; render(); });
  for (const v of ['hand', 'recv', 'waste']) { await tap(`[data-a=stockView][data-v=${v}]`); await voice('stock ' + v); await targets('stock ' + v); }

  /* Purchasing: approve, send, receive, refuse */
  await signAs('lena');
  ok(await ev(() => ui.tab === 'stock'), 'purchasing lands on Stock');
  await tap('[data-a=stockView][data-v=order]');
  ok(await ev(() => overLimit(2600) && !overLimit(2400)), 'purchasing approves up to its limit');
  const pkey = await ev(() => proposals()[0].key);
  await tap(`[data-a=poApprove][data-id="${pkey}"]`);
  ok(await last() === 'purchase.approved' && await ev(() => S.pos.some(p => p.state === 'approved')), 'an order is approved, signed');
  await tap('#toast [data-a=poSend]');
  ok(await last() === 'purchase.placed', 'and sent');
  const po = await ev(() => S.pos.find(p => p.sup === 'dairy' && p.state === 'placed' && p.deliverAt < now() + 3 * 3600000).id);
  await ev(id => A.receiveOpen({ id }), po); await voice('receive'); await targets('receive');
  await tap('[data-a=recvLine][data-ok="1"]');
  ok(await has('lot.received', `e => e.payload.purchase === '${po}' && e.payload.reading_c === 3`), 'a cold line accepted with its probe reading');
  for (let i = 0; i < 12; i++) await tap('[data-a=recvC][data-d="0.5"]');
  ok(await p.locator('[data-a=recvLine][data-ok="1"]').count() === 0, 'over the limit, accept is not offered');
  await tap('[data-a=recvLine][data-ok="0"]');
  ok(await has('lot.rejected', `e => e.thing_id === '${po}' && e.payload.reading_c === 9`) && await has('control.failed', 'e => /receiving/.test(e.payload.control)'), 'a refusal writes the reading and a failed control');
  await ev(() => { while (ui.sheet && ui.sheet.type === 'receive') A.recvLine({ ok: '1' }); });

  /* the culinary director: approve the draft, set the house floor */
  await signAs('sofia');
  ok(await ev(() => ui.tab === 'recipes'), 'the director lands on Recipes');
  await ev(() => A.recipeOpen({ id: 'herbdress' })); await tap('[data-a=recipeView][data-v=ver]'); await voice('versions');
  await tap('[data-a=verApprove]');
  ok(await last() === 'recipe.approved' && await ev(() => !register().some(i => i.cls === 'record')), 'version 4 approved; the record item clears');
  await ev(() => A.os()); await voice('house'); await targets('house');
  await tap('[data-a=floorStep][data-k=all][data-d="5"]');
  ok(await last() === 'reserve.changed' && await ev(() => S.floor.all === 15), 'the director raises the house floor');

  /* a cook: waste and a hold are not theirs to place */
  await signAs('theo');
  ok(await ev(() => ui.tab === 'make'), 'a cook lands on Make');
  const hol = await ev(() => S.lots.find(l => l.r === 'hollandaise' && l.state === 'available').id);
  await ev(id => A.lotOpen({ id }), hol); await voice('lot as cook');
  ok(await p.locator('[data-a=lotHold]').count() === 0, 'a cook does not hold lots');
  await tap('[data-a=wasteOpen]'); await tap('[data-a=wasteReason][data-v="Overproduction"]'); await voice('waste sheet'); await targets('waste sheet');
  await tap('[data-a=wasteSave]');
  ok(await has('waste.recorded', `e => e.thing_id === '${hol}' && e.payload.value > 0`), 'waste recorded with its value at cost');

  /* the pearl, the lotus, settings */
  await tap('[data-a=you]'); await voice('you'); await targets('you');
  ok((await p.locator('.sheet .quid').innerText()).replace(/\s/g, '').length === 16, 'the QUID shown whole');
  await tap('[data-a=settingsOpen]'); await voice('settings');
  await tap('[data-a=pref][data-k=board][data-v=kitchen]'); await tap('[data-a=look][data-v=pearl]');
  ok(await ev(() => pref('board') === 'kitchen' && document.documentElement.dataset.look === 'pearl'), 'board grouping and the Black Pearl look are kept for the person');
  await ev(() => { ui.sheet = null; ui.tab = 'make'; ui.makeView = 'board'; render(); }); await voice('board by kitchen');
  await tap('[data-a=ask]'); await voice('ask');
  const qs = await ev(() => Object.keys(ASK));
  for (const q of qs) { await ev(k => A.askQ({ q: k }), q); await voice('ask ' + q); }
  ok(await ev(() => Object.values(ASK).every(x => x.a().every(r => r.length === 3 && TAG_TONE[r[2]] !== undefined || ['OBSERVED', 'CALCULATED'].includes(r[2])))), 'every answer carries a claim tag');
  await ev(() => { ui.sheet = null; render(); });
  await tap('[data-a=scan]'); await voice('scan'); await ev(() => { ui.sheet = null; render(); });

  /* the ledger */
  await ev(() => A.os()); await tap('[data-a=ledgerOpen]'); await voice('ledger');
  await tap('[data-a=verify]');
  ok(await ev(() => ui.verify && ui.verify.ok), 'chain verifies');
  ok(await ev(() => { const j = JSON.stringify(S.ledger); return !Object.values(STAFF).some(s => j.includes(s.name) || j.includes(s.quid)) && !/Sample House|Banquet event order/.test(j); }), 'no names, QUIDs or demand notes in the ledger');
  ok(await ev(() => S.ledger.every(e => EV[e.event_type])), 'every event type is declared');
  /* persistence and the restart */
  await p.reload(); await p.waitForTimeout(100);
  ok(await ev(() => S.user === 'theo' && ui.screen === 'main' && S.ledger.some(e => e.event_type === 'recipe.approved')), 'state and sign-in survive a reload');
  await ev(() => { A.resetDemo(); }); await tap('[data-a=resetDemoGo]');
  ok(await ev(() => !S.ledger.some(e => e.event_type === 'recipe.approved') && S.floor.all === 15 && document.documentElement.dataset.look === 'pearl'), 'restart brings back the morning and keeps the person’s look and the floor');
  await voice('after restart');
  ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));
  console.log(`${n - fails}/${n} passed`);
  await b.close();
  process.exit(fails ? 1 : 0);
})();
