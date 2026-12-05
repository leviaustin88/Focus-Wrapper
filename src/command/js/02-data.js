/* ==========================================================================
   F&BI COMMAND: the building's command center. The layer above the dining room (TABLESIDE) and the kitchen
   (OUI CHEF): sales against budget and last year, where the day will close, labor against demand, and what each
   menu item is doing. It reads the same sample tower as OUI CHEF's tower site.
   Everything here is sample data. No name, id or place below is in any Lilli register. People carry only the
   safe fields: first name and last initial, role, proficiency and availability. Pay is shown by role, to everyone.
   ========================================================================== */

const APP = 'F&BI COMMAND';
const VENUE = { tenant: 'tnt_sample', node: 'NODE-CMD-001', name: 'Sample Tower', place: 'plc_tower' };

/* ---------- seats ---------- */
const LEVELS = { director: 'Director of food and beverage', manager: 'Outlet manager', analyst: 'Finance analyst' };
const STAFF = {
  priya: { name: 'Priya S.', role: 'Director of food and beverage · the building', level: 'director', home: 'today', outlets: ['lobby', 'market', 'bistro', 'micro', 'exec', 'conf'],
    skills: [['Retail operations', 'Expert'], ['Labor planning', 'Advanced'], ['Food safety supervisor', 'Certified']], avail: 'Full time' },
  owen: { name: 'Owen T.', role: 'Retail manager · market hall, lobby café, micro markets', level: 'manager', home: 'today', outlets: ['market', 'lobby', 'micro'],
    skills: [['Retail operations', 'Advanced'], ['Scheduling', 'Advanced'], ['Food safety supervisor', 'Certified']], avail: 'Full time' },
  grace: { name: 'Grace L.', role: 'Dining and catering manager · bistro, floors 24 to 28', level: 'manager', home: 'labor', outlets: ['bistro', 'exec', 'conf'],
    skills: [['Banquet operations', 'Expert'], ['Scheduling', 'Advanced'], ['Food safety supervisor', 'Certified']], avail: 'Full time' },
  sam: { name: 'Sam W.', role: 'Finance analyst · food and beverage', level: 'analyst', home: 'menu', outlets: ['lobby', 'market', 'bistro', 'micro', 'exec', 'conf'],
    skills: [['Forecasting', 'Advanced'], ['Menu engineering', 'Advanced']], avail: 'Weekdays' },
};
(() => { const rng = mulberry32(31337); Object.values(STAFF).forEach(s => { s.quid = quidDemo(rng); s.pid = actorIdFor(s.quid); }); })();

/* who may do what. Every act is signed by the person who did it. A manager acts for their own outlets. */
const MAY = {
  alert: ['director', 'manager'],            // take an item on Today, and close it
  labor: ['director', 'manager'],            // move a team member between outlets for part of a shift, record a break
  menu: ['director', 'manager'],             // send an item to the culinary team with its label
};
const MAY_WORDS = { alert: 'take and close items on Today', labor: 'move team members between outlets and record breaks', menu: 'send an item to the culinary team' };

/* ---------- the service day: TABLESIDE's universal periods. Brunch is a weekend period, so a weekday runs breakfast to 11. ---------- */
const DAYPARTS = [['breakfast', 'Breakfast', 5, 11], ['lunch', 'Lunch', 11, 15], ['afternoon', 'Afternoon', 15, 17], ['dinner', 'Dinner', 17, 23], ['late', 'Late night', 23, 29]];

/* ---------- the outlets: the tower's six, as OUI CHEF knows them ----------
   open: hours of the service day (6.5 is 6:30 AM, 29 is 5:00 AM). base: a usual weekday's sales. check: the usual
   average check. yoy: growth on the same weekday last year, of every 100. bud: today's budget against a usual day.
   today: how today runs against a usual day (the sample's, not the app's: the app reads only the sales).
   tplh: transactions one labor hour serves. min: the fewest people on while open. target: labor, of every 100 of sales.
   prof: the share of the day's sales in each hour, before the variation of each week.                          */
