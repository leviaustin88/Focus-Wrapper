/* ==========================================================================
   The Asset Manager: its own app, on the touch frame. Part two of three: the app.
   Every asset is filed by type. Procurement & Product is the cycle: a need, a check of what is owned, then buying
   or making, a check, and registering it under its type. One record per object. An image, a 3D file, a drawing or a listing is a representation of the object; the record
   holds their revisions, how far the object has matured (M0 to M6) and what each representation may be used for.
   Four sample objects, one of each kind of identity:
   the chair is designed first (pipeline B) and has no physical piece yet; the glass was digitized from the shelf
   (pipeline A) and is tracked by lot; the side table is one design made as a numbered edition, each piece its own
   record; the cooler has a twin, its model kept with readings from the cooler itself.
   ========================================================================== */

/* ---------- the sample: one library, four objects, one clock ---------- */
const T0 = Date.now(), START = 10 * 60 + 48;
const nowMin = () => START + (Date.now() - T0) / 60000;
const DAY = new Date().toLocaleDateString('en-US', { weekday: 'long' });
const money = n => `$${n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
const two = n => String(n).padStart(2, '0');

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
/* the life of a product, and who works on it at each stage */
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

const APPS = [
  { id: 'chair', app: 'Procurement & Product', name: 'Chair', c: 'var(--c1)' },
  { id: 'glass', app: 'Glassware', name: 'Glass', c: 'var(--c2)' },
  { id: 'table', app: 'Procurement & Product', name: 'Table', c: 'var(--c3)' },
  { id: 'cooler', app: 'Equipment', name: 'Cooler', c: 'var(--c4)' },
];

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
    each: 18, done: false, pending: null,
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
};
const O = id => S[id];
const log = (o, what) => S.log.push({ o, t: nowMin(), what });
const eventsOf = id => S[id].events + S.log.filter(x => x.o === id).length;
const lastOf = id => { const l = S.log.filter(x => x.o === id).pop(); return l ? l.what : null; };

/* the model, kept plain */
const rightsOK = o => !o.reps.some(r => r.st === 'rejected');
const checkDone = (o, c) => c.id === 'rights' ? rightsOK(o) : !!c.done;
const openChecks = o => o.checks.filter(c => !checkDone(o, c));
const needsFix = o => o.reps.filter(r => /failed|stale|rejected|review/.test(r.st));
const made = () => S.table.pieces.filter(p => p.st !== 'planned').length;
const verified = () => S.table.pieces.filter(p => p.st === 'verified').length;
const piece5 = () => S.table.pieces[4];
const inTol = (v, m) => Math.abs(v - m) <= S.table.tol + 1e-9;
const short = () => S.cooler.shelves.filter(s => s.have < s.of && !s.flag);
const wants = {
  chair: () => S.chair.lvl < 4 || needsFix(S.chair).length > 0,
  glass: () => !S.glass.done,
  table: () => piece5().st !== 'verified',
  cooler: () => short().length > 0 || !S.cooler.serviced,
};
const ringP = () => Object.fromEntries(APPS.map(a => [a.id, S[a.id].lvl / 6]));
const RING_READ = {
  chair: () => [LEVELS[S.chair.lvl][0], `${LEVELS[S.chair.lvl][1]} · Rev ${S.chair.rev}`, 'COMMITTED'],
  glass: () => [LEVELS[S.glass.lvl][0], `${LEVELS[S.glass.lvl][1]} · bought in`, 'VERIFIED'],
  table: () => [LEVELS[S.table.lvl][0], `${LEVELS[S.table.lvl][1]} · ${verified()} as built`, 'VERIFIED'],
  cooler: () => [LEVELS[S.cooler.lvl][0], `${LEVELS[S.cooler.lvl][1]} · live twin`, 'VERIFIED'],
};

/* what each object asks of you right now, in a line */
const ASKS = {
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
const MEMBERS = {
  pp: () => [
    [S.chair.n, `A design at Rev ${S.chair.rev}, ${LEVELS[S.chair.lvl][1]}. Not released to make`, 'COMMITTED', 'chair'],
    ...S.table.pieces.filter(p => p.st === 'made').map(p => [`${S.table.n}, piece ${two(p.no)}`, 'Made, waiting for its check against the master', 'COMMITTED', 'table']),
    [`${S.table.n}, pieces ${two(made() + 1)} to 10`, `${word(10 - made())} to make, to order`, 'FORECAST', 'table'],
    ...(S.glass.done ? [] : [[`${S.glass.need.q} coupes for ${S.glass.need.when}`, 'A request. Owned lots are checked before anything is bought', 'CALCULATED', 'glass']]),
  ],
  furniture: () => S.table.pieces.filter(p => p.st === 'verified').map(p => [`${S.table.n}, piece ${two(p.no)}`, p.at, 'VERIFIED', 'table']),
  glassware: () => S.glass.lots.map(l => [`Lot ${l.id}, ${l.q} coupes`, `${LIFE[l.st]}, ${l.at}`, 'VERIFIED', 'glass']),
  equipment: () => [[S.cooler.n, `Market hall, grab-and-go wall. ${S.cooler.temp}°F at ${hm(S.cooler.read)}`, 'VERIFIED', 'cooler']],
};
const SUMMARY = {
  pp: () => cap(listJoin(['one design', `${word(10 - verified(), 1)} table ${plural(10 - verified(), 'piece', 'pieces')}`, ...(S.glass.done ? [] : ['one request'])])),
  furniture: () => `${word(verified())} table ${plural(verified(), 'piece', 'pieces')}, as built`,
  glassware: () => `${S.glass.lots.reduce((s, l) => s + l.q, 0)} coupes in two lots`,
  equipment: () => 'One beverage cooler',
};
const wantCount = () => APPS.filter(a => wants[a.id]()).length;

/* ---------- what the frame asks of this app ---------- */
const HOME = {
  eyebrow: () => `${DAY} · Asset Manager`,
  head: () => { const n = wantCount(); return n ? `${word(n)} ${plural(n, 'object wants', 'objects want')} you` : 'Every object is in order'; },
  idle: () => ['Touch the rings', 'Seven levels', 'How far each object has come'],
  rings: 'Four rings: how far each object has matured', deck: 'The four objects',
  below: () => `<div class="sec"><span class="eyebrow">Asset types</span><span class="small">Tap one</span></div>
    <div class="types">${TYPES.map(t => `<button class="type glass ${t.id === 'pp' ? 'cycle' : ''}" data-a="type" data-t="${t.id}"><span class="lb"><b>${esc(t.n)}</b><span>${esc(SUMMARY[t.id]())}</span></span>${t.id === 'pp' ? '<span class="pill">The cycle</span>' : '<span></span>'}${I.chev}</button>`).join('')}</div>`,
};
const ARRIVE = { eyebrow: 'Asset Manager · Sample', h: 'One record each', body: 'A chair, a glass, a table and a cooler, filed by type. Procurement & Product is the cycle where each is bought or made. Press, hold and slide from any corner.' };
const YOU = {
  name: 'June L.', role: 'Asset lead · sample person', note: 'Sample assets, people and records. Nothing leaves this device.',
  grammar: [
    ['Tap a corner', 'Its main action'], ['Hold a corner', 'Every choice, then slide and lift'], ['Flick out of a corner', 'Choose without waiting'],
    ['Double-tap the leaf', 'Back'], ['Pull the top down', 'The top keys come to your thumb'], ['Slide the rail, then pause', 'The object opens'],
    ['Tap a type', 'Everything filed under it'], ['Slide along the ladder', 'Read each level'], ['Swipe a row', 'Right to record, left to leave open'], ['Drag a lot', 'Onto what needs it'],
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
  const o = O(id), k = ASKS[id]();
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
    glass: () => [['Batch', 'Two lots: A (48) and B (24)'], ['Physical pieces', 'Counted by lot, not one by one'], ['Placement', `Lot A: ${o.lots[0].at}. Lot B: ${o.lots[1].at}`]],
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
    ['MA|KR', 'Develop and make', [o.lvl >= 4 ? `Engineering set at Rev ${o.rev}` : 'Engineering pending', 'Manufacturing not released', 'No physical pieces yet']],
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

/* ---------- inside each object: what to do now, then the record ---------- */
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
          <span class="q">${l.q}</span><span class="lb"><b>Lot ${l.id} · ${esc(LIFE[l.st])}</b><span>${esc(l.at)}</span><span class="life">${LIFE.map((s, i) => `<i class="${i <= l.st ? 'on' : ''}"></i>`).join('')}</span></span></div>`; }).join('')}</div>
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
const MID = {
  chair: () => {
    const o = S.chair, open = openChecks(o).length;
    if (o.lvl >= 4) return `<div class="hold glass" style="text-align:center;color:var(--ink2)">Engineered · production waits</div>`;
    return holdHTML('promote', open ? `Record ${word(open, 1)} more ${plural(open, 'check', 'checks')}` : 'Hold to make it Engineered', !open, 'Lift to make it Engineered');
  },
  glass: () => S.glass.done ? `<div class="hold glass" style="text-align:center;color:var(--ink2)">Lot B goes to ${esc(S.glass.need.when)}</div>`
    : holdHTML('allocate', S.glass.pending ? `Hold to allocate ${S.glass.need.q} from Lot ${S.glass.pending}` : 'Drag a lot first', !!S.glass.pending, 'Lift to allocate'),
  table: () => piece5().st === 'verified' ? `<div class="hold glass" style="text-align:center;color:var(--ink2)">Piece 05 is as built</div>`
    : holdHTML('verify', 'Hold to verify piece 05', true, 'Lift to verify'),
  cooler: () => S.cooler.serviced ? `<div class="hold glass" style="text-align:center;color:var(--ink2)">Coil cleaning logged</div>`
    : holdHTML('service', 'Hold to log the coil cleaning', true, 'Lift to log it'),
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
      ${MEMBERS[tid]().map(([h, b, tg, oid]) => `<button class="member glass" data-a="openObj" data-o="${oid}"><span class="lb"><b>${esc(h)}</b><span>${esc(b)}</span></span>${tag(tg)}</button>`).join('')}</div>`, t.n);
}

/* ---------- invite and the lotus ---------- */
const INVITE = { cap: 'Slide to choose, lift to send', items: () => [{ k: 'maker', l: 'Invite a maker', s: 'MA|KR' }, { k: 'client', l: 'Hand to a client', s: 'LAD HOME' }, { k: 'share', l: 'Share this record', s: 'Link' }],
  pick: (it, e) => { fx.sel(e); toast(it.k === 'maker' ? 'Invite ready for MA|KR. This is a sample, so nothing was sent.' : it.k === 'client' ? 'The client sees only what LAD HOME may show. Sample only.' : 'A link to this record is ready. Sample only.'); } };
const ASK = {
  next: { q: 'What needs me next', a: () => { const w = APPS.filter(a => wants[a.id]()); return w.length ? w.map(a => { const k = ASKS[a.id](); return [k.h, k.b, k.t]; }) : [['Nothing needs you right now', 'Every object is in order.', 'COMMITTED']]; } },
  stale: { q: 'What is out of date', a: () => { const out = APPS.flatMap(a => O(a.id).reps.filter(r => /stale|failed/.test(r.st)).map(r => [`${O(a.id).n}: ${r.n}`, r.st === 'stale' ? `Made from Rev ${r.rev}; the record is at Rev ${O(a.id).rev}.` : `${r.why}.`, 'CALCULATED']));
    return out.length ? out : [['Every file matches its revision', 'Nothing to make again.', 'CALCULATED']]; } },
  buy: { q: 'What can be bought today', a: () => [
    [S.chair.n, S.chair.lvl >= 5 ? 'Yes.' : `Not yet. Buying needs a production master and a confirmed price; it is ${LEVELS[S.chair.lvl][0]}. Request sourcing, or keep it in Dream Home.`, 'COMMITTED'],
    [S.glass.n, `Yes, ${money(S.glass.each)} each. Check the ${S.glass.lots.reduce((s, l) => s + l.q, 0)} owned first.`, 'VERIFIED'],
    [S.table.n, `Pieces ${two(made() + 1)} to 10 can be reserved. Each is made to order.`, 'COMMITTED'],
    [S.cooler.n, 'A replacement buys the same model from the spec on record.', 'VERIFIED']] },
  own: { q: 'What do we own already', a: () => TYPES.filter(t => t.id !== 'pp').flatMap(t => MEMBERS[t.id]().map(([h, b, tg]) => [`${t.n}: ${h}`, `${b}.`, tg]))
    .concat([['Procurement & Product: the chair', 'A design only. Nothing owned yet.', 'COMMITTED']]) },
  apart: { q: 'How does each come apart', a: () => [
    [S.chair.n, S.chair.apart ? S.chair.parts.map(p => `${p[0]}: ${p[3].toLowerCase()}`).join('. ') + '.' : 'Not recorded yet. It must be recorded before the chair can be Engineered.', S.chair.apart ? 'COMMITTED' : 'NOT RECORDED'],
    [S.glass.n, 'One piece of crystal. Chipped glasses leave service for glass recycling.', 'COMMITTED'],
    [S.table.n, 'Unscrew the pin. Top and base are ground and returned to PLYMR as aggregate; planned, not yet done.', 'FORECAST'],
    [S.cooler.n, 'A certified technician recovers the refrigerant first; then steel, glass and the light.', 'COMMITTED']] },
  life: { q: 'Where is each in its life', a: () => APPS.map(a => { const o = O(a.id), [st, who] = STAGES[o.stage - 1]; return [`${o.n}: ${st}`, `Stage ${two(o.stage)} of 12. ${who} works on it here.`, 'COMMITTED']; }) },
};

/* ---------- this app's taps ---------- */
function change(oid, msg, fn, quiet) {
  const snap = JSON.stringify(S[oid]), n = S.log.length;
  fn(S[oid]);
  if (!quiet) { rerenderApp(); refreshHome(); }
  toast(typeof msg === 'function' ? msg() : msg, () => { S[oid] = JSON.parse(snap); S.log.length = n; rerenderApp(); refreshHome(); });
}
function makeAgain(oid, r) {
  r.st = 'processing';
  setTimeout(() => {
    const o = O(oid), x = o.reps.find(y => y.id === r.id); if (!x || x.st !== 'processing') return;
    x.st = 'ok'; x.rev = o.rev; log(oid, `${x.n} made from Rev ${o.rev}`); Snd.sel(); H.fire([6, 24, 6], null);
    rerenderApp(); refreshHome(); toast(`${x.n} made from Rev ${o.rev}.`);
  }, 1400);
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
};
const HOLD = { promote: { dur: 1300, off: 'Record every check first.' }, allocate: { off: 'Drag Lot B onto the reception first.' } };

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
};

/* ---------- this app's own gestures ---------- */
let capT = 0;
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
