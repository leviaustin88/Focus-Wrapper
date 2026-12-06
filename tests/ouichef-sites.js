/* OUI CHEF, both sample sites: the hotel's pars, the switch, and the tower's vertical flow, pars, buffers and add-ons.
   Run: node build.mjs && node tests/ouichef-sites.js */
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
    ok(!/ — |^—$|····/m.test(t), `${where}: a dash standing in for a value`);
    ok(!/plc_|tnt_sample\.|\bper_/.test(t), `${where}: a raw id where a name belongs`);
  };
  const targets = async where => {
    const small = await p.evaluate(() => [...document.querySelectorAll('button,[role=button]')].filter(e => e.getClientRects().length && !e.closest('.json')).map(e => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'); const ext = a.content !== 'none' && a.position === 'absolute' ? [parseFloat(a.top) || 0, parseFloat(a.left) || 0] : [0, 0]; return { a: e.dataset.a, w: r.width - 2 * Math.min(0, ext[1]), h: r.height - 2 * Math.min(0, ext[0]) }; }).filter(x => x.h < 43.5).map(x => x.a + ':' + Math.round(x.h)));
    ok(small.length === 0, `${where}: tap targets under 44 high: ` + [...new Set(small)].join(' '));
  };
  const signAs = async id => { await ev(() => { if (S.user) A.signout(); ui.sheet = null; }); await tap('[data-a=doorQuid]'); await tap(`[data-a=signin][data-id=${id}]`); await ev(() => hideToast()); };
  const chain = () => ev(() => verifyChain().ok);
  /* the arithmetic of a par, worked here independently of the app */
  const parsRight = () => ev(() => pars().every(x => {
    const w = x.hist.reduce((s, v, i) => s + v * (i + 1), 0) / (x.hist.length * (x.hist.length + 1) / 2);
    const fc = Math.round(w * PAR.driver.now / PAR.driver.avg);
    return x.fc === fc && x.par === Math.ceil(fc * (1 + S.buffer.all / 100) * (1 + (S.buffer.local[x.outlet] || 0) / 100) - 1e-9);
  }));

  /* ---------- the hotel: pars, and no flow ---------- */
  await signAs('ana');
  ok(await ev(() => SITE_ID === 'hotel' && !FLOW && SITE.makeTabs.map(t => t[0]).join() === 'board,cap,net,ird,pars'), 'the hotel runs by default, with in-room dining and pars and no lift flow');
  ok(await ev(() => !('lift' in ASK) && 'ird' in ASK && 'pars' in ASK), 'the hotel asks about in-room dining and pars, not the lift');
  await ev(() => { ui.tab = 'make'; A.makeView({ v: 'pars' }); }); await voice('hotel pars'); await targets('hotel pars');
  ok(await parsRight(), 'every hotel par is the weighted average, times the driver, times the house buffer, times the outlet buffer, rounded up');
  ok(await ev(() => parsChanged().length === 0 && pars().every(x => x.planned === x.par)), 'tomorrow’s plan opens on the pars');
  ok(await ev(() => !document.querySelector('[data-a=bufStep]')), 'a sous chef sees the buffers but cannot move them');
  await ev(() => A.parOpen({ id: pars()[0].key })); await voice('hotel par sheet'); await targets('hotel par sheet');
  ok(await p.locator('.sheet .weeks > div').count() === 10, 'the par sheet charts eight weeks, the forecast and the par');
  await ev(() => { ui.sheet = null; A.os(); }); await voice('hotel house with sites');
  ok(await p.locator('[data-a=siteOpen][data-v=tower]').count() === 1 && await p.locator('[data-a=siteOpen][data-v=hotel]').count() === 0, 'the house offers the other sample site, not this one');
  const hotelEvents = await ev(() => S.ledger.length);
  await tap('[data-a=siteOpen][data-v=tower]'); await voice('switch sheet'); await targets('switch sheet');
  await Promise.all([p.waitForNavigation(), tap('[data-a=siteGo][data-v=tower]')]); await p.waitForTimeout(150);

  /* ---------- the tower ---------- */
  ok(await ev(() => SITE_ID === 'tower' && VENUE.name === 'Sample Tower' && ui.screen === 'door'), 'the tower opens at its own door');
  ok(await chain(), 'the tower’s chain verifies');
  ok(await ev(() => !S.ird && !('ird' in ASK) && 'lift' in ASK), 'no in-room dining in the tower; it asks about the lift instead');
  ok(await ev(() => !Object.values(RECIPES).some(r => r.sites && !r.sites.includes('tower')) && !RECIPES.benedict && RECIPES.caesar && RECIPES.protbox), 'the tower’s book holds its own recipes and none of the hotel’s');
  ok(await ev(() => Object.values(RECIPES).every(r => !KITCHENS[r.kitchen].protected || r.mto)), 'the protected service kitchen only cooks to order');
  ok(await ev(() => S.wos.every(w => !KITCHENS[w.kitchen].protected)), 'no work order is planned into the protected kitchen');
  ok(await ev(() => Object.keys(MATERIALS).every(m => Object.values(RECIPES).some(r => (r.lines || []).some(l => l.m === m)))), 'every material listed is one a tower recipe uses');
  await signAs('ana');
  ok(await ev(() => S.user === 'ana' && STAFF.ana.role === 'Sous chef · both hubs'), 'roles follow the site');

  /* the lift plan */
  ok(await ev(() => { const rs = liftPlan(0); return rs.length >= 6 && rs.every(r => !r.bad && r.land <= r.landBy); }), 'every run on lift A lands by when it is needed');
  ok(await ev(() => liftPlan(0).every(r => { const ph = phaseAt(minOf(r.depart)); return ph && ph.carts >= r.carts && ph.id !== 'night'; })), 'every run leaves in a phase that lets that many carts ride, and nothing rides up at night');
  ok(await ev(() => { const c = liftPlan(0).cal.slice().sort((a, b) => a.a - b.a); return c.every((x, i) => i === 0 || c[i - 1].b <= x.a); }), 'no two runs share lift A');
  ok(await ev(() => liftPlan(0).every(r => r.carts <= MAX_CARTS && (r.mise ? r.kg <= r.carts * FLOW.cart.kg : r.portions <= r.carts * FLOW.cart.portions))), 'no run carries more carts than a car holds, or more than its carts hold: portions, or for mise en place, kilos');
  ok(await ev(() => liftPlan(0).filter(r => !r.mise && r.at >= FLOW.buildBy && r.at < 14 * 60).every(r => r.landBy <= atMin(0, FLOW.buildBy))), 'lunch is built before demand: it lands by the build time');
  ok(await ev(() => buildShare().planned >= FLOW.buildShare && buildShare().proj >= FLOW.buildShare), 'the build share meets its target, planned and as it runs');
  ok(await ev(() => liftPlan(0).filter(r => !runTr(r)).every(r => runWos(r).every(w => w.due <= r.depart - 9 * MIN))), 'each kitchen’s work is due before its run leaves, not before service');
  ok(await ev(() => { const r = liftPlan(0).find(x => x.mise); return r && r.from === dockKitchen() && runWos(r).every(w => !RECIPES[w.rid].mto); }), 'executive dining gets its mise en place by lift, and cooks to order upstairs');
  ok(await ev(() => !liftPlan(0).some(r => r.outlet === 'market' && R(r.lines[0][0]).kitchen === 'hot')), 'what is made on the market’s own floor does not ride the lift');
  ok(await ev(() => { const x = fitLift([], atMin(0, 12 * 60 + 30), { fromFloor: -1, to: 24, stops: 1, carts: 3 }); const ph = phaseAt(minOf(x.depart)); return !x.bad && ph.carts >= 3 && x.land <= atMin(0, 12 * 60 + 30); }), 'three carts for 12:30 leave before the peak, which takes one at a time');

  /* the register and the run sheet */
  ok(await ev(() => register().some(x => /^Send: the 9:44 AM lift to Market hall/.test(x.title))), 'the register says which run to send next');
  ok(await ev(() => register().some(x => /Micro markets has not confirmed/.test(x.title))), 'the dawn run nobody confirmed is on the register');
  await ev(() => { ui.tab = 'make'; A.makeView({ v: 'flow' }); }); await voice('flow'); await targets('flow');
  ok(await p.locator('.lane i').count() === 6 && await p.locator('.lane .now').count() === 1, 'the day on lift A is drawn by phase, with now marked');
  const market = await ev(() => liftPlan(0).find(r => r.outlet === 'market' && !r.mise).id);
  await ev(id => A.runOpen({ id }), market); await voice('run sheet'); await targets('run sheet');
  ok(await p.locator('.sheet [data-a=runSend]').count() === 0, 'a run is not sent before what it carries is made');
  /* the line makes what the market run carries */
  await ev(id => { const run = runById(id), ids = new Set(run.ds); S.wos.filter(w => w.pegs.some(x => ids.has(x.id))).forEach(w => w.batches.forEach(bt => { if (bt.state === 'planned' || bt.state === 'released') batchStart(w, bt, 'ana', now()); if (bt.state === 'started') batchDone(w, bt, 'ana', now(), bt.q); })); changed(); render(); }, market);
  ok(await ev(id => canSend(runById(id)), market), 'once it is made, the run can be sent');
  await tap('.sheet [data-a=runSend]');
  ok(await ev(id => { const tr = runTr(runById(id)), e = S.ledger[S.ledger.length - 1]; return tr && tr.lift === 'A' && e.event_type === 'transfer.dispatched' && e.actor_id && e.payload.lift === 'A' && e.payload.carts === tr.carts; }, market), 'sending writes a signed transfer on lift A, with its carts');
  ok(await ev(id => !register().some(x => x.id === 'run:' + id) && runState(runById(id))[0].startsWith('Sent'), market), 'a sent run leaves the register and shows as sent');
  await ev(id => A.trOpen({ id: runTr(runById(id)).id }), market); await tap('.sheet [data-a=trReceive]');
  ok(await ev(id => !!runTr(runById(id)).received, market), 'the floor records it as received');

  /* what if, with the lift */
  ok(await ev(() => { const x = whatIf('bowlconf', 30, 14 * 60); return x.lift && !x.lift.bad && ['fits', 'floor'].includes(x.verdict) && x.p.wos.every(w => w.due <= x.lift.depart - 9 * MIN); }), 'an added event is fitted to a lift run, and its work is due before the run');
  await ev(() => { ui.sheet = null; A.whatIfOpen(); A.wiSet({ k: 'at', v: String(14 * 60) }); }); await voice('what if with the lift'); await targets('what if with the lift');
  ok((await p.locator('.sheet').innerText()).includes('Lift A'), 'the what-if sheet shows the lift run it would take');
  await tap('.sheet [data-a=reserve]');
  ok(await ev(() => { const d = S.demand[S.demand.length - 1], r = liftPlan(0).find(x => x.ds.includes(d.id)); return d.at === 14 * 60 && r && !r.bad && r.land <= r.landBy && runWos(r).every(w => w.due <= r.depart - 9 * MIN); }), 'a reserved event gets its own run, and its work is planned back from it');

  /* add-ons */
  ok(await ev(() => { const x = plan([{ day: 0, item: 'caesar', q: 100, at: 15 * 60 }], { net: false }); return ['pshrimp', 'gtofu', 'roastchix'].every(id => x.wos.some(w => w.rid === id)); }), 'add-ons are planned into production at their rate');
  ok(await ev(() => { const a = addAllergens(R('caesar')); return a.find(x => x.a.r === 'pshrimp').al.includes('Crustacean Shellfish') && !allergensOf('caesar')['Crustacean Shellfish'] && a.find(x => x.a.r === 'gtofu').al.includes('Soy'); }), 'an add-on brings its own allergens, never counted as the dish’s');
  ok(await ev(() => usedIn('pshrimp').some(r => r.id === 'caesar')), 'an add-on counts as used in its dish');
  await ev(() => A.recipeOpen({ id: 'caesar' })); await voice('recipe with add-ons'); await targets('recipe with add-ons');
  const rt = await p.locator('#shell').innerText();
  ok(/Add-ons a guest can choose/i.test(rt) && rt.includes('Only with an add-on') && /40\s*OF 100/.test(rt), 'the map shows each add-on with its rate, and the allergens it brings');

  /* pars and buffers */
  await ev(() => { A.recipeBack(); ui.tab = 'make'; A.makeView({ v: 'pars' }); }); await voice('tower pars'); await targets('tower pars');
  ok(await parsRight(), 'every tower par is worked the same way');
  ok(await ev(() => { const x = pars().find(y => y.outlet === 'micro' && y.item === 'wrap'); return x.L === 5 && x.par === Math.ceil(x.fc * 1.1 * 1.05 - 1e-9); }), 'buffers compound: ten and then five is 1.10 × 1.05');
  ok(await ev(() => pars().find(y => y.outlet === 'micro' && y.item === 'wrap').risk === 'stockout'), 'a line that sold out three times is flagged as a stockout risk');
  await ev(() => A.parOpen({ id: pars().find(y => y.L).key })); await voice('tower par sheet');
  ok(await p.locator('.sheet .seq').count() === 6, 'a par with an outlet buffer shows six steps of arithmetic');
  await ev(() => { ui.sheet = null; render(); });
  await signAs('marc');
  await ev(() => { ui.tab = 'make'; ui.makeView = 'pars'; render(); });
  ok(await p.locator('[data-a=bufStep][data-k=all]').count() === 0 && await p.locator('[data-a=bufStep][data-k=micro]').count() === 2, 'the executive chef moves an outlet’s buffer, not the house’s');
  await tap('[data-a=bufStep][data-k=micro][data-d="5"]');
  ok(await ev(() => S.buffer.local.micro === 10 && S.ledger[S.ledger.length - 1].event_type === 'buffer.changed' && S.ledger[S.ledger.length - 1].actor_id), 'a changed buffer is written, signed');
  ok(await ev(() => parsChanged().length === 4 && parsChanged().every(x => x.outlet === 'micro') && register().some(x => x.id.startsWith('pars:'))), 'the micro markets’ four pars now differ from tomorrow’s plan, and the register says so');
  await voice('pars changed');
  const before = await ev(() => ({ wos: S.wos.filter(w => w.day === 1).length, started: S.wos.filter(w => w.day === 1 && w.batches.some(x => x.state !== 'planned')).length }));
  await tap('[data-a=parsSend]');
  ok(await ev(() => parsChanged().length === 0 && pars().every(x => x.planned === x.par)), 'sent: tomorrow’s plan carries the new pars');
  ok(await ev(() => ['par.set', 'workorder.cancelled'].every(t => S.ledger.some(e => e.event_type === t && e.actor_id)) && S.ledger.slice(-40).some(e => e.event_type === 'workorder.planned')), 'the change and the cancelled work are written, signed; the planner writes the new work');
  ok(await ev(() => S.demand.filter(d => d.day === 1).every(d => { const ws = S.wos.filter(w => w.day === 1 && R(w.rid).kind === 'item' && w.pegs.some(x => x.id === d.id)); return R(d.item).mto || d.q <= 0 || ws.length; })), 'every line of tomorrow’s demand is planned again');
  ok(await ev(() => !register().some(x => x.id.startsWith('pars:'))), 'nothing about pars is left on the register');
  await signAs('sofia');
  await ev(() => { ui.tab = 'make'; ui.makeView = 'pars'; render(); });
  await tap('[data-a=bufStep][data-k=all][data-d="-5"]');
  ok(await ev(() => S.buffer.all === 5 && parsChanged().length > 0 && S.ledger[S.ledger.length - 1].payload.scope === 'house'), 'the culinary director moves the house buffer, and every par follows');
  ok(await ev(() => !can('pars')), 'the director sets the buffer; a chef sends the pars');
  ok(await chain(), 'the tower’s chain still verifies');
  ok(await ev(() => { const j = JSON.stringify(S.ledger); return !Object.values(STAFF).some(s => j.includes(s.name) || j.includes(s.quid)); }), 'no names or QUIDs in the tower’s ledger');

  /* ---------- labels, claims, recovery and the bar ---------- */
  await signAs('ana');
  ok(await ev(() => bestProduct('oats').id === 'oats-o' && bestProduct('yogurt').id === 'yogurt-o' && proposals().every(g => g.lines.every(l => !pinned(l.m) || l.p.id === STD[l.m]))), 'the tower buys to its standard: organic where it keeps one, and orders nothing else for those');
  ok(await ev(() => costOf('granolacup') > costCheapest('granolacup') && stdCost('granola') > 0), 'the standard’s cost is counted against the cheapest usable products');
  ok(await ev(() => { const x = claimCheck('granolacup', 'organic'); return x.ok && x.share === 95; }), 'the yogurt cup holds “made with organic ingredients”: 95 of every 100 parts by weight');
  ok(await ev(() => !claimCheck('wrap', 'house').ok && /Flatbread/.test(claimCheck('wrap', 'house').why) && register().some(x => x.id === 'claim:wrap:house' && x.cls === 'record' && x.who.includes('director'))), 'the wrap’s “made in house” fails on its bought flatbread, and the register tells the director');
  ok(await ev(() => claimCheck('scrub', 'upcycled').ok && !claimCheck('croiss', 'upcycled').ok && claimCheck('croiss', 'house').ok), 'upcycled holds only where a recovered input goes in');
  ok(await ev(() => { const x = claimCheck('granolacup', 'organic', { yogurt: 0 }); return !x.ok && x.share === 33 && x.not[0] === 'yogurt'; }), 'conventional yogurt in the cup breaks the claim: 33 of every 100, the heaviest ingredient decides');
  ok(await ev(() => { const it = register().find(x => x.id.startsWith('std:')); const l = it && lotOf(it.act[2]); return l && l.prod === 'yogurt-d' && it.cls === 'promise' && /33 of every 100/.test(it.why); }), 'the substituted conventional yogurt on hand is on the register, with what it would do to the claim');
  ok(await ev(() => { const x = labelOf('granolacup'); return x.ingredients === 'Greek yogurt, blueberries, raspberries, granola (rolled oats, almonds, honey, olive oil)' && x.contains.join() === 'Milk,Tree Nuts' && x.claims.every(c => c.ok) && x.store === 'Keep at 5 °C or colder.' && x.net === '243 g'; }), 'a label reads its ingredients heaviest first, components bracketed, and its allergens, storage and weight off the graph');
  ok(await ev(() => labelOf('croiss').store.startsWith('At room temperature') && labelOf('granola').store === 'Cool and dry, airtight.' && labelOf('croiss').ingredients.startsWith('bread flour, butter')), 'storage follows the recipe, or the graph: room temperature for pastry, dry for granola');
  ok(await ev(() => { const w = S.wos.find(x => x.rid === 'granolacup' && x.batches.some(b => b.state === 'planned' || b.state === 'released')); const b = w.batches.find(x => x.state === 'planned' || x.state === 'released');
    batchStart(w, b, 'ana', now()); batchDone(w, b, 'ana', now(), b.q); const x = labelOf('granolacup', { wo: w.id, b: b.n });
    return x.traced && b.used.some(([id]) => lotOf(id).prod === 'yogurt-d') && !x.claims.find(c => c.c === 'organic').ok && x.claims.find(c => c.c === 'house').ok && x.code === w.id + '-' + b.n; }), 'a batch made from the conventional tub is traced through its lots, and its label drops the organic claim');
  ok(await ev(() => { const l = S.lots.find(x => x.r && x.from && x.from.length); return l && l.from.every(([id, q]) => lotOf(id) && q > 0) && labelOf(l.r, { lot: l.id }).traced; }), 'a made lot records the lots it was made from');
  await ev(() => { ui.sheet = null; A.recipeOpen({ id: 'granolacup' }); }); await voice('recipe with claims'); await targets('recipe with claims');
  ok(await p.locator('text=What its label claims').count() === 1 && await p.locator('text=The house standard costs').count() === 1, 'the recipe shows its claims, checked, and what the standard costs');
  await tap('[data-a=labelOpen]'); await voice('label sheet'); await targets('label sheet');
  ok(await p.locator('.sheet .lbl-cl span').count() === 2 && await p.locator('.sheet .lbl').count() === 1, 'the label prints both claims that hold');
  await ev(() => { window.print = () => { window.__printed = document.body.classList.contains('print-label'); }; }); await tap('[data-a=labelPrint]');
  ok(await ev(() => window.__printed === true), 'print sends the label alone to the printer');
  await ev(() => { ui.sheet = null; A.recipeOpen({ id: 'wrap' }); A.labelOpen({ id: 'wrap' }); }); await voice('label without its claim');
  ok(await p.locator('.sheet .lbl-cl').count() === 0 && await p.locator('.sheet .rule:has-text("Not printed")').count() === 1, 'the wrap’s label prints without the claim the graph refuses, and says why');
  await ev(() => { ui.sheet = null; A.recipeOpen({ id: 'scrub' }); }); await voice('non-food recipe'); await targets('non-food recipe');
  await ev(() => A.labelOpen({ id: 'scrub' })); await voice('non-food label');
  ok(await p.locator('.sheet .lbl-w').count() === 1 && !(await p.locator('.sheet .lbl').innerText()).includes('Contains:') && (await p.locator('.sheet .lbl').innerText()).includes('14 days after'), 'the scrub’s label says it is not food, lists no allergens, and keeps 14 days');
  ok(await ev(() => { try { checkFood({ x: { n: 'Test bowl', kitchen: 'cold', lines: [{ m: 'grounds', q: 1 }] } }); return false; } catch (e) { return /is food and would take Spent coffee grounds/.test(e.message); } }), 'nothing that is not food can go into food: refused at load');
  ok(await ev(() => { try { checkFood({ x: { n: 'Test jam', kitchen: 'recovery', lines: [] } }); return false; } catch (e) { return /not a food kitchen/.test(e.message); } }), 'no food is made in the recovery room: refused at load');
  ok(await ev(() => { try { checkFood({ x: { n: 'Test scrub', kitchen: 'cold', nonfood: true, lines: [] } }); return false; } catch (e) { return /a food kitchen/.test(e.message); } }), 'nothing that is not food is made in a food kitchen: refused at load');
  ok(await ev(() => dockKitchen() === 'cold' && Object.values(RECIPES).filter(r => r.nonfood).map(r => r.id).join() === 'scrub'), 'the dock is still the cold hub; the recovery room makes only the scrub');
  ok(await ev(() => requirements().every(x => !MATERIALS[x.m].recovered) && proposals().every(g => g.sup !== 'recovered')), 'grounds are never ordered: the building supplies them');
  ok(await ev(() => S.wos.some(w => w.rid === 'scrub' && w.kitchen === 'recovery') && liftPlan(0).some(r => r.from === 'recovery' && r.outlet === 'lobby')), 'the scrub is planned in the recovery room and rides lift A to the lobby shelf');
  const r0 = await ev(() => S.recovered.length);
  await ev(() => { ui.sheet = null; A.tab({ t: 'make' }); A.makeView({ v: 'flow' }); });
  ok(await p.locator('[data-a=recoverOpen]').count() === 1, 'lift B’s list carries the grounds coming down');
  await tap('[data-a=recoverOpen]'); await voice('grounds sheet'); await targets('grounds sheet');
  await tap('[data-a=recoverGo]');
  { const n0 = errs.length; await ev(() => { ui.sheet = null; A.recipeOpen({ id: 'cooler' }); ui.recipeView = 'scale'; render(); }); await p.waitForTimeout(100);
    ok(errs.length === n0 && await ev(() => /Make/.test(document.body.innerText)), 'a drink made to order scales on its own, with no outlet to ride to'); await ev(() => { ui.recipeView = 'map'; go('main'); }); }
  ok(await ev(() => !ui.sheet && !document.querySelector('#sheet').classList.contains('open') && !document.querySelector('[data-a=recoverStep]')), 'recording the grounds closes their sheet, so nothing on it can be tapped again');
  ok(await ev(n0 => { const x = S.recovered[S.recovered.length - 1], l = lotOf(x.id), e = S.ledger[S.ledger.length - 1]; return S.recovered.length === n0 + 1 && x.kg === 1.5 && l.m === 'grounds' && l.place === KITCHENS.recovery.place && e.event_type === 'lot.recovered' && e.actor_id === STAFF.ana.pid && !!EV['lot.recovered']; }, r0), 'grounds recorded: a lot in the recovery room, written as lot.recovered, signed');
  await ev(() => { A.tab({ t: 'stock' }); ui.stockView = 'waste'; render(); }); await voice('waste with recovery');
  ok(await p.locator('text=Kept out of waste').count() === 1, 'the waste view counts what was kept out of the bin');
  ok(await ev(() => { const run = liftPlan(0).find(r => r.mise && r.outlet === 'market'); return run && ['spritz', 'cooler'].every(i => run.lines.some(x => x[0] === i)) && R('spritz').mto && KITCHENS[R('spritz').kitchen].floor === OUTLETS.market.floor; }), 'the bar builds to order on its own floor; its components ride up as one mise en place run');
  ok(await ev(() => S.wos.some(w => w.rid === 'whitetea' && w.day === 1 && w.batches[0].start < atMin(1, 0))), 'tomorrow’s cold-brewed tea starts the day before: it steeps eight hours');
  ok(await ev(() => ['spritz', 'cooler'].every(id => R(id).steps.length === 5 && R(id).std.holds.length && R(id).std.breaks.length && R(id).std.say)), 'each drink carries a five-step build, what holds it, what breaks it, and what to say');
  await ev(() => { ui.sheet = null; A.recipeOpen({ id: 'spritz' }); }); await voice('drink recipe'); await targets('drink recipe');
  ok(await p.locator('.rule b:text-is("Breaks it")').count() === 1 && await p.locator('[data-a=labelOpen]').count() === 0, 'the drink’s page shows what breaks it; made to order, it has no label');
  ok(await chain(), 'the tower’s chain verifies after labels and recovery');
  await ev(() => A.recipeBack());

  /* the food hall: concepts, channels, order ahead against its pace, the pickup shelf, setups, the shelf's theme, the build rule, infused water */
  ok(await ev(() => !!HALL && SITE.makeTabs.some(t => t[0] === 'hall') && Object.keys(HALL.concepts).length === 5 && HALL.dayparts.length === 3), 'the tower’s market hall runs as a food hall: five concepts, three dayparts, its own tab');
  ok(await ev(() => Object.values(HALL.concepts).every(c => c.items.every(id => R(id) && (SERVED_AT[id] || []).includes(HALL.outlet)))), 'every concept serves only what the hall can sell');
  ok(await ev(() => hallDemand(0).every(d => CHANNELS[chOf(d)]) && hallDemand(0).some(d => d.ch === 'ahead') && hallDemand(0).some(d => chOf(d) === 'cater') && hallDemand(0).some(d => chOf(d) === 'walkin')), 'each line of the hall’s day says how it was ordered: walk-in, ahead, or catering');
  /* the pace, worked here from the curve, independently of the app */
  const paceRight = () => ev(() => aheadLines().every(d => {
    const m = minOf(now()), c = HALL.ahead.curve; let share = 0;
    for (let i = 1; i < c.length; i++) if (m <= c[i][0]) { const [a0, s0] = c[i - 1], [a1, s1] = c[i]; share = m <= a0 ? s0 : s0 + (s1 - s0) * (m - a0) / (a1 - a0); break; } else share = c[i][1];
    if (m <= c[0][0]) share = c[0][1];
    const got = aheadIn(d).length, x = paceOf(d);
    return x.got === got && x.share === Math.floor(share) && (share >= 100 ? x.proj === got : share < 15 || got < 3 ? x.proj == null : x.proj === Math.ceil(got / (share / 100) - 1e-9));
  }));
  ok(await paceRight(), 'each order-ahead line points where its orders so far, against the usual share by now, say it will land');
  ok(await ev(() => { const s = Object.fromEntries(aheadLines().map(d => [d.item, paceOf(d).state])); return s.ricebowl === 'ahead' && s.bowl === 'on' && s.caesar === 'on'; }), 'shrimp rice bowls run ahead; grain bowls and caesars are on pace');
  ok(await ev(() => { const d = aheadLines().find(x => x.item === 'ricebowl'), x = raiseCheck(d, paceOf(d).raise); return x.verdict === 'fits' && x.by > now() && register().some(i => i.id.startsWith('pace:' + d.id) && i.cls === 'promise' && /^Raise the order-ahead plan for shrimp rice bowls by \d/.test(i.title)); }), 'the register asks for the raise while the hubs can still make it, by the time the first work must start');
  ok(await ev(() => { const xs = aheadLines().flatMap(aheadIn), sl = aheadSlots(); return xs.every(o => sl.includes(o.slot)) && slotLoad().every(x => x.n <= x.cubbies); }), 'every order ahead holds a pickup slot, and no slot holds more than its cubbies');
  ok(await ev(() => liftPlan(0).every(r => !r.lines.some(x => x[0] === 'fruitboat')) && S.wos.some(w => w.rid === 'fruitboat' && w.kitchen === 'hall')), 'fruit boats are made on the hall’s own floor and never ride the lift');
  await ev(() => { ui.sheet = null; A.tab({ t: 'make' }); A.makeView({ v: 'hall' }); }); await voice('hall'); await targets('hall');
  ok(await p.locator('.hours > div').count() === await ev(() => aheadSlots().length) && await p.locator('[data-a=stationOpen]').count() === 6 && await p.locator('[data-a=paceOpen]').count() === 3, 'the hall view shows every concept and the shelf, each order-ahead line, and the pickup shelf by slot');
  ok(await ev(() => { const cl = conceptLoad(), t = Object.values(cl.out).reduce((a, o) => a + equipMin(o), 0) + equipMin(cl.rest); return Math.abs(t - Object.entries(cl.tot).filter(([k]) => k !== 'cooks').reduce((a, [, v]) => a + v, 0)) < 0.5; }), 'kitchen time by concept adds back up to every equipment minute of the day');
  /* a cook can sign a setup, not raise a plan */
  await signAs('theo');
  await ev(() => { ui.sheet = null; A.tab({ t: 'make' }); A.makeView({ v: 'hall' }); A.paceOpen({ id: aheadLines().find(x => x.item === 'ricebowl').id }); });
  ok(await p.locator('[data-a=paceRaise]').count() === 0 && await ev(() => !can('demand') && !can('theme')), 'a line cook sees the pace but cannot raise or cap it');
  await ev(() => { ui.sheet = null; A.stationOpen({ id: 'rice' }); }); await voice('station sheet'); await targets('station sheet');
  ok(await p.locator('.sh-f button[disabled]').count() === 1 && await p.locator('[data-a=stationSign]').count() === 0, 'a setup cannot be signed until every check is ticked');
  for (let i = 0; i < await p.locator('[data-a=stationTick]').count(); i++) await tap(`[data-a=stationTick][data-i="${i}"]`);
  await tap('[data-a=stationSign]');
  ok(await ev(() => { const x = S.stations.rice, e = S.ledger[S.ledger.length - 1]; return isSet('rice') && x.by === 'theo' && e.event_type === 'station.opened' && e.actor_id === STAFF.theo.pid && !!EV['station.opened']; }), 'the rice station signed set by the cook, written as station.opened');
  /* the sous chef raises the plan */
  await signAs('ana');
  const raised = await ev(() => { const d = aheadLines().find(x => x.item === 'ricebowl'); return { id: d.id, q: d.q, proj: paceOf(d).proj, wos: S.wos.length, short: requirements().filter(x => x.short > 1e-6).map(x => x.m).sort().join() }; });
  await ev(id => { ui.sheet = null; A.tab({ t: 'make' }); A.makeView({ v: 'hall' }); A.paceOpen({ id }); }, raised.id); await voice('pace sheet'); await targets('pace sheet');
  await tap('[data-a=paceRaise]');
  ok(await ev(r0 => { const d = S.demand.find(x => x.id === r0.id), e = S.ledger[S.ledger.length - 1], add = S.wos.slice(r0.wos); return d.q === r0.proj && d.raised.from === r0.q && add.length && add.every(w => w.added && w.pegs.some(x => x.id === d.id)) && e.event_type === 'demand.revised' && e.payload.from === r0.q && e.payload.to === r0.proj && e.actor_id === STAFF.ana.pid; }, raised), 'the raise lifts the plan to where it points, adds its work orders pegged to the line, and is written as demand.revised');
  ok(await ev(r0 => !register().some(i => i.id.startsWith('pace:' + r0.id)) && requirements().filter(x => x.short > 1e-6).map(x => x.m).sort().join() === r0.short, raised), 'once raised, the register lets it go, and the raise leaves nothing short that was not short before');
  /* the cookbook shelf's theme */
  ok(await ev(() => themeDue() && register().some(i => i.id.startsWith('theme:') && i.cls === 'record')), 'a new month with last month’s theme on the shelf is on the register');
  await ev(() => { ui.sheet = null; A.stationOpen({ id: 'shelf' }); }); await voice('shelf sheet'); await targets('shelf sheet');
  await tap('[data-a=themeNext]');
  ok(await ev(() => S.theme.i === 1 && !themeDue() && S.ledger[S.ledger.length - 1].event_type === 'theme.changed' && !register().some(i => i.id.startsWith('theme:'))), 'the theme changes to the next in the year’s turn, written as theme.changed');
  /* the fruit boat's build rule, read from the recipe */
  ok(await ev(() => { const b = buildCheck('fruitboat'); return b.ok && b.rows.length === 4 && b.rows[0].have.length === 2 && b.opt[0].have.length === 1; }), 'the fruit boat holds its build: two primary fruits, an accent, a herb, a flower, and the citrus mist');
  ok(await ev(() => { const r = R('fruitboat'), L = r.lines; try { r.lines = L.filter(l => l.m !== 'mint'); const a = buildCheck('fruitboat'); r.lines = L.map(l => l.m === 'borange' ? { ...l, q: 0.09 } : l); const b = buildCheck('fruitboat'); return !a.ok && /Herb/.test(a.why) && !b.ok && /too much for an accent/.test(b.why); } finally { r.lines = L; } }), 'a boat without its herb, or with an accent as heavy as a primary, breaks the build');
  await ev(() => { ui.sheet = null; A.recipeOpen({ id: 'fruitboat' }); }); await voice('fruit boat recipe');
  ok(await p.locator('.eyebrow:text-is("The build rule")').count() === 1, 'the fruit boat’s page shows its build rule');
  /* infused water: frozen blocks from a concentrate, dispensers built the same day */
  ok(await ev(() => { const w = S.wos.find(x => x.rid === 'concmint' && (x.day === 0 || x.day === 1)); return R('concmint').u === 'ea' && R('concmint').life[0] >= 720 && (!w || w.batches[0].start < atMin(1, 0)); }), 'the concentrate is frozen in blocks, kept for days, and steeped the day before it is needed');
  ok(await ev(() => { const r = R('water'), l = labelOf('water'); return r.steps.length === 5 && r.std.holds.length && r.std.breaks.length && !r.std.say && /^filtered water/i.test(l.ingredients) && l.net === '7.6 L'; }), 'a dispenser carries its build and standard, and its label leads with the water');
  ok(await chain(), 'the tower’s chain verifies after the hall');
  await ev(() => A.recipeBack());

  /* the ask */
  for (const q of await ev(() => Object.keys(ASK))) { await ev(k => { ui.sheet = null; A.ask(); A.askQ({ q: k }); }, q); await voice('tower ask ' + q); }
  ok(await ev(() => Object.values(ASK).every(x => x.a().every(r => r.length === 3 && ['OBSERVED', 'CALCULATED', 'FORECAST', 'VALIDATED', 'COMMITTED', 'EXPERIMENTAL', 'NOT RECORDED'].includes(r[2])))), 'every tower answer carries a claim tag');

  /* back to the hotel: each site keeps its own record */
  await ev(() => { ui.sheet = null; A.os(); A.siteOpen({ v: 'hotel' }); });
  await Promise.all([p.waitForNavigation(), tap('[data-a=siteGo][data-v=hotel]')]); await p.waitForTimeout(150);
  ok(await ev(n0 => SITE_ID === 'hotel' && S.user === 'ana' && S.ledger.length === n0 && verifyChain().ok, hotelEvents), 'the hotel comes back as it was left, signed in, its chain intact');
  await voice('hotel again');
  ok(await ev(() => bestProduct('oats').id === 'oats-y' && !SITE.claims && !MATERIALS.grounds && !PRODUCT['oats-o'] && !('claims' in ASK) && !register().some(x => /^(claim|std):/.test(x.id)) && labelOf('bowlconf').claims.length === 0), 'the hotel is untouched: cheapest supply, no claims, no recovery');
  ok(await ev(() => !HALL && !SITE.makeTabs.some(t => t[0] === 'hall') && !('ahead' in ASK) && !register().some(x => /^(pace|setup|theme|build):/.test(x.id))), 'the hotel has no food hall: no hall tab, no order-ahead pace, no setups');
  await ev(() => { ui.sheet = null; A.recipeOpen({ id: 'benedict' }); A.recipeOpen({ id: 'brioche' }); A.labelOpen({ id: 'brioche' }); }); await voice('hotel label'); await targets('hotel label');

  ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));
  console.log(`${n - fails}/${n} passed`);
  await b.close();
  process.exit(fails ? 1 : 0);
})();
