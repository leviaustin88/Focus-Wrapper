/* Tablet and desktop, in portrait and landscape, for every app: TABLESIDE, OUI CHEF, F&BI COMMAND, POCKET OPS,
   Fingertip Home and the Asset Manager, each at a tablet in portrait (820 x 1180) and in landscape (1180 x 820), and a
   desktop in landscape (1440 x 900) and in portrait (1080 x 1920).
   Each size: the app fills the screen; the corner keys keep their corners; the row between the pearl and the lotus
   keeps to the middle; the door is one centered column; every view flows into two columns or more, and nothing in a
   column is wider than it; nothing is wider than the screen; every target is 44 px or more; sheets rise from the
   bottom in portrait and dock at the right as an inspector in landscape, where the tabs stand in a rail of icons at
   the left edge and a view's sections stand side by side as panes. The touch apps: Home lays every card out at once, the
   rail marks a card, the greeting and rings stand at the left in landscape, each place flows into columns, the fans
   sit inside the screen, and the gestures (slide to read, swipe, hold, the edge) work there too. Then the screen
   turns, and comes back to a phone, which keeps its one column.
   Run: node build.mjs && node tests/wide.js */
const { chromium } = require('playwright');
const path = require('path');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL ' + m); } };
const SIZES = [['tablet portrait', 820, 1180], ['tablet landscape', 1180, 820], ['desktop landscape', 1440, 900], ['desktop portrait', 1080, 1920]];
const PLATFORM = [['index', 'TABLESIDE'], ['ouichef', 'OUI CHEF'], ['command', 'F&BI COMMAND'], ['pocketops', 'POCKET OPS']];
const TOUCH = [['fingertip', 'Fingertip Home'], ['assets', 'Asset Manager']];
const file = a => 'file://' + path.resolve(__dirname, `../${a}.html`);

/* what every view is checked for, read in the page */
function audit(scope) {
  const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[aria-hidden=true],[hidden]');
  const out = { overflow: [], spill: [], small: [], stray: [], wide: [], cols: 0, flow: false };
  document.querySelectorAll('.scroll,.sh-b').forEach(e => { if (vis(e) && e.scrollWidth > e.clientWidth + 1) out.overflow.push(e.className); });
  const flows = [...document.querySelectorAll('.flow')].filter(vis);
  out.flow = flows.length > 0;
  flows.forEach(f => {
    /* held sideways a view stands in panes, side by side: each pane is a column, and nothing in it is wider than it */
    if (f.classList.contains('panes')) {
      out.cols = Math.max(out.cols, f.children.length);
      f.querySelectorAll('.pane *').forEach(e => {
        if (!vis(e) || e.closest('.hs,[class*=strip],[class*=chips],.lenses,svg,.deck')) return;
        const pw = e.closest('.pane').clientWidth, w = Math.max(0, ...[...e.getClientRects()].map(r => r.width));
        if (w > pw + 2) out.spill.push(`${e.tagName}.${String(e.className).split(' ')[0]} ${Math.round(w)}>${Math.round(pw)}`);
      });
      return;
    }
    const W = f.clientWidth, cols = Math.max(1, Math.floor((W + 21) / 351)), cw = (W - (cols - 1) * 21) / cols;
    out.cols = Math.max(out.cols, cols);
    f.querySelectorAll('*').forEach(e => {
      if (!vis(e) || e.closest('.hs,[class*=strip],[class*=chips],.lenses,svg,.deck')) return;
      const w = Math.max(0, ...[...e.getClientRects()].map(r => r.width));
      if (w > cw + 2) out.spill.push(`${e.tagName}.${String(e.className).split(' ')[0]} ${Math.round(w)}>${Math.round(cw)}`);
    });
  });
  [...document.querySelectorAll(scope)].filter(e => { const r = e.getBoundingClientRect(); return vis(e) && r.width && r.right > innerWidth + 1 && !e.closest('.scroll,.hs,[class*=strip],[class*=chips],.lenses,.deck,#ripples,#aura,[style*=overflow],#sheet:not(.open)'); })
    .slice(0, 4).forEach(e => out.wide.push(e.tagName + '.' + String(e.className).split(' ')[0]));
  out.small = [...document.querySelectorAll('button,[role=button],[data-a],.key')].filter(e => vis(e) && !e.closest('.wp,[data-small],#fan:not(.open),.qs[style]')).map(e => {
    const r = e.getBoundingClientRect(); let w = r.width, h = r.height;
    for (const ps of ['::before', '::after']) { const a = getComputedStyle(e, ps); if (a.content === 'none' || a.position !== 'absolute') continue;
      w = Math.max(w, parseFloat(a.width) || 0, r.width - (parseFloat(a.left) || 0) - (parseFloat(a.right) || 0)); h = Math.max(h, parseFloat(a.height) || 0, r.height - (parseFloat(a.top) || 0) - (parseFloat(a.bottom) || 0)); }
    return { n: (e.dataset.a || e.className) + ':' + e.textContent.trim().slice(0, 12), w, h };
  }).filter(x => x.w > 0 && (x.h < 43.5 || x.w < 43.5)).slice(0, 4).map(x => `${x.n} ${Math.round(x.w)}x${Math.round(x.h)}`);
  const t = document.body.innerText;
  out.stray = (t.match(/.{0,20}\b(undefined|NaN|Infinity)\b.{0,20}|\[object/g) || []).slice(0, 2);
  return out;
}
/* where the corner keys and the middle row stand */
function corners() {
  const r = s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: innerWidth - b.right, t: b.top, b: innerHeight - b.bottom, w: b.width, cx: b.left + b.width / 2 }; };
  const navs = [...document.querySelectorAll('.k-mid.has-nav .nav button,.railnav .nav button,.tnav button')].filter(e => e.getClientRects().length);
  return { nav: r('.k-mid.has-nav') || r('.railnav') || r('.tnav'), navIcons: navs.length && navs.every(e => e.querySelector('.ni svg') && e.querySelector('.ni svg').getBoundingClientRect().width >= 20), navN: navs.length, leaf: r('.k-leaf'), invite: r('.k-invite'), pearl: r('.k-pearl'), lotus: r('.k-lotus'), mid: r('.k-mid'), W: innerWidth, H: innerHeight };
}
function sheetBox() { const s = document.querySelector('#sheet.open .sheet'); if (!s) return null; const b = s.getBoundingClientRect(); return { l: b.left, r: innerWidth - b.right, t: b.top, b: innerHeight - b.bottom, w: b.width, h: b.height, W: innerWidth, H: innerHeight }; }

