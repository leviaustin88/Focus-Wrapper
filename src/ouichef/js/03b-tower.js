/* ==========================================================================
   OUI CHEF: the tower's morning. The cold hub's dawn run stocked the lobby café and the micro markets before
   7 AM; lunch for the market hall, the bistro and a 120-cover conference is assembled at the lower level and
   must ride lift A before the peak; executive dining cooks to order on 28 from mise en place sent up at 11.
   ========================================================================== */
SEEDS.tower = {
  planAt: 4,
  stock({ T, recv, made }) {
    recv('shrimp', 'shrimp-f', 4, T(7, 0, -1), 2.2, { qual: 48, safe: 72 });
    recv('tofu', 'tofu-b', 6, T(7, 30, -1), 3.5, { qual: 120, safe: 168 });
    recv('soy', 'soy-y', 2, T(8, 0, -4), null, { qual: 2160, safe: 4320 });
    recv('romaine', 'romaine-a', 18, T(6, 30, -1), null, { qual: 96, safe: 168 });
    recv('parm', 'parm-d', 2, T(6, 12, -2), 3.4, { qual: 336, safe: 720 });
    recv('sourdough', 'sourdough-k', 6, T(5, 30, -1), null, { qual: 48, safe: 96 });
    /* a tower this size buys more of the shared materials than the hotel's dawn stock holds */
    recv('chix', 'chix-m', 80, T(6, 5, -1), 2.6, { qual: 48, safe: 72 });
    [['squash', 'squash-a', 20], ['pepper', 'pepper-a', 8], ['onion', 'onion-a', 6], ['herbs', 'herbs-a', 2], ['lemon', 'lemon-a', 5], ['kale', 'kale-b', 6]].forEach(([m, p, q]) => recv(m, p, q, T(6, 30, -1), null, { qual: 96, safe: 168 }));
    recv('farro', 'farro-y', 15, T(8, 0, -4), null, { qual: 2160, safe: 4320 });
    recv('feta', 'feta-d', 2, T(6, 12, -2), 3.5, { qual: 336, safe: 504 });
    recv('flatbread', 'flatbread-k', 36, T(5, 30, -1), null, { qual: 48, safe: 96 });
    made('caesardress', 2, T(14, 0, -1));
    made('croutons', 1.5, T(10, 0, -1));
    /* the organic grocer was short of yogurt yesterday; the dairy sent its conventional tub in its place */
    recv('yogurt', 'yogurt-d', 5, T(6, 12, -1), 3.4, { qual: 168, safe: 240, src: 'PO-5507', sub: true });
    /* the bar's components: tea steeped yesterday afternoon, fruit in from produce */
    recv('tea', 'tea-y', 1, T(8, 0, -6), null, { qual: 4320, safe: 8640 });
    recv('soda', 'soda-y', 48, T(8, 0, -3), null, { qual: 2160, safe: 4320 });
    [['peach', 'peach-a', 10], ['tarragon', 'tarragon-a', 0.5], ['borange', 'borange-b', 10]].forEach(([m, p, q]) => recv(m, p, q, T(6, 30, -1), null, { qual: 96, safe: 168 }));
    made('whitetea', 6, T(15, 0, -1));
    /* the recovery room: its supplies, and grounds from the espresso bar. Two collections this week already went into jars;
       yesterday afternoon's and this morning's wait to be dried. */
    [['cocooil', 'cocooil-s', 4], ['cocosugar', 'cocosugar-y', 5], ['eoil', 'eoil-s', 0.2], ['vite', 'vite-s', 0.1]].forEach(([m, p, q]) => recv(m, p, q, T(9, 0, -5), null, { qual: 4320, safe: 8640 }));
    [[6, 1.3], [3, 1.2]].forEach(([d, kg]) => { const l = recoverGrounds(kg, 'theo', T(7, 40, -d)); l.q = 0; l.state = 'used'; });
    recoverGrounds(0.8, 'theo', T(14, 30, -1));
    recoverGrounds(0.6, 'theo', T(7, 45));
  },
  demand({ dm }) {
    /* the dawn run: made overnight and at first light from yesterday's components */
    const why = 'Today’s par, set last night, less the count at close.';
    [['croiss', 34], ['granolacup', 15], ['wrap', 13]].forEach(([i, q]) => dm(0, 'lobby', i, q, 7 * 60, 'COMMITTED', why, { made: true }));
    [['wrap', 48], ['salad', 27], ['granolacup', 21], ['protbox', 27]].forEach(([i, q]) => dm(0, 'micro', i, q, 7 * 60 + 30, 'COMMITTED', why, { made: true }));
    /* lunch */
    const lw = 'Today’s par, from the last eight weeks and the desks booked.';
    dm(0, 'market', 'caesar', 58, 11 * 60 + 30, 'FORECAST', lw, { lo: 50, hi: 62 });
    dm(0, 'market', 'bowl', 80, 11 * 60 + 30, 'FORECAST', lw, { lo: 70, hi: 84 });
    dm(0, 'market', 'salad', 21, 11 * 60 + 30, 'FORECAST', lw, { lo: 18, hi: 23 });
    dm(0, 'bistro', 'caesar', 41, 11 * 60 + 45, 'FORECAST', lw, { lo: 35, hi: 44 });
    dm(0, 'bistro', 'protbox', 15, 11 * 60 + 45, 'FORECAST', lw, { lo: 13, hi: 17 });
    dm(0, 'conf', 'bowlconf', 112, 12 * 60 + 30, 'COMMITTED', 'Banquet event order 3104. Guarantee received.');
    dm(0, 'conf', 'bowlplant', 8, 12 * 60 + 30, 'COMMITTED', 'Banquet event order 3104. Eight plant-based, stated by the organizer.');
    /* the market hall's zero-proof bar, built to order from 11:30 */
    const bw = 'The bar’s last four weeks of the same day: warm days sell more.';
    dm(0, 'market', 'spritz', 60, 11 * 60 + 30, 'FORECAST', bw, { lo: 48, hi: 72 });
    dm(0, 'market', 'cooler', 40, 11 * 60 + 30, 'FORECAST', bw, { lo: 32, hi: 48 });
    /* the lobby café's retail shelf: the last jars sold through */
    dm(0, 'lobby', 'scrub', 12, 15 * 60, 'COMMITTED', 'Retail shelf in the lobby café: topped up to twelve jars. The last batch sold through.');
    dm(0, 'exec', 'salmonplate', 22, 12 * 60, 'FORECAST', 'Executive dining book: 19 covers booked, most order the salmon.', { lo: 16, hi: 26 });
    /* tomorrow, beyond the counters' pars */
    dm(1, 'conf', 'bowlconf', 140, 12 * 60 + 30, 'FORECAST', 'Banquet event order 3105. Guarantee due 10 AM tomorrow.', { lo: 120, hi: 160 });
    dm(1, 'conf', 'bowlplant', 10, 12 * 60 + 30, 'FORECAST', 'Banquet event order 3105. Guarantee due 10 AM tomorrow.', { lo: 8, hi: 12 });
    dm(1, 'market', 'spritz', 55, 11 * 60 + 30, 'FORECAST', bw, { lo: 44, hi: 66 });
    dm(1, 'market', 'cooler', 38, 11 * 60 + 30, 'FORECAST', bw, { lo: 30, hi: 46 });
    dm(1, 'exec', 'salmonplate', 20, 12 * 60, 'FORECAST', 'Executive dining, from the last four weeks and the book so far.', { lo: 15, hi: 24 });
  },
  dawn: { items: ['wrap', 'salad', 'granolacup', 'protbox'], h: 4, m: 40, dueH: 6, dueM: 30 },
  ahead: T => ({}),
  skip: [],
  after({ T, sim0 }) {
    /* the dawn runs went up lift A; one has not been confirmed at the micro markets */
    liftPlan(0).filter(run => run.depart < sim0 - 5 * MIN && run.ds.every(id => S.demand.find(d => d.id === id).made)).forEach(run => {
      const rec = run.outlet === 'micro' ? null : run.land + 4 * MIN;
      const tr = { id: nextId('tr', 'TR-0'), run: run.id, lift: 'A', carts: run.carts, from: run.from, to: run.outlet, lines: run.lines, at: run.depart, received: rec, by: 'theo' };
      S.transfers.push(tr);
      put('transfer.dispatched', { at: tr.at, actor: STAFF.theo.pid, place: KITCHENS[run.from].place, thing: tr.id, payload: { to: OUTLETS[run.outlet].place, lines: run.lines, lift: 'A', carts: run.carts } });
      if (rec) put('transfer.received', { at: rec, actor: null, place: OUTLETS[run.outlet].place, thing: tr.id, payload: { lines: run.lines, by_outlet: true } });
    });
  },
  waste: [['salad', 6, 'Overproduction', 15, 10, -1, 'theo'], ['cfarro', 1.5, 'Past its safety window', 7, 0, -2, 'ana'], ['croissant', 4, 'Dropped', 6, 20, 0, 'june'], ['herbs', 0.3, 'Quality: wilted', 16, 0, -3, 'theo'],
    ['roastchix', 2.2, 'Past its safety window', 6, 30, -1, 'ana'], ['caesar', 7, 'Overproduction', 14, 30, -1, 'ana'], ['pshrimp', 0.6, 'Quality', 20, 0, -2, 'theo']],
  dairy: [['eggs', 'eggs-d', 1], ['parm', 'parm-d', 1]],
};
