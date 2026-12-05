/* ==========================================================================
   POCKET OPS: the engine. Everything below is worked out from the masters and the ledger, never stored as a
   conclusion.
   A release is a master's next version against the one in use, field by field. Its classes say who must approve
   it; its outputs say what must be made again and where each piece goes. An approval is bound to the content it
   approved, so a change after approval asks for approval again. A held release keeps the version in use whole:
   the board, the card and the pan never disagree.
   ========================================================================== */
const HR = 3600000;
const clockH = () => (now() - S.day0) / HR;                       // hours of today's service day: 16 is 4 PM, 30 is 6 AM tomorrow
const atH = h => S.day0 + h * HR;
const hm = h => fmtTime(atH(h));
const T = h => 24 + h;                                            // tomorrow's hour, in today's terms
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const listAnd = xs => xs.length <= 1 ? (xs[0] || '') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
const whoN = k => (STAFF[k] || TM[k] || { name: '' }).name;
const outletOf = d => (SURFACES[d] || PRINTS[d] || {}).outlet;
const destN = d => SURFACES[d] ? SURFACES[d].n : PRINTS[d] ? PRINTS[d].n : SYSTEMS[d];

let MEMO = { k: '' };
function memo(name, fn) {
  const k = `${S.clock.real0}:${S.clock.sim0}:${S.rev || 0}:${S.ledger.length}:${Math.floor(now() / MIN)}`;
  if (MEMO.k !== k) MEMO = { k };
  return name in MEMO ? MEMO[name] : (MEMO[name] = fn());
}

/* ---------- versions and change ---------- */
const merged = m => ({ ...(MASTERS[m].cur || {}), ...S.next[m] });
const isNew = m => !MASTERS[m].cur;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function diff(m) {
  const c = MASTERS[m].cur || {}, n = merged(m);
  return Object.keys(FIELDS).filter(f => f in n && !same(c[f], n[f]));
}
const contentHash = m => sha256(JSON.stringify([m, merged(m)])).slice(0, 12);
/* the approvals a change needs: every authority of an all class, one of an any class */
function requirements(m) {
  const req = [];
  [...new Set(diff(m).map(f => FIELDS[f][1]))].forEach(c => {
    const C = CLASSES[c];
    if (C.any) { if (!req.some(r => r.key === c)) req.push({ key: c, auths: C.any, cls: [c] }); }
    else C.all.forEach(a => { const r = req.find(x => x.key === a); if (r) r.cls.push(c); else req.push({ key: a, auths: [a], cls: [c] }); });
  });
  return req;
}
const approvalsOf = m => { const rev = reversedSet(); return (S.appr[m] || []).filter(x => !x.ev || !rev.has(x.ev)); };
const reqN = r => r.auths.map(a => AUTH[a]).join(' or ');

/* one release: what changed, who must approve, where it goes, and where it stands */
function release(m) {
  return memo('rel:' + m, () => {
    const M = MASTERS[m], d = diff(m), h = contentHash(m), ap = approvalsOf(m);
    const req = requirements(m).map(r => ({ ...r, ok: ap.find(x => r.auths.includes(x.auth) && x.hash === h) || null, stale: ap.find(x => r.auths.includes(x.auth) && x.hash !== h) || null }));
    const pending = req.filter(r => !r.ok), held = pending.some(r => r.key === 'safety');
    const pub = S.pub[m] && S.pub[m].hash === h ? S.pub[m] : null;
    const outs = Object.entries(M.outs).map(([k, dest]) => ({ k, dest, hit: isNew(m) || OUT[k].deps.some(f => d.includes(f)) }));
    const classes = [...new Set(d.map(f => FIELDS[f][1]))];
    const state = pub ? 'published' : pending.length ? (held ? 'held' : 'pending') : 'ready';
    return { m, M, d, h, req, pending, held, pub, outs, hit: outs.filter(o => o.hit), still: outs.filter(o => !o.hit), classes, state,
      visual: classes.length > 0 && classes.every(c => CLASSES[c].visual), v: M.cur ? M.cur.v + 1 : 1, firstPass: !ap.some(x => x.hash !== h) };
  });
}
const RELEASES = () => Object.keys(MASTERS).map(release);
const STATE_N = { published: ['Published', 'sage'], ready: ['Approved', 'sage'], pending: ['Needs approval', 'amber'], held: ['Held', 'coral'] };
const waitsOn = r => listAnd(r.pending.map(reqN));
/* the requirements this seat can meet on a release, now */
const mineReq = r => r.state === 'published' ? [] : r.pending.filter(p => p.auths.some(hasAuth));
const myPending = () => RELEASES().filter(r => mineReq(r).length);
/* what a held release keeps in place, in words */
const keepsN = r => isNew(r.m) ? `${r.M.n} does not launch until it is verified` : `${r.M.n} stays on version ${r.M.cur.v}, whole, until it is verified`;

/* ---------- the proof, by outlet: what changed, and what is carried forward unchanged ----------
   Counted in records: one line on a screen, or one printed piece. A record that does not change is confirmed in
   one act for the whole outlet; only a change asks for a person's attention.                                     */
