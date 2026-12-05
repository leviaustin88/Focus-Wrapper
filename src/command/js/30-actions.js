/* ==========================================================================
   F&BI COMMAND: every tap. Each act that changes the building is signed by the person who made it and written
   to the ledger. The generic taps (the door, the ledger, folds, looks) are the platform's (09c-house.js).
   ========================================================================== */

function openSheet(type, o = {}, stack = false) { ui.sheet = { type, k: o.id || '', ...o, back: stack && ui.sheet ? ui.sheet : null }; hideToast(); render(); }
const changed = () => { S.rev = (S.rev || 0) + 1; save(); };
const sign = () => me().pid;
SCREENS.main = () => { catchUp(); return TABS[ui.tab](); };

Object.assign(A, {
  /* ----- the door and the frame ----- */
  signin(d) {
    if (!STAFF[d.id]) return;
    S.user = d.id; ui.tab = pref('home'); ui.alertAll = false; ui.laborOutlet = (me().outlets.find(o => proposals().some(p => p.to === o)) || me().outlets[0]); applyLook();
    emit('session.started', { actor: me().pid, place: VENUE.place, payload: { kind: 'staff', method: 'passkey', simulated: true } });
    save(); go('main');
    const n = openAlerts().filter(mineA).filter(a => a.sev !== 'opp').length;
    toast(`Good afternoon, ${esc(firstName(me().name))}. ${n ? plural(n, 'item') + ' for you.' : 'Nothing waits for you.'}`);
  },
  tab(d) { ui.tab = d.t; go('main'); },
  os() { if (ui.screen === 'os') return A.osBack(); ui.osFrom = ui.screen; go('os'); },
  osOpen() { go('os'); },
  osBack() { const f = ui.osFrom; go(f && SCREENS[f] && !['os', 'ledger', 'door'].includes(f) ? f : 'main'); },
  closeSheet() { const b = ui.sheet && ui.sheet.back; ui.sheet = b || null; render(); },
  brief() { openSheet('brief'); },
  briefCopy() {
    const done = () => toast('The brief is copied.');
    try { navigator.clipboard.writeText(brief()).then(done, () => toast('Copy was blocked by the browser.')); }
    catch (e) { toast('Copy is not available in this browser.'); }
  },
  settingsOpen() { openSheet('settings', {}, true); },
  resetDemo() { openSheet('confirmReset'); },
  resetDemoGo() { const u = S.user, look = S.settings.look, prefs = S.prefs; S = seed(); S.user = u; S.settings.look = look; S.prefs = prefs || {}; save(); ui.verify = null; ui.tab = pref('home'); go('main'); toast('A fresh afternoon. It is 1:40 PM.'); },

  /* ----- Today ----- */
  alertAll(d) { ui.alertAll = d.v === '1'; render(); },
  alertOpen(d) { openSheet('alert', { id: d.id }); },
  alertTake(d) {
    const a = alerts().find(x => x.id === d.id); if (!a || !can('alert') || !mineOutlet(a.outlet) || S.alerts[a.id]) return;
    const ev = emit('alert.assigned', { actor: sign(), place: `plc_tower.${a.outlet}`, payload: { alert: a.id, kind: a.kind, severity: a.sev, owner: STAFF[S.user].pid } });
    S.alerts[a.id] = { st: 'taken', by: S.user, at: now(), title: a.title, ev }; changed(); toast('Taken. It shows as yours on Today.'); render();
  },
  alertDone(d) {
    const x = S.alerts[d.id], a = alerts().find(y => y.id === d.id); if (!x || x.st !== 'taken' || !can('alert') || (a && !mineOutlet(a.outlet))) return;
    const ev = emit('alert.resolved', { actor: sign(), place: a ? `plc_tower.${a.outlet}` : null, payload: { alert: d.id } });
    S.alerts[d.id] = { ...x, st: 'done', by: S.user, at: now(), ev2: ev }; ui.sheet = null; changed(); toast('Closed.', 'alertReopen', 'Undo', `data-id="${esc(d.id)}"`); render();
  },
  alertReopen(d) { const x = S.alerts[d.id]; if (!x || x.st !== 'done' || !can('alert')) return; reverseEvent(x.ev2, 'reopened'); S.alerts[d.id] = { ...x, st: 'taken', ev2: null }; changed(); hideToast(); render(); },
  alertGo(d) {
    const a = alerts().find(x => x.id === d.id); if (!a || !a.act) return;
    const [act, v] = a.act;
    if (act === 'tab') { ui.sheet = null; ui.tab = v; if (v === 'labor') ui.laborOutlet = a.outlet; go('main'); }
    else openSheet(act === 'outletOpen' ? 'outlet' : act === 'itemOpen' ? 'item' : 'member', { id: v }, true);
  },
  outletOpen(d) { openSheet('outlet', { id: d.id }, ui.sheet && ui.sheet.type === 'alert'); },
  outletGo(d) { ui.outletView = d.id; ui.tab = 'outlets'; go('main'); },
  laborGo(d) { ui.laborOutlet = d.id; ui.tab = 'labor'; go('main'); },

  /* ----- Outlets ----- */
  outletView(d) { ui.outletView = d.v; resetScroll.add('main'); render(); },

  /* ----- Labor ----- */
  laborOutlet(d) { ui.laborOutlet = d.v; render(); },
  moveApply(d) {
    const p = proposals().find(x => x.mid === d.id); if (!p || !can('labor') || !mineOutlet(p.from) || !mineOutlet(p.to)) return;
    const m = TM[p.mid];
    const ev = emit('shift.reassigned', { actor: sign(), place: `plc_tower.${p.to}`, thing: m.pid, payload: { from: `plc_tower.${p.from}`, to: `plc_tower.${p.to}`, start: isoAt(atH(p.start)), end: isoAt(atH(p.end)) } });
    S.moves.push({ ...p, by: S.user, at: now(), ev }); changed();
    toast(`${esc(m.name)} moves to the ${lcN(p.to)} at ${hm(p.start)}.`, 'moveUndo', 'Undo', `data-id="${p.mid}"`); render();
  },
  moveUndo(d) {
    const x = liveMoves().find(y => y.mid === d.id); if (!x || !can('labor')) return;
    reverseEvent(x.ev, 'move undone'); x.undone = true; changed(); hideToast(); render();
  },
  memberOpen(d) { openSheet('member', { id: d.id }, !!ui.sheet); },
  breakRecord(d) {
    const m = TM[d.id], b = breakState(m); if (!m || !b || b.st !== 'overdue' || !can('labor') || !mineOutlet(m.outlet)) return;
    emit('break.recorded', { actor: sign(), place: `plc_tower.${m.outlet}`, thing: m.pid, payload: { source: 'manager', late_by_minutes: Math.round((clockH() - b.due) * 60) } });
    S.breaks[m.id] = now(); changed(); toast(`${esc(m.name)} is on break now. Written down as late.`); A.closeSheet();
  },
  breakMissed(d) {
    const m = TM[d.id], b = breakState(m); if (!m || !b || b.st !== 'missed' || !can('labor') || !mineOutlet(m.outlet)) return;
    const ev = emit('break.missed', { actor: sign(), place: `plc_tower.${m.outlet}`, thing: m.pid, payload: { due: isoAt(atH(b.due)), shift_end: isoAt(atH(m.end)) } });
    S.missed[m.id] = { at: now(), by: S.user, ev }; changed(); toast('Written down as missed, for payroll to settle by the house’s policy.'); A.closeSheet();
  },
  shiftOffer(d) {
    const os = OPEN_SHIFTS.find(x => x.id === d.id), t = os && shiftTakers(os); if (!os || !t.length || S.offers[os.id] || !can('labor') || !mineOutlet(os.outlet)) return;
    const m = t[0];
    const ev = emit('shift.offered', { actor: sign(), place: `plc_tower.${os.outlet}`, thing: m.pid, payload: { shift: os.id, role: os.role, start: isoAt(atH(os.start + 24 * os.day)), end: isoAt(atH(os.end + 24 * os.day)) } });
    S.offers[os.id] = { mid: m.id, by: S.user, at: now(), ev }; changed(); toast(`Offered to ${esc(m.name)}, open until accepted.`); render();
  },

  /* ----- Menu ----- */
  menuOutlet(d) { ui.menuOutlet = d.v; resetScroll.add('main'); render(); },
  itemOpen(d) { openSheet('item', { id: d.id }, !!ui.sheet); },
  itemFlag(d) {
    const x = menu()[d.id]; if (!x || S.flags[d.id] || !can('menu') || !mineOutlet(x.it.outlet)) return;
    const ev = emit('item.flagged', { actor: sign(), place: `plc_tower.${x.it.outlet}`, thing: d.id, payload: { label: x.label, units_4w: x.u4, change: x.ch, margin: Math.round(x.cm * 100) / 100 } });
    S.flags[d.id] = { by: S.user, at: now(), label: x.label, ev }; changed(); toast(`Sent to the culinary team as ${LABELS[x.label][0].toLowerCase()}.`); render();
  },
});