const OUTLETS = {
  lobby: { n: 'Lobby café', floor: 0, line: 'Coffee, pastry and grab and go', open: [6.5, 17], base: 4500, check: 7.8, yoy: 9, bud: 1.02, today: 1.06, tplh: 21, min: 2, target: 28,
    prof: { 6: 2, 7: 14, 8: 18, 9: 12, 10: 7, 11: 8, 12: 10, 13: 8, 14: 8, 15: 7, 16: 6 } },
  market: { n: 'Market hall', floor: 6, line: 'Five concepts: greens and grains, rice bowls, sandwiches, juice, sweets', open: [7, 17], base: 9000, check: 13.5, yoy: 12, bud: 1.0, today: 1.09, tplh: 20, min: 2, target: 17,
    minBy: [[7, 10.5, 2], [10.5, 14.5, 5], [14.5, 17, 3]],
    prof: { 7: 3, 8: 5, 9: 4, 10: 4, 11: 16, 12: 27, 13: 20, 14: 9, 15: 7, 16: 5 } },
  bistro: { n: 'Bistro', floor: 2, line: 'Salads and boxes at lunch, served', open: [11, 15], base: 4800, check: 16.8, yoy: -4, bud: 1.04, today: 0.9, tplh: 9, min: 3, target: 30,
    prof: { 11: 20, 12: 38, 13: 30, 14: 12 } },
  micro: { n: 'Micro markets', floor: 22, line: 'Self-service fridges on eight floors, open all night', open: [5, 29], base: 2400, check: 7.4, yoy: 18, bud: 0.95, today: 1.12, tplh: 60, min: 0, target: 14,
    minBy: [[5, 13.5, 1], [13.5, 20.5, 1]],
    prof: { 5: 0.4, 6: 2, 7: 5, 8: 7, 9: 6, 10: 6, 11: 8, 12: 9, 13: 8, 14: 8, 15: 9, 16: 8, 17: 7, 18: 5, 19: 4, 20: 3, 21: 2, 22: 1.2, 23: 0.6, 24: 0.4, 25: 0.3, 26: 0.3, 27: 0.3, 28: 0.4 } },
  exec: { n: 'Executive dining', floor: 28, line: 'À la carte at lunch, by booking', open: [11.5, 14.5], base: 4200, check: 52, yoy: 5, bud: 1.0, today: 0.95, tplh: 4, min: 4, target: 25,
    prof: { 11: 15, 12: 45, 13: 32, 14: 8 } },
  conf: { n: 'Conference center', floor: 24, line: 'Floors 24 and 25, from banquet event orders', open: [6.5, 20.5], base: 12000, yoy: 6, bud: 1.0, target: 12, events: true },
};
const OUTLET_IDS = Object.keys(OUTLETS);

/* the conference center's day: each event's revenue is committed on its banquet event order */
const EVENTS = [
  { id: 'BEO-2210', n: 'Breakfast meeting', at: 8, end: 9, guests: 40, pp: 28, floor: 24 },
  { id: 'BEO-2214', n: 'Leadership lunch', at: 12, end: 13.5, guests: 120, pp: 46, floor: 25 },
  { id: 'BEO-2217', n: 'Afternoon break', at: 15, end: 15.5, guests: 60, pp: 18, floor: 24 },
  { id: 'BEO-2219', n: 'Evening reception', at: 17.5, end: 19.5, guests: 80, pp: 64, floor: 25 },
];
const GUESTS_PER_ATTENDANT = 25;

/* ---------- pay, by role, open to every seat ---------- */
const ROLES = {
  barista: ['Barista', 24], cashier: ['Cashier', 21], cook: ['Line cook', 26], prep: ['Prep cook', 23], attendant: ['Market attendant', 20],
  server: ['Server', 25], catering: ['Catering attendant', 22], lead: ['Shift lead', 30],
};

/* ---------- the team on today's schedule ----------
   [name, role, outlet, start, end, trained at, proficiency, hours worked this week before today, hours scheduled after
   today, days until the food handler card is due, availability]. Proficiency: Certified, Proficient or Training.      */
