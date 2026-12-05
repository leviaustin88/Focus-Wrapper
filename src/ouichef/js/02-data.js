/* ==========================================================================
   OUI CHEF: what every sample site shares. People, suppliers, materials, supplier products and the recipe book.
   Each site (02a the hotel, 02b the tower) brings its own places, resources, demand and flow; 02c picks one.
   Everything here is sample data. No name, id or place below is in any Lilli register. People carry only the
   safe fields: first name and last initial, role, proficiency and availability.
   ========================================================================== */

const APP = 'OUI CHEF';

/* ---------- seats ---------- */
const LEVELS = { cook: 'Cook', sous: 'Sous chef', exec: 'Executive chef', purchasing: 'Purchasing', director: 'Culinary director' };
const STAFF = {
  theo: { name: 'Theo M.', role: 'Line cook · main kitchen', level: 'cook', home: 'make', kitchen: 'main',
    skills: [['Combi oven', 'Certified'], ['Knife work', 'Advanced'], ['Allergen handling', 'Certified']], avail: 'Open to extra shifts on weekends' },
  june: { name: 'June P.', role: 'Pastry cook', level: 'cook', home: 'make', kitchen: 'pastry',
    skills: [['Lamination', 'Advanced'], ['Deck oven', 'Certified'], ['Allergen handling', 'Certified']], avail: 'Early shifts only' },
  ana: { name: 'Ana R.', role: 'Sous chef · main kitchen', level: 'sous', home: 'today', kitchen: 'main',
    skills: [['Cook-chill', 'Certified'], ['Banquet production', 'Advanced'], ['Food safety supervisor', 'Certified']], avail: 'Full time' },
  marc: { name: 'Marc D.', role: 'Executive chef', level: 'exec', home: 'today', kitchen: 'main',
    skills: [['Menu engineering', 'Expert'], ['Food safety supervisor', 'Certified']], avail: 'Full time' },
  lena: { name: 'Lena K.', role: 'Purchasing', level: 'purchasing', home: 'stock', kitchen: null,
    skills: [['Supplier terms', 'Advanced'], ['Receiving controls', 'Certified']], avail: 'Weekdays' },
  sofia: { name: 'Sofia B.', role: 'Culinary director', level: 'director', home: 'recipes', kitchen: null,
    skills: [['Recipe standards', 'Expert'], ['Sensory panel', 'Lead']], avail: 'Full time' },
};
(() => { const rng = mulberry32(77101); Object.values(STAFF).forEach(s => { s.quid = quidDemo(rng); s.pid = actorIdFor(s.quid); }); })();

/* who may do what. Every act is signed by the person who did it. */
const MAY = {
  batch: ['cook', 'sous', 'exec'],          // start and finish a batch, log a temperature, record waste
  release: ['sous', 'exec'],                // release a work order to the line
  hold: ['sous', 'exec'],                   // put a lot on hold, release it
  receive: ['cook', 'sous', 'exec', 'purchasing'],
  approve: ['purchasing', 'exec'],          // approve a purchase (purchasing up to its limit)
  place: ['purchasing', 'exec'],            // send an approved purchase to the supplier
  recipe: ['director', 'exec'],             // approve a recipe version
  reserve: ['sous', 'exec'],                // reserve capacity for an added event
  floorLocal: ['exec', 'director'],         // a reserve floor for one resource
  floorAll: ['director'],                   // the house default
};
const APPROVE_LIMIT = { purchasing: 2500 };

/* ---------- suppliers: when they deliver and the last moment to order ---------- */
const SUPPLIERS = {
  meat: { n: 'Sample meat supplier', cutoff: 14 * 60, deliver: 6 * 60, lead: 1, days: [1, 2, 3, 4, 5, 6, 0] },
  fish: { n: 'Sample fish supplier', cutoff: 21 * 60, deliver: 7 * 60, lead: 1, days: [1, 2, 3, 4, 5, 6, 0] },
  prodA: { n: 'Sample produce supplier A', cutoff: 14 * 60, deliver: 6 * 60 + 30, lead: 1, days: [1, 2, 3, 4, 5, 6, 0] },
  prodB: { n: 'Sample produce supplier B', cutoff: 16 * 60, deliver: 7 * 60 + 30, lead: 1, days: [1, 2, 3, 4, 5, 6, 0] },
  dairy: { n: 'Sample dairy supplier', cutoff: 12 * 60, deliver: 6 * 60, lead: 1, days: [1, 2, 3, 4, 5, 6, 0] },
  dry: { n: 'Sample dry goods supplier', cutoff: 15 * 60, deliver: 8 * 60, lead: 2, days: [1, 2, 3, 4, 5] },
  bake: { n: 'Sample bakery', cutoff: 16 * 60, deliver: 5 * 60 + 30, lead: 1, days: [1, 2, 3, 4, 5, 6, 0] },
};
const RECEIVE_BUFFER = 30;                   // minutes from the dock to usable