const report = (where, a, o = {}) => {
  ok(!a.overflow.length, `${where}: wider than its screen: ${a.overflow.join(', ')}`);
  ok(!a.wide.length, `${where}: something reaches past the right edge: ${a.wide.join(', ')}`);
  ok(!a.spill.length, `${where}: something is wider than its column: ${a.spill.slice(0, 3).join(', ')}`);
  ok(!a.small.length, `${where}: tap targets under 44: ${a.small.join(' | ')}`);
  ok(!a.stray.length, `${where}: a stray value: ${a.stray.join(' | ')}`);
  if (o.cols) ok(a.flow && a.cols >= o.cols, `${where}: flows into ${o.cols} columns or more (${a.flow ? a.cols : 'no flow'})`);
};
const keysAt = (where, k, m) => {
  ok(k.leaf && Math.abs(k.leaf.l - m) < 2 && k.leaf.t < 80, `${where}: the leaf keeps the top-left corner`);
  ok(k.invite && Math.abs(k.invite.r - m) < 2 && k.invite.t < 80, `${where}: the top-right key keeps its corner`);
  ok(k.pearl && Math.abs(k.pearl.l - m) < 2 && k.pearl.b < 80, `${where}: the pearl keeps the bottom-left corner`);
  ok(k.lotus && Math.abs(k.lotus.r - m) < 2 && k.lotus.b < 80, `${where}: the lotus keeps the bottom-right corner`);
  if (k.W > k.H && k.nav) {
    ok(k.nav.l < m && k.nav.w <= 80 && Math.abs(k.nav.t - k.nav.b) < 30, `${where}: held sideways, the tabs stand in a rail at the left edge, between the leaf and the pearl`);
    ok(k.navIcons && k.navN >= 4, `${where}: every tab in the rail has its icon (${k.navN} tabs)`);
    ok(k.nav.t > k.leaf.t + 34 && k.nav.b > k.pearl.b + 34, `${where}: the rail clears the leaf and the pearl`);
  } else ok(k.mid && k.mid.w <= 601 && Math.abs(k.mid.cx - k.W / 2) < 30, `${where}: the middle row keeps to the middle (${k.mid && Math.round(k.mid.w)} wide)`);
};
const sheetAt = (where, s, land) => {
  ok(!!s, `${where}: a sheet opens`);
  if (!s) return;
  if (land) ok(Math.abs(s.r - 34) < 2 && s.t >= 70 && s.b >= 85 && s.w <= 441 && s.w < s.W * .45, `${where}: in landscape the sheet docks at the right as an inspector, between the top-right key and the lotus (${Math.round(s.w)} wide)`);
  else ok(s.b < 1 && s.w <= 661 && Math.abs(s.l - s.r) < 2, `${where}: in portrait the sheet rises from the bottom, centered (${Math.round(s.w)} wide)`);
};

