/* ==========================================================================
   Actions for TABLESIDE PRO added after the first build: event orders, the pool, taking someone off an event.
   Loaded after 30-actions.js, so an action defined here replaces one of the same name there.
   ========================================================================== */
Object.assign(EV, {
  'function.booked': { group: 'hospitality', carries: 'actor + thing' },
  'function.cancelled': { group: 'hospitality', carries: 'actor + thing' },
  'pool.joined': { group: 'house', carries: 'actor + payload' },
  'pool.left': { group: 'house', carries: 'actor + payload' },
});
Object.assign(A, {
  stEdit(d) { ui.stEdit = ui.stEdit === d.id ? null : d.id; render(); },
  staffOut(d) {
    if (!can('staff') || !stP(d.id)) return; S.pro.outs = S.pro.outs || []; if (S.pro.outs.some(x => x.key === d.k && x.pid === d.id)) return;
    S.pro.outs.push({ key: d.k, pid: d.id });
    emit('shift.released', { actor: me().pid, place: VENUE.place, payload: { opening: d.k, role: stKey(d.k)[1], person: d.id, by: 'manager', taken_off: true } });
    save(); render(); toast(`${esc(stP(d.id).n)} is off this one. The ratios look for someone else.`);
  },
  staffAuto() {
    if (!can('staff')) return; const n = (S.pro.pins || []).filter(x => x.via === 'hand').length, o = (S.pro.outs || []).length; if (!n && !o) return;
    S.pro.pins = (S.pro.pins || []).filter(x => x.via !== 'hand'); S.pro.outs = []; ui.stEdit = null;
    emit('shift.released', { actor: me().pid, place: VENUE.place, payload: { returned_to: 'ratios', placements: n, taken_off: o, by: 'manager' } });
    save(); render(); toast('Back on the ratios. Picked-up shifts stand.');
  },
  /* an event order */
  fnOpen() { if (!can('staff')) return; ui.sheet = { type: 'staffEvent', k: 'staffEvent', n: '', group: '', room: '2A', s: 720, len: 60, g: 24, style: 'buffet', bar: false, action: false }; render(); },
  fnSet(d) {
    const x = ui.sheet; if (!x || x.type !== 'staffEvent') return;
    if (d.k === 's') x.s = Math.max(360, Math.min(1440 - x.len, x.s + 30 * Math.sign(+d.d)));
    else if (d.k === 'len') x.len = Math.max(30, Math.min(480, 1440 - x.s, x.len + 30 * Math.sign(+d.d)));
    else if (d.k === 'bar' || d.k === 'action') x[d.k] = !x[d.k];
    else if (d.k === 'style' && ST_STYLE[d.v]) x.style = d.v;
    else if (d.k === 'room' && ST_ROOMS[d.v]) x.room = d.v;
    render();
  },
  fnSave() {
    const x = ui.sheet; if (!can('staff') || !x || x.type !== 'staffEvent' || !fnOk(x)) return;
    S.pro.fnSeq = (S.pro.fnSeq || 0) + 1; const e = { ...fnDraft(x), id: 'x' + S.pro.fnSeq, n: x.n.trim().slice(0, 40), group: x.group.trim().slice(0, 40) || 'House' };
    S.pro.events = S.pro.events || []; S.pro.events.push(e);
    emit('function.booked', { actor: me().pid, place: VENUE.place, thing: 'fn_' + e.id, payload: { style: e.style, guests: e.g, room: e.room, start_min: e.s, end_min: e.e, bar: !!e.bar, action_stations: !!e.action } });
    save(); ui.sheet = null; ui.stTab = 'schedule'; ui.fold = ui.fold || {}; ui.fold['ev:' + e.id] = true; render(); toast(`${esc(e.n)} is on tomorrow.`);
  },
  fnRemove(d) {
    if (!can('staff')) return; const e = (S.pro.events || []).find(x => x.id === d.id); if (!e) return;
    S.pro.events = S.pro.events.filter(x => x !== e); const gone = k => !k.startsWith(e.id + ':');
    S.pro.pins = (S.pro.pins || []).filter(x => gone(x.key)); S.pro.outs = (S.pro.outs || []).filter(x => gone(x.key)); S.pro.asks = (S.pro.asks || []).filter(x => gone(x.key));
    emit('function.cancelled', { actor: me().pid, place: VENUE.place, thing: 'fn_' + e.id, payload: { guests: e.g } });
    save(); render(); toast('Removed from tomorrow.');
  },
  /* the pool */
  ppOpen() { if (!can('staff')) return; ui.sheet = { type: 'staffPerson', k: 'staffPerson', first: '', last: '', roles: [], prof: 'Proficient', avail: 'Both' }; render(); },
  ppSet(d) {
    const x = ui.sheet; if (!x || x.type !== 'staffPerson') return;
    if (d.k === 'roles' && ST_ROLES.includes(d.v)) x.roles = x.roles.includes(d.v) ? x.roles.filter(r => r !== d.v) : ST_ROLES.filter(r => r === d.v || x.roles.includes(r));
    else if (d.k === 'prof' && ['Training', 'Proficient', 'Lead'].includes(d.v)) x.prof = d.v;
    else if (d.k === 'avail' && ['AM', 'PM', 'Both'].includes(d.v)) x.avail = d.v;
    render();
  },
  ppSave() {
    const x = ui.sheet; if (!can('staff') || !x || x.type !== 'staffPerson' || !ppOk(x)) return;
    S.pro.ppSeq = (S.pro.ppSeq || 0) + 1; const person = P('a' + S.pro.ppSeq, ppName(x), x.roles.slice(), x.prof, x.avail, [], []);
    S.pro.pool = S.pro.pool || []; S.pro.pool.push(person);
    emit('pool.joined', { actor: me().pid, place: VENUE.place, payload: { person: person.id, roles: person.roles.length, proficiency: person.prof, availability: person.avail } });
    save(); ui.sheet = null; ui.fold = ui.fold || {}; ui.fold['pool:' + person.roles[0]] = true; render(); toast(`${esc(person.n)} is in the pool.`);
  },
  ppRemove(d) {
    if (!can('staff')) return; const person = (S.pro.pool || []).find(x => x.id === d.id); if (!person) return;
    S.pro.pool = S.pro.pool.filter(x => x !== person); const keep = x => x.pid !== person.id;
    S.pro.pins = (S.pro.pins || []).filter(keep); S.pro.outs = (S.pro.outs || []).filter(keep); if (S.pro.staffOff) delete S.pro.staffOff[person.id];
    emit('pool.left', { actor: me().pid, place: VENUE.place, payload: { person: person.id } });
    save(); render(); toast('Removed from the pool.');
  },
});
Object.assign(IN, {
  fnName(v) { ui.sheet.n = v; const b = document.querySelector('[data-a=fnSave]'); if (b) b.disabled = !fnOk(ui.sheet); },
  fnGroup(v) { ui.sheet.group = v; },
  fnGuests(v) { ui.sheet.g = Math.max(0, Math.min(600, parseInt(String(v).replace(/\D/g, ''), 10) || 0)); const b = document.querySelector('[data-a=fnSave]'), n = document.querySelector('#fn-need'); if (b) b.disabled = !fnOk(ui.sheet);
    if (n) { const need = stNeed(fnDraft(ui.sheet)); n.textContent = ui.sheet.g >= 1 ? 'The ratios ask for ' + ST_EVENT_ROLES.filter(r => need[r]).map(r => `${need[r]} ${r.toLowerCase()}${need[r] > 1 ? 's' : ''}`).join(', ') + '.' : 'Enter the guest count to see the crew.'; } },
  ppFirst(v) { ui.sheet.first = v; const b = document.querySelector('[data-a=ppSave]'); if (b) b.disabled = !ppOk(ui.sheet); },
  ppLast(v) { ui.sheet.last = v; const b = document.querySelector('[data-a=ppSave]'); if (b) b.disabled = !ppOk(ui.sheet); },
});

