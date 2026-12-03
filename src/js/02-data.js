/* ==========================================================================
   Venue, floor plan, staff, menu and the Lilli event vocabulary
   Demo venue: Studio 555 (node studio555) from the Lilli Places Register.
   ========================================================================== */

const VENUE = { tenant: 'lilli', node: 'studio555', name: 'Studio 555', place: 'studio555' };
const ROOM_LIST = [
  { id: 'canopy', place: 's555-canopy-walk', name: 'Canopy Walk', short: 'Canopy', line: 'Dining and live kitchen. Foraging brought home.', vb: [100, 112], bar: 'Live kitchen' },
  { id: 'conserv', place: 's555-conservatory', name: 'The Conservatory', short: 'Conservatory', line: 'Sky bar and garden. The pollination surface.', vb: [100, 106], bar: 'Sky bar' },
];
const ROOMS = {}; ROOM_LIST.forEach(r => ROOMS[r.id] = r);

/* id, seats, room, shape, cx, cy, r | w,h, zones, server pin, label */
const TABLE_LIST = [
  { id: '41', cap: 8, room: 'canopy', shape: 'rect', x: 24, y: 16, w: 52, h: 12, zones: ['kitchen'], server: '2468', label: 'Chef’s Table' },
  { id: '11', cap: 2, room: 'canopy', shape: 'round', x: 13, y: 44, r: 7, zones: ['window', 'quiet'], server: '5678' },
  { id: '12', cap: 2, room: 'canopy', shape: 'round', x: 13, y: 60, r: 7, zones: ['window'], server: '5678' },
  { id: '13', cap: 2, room: 'canopy', shape: 'round', x: 13, y: 76, r: 7, zones: ['window'], server: '5678' },
  { id: '14', cap: 2, room: 'canopy', shape: 'round', x: 13, y: 92, r: 7, zones: ['window', 'quiet'], server: '5678' },
  { id: '21', cap: 4, room: 'canopy', shape: 'round', x: 38, y: 48, r: 8.600, zones: ['kitchen'], server: '5678' },
  { id: '22', cap: 4, room: 'canopy', shape: 'round', x: 62, y: 48, r: 8.600, zones: ['kitchen'], server: '5678' },
  { id: '23', cap: 4, room: 'canopy', shape: 'round', x: 38, y: 74, r: 8.600, zones: [], server: '2468' },
  { id: '24', cap: 4, room: 'canopy', shape: 'round', x: 62, y: 74, r: 8.600, zones: [], server: '2468' },
  { id: '31', cap: 6, room: 'canopy', shape: 'rect', x: 81, y: 37, w: 13, h: 22, zones: ['booth', 'quiet'], server: '2468' },
  { id: '32', cap: 6, room: 'canopy', shape: 'rect', x: 81, y: 65, w: 13, h: 22, zones: ['booth', 'quiet'], server: '2468' },
  { id: '51', cap: 2, room: 'conserv', shape: 'round', x: 20, y: 34, r: 7, zones: ['garden'], server: '1357' },
  { id: '52', cap: 2, room: 'conserv', shape: 'round', x: 50, y: 34, r: 7, zones: ['garden'], server: '1357' },
  { id: '53', cap: 2, room: 'conserv', shape: 'round', x: 80, y: 34, r: 7, zones: ['garden', 'quiet'], server: '1357' },
  { id: '61', cap: 4, room: 'conserv', shape: 'round', x: 30, y: 59, r: 8.600, zones: ['garden'], server: '1357' },
  { id: '62', cap: 4, room: 'conserv', shape: 'round', x: 70, y: 59, r: 8.600, zones: ['garden'], server: '1357' },
  { id: '71', cap: 6, room: 'conserv', shape: 'rect', x: 30, y: 79, w: 40, h: 12, zones: ['garden'], server: '1357', label: 'Greenhouse' },
];
const TABLES = {}; TABLE_LIST.forEach(t => TABLES[t.id] = t);
const tablePlace = id => `${ROOMS[TABLES[id].room].place}-t${id}`;       // child place_ref, e.g. s555-canopy-walk-t22

