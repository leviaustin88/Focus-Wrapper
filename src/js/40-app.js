/* ==========================================================================
   Render loop and event wiring
   ========================================================================== */
const app = $('#app'), sheetEl = $('#sheet');
let lastSheet = null, lastView = null;

/* Daylight by default. Black Pearl in low light: by the device setting, or by choice in the house. */
function applyLook() {
  let look = (S && S.settings && S.settings.look) || 'auto';
  const g = S && S.pro ? (ui.lookPreview ? programs().find(x => x.id === ui.lookPreview) : programNow()) : null, guest = ui.screen === 'pay' && ui.pay && ui.pay.step !== 'amount';
  if (g && g.look && (guest || look === 'auto' || ui.lookPreview)) look = g.look;
  if (look === 'auto') delete document.documentElement.dataset.look; else document.documentElement.dataset.look = look;
  document.documentElement.dataset.density = S && S.user ? pref('density') : 'comfortable';
}

function render() {
  const keep = {};
  document.querySelectorAll('[data-scroll]').forEach(el => keep[el.dataset.scroll] = [el.scrollTop, el.scrollLeft]);
  const ae = document.activeElement, focusKey = ae && ae.dataset && ae.dataset.focus, caret = focusKey ? ae.selectionStart : null;

  if (!S.user && ui.screen !== 'door') ui.screen = 'door';
  applyLook();                                                          // a program can change the look as the hour turns
  app.innerHTML = SCREENS[ui.screen]();
  const view = ui.screen + (ui.screen === 'main' ? ':' + ui.tab : ui.screen === 'pay' ? ':' + ui.pay.step : '');
  if (view !== lastView) { const pg = app.querySelector('.page'); pg && pg.classList.add('enter'); lastView = view; }
  $('#toast').classList.toggle('up', !!app.querySelector('.sumline'));

  if (ui.sheet && ui.toast) hideToast();
  if (!ui.sheet) { if (lastSheet) { sheetEl.innerHTML = ''; lastSheet = null; } }
  else {
    const key = ui.sheet.type + ':' + (ui.sheet.k || '');
    if (lastSheet !== key) { sheetEl.innerHTML = `<div class="scrim" data-a="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true"></div>`; lastSheet = key; }
    sheetEl.querySelector('.sheet').innerHTML = SHEETS[ui.sheet.type]();
  }
  sheetEl.classList.toggle('open', !!ui.sheet);

  document.querySelectorAll('[data-scroll]').forEach(el => {
    const k = el.dataset.scroll;
    if (!resetScroll.has(k) && keep[k]) { el.scrollTop = keep[k][0]; el.scrollLeft = keep[k][1]; }
  });
  resetScroll.clear();
  if (ui.screen === 'main' && ui.tab === 'book' && ui.bookView === 'time' && ui.tlInit) {
    const el = document.querySelector('[data-scroll=tl]'), n = now();
    if (el) { el.scrollLeft = Math.max(0, (n - dayStart(n) - serviceSpan(n)[0] * MIN) / MIN / SERVICE.slot * TLW - 144); ui.tlInit = false; }
  }
  if (focusKey) { const el = document.querySelector(`[data-focus="${focusKey}"]`); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(caret, caret); } catch (e) {} } }
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = A[el.dataset.a];
  if (fn) { e.preventDefault(); fn(el.dataset, el, e); }
});
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.in; if (k && IN[k]) IN[k](e.target.value, e.target); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && ui.sheet) A.closeSheet();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('g[data-a]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
});
/* keep clocks, waits and table timers fresh without disturbing someone who is typing or in a sheet */
setInterval(() => {
  const typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if (!ui.sheet && !typing && ui.screen === 'main') render();
}, 20000);

/* nothing outside a list ever scrolls: put the frame back if a focus or scrollIntoView nudges it */
['#shell', '#app'].forEach(sel => $(sel).addEventListener('scroll', e => { e.target.scrollTop = 0; e.target.scrollLeft = 0; }));

loadState();
applyLook();
if (S.user && STAFF[S.user]) { ui.screen = 'main'; ui.tab = pref('home'); ui.floorView = pref('floor'); applyLook(); } else S.user = null;
render();
