/* ==========================================================================
   OUI CHEF: what a label may say, read off the graph. The ingredients in order of weight, the allergens, how to
   keep it and its two dates come from the recipe and the lot. A claim (made in house, made with organic
   ingredients, upcycled) is printed only when the graph holds it, down to the lots that went in: a claim is a
   promise to a guest, and the kitchen checks it, not the label maker. And the building's own supply: what is
   recovered before it is thrown away.
   ========================================================================== */
const KG_EACH = { salmon: 0.16, eggs: 0.05, muffin: 0.07, flatbread: 0.08, sourdough: 0.8 };
const kgOf = (m, q) => q * (MATERIALS[m].u === 'ea' ? KG_EACH[m] || 0.1 : 1);          // a litre is counted as a kilo
const LABEL_N = { chix: 'chicken thigh', bacon: 'Canadian bacon', berries: 'blueberries, raspberries', sourdough: 'sourdough bread', muffin: 'English muffins',
  herbs: 'parsley, dill', grounds: 'coffee grounds (recovered)', vite: 'vitamin E' };
const labelName = m => LABEL_N[m] || lc(MATERIALS[m].n.split(',')[0]);
const andList = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];

/* every material in one unit of a recipe (a kilo, a piece, a portion), in kilos, all the way down */
function flat(id) {
  return memo('flat:' + id, () => {
    const r = R(id), out = {};
    (r.lines || []).forEach(l => {
      if (l.m) out[l.m] = (out[l.m] || 0) + kgOf(l.m, l.q) / r.out;
      else Object.entries(flat(l.r)).forEach(([m, kg]) => out[m] = (out[m] || 0) + kg * l.q / r.out);
    });
    return out;
  });
}
const unitKg = id => ['kg', 'L'].includes(R(id).u) ? 1 : sum(Object.values(flat(id)), x => x);
/* the ingredient line: heaviest first, a component followed by its own ingredients in brackets */
function ingredients(id, depth = 0) {
  const rows = (R(id).lines || []).map(l => ({ l, kg: l.m ? kgOf(l.m, l.q) : l.q * unitKg(l.r) })).sort((a, b) => b.kg - a.kg);
  if (rows.length === 1 && rows[0].l.r) return ingredients(rows[0].l.r, depth);
  return rows.map(({ l }) => l.m ? labelName(l.m) : `${lc(R(l.r).n)}${depth < 2 ? ` (${ingredients(l.r, depth + 1)})` : ''}`).join(', ');
}
/* how to keep it: the recipe says, or the graph does */
function storeOf(id) {
  const r = R(id);
  if (r.store) return r.store;
  if ((r.lines || []).length === 1 && r.lines[0].r) return storeOf(r.lines[0].r);
  if (r.hot) return 'Hot held at 60 to 63 °C. Four hours at most.';
  return r.cool || Object.keys(flat(id)).some(m => MATERIALS[m].store === 'cold') ? 'Keep at 5 °C or colder.' : 'Cool and dry, airtight.';
}

/* ---------- claims ---------- */
const CLAIMS = {
  house: { n: 'Made in house', rule: 'Nothing in it was bought ready-made.' },
  organic: { n: 'Made with organic ingredients', rule: 'At least 70 of every 100 parts by weight are organic, salt and water aside.' },
  upcycled: { n: 'Upcycled', rule: 'Made with something the building would otherwise have thrown away.' },
};
const ORGANIC_MIN = 70, NOT_COUNTED = ['salt', 'soda'];
const declared = id => (SITE.claims && SITE.claims[id]) || [];
const orgOf = m => bestProduct(m) && bestProduct(m).organic ? 1 : 0;
/* does a recipe hold a claim? From the house's products, or from what actually went in (of each material, the
   share that was organic) */
function claimCheck(id, c, frac = {}) {
  const f = flat(id), ms = Object.keys(f);
  if (c === 'house') {
    const b = ms.filter(m => MATERIALS[m].cat === 'Bakery');
    return { ok: !b.length, why: b.length ? `${andList(b.map(m => MATERIALS[m].n))} ${b.length === 1 ? 'is' : 'are'} bought ready-made` : 'Everything in it is made here, from raw' };
  }
  if (c === 'organic') {
    const cs = ms.filter(m => !NOT_COUNTED.includes(m)), tot = sum(cs, m => f[m]), o = m => m in frac ? frac[m] : orgOf(m);
    const share = tot ? Math.floor(sum(cs, m => f[m] * o(m)) / tot * 100 + 1e-9) : 0, not = cs.filter(m => o(m) < 1).sort((a, b) => f[b] - f[a]);
    return { ok: share >= ORGANIC_MIN, share, not, why: `${share} of every 100 parts by weight are organic${not.length ? `. Not organic: ${andList(not.slice(0, 3).map(labelName))}${not.length > 3 ? ', and more' : ''}` : ''}` };
  }
  const rc = ms.filter(m => MATERIALS[m].recovered);
  return { ok: rc.length > 0, why: rc.length ? `${andList(rc.map(m => MATERIALS[m].n))}, recovered in the building` : 'Nothing in it was recovered' };
}
/* what went into a made lot or a finished batch, down through the lots it was made from: of each material, the
   share that was organic */
