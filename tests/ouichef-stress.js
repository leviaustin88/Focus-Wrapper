/* OUI CHEF stress: random taps in every seat, then the invariants. Run: node build.mjs && node tests/ouichef-stress.js [hotel|tower] */
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  /* VIEW=1180x820 runs it at another size, such as a tablet or a desktop; a phone by default */
  const VIEW = process.env.VIEW && process.env.VIEW.split('x').map(Number);
  const p = await (await b.newContext(VIEW ? { viewport: { width: VIEW[0], height: VIEW[1] }, hasTouch: true, deviceScaleFactor: 1 } : { ...devices['iPhone 13'], deviceScaleFactor: 1 })).newPage();
  const errs = new Map();
  let last = '', bad = 0;
  p.on('pageerror', e => { const k = e.message + ' @ ' + last; errs.set(k, (errs.get(k) || 0) + 1); });
  await p.goto('file://' + require('path').resolve(__dirname, '../ouichef.html'));
  const site = process.argv[2] || 'hotel';
  await p.evaluate(s => { localStorage.clear(); localStorage.setItem('ouichef.site', s); }, site); await p.reload();
  if (await p.evaluate(() => SITE_ID) !== site) { console.log('site did not load: ' + site); process.exit(1); }
  for (const who of ['ana', 'theo', 'lena', 'marc', 'sofia', 'june']) {
    await p.evaluate(who => { if (S.user) A.signout(); A.signin({ id: who }); }, who);
    const overflow = new Set(); let shift = 0;
    for (let i = 0; i < 900; i++) {
      last = await p.evaluate(i => {
        const skip = ['signout', 'resetDemo', 'resetDemoGo', 'ledgerCopy', 'doorQuid', 'doorNone', 'doorHow', 'signin', 'siteGo'];
        const els = [...document.querySelectorAll('[data-a]')].filter(e => !e.disabled && !skip.includes(e.dataset.a) && e.getClientRects().length);
        const inSheet = els.filter(e => e.closest('.sheet'));
        let pool = inSheet.length && Math.random() < .85 ? inSheet : els;
        const notClose = pool.filter(e => !['closeSheet', 'osBack', 'os', 'you', 'ask', 'scan', 'recipeBack'].includes(e.dataset.a));
        if (notClose.length && Math.random() < .85) pool = notClose;
        if (!pool.length) { ui.sheet = null; ui.screen = 'main'; render(); return 'none'; }
        const el = pool[Math.floor(Math.random() * pool.length)];
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        return ui.screen + '/' + (ui.sheet ? ui.sheet.type : ui.tab) + ' ' + el.dataset.a + JSON.stringify({ ...el.dataset });
      }, i);
      if (i % 7 === 0) {
        const m = await p.evaluate(() => {
          const sh = document.querySelector('#shell'), ap = document.querySelector('#app'), t = document.querySelector('#shell').innerText;
          const wide = [...document.querySelectorAll('.scroll,.sh-b')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => ui.screen + '/' + (ui.sheet ? ui.sheet.type : ui.tab) + ':' + e.className);
          const stray = /undefined|NaN|\[object|Infinity/.test(t) ? (t.match(/.{30}(undefined|NaN|\[object|Infinity).{20}/) || [''])[0] : '';
          return { shift: sh.scrollTop + sh.scrollLeft + ap.scrollTop + ap.scrollLeft, wide, stray };
        });
        shift += m.shift; m.wide.forEach(w => overflow.add(w));
        if (m.stray) { bad++; console.log('stray text at', last, ':', m.stray); }
      }
      if (i % 5 === 0) await p.waitForTimeout(1);
    }
    await p.waitForTimeout(300);
    const st = await p.evaluate(() => ({
      user: S.user, chain: verifyChain().ok, events: S.ledger.length,
      negLots: S.lots.filter(l => l.q < -1e-9).length,
      badLots: S.lots.filter(l => !(l.m || l.r) || !(l.safeBy >= l.qualBy) || !['available', 'held', 'used', 'wasted'].includes(l.state)).length,
      badBatches: S.wos.flatMap(w => w.batches).filter(b => !['planned', 'released', 'started', 'done', 'failed'].includes(b.state) || (b.state === 'done' && b.yieldQ == null) || (b.state === 'started' && !b.startedAt)).length,
      wosDone: S.wos.filter(w => w.batches.every(b => b.state === 'done')).length,
      posBad: S.pos.filter(p => !['approved', 'placed'].includes(p.state) || (p.state === 'placed' && !p.placedAt)).length,
      undeclared: S.ledger.filter(e => !EV[e.event_type]).length,
      unsigned: S.ledger.filter(e => /^(batch|temp|waste|purchase\.(approved|placed)|recipe\.approved|hold|reserve|capacity\.reserved|decision|par\.set|buffer|workorder\.cancelled|transfer\.dispatched)/.test(e.event_type) && !e.actor_id).length,
      names: (() => { const j = JSON.stringify(S.ledger); return Object.values(STAFF).filter(s => j.includes(s.name) || j.includes(s.quid)).length; })(),
      reg: register().length, props: proposals().length,
      lift: FLOW ? liftPlan(0).filter(r => r.bad || (r.carts > MAX_CARTS)).length : 0,
      parsOff: pars().filter(x => x.par !== Math.ceil(x.fc * (1 + S.buffer.all / 100) * (1 + (S.buffer.local[x.outlet] || 0) / 100) - 1e-9)).length,
    }));
    console.log(who, JSON.stringify(st), 'frameShift', shift, 'overflow', JSON.stringify([...overflow].slice(0, 8)));
    if (!st.chain || st.negLots || st.badLots || st.badBatches || st.posBad || st.undeclared || st.unsigned || st.names || st.lift || st.parsOff || shift || overflow.size) bad++;
  }
  for (const [k, v] of errs) { bad++; console.log('ERR x' + v, k.slice(0, 400)); }
  console.log(bad ? 'STRESS FAILED' : 'stress clean');
  await b.close();
  process.exit(bad ? 1 : 0);
})();
