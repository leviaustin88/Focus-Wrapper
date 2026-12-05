/* ==========================================================================
   POCKET OPS: UI state, the tabs, and the pieces only an operating environment needs: the proofs of each output
   before and after, the reading table's plan, and the day's cadence. The kit itself is the platform's (09-kit.js).
   ========================================================================== */
let ui = {
  screen: 'door', tab: 'ready', proofSeg: 'changes', kitSeg: 'experiences', screenOutlet: 'all', assetCls: 'all',
  ledgerGroup: 'all', ledgerOpen: null, verify: null, osFrom: null, fold: {},
  sheet: null, toast: null,
};

/* Ready, Proof, Kits, Learn. You are the pearl; Ask Pocket Rocket is the lotus. */
function navBar() {
  const h = clockH();
  const ready = OUTLET_IDS.filter(o => { const x = outletReady(o); return !x.rel && (x.gateFail.length || (h >= 29 && x.canRel)); }).length;
  const proof = myPending().length + (can('publish') ? unconfirmed().length + (readyToPublish().length ? 1 : 0) : 0);
  const kits = sum(Object.keys(MASTERS), m => kitLines(m).filter(x => x.st === 'missing').length);
  const learn = me().tm ? DELTAS.filter(d => deltaLive(d) && d.who(TM[me().tm]) && !trainedBy(d, me().tm)).length : can('demo') ? demosToSign().length : 0;
  return `<nav class="nav">${[['ready', 'Ready', ready], ['proof', 'Proof', proof], ['kits', 'Kits', kits], ['learn', 'Learn', learn]].map(([k, l, n]) =>
    `<button data-a="tab" data-t="${k}" aria-current="${ui.screen === 'main' && ui.tab === k}">${l}${n ? `<sup>${n}</sup>` : ''}</button>`).join('')}</nav>`;
}
/* the demonstrations a chef may sign now: the card is read, the demonstration is not yet signed */
const demosToSign = () => DELTAS.filter(d => d.demo && deltaLive(d)).flatMap(d => deltaPeople(d).filter(p => !demoBy(d, p.id)).map(p => ({ d, p })));

/* ---------- small pieces ---------- */
const tabsRow = (act, cur, opts) => `<div class="tabs">${opts.map(([k, l, n]) => `<button data-a="${act}" data-v="${k}" aria-pressed="${cur === k}">${l}${n ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>`;
const kvf = (l, v) => `<div class="f"><span class="eyebrow">${l}</span><span class="v">${v}</span></div>`;
/* a time on the left of a row, from a service-day hour. Tomorrow's hours say so */
function tcol(h, o = {}) {
  if (h == null) return `<span class="t"><small>${o.none || 'NOW'}</small></span>`;
  const t = fmtT(atH(h));
  return `<span class="t">${t[0]}<small>${t[1]}${h >= 29 && !o.plain ? ' +1' : ''}</small></span>`;
}
const stPill = st => pill(...ST_N[st]);
const ownerLine = c => c.owner && c.st !== 'ok' ? `<span class="own">${esc(whoN(c.owner))}</span>` : '';
const tomorrowN = () => fmtDay(atH(T(12)));
const outletN = o => OUTLETS[o].n;
const kindLine = r => `${KIND_N[r.M.kind]} · ${outletN(r.M.outlet)}${r.M.concept ? ', ' + CONCEPTS[r.M.concept][0].toLowerCase() : ''}`;
const verLine = r => isNew(r.m) ? 'New, version 1' : `Version ${r.M.cur.v} to ${r.v}`;
const roomOf = d => `${d.slice(2, 4)}-${d.slice(4).toUpperCase()}`;
const fmtVal = v => v == null ? '' : Array.isArray(v) ? (v.length ? v.join(', ') : 'None') : typeof v === 'number' ? money(v) : typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${k} ${money(x)}`).join(', ') : String(v);
const dot = s => /\.$/.test(s) ? s : s + '.';
const contains = a => a && a.length ? `Contains ${listAnd(a)}` : 'None of the nine major allergens';

/* ---------- proofs: each output as it reads today and as it will read tomorrow ----------
   Drawn from the master's two versions, the same way the publisher renders them. A private master shows only its
   public line on a guest surface.                                                                                */
