/* Asset Manager walkthrough: arrival, the maturity rings, the asset types (Procurement & Product is the cycle, and
   what is filed under each type moves as work is done), then each object end to end. The chair's checks swiped
   right and left, the rights fix and its undo, the long key that raises it to M4, representations remade and passed,
   a revision that makes geometry files go out of date and its undo, and the ladder read by sliding. The glass: a lot
   in service refused, the stored lot dragged onto the reception and allocated. The table: pieces opened, piece 05
   verified. The cooler: shelves swiped, the coil cleaning held. Then the lotus questions, the invite, every look,
   three phone sizes, voice and tap targets.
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
  const view = () => ev(() => document.querySelector('#v-home').hidden ? 'app' : 'home');
  const swipe = async (sel, dir) => { await into(sel); const r = await box(sel); const y = r.y + r.height / 2;
    if (dir > 0) await drag(r.x + 40, y, r.x + 230, y + 4, 12); else await drag(r.x + r.width - 40, y, r.x + r.width - 230, y + 4, 12); await p.waitForTimeout(450); };
  const open = async id => { await ev(id => document.querySelector(`.card[data-app=${id}]`).click(), id); await p.waitForTimeout(700); };
  const back = async () => { await tap('.k-back'); await p.waitForTimeout(400); };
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
  const noWide = async where => ok(await ev(() => [...document.querySelectorAll('#app *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('.deck,#ripples,#aura,.lenses'); }).length) === 0, `${where}: nothing wider than the screen`);

  /* arrival */
  ok(await p.title() === 'Asset Manager', 'the page is named Asset Manager');
  ok(/One record each/.test(await ev(() => document.querySelector('#arrive').textContent)), 'the arrival says one record each');
  await voice('arrival');
  await hold('#orb', 1350); await p.waitForTimeout(900);
  ok(await ev(() => !document.getElementById('stage').inert), 'a full hold enters');
  ok(await ev(() => ['leaf', 'invite', 'pearl', 'lotus'].every(k => document.querySelector(`.key[data-k=${k}]`))), 'the four corner keys are there');
  ok(await h1() === 'Four objects want you', 'home: four objects want you');
  ok(await ev(() => document.querySelectorAll('.card[data-app]').length === 4 && [...document.querySelectorAll('.rail button')].map(b => b.textContent).join() === 'Chair,Glass,Table,Cooler'), 'four cards, and the rail names them');
  ok(await ev(() => /Asset Manager/.test(document.querySelector('.hello .eyebrow').textContent)), 'home is the Asset Manager');
  ok(await ev(() => [...document.querySelectorAll('.card .ct .eyebrow')].map(e => e.textContent).join() === 'Procurement & Product,Glassware,Procurement & Product,Equipment'), 'each card names its asset type');
  const types = () => ev(() => [...document.querySelectorAll('.type')].map(t => t.querySelector('b').textContent + ': ' + t.querySelector('.lb span').textContent));
  ok((await types()).join(' | ') === 'Procurement & Product: One design, six table pieces and one request | Furniture: Four table pieces, as built | Glassware: 72 coupes in two lots | Equipment: One beverage cooler', 'four asset types on Home, each with what is filed under it: ' + (await types()).join(' | '));
  ok(await ev(() => document.querySelector('.type[data-t=pp]').classList.contains('cycle') && /The cycle/.test(document.querySelector('.type[data-t=pp]').textContent)), 'Procurement & Product is marked as the cycle');
  await voice('home'); await targets('home'); await noWide('home');
  await into('.type[data-t=pp]'); await tap('.type[data-t=pp]');
  ok(await ev(() => /Procurement & Product/.test(document.querySelector('.sheet h2').textContent) && [...document.querySelectorAll('.cyc .pill')].map(p => p.textContent).join() === 'A need,Check what is owned,Buy or make,Check it,Register by type'), 'its sheet shows the cycle: a need, check what is owned, buy or make, check it, register by type');
  ok(await ev(() => [...document.querySelectorAll('.member b')].map(b => b.textContent).join() === 'Oak reading chair,Lava side table, piece 05,Lava side table, pieces 06 to 10,24 coupes for Saturday' && document.querySelectorAll('.member .tag').length === 4), 'filed under it: the chair design, piece 05, pieces 06 to 10, and Saturday’s request, each tagged');
  await voice('the cycle'); await targets('the cycle');
  await tap('.member[data-o=table]'); await p.waitForTimeout(500);
  ok(await view() === 'app' && await h1() === 'Edition 05 is made. Check it against the master' && await ev(() => document.querySelector('.ahead .eyebrow').textContent) === 'Asset Manager · Procurement & Product', 'a tap on piece 05 opens the table, filed under Procurement & Product');
  await back();
  await into('.type[data-t=glassware]'); await tap('.type[data-t=glassware]');
  ok(await ev(() => [...document.querySelectorAll('.member b')].map(b => b.textContent).join() === 'Lot A, 48 coupes,Lot B, 24 coupes' && /Deployed, Lobby café bar/.test(document.querySelector('.sheet').textContent)), 'Glassware holds two lots, each with its state and place');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await ev(() => { document.querySelector('#homeScroll').scrollTop = 0; }); await p.waitForTimeout(200);

  /* the rings: each is how far one object has matured, M0 to M6 */
  { const r = await box('#pulse'); await p.mouse.move(r.x + r.width / 2, r.y + r.height * (100 - 92) / 200); await p.mouse.down(); await p.waitForTimeout(150);
    const t1 = await ev(() => document.getElementById('ctr').textContent);
    ok(/M3/.test(t1) && /Parametric · Rev 3/.test(t1), 'touching the outer ring reads the chair: M3, Parametric, Rev 3: ' + t1);
    await p.mouse.move(r.x + r.width / 2, r.y + r.height * (100 - 80) / 200, { steps: 4 }); await p.waitForTimeout(120);
    ok(/Spatial · bought in/.test(await ev(() => document.getElementById('ctr').textContent)), 'sliding inward reads the glass: Spatial, bought in');
    await p.mouse.move(r.x + r.width / 2, r.y + r.height * (100 - 68) / 200, { steps: 4 }); await p.waitForTimeout(120);
    ok(/M5/.test(await ev(() => document.getElementById('ctr').textContent)) && /4 as built/.test(await ev(() => document.getElementById('ctr').textContent)), 'the table: M5, four pieces as built');
    await p.mouse.up(); await p.waitForTimeout(420); }

  /* the chair: designed first (pipeline B), at M3, not yet Engineered */
  await open('chair');
  ok(await view() === 'app' && await h1() === 'The cane texture has no rights evidence', 'the chair leads with what blocks it: the cane texture’s rights');
  ok(await ev(() => /NOT RECORDED/.test(document.querySelector('.ahead').textContent) && /OBJ-CHAIR-001 · Rev 3/.test(document.querySelector('.ahead .mono').textContent)), 'tagged not recorded, with its code and revision');
  ok(await ev(() => document.querySelector('.ahead .eyebrow').textContent) === 'Asset Manager · Procurement & Product', 'the chair is filed under Procurement & Product');
  ok(await ev(() => /Stage 03 of 12 · Prototyping · LAD Studio/.test(document.querySelector('.ident').textContent) && document.querySelector('.ident img').src.startsWith('data:image/jpeg')), 'it says where it is in its life, with its reference image');
  ok(await ev(() => document.querySelectorAll('.ladder .st.on').length === 4 && document.querySelector('.ladder .st.cur em').textContent === 'M3'), 'the ladder shows M0 to M3 reached, M3 current');
  ok(await midLabel() === 'Record four more checks' && await ev(() => document.querySelector('#mid .hold').getAttribute('aria-disabled')) === 'true', 'the long key waits on four checks');
  await voice('chair'); await targets('chair'); await noWide('chair');
  await hold('#mid .hold', 1500);
  ok(/Record every check first/.test(await toastText()) && await ev(() => document.querySelectorAll('.ladder .st.on').length) === 4, 'holding it early raises nothing and says why');

  /* the ladder: slide a finger along it to read each level; it settles back */
  { await into('.ladder'); const r = await box('.ladder .track'); await p.mouse.move(r.x + r.width / 14, r.y + 20); await p.mouse.down(); await p.waitForTimeout(80);
    ok(/M0 Reference/.test(await ev(() => document.querySelector('.ladder .lcap').textContent)), 'touching the first step reads M0 Reference');
    await p.mouse.move(r.x + r.width * 13 / 14, r.y + 22, { steps: 10 }); await p.waitForTimeout(80);
    ok(await ev(() => document.querySelectorAll('.ladder .st.read').length === 1 && document.querySelector('.ladder .st:last-child').classList.contains('read') && /M6 As built/.test(document.querySelector('.ladder .lcap').textContent)), 'sliding to the end reads M6 As built');
    await p.mouse.up(); await p.waitForTimeout(2900); }
  ok(await ev(() => document.querySelectorAll('.ladder .st.read').length === 0 && /M3 Parametric/.test(document.querySelector('.ladder .lcap').textContent)), 'lifting lets it settle back on M3');

  /* the checks: a short swipe springs back, left leaves it open, right records it */
  { await into('.sw-face[data-id=tol]'); const r = await box('.sw-face[data-id=tol]'); await drag(r.x + 40, r.y + r.height / 2, r.x + 100, r.y + r.height / 2, 6); await p.waitForTimeout(500); }
  ok(await ev(() => document.querySelector('.sw-face[data-id=tol] .st').textContent === 'Open' && !document.querySelector('.sw-row.live')), 'a short swipe springs back and records nothing');
  await swipe('.sw-face[data-id=tol]', -1);
  ok(/Left open: tolerances set on every joint/.test(await toastText()), 'a swipe left leaves a check open');
  await swipe('.sw-face[data-id=rights]', 1);
  ok(/weaver’s license is attached/.test(await toastText()) && await h1() === 'The USDZ export failed', 'a swipe right on rights attaches the license; the next thing that blocks it leads');
  ok(await ev(() => /Available/i.test(document.querySelector('[data-r=cane]').textContent)), 'and the cane texture becomes available');
  await tap('#toast button'); await p.waitForTimeout(200);
  ok(await h1() === 'The cane texture has no rights evidence' && await ev(() => /Rejected/i.test(document.querySelector('[data-r=cane]').textContent)), 'undo takes the license back off');
  await swipe('.sw-face[data-id=rights]', 1);
  for (const id of ['tol', 'load', 'apart']) await swipe(`.sw-face[data-id=${id}]`, 1);
  ok(/Recorded: how it comes apart, recorded/.test(await toastText()), 'each check recorded says so');
  ok(await midLabel() === 'Hold to make it Engineered' && await ev(() => document.querySelector('#mid .hold').getAttribute('aria-disabled')) === 'false', 'with every check recorded, the long key opens');
  ok(await ev(() => !/not recorded/.test(document.querySelector('.parts').textContent)), 'recording how it comes apart fills the passport’s way back');
  await swipe('.sw-face[data-id=load]', 1);
  ok(/Already recorded/.test(await toastText()), 'a check already recorded says so');

  /* raise it: lift early and nothing happens; hold through and it is Engineered */
  await hold('#mid .hold', 500);
  ok(await ev(() => document.querySelectorAll('.ladder .st.on').length) === 4, 'lifting early raises nothing');
  await hold('#mid .hold', 1650);
  ok(/Rev 3 is Engineered/.test(await toastText()) && await ev(() => document.querySelector('.ladder .st.cur em').textContent) === 'M4', 'a full hold raises the chair to M4 Engineered');
  ok(await ev(() => /Stage 04 of 12 · Engineering/.test(document.querySelector('.ident').textContent) && /Making from Rev 3/.test(document.querySelector('[data-r=cad]').textContent)), 'it moves to engineering, and the CAD drawing starts being made');
  await p.waitForTimeout(1600);
  ok(await ev(() => /Available/i.test(document.querySelector('[data-r=cad]').textContent)), 'the CAD drawing is made from Rev 3');
  ok(await h1() === 'The USDZ export failed', 'the failed export leads next');

  /* representations: each file is a view of the record; remake one, pass another */
  await into('[data-r=usdz]'); await tap('[data-r=usdz]');
  ok(await ev(() => document.querySelector('#sheet').classList.contains('open') && /USDZ export/.test(document.querySelector('.sheet h2').textContent) && /Conversion interrupted at 10:42 AM/.test(document.querySelector('.sheet').textContent)), 'tapping the USDZ export opens it and says why it failed');
  ok(await ev(() => /The record is not this file/.test(document.querySelector('.sheet').textContent)), 'and that the record is not the file');
  await voice('a representation'); await targets('a representation');
  await tap('[data-a=repDo]');
  ok(/Making the USDZ export from Rev 3/.test(await toastText()), 'make it again');
  await p.waitForTimeout(1700);
  ok(/USDZ export made from Rev 3/.test(await toastText()) && await h1() === 'The Chair GLB waits for a scale check', 'it is made, and the GLB’s scale check leads');
  await into('[data-r=glb]'); await tap('[data-r=glb]'); await tap('[data-a=repDo]');
  ok(/Scale check passed/.test(await toastText()) && await h1() === 'Engineered at Rev 3', 'passing the scale check leaves the chair Engineered and clear');
  await into('[data-r=img]'); await tap('[data-r=img]');
  ok(await ev(() => !document.querySelector('.sheet [data-a=repDo]') && /Concept images, labeled as concepts/.test(document.querySelector('.sheet').textContent)), 'an available file says what it may be used for and asks nothing');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);

  /* a revision: geometry files go out of date, textures carry forward, the level drops; undo puts it back */
  await into('[data-a=revise]'); await tap('[data-a=revise]');
  ok(/Rev 4\. Three files read the shape and are out of date; two textures carry forward/.test(await toastText()), 'raising the seat makes Rev 4 and says what it touched');
  ok(await h1() === 'Three files are out of date' && await ev(() => document.querySelector('.ladder .st.cur em').textContent) === 'M3', 'three files out of date, and the chair is back at M3');
  ok(await ev(() => ['img', 'glb', 'usdz'].every(r => /Out of date/i.test(document.querySelector(`[data-r=${r}]`).textContent)) && /Available/i.test(document.querySelector('[data-r=linen]').textContent) && /Waits/.test(document.querySelector('[data-r=cad]').textContent)), 'the image and models are out of date, the linen carries forward, the CAD is locked');
  ok(await ev(() => /Rev 4 · Seat raised 2 cm/.test(document.querySelector('.thread').textContent)), 'the thread shows Rev 4');
  await voice('chair at Rev 4');
  await tap('#toast button'); await p.waitForTimeout(250);
  ok(await h1() === 'Engineered at Rev 3' && await ev(() => document.querySelector('.ladder .st.cur em').textContent === 'M4' && !!document.querySelector('[data-a=revise]')), 'undo goes back to Rev 3, Engineered');
  await ev(() => document.querySelector('.lenses').scrollIntoView({ block: 'center' }));
  ok(await ev(() => document.querySelectorAll('.lens').length === 5 && [...document.querySelectorAll('.lens .eyebrow')].map(e => e.textContent).join() === 'LAD HOME,LAD Studio,MA|KR,Awareness,QUID'), 'five parts of the house read the same chair record');
  ok(await ev(() => [...document.querySelectorAll('.uses > div')].filter(d => d.classList.contains('ok')).length === 4), 'at M4 it may be used for four things');
  ok(await ev(() => /11 of 11/.test(document.querySelector('.proto').previousElementSibling.textContent)), 'every protocol field is filled once the rights are');
  await back();
  ok(await view() === 'home' && await h1() === 'Three objects want you', 'home: three objects want you');

  /* the glass: digitized from the real one (pipeline A); use what you own before anyone buys new */
  await open('glass');
  ok(await h1() === 'Saturday needs 24 coupes. You own 24 in storage', 'the glass leads with Saturday’s need and what is in storage');
  ok(await ev(() => /Buying new: \$432\.00/.test(document.querySelector('.need').textContent)), 'buying new would cost $432.00');
  ok(await midLabel() === 'Drag a lot first', 'the long key waits for a lot');
  ok(await ev(() => document.querySelector('.ahead .eyebrow').textContent) === 'Asset Manager · Glassware', 'the glass is filed under Glassware');
  await voice('glass'); await targets('glass'); await noWide('glass');
  await hold('#mid .hold', 1300);
  ok(/Drag Lot B onto the reception first/.test(await toastText()), 'holding without a lot says what to do');
  await into('.need', 'start'); await ev(() => { document.querySelector('#appScroll').scrollTop -= 110; }); await p.waitForTimeout(200);
  await tap('.lot[data-lot=B]');
  ok(/Drag a lot onto the reception/.test(await toastText()), 'a tap on a lot says to drag it');
  { const [x0, y0] = await center('.lot[data-lot=A]'), [x1, y1] = await center('.need'); await drag(x0, y0, x1, y1, 14); await p.waitForTimeout(450); }
  ok(/Lot A is in service at the lobby café bar/.test(await toastText()) && await midLabel() === 'Drag a lot first', 'the lot in service is refused and goes back');
  { const [x0, y0] = await center('.lot[data-lot=B]'), [x1, y1] = await center('.need'); await drag(x0, y0, x1, y1, 14); await p.waitForTimeout(300); }
  ok(await midLabel() === 'Hold to allocate 24 from Lot B' && /Lot B, 24 coupes, waits for you to hold/.test(await ev(() => document.querySelector('.need').textContent)), 'Lot B lands on the reception and waits for the long key');
  await hold('#mid .hold', 1250);
  ok(/24 coupes allocated from Lot B\. Nothing to buy: \$432\.00 kept/.test(await toastText()), 'a full hold allocates it: nothing bought, $432.00 kept');
  ok(await h1() === 'Saturday’s coupes come from Lot B' && await ev(() => /Allocated/.test(document.querySelector('.lot[data-lot=B]').textContent) && /Terrace reception, Saturday/.test(document.querySelector('.lot[data-lot=B]').textContent)), 'Lot B moves to Allocated, at the reception');
  ok(await ev(() => document.querySelectorAll('.proto .pill').length >= 6 && /Photograph/.test(document.querySelector('.proto').textContent)), 'pipeline A shows each step from photograph to register');
  await back();
  ok(await h1() === 'Two objects want you', 'home: two objects want you');

  /* the table: one design, ten pieces; each made piece is its own record */
  await open('table');
  ok(await h1() === 'Edition 05 is made. Check it against the master', 'the table leads with piece 05');
  ok(await ev(() => document.querySelectorAll('.pc.verified').length === 4 && document.querySelectorAll('.pc.made').length === 1 && document.querySelectorAll('.pc.planned').length === 5), 'four pieces as built, one made, five open');
  ok(await ev(() => document.querySelectorAll('.meas em.ok').length === 4 && /45\.2 cm of 45\.0 cm/.test(document.querySelector('.meas').textContent)), 'piece 05 measures within the master');
  await voice('table'); await targets('table'); await noWide('table');
  await into('.pc[data-no="3"]'); await tap('.pc[data-no="3"]');
  ok(await ev(() => /Piece 03 of 10/.test(document.querySelector('.sheet').textContent) && /A hotel lobby/.test(document.querySelector('.sheet').textContent) && /M6 As built/.test(document.querySelector('.sheet').textContent)), 'piece 03 opens its own record: where it is, as built');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await tap('.pc[data-no="8"]');
  ok(await ev(() => /Not made yet/.test(document.querySelector('.sheet h2').textContent) && /Reserve or enquire/.test(document.querySelector('.sheet').textContent)), 'piece 08 is not made yet, and can be reserved');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await hold('#mid .hold', 1250);
  ok(/Piece 05 is as built against Rev 2/.test(await toastText()) && await h1() === 'Five of ten made and verified', 'a full hold verifies piece 05');
  ok(await ev(() => document.querySelectorAll('.pc.verified').length === 5) && /moves to Furniture/.test(await toastText()), 'five pieces as built; piece 05 moves to Furniture');
  await back();
  ok((await types()).slice(0, 2).join(' | ') === 'Procurement & Product: One design and five table pieces | Furniture: Five table pieces, as built', 'Home: the request has closed and piece 05 has left the cycle for Furniture: ' + (await types()).join(' | '));

  /* the cooler: a live twin against its planogram */
  await open('cooler');
  ok(await h1() === 'Cold-pressed juice is six short', 'the cooler leads with the shelf that is short');
  ok(await ev(() => /37°F/.test(document.querySelector('.twin').textContent) && /At 10:40 AM/.test(document.querySelector('.twin').textContent)), 'the twin reads 37°F at 10:40 AM');
  await voice('cooler'); await targets('cooler'); await noWide('cooler');
  await swipe('.sw-face[data-id=s1]', 1);
  ok(/Sparkling water is already full/.test(await toastText()), 'a full shelf cannot be restocked');
  await swipe('.sw-face[data-id=s2]', -1);
  ok(/Cold-pressed juice flagged/.test(await toastText()) && await h1() === 'Iced tea is two short', 'a swipe left flags the juice; iced tea leads next');
  await swipe('.sw-face[data-id=s3]', 1);
  ok(/Iced tea: restocked to 12/.test(await toastText()) && await h1() === 'Coil cleaning is due Tuesday', 'a swipe right restocks the tea; the coil cleaning leads');
  await hold('#mid .hold', 1250);
  ok(/Coil cleaning logged/.test(await toastText()) && await h1() === 'The cooler holds at 37°F', 'a full hold logs the coil cleaning');
  await back();
  ok(await h1() === 'Every object is in order', 'home: every object is in order');

  /* the lotus: six questions, every answer line tagged */
  await hold('.k-lotus', 700);
  const qs = await ev(() => [...document.querySelectorAll('.fp')].map(f => f.textContent));
  ok(qs.length === 6, 'the lotus asks six questions: ' + qs.join(' | '));
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  for (let i = 0; i < qs.length; i++) {
    await hold('.k-lotus', 700); await tap(`.fp[data-i="${i}"]`);
    const a = await ev(() => [document.querySelectorAll('.answer').length, document.querySelectorAll('.answer .tag').length, document.querySelector('.sheet').textContent]);
    ok(a[0] > 0 && a[0] === a[1], `${qs[i]}: every answer line tagged (${a[1]} of ${a[0]})`);
    if (i === 3) ok(/Furniture: Lava side table, piece 05/.test(a[2]) && /Glassware: Lot B, 24 coupes/.test(a[2]) && /Equipment: Beverage cooler/.test(a[2]), 'what we own, by type');
    if (i === 4) ok(/Unbolt, refinish and reuse the frame/i.test(a[2]) && /FORECAST/.test(a[2]), 'how it comes apart: the chair’s way back is on record now; the table’s is a forecast');
    if (i === 5) ok(/Stage 04 of 12/.test(a[2]) && /Stage 09 of 12/.test(a[2]) && /Recovery|Maintenance/.test(a[2]), 'where each one is in its life, by stage');
    await voice(`lotus ${i}`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  }

  /* the invite */
  await hold('.k-invite', 700); await tap('.fp[data-i="0"]');
  ok(/Invite ready for MA\|KR\. This is a sample, so nothing was sent/.test(await toastText()), 'invite a maker: a sample, nothing sent');

  /* every look */
  for (const lk of ['pearl', 'beyond', 'mariana', 'oldmoney', 'ivory']) {
    await ev(l => { document.documentElement.dataset.look = l; }, lk);
    await voice(`look ${lk}`);
    ok(await ev(() => getComputedStyle(document.querySelector('#app')).backgroundColor !== 'rgba(0, 0, 0, 0)'), `${lk} has its own ground`);
  }
  ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));

  /* three more sizes: each object fits, the fans sit inside */
  for (const [w, h] of [[375, 667], [360, 740], [430, 932]]) {
    const q = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true }); const e2 = []; q.on('pageerror', e => e2.push(e.message));
    await q.goto('file://' + file);
    const r = await (await q.$('#orb')).boundingBox(); await q.mouse.move(r.x + 72, r.y + 72); await q.mouse.down(); await q.waitForTimeout(1300); await q.mouse.up(); await q.waitForTimeout(1000);
    const wide = () => q.evaluate(() => [...document.querySelectorAll('#app *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('.deck,#ripples,#aura,.lenses'); }).map(e => e.className).slice(0, 4));
    ok((await wide()).length === 0, `${w}x${h}: home: nothing wider than the screen`);
    for (const id of ['chair', 'glass', 'table', 'cooler']) {
      await q.evaluate(id => document.querySelector(`.card[data-app=${id}]`).click(), id); await q.waitForTimeout(650);
      const wd = await wide(); ok(wd.length === 0, `${w}x${h}: ${id}: nothing wider than the screen: ${wd.join(', ')}`);
      await q.evaluate(() => document.querySelector('.k-back').click()); await q.waitForTimeout(500);
    }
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
