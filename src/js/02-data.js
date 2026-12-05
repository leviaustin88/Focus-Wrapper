/* ==========================================================================
   The sample venue, floor plan, staff, menu and event types.
   Everything here is sample data. No name, id or place below is in any Lilli register.
   ========================================================================== */

const APP = 'TABLESIDE';
const VENUE = { tenant: 'tnt_sample', node: 'NODE-HOS-000', name: 'Sample House', place: 'plc_house', service: 'Dinner' };
const ROOM_LIST = [
  { id: 'dining', place: 'plc_dining', name: 'Dining Room', vb: [100, 112], bar: 'Kitchen' },
  { id: 'garden', place: 'plc_garden', name: 'Garden Room', vb: [100, 106], bar: 'Bar' },
];
const ROOMS = {}; ROOM_LIST.forEach(r => ROOMS[r.id] = r);

/* id, seats, room, shape, x, y, r | w, h, zones, server, label */
const TABLE_LIST = [
  { id: '41', cap: 8, room: 'dining', shape: 'rect', x: 24, y: 16, w: 52, h: 12, zones: ['kitchen'], server: 'jordan', label: 'Long table' },
  { id: '11', cap: 2, room: 'dining', shape: 'round', x: 13, y: 44, r: 7, zones: ['window', 'quiet'], server: 'sam' },
  { id: '12', cap: 2, room: 'dining', shape: 'round', x: 13, y: 60, r: 7, zones: ['window'], server: 'sam' },
  { id: '13', cap: 2, room: 'dining', shape: 'round', x: 13, y: 76, r: 7, zones: ['window'], server: 'sam' },
  { id: '14', cap: 2, room: 'dining', shape: 'round', x: 13, y: 92, r: 7, zones: ['window', 'quiet'], server: 'sam' },
  { id: '21', cap: 4, room: 'dining', shape: 'round', x: 38, y: 48, r: 8.6, zones: ['kitchen'], server: 'sam' },
  { id: '22', cap: 4, room: 'dining', shape: 'round', x: 62, y: 48, r: 8.6, zones: ['kitchen'], server: 'sam' },
  { id: '23', cap: 4, room: 'dining', shape: 'round', x: 38, y: 74, r: 8.6, zones: [], server: 'jordan' },
  { id: '24', cap: 4, room: 'dining', shape: 'round', x: 62, y: 74, r: 8.6, zones: [], server: 'jordan' },
  { id: '31', cap: 6, room: 'dining', shape: 'rect', x: 81, y: 37, w: 13, h: 22, zones: ['booth', 'quiet'], server: 'jordan' },
  { id: '32', cap: 6, room: 'dining', shape: 'rect', x: 81, y: 65, w: 13, h: 22, zones: ['booth', 'quiet'], server: 'jordan' },
  { id: '51', cap: 2, room: 'garden', shape: 'round', x: 20, y: 34, r: 7, zones: ['garden'], server: 'riley' },
  { id: '52', cap: 2, room: 'garden', shape: 'round', x: 50, y: 34, r: 7, zones: ['garden'], server: 'riley' },
  { id: '53', cap: 2, room: 'garden', shape: 'round', x: 80, y: 34, r: 7, zones: ['garden', 'quiet'], server: 'riley' },
  { id: '61', cap: 4, room: 'garden', shape: 'round', x: 30, y: 59, r: 8.6, zones: ['garden'], server: 'riley' },
  { id: '62', cap: 4, room: 'garden', shape: 'round', x: 70, y: 59, r: 8.6, zones: ['garden'], server: 'riley' },
  { id: '71', cap: 6, room: 'garden', shape: 'rect', x: 30, y: 79, w: 40, h: 12, zones: ['garden'], server: 'riley', label: 'Garden table' },
];
const TABLES = {}; TABLE_LIST.forEach(t => TABLES[t.id] = t);
const tablePlace = id => `${ROOMS[TABLES[id].room].place}.t${id}`;       // child place, e.g. plc_dining.t22

const STAFF = {
  alex: { name: 'Alex Rivera', role: 'Maître d’', home: 'book', level: 'manager' },
  sam: { name: 'Sam Patel', role: 'Server · Dining Room', home: 'floor', level: 'associate' },
  jordan: { name: 'Jordan Lee', role: 'Captain · Dining Room', home: 'floor', level: 'lead' },
  riley: { name: 'Riley Chen', role: 'Server · Garden Room', home: 'floor', level: 'associate' },
  noor: { name: 'Noor Haddad', role: 'General manager', home: 'book', level: 'gm' },
  dana: { name: 'Dana Whitfield', role: 'Operator', home: 'book', level: 'admin' },
};
(() => { const rng = mulberry32(55501); Object.values(STAFF).forEach(s => { s.quid = quidDemo(rng); s.pid = actorIdFor(s.quid); }); })();
const PRINTERS = ['Host stand', 'Kitchen pass', 'Bar', 'Expo'];