function mock(m, k, x, d) {
  const M = MASTERS[m];
  if (!x) return `<div class="mk none">New. Nothing in its place today</div>`;
  const price = x.price != null ? `<i>${money(x.price)}</i>` : '';
  switch (k) {
    case 'board': case 'kiosk': case 'app':
      if (x.menu) return `<div class="mk board"><b>${esc(M.private && SURFACES[d] && SURFACES[d].who !== 'private' ? M.line : x.menu)}</b><em>${esc(contains(x.allergens))}</em></div>`;
      if (x.prices) return `<div class="mk board">${Object.entries(x.prices).map(([n, p]) => `<p><span>${esc(n)}</span><i>${money(p)}</i></p>`).join('')}</div>`;
      return `<div class="mk board"><p><b>${esc(x.name)}</b>${price}</p><span>${esc(x.desc)}</span>${k !== 'board' && x.modifiers && x.modifiers.length ? `<span class="mods">Add ${esc(listAnd(x.modifiers).toLowerCase())}</span>` : ''}<em>${esc(contains(x.allergens))}</em></div>`;
    case 'pan': return `<div class="mk card"><b>${esc(x.name)}</b><em>${esc(contains(x.allergens))}</em></div>`;
    case 'dish': return `<div class="mk card"><b>${esc(x.name)}</b><span>${esc(x.desc)}</span><p>${price}</p><em>${esc(contains(x.allergens))}</em></div>`;
    case 'allergen': case 'buffet': return `<div class="mk alg"><b>${esc(k === 'buffet' ? 'Buffet' : x.name || M.n)}</b><div>${ALLERGENS.map(a => `<span class="${(x.allergens || []).includes(a) ? 'on' : ''}">${a}</span>`).join('')}</div></div>`;
    case 'recipe': case 'assembly': case 'production': return `<div class="mk rec"><b>${esc(OUT[k].n)}</b><span>${esc(x.recipe || x.menu || '')}</span></div>`;
    case 'feature': return `<div class="mk feat"><span class="ph">${esc(x.photo || '')}</span><b>${esc(x.theme ? 'The reading table: ' + x.theme.toLowerCase() : M.n)}</b><span>${esc(x.copy || '')}</span>${x.featured ? `<em>Featured: ${esc(x.featured)}</em>` : ''}</div>`;
    case 'tent': return `<div class="mk tent"><span class="ph">${esc(x.photo || '')}</span><b>${esc(x.copy || '')}</b></div>`;
    case 'pcard': return `<div class="mk card"><b>${esc(x.copy || '')}</b><span>Featured: ${esc(x.featured || '')}</span><em>Scan for the six books and the pairing</em></div>`;
    case 'shelf': { const c = (M.cur || {}).prices || {}, n = merged(m).prices || {};
      return `<div class="mk shelf">${Object.keys(n).filter(i => c[i] !== n[i]).map(i => `<p><span>${esc(i)}</span><i>${money(x.prices[i])}</i></p>`).join('')}</div>`; }
    case 'roomdisp': { const room = roomOf(d), here = x.room === room;
      return `<div class="mk room"><span>Room ${room}</span><b>${here ? esc(M.line) : 'Available'}</b></div>`; }
    case 'arrival': return `<div class="mk board"><p><span>${esc(x.room)}</span><i>${esc(M.line)}</i></p></div>`;
    case 'menu': return `<div class="mk card"><b>${esc(M.private ? 'Lunch' : 'Lunch menu')}</b><span>${esc(x.menu)}</span><em>${esc(contains(x.allergens))}</em></div>`;
    case 'photo': return `<div class="mk feat"><span class="ph">${esc(x.photo || '')}</span></div>`;
    default: return `<div class="mk rec"><b>${esc(OUT[k].n)}</b><span>${esc(OUT[k].deps.filter(f => x[f] != null).map(f => fmtVal(x[f])).join(' · '))}</span></div>`;
  }
}
/* the outputs worth a look, in the order a guest meets them */
const PROOF_ORDER = ['board', 'roomdisp', 'arrival', 'feature', 'kiosk', 'pan', 'dish', 'allergen', 'tent', 'pcard', 'shelf', 'menu', 'recipe'];
function proofs(r) {
  const ks = PROOF_ORDER.filter(k => r.hit.some(o => o.k === k)).slice(0, 4);
  return ks.map(k => { const o = r.outs.find(x => x.k === k), ds = k === 'roomdisp' ? o.dest : [o.dest[0]];
    return ds.map(d => `<div class="pf"><p class="eyebrow">${OUT[k].n}${destN(d) ? ` · ${esc(destN(d))}` : ''}${SURFACES[d] && offlineAt(d, clockH()) ? ' · offline' : ''}</p>
      <div class="pf-ab"><div><small>Today</small>${mock(r.m, k, r.M.cur, d)}</div><div><small>${r.state === 'held' ? 'Held' : 'Tomorrow'}</small>${mock(r.m, k, merged(r.m), d)}</div></div></div>`).join(''); }).join('');
}

/* ---------- the reading table's approved plan, top down, in centimeters ---------- */
function planSvg() {
  const obs = S.obs && S.obs.items.some(x => !x.st && /jar/i.test(x.n));
  return `<svg class="plan" viewBox="-6 -8 132 76" role="img" aria-label="Top-down plan of the reading table, 120 by 60 centimeters">
    <rect x="0" y="0" width="120" height="60" rx="1.5" class="top"/>
    ${PLAN.map(([n, x, y, w, h]) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" class="it"/><text x="${x + w / 2}" y="${y + h / 2 + 1.2}">${esc(n)}</text></g>`).join('')}
    ${obs ? `<rect x="43" y="42" width="10" height="10" rx="1" class="ghost"/><text x="48" y="57.5" class="gl">seen here</text>` : ''}
    <text x="60" y="-2.5" class="dim">120 cm</text><text x="124" y="31" class="dim" transform="rotate(90 124 31)">60 cm</text>
  </svg>`;
}

/* ---------- the day's cadence: submitted at two, published at five, verified before opening ---------- */
function cadence() {
  const h = clockH(), pubAny = Object.keys(S.pub).length;
  return CADENCE.map(([t, what, who], i) => { const next = CADENCE[i + 1], done = h >= t && (t !== PUBLISH_AT || pubAny), cur = done ? false : h >= (CADENCE[i - 1] || [0])[0] && (!next || h < next[0] || t === PUBLISH_AT);
    return `<div class="st cad${done ? ' done' : cur ? ' cur' : ' later'}">${tcol(t)}<span class="sn">${what}<small>${who}</small></span><span class="sr">${done ? pill('Done', 'sage') : cur ? pill('Now', 'signal') : ''}</span></div>`; }).join('');
}