function changedRecords(o) {
  return sum(RELEASES(), r => sum(r.hit, x => sum(x.dest.filter(d => outletOf(d) === o), d => SURFACES[d] ? 1 : copiesFor(r.m, x.k, d))));
}
function sections() {
  return memo('sections', () => OUTLET_IDS.map(o => {
    const total = sum(Object.values(SURFACES).filter(s => s.outlet === o), s => s.recs) + sum(Object.values(PRINTS).filter(p => p.outlet === o), p => p.count);
    const changed = changedRecords(o), unchanged = Math.max(0, total - changed), c = S.confirmed[o];
    return { o, rs: RELEASES().filter(r => r.M.outlet === o), total, changed, unchanged, conf: c && c.n === unchanged ? c : null };
  }));
}
const unconfirmed = () => sections().filter(x => x.unchanged && !x.conf);
const readyToPublish = () => RELEASES().filter(r => r.state === 'ready');

/* ---------- screens: what each will show, and whether it says so ---------- */
const offlineAt = (d, h) => d in S.offline && h >= S.offline[d];
const deliveryAt = m => S.pub[m] ? Math.max((S.pub[m].at - S.day0) / HR, PUBLISH_AT) : null;
const reaching = d => RELEASES().filter(r => r.hit.some(o => o.dest.includes(d)));
const delivOf = (r, d) => { const x = S.deliv[`${r.m}:${d}`]; return x && x.hash === r.h ? x : null; };
function surfaceState(d, h = clockH()) {
  const rs = reaching(d), off = offlineAt(d, h), pubs = rs.filter(r => r.state === 'published'), dv = pubs.map(r => delivOf(r, d)).filter(Boolean);
  let st;
  if (!rs.length) st = { k: 'carry', n: 'Unchanged', tone: '' };
  else if (!pubs.length) st = { k: 'waiting', n: rs.every(r => r.held) ? 'Held at today’s version' : h >= T(OUTLETS[SURFACES[d].outlet].shift) ? 'Not published, stays on today’s version' : 'Waiting for the proof', tone: rs.every(r => r.held) ? 'coral' : h >= T(OUTLETS[SURFACES[d].outlet].shift) ? '' : 'amber' };
  else if (dv.length < pubs.length) st = { k: 'scheduled', n: `Publishes ${hm(Math.max(...pubs.map(r => deliveryAt(r.m))))}`, tone: 'signal' };
  else if (dv.some(x => !x.ack)) st = { k: 'unack', n: 'Delivered, not acknowledged', tone: 'coral' };
  else if (dv.every(x => x.ver)) st = { k: 'verified', n: 'Showing, verified', tone: 'sage' };
  else st = { k: 'ack', n: 'Acknowledged', tone: 'sage' };
  return { s: SURFACES[d], rs, pubs, off, st, dv };
}
const fallbackFor = d => Object.values(S.jobs).find(j => j.fallback === d) || null;

/* ---------- print: what to print, how many, on what stock, where it goes and what comes down ---------- */
const COPIES = { pan: 1, dish: 1, allergen: 1, room: 1 };
function copiesFor(m, k, pos) {
  if (k === 'shelf') { const c = (MASTERS[m].cur || {}).prices || {}, n = merged(m).prices || {}; return Object.keys(n).filter(i => c[i] !== n[i]).length; }
  return COPIES[k] || PRINTS[pos].count;
}
const ALLERGEN_KINDS = ['pan', 'dish', 'allergen', 'buffet', 'menu'];
/* the jobs publication queues: the same rule before it does (to plan) and when it does */
function plannedJobs(r) {
  const out = [];
  r.hit.filter(o => OUT[o.k].ch === 'print').forEach(o => o.dest.forEach(pos => { const c = copiesFor(r.m, o.k, pos);
    out.push({ id: `${r.m}:${o.k}:${pos}`, m: r.m, k: o.k, pos, outlet: PRINTS[pos].outlet, kind: PRINTS[pos].kind, copies: c, removes: isNew(r.m) && o.k !== 'allergen' ? 0 : c, allergen: ALLERGEN_KINDS.includes(o.k) }); }));
  r.hit.filter(o => OUT[o.k].ch === 'screen').forEach(o => o.dest.filter(d => d in S.offline).forEach(d =>
    out.push({ id: `${r.m}:fallback:${d}`, m: r.m, k: 'room', pos: 'c-room', outlet: SURFACES[d].outlet, kind: 'room', copies: 1, removes: 0, fallback: d, allergen: false })));
  return out;
}
const jobsAt = o => Object.values(S.jobs).filter(j => j.outlet === o);
/* jobs in words: three or more of a kind are counted, not listed */
const jobsWords = js => listAnd(Object.entries(js.reduce((a, j) => ((a[j.kind] = a[j.kind] || []).push(j), a), {})).flatMap(([k, g]) => g.length > 2 ? [`${PRINT_KINDS[k].n.toLowerCase()}s at ${g.length} positions`] : g.map(j => PRINTS[j.pos].n.toLowerCase())));
const sheetsFor = j => Math.ceil(j.copies / PRINT_KINDS[j.kind].up);
const jobN = j => j.fallback ? `Room sign for ${SURFACES[j.fallback].n.replace(' display', '')}, in place of its offline screen` : `${PRINTS[j.pos].n}, ${MASTERS[j.m].private ? 'the public version' : MASTERS[j.m].n.toLowerCase()}`;
/* installed by the opening shift on its own, where no seat here installs: the served outlets, the lobby's tents,
   and every micro market floor but the one whose attendant starts late                                           */