/* ---------- service rules ---------- */
const SERVICE = { open: 17 * 60, lastSeat: 21 * 60 + 45, close: 23 * 60, slot: 15 };
const turnFor = party => party <= 2 ? 90 : party <= 4 ? 105 : party <= 6 ? 120 : 150;      // minutes at the table
const OCCASIONS = ['Birthday', 'Anniversary', 'Celebration', 'Business', 'Date night'];
const SEATING = [['window', 'Window'], ['booth', 'Booth'], ['kitchen', 'Kitchen view'], ['garden', 'Garden'], ['quiet', 'Quiet']];
const SEATING_NAME = Object.fromEntries(SEATING);
const DIETS = ['Plant-based', 'Vegetarian', 'Gluten-free', 'Pescatarian', 'Zero-proof'];
const TAGS = ['Regular', 'VIP', 'Industry', 'Press'];
const TAX = 0.08875;
const COURSES = ['Drinks', 'First', 'Main', 'Dessert'];
const COURSE_SHORT = ['DRK', '1ST', 'MAIN', 'DSRT'];
const ALLERGENS = ['Wheat', 'Milk', 'Eggs', 'Sesame', 'Soy', 'Shellfish', 'Fin Fish', 'Peanuts', 'Tree Nuts', 'Coconut'];
const ALLERGENS_BEV = ['Tree Nuts', 'Coconut', 'Soy', 'Milk'];
const REQ_FOOD = ['On the side', 'No salt', 'Extra crispy', 'No onion', 'Split plate', 'Rush'];
const REQ_BEV = ['Extra hot', 'Half caf', 'Decaf', 'To go', 'Lemon', 'Neat'];

/* ---------- steps of service: the house standard ----------
   One written standard every table runs on. win = minutes allowed, counted from `from`. Every window is the
   house's to set. who = the role that owns the step. Steps for a course nobody ordered are skipped, not missed. */
const STEPS = [
  { id: 'greet', n: 'Seat, present menus, pour water', win: 1, from: 'seating', who: 'Server', tip: 'Assist with seating. Water inside a minute.' },
  { id: 'drinks', n: 'Offer beverages, take the order', win: 3, from: 'seating', who: 'Server', go: 'order', tip: 'Present the options. Guide, do not overwhelm.' },
  { id: 'pour', n: 'Serve beverages', win: 5, from: 'the order', who: 'Server', tip: 'From the right, by seat. Nobody is asked who ordered what.' },
  { id: 'order', n: 'Take the food order', win: 12, from: 'seating', who: 'Server', go: 'order', tip: 'With clarity. Confirm dietary preferences and timing needs. Enter it accurately.' },
  { id: 'first', n: 'Deliver the first course', win: 10, from: 'firing', who: 'Runner', tip: 'From the correct side. Announce each item. The whole table lands together.' },
  { id: 'back1', n: 'Maintain the table', win: 2, from: 'landing', who: 'Server', tip: 'Monitor discreetly. Refill water, manage crumbs, keep the flow.' },
  { id: 'clear1', n: 'Clear, from the right', win: 18, from: 'landing', who: 'Busser', tip: 'Only when all guests are finished. Reset flatware for the next course.' },
  { id: 'main', n: 'Deliver the main course', win: 14, from: 'firing', who: 'Runner', tip: 'From the correct side. Announce each item.' },
  { id: 'back2', n: 'Maintain the table', win: 2, from: 'landing', who: 'Server', tip: 'Monitor discreetly. Refill water, keep the flow.' },
  { id: 'clear2', n: 'Clear and crumb', win: 22, from: 'landing', who: 'Busser', tip: 'From the right, only when all are finished.' },
  { id: 'sweet', n: 'Present dessert, offer coffee or tea', win: 3, from: 'clearing', who: 'Server' },
  { id: 'dessert', n: 'Serve dessert and coffee', win: 8, from: 'firing', who: 'Runner' },
  { id: 'check', n: 'Present the check', win: 2, from: 'the ask', who: 'Server', go: 'check', tip: 'Discreetly, and only on request.' },
  { id: 'pay', n: 'Take payment', win: 3, from: 'presenting', who: 'Server', go: 'check', tip: 'At the table. The card stays in sight.' },
  { id: 'farewell', n: 'Thank them sincerely, invite them back', win: null, from: 'payment', who: 'Host' },
  { id: 'reset', n: 'Reset the table', win: 4, from: 'leaving', who: 'Busser' },
];
const STEP = Object.fromEntries(STEPS.map(s => [s.id, s]));

/* ---------- TABLESIDE PRO: seats, operation types, every service type ----------
   A service type is a written standard: its door step, its steps, its pre-shift, its numbers. The two table-service
   types run live on the floor (beats = [name, minutes, detail] per step). The rest are run sheets ([step, when, who, detail]).
   "card" marks a standard taken from the operator's own cards. The others are drafts for operators to correct.          */
