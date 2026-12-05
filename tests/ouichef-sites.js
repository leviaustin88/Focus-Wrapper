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
  ok(await ev(() => liftPlan(0).every(r => r.carts <= MAX_CARTS && r.portions <= r.carts * FLOW.cart.portions)), 'no run carries more carts than a car holds, or more than its carts hold');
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

  /* the ask */
  for (const q of await ev(() => Object.keys(ASK))) { await ev(k => { ui.sheet = null; A.ask(); A.askQ({ q: k }); }, q); await voice('tower ask ' + q); }
  ok(await ev(() => Object.values(ASK).every(x => x.a().every(r => r.length === 3 && ['OBSERVED', 'CALCULATED', 'FORECAST', 'VALIDATED', 'COMMITTED', 'EXPERIMENTAL', 'NOT RECORDED'].includes(r[2])))), 'every tower answer carries a claim tag');

  /* back to the hotel: each site keeps its own record */
  await ev(() => { ui.sheet = null; A.os(); A.siteOpen({ v: 'hotel' }); });
  await Promise.all([p.waitForNavigation(), tap('[data-a=siteGo][data-v=hotel]')]); await p.waitForTimeout(150);
  ok(await ev(n0 => SITE_ID === 'hotel' && S.user === 'ana' && S.ledger.length === n0 && verifyChain().ok, hotelEvents), 'the hotel comes back as it was left, signed in, its chain intact');
  await voice('hotel again');

  ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));
  console.log(`${n - fails}/${n} passed`);
  await b.close();
  process.exit(fails ? 1 : 0);
})();