const STAFF = {
  '1234': { name: 'Alex Rivera', role: 'Maître d’', home: 'book' },
  '5678': { name: 'Sam Patel', role: 'Server · Canopy Walk', home: 'floor' },
  '2468': { name: 'Jordan Lee', role: 'Server · Canopy Walk', home: 'floor' },
  '1357': { name: 'Riley Chen', role: 'Server · The Conservatory', home: 'floor' },
  '1111': { name: 'Noor Haddad', role: 'General Manager', home: 'book' },
};
(() => { const rng = mulberry32(55501); Object.values(STAFF).forEach(s => { s.quid = quidDemo(rng); s.pid = personIdFor(s.quid); }); })();
const PRINTERS = ['Host stand', 'Live kitchen pass', 'Sky bar', 'Expo'];

/* ---------- service rules ---------- */
const SERVICE = { open: 17 * 60, lastSeat: 21 * 60 + 45, close: 23 * 60, slot: 15 };
const turnFor = party => party <= 2 ? 90 : party <= 4 ? 105 : party <= 6 ? 120 : 150;      // minutes at the table
const OCCASIONS = ['Birthday', 'Anniversary', 'Celebration', 'Business', 'Date night'];
const SEATING = [['window', 'Window'], ['booth', 'Booth'], ['kitchen', 'Kitchen view'], ['garden', 'Garden'], ['quiet', 'Quiet']];
const SEATING_NAME = Object.fromEntries(SEATING);
const DIETS = ['Vegan', 'Vegetarian', 'Gluten-free', 'Pescatarian', 'Zero-proof'];
const TAGS = ['VIP', 'Regular', 'Press', 'Industry', 'First visit'];
const TAX = 0.08875;
const COURSES = ['Drinks', 'First', 'Main', 'Dessert'];
const COURSE_SHORT = ['DRK', '1ST', 'MAIN', 'DSRT'];
const ALLERGENS = ['Wheat', 'Milk', 'Eggs', 'Sesame', 'Soy', 'Shellfish', 'Fin Fish', 'Peanuts', 'Tree Nuts', 'Coconut'];
const ALLERGENS_BEV = ['Tree Nuts', 'Coconut', 'Soy', 'Milk'];
const REQ_FOOD = ['On the side', 'No salt', 'Extra crispy', 'No onion', 'Split plate', 'Rush'];
const REQ_BEV = ['Extra hot', 'Half caf', 'Decaf', 'To go', 'Lemon', 'Neat'];