const LEVELS = { admin: 'Admin seat', gm: 'GM seat', manager: 'Manager seat', lead: 'Team lead', associate: 'Associate' };
const CAN = {
  pro: ['admin', 'gm', 'manager'], approve: ['admin', 'gm', 'manager'], standard: ['admin', 'gm'], rooms: ['admin', 'gm'],
  team: ['admin', 'gm'], staff: ['admin', 'gm', 'manager'], vendors: ['admin', 'gm'], payroll: ['admin', 'gm'], seats: ['admin'],
  /* on the floor tonight: who sees the asked-twice count, who marks an item sold out, who is asked to take a table */
  twice: ['admin', 'gm', 'manager'], soldout: ['admin', 'gm', 'manager', 'lead'], handoff: ['admin', 'gm', 'manager', 'lead'],
};
const CAN_LABEL = [['approve', 'Approve the room before opening'], ['staff', 'Mark someone off, and see the schedule refill'], ['standard', 'Change a step window or the kitchen pace'], ['rooms', 'Choose the service a room runs'], ['vendors', 'Add a vendor'], ['payroll', 'See payroll figures'], ['seats', 'Assign seats']];
const OP_TYPES = [
  ['single', 'Single unit', ['alacarte', 'counter', 'lounge'], ['brunch', 'lunch', 'dinner']],
  ['multi', 'Multi-unit', ['alacarte', 'counter', 'lounge', 'event'], ['brunch', 'lunch', 'dinner']],
  ['campus', 'Campus or corporate dining', ['alacarte', 'edr', 'meeting', 'event', 'onfloor', 'counter', 'coffee', 'market', 'lounge'], ['breakfast', 'lunch', 'afternoon', 'dinner']],
  ['hotel', 'Hotel or resort', ['alacarte', 'edr', 'meeting', 'event', 'lounge', 'coffee', 'market'], ['breakfast', 'brunch', 'lunch', 'afternoon', 'dinner', 'late']],
  ['club', 'Private or members club', ['alacarte', 'edr', 'event', 'lounge'], ['brunch', 'lunch', 'dinner', 'late']],
  ['pub', 'Pub or late-night bar', ['lounge', 'alacarte', 'counter'], ['brunch', 'lunch', 'afternoon', 'dinner', 'late']],
  ['allday', 'Around the clock', ['counter', 'coffee', 'market'], ['breakfast', 'brunch', 'lunch', 'afternoon', 'dinner', 'late']],
  ['health', 'Healthcare', ['counter', 'coffee', 'market', 'onfloor'], ['breakfast', 'lunch', 'afternoon', 'dinner', 'late']],
  ['edu', 'Education', ['counter', 'coffee', 'market', 'event'], ['breakfast', 'lunch', 'dinner']],
  ['venue', 'Stadium or venue', ['counter', 'lounge', 'event', 'market'], ['afternoon', 'dinner', 'late']],
];
/* The meal periods, universal: together they cover the whole service day, 5:00 AM to 5:00 AM. Each runs until the next begins.
   A house opens the ones it serves. Minutes are counted from the midnight that opens the service day, so late night ends at 1740, 5:00 AM. */
const PERIODS = [['breakfast', 'Breakfast', 300], ['brunch', 'Brunch', 600], ['lunch', 'Lunch', 660], ['afternoon', 'Afternoon', 900], ['dinner', 'Dinner', 1020], ['late', 'Late night', 1380]];
const PERIOD_END = 1740;
/* A program runs over chosen hours with its own specials, and its own look: a theme change, not only a menu change. */
const PROGRAMS = [{ id: 'noshnom', n: 'Noshnom LATENIGHT', line: 'Late night and happy hour, with their own menu and their own look.', look: 'beyond',
  hours: [['Happy hour', 960, 1080], ['Late night', 1380, 1740]], specials: { sspritz: 7, spetnat: 9, saioli: 6, olives: 5, oysters: 18, lnburger: 13 } },
  { id: 'midbrunch', n: 'Midweek brunch', line: 'Brunch, limited, Monday to Friday, with its own prices. Weekends run the full brunch.', look: null, days: [1, 2, 3, 4, 5],
  hours: [['Brunch', 600, 660]], specials: { ftoast: 12, avotoast: 11, granola: 8 } }];
const CUES = [['Timing', 'Anticipate needs. Act before being asked. Protect the flow of the guest experience.'], ['Awareness', 'Stay aware of the room at all times. See it. Own it. Solve it.'], ['Presence', 'Be calm, confident and approachable. Your energy sets the tone.'], ['Discretion', 'Conversations stay at the table. Respect privacy and confidentiality.'], ['Excellence', 'Execute the details with pride. Consistency builds trust.']];
const PRE_GENERIC = ['Space walked from the guest’s side', 'Stations stocked and tested', 'Menus, labels and allergen notes current', 'Team briefed on the day and its guests', 'Manager approval before opening'];
/* Every guest journey has at least three points: the door, the arrival and experience, and the exit.
   The door is a checkpoint: the QUID scanned on arrival, with a human greeting. The host then greets properly. */
