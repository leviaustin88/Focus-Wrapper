/* Asset Manager walkthrough. Arrival and Home: four places (Supply, Cold, Probes, Equipment), their rings and the asset
   types. Supply: the closed loop read by sliding around it, stock counted five ways, material sources swiped one step
   on, and the records opened from it, back returning to Supply. The chair's checks, rights fix, long key, remade files
   and revision; the glass's lots dragged and allocated; the chipped coupes recovered. Cold: the walk-in's alarm, the
   history read by sliding, the door closed and undone, the walk-in coming down while the long key is held, the
   cooler's record opened from its unit. Probes: retired, adjusted, readings taken again, the log signed. Equipment: a
   machine's sheet and its own long key, the next service, a part that has not arrived. Then the lotus, the invite,
   every look, three phone sizes, voice and tap targets.
   Run: node build.mjs && node tests/assets.js */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL ' + m); } };
(async () => {
  const file = path.resolve(__dirname, '../assets.html');
  const html = fs.readFileSync(file, 'utf8'), text = html.replace(/data:[^"')]+/g, '');
  const banned = ['Morgan Stanley', '1585', 'Broadway', 'Greenmarket', 'Book Club', 'Creative Studio', 'Command Center', 'The Porch', 'Iron Bistro', 'Midtown Deli', 'Farmer’s Market', "Farmer's Market", 'Market Bar',
    'Clean & Simpl', 'Garden Table', 'Chef’s Showcase', "Chef's Showcase", 'Café XYZ', 'cafexyz', 'Thrive', 'Fauchon', 'A Study in Bloom', 'Elyxair', 'Studio 555', 'Le Petite', 'HYDR8', 'Planet Forward',
    'Sakura', 'Sushi on 3', 'Compass', 'Displays2Go', 'Porch Punch', 'Golden Hour', 'Alex Chen', 'Levi', 'Austin', 'Studio Central', 'Social F+B', 'Jordan', 'Agilysys', 'BrightSign', 'Appspace', 'Samsung', 'Topanga', 'openai'];
  ok(banned.every(w => !text.includes(w)) && !/\bToast\b/.test(text), 'no client, vendor or personal name in the build: ' + banned.filter(w => text.includes(w)).join(', '));
  ok(!/regenerat|sustainab/i.test(text), 'the build keeps to the voice: stage twelve is Recovery');
  ok(!/\bloop\b/.test(text.replace(/closed loop/gi, '')), 'the supply chain is the closed loop, never LOOP the feedback engine');
  ok(/<input type="checkbox" switch/.test(html) && /lab\.click\(\)/.test(html), 'the haptic switch and the same-instant click are in the build');
  ok(!/src="https?:/.test(html) && (html.match(/data:image\/jpeg;base64,/g) || []).length === 3, 'the three reference images travel inside the page');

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
  const into = async (s, block = 'center') => { await ev(([s, block]) => document.querySelector(s).scrollIntoView({ block }), [s, block]); await p.waitForTimeout(250); };
  const h1 = () => ev(() => { const v = document.querySelector('#v-app'); return (v.hidden ? document.querySelector('#homeH') : v.querySelector('h1')).textContent; });
  const toastText = () => ev(() => document.querySelector('#toast span') && document.querySelector('#toast span').textContent);
  const midLabel = () => ev(() => { const h = document.querySelector('#mid .hold'); return h && (h.querySelector('.lb') || h).textContent.trim(); });
  const view = () => ev(() => document.querySelector('#v-home').hidden ? document.querySelector('#v-app').dataset.view : 'home');
  const swipe = async (sel, dir) => { await into(sel); const r = await box(sel); const y = r.y + r.height / 2;
    if (dir > 0) await drag(r.x + 40, y, r.x + 230, y + 4, 12); else await drag(r.x + r.width - 40, y, r.x + r.width - 230, y + 4, 12); await p.waitForTimeout(450); };
  const open = async id => { await ev(id => document.querySelector(`.card[data-app=${id}]`).click(), id); await p.waitForTimeout(700); };
  const back = async () => { await tap('.k-back'); await p.waitForTimeout(400); };
  const rec = async id => { await into(`.member[data-a=rec][data-o=${id}]`); await tap(`.member[data-a=rec][data-o=${id}]`); await p.waitForTimeout(400); };
  const voice = async where => {
    const t = await ev(() => document.querySelector('#app').innerText);
    ok(!/undefined|NaN|\[object|null|Infinity/.test(t), `${where}: stray value: ${(t.match(/.{20}(undefined|NaN|\[object|null|Infinity).{20}/) || [''])[0]}`);
    ok(!/!|%/.test(t), `${where}: exclamation mark or percentage`);
    ok(!/\bactually\b|sustainab|regenerat|\bvegan\b|unlock|supercharge|recognis|colour/i.test(t), `${where}: off-voice word`);
    ok(!/\b(pending|in progress|coming soon|deposit|discount)\b|was \$/i.test(t), `${where}: a word the client never reads`);
    ok(!/\$[\d,]*9(\.\d\d)?(?![\d.,])/.test(t), `${where}: a price ending in 9`);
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
  const noWide = async where => ok(await ev(() => [...document.querySelectorAll('#app *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('.deck,#ripples,#aura,.lenses'); }).length) === 0, `${where}: nothing wider than the screen`);
  const check = async where => { await voice(where); await targets(where); await noWide(where); };

  /* arrival */
  ok(await p.title() === 'Asset Manager', 'the page is named Asset Manager');
  ok(/Every asset, end to end/.test(await ev(() => document.querySelector('#arrive').textContent)) && /closed loop/.test(await ev(() => document.querySelector('#arrive').textContent)), 'the arrival says every asset, end to end, with Supply as the closed loop');
  await voice('arrival');
  await hold('#orb', 1350); await p.waitForTimeout(900);
  ok(await ev(() => !document.getElementById('stage').inert), 'a full hold enters');
  ok(await ev(() => ['leaf', 'invite', 'pearl', 'lotus'].every(k => document.querySelector(`.key[data-k=${k}]`))), 'the four corner keys are there');

  /* home: four places, and everything that wants you */
  ok(await h1() === '12 things want you', 'home: twelve things want you: ' + await h1());
  ok(await ev(() => document.querySelectorAll('.card[data-app]').length === 4 && [...document.querySelectorAll('.rail button')].map(b => b.textContent).join() === 'Supply,Cold,Probes,Equipment'), 'four cards, and the rail names the four places');
  ok(await ev(() => [...document.querySelectorAll('.card .ct .eyebrow')].map(e => e.textContent).join() === 'The closed loop,Refrigeration,Thermometers,Machines'), 'each card says what its place keeps');
  ok(await ev(() => [...document.querySelectorAll('.card h2')].map(e => e.textContent).join(' | ')) === 'Four records want you | The walk-in is at 43°F | P2 failed its ice-water check | The ice machine is nine days past its sanitizing', 'each card leads with what its place asks');
  const types = () => ev(() => [...document.querySelectorAll('.type')].map(t => t.querySelector('b').textContent + ': ' + t.querySelector('.lb span').textContent));
  ok((await types()).join(' | ') === 'Procurement & Product: One design, six table pieces and one request | Furniture: Four table pieces, as built | Glassware: 72 coupes in two lots | Equipment: Seven machines, three in date', 'four asset types on Home: ' + (await types()).join(' | '));
  await check('home');
  await into('.type[data-t=pp]'); await tap('.type[data-t=pp]');
  ok(await ev(() => [...document.querySelectorAll('.cyc .pill')].map(p => p.textContent).join() === 'A need,Check what is owned,Buy or make,Check it,Register by type'), 'Procurement & Product is the cycle');
  ok(await ev(() => [...document.querySelectorAll('.member b')].map(b => b.textContent).join() === 'Oak reading chair,Lava side table, piece 05,Lava side table, pieces 06 to 10,24 coupes for Saturday'), 'filed under it: the chair design, piece 05, pieces 06 to 10, and Saturday’s request');
  await tap('.member[data-o=table]'); await p.waitForTimeout(500);
  ok(await view() === 'table' && await h1() === 'Edition 05 is made. Check it against the master', 'a member opens its record');
  await back();
  ok(await view() === 'home', 'back from a record opened on Home goes Home');
  await into('.type[data-t=glassware]'); await tap('.type[data-t=glassware]');
  ok(await ev(() => [...document.querySelectorAll('.member b')].map(b => b.textContent).join() === 'Lot A, 48 coupes,Lot B, 24 coupes' && /Three chipped, out of service/.test(document.querySelector('.sheet').textContent)), 'Glassware holds two lots; three of Lot A are chipped');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await into('.type[data-t=equipment]'); await tap('.type[data-t=equipment]');
  ok(await ev(() => document.querySelectorAll('.member[data-a=machine]').length === 7 && document.querySelector('.member b').textContent === 'Ice machine'), 'Equipment holds seven machines, the one past its service first');
  await tap('.member[data-m=ice]');
  ok(await ev(() => document.querySelector('.sheet h2').textContent === 'Ice machine' && /Year 6 of the 10 its maker expects/.test(document.querySelector('.sheet').textContent)), 'a machine opens its own sheet');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await ev(() => { document.querySelector('#homeScroll').scrollTop = 0; }); await p.waitForTimeout(200);

  /* the rings: one for each place */
  { const r = await box('#pulse'), at = rr => [r.x + r.width / 2, r.y + r.height * (100 - rr) / 200], ctr = () => ev(() => document.getElementById('ctr').textContent);
    let [x, y] = at(92); await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(150);
    ok(/1 of 7/.test(await ctr()) && /Material sources verified/.test(await ctr()), 'the outer ring reads Supply: one of seven sources verified');
    for (const [rr, re, m] of [[80, /3 of 4.*Units in range/, 'Cold: three of four units in range'], [68, /2 of 4.*Probes in date/, 'Probes: two of four in date'], [56, /3 of 7.*Machines in date/, 'Equipment: three of seven machines in date']]) {
      [x, y] = at(rr); await p.mouse.move(x, y, { steps: 4 }); await p.waitForTimeout(120); ok(re.test(await ctr()), 'sliding inward reads ' + m + ': ' + await ctr()); }
    await p.mouse.up(); await p.waitForTimeout(420); }

  /* ---------- Supply: the closed loop ---------- */
  await open('supply');
  ok(await view() === 'supply' && await h1() === 'Four records want you', 'Supply opens: four records want you');
  ok(await midLabel() === 'Hold to recover 3 coupes', 'its long key recovers the chipped coupes');
  await check('supply');
  { await into('.chain'); const r = await box('.chain svg'), R = r.width * 78 / 200, pt = i => { const a = (i * 30 + 15) * Math.PI / 180; return [r.x + r.width / 2 + R * Math.sin(a), r.y + r.height / 2 - R * Math.cos(a)]; };
    const cc = () => ev(() => document.getElementById('cc').textContent), cap = () => ev(() => document.getElementById('ccap').textContent);
    let [x, y] = pt(5); await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(100);
    ok(/Stage 06/.test(await cc()) && /Manufacturing/.test(await cc()) && /MA\|KR · two here/.test(await cc()), 'touching stage 06 reads Manufacturing, MA|KR, two here: ' + await cc());
    ok(/Lava side table, piece 05\. Lava side table, pieces 06 to 10, made to order\./.test(await cap()), 'and names what stands there');
    [x, y] = pt(10); await p.mouse.move(x, y, { steps: 8 }); await p.waitForTimeout(100);
    ok(/Circulation/.test(await cc()) && /Lot B, 24 coupes in storage\. Three chipped coupes, waiting for recovery\./.test(await cap()), 'sliding round to 11 reads Circulation: Lot B in storage and the chipped coupes');
    [x, y] = pt(11); await p.mouse.move(x, y, { steps: 3 }); await p.waitForTimeout(100);
    ok(/Recovery/.test(await cc()) && await cap() === 'Nothing stands at recovery now.' && await ev(() => document.querySelector('.chain .seg[data-s="11"]').classList.contains('sel')), 'and 12 reads Recovery, empty for now');
    [x, y] = pt(0); await p.mouse.move(x, y, { steps: 3 }); await p.waitForTimeout(100);
    ok(/Intelligence/.test(await cc()) && /24 coupes for Saturday/.test(await cap()), 'past 12 the ring closes back on Intelligence, where the need stands');
    await p.mouse.up(); await p.waitForTimeout(2900);
    ok(/Twelve stages/.test(await cc()) && !await ev(() => document.querySelector('.chain .sel')), 'lifting lets the ring settle'); }
  { const t = await ev(() => document.querySelector('.stk').textContent.replace(/\s+/g, ' '));
    ok(/72 ?on hand/.test(t) && /45 ?reserved/.test(t) && /24 ?available to promise/.test(t) && /3 ?unavailable/.test(t), 'coupes: 72 on hand, 45 reserved, 24 available to promise, 3 unavailable: ' + t); }
  ok(await ev(() => /Made to order, about six weeks/.test(document.querySelectorAll('.stk')[1].textContent) && !document.querySelectorAll('.stk')[1].querySelector('.cts')), 'the table is made to order: a lead time, not a count');
  ok(await ev(() => /0 ?on hand/.test(document.querySelectorAll('.stk')[3].textContent) && /1 ?inbound/.test(document.querySelectorAll('.stk')[3].textContent)), 'the walk-in gasket: none on hand, one inbound');
  await swipe('.sw-face[data-id=oak]', 1);
  ok(/White oak: verified\./.test(await toastText()) && await ev(() => document.querySelectorAll('.sw-face[data-id=oak] .steps i.on').length === 3), 'a swipe right takes white oak one step on, to verified');
  ok(await ev(() => /2 of 7 sources verified/.test(document.querySelector('.ahead .mono').textContent)), 'two of seven sources verified now');
  await tap('#toast button'); await p.waitForTimeout(250);
  ok(await ev(() => document.querySelectorAll('.sw-face[data-id=oak] .steps i.on').length === 2 && /1 of 7/.test(document.querySelector('.ahead .mono').textContent)), 'undo puts white oak back at supplier known');
  await swipe('.sw-face[data-id=cane]', -1);
  ok(/Left as it is: Rattan cane, not established/.test(await toastText()), 'a swipe left leaves a source as it is');
  await swipe('.sw-face[data-id=comp]', 1);
  ok(/already verified/.test(await toastText()), 'a verified source says so');
  await swipe('.sw-face[data-id=cane]', 1);
  ok(/Rattan cane: brand named/.test(await toastText()), 'rattan cane moves to brand named');

  /* the chair, opened from Supply: back returns to Supply */
  await rec('chair');
  ok(await view() === 'chair' && await h1() === 'The cane texture has no rights evidence', 'the chair opens from Supply and leads with what blocks it');
  ok(await ev(() => document.querySelector('.ahead .eyebrow').textContent) === 'Asset Manager · Procurement & Product' && await ev(() => /Stage 03 of 12 · Prototyping · LAD Studio/.test(document.querySelector('.ident').textContent)), 'filed under Procurement & Product, at stage 03');
  ok(await midLabel() === 'Record four more checks', 'its long key waits on four checks');
  await check('chair');
  await back();
  ok(await view() === 'supply' && await ev(() => !document.querySelector('#v-app').hidden), 'back from the chair returns to Supply, not Home');
  await rec('chair');
  { const r = await box('#v-app'); await drag(r.x + 6, r.y + 400, r.x + 260, r.y + 404, 10); await p.waitForTimeout(450); }
  ok(await view() === 'supply', 'so does a drag from the left edge');
  await rec('chair');
  { await into('.ladder'); const r = await box('.ladder .track'); await p.mouse.move(r.x + r.width / 14, r.y + 20); await p.mouse.down(); await p.waitForTimeout(80);
    ok(/M0 Reference/.test(await ev(() => document.querySelector('.ladder .lcap').textContent)), 'the ladder reads M0 Reference under the finger');
    await p.mouse.move(r.x + r.width * 13 / 14, r.y + 22, { steps: 10 }); await p.waitForTimeout(80);
    ok(/M6 As built/.test(await ev(() => document.querySelector('.ladder .lcap').textContent)), 'and M6 As built at the end');
    await p.mouse.up(); await p.waitForTimeout(2900); }
  await swipe('.sw-face[data-id=rights]', 1);
  ok(/weaver’s license is attached/.test(await toastText()) && await h1() === 'The USDZ export failed', 'rights attached; the failed export leads');
  await tap('#toast button'); await p.waitForTimeout(200);
  ok(await h1() === 'The cane texture has no rights evidence', 'undo takes the license back off');
  await swipe('.sw-face[data-id=rights]', 1);
  for (const id of ['tol', 'load', 'apart']) await swipe(`.sw-face[data-id=${id}]`, 1);
  ok(await midLabel() === 'Hold to make it Engineered', 'every check recorded opens the long key');
  await hold('#mid .hold', 500);
  ok(await ev(() => document.querySelector('.ladder .st.cur em').textContent) === 'M3', 'lifting early raises nothing');
  await hold('#mid .hold', 1650);
  ok(/Rev 3 is Engineered/.test(await toastText()) && await ev(() => document.querySelector('.ladder .st.cur em').textContent) === 'M4', 'a full hold raises the chair to M4');
  await p.waitForTimeout(1600);
  await into('[data-r=usdz]'); await tap('[data-r=usdz]'); await voice('a representation'); await targets('a representation'); await tap('[data-a=repDo]');
  await p.waitForTimeout(1700);
  ok(/USDZ export made from Rev 3/.test(await toastText()) && await h1() === 'The Chair GLB waits for a scale check', 'the export is made again; the scale check leads');
  await into('[data-r=glb]'); await tap('[data-r=glb]'); await tap('[data-a=repDo]');
  ok(await h1() === 'Engineered at Rev 3', 'the scale check passes; the chair is clear');
  await into('[data-a=revise]'); await tap('[data-a=revise]');
  ok(await h1() === 'Three files are out of date' && await ev(() => document.querySelector('.ladder .st.cur em').textContent) === 'M3', 'a revision puts three files out of date and the chair back at M3');
  await tap('#toast button'); await p.waitForTimeout(250);
  ok(await h1() === 'Engineered at Rev 3', 'undo goes back to Rev 3, Engineered');
  await back();
  ok(await view() === 'supply' && await h1() === 'Three records want you', 'back in Supply: three records want you');

  /* the glass: use what is owned before anyone buys new */
  await rec('glass');
  ok(await h1() === 'Saturday needs 24 coupes. You own 24 in storage' && await ev(() => /three chipped, out of service/.test(document.querySelector('.lot[data-lot=A]').textContent)), 'the glass leads with Saturday’s need; Lot A shows its chipped coupes');
  await check('glass');
  await into('.need', 'start'); await ev(() => { document.querySelector('#appScroll').scrollTop -= 110; }); await p.waitForTimeout(200);
  { const [x0, y0] = await center('.lot[data-lot=A]'), [x1, y1] = await center('.need'); await drag(x0, y0, x1, y1, 14); await p.waitForTimeout(450); }
  ok(/Lot A is in service/.test(await toastText()), 'the lot in service is refused');
  { const [x0, y0] = await center('.lot[data-lot=B]'), [x1, y1] = await center('.need'); await drag(x0, y0, x1, y1, 14); await p.waitForTimeout(300); }
  await hold('#mid .hold', 1250);
  ok(/24 coupes allocated from Lot B\. Nothing to buy: \$432\.00 kept\. The request closes/.test(await toastText()), 'Lot B is allocated: nothing bought, $432.00 kept');
  await back();
  ok(await view() === 'supply' && await h1() === 'Two records want you', 'back in Supply: two records want you');
  { const t = await ev(() => document.querySelector('.stk').textContent.replace(/\s+/g, ' '));
    ok(/69 ?reserved/.test(t) && !/available to promise/.test(t), 'the coupes are all reserved now; none left to promise: ' + t); }

  /* recovery closes the loop */
  await hold('#mid .hold', 1250);
  ok(/Three chipped coupes go to glass recycling\. Lot A holds 45\./.test(await toastText()), 'a full hold sends the chipped coupes to recovery');
  ok(await ev(() => /69 ?on hand/.test(document.querySelector('.stk').textContent) && !/unavailable/.test(document.querySelector('.stk').textContent)), 'stock drops to 69, none unavailable: ' + await ev(() => document.querySelector('.stk').textContent.replace(/\s+/g, ' ')));
  ok(await ev(() => /Nothing waits for recovery/.test(document.querySelector('#mid').textContent)), 'the long key says nothing waits');
  { await into('.chain'); const r = await box('.chain svg'), R = r.width * 78 / 200, a = (11 * 30 + 15) * Math.PI / 180;
    await p.mouse.move(r.x + r.width / 2 + R * Math.sin(a), r.y + r.height / 2 - R * Math.cos(a)); await p.mouse.down(); await p.waitForTimeout(100);
    ok(await ev(() => document.getElementById('ccap').textContent) === 'Three chipped coupes, to glass recycling.', 'they now stand at Recovery');
    await p.mouse.up(); await p.waitForTimeout(300); }
  await rec('table');
  await hold('#mid .hold', 1250);
  ok(/moves to Furniture/.test(await toastText()), 'piece 05 is verified from Supply');
  await back(); await back();
  ok(await view() === 'home' && (await types()).slice(0, 3).join(' | ') === 'Procurement & Product: One design and five table pieces | Furniture: Five table pieces, as built | Glassware: 69 coupes in two lots', 'Home: the request has closed, piece 05 is Furniture, 69 coupes: ' + (await types()).join(' | '));

  /* ---------- Cold: refrigeration ---------- */
  await open('cold');
  ok(await h1() === 'The walk-in is at 43°F', 'Cold leads with the walk-in at 43°F');
  ok(await ev(() => document.querySelectorAll('.unit').length === 4 && /Alarm/i.test(document.querySelector('.unit[data-u=walkin] .pill').textContent) && /Today 36°F to 43°F/.test(document.querySelector('.unit[data-u=walkin]').textContent)), 'four units; the walk-in in alarm, today 36°F to 43°F');
  ok(await ev(() => /−4°F/.test(document.querySelector('.unit[data-u=freezer]').textContent) && /In range/i.test(document.querySelector('.unit[data-u=freezer] .pill').textContent)), 'the freezer reads −4°F, in range');
  ok(await ev(() => document.querySelectorAll('.unit .gauge svg .g-day').length === 4 && document.querySelector('.unit[data-u=walkin] .g-day').classList.contains('hot')), 'each unit has a history gauge; the walk-in’s day ran hot');
  ok(await midLabel() === 'Close the door first' && await ev(() => document.querySelector('#mid .hold').getAttribute('aria-disabled')) === 'true', 'the long key waits for the door');
  await hold('#mid .hold', 1400);
  ok(/Close the door and check the gasket first/.test(await toastText()), 'holding it early says what to do');
  await check('cold');
  { await into('.hist'); const r = await box('.hist svg'), hc = () => ev(() => document.querySelector('.hcap').textContent);
    await p.mouse.move(r.x + r.width * 79 / 96, r.y + 60); await p.mouse.down(); await p.waitForTimeout(80); await p.mouse.move(r.x + r.width * 79 / 96 + 1, r.y + 60); await p.waitForTimeout(80);
    ok(/6:30 AM · 40°F · Delivery, door open/.test(await hc()), 'touching 6:30 AM reads the delivery: ' + await hc());
    await p.mouse.move(r.x + 1, r.y + 62, { steps: 12 }); await p.waitForTimeout(80);
    ok(/Yesterday 10:45 AM/.test(await hc()) && await ev(() => document.querySelector('.hist').classList.contains('scrub')), 'sliding to the start reads yesterday at 10:45 AM');
    await p.mouse.up(); await p.waitForTimeout(2900);
    ok(/Now 43°F/.test(await hc()) && !await ev(() => document.querySelector('.hist').classList.contains('scrub')), 'lifting lets it settle on now'); }
  ok(await ev(() => [...document.querySelectorAll('.evs > div')].map(d => d.textContent).join(' | ')) === '6:30 AMDelivery, door open · 40°F | 9:53 AMAbove 41°F · 42°F | 10:08 AMAlarm sounded · 43°F', 'today’s events: the delivery, above 41°F, the alarm');
  ok(await ev(() => document.querySelectorAll('.week span').length === 7 && document.querySelectorAll('.week .out').length === 2 && /Five of seven in range/.test(document.querySelector('.week').previousElementSibling.textContent)), 'seven days: five in range, two out');
  await swipe('.sw-face[data-id=door]', 1);
  ok(/Door closed/.test(await toastText()), 'a swipe right closes the door');
  await tap('#toast button'); await p.waitForTimeout(2600);
  ok(await ev(() => /43°F/.test(document.querySelector('.unit[data-u=walkin] b').textContent) && !!document.querySelector('.sw-face[data-id=door]')) && await h1() === 'The walk-in is at 43°F', 'undo opens it again, and the walk-in does not come down');
  await swipe('.sw-face[data-id=probe]', 1);
  ok(/Top shelf: 40°F with P1\. At or below 41°F, so the food stays/.test(await toastText()), 'the food is probed with P1, since P2 failed');
  await swipe('.sw-face[data-id=door]', 1);
  await p.waitForTimeout(1500);
  ok(/The walk-in is coming down: 4[12]°F/.test(await h1()) && /Wait for 41°F · now 4[12]°F|Hold to close the alarm/.test(await midLabel()), 'with the door closed it comes down: ' + await h1());
  await p.waitForTimeout(1300);
  ok(await midLabel() === 'Hold to close the alarm', 'at 41°F, with both steps done, the long key opens');
  await hold('#mid .hold', 1500);
  ok(/Alarm closed at .*The walk-in reads (39|40|41)°F; the excursion stays in its history/.test(await toastText()), 'a full hold closes the alarm while it keeps coming down: ' + await toastText());
  ok(await h1() === 'Every unit holds' && await ev(() => !document.querySelector('.sw-face[data-id=door]') && /In range/i.test(document.querySelector('.unit[data-u=walkin] .pill').textContent)), 'every unit holds; the steps are gone');
  await p.waitForTimeout(3000);
  ok(await ev(() => /38°F/.test(document.querySelector('.unit[data-u=walkin] b').textContent) && /Alarm closed/.test(document.querySelector('.evs').textContent)), 'it settles at 38°F, and the closed alarm stays in its history');
  await check('cold, closed');
  await into('.unit[data-u=freezer]'); await tap('.unit[data-u=freezer]');
  ok(await ev(() => /Reach-in freezer · 24 hours/.test(document.querySelector('.hist').previousElementSibling.textContent) && /safe at 0°F or below/.test(document.querySelector('.hcap').textContent)), 'tapping the freezer shows its history, safe at 0°F or below');
  await into('.member[data-a=machine]'); await tap('.member[data-a=machine]');
  ok(await ev(() => document.querySelector('.sheet h2').textContent === 'Reach-in freezer'), 'the freezer’s machine sheet opens from Cold');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await into('.unit[data-u=bev]'); await tap('.unit[data-u=bev]');
  await rec('cooler');
  ok(await view() === 'cooler' && await h1() === 'Cold-pressed juice is six short', 'the beverage cooler opens its record from Cold');
  await check('cooler');
  await swipe('.sw-face[data-id=s2]', -1); await swipe('.sw-face[data-id=s3]', 1);
  ok(await h1() === 'Coil cleaning is due Tuesday', 'the shelves settled, the coil cleaning leads');
  await hold('#mid .hold', 1250);
  ok(/Coil cleaning logged/.test(await toastText()), 'the coil cleaning is logged in the record');
  await back();
  ok(await view() === 'cold', 'back from the cooler returns to Cold');

  /* ---------- Probes: the thermometers ---------- */
  await back(); await open('probes');
  ok(await h1() === 'P2 failed its ice-water check' && await midLabel() === 'Four to settle first', 'Probes leads with P2; four things to settle');
  await check('probes');
  await hold('#mid .hold', 1200);
  ok(/Check or retire every probe/.test(await toastText()), 'the log cannot be signed yet');
  await swipe('.sw-face[data-id=p3]', -1);
  ok(/P3 is out of service\. Take readings with P1\./.test(await toastText()) && await ev(() => /Retired/i.test(document.querySelector('.sw-face[data-id=p3] .pill').textContent)), 'a swipe left retires P3');
  await swipe('.sw-face[data-id=p2]', 1);
  ok(/P2 adjusted at its nut and checked at 32°F\. Back in service\./.test(await toastText()) && await h1() === 'Two readings need taking again', 'a swipe right adjusts P2; the readings it took lead');
  await swipe('.sw-face[data-id=p1]', 1);
  ok(/P1 was checked today at 6:10 AM/.test(await toastText()), 'a probe checked today says so');
  await swipe('.sw-face[data-id=f1]', 1);
  ok(/Pastry case: 36°F with P1\. The first reading stays in the log, marked\./.test(await toastText()) && await ev(() => !document.querySelector('.sw-face[data-id=f1]')), 'a reading is taken again and leaves the list');
  await swipe('.sw-face[data-id=f2]', 1);
  ok(await midLabel() === 'Hold to sign the probe log' && await h1() === 'Every probe is settled', 'every probe settled: the log can be signed');
  await hold('#mid .hold', 1250);
  ok(/Probe log signed at/.test(await toastText()) && await h1() === 'Every probe is in date', 'a full hold signs the probe log');
  await swipe('.sw-face[data-id=p3]', 1);
  ok(/P3 checked at 32°F in ice water/.test(await toastText()) && await ev(() => /In date/i.test(document.querySelector('.sw-face[data-id=p3] .pill').textContent)), 'a retired probe that passes comes back into service');

  /* ---------- Equipment: the machines ---------- */
  await back(); await open('equip');
  ok(await h1() === 'The ice machine is nine days past its sanitizing', 'Equipment leads with the ice machine');
  ok(await ev(() => /Combi oven: descaling due Friday\./.test(document.querySelector('.ahead .body').textContent) && /arrives Tuesday/.test(document.querySelector('.ahead .body').textContent)), 'what follows keeps its day names: Friday, Tuesday');
  ok(await ev(() => [...document.querySelectorAll('.mach b')].map(b => b.textContent).join() === 'Ice machine,Combi oven,Walk-in cooler,Reach-in freezer,Prep cooler,Beverage cooler,Dish machine'), 'machines in order: past due, due, waiting for a part, then in date');
  ok(await midLabel() === 'Hold to log the sanitizing', 'the long key logs the sanitizing');
  await check('equipment');
  await tap('.mach[data-m=ice]');
  ok(await ev(() => /Water filter: 2 on hand, one reserved for this/.test(document.querySelector('.sheet').textContent) && /Sanitized and descaled six months and nine days ago/.test(document.querySelector('.sheet').textContent)), 'the ice machine’s sheet: its parts and service history');
  await voice('a machine'); await targets('a machine');
  await into('.sheet .hold[data-h=svcSheet]'); await hold('.sheet .hold[data-h=svcSheet]', 1250);
  ok(/Ice machine: sanitizing logged\. Next due in six months\./.test(await toastText()) && await ev(() => !document.querySelector('#sheet').classList.contains('open')), 'the sheet’s own long key logs it and closes the sheet');
  ok(await h1() === 'The combi oven’s descaling is due Friday' && await midLabel() === 'Hold to log the descaling', 'the descaling leads next');
  await hold('#mid .hold', 1250);
  ok(/Combi oven: descaling logged/.test(await toastText()) && await h1() === 'The walk-in waits for a door gasket', 'the descaling is logged; the walk-in waits for its gasket');
  ok(await ev(() => /The gasket arrives Tuesday/.test(document.querySelector('#mid').textContent)), 'and the long key says when');
  await tap('.mach[data-m=walkin]');
  await into('.sheet .hold[data-h=svcSheet]'); await hold('.sheet .hold[data-h=svcSheet]', 1250);
  ok(/The new gasket arrives Tuesday\. Log it once it is fitted\./.test(await toastText()), 'the gasket cannot be logged before it arrives');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await tap('.mach[data-m=bev]');
  ok(await ev(() => /Coils cleaned today/.test(document.querySelector('.sheet').textContent) && /In date/i.test(document.querySelector('.sheet .pill').textContent)), 'the beverage cooler shows the cleaning logged in its record');
  await tap('.sheet .member[data-o=cooler]'); await p.waitForTimeout(500);
  ok(await view() === 'cooler', 'its sheet opens the full record');
  await back();
  ok(await view() === 'equip', 'back returns to Equipment');
  await back();
  ok(await view() === 'supply' ? false : true, 'back from a place goes Home');
  { const t = await ev(() => { openApp('supply'); return [...document.querySelectorAll('.stk')].map(s => s.textContent.replace(/\s+/g, ' ')); }); await p.waitForTimeout(400);
    ok(/1 ?on hand/.test(t[4]) && !/reserved/.test(t[4]) && /1 ?on hand/.test(t[5]), 'the filter and the descaler were used: one of each on hand: ' + t[4] + ' / ' + t[5]); }
  await back();
  ok(await h1() === 'Every asset is in order', 'home: every asset is in order');

  /* the lotus: six questions, every answer line tagged */
  await hold('.k-lotus', 700);
  const qs = await ev(() => [...document.querySelectorAll('.fp')].map(f => f.textContent));
  ok(qs.join(' | ') === 'What needs me next | What ran warm today | What do we own already | What can be bought today | How does each come apart | Where is each in its life', 'the lotus asks six questions: ' + qs.join(' | '));
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  for (let i = 0; i < qs.length; i++) {
    await hold('.k-lotus', 700); await tap(`.fp[data-i="${i}"]`);
    const a = await ev(() => [document.querySelectorAll('.answer').length, document.querySelectorAll('.answer .tag').length, document.querySelector('.sheet').textContent]);
    ok(a[0] > 0 && a[0] === a[1], `${qs[i]}: every answer line tagged (${a[1]} of ${a[0]})`);
    if (i === 0) ok(/Nothing needs you right now/.test(a[2]), 'nothing needs you now');
    if (i === 1) ok(/Walk-in cooler: 36°F to 43°F/.test(a[2]) && /Reach-in freezer: −\d°F to −?\d°F/.test(a[2]) && /torn gasket/.test(a[2]), 'what ran warm: the walk-in, and why');
    if (i === 2) ok(/Equipment: Ice machine/.test(a[2]) && /Glassware: Lot A, 45 coupes/.test(a[2]) && /Furniture: Lava side table, piece 05/.test(a[2]), 'what we own, by type');
    if (i === 5) ok(/12 Recovery/.test(a[2]) && /Three chipped coupes, to glass recycling/.test(a[2]) && /09 Utilization/.test(a[2]), 'where each is in its life, round the closed loop');
    await voice(`lotus ${i}`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  }

  /* the invite */
  await hold('.k-invite', 700); await tap('.fp[data-i="0"]');
  ok(/A service request is ready for the technician on record\. This is a sample, so nothing was sent/.test(await toastText()), 'call a technician: a sample, nothing sent');

  /* every look */
  for (const lk of ['pearl', 'beyond', 'mariana', 'oldmoney', 'ivory']) {
    await ev(l => { document.documentElement.dataset.look = l; }, lk);
    await voice(`look ${lk}`);
    ok(await ev(() => getComputedStyle(document.querySelector('#app')).backgroundColor !== 'rgba(0, 0, 0, 0)'), `${lk} has its own ground`);
  }
  ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));

  /* three more sizes: each place and each record fits, the fans sit inside */
  for (const [w, h] of [[375, 667], [360, 740], [430, 932]]) {
    const q = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true }); const e2 = []; q.on('pageerror', e => e2.push(e.message));
    await q.goto('file://' + file);
    const r = await (await q.$('#orb')).boundingBox(); await q.mouse.move(r.x + 72, r.y + 72); await q.mouse.down(); await q.waitForTimeout(1300); await q.mouse.up(); await q.waitForTimeout(1000);
    const wide = () => q.evaluate(() => [...document.querySelectorAll('#app *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('.deck,#ripples,#aura,.lenses'); }).map(e => e.className).slice(0, 4));
    ok((await wide()).length === 0, `${w}x${h}: home: nothing wider than the screen`);
    for (const id of ['supply', 'cold', 'probes', 'equip', 'chair', 'glass', 'table', 'cooler']) {
      await q.evaluate(id => openApp(id), id); await q.waitForTimeout(650);
      const wd = await wide(); ok(wd.length === 0, `${w}x${h}: ${id}: nothing wider than the screen: ${wd.join(', ')}`);
      const cut = await q.evaluate(() => { const l = document.querySelector('#mid .hold .lb'); return l ? l.scrollWidth > l.clientWidth + 1 : false; });
      ok(!cut, `${w}x${h}: ${id}: the long key’s words fit`);
    }
    await q.evaluate(() => goHome()); await q.waitForTimeout(500);
    for (const k of ['pearl', 'lotus', 'invite']) {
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
