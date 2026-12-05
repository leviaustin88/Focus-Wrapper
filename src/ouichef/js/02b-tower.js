/* ==========================================================================
   OUI CHEF, sample site two: a 30-floor office tower fed from the bottom up. Two production hubs (cold on the
   lower level, hot on floor 6) and a pastry and finishing kitchen supply six outlets on other floors. Everything
   moves by lift: a clean lift carries finished food up, a returns lift carries wares and waste down. A protected
   service kitchen cooks to order for executive dining and never takes bulk prep. The pattern follows how vertical
   corporate campuses run; the tower, its floors, its times and its people are made up.
   ========================================================================== */
SITES.tower = {
  id: 'tower', label: 'Sample tower',
  line: 'A 30-floor office tower. Two hubs and a pastry kitchen supply six outlets by lift.',
  VENUE: { tenant: 'tnt_sample', node: 'NODE-BOH-001', name: 'Sample Tower', place: 'plc_tower', desks: 4000 },
  /* floor -1 is the lower level, 0 the lobby */
  KITCHENS: {
    cold: { n: 'Cold production', place: 'plc_tower.cold', floor: -1, hub: true, line: 'Lower level, beside the dock. Sandwiches, salads, bowls, packing and labels' },
    hot: { n: 'Hot production', place: 'plc_tower.hot', floor: 6, hub: true, line: 'Floor 6. Roasting, batch cooking, cook-chill' },
    pastry: { n: 'Pastry and finishing', place: 'plc_tower.pastry', floor: 12, line: 'Floor 12. Bread, pastry, crumb and finishing' },
    svc: { n: 'Service kitchen', place: 'plc_tower.svc', floor: 28, protected: true, line: 'Floor 28. Cooks to order for executive dining. Never bulk prep' },
  },
  OUTLETS: {
    lobby: { n: 'Lobby café', place: 'plc_tower.lobby', floor: 0, line: 'Coffee, pastry and grab and go, from 7 AM' },
    bistro: { n: 'Bistro', place: 'plc_tower.bistro', floor: 2, line: 'Salads and boxes at lunch' },
    market: { n: 'Market hall', place: 'plc_tower.market', floor: 6, line: 'Bowls and salads, on the hot kitchen’s floor' },
    micro: { n: 'Micro markets', place: 'plc_tower.micro', floor: 22, stops: 8, line: 'Fridges on eight floors, 3 to 22, stocked once a morning' },
    conf: { n: 'Conference center', place: 'plc_tower.conf', floor: 24, line: 'Floors 24 and 25, from banquet event orders' },
    exec: { n: 'Executive dining', place: 'plc_tower.exec', floor: 28, line: 'À la carte, from the service kitchen' },
  },
  HOURS: { hot: [5 * 60, 20 * 60], cold: [4 * 60 + 30, 15 * 60], pastry: [4 * 60, 16 * 60], svc: [7 * 60, 21 * 60] },
  RESOURCES: {
    combi: { n: 'Combi ovens', kitchen: 'hot', units: 2, from: 5 * 60, to: 20 * 60, valid: 90, why: 'Loading, probing and cleaning between cycles', relief: 'Move a batch to a quieter hour, or roast it on the range.' },
    range: { n: 'Range and kettles', kitchen: 'hot', units: 3, from: 5 * 60, to: 20 * 60, valid: 90, why: 'Bringing kettles to the boil' },
    blast: { n: 'Blast chiller', kitchen: 'hot', units: 2, from: 5 * 60, to: 22 * 60, valid: 85, why: 'Cooling curve: 25 kg a shelf, 90 minutes to 5 °C', relief: 'Stagger a batch, or cool it in shallow pans in the walk-in with its curve logged.' },
    coldprep: { n: 'Cold prep tables', kitchen: 'cold', units: 6, from: 4 * 60 + 30, to: 15 * 60, valid: 90, why: 'Sanitizing between allergens' },
    pack: { n: 'Packing tables', kitchen: 'cold', units: 3, from: 4 * 60 + 30, to: 15 * 60, valid: 90, why: 'Labeling and checks', relief: 'Pack the micro markets’ boxes first; they ride the earliest lift.' },
    cooks: { n: 'Cooks, both hubs', kitchen: 'hot', units: 0, from: 4 * 60 + 30, to: 22 * 60, valid: 85, why: 'Breaks, handovers and walking between hubs', roster: [[4 * 60 + 30, 13 * 60, 9], [13 * 60, 22 * 60, 5]] },
    mixer: { n: 'Spiral mixer', kitchen: 'pastry', units: 1, from: 4 * 60, to: 16 * 60, valid: 90, why: 'Bowl changes and cleaning' },
    deck: { n: 'Deck oven', kitchen: 'pastry', units: 2, from: 4 * 60, to: 16 * 60, valid: 85, why: 'Recovery between loads' },
  },
  DOWN: [
    { r: 'combi', from: 13 * 60, to: 14 * 60, units: 1, why: 'Descaling, oven 2' },
    { r: 'cooks', from: 4 * 60 + 30, to: 13 * 60, units: 1, why: 'One cook out today' },
    { r: 'blast', from: 15 * 60, to: 16 * 60, units: 1, why: 'Defrost cycle' },
  ],
  SERVED_AT: { bowl: ['market'], bowlconf: ['conf'], bowlplant: ['conf'], caesar: ['bistro', 'market'], protbox: ['bistro', 'micro'], wrap: ['lobby', 'micro'], salad: ['market', 'micro'], granolacup: ['lobby', 'micro'], croiss: ['lobby'], salmonplate: ['exec'] },
  /* where each recipe is made here. Cold work and assembly at the lower level, cooking on 6, pastry on 12, à la carte on 28. */
  kitchenOf: {
    roastchix: 'hot', cfarro: 'hot', roastveg: 'hot', chickpeas: 'hot', pshrimp: 'hot', gtofu: 'hot',
    herbdress: 'cold', tahinidress: 'cold', garnish: 'cold', caesardress: 'cold',
    bowl: 'cold', bowlconf: 'cold', bowlplant: 'cold', wrap: 'cold', salad: 'cold', granolacup: 'cold', caesar: 'cold', protbox: 'cold',
    croissant: 'pastry', granola: 'pastry', croutons: 'pastry', croiss: 'pastry', salmonplate: 'svc',
  },
  /* add-ons a guest chooses, with how often, as rung through over the last eight weeks: of every 100 */
  adds: {
    bowl: [{ r: 'roastchix', q: 0.09, rate: 35, n: 'Chicken' }, { r: 'pshrimp', q: 0.08, rate: 15, n: 'Shrimp' }, { r: 'gtofu', q: 0.09, rate: 10, n: 'Tofu' }],
    caesar: [{ r: 'roastchix', q: 0.09, rate: 40, n: 'Chicken' }, { r: 'pshrimp', q: 0.08, rate: 20, n: 'Shrimp' }, { r: 'gtofu', q: 0.09, rate: 8, n: 'Tofu' }],
  },
  roles: {
    theo: { role: 'Line cook · hot production', kitchen: 'hot' },
    june: { role: 'Pastry cook · pastry and finishing', kitchen: 'pastry' },
    ana: { role: 'Sous chef · both hubs', kitchen: 'hot' },
  },
  ird: false,
  PAR: {
    driver: { n: 'Desks booked for tomorrow', now: 3180, avg: 3020, unit: 'desks' },
    local: { micro: 5 },
    lines: [
      ['lobby', 'croiss', 7 * 60, [30, 34, 31, 36, 33, 35, 38, 37], 1], ['lobby', 'granolacup', 7 * 60, [14, 12, 15, 13, 16, 14, 15, 17], 0], ['lobby', 'wrap', 7 * 60, [12, 14, 11, 13, 12, 15, 14, 13], 0],
      ['micro', 'wrap', 7 * 60 + 30, [44, 46, 41, 48, 45, 47, 50, 52], 3], ['micro', 'salad', 7 * 60 + 30, [30, 28, 31, 27, 29, 26, 25, 24], 0],
      ['micro', 'granolacup', 7 * 60 + 30, [18, 20, 19, 21, 20, 22, 21, 23], 0], ['micro', 'protbox', 7 * 60 + 30, [20, 22, 24, 23, 26, 27, 29, 31], 2],
      ['bistro', 'caesar', 11 * 60 + 45, [36, 38, 35, 40, 37, 39, 41, 40], 1], ['bistro', 'protbox', 11 * 60 + 45, [14, 15, 13, 16, 15, 14, 16, 15], 0],
      ['market', 'caesar', 11 * 60 + 30, [52, 55, 50, 58, 54, 57, 60, 59], 2], ['market', 'bowl', 11 * 60 + 30, [70, 74, 68, 76, 72, 75, 78, 80], 1], ['market', 'salad', 11 * 60 + 30, [22, 20, 24, 21, 23, 22, 20, 19], 0],
    ],
  },
  /* the vertical flow. Lift A carries clean, finished food up; lift B carries returns, wares and waste down.
     Each phase of the day says how many carts may ride a run up. In the service peak only single-cart
     micro-runs go up; at night nothing does. Four in five portions should be at their floor before 11 AM. */
  FLOW: {
    lifts: { A: { n: 'Lift A', what: 'Clean, up: finished food and supplies' }, B: { n: 'Lift B', what: 'Returns, down: wares, waste and empties' } },
    cart: { portions: 48, kg: 40 },
    phases: [
      { id: 'build', n: 'Build the building', from: 5 * 60, to: 10 * 60, carts: 4, note: 'Full movement. Bulk runs to every floor.' },
      { id: 'top', n: 'Top up', from: 10 * 60, to: 11 * 60 + 30, carts: 2, note: 'Targeted runs. Lunch lands before the peak.' },
      { id: 'peak', n: 'Service peak', from: 11 * 60 + 30, to: 14 * 60, carts: 1, gap: 20, note: 'One-cart micro-runs only, for replenishment and returns.' },
      { id: 'reset', n: 'Reset', from: 14 * 60, to: 17 * 60, carts: 3, note: 'Balanced. Returns down, the afternoon up.' },
      { id: 'pm', n: 'Evening service', from: 17 * 60, to: 21 * 60, carts: 2, note: 'Targeted runs for dinner and events.' },
      { id: 'night', n: 'Night reset', from: 21 * 60, to: 24 * 60, carts: 0, note: 'Down only: returns and waste. Nothing goes up.' },
    ],
    buildBy: 11 * 60, buildShare: 80, stage: 15, mise: 60,
  },
  makeTabs: [['board', 'Board'], ['cap', 'Capacity'], ['flow', 'Flow'], ['pars', 'Pars']],
};
