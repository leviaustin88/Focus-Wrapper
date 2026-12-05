/* ==========================================================================
   Counts and waste: a chapter of TABLESIDE PRO, carried over from the operator's 2015 end-of-day workbooks.
   Every counted item is tracked four ways a day:
     ordered   what the morning manager asked for        received  the morning count
     sold      the point of sale: here, tonight's checks  returned  the night count
   and waste is read as two costs, food and labor.

   The math, kept as the workbooks have it:
     prime cost         = labor cost + food cost
     counted sales      = received - returned
     waste              = returned x food cost            labor waste = returned x labor cost
     shrinkage or error = counted sales - sold
     real waste         = ordered - sold, shown as lost sales (x price) and lost margin (x (price - prime cost))
     waste by weekday   = each day's waste summed onto its day of the week, and month to date
     menu engineering   : contribution margin = price - food cost, total contribution = margin x quantity sold,
                          each item set against its category's average for popularity and for margin
     tomorrow's make    = average sold over the last four same weekdays x 1.10, another 10 in 100 when the item
                          sold out (returned 0) on two or more of the four, rounded up to a whole unit
     prep labor         = tomorrow's make x labor cost

   Everything here is made up: the costs, the 28 days of counts, the hourly rate. No wage is carried over.
   Money is held in cents, so a sum is exact. State lives under S.pro.counts.
   ========================================================================== */

// A counted item is a menu item made ahead in batches. food and labor are cents per unit, each made up.
// mean (units sold on an ordinary day) and par (how generously the morning order is placed) only shape the sample history.
const CT_ITEMS = [
  { id: 'bread', food: 140, labor: 110, mean: 24, par: 1.2 },
  { id: 'oysters', food: 960, labor: 180, mean: 18, par: 0.95 },
  { id: 'crudo', food: 620, labor: 240, mean: 8, par: 1.15 },
  { id: 'soup', food: 220, labor: 160, mean: 12, par: 1.25 },
  { id: 'cake', food: 240, labor: 190, mean: 11, par: 1.1 },
  { id: 'pot', food: 260, labor: 220, mean: 10, par: 1 },
  { id: 'sorbet', food: 130, labor: 170, mean: 7, par: 1.3 },
  { id: 'cheese', food: 740, labor: 120, mean: 5, par: 1.1 },
].map(x => ({ ...x, n: ITEMS[x.id].n, cat: ITEMS[x.id].cat, price: Math.round(ITEMS[x.id].p * 100), prime: x.food + x.labor }));
const CT = Object.fromEntries(CT_ITEMS.map(x => [x.id, x]));
const CT_CATS = [...new Set(CT_ITEMS.map(x => x.cat))].map(id => ({ id, n: MENU.find(c => c.id === id).n }));
const CT_WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], CT_WEEK = [1, 2, 3, 4, 5, 6, 0];
const CT_WDF = [0.9, 0.8, 0.85, 0.95, 1, 1.25, 1.3];                   // how busy each day of the week runs, Sunday first. Sample.
// The make rule: a buffer on every make, and another on top when an item keeps selling out. Each is so many per hundred.
// Set for every item by a GM or admin seat (the house rule), and for one item by a manager, GM or admin seat (a local rule). The F&BBA standard is 10 and 10.
const CT_RULE = { buffer: 10, bump: 10 }, CT_RULE_MAX = 50;
const ctRuleAll = () => ({ ...CT_RULE, ...((S.pro.make && S.pro.make.all) || {}) });
const ctRule = id => ({ ...ctRuleAll(), ...((S.pro.make && S.pro.make.items && S.pro.make.items[id]) || {}) });
const ctRuleLocal = id => !!(S.pro.make && S.pro.make.items && S.pro.make.items[id] && Object.keys(S.pro.make.items[id]).length);
const CT_RATE = 2400;                                                  // one sample hourly rate, in cents. Made up. Only turns prep labor into hours.
const CT_SEED = 28015;

/* ---------- the math ---------- */
// One item, one day, counted four ways. it = { food, labor, prime, price } in cents, d = { received, returned, ordered, sold } in units.
const ctDay = (it, d) => { const counted = d.received - d.returned, real = d.ordered - d.sold;
  return { counted, shrink: counted - d.sold, waste: d.returned * it.food, laborWaste: d.returned * it.labor, real, lostSales: Math.max(0, real) * it.price, lostMargin: Math.max(0, real) * (it.price - it.prime) }; };