const autoInstall = j => OUTLETS[j.outlet].auto || (j.outlet === 'lobby' && j.k === 'tent') || (j.outlet === 'micro' && j.pos !== 'k-shelf-12');
const mayInstall = j => can('install') && (me().level !== 'team' || mineOutlet(j.outlet));

/* ---------- kits: everything an experience needs, line by line ---------- */
const allocated = (kit, kind) => S.alloc.filter(x => x.kit === kit && ASSETS[x.asset].kind === kind && !x.undone);
const allocOf = a => sum(S.alloc.filter(x => x.asset === a && !x.undone), x => x.qty);
const freeOf = a => ASSETS[a].qty - ASSETS[a].used - allocOf(a);
/* owned objects that fit a need: same kind, free now, the outlet's own first */
const candidates = (kind, outlet) => Object.values(ASSETS).filter(a => a.kind === kind && freeOf(a.id) > 0).sort((a, b) => (b.outlet === outlet) - (a.outlet === outlet) || freeOf(b.id) - freeOf(a.id));
const deltasOf = m => DELTAS.filter(d => d.m === m);
function outLine(m, keys) {
  const r = release(m), k = keys.split('|').find(x => r.M.outs[x]);
  if (!k) return { st: 'na' };
  const o = r.outs.find(x => x.k === k), where = o.dest.map(destN).join(', ');
  if (!o.hit) return { st: 'ok', why: `Still valid at version ${r.M.cur.v}, carried forward. ${where}`, tag: 'VERIFIED' };
  if (r.state === 'published') return { st: 'ok', why: `Version ${r.v}, published. ${where}`, tag: 'COMMITTED' };
  if (r.state === 'ready') return { st: 'ok', why: `Version ${r.v}, approved. Goes out with the proof. ${where}`, tag: 'VALIDATED' };
  if (r.state === 'held') return { st: 'held', why: `Held for allergen verification. ${isNew(m) ? 'Nothing goes out until it is verified' : `Version ${r.M.cur.v} stays in use`}`, tag: 'INFERRED' };
  return { st: 'pending', why: `Version ${r.v} waits on ${waitsOn(r)}. ${where}`, tag: 'INFERRED' };
}
const RECS = m => ({ ...(KIT_RECORDS[m] || {}), ...(EBOM_RECORDS[m] || {}), ...(m === 'citrus' ? CAMPAIGN_RECORDS : {}), ...(m === 'lunch' ? EVENT_RECORDS : {}) });
function lineState(m, src) {
  if (typeof src === 'object') {                                         // a physical need, met from the register
    const al = allocated(m, src.kind), got = sum(al, x => x.qty), short = src.qty - got;
    return short <= 0 ? { st: 'ok', why: `${got} of ${src.qty} reserved from the register: ${listAnd([...new Set(al.map(x => ASSETS[x.asset].store))])}`, tag: 'VERIFIED' }
      : { st: 'missing', why: `${got} of ${src.qty} reserved. ${candidates(src.kind, MASTERS[m].outlet).length ? 'The register has one free to reserve' : 'Nothing free in the register: to buy'}`, tag: 'VERIFIED', need: src, short };
  }
  const [t, arg] = src.split(':');
  if (t === 'out') return outLine(m, arg);
  if (t === 'rec') return { st: 'ok', why: RECS(m)[arg] || 'On record', tag: 'VERIFIED' };
  if (t === 'nr') return { st: 'nr', why: 'Needs voluntary guest feedback. Sales are never read as enjoyment', tag: 'NOT RECORDED' };
  if (t === 'obj') return { st: 'ok', why: ((KIT_RECORDS[m] || {})[arg] || []).map(a => `${ASSETS[a].n}: ${ASSETS[a].qty.toLocaleString('en-US')} owned, ${ASSETS[a].store.toLowerCase()}`).join('. '), tag: 'VERIFIED' };
  if (t === 'train') { const x = deltaProgress(m);
    if (!x.live) return { st: release(m).state === 'held' ? 'held' : 'pending', why: x.why, tag: 'INFERRED' };
    const line = `${x.done} of ${x.need} cards read${x.demoNeed ? `, ${x.demoDone} of ${x.demoNeed} demonstrations signed` : ''}`;
    return x.done >= x.need && x.demoDone >= x.demoNeed ? { st: 'ok', why: line, tag: 'VERIFIED' } : { st: 'due', why: `${line}. The rest read at clock-in`, tag: 'INFERRED' }; }
  if (t === 'featured') { const f = S.next[m].featured;
    return f === FEATURED_ORDER.title ? { st: 'missing', why: `${f} is on order and arrives ${FEATURED_ORDER.arrives}. Five books on the theme are on the shelf now`, tag: 'COMMITTED', swap: true }
      : { st: 'ok', why: `${f}, from the five on hand. The ordered book joins the table when it arrives`, tag: 'VERIFIED' }; }
  if (t === 'qa') { const o = MASTERS[m].outlet;
    if (arg === 'visual') { const v = visualState(); return { st: v.done ? 'ok' : 'due', why: v.why, tag: v.tag }; }
    return S.released[o] ? { st: 'ok', why: `Checked at opening. Released ${fmtTime(S.released[o].at)}`, tag: 'VERIFIED' } : { st: 'due', why: `Checked before opening, ${hm(T(OUTLETS[o].open))}`, tag: 'INFERRED' }; }
  return { st: 'ok', why: 'On record', tag: 'VERIFIED' };
}
const FAM_N = { physical: 'Physical', printed: 'Printed', digital: 'Digital', culinary: 'Culinary', educational: 'Training', spatial: 'Spatial', quality: 'Quality', cultural: 'Cultural' };
function kitLines(m) {
  return memo('kit:' + m, () => {
    const M = MASTERS[m];
    let rows;
    if (M.kind === 'dish' || M.kind === 'drink') rows = KIT_ITEM;
    else if (M.kind === 'program') rows = EBOM[m].map(([f, n, src]) => [FAM_N[f], n, src]);
    else if (M.kind === 'campaign') rows = CAMPAIGN_KIT;
    else if (M.kind === 'event') rows = EVENT_KIT.map(([n, src]) => ['Event', n, src]);
    else rows = Object.keys(M.outs).filter(k => k !== 'briefing').map(k => ['Outputs', OUT[k].n, 'out:' + k]).concat([['Training', 'Team briefing', 'train']]);
    return rows.map(([g, n, src], i) => ({ i, g, n, src, ...lineState(m, src) })).filter(x => x.st !== 'na');
  });
}
const KIT_ST = { ok: ['Ready', 'sage'], nr: ['Not recorded', 'dashed'], due: ['At opening', 'signal'], pending: ['Awaiting approval', 'amber'], held: ['Held', 'coral'], missing: ['Missing', 'coral'] };
function kitStatus(m) {
  const ls = kitLines(m), n = st => ls.filter(x => x.st === st).length;
  const [word, tone] = n('missing') ? [`${n('missing')} missing`, 'coral'] : n('held') ? ['Held', 'coral'] : n('pending') ? ['Awaiting approval', 'amber'] : n('due') ? [`${n('due')} at opening`, 'signal'] : ['Ready', 'sage'];
  return { ls, ok: n('ok') + n('nr'), n: ls.length, word, tone };
}
/* physical needs met from objects the building already owns, against all physical needs */
function reuse() {
  const lines = Object.entries(EBOM).flatMap(([m, ls]) => ls.filter(l => typeof l[2] === 'object').map(l => ({ m, need: l[2] })));
  const units = sum(lines, x => x.need.qty), owned = sum(lines, x => Math.min(x.need.qty, sum(allocated(x.m, x.need.kind), a => a.qty)));
  return { units, owned, lines: lines.length, met: lines.filter(x => sum(allocated(x.m, x.need.kind), a => a.qty) >= x.need.qty).length };
}

