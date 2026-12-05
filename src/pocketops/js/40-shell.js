/* ==========================================================================
   POCKET OPS on the platform: what this app changes in the shell.
   ========================================================================== */
Object.assign(SHELL, {
  corner: ['library', 'Library'],
  ask: 'Ask Pocket Rocket',
  askNote: 'Computed from the masters, the proof and the ledger on this device. No model is called in this prototype.',
  doorLine: () => `${esc(VENUE.name)} · the operating environment`,
  ledgerBack: ['House', 'osOpen'],
  boot() { if (S.user && STAFF[S.user]) { ui.screen = 'main'; ui.tab = pref('home'); } else S.user = null; },
});