const TEAM_ROWS = [
  ['Maya K.', 'barista', 'lobby', 6, 12.5, ['lobby'], 'Certified', 18, 6, 210, 'Early shifts'],
  ['Luis F.', 'barista', 'lobby', 6, 12, ['lobby', 'market'], 'Proficient', 16.5, 5.5, 95, 'Full time'],
  ['Rosa P.', 'cashier', 'lobby', 7, 13, ['lobby', 'market'], 'Certified', 16.5, 5.5, 160, 'Open to extra shifts'],
  ['Dev A.', 'barista', 'lobby', 9, 17.5, ['lobby'], 'Certified', 24, 8, 12, 'Weekdays'],
  ['Kim H.', 'cashier', 'lobby', 10, 17.5, ['lobby', 'market', 'micro'], 'Certified', 21, 7, 300, 'Afternoons'],
  ['Ade O.', 'barista', 'lobby', 13, 17.5, ['lobby'], 'Training', 13.5, 4.5, 340, 'Part time'],
  ['Jules B.', 'lead', 'lobby', 6, 14.5, ['lobby', 'market'], 'Certified', 30, 8, 75, 'Full time'],

  ['Nia W.', 'cook', 'market', 7, 15.5, ['market'], 'Certified', 24, 8, 120, 'Full time'],
  ['Omar S.', 'attendant', 'market', 7, 15.5, ['market', 'micro'], 'Proficient', 24, 8, 9, 'Weekdays'],
  ['Bea L.', 'cashier', 'market', 10, 14, ['market'], 'Proficient', 12, 4, 230, 'Lunch only'],
  ['Cal R.', 'cook', 'market', 10, 14, ['market', 'bistro'], 'Proficient', 12, 4, 180, 'Lunch only'],
  ['Ines V.', 'cashier', 'market', 10.5, 17.5, ['market', 'lobby'], 'Certified', 19.5, 6.5, 260, 'Full time'],
  ['Tom E.', 'attendant', 'market', 10, 14, ['market'], 'Training', 12, 4, 330, 'Part time'],
  ['Zoe C.', 'lead', 'market', 7, 15.5, ['market', 'lobby'], 'Certified', 28, 8, 140, 'Full time'],
  ['Raj M.', 'cook', 'market', 11, 17.5, ['market'], 'Proficient', 18, 6, 200, 'Afternoons'],
  ['Lea D.', 'cashier', 'market', 11, 14.5, ['market'], 'Proficient', 10.5, 3.5, 290, 'Lunch only'],
  ['Ben J.', 'prep', 'market', 6, 14.5, ['market', 'bistro'], 'Certified', 26, 8, 45, 'Early shifts'],

  ['Sara N.', 'server', 'bistro', 10.5, 15.5, ['bistro', 'market'], 'Certified', 15, 5, 150, 'Open to extra shifts'],
  ['Eli G.', 'server', 'bistro', 10.5, 15.5, ['bistro'], 'Proficient', 15, 5, 220, 'Weekdays'],
  ['Ivy T.', 'server', 'bistro', 11, 15, ['bistro', 'exec'], 'Proficient', 12, 4, 11, 'Lunch only'],
  ['Noor H.', 'cashier', 'bistro', 10.5, 15.5, ['bistro', 'market'], 'Certified', 15, 5, 190, 'Weekdays'],
  ['Pete L.', 'cook', 'bistro', 9, 15.5, ['bistro'], 'Certified', 18, 6, 170, 'Full time'],
  ['Wen Z.', 'cook', 'bistro', 9, 15.5, ['bistro', 'market'], 'Proficient', 18, 6, 250, 'Full time'],
  ['Gabe M.', 'prep', 'bistro', 8, 14, ['bistro'], 'Proficient', 16.5, 5.5, 310, 'Early shifts'],
  ['Lia S.', 'server', 'bistro', 11, 14.5, ['bistro'], 'Training', 10.5, 3.5, 350, 'Lunch only'],
  ['Abel K.', 'lead', 'bistro', 9.5, 16, ['bistro', 'exec'], 'Certified', 18, 6, 130, 'Full time'],
  ['Remy F.', 'prep', 'bistro', 10, 15.5, ['bistro'], 'Proficient', 16.5, 5.5, 280, 'Weekdays'],
  ['Tess O.', 'server', 'bistro', 11.5, 14.5, ['bistro'], 'Proficient', 9, 3, 240, 'Lunch only'],
  ['Hugo B.', 'cook', 'bistro', 10, 15, ['bistro'], 'Proficient', 15, 5, 205, 'Weekdays'],

  ['Kofi A.', 'attendant', 'micro', 5, 13.5, ['micro', 'market'], 'Certified', 24, 8, 115, 'Early shifts'],
  ['Mina J.', 'attendant', 'micro', 12, 20.5, ['micro'], 'Proficient', 24, 8, 270, 'Evenings'],

  ['Clara V.', 'server', 'exec', 10.5, 15.5, ['exec'], 'Certified', 15, 5, 185, 'Weekdays'],
  ['Jon P.', 'server', 'exec', 10.5, 15.5, ['exec', 'bistro'], 'Certified', 15, 5, 225, 'Weekdays'],
  ['Mei L.', 'server', 'exec', 11, 15, ['exec'], 'Proficient', 12, 4, 300, 'Lunch only'],
  ['Ravi D.', 'cook', 'exec', 9.5, 15.5, ['exec'], 'Certified', 16.5, 5.5, 155, 'Full time'],
  ['Lou T.', 'cook', 'exec', 9.5, 15.5, ['exec', 'bistro'], 'Proficient', 16.5, 5.5, 245, 'Full time'],
  ['Fern A.', 'lead', 'exec', 10.5, 15, ['exec', 'conf'], 'Certified', 13.5, 4.5, 135, 'Weekdays'],
  ['Iris N.', 'server', 'exec', 11, 14.5, ['exec'], 'Proficient', 10.5, 3.5, 320, 'Lunch only'],
  ['Sol R.', 'prep', 'exec', 9, 14, ['exec'], 'Proficient', 15, 5, 13, 'Early shifts'],
  ['Wes H.', 'server', 'exec', 11.5, 14.5, ['exec'], 'Training', 9, 3, 360, 'Part time'],

  ['Dana K.', 'catering', 'conf', 6.5, 15, ['conf'], 'Certified', 24, 8, 165, 'Full time'],
  ['Marco T.', 'catering', 'conf', 6.5, 15, ['conf', 'exec'], 'Proficient', 24, 8, 215, 'Full time'],
  ['Lin Y.', 'catering', 'conf', 11.5, 20, ['conf'], 'Proficient', 24, 8, 275, 'Full time'],
  ['Ola B.', 'catering', 'conf', 10.5, 19, ['conf'], 'Certified', 27.5, 8, 125, 'Open to extra shifts'],
  ['Pia S.', 'catering', 'conf', 11, 15, ['conf'], 'Training', 12, 4, 345, 'Part time'],
  ['Jo M.', 'catering', 'conf', 14, 20.5, ['conf'], 'Proficient', 18, 6, 235, 'Evenings'],
  ['Vic R.', 'lead', 'conf', 7, 15.5, ['conf', 'exec'], 'Certified', 26, 8, 145, 'Full time'],
  ['Ken W.', 'catering', 'conf', 16, 20.5, ['conf'], 'Proficient', 13.5, 4.5, 265, 'Evenings'],
  ['Ama F.', 'catering', 'conf', 16, 20.5, ['conf'], 'Proficient', 13.5, 4.5, 255, 'Evenings'],
];
const TEAM = TEAM_ROWS.map(([name, role, outlet, start, end, quals, prof, wk, rest, cert, avail], i) => ({ id: 'tm' + (i + 1), name, role, outlet, start, end, quals, prof, wk, rest, cert, avail }));
(() => { const rng = mulberry32(42420); TEAM.forEach(m => { m.pid = actorIdFor(quidDemo(rng)); }); })();
const TM = Object.fromEntries(TEAM.map(m => [m.id, m]));
/* a meal break before the end of the fifth hour on any shift of six hours or more */
const BREAK_BY = 5, BREAK_SHIFT = 6;
/* shifts nobody holds yet */
const OPEN_SHIFTS = [
  { id: 'OS-1', outlet: 'market', role: 'cashier', start: 15.5, end: 17.5, day: 0 },
  { id: 'OS-2', outlet: 'conf', role: 'catering', start: 16, end: 20.5, day: 1 },
  { id: 'OS-3', outlet: 'lobby', role: 'barista', start: 6, end: 14.5, day: 1 },
  { id: 'OS-4', outlet: 'exec', role: 'server', start: 11, end: 15, day: 2 },
];
/* overtime last week, by outlet, for the comparison */
const OT_LAST_WEEK = { lobby: 6, market: 7.5, bistro: 3, micro: 4, exec: 2, conf: 10 };