/* ---------- modifiers: option = [name, price, allergens] ---------- */
const MILKS = [['Oat'], ['Almond', 0, ['Tree Nuts']], ['Coconut', 0, ['Coconut']], ['Soy', 0, ['Soy']], ['Dairy', 0, ['Milk']]];
const G = {
  ice: { n: 'Ice', t: 'one', o: [['Regular ice'], ['Light ice'], ['No ice']] },
  milk: { n: 'Milk', t: 'one', req: 1, o: MILKS },
  milkOpt: { n: 'Milk', t: 'one', o: MILKS },
  syrup: { n: 'Syrup', t: 'many', o: [['Vanilla', .75], ['Cardamom', .75], ['Mocha', .75], ['Hazelnut', .75, ['Tree Nuts']]] },
  tea: { n: 'Tea', t: 'one', req: 1, o: [['Garden Mint'], ['Green'], ['Earl Grey'], ['Chamomile'], ['Breakfast']] },
  water: { n: 'Water', t: 'one', req: 1, o: [['Still'], ['Sparkling']] },
  juice: { n: 'Juice', t: 'one', req: 1, o: [['Green'], ['Beet–Citrus'], ['Carrot–Ginger']] },
  kombucha: { n: 'Flavor', t: 'one', req: 1, o: [['Ginger–Turmeric'], ['Hibiscus'], ['Jun']] },
  pour: { n: 'Pour', t: 'one', req: 1, o: [['Glass'], ['Carafe', 26], ['Bottle', 48]] },
  spirit: { n: 'Spirit', t: 'one', req: 1, o: [['Gin'], ['Vodka']] },
  garnish: { n: 'Garnish', t: 'one', o: [['Twist'], ['Olive'], ['Dirty']] },
  sear: { n: 'Sear', t: 'one', req: 1, o: [['Light sear'], ['Classic'], ['Hard char']] },
  side: { n: 'Side', t: 'one', req: 1, o: [['Frites'], ['Sub greens'], ['Frites + greens', 6]] },
  sideG: { n: 'Side', t: 'one', req: 1, o: [['Market greens'], ['Sub frites'], ['Greens + frites', 6]] },
  sauce: { n: 'Sauce', t: 'one', req: 1, o: [['Romesco', 0, ['Tree Nuts']], ['Chimichurri'], ['Tahini–lemon', 0, ['Sesame']]] },
  prep: { n: 'Preparation', t: 'one', req: 1, o: [['Grilled'], ['Pan-roasted']] },
  protein: { n: 'Add', t: 'many', o: [['Crispy chickpeas', 4], ['Smoked tofu', 6, ['Soy']], ['Day-boat fish', 14, ['Fin Fish']]] },
  tartine: { n: 'Add', t: 'many', o: [['Avocado', 3], ['Soft egg', 3, ['Eggs']], ['Smoked trout', 7, ['Fin Fish']]] },
  bread: { n: 'Bread', t: 'one', req: 1, o: [['Sourdough', 0, ['Wheat']], ['Seeded rye', 0, ['Wheat', 'Sesame']], ['Gluten-free', 2]] },
  truffle: { n: 'Add', t: 'many', o: [['Shaved truffle', 9], ['Extra mushrooms', 5]] },
  cheese: { n: 'Cheese', t: 'one', req: 1, o: [['Cashew cheddar', 0, ['Tree Nuts']], ['Aged cheddar', 0, ['Milk']], ['No cheese']] },
  pairing: { n: 'Pairing', t: 'one', req: 1, o: [['No pairing'], ['Wines bL pairing', 55], ['Zero-Proof bL pairing', 35]] },
  sorbet: { n: 'Flavor', t: 'one', req: 1, o: [['Lemon verbena'], ['Raspberry'], ['Coconut–lime', 0, ['Coconut']]] },
};

