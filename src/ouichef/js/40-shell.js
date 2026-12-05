/* ==========================================================================
   OUI CHEF on the platform: what this app changes in the shell.
   ========================================================================== */
Object.assign(SHELL, {
  corner: ['scan', 'Scan'],
  ask: 'Ask OUI CHEF',
  askNote: 'Computed from this kitchen’s plan, stock and ledger on this device. No model is called in this prototype.',
  doorLine: () => `${esc(VENUE.name)} · back of house`,
  ledgerBack: ['House', 'osOpen'],
  boot() { if (S.user && STAFF[S.user]) { ui.screen = 'main'; ui.tab = pref('home'); } else S.user = null; },
});