/* ---------- the camera's look at the reading table, once its cards are up ---------- */
function visualState() {
  const j = S.jobs['reading:pcard:l-read'];
  if (!j || j.st !== 'installed') return { done: false, why: 'Installed at opening, then compared with the approved plan', tag: 'INFERRED' };
  if (!S.obs) return { done: false, why: 'Waiting for the camera', tag: 'INFERRED' };
  const open = S.obs.items.filter(x => !x.st);
  return open.length ? { done: false, why: `The camera proposes ${plural(open.length, 'difference')} from the plan. A person decides`, tag: 'INFERRED', open }
    : { done: true, why: `Matches the plan. ${S.obs.items.filter(x => x.st === 'fixed').length} put right, ${S.obs.items.filter(x => x.st === 'dismissed').length} dismissed, by a person`, tag: 'VERIFIED' };
}

/* ---------- training: the cards a change creates, and who must read them ---------- */
const deltaLive = d => ['ready', 'published'].includes(release(d.m).state);
const deltaPeople = d => TEAM.filter(d.who);
const trainedBy = (d, p) => S.trained[`${d.id}:${p}`] || null;
const demoBy = (d, p) => S.demos[`${d.id}:${p}`] || null;
function deltaProgress(m) {
  const ds = deltasOf(m), r = release(m);
  if (!ds.some(deltaLive)) return { live: false, why: r.state === 'held' ? 'On hold with the change. Nothing to learn until it is verified' : `Created once the change is approved. It waits on ${waitsOn(r)}` };
  const pairs = ds.filter(deltaLive).flatMap(d => deltaPeople(d).map(p => ({ d, p })));
  return { live: true, pairs, need: pairs.length, done: pairs.filter(x => trainedBy(x.d, x.p.id)).length, demoNeed: pairs.filter(x => x.d.demo).length, demoDone: pairs.filter(x => x.d.demo && demoBy(x.d, x.p.id)).length };
}
const cardsFor = id => DELTAS.filter(d => d.who(TM[id]));

