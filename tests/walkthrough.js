const { chromium } = require('playwright');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL ' + m); } };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
  await p.evaluate(() => localStorage.clear()); await p.reload();
  const tap = async sel => { await p.locator(sel).first().click(); await p.waitForTimeout(40); };
  const ev = f => p.evaluate(f);
  const voice = async where => {
    const t = await p.evaluate(() => document.querySelector('#shell').innerText);
    ok(!/undefined|NaN|\[object|null/.test(t), `${where}: stray value in text: ${(t.match(/.{20}(undefined|NaN|\[object|null).{20}/) || [''])[0]}`);
    ok(!/!/.test(t), `${where}: exclamation mark`);
    ok(!/\bactually\b|sustainab|regenerat|\bvegan\b|unlock|supercharge|recognis|colour/i.test(t), `${where}: off-voice word`);
    ok(!/%/.test(t) || /gratuity/i.test(t), `${where}: percentage outside gratuity`);
    ok(!/····|\.\.\.\. \d{4}/.test(t), `${where}: truncated id`);
  };
  /* the door */
  await voice('door');
  ok(await p.title() === 'TABLESIDE' && (await p.locator('.door .place').innerText()).trim() === 'TABLESIDE', 'the app is named TABLESIDE on the door and in the title');
  ok(await p.locator('.k-leaf').count() === 0, 'no corner keys before sign-in');
  ok(await p.locator('.door a.pwlink[href="https://gotquid.com"]').count() === 1, 'Powered by LiQUID on the door, linked to gotquid.com');
  await tap('[data-a=doorHow]'); await voice('how'); await tap('.sheet [data-a=closeSheet]');
  await tap('[data-a=doorNone]'); await voice('none'); await tap('.sheet [data-a=closeSheet]');
  await tap('[data-a=doorQuid]'); await voice('passkey');
  await tap('[data-a=signin][data-id=alex]');
  ok(await ev(() => S.user === 'alex' && ui.screen === 'main' && ui.tab === 'book'), 'host lands on Book');
  ok(await ev(() => S.ledger[S.ledger.length - 1].event_type === 'session.started'), 'session.started written');
  /* four keys, golden frame */
  const box = async s => p.locator(s).boundingBox();
  const leaf = await box('.k-leaf img'), inv = await box('.k-invite'), pearl = await box('.k-pearl'), lotus = await box('.k-lotus'), glyph = await box('.k-lotus svg');
  ok(Math.round(leaf.x) === 21 && Math.round(leaf.y) === 21 && Math.round(leaf.height) === 34, `leaf at 21,21 and 34 tall: ${JSON.stringify(leaf)}`);
  ok(Math.abs(leaf.width - 34 * 92 / 144) < .6, 'leaf keeps its 92:144 proportion');
  ok(Math.round(390 - inv.x - inv.width) === 21 && Math.round(inv.y) === 21 && Math.round(inv.height) === 34, `invite top right, 34 tall: ${JSON.stringify(inv)}`);
  ok(Math.round(pearl.x) === 21 && Math.round(pearl.width) === 34 && Math.round(pearl.height) === 34, 'pearl bottom left, 34');
  ok(Math.round(lotus.width) === 55 && Math.round(844 - lotus.y - lotus.height) === 21 && Math.round(390 - lotus.x - lotus.width) === 21, 'lotus bottom right, 55, touching the 21 margin');
  ok(Math.round(glyph.width) === 34, 'lotus glyph is one step down, 34');
  ok(Math.abs((pearl.y + pearl.height / 2) - (lotus.y + lotus.height / 2)) < .6, 'bottom row shares one centre line');
  ok(await p.locator('.keys > button').count() === 4, 'exactly four keys');
  await voice('book');
  /* tap targets */
  const small = await p.evaluate(() => [...document.querySelectorAll('button,[role=button]')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'); const ext = a.content !== 'none' && a.position === 'absolute' ? [parseFloat(a.top) || 0, parseFloat(a.left) || 0] : [0, 0]; return { a: e.dataset.a, w: r.width - 2 * Math.min(0, ext[1]), h: r.height - 2 * Math.min(0, ext[0]) }; }).filter(x => x.h < 43.5).map(x => x.a + ':' + Math.round(x.h)));
  ok(small.length === 0, 'tap targets under 44 high: ' + [...new Set(small)].join(' '));
  /* seat the party at the door */
  await p.locator('.row', { hasText: 'Daniel Reyes' }).locator('[data-a=resSeat]').click();
  await voice('seat sheet');
  await tap('[data-a=seatAt][data-t="13"]');
  ok(await ev(() => !!openFor('13') && resById(openFor('13').resId).status === 'seated'), 'Daniel seated at 13');
  ok(await ev(() => S.ledger.some(e => e.event_type === 'place.visited' && e.place_id === 'plc_dining.t13')), 'place.visited for the table');
  /* missed, then restored: correction is an event */
  await p.locator('.row', { hasText: 'Elise Fontaine' }).locator('[data-a=resOpen]').click(); await voice('res sheet');
  await tap('[data-a=resNoShow]');
  ok(await ev(() => S.res.find(r => guestName(r.pid) === 'Elise Fontaine').status === 'noshow' && S.ledger[S.ledger.length - 1].event_type === 'reservation.missed'), 'missed booking written as reservation.missed');
  await tap('#toast [data-a=resRestore]');
  ok(await ev(() => S.res.find(r => guestName(r.pid) === 'Elise Fontaine').status !== 'noshow' && S.ledger[S.ledger.length - 1].event_type === 'event.reversed'), 'restore writes event.reversed');
  /* waitlist: an anon record, then the person claims it */
  await tap('[data-a=invite]'); await voice('invite'); await tap('[data-a=wlAdd]');
  await p.fill('[data-in=wlName]', 'Test Person'); await p.fill('[data-in=wlPhone]', '(212) 555-0142'); await voice('wl sheet');
  await tap('[data-a=wlSave]');
  ok(await ev(() => { const g = S.guests.find(x => x.name === 'Test Person'); return g && g.anon && g.anon.startsWith('0000') && !g.quid && g.pid.startsWith('anon_'); }), 'walk-up guest is an anon record');
  ok(await ev(() => S.guests.filter(g => g.phone === '(212) 555-0142').length === 1 && !S.guests.find(g => g.name === 'Test Person').merged.length), 'a matching phone number links nothing');
  await tap('[data-a=tab][data-t=guests]'); await voice('guests');
  await p.locator('.row', { hasText: 'Test Person' }).first().locator('[data-a=guestOpen]').click(); await voice('anon guest');
  ok(await ev(() => S.access.some(a => a.pid === ui.guestPid && a.purpose === 'guest book')), 'opening a record writes the access log');
  ok(await p.locator('.blank', { hasText: 'Not asked' }).count() >= 1, 'blank allergies read Not asked');
  await tap('[data-a=prefsOpen]'); await tap('[data-a=prefNone]'); await tap('[data-a=prefSave]');
  ok(await ev(() => { const g = guestOf(ui.guestPid); return g.asked && g.asked.by === 'Alex' && !g.allergies.length; }) && await p.getByText(/Checked \d+ \w+ · by Alex/).count() === 1, 'asked and none is recorded with who and when');
  await tap('[data-a=quidOpen][data-mode=identify]'); await tap('[data-a=quidDemo]'); await voice('quid sheet');
  const q1 = await ev(() => ui.sheet.val);
  await tap('[data-a=quidGo]');
  ok(await ev(() => { const g = guestOf(ui.guestPid); return g.name === 'Test Person' && g.quid && !g.anon && g.pid.startsWith('per_') && S.wait.some(w => w.pid === g.pid); }), 'the person presents a QUID and the record is theirs');
  ok(await ev(() => S.ledger.some(e => e.event_type === 'person.identified' && e.payload.from_anon)), 'person.identified written');
  ok((await p.locator('.quid').first().innerText()).replace(/\s/g, '') === q1, 'QUID shown whole, four groups');
  await voice('claimed guest');
  /* what a person shares, and nothing else */
  await tap('[data-a=guestBack]');
  for (let i = 0; i < 2; i++) { await tap('[data-a=quidOpen][data-mode=find]'); await tap('[data-a=quidDemo]'); await tap('[data-a=quidGo]'); await voice('found guest ' + i); await tap('[data-a=guestBack]'); }
  ok(await ev(() => { const g = S.guests.find(x => x.name === 'Bastien Moreau'); return g && g.diet.length === 1 && g.seating.length === 0 && g.asked && g.asked.by === 'the guest'; }), 'Bastien shares diet and allergies, not seating');
  ok(await ev(() => { const g = S.guests.find(x => x.name === 'Adaeze Nwosu'); return g && g.allergies.length === 2 && g.seating.length === 0 && g.diet.length === 0; }), 'Adaeze shares allergies only');
  ok(await ev(() => !JSON.stringify(S.guests).includes('known')), 'no cross-venue disclosure stored');
  /* a bad QUID is refused before any lookup */
  await tap('[data-a=quidOpen][data-mode=find]');
  for (const d of '1234567890123456') await tap(`[data-a=quidKey][data-d="${d}"]`);
  const before = await ev(() => S.guests.length);
  await tap('[data-a=quidGo]');
  ok(await ev(() => S.ledger[S.ledger.length - 1].event_type === 'door.refused') && before === await ev(() => S.guests.length), 'bad check digit refused, door.refused written, nobody created');
  await tap('.sheet [data-a=closeSheet]');
  /* new booking */
  await tap('[data-a=invite]'); await tap('[data-a=nrStart]'); await voice('new booking');
  await tap('[data-a=nrParty][data-n="4"]');
  await p.locator('[data-a=nrDay]').nth(2).click();
  await p.locator('.slot:not([disabled])').nth(5).click();
  await p.fill('[data-in=nrQ]', 'maya'); await tap('[data-a=nrGuest]');
  await tap('[data-a=nrOcc][data-v=Anniversary]'); await voice('new booking filled');
  await tap('[data-a=nrSave]');
  ok(await ev(() => { const r = S.res[S.res.length - 1]; return guestName(r.pid) === 'Maya Okafor' && r.party === 4 && r.occasion === 'Anniversary' && ui.day === dayKey(r.at); }), 'booking saved and the book moves to that day');
  await voice('book other day');
  ok(await p.locator('.daynav button').first().isEnabled(), 'day nav has a way back');
  await p.locator('.daynav button').first().click(); await p.locator('.daynav button').first().click();
  ok(await ev(() => ui.day === null), 'back to today');
  await tap('[data-a=bookView][data-v=time]'); await voice('timeline'); await tap('[data-a=bookView][data-v=list]');
  /* the house */
  await tap('[data-a=os]'); await voice('house');
  ok(await p.locator('.foot a.pwlink').count() === 1 && await p.locator('.foot img.lab').count() === 2, 'house carries Powered by LiQUID and the Lilli Lab wordmark file');
  await tap('[data-a=look][data-v=pearl]');
  ok(await ev(() => document.documentElement.dataset.look === 'pearl' && getComputedStyle(document.body).backgroundColor === 'rgb(10, 10, 10)'), 'Black Pearl register applies');
  await tap('[data-a=look][data-v=auto]');
  await tap('[data-a=ledgerOpen]'); await tap('[data-a=verify]'); await voice('ledger');
  ok(await ev(() => ui.verify && ui.verify.ok), 'chain verifies');
  await tap('[data-a=evtToggle]'); ok(await p.locator('.json').count() === 1, 'event opens whole');
  ok(await ev(() => { const e = S.ledger[0]; return ['event_id', 'event_type', 'actor_id', 'place_id', 'thing_id', 'tenant_id', 'node_id', 'occurred_at', 'received_at', 'payload', 'prev_hash', 'hash'].every(k => k in e) && !('person_id' in e); }), 'event carries the five identifiers and the platform field names');
  for (const q of ['next', 'wait', 'late', 'allergy', 'pace']) { await tap('[data-a=ask]'); await tap(`[data-a=askQ][data-q=${q}]`); await voice('ask ' + q); ok(await p.locator('.answer .tag').count() >= 1, `LILLI answers ${q} with a claim tag`); await tap('.sheet [data-a=closeSheet]'); }
  await tap('[data-a=you]'); await voice('you'); await tap('[data-a=signout]');
  ok(await ev(() => S.user === null && ui.screen === 'door' && S.ledger[S.ledger.length - 1].event_type === 'session.ended'), 'sign out returns to the door');
  /* a server's night */
  await tap('[data-a=doorQuid]'); await tap('[data-a=signin][data-id=sam]');
  ok(await ev(() => ui.tab === 'floor'), 'server lands on Floor'); await voice('floor');
  await tap('g[data-t="22"]'); await voice('table sheet'); await tap('.sheet [data-a=closeSheet]');
  await tap('[data-a=tab][data-t=book]');
  await p.locator('.row', { hasText: 'Maya Okafor' }).locator('[data-a=resArrive]').click();
  await tap('#toast [data-a=resSeat]'); await tap('[data-a=seatAt][data-t="22"]');
  ok(await ev(() => ui.screen === 'order' && cur().table === '22'), 'seating my own table opens the order'); await voice('order');
  await tap('[data-a=add][data-i=gspritz]');
  await tap('[data-a=cat][data-c=sweet]'); await tap('[data-a=add][data-i=cheese]');
  ok(await ev(() => ui.sheet && ui.sheet.type === 'alert'), 'allergy on file stops the add'); await voice('alert');
  await tap('[data-a=alertAdd]');
  await tap('[data-a=cat][data-c=main]'); await tap('[data-a=add][data-i=cauli]'); await voice('options');
  ok(await p.locator('.opt.hit', { hasText: 'Romesco' }).count() === 1, 'the option with the allergen is marked in words');
  await tap('[data-a=mOpt][data-o=Chimichurri]'); await tap('[data-a=mSave]');
  await tap('[data-a=tray]'); await voice('review'); await tap('.sheet [data-a=send]');
  ok(await ev(() => { const e = S.ledger[S.ledger.length - 1]; return e.event_type === 'order.sent' && e.payload.lines.length === 3 && e.payload.lines.some(l => l.allergy && l.allergy[0] === 'Tree Nuts') && !JSON.stringify(e).includes('Maya'); }), 'order.sent carries the allergy and no name');
  await tap('#toast [data-a=ticket]'); await voice('ticket'); ok(await p.locator('.ticket .a').count() === 1, 'allergy prints inverted'); await tap('.sheet [data-a=closeSheet]');
  await tap('[data-a=seatGuests]'); await tap('[data-a=quidOpen][data-mode=seat]'); await tap('[data-a=quidDemo]'); await tap('[data-a=quidGo]'); await voice('who is here');
  ok(await ev(() => Object.keys(cur().seatPid).length === 2 && S.ledger[S.ledger.length - 1].event_type === 'door.entered'), 'a QUID on a seat attaches the guest');
  await tap('.sheet [data-a=closeSheet]');
  await tap('[data-a=toCheck]'); await voice('check'); await tap('[data-a=checkView][data-v=seat]');
  await tap('[data-a=print]'); await tap('[data-a=printTo]');
  await tap('[data-a=pay]'); await voice('pay');
  await tap('[data-a=toGuest]');
  ok(await p.locator('.keys').count() === 0 && await p.locator('.guestface a.pwlink').count() === 1, 'guest-facing screen: keys away, Powered by LiQUID present'); await voice('tip');
  await tap('[data-a=tip][data-p="20"]'); await voice('tap'); await tap('[data-a=tapCard]'); await p.waitForTimeout(1500); await voice('receipt');
  await tap('[data-a=receipt][data-k=email]'); await tap('[data-a=receiptDone]'); await voice('thanks'); await tap('[data-a=serverBack]');
  ok(await ev(() => !openFor('22') && S.dirty['22'] && S.ledger.some(e => e.event_type === 'check.closed' && e.place_id === 'plc_dining.t22')), 'paid, closed, table needs a reset');
  ok(await ev(() => { const g = S.guests.find(x => x.name === 'Maya Okafor'); return g.visits === 15 && g.fav.gspritz === 10; }), 'what she ordered is remembered against her');
  await tap('g[data-t="22"]'); await tap('[data-a=tableReady]');
  ok(await ev(() => !S.dirty['22']), 'table back on the floor');
  await tap('[data-a=tab][data-t=checks]'); await voice('checks'); await tap('[data-a=checksTab][data-t=closed]'); await tap('[data-a=openCheck]'); await voice('closed check');
  await tap('[data-a=toMain]');
  ok(await ev(() => verifyChain().ok), 'chain still intact at the end');
  /* reload keeps the night */
  const len = await ev(() => S.ledger.length); await p.reload();
  ok(await ev(() => S.user === 'sam' && ui.screen === 'main') && len === await ev(() => S.ledger.length), 'reload keeps the session and the ledger');
  await tap('[data-a=os]'); await tap('[data-a=resetDemo]'); await tap('[data-a=resetDemoGo]');
  ok(await p.evaluate(len => S.ledger.length < len && S.user === 'sam' && !S.guests.some(g => g.name === 'Test Person'), len), 'restart clears the demo');
  console.log(`${n - fails}/${n} checks passed`, errs.length ? '\nPAGE ERRORS:\n' + [...new Set(errs)].join('\n') : '· no page errors');
  await b.close();
})();
