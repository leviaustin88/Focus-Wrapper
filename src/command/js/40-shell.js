/* ==========================================================================
   F&BI COMMAND on the platform: what this app changes in the shell.
   ========================================================================== */
Object.assign(SHELL, {
  corner: ['brief', 'Brief'],
  ask: 'Ask F&BI',
  askNote: 'Computed from the building’s sales, schedule and ledger on this device. No model is called in this prototype.',
  doorLine: () => `${esc(VENUE.name)} · the command center`,
  ledgerBack: ['House', 'osOpen'],
  boot() { if (S.user && STAFF[S.user]) { ui.screen = 'main'; ui.tab = pref('home'); } else S.user = null; },
});
