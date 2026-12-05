/* ==========================================================================
   OUI CHEF, the tower's house standards. What it promises on a label and what it makes from what the building
   would throw away. It buys organic where it says so and nowhere else; it declares a few claims and lets the graph
   check them; it recovers coffee grounds from service into a jar sold in the lobby; and it runs a zero-proof bar
   in the market hall, built to order from components made in the hubs. The products, prices, formula and drinks
   are made up. Nothing here reaches the hotel.
   ========================================================================== */
Object.assign(SITES.tower, {
  /* materials only this site uses. The flags: recovered (it comes from the building, not a supplier) and
     nonfood (it may never go into food, and nothing made from it may). */
  materials: [
    ['grounds', 'Spent coffee grounds', 'Recovered', 'kg', [], 'dry', null, 0, 'Collected at the espresso bar before the bin, dried within 24 hours.', { recovered: true, nonfood: true }],
    ['cocooil', 'Coconut oil, cosmetic grade', 'Recovery supplies', 'kg', [], 'dry', null, 0.5, 'Refined, for use on skin. Never in food.', { nonfood: true }],
    ['cocosugar', 'Coconut sugar', 'Recovery supplies', 'kg', [], 'dry', null, 0.5, 'Coarse, unrefined.', { nonfood: true }],
    ['eoil', 'Essential oil blend', 'Recovery supplies', 'kg', [], 'dry', null, 0.02, 'Orange and vanilla, cosmetic grade.', { nonfood: true }],
    ['vite', 'Vitamin E oil', 'Recovery supplies', 'kg', [], 'dry', null, 0.02, 'Keeps the oil from turning.', { nonfood: true }],
    ['tea', 'White tea leaves', 'Dry goods', 'kg', [], 'dry', null, 0.2, 'Loose white tea, whole leaf.'],
    ['peach', 'Peaches', 'Produce', 'kg', [], 'cold', null, 2, 'Ripe, yielding at the stem, no bruising.'],
    ['tarragon', 'Tarragon', 'Produce', 'kg', [], 'cold', null, 0.1, 'Bunched, leaves bright, no black spots.'],
    ['borange', 'Blood oranges', 'Produce', 'kg', [], 'cold', null, 2, 'Heavy for their size, deep red inside.'],
    ['soda', 'Soda water', 'Dry goods', 'L', [], 'cold', null, 12, 'Highly carbonated, kept at 4 °C for service.'],
  ],
  suppliers: {
    org: { n: 'Sample organic grocer', cutoff: 13 * 60, deliver: 7 * 60, lead: 1, days: [1, 2, 3, 4, 5, 6] },
    sundry: { n: 'Sample sundries supplier', cutoff: 15 * 60, deliver: 9 * 60, lead: 2, days: [1, 2, 3, 4, 5] },
    recovered: { n: 'Recovered in the building', cutoff: 0, deliver: 0, lead: 0, days: [] },
  },
  /* id, material, supplier, name, pack, price, usable yield, and whether it is certified organic */
  products: [
    ['oats-o', 'oats', 'org', 'Rolled oats, organic, 10 kg', 10, 3.1, 1, true],
    ['honey-o', 'honey', 'org', 'Honey, organic, 3 kg', 3, 12.6, 1, true],
    ['yogurt-o', 'yogurt', 'org', 'Greek yogurt, organic, 5 kg tub', 5, 6.9, 1, true],
    ['berries-o', 'berries', 'org', 'Mixed berries, organic, 2 kg flat', 2, 15.5, 0.93, true],
    ['grounds-r', 'grounds', 'recovered', 'Spent coffee grounds, collected', 1, 0, 0.9],
    ['cocooil-s', 'cocooil', 'sundry', 'Coconut oil, cosmetic grade, 4 kg', 4, 9.5, 1],
    ['cocosugar-y', 'cocosugar', 'dry', 'Coconut sugar, 5 kg', 5, 6.2, 1],
    ['eoil-s', 'eoil', 'sundry', 'Essential oil blend, 100 g', 0.1, 180, 1],
    ['vite-s', 'vite', 'sundry', 'Vitamin E oil, 100 g', 0.1, 120, 1],
    ['tea-y', 'tea', 'dry', 'White tea, loose, 1 kg', 1, 38, 1],
    ['peach-a', 'peach', 'prodA', 'Peaches, 5 kg case', 5, 4.8, 0.8],
    ['tarragon-a', 'tarragon', 'prodA', 'Tarragon, 0.5 kg', 0.5, 14, 0.75],
    ['borange-b', 'borange', 'prodB', 'Blood oranges, 10 kg case', 10, 3.6, 0.55],
    ['soda-y', 'soda', 'dry', 'Soda water, 24 bottles of 1 L', 24, 0.9, 1],
  ],
  /* the house standard: where it buys one product and no other. The planner and the orders keep to it. */
  standards: { oats: 'oats-o', honey: 'honey-o', yogurt: 'yogurt-o', berries: 'berries-o' },
  /* claims the menu and the labels make. Each is checked against the graph, down to the lots that went in.
     The wrap's is the menu's, not the kitchen's: the graph says no, and the register says so. */
  claims: { granolacup: ['organic', 'house'], croiss: ['house'], bowl: ['house'], wrap: ['house'], scrub: ['house', 'upcycled'] },
  /* where grounds come from: the espresso bar in the lobby café */
  recovery: { from: 'lobby', what: 'Coffee grounds, from the espresso bar', perJar: 0.09 },
});
/* the recovery room is beside the dock, the bar is in the market hall */
Object.assign(SITES.tower.KITCHENS, {
  recovery: { n: 'Recovery room', place: 'plc_tower.recovery', floor: -1, nonfood: true, line: 'Lower level, behind the dock. Grounds into retail goods. Never food, never a food kitchen' },
  bar: { n: 'Bar station', place: 'plc_tower.bar', floor: 6, line: 'Floor 6, in the market hall. Zero-proof drinks built to order' },
});
Object.assign(SITES.tower.HOURS, { recovery: [7 * 60, 15 * 60], bar: [10 * 60 + 30, 15 * 60] });
Object.assign(SITES.tower.RESOURCES, {
  bench: { n: 'Recovery bench', kitchen: 'recovery', units: 1, from: 7 * 60, to: 15 * 60, valid: 90, why: 'Drying trays, and sanitizing jars between batches' },
});
Object.assign(SITES.tower.SERVED_AT, { scrub: ['lobby'], spritz: ['market'], cooler: ['market'] });