/* ---------- materials: what a thing is, kept apart from who sells it ----------
   id, name, category, unit, allergens, storage, receiving limit (°C, cold chain), safety stock (usable units),
   and the house specification. Supplier products, with their packs, prices and usable yields, are listed below. */
const UNITS = { kg: 'kg', L: 'L', ea: '' };
const MATERIAL_LIST = [
  ['chix', 'Chicken thigh, boneless', 'Protein', 'kg', [], 'cold', 4, 5, 'Skin off, pieces of 120 to 160 g. 4 °C or colder at receipt.'],
  ['salmon', 'Salmon portions, 160 g', 'Fish', 'ea', ['Fin Fish'], 'cold', 3, 12, 'Skin on, pin bones out, 150 to 170 g. 3 °C or colder at receipt.'],
  ['bacon', 'Canadian bacon', 'Protein', 'kg', [], 'cold', 4, 1, 'Sliced 3 mm, interleaved.'],
  ['eggs', 'Eggs, large', 'Dairy and eggs', 'ea', ['Eggs'], 'cold', 7, 60, 'Grade A large, shells clean and whole.'],
  ['butter', 'Butter, unsalted', 'Dairy and eggs', 'kg', ['Milk'], 'cold', 4, 3, '82 parts fat in 100, unsalted, 1 kg blocks.'],
  ['milk', 'Whole milk', 'Dairy and eggs', 'L', ['Milk'], 'cold', 4, 4, 'Pasteurized whole milk.'],
  ['yogurt', 'Greek yogurt', 'Dairy and eggs', 'kg', ['Milk'], 'cold', 4, 2, 'Strained, plain, whole milk.'],
  ['feta', 'Feta', 'Dairy and eggs', 'kg', ['Milk'], 'cold', 4, 1, 'Sheep and goat milk, in brine.'],
  ['flour', 'Bread flour', 'Dry goods', 'kg', ['Wheat'], 'dry', null, 15, 'High-protein bread flour.'],
  ['sugar', 'Sugar', 'Dry goods', 'kg', [], 'dry', null, 5, 'Fine granulated.'],
  ['yeast', 'Fresh yeast', 'Dry goods', 'kg', [], 'cold', 4, 0.2, 'Compressed fresh yeast.'],
  ['farro', 'Farro', 'Dry goods', 'kg', ['Wheat'], 'dry', null, 4, 'Semi-pearled.'],
  ['chickpea', 'Chickpeas, dry', 'Dry goods', 'kg', [], 'dry', null, 2, 'Whole, dried.'],
  ['tahini', 'Tahini', 'Dry goods', 'kg', ['Sesame'], 'dry', null, 1, 'Hulled sesame, stone ground.'],
  ['sesame', 'Sesame seeds', 'Dry goods', 'kg', ['Sesame'], 'dry', null, 0.5, 'Hulled, white.'],
  ['oats', 'Rolled oats', 'Dry goods', 'kg', [], 'dry', null, 3, 'Old-fashioned rolled oats.'],
  ['almonds', 'Almonds, sliced', 'Dry goods', 'kg', ['Tree Nuts'], 'dry', null, 1, 'Blanched, sliced.'],
  ['honey', 'Honey', 'Dry goods', 'kg', [], 'dry', null, 1, 'Wildflower.'],
  ['oil', 'Olive oil', 'Dry goods', 'L', [], 'dry', null, 5, 'Extra virgin, for cooking and dressing.'],
  ['salt', 'Salt', 'Dry goods', 'kg', [], 'dry', null, 2, 'Fine sea salt.'],
  ['lemon', 'Lemons', 'Produce', 'kg', [], 'cold', null, 2, 'Firm, bright, no soft spots.'],
  ['herbs', 'Parsley and dill', 'Produce', 'kg', [], 'cold', null, 0.5, 'Bunched, leaves green to the stem.'],
  ['kale', 'Kale', 'Produce', 'kg', [], 'cold', null, 2, 'Curly or lacinato, leaves only once stemmed.'],
  ['squash', 'Butternut squash', 'Produce', 'kg', [], 'cold', null, 4, 'Firm, unblemished.'],
  ['onion', 'Red onion', 'Produce', 'kg', [], 'dry', null, 2, 'Firm, dry skins.'],
  ['pepper', 'Red peppers', 'Produce', 'kg', [], 'cold', null, 2, 'Firm, glossy.'],
  ['berries', 'Mixed berries', 'Produce', 'kg', [], 'cold', null, 1, 'Blueberries and raspberries, no mold.'],
  ['muffin', 'English muffins', 'Bakery', 'ea', ['Wheat'], 'dry', null, 24, 'Split, 70 g.'],
  ['flatbread', 'Flatbread', 'Bakery', 'ea', ['Wheat'], 'dry', null, 12, 'Soft, 25 cm.'],
  ['shrimp', 'Shrimp, peeled and deveined', 'Fish', 'kg', ['Crustacean Shellfish'], 'cold', 3, 1, '26 to 30 a pound, tail off. 3 °C or colder at receipt.'],
  ['tofu', 'Tofu, extra firm', 'Protein', 'kg', ['Soy'], 'cold', 4, 1.5, 'Extra firm, in water, 500 g blocks.'],
  ['soy', 'Soy sauce', 'Dry goods', 'L', ['Soy', 'Wheat'], 'dry', null, 0.5, 'Naturally brewed.'],
  ['romaine', 'Romaine hearts', 'Produce', 'kg', [], 'cold', null, 2, 'Crisp, pale hearts, no rust.'],
  ['parm', 'Parmesan', 'Dairy and eggs', 'kg', ['Milk'], 'cold', 4, 1, 'Aged 24 months, in wedges.'],
  ['sourdough', 'Sourdough loaves', 'Bakery', 'ea', ['Wheat'], 'dry', null, 4, 'Day-old is fine for crumb, 800 g.'],
];
const MATERIALS = {};
MATERIAL_LIST.forEach(([id, n, cat, u, al, store, limit, safety, spec]) => MATERIALS[id] = { id, n, cat, u, al, store, limit, safety, spec });

