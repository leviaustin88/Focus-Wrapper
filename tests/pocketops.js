/* POCKET OPS walkthrough: the door, the proof and its change engine worked again by hand, approvals bound to the
   content they saw, the allergen hold, one-act confirmation of what did not change, publication, the print run,
   kits and the register, training made from what changes, the opening gates, the camera and a person, the clock,
   and the ledger.
   Run: node build.mjs && node tests/pocketops.js */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL ' + m); } };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  const file = path.resolve(__dirname, '../pocketops.html');
  await p.goto('file://' + file);
  await p.evaluate(() => localStorage.clear()); await p.reload();
  const tap = async sel => { await p.locator(sel).first().click(); await p.waitForTimeout(40); };
  const ev = (f, a) => p.evaluate(f, a);
  const voice = async where => {
    const t = await p.evaluate(() => document.querySelector('#shell').innerText);
    ok(!/undefined|NaN|\[object|null|Infinity/.test(t), `${where}: stray value in text: ${(t.match(/.{20}(undefined|NaN|\[object|null|Infinity).{20}/) || [''])[0]}`);
    ok(!/!/.test(t), `${where}: exclamation mark`);
    ok(!/\bactually\b|sustainab|regenerat|\bvegan\b|unlock|supercharge|recognis|colour/i.test(t), `${where}: off-voice word`);
    ok(!/%/.test(t), `${where}: percentage`);
    ok(!/ — |^—$|\.\.(?!\.)|····/m.test(t), `${where}: a dash for a value, a double period, or a truncated id: ${(t.match(/.{20}( — |\.\.).{10}/) || [''])[0]}`);
    if (where !== 'ledger') ok(!/plc_|tnt_sample\.|\bper_|\btm\d/.test(t.replace(/tnt_sample · NODE-OPS-001/, '')), `${where}: a raw id where a name belongs`);
  };
  const targets = async where => {
    const small = await p.evaluate(() => [...document.querySelectorAll('button,[role=button]')].filter(e => e.getClientRects().length && !e.closest('.json')).map(e => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'), f = getComputedStyle(e, '::before'); let h = r.height; if (a.content !== 'none' && a.position === 'absolute') h -= 2 * Math.min(0, parseFloat(a.top) || 0); if (f.content !== 'none' && f.position === 'absolute') h = Math.max(h, r.height - 2 * Math.min(0, parseFloat(f.top) || 0)); return { a: e.dataset.a, h }; }).filter(x => x.h < 43.5).map(x => x.a + ':' + Math.round(x.h)));
    ok(small.length === 0, `${where}: tap targets under 44 high: ` + [...new Set(small)].join(' '));
  };
  const look = async where => { await voice(where); await targets(where); };
  const count = type => ev(t => S.ledger.filter(e => e.event_type === t).length, type);
  const signAs = async id => { await ev(() => { if (S.user) A.signout(); ui.sheet = null; }); await tap('[data-a=doorQuid]'); await tap(`[data-a=signin][data-id=${id}]`); await ev(() => hideToast()); };
  const close = () => ev(() => { ui.sheet = null; render(); });

  /* nothing from a client's materials, a vendor or a real floor plan is in the build */
  const html = fs.readFileSync(file, 'utf8');
  const banned = ['Morgan Stanley', '1585', 'Broadway', 'Greenmarket', 'Book Club', 'Creative Studio', 'Command Center', 'The Porch', 'Iron Bistro', 'Midtown Deli', 'Farmer’s Market', "Farmer's Market", 'Market Bar',
    'Clean & Simpl', 'Garden Table', 'Chef’s Showcase', "Chef's Showcase", 'Café XYZ', 'cafexyz', 'Thrive', 'Fauchon', 'A Study in Bloom', 'Elyxair', 'Studio 555', 'Le Petite', 'HYDR8', 'Planet Forward',
    'Sakura', 'Sushi on 3', 'Compass', 'Displays2Go', 'Porch Punch', 'Golden Hour', 'Alex Chen', 'Levi', 'Studio Central', 'Social F+B', 'Jordan', 'Agilysys', 'BrightSign', 'Appspace', 'Samsung', 'Topanga', 'openai'];
  ok(banned.every(w => !html.includes(w)) && !/\bToast\b/.test(html), 'no client, vendor or personal name in the build: ' + banned.filter(w => html.includes(w)).join(', '));

  /* the door */
  await voice('door');
  ok(await p.title() === 'POCKET OPS' && (await p.locator('.door .place').innerText()).trim() === 'POCKET OPS', 'the app is named POCKET OPS on the door and in the title');
  ok((await p.locator('.door .venue').innerText()).includes('the operating environment'), 'the door names the operating environment');
  await tap('[data-a=doorQuid]'); await voice('passkey');
  ok(await p.locator('[data-a=signin]').count() === 6, 'six seats at the door');
  ok(await ev(() => Object.values(STAFF).every(s => /^[A-Z][a-z]+ [A-Z]\.$/.test(s.name)) && TEAM.every(m => /^[A-Z][a-z]+ [A-Z]\.$/.test(m.name))), 'every person carries first name and last initial only');
  ok(await ev(() => TEAM.every(m => Object.keys(m).every(k => ['id', 'name', 'role', 'outlet', 'station', 'start', 'end', 'prof', 'avail', 'pid'].includes(k)))), 'team members carry only the safe fields');
  ok(await ev(() => STAFF.kai.pid === TM.kai.pid), 'Kai’s seat and Kai on the schedule are one person');
  await tap('[data-a=signin][data-id=nadia]'); await ev(() => hideToast());
  ok(await ev(() => S.user === 'nadia' && ui.screen === 'main' && ui.tab === 'proof'), 'the front-of-house manager lands on the proof');
  ok(await ev(() => S.ledger[S.ledger.length - 1].event_type === 'session.started'), 'session.started written');
  const box = async s => p.locator(s).boundingBox();
  const leaf = await box('.k-leaf img'), key = await box('.k-invite'), pearl = await box('.k-pearl'), lotus = await box('.k-lotus');
  ok(Math.round(leaf.x) === 21 && Math.round(leaf.y) === 21 && Math.round(leaf.height) === 34, 'leaf at 21,21, 34 tall');
  ok(Math.round(390 - key.x - key.width) === 21 && (await p.locator('.k-invite').innerText()).trim().toUpperCase() === 'LIBRARY', 'the corner key is Library, top right');
  ok(Math.round(pearl.width) === 34 && Math.round(lotus.width) === 55 && Math.abs((pearl.y + pearl.height / 2) - (lotus.y + lotus.height / 2)) < .6, 'pearl and lotus on one line');
  ok(await p.locator('.k-lotus').getAttribute('aria-label') === 'Ask Pocket Rocket', 'the lotus asks Pocket Rocket');
  ok(await p.locator('.keys > button').count() === 4, 'exactly four keys');

  /* the clock: 4:00 PM, Monday to Thursday, so tomorrow is a weekday */
  ok(await ev(() => { const d = new Date(now()), t = new Date(atH(T(12))); return d.getHours() === 16 && d.getMinutes() < 5 && d.getDay() >= 1 && d.getDay() <= 4 && t.getDay() >= 2 && t.getDay() <= 5; }), 'the demo opens at 4:00 PM on a Monday to Thursday');

  /* the change engine, worked again by hand */
  const st = await ev(() => Object.fromEntries(RELEASES().map(r => [r.m, r.state])));
  ok(st.bowl === 'held' && st.prices === 'ready' && ['fizz', 'reading', 'citrus', 'lunch', 'bistromenu', 'execmenu'].every(m => st[m] === 'pending'), '4:00 PM: the bowl held, the prices approved, six waiting');
  const bowl = await ev(() => { const r = release('bowl'); return { d: r.d, hit: r.hit.map(o => o.k), still: r.still.map(o => o.k), req: r.req.map(q => q.key + (q.ok ? '+' : '-')) }; });
  ok(bowl.d.join() === 'desc,recipe,allergens', 'the bowl: description, recipe and allergens changed, field by field');
  ok(bowl.still.join() === 'forecast,photo' && bowl.hit.length === 8, 'the bowl: eight outputs regenerated, the forecast record and the photograph carried forward');
  ok(bowl.req.join() === 'culinary+,foh-,safety-', 'the bowl: culinary approved, front of house and food safety to come');
  ok(await ev(() => { const r = release('citrus'); return r.classes.join() === 'photo,spelling' && r.req.find(q => q.key === 'spelling').auths.join() === 'foh,editorial' && r.req.find(q => q.key === 'brand').ok; }), 'citrus: a spelling correction (front of house or editorial) and a photograph (brand, given)');
  ok(await ev(() => { const r = release('lunch'); return r.req.map(q => q.key).join() === 'catering' && r.still.map(o => o.k).join() === 'buffet'; }), 'the lunch: a room change needs catering, and the buffet cards stay valid');
  ok(await ev(() => { const r = release('fizz'); return r.hit.length === r.outs.length && r.req.map(q => q.key).sort().join() === 'brand,commercial,culinary,foh,safety'; }), 'the fizz is new: every output made, five authorities');
  ok(await ev(() => release('prices').still.length === 0 && copiesFor('prices', 'shelf', 'k-shelf-03') === 3), 'prices: three strips on each floor, the forecast record reads prices too');
  /* unchanged, counted: every record on every surface and in every print position, less what is regenerated */
  ok(await ev(() => { const s = sections(), tot = sum(Object.values(SURFACES), x => x.recs) + sum(Object.values(PRINTS), x => x.count); return sum(s, x => x.total) === tot && sum(s, x => x.changed + x.unchanged) === tot && s.find(x => x.o === 'bistro').changed === 61; }), 'records: regenerated plus carried forward equals everything, the bistro reprints 60 menus and one board line');

  await look('proof');
  await tap('[data-a=proofSeg][data-v=screens]'); await look('proof screens');
  ok(await ev(() => surfaceState('c-25b').off && surfaceState('m-gg').st.k === 'waiting' && surfaceState('m-gg').st.n.startsWith('Held')), 'screens: the room 25-B display is offline, the greens board held at today’s version');
  await tap('[data-a=proofSeg][data-v=print]'); await look('proof print');
  ok((await p.locator('.scroll').innerText()).includes('held with the grain bowl, not printed'), 'print: the held bowl’s cards are not planned');
  await tap('[data-a=proofSeg][data-v=changes]');
  await ev(() => A.relOpen({ id: 'bowl' })); await p.waitForTimeout(80); await look('release bowl');
  const relT = await p.locator('.sheet').innerText();
  ok(relT.includes('stays on version 4, whole') && /carried forward/i.test(relT) && /Approve as front of house/i.test(relT), 'the bowl’s sheet: held whole, what is carried forward, and the act for this seat');
  ok(await p.locator('.sheet .mk.alg span.on').count() === 4, 'the proof draws the allergen card today (sesame, wheat) and tomorrow (milk, wheat)');
  await close();
  await ev(() => A.relOpen({ id: 'lunch' })); await p.waitForTimeout(80); await look('release lunch');
  const lunT = await p.locator('.sheet').innerText();
  ok(lunT.includes('Reserved, 12:00 to 1:30 PM') && lunT.includes('Available') && !/\.mk[^>]*>[^<]*Lunch buffet/.test(await p.locator('.sheet').innerHTML()), 'the lunch: room displays show only the public line, and the old room reads Available');
  await close();

  /* approvals are bound to what they approved */
  await ev(() => A.approve({ id: 'fizz' }));
  ok(await ev(() => release('fizz').state === 'ready' && S.appr.fizz.find(x => x.auth === 'foh').hash === release('fizz').h), 'the fizz: approved by the front of house against its content');
  await ev(() => { const t = ui.toast; A.approveUndo({ id: 'fizz', ev: S.appr.fizz.find(x => x.auth === 'foh').ev }); });
  ok(await ev(() => release('fizz').state === 'pending') && await count('event.reversed') === 1, 'undo: the approval is reversed by its own event, and the fizz waits again');
  await ev(() => myPending().forEach(r => A.approve({ id: r.m })));
  ok(await ev(() => RELEASES().filter(r => r.state === 'ready').length === 7 && release('bowl').state === 'held'), 'every front-of-house approval given; the bowl still held for food safety');
  ok(await ev(() => release('reading').req.find(q => q.key === 'spelling').ok.auth === 'foh'), 'one approval meets an either-or class');
  /* publication waits for what did not change */
  await ev(() => A.publish());
  ok(await count('release.published') === 0, 'nothing publishes while unchanged records are unconfirmed');
  await ev(() => A.publishAsk()); await p.waitForTimeout(80); await look('publish ask');
  ok(await p.locator('.sheet [data-a=publish]').isDisabled(), 'the publish key waits for the confirmation');
  await tap('.sheet [data-a=confirmAll]');
  ok(await count('group.confirmed') === 6 && await ev(() => unconfirmed().length === 0), 'one act confirms the unchanged records of all six outlets');
  await close();

  /* food safety lifts the hold */
  await signAs('hana');
  ok(await ev(() => ui.tab === 'proof' && myPending().map(r => r.m).join() === 'bowl'), 'the food safety lead lands on the proof with one approval: the bowl');
  await ev(() => A.relOpen({ id: 'bowl' })); await p.waitForTimeout(80); await tap('.sheet [data-a=approve]'); await ev(() => hideToast());
  ok(await ev(() => release('bowl').state === 'ready' && S.appr.bowl.some(x => x.auth === 'safety' && x.by === 'hana')), 'the bowl is verified and approved');

  /* kits: reserve from the register, swap the featured book, and approval is asked again */
  await signAs('ari');
  ok(await ev(() => ui.tab === 'kits'), 'the creative lead lands on Kits');
  await look('kits');
  await ev(() => A.kitOpen({ id: 'reading' })); await p.waitForTimeout(80); await look('kit reading');
  ok(await p.locator('.sheet svg.plan rect.it').count() === 8, 'the reading table’s plan draws its eight positions');
  ok(await ev(() => kitLines('reading').filter(x => x.st === 'missing').map(x => x.n).join() === 'A5 acrylic holders,The featured book'), 'two lines missing: a holder and the featured book');
  await tap('.sheet [data-a=reserve]'); await ev(() => hideToast());
  ok(await ev(() => S.alloc.some(x => x.asset === 'holder-a5-hall' && x.qty === 1) && freeOf('holder-a5-hall') === 0 && reuse().owned === reuse().units), 'the third holder comes from the hall store, and every object is one the building owns');
  const h0 = await ev(() => release('reading').h);
  await tap('.sheet [data-a=swapOpen]'); await look('swap');
  await tap('.sheet [data-a=swapGo][data-v="The Tea Kitchen"]'); await ev(() => hideToast());
  ok(await ev(h0 => { const r = release('reading'); return r.h !== h0 && r.state === 'pending' && r.pending.map(q => q.key).join() === 'foh' && r.req.find(q => q.key === 'foh').stale && !r.firstPass; }, h0), 'the swap changes the content: Ari’s approvals are given again, the front of house’s is asked again');
  ok(await ev(() => kitLines('reading').every(x => x.st !== 'missing')), 'nothing missing from the bill of materials');
  await close();
  await ev(() => { ui.kitSeg = 'assets'; render(); }); await look('assets');
  await ev(() => A.assetOpen({ id: 'holder-a5-hall' })); await p.waitForTimeout(80); await look('asset');
  ok((await p.locator('.sheet .life .on').innerText()).trim().toUpperCase() === 'ALLOCATED', 'the holder’s lifecycle: allocated');
  await close();

  /* training made from what changes: Kai reads, the chef signs the demonstration */
  await signAs('kai');
  ok(await ev(() => ui.tab === 'learn'), 'the juice bar attendant lands on Learn');
  await look('learn kai');
  ok(await p.locator('.card').count() === 1 && (await p.locator('.card h3').innerText()) === 'Pear ginger fizz', 'Kai has one card: the fizz, nothing else');
  await tap('[data-a=cardDone][data-id=d-fizz]'); await ev(() => hideToast());
  ok(await ev(() => !!S.trained['d-fizz:kai']) && await ev(() => S.ledger[S.ledger.length - 1].actor_id === STAFF.kai.pid), 'read, and signed by Kai');
  await signAs('theo');
  await ev(() => A.tab({ t: 'learn' })); await look('learn chef');
  await tap('[data-a=demoSign][data-id=d-fizz][data-p=kai]'); await ev(() => hideToast());
  ok(await count('skill.demonstrated') === 1 && await ev(() => !!S.demos['d-fizz:kai']), 'the chef signs Kai’s demonstration');
  ok(await ev(() => !demosToSign().some(x => x.p.id === 'tom' && trainedBy(x.d, 'tom'))), 'Tom’s waits until Tom has read the card');
  await ev(() => A.cardOpen({ id: 'd-bowl' })); await p.waitForTimeout(80); await look('card');
  await close();

  /* publish */
  await signAs('nadia');
  await ev(() => A.approve({ id: 'reading' })); await ev(() => hideToast());
  ok(await ev(() => readyToPublish().length === 8), 'all eight changes approved');
  await ev(() => A.publishAsk()); await p.waitForTimeout(80); await tap('.sheet [data-a=publish]'); await ev(() => hideToast());
  ok(await count('release.published') === 8 && await ev(() => Object.keys(S.jobs).length === 17), 'eight published, seventeen print jobs queued');
  ok(await ev(() => S.jobs['lunch:fallback:c-25b'] && S.jobs['prices:shelf:k-shelf-03'].copies === 3 && S.jobs['prices:shelf:k-shelf-03'].removes === 3 && S.jobs['reading:pcard:l-read'].removes === 0), 'a room sign queued for the offline screen; three strips in, three out; new program cards take nothing down');
  ok(await count('publication.delivered') === 0 && await ev(() => surfaceState('m-gg').st.k === 'scheduled'), 'before 5:00 PM nothing is delivered: scheduled');
  await ev(() => { ui.proofSeg = 'print'; render(); }); await look('print queued');
  await ev(() => A.tab({ t: 'ready' })); await look('ready before');

  /* tomorrow's opening: what happens in between happens in order */
  await ev(() => A.os()); await look('house');
  await tap('[data-a=skipAsk]'); await look('skip ask'); await tap('[data-a=skipGo]'); await ev(() => hideToast());
  ok(await ev(() => { const d = new Date(now()); return d.getHours() === 6 && d.getMinutes() >= 15 && d.getMinutes() < 20; }), 'the clock is at 6:15 AM');
  ok(await ev(() => S.ledger.every((e, i) => !i || Date.parse(e.occurred_at) >= Date.parse(S.ledger[i - 1].occurred_at))), 'the ledger reads forward in time');
  ok(await ev(() => S.ledger.filter(e => e.event_type === 'publication.delivered').every(e => new Date(e.occurred_at).getHours() === 17)), 'everything delivered at 5:00 PM');
  ok(await ev(() => !S.ledger.some(e => e.event_type === 'publication.acknowledged' && e.payload.destination === 'c-25b') && S.ledger.some(e => e.event_type === 'publication.delivered' && e.payload.destination === 'c-25b')), 'the offline screen: delivered, never acknowledged');
  ok(await ev(() => surfaceState('c-25b').st.k === 'unack' && dexterity()[0][3].startsWith('1 screen delivered and not acknowledged')), 'and never counted as updated');
  ok(await ev(() => S.ledger.filter(e => e.event_type === 'publication.verified').every(e => Date.parse(e.occurred_at) >= atH(T(OUTLETS[e.place_id.split('.')[1]].open)))), 'playback verified only at each outlet’s opening');
  ok(await ev(() => S.jobs['citrus:tent:l-tents'].st === 'installed' && S.jobs['citrus:tent:l-tents'].by === 'Jules B.' && S.jobs['reading:pcard:l-read'].st === 'printed'), 'the lobby’s tents are up by its lead; the reading cards wait for a person');
  ok(await ev(() => S.received && !!S.trained['d-bowl:nia'] && !S.trained['d-bowl:cal']), 'the fizz’s components received; cards read at clock-in, and not before');
  await ev(() => A.tab({ t: 'ready' })); await look('ready opening');

  /* the market: gates first */
  const mk = await ev(() => { const x = outletReady('market'); return { can: x.canRel, gates: x.gates.map(c => c.k + ':' + c.st).join() }; });
  ok(!mk.can && mk.gates === 'menu:ok,safety:due,allergen:due', 'the market cannot be released: controls and allergen cards due');
  await ev(() => A.releaseGo({ id: 'market' }));
  ok(!(await ev(() => S.released.market)), 'a release before the gates pass does nothing');
  await ev(() => A.outletOpen({ id: 'market' })); await p.waitForTimeout(80); await look('outlet market');
  for (const id of ['bowl:pan:m-gg-pan', 'bowl:allergen:m-gg-alg', 'fizz:dish:m-jb-card', 'fizz:allergen:m-jb-alg']) { await tap(`.sheet [data-a=installed][data-id="${id}"]`); await ev(() => hideToast()); }
  await tap('.sheet [data-a=controls]'); await ev(() => hideToast());
  await tap('.sheet [data-a=walk]'); await ev(() => hideToast());
  ok(await ev(() => outletReady('market').canRel), 'installed, recorded and walked: the market’s gates pass');
  await tap('.sheet [data-a=releaseAsk]'); await look('release ask');
  const exc = await ev(() => outletReady('market').exc.map(c => c.k).join());
  await tap('.sheet [data-a=releaseGo]'); await ev(() => hideToast());
  ok(await ev(e => S.released.market && S.released.market.exc.map(c => c.k).join() === e && S.ledger[S.ledger.length - 1].payload.exceptions.join() === e, exc), 'the market released, its exceptions recorded with it: ' + exc);

  /* the lobby: the camera proposes, a person decides */
  await ev(() => A.outletOpen({ id: 'lobby' })); await p.waitForTimeout(80);
  await tap('.sheet [data-a=installed][data-id="reading:pcard:l-read"]'); await ev(() => hideToast());
  ok(await count('install.observed') === 1 && await ev(() => outletReady('lobby').cs.find(c => c.k === 'visual').st === 'due'), 'the installed table is compared with its plan; two differences proposed');
  await look('outlet lobby');
  await tap('.sheet [data-a=vision][data-i="0"][data-v=fixed]'); await tap('.sheet [data-a=vision][data-i="1"][data-v=dismissed]');
  ok(await count('observation.resolved') === 2 && await ev(() => outletReady('lobby').cs.find(c => c.k === 'visual').st === 'ok'), 'one put right, one dismissed, by a person: visual merchandising passes');
  await close();

  /* the served outlets open themselves, in order, as the clock runs */
  await ev(() => { A.skipHour(); A.skipHour(); A.skipHour(); A.skipHour(); A.skipHour(); A.skipHour(); hideToast(); });
  ok(await ev(() => ['bistro', 'conf', 'exec'].every(o => S.released[o] && S.released[o].name === TM[LEADS[o]].name)), 'the bistro, the conference center and executive dining are released by their leads');
  ok(await ev(() => S.jobs['lunch:fallback:c-25b'].st === 'installed' && checks('conf').find(c => c.k === 'screens').st === 'ok'), 'a printed sign stands in for the offline screen');
  ok(await ev(() => S.ledger.every((e, i) => !i || Date.parse(e.occurred_at) >= Date.parse(S.ledger[i - 1].occurred_at))), 'still forward in time');
  ok(await ev(() => dexterity().find(d => d[0] === 'Enjoyment')[4] === 'NOT RECORDED' && dexterity().find(d => d[0] === 'Safety')[2] === 'Passing at every outlet'), 'enjoyment is not recorded; safety is a gate that passes');
  await ev(() => A.tab({ t: 'ready' })); await ev(() => { ui.fold = { dex: true, qa: true, cycle: true, morning: true }; render(); }); await look('ready late morning');

  /* the lotus, the library, you */
  await tap('[data-a=ask]'); await voice('ask');
  for (const q of await ev(() => Object.keys(ASK))) { await ev(k => A.askQ({ q: k }), q); await look('ask ' + q); }
  ok(await ev(() => Object.values(ASK).every(x => x.a().length && x.a().every(r => r.length === 3 && (TAG_TONE[r[2]] !== undefined || ['OBSERVED', 'CALCULATED'].includes(r[2]))))), 'every answer carries a claim tag');
  await close();
  await tap('[data-a=library]'); await ev(() => { ui.fold = { 'lib-m': true, 'lib-s': true, 'lib-p': true, 'lib-c': true, 'lib-f': true }; render(); }); await look('library');
  ok((await p.locator('.sheet').innerText()).includes('S18 · Video wall'), 'the library carries the surface register, S01 to S18');
  await close();
  await tap('[data-a=you]'); await look('you');
  ok((await p.locator('.sheet .quid').innerText()).replace(/\s/g, '').length === 16, 'the QUID shown whole');
  await tap('[data-a=settingsOpen]'); await look('settings');
  await tap('[data-a=pref][data-k=home][data-v=ready]'); await tap('[data-a=look][data-v=pearl]');
  ok(await ev(() => pref('home') === 'ready' && document.documentElement.dataset.look === 'pearl'), 'landing view and the Black Pearl look are kept for the person');
  await close();
  for (const t of ['ready', 'proof', 'kits', 'learn']) { await ev(t => A.tab({ t }), t); await voice(t + ' in pearl'); }

  /* the ledger */
  await ev(() => A.os()); await look('house morning');
  await tap('[data-a=ledgerOpen]'); await voice('ledger');
  await tap('[data-a=verify]');
  ok(await ev(() => ui.verify && ui.verify.ok), 'chain verifies');
  ok(await ev(() => { const j = JSON.stringify(S.ledger); return !Object.values(STAFF).some(s => j.includes(s.name) || j.includes(s.quid)) && !TEAM.some(m => j.includes(m.name)); }), 'no names or QUIDs in the ledger');
  ok(await ev(() => S.ledger.every(e => EV[e.event_type])), 'every event type is declared');
  ok(await ev(() => !JSON.stringify(S).includes('Leadership')), 'no meeting name is stored');

  /* persistence and the restart */
  await p.reload(); await p.waitForTimeout(100);
  ok(await ev(() => S.user === 'nadia' && ui.tab === 'ready' && S.released.market), 'state, sign-in and the landing view survive a reload');
  await ev(() => A.resetDemo()); await p.waitForTimeout(80); await tap('[data-a=resetDemoGo]'); await ev(() => hideToast());
  ok(await ev(() => !Object.keys(S.pub).length && new Date(now()).getHours() === 16 && document.documentElement.dataset.look === 'pearl'), 'restart brings back 4:00 PM and keeps the person’s look');
  await voice('after restart');
  ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));
  console.log(`${n - fails}/${n} passed`);
  await b.close();
  process.exit(fails ? 1 : 0);
})();