const JOURNEY = [['door', 'Door', 'A checkpoint on arrival: the QUID scanned, with a human greeting'], ['exp', 'Arrival and experience', 'The host’s proper welcome, and every touchpoint after it'], ['exit', 'Exit', 'The farewell, and the way out']];
const CHECKPOINT = ['Checkpoint', 'On arrival', 'Door', 'A check at the door, with a human greeting: the QUID scanned, or the reservation or the party’s host confirmed. A checkpoint, not the welcome.'];
/* The door policy: an open door names every walk-in party's host at the door; a members club admits members by QUID, and their guests with them. */
const DOOR_POLICY = [['open', 'Open door', 'Walk-ins welcome. The person hosting is named at the door, or their QUID scanned'], ['members', 'Members club', 'Members enter by QUID, and their guests with them. Bookings are made by members']];
const SERVICE_TYPES = [
  { id: 'alacarte', n: 'À la carte dining', where: 'Dining rooms, conference center dining', card: 1, line: 'Seamless. Intentional. Memorable.',
    door: ['Welcome', '30 seconds from the door', 'Host', 'A warm welcome. Confirm the reservation. Escort to the table, never point.'], beats: {},
    pre: [
      ['Full space walkthrough', ['Entire room assessed from the guest’s perspective', 'Tables aligned, chairs squared, spacing consistent', 'Lighting checked: no flicker, balanced tone', 'Temperature set', 'Floors, walls and touchpoints clean']],
      ['Table setting precision', ['Linens pressed, centered, wrinkle-free', 'Glassware polished, placed consistently', 'Flatware aligned: uniform spacing and direction', 'Napkins folded identically across all tables', 'Chairs pushed in uniformly']],
      ['Station readiness', ['Trays polished, lined if required', 'Flatware and glassware backups', 'Beverage tools: wine keys, pens, lighters', 'Coffee and tea stations set and tested', 'Water stations filled and staged']],
      ['Menu and system alignment', ['Menus printed, clean and current', 'Point of sale tested and logged in', 'Specials reviewed and understood', 'Modifiers confirmed and active', 'Dietary and allergy notes reviewed']],
      ['Team alignment', ['Menu walkthrough: ingredients and execution', 'VIP guests and preferences reviewed', 'Service pacing expectations defined', 'Room assignments and zones confirmed', 'Communication protocol reinforced']],
      ['Final room reset', ['All tables guest-ready at the same moment', 'No partial setups', 'No visible staging clutter']],
    ],
    room: [['Two-top', '24 to 30 inches between tables. Symmetrical place settings. Shared water point centered.'], ['Four-top', 'Square or rectangular alignment. Equal spacing on all sides. A centerpiece is optional, low profile only.'], ['Six-top and executive', 'Head of table defined. Service access points kept. No reaching across guests.'],
      ['Service stations', 'Off guest sightlines, within 10 to 15 steps of every table. Glassware at eye level, flatware and tools in the working zone, linens below.'], ['Beverage and coffee', 'Left to right: cups, urns, milks labeled, sweeteners, stir sticks. Everything flows in one direction.'], ['Water station', 'Ice bin covered. Still water front-facing. Sparkling separated. Backup below.'], ['Server zones', 'Each server owns defined tables. Six to eight tables at most. No floating unless directed.']] },
  { id: 'edr', n: 'Executive dining', where: 'Executive dining rooms, private dining', card: 1, line: 'Anticipation over reaction. Presence without intrusion.',
    door: ['Arrival', 'Acknowledge within 3 seconds', 'Host', 'Eye contact, a composed greeting. Confirm the reservation, room and host. Escort with intention.'],
    beats: { greet: ['Seat, napkin, still or sparkling', 1, 'Pull the chair when appropriate. Offer water at once.'], drinks: ['Take the beverage order', 2, 'Offer direct recommendations. Start coffee or tea if the meeting calls for it.'],
      pour: ['Serve beverages', 4, 'From the right, silently and cleanly.'], order: ['Guide the menu, take the order', 10, 'Ask how much time they have. Repeat allergies back. Confirm coursed or expedited.'],
      first: ['Deliver the first course', 10, 'All plates together. Food from the left. No auctioning of food.'], back1: ['Two minutes or two bites', 2, 'Observe before asking. Resolve anything at once.'],
      main: ['Deliver the main course', 14, 'All plates together. Announce each dish with confidence.'], back2: ['Two minutes or two bites', 2, 'Observe before asking.'],
      check: ['Present the check, if there is one', 2, 'Confirm host and billing. Often not required.'], farewell: ['Thank them by name', null, 'We look forward to welcoming you back. Hold the door.'], reset: ['Reset, and log what you learned', 4, 'Preferences, issues, what to remember for this host.'] },
    pre: [['Before the room opens', ['Full room reset: tables aligned, chairs squared, linens perfect', 'Place settings polished and consistent', 'Point of sale checked, menus current, specials confirmed', 'Dietary and allergy notes reviewed', 'Stations stocked: trays, service ware, coffee, water', 'Team aligned on menu, VIP guests and pacing']]] },
  { id: 'meeting', n: 'Meeting service', where: 'Conference rooms', line: 'Set before they arrive. Silent while they work.',
    run: [['Room set and checked', '30 minutes before start', 'Captain', 'Tables aligned, temperature set, the room seen from the host’s chair.'], ['Beverage station live', '15 minutes before start', 'Attendant', 'Coffee, tea and water, flowing in one direction.'], ['Host greeted', 'On arrival', 'Captain', 'Confirm timing, breaks and anything that changed.'],
      ['Silent service', 'During the meeting', 'Attendant', 'Enter only at the agreed moments. Refresh without interrupting.'], ['Break refresh', '5 minutes before each break', 'Attendant', 'Clear, restock, replace glassware.'], ['Meal service', 'At the agreed time', 'Team', 'Dietary plates named and placed by seat.'],
      ['Close and clear', '10 minutes after the end', 'Attendant', 'Clear, reset, hand the room back.'], ['Recap', 'Same day', 'Captain', 'What changed, and what to remember for this host.']] },
  { id: 'event', n: 'Catered events and receptions', where: 'Event floors, terraces', line: 'The order is the promise.',
    run: [['Event order reviewed', 'The day before', 'Captain', 'Counts, timing, dietary needs, the host’s name.'], ['Setup complete', '30 minutes before doors', 'Team', 'Stations dressed, bars stocked, nothing staged in sight.'], ['Team briefing', '20 minutes before doors', 'Captain', 'Zones, timings, who speaks to the host.'],
      ['Doors', 'On time', 'Team', 'Every guest acknowledged on entry.'], ['Replenish', 'Before a display falls below half', 'Attendant', 'A display never looks picked over.'], ['Dietary plates', 'With the course', 'Runner', 'Named, and delivered to the person.'],
      ['Close', 'At the agreed time', 'Captain', 'Last call offered quietly. The host is thanked.'], ['Breakdown and recap', 'Within 45 minutes', 'Team', 'The room returned. Notes logged.']] },
  { id: 'onfloor', n: 'On-floor catering', where: 'Offices and floors', line: 'On time, labeled, and gone without a trace.',
    run: [['Order confirmed', 'By 2 PM the day before', 'Coordinator', 'Count, location, contact, dietary needs.'], ['Packed and checked', 'Before leaving the kitchen', 'Attendant', 'Checked against the order, line by line.'], ['Delivered and set', '15 minutes before start', 'Attendant', 'Set as pictured. Every item labeled with allergens.'],
      ['Contact acknowledged', 'At setup', 'Attendant', 'One sentence: what is here, and when it will be collected.'], ['Check in once', 'Midway through', 'Attendant', 'A quiet look: replenish, tidy, one word with the contact.'], ['Pickup', 'At the agreed time', 'Attendant', 'The space left cleaner than it was found.']] },
  { id: 'counter', n: 'Café and counter', where: 'Cafés, bistros, delis', line: 'Seen at once. Served by name.',
    run: [['Acknowledge', 'Within 30 seconds', 'Counter', 'Eye contact, even mid-task.'], ['Take the order', 'At their turn', 'Counter', 'Repeat it back. Ask about allergies when it matters.'], ['Make it', 'Within the posted time', 'Line', 'Made to the card, every time.'],
      ['Hand off', 'By name', 'Counter', 'Never called out as a number when a name is known.'], ['Keep the counter', 'Continuously', 'All', 'Wiped, stocked, nothing empty in sight.']] },
  { id: 'coffee', n: 'Coffee bar', where: 'Lobby and floor coffee bars', line: 'A ritual, not a queue.',
    run: [['Greet', 'Within 30 seconds', 'Barista', 'A regular’s order is remembered.'], ['Call it back', 'At the order', 'Barista', 'Size, milk, temperature.'], ['Make and hand off', 'Within 4 minutes', 'Barista', 'By name, handle toward the guest.'], ['Keep the bar', 'Continuously', 'Barista', 'Milks labeled, left to right, nothing crossing.']] },
  { id: 'market', n: 'Marketplace and micro market', where: 'Grab and go, unattended markets', line: 'Full, fresh and easy to read.',
    run: [['Open stocked and faced', 'Before the first guest', 'Attendant', 'Every facing full and forward.'], ['Scan to enter', 'On arrival', 'Guest', 'The QUID opens the market. Anyone on the floor says hello.'], ['Freshness check', 'Each daypart', 'Attendant', 'Dates checked, anything short pulled.'], ['Temperature log', 'Each daypart', 'Attendant', 'Recorded, not assumed.'], ['Replenish', 'Before a facing falls below half', 'Attendant', 'Core items never run out.'], ['Scan out and pay', 'On leaving', 'Guest', 'The QUID pays. Nothing is rung up by hand.'], ['Close and log', 'At close', 'Attendant', 'What was pulled is written down.']] },
  { id: 'lounge', n: 'Bar and lounge', where: 'Bars, lounges, terraces', line: 'Unhurried, never unattended.',
    run: [['Acknowledge', 'Within 30 seconds', 'Bartender', 'A nod is enough when hands are full.'], ['Water and menu', 'Within 1 minute', 'Server', 'Before they ask.'], ['Take the order', 'At their pace', 'Server', 'Recommend once, then listen.'], ['Serve', 'Within 5 minutes', 'Bartender', 'From the right, on a napkin.'],
      ['Next round', 'When a glass is a third full', 'Server', 'Offered once, quietly.'], ['Check on request', '2 minutes from the ask', 'Server', 'Never presented unasked.'], ['Farewell', 'Their pace', 'All', 'Thanked, and invited back.']] },
];
// Where each point of a run of service falls: before the guests, at the door, in the experience, at the exit, or after.
const RUN_PHASE = { meeting: ['before', 'before', 'door', 'exp', 'exp', 'exp', 'exit', 'after'], event: ['before', 'before', 'before', 'door', 'exp', 'exp', 'exit', 'after'],
  onfloor: ['before', 'before', 'before', 'door', 'exp', 'exit'], counter: ['door', 'exp', 'exp', 'exit', 'exp'], coffee: ['door', 'exp', 'exit', 'exp'],
  market: ['before', 'door', 'exp', 'exp', 'exp', 'exit', 'after'], lounge: ['door', 'exp', 'exp', 'exp', 'exp', 'exp', 'exit'] };