// One category of the menu. rows = [{ qty, margin }]. Popularity is set against the average quantity,
// margin against the category's average contribution margin: total contribution over total quantity.
function ctEngineer(rows) {
  rows.forEach(r => { r.total = r.margin * r.qty; });
  const qty = sum(rows, r => r.qty), total = sum(rows, r => r.total), avgQty = rows.length ? qty / rows.length : 0, avgMargin = qty ? total / qty : rows.length ? sum(rows, r => r.margin) / rows.length : 0;
  rows.forEach(r => { r.popular = r.qty >= avgQty; r.high = r.margin >= avgMargin; r.name = r.popular ? (r.high ? 'Star' : 'Plowhorse') : r.high ? 'Puzzle' : 'Dog'; });
  return { rows, qty, total, avgQty, avgMargin };
}
// Tomorrow's make from the last four same weekdays. days = [{ sold, returned }]. Whole numbers all the way, so 10 x 1.10 is 11 and not 12.
const ctMake = (days, rule = CT_RULE) => { const n = days.length, total = sum(days, d => d.sold), out = days.filter(d => d.returned === 0).length, bump = out >= 2;
  return { n, total, out, bump, rule, make: n ? Math.ceil(total * (100 + rule.buffer) * (100 + (bump ? rule.bump : 0)) / (n * 10000)) : 0 }; };

/* ---------- 28 days of sample counts, the same every run ----------
   One seeded stream, drawn in a fixed order. The only thing that moves it is which day of the week today is. */
function ctSeed(day0, seed = CT_SEED) {
  let rng2 = null; const rng0 = mulberry32(seed), rng = () => (rng2 || rng0)(), at = off => { const d = new Date(day0); d.setDate(d.getDate() + off); return d.getTime(); };
  const day = off => { const t = at(off), wd = new Date(t).getDay(), n = {};
    CT_ITEMS.forEach(it => {
      const r = [rng(), rng(), rng(), rng()], want = it.mean * CT_WDF[wd];
      const ordered = Math.max(2, Math.ceil(want * it.par));
      const received = Math.max(1, ordered + (r[1] < .1 ? -1 : r[1] < .15 ? -2 : r[1] < .2 ? 1 : 0));        // the delivery or the bake came up short, or one over
      const gone = Math.min(received, r[2] < .13 ? 1 : r[2] < .18 ? 2 : 0);                                // dropped, comped, never rung in
      const sold = Math.min(received - gone, Math.round(want * (.78 + .44 * r[0])));
      const left = received - sold - gone, returned = r[3] < .04 && left < received ? left + 1 : left;      // now and then the night count is one off
      n[it.id] = { received, returned, ordered, sold };
    });
    return { key: dayKey(t), at: t, wd, n }; };
  const days = []; for (let off = -28; off < 0; off++) days.push(day(off));
  const dom = new Date(day0).getDate(), older = mulberry32(seed + 1), more = [];               // the 29th and later: the month's first days
  if (dom > 29) { rng2 = older; for (let off = -(dom - 1); off < -28; off++) more.push(day(off)); rng2 = null; }
  days.unshift(...more);
  const t = day(0), tm = at(1);                                         // tonight keeps its two morning counts. The other two are live.
  return { days, today: { ...t, n: Object.fromEntries(CT_ITEMS.map(it => [it.id, { received: t.n[it.id].received, ordered: t.n[it.id].ordered }])) }, tomorrow: { key: dayKey(tm), at: tm, wd: new Date(tm).getDay() } };
}
let ctMemo = null;
const ctNight = ms => dayKey(ms), ctKey = () => ctNight(now());     // the service day: a count at 12:30 AM is still tonight's
const ctData = () => { const k = ctKey(); return ctMemo && ctMemo.k === k ? ctMemo.v : (ctMemo = { k, v: ctSeed(dayNoon(now())) }).v; };
const ctState = () => { const k = ctKey(); S.pro.counts = S.pro.counts || { day: k, returned: {}, adjust: {} }; if (S.pro.counts.day !== k) S.pro.counts = { day: k, returned: {}, adjust: {} }; return S.pro.counts; };

/* ---------- the point of sale seam: sold is whatever tonight's checks on this device have sent ---------- */
const ctChecks = () => { const k = ctKey(); return S.checks.filter(c => ctNight(c.opened) === k); };
const ctSold = id => sum(ctChecks(), c => sum(c.items.filter(l => l.iid === id && l.sent), l => l.qty));
const ctUnsent = id => sum(ctChecks().filter(c => c.status === 'open'), c => sum(c.items.filter(l => l.iid === id && !l.sent), l => l.qty));

function ctTonight() {
  const st = ctState(), t = ctData().today;
  return CT_ITEMS.map(it => { const d = t.n[it.id], sold = ctSold(it.id), done = st.returned[it.id] != null, returned = done ? st.returned[it.id] : 0;
    return { it, key: t.key, wd: t.wd, received: d.received, ordered: d.ordered, sold, unsent: ctUnsent(it.id), done, returned, left: Math.max(0, d.received - sold), ...(done ? ctDay(it, { received: d.received, returned, ordered: d.ordered, sold }) : {}) }; });
}
// Every counted item-day in a period. 'weeks' is the 28 full days. 'mtd' is this month's full days, and tonight where the night count is in.
function ctRows(period) {
  const D = ctData(), month = D.today.key.slice(0, 7), rows = [];
  (period === 'mtd' ? D.days.filter(d => d.key.slice(0, 7) === month) : D.days.slice(-28)).forEach(d => CT_ITEMS.forEach(it => rows.push({ it, key: d.key, wd: d.wd, ...d.n[it.id], ...ctDay(it, d.n[it.id]) })));
  if (period === 'mtd') ctTonight().filter(r => r.done).forEach(r => rows.push(r));
  return rows;
}
const ctTot = rows => ({ days: new Set(rows.map(r => r.key)).size, returned: sum(rows, r => r.returned), waste: sum(rows, r => r.waste), laborWaste: sum(rows, r => r.laborWaste), shrink: sum(rows, r => r.shrink),
  real: sum(rows, r => r.real), lostSales: sum(rows, r => r.lostSales), lostMargin: sum(rows, r => r.lostMargin) });
