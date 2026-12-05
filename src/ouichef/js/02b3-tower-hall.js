/* ==========================================================================
   OUI CHEF, the tower's market hall as a food hall. Five concepts share one floor and two hubs: each has its
   items, the dayparts it opens for and a setup sheet a person signs before it opens. Guests reach them by three
   channels: walk-in (a forecast), order ahead (orders with a promised pickup slot, counted as they arrive) and
   catering (an order). A cookbook shelf in the seating changes its theme each month. The concepts, their names,
   the setups and every number are made up; nothing here reaches the hotel.
   ========================================================================== */
Object.assign(SITES.tower, {
  hall: {
    outlet: 'market',
    dayparts: [
      { id: 'bfast', n: 'Breakfast', from: 7 * 60, to: 10 * 60 + 30 },
      { id: 'lunch', n: 'Lunch', from: 11 * 60 + 30, to: 14 * 60 + 30 },
      { id: 'pm', n: 'Afternoon', from: 14 * 60 + 30, to: 17 * 60 },
    ],
    /* each concept: what it sells, when it is open, and its setup sheet. A line of the setup that names an item
       shows that item's state on the day. Every check must be ticked before the station is signed set. */
    concepts: {
      greens: { n: 'Greens and grains', items: ['bowl', 'caesar', 'salad'], open: ['lunch'], line: 'Grain bowls and salads, packed in the cold hub and sent up',
        setup: { place: [['Grain bowls', 'Left of the case, two deep, labels facing out', 'bowl'], ['Caesar salads', 'Center, dressing cups beside them', 'caesar'], ['Market salads', 'Right, one row', 'salad'], ['Add-on card', 'At the till: chicken, shrimp and tofu, with what each one brings']],
          kit: ['Case at 5 °C or colder, read and written down', 'Tongs and gloves at each well', 'Allergen cards in their holders', 'Pickup shelf cleared and labeled by slot'],
          notes: ['Order-ahead bowls go to the pickup shelf by slot, never into the case', 'Rotate: the oldest label to the front'] } },
      rice: { n: 'Rice bowls', items: ['ricebowl'], open: ['lunch'], line: 'Built to order on 6, from rice held hot beside the hall',
        setup: { place: [['Seasoned rice', 'Hot well, probe in, the time it went in written on the lid', 'srice'], ['Poached shrimp', 'Cold rail, left', 'pshrimp'], ['Greens and sesame', 'Cold rail, right'], ['Bowls and lids', 'Under the pass, a stack of fifty']],
          kit: ['Hot well at 63 °C or above, written down', 'Cold rail at 5 °C or colder, written down', 'Two scoops: 180 g of rice, 90 g of shrimp', 'Soy in squeeze bottles, dated'],
          notes: ['Rice is held four hours at most. When the time on the lid passes, it goes', 'Built to order: two minutes from ticket to hand-off'] } },
      deli: { n: 'Sandwich counter', items: ['wrap', 'protbox'], open: ['lunch'], line: 'Wraps and boxes from the grab case',
        setup: { place: [['Chicken wraps', 'Top shelf of the grab case', 'wrap'], ['Protein boxes', 'Middle shelf', 'protbox'], ['Price and allergen strips', 'On every shelf edge']],
          kit: ['Grab case at 5 °C or colder, written down', 'Napkins and cutlery at the end of the case', 'Bags at the till'],
          notes: ['Anything past its label date comes out before the case opens'] } },
      juice: { n: 'Juice and infusions', items: ['spritz', 'cooler', 'water'], open: ['bfast', 'lunch', 'pm'], line: 'Zero-proof drinks built to order, and infused water all day',
        setup: { place: [['Infused water', 'Two dispensers at the end of the bar, on ice', 'water'], ['Spritz components', 'Bar rail: purée, syrup, soda on ice'], ['Cooler components', 'Bar rail: cordial and white tea'], ['Glasses and ice', 'Behind the bar, the ice well full']],
          kit: ['Soda at 4 °C', 'Ice scoop out of the ice', 'Bar spoons and the garnish tray', 'Dispenser taps tested, dry underneath'],
          notes: ['A dispenser is built the day it is poured. Nothing is carried over', 'Layered drinks are built in the glass they are served in'] } },
      sweets: { n: 'Sweets', items: ['fruitboat'], open: ['lunch', 'pm'], line: 'Fruit boats, composed on 6. Nothing leaves without its finish',
        setup: { place: [['Fruit boats', 'Right of the case, on chilled trays', 'fruitboat'], ['The build card', 'At the front edge, facing the team'], ['Tasting spoons', 'Front left, one use each']],
          kit: ['Case at 5 °C or colder, written down', 'Citrus mist bottle filled today', 'Edible flowers in their box, chilled', 'Spare boats in the walk-in, covered'],
          notes: ['Every boat gets its finish: the herb, the flower, the mist', 'A boat missing its garnish goes back, not out'] } },
    },
    /* a shelf of cookbooks chosen by the kitchen. Set each morning; its theme changes on the first of the month. */
    shelf: { n: 'Cookbook shelf', line: 'Books chosen by the kitchen, beside the seating', by: 7 * 60,
      themes: ['Fermentation', 'Edible flowers', 'Tea', 'Winter citrus', 'Breads of the world', 'The craft of hospitality'],
      setup: { place: [['Theme card', 'Top center, at eye level'], ['Featured book', 'On the stand beneath the card'], ['Six books, spines out', 'Middle shelf, on the theme'], ['A recipe card from the kitchen', 'Beside the featured book, changed with the theme'], ['Return box', 'Bottom shelf, its opening clear']],
        kit: ['Shelf wiped down', 'Books squared, spines out', 'Return box emptied, its opening clear'],
        notes: ['The featured book changes each week', 'Books stay in the hall. The return box is for one carried to a table'] } },
    /* order ahead: of every 100 lunch orders, how many are usually in by each time of the morning, from the last
       eight weeks. Pickup is by slot; each slot has its cubbies, taken first come, first served. */
    ahead: { curve: [[6 * 60, 0], [7 * 60, 8], [8 * 60, 18], [9 * 60, 34], [10 * 60, 58], [11 * 60, 84], [11 * 60 + 30, 100]],
      slots: { from: 11 * 60 + 30, to: 13 * 60 + 30, step: 15, cubbies: 12, weights: [2, 3, 4, 4, 3, 2, 2, 1, 1] } },
  },
  /* a build rule: the parts a composed dish must have, read from what each material is */
  builds: { boat: { n: 'The fruit boat build', need: [['primary', 2, 'Primary fruit'], ['accent', 1, 'Accent fruit'], ['herb', 1, 'Herb'], ['floral', 1, 'Floral garnish']], optional: [['citrus', 'Citrus mist']] } },
  mrole: { cantaloupe: 'fruit', pineapple: 'fruit', borange: 'fruit', peach: 'fruit', berries: 'fruit', mint: 'herb', tarragon: 'herb', herbs: 'herb', flowers: 'floral', lemon: 'citrus' },
});
SITES.tower.makeTabs.push(['hall', 'Hall']);
SITES.tower.materials.push(
  ['rice', 'Short-grain rice', 'Dry goods', 'kg', [], 'dry', null, 2, 'Polished short grain, for seasoned rice.'],
  ['cucumber', 'Cucumbers', 'Produce', 'kg', [], 'cold', null, 1, 'Firm, thin-skinned, no soft ends.'],
  ['mint', 'Mint', 'Produce', 'kg', [], 'cold', null, 0.1, 'Bunched, leaves bright, no black edges.'],
  ['cantaloupe', 'Cantaloupe', 'Produce', 'kg', [], 'cold', null, 3, 'Netted skin, fragrant at the stem, heavy for its size.'],
  ['pineapple', 'Pineapple', 'Produce', 'kg', [], 'cold', null, 2, 'Golden at the base, a leaf pulls out with a tug.'],
  ['flowers', 'Edible flowers', 'Produce', 'kg', [], 'cold', null, 0.05, 'Grown for eating, unsprayed. Kept chilled in their box.'],
);
SITES.tower.products.push(
  ['rice-y', 'rice', 'dry', 'Short-grain rice, 10 kg', 10, 2.4, 1],
  ['cucumber-a', 'cucumber', 'prodA', 'Cucumbers, 5 kg case', 5, 2.2, 0.92],
  ['mint-a', 'mint', 'prodA', 'Mint, 0.5 kg', 0.5, 12, 0.7],
  ['cantaloupe-b', 'cantaloupe', 'prodB', 'Cantaloupe, 6 melons, 9 kg', 9, 1.9, 0.55],
  ['pineapple-b', 'pineapple', 'prodB', 'Pineapple, 6, 9 kg', 9, 2.1, 0.5],
  ['flowers-o', 'flowers', 'org', 'Edible flowers, 100 g box', 0.1, 48, 0.9, true],
);
/* the hall line works beside the guests; the bar opens with breakfast for the water */
Object.assign(SITES.tower.KITCHENS, {
  hall: { n: 'Hall line', place: 'plc_tower.hall', floor: 6, line: 'Floor 6, the market hall’s counters. Rice bowls built to order, fruit boats composed' },
});
Object.assign(SITES.tower.HOURS, { hall: [6 * 60, 17 * 60], bar: [6 * 60, 17 * 60] });
Object.assign(SITES.tower.RESOURCES, {
  hallline: { n: 'Hall line', kitchen: 'hall', units: 2, from: 6 * 60, to: 17 * 60, valid: 80, why: 'Guests come first: prep fits between them', relief: 'Compose the afternoon’s boats before lunch opens.' },
  barline: { n: 'Bar station', kitchen: 'bar', units: 1, from: 6 * 60, to: 17 * 60, valid: 80, why: 'Drinks to order come first: builds fit between them' },
});
Object.assign(SITES.tower.SERVED_AT, { wrap: ['lobby', 'micro', 'market'], protbox: ['bistro', 'micro', 'market'], ricebowl: ['market'], fruitboat: ['market'], water: ['market'] });

