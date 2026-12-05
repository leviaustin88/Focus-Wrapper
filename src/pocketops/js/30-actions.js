/* ==========================================================================
   POCKET OPS: every tap. Each act that changes the operation is signed by the person who made it and written to
   the ledger. Before any act, what the clock has already brought about happens first, in order.
   The generic taps (the door, the ledger, folds, looks) are the platform's (09c-house.js).
   ========================================================================== */

function openSheet(type, o = {}, stack = false) { ui.sheet = { type, k: (o.id || '') + (o.p || ''), ...o, back: stack && ui.sheet ? ui.sheet : null }; hideToast(); render(); }
const changed = () => { S.rev = (S.rev || 0) + 1; save(); };
const sign = () => me().pid;
const meAs = () => ({ name: me().name, pid: me().pid });
SCREENS.main = () => { catchUp(); return TABS[ui.tab](); };
const greet = () => { const h = clockH() % 24; return h < 12 && h >= 5 ? 'Good morning' : h < 17 && h >= 12 ? 'Good afternoon' : 'Good evening'; };
function moveClock(toMs) { catchUp(); const n0 = S.ledger.length; S.clock.sim0 += toMs - now(); catchUp(); changed(); return S.ledger.length - n0; }

Object.assign(A, {
  /* ----- the door and the frame ----- */
  signin(d) {
    if (!STAFF[d.id]) return;
    S.user = d.id; ui.tab = pref('home'); applyLook();
    emit('session.started', { actor: me().pid, place: VENUE.place, payload: { kind: 'staff', method: 'passkey', simulated: true } });
    catchUp(); save(); go('main');
    const n = myPending().length, cards = me().tm ? DELTAS.filter(x => deltaLive(x) && x.who(TM[me().tm]) && !trainedBy(x, me().tm)).length : 0;
    toast(`${greet()}, ${esc(firstName(me().name))}. ${n ? `${plural(n, 'approval')} for you.` : cards ? `${plural(cards, 'card')} for tomorrow.` : 'Nothing waits for you.'}`);
  },
  tab(d) { ui.tab = d.t; go('main'); },
  os() { if (ui.screen === 'os') return A.osBack(); ui.osFrom = ui.screen; go('os'); },
  osOpen() { go('os'); },
  osBack() { const f = ui.osFrom; go(f && SCREENS[f] && !['os', 'ledger', 'door'].includes(f) ? f : 'main'); },
  closeSheet() { const b = ui.sheet && ui.sheet.back; ui.sheet = b || null; render(); },
  library() { openSheet('library'); },
  settingsOpen() { openSheet('settings', {}, true); },
  resetDemo() { openSheet('confirmReset'); },
  resetDemoGo() { const u = S.user, look = S.settings.look, prefs = S.prefs; S = seed(); S.user = u; S.settings.look = look; S.prefs = prefs || {}; save(); ui.verify = null; ui.tab = pref('home'); go('main'); toast('A fresh afternoon. It is 4:00 PM.'); },
  skipAsk() { openSheet('skipAsk'); },
  skipGo() { const n = moveClock(atH(T(6.25))); ui.tab = 'ready'; go('main'); toast(`${fmtTime(now())}. ${plural(n, 'event')} on the way, in order.`); },
  skipHour() { const n = moveClock(now() + HR); render(); toast(`${fmtTime(now())}. ${plural(n, 'event')} in the hour.`); },

  /* ----- segments and filters ----- */
  proofSeg(d) { ui.proofSeg = d.v; resetScroll.add('main'); render(); },
  kitSeg(d) { ui.kitSeg = d.v; resetScroll.add('main'); render(); },
  screenOutlet(d) { ui.screenOutlet = d.v; render(); },
  assetCls(d) { ui.assetCls = d.v; render(); },

  /* ----- the proof ----- */
  relOpen(d) { openSheet('rel', { id: d.id }, !!d.stack || !!ui.sheet); },
  surfaceOpen(d) { openSheet('surface', { id: d.id }, !!ui.sheet); },
  approve(d) {
    catchUp();
    const r = release(d.id), mine = mineReq(r); if (!mine.length) return;
    const evs = mine.map(p => { const auth = p.auths.find(hasAuth);
      const ev = emit('release.approved', { actor: sign(), thing: r.m, payload: { authority: auth, content: r.h, classes: p.cls } });
      (S.appr[r.m] = S.appr[r.m] || []).push({ auth, by: S.user, at: now(), hash: r.h, ev }); return ev; });
    changed(); const r2 = release(r.m);
    A.closeSheet();
    toast(r2.state === 'held' ? `Approved. Still held for ${esc(waitsOn(r2).toLowerCase())}.` : r2.state === 'ready' ? 'Approved. It goes out with the proof.' : `Approved. It waits on ${esc(waitsOn(r2).toLowerCase())}.`, 'approveUndo', 'Undo', `data-id="${r.m}" data-ev="${evs.join(',')}"`);
  },
  approveUndo(d) {
    const evs = (d.ev || '').split(',').filter(Boolean); if (!evs.length || release(d.id).state === 'published') return;
    evs.forEach(e => reverseEvent(e, 'approval withdrawn')); changed(); hideToast(); render();
  },
  confirmAll() {
    catchUp(); if (!can('publish')) return;
    const unc = unconfirmed(); if (!unc.length) return;
    unc.forEach(x => { const ev = emit('group.confirmed', { actor: sign(), place: `plc_tower.${x.o}`, payload: { records: x.unchanged, remade: x.changed, day: 'tomorrow' } });
      S.confirmed[x.o] = { at: now(), by: S.user, n: x.unchanged, ev }; });
    changed(); toast(`${sum(unc, x => x.unchanged).toLocaleString('en-US')} unchanged records confirmed across ${plural(unc.length, 'outlet')}.`); render();
  },
  publishAsk() { openSheet('publishAsk'); },
  publish() {
    catchUp(); if (!can('publish') || unconfirmed().length) return;
    const ready = readyToPublish(); if (!ready.length) return;
    const t = now(), at = Math.max(clockH(), PUBLISH_AT);
    ready.forEach(r => {
      const ev = emit('release.published', { actor: sign(), thing: r.m, payload: { version: r.v, content: r.h, deliver_at: isoAt(atH(at)), outputs: r.hit.map(o => o.k) } });
      S.pub[r.m] = { at: t, by: S.user, name: me().name, hash: r.h, ev };
      plannedJobs(r).forEach(j => { S.jobs[j.id] = { ...j, st: 'queued', queued: t, hash: r.h };
        emit('print.queued', { place: `plc_tower.${j.outlet}`, thing: j.id, payload: { copies: j.copies, sheets: sheetsFor(j), stock: PRINT_KINDS[j.kind].stock, take_down: j.removes, for_shift: isoAt(atH(T(OUTLETS[j.outlet].shift))) } }); });
    });
    changed(); ui.sheet = null; render();
    toast(`${plural(ready.length, 'change')} published. ${clockH() < PUBLISH_AT ? `Delivered at ${hm(PUBLISH_AT)}.` : 'Delivered now.'}`);
  },

  /* ----- readiness ----- */
  outletOpen(d) { openSheet('outlet', { id: d.id }); },
  controls(d) {
    catchUp(); const o = d.id; if (!can('controls') || S.controls[o] || clockH() < T(OUTLETS[o].shift)) return;
    const ev = emit('controls.recorded', { actor: sign(), place: `plc_tower.${o}`, payload: { day: 'tomorrow', source: 'probe and log, signed', in_range: true } });
    S.controls[o] = { at: now(), name: me().name, ev }; changed(); render(); toast('Opening controls recorded. The food-safety gate passes.');
  },
  walk(d) {
    catchUp(); const o = d.id; if (!can('walk') || S.walked[o] || clockH() < T(OUTLETS[o].shift)) return;
    const ev = emit('floor.walked', { actor: sign(), place: `plc_tower.${o}`, payload: { clean: true, clear: true, lit: true } });
    S.walked[o] = { at: now(), name: me().name, ev }; changed(); render(); toast(`${OUTLETS[o].n} walked.`);
  },
  releaseAsk(d) { openSheet('releaseAsk', { id: d.id }, true); },
  releaseGo(d) {
    catchUp(); const o = d.id, x = outletReady(o); if (!x.canRel || !can('release')) return;
    releaseOutlet(o, clockH(), meAs()); changed(); ui.sheet = null; render();
    toast(`${OUTLETS[o].n} released${x.exc.length ? `, ${plural(x.exc.length, 'exception')} owned` : ''}.`);
  },
  installed(d) {
    catchUp(); const j = S.jobs[d.id]; if (!j || j.st !== 'printed' || !mayInstall(j)) return;
    install(j, meAs(), clockH()); changed(); render();
    toast(`Installed and photographed${j.removes ? `. ${j.removes} old ${j.removes === 1 ? 'one' : 'ones'} taken down` : ''}.`);
  },
  vision(d) {
    catchUp(); const v = S.obs && S.obs.items[+d.i]; if (!v || v.st || !can('vision')) return;
    v.st = d.v === 'fixed' ? 'fixed' : 'dismissed';
    v.ev = emit('observation.resolved', { actor: sign(), place: 'plc_tower.lobby', thing: 'reading', payload: { proposal: +d.i + 1, decision: v.st === 'fixed' ? 'put right' : 'dismissed' } });
    changed(); render();
  },

  /* ----- kits ----- */
  kitOpen(d) { openSheet('kit', { id: d.id }, !!ui.sheet); },
  assetOpen(d) { openSheet('asset', { id: d.id }, !!ui.sheet); },
  reserve(d) {
    catchUp(); if (!can('reserve')) return;
    const m = d.id, line = kitLines(m).find(x => x.st === 'missing' && x.need && x.need.kind === d.k); if (!line) return;
    const c = candidates(d.k, MASTERS[m].outlet)[0]; if (!c) return;
    const qty = Math.min(line.short, freeOf(c.id));
    const ev = emit('asset.allocated', { actor: sign(), thing: c.id, payload: { kit: m, qty, from: c.store } });
    const x = { asset: c.id, kit: m, qty, at: now(), by: S.user, ev }; S.alloc.push(x); changed(); render();
    toast(`${qty} ${esc(c.n.toLowerCase())} reserved from ${esc(c.store.toLowerCase())}.`, 'reserveUndo', 'Undo', `data-ev="${ev}"`);
  },
  reserveUndo(d) { const x = S.alloc.find(y => y.ev === d.ev && !y.undone); if (!x) return; reverseEvent(x.ev, 'reservation released'); x.undone = true; changed(); hideToast(); render(); },
  swapOpen(d) { openSheet('swap', { id: d.id }, true); },
  swapGo(d) {
    catchUp(); const m = d.id; if (!can('swap') || !BOOKS_ON_HAND.includes(d.v) || S.next[m].featured === d.v) return;
    const was = S.next[m].featured;
    S.next[m] = { ...S.next[m], featured: d.v }; changed();
    const r = release(m);
    emit('release.changed', { actor: sign(), thing: m, payload: { field: 'featured', from: was, to: d.v, content: r.h, reason: 'the ordered book arrives after opening' } });
    /* the person who changed it approves what is theirs to approve; the rest is asked again */
    mineReq(r).forEach(p => { const auth = p.auths.find(hasAuth);
      const ev = emit('release.approved', { actor: sign(), thing: m, payload: { authority: auth, content: r.h, classes: p.cls } });
      (S.appr[m] = S.appr[m] || []).push({ auth, by: S.user, at: now(), hash: r.h, ev }); });
    changed(); A.closeSheet();
    const r2 = release(m);
    toast(`${esc(d.v)} is featured. ${r2.pending.length ? `${esc(waitsOn(r2))} approves again.` : 'Approved.'}`);
  },

  /* ----- learn ----- */
  cardOpen(d) { openSheet('card', { id: d.id }, !!ui.sheet); },
  cardDone(d) {
    catchUp(); const id = me().tm, x = DELTAS.find(y => y.id === d.id); if (!id || !x || !deltaLive(x) || !x.who(TM[id]) || trainedBy(x, id)) return;
    S.trained[`${x.id}:${id}`] = { at: now() };
    emit('training.completed', { actor: sign(), thing: x.id, payload: { minutes: x.min, where: 'own device', acknowledged: !!x.ack } });
    changed(); render(); toast(x.demo ? `Read. Make one for ${esc(STAFF.theo.name)} to sign before serving it.` : 'Read.');
  },
  demoSign(d) {
    catchUp(); const x = DELTAS.find(y => y.id === d.id), p = TM[d.p]; if (!can('demo') || !x || !p || !x.demo || !deltaLive(x) || !trainedBy(x, p.id) || demoBy(x, p.id)) return;
    const ev = emit('skill.demonstrated', { actor: sign(), thing: x.id, payload: { demonstrated_by: p.pid, technique: x.title, standard: 'the assembly guide' } });
    S.demos[`${x.id}:${p.id}`] = { at: now(), by: S.user, ev }; changed(); render(); toast(`Signed. ${esc(p.name)} makes it for guests.`);
  },
});
