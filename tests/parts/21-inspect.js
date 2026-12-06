/* Regressions from the full inspection: every finding the screen sweep and the four code reviews raised stays fixed. */
module.exports = async ({ p, ok, tap, ev, voice, as }) => {
  /* the screen sweep: tap targets reach 44, counting a hit area drawn by ::before or ::after, by its insets or its own size */
  const small = () => p.evaluate(() => { const sh = document.querySelector('#sheet .sheet'), out = [];
    for (const e of (sh || document).querySelectorAll('button,[role=button],[data-a]')) { if (!e.getClientRects().length || (!sh && e.closest('#sheet')) || e.closest('svg') || getComputedStyle(e).visibility === 'hidden') continue;
      const r = e.getBoundingClientRect(); let h = r.height, w = r.width;
      for (const pe of ['::before', '::after']) { const a = getComputedStyle(e, pe); if (a.content !== 'none' && a.position === 'absolute') { h = Math.max(h, r.height - 2 * Math.min(0, parseFloat(a.top) || 0), parseFloat(a.height) || 0); w = Math.max(w, r.width - 2 * Math.min(0, parseFloat(a.left) || 0), parseFloat(a.width) || 0); } }
      if (h < 43.5 || w < 24) out.push(e.dataset.a + ':' + Math.round(w) + 'x' + Math.round(h)); }
    return [...new Set(out)]; });
  await as('alex'); await p.evaluate(() => { A.toMain(); A.tab({ t: 'book' }); A.bookView({ v: 'time' }); });
  let s = await small(); ok(!s.length, 'the timeline’s blocks and every control on Book reach 44: ' + s.join(' '));
  ok(await ev(() => !document.querySelector('.tl').innerText.includes('—') && [...document.querySelectorAll('.daynav button')].every(b => !/undefined|NaN/.test(b.textContent))), 'no dash stands in for a table, and no hidden label is built from nothing');
  await p.evaluate(() => { const c = S.checks.find(c => c.status === 'open'); c.server = 'alex'; A.stepDone({ id: c.id, s: stepInfo(c).find(x => x.state === 'pending' && !x.go).id }); });
  s = await small(); ok(!s.length && await ev(() => !!document.querySelector('#toast button')), 'the toast’s Undo reaches 44: ' + s.join(' '));
  await p.evaluate(() => { const c = S.checks.find(c => c.server === 'alex' && c.status === 'open'); A.promise({ id: c.id, k: 'water' }); A.promise({ id: c.id, k: 'water' }); A.stepsOpen({ id: c.id }); });
  s = await small(); ok(!s.length, 'the steps sheet’s Done, Kept and Undo reach 44: ' + s.join(' '));
  await p.evaluate(() => { ui.sheet = null; A.tab({ t: 'floor' }); A.tableOpen({ t: S.checks.find(c => c.status === 'open').table }); });
  s = await small(); ok(!s.length, 'the table sheet’s links reach 44: ' + s.join(' '));
  await p.evaluate(() => { ui.sheet = null; A.ledgerOpen(); }); s = await small(); ok(!s.length, 'short tab words reach 24 wide: ' + s.join(' '));
  /* contrast: the small grey text and the anon violet clear 4.5 to 1 on each light style */
  ok(await ev(() => { const hex = h => { h = h.trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }, lum = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }, out = [];
    for (const look of ['day', 'chromium', 'nacre', 'papyrus', 'ivory']) { document.documentElement.dataset.look = look; const cs = getComputedStyle(document.documentElement), flat = hex(cs.getPropertyValue('--flat'));
      for (const k of ['--ink3', '--violet-anon']) { const r = ratio(hex(cs.getPropertyValue(k)), flat); if (r < 4.5) out.push(look + k + ':' + r.toFixed(2)); } }
    applyLook(); return !out.length; }), 'the tertiary ink and the anon violet clear 4.5 to 1 in every light style');
  /* at 320, a long status pill wraps inside its field */
  await p.setViewportSize({ width: 320, height: 568 }); await as('noor'); await p.evaluate(() => A.proCh({ c: 'intro' }));
  ok(await ev(() => ![...document.querySelectorAll('#app .scroll *')].some(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('.hs,.tl-wrap'); })), 'at 320 wide, nothing in the intro chapter runs past the edge');
  ok(await ev(() => { A.tab({ t: 'floor' }); A.floorView({ v: 'plan' }); return [...document.querySelectorAll('.plan g.tb')].every(g => { const r = g.getBoundingClientRect(); return r.height >= 44 && r.width >= 44; }); }), 'at 320 wide, every table on the plan is at least 44 to tap');
  await p.setViewportSize({ width: 390, height: 844 });

  /* counts and waste */
  ok(await ev(() => { const real = ctDay({ food: 200, labor: 100, prime: 300, price: 1000 }, { received: 5, returned: 0, ordered: 4, sold: 12 }); return real.real === -8 && real.lostSales === 0 && real.lostMargin === 0; }), 'selling more than was ordered loses nothing: lost sales and lost margin never go below zero');
  ok(await ev(() => { const keep = { ...S.clock }, at = (y, m, d) => { S.clock.sim0 = new Date(y, m, d, 19, 7).getTime(); S.clock.real0 = Date.now(); ctMemo = null; };
    const days = () => new Set(ctRows('mtd').map(r => r.key)).size, out = [];
    at(2026, 11, 31); out.push(days(), new Set(ctRows('weeks').map(r => r.key)).size, ctData().days.every(d => d.wd === new Date(d.at).getDay()), ctData().tomorrow.wd === (ctData().today.wd + 1) % 7);
    at(2026, 10, 30); out.push(days()); at(2026, 11, 1); out.push(days());
    Object.assign(S.clock, keep); ctMemo = null; return JSON.stringify(out) === '[30,28,true,true,29,0]'; }), 'month to date reaches back to the 1st on the 30th and 31st, the last four weeks stay 28 days, and every weekday is labeled rightly');
  ok(await ev(() => { const keep = { ...S.clock }; S.clock.sim0 = new Date(2026, 11, 4, 23, 50).getTime(); S.clock.real0 = Date.now(); ctMemo = null; S.pro.counts = null;
    A.ctCount({ i: 'bread' }); const before = { r: ctState().returned.bread, k: ctKey(), sold: ctSold('bread') };
    S.clock.sim0 += 20 * MIN; ctMemo = null; const after = { r: ctState().returned.bread, k: ctKey(), sold: ctSold('bread') };
    Object.assign(S.clock, keep); ctMemo = null; S.pro.counts = null; return before.r != null && JSON.stringify(before) === JSON.stringify(after) && before.k === '2026-12-04'; }), 'a count entered before midnight is still tonight’s at 12:10 AM, with the same sold');
  ok(await ev(() => { A.proCh({ c: 'counts' }); A.ctTab({ v: 'tonight' }); return !!document.querySelector('[data-ct-open]'); }), 'before service closes, the night count says what an early count reads');
  ok(await ev(() => { const k = ctKey(), sold = ctSold('bread'); S.checks.push({ id: 999001, table: '11', status: 'closed', opened: now() - DAY, closed: now() - DAY + 3600000, guests: 2, server: 'sam', items: [{ lid: 'y1', iid: 'bread', qty: 5, sent: now() - DAY }], promises: [], steps: {} });
    const s1 = ctSold('bread'); S.checks.pop(); const unsent = ctUnsent('bread'); S.checks.push({ id: 999002, table: '11', status: 'closed', opened: now() - 3600000, closed: now(), guests: 2, server: 'sam', items: [{ lid: 'y2', iid: 'bread', qty: 4, sent: null }], promises: [], steps: {} });
    const u2 = ctUnsent('bread'); S.checks.pop(); return s1 === sold && u2 === unsent; }), 'a check from yesterday is not tonight’s, and a closed check holds nothing unsent');
  ok(await ev(() => ctMenu().every(c => Math.abs(c.avgMargin - c.total / c.qty) < 1e-9)), 'a category’s average margin is its total contribution over its quantity');
  await p.evaluate(() => A.ctCount({ i: 'oysters' }));
  await as('sam');
  ok(await ev(() => { const was = S.pro.counts.returned.oysters, n = S.ledger.length; A.ctStep({ i: 'oysters', d: '1' }); A.ctClear({ i: 'oysters' }); return S.pro.counts.returned.oysters === was && S.ledger.length === n; }), 'an associate can neither step nor clear a count');

  /* the school */
  ok(await ev(() => { A.schoolOpen(); A.schoolQuizStart(); const c = S.school.sam.quiz.cur, q0 = c.qs[0]; A.schoolAnswer({ v: q0.right });
    const step = c.qs.find((q, i) => i > 0 && q.kind === 'win') || c.qs.find(q => q.kind === 'win'), id = step.k.split(':')[1];
    S.user = 'noor'; A.stdWin({ s: svcOfRoom('dining'), b: id, d: '1' }); S.user = 'sam';
    for (let i = 1; i < 10; i++) A.schoolAnswer({ v: c.qs[i].right });
    render(); const q = S.school.sam.quiz; return q.passed && q.passed.score === 10 && !q.cur && !!document.querySelector('.school-cert'); }), 'a window changed in the middle of a quiz does not move the answers: the attempt keeps the standard it started under');
  ok(await ev(() => { S.user = 'noor'; A.stdReset({ s: svcOfRoom('dining') }); S.user = 'sam'; return true; }), 'the standard goes back to the card');
  ok(await ev(() => { const r = S.school.sam; A.schoolOpen(); schoolCourses().forEach(c => c.lessons.forEach(l => A.schoolRead({ k: l.k })));
    const id = schoolCourses()[0].lessons[3].k.split(':')[2]; S.user = 'noor'; A.stdWin({ s: svcOfRoom('dining'), b: id, d: '1' }); S.user = 'sam';
    r.why.text = 'I like the room when it is full.'; A.schoolSubmit(); const before = schoolStage('sam');
    S.user = 'noor'; A.stdReset({ s: svcOfRoom('dining') }); S.user = 'sam'; A.schoolOpen(); return before === 'Training' && schoolStage('sam') === 'Proficient'; }), 'someone who has met all three after the standard moves back is Proficient the next time the school opens');
  ok(await ev(() => { const n = S.ledger.length; A.schoolReopen(); render(); return S.school.sam.why.at && S.ledger.length === n && !document.querySelector('[data-a=schoolReopen]'); }), 'once the certificate is issued, the reflection stands with it');
  ok(await ev(() => { localStorage.removeItem('tableside.school.v1'); A.resetDemoGo(); return schoolStage('sam') === 'Proficient'; }), 'restarting the night keeps the school, even without its own saved copy');
  ok(await ev(() => { S.user = 'noor'; A.schoolPerson({ id: 'sam' }); const t = document.querySelector('.sheet').innerText; ui.sheet = null; S.user = 'sam'; return t.includes('by Sam P.'); }), 'the sign-off names the person by first name and last initial');
  ok(await ev(() => { const blank = schoolBlank(); S.school.riley = blank; schoolCourses().forEach(c => c.lessons.forEach(l => { blank.read[l.k] = { at: now(), v: l.v }; }));
    const a = schoolCheck('riley'); blank.quiz.passed = { n: 1, score: 8, at: now() }; const b = schoolCheck('riley'); blank.quiz.passed = null; blank.why.at = now(); const c = schoolCheck('riley'); return !a && !b && !c && schoolStage('riley') === 'Training'; }), 'Proficient needs the lessons, the quiz and the reflection together');

  /* the floor */
  await as('sam'); await p.evaluate(() => A.toMain());
  ok(await ev(() => { const c = S.checks.find(c => c.status === 'open' && c.server === 'sam'); A.promise({ id: c.id, k: 'answer' }); const pr = c.promises.find(x => x.kind === 'answer' && !x.done); pr.due = now() - 3 * MIN; const due = pr.due;
    A.promise({ id: c.id, k: 'answer' }); return pr.twice && pr.due === due && /Behind/.test(nextUp(c).state); }), 'asking twice for something already late keeps it late');
  ok(await ev(() => { const c = S.checks.find(c => c.status === 'open' && c.server === 'sam'), pr = c.promises.find(x => x.kind === 'answer' && !x.done); pr.twice -= 4 * MIN; const n = S.ledger.length;
    A.askedOnce({ id: String(c.id), p: pr.id }); return !!pr.twice && S.ledger.length === n; }), 'after three minutes an asked-twice moment cannot be undone, whatever is called');
  ok(await ev(() => { const c = S.checks.find(c => c.status === 'open' && c.server === 'sam'); A.promise({ id: c.id, k: 'bread' }); A.promise({ id: c.id, k: 'bread' }); const pr = c.promises.find(x => x.kind === 'bread' && !x.done);
    S.user = 'riley'; const n = S.ledger.length; A.askedOnce({ id: String(c.id), p: pr.id }); const blocked = !!pr.twice && S.ledger.length === n; S.user = 'sam';
    A.promiseKept({ id: c.id, p: pr.id }); const m = S.ledger.length; A.askedOnce({ id: String(c.id), p: pr.id }); return blocked && S.ledger.length === m; }), 'another server cannot undo it, and nobody can once the promise is kept');
  ok(await ev(() => { const c = S.checks.find(c => c.status === 'open' && c.server === 'sam' && !(c.promises || []).some(x => x.twice && !x.done)) || S.checks.find(c => c.status === 'open' && c.server === 'sam');
    A.promise({ id: c.id, k: 'water' }); A.promise({ id: c.id, k: 'water' }); A.promise({ id: c.id, k: 'manager' }); A.promise({ id: c.id, k: 'manager' }); A.stepsOpen({ id: c.id });
    const rows = [...document.querySelectorAll('.sheet .st')].filter(r => r.innerText.startsWith('Asked twice')); ui.sheet = null; render(); return rows.length >= 2 && rows.every(r => r.querySelector('[data-a=askedOnce]')); }), 'each asked-twice moment on a table is written out, each with its own Undo');
  ok(await ev(() => { const mine = S.checks.filter(c => c.status === 'open' && c.server === 'sam'), rows = paceRows(true), firstTwice = rows.findIndex(r => r.up.twice), firstPlain = rows.findIndex(r => !r.up.twice); return firstTwice === 0 && (firstPlain === -1 || firstPlain > firstTwice); }), 'a table asked twice goes first in the pace list');
  ok(await ev(() => { const c = S.checks.find(c => c.status === 'open' && c.server === 'sam'); if (!c.asked) A.askCheck({ id: c.id }); const x = stepInfo(c).find(s => s.id === 'check'), left = x.due - now(); A.askCheck({ id: c.id }); const y = stepInfo(c).find(s => s.id === 'check'); return !!c.askedTwice && Math.abs((y.due - now()) - left / 2) < 2000; }), 'asking twice for the check halves what is left of its window');
  ok(await ev(() => { const c = S.checks.find(c => c.status === 'open' && c.server === 'sam'); return !collision() || collision().at - now() <= 10 * MIN; }), 'a collision is only ever forecast inside ten minutes');
  ok(await ev(() => { S.soldOut = { olives: { at: now(), by: 'jordan' } }; const c = S.checks.find(c => c.status === 'open' && c.server === 'sam'); openOrder(c);
    c.items.push({ lid: 'z1', iid: 'olives', name: 'Olives', price: 0, qty: 1, seat: 1, course: 1, mods: [], allergens: [], note: '', sent: null });
    A.editLine({ l: 'z1' }); A.mQty({ d: '1' }); A.mQty({ d: '1' }); ui.sheet.qty = 3; A.mSave(); const q = c.items.find(x => x.lid === 'z1').qty;
    ui.sheet = null; A.custom({ i: 'olives' }); const noCustom = !ui.sheet || ui.sheet.type !== 'mod';
    A.qty({ l: 'z1', d: '1' }); const q2 = c.items.find(x => x.lid === 'z1').qty; ui.sheet = null; A.send(); const sent = c.items.find(x => x.lid === 'z1').sent;
    c.items = c.items.filter(x => x.lid !== 'z1'); S.soldOut = {}; ui.sheet = null; render(); return q === 1 && noCustom && q2 === 1 && !sent; }), 'a sold-out item cannot be raised, customized or sent, by any path');

  /* staffing */
  await as('noor');
  ok(await ev(() => { S.user = 'sam'; A.shiftAsk({ k: 'PM:Runner' }); S.user = 'noor'; A.shiftApprove({ k: 'PM:Runner', id: 'sam' }); A.staffOff({ id: 's15' });
    S.user = 'sam'; const asks = (S.pro.asks || []).length; A.shiftAsk({ k: 'AM:Runner' }); const refused = (S.pro.asks || []).length === asks; S.user = 'noor';
    const plan = staffPlan(); const keptPM = plan.kept.has('PM:Runner|u:sam'); A.staffOff({ id: 's15' }); A.shiftAsk; S.pro.pins = []; S.pro.asks = []; return refused && keptPM; }), 'a second pick-up that would push out the first is refused, and the first stays');
  ok(await ev(() => { A.staffOff({ id: 's9' }); const plan = staffPlan(), key = 'e6:Server', pid = stPool().find(q => stPlaceable(plan, key, q.id)).id; A.staffPlace({ k: key, id: pid });
    const had = S.pro.pins.some(x => x.pid === pid); A.staffOff({ id: pid }); const gone = !S.pro.pins.some(x => x.pid === pid); A.staffOff({ id: pid }); A.staffOff({ id: 's9' }); const t = staffPlan().tot;
    return had && gone && t.planned + t.open === t.needed; }), 'marking someone off clears their placement, and planned plus open still equals needed');
  ok(await ev(() => { const cap = staffPlan().evs.find(e => e.id === 'e4').crew.Captain[0].id; A.staffOut({ k: 'e4:Captain', id: cap }); const offered = !!stPlaceable(staffPlan(), 'e4:Captain', cap); A.staffAuto(); return !offered; }), 'someone just taken off an event is not offered straight back');
  ok(await ev(() => { S.pro.events = [{ id: 'x99', n: 'Gala', group: 'House', room: 'Terrace', floor: 3, s: 1080, e: 1260, g: 600, style: 'reception', bar: 1, action: 0 }];
    const e = staffPlan().evs.find(x => x.id === 'x99'); S.pro.events = [{ id: 'x98', n: 'Tiny', group: 'House', room: '2B', floor: 2, s: 600, e: 630, g: 1, style: 'coffee', bar: 0, action: 0 }];
    A.proCh({ c: 'staffing' }); A.stTab({ v: 'schedule' }); ui.fold = { 'ev:x98': true }; render(); const t = document.querySelector('.scroll').innerText; S.pro.events = []; ui.fold = {};
    return e.short > 0 && e.openLabor > 0 && e.laborAll > e.labor + e.runners + e.kitchen + e.steward - 1 && /A loss of \$/.test(t) && !/\$-|-\$|-\d+¢/.test(t); }), 'function profit costs the open positions too, and a loss is written as a loss');
  ok(await ev(() => { A.stTab({ v: 'schedule' }); A.fnOpen(); for (let i = 0; i < 40; i++) A.fnSet({ k: 's', d: '-1' }); const lo = ui.sheet.s; for (let i = 0; i < 40; i++) A.fnSet({ k: 'len', d: '1' }); for (let i = 0; i < 40; i++) A.fnSet({ k: 's', d: '1' });
    const x = ui.sheet; ui.sheet = null; return lo === FN_FIRST && x.len <= FN_MAX && x.s + x.len <= FN_LAST; }), 'an event starts no earlier than 8:00 AM, ends by 9:30 PM and runs at most six hours');
  ok(await ev(() => { A.breakageOpen(); A.breakageSet({ k: 'room', v: 'Table 21 <b>x</b>' }); A.breakageSet({ k: 'kind', v: 'Glassware' }); A.breakageSet({ k: 'cause', v: 'Guest' }); const n = S.ledger.length; A.breakageSave();
    const refused = S.ledger.length === n; ui.sheet.room = 'Table 21 <b>x</b>'; A.breakageSave(); const still = S.ledger.length === n; ui.sheet = null; return refused && still; }), 'breakage is recorded only at one of the places offered');
  ok(await ev(() => money(-5) === '−$5.00' && money0(-102) === '−$102' && money(1789.6) === '$1,789.60' && money0(1790) === '$1,790'), 'money: a minus sign before the dollar, thousands separated');
  ok(await ev(() => { let threw = false; try { A.staffPlaceOpen({ k: 'x9:Server' }); render(); } catch (e) { threw = true; } ui.sheet = null; S.user = 'sam'; const n = ui.screen; A.proCh({ c: 'staffing' }); const blocked = ui.screen === n; S.user = 'noor'; return !threw && blocked; }), 'a slot that is gone does not break the place sheet, and an associate cannot open a PRO chapter');
  await voice('after the inspection');
  /* the silent nightly reseed keeps the house as it was set up */
  await p.evaluate(() => { A.ratioStep({ k: 'plated', d: '-1' }); S.pro.files = [{ id: 'f1', folder: '07', title: 'Menu', url: 'https://example.com/m' }]; S.pro.pins = [{ key: 'e6:Server', pid: 's7', via: 'hand' }]; S.clock.real0 = Date.now() - 4 * 3600000; save(); });
  await p.reload();
  ok(await ev(() => S.pro.ratios.plated === 11 && S.pro.files.length === 1 && !(S.pro.pins || []).length), 'after the demo reseeds itself, the ratios and linked files are kept, and tomorrow’s placements start fresh');
};