Object.assign(BOOK, {
  /* rice bowls: rice held hot beside the hall, shrimp from the hot kitchen, built to order */
  srice: { n: 'Seasoned rice', kind: 'prep', kitchen: 'hot', sites: ['tower'], out: 8, u: 'kg', v: 1, maxBatch: 8, minBatch: 4, round: 2,
    lines: [{ m: 'rice', q: 3.2 }, { m: 'sugar', q: 0.08, scale: 'chef' }, { m: 'salt', q: 0.03, scale: 'chef' }],
    res: { range: 30, cooks: 10 }, dur: 45, life: [4, 4], hot: true, commit: 'Cook',
    steps: ['Rinse until the water runs clear', 'Cook covered, 18 minutes', 'Rest 10 minutes off the heat', 'Fold in the sugar and salt, dissolved in a little water', 'Hold hot at 63 °C or above, four hours at most'] },
  ricebowl: { n: 'Shrimp rice bowl', kind: 'item', kitchen: 'hall', sites: ['tower'], out: 1, u: 'portion', v: 1, mto: true, cook: 0, assemble: 2,
    lines: [{ r: 'srice', q: 0.18 }, { r: 'pshrimp', q: 0.09 }, { m: 'kale', q: 0.03 }, { m: 'sesame', q: 0.004 }, { m: 'soy', q: 0.008 }], res: {}, dur: 2, life: [1, 1], commit: 'Build',
    steps: ['Rice from the hot well, 180 g, in a warm bowl', 'Greens beside it', 'Shrimp on top, fanned', 'Sesame over, and soy at the rim', 'Handed off within two minutes'] },

  /* the sweets station's fruit boat: composed on 6 the morning it is sold, to the build */
  fruitboat: { n: 'Fruit boat', kind: 'item', kitchen: 'hall', sites: ['tower'], out: 1, u: 'portion', v: 1, maxBatch: 24, build: 'boat',
    lines: [{ m: 'cantaloupe', q: 0.15 }, { m: 'pineapple', q: 0.1 }, { m: 'borange', q: 0.03 }, { m: 'mint', q: 0.002 }, { m: 'flowers', q: 0.001 }, { m: 'lemon', q: 0.004, scale: 'chef' }],
    res: { hallline: 40 }, dur: 45, life: [8, 24], commit: 'Cut',
    steps: ['Halve the melon and hollow it: the shell is the boat', 'Melon and pineapple in batons, the two primary fruits', 'Blood orange segments, the accent, three to a boat', 'A mint tip and one flower, placed last', 'A mist of lemon to finish. Lid, label, 5 °C'],
    std: { holds: ['Two primary fruits, one accent, one herb, one flower', 'Cut the morning it is sold, kept at 5 °C', 'A finish on every boat'],
      breaks: ['A boat without its herb or its flower', 'Fruit cut the day before', 'Juice pooling in the shell: drain the fruit first'],
      say: 'Cut this morning. The flower is for eating.' } },

  /* the infused water program: a concentrate steeped and frozen in blocks in the hot kitchen, and a dispenser
     built from two blocks at the bar each morning, poured the same day */
  concmint: { n: 'Cucumber and mint concentrate', kind: 'prep', kitchen: 'hot', sites: ['tower'], out: 6, u: 'ea', v: 1, maxBatch: 12, minBatch: 6, round: 6,
    lines: [{ m: 'cucumber', q: 1.5 }, { m: 'mint', q: 0.12 }, { m: 'lemon', q: 0.3 }, { m: 'sugar', q: 0.1, scale: 'chef' }],
    res: { range: 30, cooks: 20, blast: 60 }, dur: 480, life: [720, 2160], cool: true, commit: 'Steep', lead: 'Steeped by day, frozen solid overnight',
    store: 'Frozen at −18 °C, flat, in labeled blocks.',
    steps: ['Steep the mint, covered, at 60 to 70 °C for 25 minutes. Never boil it', 'Blend the cucumber with the lemon juice', 'Combine, and strain through a fine chinois and a cloth', 'Blast chill to 5 °C', 'Freeze flat in six 1 L blocks, each labeled'] },
  water: { n: 'Cucumber and mint water', kind: 'item', kitchen: 'bar', sites: ['tower'], out: 1, u: 'ea', v: 1, maxBatch: 4, net: '7.6 L', labelFirst: 'filtered water',
    lines: [{ r: 'concmint', q: 2 }, { m: 'cucumber', q: 0.25 }, { m: 'mint', q: 0.01 }],
    res: { barline: 8 }, dur: 15, life: [6, 10], commit: 'Build', store: 'At the station, on ice. Poured out at close, never kept for tomorrow.',
    steps: ['Two frozen blocks in a 2-gallon dispenser', 'Filtered water to the fill line', 'Ice to the shoulder', 'The fruit wall: cucumber ribbons pressed to the glass', 'Mint on top. Taste against the reference, label with the time built'],
    std: { holds: ['Clear enough to read the label through', 'The same strength every time: two blocks to the line', 'Built and poured the same day'],
      breaks: ['Mint steeped past 70 °C: it turns bitter', 'Strained once, not through the cloth: it clouds', 'A dispenser carried over to the next morning'] } },
});