// The menu, engineered over the 28 days plus tonight's checks.
const ctMenu = () => { const D = ctData(); return CT_CATS.map(c => ({ ...c, ...ctEngineer(CT_ITEMS.filter(it => it.cat === c.id).map(it => ({ it, qty: sum(D.days.slice(-28), d => d.n[it.id].sold) + ctSold(it.id), margin: it.price - it.food }))) })); };
function ctTomorrow() {
  const D = ctData(), st = ctState(), same = D.days.filter(d => d.wd === D.tomorrow.wd).slice(-4);
  return CT_ITEMS.map(it => { const m = ctMake(same.map(d => d.n[it.id]), ctRule(it.id)), final = Math.max(0, m.make + (st.adjust[it.id] || 0));
    return { it, ...m, adj: final - m.make, final, labor: final * it.labor, hours: final * it.labor / CT_RATE }; });
}
const ctPrepText = () => { const D = ctData(), rows = ctTomorrow(), lab = sum(rows, r => r.labor);
  return [`Prep list for ${fmtDay(D.tomorrow.at)}`, VENUE.name, '', ...rows.map(r => `${r.it.n}: ${r.final}`), '', `Prep labor: ${ctM(lab)}, about ${stH(lab / CT_RATE)} at a sample rate of ${ctM(CT_RATE, 1)} an hour`, 'Made from the last four same weekdays on the counts. Sample numbers.'].join('\n'); };

/* ---------- the chapter ---------- */
const ctM = (c, whole) => (c < 0 ? '−' : '') + (whole ? money0 : money)(Math.abs(c) / 100);
const ctBig = c => ctM(c, Math.abs(c) >= 100000);                       // a figure in the headline row drops its cents past a thousand dollars
const ctN = n => n < 0 ? '−' + (-n) : String(n);
const ctFr = (b, small) => `<b>${b}</b><small>${small}</small>`;
const ctFig = (v, l, t) => `<div><b>${v}</b><span class="l">${l}</span>${tag(t)}</div>`;
const ctBlank = (t = 'Not counted yet') => `<span class="blank">${t}</span>`;
const ctStepper = (act, id, v, name, lo, hi, word) => `<span class="cwstep"><span class="stepper"><button class="ib" data-a="${act}" data-i="${id}" data-d="-1" aria-label="${name}: one fewer ${word}" ${lo ? 'disabled' : ''}>${I.minus}</button><span>${v}</span><button class="ib" data-a="${act}" data-i="${id}" data-d="1" aria-label="${name}: one more ${word}" ${hi ? 'disabled' : ''}>${I.plus}</button></span><small>${word}</small></span>`;
const CT_TABS = [['tonight', 'Tonight'], ['waste', 'Waste'], ['menu', 'Menu'], ['tomorrow', 'Tomorrow']];
const CT_TONE = { Star: 'sage', Plowhorse: 'amber', Puzzle: 'signal', Dog: 'dashed' };
const CT_WHY = { Star: 'Popular, and high margin', Plowhorse: 'Popular, low margin', Puzzle: 'High margin, not popular', Dog: 'Neither popular nor high margin' };