/* ---------- opening readiness: ten checks for each outlet, three of them gates ---------- */
const ST_N = { ok: ['Ready', 'sage'], due: ['Due', 'signal'], risk: ['Exception', 'amber'], fail: ['Failing', 'coral'] };
function checks(o, h = clockH()) {
  return memo(`chk:${o}:${Math.round(h * 600)}`, () => {
    const O = OUTLETS[o], openH = T(O.open), shiftH = T(O.shift), rs = RELEASES().filter(r => r.M.outlet === o), out = {};
    const notPub = rs.filter(r => r.state !== 'published'), heldR = notPub.filter(r => r.held), stuck = notPub.filter(r => !r.held);
    /* a change not published by the time this outlet's opening shift starts does not launch here tomorrow: the shift
       opens on the version in use, whole. Until then it still can, and every check counts it                       */
    const cut = h >= shiftH, inPlay = r => !r.held && (r.state === 'published' || !cut);
    const jobs = jobsAt(o), owner = O.auto ? LEADS[o] : 'nadia', heldNote = heldR.map(keepsN).join('. ');
    const keep = stuck.map(r => isNew(r.m) ? `${r.M.n} does not launch` : `${r.M.n} stays on version ${r.M.cur.v}`).join('. ');
    /* menu and pricing: a gate. A change not approved in time is not an error: the version in use stays, whole */
    if (stuck.length && h < PUBLISH_AT) out.menu = { st: 'due', why: `${plural(stuck.length, 'change')} to approve and publish by ${hm(PUBLISH_AT)}: ${listAnd(stuck.map(r => r.M.n))}`, owner: 'nadia', tag: 'INFERRED' };
    else if (stuck.length && !cut) out.menu = { st: 'due', why: `${listAnd(stuck.map(r => r.M.n))} missed the ${hm(PUBLISH_AT)} publication. Approve and publish before the opening shift at ${hm(shiftH)} and it goes out at once. If not, ${keep.charAt(0).toLowerCase() + keep.slice(1)}`, owner: 'nadia', tag: 'INFERRED' };
    else if (stuck.length) out.menu = { st: 'ok', why: `Not published before the opening shift, so the version in use stays whole. ${keep}${heldNote ? '. ' + heldNote : ''}`, tag: 'VERIFIED' };
    else if (o === 'micro' && rs.some(r => r.state === 'published') && jobs.some(j => j.k === 'shelf' && j.st !== 'installed'))
      out.menu = { st: 'ok', why: 'Prices published. On a floor whose strips are not confirmed, the kiosk charges the shelf price, never more', tag: 'COMMITTED' };
    else out.menu = { st: 'ok', why: !rs.length ? 'Nothing changes tomorrow' : rs.length > heldR.length ? `${plural(rs.length - heldR.length, 'change')} published${heldR.length ? '. ' + heldNote : ''}` : heldNote, tag: rs.length ? 'COMMITTED' : 'VERIFIED' };
    /* digital displays */
    const scr = Object.values(SURFACES).filter(s => s.outlet === o), offl = scr.filter(s => offlineAt(s.id, h));
    const changing = scr.filter(s => reaching(s.id).some(inPlay)), states = changing.map(s => surfaceState(s.id, h));
    const covered = s => { const f = fallbackFor(s.id); return !!f && f.st === 'installed'; };
    const uncovered = offl.filter(s => reaching(s.id).some(inPlay) && !covered(s));
    const offNote = offl.length ? `. ${listAnd(offl.map(s => s.n))} offline${offl.every(covered) ? ', a printed sign in its place' : ''}` : '';
    if (uncovered.length) out.screens = { st: h >= openH ? 'risk' : 'due', why: `${listAnd(uncovered.map(s => s.n))} ${uncovered.length === 1 ? 'is' : 'are'} offline and will not show tomorrow’s content. ${fallbackFor(uncovered[0].id) ? 'A printed sign is queued to stand in' : 'A printed sign stands in once the proof is published'}`, owner, tag: 'VERIFIED' };
    else if (states.some(x => x.st.k === 'waiting')) { const n = states.filter(x => x.st.k === 'waiting').length; out.screens = { st: 'due', why: `${plural(n, 'screen')} change${n === 1 ? 's' : ''} when the proof is published`, owner: 'nadia', tag: 'INFERRED' }; }
    else if (states.some(x => x.st.k === 'scheduled')) out.screens = { st: 'due', why: `${plural(states.length, 'screen')} scheduled for ${hm(PUBLISH_AT)}`, tag: 'COMMITTED' };
    else if (states.length) { const ver = states.filter(x => x.st.k === 'verified').length, ok = states.filter(x => ['ack', 'verified'].includes(x.st.k)).length;
      out.screens = { st: 'ok', why: h >= openH ? `${ver} of ${plural(states.length, 'changed screen')} showing tomorrow’s content, reported by the devices${offNote}` : `${ok} of ${plural(states.length, 'changed screen')} acknowledged. They switch at the start of the service day${offNote}`, tag: 'VERIFIED' }; }
    else out.screens = { st: 'ok', why: `${plural(scr.length, 'screen')}, nothing changes${offNote}`, tag: 'VERIFIED' };
    /* physical signage */
    const planned = RELEASES().filter(r => r.state !== 'published' && inPlay(r)).flatMap(plannedJobs).filter(j => j.outlet === o), left = jobs.filter(j => j.st !== 'installed');
    if (planned.length && !jobs.length) out.signage = { st: 'due', why: `${plural(sum(planned, j => j.copies), 'piece')} to print once the proof is published`, owner: 'nadia', tag: 'INFERRED' };
    else if (!jobs.length) out.signage = { st: 'ok', why: 'Nothing to print', tag: 'VERIFIED' };
    else if (!left.length) out.signage = { st: 'ok', why: `${plural(sum(jobs, j => j.copies), 'piece')} installed and confirmed, ${sum(jobs, j => j.removes)} old ones taken down`, tag: 'VERIFIED' };
    else out.signage = { st: h >= openH ? 'risk' : 'due', why: h < shiftH ? `${plural(sum(left, j => j.copies), 'piece')} print for the opening shift at ${hm(shiftH)}` : `${jobs.length - left.length} of ${plural(jobs.length, 'job')} installed. To go: ${jobsWords(left)}`, owner, tag: 'VERIFIED' };
    /* culinary readiness */
    const fizzLive = o === 'market' && release('fizz').state === 'published';
    out.culinary = fizzLive && !S.received ? { st: 'due', why: `${DELIVERY.what} for the fizz arrive with the morning delivery, ${hm(DELIVERY.at)}`, owner: 'theo', tag: 'FORECAST' }
      : { st: 'ok', why: `Production planned in OUI CHEF${fizzLive ? `. ${DELIVERY.what} received ${fmtTime(S.received)}` : ''}${heldR.length && !isNew(heldR[0].m) ? `. The kitchen makes the ${heldR[0].M.n.toLowerCase()} at version ${heldR[0].M.cur.v}` : ''}`, tag: 'COMMITTED' };
    /* food safety: a gate */
    const c = S.controls[o], cOwner = o === 'market' ? 'hana' : LEADS[o];
    out.safety = c ? { st: 'ok', why: `Opening controls recorded ${fmtTime(c.at)} by ${c.name}`, tag: 'VERIFIED' }
      : h >= openH ? { st: 'fail', why: 'Opening controls not recorded. The outlet does not open', owner: cOwner, tag: 'NOT RECORDED' }
      : { st: 'due', why: `Recorded when the opening shift starts, ${hm(shiftH)}`, owner: cOwner, tag: 'INFERRED' };
    /* allergen integrity: a gate */
    const alg = jobs.filter(j => j.allergen), algLeft = alg.filter(j => j.st !== 'installed'), algPlanned = planned.filter(j => j.allergen);
    const heldTail = heldR.length ? `. ${heldNote}` : '';
    if (algLeft.length) out.allergen = h >= openH ? { st: 'fail', why: `${listAnd(algLeft.map(j => PRINTS[j.pos].n.toLowerCase()))} not installed. Nothing on them is served until the card matches the verified recipe${heldTail}`, owner, tag: 'VERIFIED' }
      : { st: 'due', why: `${plural(sum(algLeft, j => j.copies), 'allergen-bearing piece')} to install before opening${heldTail}`, owner, tag: 'INFERRED' };
    else if (algPlanned.length && !alg.length) out.allergen = { st: 'due', why: `${plural(sum(algPlanned, j => j.copies), 'allergen-bearing piece')} to print and install once published${heldTail}`, owner: 'nadia', tag: 'INFERRED' };
    else out.allergen = { st: 'ok', why: heldR.length ? `${heldNote}. Every surface, card and pan stays on the verified version` : alg.length ? 'Every allergen-bearing card matches the verified recipe' : 'No allergen information changes', tag: 'VERIFIED' };
    /* physical assets */
    const kits = Object.keys(EBOM).filter(m => MASTERS[m].outlet === o), short = kits.flatMap(m => kitLines(m).filter(x => x.st === 'missing'));
    out.assets = short.length ? { st: h >= openH ? 'risk' : 'due', why: short.map(x => `${x.n}: ${x.why.split('.')[0].charAt(0).toLowerCase() + x.why.split('.')[0].slice(1)}`).join('. '), owner: 'ari', tag: 'VERIFIED' }
      : { st: 'ok', why: kits.length ? 'Every object for the reading table is reserved' : 'Equipment as usual', tag: 'VERIFIED' };
    /* team readiness */
    const pairs = DELTAS.filter(deltaLive).flatMap(d => deltaPeople(d).filter(p => p.outlet === o).map(p => ({ d, p })));
    const cardsLeft = pairs.filter(x => !trainedBy(x.d, x.p.id)), demosLeft = pairs.filter(x => x.d.demo && !demoBy(x.d, x.p.id));
    const later = cardsLeft.filter(x => T(x.p.start) > h);
    out.team = !pairs.length ? { st: 'ok', why: 'Nothing new to learn', tag: 'VERIFIED' }
      : !cardsLeft.length && !demosLeft.length ? { st: 'ok', why: `${pairs.length} cards read${pairs.some(x => x.d.demo) ? ', every demonstration signed' : ''}`, tag: 'VERIFIED' }
      : { st: h >= openH ? 'risk' : 'due', why: [`${pairs.length - cardsLeft.length} of ${pairs.length} cards read`, later.length ? `${listAnd([...new Set(later.map(x => x.p.name))])} read at clock-in` : '',
          demosLeft.length ? (ns => `${listAnd(ns)} make${ns.length === 1 ? 's' : ''} the ${demosLeft[0].d.title.toLowerCase()} for guests only after a signed demonstration`)([...new Set(demosLeft.map(x => x.p.name))]) : ''].filter(Boolean).join('. '), owner: demosLeft.length ? 'theo' : LEADS[o], tag: 'VERIFIED' };
    /* visual merchandising */
    if (o === 'lobby' && release('reading').state !== 'held') { const v = visualState();
      out.visual = v.done ? { st: 'ok', why: v.why, tag: 'VERIFIED' } : { st: h >= openH ? 'risk' : 'due', why: v.why, owner: 'ari', tag: v.tag }; }
    else out.visual = { st: 'ok', why: 'No installation changes', tag: 'VERIFIED' };
    /* guest experience */
    const w = S.walked[o];
    out.guest = w ? { st: 'ok', why: `Walked ${fmtTime(w.at)} by ${w.name}: clean, clear and lit`, tag: 'VERIFIED' } : { st: h >= openH ? 'risk' : 'due', why: `Walked before opening, ${hm(openH)}`, owner, tag: 'INFERRED' };
    return CHECKS.map(([k, n, d, gate]) => ({ k, n, d, gate: !!gate, ...out[k] }));
  });
}
function outletReady(o, h = clockH()) {
  const cs = checks(o, h), gates = cs.filter(c => c.gate), exc = cs.filter(c => !c.gate && c.st !== 'ok');
  const rel = S.released[o] || null, gateFail = gates.filter(c => c.st === 'fail'), gateDue = gates.filter(c => c.st === 'due');
  const canRel = !rel && h >= T(OUTLETS[o].shift) && gates.every(c => c.st === 'ok');
  const word = rel ? ['Released', 'sage'] : gateFail.length ? ['Gate failing', 'coral'] : canRel ? ['Ready to release', 'sage'] : h >= T(OUTLETS[o].open) ? ['Not released', 'coral'] : gateDue.length || exc.length ? ['In progress', 'signal'] : ['Clear', 'sage'];
  return { o, cs, gates, exc, rel, gateFail, gateDue, canRel, word, ok: cs.filter(c => c.st === 'ok').length };
}

