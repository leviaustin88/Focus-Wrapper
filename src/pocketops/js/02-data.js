/* ==========================================================================
   POCKET OPS: the operating environment inside Pocket Rocket. It turns an approved intention into a physical
   experience: it publishes what guests and teams read (menus, screens, cards, labels), provisions what an
   experience needs (objects, print, recipes, training), and checks each outlet before it opens.
   One parent record, the Experience Master, stands behind every dish, drink, program, campaign and event. A
   revision to it is compared field by field with what is approved, and only what the change touches is
   remade, approved, reprinted, retrained and redeployed.
   It reads the same sample tower as OUI CHEF and F&BI COMMAND. Everything here is sample data: no name, id or
   place below is in any Lilli register. People carry only the safe fields.
   ========================================================================== */

const APP = 'POCKET OPS';
const VENUE = { tenant: 'tnt_sample', node: 'NODE-OPS-001', name: 'Sample Tower', place: 'plc_tower' };

/* ---------- who may approve what. An approval is signed with the authority it was given under ---------- */
const AUTH = {
  foh: 'Front of house', editorial: 'Editorial', catering: 'Catering', culinary: 'Culinary', safety: 'Food safety',
  brand: 'Brand and creative', commercial: 'Commercial', operations: 'Operations',
};
const LEVELS = { foh: 'Front-of-house manager', chef: 'Executive chef', safety: 'Food safety lead', creative: 'Creative lead', director: 'Director of food and beverage', team: 'Team member' };
const ALL_OUTLETS = ['lobby', 'market', 'bistro', 'micro', 'conf', 'exec'];
const STAFF = {
  nadia: { name: 'Nadia R.', role: 'Front-of-house manager · publishing owner, every outlet', level: 'foh', home: 'proof', auth: ['foh', 'editorial', 'catering'], outlets: ALL_OUTLETS,
    skills: [['Service standards', 'Expert'], ['Visual merchandising', 'Advanced'], ['Food safety supervisor', 'Certified']], avail: 'Full time' },
  theo: { name: 'Theo M.', role: 'Executive chef · the tower', level: 'chef', home: 'kits', auth: ['culinary'], outlets: ALL_OUTLETS,
    skills: [['Menu development', 'Expert'], ['Beverage technique', 'Advanced'], ['Food safety supervisor', 'Certified']], avail: 'Full time' },
  hana: { name: 'Hana P.', role: 'Food safety lead · allergen reviewer', level: 'safety', home: 'proof', auth: ['safety'], outlets: ALL_OUTLETS,
    skills: [['Allergen management', 'Certified'], ['Hazard analysis', 'Advanced'], ['Food safety supervisor', 'Certified']], avail: 'Weekdays' },
  ari: { name: 'Ari D.', role: 'Creative lead · brand and programs', level: 'creative', home: 'kits', auth: ['brand', 'editorial'], outlets: ALL_OUTLETS,
    skills: [['Brand systems', 'Expert'], ['Spatial design', 'Advanced'], ['Photography direction', 'Advanced']], avail: 'Weekdays' },
  priya: { name: 'Priya S.', role: 'Director of food and beverage · the building', level: 'director', home: 'ready', auth: ['commercial', 'operations'], outlets: ALL_OUTLETS,
    skills: [['Retail operations', 'Expert'], ['Pricing', 'Advanced'], ['Food safety supervisor', 'Certified']], avail: 'Full time' },
  kai: { name: 'Kai B.', role: 'Juice bar attendant · market hall', level: 'team', home: 'learn', auth: [], outlets: ['market'], tm: 'kai',
    skills: [['Zero-proof drinks', 'Proficient'], ['Register', 'Proficient']], avail: 'Weekdays' },
};
(() => { const rng = mulberry32(51515); Object.values(STAFF).forEach(s => { s.quid = quidDemo(rng); s.pid = actorIdFor(s.quid); }); })();

/* the acts, and the seats that may make them. Approvals follow AUTH instead. */
const MAY = {
  publish: ['foh'],                          // confirm what did not change, and publish the proof
  release: ['foh'],                          // release an outlet at opening, when its gates pass
  walk: ['foh'],                             // walk an outlet before it opens
  controls: ['safety', 'foh'],               // record the opening food-safety controls
  install: ['foh', 'creative', 'team'],      // confirm a printed piece is installed where it belongs
  reserve: ['foh', 'creative', 'chef'],      // reserve an owned object for an experience
  swap: ['creative'],                        // change a program's featured piece
  demo: ['chef'],                            // sign a demonstrated skill
  vision: ['foh', 'creative'],               // confirm or dismiss what the camera proposed
};
const MAY_WORDS = { publish: 'confirm what is unchanged and publish the proof', release: 'release an outlet at opening', walk: 'walk an outlet before it opens', controls: 'record opening food-safety controls',
  install: 'confirm printed pieces are installed', reserve: 'reserve owned objects for an experience', swap: 'change a program’s featured piece', demo: 'sign a demonstrated skill', vision: 'confirm or dismiss what the camera proposed' };

/* ---------- the outlets, as OUI CHEF and F&BI COMMAND know them. Hours are tomorrow's, in the service day ----------
   open: when guests come in. shift: when the opening shift starts. lead: who opens it when no seat here does.      */
const OUTLETS = {
  lobby: { n: 'Lobby café', floor: 'G', code: 'LOBBY', fl: '00', open: 6.5, shift: 5.5, line: 'Coffee, pastry and grab and go' },
  market: { n: 'Market hall', floor: '6', code: 'HALL', fl: '06', open: 7, shift: 6, line: 'Five concepts on one floor' },
  bistro: { n: 'Bistro', floor: '2', code: 'BISTRO', fl: '02', open: 11, shift: 9.5, line: 'Salads and boxes at lunch, served', auto: true },
  micro: { n: 'Micro markets', floor: '3 to 22', code: 'MICRO', fl: 'MM', open: 7, shift: 6, line: 'Self-service fridges on eight floors' },
  conf: { n: 'Conference center', floor: '24 and 25', code: 'CONF', fl: '24', open: 7, shift: 6, line: 'Rooms and buffets from banquet event orders', auto: true },
  exec: { n: 'Executive dining', floor: '28', code: 'EXEC', fl: '28', open: 11.5, shift: 10, line: 'À la carte at lunch, by booking. Private', auto: true, private: true },
};
const OUTLET_IDS = Object.keys(OUTLETS);
const CONCEPTS = { greens: ['Greens and grains', 'GG'], rice: ['Rice bowls', 'RB'], deli: ['Sandwich counter', 'SC'], juice: ['Juice and infusions', 'JB'], sweets: ['Sweets', 'SW'] };