/* supplier products: the same material, sold differently. Price is per unit as purchased; yield is usable per unit. */
const PRODUCTS = [
  ['chix-m', 'chix', 'meat', 'Chicken thigh, boneless, case', 10, 7.2, 0.92],
  ['salmon-f', 'salmon', 'fish', 'Salmon portions, case of 24', 24, 6.1, 1],
  ['bacon-m', 'bacon', 'meat', 'Canadian bacon, 2 kg pack', 2, 14.5, 1],
  ['eggs-d', 'eggs', 'dairy', 'Eggs, case of 180', 180, 0.31, 1],
  ['butter-d', 'butter', 'dairy', 'Butter, case of 10 kg', 10, 9.8, 1],
  ['milk-d', 'milk', 'dairy', 'Whole milk, 4 L', 4, 1.35, 1],
  ['yogurt-d', 'yogurt', 'dairy', 'Greek yogurt, 5 kg tub', 5, 4.9, 1],
  ['feta-d', 'feta', 'dairy', 'Feta, 2 kg tin', 2, 12.4, 0.9],
  ['flour-y', 'flour', 'dry', 'Bread flour, 25 kg sack', 25, 1.1, 1],
  ['sugar-y', 'sugar', 'dry', 'Sugar, 25 kg sack', 25, 1.25, 1],
  ['yeast-d', 'yeast', 'dairy', 'Fresh yeast, 0.5 kg', 0.5, 6, 1],
  ['farro-y', 'farro', 'dry', 'Farro, 5 kg bag', 5, 4.4, 1],
  ['chickpea-y', 'chickpea', 'dry', 'Chickpeas, 5 kg bag', 5, 2.6, 1],
  ['tahini-y', 'tahini', 'dry', 'Tahini, 2 kg tub', 2, 9.5, 1],
  ['sesame-y', 'sesame', 'dry', 'Sesame seeds, 1 kg', 1, 7.8, 1],
  ['oats-y', 'oats', 'dry', 'Rolled oats, 10 kg', 10, 1.9, 1],
  ['almonds-y', 'almonds', 'dry', 'Almonds, sliced, 2 kg', 2, 16.5, 1],
  ['honey-y', 'honey', 'dry', 'Honey, 3 kg', 3, 8.2, 1],
  ['oil-y', 'oil', 'dry', 'Olive oil, 5 L', 5, 9.4, 1],
  ['salt-y', 'salt', 'dry', 'Sea salt, 10 kg', 10, 1.2, 1],
  ['lemon-a', 'lemon', 'prodA', 'Lemons, 5 kg case', 5, 3.2, 0.9],
  ['herbs-a', 'herbs', 'prodA', 'Parsley and dill, 1 kg', 1, 9, 0.7],
  ['kale-a', 'kale', 'prodA', 'Kale, whole bunches, 5 kg case', 5, 8, 0.65],
  ['kale-b', 'kale', 'prodB', 'Kale, stemmed, 4 kg case', 4, 9, 0.85],
  ['squash-a', 'squash', 'prodA', 'Butternut squash, 10 kg case', 10, 1.9, 0.8],
  ['squash-b', 'squash', 'prodB', 'Butternut squash, peeled, 5 kg', 5, 3.1, 0.97],
  ['onion-a', 'onion', 'prodA', 'Red onion, 10 kg sack', 10, 1.4, 0.9],
  ['pepper-a', 'pepper', 'prodA', 'Red peppers, 5 kg case', 5, 4.2, 0.85],
  ['berries-b', 'berries', 'prodB', 'Mixed berries, 2 kg flat', 2, 11, 0.95],
  ['muffin-k', 'muffin', 'bake', 'English muffins, 24', 24, 0.42, 1],
  ['flatbread-k', 'flatbread', 'bake', 'Flatbread, 12', 12, 0.65, 1],
  ['shrimp-f', 'shrimp', 'fish', 'Shrimp, 2 kg bag', 2, 18.5, 0.97],
  ['tofu-b', 'tofu', 'prodB', 'Tofu, extra firm, 6 blocks', 3, 3.2, 1],
  ['soy-y', 'soy', 'dry', 'Soy sauce, 2 L', 2, 4.5, 1],
  ['romaine-a', 'romaine', 'prodA', 'Romaine, whole heads, 9 kg case', 9, 2.4, 0.78],
  ['romaine-b', 'romaine', 'prodB', 'Romaine hearts, trimmed, 5 kg', 5, 3.3, 0.96],
  ['parm-d', 'parm', 'dairy', 'Parmesan, 2 kg wedge', 2, 19, 0.92],
  ['sourdough-k', 'sourdough', 'bake', 'Sourdough loaves, 6', 6, 3.1, 1],
].map(([id, m, sup, n, pack, price, yld]) => ({ id, m, sup, n, pack, price, yld }));
const PRODUCT = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
const productsOf = m => PRODUCTS.filter(p => p.m === m);