/* ---------- dexterity: how gracefully the operation changes ---------- */
function dexterity() {
  return memo('dex', () => {
    const h = clockH(), changedScr = Object.keys(SURFACES).filter(d => reaching(d).some(r => r.state === 'published'));
    const st = changedScr.map(d => surfaceState(d, h).st.k), conf = st.filter(k => k === 'ack' || k === 'verified').length, unack = st.filter(k => k === 'unack').length;
    const jobs = Object.values(S.jobs), pubs = Object.values(S.pub), first = pubs.length ? Math.min(...pubs.map(p => (p.at - S.day0) / HR)) : null;
    const sec = sections(), regen = sum(sec, x => x.changed), all = sum(sec, x => x.total);
    const gates = OUTLET_IDS.flatMap(o => checks(o, h).filter(c => c.gate && c.st === 'fail').map(c => [o, c]));
    const ru = reuse(), rs = RELEASES(), firstPass = rs.filter(r => r.firstPass).length;
    return [
      ['Accuracy', 'One operational truth', changedScr.length ? `${conf} of ${plural(changedScr.length, 'changed screen')} confirm the approved version` : 'Nothing published yet',
        `${unack ? `${plural(unack, 'screen')} delivered and not acknowledged. ` : ''}An offline screen is never counted as updated`, 'CALCULATED'],
      ['Safety', 'A gate, never a score', gates.length ? `Holding ${plural(new Set(gates.map(g => g[0])).size, 'outlet')}` : 'Passing at every outlet',
        gates.length ? gates.map(([o, c]) => `${OUTLETS[o].n}: ${c.n.toLowerCase()}`).join('. ') : 'Food safety, allergen integrity and menu accuracy, for each outlet. Nothing offsets a failing gate', 'VERIFIED'],
      ['Visibility', 'Nothing important is invisible', jobs.length ? `${jobs.filter(j => j.st === 'installed').length} of ${plural(jobs.length, 'print job')} confirmed in place` : 'Nothing printed yet',
        jobs.length ? 'Confirmed by the person who installed them, with a photograph' : 'The print run is made from the published proof', 'VERIFIED'],
      ['Enjoyment', 'Hospitality is the purpose', 'Not measured here', 'Needs voluntary guest feedback. Sales are never read as proof of enjoyment', 'NOT RECORDED'],
      ['Agility', 'Change without disruption', first != null ? `${fmtDur((first - 14) * 60)} from submission to publication` : 'Not published yet',
        first != null ? `Menus submitted ${hm(14)}, published ${hm(first)}` : `Menus submitted ${hm(14)}. The proof publishes at ${hm(PUBLISH_AT)}`, 'CALCULATED'],
      ['Dexterity', 'Intelligence expressed through execution', `${regen} of ${all.toLocaleString('en-US')} records remade`,
        `The rest carried forward unchanged. ${firstPass} of ${rs.length} changes approved at first pass. ${ru.owned} of ${ru.units} objects for the reading table come from what the building owns`, 'CALCULATED'],
    ];
  });
}

