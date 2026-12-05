/* Fingertip Home walkthrough: arrival by hold, the four corner fans (hold, slide, lift; flick; a hold that stays open
   for taps), the pearl's live look preview, the rail and its pause, the rings read by touch, swipe rows, the wheel,
   drag and drop, hold-to-commit (lift early and nothing happens), sheets let go by dragging, edge back, the leaf's
   double tap, reach, every look, three phone sizes, voice and tap targets.
   Run: node build.mjs && node tests/fingertip.js */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL ' + m); } };
(async () => {
  const file = path.resolve(__dirname, '../fingertip.html');
  const html = fs.readFileSync(file, 'utf8'), text = html.replace(/data:[^"')]+/g, '');
  const banned = ['Morgan Stanley', '1585', 'Broadway', 'Greenmarket', 'Book Club', 'Creative Studio', 'Command Center', 'The Porch', 'Iron Bistro', 'Midtown Deli', 'Farmer’s Market', "Farmer's Market", 'Market Bar',
    'Clean & Simpl', 'Garden Table', 'Chef’s Showcase', "Chef's Showcase", 'Café XYZ', 'cafexyz', 'Thrive', 'Fauchon', 'A Study in Bloom', 'Elyxair', 'Studio 555', 'Le Petite', 'HYDR8', 'Planet Forward',
    'Sakura', 'Sushi on 3', 'Compass', 'Displays2Go', 'Porch Punch', 'Golden Hour', 'Alex Chen', 'Levi', 'Studio Central', 'Social F+B', 'Jordan', 'Agilysys', 'BrightSign', 'Appspace', 'Samsung', 'Topanga', 'openai'];
  ok(banned.every(w => !text.includes(w)) && !/\bToast\b/.test(text), 'no client, vendor or personal name in the build: ' + banned.filter(w => text.includes(w)).join(', '));
  ok(/<input type="checkbox" switch/.test(html) && /lab\.click\(\)/.test(html), 'the haptic switch and the same-instant click are in the build');

  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + file);
  await p.evaluate(() => localStorage.clear()); await p.reload();
  const ev = (f, a) => p.evaluate(f, a);
  const box = async s => (await p.$(s)).boundingBox();
  const center = async s => { const r = await box(s); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const hold = async (s, ms) => { const [x, y] = await center(s); await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); await p.waitForTimeout(420); };
  const drag = async (x0, y0, x1, y1, steps = 12) => { await p.mouse.move(x0, y0); await p.mouse.down(); await p.mouse.move(x1, y1, { steps }); await p.mouse.up(); await p.waitForTimeout(420); };
  const tap = async s => { const [x, y] = await center(s); await p.mouse.click(x, y); await p.waitForTimeout(380); };
  const h1 = () => ev(() => { const v = document.querySelector('#v-app'); return (v.hidden ? document.querySelector('#homeH') : v.querySelector('h1')).textContent; });
  const toastText = () => ev(() => document.querySelector('#toast span') && document.querySelector('#toast span').textContent);
  const view = () => ev(() => document.querySelector('#v-home').hidden ? 'app' : 'home');
  const voice = async where => {
    const t = await ev(() => document.querySelector('#app').innerText);
    ok(!/undefined|NaN|\[object|null|Infinity/.test(t), `${where}: stray value: ${(t.match(/.{20}(undefined|NaN|\[object|null|Infinity).{20}/) || [''])[0]}`);
    ok(!/!|%/.test(t), `${where}: exclamation mark or percentage`);
    ok(!/\bactually\b|sustainab|regenerat|\bvegan\b|unlock|supercharge|recognis|colour/i.test(t), `${where}: off-voice word`);
    ok(!/ — |^—$|\.\.(?!\.)/m.test(t), `${where}: a dash for a value or a double period`);
  };
  const targets = async where => {
    const small = await ev(() => [...document.querySelectorAll('button,[role=button],[data-a],label.pad,.key')].filter(e => e.getClientRects().length && !e.closest('[aria-hidden=true],#fan:not(.open)') && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.qs[style]')).map(e => {
      const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'); let w = r.width, h = r.height;
      if (a.content !== 'none' && a.position === 'absolute') { w -= (parseFloat(a.left) || 0) + (parseFloat(a.right) || 0); h -= (parseFloat(a.top) || 0) + (parseFloat(a.bottom) || 0); }
      return { n: e.className + ':' + e.textContent.trim().slice(0, 12), w, h };
    }).filter(x => x.h < 43.5 || x.w < 43.5).map(x => `${x.n} ${Math.round(x.w)}x${Math.round(x.h)}`));
    ok(small.length === 0, `${where}: tap targets under 44: ${small.join(' | ')}`);
  };

  /* arrival: a quick tap does not enter; a hold to the full ring, then a lift, does */
  ok(await p.title() === 'Fingertip Home', 'the page is named Fingertip Home');
  await voice('arrival');
  ok(await ev(() => document.getElementById('stage').inert), 'the frame waits behind the arrival');
  await hold('#orb', 300);
  ok(await ev(() => !!document.querySelector('#arrive:not(.gone)')) && /Hold until the ring closes/.test(await ev(() => document.getElementById('orbCap').textContent)), 'a short press does not enter, and says how');
  await hold('#orb', 1350); await p.waitForTimeout(900);
  ok(await ev(() => !document.querySelector('#arrive') || document.querySelector('#arrive').classList.contains('gone')) && !(await ev(() => document.getElementById('stage').inert)), 'a full hold, then a lift, enters');
  ok(await ev(() => ['leaf', 'invite', 'pearl', 'lotus'].every(k => document.querySelector(`.key[data-k=${k}]`))), 'the four corner keys are there');
  const kb = await ev(() => Object.fromEntries(['leaf', 'invite', 'pearl', 'lotus'].map(k => { const r = document.querySelector(`.k-${k}`).getBoundingClientRect(); return [k, [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom, r.width, r.height]]; })));
  ok(kb.leaf[0] === 21 && kb.leaf[1] === 21 && kb.leaf[5] === 34 && kb.invite[2] === 21 && kb.invite[1] === 21 && kb.pearl[0] === 21 && kb.pearl[3] === 31.5 && kb.pearl[4] === 34 && kb.lotus[2] === 21 && kb.lotus[3] === 21 && kb.lotus[4] === 55, 'composition E at phone size: 21 margins, leaf 34, pearl 34 at 31.5, lotus 55: ' + JSON.stringify(kb));
  await voice('home'); await targets('home');
  ok(await h1() === 'Four things want you', 'home names how many things want you');

  /* the pearl: hold, slide through the looks (each previews live), lift to keep */
  { const [x, y] = await center('.k-pearl'); await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(650);
    ok(await ev(() => document.getElementById('fan').classList.contains('open') && document.querySelectorAll('.fp').length === 5), 'holding the pearl opens five looks');
    await p.mouse.move(x + 20, y - 21 - 25 - 58 * 3 - 30, { steps: 8 }); await p.waitForTimeout(150);
    ok(await ev(() => document.documentElement.dataset.look) === 'oldmoney', 'sliding over Old Money shows it before you lift');
    await p.mouse.move(x, y, { steps: 6 }); await p.waitForTimeout(150);
    ok(await ev(() => document.documentElement.dataset.look) === 'pearl', 'sliding back to the key puts the look back');
    await p.mouse.move(x + 20, y - 21 - 25 - 58 * 2 - 30, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(450); }
  ok(await ev(() => document.documentElement.dataset.look === 'mariana' && localStorage.getItem('fingertip.look') === 'mariana'), 'lifting on Mariana keeps it on this device');
  ok(/Mariana, kept on this device/.test(await toastText()), 'and says so');

  /* the lotus: a hold that ends on the key stays open for taps */
  await hold('.k-lotus', 700);
  ok(await ev(() => document.getElementById('fan').classList.contains('open') && document.querySelector('.k-lotus').classList.contains('bloom')), 'a hold released on the lotus leaves the questions open, the lotus in bloom');
  await tap('.fp[data-i="1"]');
  ok(await ev(() => document.querySelector('#sheet').classList.contains('open') && /Where is the longest line/.test(document.querySelector('.sheet h2').textContent)), 'a tap on a question asks it');
  ok(await ev(() => /Market hall: 9 in line/.test(document.querySelector('.answer').textContent) && document.querySelectorAll('.answer .tag').length === 4), 'the answer leads with the longest line, every line tagged');
  await voice('ask'); await targets('ask');
  { const r = await box('.grab'); await drag(r.x + r.width / 2, r.y + 10, r.x + r.width / 2, r.y + 260, 8); }
  ok(!(await ev(() => document.querySelector('#sheet').classList.contains('open'))), 'dragging the sheet down lets it go');

  /* the rings: touch and slide to read; the rail: tap to focus, pause to open */
  { const r = await box('#pulse'); await p.mouse.move(r.x + r.width / 2, r.y + r.height * (100 - 80) / 200); await p.mouse.down(); await p.waitForTimeout(150);
    ok(/Kitchen/.test(await ev(() => document.getElementById('ctr').textContent)) && /3 of 6/.test(await ev(() => document.getElementById('ctr').textContent)), 'touching the second ring reads the kitchen: 3 of 6 dishes last through lunch');
    await p.mouse.move(r.x + r.width / 2, r.y + r.height * (100 - 56) / 200, { steps: 4 }); await p.waitForTimeout(120);
    ok(/Tomorrow/.test(await ev(() => document.getElementById('ctr').textContent)), 'sliding inward reads the next ring');
    await p.mouse.up(); await p.waitForTimeout(420); }
  { const r = await box('.rail'); await p.mouse.click(r.x + r.width * .625, r.y + r.height / 2); await p.waitForTimeout(700); }
  ok(await ev(() => document.querySelector('.rail [aria-selected=true]').textContent) === 'Building' && await view() === 'home', 'a tap on the rail focuses that card and stays home');
  { const r = await box('.rail'); await p.mouse.move(r.x + r.width * .125, r.y + r.height / 2); await p.mouse.down(); await p.waitForTimeout(900); await p.mouse.up(); await p.waitForTimeout(700); }
  ok(await view() === 'app' && await h1() === 'Five tables want you', 'a pause on Floor opens it');

  /* the floor: swipe right to settle, left to call a manager, undo */
  await voice('floor'); await targets('floor');
  { const r = await box('.sw-face'); await drag(r.x + 40, r.y + r.height / 2, r.x + 100, r.y + r.height / 2, 6); }
  ok(await ev(() => document.querySelectorAll('#rows .sw-row').length) === 5, 'a short swipe springs back and changes nothing');
  { const r = await box('.sw-face'); await drag(r.x + 40, r.y + r.height / 2, r.x + 220, r.y + r.height / 2 + 4, 12); await p.waitForTimeout(300); }
  ok(await ev(() => document.querySelectorAll('#rows .sw-row').length) === 4 && /Table 14 handled/.test(await toastText()), 'a swipe past 89 px settles table 14');
  { const r = await box('.sw-face'); await drag(r.x + 260, r.y + r.height / 2, r.x + 60, r.y + r.height / 2, 12); await p.waitForTimeout(300); }
  ok(/A manager is on the way to table 7/.test(await toastText()), 'a swipe left calls a manager');
  await tap('#toast button'); await p.waitForTimeout(200);
  ok(await ev(() => document.querySelectorAll('#rows .sw-row').length) === 4 && await h1() === 'Four tables want you', 'undo brings table 7 back');

  /* the leaf: a flick straight into the fan, slide to Kitchen, lift */
  { const [x, y] = await center('.k-leaf'); await drag(x, y, x + 50, y + 17 + 21 + 2 * 58 + 25, 10); await p.waitForTimeout(300); }
  ok(await h1() === 'Grain bowls run out at 12:10 PM', 'a flick from the leaf opens the kitchen');
  await voice('kitchen'); await targets('kitchen');
  ok(await ev(() => document.querySelector('.hold .lb').textContent) === 'Hold to fire 20 bowls' && /20 ready at 12:04 PM, then they last to 1:30 PM/.test(await ev(() => document.getElementById('pickLine').textContent)), 'the wheel starts at the number that lasts to 1:30 PM');
  await ev(() => { document.getElementById('wheel').scrollTop = 11 * 55; }); await p.waitForTimeout(300);
  ok(await ev(() => document.querySelector('.hold .lb').textContent) === 'Hold to fire 24 bowls', 'turning the wheel changes the long key');
  await hold('.hold[data-g=hold]', 400);
  ok(await ev(() => document.querySelector('.hold[data-g=hold]').getAttribute('data-h') === 'fire' && !/fired/.test(document.querySelector('#toast').textContent)) && /Keep holding/.test(await toastText()), 'lifting early fires nothing and says how');
  await hold('.hold[data-g=hold]', 1150);
  ok(/24 grain bowls fired. Ready at 12:04 PM/.test(await toastText()) && await h1() === 'Herb chicken wraps run out at 12:27 PM', 'a full hold, then a lift, fires 24 and the kitchen moves to the next dish');
  ok(await ev(() => document.querySelector('.hold .lb').textContent) === 'Hold to fire 14 wraps', 'with the number that carries the wraps through lunch');

  /* the building: hold the leaf, lift on the key, tap Building; drag three people; hold to send */
  await hold('.k-leaf', 700); await tap('.fp[data-i="3"]');
  ok(await h1() === 'The market hall line is 9 deep', 'a hold on the leaf, then a tap, opens the building');
  await voice('building'); await targets('building');
  await hold('.hold[data-g=hold]', 300);
  ok(/Drag a person onto an outlet first/.test(await toastText()), 'the long key waits for a move');
  for (const [who, to] of [['Theo M.', 'market'], ['Ari D.', 'market'], ['Kai B.', 'coffee']]) {
    await ev(w => { const sc = document.getElementById('appScroll'); sc.scrollTop = 0; const m = document.querySelector(`.mate[data-who="${w}"]`); if (m.getBoundingClientRect().bottom > innerHeight - 160) sc.scrollTop = m.getBoundingClientRect().bottom - innerHeight + 200; }, who); await p.waitForTimeout(120);
    const m = await box(`.mate[data-who="${who}"]`), o = await box(`.out[data-o=${to}]`);
    await drag(m.x + 30, m.y + 25, o.x + o.width / 2, o.y + o.height / 2, 14);
  }
  ok(await ev(() => document.querySelector('.hold .lb').textContent) === 'Hold to send three moves', 'three moves wait on the long key');
  ok(await ev(() => /About 3 in ten minutes/.test(document.querySelector('.out[data-o=market]').textContent) && /About 3 in ten minutes/.test(document.querySelector('.out[data-o=bistro]').textContent)), 'the market hall and the bistro show their lines in ten minutes');
  await hold('.hold[data-g=hold]', 1150);
  ok(/Theo M., Ari D. and Kai B. have it on their phone/.test(await toastText()) && await h1() === 'Every line is short', 'sent: every line is short');

  /* the edge: drag from the left edge to go back */
  await drag(6, 500, 60, 502, 6); await p.waitForTimeout(300);
  ok(await view() === 'app', 'a short edge drag stays');
  await drag(6, 500, 240, 504, 10); await p.waitForTimeout(400);
  ok(await view() === 'home' && await h1() === 'Three things want you', 'an edge drag past 90 px goes home, where three things still want you');

  /* tomorrow: swipe to approve or hold, then publish */
  await ev(() => document.querySelector('.card[data-app=tomorrow]').scrollIntoView()); await p.waitForTimeout(300);
  await tap('.card[data-app=tomorrow]'); await p.waitForTimeout(300);
  ok(await h1() === 'Three changes wait for you' && await ev(() => document.querySelector('.hold[data-g=hold]').getAttribute('aria-disabled')) === 'true', 'tomorrow opens with publishing closed');
  await voice('tomorrow'); await targets('tomorrow');
  for (const dir of [1, 1, -1]) {
    const idx = await ev(() => [...document.querySelectorAll('.chg')].findIndex(x => !x.querySelector('.pill.sage,.pill.amber')));
    const r = await (await p.$$('.chg .sw-face'))[idx].boundingBox(); await drag(r.x + r.width / 2, r.y + 30, r.x + r.width / 2 + dir * 150, r.y + 32, 12); await p.waitForTimeout(150);
  }
  ok(await h1() === 'Two changes are ready to publish' && await ev(() => document.querySelector('.hold .lb').textContent) === 'Hold to publish two changes', 'two approved, one held, ready to publish');
  await hold('.hold[data-g=hold]', 1500);
  ok(/Two changes published for 5:00 PM/.test(await toastText()) && await h1() === 'Tomorrow is published', 'published');

  /* the leaf: two taps go back; reach brings the top keys down */
  { const [x, y] = await center('.k-leaf'); await p.mouse.click(x, y); await p.waitForTimeout(90); await p.mouse.click(x, y); await p.waitForTimeout(600); }
  ok(await view() === 'home', 'a double tap on the leaf goes back');
  ok(await h1() === 'Two things want you', 'two things still want you: the floor and the wraps');
  await ev(() => { const sc = document.querySelector('#v-home .scroll') || document.querySelector('#v-home'); sc.scrollTop = 0; }); await p.waitForTimeout(200);
  { const r = await box('.hello'); await drag(r.x + 100, r.y + 20, r.x + 104, r.y + 220, 10); await p.waitForTimeout(500); }
  const reach = await ev(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--reach')));
  ok(reach > 250 && (await box('.k-invite')).y > 250, 'pulling the top down brings the top keys within reach: ' + reach);
  await tap('#reachcatch');
  ok(await ev(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--reach'))) === 0, 'a tap above raises it again');

  /* you: looks, settings, the feel test */
  await tap('.k-pearl');
  await voice('you'); await targets('you');
  await tap('.seg button[data-k=method][data-v=B]');
  ok(await ev(() => document.querySelectorAll('.key > .hxo').length === 5 && localStorage.getItem('fingertip.method') === 'B'), 'method B puts a real switch under each corner key');
  await tap('.seg button[data-k=method][data-v=A]');
  ok(await ev(() => document.querySelectorAll('.key > .hxo').length === 0), 'method A takes them away');
  await tap('.seg button[data-k=sound][data-v=false]');
  ok(await ev(() => localStorage.getItem('lilli.sound') === 'off'), 'sound off is kept under the shared Lilli key');
  for (const [k, v, want] of [['still', 'true', 'on'], ['still', 'false', 'off'], ['haptics', 'false', 'off'], ['haptics', 'true', 'on']]) {
    await ev(([k, v]) => document.querySelector(`.seg button[data-k=${k}][data-v=${v}]`).scrollIntoView({ block: 'center' }), [k, v]); await p.waitForTimeout(150);
    await tap(`.seg button[data-k=${k}][data-v=${v}]`);
    ok(await ev(([k, v]) => localStorage.getItem('fingertip.' + k) === (v === 'true' ? 'on' : 'off') && document.querySelector(`.seg button[data-k=${k}][data-v=${v}]`).getAttribute('aria-pressed') === 'true', [k, v]), `${k} ${want} is kept and shown as chosen`);
  }
  ok(await ev(() => !document.documentElement.classList.contains('still')), 'full motion takes the still class away');
  for (const pad of ['padA', 'padB', 'padC', 'padD']) { await ev(s => document.querySelector(`[data-a=${s}]`).scrollIntoView({ block: 'center' }), pad); await tap(`[data-a=${pad}]`); }
  ok(await ev(() => document.getElementById('hxC').checked && document.getElementById('hxD').checked && document.querySelector('[data-a=padB] .hxo').checked), 'pads B, C and D toggle their own real switches');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);

  /* every look, in every place */
  for (const lk of ['pearl', 'beyond', 'mariana', 'oldmoney', 'ivory']) {
    await ev(l => { document.documentElement.dataset.look = l; }, lk);
    await voice(`look ${lk}`);
    ok(await ev(() => getComputedStyle(document.querySelector('#app')).backgroundColor !== 'rgba(0, 0, 0, 0)'), `${lk} has its own ground`);
  }
  ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));

  /* three more sizes: nothing wider than the frame, the fans inside it */
  for (const [w, h] of [[375, 667], [360, 740], [430, 932]]) {
    const q = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true }); const e2 = []; q.on('pageerror', e => e2.push(e.message));
    await q.goto('file://' + file);
    const r = await (await q.$('#orb')).boundingBox(); await q.mouse.move(r.x + 72, r.y + 72); await q.mouse.down(); await q.waitForTimeout(1300); await q.mouse.up(); await q.waitForTimeout(1000);
    const wide = await q.evaluate(() => [...document.querySelectorAll('#app *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('.deck,#ripples,#aura'); }).length);
    ok(wide === 0, `${w}x${h}: nothing wider than the screen`);
    for (const k of ['leaf', 'pearl', 'lotus', 'invite']) {
      const kr = await (await q.$(`.k-${k}`)).boundingBox(); await q.mouse.move(kr.x + kr.width / 2, kr.y + kr.height / 2); await q.mouse.down(); await q.waitForTimeout(1000);
      const out = await q.evaluate(() => [...document.querySelectorAll('.fp')].filter(p => { const r = p.getBoundingClientRect(); return r.left < 8 || r.right > innerWidth - 8 || r.top < 8 || r.bottom > innerHeight - 8; }).map(p => p.textContent));
      ok(out.length === 0, `${w}x${h}: the ${k} fan sits inside the screen: ${out.join(', ')}`);
      await q.mouse.move(kr.x + kr.width / 2, kr.y + kr.height / 2); await q.mouse.up(); await q.waitForTimeout(200); await q.keyboard.press('Escape'); await q.waitForTimeout(450);
    }
    ok(e2.length === 0, `${w}x${h}: no page errors: ${e2.join(' | ')}`);
    await q.close();
  }

  console.log(`${n - fails}/${n} passed`);
  await b.close();
  process.exit(fails ? 1 : 0);
})();