Object.assign(BOOK, {
  /* the jar: grounds that would have gone in the bin, into a body scrub sold in the lobby café */
  scrub: { n: 'Coffee body scrub, 200 g jar', kind: 'item', kitchen: 'recovery', sites: ['tower'], nonfood: true, out: 1, u: 'ea', v: 1, maxBatch: 12, minBatch: 12,
    lines: [{ m: 'grounds', q: 0.09 }, { m: 'cocooil', q: 0.05 }, { m: 'cocosugar', q: 0.04 }, { m: 'salt', q: 0.015 }, { m: 'eoil', q: 0.003, scale: 'chef' }, { m: 'vite', q: 0.002, scale: 'chef' }],
    res: { bench: 45 }, dur: 160, life: [336, 336], commit: 'Blend', store: 'Cool and dry, lid on. For external use only.',
    steps: ['Dry the grounds on trays at 60 °C until they run free, about 2 hours', 'Melt the coconut oil until just liquid', 'Stir in the grounds, coconut sugar and salt', 'Off the heat, add the essential oil blend and vitamin E', 'Fill sanitized 200 g jars, seal and label: for external use only'] },

  /* the bar's components, made in the hubs and sent up with the market hall's mise en place */
  whitetea: { n: 'Cold-brewed white tea', kind: 'prep', kitchen: 'cold', sites: ['tower'], out: 10, u: 'L', v: 1, maxBatch: 20, minBatch: 5, round: 5,
    lines: [{ m: 'tea', q: 0.08 }], res: { coldprep: 10, cooks: 10 }, dur: 480, life: [48, 72], commit: 'Steep', lead: 'Steeps eight hours, so it starts the day before',
    steps: ['Weigh the tea: 8 g a litre', 'Cold filtered water over the leaves', 'Steep 8 hours at 4 °C, never hot', 'Strain through a fine cloth', 'Label with the time it was strained'] },
  peachpuree: { n: 'Peach purée', kind: 'prep', kitchen: 'cold', sites: ['tower'], out: 2, u: 'kg', v: 1, maxBatch: 4, minBatch: 1, round: 0.5,
    lines: [{ m: 'peach', q: 2.2 }, { m: 'lemon', q: 0.05 }, { m: 'sugar', q: 0.1, scale: 'chef' }], res: { coldprep: 20, cooks: 20 }, dur: 30, life: [48, 72], commit: 'Blend',
    steps: ['Peel and stone the peaches', 'Blend with lemon, so it does not brown', 'Sweeten to the reference: taste against it', 'Pass through a fine sieve', 'Label'] },
  tarsyrup: { n: 'Tarragon syrup', kind: 'prep', kitchen: 'hot', sites: ['tower'], out: 1, u: 'L', v: 1, maxBatch: 2, minBatch: 0.5, round: 0.5,
    lines: [{ m: 'sugar', q: 0.6 }, { m: 'tarragon', q: 0.08 }], res: { range: 15, cooks: 10 }, dur: 60, life: [168, 336], commit: 'Infuse',
    steps: ['Sugar and water, one to one, to a simmer', 'Off the heat: tarragon in for 20 minutes', 'Strain and cool', 'Label'] },
  bocordial: { n: 'Blood orange cordial', kind: 'prep', kitchen: 'cold', sites: ['tower'], out: 1, u: 'L', v: 1, maxBatch: 2, minBatch: 0.5, round: 0.5,
    lines: [{ m: 'borange', q: 1.4 }, { m: 'sugar', q: 0.35 }], res: { coldprep: 20, cooks: 15 }, dur: 40, life: [72, 120], commit: 'Juice',
    steps: ['Zest two of the oranges', 'Juice the rest', 'Dissolve the sugar into the juice, cold', 'Strain, bottle, label'] },

  /* two zero-proof drinks, built in layers at the bar to order. Each has its build, what it holds to, what breaks it,
     and what to say when it is set down. */
  spritz: { n: 'Peach and tarragon spritz', kind: 'item', kitchen: 'bar', sites: ['tower'], out: 1, u: 'portion', v: 1, mto: true, cook: 0, assemble: 2,
    lines: [{ r: 'peachpuree', q: 0.045 }, { r: 'tarsyrup', q: 0.015 }, { m: 'soda', q: 0.12 }, { m: 'lemon', q: 0.01 }], res: {}, dur: 2, life: [0.25, 0.5], commit: 'Build',
    steps: ['Ice: fill a 12 oz glass to the rim with cubed ice', 'Base: 45 g of peach purée to the bottom', 'Middle: 15 ml of tarragon syrup, poured slowly over the purée', 'Top: 120 ml of cold soda, down a bar spoon so the layers hold', 'Finish: a squeeze of lemon and a tarragon sprig. Not stirred'],
    std: { holds: ['Three layers: purée, then syrup, then soda', 'Built in the glass it is served in, full of ice', 'Set down unstirred, with a spoon'],
      breaks: ['Warm soda: it foams through the purée and the layers run', 'Stirring it at the bar', 'Purée past its 48 hours: it browns'],
      say: 'Built in layers. Give it a stir before your first sip.' } },
  cooler: { n: 'Blood orange and white tea cooler', kind: 'item', kitchen: 'bar', sites: ['tower'], out: 1, u: 'portion', v: 1, mto: true, cook: 0, assemble: 2,
    lines: [{ r: 'bocordial', q: 0.03 }, { r: 'whitetea', q: 0.12 }, { m: 'soda', q: 0.06 }], res: {}, dur: 2, life: [0.25, 0.5], commit: 'Build',
    steps: ['Ice: fill a 12 oz glass to the rim with cubed ice', 'Base: 30 ml of blood orange cordial', 'Middle: 120 ml of cold white tea, poured over the back of a spoon', 'Top: 60 ml of cold soda, poured gently', 'Finish: a thin wheel of blood orange on the rim. Not stirred'],
    std: { holds: ['Red at the bottom, pale tea above it', 'The tea poured slowly, over a spoon', 'Set down within two minutes of building'],
      breaks: ['Pouring the tea fast: the colors mix', 'Tea brewed hot and cooled: bitter and cloudy', 'Too little ice: it warms and the layers blur'],
      say: 'Red at the bottom, tea on top. Stir it, or sip it as it changes.' } },
});
