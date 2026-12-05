/* ==========================================================================
   OUI CHEF, sample site one: a 400-room hotel. A main kitchen, a pastry kitchen and a commissary supply a
   restaurant, in-room dining, a conference lunch, a lobby market and two cafés. Everything is made up.
   ========================================================================== */
const SITES = {};
SITES.hotel = {
  id: 'hotel', label: 'Sample hotel',
  line: 'A 400-room hotel. Three kitchens supply six outlets, in-room dining among them.',
  VENUE: { tenant: 'tnt_sample', node: 'NODE-BOH-000', name: 'Sample Hotel', place: 'plc_hotel', rooms: 400 },
  /* places: three kitchens make, six outlets serve */
  KITCHENS: {
    main: { n: 'Main kitchen', place: 'plc_hotel.main' },
    pastry: { n: 'Pastry kitchen', place: 'plc_hotel.pastry' },
    comm: { n: 'Commissary', place: 'plc_hotel.comm' },
  },
  OUTLETS: {
    rest: { n: 'Restaurant', place: 'plc_hotel.rest', line: 'Sample House, on TABLESIDE' },
    ird: { n: 'In-room dining', place: 'plc_hotel.ird', line: 'From the main kitchen, to 400 rooms' },
    conf: { n: 'Conference lunch', place: 'plc_hotel.conf', line: 'Ballroom B, from banquet event orders' },
    market: { n: 'Lobby market', place: 'plc_hotel.market', line: 'Grab and go, from the commissary' },
    cafeN: { n: 'North café', place: 'plc_hotel.cafen', line: 'Grab and go, from the commissary' },
    cafeS: { n: 'South café', place: 'plc_hotel.cafes', line: 'Grab and go, from the commissary' },
  },
  HOURS: { main: [6 * 60, 20 * 60], pastry: [5 * 60, 17 * 60], comm: [5 * 60, 15 * 60] },
  /* resources: units at once, the window they run, and the share of rated time the house has validated (cycle times,
     batch limits, cooling curves), written as minutes kept of every 100. Cooks are counted from the roster. */
  RESOURCES: {
    combi: { n: 'Combi ovens', kitchen: 'main', units: 2, from: 6 * 60, to: 20 * 60, valid: 90, why: 'Loading, probing and cleaning between cycles', relief: 'Move a batch to a quieter hour, or roast it on the range.' },
    range: { n: 'Range and kettles', kitchen: 'main', units: 3, from: 6 * 60, to: 20 * 60, valid: 90, why: 'Bringing kettles to the boil' },
    blast: { n: 'Blast chiller', kitchen: 'main', units: 2, from: 6 * 60, to: 22 * 60, valid: 85, why: 'Cooling curve: 25 kg a shelf, 90 minutes to 5 °C', relief: 'Stagger a batch, or cool it in shallow pans in the walk-in with its curve logged.' },
    coldprep: { n: 'Cold prep tables', kitchen: 'main', units: 4, from: 6 * 60, to: 20 * 60, valid: 90, why: 'Sanitizing between allergens' },
    cooks: { n: 'Cooks, main kitchen', kitchen: 'main', units: 0, from: 6 * 60, to: 22 * 60, valid: 85, why: 'Breaks and handovers', roster: [[6 * 60, 14 * 60, 6], [14 * 60, 22 * 60, 4]] },
    mixer: { n: 'Spiral mixer', kitchen: 'pastry', units: 1, from: 5 * 60, to: 17 * 60, valid: 90, why: 'Bowl changes and cleaning' },
    deck: { n: 'Deck oven', kitchen: 'pastry', units: 2, from: 5 * 60, to: 17 * 60, valid: 85, why: 'Recovery between loads' },
    pack: { n: 'Packing tables', kitchen: 'comm', units: 2, from: 5 * 60, to: 15 * 60, valid: 90, why: 'Labeling and checks' },
  },
  /* time a resource is not there today: maintenance, cleaning, absence. Minutes from midnight; units taken. */
  DOWN: [
    { r: 'combi', from: 14 * 60, to: 15 * 60, units: 1, why: 'Descaling, oven 2' },
    { r: 'cooks', from: 6 * 60, to: 14 * 60, units: 1, why: 'One cook out today' },
    { r: 'blast', from: 16 * 60, to: 17 * 60, units: 1, why: 'Defrost cycle' },
  ],
  /* which outlets each served item reaches */
  SERVED_AT: { bowl: [], bowlconf: ['conf'], bowlplant: ['conf'], salmonplate: ['rest', 'ird'], benedict: ['ird'], ftoast: ['rest', 'ird'], croiss: ['ird', 'market', 'cafeN', 'cafeS'], wrap: ['market', 'cafeN', 'cafeS'], salad: ['market', 'cafeN', 'cafeS'], granolacup: ['ird', 'market', 'cafeN', 'cafeS'] },
  kitchenOf: {},
  roles: {},
  ird: true,
  /* pars for tomorrow's counters: the last eight same weekdays, oldest first, how often each sold out, and the driver */
  PAR: {
    driver: { n: 'Rooms occupied tomorrow', now: 340, avg: 345, unit: 'rooms' },
    local: {},
    lines: [
      ['market', 'wrap', 8 * 60, [15, 17, 16, 18, 15, 17, 16, 17], 1], ['market', 'salad', 8 * 60, [14, 15, 13, 14, 12, 13, 12, 11], 0],
      ['market', 'granolacup', 8 * 60, [10, 11, 10, 12, 11, 10, 12, 11], 0], ['market', 'croiss', 8 * 60, [18, 17, 19, 18, 20, 19, 18, 19], 1],
      ['cafeN', 'wrap', 8 * 60, [8, 9, 7, 8, 9, 8, 9, 8], 0], ['cafeN', 'salad', 8 * 60, [7, 8, 7, 6, 8, 7, 7, 8], 0],
      ['cafeN', 'granolacup', 8 * 60, [5, 6, 5, 6, 5, 6, 6, 5], 0], ['cafeN', 'croiss', 8 * 60, [7, 8, 7, 8, 8, 7, 8, 8], 0],
      ['cafeS', 'wrap', 8 * 60, [8, 7, 9, 8, 8, 9, 10, 11], 2], ['cafeS', 'salad', 8 * 60, [7, 6, 7, 6, 7, 6, 6, 7], 0],
      ['cafeS', 'granolacup', 8 * 60, [5, 5, 6, 5, 6, 5, 6, 6], 0], ['cafeS', 'croiss', 8 * 60, [6, 7, 7, 8, 7, 7, 8, 7], 0],
    ],
  },
  makeTabs: [['board', 'Board'], ['cap', 'Capacity'], ['net', 'Network'], ['ird', 'In-room'], ['pars', 'Pars']],
};
