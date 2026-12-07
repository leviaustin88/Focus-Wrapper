/* F&BI COMMAND stress: random taps in every seat, with the clock jumping ahead, then the invariants. Run: node build.mjs && node tests/command-stress.js */
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  /* VIEW=1180x820 runs it at another size, such as a tablet or a desktop; a phone by default */
  const VIEW = process.env.VIEW && process.env.VIEW.split('x').map(Number);
  const p = await (await b.newContext(VIEW ? { viewport: { width: VIEW[0], height: VIEW[1] }, hasTouch: true, deviceScaleFactor: 1 } : { ...devices['iPhone 13'], deviceScaleFactor: 1 })).newPage();
  const errs = new Map();
  let last = '', bad = 0;
  p.on('pageerror', e => { const k = e.message + ' @ ' + last; errs.set(k, (errs.get(k) || 0) + 1); });
  await p.goto('file://' + require('path').resolve(__dirname, '../command.html'));
  await p.evaluate(() => localStorage.clear()); await p.reload();
  for (const who of ['owen', 'grace', 'priya', 'sam']) {
    await p.evaluate(who => { if (S.user) A.signout(); A.signin({ id: who }); }, who);
    const overflow = new Set(); let shift = 0;
    for (let i = 0; i < 1000; i++) {
      if (i % 250 === 249) await p.evaluate(() => { S.clock.sim0 += 0.25 * HR; save(); render(); });   // a quarter hour passes
      last = await p.evaluate(() => {
        const skip = ['signout', 'resetDemo', 'resetDemoGo', 'ledgerCopy', 'briefCopy', 'doorQuid', 'doorNone', 'doorHow', 'signin'];
        const els = [...document.querySelectorAll('[data-a]')].filter(e => !e.disabled && !skip.includes(e.dataset.a) && e.getClientRects().length);
        const inSheet = els.filter(e => e.closest('.sheet'));
        let pool = inSheet.length && Math.random() < .85 ? inSheet : els;
        const notClose = pool.filter(e => !['closeSheet', 'osBack', 'os', 'you', 'ask', 'brief'].includes(e.dataset.a));
        if (notClose.length && Math.random() < .85) pool = notClose;
        if (!pool.length) { ui.sheet = null; ui.screen = 'main'; render(); return 'none'; }
        const el = pool[Math.floor(Math.random() * pool.length)];
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        return ui.screen + '/' + (ui.sheet ? ui.sheet.type : ui.tab) + ' ' + el.dataset.a + JSON.stringify({ ...el.dataset });
      });
      if (i % 7 === 0) {
        const m = await p.evaluate(() => {
          const sh = document.querySelector('#shell'), ap = document.querySelector('#app'), t = sh.innerText;
          const wide = [...document.querySelectorAll('.scroll,.sh-b')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => ui.screen + '/' + (ui.sheet ? ui.sheet.type : ui.tab) + ':' + e.className);
          const stray = /undefined|NaN|\[object|Infinity|null/.test(t) ? (t.match(/.{30}(undefined|NaN|\[object|Infinity|null).{20}/) || [''])[0] : '';
          return { shift: sh.scrollTop + sh.scrollLeft + ap.scrollTop + ap.scrollLeft, wide, stray };
        });
        shift += m.shift; m.wide.forEach(w => overflow.add(w));
        if (m.stray) { bad++; console.log('stray text at', last, ':', m.stray); }
      }
      if (i % 5 === 0) await p.waitForTimeout(1);
    }
    await p.waitForTimeout(200);
    const st = await p.evaluate(() => {
      const mv = liveMoves(), sc = schedule(mv);
      return {
        user: S.user, chain: verifyChain().ok, events: S.ledger.length, moves: mv.length, taken: Object.keys(S.alerts).length,
        undeclared: S.ledger.filter(e => !EV[e.event_type]).length,
        unsigned: S.ledger.filter(e => /^(shift|alert|item\.flagged|break\.missed)/.test(e.event_type) && !e.actor_id).length,
        names: (() => { const j = JSON.stringify(S.ledger); return Object.values(STAFF).filter(s => j.includes(s.name) || j.includes(s.quid)).length + TEAM.filter(m => j.includes(m.name)).length; })(),
        ahead: S.ledger.filter(e => e.event_type === 'sales.closed' && atH(e.payload.hour + 1) > now()).length,
        badMoves: mv.filter(x => !TM[x.mid].quals.includes(x.to) || x.end - x.start < 1).length + new Set(mv.map(x => x.mid)).size - mv.length,
        headcount: SLOTS.filter((s, i) => OUTLET_IDS.reduce((a, o) => a + sc.n[o][i], 0) !== TEAM.filter(m => s >= m.start && s + 0.5 <= m.end).length).length,
        laborSum: Math.abs(building().laborDay - TEAM.reduce((a, m) => a + ((m.end - m.start) - (m.end - m.start >= 6 ? .5 : 0)) * ROLES[m.role][1], 0)) > 0.01 ? 1 : 0,
        alerts: alerts().length, clock: hm(clockH()),
      };
    });
    console.log(who, JSON.stringify(st), 'frameShift', shift, 'overflow', JSON.stringify([...overflow].slice(0, 8)));
    if (!st.chain || st.undeclared || st.unsigned || st.names || st.ahead || st.badMoves || st.headcount || st.laborSum || shift || overflow.size) bad++;
  }
  for (const [k, v] of errs) { bad++; console.log('ERR x' + v, k.slice(0, 400)); }
  console.log(bad ? 'STRESS FAILED' : 'stress clean');
  await b.close();
  process.exit(bad ? 1 : 0);
})();