function ctTonightTab(ed) {
  const rows = ctTonight(), done = rows.filter(r => r.done);
  const item = r => { const it = r.it, nm = esc(it.n);
    const right = ed ? (r.done ? ctStepper('ctStep', it.id, r.returned, nm, r.returned <= 0, r.returned >= r.received, 'returned') : `<button class="btn sm" data-a="ctCount" data-i="${it.id}">Count</button>`) : r.done ? `<span class="sr">${r.returned} returned</span>` : '';
    const shrink = r.shrink > 0 ? `${r.shrink} gone, not sold` : r.shrink < 0 ? `${-r.shrink} sold, not counted` : 'Counts agree';
    const real = r.real > 0 ? `${r.real} ordered and not sold. ${ctM(r.lostSales)} in lost sales, ${ctM(r.lostMargin)} in lost margin.` : r.real < 0 ? `none. ${-r.real} more sold than ordered.` : 'none. Everything ordered was sold.';
    return `<div class="cwit" data-ct="${it.id}"><div class="st"><span class="sn">${nm}<small>Received ${r.received} · ordered ${r.ordered} · sold ${r.sold}${r.unsent ? `<br>${r.unsent} more on a check, not sent yet` : ''}</small></span>${right}</div>
      ${r.done ? `<div class="cwg"><div><span class="l">Counted sales</span><b>${r.counted}</b></div><div><span class="l">Shrinkage or error</span><b>${shrink}</b></div>
        <div><span class="l">Waste, at ${ctM(it.food)} food</span><b>${ctM(r.waste)}</b></div><div><span class="l">Labor waste, at ${ctM(it.labor)}</span><b>${ctM(r.laborWaste)}</b></div></div>
        <p class="small">${r.returned === 0 ? 'Sold out: none came back. ' : ''}Real waste: ${real}</p>${ed ? `<div class="links"><button class="link plain" data-a="ctClear" data-i="${it.id}">Clear the count</button></div>` : ''}`
      : `<p class="small">${ctBlank()}</p>`}</div>`; };
  return `<p class="body2" style="margin-top:13px">Every counted item is tracked four ways a day: ordered and received in the morning, sold on the checks, returned at night.</p>
    <div class="figs" style="margin-top:13px">${ctFig(sum(rows, r => r.ordered), 'Ordered', 'COMMITTED')}${ctFig(sum(rows, r => r.received), 'Received', 'OBSERVED')}${ctFig(sum(rows, r => r.sold), 'Sold on the checks', 'OBSERVED')}</div>
    ${done.length ? `<div class="figs money" style="margin-top:21px">${ctFig(sum(done, r => r.returned), 'Returned', 'OBSERVED')}${ctFig(ctBig(sum(done, r => r.waste)), 'Waste', 'OBSERVED')}${ctFig(ctBig(sum(done, r => r.laborWaste)), 'Labor waste', 'OBSERVED')}</div>
      <p class="small" style="margin-top:8px">Over the ${done.length} of ${rows.length} items counted so far. Waste is what came back at its food cost. Labor waste is the same units at their labor cost.</p>`
    : `<p class="small" style="margin-top:21px">${ctBlank()}</p><p class="small" style="margin-top:8px">Waste and labor waste appear as each item is counted tonight.</p>`}
    <p class="small" style="margin-top:13px">${ed ? 'Count opens an item at what the checks say is left. Step it to what is on the shelf.' : 'A manager, GM or admin seat enters the night count.'}</p>
    ${now() < dayStart(now()) + serviceSpan(now())[1] * MIN ? `<div class="callout quiet" style="margin-top:13px" data-ct-open>Service runs until ${hm(serviceSpan(now())[1])}. Counted before then, what is still being sold reads as returned.</div>` : ''}
    ${CT_CATS.map(c => { const rs = rows.filter(r => r.it.cat === c.id), dn = rs.filter(r => r.done);
      return fold('ct:' + c.id, c.n, dn.length ? ctFr(`${ctM(sum(dn, r => r.waste))} waste`, `${ctM(sum(dn, r => r.laborWaste))} labor waste`) : ctFr('Not counted', plural(rs.length, 'item')), rs.map(item).join(''), { def: 1, sub: `${dn.length} of ${rs.length} counted · ${sum(rs, r => r.sold)} sold` }); }).join('')}
    <div class="rule" data-ct-seam style="margin-top:21px"><b>The point of sale</b>Sold is read from tonight’s checks on this device, as each order is sent to the kitchen. TABLESIDE is the point of sale here. Nothing is read from another system, and nothing is sent to one.</div>
    <p class="small" style="margin-top:13px">Costs and morning counts are sample numbers.</p>`;
}