/* ---------- the information surfaces. Every screen, kiosk and sign position has an address in the property ---------- */
const SURFACE_TYPES = {
  S01: ['Digital dish card', '4 to 7 in', 'Landscape'], S02: ['Electronic shelf label', '2 to 4 in', 'Landscape'], S03: ['Counter product display', '10 to 13 in', 'Portrait'],
  S04: ['Digital table menu', '10 to 13 in', 'Portrait'], S05: ['Room entrance display', '10 to 15 in', 'Landscape'], S06: ['Counter ordering kiosk', '15 to 22 in', 'Portrait'],
  S07: ['Production recipe display', '15 to 24 in', 'Landscape'], S08: ['Kitchen display', '22 to 32 in', 'Landscape'], S09: ['Freestanding ordering kiosk', '22 to 32 in', 'Portrait'],
  S10: ['Lift screen', '15 to 24 in', 'Portrait'], S11: ['Station menu board', '43 to 55 in', 'Landscape'], S12: ['Retail campaign display', '43 to 55 in', 'Portrait'],
  S13: ['Outlet entrance display', '55 to 65 in', 'Either'], S14: ['Floor directory', '55 to 75 in', 'Either'], S15: ['Lobby feature display', '65 to 85 in', 'Either'],
  S16: ['Conference display', '65 to 98 in', 'Landscape'], S17: ['Multi-screen menu array', 'Modular', '32:9 or wider'], S18: ['Video wall', 'Custom', 'Native canvas'],
  M01: ['Mobile ordering', 'Phones', 'Responsive'],
};
/* [id, outlet, type, name, where it is, who reads it, what it shows, how many records it carries]. who: guest,
   team (back of house) or private (a guest space where no name or meeting detail may appear).                    */
const SURFACE_ROWS = [
  ['l-ent', 'lobby', 'S13', 'Entrance display', 'Inside the café door', 'guest', 'Citrus season, then the day’s menu', 6],
  ['l-mb1', 'lobby', 'S11', 'Coffee menu board', 'Above the espresso bar', 'guest', 'Coffee, tea and milks', 14],
  ['l-mb2', 'lobby', 'S11', 'Food menu board', 'Above the pastry case', 'guest', 'Pastry and grab and go', 12],
  ['l-ksk', 'lobby', 'S06', 'Counter kiosk', 'Left of the register', 'guest', 'Every lobby item, to order', 26],
  ['l-pick', 'lobby', 'S03', 'Pickup display', 'Order-ahead shelf', 'guest', 'Ready orders, by first name', 1],
  ['l-feat', 'lobby', 'S15', 'Lobby feature display', 'Lobby, facing the doors', 'guest', 'Building programs', 4],
  ['lift-a', 'lobby', 'S10', 'Lift screens, bank A', 'Six cars', 'guest', 'Building programs and the day’s menus', 4],
  ['lift-b', 'lobby', 'S10', 'Lift screens, bank B', 'Six cars', 'guest', 'Building programs and the day’s menus', 4],
  ['m-dir', 'market', 'S14', 'Hall directory', 'At the hall entrance', 'guest', 'The five concepts and what is open', 5],
  ['m-gg', 'market', 'S11', 'Greens and grains board', 'Above the greens case', 'guest', 'Bowls and salads', 6, 'greens'],
  ['m-rb', 'market', 'S11', 'Rice bowls board', 'Above the rice station', 'guest', 'Rice bowls', 4, 'rice'],
  ['m-sc', 'market', 'S11', 'Sandwich counter board', 'Above the grab case', 'guest', 'Wraps and boxes', 6, 'deli'],
  ['m-jb', 'market', 'S11', 'Juice and infusions board', 'Behind the bar', 'guest', 'Drinks and infused water', 7, 'juice'],
  ['m-sw', 'market', 'S11', 'Sweets board', 'Above the sweets case', 'guest', 'Fruit boats and sweets', 4, 'sweets'],
  ['m-k1', 'market', 'S09', 'Kiosk 1', 'Hall entrance, left', 'guest', 'Every hall item, to order', 32],
  ['m-k2', 'market', 'S09', 'Kiosk 2', 'Hall entrance, right', 'guest', 'Every hall item, to order', 32],
  ['m-shelf', 'market', 'S12', 'Cookbook shelf screen', 'Beside the seating', 'guest', 'This month’s shelf', 3],
  ['m-rec', 'market', 'S07', 'Recipe display, hall line', 'Hall line, above the board', 'team', 'Recipe cards and assembly guides', 18],
  ['m-kds', 'market', 'S08', 'Kitchen display, hall line', 'Hall line, at the pass', 'team', 'Tickets and holds', 1],
  ['b-mb', 'bistro', 'S11', 'Menu board', 'Behind the host stand', 'guest', 'The lunch menu', 9],
  ['b-ent', 'bistro', 'S05', 'Entrance display', 'Beside the door', 'guest', 'Today’s soup and hours', 2],
  ...['03', '05', '08', '10', '12', '15', '18', '22'].map(f => [`k-${f}`, 'micro', 'S06', `Checkout kiosk, floor ${+f}`, `Floor ${+f} market`, 'guest', 'Every item in the fridges, with its price', 22]),
  ['c-arr24', 'conf', 'S14', 'Floor 24 arrival display', 'Out of the lifts on 24', 'guest', 'Today’s rooms', 3],
  ['c-arr25', 'conf', 'S14', 'Floor 25 arrival display', 'Out of the lifts on 25', 'guest', 'Today’s rooms', 3],
  ...['24-A', '24-B', '24-C', '25-A', '25-B', '25-C'].map(r => [`c-${r.toLowerCase().replace('-', '')}`, 'conf', 'S05', `Room ${r} display`, `Beside the door of ${r}`, 'guest', 'The room’s booking, its public title only', 1]),
  ['e-pantry', 'exec', 'S03', 'Pantry display', 'Executive pantry', 'private', 'The day’s offering', 6],
  ['app', 'market', 'M01', 'Mobile ordering', 'Guests’ phones', 'guest', 'Every orderable item, with availability', 60],
];
const SURFACES = Object.fromEntries(SURFACE_ROWS.map(([id, outlet, type, n, where, who, shows, recs, concept]) => [id, { id, outlet, type, n, where, who, shows, recs, concept, kind: 'screen' }]));
/* a device stopped answering at 2:12 PM. Whatever is sent to it is delivered and never acknowledged. */
const OFFLINE = { 'c-25b': 14.2 };