/* ---------- menu (sample data in the Lilli voice; c = default course) ---------- */
const MENU = [
  { id: 'zero', n: 'Zero-Proof', bev: 1, c: 0, sections: [
    { n: 'Zero-Proof bL', items: [
      { id: 'gspritz', n: 'Garden Spritz', p: 12, g: ['ice'] },
      { id: 'verjus', n: 'Verjus Tonic', p: 11, g: ['ice'] },
      { id: 'kombucha', n: 'Fermented bL Kombucha', p: 8, g: ['kombucha'] },
      { id: 'juice', n: 'Cold-Pressed Juice', p: 9, g: ['juice'] },
      { id: 'nalager', n: 'Brewed bL Zero Lager', p: 8, al: ['Wheat'] },
    ] },
    { n: 'Water', items: [{ id: 'water', n: 'House Water', p: 4, g: ['water'] }] },
  ] },
  { id: 'coffee', n: 'Coffee & Tea', bev: 1, c: 0, sections: [
    { n: 'Coffee', items: [
      { id: 'drip', n: 'Drip Coffee', p: 4.500, g: ['milkOpt'] },
      { id: 'latte', n: 'Latte', p: 6, g: ['milk', 'syrup'] },
      { id: 'capp', n: 'Cappuccino', p: 6, g: ['milk', 'syrup'] },
      { id: 'espr', n: 'Espresso', p: 4 },
      { id: 'icedc', n: 'Iced Coffee', p: 5.500, g: ['milkOpt', 'syrup', 'ice'] },
    ] },
    { n: 'Tea', items: [
      { id: 'htea', n: 'Hot Tea', p: 5, g: ['tea'] },
      { id: 'itea', n: 'Iced Tea', p: 5, g: ['ice'] },
    ] },
  ] },
  { id: 'wine', n: 'Wine & Spirits', bev: 1, c: 0, sections: [
    { n: 'Wines bL', items: [
      { id: 'petnat', n: 'Pét-Nat', p: 15, g: ['pour'] },
      { id: 'skin', n: 'Skin-Contact White', p: 16, g: ['pour'] },
      { id: 'red', n: 'Chilled Red', p: 16, g: ['pour'] },
      { id: 'rose', n: 'Rosé', p: 14, g: ['pour'] },
    ] },
    { n: 'Spirits bL', items: [
      { id: 'oldf', n: 'Nectar Old Fashioned', p: 17 },
      { id: 'martini', n: 'Conservatory Martini', p: 18, g: ['spirit', 'garnish'] },
      { id: 'negroni', n: 'Canopy Negroni', p: 17 },
    ] },
    { n: 'Brewed bL', items: [{ id: 'lager', n: 'House Lager', p: 9, al: ['Wheat'] }] },
  ] },
  { id: 'forage', n: 'Forage', c: 1, sections: [{ n: 'To begin', items: [
    { id: 'bread', n: 'Bread & Better BTTR', p: 8, g: ['bread'] },
    { id: 'oysters', n: 'Chilled Oysters (6)', p: 24, al: ['Shellfish'] },
    { id: 'scallops', n: 'Oyster Mushroom “Scallops”', p: 16, al: ['Soy'] },
    { id: 'caesar', n: 'Kelp Caesar', p: 15, g: ['protein'], al: ['Wheat'] },
    { id: 'tartine', n: 'Heirloom Tomato Tartine', p: 14, g: ['tartine'], al: ['Wheat'] },
    { id: 'crudo', n: 'Seaweed & Citrus Crudo', p: 18, al: ['Fin Fish', 'Sesame'] },
    { id: 'soup', n: 'Soup of the Day', p: 11 },
  ] }] },
  { id: 'hearth', n: 'Hearth', c: 2, sections: [{ n: 'From the live kitchen', items: [
    { id: 'lions', n: 'Lion’s Mane Steak Frites', p: 32, g: ['sear', 'side'] },
    { id: 'cauli', n: 'Hearth-Roasted Cauliflower', p: 27, g: ['sauce'] },
    { id: 'risotto', n: 'Wild Mushroom Risotto', p: 26, g: ['truffle'] },
    { id: 'fish', n: 'Day-Boat Fish', p: 34, g: ['prep', 'sideG'], al: ['Fin Fish'] },
    { id: 'moules', n: 'Moules Frites', p: 28, al: ['Shellfish'] },
    { id: 'burger', n: 'Garden Burger', p: 22, g: ['cheese', 'side'], al: ['Wheat', 'Sesame'] },
    { id: 'tasting', n: 'Chef’s Table Tasting', p: 95, g: ['pairing'] },
  ] }] },
  { id: 'garden', n: 'Garden', c: 2, sections: [{ n: 'Sides', items: [
    { id: 'frites', n: 'Frites', p: 6 },
    { id: 'greens', n: 'Market Greens', p: 6 },
    { id: 'broc', n: 'Charred Broccolini', p: 8 },
    { id: 'roots', n: 'Roasted Roots', p: 8 },
  ] }] },
  { id: 'sweet', n: 'Sweet', c: 3, sections: [{ n: 'To finish', items: [
    { id: 'cake', n: 'Olive Oil Cake', p: 11, al: ['Wheat', 'Eggs'] },
    { id: 'pot', n: 'Chocolate Pot de Crème', p: 12, al: ['Coconut'] },
    { id: 'sorbet', n: 'Seasonal Sorbet', p: 9, g: ['sorbet'] },
    { id: 'cheese', n: 'Cheese Plate', p: 18, al: ['Milk', 'Tree Nuts', 'Wheat'] },
  ] }] },
  { id: 'social', n: 'Social Hour', c: 1, sections: [
    { n: 'Pours', items: [
      { id: 'sspritz', n: 'Garden Spritz', p: 9, bev: 1, c: 0, g: ['ice'] },
      { id: 'spetnat', n: 'Pét-Nat', p: 11, bev: 1, c: 0 },
    ] },
    { n: 'Bites', items: [
      { id: 'saioli', n: 'Frites & Aïoli', p: 8, al: ['Eggs'] },
      { id: 'olives', n: 'Marinated Olives', p: 7 },
      { id: 'toast', n: 'Mushroom Toast', p: 10, al: ['Wheat'] },
    ] },
  ] },
];
const ITEMS = {};
MENU.forEach(c => c.sections.forEach(s => s.items.forEach(i => {
  i.cat = c.id; i.bev = i.bev ?? c.bev ?? 0; i.c = i.c ?? c.c; i.g = i.g || []; i.al = i.al || []; ITEMS[i.id] = i;
})));
const optOf = (iid, groupName, optName) => {
  for (const k of ITEMS[iid].g) if (G[k].n === groupName) { const o = G[k].o.find(x => x[0] === optName); if (o) return o; }
  return null;
};