function usedFrac(used) {
  const acc = {};
  const walk = (pairs, d) => (pairs || []).forEach(([id, q]) => {
    const l = lotOf(id);
    if (!l || d > 5) return;
    if (!l.m) return walk(l.from, d + 1);
    const a = acc[l.m] = acc[l.m] || [0, 0], p = l.prod ? PRODUCT[l.prod] : bestProduct(l.m);
    a[1] += q; if (p && p.organic) a[0] += q;
  });
  walk(used, 0);
  return Object.fromEntries(Object.entries(acc).map(([m, [o, t]]) => [m, t ? o / t : 0]));
}
/* the extra a portion costs for keeping to the standard, against the cheapest usable products */
const stdCost = id => costOf(id) - costCheapest(id);

/* everything a label carries: for a recipe, a made lot, or a finished batch of a served item */
function labelOf(id, o = {}) {
  const r = R(id), lot = o.lot ? lotOf(o.lot) : null, w = o.wo ? woById(o.wo) : null, b = w ? w.batches.find(x => x.n === +o.b) : null;
  const made = lot ? lot.at : b && b.doneAt ? b.doneAt : null, used = lot ? lot.from : b ? b.used : null, traced = !!(used && used.length);
  const claims = declared(id).map(c => ({ c, ...claimCheck(id, c, traced ? usedFrac(used) : {}) }));
  return { r, lot, w, b, made, traced, claims, ingredients: (r.labelFirst ? r.labelFirst + ', ' : '') + ingredients(id), store: storeOf(id), contains: r.nonfood ? [] : allergenList(id),
    qualBy: lot ? lot.qualBy : made ? made + r.life[0] * 3600000 : null, safeBy: lot ? lot.safeBy : made ? made + r.life[1] * 3600000 : null,
    net: lot ? qtyOf(id, lot.q) : r.net || (r.kind === 'item' ? `${Math.round(unitKg(id) * 1000)} g` : qtyOf(id, r.out)),
    code: lot ? lot.id : w ? `${w.id}-${b.n}` : null };
}

/* ---------- the building's own supply ---------- */
const RECOVERY = SITE.recovery || null;
const recoveryRoom = () => Object.values(KITCHENS).find(k => k.nonfood) || null;
const recoveredIn = (days = 7) => (S.recovered || []).filter(x => now() - x.at < days * DAY && x.at <= now());
function recoverGrounds(kg, by, at) {
  const room = recoveryRoom();
  const l = makeLot({ m: 'grounds', prod: 'grounds-r', q: kg, at, place: room.place, qual: 24, safe: 72, src: 'Recovered' });
  (S.recovered = S.recovered || []).push({ id: l.id, at, kg, by, from: RECOVERY.from });
  put('lot.recovered', { at, actor: actorOf(by), place: room.place, thing: l.id, payload: { material: 'grounds', kg, from: OUTLETS[RECOVERY.from].place } });
  return l;
}

/* ---------- the register: a claim the graph does not hold, and a lot that would break one ---------- */
function claimRegister(add, t) {
  Object.entries(SITE.claims || {}).forEach(([id, cs]) => R(id) && cs.forEach(c => {
    const x = claimCheck(id, c);
    if (!x.ok) add({ id: 'claim:' + id + ':' + c, cls: 'record', by: Infinity, who: ['director', 'exec'],
      title: `${R(id).n} is labeled “${CLAIMS[c].n}”, and the graph says no`,
      why: `${x.why}. Its label prints without the claim until the recipe or the claim changes.`, tag: 'CALCULATED', act: ['recipeOpen', 'Open the recipe', id] });
  }));
  S.lots.filter(l => l.m && pinned(l.m) && l.prod && l.prod !== STD[l.m] && l.state === 'available' && l.q > 1e-6 && l.safeBy > t).forEach(l => {
    const as = { [l.m]: PRODUCT[l.prod].organic ? 1 : 0 };
    const hit = Object.entries(SITE.claims || {}).flatMap(([id, cs]) => R(id) && flat(id)[l.m] ? cs.filter(c => claimCheck(id, c).ok && !claimCheck(id, c, as).ok).map(c => [id, c]) : [])[0];
    if (!hit) return;
    const [id, c] = hit, x = claimCheck(id, c, as);
    add({ id: 'std:' + l.id, cls: 'promise', by: l.safeBy, who: ['sous', 'exec', 'purchasing'],
      title: `${MATERIALS[l.m].n} on hand is not the house standard`,
      why: `${fmtQty(l.q, MATERIALS[l.m].u, l.m)} of ${PRODUCT[l.prod].n}${l.src ? ` (${l.src})` : ''}, where the standard is ${PRODUCT[STD[l.m]].n}. ${R(id).n}: made from it, ${x.share != null ? `${x.share} of every 100 parts would be organic, under the ${ORGANIC_MIN} the claim needs` : `it would lose “${CLAIMS[c].n}”`}, so its label prints without the claim. Use it where no claim rides on it, or hold it.`,
      tag: 'OBSERVED', act: ['lotOpen', 'Open the lot', l.id] });
  });
}