/* print positions: [id, outlet, kind, name, where, how many]. A piece goes to a holder, a table or a rail. */
const PRINT_KINDS = {
  pan: { n: 'Pan card', stock: '4 × 6 in, 300 g matte', up: 2, holder: 'Pan card holder' },
  allergen: { n: 'Allergen card', stock: '4 × 6 in, 300 g matte', up: 2, holder: 'Allergen holder' },
  dish: { n: 'Dish card', stock: '4 × 6 in, 300 g matte', up: 2, holder: 'Counter card holder' },
  tent: { n: 'Table tent', stock: 'Letter, folded to 4 × 5.5 in, 250 g', up: 1, holder: 'Table' },
  menu: { n: 'Printed menu', stock: 'Letter, 120 g uncoated', up: 1, holder: 'Menu sleeve' },
  shelf: { n: 'Shelf strip', stock: '1.25 × 4 in label sheet', up: 16, holder: 'Shelf rail' },
  buffet: { n: 'Buffet card', stock: '4 × 3 in, 300 g', up: 6, holder: 'Buffet card holder' },
  room: { n: 'Room sign', stock: 'Letter, 250 g', up: 1, holder: 'Sign frame' },
  program: { n: 'Program card', stock: 'A5, 300 g matte', up: 1, holder: 'A5 acrylic holder' },
};
const PRINT_ROWS = [
  ['l-tents', 'lobby', 'tent', 'Café table tents', 'Café tables', 16],
  ['l-case', 'lobby', 'dish', 'Pastry case cards', 'Pastry case', 12],
  ['l-read', 'lobby', 'program', 'Reading table cards', 'The reading table', 3],
  ['m-gg-pan', 'market', 'pan', 'Greens and grains pan cards', 'Greens case', 4, 'greens'],
  ['m-gg-alg', 'market', 'allergen', 'Greens and grains allergen card', 'Greens case, allergen holder', 1, 'greens'],
  ['m-jb-card', 'market', 'dish', 'Juice bar counter cards', 'Juice bar counter', 3, 'juice'],
  ['m-jb-alg', 'market', 'allergen', 'Juice bar allergen card', 'Juice bar, allergen holder', 1, 'juice'],
  ['m-tents', 'market', 'tent', 'Hall table tents', 'Hall tables', 40],
  ['b-menu', 'bistro', 'menu', 'Printed lunch menus', 'Host stand', 60],
  ['b-tents', 'bistro', 'tent', 'Bistro table tents', 'Bistro tables', 20],
  ...['03', '05', '08', '10', '12', '15', '18', '22'].map(f => [`k-shelf-${f}`, 'micro', 'shelf', `Shelf strips, floor ${+f}`, `Floor ${+f} fridges`, 24]),
  ['c-buffet', 'conf', 'buffet', 'Buffet cards', 'Event buffets', 18],
  ['c-room', 'conf', 'room', 'Room sign frames', 'Beside each room', 6],
  ['e-menu', 'exec', 'menu', 'Private lunch menus', 'Each table', 24],
];
const PRINTS = Object.fromEntries(PRINT_ROWS.map(([id, outlet, kind, n, where, count, concept]) => [id, { id, outlet, kind, n, where, count, concept, who: OUTLETS[outlet].private ? 'private' : 'guest' }]));
/* the systems an output reaches when it is not a screen or a sign */
const SYSTEMS = { kitchen: 'OUI CHEF production', fbi: 'F&BI forecast', training: 'Pocket Rocket training', library: 'The library', team: 'Captain’s tablet' };

/* ---------- what can change, and who must approve it ----------
   Each field of an Experience Master has a class. A change is approved by the class's authorities: every one of
   them (all), or any one (any). A visual change and a substantive change are told apart: a dressing that looks the
   same is still a new ingredient.                                                                               */
const CLASSES = {
  spelling: { n: 'Corrected spelling', any: ['foh', 'editorial'], visual: true },
  photo: { n: 'Updated photography', all: ['brand'], visual: true },
  item: { n: 'Changed menu item', all: ['culinary', 'foh'] },
  ingredient: { n: 'Changed ingredient', all: ['culinary'] },
  allergen: { n: 'Changed allergen information', all: ['safety'] },
  price: { n: 'Changed price', all: ['commercial'] },
  room: { n: 'Changed event room', all: ['catering'] },
  hours: { n: 'Changed service hours', all: ['operations'] },
  claim: { n: 'Changed promotional claim', all: ['brand', 'safety'] },
  program: { n: 'Changed program', all: ['brand', 'foh'] },
};
const FIELDS = {
  name: ['Name', 'item'], desc: ['Description', 'item'], menu: ['Menu', 'item'], modifiers: ['Modifiers', 'item'], recipe: ['Recipe', 'ingredient'],
  allergens: ['Allergens', 'allergen'], price: ['Price', 'price'], prices: ['Prices', 'price'], photo: ['Photograph', 'photo'], copy: ['Copy', 'spelling'],
  room: ['Room', 'room'], time: ['Time', 'hours'], theme: ['Theme', 'program'], featured: ['Featured book', 'program'], claim: ['Claim', 'claim'],
};
const ALLERGENS = ['milk', 'egg', 'fish', 'shellfish', 'tree nuts', 'peanuts', 'wheat', 'soy', 'sesame'];

/* ---------- outputs: what a master is rendered into, and the fields each one reads ----------
   ch: where it goes (a screen, a print position, or a system). fam: its asset family.                          */
const OUT = {
  board: { n: 'Menu board line', deps: ['name', 'desc', 'price', 'allergens', 'menu'], ch: 'screen', fam: 'digital' },
  kiosk: { n: 'Kiosk record', deps: ['name', 'desc', 'price', 'photo', 'allergens', 'modifiers', 'prices'], ch: 'screen', fam: 'digital' },
  app: { n: 'Mobile order record', deps: ['name', 'desc', 'price', 'photo', 'allergens', 'modifiers'], ch: 'screen', fam: 'digital' },
  pan: { n: 'Pan card', deps: ['name', 'allergens'], ch: 'print', fam: 'printed' },
  dish: { n: 'Dish card', deps: ['name', 'desc', 'price', 'allergens'], ch: 'print', fam: 'printed' },
  allergen: { n: 'Allergen card', deps: ['allergens'], ch: 'print', fam: 'printed' },
  recipe: { n: 'Recipe card', deps: ['recipe'], ch: 'screen', fam: 'culinary' },
  assembly: { n: 'Visual assembly guide', deps: ['recipe', 'photo'], ch: 'screen', fam: 'culinary' },
  production: { n: 'Production sheet', deps: ['recipe'], ch: 'system', fam: 'culinary' },
  briefing: { n: 'Service briefing card', deps: ['desc', 'allergens', 'modifiers', 'recipe', 'menu', 'theme', 'featured', 'room', 'prices'], ch: 'system', fam: 'educational' },
  forecast: { n: 'Forecast record', deps: ['name', 'price', 'prices'], ch: 'system', fam: 'culinary' },
  photo: { n: 'Hero photograph', deps: ['photo'], ch: 'system', fam: 'digital' },
  feature: { n: 'Feature screen', deps: ['photo', 'copy', 'theme', 'featured'], ch: 'screen', fam: 'digital' },
  tent: { n: 'Table tent', deps: ['copy', 'photo'], ch: 'print', fam: 'printed' },
  pcard: { n: 'Program cards', deps: ['theme', 'featured', 'copy'], ch: 'print', fam: 'printed' },
  shelf: { n: 'Shelf strip', deps: ['prices'], ch: 'print', fam: 'printed' },
  roomdisp: { n: 'Room display', deps: ['room', 'time'], ch: 'screen', fam: 'digital' },
  arrival: { n: 'Floor arrival listing', deps: ['room', 'time'], ch: 'screen', fam: 'digital' },
  buffet: { n: 'Buffet cards', deps: ['menu', 'allergens'], ch: 'print', fam: 'printed' },
  runsheet: { n: 'Captain run sheet', deps: ['room', 'time', 'menu'], ch: 'system', fam: 'educational' },
  dispatch: { n: 'Catering dispatch label', deps: ['room', 'time'], ch: 'system', fam: 'culinary' },
  menu: { n: 'Printed menu', deps: ['menu', 'allergens'], ch: 'print', fam: 'printed' },
};

/* ---------- the Experience Masters ----------
   cur: the version approved and in use. next: tomorrow's version, or null when nothing changes. A master with no
   cur is new. outs: each output and where it goes (surface or print ids, or a system).
   Every master here is made up. The executive menu and the event are private: no guest name, client or meeting
   detail reaches a guest surface, only the public line.                                                           */
