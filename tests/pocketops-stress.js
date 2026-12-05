/* POCKET OPS under other afternoons: nothing approved at all, a late publication with the allergen change never
   verified, a change after publication, every sheet for every seat, every look, and the clock run to lunch.
   Run: node build.mjs && node tests/pocketops-stress.js */
const { chromium } = require('playwright');
const path = require('path');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL ' + m); } };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../pocketops.html'));
  const ev = (f, a) => p.evaluate(f, a);
  const fresh = async id => { await ev(() => localStorage.clear()); await p.reload(); await ev(id => { A.signin({ id }); hideToast(); }, id); };
  const as = id => ev(id => { if (S.user) A.signout(); A.signin({ id }); hideToast(); ui.sheet = null; }, id);
  const voice = async where => {
    const t = await ev(() => document.querySelector('#shell').innerText);
    ok(!/undefined|NaN|\[object|null|Infinity/.test(t), `${where}: stray value: ${(t.match(/.{20}(undefined|NaN|\[object|null|Infinity).{20}/) || [''])[0]}`);
    ok(!/!|%/.test(t), `${where}: exclamation mark or percentage`);
    ok(!/\bactually\b|sustainab|regenerat|\bvegan\b|unlock|supercharge|recognis|colour/i.test(t), `${where}: off-voice word`);
    ok(!/ — |^—$|\.\.(?!\.)/m.test(t), `${where}: a dash for a value or a double period: ${JSON.stringify((t.match(/[^]{0,40}( — |^—$|\.\.(?!\.))[^]{0,20}/m) || [''])[0])}`);
    ok(!/plc_|tnt_sample\.|\bper_|\btm\d/.test(t), `${where}: a raw id`);
  };
  const targets = async where => {
    const small = await ev(() => [...document.querySelectorAll('button')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'), f = getComputedStyle(e, '::before'); let h = r.height; if (a.content !== 'none' && a.position === 'absolute') h -= 2 * Math.min(0, parseFloat(a.top) || 0); if (f.content !== 'none' && f.position === 'absolute') h = Math.max(h, r.height - 2 * Math.min(0, parseFloat(f.top) || 0)); return { a: e.dataset.a, h }; }).filter(x => x.h < 43.5).map(x => x.a + ':' + Math.round(x.h)));
    ok(small.length === 0, `${where}: tap targets under 44: ${[...new Set(small)].join(' ')}`);
  };
  const forward = () => ev(() => S.ledger.every((e, i) => !i || Date.parse(e.occurred_at) >= Date.parse(S.ledger[i - 1].occurred_at)) && verifyChain().ok);
  /* every sheet a seat can open, read for its voice */
  const everySheet = async where => {
    const sheets = await ev(() => [...Object.keys(MASTERS).flatMap(m => [['rel', m], ['kit', m]]), ...OUTLET_IDS.map(o => ['outlet', o]), ...Object.keys(SURFACES).map(d => ['surface', d]), ...DELTAS.map(d => ['card', d.id]), ...Object.keys(ASSETS).map(a => ['asset', a]), ['library', ''], ['you', ''], ['publishAsk', ''], ['skipAsk', '']]);
    for (const [type, id] of sheets) { await ev(([type, id]) => { ui.sheet = { type, id, k: id }; render(); }, [type, id]); await voice(`${where} ${type} ${id}`); }
    await targets(`${where} last sheet`);
    await ev(() => { ui.sheet = null; render(); });
  };
  const tabs = async where => { for (const t of ['ready', 'proof', 'kits', 'learn']) { await ev(t => A.tab({ t }), t); await voice(`${where} ${t}`); await targets(`${where} ${t}`); } };

  /* 1. nothing approved, nothing published: tomorrow opens on today's versions, whole */
  await fresh('priya');
  ok(await ev(() => ui.tab === 'ready' && myPending().length === 0), 'the director lands on Ready and approves nothing on this proof (prices are already approved)');
  await tabs('director 4 PM'); await everySheet('director 4 PM');
  await ev(() => A.skipGo());
  ok(await ev(() => !S.ledger.some(e => /^publication\.|^print\./.test(e.event_type)) && Object.keys(S.jobs).length === 0), 'nothing published: nothing delivered, nothing printed');
  ok(await ev(() => checks('bistro').find(c => c.k === 'menu').st === 'due' && /missed the 5:00 PM publication. Approve and publish before the opening shift at 9:30 AM/.test(checks('bistro').find(c => c.k === 'menu').why)), 'before the bistro’s opening shift its unpublished menu can still go out');
  ok(await ev(() => { const c = checks('market').find(c => c.k === 'menu'); return c.st === 'ok' && /^Not published before the opening shift/.test(c.why) && /Pear ginger fizz does not launch/.test(c.why); }), 'past the market’s opening shift the fizz does not launch, and the menu is accurate on today’s versions');
  ok(await ev(() => surfaceState('m-jb').st.k === 'waiting' && surfaceState('m-jb').st.n === 'Not published, stays on today’s version'), 'the juice board never claims the fizz');
  ok(await ev(() => ['screens', 'signage', 'allergen'].every(k => checks('market').find(c => c.k === k).st === 'ok')), 'the market asks for nothing that is not launching');
  await ev(() => { A.skipHour(); A.skipHour(); A.skipHour(); A.skipHour(); A.skipHour(); A.skipHour(); hideToast(); });
  ok(await ev(() => ['bistro', 'conf', 'exec'].every(o => S.released[o])), 'the served outlets still open, on today’s versions');
  ok(await ev(() => checks('conf').find(c => c.k === 'screens').st === 'ok'), 'the offline room display shows nothing new, so nothing is missing from it');
  ok(await forward(), 'nothing approved: the ledger reads forward and verifies');
  await tabs('director noon'); await everySheet('director noon');

  /* 2. a late publication, the allergen change never verified */
  await fresh('nadia');
  await ev(() => { S.clock.sim0 += 1.5 * HR; render(); });
  await ev(() => { myPending().forEach(r => A.approve({ id: r.m })); A.confirmAll(); A.publish(); hideToast(); });
  ok(await ev(() => release('bowl').state === 'held' && readyToPublish().length === 0 && Object.values(S.pub).length === 7), 'at 5:30 PM seven publish; the bowl stays held');
  await ev(() => render());
  ok(await ev(() => S.ledger.filter(e => e.event_type === 'publication.delivered').every(e => Date.parse(e.occurred_at) >= atH(17.5) - 60000) && S.ledger.some(e => e.event_type === 'publication.delivered')), 'published after 5:00 PM, delivered at once');
  ok(await ev(() => !Object.keys(S.jobs).some(k => k.startsWith('bowl:')) && !S.deliv['bowl:m-gg'] && surfaceState('m-gg').st.k === 'waiting'), 'nothing of the bowl is printed or delivered: the greens board stays on version 4');
  ok(await ev(() => { const r = release('bowl'); return kitLines('bowl').filter(x => x.st === 'held').length >= 5 && !deltaLive(DELTAS.find(d => d.id === 'd-bowl')); }), 'its kit lines and its card are held with it');
  await ev(() => A.skipGo());
  const mk = await ev(() => { const c = checks('market'); return [c.find(x => x.k === 'allergen'), c.find(x => x.k === 'culinary')]; });
  ok(/Grain bowl stays on version 4, whole/.test(mk[0].why) && /makes the grain bowl at version 4/.test(mk[1].why), 'the market: allergen cards and the kitchen stay on the verified version');
  ok(await ev(() => S.trained['d-fizz:tom'] === undefined && !S.trained['d-bowl:nia']), 'nobody is trained on a held change');
  await tabs('nadia held opening'); await everySheet('nadia held opening');
  ok(await forward(), 'late publication: the ledger reads forward and verifies');

  /* 3. a change after publication: approval is asked again and the change goes out again */
  await fresh('nadia');
  await ev(() => { myPending().forEach(r => A.approve({ id: r.m })); A.confirmAll(); A.publish(); hideToast(); });
  await ev(() => { S.clock.sim0 += 1.25 * HR; render(); });
  const h1 = await ev(() => S.deliv['reading:l-feat'] && S.deliv['reading:l-feat'].hash);
  ok(!!h1, 'the reading table is delivered at 5:00 PM');
  await as('ari');
  await ev(() => A.swapGo({ id: 'reading', v: 'Leaf to Cup' }));
  ok(await ev(() => release('reading').state === 'pending' && surfaceState('l-feat').st.k === 'waiting'), 'after the swap the feature screen no longer counts as current');
  ok(await ev(() => !deltaLive(DELTAS.find(d => d.id === 'd-reading'))), 'its card waits for the new approval');
  await as('nadia');
  await ev(() => { A.approve({ id: 'reading' }); A.publish(); hideToast(); render(); });
  ok(await ev(h1 => S.deliv['reading:l-feat'].hash !== h1 && S.deliv['reading:l-feat'].hash === release('reading').h && S.jobs['reading:pcard:l-read'].hash === release('reading').h, h1), 'published again: delivered at once, cards queued again for the new content');
  ok(await ev(() => S.ledger.filter(e => e.event_type === 'release.published' && e.thing_id === 'reading').length === 2), 'two publications of the reading table on the ledger');
  ok(await forward(), 'a change after publication: the ledger reads forward and verifies');

  /* 4. each seat, every view, at 4:00 PM and at opening, in every look */
  for (const id of ['nadia', 'theo', 'hana', 'ari', 'priya', 'kai']) { await fresh(id); await tabs(`${id} 4 PM`); }
  await fresh('nadia'); await ev(() => { myPending().forEach(r => A.approve({ id: r.m })); A.confirmAll(); A.publish(); A.skipGo(); hideToast(); });
  for (const id of ['theo', 'hana', 'ari', 'kai']) { await as(id); await tabs(`${id} opening`); }
  await as('kai'); await everySheet('kai opening');
  ok(await ev(() => !can('publish') && !can('release') && can('install') && !mayInstall(S.jobs['citrus:tent:l-tents']) && mayInstall(S.jobs['fizz:dish:m-jb-card'])), 'Kai installs only in the market hall, and publishes and releases nothing');
  await as('nadia');
  for (const lk of ['day', 'pearl', 'beyond', 'mariana', 'chromium', 'nacre', 'papyrus', 'oldmoney', 'ivory']) { await ev(v => A.look({ v }), lk); for (const t of ['ready', 'proof', 'kits', 'learn']) { await ev(t => A.tab({ t }), t); await voice(`look ${lk} ${t}`); } }

  /* 5. the reservation is undone by its own event, and the register gives the holder back */
  await fresh('ari');
  await ev(() => { A.reserve({ id: 'reading', k: 'holder-a5' }); });
  const evId = await ev(() => S.alloc[S.alloc.length - 1].ev);
  await ev(e => A.reserveUndo({ ev: e }), evId);
  ok(await ev(() => freeOf('holder-a5-hall') === 1 && kitLines('reading').some(x => x.n === 'A5 acrylic holders' && x.st === 'missing') && S.ledger.some(e => e.event_type === 'event.reversed')), 'reserve, then undo: the holder is free again');

  ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));
  console.log(`${n - fails}/${n} passed`);
  await b.close();
  process.exit(fails ? 1 : 0);
})();