/* the front door: master files, the breakage log */
Object.assign(EV, {
  'breakage.reported': { group: 'house', carries: 'actor + place + payload' },
  'file.linked': { group: 'house', carries: 'actor + payload' },
  'file.unlinked': { group: 'house', carries: 'actor + payload' },
});
Object.assign(A, {
  proTab(d) { ui.proTab = d.v; resetScroll.add('main'); render(); },
  mfGo(d) { if (!can('pro') || !PRO_BODY[d.c]) return; if (d.t) ui.stTab = d.t; A.proCh({ c: d.c }); },
  mfLinkOpen() { if (!can('pro')) return; ui.sheet = { type: 'mfLink', k: 'mfLink', title: '', url: '', folder: '02' }; render(); },
  mfLinkSet(d) { if (ui.sheet && ui.sheet.type === 'mfLink' && MF_FOLDERS.some(f => f[0] === d.v)) { ui.sheet.folder = d.v; render(); } },
  mfLinkSave() {
    const x = ui.sheet; if (!can('pro') || !x || x.type !== 'mfLink' || !x.title.trim() || !mfUrlOk(x.url)) return;
    S.pro.files = S.pro.files || []; const f = { id: uid('f'), folder: x.folder, title: x.title.trim().slice(0, 60), url: x.url.trim() }; S.pro.files.push(f);
    emit('file.linked', { actor: me().pid, place: VENUE.place, payload: { folder: f.folder } });
    save(); ui.sheet = null; ui.fold = ui.fold || {}; ui.fold['mf:' + f.folder] = true; render(); toast('Linked.');
  },
  mfUnlink(d) {
    if (!can('pro')) return; const f = (S.pro.files || []).find(x => x.id === d.id); if (!f) return;
    S.pro.files = S.pro.files.filter(x => x !== f); emit('file.unlinked', { actor: me().pid, place: VENUE.place, payload: { folder: f.folder } }); save(); render();
  },
  breakageOpen() { if (!S.user) return; ui.sheet = { type: 'breakage', k: 'breakage', kind: '', qty: 1, cause: '', room: '', what: '' }; render(); },
  breakageSet(d) {
    const x = ui.sheet; if (!x || x.type !== 'breakage') return;
    if (d.k === 'qty') x.qty = Math.max(1, Math.min(99, x.qty + Math.sign(+d.d))); else if (['kind', 'cause', 'room'].includes(d.k)) x[d.k] = d.v;
    render();
  },
  breakageSave() {
    const x = ui.sheet; if (!S.user || !x || x.type !== 'breakage' || !BK_TYPES.includes(x.kind) || !BK_CAUSES.includes(x.cause) || !x.room) return;
    S.pro.breakage = S.pro.breakage || []; S.pro.breakage.push({ id: uid('b'), at: now(), kind: x.kind, qty: x.qty, cause: x.cause, room: x.room, what: x.what.trim().slice(0, 60) });
    emit('breakage.reported', { actor: me().pid, place: VENUE.place, payload: { kind: x.kind, pieces: x.qty, cause: x.cause, where: x.room } });
    save(); ui.sheet = null; render(); toast('Recorded. Thank you for saying so.');
  },
});
Object.assign(IN, {
  mfSearch(v) { ui.mfQ = v; render(); },
  mfTitle(v) { ui.sheet.title = v; const b = document.querySelector('[data-a=mfLinkSave]'); if (b) b.disabled = !(v.trim() && mfUrlOk(ui.sheet.url)); },
  mfUrl(v) { ui.sheet.url = v; const b = document.querySelector('[data-a=mfLinkSave]'); if (b) b.disabled = !(ui.sheet.title.trim() && mfUrlOk(v)); },
  breakageWhat(v) { ui.sheet.what = v; },
});