const MASTERS = {
  bowl: { kind: 'dish', n: 'Grain bowl', outlet: 'market', concept: 'greens', owner: 'theo',
    cur: { v: 4, name: 'Grain bowl', desc: 'Farro, roasted vegetables, herbs, tahini dressing', price: 14.5, recipe: 'Farro, roast roots, herbs, tahini dressing (v4)', allergens: ['sesame', 'wheat'], photo: 'Overhead, natural light', modifiers: ['Chicken', 'Shrimp', 'Tofu'] },
    next: { desc: 'Farro, roasted vegetables, herbs, lemon yogurt dressing', recipe: 'Farro, roast roots, herbs, lemon yogurt dressing (v5)', allergens: ['milk', 'wheat'] },
    submitted: 14, outs: { board: ['m-gg'], kiosk: ['m-k1', 'm-k2'], app: ['app'], pan: ['m-gg-pan'], allergen: ['m-gg-alg'], recipe: ['m-rec'], production: ['kitchen'], briefing: ['training'], forecast: ['fbi'], photo: ['library'] } },
  fizz: { kind: 'drink', n: 'Pear ginger fizz', outlet: 'market', concept: 'juice', owner: 'theo',
    cur: null,
    next: { name: 'Pear ginger fizz', desc: 'Pear, ginger, lemon and soda. Zero proof', price: 7.25, recipe: 'Pear purée 45 ml, ginger syrup 15 ml, lemon 10 ml, soda to the line (v1)', allergens: [], photo: 'Highball, pear fan, side light', modifiers: [] },
    submitted: 14, outs: { board: ['m-jb'], kiosk: ['m-k1', 'm-k2'], app: ['app'], dish: ['m-jb-card'], allergen: ['m-jb-alg'], recipe: ['m-rec'], assembly: ['m-rec'], production: ['kitchen'], briefing: ['training'], forecast: ['fbi'], photo: ['library'] } },
  reading: { kind: 'program', n: 'The reading table', outlet: 'lobby', owner: 'ari',
    cur: null,
    next: { theme: 'Tea', featured: 'Leaves and Water', copy: 'Borrow a book, stay a while. This month, tea', photo: 'The table from its approved plan' },
    submitted: 14.5, outs: { feature: ['l-feat'], pcard: ['l-read'], briefing: ['training'], photo: ['library'] } },
  citrus: { kind: 'campaign', n: 'Citrus season', outlet: 'lobby', owner: 'ari',
    cur: { v: 2, copy: 'Clemetine and honey, through the winter', photo: 'Tart, side light' },
    next: { copy: 'Clementine and honey, through the winter', photo: 'Tart and latte, window light' },
    submitted: 15, outs: { feature: ['l-ent'], tent: ['l-tents'], photo: ['library'] } },
  lunch: { kind: 'event', n: 'Lunch buffet for 120', outlet: 'conf', owner: 'nadia', beo: 'BEO-3108', private: true, line: 'Reserved, 12:00 to 1:30 PM',
    cur: { v: 1, room: '25-A', time: '12:00 to 1:30 PM', menu: 'Lunch buffet, plan C, 120 guests', allergens: ['fish', 'milk', 'wheat'] },
    next: { room: '25-B' },
    submitted: 13.5, outs: { roomdisp: ['c-25a', 'c-25b'], arrival: ['c-arr25'], runsheet: ['team'], dispatch: ['kitchen'], buffet: ['c-buffet'], briefing: ['training'] } },
  prices: { kind: 'retail', n: 'Micro market prices', outlet: 'micro', owner: 'priya',
    cur: { v: 7, prices: { 'Sparkling water': 2.75, 'Protein box': 11.5, 'Chia pudding': 6.25 } },
    next: { prices: { 'Sparkling water': 2.95, 'Protein box': 11.95, 'Chia pudding': 6.5 } },
    submitted: 14, outs: { kiosk: ['k-03', 'k-05', 'k-08', 'k-10', 'k-12', 'k-15', 'k-18', 'k-22'], shelf: ['k-shelf-03', 'k-shelf-05', 'k-shelf-08', 'k-shelf-10', 'k-shelf-12', 'k-shelf-15', 'k-shelf-18', 'k-shelf-22'], briefing: ['training'], forecast: ['fbi'] } },
  bistromenu: { kind: 'menu', n: 'Bistro lunch menu', outlet: 'bistro', owner: 'theo',
    cur: { v: 311, menu: 'Soup: roasted tomato', allergens: ['milk', 'wheat'] },
    next: { menu: 'Soup: white bean and kale' },
    submitted: 14, outs: { board: ['b-mb'], menu: ['b-menu'], briefing: ['training'] } },
  execmenu: { kind: 'menu', n: 'Executive lunch menu', outlet: 'exec', owner: 'theo', private: true,
    cur: { v: 88, menu: 'Salmon plate, steak frites, seasonal soup', allergens: ['fish', 'milk', 'wheat'] },
    next: { menu: 'Halibut plate, steak frites, seasonal soup' },
    submitted: 14, outs: { board: ['e-pantry'], menu: ['e-menu'], briefing: ['training'] } },
};
const KIND_N = { dish: 'Dish', drink: 'Drink', program: 'Program', campaign: 'Campaign', event: 'Event', retail: 'Retail activation', menu: 'Daily menu' };
/* approvals given before 4 PM: [master, authority, seat, hour] */
const SEED_APPROVALS = [
  ['bowl', 'culinary', 'theo', 14.08],
  ['fizz', 'culinary', 'theo', 14.17], ['fizz', 'commercial', 'priya', 15.08], ['fizz', 'safety', 'hana', 15.33], ['fizz', 'brand', 'ari', 15.5],
  ['reading', 'brand', 'ari', 15.58],
  ['citrus', 'brand', 'ari', 15.67],
  ['prices', 'commercial', 'priya', 15.17],
  ['bistromenu', 'culinary', 'theo', 14.0],
  ['execmenu', 'culinary', 'theo', 14.0],
];

/* ---------- the operating kit: everything a dish or drink needs, generated from the master ----------
   [group, line, source]. A source is an output (out:key), a record on file (rec), a check made at opening (qa),
   a physical object (obj:kind), training (train), or a figure nobody has recorded yet (nr).                      */