/* ---------- what each outlet sells ----------
   [id, name, price, food cost, units a week eight weeks ago, how that changed each week after, of every 1000 units,
   how the last three weeks ran ('', 'fall' or 'rise'), and 'gng' for grab and go, which is made ahead to a par: the
   usual day and five more of every 100]. ITEM_TODAY: how today's sales of an item run against its usual day, in the
   sample only.                                                                                                    */
const ITEM_ROWS = {
  lobby: [['latte', 'Latte', 5.75, 1.1, 1140, 12], ['drip', 'Drip coffee', 3.25, 0.45, 1380, 5], ['coldbrew', 'Cold brew', 5.25, 0.8, 490, 20], ['croissant', 'Croissant', 4.5, 1.35, 540, 3],
    ['granola', 'Granola cup', 6.95, 2.1, 180, 8, '', 'gng'], ['wrapl', 'Chicken caesar wrap', 11.5, 4.1, 140, 2, '', 'gng'], ['matcha', 'Matcha latte', 6.25, 1.55, 100, 55, 'rise'], ['banana', 'Banana bread', 4.25, 1.2, 160, -15]],
  market: [['bowl', 'Grain bowl', 14.5, 4.6, 910, 15], ['caesar', 'Caesar salad', 12.95, 3.9, 800, 4, 'fall'], ['ricebowl', 'Shrimp rice bowl', 15.95, 5.7, 210, 65, 'rise'], ['fruitboat', 'Fruit boat', 8.95, 2.8, 220, 10],
    ['spritz', 'Sparkling spritz', 7.5, 1.6, 290, 12], ['protbox', 'Protein box', 11.95, 4.4, 360, -4], ['wrapm', 'Chicken wrap', 11.5, 4.1, 430, 5], ['cooler', 'Herb cooler', 7.25, 1.5, 180, 6]],
  bistro: [['caesarb', 'Caesar salad', 14.5, 3.9, 390, 2], ['protboxb', 'Protein box', 12.95, 4.4, 270, 0], ['salmon', 'Seared salmon salad', 18.5, 5.4, 130, 8], ['soup', 'Soup and half sandwich', 13.5, 3.8, 290, 3],
    ['club', 'Turkey club', 14, 4.8, 450, 2, 'fall'], ['veggie', 'Veggie wrap', 12.5, 5.6, 100, -10]],
  micro: [['wrapx', 'Chicken caesar wrap', 10.95, 4.1, 310, 12, '', 'gng'], ['protboxx', 'Protein box', 11.5, 4.4, 250, 10, '', 'gng'], ['granolax', 'Granola cup', 6.5, 2.1, 230, 8, '', 'gng'], ['salad', 'Garden salad', 9.95, 3.1, 160, 5, '', 'gng'],
    ['water', 'Sparkling water', 2.75, 0.7, 540, 10], ['chia', 'Chia pudding', 6.25, 1.9, 70, 50, 'rise', 'gng']],
  exec: [['salmonp', 'Salmon plate', 38, 11.2, 220, 4], ['steak', 'Steak frites', 42, 15.8, 180, 0], ['soupe', 'Seasonal soup', 12, 2.6, 150, 6], ['chefsalad', 'Chef’s salad', 22, 6.1, 100, -5]],
};
const ITEM_TODAY = { wrapx: 1.8, ricebowl: 1.3, matcha: 1.2, club: 0.8, caesar: 0.9, chia: 1.15 };
const ITEMS = Object.fromEntries(Object.entries(ITEM_ROWS).flatMap(([o, rows]) => rows.map(([id, n, price, cost, u0, c, run, gng]) => [id, { id, n, outlet: o, price, cost, u0, c, run: run || '', par: gng === 'gng' }])));