/* ---------- recipes: a graph, from purchased materials through components to what is served ----------
   out: what one batch makes. lines: per batch for a component, per portion for a served item; m is a material
   (usable quantity, before the supplier's yield), r another recipe. scale: linear unless the line is chef-validated.
   res: resource minutes per batch. dur: minutes from start to ready. life: hours of best quality and of safety.
   commit: the step after which the inputs can only become this. Served items made to order have mto: true.     */
const BOOK = {
  roastchix: { n: 'Roasted chicken', kind: 'prep', kitchen: 'main', out: 7.7, u: 'kg', v: 3, maxBatch: 7.7, minBatch: 2,
    lines: [{ m: 'chix', q: 10 }, { m: 'oil', q: 0.2 }, { m: 'lemon', q: 0.3 }, { m: 'herbs', q: 0.1 }, { m: 'salt', q: 0.12, scale: 'chef' }],
    res: { combi: 60, cooks: 25, blast: 90 }, dur: 150, life: [48, 72], cool: true, commit: 'Marinate',
    steps: ['Trim and portion the thighs', 'Marinate: oil, lemon, herbs, salt', 'Roast at 200 °C to 74 °C at the core', 'Rest 10 minutes', 'Blast chill to 5 °C within 90 minutes', 'Label with lot, time and use-by'] },
  cfarro: { n: 'Cooked farro', kind: 'prep', kitchen: 'main', out: 10, u: 'kg', v: 2, maxBatch: 10, minBatch: 2.5,
    lines: [{ m: 'farro', q: 4 }, { m: 'oil', q: 0.1 }, { m: 'salt', q: 0.06, scale: 'chef' }],
    res: { range: 40, cooks: 15, blast: 60 }, dur: 100, life: [48, 72], cool: true, commit: 'Simmer',
    steps: ['Rinse', 'Simmer in salted water, 35 minutes', 'Drain and dress with oil', 'Blast chill to 5 °C', 'Label'] },
  roastveg: { n: 'Roasted vegetables', kind: 'prep', kitchen: 'main', out: 6, u: 'kg', v: 2, maxBatch: 6, minBatch: 2,
    lines: [{ m: 'squash', q: 4 }, { m: 'pepper', q: 2.5 }, { m: 'onion', q: 1.5 }, { m: 'oil', q: 0.25 }, { m: 'salt', q: 0.05, scale: 'chef' }],
    res: { combi: 35, cooks: 30, blast: 60 }, dur: 110, life: [48, 72], cool: true, commit: 'Cut',
    steps: ['Peel and cut to 2 cm', 'Toss with oil and salt', 'Roast at 220 °C, 30 minutes', 'Blast chill', 'Label'] },
  herbdress: { n: 'Lemon-herb yogurt dressing', kind: 'prep', kitchen: 'main', out: 2, u: 'kg', v: 3, maxBatch: 4, minBatch: 1, round: 0.5,
    lines: [{ m: 'yogurt', q: 1.4 }, { m: 'lemon', q: 0.3 }, { m: 'herbs', q: 0.15 }, { m: 'oil', q: 0.2 }, { m: 'salt', q: 0.02, scale: 'chef' }],
    res: { coldprep: 15, cooks: 15 }, dur: 25, life: [48, 72], commit: 'Blend',
    steps: ['Juice the lemons', 'Chop the herbs', 'Blend with yogurt and oil', 'Season, taste, label'] },
  tahinidress: { n: 'Lemon-tahini dressing', kind: 'prep', kitchen: 'main', out: 1, u: 'kg', v: 1, maxBatch: 3, minBatch: 1, round: 0.5,
    lines: [{ m: 'tahini', q: 0.45 }, { m: 'lemon', q: 0.25 }, { m: 'oil', q: 0.1 }, { m: 'salt', q: 0.01, scale: 'chef' }],
    res: { coldprep: 10, cooks: 10 }, dur: 20, life: [72, 120], commit: 'Blend',
    steps: ['Whisk tahini with lemon juice', 'Loosen with water to coat a spoon', 'Season, label'] },
  chickpeas: { n: 'Crisp chickpeas', kind: 'prep', kitchen: 'main', out: 2, u: 'kg', v: 1, maxBatch: 4, minBatch: 1,
    lines: [{ m: 'chickpea', q: 1 }, { m: 'oil', q: 0.1 }, { m: 'salt', q: 0.02, scale: 'chef' }],
    res: { range: 60, combi: 25, cooks: 10 }, dur: 100, life: [48, 72], commit: 'Soak',
    steps: ['Soaked overnight', 'Simmer until tender, 50 minutes', 'Dry, oil and roast at 220 °C until crisp', 'Cool, label'] },
  garnish: { n: 'Garnish: pickled onion, herbs, toasted sesame', kind: 'prep', kitchen: 'main', out: 1.5, u: 'kg', v: 2, maxBatch: 3, minBatch: 0.5,
    lines: [{ m: 'onion', q: 0.8 }, { m: 'sesame', q: 0.4 }, { m: 'herbs', q: 0.3 }],
    res: { coldprep: 15, cooks: 15 }, dur: 30, life: [48, 72], commit: 'Toast',
    steps: ['Slice and quick-pickle the onion', 'Toast the sesame', 'Pick the herbs', 'Combine at service, label'] },
  hollandaise: { n: 'Hollandaise', kind: 'prep', sites: ['hotel'], kitchen: 'main', out: 1.5, u: 'kg', v: 2, maxBatch: 3, minBatch: 1.5, round: 1.5,
    lines: [{ m: 'eggs', q: 12 }, { m: 'butter', q: 1 }, { m: 'lemon', q: 0.1 }, { m: 'salt', q: 0.01, scale: 'chef' }],
    res: { range: 15, cooks: 15 }, dur: 20, life: [4, 4], hot: true, commit: 'Emulsify',
    steps: ['Clarify the butter', 'Whisk yolks over heat', 'Mount with butter', 'Hold at 60 to 63 °C, four hours at most'] },
  brioche: { n: 'Brioche loaves', kind: 'prep', sites: ['hotel'], kitchen: 'pastry', out: 6, u: 'ea', v: 4, maxBatch: 12, minBatch: 6, round: 6,
    lines: [{ m: 'flour', q: 2.4 }, { m: 'butter', q: 0.9 }, { m: 'eggs', q: 12 }, { m: 'milk', q: 0.4 }, { m: 'sugar', q: 0.3 }, { m: 'yeast', q: 0.08, scale: 'chef' }, { m: 'salt', q: 0.04, scale: 'chef' }],
    res: { mixer: 20, deck: 40, cooks: 40 }, dur: 14 * 60, life: [48, 96], commit: 'Mix', store: 'At room temperature, wrapped.', lead: 'Proofs overnight',
    steps: ['Mix to full development', 'Bulk ferment cold overnight', 'Shape into loaves', 'Proof two hours', 'Bake at 180 °C, 35 minutes', 'Cool, label'] },
  croissant: { n: 'Croissants', kind: 'prep', kitchen: 'pastry', out: 48, u: 'ea', v: 5, maxBatch: 48, minBatch: 24, round: 24,
    lines: [{ m: 'flour', q: 3.4 }, { m: 'butter', q: 1.9 }, { m: 'milk', q: 1.2 }, { m: 'sugar', q: 0.35 }, { m: 'yeast', q: 0.1, scale: 'chef' }, { m: 'salt', q: 0.07, scale: 'chef' }],
    res: { mixer: 15, cooks: 90, deck: 25 }, dur: 16 * 60, life: [10, 24], commit: 'Laminate', store: 'At room temperature, covered. Best the day it is baked.', lead: 'Laminated today, baked at dawn',
    steps: ['Mix the dough, rest cold', 'Laminate: three single turns', 'Cut and shape', 'Retard overnight', 'Proof and bake at dawn, 18 minutes'] },
  granola: { n: 'Granola', kind: 'prep', kitchen: 'pastry', out: 3, u: 'kg', v: 2, maxBatch: 6, minBatch: 3, round: 3,
    lines: [{ m: 'oats', q: 2 }, { m: 'almonds', q: 0.6 }, { m: 'honey', q: 0.4 }, { m: 'oil', q: 0.2 }],
    res: { deck: 30, cooks: 15 }, dur: 60, life: [336, 720], commit: 'Bake',
    steps: ['Warm honey and oil', 'Toss with oats and almonds', 'Bake at 160 °C, stirring, 25 minutes', 'Cool, break, store airtight'] },

  bowl: { n: 'Grain bowl', kind: 'item', kitchen: 'main', out: 1, u: 'portion', v: 3, maxBatch: 40,
    lines: [{ r: 'roastchix', q: 0.12 }, { r: 'cfarro', q: 0.15 }, { r: 'roastveg', q: 0.1 }, { r: 'herbdress', q: 0.03 }, { r: 'garnish', q: 0.01 }],
    res: { coldprep: 25, cooks: 50 }, dur: 30, life: [24, 24], commit: 'Assemble',
    steps: ['Set the line: four stations', 'Farro, then vegetables, then chicken', 'Dress and garnish', 'Lid, label, hold at 5 °C'] },
  bowlconf: { n: 'Grain bowl, conference box', master: 'bowl', changes: 'Packed in a lidded box with a fork and a label', kind: 'item', kitchen: 'main', out: 1, u: 'portion', v: 1, maxBatch: 40 },
  bowlplant: { n: 'Grain bowl, plant-based', master: 'bowl', changes: 'Crisp chickpeas for the chicken; lemon-tahini for the yogurt dressing', kind: 'item', kitchen: 'main', out: 1, u: 'portion', v: 1, maxBatch: 40,
    swap: { roastchix: { r: 'chickpeas', q: 0.09 }, herbdress: { r: 'tahinidress', q: 0.03 } } },
  salmonplate: { n: 'Salmon plate', kind: 'item', kitchen: 'main', out: 1, u: 'portion', v: 2, mto: true, cook: 18, assemble: 4,
    lines: [{ m: 'salmon', q: 1 }, { r: 'roastveg', q: 0.12 }, { r: 'cfarro', q: 0.1 }, { r: 'herbdress', q: 0.03 }],
    res: {}, dur: 22, life: [1, 1], commit: 'Fire' },
  benedict: { n: 'Eggs Benedict', kind: 'item', sites: ['hotel'], kitchen: 'main', out: 1, u: 'portion', v: 2, mto: true, cook: 12, assemble: 4,
    lines: [{ m: 'muffin', q: 1 }, { m: 'eggs', q: 2 }, { r: 'hollandaise', q: 0.06 }, { m: 'bacon', q: 0.06 }],
    res: {}, dur: 16, life: [1, 1], commit: 'Fire' },
  ftoast: { n: 'Brioche French toast', kind: 'item', sites: ['hotel'], kitchen: 'main', out: 1, u: 'portion', v: 2, mto: true, cook: 10, assemble: 3,
    lines: [{ r: 'brioche', q: 0.25 }, { m: 'eggs', q: 1 }, { m: 'milk', q: 0.05 }, { m: 'butter', q: 0.015 }, { m: 'berries', q: 0.04 }],
    res: {}, dur: 13, life: [1, 1], commit: 'Fire' },
  croiss: { n: 'Butter croissant', kind: 'item', kitchen: 'pastry', out: 1, u: 'portion', v: 1, mto: true, cook: 0, assemble: 1,
    lines: [{ r: 'croissant', q: 1 }], res: {}, dur: 1, life: [10, 24], commit: 'Bake' },
  wrap: { n: 'Chicken wrap', kind: 'item', kitchen: 'comm', out: 1, u: 'portion', v: 2, maxBatch: 36,
    lines: [{ r: 'roastchix', q: 0.09 }, { r: 'herbdress', q: 0.025 }, { m: 'kale', q: 0.03 }, { m: 'flatbread', q: 1 }],
    res: { pack: 30, cooks: 30 }, dur: 40, life: [24, 48], commit: 'Roll',
    steps: ['Warm the flatbread', 'Fill and roll', 'Wrap, label with allergens'] },
  salad: { n: 'Market salad', kind: 'item', kitchen: 'comm', out: 1, u: 'portion', v: 2, maxBatch: 30,
    lines: [{ m: 'kale', q: 0.06 }, { r: 'roastveg', q: 0.08 }, { r: 'cfarro', q: 0.06 }, { r: 'herbdress', q: 0.025 }, { r: 'garnish', q: 0.008 }, { m: 'feta', q: 0.02 }],
    res: { pack: 25, cooks: 25 }, dur: 35, life: [24, 48], commit: 'Assemble',
    steps: ['Massage the kale', 'Layer grains and vegetables', 'Dressing on the side', 'Lid, label'] },
  granolacup: { n: 'Yogurt and granola', kind: 'item', kitchen: 'comm', out: 1, u: 'portion', v: 1, maxBatch: 24,
    lines: [{ m: 'yogurt', q: 0.15 }, { r: 'granola', q: 0.04 }, { m: 'berries', q: 0.05 }],
    res: { pack: 15, cooks: 15 }, dur: 20, life: [24, 48], commit: 'Fill',
    steps: ['Fill yogurt', 'Granola in the lid cup', 'Berries on top', 'Lid, label'] },

  /* made for the tower's counters and its add-ons */
  pshrimp: { n: 'Poached shrimp', kind: 'prep', kitchen: 'main', sites: ['tower'], out: 2, u: 'kg', v: 1, maxBatch: 4, minBatch: 1, round: 0.5,
    lines: [{ m: 'shrimp', q: 2.1 }, { m: 'lemon', q: 0.2 }, { m: 'salt', q: 0.03, scale: 'chef' }],
    res: { range: 20, cooks: 15, blast: 30 }, dur: 50, life: [48, 72], cool: true, commit: 'Poach',
    steps: ['Court bouillon: water, lemon, salt', 'Poach to 63 °C at the core, about 3 minutes', 'Shock in ice water', 'Blast chill to 5 °C', 'Label with lot, time and use-by'] },
  gtofu: { n: 'Grilled sesame tofu', kind: 'prep', kitchen: 'main', sites: ['tower'], out: 2.5, u: 'kg', v: 1, maxBatch: 5, minBatch: 1.25, round: 1.25,
    lines: [{ m: 'tofu', q: 2.6 }, { m: 'soy', q: 0.15 }, { m: 'sesame', q: 0.05 }, { m: 'oil', q: 0.08 }],
    res: { combi: 25, cooks: 20, blast: 45 }, dur: 80, life: [48, 72], cool: true, commit: 'Marinate',
    steps: ['Press and cut into slabs', 'Marinate: soy, sesame, oil', 'Grill in the combi at 230 °C, 15 minutes', 'Blast chill to 5 °C', 'Label'] },
  caesardress: { n: 'Caesar dressing', kind: 'prep', kitchen: 'main', sites: ['tower'], out: 2, u: 'kg', v: 2, maxBatch: 4, minBatch: 1, round: 0.5,
    lines: [{ m: 'eggs', q: 6 }, { m: 'oil', q: 1.1 }, { m: 'lemon', q: 0.25 }, { m: 'parm', q: 0.3 }, { m: 'salt', q: 0.02, scale: 'chef' }],
    res: { coldprep: 15, cooks: 15 }, dur: 25, life: [48, 72], commit: 'Emulsify',
    steps: ['Yolks and lemon in the bowl', 'Mount with oil', 'Fold in grated parmesan', 'Season, taste, label'] },
  croutons: { n: 'Sourdough crumb', kind: 'prep', kitchen: 'pastry', sites: ['tower'], out: 1.5, u: 'kg', v: 1, maxBatch: 3, minBatch: 1.5, round: 1.5,
    lines: [{ m: 'sourdough', q: 3 }, { m: 'oil', q: 0.15 }, { m: 'salt', q: 0.01, scale: 'chef' }],
    res: { deck: 20, cooks: 15 }, dur: 45, life: [96, 168], commit: 'Toast',
    steps: ['Tear the loaves into crumb', 'Toss with oil and salt', 'Toast at 180 °C until golden, 15 minutes', 'Cool, store airtight'] },
  caesar: { n: 'Caesar salad', kind: 'item', kitchen: 'comm', sites: ['tower'], out: 1, u: 'portion', v: 2, maxBatch: 36,
    lines: [{ m: 'romaine', q: 0.12 }, { r: 'caesardress', q: 0.035 }, { m: 'parm', q: 0.015 }, { r: 'croutons', q: 0.02 }],
    res: { pack: 25, cooks: 25 }, dur: 35, life: [24, 24], commit: 'Assemble',
    steps: ['Cut the hearts, wash, spin dry', 'Dress to order at the counter: dressing on the side here', 'Parmesan and crumb on top', 'Lid, label with allergens'] },
  protbox: { n: 'Protein box', kind: 'item', kitchen: 'comm', sites: ['tower'], out: 1, u: 'portion', v: 1, maxBatch: 30,
    lines: [{ r: 'roastchix', q: 0.1 }, { r: 'cfarro', q: 0.12 }, { r: 'roastveg', q: 0.1 }, { r: 'herbdress', q: 0.03 }],
    res: { pack: 25, cooks: 25 }, dur: 35, life: [24, 48], commit: 'Pack',
    steps: ['Farro in the large well', 'Chicken and vegetables beside it', 'Dressing in the small cup', 'Lid, label'] },
};
/* versions: who changed what. The newest approved version is the one the kitchen makes. */
const VERSIONS = {
  herbdress: [[1, 'First written', 'approved'], [2, 'Dill added for the salmon', 'approved'], [3, 'Salt down from 30 g to 20 g a batch', 'approved'], [4, 'Lemon zest added; yogurt from 1.4 to 1.3 kg', 'draft']],
  roastchix: [[1, 'First written', 'retired'], [2, 'Roast at 200 °C, not 180 °C', 'approved'], [3, 'Marinate before portioning', 'approved']],
  bowl: [[1, 'First written', 'retired'], [2, 'Farro up from 120 g to 150 g', 'approved'], [3, 'Garnish of pickled onion and sesame', 'approved']],
};