const KIT_ITEM = [
  ['Guest experience', 'Digital menu card', 'out:board'], ['Guest experience', 'Printed card', 'out:pan|dish'], ['Guest experience', 'Kiosk product record', 'out:kiosk'],
  ['Guest experience', 'Ingredient information', 'out:app'], ['Guest experience', 'Verified allergen information', 'out:allergen'], ['Guest experience', 'Modifier options', 'rec:modifiers'],
  ['Culinary execution', 'Master recipe', 'out:recipe'], ['Culinary execution', 'Component recipes', 'rec:components'], ['Culinary execution', 'Scaled production sheet', 'out:production'],
  ['Culinary execution', 'Portion specification', 'rec:portion'], ['Culinary execution', 'Assembly guide', 'out:assembly|recipe'], ['Culinary execution', 'Approved plating photograph', 'out:photo'],
  ['Service execution', 'Product knowledge card', 'out:briefing'], ['Service execution', 'Modifier instructions', 'rec:modifiers'], ['Service execution', 'Guest talking points', 'train'],
  ['Service execution', 'Dietary escalation protocol', 'rec:escalation'],
  ['Physical execution', 'Serving vessel', 'obj:vessel'], ['Physical execution', 'Packaging specification', 'rec:packaging'], ['Physical execution', 'Label artwork', 'out:pan|dish'],
  ['Physical execution', 'Display placement', 'rec:placement'], ['Physical execution', 'Required utensils', 'obj:utensil'],
  ['Quality assurance', 'Ingredient verification', 'rec:receiving'], ['Quality assurance', 'Portion inspection', 'qa'], ['Quality assurance', 'Presentation assessment', 'qa'],
  ['Quality assurance', 'Temperature controls', 'qa'], ['Quality assurance', 'Sensory acceptance criteria', 'rec:sensory'],
];
/* the records each item keeps on file, by master: what the line reads */
const KIT_RECORDS = {
  bowl: { modifiers: 'Chicken, shrimp or tofu. Shrimp brings shellfish', components: 'Farro, roast roots, herb mix, dressing: four recipes', portion: '180 g farro, 120 g vegetables, 40 ml dressing', escalation: 'Any allergy question goes to the lead, who reads the verified card',
    packaging: '32 oz kraft bowl, vented lid', placement: 'Left of the greens case, two deep, labels out', receiving: 'Farro and yogurt checked against spec at the dock', sensory: 'Bright, nutty, dressing coats without pooling',
    vessel: ['bowl-kraft'], utensil: ['tongs', 'ladle-40'], nutrition: null },
  fizz: { modifiers: 'None offered', components: 'Pear purée and ginger syrup: two recipes', portion: '300 ml to the line, over ice', escalation: 'Any allergy question goes to the lead, who reads the verified card',
    packaging: 'Built in the glass. To go: 16 oz clear cup and lid', placement: 'Third on the juice board, card at the bar counter', receiving: 'Pears ripe, purée dated on arrival', sensory: 'Pear first, ginger warm at the finish, lively',
    vessel: ['highball'], utensil: ['jigger', 'barspoon'], nutrition: null },
};
/* the program's bill of materials: everything the reading table needs to be ready, not only its artwork.
   [family, line, need]. A physical line names an object kind and how many.                                     */
const EBOM = {
  reading: [
    ['physical', 'Books on the theme', { kind: 'book-tea', qty: 5 }], ['physical', 'Wooden risers', { kind: 'riser', qty: 2 }], ['physical', 'Glass jars', { kind: 'jar', qty: 3 }],
    ['physical', 'Plants', { kind: 'plant', qty: 2 }], ['physical', 'A5 acrylic holders', { kind: 'holder-a5', qty: 3 }],
    ['printed', 'Introduction, featured book and QR cards', 'out:pcard'],
    ['digital', 'Lobby feature screen slot', 'out:feature'], ['digital', 'QR landing page', 'rec:qr'],
    ['culinary', 'Tea pairing, approved recipe', 'rec:pairing'],
    ['educational', 'Program introduction and talking points', 'train'],
    ['spatial', 'Front elevation', 'rec:elevation'], ['spatial', 'Top-down placement plan', 'rec:plan'], ['spatial', 'Dimensional drawing', 'rec:dims'],
    ['quality', 'Installation accuracy against the plan', 'qa:visual'], ['quality', 'Cleanliness and current signage', 'qa'], ['quality', 'QR code opens the landing page', 'qa'],
    ['cultural', 'The featured book', 'featured'],
  ],
};
const EBOM_RECORDS = {
  reading: { qr: 'Landing page with the six books and the pairing', pairing: 'Matcha latte, the lobby’s own recipe', elevation: 'Front elevation, table 120 cm wide', plan: 'Eight positions on a 120 × 60 cm top',
    dims: 'Measured on site: the table and its clearances. Dimensions are verified on site before each install' },
};
/* where each object sits on the reading table's approved plan, in cm from the back left corner of a 120 × 60 top */
const PLAN = [
  ['Riser, books', 6, 8, 30, 20], ['Featured book', 45, 14, 28, 20], ['Riser, books', 84, 8, 30, 20],
  ['Jar', 10, 40, 10, 10], ['Intro card', 30, 38, 15, 18], ['Jar', 55, 42, 10, 10], ['QR card', 75, 38, 15, 18], ['Jar', 100, 40, 10, 10],
];
/* the camera's look at the installed table proposes; a person decides. [what, where] */
const VISION = [['The featured book card is not in its holder', 'Center front'], ['A jar sits 12 cm left of its mark', 'Right of center']];

/* the campaign kit: twelve packages, delivered when the experience is installed and understood, not when the art is sent */
const CAMPAIGN_KIT = [
  ['Creative', 'Identity, copy and photography', 'out:feature'], ['Culinary', 'Clementine tart and honey latte, approved', 'rec:culinary'], ['Commercial', 'Prices set, demand read by F&BI', 'rec:commercial'],
  ['Digital', 'Entrance display, in rotation', 'out:feature'], ['Print', 'Sixteen table tents', 'out:tent'], ['Physical', 'Tent holders on every table', 'rec:physical'],
  ['Spatial', 'Approved reset photograph', 'rec:spatial'], ['Training', 'The tent reset, for the opening shift', 'train'], ['Execution', 'Assigned to the lobby’s opening shift', 'rec:execution'],
  ['Quality', 'Release criteria: copy current, photo current, every table', 'qa'], ['Measurement', 'Voluntary guest feedback', 'nr:feedback'], ['Recovery', 'Ends 31 January. Tents to storage B, holders kept', 'rec:recovery'],
];
const CAMPAIGN_RECORDS = { culinary: 'Two items, recipes in OUI CHEF', commercial: 'Priced in the lobby menu', physical: 'Sixteen clear holders, in place since the campaign began', spatial: 'One tent per table, centered, facing the aisle', execution: 'Jules B. leads the reset at 6:00 AM', recovery: 'Holders stay for the next campaign' };
/* the event kit, generated from the banquet event order */
const EVENT_KIT = [
  ['Room display, public line only', 'out:roomdisp'], ['Floor arrival listing', 'out:arrival'], ['Buffet cards', 'out:buffet'], ['Dietary meal labels', 'rec:dietary'], ['Beverage station cards', 'rec:beverage'],
  ['Catering dispatch label', 'out:dispatch'], ['Setup diagram', 'rec:setup'], ['Captain run sheet', 'out:runsheet'], ['Collection instructions', 'rec:collection'], ['Team briefing', 'train'],
];
const EVENT_RECORDS = { dietary: 'Six controlled meals, labeled at the pass, each to its seat', beverage: 'Coffee, tea and infused water', setup: 'Rounds of ten, buffet on the long wall', collection: 'Cleared from 2:00 PM, carts back to 24 by 2:45 PM' };

/* ---------- the asset register: every reusable object has an identity ----------
   [id, name, class, kind, size, how many, where it is kept, outlet, already in use elsewhere, condition, replacement
   cost each, cleaning, last maintenance]. The register says what the building owns before anything is bought.  */