/* the market hall's stations, as OUI CHEF's hall knows them, and the items each one sells */
const STATIONS = { greens: ['Greens and grains', ['bowl', 'caesar']], rice: ['Rice bowls', ['ricebowl']], deli: ['Sandwich counter', ['wrapm', 'protbox']], juice: ['Juice and infusions', ['spritz', 'cooler']], sweets: ['Sweets', ['fruitboat']] };

/* ---------- the ledger ---------- */
Object.assign(EV, {
  'sales.closed': { group: 'retail', carries: 'place + payload', by: 'point of sale' },
  'event.served': { group: 'retail', carries: 'place + thing + payload', by: 'banquet system' },
  'shift.reassigned': { group: 'labor', carries: 'actor + place + thing + payload' },
  'break.recorded': { group: 'labor', carries: 'actor + place + thing' },
  'break.missed': { group: 'labor', carries: 'actor + place + thing + payload' },
  'shift.offered': { group: 'labor', carries: 'actor + place + thing + payload' },
  'item.flagged': { group: 'menu', carries: 'actor + place + thing + payload' },
  'alert.assigned': { group: 'attention', carries: 'actor + payload' },
  'alert.resolved': { group: 'attention', carries: 'actor + payload' },
});
const EV_GROUPS = ['identity', 'door', 'place', 'retail', 'labor', 'menu', 'attention', 'correction'];

const PREF_DEFAULT = { home: 'today', density: 'comfortable' };