/* ---------- time: what systems and opening shifts do as the clock runs ----------
   Delivery at 5:00 PM, or at once when published later; acknowledgment from each device that answers; prints at
   each opening shift; the opening teams of the outlets no seat here opens; cards read at clock-in; the morning
   delivery; proof of playback at each outlet's opening. Each step runs at its own time, in time order, and never
   before the act that made it due, so the ledger reads forward.                                                  */
function steps() {
  const st = [], add = (t, fn) => st.push([t, fn]);
  RELEASES().filter(r => r.state === 'published').forEach(r => r.hit.forEach(o => o.dest.filter(d => !PRINTS[d]).forEach(d => {
    const k = `${r.m}:${d}`, x = S.deliv[k];
    if (!x || x.hash !== r.h) add(deliveryAt(r.m), t => deliver(r, d, t));
    else if (SURFACES[d] && x.ack && !x.ver) add(Math.max(T(OUTLETS[SURFACES[d].outlet].open), (x.at - S.day0) / HR), t => {
      x.ver = atH(t); emit('publication.verified', { at: atH(t), place: `plc_tower.${SURFACES[d].outlet}`, thing: r.m, payload: { surface: d, version: r.v, proof: 'playback reported by the device' } }); });
  })));
  OUTLET_IDS.forEach(o => { const O = OUTLETS[o], L = TM[LEADS[o]];
    jobsAt(o).filter(j => j.st === 'queued').forEach(j => add(Math.max(T(O.shift), (j.queued - S.day0) / HR), t => {
      j.st = 'printed'; j.printed = atH(t); emit('print.printed', { at: atH(t), place: `plc_tower.${o}`, thing: j.id, payload: { copies: j.copies, sheets: sheetsFor(j), stock: PRINT_KINDS[j.kind].stock } }); }));
    jobsAt(o).filter(j => j.st === 'printed' && autoInstall(j)).forEach(j => add(Math.max(T(O.shift + 0.5), (j.printed - S.day0) / HR), t => install(j, L, t)));
    if (!S.controls[o] && o !== 'market') add(T(O.shift + 0.25), t => { S.controls[o] = { at: atH(t), name: L.name };
      emit('controls.recorded', { at: atH(t), actor: L.pid, place: `plc_tower.${o}`, payload: { day: 'tomorrow', source: o === 'micro' ? 'fridge sensors, read by the attendant' : 'opening shift' } }); });
    if (O.auto && !S.walked[o]) add(T(O.open - 0.5), t => { S.walked[o] = { at: atH(t), name: L.name }; emit('floor.walked', { at: atH(t), actor: L.pid, place: `plc_tower.${o}` }); });
    if (O.auto && !S.released[o]) { const t = Math.max(T(O.open - 0.25), S.lastAct || 0); if (t <= clockH() && outletReady(o, t).canRel) add(t, t2 => releaseOutlet(o, t2, L)); }
  });
  /* the opening shift reads its cards at clock-in. Kai reads on Kai's own seat */
  DELTAS.filter(deltaLive).forEach(d => deltaPeople(d).filter(p => p.id !== 'kai' && !trainedBy(d, p.id)).forEach(p => add(T(p.start), t => {
    S.trained[`${d.id}:${p.id}`] = { at: atH(t), clockin: true };
    emit('training.completed', { at: atH(t), actor: p.pid, thing: d.id, payload: { minutes: d.min, where: 'at clock-in', acknowledged: !!d.ack } }); })));
  if (release('fizz').state === 'published' && !S.received) add(DELIVERY.at, t => { S.received = atH(t); emit('delivery.received', { at: atH(t), place: 'plc_tower.market', payload: { items: DELIVERY.what, for: 'fizz', checked: 'dated and at temperature' } }); });
  return st;
}
function deliver(r, d, t) {
  const sys = !SURFACES[d], off = !sys && offlineAt(d, t), dest = sys ? SYSTEMS[d] : d, place = sys ? null : `plc_tower.${SURFACES[d].outlet}`;
  S.deliv[`${r.m}:${d}`] = { at: atH(t), ack: off ? null : atH(t), hash: r.h };
  emit('publication.delivered', { at: atH(t), place, thing: r.m, payload: { destination: dest, version: r.v, content: r.h } });
  if (!off) emit('publication.acknowledged', { at: atH(t), place, thing: r.m, payload: { destination: dest, version: r.v, by: sys ? 'system' : 'device' } });
}
function install(j, who, t, how = 'photograph') {
  j.st = 'installed'; j.installed = atH(t); j.by = who.name;
  emit('print.installed', { at: atH(t), actor: who.pid, place: `plc_tower.${j.outlet}`, thing: j.id, payload: { copies: j.copies, removed: j.removes, confirmed_by: how } });
  if (j.id === 'reading:pcard:l-read' && !S.obs) { S.obs = { at: atH(t), items: VISION.map(([n, where]) => ({ n, where, st: null })) };
    emit('install.observed', { at: atH(t), place: 'plc_tower.lobby', thing: 'reading', payload: { proposed: VISION.length, method: 'camera, compared with the approved plan', simulated: true } }); }
}
function releaseOutlet(o, t, who) {
  const x = outletReady(o, t);
  S.released[o] = { at: atH(t), name: who.name, exc: x.exc.map(c => ({ k: c.k, n: c.n, why: c.why, owner: c.owner || null })) };
  emit('outlet.released', { at: atH(t), actor: who.pid, place: `plc_tower.${o}`, payload: { day: 'tomorrow', gates: 'passed', exceptions: x.exc.map(c => c.k) } });
}
let catching = false;
function catchUp() {
  if (catching || !S || !S.user) return;
  catching = true;
  try {
    const h = clockH();
    for (let guard = 0; guard < 600; guard++) {
      const last = S.ledger.length ? (Date.parse(S.ledger[S.ledger.length - 1].occurred_at) - S.day0) / HR : 0;
      const floor = Math.max(S.lastAct || 0, last), due = steps().map(([t, fn]) => [Math.max(t, floor), fn]).filter(([t]) => t <= h).sort((a, b) => a[0] - b[0]);
      if (!due.length) break;
      const [t, fn] = due[0]; fn(t); S.lastAct = t; S.rev = (S.rev || 0) + 1;
    }
    S.lastAct = h; save();
  } finally { catching = false; }
}
