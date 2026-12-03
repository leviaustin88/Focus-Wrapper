/* ==========================================================================
   Sign in
   ========================================================================== */
SCREENS.login = () => {
  const k = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
  return `<div class="login">
    <div class="brand">
      <div class="by">Hosted by</div>
      ${wordmark()}
      <div class="tag">Genuine hospitality, and service excellence.</div>
      <div class="place">${VENUE.name} · Canopy Walk · The Conservatory</div>
    </div>
    <div class="dots ${ui.pinErr ? 'shake' : ''}" aria-label="${ui.pin.length} of 4 digits">${[0, 1, 2, 3].map(i => `<i class="${i < ui.pin.length ? 'on' : ''}"></i>`).join('')}</div>
    <p class="err">${ui.pinErr ? 'That code isn’t recognised.' : ''}</p>
    <div class="keypad">${k.map(d => d === '' ? '<span></span>' : d === 'del' ? `<button class="ghost" data-a="pinDel" aria-label="Delete">${I.back}</button>` : `<button data-a="pin" data-d="${d}">${d}</button>`).join('')}</div>
    <p class="hint">Demo codes · 1234 host · 5678 server · 1111 manager</p>
  </div>`;
};