const SVC = Object.fromEntries(SERVICE_TYPES.map(s => [s.id, s]));
const LIVE_SVC = SERVICE_TYPES.filter(s => s.beats).map(s => s.id);
/* styles a person may wear. Daylight is the Lilli Lab pearl; the rest follow the brand sources named in styles.css */
const LOOKS = [['auto', 'Follow the device'], ['day', 'Daylight'], ['pearl', 'Black Pearl'], ['beyond', 'Beyond'], ['mariana', 'Mariana'], ['chromium', 'Chromium'], ['nacre', 'Nacre'], ['papyrus', 'Papyrus'], ['oldmoney', 'Old Money'], ['ivory', 'Ivory & Champagne']];
const VENDOR_CATS = ['Produce', 'Dairy and eggs', 'Fish', 'Bakery', 'Wine and spirits', 'Coffee and tea', 'Linen', 'Other'];
/* what a guest asked for, and how long the house gives itself to bring it */
const PROMISES = { water: ['Water', 2], bread: ['Bread', 3], answer: ['An answer', 5], manager: ['A manager', 5] };

/* ---------- modifiers: option = [name, price, allergens] ---------- */
const MILKS = [['Oat'], ['Almond', 0, ['Tree Nuts']], ['Coconut', 0, ['Coconut']], ['Soy', 0, ['Soy']], ['Dairy', 0, ['Milk']]];
const G = {
  ice: { n: 'Ice', t: 'one', o: [['Regular ice'], ['Light ice'], ['No ice']] },
  milk: { n: 'Milk', t: 'one', req: 1, o: MILKS },
  milkOpt: { n: 'Milk', t: 'one', o: MILKS },
  syrup: { n: 'Syrup', t: 'many', o: [['Vanilla', .75], ['Cardamom', .75], ['Mocha', .75], ['Hazelnut', .75, ['Tree Nuts']]] },
  tea: { n: 'Tea', t: 'one', req: 1, o: [['Garden mint'], ['Green'], ['Earl Grey'], ['Chamomile'], ['Breakfast']] },
  water: { n: 'Water', t: 'one', req: 1, o: [['Still'], ['Sparkling']] },
  juice: { n: 'Juice', t: 'one', req: 1, o: [['Green'], ['Beet and citrus'], ['Carrot and ginger']] },
  kombucha: { n: 'Flavor', t: 'one', req: 1, o: [['Ginger and turmeric'], ['Hibiscus'], ['Jun']] },
  pour: { n: 'Pour', t: 'one', req: 1, o: [['Glass'], ['Carafe', 26], ['Bottle', 48]] },
  spirit: { n: 'Spirit', t: 'one', req: 1, o: [['Gin'], ['Vodka']] },
  garnish: { n: 'Garnish', t: 'one', o: [['Twist'], ['Olive'], ['Dirty']] },
  sear: { n: 'Sear', t: 'one', req: 1, o: [['Light sear'], ['Classic'], ['Hard char']] },
  side: { n: 'Side', t: 'one', req: 1, o: [['Frites'], ['Sub greens'], ['Frites + greens', 6]] },
  sideG: { n: 'Side', t: 'one', req: 1, o: [['Market greens'], ['Sub frites'], ['Greens + frites', 6]] },
  sauce: { n: 'Sauce', t: 'one', req: 1, o: [['Romesco', 0, ['Tree Nuts']], ['Chimichurri'], ['Tahini and lemon', 0, ['Sesame']]] },
  prep: { n: 'Preparation', t: 'one', req: 1, o: [['Grilled'], ['Pan-roasted']] },
  protein: { n: 'Add', t: 'many', o: [['Crispy chickpeas', 4], ['Smoked tofu', 6, ['Soy']], ['Day-boat fish', 14, ['Fin Fish']]] },
  tartine: { n: 'Add', t: 'many', o: [['Avocado', 3], ['Soft egg', 3, ['Eggs']], ['Smoked trout', 7, ['Fin Fish']]] },
  bread: { n: 'Bread', t: 'one', req: 1, o: [['Sourdough', 0, ['Wheat']], ['Seeded rye', 0, ['Wheat', 'Sesame']], ['Gluten-free', 2]] },
  truffle: { n: 'Add', t: 'many', o: [['Shaved truffle', 9], ['Extra mushrooms', 5]] },
  cheese: { n: 'Cheese', t: 'one', req: 1, o: [['Cashew cheddar', 0, ['Tree Nuts']], ['Aged cheddar', 0, ['Milk']], ['No cheese']] },
  pairing: { n: 'Pairing', t: 'one', req: 1, o: [['No pairing'], ['Wine pairing', 55], ['Zero-proof pairing', 35]] },
  sorbet: { n: 'Flavor', t: 'one', req: 1, o: [['Lemon verbena'], ['Raspberry'], ['Coconut and lime', 0, ['Coconut']]] },
};