const ASSET_CLASSES = {
  ffe: 'FF&E', ose: 'OS&E', display: 'Display fixtures', signage: 'Signage hardware', vessel: 'Culinary vessels', smallwares: 'Smallwares', tech: 'Technology',
  decor: 'Decorative assets', cultural: 'Cultural assets', packaging: 'Packaging', training: 'Training assets', temp: 'Temporary assets',
};
const ASSET_ROWS = [
  ['riser-oak', 'Wooden riser', 'display', 'riser', '30 × 20 × 10 cm', 4, 'Lower level, storage B', null, 0, 'Good', 38, 'Wipe; food-safe oil monthly', 'Oiled 12 Nov'],
  ['riser-white', 'White riser', 'display', 'riser', '25 × 25 × 15 cm', 6, 'Floor 6, hall store', 'market', 6, 'Good', 29, 'Wipe daily', 'Checked 1 Dec'],
  ['jar-1l', 'Glass jar, 1 L', 'decor', 'jar', '10 cm across, 18 cm tall', 6, 'Lower level, storage B', null, 0, 'Good', 12, 'Wash between uses', 'Checked 28 Nov'],
  ['plant-herb', 'Potted herb plant', 'decor', 'plant', '15 cm pot', 4, 'Lobby café, back shelf', 'lobby', 2, 'Fair', 18, 'Water twice a week', 'Replaced 20 Nov'],
  ['holder-a5-lobby', 'A5 acrylic holder', 'signage', 'holder-a5', 'A5, upright', 2, 'Lobby café, back shelf', 'lobby', 0, 'Good', 14, 'Wipe; no solvent', 'Checked 1 Dec'],
  ['holder-a5-hall', 'A5 acrylic holder', 'signage', 'holder-a5', 'A5, upright', 3, 'Floor 6, hall store', 'market', 2, 'Good', 14, 'Wipe; no solvent', 'Checked 1 Dec'],
  ['holder-a5-conf', 'A5 acrylic holder', 'signage', 'holder-a5', 'A5, upright', 4, 'Floor 24, banquet store', 'conf', 4, 'Good', 14, 'Wipe; no solvent', 'Checked 26 Nov'],
  ['tent-holder', 'Table tent holder', 'signage', 'tent', '4 × 5.5 in, clear', 80, 'Floor 6, hall store', null, 76, 'Good', 4, 'Wipe weekly', 'Counted 1 Dec'],
  ['pan-holder', 'Pan card holder', 'signage', 'pan', '4 × 6 in, steel', 30, 'Floor 6, hall store', 'market', 26, 'Good', 9, 'Wash with the pans', 'Counted 1 Dec'],
  ['frame-room', 'Room sign frame', 'signage', 'room', 'Letter, wall', 6, 'Floors 24 and 25', 'conf', 6, 'Good', 22, 'Wipe weekly', 'Checked 24 Nov'],
  ['book-tea', 'Books on tea', 'cultural', 'book-tea', 'Hardback and paper', 5, 'Lobby café, back shelf', 'lobby', 0, 'Good', 24, 'Dust weekly', 'Received 30 Nov'],
  ['book-flowers', 'Books on edible flowers', 'cultural', 'book-flowers', 'Hardback', 6, 'Floor 6, cookbook shelf', 'market', 6, 'Good', 27, 'Dust weekly', 'On the shelf since 1 Nov'],
  ['highball', 'Highball glass, 12 oz', 'ose', 'highball', '12 oz', 144, 'Floor 6, bar', 'market', 96, 'Good', 3, 'Dish machine', 'Counted 1 Dec'],
  ['jigger', 'Jigger, 15 and 30 ml', 'smallwares', 'jigger', '15 and 30 ml', 6, 'Floor 6, bar', 'market', 4, 'Good', 11, 'Dish machine', 'Counted 1 Dec'],
  ['barspoon', 'Bar spoon', 'smallwares', 'barspoon', '30 cm', 8, 'Floor 6, bar', 'market', 4, 'Good', 7, 'Dish machine', 'Counted 1 Dec'],
  ['tongs', 'Tongs, 9 in', 'smallwares', 'tongs', '9 in', 20, 'Floor 6, greens station', 'market', 12, 'Good', 6, 'Dish machine', 'Counted 1 Dec'],
  ['ladle-40', 'Portion ladle, 40 ml', 'smallwares', 'ladle-40', '40 ml', 6, 'Floor 6, greens station', 'market', 4, 'Good', 9, 'Dish machine', 'Counted 1 Dec'],
  ['bowl-kraft', 'Kraft bowl, 32 oz, with lid', 'packaging', 'bowl-kraft', '32 oz', 1200, 'Lower level, dry store', 'market', 300, 'New', 0.42, 'Single use', 'Received 2 Dec'],
  ['dispenser', 'Beverage dispenser, 8 L', 'vessel', 'dispenser', '8 L', 4, 'Floor 6, bar', 'market', 2, 'Good', 64, 'Wash and sanitize daily', 'Taps replaced 14 Nov'],
  ['hotel-pan', 'Hotel pan, one third', 'vessel', 'hotel-pan', 'One third, 4 in deep', 40, 'Floor 6, greens station', 'market', 28, 'Good', 16, 'Dish machine', 'Counted 1 Dec'],
  ['kiosk', 'Freestanding kiosk', 'tech', 'kiosk', '32 in, portrait', 2, 'Floor 6, hall entrance', 'market', 2, 'Good', 2400, 'Wipe screen daily', 'Serviced 18 Nov'],
  ['scale', 'Portion scale', 'tech', 'scale', '5 kg × 1 g', 3, 'Floor 6, hall line', 'market', 2, 'Good', 120, 'Wipe; calibrate weekly', 'Calibrated 30 Nov'],
  ['case', 'Pastry display case', 'ffe', 'case', '120 cm, refrigerated', 1, 'Lobby café', 'lobby', 1, 'Good', 5200, 'Wipe daily; coils monthly', 'Coils cleaned 15 Nov'],
  ['easel', 'Floor easel', 'temp', 'easel', '160 cm', 4, 'Floor 24, banquet store', 'conf', 1, 'Good', 85, 'Wipe', 'Checked 24 Nov'],
  ['cart', 'Portable display cart', 'temp', 'cart', '90 × 50 cm', 2, 'Lower level, storage B', null, 0, 'Fair', 340, 'Wipe; wheels monthly', 'Wheels serviced 10 Nov'],
  ['binder', 'Station reference binder', 'training', 'binder', 'Letter', 6, 'Floor 6, hall line', 'market', 6, 'Good', 15, 'Replace pages on revision', 'Pages current to 1 Dec'],
  ['demo-kit', 'Bar demonstration kit', 'training', 'demo-kit', 'Case', 1, 'Floor 6, bar', 'market', 0, 'Good', 190, 'Restock after use', 'Restocked 25 Nov'],
  ['vase', 'Bud vase', 'decor', 'vase', '12 cm', 12, 'Floor 28, pantry', 'exec', 10, 'Good', 8, 'Wash daily', 'Counted 1 Dec'],
];
const ASSETS = Object.fromEntries(ASSET_ROWS.map(([id, n, cls, kind, size, qty, store, outlet, used, cond, cost, clean, maint]) => [id, { id, n, cls, kind, size, qty, store, outlet, used, cond, cost, clean, maint }]));
const LIFECYCLE = ['Specified', 'Acquired', 'Registered', 'Allocated', 'Deployed', 'Inspected', 'Recovered', 'Redeployed'];
/* the reading table's objects reserved before 4 PM: [asset, how many, hour]. The featured book is on order. */
const SEED_ALLOC = [['riser-oak', 2, 11.5], ['jar-1l', 3, 11.5], ['plant-herb', 2, 11.6], ['holder-a5-lobby', 2, 11.6], ['book-tea', 5, 11.7]];
const FEATURED_ORDER = { title: 'Leaves and Water', arrives: 'Monday' };
/* the five books on tea already on the back shelf, any of which can be featured until the ordered one arrives */
const BOOKS_ON_HAND = ['A Field Guide to Tea', 'Tea Across Twelve Regions', 'The Tea Kitchen', 'Brewing at Home', 'Leaf to Cup'];