function ctWasteTab() {
  const per = ui.ctPeriod === 'weeks' ? 'weeks' : 'mtd', D = ctData(), rows = ctRows(per), t = ctTot(rows), both = t.waste + t.laborWaste, st = ctState();
  const tonight = CT_ITEMS.filter(it => st.returned[it.id] != null).length, full = new Set(rows.filter(r => r.key !== D.today.key).map(r => r.key)).size;
  const first = new Date(D.today.at); first.setDate(1);
  const W28 = D.days.slice(-28), span = per === 'weeks' ? `${fmtDM(W28[0].at)} to ${fmtDM(W28[W28.length - 1].at)} · ${plural(full, 'full day')}`
    : `${first.getTime() === D.today.at ? fmtDM(D.today.at) : `${fmtDM(first.getTime())} to ${fmtDM(D.today.at)}`} · ${plural(full, 'full day')} · ${tonight ? `${tonight} of ${CT_ITEMS.length} items tonight` : 'tonight still open'}`;
  const head = `<p class="body2" style="margin-top:13px">Waste is read as two costs. What came back is counted once at its food cost and once at the labor that made it.</p>
    <div class="chips" style="margin-top:13px">${[['mtd', 'Month to date'], ['weeks', 'Last four weeks']].map(([k, l]) => `<button class="chip" data-a="ctPeriod" data-v="${k}" aria-pressed="${per === k}">${l}</button>`).join('')}</div>
    <p class="small" style="margin-top:13px">${span}</p>`;
  if (!rows.length) return `${head}<p class="small" style="margin-top:21px">${ctBlank()}</p><p class="small" style="margin-top:8px">Nothing has been counted this month. The first night count starts it.</p>`;
  const fc = both ? Math.round(t.waste * 100 / both) : 0, peak = Math.max(1, ...CT_WEEK.map(wd => sum(rows.filter(r => r.wd === wd), r => r.waste + r.laborWaste)));
  const wdRow = wd => { const w = rows.filter(r => r.wd === wd), x = ctTot(w), v = x.waste + x.laborWaste;
    return w.length ? `<div class="cwit" data-ct-wd="${wd}"><div class="st"><span class="sn">${CT_WD[wd]}s<small>${plural(x.days, 'day')} counted · food ${ctM(x.waste)} · labor ${ctM(x.laborWaste)}</small></span><span class="sr">${ctM(v)}</span></div>${v ? `<i class="cwbar" aria-hidden="true" style="width:${(v * 100 / peak).toFixed(1)}%"></i>` : ''}</div>`
      : `<div class="cwit" data-ct-wd="${wd}"><div class="st"><span class="sn">${CT_WD[wd]}s</span></div><p class="small">${ctBlank()}</p></div>`; };
  const itemRow = it => { const w = rows.filter(r => r.it === it), x = ctTot(w);
    return w.length ? stRow(esc(it.n), `${x.returned} returned · food ${ctM(x.waste)} · labor ${ctM(x.laborWaste)}${x.shrink ? `<br>Shrinkage or error: ${ctN(x.shrink)}` : ''}`, ctM(x.waste + x.laborWaste))
      : `<div class="cwit"><div class="st"><span class="sn">${esc(it.n)}</span></div><p class="small">${ctBlank()}</p></div>`; };
  const realRow = it => { const w = rows.filter(r => r.it === it), x = ctTot(w);
    return w.length ? stRow(esc(it.n), `${x.real < 0 ? `${-x.real} more sold than ordered` : `${x.real} ordered and not sold`} · lost margin ${ctM(x.lostMargin)}`, ctM(x.lostSales)) : ''; };
  return `${head}
    <div class="figs money" style="margin-top:13px">${ctFig(ctBig(t.waste), 'Food waste', 'OBSERVED')}${ctFig(ctBig(t.laborWaste), 'Labor waste', 'OBSERVED')}${ctFig(ctBig(both), 'Together', 'OBSERVED')}</div>
    <div class="gh"><span class="eyebrow">Food versus labor</span><b>of each wasted dollar</b></div>
    ${both ? `<div class="cwsplit" role="img" aria-label="Food ${fc} cents, labor ${100 - fc} cents of each wasted dollar">${t.waste ? `<i style="flex-grow:${t.waste}"></i>` : ''}${t.laborWaste ? `<i class="lab" style="flex-grow:${t.laborWaste}"></i>` : ''}</div>
      <div class="cwkey"><span><i></i>Food ${fc}¢</span><span><i class="lab"></i>Labor ${100 - fc}¢</span></div>
      <p class="small" style="margin-top:8px">Of each wasted dollar, ${fc}¢ is food and ${100 - fc}¢ is the labor that made it.</p>`
    : `<p class="small" style="margin-top:13px">Nothing came back in this period, so there is no waste to split.</p>`}
    ${fold('ctw:wd', 'By day of the week', ctFr(ctM(both), 'food and labor'), CT_WEEK.map(wdRow).join(''), { def: 1, sub: 'Each day’s waste, summed onto its weekday' })}
    ${fold('ctw:item', 'By item', ctFr(`${t.returned} returned`, `shrinkage or error ${ctN(t.shrink)}`), CT_ITEMS.map(itemRow).join(''), { sub: 'What came back, at food and labor cost' })}
    ${fold('ctw:real', 'Real waste', ctFr(`${ctM(t.lostSales, 1)} lost sales`, `${ctM(t.lostMargin, 1)} lost margin`), `<p class="small" style="margin-bottom:8px">Ordered less sold: ${t.real < 0 ? `${-t.real} more sold than ordered` : `${t.real} units the morning order brought in and the checks did not sell`}. Lost sales are those units at the menu price. Lost margin is the same units at the price less prime cost.</p>` + CT_ITEMS.map(realRow).join(''), { sub: 'Ordered less sold' })}
    <p class="small" style="margin-top:13px">Sample counts and sample costs. A full day has all four counts in.</p>`;
}

