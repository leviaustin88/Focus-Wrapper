const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  /* VIEW=1180x820 runs it at another size, such as a tablet or a desktop; a phone by default */
  const VIEW = process.env.VIEW && process.env.VIEW.split('x').map(Number);
  const p = await (await b.newContext(VIEW ? { viewport: { width: VIEW[0], height: VIEW[1] }, hasTouch: true, deviceScaleFactor: 1 } : { ...devices['iPhone 13'], deviceScaleFactor: 1 })).newPage();
  const errs = new Map();
  let last = '';
  p.on('pageerror', e => { const k = e.message + ' @ ' + last; errs.set(k, (errs.get(k) || 0) + 1); });
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
  await p.evaluate(() => localStorage.clear()); await p.reload();
  for (const who of ['alex', 'sam', 'noor', 'dana']) {
    await p.evaluate((who) => { if (S.user) A.signout(); A.signin({ id: who }); }, who);
    let overflow = new Set(), shift = 0;
    for (let i = 0; i < 1200; i++) {
      last = await p.evaluate((i) => {
        const skip = ['signout', 'resetDemo', 'resetDemoGo', 'ledgerCopy', 'doorQuid', 'doorNone', 'doorHow', 'signin'];
        const els = [...document.querySelectorAll('[data-a]')].filter(e => !e.disabled && !skip.includes(e.dataset.a) && e.getClientRects().length);
        const inSheet = els.filter(e => e.closest('.sheet'));
        let pool = inSheet.length && Math.random() < .85 ? inSheet : els;
        const notClose = pool.filter(e => !['closeSheet', 'toMain', 'guestBack', 'nrBack', 'payBack', 'payCancel', 'osBack', 'os', 'you', 'ask', 'invite'].includes(e.dataset.a));
        if (notClose.length && Math.random() < .85) pool = notClose;
        if (!pool.length) { ui.screen !== 'door' && A.toMain(); return 'none'; }
        const el = pool[Math.floor(Math.random() * pool.length)];
        const tag = el.dataset.a + JSON.stringify({ ...el.dataset });
        const inputs = [...document.querySelectorAll('input.field, textarea.field')].filter(e => e.getClientRects().length);
        if (inputs.length && Math.random() < .3) { const f = inputs[Math.floor(Math.random() * inputs.length)]; f.value = ['ma', 'Ren', '555', 'x@y.co', 'bir', '1938'][i % 6]; f.dispatchEvent(new Event('input', { bubbles: true })); }
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        return ui.screen + '/' + (ui.sheet ? ui.sheet.type : ui.tab) + ' ' + tag;
      }, i);
      if (i % 7 === 0) {
        const m = await p.evaluate(() => {
          const sh = document.querySelector('#shell'), ap = document.querySelector('#app');
          const wide = [...document.querySelectorAll('.scroll,.sh-b,.top')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => ui.screen + '/' + (ui.sheet ? ui.sheet.type : ui.tab) + ':' + e.className + ':' + (e.scrollWidth - e.clientWidth));
          return { shift: sh.scrollTop + sh.scrollLeft + ap.scrollTop + ap.scrollLeft, wide };
        });
        shift += m.shift; m.wide.forEach(w => overflow.add(w));
      }
      if (i % 5 === 0) await p.waitForTimeout(1);
    }
    await p.waitForTimeout(1600);
    const st = await p.evaluate(() => ({ user: S.user, screen: ui.screen, chain: verifyChain(), res: S.res.length, checks: S.checks.length, guests: S.guests.length, access: S.access.length,
      badAccess: S.access.filter(a => !a.pid || !a.by || !a.purpose || !S.guests.some(g => g.pid === a.pid)).length,
      noId: S.guests.filter(g => !(g.quid || g.anon) || (g.quid && g.anon)).length,
      orphanRes: S.res.filter(r => !S.guests.some(g => g.pid === r.pid)).length,
      dupPid: S.guests.length - new Set(S.guests.map(g => g.pid)).size,
      badPro: (!LIVE_SVC.includes(svcOfRoom('dining')) || !LIVE_SVC.includes(svcOfRoom('garden')) || LIVE_SVC.some(v => std(v).some(x => x.win != null && (x.win < 1 || x.win > 60))) || !Object.keys(STAFF).some(id => levelOf(id) === 'admin')) ? 1 : 0,
      badLinger: Object.keys(S.linger).filter(t => openFor(t) || S.dirty[t] || !checkById(S.linger[t].id) || checkById(S.linger[t].id).status !== 'closed').length,
      badSteps: S.checks.filter(c => Object.keys(c.steps || {}).some(k => !STEP[k]) || stepInfo(c).length !== STEPS.length || !nextUp(c).label).length,
      dupOpen: Object.values(S.checks.filter(c => c.status === 'open').reduce((m, c) => (m[c.table] = (m[c.table] || 0) + 1, m), {})).filter(n => n > 1).length }));
    console.log(who, JSON.stringify(st), 'frameShift', shift, 'overflow', JSON.stringify([...overflow].slice(0, 12)));
    const audit = await p.evaluate(() => {
      const keys = {};
      S.ledger.forEach(e => { const k = keys[e.event_type] = keys[e.event_type] || new Set(); Object.keys(e.payload).forEach(x => k.add(x)); });
      const real = S.guests.filter(g => g.name.length > 5 && /\s/.test(g.name));
      const bad = S.ledger.filter(e => { const j = JSON.stringify(e); return real.some(g => j.includes(g.name) || j.includes(g.name.split(' ')[1]) || (g.phone && g.phone.length > 6 && j.includes(g.phone)) || j.includes(g.quid || g.anon)) || /@/.test(j); });
      const free = S.ledger.filter(e => S.guests.some(g => g.notes && g.notes.length > 8 && JSON.stringify(e).includes(g.notes)) || S.res.some(r => r.notes && r.notes.length > 8 && JSON.stringify(e).includes(r.notes)));
      const shape = S.ledger.filter(e => !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(e.event_id) || !e.tenant_id || !e.node_id || !e.occurred_at || !e.received_at || !EV[e.event_type] || 'person_id' in e).length;
      return { keys: Object.fromEntries(Object.entries(keys).map(([k, v]) => [k, [...v].sort().join(',')])), bad: bad.map(e => JSON.stringify(e).slice(0, 400)), free: free.length, shape, n: S.ledger.length };
    });
    if (who === 'dana') console.log(JSON.stringify(audit, null, 1));
    else console.log('pii', audit.bad.length, 'free-text', audit.free, 'badShape', audit.shape, 'events', audit.n, audit.bad.slice(0, 2).join('\n'));
  }
  console.log(errs.size ? [...errs].map(([k, n]) => n + '× ' + k).join('\n') : 'no page errors');
  await b.close();
})();