(async () => {
  const b = await chromium.launch();

  /* ---------- the four apps on the LiQUID platform ---------- */
  for (const [app, name] of PLATFORM) for (const [size, w, h] of SIZES) {
    const where = `${name}, ${size}`, land = w > h;
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(file(app)); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(400);
    const ev = (f, a) => p.evaluate(f, a);
    ok(await ev(() => { const r = document.querySelector('#shell').getBoundingClientRect(); return r.width === innerWidth && r.height === innerHeight; }), `${where}: the app fills the screen`);
    const door = await ev(() => { const r = document.querySelector('.door .btn.primary').getBoundingClientRect(); return { w: r.width, c: r.left + r.width / 2 - innerWidth / 2 }; });
    ok(door.w <= 501 && Math.abs(door.c) < 2, `${where}: the door is one centered column (${Math.round(door.w)} wide)`);
    report(`${where}, the door`, await ev(audit, 'body *'));
    const seats = await ev(() => Object.keys(STAFF));
    const run = size === 'tablet landscape' ? seats : seats.slice(0, 1);
    for (const seat of run) {
      await ev(id => { if (S.user) A.signout(); A.signin({ id }); }, seat); await p.waitForTimeout(500); await ev(() => hideToast());
      const tabs = await ev(() => [...document.querySelectorAll('[data-a=tab]')].filter(e => e.getClientRects().length).map(e => e.dataset.t));
      for (const [i, t] of tabs.entries()) {
        await ev(t => document.querySelector(`[data-a=tab][data-t="${t}"]`).click(), t); await p.waitForTimeout(300); await ev(() => hideToast());
        report(`${where}, ${seat}, ${t}`, await ev(audit, 'body *'), { cols: i === 0 ? 2 : 0 });
        if (i === 0 && seat === run[0]) keysAt(`${where}, ${t}`, await ev(corners), 34);
      }
    }
    await ev(() => document.querySelector('.k-pearl').click()); await p.waitForTimeout(450);
    sheetAt(`${where}, You`, await ev(sheetBox), land);
    report(`${where}, the You sheet`, await ev(audit, '#sheet *'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(!await ev(() => document.querySelector('#sheet.open')), `${where}: Escape lets the sheet go`);
    await ev(() => document.querySelector('.k-lotus').click()); await p.waitForTimeout(450);
    sheetAt(`${where}, the lotus`, await ev(sheetBox), land);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(!errs.length, `${where}: no page errors: ${errs.join(' | ')}`);
    await p.close();
  }

  /* the screen turns, and comes back to a phone */
  for (const [app, name] of PLATFORM) {
    const p = await b.newPage({ viewport: { width: 820, height: 1180 } });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(file(app)); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
    await p.evaluate(() => A.signin({ id: Object.keys(STAFF)[0] })); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('.k-pearl').click()); await p.waitForTimeout(400);
    await p.setViewportSize({ width: 1180, height: 820 }); await p.waitForTimeout(500);
    sheetAt(`${name}, turned to landscape with a sheet open`, await p.evaluate(sheetBox), true);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    report(`${name}, turned to landscape`, await p.evaluate(audit, 'body *'), { cols: 2 });
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !document.querySelector('.flow') && document.querySelector('#shell').getBoundingClientRect().width === innerWidth && document.querySelectorAll('.scroll').length > 0), `${name}: back on a phone it keeps one column`);
    keysAt(`${name}, back on a phone`, { ...(await p.evaluate(corners)), mid: { w: 0, cx: 195 } }, 21);
    ok(!errs.length, `${name}, turning: no page errors: ${errs.join(' | ')}`);
    await p.close();
  }

  /* ---------- the two touch apps ---------- */
  for (const [app, name] of TOUCH) for (const [size, w, h] of SIZES) {
    const where = `${name}, ${size}`, land = w > h;
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(file(app)); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(400);
    const ev = (f, a) => p.evaluate(f, a);
    const box = async s => (await p.$(s)).boundingBox();
    const center = async s => { const r = await box(s); return [r.x + r.width / 2, r.y + r.height / 2]; };
    const hold = async (s, ms) => { const [x, y] = await center(s); await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); await p.waitForTimeout(420); };
    const drag = async (x0, y0, x1, y1, steps = 12) => { await p.mouse.move(x0, y0); await p.mouse.down(); await p.mouse.move(x1, y1, { steps }); await p.mouse.up(); await p.waitForTimeout(420); };
    const tap = async s => { const [x, y] = await center(s); await p.mouse.click(x, y); await p.waitForTimeout(380); };
    const into = async s => { await ev(s => document.querySelector(s).scrollIntoView({ block: 'center' }), s); await p.waitForTimeout(250); };
    const view = () => ev(() => document.querySelector('#v-home').hidden ? document.querySelector('#v-app').dataset.view : 'home');
    const toastText = () => ev(() => document.querySelector('#toast span') && document.querySelector('#toast span').textContent);

    ok(await ev(() => { const r = document.querySelector('#app').getBoundingClientRect(); return r.width === innerWidth && r.height === innerHeight; }), `${where}: the app fills the screen`);
    ok(await ev(() => { const r = document.querySelector('#arrive .mid').getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - innerWidth / 2) < 2; }), `${where}: the arrival is centered`);
    await hold('#orb', 1350); await p.waitForTimeout(1000);
    ok(await ev(() => !document.getElementById('stage').inert), `${where}: a full hold of the orb enters`);
    keysAt(`${where}, Home`, await ev(corners), 34);
    const cards = await ev(() => [...document.querySelectorAll('#deck .card')].map(c => { const r = c.getBoundingClientRect(); return { l: Math.round(r.left), r: r.right, t: r.top, id: c.dataset.app }; }));
    ok(cards.every(c => c.r <= w + .5) && new Set(cards.map(c => c.l)).size === 2, `${where}: Home lays every card out at once, in two columns`);
    const hl = await ev(() => { const a = document.querySelector('.hl').getBoundingClientRect(), d = document.querySelector('.deck').getBoundingClientRect(), pu = document.querySelector('#pulse').getBoundingClientRect(); return { aR: a.right, dL: d.left, dT: d.top, pB: pu.bottom, disp: getComputedStyle(document.querySelector('.hl')).display }; });
    if (land) ok(hl.disp === 'block' && hl.aR <= hl.dL, `${where}: the greeting and the rings stand at the left of the cards`);
    else ok(hl.disp === 'contents' && hl.pB <= hl.dT, `${where}: the rings stand above the cards`);
    report(`${where}, Home`, await ev(audit, '#app *'));
    await tap('.rail button[data-i="2"]');
    ok(await view() === 'home' && await ev(() => document.querySelectorAll('#deck .card.sel').length === 1 && document.querySelector('#deck .card[data-i="2"]').classList.contains('sel')), `${where}: the rail marks the card it names, and stays on Home`);
    const ids = cards.map(c => c.id);
    for (const id of ids) {
      await ev(id => document.querySelector(`.card[data-app=${id}]`).click(), id); await p.waitForTimeout(650);
      ok(await view() === id, `${where}: a card opens ${id}`);
      report(`${where}, ${id}`, await ev(audit, '#app *'), { cols: 2 });
      keysAt(`${where}, ${id}`, await ev(corners), 34);
      await tap('.k-back'); await p.waitForTimeout(350);
    }
    ok(await view() === 'home', `${where}: back returns Home`);
    /* a sheet, from the lotus */
    await hold('.k-lotus', 700); await tap('.fp[data-i="0"]'); await p.waitForTimeout(500);
    sheetAt(`${where}, the lotus`, await ev(sheetBox), land);
    report(`${where}, the lotus sheet`, await ev(audit, '#sheet *'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(450);
    /* every fan sits inside the screen */
    for (const k of ['pearl', 'lotus', 'invite']) {
      const kr = await box(`.k-${k}`); await p.mouse.move(kr.x + kr.width / 2, kr.y + kr.height / 2); await p.mouse.down(); await p.waitForTimeout(1000);
      const outF = await ev(() => [...document.querySelectorAll('.fp')].filter(f => { const r = f.getBoundingClientRect(); return r.left < 8 || r.right > innerWidth - 8 || r.top < 8 || r.bottom > innerHeight - 8; }).map(f => f.textContent));
      ok(outF.length === 0, `${where}: the ${k} fan sits inside the screen: ${outF.join(', ')}`);
      await p.mouse.up(); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.waitForTimeout(450);
    }
    /* the gestures, in columns */
    if (app === 'assets') {
      await ev(() => openApp('supply')); await p.waitForTimeout(600);
      await into('.chain'); { const r = await box('.chain svg'), R = r.width * 78 / 200, a = (5 * 30 + 15) * Math.PI / 180;
        await p.mouse.move(r.x + r.width / 2 + R * Math.sin(a), r.y + r.height / 2 - R * Math.cos(a)); await p.mouse.down(); await p.waitForTimeout(120);
        ok(/Manufacturing/.test(await ev(() => document.getElementById('cc').textContent)), `${where}: sliding round the closed loop reads each stage`); await p.mouse.up(); await p.waitForTimeout(300); }
      await ev(() => openApp('cold')); await p.waitForTimeout(600);
      await into('.hist'); { const r = await box('.hist svg'); await p.mouse.move(r.x + r.width * 79 / 96, r.y + 60); await p.mouse.down(); await p.mouse.move(r.x + r.width * 79 / 96 + 1, r.y + 60); await p.waitForTimeout(100);
        ok(/6:30 AM · 40°F/.test(await ev(() => document.querySelector('.hcap').textContent)), `${where}: sliding along the history reads a quarter hour`); await p.mouse.up(); await p.waitForTimeout(300); }
      await ev(() => openApp('probes')); await p.waitForTimeout(600);
      await into('.sw-face[data-id=p3]'); { const r = await box('.sw-face[data-id=p3]'), y = r.y + r.height / 2; await drag(r.x + r.width - 30, y, r.x + r.width - 220, y + 3); await p.waitForTimeout(400); }
      ok(/P3 is out of service/.test(await toastText()), `${where}: a swipe works inside a column`);
      await ev(() => openApp('supply')); await p.waitForTimeout(600);
      await hold('#mid .hold', 1300);
      ok(/Three chipped coupes go to glass recycling/.test(await toastText()), `${where}: the long key works in the middle row`);
      await into('.member[data-a=rec][data-o=chair]'); await tap('.member[data-a=rec][data-o=chair]'); await p.waitForTimeout(400);
      { const r = await box('#v-app'); await drag(r.x + 6, r.y + r.height / 2, r.x + 300, r.y + r.height / 2 + 4, 10); await p.waitForTimeout(450); }
      ok(await view() === 'supply', `${where}: a drag from the left edge returns from a record to its place`);
      await tap('.k-back');
    } else {
      await ev(() => openApp('floor')); await p.waitForTimeout(600);
      const row = await ev(() => { const f = document.querySelector('.sw-face'); return f && f.dataset.id; });
      if (row) { await into(`.sw-face[data-id="${row}"]`); const r = await box(`.sw-face[data-id="${row}"]`), y = r.y + r.height / 2; await drag(r.x + 30, y, r.x + 230, y + 3);
        ok(!!await toastText(), `${where}: a swipe works inside a column`); }
      await tap('.k-back');
    }
    ok(!errs.length, `${where}: no page errors: ${errs.join(' | ')}`);
    await p.close();
  }

  /* the touch apps turn, and come back to a phone */
  for (const [app, name] of TOUCH) {
    const p = await b.newPage({ viewport: { width: 1180, height: 820 }, hasTouch: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(file(app)); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
    await p.evaluate(() => enter({})); await p.waitForTimeout(900);
    await p.setViewportSize({ width: 820, height: 1180 }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.hl')).display === 'contents' && document.querySelectorAll('#deck .card').length === 4), `${name}: turned to portrait, Home stacks the rings above the cards`);
    const first = await p.evaluate(() => document.querySelector('.card').dataset.app);
    await p.evaluate(id => openApp(id), first); await p.waitForTimeout(500);
    await p.setViewportSize({ width: 1180, height: 820 }); await p.waitForTimeout(500);
    report(`${name}, a place turned to landscape`, await p.evaluate(audit, '#app *'), { cols: 2 });
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !document.querySelector('.flow') && document.querySelector('#app').getBoundingClientRect().width === innerWidth), `${name}: back on a phone a place keeps one column`);
    await p.evaluate(() => goHome()); await p.waitForTimeout(500);
    ok(await p.evaluate(() => { const d = document.querySelector('#deck'); return getComputedStyle(d).display === 'flex' && d.scrollWidth > d.clientWidth; }), `${name}: back on a phone the cards turn in a deck again`);
    ok(!errs.length, `${name}, turning: no page errors: ${errs.join(' | ')}`);
    await p.close();
  }

  console.log(`${n - fails}/${n} passed`);
  await b.close();
  process.exit(fails ? 1 : 0);
})();
