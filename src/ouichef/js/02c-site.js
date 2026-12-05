/* ==========================================================================
   OUI CHEF: which sample site this device runs, and the recipe book as that site makes it. The house switches
   sites; each keeps its own record on the device.
   ========================================================================== */
const SITE_KEY = 'ouichef.site';
const SITE_ID = (() => { try { const v = localStorage.getItem(SITE_KEY); return SITES[v] ? v : 'hotel'; } catch (e) { return 'hotel'; } })();
const SITE = SITES[SITE_ID];
const { VENUE, KITCHENS, OUTLETS, RESOURCES, DOWN, SERVED_AT } = SITE;
const FLOW = SITE.FLOW || null;
const placeName = p => { if (p === VENUE.place) return 'Stores'; const k = Object.values(KITCHENS).find(x => x.place === p) || Object.values(OUTLETS).find(x => x.place === p); return k ? k.n : p; };
Object.entries(SITE.roles).forEach(([k, o]) => Object.assign(STAFF[k], o));
/* what only this site buys: its own materials, suppliers and products, organic ones marked */
(SITE.materials || []).forEach(t => { const [id, n, cat, u, al, store, limit, safety, spec, x] = t; MATERIAL_LIST.push(t); MATERIALS[id] = { id, n, cat, u, al, store, limit, safety, spec, ...(x || {}) }; });
Object.assign(SUPPLIERS, SITE.suppliers || {});
(SITE.products || []).forEach(([id, m, sup, n, pack, price, yld, organic]) => { const p = { id, m, sup, n, pack, price, yld, organic: !!organic }; PRODUCTS.push(p); PRODUCT[id] = p; });

/* the book as this site makes it: its own recipes, in its own kitchens, with its own add-ons */
const RECIPES = {};
Object.entries(BOOK).filter(([, r]) => !r.sites || r.sites.includes(SITE_ID)).forEach(([id, r]) => {
  const k = SITE.kitchenOf[id] || r.kitchen;
  if (!KITCHENS[k]) throw new Error(`${id} is made in a kitchen the ${SITE.label.toLowerCase()} does not have`);
  if (MATERIALS[id]) throw new Error('a recipe and a material share the id ' + id);
  RECIPES[id] = { ...r, id, kitchen: k, ...(SITE.adds && SITE.adds[id] ? { adds: SITE.adds[id] } : {}) };
});
/* a variant inherits its master and records only what changes */
Object.values(RECIPES).filter(r => r.master).forEach(r => {
  const m = RECIPES[r.master];
  ['lines', 'res', 'dur', 'life', 'commit', 'steps'].forEach(k => { if (r[k] === undefined) r[k] = m[k]; });
  if (r.swap) r.lines = m.lines.map(l => r.swap[l.r] ? { ...r.swap[l.r] } : l);
});
/* a place that is not a food kitchen makes nothing that is food, a food kitchen makes nothing that is not, and nothing
   that is not food ever goes into food. Checked here, at load, so it cannot be planned. */
function checkFood(rs) { Object.values(rs).forEach(r => {
  if (!!KITCHENS[r.kitchen].nonfood !== !!r.nonfood) throw new Error(r.nonfood ? `${r.n} is not food and would be made in ${KITCHENS[r.kitchen].n}, a food kitchen` : `${r.n} is food and would be made in ${KITCHENS[r.kitchen].n}, which is not a food kitchen`);
  if (!r.nonfood) (r.lines || []).forEach(l => { const x = l.m ? MATERIALS[l.m] : rs[l.r] || RECIPES[l.r]; if (x && x.nonfood) throw new Error(`${r.n} is food and would take ${x.n}, which is not`); });
}); }
checkFood(RECIPES);
/* a protected kitchen cooks to order. Bulk prep routed to one is refused here, at load, not discovered on the day. */
Object.values(RECIPES).forEach(r => { if (KITCHENS[r.kitchen].protected && !r.mto) throw new Error(`${r.n} would be made ahead in ${KITCHENS[r.kitchen].n}, which is kept for service`); });
/* materials, products and versions only as far as this site's recipes reach */
(() => {
  const used = new Set();
  Object.values(RECIPES).forEach(r => (r.lines || []).forEach(l => l.m && used.add(l.m)));
  for (let i = MATERIAL_LIST.length - 1; i >= 0; i--) if (!used.has(MATERIAL_LIST[i][0])) { delete MATERIALS[MATERIAL_LIST[i][0]]; MATERIAL_LIST.splice(i, 1); }
  for (let i = PRODUCTS.length - 1; i >= 0; i--) if (!MATERIALS[PRODUCTS[i].m]) { delete PRODUCT[PRODUCTS[i].id]; PRODUCTS.splice(i, 1); }
  Object.keys(VERSIONS).forEach(k => { if (!RECIPES[k]) delete VERSIONS[k]; });
})();