function ctMenuTab() {
  const cats = ctMenu(), all = cats.flatMap(c => c.rows), n = k => all.filter(r => r.name === k).length;
  const row = r => `<div class="row" data-ct="${r.it.id}"><div class="row-main" style="min-height:0"><span class="b"><span class="name">${esc(r.it.n)}${pill(r.name, CT_TONE[r.name])}</span><span class="meta">${r.qty} sold · margin ${ctM(r.margin)} each</span><span class="meta">${CT_WHY[r.name]}</span></span>
    <span class="e"><b>${ctM(r.total, 1)}</b>contribution</span></div></div>`;
  return `<p class="body2" style="margin-top:13px">Twenty-eight days on the counts, plus tonight’s checks. Each item is set against the average for its part of the menu.</p>
    <div class="figs" style="margin-top:13px">${ctFig(sum(all, r => r.qty).toLocaleString('en-US'), 'Sold', 'OBSERVED')}${ctFig(ctM(sum(all, r => r.total), 1), 'Total contribution', 'OBSERVED')}${ctFig(`${n('Star')}<small>of ${all.length}</small>`, 'Stars', 'OBSERVED')}</div>
    <p class="small" style="margin-top:13px">${['Star', 'Plowhorse', 'Puzzle', 'Dog'].map(k => `${plural(n(k), k)}`).join(' · ')}</p>
    ${cats.map(c => fold('ctm:' + c.id, c.n, ctFr(ctM(c.total, 1), 'contribution'), c.rows.map(row).join(''), { def: 1, sub: `Average ${Math.round(c.avgQty)} sold · average margin ${ctM(c.avgMargin)}` })).join('')}
    ${fold('ctm:names', 'The four names', ctFr(4, 'by category'), [['Star', 'Sold at or above the category average, with a margin at or above it.'], ['Plowhorse', 'Popular, with a margin below the category average.'], ['Puzzle', 'A margin at or above the average, sold less than the average.'], ['Dog', 'Below the average for both.']].map(([h, d]) => `<div class="rule"><b>${h}</b>${d}</div>`).join(''))}
    ${fold('ctm:cost', 'Cost per item', ctFr(CT_ITEMS.length, 'sample costs'), CT_ITEMS.map(it => stRow(esc(it.n), `Food ${ctM(it.food)} · labor ${ctM(it.labor)} · prime ${ctM(it.prime)}`, `Price ${ctM(it.price)}`)).join(''), { sub: 'Prime cost is labor plus food' })}
    <p class="small" style="margin-top:13px">Contribution margin is the price less the food cost. Total contribution is that margin times the quantity sold. The average margin of a category is its total contribution over its quantity sold.</p>`;
}

function ctTomorrowTab(ed) {
  const D = ctData(), rows = ctTomorrow(), wd = CT_WD[D.tomorrow.wd] + 's', lab = sum(rows, r => r.labor);
  const per = v => `${v} more per 100`, all = ctRuleAll(), seat = can('standard');
  const why = r => [`Averaged ${Math.round(r.total * 100 / r.n) / 100} sold over the last ${r.n} ${wd}, plus ${per(r.rule.buffer)}.`, r.bump ? `Sold out on ${r.out} of the ${r.n}, so ${per(r.rule.bump)} again on top.` : r.out ? `Sold out on ${r.out} of the ${r.n}.` : '',
    ctRuleLocal(r.it.id) ? `This item’s own rule: ${r.rule.buffer} and ${r.rule.bump}.` : '',
    r.adj ? `Adjusted by hand: ${Math.abs(r.adj)} ${r.adj > 0 ? 'more' : 'fewer'} than the forecast of ${r.make}.` : ''].filter(Boolean).join(' ');
  const ruleRow = (scope, id, k, v, label, may) => `<div class="setrow"><div><b>${label}</b><span>${per(v)}</span></div>${may ? `<div class="stepper"><button class="ib" data-a="ctRule" data-s="${scope}" data-i="${id}" data-k="${k}" data-d="-1" aria-label="${label}: less" ${v <= 0 ? 'disabled' : ''}>${I.minus}</button><span>${v}</span><button class="ib" data-a="ctRule" data-s="${scope}" data-i="${id}" data-k="${k}" data-d="1" aria-label="${label}: more" ${v >= CT_RULE_MAX ? 'disabled' : ''}>${I.plus}</button></div>` : `<span class="sr">${v}</span>`}</div>`;
  const item = r => `<div class="cwit" data-ct="${r.it.id}"><div class="st"><span class="sn">${esc(r.it.n)}<small>Prep labor ${ctM(r.labor)} · ${stH(r.hours)}</small></span>${ed ? ctStepper('ctAdjust', r.it.id, r.final, esc(r.it.n), r.final <= 0, r.final >= ctCap(r.make), 'to make') : `<span class="sr">${r.final} to make</span>`}</div><p class="small">${why(r)}</p>
    ${ed && ui.ctRuleOpen === r.it.id ? ruleRow('item', r.it.id, 'buffer', r.rule.buffer, 'This item’s buffer', 1) + ruleRow('item', r.it.id, 'bump', r.rule.bump, 'Again when it sells out', 1) + (ctRuleLocal(r.it.id) ? `<div class="links"><button class="link plain" data-a="ctRuleItemReset" data-i="${r.it.id}">Use the house rule</button></div>` : '') : ''}
    ${ed ? `<div class="links"><button class="link plain" data-a="ctRuleOpen" data-i="${r.it.id}">${ui.ctRuleOpen === r.it.id ? 'Done with this item’s rule' : ctRuleLocal(r.it.id) ? 'This item’s rule' : 'Set a rule for this item'}</button></div>` : ''}</div>`;
  return `<p class="body2" style="margin-top:13px">What to make for ${fmtDay(D.tomorrow.at)}, from the last four ${wd} on the counts.</p>
    <div class="figs money" style="margin-top:13px">${ctFig(sum(rows, r => r.final), 'To make', 'FORECAST')}${ctFig(ctBig(lab), 'Prep labor', 'FORECAST')}${ctFig(`${Math.round(lab * 10 / CT_RATE) / 10}<small> h</small>`, 'Prep hours', 'FORECAST')}</div>
    <p class="small" style="margin-top:8px">Prep labor is the make times each item’s labor cost. Hours use one sample rate of ${ctM(CT_RATE, 1)} an hour. The rate and the costs are sample numbers.</p>
    ${fold('ctt:rule', 'The make rule', ctFr(`${all.buffer} and ${all.bump}`, 'per 100'), `<p class="small" style="margin-bottom:8px">Tomorrow’s make is the average sold over the last four same weekdays, plus the buffer. When an item sold out on two of the four, the bump is added again on top of that. The F&amp;BBA standard is ${CT_RULE.buffer} and ${CT_RULE.bump}.</p>`
      + ruleRow('all', '', 'buffer', all.buffer, 'Buffer, every item', seat) + ruleRow('all', '', 'bump', all.bump, 'Again when it sells out', seat)
      + (seat && (all.buffer !== CT_RULE.buffer || all.bump !== CT_RULE.bump) ? `<div class="links"><button class="link plain" data-a="ctRuleAllReset">Return to the standard</button></div>` : '')
      + `<p class="small" style="margin-top:8px">${seat ? 'A GM or admin seat sets the house rule.' : 'A GM or admin seat sets the house rule.'} A manager, GM or admin seat may set one item’s own rule. ${plural(CT_ITEMS.filter(it => ctRuleLocal(it.id)).length, 'item')} ${CT_ITEMS.filter(it => ctRuleLocal(it.id)).length === 1 ? 'has' : 'have'} a rule of ${CT_ITEMS.filter(it => ctRuleLocal(it.id)).length === 1 ? 'its' : 'their'} own.</p>`, { sub: 'Universal, and item by item' })}
    ${CT_CATS.map(c => { const rs = rows.filter(r => r.it.cat === c.id); return fold('ctt:' + c.id, c.n, ctFr(`${sum(rs, r => r.final)} to make`, `${ctM(sum(rs, r => r.labor))} prep labor`), rs.map(item).join(''), { def: 1, sub: plural(rs.length, 'item') }); }).join('')}
    ${ed ? (rows.some(r => r.adj) ? `<div class="links"><button class="link plain" data-a="ctAdjustReset">Return to the forecast</button></div>` : '') : `<p class="small" style="margin-top:13px">A manager, GM or admin seat adjusts the make.</p>`}
    <div class="links" style="margin-top:21px"><button class="btn" data-a="ctCopy">Copy the prep list</button></div>
    <p class="small" style="margin-top:8px">Plain text, copied to this device’s clipboard. Nothing is sent anywhere.</p>`;
}
const ctCap = make => make + Math.max(make, 5);                         // a seat may take the make down to nothing, or up to double

