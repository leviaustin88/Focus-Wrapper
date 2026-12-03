/* ==========================================================================
   Render loop and event wiring
   ========================================================================== */
const app = $('#app'), sheetEl = $('#sheet');
let lastSheet = null;

function render() {
  const keep = {};
  document.querySelectorAll('[data-scroll]').forEach(el => keep[el.dataset.scroll] = [el.scrollTop, el.scrollLeft]);
  const ae = document.activeElement, focusKey = ae && ae.dataset && ae.dataset.focus, caret = focusKey ? ae.selectionStart : null;

  app.className = ui.screen === 'pay' && ui.pay && ui.pay.step !== 'amount' ? 'guest' : '';
  app.innerHTML = SCREENS[ui.screen]();
  $('#toast').style.bottom = ui.screen === 'main' && ui.tab === 'book' ? 'calc(146px + var(--sb))' : '';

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
    if (el) { el.scrollLeft = Math.max(0, (n - dayStart(n) - SERVICE.open * MIN) / MIN / SERVICE.slot * TLW - 150); ui.tlInit = false; }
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
  if (ui.screen === 'login' && /^[0-9]$/.test(e.key)) A.pin({ d: e.key });
  if (ui.screen === 'login' && e.key === 'Backspace') A.pinDel();
  if (e.key === 'Escape' && ui.sheet) A.closeSheet();
});
/* keep clocks, waits and table timers fresh without disturbing someone who is typing or in a sheet */
setInterval(() => {
  const typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if (!ui.sheet && !typing && ui.screen === 'main') render();
}, 20000);

document.body.insertAdjacentHTML('afterbegin', SVG_DEFS);
loadState();
if (S.user && STAFF[S.user]) { ui.screen = 'main'; ui.tab = STAFF[S.user].home; }
render();
