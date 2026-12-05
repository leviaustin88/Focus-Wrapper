/* F&BI COMMAND walkthrough: the door, Today, the forecast close worked again by hand, labor against demand, the moves,
   breaks, overtime, the menu's labels by their stated rule, grab and go, permissions, the clock, and the ledger.
   Run: node build.mjs && node tests/command.js */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL ' + m); } };
const close = (a, b, eps = 0.01) => Math.abs(a - b) <= eps;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  const file = path.resolve(__dirname, '../command.html');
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
    if (where !== 'ledger') ok(!/plc_|tnt_sample\.|\bper_|\btm\d/.test(t.replace(/tnt_sample · NODE-CMD-001/, '')), `${where}: a raw id where a name belongs`);
  };
  const targets = async where => {
    const small = await p.evaluate(() => [...document.querySelectorAll('button,[role=button]')].filter(e => e.getClientRects().length && !e.closest('.json')).map(e => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'), f = getComputedStyle(e, '::before'); let h = r.height; if (a.content !== 'none' && a.position === 'absolute') h -= 2 * Math.min(0, parseFloat(a.top) || 0); if (f.content !== 'none' && f.position === 'absolute') h = Math.max(h, r.height - 2 * Math.min(0, parseFloat(f.top) || 0)); return { a: e.dataset.a, h }; }).filter(x => x.h < 43.5).map(x => x.a + ':' + Math.round(x.h)));
    ok(small.length === 0, `${where}: tap targets under 44 high: ` + [...new Set(small)].join(' '));
  };
  const last = () => ev(() => S.ledger[S.ledger.length - 1].event_type);
  const signAs = async id => { await ev(() => { if (S.user) A.signout(); ui.sheet = null; }); await tap('[data-a=doorQuid]'); await tap(`[data-a=signin][data-id=${id}]`); await ev(() => hideToast()); };

  /* nothing from a client's materials is in the build */
  const html = fs.readFileSync(file, 'utf8');
  const banned = ['Morgan Stanley', '1585', 'The Porch', 'Iron Bistro', 'Midtown Deli', 'Farmer’s Market', "Farmer's Market", 'Market Bar', 'Clean & Simpl', 'Garden Table', 'Chef’s Showcase', "Chef's Showcase", 'Café XYZ', 'cafexyz', 'Thrive', 'Fauchon', 'Elyxair', 'Studio 555', 'Le Petite', 'HYDR8', 'Planet Forward', 'Sakura', 'Sushi on 3', 'Compass', 'Displays2Go', 'Alex Chen', 'Levi', 'Studio Central', 'Social F+B', 'Jordan'];
  ok(banned.every(w => !html.includes(w)), 'no client, vendor or personal name in the build: ' + banned.filter(w => html.includes(w)).join(', '));

  /* the door */
  await voice('door');
  ok(await p.title() === 'F&BI COMMAND' && (await p.locator('.door .place').innerText()).trim() === 'F&BI COMMAND', 'the app is named F&BI COMMAND on the door and in the title');
  ok(await p.locator('.k-leaf').count() === 0, 'no corner keys before sign-in');
  ok((await p.locator('.door .venue').innerText()).includes('the command center'), 'the door names the command center');
  await tap('[data-a=doorQuid]'); await voice('passkey');
  ok(await p.locator('[data-a=signin]').count() === 4, 'four seats at the door');
  ok(await ev(() => Object.values(STAFF).every(s => /^[A-Z][a-z]+ [A-Z]\.$/.test(s.name)) && TEAM.every(m => /^[A-Z][a-z]+ [A-Z]\.$/.test(m.name))), 'every person carries first name and last initial only');
  ok(await ev(() => TEAM.every(m => Object.keys(m).every(k => ['id', 'name', 'role', 'outlet', 'start', 'end', 'quals', 'prof', 'wk', 'rest', 'cert', 'avail', 'pid'].includes(k)))), 'team members carry only the safe fields');
  await tap('[data-a=signin][data-id=priya]'); await ev(() => hideToast());
  ok(await ev(() => S.user === 'priya' && ui.screen === 'main' && ui.tab === 'today'), 'the director lands on Today');
  ok(await last() === 'session.started', 'session.started written');
  const box = async s => p.locator(s).boundingBox();
  const leaf = await box('.k-leaf img'), key = await box('.k-invite'), pearl = await box('.k-pearl'), lotus = await box('.k-lotus');
  ok(Math.round(leaf.x) === 21 && Math.round(leaf.y) === 21 && Math.round(leaf.height) === 34, 'leaf at 21,21, 34 tall');
  ok(Math.round(390 - key.x - key.width) === 21 && (await p.locator('.k-invite').innerText()).trim().toUpperCase() === 'BRIEF', 'the corner key is Brief, top right');
  ok(Math.round(pearl.width) === 34 && Math.round(lotus.width) === 55 && Math.abs((pearl.y + pearl.height / 2) - (lotus.y + lotus.height / 2)) < .6, 'pearl and lotus on one line');
  ok(await p.locator('.k-lotus').getAttribute('aria-label') === 'Ask F&BI', 'the lotus asks F&BI');
  ok(await p.locator('.keys > button').count() === 4, 'exactly four keys');

  /* the clock: the demo opens at 1:40 PM on a weekday */
  ok(await ev(() => { const d = new Date(now()); return d.getHours() === 13 && d.getMinutes() === 40 && d.getDay() >= 1 && d.getDay() <= 5; }), 'the afternoon opens at 1:40 PM on a weekday');
  ok(await ev(() => S.ledger.filter(e => e.event_type === 'sales.closed').every(e => Date.parse(e.occurred_at) <= now()) && S.ledger.every((e, i) => i === 0 || e.occurred_at >= S.ledger[i - 1].occurred_at)), 'the point of sale has sent only closed hours, in time order');

  /* the forecast close, worked again from the raw sample */
  await ev(() => { window.__now = Date.now; const f = Date.now(); Date.now = () => f; MEMO.k = ''; });   // hold the clock still while the method is worked again
  const work = await ev(() => {
    const t = (now() - S.day0) / 3600000, fr = h => Math.max(0, Math.min(1, t - h)), out = {};
    for (const o of Object.keys(OUTLETS)) {
      if (OUTLETS[o].events) { out[o] = { close: EVENTS.reduce((a, e) => a + e.guests * e.pp, 0), A: EVENTS.filter(e => e.at <= t).reduce((a, e) => a + e.guests * e.pp, 0), hw: 0 }; continue; }
      const hs = Object.keys(S.hist[o][0].hours).map(Number);
      const mean = h => S.hist[o].reduce((a, w) => a + (w.hours[h] || 0), 0) / 8;
      const A = Object.keys(S.day[o].hours).reduce((a, h) => a + S.day[o].hours[h] * fr(+h), 0);
      const U = hs.reduce((a, h) => a + mean(h) * fr(h), 0), F0 = hs.reduce((a, h) => a + mean(h), 0);
      const pace = A / U, rest = (F0 - U) * (1 + (pace - 1) / 2);
      const rem = S.hist[o].map(w => Object.keys(w.hours).reduce((a, h) => a + w.hours[h] * (1 - fr(+h)), 0)), m = rem.reduce((a, v) => a + v, 0) / 8;
      const sd = Math.sqrt(rem.reduce((a, v) => a + (v - m) ** 2, 0) / 8);
      out[o] = { A, close: A + rest, hw: rest * (1.28 * sd / m + Math.abs(pace - 1) / 2) };
    }
    return { out, app: Object.fromEntries(Object.keys(OUTLETS).map(o => [o, { A: outletDay(o).A, close: outletDay(o).close, hw: outletDay(o).hw, budget: outletDay(o).budget, status: outletDay(o).status, vsBud: outletDay(o).vsBud, laborOver: outletDay(o).laborOver, conf: outletDay(o).conf }])), bld: { close: building().close, hw: building().hw, budget: building().budget } };
  });
  for (const o of Object.keys(work.out)) {
    ok(close(work.out[o].A, work.app[o].A) && close(work.out[o].close, work.app[o].close) && close(work.out[o].hw, work.app[o].hw), `${o}: so far, close and range match the stated method`);
    const x = work.app[o], want = Math.max(x.vsBud >= -2 ? 0 : x.vsBud >= -6 ? 1 : 2, x.laborOver >= 3 ? 1 : 0);
    ok(x.status === want, `${o}: status follows budget and labor`);
    const rel = x.hw / x.close; ok(o === 'conf' ? x.conf === 'Committed' : x.conf === (rel <= .04 ? 'High' : rel <= .09 ? 'Medium' : 'Low'), `${o}: confidence follows the range`);
  }
  ok(close(work.bld.close, Object.values(work.out).reduce((a, x) => a + x.close, 0)) && close(work.bld.hw, Math.sqrt(Object.values(work.out).reduce((a, x) => a + x.hw ** 2, 0))), 'the building adds its outlets, and their ranges as independent spreads');
  ok(work.app.bistro.status === 2 && work.app.exec.status === 1 && ['lobby', 'market', 'micro', 'conf'].every(o => work.app[o].status === 0), 'the bistro at risk, executive dining to watch, the rest on track');
  ok(await ev(() => { const before = outletDay('market').close; const keep = S.day.market.hours[16]; S.day.market.hours[16] = keep * 10; MEMO.k = ''; const after = outletDay('market').close; S.day.market.hours[16] = keep; MEMO.k = ''; return Math.abs(before - after) < 1e-9; }), 'the forecast never reads an hour that has not happened');
  await ev(() => { Date.now = window.__now; MEMO.k = ''; });

  await voice('today'); await targets('today');
  const al = await ev(() => alerts().map(a => [a.id, a.sev, a.title, a.owner, a.tag]));
  const sevOrd = al.map(a => ['high', 'medium', 'low', 'opp'].indexOf(a[1]));
  ok(sevOrd.every((x, i) => i === 0 || x >= sevOrd[i - 1]), 'Today ordered by severity');
  ok(al.some(a => a[0] === 'rev:bistro' && a[1] === 'high' && a[3] === 'grace') && al.some(a => a[0] === 'lab:bistro' && a[3] === 'grace'), 'the bistro: revenue and labor, for its manager');
  ok(al.some(a => a[0] === 'gap:market:15.5' && /Kim H\. could move/.test(a[2] + (al.find(x => x[0] === 'gap:market:15.5') || [])[2]) || al.some(a => a[0] === 'gap:market:15.5')), 'the market hall is short from 3:30 PM');
  ok(al.some(a => a[0] === 'out:wrapx' && a[1] === 'high' && a[4] === 'FORECAST'), 'the micro markets wrap sells out, as a forecast');
  ok(al.some(a => a[0] === 'fat:caesar') && al.some(a => a[0] === 'fat:club') && al.some(a => a[1] === 'opp'), 'menu fatigue and one opportunity');
  ok(al.filter(a => a[0].startsWith('brk:')).length === 3, 'three meal breaks: one missed, two overdue');
  ok(await ev(() => alerts().every(a => a.title && a.why && a.owner && STAFF[a.owner] && a.due != null && SEV[a.sev] && TAG_TONE[a.tag] !== undefined || ['OBSERVED', 'CALCULATED'].includes(a.tag))), 'every item says what, why, who, by when and on what evidence');

  /* Outlets */
  await tap('[data-a=tab][data-t=outlets]'); await voice('outlets'); await targets('outlets');
  ok(await p.locator('.tbl .tr').count() === 8, 'the outlet table: a header, six outlets and the building');
  for (const o of ['lobby', 'market', 'bistro', 'micro', 'exec', 'conf']) { await ev(v => A.outletView({ v }), o); await voice('outlet ' + o); await targets('outlet ' + o); }
  ok((await p.locator('.scroll').innerText()).includes('Leadership lunch'), 'the conference center reads its banquet event orders');
  await ev(() => A.outletView({ v: 'market' }));
  ok((await p.locator('.scroll').innerText()).includes('Rice bowls'), 'the market hall shows its stations');

  /* Labor: the need, worked again */
  await tap('[data-a=tab][data-t=labor]'); await voice('labor'); await targets('labor');
  ok(await ev(() => { const t = clockH(); return ['lobby', 'market', 'bistro', 'micro', 'exec'].every(o => SLOTS.every((s, i) => { const nd = needs()[o][i]; if (!isOpen(o, s)) return nd === null; const h = Math.floor(s), f = Math.max(0, Math.min(1, t - h)), adj = outletDay(o).adj;
    const txn = (S.day[o].txn[h] || 0) * f + S.hist[o].reduce((a, w) => a + (w.txn[h] || 0), 0) / 8 * (1 - f) * adj; return nd === Math.max(minAt(o, s), Math.round(txn / OUTLETS[o].tplh)); })); }), 'each half hour needs its forecast transactions over what a labor hour serves, never under the floor');
  ok(await ev(() => needs().conf[SLOTS.indexOf(12)] === 5 && needs().conf[SLOTS.indexOf(18)] === 4 && needs().conf[SLOTS.indexOf(10)] === 1), 'a banquet needs one attendant for every 25 guests from an hour before');
  ok(await ev(() => SLOTS.every((s, i) => OUTLET_IDS.every(o => sched().n[o][i] === TEAM.filter(m => s >= m.start && s + 0.5 <= m.end && m.outlet === o).length))), 'who is on is read from the schedule');
  const prop = await ev(() => proposals().map(x => [TM[x.mid].name, x.from, x.to, x.start, x.end]));
  ok(prop.length === 1 && prop[0].join() === 'Kim H.,lobby,market,15.5,17', 'one move: Kim H. from the lobby café to the market hall, 3:30 to 5:00 PM');
  ok(await ev(() => proposals().every(x => { const m = TM[x.mid]; return m.quals.includes(x.to) && SLOTS.filter(s => s >= x.start && s < x.end).every(s => { const i = SLOTS.indexOf(s); return sched().n[x.to][i] < needs()[x.to][i] && sched().n[x.from][i] > needs()[x.from][i] && m.start <= s && s + 0.5 <= m.end; }); })), 'a move is trained, from a person spare to a person short, inside the shift');
  ok(await ev(() => overtime().map(m => `${m.name} ${weekH(m)}`).join() === 'Jules B. 46,Zoe C. 44,Ola B. 43.5,Ben J. 42,Vic R. 42' && TEAM.every(m => weekH(m) === m.wk + (m.end - m.start) - (m.end - m.start >= 6 ? .5 : 0) + m.rest)), 'overtime: hours worked, today paid, and what is scheduled after');
  ok(await ev(() => cardsDue().map(m => m.name).join() === 'Omar S.,Ivy T.,Dev A.,Sol R.'), 'food handler cards due in 30 days');
  ok(await ev(() => ['Kofi A.', 'Jules B.', 'Zoe C.'].every(nm => { const m = TEAM.find(x => x.name === nm); return ['missed', 'overdue'].includes(breakState(m).st); }) && TEAM.filter(m => m.end - m.start >= 6 && m.start + 5 <= clockH() && !['Kofi A.', 'Jules B.', 'Zoe C.'].includes(m.name)).every(m => breakState(m).st === 'taken')), 'every break due is on the time clock but three');
  await ev(() => { ui.fold.pay = true; render(); });
  ok((await p.locator('.scroll').innerText()).includes('$30.00 an hour'), 'pay by role is open');

  /* permissions: a manager acts for their own outlets; the analyst reads */
  await signAs('grace'); await ev(() => { ui.tab = 'labor'; render(); });
  ok(await p.locator('[data-a=moveApply]').count() === 0, 'the dining manager cannot move a retail team member');
  await ev(() => A.moveApply({ id: TEAM.find(m => m.name === 'Kim H.').id }));
  ok(await ev(() => liveMoves().length === 0), 'nor by calling the act');
  await signAs('sam'); await voice('analyst today');
  await ev(() => A.alertOpen({ id: 'rev:bistro' }));
  ok(await p.locator('[data-a=alertTake]').count() === 0 && (await p.locator('.sheet').innerText()).includes('Your seat reads Today'), 'the analyst reads an item and cannot take it');
  await ev(() => { ui.sheet = null; ui.tab = 'menu'; render(); A.itemOpen({ id: 'caesar' }); });
  ok(await p.locator('[data-a=itemFlag]').count() === 0, 'the analyst cannot send an item');
  await ev(() => { ui.sheet = null; ui.tab = 'labor'; ui.fold.pay = true; render(); });
  ok((await p.locator('.scroll').innerText()).includes('$30.00 an hour'), 'pay by role is open to the analyst too');

  /* the retail manager: take, move, record, offer, send */
  await signAs('owen');
  ok(await ev(() => ui.laborOutlet === 'market'), 'the retail manager’s labor view opens on the outlet that needs a move');
  await ev(() => A.alertOpen({ id: 'gap:market:15.5' })); await voice('alert sheet'); await targets('alert sheet');
  await tap('[data-a=alertTake]');
  ok(await last() === 'alert.assigned' && await ev(() => S.alerts['gap:market:15.5'].by === 'owen'), 'taken, signed');
  await ev(() => { ui.sheet = null; ui.tab = 'labor'; render(); });
  const lab0 = await ev(() => [building().laborDay, laborOf('lobby').day, laborOf('market').day]);
  await tap('[data-a=moveApply]'); await ev(() => hideToast());
  ok(await last() === 'shift.reassigned', 'the move is written');
  ok(await ev(() => !alerts().some(a => a.id === 'gap:market:15.5') && proposals().length === 0 && sched().n.market[SLOTS.indexOf(16)] === needs().market[SLOTS.indexOf(16)]), 'the gap closes and nothing else is proposed');
  const lab1 = await ev(() => [building().laborDay, laborOf('lobby').day, laborOf('market').day]);
  ok(close(lab0[0], lab1[0]) && lab1[1] < lab0[1] && close(lab0[1] - lab1[1], lab1[2] - lab0[2]), 'labor cost follows the person; the building’s total does not change');
  await voice('labor after move'); await targets('labor after move');
  await ev(() => A.moveUndo({ id: liveMoves()[0].mid }));
  ok(await last() === 'event.reversed' && await ev(() => alerts().some(a => a.id === 'gap:market:15.5')), 'undo is a reversal, and the gap is back');
  await ev(() => A.moveApply({ id: proposals()[0].mid })); await ev(() => hideToast());
  await ev(() => A.alertOpen({ id: 'gap:market:15.5' }));
  ok((await p.locator('.sheet').innerText()).includes('condition has cleared'), 'a cleared item says so');
  await ev(() => { ui.sheet = null; render(); });
  const zoe = await ev(() => TEAM.find(m => m.name === 'Zoe C.').id), kofi = await ev(() => TEAM.find(m => m.name === 'Kofi A.').id), jules = await ev(() => TEAM.find(m => m.name === 'Jules B.').id);
  await ev(id => A.memberOpen({ id }), zoe); await voice('member'); await targets('member');
  await tap('[data-a=breakRecord]'); await ev(() => hideToast());
  ok(await last() === 'break.recorded' && await ev(id => breakState(TM[id]).st === 'taken' && !alerts().some(a => a.id === 'brk:' + id), zoe), 'a late break recorded clears the item');
  await ev(id => A.memberOpen({ id }), kofi); await tap('[data-a=breakMissed]'); await ev(() => hideToast());
  ok(await last() === 'break.missed' && await ev(id => breakState(TM[id]).st === 'noted', kofi), 'a missed break is written down as missed');
  await ev(() => { ui.tab = 'labor'; ui.fold = { open: true }; render(); });
  await tap('[data-a=shiftOffer][data-id=OS-1]'); await ev(() => hideToast());
  ok(await last() === 'shift.offered' && await ev(() => S.offers['OS-1'] && TM[S.offers['OS-1'].mid].quals.includes('market') && weekH(TM[S.offers['OS-1'].mid]) + 2 <= 40), 'an open shift offered to someone trained and under 40 hours');
  await signAs('grace');
  await ev(id => A.breakRecord({ id }), jules);
  ok(await ev(id => breakState(TM[id]).st === 'overdue', jules), 'the dining manager cannot record a lobby break');

  /* the menu, by its stated rule */
  await signAs('owen'); await tap('[data-a=tab][data-t=menu]'); await voice('menu'); await targets('menu');
  const lbl = await ev(() => {
    const want = {};
    Object.entries(ITEM_ROWS).forEach(([o, rows]) => { const xs = rows.map(r => { const w = S.weeks[r[0]], u4 = w.slice(4).reduce((a, x) => a + x, 0), p4 = w.slice(0, 4).reduce((a, x) => a + x, 0); return { id: r[0], w, u4, ch: Math.round((u4 / p4 - 1) * 100), cm: r[2] - r[3] }; });
      const avgU = xs.reduce((a, x) => a + x.u4, 0) / xs.length, avgCm = xs.reduce((a, x) => a + x.cm * x.u4, 0) / xs.reduce((a, x) => a + x.u4, 0);
      xs.forEach(x => { const pop = x.u4 >= .7 * avgU, prof = x.cm >= avgCm, w = x.w, fall = w[7] < w[6] && w[6] < w[5] && w[5] < w[4] && w[7] <= .85 * w[4];
        const q = pop && prof ? 'hero' : pop ? 'traffic' : prof ? 'gem' : 'cut'; want[x.id] = pop && fall ? 'fatigue' : x.ch >= 15 && q !== 'hero' ? 'rising' : q; }); });
    return { want, got: Object.fromEntries(Object.values(menu()).map(x => [x.it.id, x.label])) };
  });
  ok(Object.keys(lbl.want).every(k => lbl.want[k] === lbl.got[k]), 'every label follows the stated rule');
  ok(lbl.got.caesar === 'fatigue' && lbl.got.club === 'fatigue' && lbl.got.ricebowl === 'rising' && lbl.got.matcha === 'rising' && lbl.got.bowl === 'hero' && Object.values(lbl.got).includes('cut') && Object.values(lbl.got).includes('gem') && Object.values(lbl.got).includes('traffic'), 'all six labels appear: the caesar and the club tiring, the rice bowl rising');
  ok(await ev(() => gng().every(g => g.sold === Math.min(g.par, Math.round(S.demand[g.it.id] * shareTo(g.o, clockH())))) && gng().every(g => g.at == null || g.out || Math.round((g.sold / g.share) * shareTo(g.o, g.at)) >= g.par)), 'grab and go: sold so far follows the outlet’s day, and sell-out where the pace meets the par');
  await ev(() => A.itemOpen({ id: 'caesar' })); await voice('item'); await targets('item');
  await tap('[data-a=itemFlag]'); await ev(() => hideToast());
  ok(await last() === 'item.flagged' && await ev(() => S.flags.caesar.label === 'fatigue'), 'sent to the culinary team with its label');
  await ev(() => { ui.sheet = null; A.itemOpen({ id: 'club' }); });
  ok(await p.locator('[data-a=itemFlag]').count() === 0, 'the retail manager cannot send a bistro item');
  await ev(() => { ui.sheet = null; render(); });

  /* Today: take and close */
  await tap('[data-a=tab][data-t=today]');
  await ev(() => A.alertOpen({ id: 'out:wrapx' })); await tap('[data-a=alertTake]'); await tap('[data-a=alertDone]'); await ev(() => hideToast());
  ok(await last() === 'alert.resolved' && await ev(() => !openAlerts().some(a => a.id === 'out:wrapx')), 'closed items leave the list');
  await voice('today after close');
  await tap('[data-a=fold][data-k=closed]'); await tap('[data-a=alertReopen]');
  ok(await last() === 'event.reversed' && await ev(() => openAlerts().some(a => a.id === 'out:wrapx')), 'reopen is a reversal');

  /* the brief, the lotus, you */
  await tap('[data-a=brief]'); await voice('brief');
  const br = await p.locator('.brief').innerText();
  ok(/Forecast close \$[\d,]+, range/.test(br) && br.includes('Bistro: at risk') && br.includes('Kim H. to the market hall'), 'the brief: the close, the outlet at risk, the move made');
  await ev(() => { ui.sheet = null; render(); });
  await tap('[data-a=ask]'); await voice('ask');
  for (const q of await ev(() => Object.keys(ASK))) { await ev(k => A.askQ({ q: k }), q); await voice('ask ' + q); await targets('ask ' + q); }
  ok(await ev(() => Object.values(ASK).every(x => x.a().length && x.a().every(r => r.length === 3 && (TAG_TONE[r[2]] !== undefined || ['OBSERVED', 'CALCULATED'].includes(r[2]))))), 'every answer carries a claim tag');
  await ev(() => { ui.sheet = null; render(); });
  await tap('[data-a=you]'); await voice('you');
  ok((await p.locator('.sheet .quid').innerText()).replace(/\s/g, '').length === 16, 'the QUID shown whole');
  await tap('[data-a=settingsOpen]'); await voice('settings');
  await tap('[data-a=pref][data-k=home][data-v=labor]'); await tap('[data-a=look][data-v=pearl]');
  ok(await ev(() => pref('home') === 'labor' && document.documentElement.dataset.look === 'pearl'), 'landing view and the Black Pearl look are kept for the person');
  await ev(() => { ui.sheet = null; ui.tab = 'outlets'; ui.outletView = 'all'; render(); }); await voice('outlets in pearl');

  /* the clock runs: two hours on, the systems catch up and the forecast moves with what arrived */
  const before = await ev(() => [building().A, S.ledger.length]);
  await ev(() => { S.clock.sim0 += 2 * HR; render(); });
  const after = await ev(() => ({ A: building().A, closed: S.ledger.filter(e => e.event_type === 'sales.closed' && e.payload.hour >= 13).map(e => e.payload.hour), served: S.served['BEO-2217'], t: clockH() }));
  ok(after.A > before[0] && after.closed.includes(13) && after.closed.includes(14) && after.served, 'two hours on: the hours closed and the afternoon break served are written');
  ok(await ev(() => { const t = clockH(); return OUTLET_IDS.filter(o => !OUTLETS[o].events).every(o => S.ledger.filter(e => e.event_type === 'sales.closed' && e.place_id === 'plc_tower.' + o).every(e => e.payload.hour + 1 <= t)); }), 'still nothing from an hour that has not closed');
  await voice('two hours on');

  /* the ledger */
  await ev(() => A.os()); await voice('house'); await targets('house');
  await tap('[data-a=ledgerOpen]'); await voice('ledger');
  await tap('[data-a=verify]');
  ok(await ev(() => ui.verify && ui.verify.ok), 'chain verifies');
  ok(await ev(() => { const j = JSON.stringify(S.ledger); return !Object.values(STAFF).some(s => j.includes(s.name) || j.includes(s.quid)) && !TEAM.some(m => j.includes(m.name)); }), 'no names or QUIDs in the ledger');
  ok(await ev(() => S.ledger.every(e => EV[e.event_type])), 'every event type is declared');
  /* persistence and the restart */
  await p.reload(); await p.waitForTimeout(100);
  ok(await ev(() => S.user === 'owen' && ui.screen === 'main' && ui.tab === 'labor' && S.ledger.some(e => e.event_type === 'item.flagged')), 'state, sign-in and the landing view survive a reload');
  await ev(() => { A.resetDemo(); }); await tap('[data-a=resetDemoGo]'); await ev(() => hideToast());
  ok(await ev(() => !S.ledger.some(e => e.event_type === 'item.flagged') && liveMoves().length === 0 && new Date(now()).getHours() === 13 && document.documentElement.dataset.look === 'pearl'), 'restart brings back 1:40 PM and keeps the person’s look');
  await voice('after restart');
  ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));
  console.log(`${n - fails}/${n} passed`);
  await b.close();
  process.exit(fails ? 1 : 0);
})();