/* ---------- Lilli event vocabulary ----------
   core: types that already exist in "Lilli — Event Type Vocabulary".
   proposed: the hospitality types this app needs that the vocabulary does not have yet. They follow the same
   shape (who emits, what it carries) and are flagged everywhere they appear so they can be reviewed.            */
const EV = {
  'invitation.issued': { group: 'identity', core: 1, carries: 'person_id (inviter) + place_id' },
  'invitation.accepted': { group: 'identity', core: 1, carries: 'person_id (new)' },
  'quid.issued': { group: 'identity', core: 1, carries: 'person_id', by: 'id layer' },
  'person.identified': { group: 'identity', core: 1, carries: 'person_id' },
  'person.merged': { group: 'identity', core: 1, carries: 'person_id', by: 'id layer' },
  'door.entered': { group: 'seam', core: 1, carries: 'person_id + place_id' },
  'door.refused': { group: 'seam', core: 1, carries: 'place_id' },
  'session.started': { group: 'seam', core: 1, carries: 'person_id + place_id' },
  'session.ended': { group: 'seam', core: 1, carries: 'person_id' },
  'preference.captured': { group: 'preference', core: 1, carries: 'person_id + payload' },
  'place.registered': { group: 'place', core: 1, carries: 'place_id', by: 'place service' },
  'place.visited': { group: 'place', core: 1, carries: 'person_id + place_id' },
  'payment.recorded': { group: 'commerce', core: 1, carries: 'person_id', by: 'lilli-os' },
  'event.reversed': { group: 'correction', core: 1, carries: 'event_id (in payload)' },
  'reservation.booked': { group: 'hospitality', carries: 'person_id + place_id + thing_id' },
  'reservation.confirmed': { group: 'hospitality', carries: 'thing_id' },
  'reservation.cancelled': { group: 'hospitality', carries: 'thing_id' },
  'reservation.no_show': { group: 'hospitality', carries: 'thing_id' },
  'waitlist.joined': { group: 'hospitality', carries: 'person_id + place_id + thing_id' },
  'waitlist.notified': { group: 'hospitality', carries: 'thing_id' },
  'waitlist.left': { group: 'hospitality', carries: 'thing_id' },
  'order.sent': { group: 'hospitality', carries: 'place_id + thing_id' },
  'check.closed': { group: 'hospitality', carries: 'place_id + thing_id' },
};
const EV_GROUPS = ['identity', 'seam', 'preference', 'place', 'commerce', 'hospitality', 'correction'];

/* ---------- simulated id layer ----------
   People who hold a QUID elsewhere in Lilli but have never been to this venue. Presenting the QUID resolves them
   and brings along only the preferences they share. In production this is a call to the id layer, not local data. */
const DIRECTORY = {};
(() => {
  const rng = mulberry32(55577);
  [
    { name: 'Ines Carvalho', allergies: ['Shellfish'], diet: ['Zero-proof'], seating: ['window', 'quiet'], known: ['LAD Studio'] },
    { name: 'Bastien Moreau', allergies: [], diet: ['Vegan'], seating: ['kitchen'], known: ['Cedar Hive', 'NECTAiR'] },
    { name: 'Adaeze Nwosu', allergies: ['Peanuts', 'Tree Nuts'], diet: [], seating: ['booth'], known: ['LAD Studio', 'Cedar Hive'] },
  ].forEach(p => { p.quid = quidDemo(rng); p.pid = personIdFor(p.quid); DIRECTORY[p.quid] = p; });
})();