/* ---------- menu (sample; c = default course) ---------- */
const MENU = [
  { id: 'zero', n: 'Zero-proof', bev: 1, c: 0, when: 'all', sections: [
    { n: 'Zero-proof', items: [
      { id: 'gspritz', n: 'Garden Spritz', p: 12, g: ['ice'] },
      { id: 'verjus', n: 'Verjus Tonic', p: 11, g: ['ice'] },
      { id: 'kombucha', n: 'House Kombucha', p: 8, g: ['kombucha'] },
      { id: 'juice', n: 'Cold-Pressed Juice', p: 9, g: ['juice'] },
      { id: 'nalager', n: 'Zero Lager', p: 8, al: ['Wheat'] },
    ] },
    { n: 'Water', items: [{ id: 'water', n: 'House Water', p: 4, g: ['water'] }] },
  ] },
  { id: 'coffee', n: 'Coffee', bev: 1, c: 0, when: 'all', sections: [
    { n: 'Coffee', items: [
      { id: 'drip', n: 'Drip Coffee', p: 4.5, g: ['milkOpt'] },
      { id: 'latte', n: 'Latte', p: 6, g: ['milk', 'syrup'] },
      { id: 'capp', n: 'Cappuccino', p: 6, g: ['milk', 'syrup'] },
      { id: 'espr', n: 'Espresso', p: 4 },
      { id: 'icedc', n: 'Iced Coffee', p: 5.5, g: ['milkOpt', 'syrup', 'ice'] },
    ] },
    { n: 'Tea', items: [
      { id: 'htea', n: 'Hot Tea', p: 5, g: ['tea'] },
      { id: 'itea', n: 'Iced Tea', p: 5, g: ['ice'] },
    ] },
  ] },
  { id: 'wine', n: 'Wine', bev: 1, c: 0, when: 'all', sections: [
    { n: 'Wine', items: [
      { id: 'petnat', n: 'Pét-Nat', p: 15, g: ['pour'] },
      { id: 'skin', n: 'Skin-Contact White', p: 16, g: ['pour'] },
      { id: 'red', n: 'Chilled Red', p: 16, g: ['pour'] },
      { id: 'rose', n: 'Rosé', p: 14, g: ['pour'] },
    ] },
    { n: 'Spirits', items: [
      { id: 'oldf', n: 'Old Fashioned', p: 17 },
      { id: 'martini', n: 'Martini', p: 18, g: ['spirit', 'garnish'] },
      { id: 'negroni', n: 'Negroni', p: 17 },
    ] },
    { n: 'Beer', items: [{ id: 'lager', n: 'House Lager', p: 9, al: ['Wheat'] }] },
  ] },
  { id: 'first', n: 'First', c: 1, when: ['lunch', 'dinner'], sections: [{ n: 'To begin', items: [
    { id: 'bread', n: 'Bread and Olive Oil', p: 8, g: ['bread'] },
    { id: 'oysters', n: 'Chilled Oysters (6)', p: 24, al: ['Shellfish'] },
    { id: 'scallops', n: 'Seared Oyster Mushrooms', p: 16, al: ['Soy'] },
    { id: 'caesar', n: 'Kelp Caesar', p: 15, g: ['protein'], al: ['Wheat'] },
    { id: 'tartine', n: 'Heirloom Tomato Tartine', p: 14, g: ['tartine'], al: ['Wheat'] },
    { id: 'crudo', n: 'Citrus Crudo', p: 18, al: ['Fin Fish', 'Sesame'] },
    { id: 'soup', n: 'Soup of the Day', p: 11 },
  ] }] },
  { id: 'main', n: 'Main', c: 2, when: ['lunch', 'dinner'], sections: [{ n: 'From the kitchen', items: [
    { id: 'lions', n: 'Lion’s Mane Steak Frites', p: 32, g: ['sear', 'side'] },
    { id: 'cauli', n: 'Roasted Cauliflower', p: 27, g: ['sauce'] },
    { id: 'risotto', n: 'Wild Mushroom Risotto', p: 26, g: ['truffle'] },
    { id: 'fish', n: 'Day-Boat Fish', p: 34, g: ['prep', 'sideG'], al: ['Fin Fish'] },
    { id: 'moules', n: 'Moules Frites', p: 28, al: ['Shellfish'] },
    { id: 'burger', n: 'Garden Burger', p: 22, g: ['cheese', 'side'], al: ['Wheat', 'Sesame'] },
    { id: 'tasting', n: 'Tasting Menu', p: 95, g: ['pairing'] },
  ] }] },
  { id: 'sides', n: 'Sides', c: 2, when: ['lunch', 'dinner', 'late'], sections: [{ n: 'Sides', items: [
    { id: 'frites', n: 'Frites', p: 6 },
    { id: 'greens', n: 'Market Greens', p: 6 },
    { id: 'broc', n: 'Charred Broccolini', p: 8 },
    { id: 'roots', n: 'Roasted Roots', p: 8 },
  ] }] },
  { id: 'sweet', n: 'Sweet', c: 3, when: ['lunch', 'dinner', 'late'], sections: [{ n: 'To finish', items: [
    { id: 'cake', n: 'Olive Oil Cake', p: 11, al: ['Wheat', 'Eggs'] },
    { id: 'pot', n: 'Chocolate Pot de Crème', p: 12, al: ['Coconut'] },
    { id: 'sorbet', n: 'Seasonal Sorbet', p: 9, g: ['sorbet'] },
    { id: 'cheese', n: 'Cheese Plate', p: 18, al: ['Milk', 'Tree Nuts', 'Wheat'] },
  ] }] },
  { id: 'brunch', n: 'Brunch', c: 2, when: ['brunch'], sections: [{ n: 'Weekends, and a few midweek', items: [
    { id: 'shakshuka', n: 'Shakshuka', p: 17, al: ['Eggs'] },
    { id: 'benedict', n: 'Mushroom Benedict', p: 18, al: ['Eggs', 'Wheat', 'Milk'] },
    { id: 'ftoast', n: 'Brioche French Toast', p: 16, al: ['Wheat', 'Eggs', 'Milk'], mid: 1 },
    { id: 'avotoast', n: 'Avocado Toast', p: 14, al: ['Wheat'], mid: 1 },
    { id: 'granola', n: 'Granola and Yogurt', p: 11, al: ['Milk', 'Tree Nuts'], mid: 1 },
    { id: 'mimosa', n: 'Mimosa', p: 12, bev: 1, c: 0 },
  ] }] },
  { id: 'late', n: 'Late night', c: 2, when: ['late'], sections: [{ n: 'After eleven', items: [
    { id: 'lnburger', n: 'Late Night Smash Burger', p: 16, al: ['Wheat', 'Milk'] },
    { id: 'lncheese', n: 'Grilled Cheese and Tomato Soup', p: 13, al: ['Wheat', 'Milk'] },
    { id: 'lnnoodle', n: 'Midnight Noodles', p: 14, al: ['Wheat', 'Soy', 'Sesame'] },
  ] }] },
  { id: 'bar', n: 'Bar', c: 1, when: 'all', sections: [
    { n: 'Pours', items: [
      { id: 'sspritz', n: 'Garden Spritz', p: 9, bev: 1, c: 0, g: ['ice'] },
      { id: 'spetnat', n: 'Pét-Nat', p: 11, bev: 1, c: 0 },
    ] },
    { n: 'Bites', items: [
      { id: 'saioli', n: 'Frites and Aïoli', p: 8, al: ['Eggs'] },
      { id: 'olives', n: 'Marinated Olives', p: 7 },
      { id: 'toast', n: 'Mushroom Toast', p: 10, al: ['Wheat'] },
    ] },
  ] },
];
const ITEMS = {};
MENU.forEach(c => c.sections.forEach(s => s.items.forEach(i => {
  i.cat = c.id; i.when = c.when || 'all'; i.bev = i.bev ?? c.bev ?? 0; i.c = i.c ?? c.c; i.g = i.g || []; i.al = i.al || []; ITEMS[i.id] = i;
})));
const optOf = (iid, groupName, optName) => {
  for (const k of ITEMS[iid].g) if (G[k].n === groupName) { const o = G[k].o.find(x => x[0] === optName); if (o) return o; }
  return null;
};

