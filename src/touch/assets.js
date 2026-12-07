/* ==========================================================================
   The Asset Manager: its own app, on the touch frame. Part two of three: the app.
   Four places on the rail. Supply is the closed loop: every asset across the twelve stages of its life, from the
   first need to recovery, with its stock and the sources of its materials. Cold tracks the refrigeration: each unit
   with a history gauge, twenty-four hours you read by sliding, seven days and the alarm's steps. Probes manages the
   thermometers. Equipment keeps every machine's life, warranty, service, parts, technician and way back.
   Every asset keeps one record. Four sample records, one of each kind of identity, open from Supply, from the asset
   types and from Equipment: the chair is designed first (pipeline B) and has no physical piece yet; the glass was
   digitized from the shelf (pipeline A) and is tracked by lot; the side table is one design made as a numbered
   edition, each piece its own record; the cooler has a twin, its model kept with readings from the cooler itself.
   An image, a 3D file, a drawing or a listing is a representation of an object; the record holds their revisions,
   how far the object has matured (M0 to M6) and what each representation may be used for.
   ========================================================================== */

/* ---------- the sample: one house, one clock ---------- */
const T0 = Date.now(), START = 10 * 60 + 48;
const nowMin = () => START + (Date.now() - T0) / 60000;
const DAY = new Date().toLocaleDateString('en-US', { weekday: 'long' });
const money = n => `$${n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
const two = n => String(n).padStart(2, '0');
const lcFirst = s => s[0].toLowerCase() + s.slice(1);
const fmtF = v => { const r = Math.round(v); return `${r < 0 ? '−' : ''}${Math.abs(r)}°F`; };

/* the maturity of a digital object: how much authority it has earned */
const LEVELS = [
  ['M0', 'Reference', 'Photographs, sketches and source images'],
  ['M1', 'Conceptual', 'How it is meant to look'],
  ['M2', 'Spatial', 'True scale, dimensions and placement checked'],
  ['M3', 'Parametric', 'Parts, materials and their relations change under control'],
  ['M4', 'Engineered', 'Tolerances, loads and how it comes apart are set'],
  ['M5', 'Production master', 'The product definition, approved and released'],
  ['M6', 'As built', 'A physical piece, checked against the approved master'],
];
/* the life of a product, and who works on it at each stage. The twelfth brings the closed loop round: what is recovered meets the
   next need before anything new is bought */
const STAGES = [
  ['Intelligence', 'LiQUID OS'], ['Conception', 'LAD Studio'], ['Prototyping', 'LAD Studio'], ['Engineering', 'MA|KR'],
  ['Certification', 'MA|KR'], ['Manufacturing', 'MA|KR'], ['Distribution', 'Asset Manager'], ['Placement', 'LAD Studio'],
  ['Utilization', 'POCKET OPS'], ['Maintenance', 'POCKET OPS'], ['Circulation', 'Asset Manager'], ['Recovery', 'MA|KR'],
];
/* what the record lets its representations be used for, by the level the object has reached */
const USES = [
  [1, 'Concept images, labeled as concepts'], [2, 'Placing it in a room at true scale'], [3, 'Variants and quotes'],
  [4, 'Engineering drawings and sourcing'], [5, 'Listings, buying and manufacturing'], [6, 'The record of a made piece'],
];
/* the Universal Object Protocol: what every object must declare before it enters the library */
const PROTOCOL = ['Identity', 'Units', 'Coordinates', 'Geometry', 'Materials', 'Parts', 'Provenance', 'Rights', 'Approval', 'Versions', 'Uses'];
/* the life of a physical asset in service, as the Asset Manager tracks it */
const LIFE = ['Specified', 'Acquired', 'Registered', 'Allocated', 'Deployed', 'Inspected', 'Recovered', 'Redeployed'];
/* asset types. Procurement & Product is the cycle every asset passes through: bought or made, then checked and
   registered under its type. What comes back is checked against new needs before anything is bought */
const TYPES = [
  { id: 'pp', n: 'Procurement & Product' },
  { id: 'furniture', n: 'Furniture' },
  { id: 'glassware', n: 'Glassware' },
  { id: 'equipment', n: 'Equipment' },
];
const CYCLE = ['A need', 'Check what is owned', 'Buy or make', 'Check it', 'Register by type'];
const PIPE = {
  A: ['Pipeline A · Digitized from the real one', ['Photograph', 'Measure', 'Reconstruct', 'Identify', 'Validate', 'Register']],
  B: ['Pipeline B · Designed first', ['Research', 'Design', 'Prototype', 'Engineer', 'Approve', 'Manufacture']],
};
/* the four steps a material's source passes before it is proven */
const SRC = ['Not established', 'Brand named', 'Supplier known', 'Verified'];
const SRC_NEXT = ['Next: name the brand', 'Next: name the supplier', 'Next: attach the evidence', 'Evidence on file'];

/* ---------- the four places on the rail, and the records that open from them ---------- */
const APPS = [
  { id: 'supply', app: 'The closed loop', name: 'Supply', c: 'var(--c1)', ic: 'cycle' },
  { id: 'cold', app: 'Refrigeration', name: 'Cold', c: 'var(--c2)', ic: 'snow' },
  { id: 'probes', app: 'Thermometers', name: 'Probes', c: 'var(--c3)', ic: 'probe' },
  { id: 'equip', app: 'Machines', name: 'Equipment', c: 'var(--c4)', ic: 'gear' },
];
const RECS = ['chair', 'glass', 'table', 'cooler'];

/* the machines. Service follows each maker's manual; the beverage cooler is the cooler with a record */
const MACH = [
  { id: 'walkin', n: 'Walk-in cooler', mk: 'Two doors, remote condenser', age: 7, life: 15, warr: 'The compressor is covered to 2027', due0: 'wait',
    noun: 'gasket replacement', log: 'the gasket', next: 'three months', wait: 'The door gasket is torn. A new one arrives Tuesday', waitH: 'The walk-in waits for a door gasket',
    hist: ['Coils cleaned six weeks ago', 'Door closer adjusted in June', 'Evaporator fan motor replaced last year'], parts: ['Door gasket: none on hand, one inbound for Tuesday', 'Evaporator fan motor: none on hand'],
    tech: 'The refrigeration contractor, on call day and night', back: 'Panels reused. A certified technician recovers the refrigerant. Steel to metal recycling' },
  { id: 'freezer', n: 'Reach-in freezer', mk: 'Two doors, self-contained', age: 5, life: 12, warr: 'Ended last year', noun: 'coil cleaning', next: 'three months', nextIn: 'Coil cleaning in five weeks',
    hist: ['Coils cleaned seven weeks ago', 'Door gaskets checked in October'], parts: ['Door gasket: one on hand'],
    tech: 'The refrigeration contractor', back: 'A certified technician recovers the refrigerant. Steel to metal recycling' },
  { id: 'prep', n: 'Prep cooler', mk: 'Sandwich top, two doors', age: 4, life: 10, warr: 'Covered to next spring', noun: 'gasket check', next: 'one month', nextIn: 'Gasket check in three weeks',
    hist: ['Gaskets checked a week ago', 'Pan rail thermometer replaced in August'], parts: ['Pan rail thermometer: one on hand'],
    tech: 'The refrigeration contractor', back: 'A certified technician recovers the refrigerant. Steel to metal recycling' },
  { id: 'bev', n: 'Beverage cooler', mk: 'Glass door, one section', age: 3, life: 10, warr: 'Covered to 2028', rec: 'cooler', noun: 'coil cleaning', log: 'the coil cleaning', when: 'Tuesday', next: 'three months',
    hist: ['Coils cleaned three months ago', 'Shelves reset to the planogram'], parts: ['Door light: one on hand'],
    tech: 'The refrigeration contractor', back: 'A certified technician recovers the refrigerant. Shelves reused in the next cooler' },
  { id: 'ice', n: 'Ice machine', mk: 'Cuber on a storage bin', age: 6, life: 10, warr: 'Ended this year', due0: 'over', days: 9, noun: 'sanitizing', log: 'the sanitizing', next: 'six months',
    hist: ['Sanitized and descaled six months and nine days ago', 'Water filter changed then'],
    tech: 'The ice machine dealer', back: 'Steel to metal recycling. The bin liner to plastics recycling' },
  { id: 'combi', n: 'Combi oven', mk: 'Ten pans, electric', age: 8, life: 10, warr: 'Ended', due0: 'soon', when: 'Friday', noun: 'descaling', log: 'the descaling', next: 'one month',
    hist: ['Descaled a month ago', 'Door seal replaced in the spring'],
    tech: 'The maker’s service agent', back: 'The maker takes it back at the end of its life' },
  { id: 'dish', n: 'Dish machine', mk: 'Door type, leased', age: 2, life: 10, warr: 'The lease covers every repair', noun: 'monthly visit', next: 'one month', nextIn: 'The lessor visits in two weeks',
    hist: ['Lessor’s visit two weeks ago: wash arms cleared'], parts: ['Chemicals: delivered by the lessor'],
    tech: 'The lessor, monthly', back: 'It goes back to the lessor' },
];
const MACHM = Object.fromEntries(MACH.map(m => [m.id, m]));

/* the refrigeration units, each read every five minutes. The safe band is the house rule */
const UNITS = [
  { id: 'walkin', n: 'Walk-in cooler', sh: 'walk-in', lo: 33, hi: 41, sc: [30, 50], base: 37, k: 1 },
  { id: 'freezer', n: 'Reach-in freezer', sh: 'freezer', lo: -10, hi: 0, sc: [-15, 15], base: -4, k: 2 },
  { id: 'bev', n: 'Beverage cooler', sh: 'beverage', lo: 33, hi: 41, sc: [30, 50], base: 37, k: 3, rec: 'cooler' },
  { id: 'prep', n: 'Prep cooler', sh: 'prep', lo: 33, hi: 41, sc: [30, 50], base: 38, k: 4 },
];
const UNIT = Object.fromEntries(UNITS.map(u => [u.id, u]));

const S = {
  view: 'home', card: 0, reach: false, log: [],
  chair: {
    n: 'Oak reading chair', type: 'pp', code: 'OBJ-CHAIR-001', rev: 3, lvl: 3, stage: 3, pipe: 'B', piped: 3, img: '__IMG_chair__', events: 6,
    family: 'Lounge seating', variants: 'Natural oak, Smoked oak', seat: 42, dims: '78 × 82 × 80 cm', units: 'Centimeters, modeled',
    revs: [[1, 'First form'], [2, 'Open sides'], [3, 'Slim arms, cane back']], apart: false,
    checks: [
      { id: 'rights', n: 'Every texture can be used', d: 'Rights evidence for each texture file' },
      { id: 'tol', n: 'Tolerances set on every joint', d: 'Mortise and tenon, within 0.3 mm', geo: true, done: false },
      { id: 'load', n: 'Seat load tested', d: '136 kg on the seat, 1,000 cycles', geo: true, done: false },
      { id: 'apart', n: 'How it comes apart, recorded', d: 'A way back for every part', done: false },
    ],
    reps: [
      { id: 'img', n: 'Reference image', k: 'Image · JPG', st: 'ok', rev: 3, geo: true, use: 'Concept images, labeled as concepts' },
      { id: 'glb', n: 'Chair GLB', k: '3D model · GLB', st: 'review', why: 'Scale check required', rev: 3, geo: true, use: 'Placing it in a room at true scale' },
      { id: 'usdz', n: 'USDZ export', k: '3D model · USDZ', st: 'failed', why: 'Conversion interrupted at 10:42 AM', rev: 3, geo: true, use: 'Seeing it in a room through a phone' },
      { id: 'linen', n: 'Linen texture', k: 'Texture · JPG', st: 'ok', rev: 3, use: 'Renders and the client view' },
      { id: 'cane', n: 'Cane texture', k: 'Texture · JPG', st: 'rejected', why: 'Rights evidence missing', rev: 3, use: 'Renders and the client view' },
      { id: 'cad', n: 'CAD drawing', k: 'Engineering · STEP', st: 'locked', why: 'Made once the chair is Engineered', rev: 0, geo: true, use: 'Engineering and quotes' },
    ],
    parts: [
      ['Oak', 'Structural frame', 'Solid white oak, hardwax oil', 'Unbolt, refinish and reuse the frame'],
      ['Cane', 'Woven back panels', 'Rattan cane, hand woven', 'Cut out and re-cane a panel'],
      ['Linen', 'Upholstery', 'Washed linen, zip-off cover', 'Unzip and replace the cover'],
      ['Cushion fill', 'Comfort', 'Latex core, wool wrap', 'Unzip; core and wrap part by hand'],
      ['Metal', 'Fasteners', 'Eight steel threaded inserts', 'Unscrew; steel to metal recycling'],
      ['Finish', 'Surface protection', 'Hardwax oil', 'Sanded away when refinished'],
    ],
  },
  glass: {
    n: 'Ribbed coupe glass', type: 'glassware', code: 'OBJ-GLASS-014', rev: 1, lvl: 2, stage: 9, pipe: 'A', piped: 6, img: '__IMG_glass__', events: 14,
    family: 'Glassware', variants: 'One', dims: '5.1 in tall, 4.5 in across, 7.5 oz', units: 'Inches and ounces, measured',
    each: 18, done: false, pending: null, chipped: 3, recovered: 0,
    lots: [{ id: 'A', q: 48, st: 4, at: 'Lobby café bar' }, { id: 'B', q: 24, st: 6, at: 'Events storage, crate 24' }],
    need: { n: 'Terrace reception', when: 'Saturday', q: 24 },
    reps: [
      { id: 'photo', n: 'Photograph', k: 'Image · JPG · M0', st: 'ok', rev: 1, use: 'Menus, boards and the asset register' },
      { id: 'meas', n: 'Measurements', k: 'Sheet · calipers and scale', st: 'ok', rev: 1, use: 'Every size the record gives' },
      { id: 'mesh', n: 'Simplified mesh', k: '3D model · GLB', st: 'ok', rev: 1, use: 'Table settings at true scale' },
      { id: 'plano', n: 'Planogram object', k: 'Merchandising', st: 'ok', rev: 1, use: 'Back bar and shelf plans' },
    ],
    parts: [['Crystal', 'Bowl and stem, one piece', 'Lead-free crystal', 'Chipped glasses leave service for glass recycling']],
  },
  table: {
    n: 'Lava side table', type: 'pp', code: 'OBJ-TABLE-007', rev: 2, lvl: 5, stage: 6, pipe: 'B', piped: 6, img: '__IMG_table__', events: 23,
    family: 'Side tables', variants: 'Basalt', dims: '40 cm across, 45 cm tall, 18.0 kg', units: 'Centimeters and kilograms, engineered',
    master: [['Height', 45.0, 'cm'], ['Diameter', 40.0, 'cm'], ['Weight', 18.0, 'kg']], tol: .5,
    pieces: [
      { no: 1, st: 'verified', at: 'A gallery, on loan', made: 'October' },
      { no: 2, st: 'verified', at: 'A private residence', made: 'October' },
      { no: 3, st: 'verified', at: 'A hotel lobby', made: 'November' },
      { no: 4, st: 'verified', at: 'The studio, on show', made: 'November' },
      { no: 5, st: 'made', at: 'The workshop', made: 'This week', meas: [45.2, 39.8, 18.3] },
      ...[6, 7, 8, 9, 10].map(no => ({ no, st: 'planned' })),
    ],
    reps: [
      { id: 'cad', n: 'CAD drawing', k: 'Engineering · STEP', st: 'ok', rev: 2, use: 'Manufacturing and quotes' },
      { id: 'pdf', n: 'Technical sheet', k: 'Manufacturing · PDF', st: 'ok', rev: 2, use: 'The workshop and quality checks' },
      { id: 'render', n: 'Photoreal render', k: 'Image · JPG', st: 'ok', rev: 2, use: 'Listings and campaigns' },
      { id: 'parts', n: 'Parts catalog', k: 'Maintenance', st: 'ok', rev: 2, use: 'Repairs and replacement pins' },
    ],
    parts: [
      ['Top', 'Tabletop', 'PLYMR engineered composite, batch 07', 'Ground and returned to PLYMR as aggregate · planned'],
      ['Arches', 'Base', 'The same composite, batch 07', 'Ground and returned to PLYMR · planned'],
      ['Pin', 'Joins top to base', 'Stainless steel, threaded', 'Unscrew and reuse'],
    ],
  },
  cooler: {
    n: 'Beverage cooler', type: 'equipment', code: 'OBJ-COOLER-003', rev: 1, lvl: 2, stage: 10, pipe: 'A', piped: 6, img: '', events: 41,
    family: 'Refrigeration', variants: 'Glass door, one section', dims: '30 in wide, 32 in deep, 78 in tall', units: 'Inches, from the maker’s drawing',
    temp: 37, read: 10 * 60 + 40, doors: 64, serviced: false,
    shelves: [
      { id: 's1', n: 'Sparkling water', have: 12, of: 12 },
      { id: 's2', n: 'Cold-pressed juice', have: 6, of: 12 },
      { id: 's3', n: 'Iced tea', have: 10, of: 12 },
    ],
    reps: [
      { id: 'draw', n: 'Maker’s drawing', k: 'Technical · PDF', st: 'ok', rev: 1, use: 'Space planning and replacement' },
      { id: 'glb', n: 'Space-planning model', k: '3D model · GLB', st: 'ok', rev: 1, use: 'Placing it in a room at true scale' },
      { id: 'plano', n: 'Planogram', k: 'Merchandising', st: 'ok', rev: 1, use: 'What each shelf should hold' },
      { id: 'decal', n: 'Door panel template', k: 'Artwork · 22 × 58 in', st: 'ok', rev: 1, use: 'Awareness artwork for the door' },
    ],
    parts: [
      ['Cabinet', 'Body', 'Powder-coated steel', 'Steel to metal recycling'],
      ['Door', 'Glass door', 'Low-e glass', 'Glass recycling'],
      ['Refrigerant', 'Cooling', 'R-290, sealed system', 'Recovered by a certified technician'],
      ['Shelves', 'Three shelves', 'Coated wire', 'Reused in the next cooler'],
      ['Lights', 'Display light', 'LED strip', 'Electronics recycling'],
    ],
  },
  /* where each material comes from, proven one step at a time */
  sources: [
    { id: 'oak', m: 'White oak', f: 'The chair’s frame', st: 2 },
    { id: 'cane', m: 'Rattan cane', f: 'The chair’s back panels', st: 0 },
    { id: 'linen', m: 'Washed linen', f: 'The chair’s cover', st: 1 },
    { id: 'comp', m: 'Engineered composite, batch 07', f: 'The side table', st: 3 },
    { id: 'crystal', m: 'Lead-free crystal', f: 'The coupe glass', st: 1 },
    { id: 'r290', m: 'R-290 refrigerant', f: 'The coolers and the freezer', st: 2 },
    { id: 'gasket', m: 'Door gasket rubber', f: 'The walk-in door', st: 2 },
  ],
  /* spares, counted the warehouse way */
  stock: { filter: { on: 2, res: 1 }, descaler: { on: 2, res: 1 }, gasket: { on: 0, res: 0, inb: 1 } },
  /* the walk-in's alarm: its door rests open on a torn gasket */
  cold: { sel: 'walkin', t: { walkin: 43, freezer: -4, prep: 38 }, door: false, recAt: 0, rec: [], run: 0, probe: null, closed: false, closedAt: 0 },
  /* thermometers, checked weekly in ice water, and the readings a failed one took */
  pr: {
    probes: [
      { id: 'p1', code: 'P1', n: 'Line probe', kind: 'Digital, thin tip', at: 'The line', st: 'ok', read: 32, last: 'today at 6:10 AM' },
      { id: 'p2', code: 'P2', n: 'Pastry probe', kind: 'Dial, with a calibration nut', at: 'Pastry', st: 'failed', read: 35, last: 'today at 6:12 AM' },
      { id: 'p3', code: 'P3', n: 'Receiving probe', kind: 'Digital, folding', at: 'The receiving door', st: 'due', read: 32, last: 'eight days ago' },
      { id: 'p4', code: 'P4', n: 'Spare probe', kind: 'Digital, thin tip', at: 'The office drawer', st: 'ok', read: 31, last: 'three days ago' },
    ],
    flagged: [
      { id: 'f1', n: 'Pastry case', was: '38°F at 7:40 AM', again: 36 },
      { id: 'f2', n: 'Custard, cooling', was: '68°F at 9:05 AM', again: 49 },
    ],
    signed: 0,
  },
  mach: Object.fromEntries(MACH.map(m => [m.id, { due: m.due0 || null, days: m.days || 0, done: 0 }])),
};
const O = id => S[id];
const log = (o, what) => S.log.push({ o, t: nowMin(), what });
const eventsOf = id => S[id].events + S.log.filter(x => x.o === id).length;
const lastOf = id => { const l = S.log.filter(x => x.o === id).pop(); return l ? l.what : null; };

/* ---------- the model, kept plain: the records ---------- */
const rightsOK = o => !o.reps.some(r => r.st === 'rejected');
const checkDone = (o, c) => c.id === 'rights' ? rightsOK(o) : !!c.done;
const openChecks = o => o.checks.filter(c => !checkDone(o, c));
const needsFix = o => o.reps.filter(r => /failed|stale|rejected|review/.test(r.st));
const made = () => S.table.pieces.filter(p => p.st !== 'planned').length;
const verified = () => S.table.pieces.filter(p => p.st === 'verified').length;
const piece5 = () => S.table.pieces[4];
const inTol = (v, m) => Math.abs(v - m) <= S.table.tol + 1e-9;
const short = () => S.cooler.shelves.filter(s => s.have < s.of && !s.flag);
const owned = () => S.glass.lots.reduce((s, l) => s + l.q, 0);
const rwants = {
  chair: () => S.chair.lvl < 4 || needsFix(S.chair).length > 0,
  glass: () => !S.glass.done,
  table: () => piece5().st !== 'verified',
  cooler: () => short().length > 0 || !S.cooler.serviced,
};

/* ---------- the model: the places ---------- */
const srcV = () => S.sources.filter(s => s.st === 3).length;
const alarmOpen = () => !S.cold.closed;
const tOf = id => id === 'bev' ? S.cooler.temp : S.cold.t[id];
const inRange = () => UNITS.filter(u => tOf(u.id) <= u.hi && !(u.id === 'walkin' && alarmOpen())).length;
const alarmReady = () => S.cold.door && !!S.cold.probe && tOf('walkin') <= 41;
const probeOK = () => S.pr.probes.filter(p => p.st === 'ok').length;
const okProbe = () => ['p1', 'p4', 'p3', 'p2'].map(id => S.pr.probes.find(p => p.id === id)).find(p => p.st === 'ok');
const unsettled = () => S.pr.probes.filter(p => /failed|due/.test(p.st)).length + S.pr.flagged.length;
const mDue = id => id === 'bev' ? (S.cooler.serviced ? null : 'soon') : S.mach[id].due;
const machOK = () => MACH.filter(m => !mDue(m.id)).length;
const RANK = { over: 0, soon: 1, wait: 2 };
const machSorted = () => MACH.slice().sort((a, b) => (RANK[mDue(a.id)] ?? 3) - (RANK[mDue(b.id)] ?? 3));
const firstDue = () => machSorted().find(m => /over|soon/.test(mDue(m.id) || ''));
const nextLine = m => {
  const d = mDue(m.id), x = S.mach[m.id];
  if (d === 'over') return `${cap(m.noun)} ${word(x.days, 1)} days over`;
  if (d === 'soon') return `${cap(m.noun)} due ${m.when}`;
  if (d === 'wait') return m.wait;
  if (x.done || (m.id === 'bev' && S.cooler.serviced)) return `${cap(m.noun)} logged today. Next in ${m.next}`;
  return m.nextIn;
};
const machPill = m => { const d = mDue(m.id); return d === 'over' ? `<span class="pill coral">${S.mach[m.id].days} days over</span>` : d === 'soon' ? `<span class="pill amber">${esc(m.when)}</span>` : d === 'wait' ? '<span class="pill amber">Part inbound</span>' : '<span class="pill sage">In date</span>'; };

/* every asset at its stage of the closed loop, as it stands now */
function atStage() {
  const L = Array.from({ length: 12 }, () => []), put = (s, x) => L[s - 1].push(x), g = S.glass, A = g.lots[0], B = g.lots[1];
  if (!g.done) put(1, `${g.need.q} coupes for ${g.need.when}: a need, checked against what is owned`);
  put(S.chair.stage, `${S.chair.n}, Rev ${S.chair.rev}`);
  if (piece5().st === 'made') put(6, `${S.table.n}, piece 05`);
  put(6, `${S.table.n}, pieces 06 to 10, made to order`);
  if (S.stock.gasket.inb) put(7, 'A walk-in door gasket, inbound for Tuesday');
  put(8, `${S.table.n}, ${word(verified(), 1)} ${plural(verified(), 'piece', 'pieces')} placed`);
  put(9, `Lot A, ${A.q - g.chipped} coupes in service`);
  if (g.done) put(9, `Lot B, ${B.q} coupes for the ${g.need.n.toLowerCase()}`); else put(11, `Lot B, ${B.q} coupes in storage`);
  const ok = MACH.filter(m => !mDue(m.id));
  if (ok.length) put(9, `${word(ok.length)} ${plural(ok.length, 'machine', 'machines')} in service`);
  MACH.filter(m => mDue(m.id)).forEach(m => put(10, `${m.n}: ${lcFirst(nextLine(m))}`));
  if (g.chipped) put(11, `${word(g.chipped)} chipped coupes, waiting for recovery`);
  if (g.recovered) put(12, `${word(g.recovered)} chipped coupes, to glass recycling`);
  return L;
}

/* ---------- what each record asks of you right now, in a line ---------- */
const RASK = {
  chair: () => {
    const o = S.chair, stale = o.reps.filter(r => r.st === 'stale'), fail = o.reps.find(r => r.st === 'failed'), open = openChecks(o);
    if (!rightsOK(o)) return { h: 'The cane texture has no rights evidence', b: 'Nothing that uses it may leave the studio, and the chair cannot be Engineered until it can.', t: 'NOT RECORDED' };
    if (stale.length) return { h: `${word(stale.length)} ${plural(stale.length, 'file is', 'files are')} out of date`, b: `Made from Rev ${stale[0].rev}. Rev ${o.rev} changed the shape. Make ${plural(stale.length, 'it', 'them')} again.`, t: 'CALCULATED' };
    if (fail) return { h: `The ${fail.n} failed`, b: `${fail.why}. Make it again from Rev ${o.rev}.`, t: 'VERIFIED' };
    if (o.lvl < 4 && open.length) return { h: `${word(open.length)} ${plural(open.length, 'check stands', 'checks stand')} before Engineered`, b: 'Swipe each one right as it is recorded.', t: 'COMMITTED' };
    if (o.lvl < 4) return { h: `Rev ${o.rev} is ready to be Engineered`, b: 'Hold the long key to raise it to M4.', t: 'COMMITTED' };
    const rev = o.reps.find(r => r.st === 'review');
    if (rev) return { h: `The ${rev.n} waits for a scale check`, b: 'Open it and pass the check.', t: 'COMMITTED' };
    return { h: `Engineered at Rev ${o.rev}`, b: 'The production master waits for certification and a confirmed price.', t: 'COMMITTED' };
  },
  glass: () => S.glass.done
    ? { h: 'Saturday’s coupes come from Lot B', b: `Nothing bought. ${money(S.glass.need.q * S.glass.each)} kept.`, t: 'CALCULATED' }
    : { h: `${S.glass.need.when} needs ${S.glass.need.q} coupes. You own ${S.glass.lots[1].q} in storage`, b: 'Drag Lot B onto the reception before anyone buys new.', t: 'CALCULATED' },
  table: () => piece5().st !== 'verified'
    ? { h: 'Edition 05 is made. Check it against the master', b: 'Three measurements and the finish, then hold to verify.', t: 'COMMITTED' }
    : { h: `${word(verified())} of ten made and verified`, b: 'Pieces 06 to 10 can be reserved in LAD HOME.', t: 'VERIFIED' },
  cooler: () => {
    const s = short()[0], o = S.cooler;
    if (s) return { h: `${s.n} is ${word(s.of - s.have, 1)} short`, b: `The twin counts ${s.have} of the ${s.of} the planogram expects.`, t: 'VERIFIED' };
    if (!o.serviced) return { h: 'Coil cleaning is due Tuesday', b: 'Hold the long key once it is done.', t: 'COMMITTED' };
    return { h: `The cooler holds at ${o.temp}°F`, b: `Read at ${hm(o.read)}. Next coil cleaning in three months.`, t: 'VERIFIED' };
  },
};

/* ---------- what each place asks of you right now ---------- */
const ASKS = {
  supply: () => {
    const r = RECS.filter(id => rwants[id]()).length, c = S.glass.chipped;
    return { h: r ? `${word(r)} ${plural(r, 'record wants', 'records want')} you` : 'Every record is in order',
      b: `${c ? `${word(c)} chipped coupes wait for recovery. ` : ''}${word(srcV())} of ${word(S.sources.length, 1)} material sources verified.`, t: 'CALCULATED' };
  },
  cold: () => {
    const c = S.cold, t = tOf('walkin');
    if (alarmOpen() && !c.door) return { h: `The walk-in is at ${fmtF(t)}`, b: 'Above 41°F since 9:53 AM. The alarm sounded at 10:08 AM. Its door rests open.', t: 'VERIFIED' };
    if (alarmOpen()) return { h: t > 41 ? `The walk-in is coming down: ${fmtF(t)}` : `The walk-in is back at ${fmtF(t)}`,
      b: alarmReady() ? 'Hold the long key to close the alarm.' : !c.probe ? 'The door is closed. Probe the food on the top shelf.' : 'The food is probed. The alarm closes once it reads 41°F.', t: 'VERIFIED' };
    return { h: 'Every unit holds', b: cap(UNITS.map(u => `${u.sh} ${fmtF(tOf(u.id))}`).join(', ')) + '.', t: 'VERIFIED' };
  },
  probes: () => {
    const pr = S.pr, f = pr.probes.find(p => p.st === 'failed'), d = pr.probes.find(p => p.st === 'due'), n = pr.flagged.length;
    if (f) return { h: `${f.code} failed its ice-water check`, b: `It read ${f.read}°F. ${n ? `${word(n)} ${plural(n, 'reading', 'readings')} it took today ${plural(n, 'needs', 'need')} taking again.` : 'Adjust it or take it out of service.'}`, t: 'VERIFIED' };
    if (d) return { h: `${d.code} is due its weekly check`, b: `Last checked ${d.last}. Stir it in ice water, then swipe it right.`, t: 'COMMITTED' };
    if (n) return { h: `${word(n)} ${plural(n, 'reading needs', 'readings need')} taking again`, b: 'They were taken with a probe that failed its check.', t: 'VERIFIED' };
    if (!pr.signed) return { h: 'Every probe is settled', b: 'Hold the long key to sign the probe log.', t: 'COMMITTED' };
    return { h: 'Every probe is in date', b: `The probe log was signed at ${hm(pr.signed)}.`, t: 'VERIFIED' };
  },
  equip: () => {
    const due = machSorted().filter(m => mDue(m.id)), m = due[0];
    if (!m) return { h: 'Every machine is in date', b: 'Service dates follow each maker’s manual.', t: 'COMMITTED' };
    const d = mDue(m.id), h = d === 'over' ? `The ${m.n.toLowerCase()} is ${word(S.mach[m.id].days, 1)} days past its ${m.noun}`
      : d === 'soon' ? `The ${m.n.toLowerCase()}’s ${m.noun} is due ${m.when}` : m.waitH;
    const rest = due.slice(1, 3).map(x => `${x.n}: ${lcFirst(nextLine(x))}`);
    return { h, b: rest.length ? rest.join('. ') + '.' : 'Every other machine is in date.', t: d === 'over' ? 'CALCULATED' : 'COMMITTED' };
  },
};
const pwants = {
  supply: () => RECS.some(id => rwants[id]()) || S.glass.chipped > 0,
  cold: () => alarmOpen(),
  probes: () => unsettled() > 0 || !S.pr.signed,
  equip: () => !!firstDue(),
};
/* the things that want you: each record, the alarm, each probe and reading to settle, each machine past or near its
   service (the beverage cooler counts once, through its record) and what waits for recovery */
const things = () => RECS.filter(id => rwants[id]()).length + (alarmOpen() ? 1 : 0) + unsettled()
  + MACH.filter(m => m.id !== 'bev' && /over|soon/.test(mDue(m.id) || '')).length + (S.glass.chipped ? 1 : 0);
const ringP = () => ({ supply: srcV() / S.sources.length, cold: inRange() / UNITS.length, probes: probeOK() / S.pr.probes.length, equip: machOK() / MACH.length });
const RING_READ = {
  supply: () => [`${srcV()} of ${S.sources.length}`, 'Material sources verified', 'VERIFIED'],
  cold: () => [`${inRange()} of ${UNITS.length}`, 'Units in range', 'VERIFIED'],
  probes: () => [`${probeOK()} of ${S.pr.probes.length}`, 'Probes in date', 'VERIFIED'],
  equip: () => [`${machOK()} of ${MACH.length}`, 'Machines in date', 'COMMITTED'],
};

/* what is filed under each asset type: [line, detail, claim, what it opens, how] */
const MEMBERS = {
  pp: () => [
    [S.chair.n, `A design at Rev ${S.chair.rev}, ${LEVELS[S.chair.lvl][1]}. Not released to make`, 'COMMITTED', 'chair'],
    ...S.table.pieces.filter(p => p.st === 'made').map(p => [`${S.table.n}, piece ${two(p.no)}`, 'Made, waiting for its check against the master', 'COMMITTED', 'table']),
    [`${S.table.n}, pieces ${two(made() + 1)} to 10`, `${word(10 - made())} to make, to order`, 'FORECAST', 'table'],
    ...(S.glass.done ? [] : [[`${S.glass.need.q} coupes for ${S.glass.need.when}`, 'A request. Owned lots are checked before anything is bought', 'CALCULATED', 'glass']]),
  ],
  furniture: () => S.table.pieces.filter(p => p.st === 'verified').map(p => [`${S.table.n}, piece ${two(p.no)}`, p.at, 'VERIFIED', 'table']),
  glassware: () => S.glass.lots.map(l => [`Lot ${l.id}, ${l.q} coupes`, `${LIFE[l.st]}, ${l.at}${l.id === 'A' && S.glass.chipped ? `. ${word(S.glass.chipped)} chipped, out of service` : ''}`, 'VERIFIED', 'glass']),
  equipment: () => machSorted().map(m => [m.n, nextLine(m), mDue(m.id) === 'over' ? 'CALCULATED' : 'COMMITTED', m.id, 'm']),
};
const SUMMARY = {
  pp: () => cap(listJoin(['one design', `${word(10 - verified(), 1)} table ${plural(10 - verified(), 'piece', 'pieces')}`, ...(S.glass.done ? [] : ['one request'])])),
  furniture: () => `${word(verified())} table ${plural(verified(), 'piece', 'pieces')}, as built`,
  glassware: () => `${owned()} coupes in two lots`,
  equipment: () => `${word(MACH.length)} machines, ${word(machOK(), 1)} in date`,
};

/* ---------- what the frame asks of this app ---------- */
const HOME = {
  eyebrow: () => `${DAY} · Asset Manager`,
  head: () => { const n = things(); return n ? `${word(n)} ${plural(n, 'thing wants', 'things want')} you` : 'Every asset is in order'; },
  idle: () => ['Touch the rings', 'Four places', 'Supply, cold, probes and equipment'],
  rings: 'Four rings: sources verified, units in range, probes in date and machines in date', deck: 'The four places',
  below: () => `<div class="sec"><span class="eyebrow">Asset types</span><span class="small">Tap one</span></div>
    <div class="types">${TYPES.map(t => `<button class="type glass ${t.id === 'pp' ? 'cycle' : ''}" data-a="type" data-t="${t.id}"><span class="lb"><b>${esc(t.n)}</b><span>${esc(SUMMARY[t.id]())}</span></span>${t.id === 'pp' ? '<span class="pill">The cycle</span>' : '<span></span>'}${I.chev}</button>`).join('')}</div>`,
};
const ARRIVE = { eyebrow: 'Asset Manager · Sample', h: 'Every asset, end to end', body: 'Supply holds the closed loop, from the first need to recovery. Cold, Probes and Equipment keep what is in service safe. Press, hold and slide from any corner.' };
const YOU = {
  name: 'June L.', role: 'Asset lead · sample person', note: 'Sample assets, people and records. Nothing leaves this device.',
  grammar: [
    ['Tap a corner', 'Its main action'], ['Hold a corner', 'Every choice, then slide and lift'], ['Flick out of a corner', 'Choose without waiting'],
    ['Double-tap the leaf', 'Back'], ['Pull the top down', 'The top keys come to your thumb'], ['Slide the rail, then pause', 'The place opens'],
    ['Slide around the closed loop', 'Read each stage'], ['Slide along a history', 'Read each reading'], ['Tap a type', 'Everything filed under it'],
    ['Swipe a row', 'Right to record, left to leave or retire'], ['Drag a lot', 'Onto what needs it'],
    ['Hold a long key', 'It fills; lift to commit'], ['Drag from the left edge', 'Back'],
  ],
};
const ASK_BY = () => `The Wise Lotus · as of ${hm(nowMin())}`;

/* ---------- glyphs this app adds ---------- */
I.cooler = '<svg viewBox="0 0 48 48"><rect x="11" y="4" width="26" height="40" rx="3"/><path d="M14 15h20M14 25h20M14 35h20M33 8v4"/></svg>';
I.lock = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>';

/* ---------- the record, section by section ---------- */
const ST = {
  ok: ['Available', 'sage'], review: ['Under review', 'amber'], failed: ['Failed', 'coral'], rejected: ['Rejected', 'coral'],
  processing: ['Making', ''], locked: ['Waits', ''], stale: ['Out of date', 'amber'],
};
const pill = st => `<span class="pill ${ST[st][1]}">${ST[st][0]}</span>`;
function aheadHTML(id) {
  const o = O(id), k = RASK[id]();
  return `<div class="ahead" data-g="reach"><span class="eyebrow">Asset Manager · ${esc(TYPES.find(t => t.id === o.type).n)}</span>
    <h1 class="h1">${esc(k.h)}</h1>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="mono">${esc(o.code)} · Rev ${o.rev}</span>${tag(k.t)}</div></div>`;
}
function identHTML(id) {
  const o = O(id), [st, who] = STAGES[o.stage - 1];
  return `<div class="ident glass">${o.img ? `<img src="${o.img}" alt="${esc(o.n)}: reference image, one representation of this record">` : `<span class="glyph" aria-hidden="true">${I.cooler}</span>`}
    <div class="lb"><b>${esc(o.n)}</b><span class="small">${esc(o.family)} · ${esc(o.dims)}</span><span class="small">Stage ${two(o.stage)} of 12 · ${esc(st)} · ${esc(who)}</span></div></div>`;
}
const nextNeed = o => o === S.chair ? (openChecks(o).length ? `Next: ${word(openChecks(o).length, 1)} ${plural(openChecks(o).length, 'check', 'checks')} to record` : 'Next: ready to raise')
  : o === S.table ? 'Each piece reaches it when it is checked against the master' : 'Bought in: the maker holds the engineering';
const capHTML = (o, i) => `<b>${LEVELS[i][0]} ${esc(LEVELS[i][1])}</b> ${esc(LEVELS[i][2])}. <span>${i < o.lvl ? 'Reached' : i === o.lvl ? 'Where it is now' : i === o.lvl + 1 ? esc(nextNeed(o)) : 'Not yet'}</span>`;
function ladderHTML(id) {
  const o = O(id);
  return `<div class="ladder glass" data-g="ladder" data-o="${id}" role="img" aria-label="Maturity: ${LEVELS[o.lvl][0]} ${esc(LEVELS[o.lvl][1])}">
    <div class="track">${LEVELS.map((l, i) => `<span class="st ${i <= o.lvl ? 'on' : ''} ${i === o.lvl ? 'cur' : ''}"><i></i><em>${l[0]}</em></span>`).join('')}</div>
    <p class="lcap">${capHTML(o, o.lvl)}</p></div>`;
}
function repsHTML(id) {
  const o = O(id);
  return `<div class="sec"><span class="eyebrow">Representations</span><span class="small">Tap one</span></div>
    <div class="reps">${o.reps.map(r => `<button class="rep glass" data-a="rep" data-o="${id}" data-r="${r.id}">
      <b>${esc(r.n)}</b>${pill(r.st)}<span class="k">${esc(r.k)} · ${r.st === 'locked' ? esc(r.why) : r.st === 'processing' ? `Making from Rev ${o.rev}` : `Made from Rev ${r.rev}`}</span></button>`).join('')}</div>`;
}
function threadHTML(id) {
  const o = O(id), last = lastOf(id);
  const rows = {
    chair: () => [['Batch', 'None. Manufacturing is not released'], ['Physical pieces', 'None registered'], ['Placement', 'Dream Home, living room. Digital only']],
    glass: () => [['Batch', `Two lots: A (${o.lots[0].q}) and B (${o.lots[1].q})`], ['Physical pieces', 'Counted by lot, not one by one'], ['Placement', `Lot A: ${o.lots[0].at}. Lot B: ${o.lots[1].at}`]],
    table: () => [['Batch', 'Edition run 1 · composite batch 07'], ['Physical pieces', `${made()} of 10 made, ${verified()} as built`], ['Placement', 'Each piece holds its own']],
    cooler: () => [['Batch', 'Bought in'], ['Physical pieces', 'One, serialized'], ['Placement', 'Market hall, grab-and-go wall']],
  }[id]();
  const all = [['Family', o.family], ['Design', o.n], ['Revision', `Rev ${o.rev}${o.revs ? ` · ${o.revs[o.revs.length - 1][1]}` : ''}`], ['Variant', o.variants], ...rows,
    ['Events', `${eventsOf(id)} in this record${last ? ` · latest: ${last}` : ''}`]];
  return `<div class="sec"><span class="eyebrow">The thread</span><span class="small">Design to piece</span></div>
    <div class="thread glass">${all.map(([k, v]) => `<div><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join('')}</div>`;
}
function partsHTML(id) {
  const o = O(id), known = id !== 'chair' || o.apart;
  return `<div class="sec"><span class="eyebrow">Material passport</span><span class="small">${word(o.parts.length)} ${plural(o.parts.length, 'part', 'parts')}</span></div>
    <div class="thread glass parts">${o.parts.map(([m, part, spec, back]) => `<div><span>${esc(m)}</span><span><b>${esc(part)}</b>${esc(spec)}<em>${known ? `Way back: ${esc(back)}` : 'Way back: not recorded'}</em></span></div>`).join('')}</div>`;
}
const LENSES = {
  chair: o => [
    ['LAD HOME', 'Discover, place and own', ['Saved, and placed in Dream Home', 'Not recorded as physically owned', o.lvl >= 5 ? 'Buy: open' : 'Buy waits for a production master and a confirmed price']],
    ['LAD Studio', 'Design and specify', [`Variants: ${o.variants}`, `Seat height ${o.seat} cm`, `Rev ${o.rev} of ${o.revs.length}`]],
    ['MA|KR', 'Develop and make', [o.lvl >= 4 ? `Engineering set at Rev ${o.rev}` : 'Engineering not set', 'Manufacturing not released', 'No physical pieces yet']],
    ['Awareness', 'Communicate', ['May show the reference image as a concept', 'May not show a price']],
    ['QUID', 'Who may change it', ['June L. designs it', 'MA|KR signs the engineering']],
  ],
  glass: o => [
    ['POCKET OPS', 'Use and care, day to day', ['Lot A serves the lobby café bar', 'Care: hand wash, polish, crate of 24']],
    ['LAD Studio', 'Place at true scale', ['5.1 in tall, 4.5 in across', 'The simplified mesh sets a table']],
    ['LiQUID OS', 'Buy only what is not owned', [`Replacement: ${money(o.each)} each`, `Owned: ${o.lots.reduce((s, l) => s + l.q, 0)} in two lots`]],
    ['Awareness', 'Communicate', ['The photograph may appear on menus and boards']],
    ['QUID', 'Who may change it', ['Events asks; the Asset Manager allocates', 'The bar lead moves a lot in service']],
  ],
  table: () => [
    ['MA|KR LUXE', 'Limited editions', ['Edition of 10', `${made()} made, ${verified()} as built`, 'Each piece is its own record']],
    ['PLYMR', 'Engineer and verify the material', ['Composite batch 07', 'The batch record travels with every piece']],
    ['LAD HOME', 'Discover, place and own', ['Reserve or enquire for 06 to 10', 'A placed piece shows its kind of owner only']],
    ['POCKET OPS', 'Care, day to day', ['Wipe with a damp cloth; no solvents', 'A loose pin is tightened, not replaced']],
    ['QUID', 'Who may change it', ['MA|KR releases the master', 'An owner holds their piece’s record']],
  ],
  cooler: o => [
    ['POCKET OPS', 'Run and care, day to day', [`${o.temp}°F at ${hm(o.read)}`, `Door opened ${o.doors} times since 6:00 AM`, 'Coil cleaning every three months']],
    ['LAD Studio', 'Plan the space', ['30 × 32 × 78 in, door hinged right', 'Four inches clear behind it for air']],
    ['Awareness', 'Make the artwork', ['Door panel 22 × 58 in', 'Planogram: three shelves']],
    ['LiQUID OS', 'Replace like for like', ['The spec on record buys the same model']],
    ['QUID', 'Who may change it', ['The market hall lead restocks', 'A certified technician services it']],
  ],
};
function lensesHTML(id) {
  return `<div class="sec"><span class="eyebrow">Who reads this record</span><span class="small">Swipe across</span></div>
    <div class="lenses">${LENSES[id](O(id)).map(([app, verb, facts]) => `<div class="lens glass"><span class="eyebrow">${esc(app)}</span><b>${esc(verb)}</b>${facts.map(f => `<span>${esc(f)}</span>`).join('')}</div>`).join('')}</div>`;
}
function usesHTML(id) {
  const o = O(id), bought = o.pipe === 'A';
  return `<div class="sec"><span class="eyebrow">May be used for</span><span class="small">By its level</span></div>
    <div class="uses glass">${USES.map(([lv, u]) => { const ok = o.lvl >= lv || (id === 'table' && lv === 6 && verified() > 0);
      return `<div class="${ok ? 'ok' : ''}">${ok ? I.check : I.lock}<span>${esc(u)}</span><em>${ok ? 'Yes' : bought && lv >= 3 ? 'The maker’s' : `Needs ${LEVELS[lv][0]}`}</em></div>`; }).join('')}</div>`;
}
function protocolHTML(id) {
  const o = O(id), miss = id === 'chair' && !rightsOK(o) ? ['Rights'] : [];
  return `<div class="sec"><span class="eyebrow">Universal Object Protocol</span><span class="small">${PROTOCOL.length - miss.length} of ${PROTOCOL.length}</span></div>
    <div class="proto">${PROTOCOL.map(p => `<span class="pill ${miss.includes(p) ? 'coral' : 'sage'}">${esc(p)}</span>`).join('')}</div>
    <p class="small" style="margin-top:8px">${esc(PIPE[o.pipe][0])} · ${esc(o.units)}</p>`;
}
const recordHTML = id => repsHTML(id) + threadHTML(id) + partsHTML(id) + lensesHTML(id) + usesHTML(id) + protocolHTML(id);

/* ---------- inside each record: what to do now, then the record ---------- */
function swRow(kind, oid, id, body, state) {
  return `<div class="sw-row chg" data-id="${id}"><div class="sw-under r"><span>${I.check} ${esc(SWIPE[kind].r)}</span><span></span></div>
    <div class="sw-face glass" data-g="swipe" data-kind="${kind}" data-o="${oid}" data-id="${id}">${body}<span class="st">${state}</span></div></div>`;
}
const APPV = {
  chair() {
    const o = S.chair;
    const checks = o.lvl >= 4 ? `<div class="list"><div class="row-note glass"><b>Engineered at Rev ${o.rev}</b><span>Tolerances, the load test and the way back for every part are on record.</span></div></div>`
      : `<div class="list" id="rows">${o.checks.map(c => swRow('check', 'chair', c.id, `<span class="lb"><b>${esc(c.n)}</b><span>${esc(c.id === 'rights' && !rightsOK(o) ? 'The cane texture has no rights evidence' : c.d)}</span></span>`,
        checkDone(o, c) ? '<span class="pill sage">Recorded</span>' : '<span class="pill">Open</span>')).join('')}</div>`;
    return aheadHTML('chair') + identHTML('chair') + ladderHTML('chair')
      + `<div class="sec"><span class="eyebrow">${o.lvl >= 4 ? 'Engineered' : 'Before it can be Engineered'}</span><span class="small">${o.lvl >= 4 ? 'M4' : 'Swipe right'}</span></div>${checks}`
      + (o.rev === 3 ? `<button class="revise glass" data-a="revise">Raise the seat 2 cm<small>Makes Rev 4. Files that read the shape go out of date; textures carry forward.</small></button>` : '')
      + recordHTML('chair');
  },
  glass() {
    const o = S.glass, pend = o.pending && o.lots.find(l => l.id === o.pending);
    return aheadHTML('glass') + identHTML('glass') + ladderHTML('glass')
      + `<div class="sec"><span class="eyebrow">Before anyone buys new</span><span class="small">${o.done ? 'Allocated' : 'Drag a lot'}</span></div>
      <div class="need glass ${pend || o.done ? 'filled' : ''}" data-drop="reception"><span class="eyebrow">${esc(o.need.when)} · Events</span><b>${esc(o.need.n)}</b>
        <span class="small">${o.done ? `${o.need.q} coupes from Lot B. Nothing bought` : pend ? `Lot ${pend.id}, ${pend.q} coupes, waits for you to hold` : `Needs ${o.need.q} coupes. Buying new: ${money(o.need.q * o.each)}`}</span></div>
      <div class="lots">${o.lots.map(l => { const moving = o.pending === l.id || (o.done && l.id === 'B');
        return `<div class="lot glass ${moving ? 'used' : ''}" data-g="${moving || o.done ? '' : 'lot'}" data-lot="${l.id}" aria-label="Lot ${l.id}, ${l.q} coupes, ${LIFE[l.st].toLowerCase()}">
          <span class="q">${l.q}</span><span class="lb"><b>Lot ${l.id} · ${esc(LIFE[l.st])}</b><span>${esc(l.at)}${l.id === 'A' && o.chipped ? ` · ${word(o.chipped, 1)} chipped, out of service` : ''}</span><span class="life">${LIFE.map((s, i) => `<i class="${i <= l.st ? 'on' : ''}"></i>`).join('')}</span></span></div>`; }).join('')}</div>
      <div class="sec"><span class="eyebrow">Pipeline A</span><span class="small">Digitized from the real one</span></div>
      <div class="proto">${PIPE.A[1].map(s => `<span class="pill sage">${esc(s)}</span>`).join('')}</div>`
      + recordHTML('glass');
  },
  table() {
    const o = S.table, p = piece5();
    return aheadHTML('table') + identHTML('table') + ladderHTML('table')
      + `<div class="sec"><span class="eyebrow">The edition</span><span class="small">Tap a piece</span></div>
      <div class="edition">${o.pieces.map(x => `<button class="pc glass ${x.st}" data-a="piece" data-no="${x.no}" aria-label="Piece ${two(x.no)}: ${x.st === 'verified' ? 'as built' : x.st === 'made' ? 'made, not yet checked' : 'not made'}"><b>${two(x.no)}</b><span>${x.st === 'verified' ? 'M6' : x.st === 'made' ? 'Made' : 'Open'}</span></button>`).join('')}</div>
      <div class="sec"><span class="eyebrow">Piece 05</span><span class="small">Against Rev ${o.rev}, within ${o.tol} either way</span></div>
      <div class="thread glass meas">${o.master.map(([n, m, u], i) => `<div><span>${esc(n)}</span><span>${p.meas[i].toFixed(1)} ${u} of ${m.toFixed(1)} ${u}<em class="${inTol(p.meas[i], m) ? 'ok' : 'no'}">${inTol(p.meas[i], m) ? 'Within' : 'Outside'}</em></span></div>`).join('')}
        <div><span>Finish</span><span>Matches the master sample<em class="ok">Seen</em></span></div></div>`
      + recordHTML('table');
  },
  cooler() {
    const o = S.cooler;
    return aheadHTML('cooler') + identHTML('cooler') + ladderHTML('cooler')
      + `<div class="sec"><span class="eyebrow">The twin, live</span>${tag('VERIFIED')}</div>
      <div class="twin"><div class="rd glass"><b>${o.temp}°F</b><span>At ${hm(o.read)}</span></div><div class="rd glass"><b>${o.doors}</b><span>Door opens today</span></div><div class="rd glass"><b>${o.serviced ? 'Done' : 'Due'}</b><span>${o.serviced ? 'Coil cleaning' : 'Coil cleaning, Tuesday'}</span></div></div>
      <div class="sec"><span class="eyebrow">Against the planogram</span><span class="small">Swipe right when restocked</span></div>
      <div class="list" id="rows">${o.shelves.map((s, i) => swRow('shelf', 'cooler', s.id, `<span class="tno">${i + 1}</span><span class="lb"><b>${esc(s.n)}</b><span>${s.have} of ${s.of}${s.have < s.of ? ` · ${s.of - s.have} short` : ''}</span></span>`,
        s.have >= s.of ? '<span class="pill sage">Full</span>' : s.flag ? '<span class="pill amber">Flagged</span>' : '<span class="pill">Short</span>')).join('')}</div>`
      + recordHTML('cooler');
  },
};

/* ---------- cold: twenty-four hours of readings, a quarter hour apart, the last one now ---------- */
const NOWQ = 10 * 60 + 45;
const mAt = i => NOWQ - (96 - i) * 15;            /* minutes from midnight today; yesterday is below zero */
const whenOf = m => m < 0 ? `Yesterday ${hm(m + 1440)}` : hm(m);
const BASE = {};
function baseHist(u) {
  if (BASE[u.id]) return BASE[u.id];
  const out = [];
  for (let i = 0; i <= 96; i++) {
    const m = mAt(i), tod = (m + 1440) % 1440;
    let v = u.base + Math.sin(i * .27 + u.k) * .45 + Math.sin(i * .11 + u.k * 2) * .35;
    if (tod % 360 === 0) v += u.id === 'freezer' ? 3 : 1.8;                      /* defrost, every six hours */
    if (u.id === 'walkin' && (m === 390 || m === 405)) v = m === 390 ? 40 : 39;  /* the delivery, door open */
    if (u.id === 'walkin' && m >= 585) v = { 585: 40, 600: 42, 615: 43, 630: 43 }[m] ?? v;
    if (u.id === 'prep' && m >= 600 && m <= 630) v += 1;
    out.push(Math.round(v * 10) / 10);
  }
  return BASE[u.id] = out;
}
const hist = u => { const h = baseHist(u).slice(); h[96] = tOf(u.id); return h; };
const todayOf = u => { const h = hist(u).slice(53).concat(u.id === 'walkin' ? S.cold.rec.map(r => r.v) : []); return [Math.min(...h), Math.max(...h)]; };
const valAt = (u, m) => { const h = baseHist(u), x = (m - mAt(0)) / 15, i = Math.floor(x); return i >= 96 ? tOf(u.id) : h[i] + (h[i + 1] - h[i]) * (x - i); };
const EV = {
  walkin: () => [[390, 'Delivery, door open'], [593, 'Above 41°F', 42], [608, 'Alarm sounded'],
    ...(S.cold.door ? [[S.cold.recAt, 'Door closed', 43]] : []), ...(S.cold.closed ? [[S.cold.closedAt, 'Alarm closed', tOf('walkin')]] : [])],
  freezer: () => [[360, 'Defrost']],
  bev: () => [[420, 'Restocked, door open']],
  prep: () => [[600, 'Lunch prep, lid open']],
};
/* seven days, the last one today: a note marks a day that left the safe band */
const WEEK = {
  walkin: () => [0, 0, 0, 'Delivery, 52 minutes above 41°F', 0, 0, 'The door rested open on a torn gasket. Alarm at 10:08 AM'],
  freezer: () => [0, 0, 0, 0, 0, 0, 0],
  bev: () => [0, 0, 0, 0, 0, 0, 0],
  prep: () => [0, 'Lid left open, 20 minutes at 43°F', 0, 0, 0, 0, 0],
};
const dayName = (k, short) => k === 6 ? 'Today' : new Date(Date.now() - (6 - k) * 864e5).toLocaleDateString('en-US', { weekday: short ? 'short' : 'long' });

/* the history gauge: the whole scale, the safe band, today's lowest to highest, and now */
const gPt = (u, v, r = 44) => { const a = (150 + 240 * clamp((v - u.sc[0]) / (u.sc[1] - u.sc[0]), 0, 1)) * Math.PI / 180; return [60 + r * Math.cos(a), 60 + r * Math.sin(a)]; };
const gArc = (u, v0, v1) => { const [x0, y0] = gPt(u, v0), [x1, y1] = gPt(u, v1), f = v => clamp((v - u.sc[0]) / (u.sc[1] - u.sc[0]), 0, 1), big = 240 * (f(v1) - f(v0)) > 180 ? 1 : 0;
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A44 44 0 ${big} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
function gaugeSVG(u) {
  const [mn, mx] = todayOf(u), t = tOf(u.id), [nx, ny] = gPt(u, t);
  return `<svg viewBox="0 0 120 92" aria-hidden="true"><path class="g-tr" d="${gArc(u, u.sc[0], u.sc[1])}"/><path class="g-safe" d="${gArc(u, Math.max(u.lo, u.sc[0]), u.hi)}"/>
    <path class="g-day ${mx > u.hi ? 'hot' : ''}" d="${gArc(u, mn, mx)}"/><circle class="g-now ${t > u.hi ? 'hot' : ''}" cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="5"/></svg>`;
}
const yOf = (u, v) => 124 - clamp((v - u.sc[0]) / (u.sc[1] - u.sc[0]), 0, 1) * 116;
const xOf = m => (m - mAt(0)) / 1440 * 320;
const hcapIdle = u => `<b>Now ${fmtF(tOf(u.id))}</b> · safe ${u.lo < 0 ? `at ${fmtF(u.hi)} or below` : `from ${fmtF(u.lo)} to ${fmtF(u.hi)}`}`;
function histHTML(u) {
  const h = hist(u), path = h.map((v, i) => `${i ? 'L' : 'M'}${(i / 96 * 320).toFixed(1)} ${yOf(u, v).toFixed(1)}`).join(''), ticks = [-360, 0, 360].map(xOf);
  return `<div class="hist glass" data-g="hist" data-u="${u.id}" role="img" aria-label="${esc(u.n)}: the last 24 hours">
    <p class="hcap">${hcapIdle(u)}</p>
    <svg viewBox="0 0 320 132" aria-hidden="true"><rect class="band" x="0" y="${yOf(u, u.hi).toFixed(1)}" width="320" height="${(yOf(u, Math.max(u.lo, u.sc[0])) - yOf(u, u.hi)).toFixed(1)}"/>
      ${ticks.map(x => `<line class="grid" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="4" y2="128"/>`).join('')}
      <path class="ln" d="${path}"/>
      ${EV[u.id]().filter(([m]) => m <= NOWQ).map(([m]) => `<circle class="ev" cx="${xOf(m).toFixed(1)}" cy="${yOf(u, valAt(u, m)).toFixed(1)}" r="3"/>`).join('')}
      <line class="cur" x1="320" x2="320" y1="4" y2="128"/><circle class="cd" cx="320" cy="${yOf(u, h[96]).toFixed(1)}" r="4"/></svg>
    <div class="axis"><span style="left:0">Yesterday</span>${[['6 PM', -360], ['12 AM', 0], ['6 AM', 360]].map(([l, m]) => `<span style="left:${(xOf(m) / 3.2).toFixed(2)}%">${l}</span>`).join('')}<span style="left:100%">Now</span></div></div>`;
}
const fmtEv = (u, [m, l, v]) => [hm(m), `${l} · ${fmtF(v ?? valAt(u, m))}`];

/* ---------- each place: what to do now, then what it keeps ---------- */
const sec = (l, r) => `<div class="sec"><span class="eyebrow">${esc(l)}</span>${r}</div>`;
const small = s => `<span class="small">${esc(s)}</span>`;
const note = s => `<div class="hold glass" style="text-align:center;color:var(--ink2)">${esc(s)}</div>`;
function placeHead(id, mono) {
  const k = ASKS[id]();
  return `<div class="ahead" data-g="reach"><span class="eyebrow">Asset Manager · ${esc(APPS.find(a => a.id === id).name)}</span>
    <h1 class="h1">${esc(k.h)}</h1><p class="body">${esc(k.b)}</p>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="mono">${esc(mono)}</span>${tag(k.t)}</div></div>`;
}
const recRow = id => { const o = O(id), k = RASK[id](); return `<button class="member glass" data-a="rec" data-o="${id}"><span class="lb"><b>${esc(o.n)}</b><span>${esc(k.h)}</span></span>${tag(k.t)}</button>`; };
const machLink = (m, l) => `<button class="member glass" data-a="machine" data-m="${m.id}"><span class="lb"><b>${esc(l)}</b><span>${esc(nextLine(m))}</span></span>${I.chev}</button>`;

/* the closed loop: twelve stages round a ring, each holding the assets that stand there now */
const CCAP = 'Each asset stands at one stage. Slide around the ring to read who works on it there.';
const ccIdle = () => `<span class="eyebrow">Slide around it</span><b>Twelve stages</b><span>Recovery meets the next need</span>`;
function chainSVG(L) {
  const R = 78, pt = (deg, r) => { const a = deg * Math.PI / 180; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; };
  return `<svg viewBox="0 0 200 200" aria-hidden="true">${STAGES.map((s, i) => {
    const [x0, y0] = pt(-90 + i * 30 + 3, R), [x1, y1] = pt(-90 + (i + 1) * 30 - 3, R), [dx, dy] = pt(-75 + i * 30, R), [tx, ty] = pt(-75 + i * 30, 94), n = L[i].length;
    return `<path class="seg ${n ? 'on' : ''}" data-s="${i}" d="M${x0.toFixed(1)} ${y0.toFixed(1)}A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}"/>`
      + (n ? `<circle class="dot" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="${(2.6 + Math.min(n, 3) * 1.1).toFixed(1)}"/>` : '')
      + `<text data-s="${i}" x="${tx.toFixed(1)}" y="${(ty + 2.4).toFixed(1)}">${two(i + 1)}</text>`; }).join('')}
    <path class="arrow" d="M97.5 17.5L101 22l-3.5 4.5"/></svg>`;
}
function readStage(i) {
  const L = atStage(), n = L[i].length, cc = $('#cc'), cap1 = $('#ccap'); if (!cc) return;
  cc.innerHTML = `<span class="eyebrow">Stage ${two(i + 1)}</span><b>${esc(STAGES[i][0])}</b><span>${esc(STAGES[i][1])} · ${n ? `${word(n, 1)} here` : 'nothing here now'}</span>`;
  cap1.textContent = n ? L[i].join('. ') + '.' : `Nothing stands at ${STAGES[i][0].toLowerCase()} now.`;
  $$('.chain .seg,.chain text').forEach(e => e.classList.toggle('sel', +e.dataset.s === i));
}
function idleStage() { const cc = $('#cc'); if (!cc) return; cc.innerHTML = ccIdle(); $('#ccap').textContent = CCAP; $$('.chain .seg,.chain text').forEach(e => e.classList.remove('sel')); }

/* stock, the warehouse way: on hand, reserved, available to promise, inbound and unavailable. Made to order has a
   lead time instead of a count */
function stockItems() {
  const g = S.glass, A = g.lots[0], B = g.lots[1], st = S.stock;
  const cnt = (on, res, inb = 0, un = 0) => [['on hand', on], ['reserved', res], ['available to promise', Math.max(0, on - res - un)], ['inbound', inb], ['unavailable', un]];
  return [
    { n: g.n, q: cnt(A.q + B.q, A.q - g.chipped + (g.done ? B.q : 0), 0, g.chipped), note: g.chipped ? `${word(g.chipped)} chipped, waiting for recovery` : '' },
    { n: S.table.n, lead: 'Made to order, about six weeks', note: piece5().st === 'verified' ? 'Piece 05 is available to promise' : 'Piece 05 is unavailable until it is checked' },
    { n: S.chair.n, lead: 'Not released. No stock and no lead time yet' },
    { n: 'Walk-in door gasket', q: cnt(st.gasket.on, st.gasket.res, st.gasket.inb), note: st.gasket.inb ? 'Arrives Tuesday' : '' },
    { n: 'Ice machine water filter', q: cnt(st.filter.on, st.filter.res), note: st.filter.res ? 'One reserved for the sanitizing' : '' },
    { n: 'Combi oven descaler', q: cnt(st.descaler.on, st.descaler.res), note: st.descaler.res ? 'One reserved for Friday’s descaling' : '' },
  ];
}
const stockHTML = () => `<div class="stock">${stockItems().map(x => `<div class="stk glass"><b>${esc(x.n)}</b>
  ${x.lead ? `<span class="lead">${esc(x.lead)}</span>` : `<span class="cts">${x.q.filter(([k, v]) => v || k === 'on hand').map(([k, v]) => `<span><b>${v}</b>${k}</span>`).join('')}</span>`}
  ${x.note ? `<span class="lead">${esc(x.note)}</span>` : ''}</div>`).join('')}</div>`;

const unitHTML = u => {
  const [mn, mx] = todayOf(u), t = tOf(u.id), on = S.cold.sel === u.id, alarm = u.id === 'walkin' && alarmOpen();
  return `<button class="unit glass ${on ? 'sel' : ''}" data-a="unit" data-u="${u.id}" aria-pressed="${on}"><span class="gauge">${gaugeSVG(u)}<b>${fmtF(t)}</b></span>
    <span class="nm">${esc(u.n)}</span><span class="rg">Today ${fmtF(mn)} to ${fmtF(mx)}</span>
    ${alarm ? '<span class="pill coral">Alarm</span>' : t > u.hi ? '<span class="pill amber">Above range</span>' : '<span class="pill sage">In range</span>'}</button>`;
};
function alarmHTML() {
  const c = S.cold, t = tOf('walkin'), pb = okProbe();
  return sec('The walk-in’s alarm', small('Since 10:08 AM'))
    + `<div class="list">${swRow('step', 'cold', 'door', `<span class="tno">1</span><span class="lb"><b>Close the door and check the gasket</b><span>${c.door ? 'Closed. The gasket is torn at the bottom corner; a new one arrives Tuesday' : 'The door rests open on a torn gasket'}</span></span>`, c.door ? '<span class="pill sage">Done</span>' : '<span class="pill">Open</span>')}
      ${swRow('step', 'cold', 'probe', `<span class="tno">2</span><span class="lb"><b>Probe the food on the top shelf</b><span>${c.probe ? `${c.probe.v}°F with ${c.probe.by}. At or below 41°F, so it stays` : pb ? `Use ${pb.code}. ${S.pr.probes.find(p => p.id === 'p2').st === 'failed' ? 'P2 failed its check this morning' : 'It is in date'}` : 'No probe is in date. Check one in Probes'}</span></span>`, c.probe ? '<span class="pill sage">Done</span>' : '<span class="pill">Open</span>')}</div>`
    + (c.door ? `<div class="row-note glass" style="margin-top:8px"><b>${t > 41 ? `Coming down: ${fmtF(t)}` : `Back in range: ${fmtF(t)}`}</b><span>${c.rec.length ? c.rec.map(r => `${fmtF(r.v)} at ${hm(r.m)}`).join(' · ') : 'Reading every few minutes'}</span></div>` : '');
}
const RULE = ['Coolers hold at 41°F or below; freezers at 0°F or below', 'Fifteen minutes above that, and the alarm sounds',
  'Food above 41°F for four hours or more is thrown out', 'A person closes every alarm, with its steps recorded'];
const PROBE_RULE = ['Stir the probe in ice and water for 30 seconds', 'It should read 32°F; 30 to 34°F passes', 'A dial probe is adjusted at its nut; a digital one is reset or retired', 'Readings taken with a failed probe are taken again'];
const EQ_RULE = ['Each machine keeps its service history, parts and technician', 'Its age is counted against the years its maker expects', 'Its way back is written before its last day'];
const ruleHTML = (head, lines) => sec(head, tag('COMMITTED')) + `<ul class="rule glass">${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`;

const probeLine = p => p.st === 'ok' ? `Checked at ${p.read}°F ${p.last}` : p.st === 'failed' ? `Read ${p.read}°F in ice water ${p.last}. 30 to 34°F passes`
  : p.st === 'due' ? `Last checked ${p.last}. Due weekly` : 'Out of service. Swipe right once it passes';
const probePill = p => p.st === 'ok' ? '<span class="pill sage">In date</span>' : p.st === 'failed' ? '<span class="pill coral">Failed</span>' : p.st === 'due' ? '<span class="pill amber">Due</span>' : '<span class="pill">Retired</span>';

Object.assign(APPV, {
  supply() {
    const L = atStage(), r = RECS.filter(id => rwants[id]()).length;
    return placeHead('supply', `Twelve stages · ${srcV()} of ${S.sources.length} sources verified`)
      + `<div class="chain" data-g="chain" role="img" aria-label="The closed loop: twelve stages from intelligence to recovery">${chainSVG(L)}<div class="cc" id="cc">${ccIdle()}</div></div>
      <p class="small chain-cap" id="ccap">${esc(CCAP)}</p>`
      + sec('Object records', small(r ? `${word(r)} ${plural(r, 'wants', 'want')} you` : 'In order')) + `<div class="recs">${RECS.slice().sort((a, b) => rwants[b]() - rwants[a]()).map(recRow).join('')}</div>`
      + sec('Stock', small('Counted five ways')) + stockHTML()
      + sec('Material sources', small('Swipe right as each is proven'))
      + `<div class="list">${S.sources.map(s => swRow('source', 'supply', s.id, `<span class="lb"><b>${esc(s.m)}</b><span>${esc(s.f)} · ${esc(SRC[s.st])}</span><span>${esc(SRC_NEXT[s.st])}</span></span>`,
        `<span class="steps" aria-label="${esc(SRC[s.st])}">${[1, 2, 3].map(k => `<i class="${k <= s.st ? 'on' : ''}"></i>`).join('')}</span>`)).join('')}</div>`;
  },
  cold() {
    const u = UNIT[S.cold.sel], w = WEEK[u.id](), outs = w.filter(Boolean).length, evs = EV[u.id]().filter(([m]) => m >= 0);
    return placeHead('cold', `Four units · read every five minutes`)
      + `<div class="units">${UNITS.map(unitHTML).join('')}</div>`
      + (alarmOpen() ? alarmHTML() : '')
      + sec(`${u.n} · 24 hours`, small('Slide along it')) + histHTML(u)
      + (evs.length ? `<div class="thread glass evs">${evs.map(e => { const [a, b] = fmtEv(u, e); return `<div><span>${esc(a)}</span><span>${esc(b)}</span></div>`; }).join('')}</div>` : '')
      + sec('Seven days', small(`${word(7 - outs)} of seven in range`))
      + `<div class="week">${w.map((d, k) => `<span class="${d ? 'out' : ''} ${k === 6 ? 'today' : ''}"><i></i><em>${esc(dayName(k, true))}</em></span>`).join('')}</div>`
      + w.map((d, k) => d ? `<div class="answer"><p>${esc(dayName(k))}<small>${esc(d)}</small></p></div>` : '').join('')
      + (u.rec ? `<button class="member glass" data-a="rec" data-o="${u.rec}"><span class="lb"><b>The cooler’s record</b><span>${esc(O(u.rec).code)} · its twin reads ${fmtF(tOf(u.id))}</span></span>${I.chev}</button>`
        : machLink(MACHM[u.id], `${u.n}, the machine`))
      + ruleHTML('The house rule', RULE);
  },
  probes() {
    const pr = S.pr;
    return placeHead('probes', 'Four probes · checked weekly in ice water')
      + sec('The probes', small('Right: checked. Left: retire'))
      + `<div class="list">${pr.probes.map(p => swRow('probe', 'probes', p.id, `<span class="tno">${p.code}</span><span class="lb"><b>${esc(p.n)}</b><span>${esc(probeLine(p))}</span><span>${esc(p.kind)} · ${esc(p.at)}</span></span>`, probePill(p))).join('')}</div>`
      + (pr.flagged.length ? sec('Readings to take again', small('Taken with P2')) + `<div class="list">${pr.flagged.map(r => swRow('retake', 'probes', r.id, `<span class="lb"><b>${esc(r.n)}</b><span>${esc(r.was)}, with P2</span></span>`, '<span class="pill amber">Take again</span>')).join('')}</div>` : '')
      + ruleHTML('The ice-water check', PROBE_RULE)
      + (pr.signed ? `<div class="row-note glass" style="margin-top:8px"><b>Signed at ${hm(pr.signed)}</b><span>June L., sample. Every probe is in date or retired.</span></div>` : '');
  },
  equip() {
    return placeHead('equip', `Seven machines · ${word(machOK(), 1)} in date`)
      + sec('Machines', small('Tap one'))
      + `<div class="machs">${machSorted().map(m => `<button class="mach glass" data-a="machine" data-m="${m.id}"><span class="lb"><b>${esc(m.n)}</b><span>${esc(nextLine(m))}</span>
        <span class="lifebar ${m.age / m.life > .75 ? 'late' : ''}" style="--f:${(m.age / m.life).toFixed(3)}"><i></i></span><span>Year ${m.age} of ${m.life}</span></span>${machPill(m)}</button>`).join('')}</div>`
      + ruleHTML('What the house keeps', EQ_RULE);
  },
});

const MID = {
  chair: () => {
    const o = S.chair, open = openChecks(o).length;
    if (o.lvl >= 4) return note('Engineered · production waits');
    return holdHTML('promote', open ? `Record ${word(open, 1)} more ${plural(open, 'check', 'checks')}` : 'Hold to make it Engineered', !open, 'Lift to make it Engineered');
  },
  glass: () => S.glass.done ? note(`Lot B goes to ${S.glass.need.when}`)
    : holdHTML('allocate', S.glass.pending ? `Hold to allocate ${S.glass.need.q} from Lot ${S.glass.pending}` : 'Drag a lot first', !!S.glass.pending, 'Lift to allocate'),
  table: () => piece5().st === 'verified' ? note('Piece 05 is as built') : holdHTML('verify', 'Hold to verify piece 05', true, 'Lift to verify'),
  cooler: () => S.cooler.serviced ? note('Coil cleaning logged') : holdHTML('service', 'Hold to log coil cleaning', true, 'Lift to log it'),
  supply: () => S.glass.chipped ? holdHTML('recover', `Hold to recover ${S.glass.chipped} coupes`, true, 'Lift to send them') : note('Nothing waits for recovery'),
  cold: () => {
    const c = S.cold;
    if (!alarmOpen()) return note('Every unit holds');
    return holdHTML('closeAlarm', alarmReady() ? 'Hold to close the alarm' : !c.door ? 'Close the door first' : !c.probe ? 'Probe the food first' : `Wait for 41°F · now ${fmtF(tOf('walkin'))}`, alarmReady(), 'Lift to close it');
  },
  probes: () => {
    if (S.pr.signed) return note(`Probe log signed at ${hm(S.pr.signed)}`);
    const n = unsettled();
    return holdHTML('signProbes', n ? `${word(n)} to settle first` : 'Hold to sign the probe log', !n, 'Lift to sign it');
  },
  equip: () => { const m = firstDue(); return m ? holdHTML('svc', `Hold to log ${m.log}`, true, 'Lift to log it') : note(mDue('walkin') === 'wait' ? 'The gasket arrives Tuesday' : 'Every machine is in date'); },
};
const OPEN = {}, AFTER = {};

/* ---------- sheets this app opens ---------- */
const repAct = (o, r) => r.st === 'failed' || r.st === 'stale' ? `Make it again from Rev ${o.rev}` : r.st === 'review' ? 'Pass the scale check' : r.st === 'rejected' ? 'Attach the weaver’s license' : '';
const repWhy = (o, r) => ({
  ok: 'It matches the record at its revision.',
  review: `${r.why}. The model measures ${o.dims}, as the record does.`,
  failed: `${r.why}. No usable file was made.`,
  rejected: 'Rights evidence is missing. A texture without it may not be used in anything that leaves the studio.',
  stale: `Made from Rev ${r.rev}. Rev ${o.rev} changed the shape, so this file no longer matches.`,
  processing: `Being made from Rev ${o.rev}.`,
  locked: `${r.why}.`,
})[r.st];
function openRep(oid, rid) {
  const o = O(oid), r = o.reps.find(x => x.id === rid), act = repAct(o, r);
  Sheet.open(`<div class="sh-h" data-g="sheet"><span class="eyebrow">${esc(o.n)} · Representation</span><h2 class="h2">${esc(r.n)}</h2><span class="small">${esc(r.k)}</span></div>
    <div class="sh-b"><div>${pill(r.st)}</div><p class="body" style="margin-top:13px">${esc(repWhy(o, r))}</p>
      <div class="answer"><p>Made from<small>${r.rev ? `Rev ${r.rev} of ${esc(o.code)}` : 'Not made yet'}</small></p></div>
      <div class="answer"><p>May be used for<small>${r.st === 'ok' ? esc(r.use) : 'Nothing, until it is available'}</small></p></div>
      <p class="small" style="margin-top:13px">The record is not this file. It holds every representation, its revision and its uses.</p>
      ${act ? `<button class="hold glass" data-a="repDo" data-o="${oid}" data-r="${rid}" style="margin-top:21px;text-align:center">${esc(act)}</button>` : ''}</div>`, r.n);
}
function openPiece(no) {
  const o = S.table, p = o.pieces[no - 1];
  const rows = p.st === 'planned' ? [['State', 'Not made'], ['Design', `${o.n}, Rev ${o.rev}`], ['In LAD HOME', 'Reserve or enquire']]
    : [['State', p.st === 'verified' ? 'M6 As built, checked against the master' : 'Made, not yet checked'], ['Design', `${o.n}, Rev ${o.rev}`], ['Made', p.made],
      ['Where', p.at], ['Material', 'Composite batch 07'], ['Condition', p.st === 'verified' ? 'As new' : 'New'], ['Way back', 'Ground and returned to PLYMR · planned']];
  Sheet.open(`<div class="sh-h" data-g="sheet"><span class="eyebrow">${esc(o.code)} · Piece ${two(no)} of 10</span><h2 class="h2">${p.st === 'planned' ? 'Not made yet' : 'Its own record'}</h2>
    <span class="small">One design, many pieces. Each keeps its own owner, place, condition and way back.</span></div>
    <div class="sh-b">${rows.map(([k, v]) => `<div class="answer"><p>${esc(k)}<small>${esc(v)}</small></p></div>`).join('')}</div>`, `Piece ${two(no)}`);
}
function openType(tid) {
  const t = TYPES.find(x => x.id === tid), pp = tid === 'pp';
  Sheet.open(`<div class="sh-h" data-g="sheet"><span class="eyebrow">Asset type</span><h2 class="h2">${esc(t.n)}</h2>
    <span class="small">${pp ? 'The cycle. Every asset starts here, bought or made. Once it is checked, it is registered under its type.' : 'Registered assets. Each keeps its own record.'}</span></div>
    <div class="sh-b">${pp ? `<div class="cyc">${CYCLE.map(c => `<span class="pill">${esc(c)}</span>`).join('')}</div>` : ''}
      ${MEMBERS[tid]().map(([h, b, tg, id, how]) => `<button class="member glass" ${how === 'm' ? `data-a="machine" data-m="${id}"` : `data-a="openObj" data-o="${id}"`}><span class="lb"><b>${esc(h)}</b><span>${esc(b)}</span></span>${tag(tg)}</button>`).join('')}</div>`, t.n);
}
const partsLine = m => m.id === 'ice' ? [`Water filter: ${S.stock.filter.on} on hand${S.stock.filter.res ? ', one reserved for this' : ''}`]
  : m.id === 'combi' ? [`Descaler: ${S.stock.descaler.on} on hand${S.stock.descaler.res ? ', one reserved for this' : ''}`] : m.parts;
function openMachine(id) {
  const m = MACHM[id], d = mDue(id), x = S.mach[id]; S.eqOpen = id;
  const done = id === 'bev' ? (S.cooler.serviced ? ['Coils cleaned today'] : []) : x.done ? [`${cap(m.noun)} logged today at ${hm(x.done)}`] : [];
  Sheet.open(`<div class="sh-h" data-g="sheet"><span class="eyebrow">Equipment · ${esc(m.mk)}</span><h2 class="h2">${esc(m.n)}</h2>
    <div class="lifeg"><span class="lifebar ${m.age / m.life > .75 ? 'late' : ''}" style="--f:${(m.age / m.life).toFixed(3)}"><i></i></span><span class="small">Year ${m.age} of the ${m.life} its maker expects</span></div></div>
    <div class="sh-b">
      <div class="answer"><p>Next service<small>${esc(nextLine(m))}</small></p>${machPill(m)}</div>
      <div class="answer"><p>Warranty<small>${esc(m.warr)}</small></p></div>
      <div class="answer"><p>Service history<small>${[...done, ...m.hist].map(esc).join('<br>')}</small></p></div>
      <div class="answer"><p>Parts<small>${partsLine(m).map(esc).join('<br>')}</small></p></div>
      <div class="answer"><p>Technician<small>${esc(m.tech)}</small></p></div>
      <div class="answer"><p>Way back<small>${esc(m.back)}</small></p></div>
      ${m.rec ? `<button class="member glass" data-a="openObj" data-o="${m.rec}"><span class="lb"><b>Open its full record</b><span>${esc(O(m.rec).code)} · representations, passport and twin</span></span>${I.chev}</button>` : ''}
      ${d ? `<div style="margin-top:21px">${holdHTML('svcSheet', `Hold to log ${m.log}`, d !== 'wait', 'Lift to log it')}</div>` : ''}
    </div>`, m.n);
}

/* ---------- invite and the lotus ---------- */
const INVITE = { cap: 'Slide to choose, lift to send', items: () => [{ k: 'tech', l: 'Call a technician', s: 'Equipment' }, { k: 'maker', l: 'Invite a maker', s: 'MA|KR' }, { k: 'share', l: 'Share a record', s: 'Link' }],
  pick: (it, e) => { fx.sel(e); toast(it.k === 'tech' ? 'A service request is ready for the technician on record. This is a sample, so nothing was sent.' : it.k === 'maker' ? 'Invite ready for MA|KR. This is a sample, so nothing was sent.' : 'A link to this record is ready. Sample only.'); } };
const ASK = {
  next: { q: 'What needs me next', a: () => {
    const out = [...['cold', 'probes', 'equip'].filter(id => pwants[id]()).map(id => { const k = ASKS[id](); return [k.h, k.b, k.t]; }),
      ...(S.glass.chipped ? [[`${word(S.glass.chipped)} chipped coupes wait for recovery`, 'Hold the long key in Supply to send them to glass recycling.', 'COMMITTED']] : []),
      ...RECS.filter(id => rwants[id]()).map(id => { const k = RASK[id](); return [`${O(id).n}: ${k.h}`, k.b, k.t]; })];
    return out.length ? out : [['Nothing needs you right now', 'Every asset is in order.', 'COMMITTED']]; } },
  warm: { q: 'What ran warm today', a: () => UNITS.map(u => { const [mn, mx] = todayOf(u), w = WEEK[u.id]()[6];
    return [`${u.n}: ${fmtF(mn)} to ${fmtF(mx)}`, w ? `${w}.` : `In range all day. Safe at ${fmtF(u.hi)} or below.`, 'VERIFIED']; }) },
  own: { q: 'What do we own already', a: () => TYPES.filter(t => t.id !== 'pp').flatMap(t => MEMBERS[t.id]().map(([h, b, tg]) => [`${t.n}: ${h}`, `${b}.`, tg]))
    .concat([['Procurement & Product: the chair', 'A design only. Nothing owned yet.', 'COMMITTED']]) },
  buy: { q: 'What can be bought today', a: () => [
    [S.chair.n, S.chair.lvl >= 5 ? 'Yes.' : `Not yet. Buying needs a production master and a confirmed price; it is ${LEVELS[S.chair.lvl][0]}. Request sourcing, or keep it in Dream Home.`, 'COMMITTED'],
    [S.glass.n, `Yes, ${money(S.glass.each)} each. Check the ${owned()} owned first.`, 'VERIFIED'],
    [S.table.n, `Pieces ${two(made() + 1)} to 10 can be reserved. Each is made to order.`, 'COMMITTED'],
    ['Spares', 'A walk-in door gasket is inbound for Tuesday. Filters and descaler are on hand.', 'VERIFIED']] },
  apart: { q: 'How does each come apart', a: () => [
    [S.chair.n, S.chair.apart ? S.chair.parts.map(p => `${p[0]}: ${p[3].toLowerCase()}`).join('. ') + '.' : 'Not recorded yet. It must be recorded before the chair can be Engineered.', S.chair.apart ? 'COMMITTED' : 'NOT RECORDED'],
    [S.glass.n, 'One piece of crystal. Chipped glasses leave service for glass recycling.', 'COMMITTED'],
    [S.table.n, 'Unscrew the pin. Top and base are ground and returned to PLYMR as aggregate; planned, not yet done.', 'FORECAST'],
    [S.cooler.n, 'A certified technician recovers the refrigerant first; then steel, glass and the light.', 'COMMITTED']] },
  life: { q: 'Where is each in its life', a: () => atStage().map((l, i) => [i, l]).filter(([, l]) => l.length).map(([i, l]) => [`${two(i + 1)} ${STAGES[i][0]}`, `${l.join('. ')}.`, 'CALCULATED']) },
};

/* ---------- this app's taps ---------- */
/* a change to one part of the sample or several, with its undo */
function change(keys, msg, fn, quiet) {
  const ks = [].concat(keys), snap = JSON.stringify(ks.map(k => S[k])), n = S.log.length;
  fn(S[ks[0]]);
  if (!quiet) { rerenderApp(); refreshHome(); }
  toast(typeof msg === 'function' ? msg() : msg, () => { const v = JSON.parse(snap); ks.forEach((k, i) => { S[k] = v[i]; }); S.log.length = n; rerenderApp(); refreshHome(); });
}
function makeAgain(oid, r) {
  r.st = 'processing';
  setTimeout(() => {
    const o = O(oid), x = o.reps.find(y => y.id === r.id); if (!x || x.st !== 'processing') return;
    x.st = 'ok'; x.rev = o.rev; log(oid, `${x.n} made from Rev ${o.rev}`); Snd.sel(); H.fire([6, 24, 6], null);
    rerenderApp(); refreshHome(); toast(`${x.n} made from Rev ${o.rev}.`);
  }, 1400);
}
/* once its door is closed the walk-in comes down a degree a reading, to 38°F. The long key is repainted only when
   its words change, so a hold in progress is never cut short */
let coldMid = '';
function coolDown(run) {
  const c = S.cold; if (c.run !== run || !c.door || c.t.walkin <= 38) return;
  c.t.walkin -= 1; c.rec.push({ m: c.recAt + (c.rec.length + 1) * 3, v: c.t.walkin });
  if (c.t.walkin === 41) { Snd.sel(); H.fire([6, 24, 6], null); }
  if (S.view === 'cold') {
    const sc = $('#appScroll'), top = sc.scrollTop; sc.innerHTML = APPV.cold(); flowView(sc); sc.scrollTop = top;
    const m = MID.cold(); if (m !== coldMid) { coldMid = m; paintMid(); }
  }
  refreshHome();
  setTimeout(() => coolDown(run), 1200);
}
function logSvc(id, e) {
  const m = MACHM[id]; fx.ok(e);
  change(['mach', 'stock', 'cooler'], `${m.n}: ${m.noun} logged. Next due in ${m.next}.`, () => {
    if (id === 'bev') { S.cooler.serviced = true; log('cooler', 'Coil cleaning logged'); } else S.mach[id].due = null;
    S.mach[id].done = nowMin();
    if (id === 'ice') { S.stock.filter.on--; S.stock.filter.res--; }
    if (id === 'combi') { S.stock.descaler.on--; S.stock.descaler.res--; }
  });
}
const A_APP = {
  rep(d, e) { fx.tap(e); openRep(d.o, d.r); },
  repDo(d, e) {
    const o = O(d.o), r = o.reps.find(x => x.id === d.r); Sheet.close();
    if (r.st === 'failed' || r.st === 'stale') { fx.sel(e); makeAgain(d.o, r); rerenderApp(); refreshHome(); toast(`Making the ${r.n} from Rev ${o.rev}.`); return; }
    if (r.st === 'review') { fx.ok(e); change(d.o, `Scale check passed for the ${r.n}.`, () => { r.st = 'ok'; log(d.o, `${r.n} passed its scale check`); }); return; }
    if (r.st === 'rejected') { fx.ok(e); change(d.o, 'The weaver’s license is attached. The cane texture can be used.', () => { r.st = 'ok'; log(d.o, 'Rights evidence attached to the cane texture'); }); }
  },
  piece(d, e) { fx.tap(e); openPiece(+d.no); },
  type(d, e) { fx.tap(e); openType(d.t); },
  openObj(d, e) { fx.nav(e); Sheet.close(); setTimeout(() => openApp(d.o), 260); },
  rec(d, e, el) { fx.nav(e); openApp(d.o, el); },
  machine(d, e) { fx.tap(e); openMachine(d.m); },
  unit(d, e) { if (S.cold.sel === d.u) return; fx.sel(e); S.cold.sel = d.u; rerenderApp(); },
  revise(d, e) {
    fx.sel(e);
    change('chair', () => { const o = S.chair, stale = o.reps.filter(r => r.st === 'stale').length, carried = o.reps.filter(r => !r.geo).length;
      return `Rev 4. ${word(stale)} ${plural(stale, 'file reads', 'files read')} the shape and ${plural(stale, 'is', 'are')} out of date; ${word(carried, 1)} textures carry forward.`; }, o => {
      o.rev = 4; o.seat = 44; o.revs.push([4, 'Seat raised 2 cm']);
      o.reps.forEach(r => { if (!r.geo) return; if (r.id === 'cad') { if (r.st !== 'locked') { r.st = 'locked'; r.why = 'Rev 4 is not Engineered yet. Rev 3’s drawing stays in its history'; } } else if (r.st !== 'processing') r.st = 'stale'; });
      o.checks.forEach(c => { if (c.geo) c.done = false; });
      if (o.lvl >= 4) { o.lvl = 3; o.stage = 3; }
      log('chair', 'Rev 4: seat raised 2 cm');
    });
  },
};

/* ---------- commitments ---------- */
const COMMIT = {
  promote(e) {
    fx.ok(e);
    change('chair', `Rev ${S.chair.rev} is Engineered. The production master waits for certification and a confirmed price.`, o => { o.lvl = 4; o.stage = 4; const cad = o.reps.find(r => r.id === 'cad'); cad.why = ''; makeAgain('chair', cad); log('chair', `Rev ${o.rev} raised to M4 Engineered`); });
  },
  allocate(e) {
    fx.ok(e); const q = S.glass.need.q;
    change('glass', `${word(q)} coupes allocated from Lot B. Nothing to buy: ${money(q * S.glass.each)} kept. The request closes.`.replace(/^./, c => c.toUpperCase()), o => {
      const l = o.lots.find(x => x.id === o.pending); l.st = 3; l.at = `${o.need.n}, ${o.need.when}`; o.done = true; o.pending = null;
      log('glass', `Lot ${l.id} allocated to the ${o.need.n.toLowerCase()}`);
    });
  },
  verify(e) {
    fx.ok(e);
    change('table', 'Piece 05 is as built against Rev 2. It moves to Furniture with its own record.', o => { const p = o.pieces[4]; p.st = 'verified'; p.at = 'The studio, waiting for a home'; log('table', 'Piece 05 verified as built'); });
  },
  service(e) {
    fx.ok(e);
    change('cooler', 'Coil cleaning logged. Next due in three months.', o => { o.serviced = true; log('cooler', 'Coil cleaning logged'); });
  },
  recover(e) {
    fx.ok(e); const n = S.glass.chipped;
    change('glass', `${word(n)} chipped coupes go to glass recycling. Lot A holds ${S.glass.lots[0].q - n}.`, o => { o.lots[0].q -= n; o.recovered += n; o.chipped = 0; log('glass', `${word(n)} chipped coupes sent to glass recycling`); });
  },
  closeAlarm(e) {
    fx.ok(e);
    change('cold', `Alarm closed at ${hm(nowMin())}. The walk-in reads ${fmtF(tOf('walkin'))}; the excursion stays in its history.`, c => { c.closed = true; c.closedAt = Math.max(nowMin(), c.recAt + c.rec.length * 3); });
  },
  signProbes(e) {
    fx.ok(e);
    change('pr', `Probe log signed at ${hm(nowMin())}. June L., sample.`, p => { p.signed = nowMin(); });
  },
  svc(e) { const m = firstDue(); if (m) logSvc(m.id, e); },
  svcSheet(e) { Sheet.close(); logSvc(S.eqOpen, e); },
};
const HOLD = {
  promote: { dur: 1300, off: 'Record every check first.' }, allocate: { off: 'Drag Lot B onto the reception first.' },
  closeAlarm: { dur: 1200, get off() { return !S.cold.door ? 'Close the door and check the gasket first.' : !S.cold.probe ? 'Probe the food on the top shelf first.' : 'Wait until the walk-in reads 41°F.'; } },
  signProbes: { off: 'Check or retire every probe, and take its flagged readings again.' },
  svcSheet: { off: 'The new gasket arrives Tuesday. Log it once it is fitted.' },
};

/* ---------- swipe rows: what right and left mean here ---------- */
const SWIPE = {
  check: { r: 'Record it', l: 'Leave open', leave: false,
    go(id, right, e) {
      const o = S.chair, c = o.checks.find(x => x.id === id);
      if (!right) { fx.tap(e); toast(`Left open: ${c.n.toLowerCase()}.`); return; }
      if (checkDone(o, c)) { fx.tap(e); toast('Already recorded.'); return; }
      fx.sel(e);
      if (id === 'rights') { change('chair', 'The weaver’s license is attached. The cane texture can be used.', x => { x.reps.find(r => r.id === 'cane').st = 'ok'; log('chair', 'Rights evidence attached to the cane texture'); }, true); return; }
      change('chair', `Recorded: ${c.n.toLowerCase()}. June L., sample.`, x => { const cc = x.checks.find(y => y.id === id); cc.done = true; if (id === 'apart') x.apart = true; log('chair', `Recorded: ${c.n.toLowerCase()}`); }, true);
    } },
  shelf: { r: 'Restocked', l: 'Flag it', leave: false,
    go(id, right, e) {
      const s = S.cooler.shelves.find(x => x.id === id);
      if (right && s.have >= s.of) { fx.tap(e); toast(`${s.n} is already full.`); return; }
      fx.sel(e);
      if (right) change('cooler', `${s.n}: restocked to ${s.of}.`, o => { const x = o.shelves.find(y => y.id === id); x.have = x.of; x.flag = false; log('cooler', `${s.n} restocked`); }, true);
      else change('cooler', `${s.n} flagged for the market hall lead.`, o => { o.shelves.find(y => y.id === id).flag = true; log('cooler', `${s.n} flagged`); }, true);
    } },
  source: { r: 'One step on', l: 'Leave it', leave: false,
    go(id, right, e) {
      const s = S.sources.find(x => x.id === id);
      if (!right) { fx.tap(e); toast(`Left as it is: ${s.m}, ${SRC[s.st].toLowerCase()}.`); return; }
      if (s.st === 3) { fx.tap(e); toast(`${s.m} is already verified.`); return; }
      fx.sel(e);
      change('sources', `${s.m}: ${SRC[s.st + 1].toLowerCase()}.`, l => { l.find(x => x.id === id).st++; }, true);
    } },
  step: { r: 'Done', l: 'Not yet', leave: false,
    go(id, right, e) {
      const c = S.cold;
      if (!right) { fx.tap(e); toast('Left open. The alarm stays open with it.'); return; }
      if (id === 'door') {
        if (c.door) { fx.tap(e); toast('The door is already closed.'); return; }
        fx.sel(e); coldMid = '';
        change('cold', 'Door closed. The walk-in starts to come down.', x => { x.door = true; x.recAt = nowMin(); x.rec = []; x.run++; }, true);
        const run = S.cold.run; setTimeout(() => coolDown(run), 1200); return;
      }
      if (c.probe) { fx.tap(e); toast('The food is already probed.'); return; }
      const p = okProbe(); if (!p) { fx.warn(e); toast('No probe is in date. Check one in Probes first.'); return; }
      fx.sel(e);
      change('cold', `Top shelf: 40°F with ${p.code}. At or below 41°F, so the food stays.`, x => { x.probe = { v: 40, by: p.code }; }, true);
    } },
  probe: { r: 'Checked at 32°F', l: 'Out of service', leave: false,
    go(id, right, e) {
      const p = S.pr.probes.find(x => x.id === id);
      if (right && p.st === 'ok' && /today/.test(p.last)) { fx.tap(e); toast(`${p.code} was checked ${p.last}.`); return; }
      if (!right && p.st === 'out') { fx.tap(e); toast(`${p.code} is already out of service.`); return; }
      fx.sel(e);
      if (right) change('pr', p.st === 'failed' ? `${p.code} adjusted at its nut and checked at 32°F. Back in service.` : `${p.code} checked at 32°F in ice water.`, pr => { const x = pr.probes.find(y => y.id === id); x.st = 'ok'; x.read = 32; x.last = `today at ${hm(nowMin())}`; }, true);
      else change('pr', () => { const q = okProbe(); return `${p.code} is out of service.${q ? ` Take readings with ${q.code}.` : ' No probe is in date now.'}`; }, pr => { pr.probes.find(y => y.id === id).st = 'out'; }, true);
    } },
  retake: { r: 'Taken again', l: 'Leave it', leave: (id, right) => right && !!okProbe(),
    go(id, right, e) {
      const r = S.pr.flagged.find(x => x.id === id);
      if (!right) { fx.tap(e); toast(`${r.n}: left to take again.`); return; }
      const p = okProbe(); if (!p) { fx.warn(e); toast('No probe is in date. Check one first.'); return; }
      fx.sel(e);
      change('pr', `${r.n}: ${r.again}°F with ${p.code}. The first reading stays in the log, marked.`, pr => { pr.flagged = pr.flagged.filter(x => x.id !== id); }, true);
    } },
};

/* ---------- this app's own gestures ---------- */
let capT = 0, chainT = 0, histT = 0;
const snapBack = a => { a.ghost.style.transition = 'transform .4s var(--ease)'; a.ghost.style.setProperty('--gx', '0px'); a.ghost.style.setProperty('--gy', '0px'); setTimeout(() => { a.ghost.remove(); a.el.classList.remove('lift'); }, 400); };
const G_APP = {
  /* slide along the ladder to read each level; it settles back on where the object is */
  ladder: {
    capture: false,
    down(a, e) { a.r = $('.track', a.el).getBoundingClientRect(); a.o = O(a.el.dataset.o); clearTimeout(capT); this.at(a, e); },
    at(a, e) {
      const i = clamp(Math.floor((e.clientX - a.r.left) / (a.r.width / 7)), 0, 6);
      if (i !== a.i) { a.i = i; $$('.st', a.el).forEach((s, j) => s.classList.toggle('read', j === i)); $('.lcap', a.el).innerHTML = capHTML(a.o, i); fx.detent(); }
    },
    move(a, e) { if (!a.dir && a.d > 8) { a.dir = Math.abs(a.dx) > Math.abs(a.dy) ? 'x' : 'y'; if (a.dir === 'x') try { a.el.setPointerCapture(e.pointerId); } catch (x) {} } if (a.dir !== 'y') this.at(a, e); },
    up(a, e, cancel) {
      if (!cancel && a.dir !== 'y') { swallow(); fx.tap(e); }
      capT = setTimeout(() => { const l = $('.ladder'); if (!l) return; $$('.st', l).forEach(s => s.classList.remove('read')); $('.lcap', l).innerHTML = capHTML(O(l.dataset.o), O(l.dataset.o).lvl); }, 2600);
    },
  },
  /* slide around the closed loop to read each stage; it settles back after a breath */
  chain: {
    down(a, e) { a.r = $('svg', a.el).getBoundingClientRect(); a.i = -1; clearTimeout(chainT); this.at(a, e); },
    at(a, e) {
      const dx = e.clientX - (a.r.left + a.r.width / 2), dy = e.clientY - (a.r.top + a.r.height / 2);
      if (Math.hypot(dx, dy) < a.r.width * .16) return;
      const i = Math.floor(((Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360) / 30) % 12;
      if (i !== a.i) { a.i = i; readStage(i); fx.detent(); }
    },
    move(a, e) { this.at(a, e); },
    up(a, e, cancel) { if (a.i >= 0 && !cancel) { swallow(); fx.tap(e); } chainT = setTimeout(idleStage, 2600); },
  },
  /* slide along twenty-four hours to read each quarter hour and what happened then */
  hist: {
    capture: false,
    down(a, e) { a.u = UNIT[a.el.dataset.u]; a.r = $('svg', a.el).getBoundingClientRect(); a.h = hist(a.u); a.i = -1; clearTimeout(histT); a.el.classList.add('scrub'); this.at(a, e); },
    at(a, e) {
      const i = clamp(Math.round((e.clientX - a.r.left) / a.r.width * 96), 0, 96); if (i === a.i) return; a.i = i;
      const x = (i / 96 * 320).toFixed(1), cur = $('.cur', a.el), cd = $('.cd', a.el), m = mAt(i), ev = EV[a.u.id]().find(([em]) => em <= NOWQ && Math.abs(em - m) <= 7);
      cur.setAttribute('x1', x); cur.setAttribute('x2', x); cd.setAttribute('cx', x); cd.setAttribute('cy', yOf(a.u, a.h[i]).toFixed(1));
      $('.hcap', a.el).innerHTML = `<b>${i === 96 ? 'Now' : esc(whenOf(m))}</b> · ${fmtF(a.h[i])}${ev ? ` · ${esc(ev[1])}` : ''}`;
      if (i % 4 === 0 || ev) fx.detent();
    },
    move(a, e) { if (!a.dir && a.d > 8) { a.dir = Math.abs(a.dx) > Math.abs(a.dy) ? 'x' : 'y'; if (a.dir === 'x') try { a.el.setPointerCapture(e.pointerId); } catch (x) {} } if (a.dir !== 'y') this.at(a, e); },
    up(a, e, cancel) {
      if (!cancel && a.dir !== 'y') { swallow(); fx.tap(e); }
      histT = setTimeout(() => { const h = $('.hist'); if (!h) return; h.classList.remove('scrub'); $('.hcap', h).innerHTML = hcapIdle(UNIT[h.dataset.u]); }, 2600);
    },
  },
  /* drag a lot onto what needs it */
  lot: {
    down(a) { a.rects = $$('[data-drop]').map(o => [o.dataset.drop, o.getBoundingClientRect(), o]); },
    move(a, e) {
      if (!a.ghost) {
        if (a.d < 8) return;
        const r = a.el.getBoundingClientRect(), ar = app.getBoundingClientRect();
        a.ghost = a.el.cloneNode(true); a.ghost.classList.add('ghost'); a.ghost.removeAttribute('data-g');
        a.ghost.style.left = `${r.left - ar.left}px`; a.ghost.style.top = `${r.top - ar.top}px`; a.ghost.style.width = `${r.width}px`; app.appendChild(a.ghost);
        a.el.classList.add('lift'); fx.detent(); Snd.nav();
      }
      a.ghost.style.setProperty('--gx', `${a.dx}px`); a.ghost.style.setProperty('--gy', `${a.dy}px`);
      const hit = a.rects.find(([, r]) => e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom), id = hit ? hit[0] : null;
      if (id !== a.over) { a.over = id; a.rects.forEach(([o, , el]) => el.classList.toggle('hot', o === id)); if (id) fx.detent(); }
    },
    up(a, e, cancel) {
      if (!a.ghost) { if (!cancel && a.d < 8) toast('Drag a lot onto the reception to allocate it.'); return; }
      swallow(); a.rects.forEach(([, , el]) => el.classList.remove('hot'));
      const l = S.glass.lots.find(x => x.id === a.el.dataset.lot);
      if (!a.over || cancel) { snapBack(a); return; }
      if (l.st === 4) { snapBack(a); fx.warn(e); toast(`Lot ${l.id} is in service at the ${l.at.toLowerCase()}. Use what is in storage first.`); return; }
      a.ghost.remove(); S.glass.pending = l.id; fx.sel(e); rerenderApp();
    },
  },
};