/* ---------- tomorrow's opening shifts: safe fields only (first name and last initial, role, station, hours,
   proficiency, availability). Hours in the service day of tomorrow. ---------- */
const TEAM_ROWS = [
  ['jules', 'Jules B.', 'Shift lead', 'lobby', null, 5.5, 14, 'Certified', 'Full time'],
  ['maya', 'Maya K.', 'Barista', 'lobby', null, 5.5, 12, 'Certified', 'Early shifts'],
  ['luis', 'Luis F.', 'Barista', 'lobby', null, 6, 12, 'Proficient', 'Full time'],
  ['rosa', 'Rosa P.', 'Cashier', 'lobby', null, 6.5, 13, 'Certified', 'Open to extra shifts'],
  ['zoe', 'Zoe C.', 'Shift lead', 'market', null, 6, 14.5, 'Certified', 'Full time'],
  ['nia', 'Nia W.', 'Line cook', 'market', 'greens', 6, 14.5, 'Certified', 'Full time'],
  ['cal', 'Cal R.', 'Line cook', 'market', 'greens', 9.5, 14, 'Proficient', 'Lunch only'],
  ['ben', 'Ben J.', 'Prep cook', 'market', 'greens', 6, 14.5, 'Certified', 'Early shifts'],
  ['kai', 'Kai B.', 'Juice bar attendant', 'market', 'juice', 6.5, 15, 'Proficient', 'Weekdays'],
  ['tom', 'Tom E.', 'Juice bar attendant', 'market', 'juice', 9.5, 14, 'Training', 'Part time'],
  ['bea', 'Bea L.', 'Cashier', 'market', null, 9.5, 14, 'Proficient', 'Lunch only'],
  ['abel', 'Abel K.', 'Shift lead', 'bistro', null, 9.5, 16, 'Certified', 'Full time'],
  ['sara', 'Sara N.', 'Server', 'bistro', null, 10.5, 15.5, 'Certified', 'Open to extra shifts'],
  ['eli', 'Eli G.', 'Server', 'bistro', null, 10.5, 15.5, 'Proficient', 'Weekdays'],
  ['kofi', 'Kofi A.', 'Market attendant', 'micro', null, 5.5, 13.5, 'Certified', 'Early shifts'],
  ['omar', 'Omar S.', 'Market attendant', 'micro', null, 6, 14, 'Proficient', 'Weekdays'],
  ['vic', 'Vic R.', 'Shift lead', 'conf', null, 6, 14.5, 'Certified', 'Full time'],
  ['dana', 'Dana K.', 'Catering attendant', 'conf', null, 6, 14.5, 'Certified', 'Full time'],
  ['marco', 'Marco T.', 'Catering attendant', 'conf', null, 9, 15, 'Proficient', 'Full time'],
  ['fern', 'Fern A.', 'Shift lead', 'exec', null, 10, 15, 'Certified', 'Weekdays'],
  ['clara', 'Clara V.', 'Server', 'exec', null, 10.5, 15.5, 'Certified', 'Weekdays'],
  ['ravi', 'Ravi D.', 'Line cook', 'exec', null, 9.5, 15.5, 'Certified', 'Full time'],
];
const TEAM = TEAM_ROWS.map(([id, name, role, outlet, station, start, end, prof, avail]) => ({ id, name, role, outlet, station, start, end, prof, avail }));
(() => { const rng = mulberry32(60606); TEAM.forEach(m => { m.pid = m.id === 'kai' ? STAFF.kai.pid : actorIdFor(quidDemo(rng)); }); })();   // Kai's seat and Kai on the schedule are one person
const TM = Object.fromEntries(TEAM.map(m => [m.id, m]));
const LEADS = { lobby: 'jules', market: 'zoe', bistro: 'abel', micro: 'kofi', conf: 'vic', exec: 'fern' };

/* ---------- training: what each person needs before tomorrow, generated from what changes ----------
   [master, title, kind, minutes, levels, who, a demonstration before making it for guests, an acknowledgment for an
   allergen change, what the card says]. who reads a team member. A card exists only while its change goes live.  */
const TRAINING_LEVELS = [
  ['T01', 'Organization', 'Hospitality philosophy'], ['T02', 'Property', 'Building orientation'], ['T03', 'Outlet', 'Brand and service identity'], ['T04', 'Station', 'Equipment and workflow'],
  ['T05', 'Product', 'Menu knowledge'], ['T06', 'Recipe', 'Preparation and assembly'], ['T07', 'Technique', 'Demonstrated culinary proficiency'], ['T08', 'Safety', 'Food safety and allergen procedures'],
  ['T09', 'Experience', 'Presentation and guest interaction'], ['T10', 'Quality', 'Inspection and corrective action'], ['T11', 'Leadership', 'Coaching and operational judgment'], ['T12', 'Development', 'Transferable professional skills'],
];
const DELTAS = [
  { id: 'd-fizz', m: 'fizz', title: 'Pear ginger fizz', kind: 'New beverage', min: 4, levels: ['T05', 'T06', 'T07', 'T09'], who: t => t.outlet === 'market' && t.station === 'juice', demo: true,
    steps: [['Prepare', 'Chill the highball. Purée and syrup from the dated bottles only'], ['Assemble', 'Ice to the top, 45 ml purée, 15 ml syrup, 10 ml lemon'], ['Finish', 'Soda to the line, one lift with the bar spoon, never a stir'], ['Present', 'Pear fan on the rim, card facing the guest']],
    say: 'Pear first, then a warm ginger finish. No alcohol, nothing from the allergen list' },
  { id: 'd-fizz-say', m: 'fizz', title: 'Pear ginger fizz, at the register', kind: 'New beverage', min: 1, levels: ['T05', 'T09'], who: t => t.outlet === 'market' && !t.station && t.role === 'Cashier',
    steps: [['Know it', 'Zero proof, $7.25, made at the juice bar'], ['Say it', 'Pear first, then a warm ginger finish']], say: 'It is on the kiosks and the app from the opening' },
  { id: 'd-bowl', m: 'bowl', title: 'Grain bowl, version 5', kind: 'Menu revision', min: 3, levels: ['T05', 'T06', 'T08'], who: t => t.outlet === 'market' && (t.station === 'greens' || t.role === 'Cashier' || t.role === 'Shift lead'), ack: true,
    steps: [['What changed', 'Lemon yogurt dressing in place of tahini'], ['Allergens', 'Now contains milk and wheat. No longer sesame'], ['Ask', 'A guest avoiding milk takes the herb oil on the side, from the verified card']],
    say: 'Brighter and lighter. Now with milk, no longer sesame' },
  { id: 'd-reading', m: 'reading', title: 'The reading table', kind: 'New activation', min: 2, levels: ['T03', 'T09'], who: t => t.outlet === 'lobby',
    steps: [['What it is', 'Six books on tea, to read here or carry to a table'], ['The invitation', 'Borrow a book, stay a while'], ['The pairing', 'A matcha latte']], say: 'This month the table is about tea' },
  { id: 'd-citrus', m: 'citrus', title: 'Citrus season tent reset', kind: 'Quality standard', min: 2, levels: ['T10'], who: t => t.outlet === 'lobby' && (t.role === 'Shift lead' || t.role === 'Barista'),
    steps: [['Reset', 'Swap every tent for the corrected print'], ['Check', 'Match the approved reset photograph: centered, facing the aisle']], say: 'The tents are reprinted with the spelling corrected' },
  { id: 'd-lunch', m: 'lunch', title: 'The lunch buffet moves to 25-B', kind: 'Service briefing', min: 1, levels: ['T02', 'T09'], who: t => t.outlet === 'conf',
    steps: [['Where', 'Room 25-B, not 25-A'], ['Public line', 'Signs read Reserved. Never the meeting’s name']], say: 'Guests for the lunch go to 25-B' },
  { id: 'd-prices', m: 'prices', title: 'Three price changes', kind: 'Quality standard', min: 1, levels: ['T10'], who: t => t.outlet === 'micro',
    steps: [['Labels', 'Swap three strips on each floor and photograph the rail'], ['Rule', 'Until a floor’s strips are confirmed, its kiosk charges the shelf price']], say: 'Sparkling water, the protein box and the chia pudding change price' },
  { id: 'd-soup', m: 'bistromenu', title: 'Today’s soup', kind: 'Menu revision', min: 1, levels: ['T05'], who: t => t.outlet === 'bistro',
    steps: [['Soup', 'White bean and kale'], ['Allergens', 'Milk and wheat, as before']], say: 'White bean and kale, finished with parmesan' },
  { id: 'd-exec', m: 'execmenu', title: 'Halibut plate', kind: 'Menu revision', min: 2, levels: ['T05', 'T09'], who: t => t.outlet === 'exec',
    steps: [['Dish', 'Halibut replaces salmon'], ['Allergens', 'Fish, milk and wheat, as before']], say: 'Halibut, brown butter, winter greens' },
];
/* cards done before 4 PM: [delta, person, hour] */
const SEED_TRAINED = [['d-reading', 'maya', 15.7], ['d-reading', 'jules', 15.8], ['d-lunch', 'vic', 14.6], ['d-lunch', 'dana', 14.9], ['d-soup', 'abel', 14.4], ['d-exec', 'fern', 14.5], ['d-exec', 'clara', 15.1], ['d-prices', 'kofi', 15.3]];