/* ---------- event types: object.verb, past tense ----------
   The hospitality group (reservation, waitlist, order, check) is this app's proposal for a dining room.
   Each type says who the actor is and what else the event carries.                                        */
const EV = {
  'invitation.issued': { group: 'identity', carries: 'actor (inviter) + place' },
  'invitation.accepted': { group: 'identity', carries: 'actor (new person)' },
  'quid.issued': { group: 'identity', carries: 'actor', by: 'id layer' },
  'person.identified': { group: 'identity', carries: 'actor' },
  'person.merged': { group: 'identity', carries: 'actor', by: 'id layer' },
  'door.entered': { group: 'door', carries: 'actor + place' },
  'door.refused': { group: 'door', carries: 'place' },
  'session.started': { group: 'door', carries: 'actor + place' },
  'session.ended': { group: 'door', carries: 'actor' },
  'preference.captured': { group: 'preference', carries: 'actor + payload' },
  'place.registered': { group: 'place', carries: 'place', by: 'place service' },
  'place.visited': { group: 'place', carries: 'actor + place + thing' },
  'payment.recorded': { group: 'commerce', carries: 'actor + thing' },
  'event.reversed': { group: 'correction', carries: 'event_id in payload' },
  'step.completed': { group: 'service', carries: 'actor + place + thing' },
  'promise.made': { group: 'service', carries: 'actor + place + thing' },
  'promise.kept': { group: 'service', carries: 'actor + place + thing' },
  'promise.repeated': { group: 'service', carries: 'actor + place + thing' },
  'quiet.requested': { group: 'service', carries: 'actor + place + thing' },
  'quiet.ended': { group: 'service', carries: 'actor + place + thing' },
  'handoff.requested': { group: 'service', carries: 'actor + place + payload' },
  'standard.changed': { group: 'house', carries: 'actor + payload' },
  'service.assigned': { group: 'house', carries: 'actor + place' },
  'seat.assigned': { group: 'house', carries: 'actor + payload' },
  'preshift.approved': { group: 'house', carries: 'actor + place' },
  'ratio.changed': { group: 'house', carries: 'actor + payload' },
  'shift.requested': { group: 'house', carries: 'actor + payload' },
  'shift.assigned': { group: 'house', carries: 'actor + payload' },
  'shift.declined': { group: 'house', carries: 'actor + payload' },
  'shift.released': { group: 'house', carries: 'actor + payload' },
  'reservation.booked': { group: 'hospitality', carries: 'actor + place + thing' },
  'reservation.confirmed': { group: 'hospitality', carries: 'thing' },
  'reservation.cancelled': { group: 'hospitality', carries: 'thing' },
  'reservation.missed': { group: 'hospitality', carries: 'thing' },
  'waitlist.joined': { group: 'hospitality', carries: 'actor + place + thing' },
  'waitlist.notified': { group: 'hospitality', carries: 'thing' },
  'waitlist.left': { group: 'hospitality', carries: 'thing' },
  'order.sent': { group: 'hospitality', carries: 'place + thing' },
  'check.closed': { group: 'hospitality', carries: 'place + thing' },
  'item.sold_out': { group: 'hospitality', carries: 'actor + place + thing' },
  'item.restored': { group: 'hospitality', carries: 'actor + place + thing' },
};
const EV_GROUPS = ['identity', 'door', 'preference', 'place', 'commerce', 'hospitality', 'service', 'house', 'correction'];

/* ---------- simulated id layer ----------
   People who hold a QUID and have never been to this venue. Presenting the QUID is their act: it brings only the
   fields they have chosen to share for dining, and nothing about where else they are known. In production this
   is a call to the id layer, not local data.                                                                     */
const DIRECTORY = {};
(() => {
  const rng = mulberry32(55577);
  [
    { name: 'Ines Carvalho', allergies: ['Shellfish'], diet: ['Zero-proof'], seating: ['window', 'quiet'], shares: ['allergies', 'diet', 'seating'] },
    { name: 'Bastien Moreau', allergies: [], diet: ['Plant-based'], seating: ['kitchen'], shares: ['allergies', 'diet'] },
    { name: 'Adaeze Nwosu', allergies: ['Peanuts', 'Tree Nuts'], diet: [], seating: ['booth'], shares: ['allergies'] },
  ].forEach(p => { p.quid = quidDemo(rng); p.pid = actorIdFor(p.quid); DIRECTORY[p.quid] = p; });
})();