/* ---------- event types: object.verb, past tense ----------
   Identity, door, place.registered and event.reversed are the platform's. These are the back of house's,
   in the six groups of the intelligence architecture, plus the house's own decisions and recipe knowledge.  */
Object.assign(EV, {
  'lot.received': { group: 'material', carries: 'actor + place + thing' },
  'lot.rejected': { group: 'material', carries: 'actor + place + thing' },
  'lot.counted': { group: 'material', carries: 'actor + place + thing' },
  'lot.moved': { group: 'material', carries: 'actor + place + thing' },
  'lot.transformed': { group: 'material', carries: 'actor + place + thing' },
  'lot.quarantined': { group: 'material', carries: 'actor + place + thing' },
  'lot.released': { group: 'material', carries: 'actor + place + thing' },
  'waste.recorded': { group: 'material', carries: 'actor + place + thing' },
  'lot.recovered': { group: 'material', carries: 'actor + place + thing' },
  'workorder.planned': { group: 'production', carries: 'place + thing', by: 'planner' },
  'workorder.released': { group: 'production', carries: 'actor + place + thing' },
  'workorder.cancelled': { group: 'production', carries: 'actor + place + thing' },
  'par.set': { group: 'production', carries: 'actor + place + payload' },
  'demand.revised': { group: 'production', carries: 'actor + place + payload' },
  'batch.started': { group: 'production', carries: 'actor + place + thing' },
  'batch.completed': { group: 'production', carries: 'actor + place + thing' },
  'batch.failed': { group: 'production', carries: 'actor + place + thing' },
  'capacity.reserved': { group: 'capacity', carries: 'actor + place + payload' },
  'capacity.released': { group: 'capacity', carries: 'actor + place + payload' },
  'resource.down': { group: 'capacity', carries: 'place + payload' },
  'resource.restored': { group: 'capacity', carries: 'actor + place + payload' },
  'reserve.changed': { group: 'capacity', carries: 'actor + payload' },
  'buffer.changed': { group: 'capacity', carries: 'actor + payload' },
  'temp.logged': { group: 'quality', carries: 'actor + place + thing' },
  'control.failed': { group: 'quality', carries: 'actor + place + thing' },
  'action.corrected': { group: 'quality', carries: 'actor + place + thing' },
  'hold.placed': { group: 'quality', carries: 'actor + place + thing' },
  'hold.released': { group: 'quality', carries: 'actor + place + thing' },
  'allergen.reviewed': { group: 'quality', carries: 'actor + thing' },
  'requirement.raised': { group: 'procurement', carries: 'actor + payload' },
  'purchase.proposed': { group: 'procurement', carries: 'thing', by: 'planner' },
  'purchase.approved': { group: 'procurement', carries: 'actor + thing' },
  'purchase.placed': { group: 'procurement', carries: 'actor + thing' },
  'delivery.confirmed': { group: 'procurement', carries: 'thing', by: 'supplier' },
  'substitution.approved': { group: 'procurement', carries: 'actor + thing' },
  'availability.changed': { group: 'fulfillment', carries: 'actor + place + thing' },
  'fulfillment.promised': { group: 'fulfillment', carries: 'actor + place + payload' },
  'dispatch.left': { group: 'fulfillment', carries: 'actor + place + thing' },
  'tray.collected': { group: 'fulfillment', carries: 'actor + place + thing' },
  'transfer.dispatched': { group: 'fulfillment', carries: 'actor + place + thing' },
  'transfer.received': { group: 'fulfillment', carries: 'actor + place + thing' },
  'station.opened': { group: 'fulfillment', carries: 'actor + place + payload' },
  'recipe.versioned': { group: 'house', carries: 'actor + thing' },
  'recipe.approved': { group: 'house', carries: 'actor + thing' },
  'recipe.retired': { group: 'house', carries: 'actor + thing' },
  'spec.changed': { group: 'house', carries: 'actor + thing' },
  'experiment.concluded': { group: 'house', carries: 'actor + thing' },
  'decision.recorded': { group: 'house', carries: 'actor + payload' },
  'theme.changed': { group: 'house', carries: 'actor + place + payload' },
});
const EV_GROUPS = ['identity', 'door', 'place', 'material', 'production', 'capacity', 'quality', 'procurement', 'fulfillment', 'house', 'correction'];

/* who may set a par buffer: an outlet's own, or the house default */
Object.assign(MAY, { bufLocal: ['exec', 'director'], bufAll: ['director'], pars: ['sous', 'exec'], demand: ['sous', 'exec'], theme: ['sous', 'exec', 'director'] });

/* each person's own views */
const PREF_DEFAULT = { home: 'today', density: 'comfortable', board: 'time' };