CHAPTERS.splice(CHAPTERS.findIndex(c => c[0] === 'payroll'), 0, ['counts', 'Counts and waste']);
CH_SHORT.counts = 'Counts';
CH_STATE.counts = () => { const st = ctState(), n = CT_ITEMS.filter(it => st.returned[it.id] != null).length; return `${CT_ITEMS.length} items on the counts · ${n ? `${n} of ${CT_ITEMS.length} counted tonight` : 'night count not started'}`; };
PRO_BODY.counts = () => {
  const tab = CT_TABS.some(t => t[0] === ui.ctTab) ? ui.ctTab : 'tonight', ed = can('staff'), st = ctState(), n = CT_ITEMS.filter(it => st.returned[it.id] != null).length;
  return `${head(`Chapter ${chNo('counts')}`, 'Counts and waste', { sub: pill(n ? `${n} of ${CT_ITEMS.length} counted tonight` : 'Night count not started', n === CT_ITEMS.length ? 'sage' : n ? 'amber' : 'dashed') })}
    <div class="hs cats" data-scroll="cttabs" style="margin-top:0">${CT_TABS.map(([k, l]) => `<button data-a="ctTab" data-v="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>
    ${tab === 'waste' ? ctWasteTab() : tab === 'menu' ? ctMenuTab() : tab === 'tomorrow' ? ctTomorrowTab(ed) : ctTonightTab(ed)}`;
};

/* ---------- what a seat records. The ledger carries item ids and numbers, never a name. ---------- */
Object.assign(EV, {
  'count.recorded': { group: 'house', carries: 'actor + place + payload' },
  'count.cleared': { group: 'house', carries: 'actor + place + payload' },
  'make.adjusted': { group: 'house', carries: 'actor + place + payload' },
  'rule.changed': { group: 'house', carries: 'actor + place + payload' },
});
function ctRecord(id, to, from) {
  const st = ctState(), d = ctData().today.n[id];
  st.returned[id] = to;
  emit('count.recorded', { actor: me().pid, place: VENUE.place, payload: { item: id, for: st.day, returned: to, ...(from == null ? {} : { from }), received: d.received, ordered: d.ordered, sold: ctSold(id) } });
  save(); render();
}
Object.assign(A, {
  ctTab(d) { ui.ctTab = d.v; resetScroll.add('main'); render(); },
  ctPeriod(d) { ui.ctPeriod = d.v; render(); },
  /* the night count opens at what the checks say is left, and is stepped to what is on the shelf */
  ctCount(d) {
    if (!can('staff')) return toast('A manager, GM or admin seat enters the night count.');
    if (!CT[d.i] || ctState().returned[d.i] != null) return;
    ctRecord(d.i, Math.max(0, ctData().today.n[d.i].received - ctSold(d.i))); buzz(12);
  },
  ctStep(d) {
    if (!can('staff')) return toast('A manager, GM or admin seat enters the night count.');
    const from = CT[d.i] ? ctState().returned[d.i] : null; if (from == null) return;
    const to = Math.min(ctData().today.n[d.i].received, Math.max(0, from + (+d.d > 0 ? 1 : -1))); if (to === from) return;
    ctRecord(d.i, to, from);
  },
  ctClear(d) {
    if (!can('staff')) return; const st = ctState(), from = CT[d.i] ? st.returned[d.i] : null; if (from == null) return;
    delete st.returned[d.i];
    emit('count.cleared', { actor: me().pid, place: VENUE.place, payload: { item: d.i, for: st.day, from } });
    save(); render(); toast(`${esc(CT[d.i].n)} is open again. Not counted.`);
  },
  ctAdjust(d) {
    if (!can('staff')) return toast('A manager, GM or admin seat adjusts the make.');
    const r = ctTomorrow().find(x => x.it.id === d.i); if (!r) return;
    const st = ctState(), to = Math.min(ctCap(r.make), Math.max(0, r.final + (+d.d > 0 ? 1 : -1))); if (to === r.final) return;
    if (to === r.make) delete st.adjust[d.i]; else st.adjust[d.i] = to - r.make;
    emit('make.adjusted', { actor: me().pid, place: VENUE.place, payload: { item: d.i, for: ctData().tomorrow.key, forecast: r.make, from: r.final, to } });
    save(); render();
  },
  ctAdjustReset() {
    const st = ctState(); if (!can('staff') || !Object.keys(st.adjust).length) return;
    st.adjust = {}; emit('make.adjusted', { actor: me().pid, place: VENUE.place, payload: { for: ctData().tomorrow.key, returned_to: 'forecast' } });
    save(); render(); toast('Tomorrow is back on the forecast.');
  },
  ctRuleOpen(d) { if (!can('staff')) return; ui.ctRuleOpen = ui.ctRuleOpen === d.i ? null : d.i; render(); },
  /* the make rule: a GM or admin seat sets it for every item; a manager, GM or admin seat for one item */
  ctRule(d) {
    const scope = d.s === 'item' ? 'item' : 'all', k = d.k === 'bump' ? 'bump' : 'buffer';
    if (scope === 'all' ? !can('standard') : !can('staff')) return toast(scope === 'all' ? 'A GM or admin seat sets the house rule.' : 'A manager, GM or admin seat sets an item’s rule.');
    if (scope === 'item' && !CT[d.i]) return;
    S.pro.make = S.pro.make || { all: {}, items: {} }; S.pro.make.all = S.pro.make.all || {}; S.pro.make.items = S.pro.make.items || {};
    const from = scope === 'all' ? ctRuleAll()[k] : ctRule(d.i)[k], to = Math.max(0, Math.min(CT_RULE_MAX, from + (+d.d > 0 ? 1 : -1))); if (to === from) return;
    if (scope === 'all') S.pro.make.all[k] = to; else { const own = S.pro.make.items[d.i] = S.pro.make.items[d.i] || {}; if (to === ctRuleAll()[k]) delete own[k]; else own[k] = to; if (!Object.keys(own).length) delete S.pro.make.items[d.i]; }
    emit('rule.changed', { actor: me().pid, place: VENUE.place, payload: { rule: 'make', part: k, scope, ...(scope === 'item' ? { item: d.i } : {}), from, to } });
    save(); render();
  },
  ctRuleItemReset(d) { if (!can('staff') || !ctRuleLocal(d.i)) return; delete S.pro.make.items[d.i]; emit('rule.changed', { actor: me().pid, place: VENUE.place, payload: { rule: 'make', scope: 'item', item: d.i, returned_to: 'house' } }); save(); render(); },
  ctRuleAllReset() { if (!can('standard')) return; S.pro.make = S.pro.make || {}; S.pro.make.all = {}; emit('rule.changed', { actor: me().pid, place: VENUE.place, payload: { rule: 'make', scope: 'all', returned_to: 'standard' } }); save(); render(); },
  ctCopy() {
    const text = ctPrepText();
    try { navigator.clipboard.writeText(text).then(() => toast('Tomorrow’s prep list is copied. Nothing was sent anywhere.'), () => toast('Copy was blocked by the browser.')); } catch (e) { toast('Copy is not available in this browser.'); }
  },
});