/* ---------- opening readiness: ten checks for each outlet. A gate cannot be outweighed by the rest ---------- */
const CHECKS = [
  ['menu', 'Menu and pricing', 'Current approved versions installed', true],
  ['screens', 'Digital displays', 'Correct content and operating schedule'],
  ['signage', 'Physical signage', 'Cards, table tents and labels installed'],
  ['culinary', 'Culinary readiness', 'Approved recipes and production available'],
  ['safety', 'Food safety', 'Required controls verified', true],
  ['allergen', 'Allergen integrity', 'Current information and procedures verified', true],
  ['assets', 'Physical assets', 'Equipment and display objects available'],
  ['team', 'Team readiness', 'Required training and skills confirmed'],
  ['visual', 'Visual merchandising', 'Installation matches approved standard'],
  ['guest', 'Guest experience', 'Space clean, accessible and welcoming'],
];
const QA_DOMAINS = [
  ['QA01', 'Information accuracy', 'Correct menus, prices and descriptions'], ['QA02', 'Food safety', 'Approved controls and recorded checks'], ['QA03', 'Allergen integrity', 'Verified ingredients and cross-contact procedures'],
  ['QA04', 'Recipe compliance', 'Approved formulation and technique'], ['QA05', 'Yield and portion', 'Expected against measured output'], ['QA06', 'Sensory quality', 'Taste, aroma, texture and appearance'],
  ['QA07', 'Visual merchandising', 'Approved product placement'], ['QA08', 'Physical condition', 'Cleanliness, damage and maintenance'], ['QA09', 'Brand integrity', 'Correct visual identity and materials'],
  ['QA10', 'Service execution', 'Timing, knowledge and hospitality'], ['QA11', 'Accessibility', 'Legibility, navigation and physical access'], ['QA12', 'Experience quality', 'Relevance, enjoyment and guest feedback'],
];
/* the fizz's components come with the morning delivery */
const DELIVERY = { at: 30 + 10 / 60, what: 'Pear purée and ginger syrup', for: 'fizz' };
/* the day's cadence, in hours of today's service day: [hour, what, who] */
const CADENCE = [[14, 'Next-day menus submitted', 'Culinary'], [15, 'Recipes, allergens and prices validated', 'Culinary and finance'], [15.5, 'Assets generated', 'Pocket Ops'],
  [16, 'The proof reviewed', 'Front of house'], [16.5, 'Changes approved', 'Front of house'], [17, 'Digital publication', 'Pocket Ops'], [29.5, 'Print and install', 'Opening shifts'], [30, 'Verified before opening', 'Opening managers']];
const PUBLISH_AT = 17, APPROVE_BY = 16.5;

/* ---------- the ledger ---------- */
Object.assign(EV, {
  'release.submitted': { group: 'publishing', carries: 'actor + thing + payload' },
  'release.validated': { group: 'publishing', carries: 'thing + payload', by: 'validation' },
  'proof.generated': { group: 'publishing', carries: 'payload', by: 'Pocket Ops' },
  'release.approved': { group: 'publishing', carries: 'actor + thing + payload' },
  'release.changed': { group: 'publishing', carries: 'actor + thing + payload' },
  'group.confirmed': { group: 'publishing', carries: 'actor + place + payload' },
  'release.published': { group: 'publishing', carries: 'actor + thing + payload' },
  'publication.delivered': { group: 'publishing', carries: 'place + thing + payload', by: 'signage service' },
  'publication.acknowledged': { group: 'publishing', carries: 'place + thing + payload', by: 'device' },
  'publication.verified': { group: 'publishing', carries: 'place + thing + payload', by: 'device' },
  'device.offline': { group: 'publishing', carries: 'place + payload', by: 'device service' },
  'print.queued': { group: 'print', carries: 'place + thing + payload', by: 'Pocket Ops' },
  'print.printed': { group: 'print', carries: 'place + thing + payload', by: 'print center' },
  'print.installed': { group: 'print', carries: 'actor + place + thing + payload' },
  'asset.allocated': { group: 'assets', carries: 'actor + thing + payload' },
  'training.completed': { group: 'training', carries: 'actor + thing + payload' },
  'skill.demonstrated': { group: 'training', carries: 'actor + thing + payload' },
  'delivery.received': { group: 'readiness', carries: 'place + payload', by: 'receiving' },
  'controls.recorded': { group: 'readiness', carries: 'actor + place + payload' },
  'floor.walked': { group: 'readiness', carries: 'actor + place' },
  'outlet.released': { group: 'readiness', carries: 'actor + place + payload' },
  'install.observed': { group: 'readiness', carries: 'place + thing + payload', by: 'vision' },
  'observation.resolved': { group: 'readiness', carries: 'actor + place + payload' },
});
const EV_GROUPS = ['identity', 'door', 'place', 'publishing', 'print', 'assets', 'training', 'readiness', 'correction'];

const PREF_DEFAULT = { home: 'ready', density: 'comfortable' };
