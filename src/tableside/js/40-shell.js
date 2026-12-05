/* ==========================================================================
   TABLESIDE on the platform: what this app changes in the shell (09-kit.js and 99-runtime.js read these).
   ========================================================================== */
Object.assign(SHELL, {
  corner: ['invite', 'Invite'],
  ask: 'Ask LILLI',
  askNote: 'Read from tonight’s book on this device. No model is called in this prototype.',
  doorLine: () => `${esc(VENUE.name)} · ${serviceLabel()}`,
  ledgerBack: ['House', 'osOpen'],
  /* a program can change the look as the hour turns; a guest paying always sees the program's look */
  lookFor(look) {
    const g = S.pro ? (ui.lookPreview ? programs().find(x => x.id === ui.lookPreview) : programNow()) : null, guest = ui.screen === 'pay' && ui.pay && ui.pay.step !== 'amount';
    return g && g.look && (guest || look === 'auto' || ui.lookPreview) ? g.look : look;
  },
  beforeGo(screen) { if (screen !== 'proch' && ui.lookPreview) ui.lookPreview = null; },        // a preview of a program's look ends when you leave it
  viewKey: () => ui.screen + (ui.screen === 'main' ? ':' + ui.tab : ui.screen === 'pay' ? ':' + ui.pay.step : ''),
  afterRender() {
    if (ui.screen === 'main' && ui.tab === 'book' && ui.bookView === 'time' && ui.tlInit) {
      const el = document.querySelector('[data-scroll=tl]'), n = now();
      if (el) { el.scrollLeft = Math.max(0, (n - dayStart(n) - serviceSpan(n)[0] * MIN) / MIN / SERVICE.slot * TLW - 144); ui.tlInit = false; }
    }
  },
  boot() { if (S.user && STAFF[S.user]) { ui.screen = 'main'; ui.tab = pref('home'); ui.floorView = pref('floor'); } else S.user = null; },
});
