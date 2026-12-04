/* G-eSAA Splicing Details (demo 6) · the compact dropdowns and the small "are you sure" box.
   (demo 6, item 21, the owner: "allow other selectables to compressed by allow a dropdown selection instead of showing all selectables") a row
   of single choices (marked .ddrow) is shown as one button with the current value; its list opens on a click or a tap (the arrows move, Enter
   or Space chooses, Esc closes, Tab leaves). The row's own buttons are the options, so each still does what it did. The list is moved to the
   page's top layer while open (no panel clips it) and back when it closes. */
(function () {
  'use strict';
  var N = 0, open = null;
  function txt(b) { return String(b.getAttribute('data-ddtx') || b.textContent || '').replace(/\s+/g, ' ').trim(); }
  function optsOf(w) { return Array.prototype.slice.call(w._list.querySelectorAll('[role="option"]')); }
  function refresh(w) {
    var on = optsOf(w).filter(function (o) { return o.getAttribute('aria-pressed') === 'true'; });
    optsOf(w).forEach(function (o) { o.setAttribute('aria-selected', String(o.getAttribute('aria-pressed') === 'true')); });
    var v = on.length ? on.map(txt).join(', ') : (w._ph || 'Choose…'), b = w._btn;
    b.querySelector('.ddv').textContent = v; b.setAttribute('aria-label', (w._name ? w._name + ': ' : '') + v + ' (choose)');
    b.classList.toggle('ddnone', !on.length); var c = on[0] && on[0].className.match(/\b(st|t)-[a-z]+\b/); b.setAttribute('data-st', c ? c[0] : '');
  }
  function make(row) {
    row.classList.add('ddon');
    var opts = Array.prototype.filter.call(row.children, function (c) { return c.tagName === 'BUTTON' && !c.hasAttribute('data-ddout'); });
    if (opts.length < 2) return;
    var w = document.createElement('span'), b = document.createElement('button'), L = document.createElement('div'), lb = row.querySelector(':scope > .lbl');
    w.className = 'ddw'; b.type = 'button'; b.className = 'ddbtn' + (opts[0].classList.contains('xs') ? ' xs' : opts[0].classList.contains('sm') ? ' sm' : '');
    b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false'); b.innerHTML = '<span class="ddv"></span><span class="ddc" aria-hidden="true">▾</span>';
    L.className = 'ddlist'; L.setAttribute('role', 'listbox'); L.id = 'ddl' + (++N); L.hidden = true; b.setAttribute('aria-controls', L.id);
    w._name = row.getAttribute('data-dd') || (lb ? lb.textContent.trim() : ''); w._ph = row.getAttribute('data-ph') || ''; if (w._name) L.setAttribute('aria-label', w._name);
    if (row.title) b.title = row.title;
    row.insertBefore(w, opts[0]);
    opts.forEach(function (o) { o.setAttribute('role', 'option'); o.tabIndex = -1; o.classList.add('ddopt'); L.appendChild(o); });
    w.appendChild(b); w.appendChild(L); w._btn = b; w._list = L; L._w = w; b._w = w;
    refresh(w);
  }
  function scan() {
    if (open && !open.w.isConnected) { if (open.L.parentNode) open.L.parentNode.removeChild(open.L); open = null; }
    document.querySelectorAll('.ddrow:not(.ddon)').forEach(make);
  }
  function place(w) {
    var L = w._list, r = w._btn.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, cw = Math.max(r.width, Math.min(280, W - 24));
    L.style.minWidth = cw + 'px'; L.style.maxWidth = Math.max(cw, Math.min(360, W - 24)) + 'px';
    var lh = L.offsetHeight, below = H - r.bottom - 12, above = r.top - 12, up = lh > below && above > below;
    L.style.maxHeight = Math.max(120, up ? above : below) + 'px';
    var x = Math.max(12, Math.min(W - L.offsetWidth - 12, r.left)); L.style.left = x + 'px';
    L.style.top = (up ? Math.max(12, r.top - 6 - Math.min(lh, above)) : r.bottom + 6) + 'px';
  }
  function show(w, focusSel) {
    if (open && open.w === w) return; close(); var L = w._list; open = { w: w, L: L }; try { w._btn.scrollIntoView({ block: 'nearest' }); } catch (e) { /* none */ }
    document.body.appendChild(L); L.hidden = false; L.classList.add('on'); w._btn.setAttribute('aria-expanded', 'true'); place(w);
    var os = optsOf(w), on = os.filter(function (o) { return o.getAttribute('aria-pressed') === 'true'; })[0] || os[0];
    if (focusSel !== false && on) try { on.focus({ preventScroll: true }); } catch (e) { /* none */ }
  }
  function close(back) {
    if (!open) return; var o = open; open = null; o.L.hidden = true; o.L.classList.remove('on'); o.w._btn.setAttribute('aria-expanded', 'false');
    if (o.w.isConnected) o.w.appendChild(o.L); else if (o.L.parentNode) o.L.parentNode.removeChild(o.L);
    if (back) try { o.w._btn.focus({ preventScroll: true }); } catch (e) { /* none */ }
  }
  /* a click: on the button opens or closes; on an option closes first (the list back in its row), then the page's own click does the choice */
  document.addEventListener('click', function (e) {
    var t = e.target, b = t.closest && t.closest('.ddbtn'), op = t.closest && t.closest('.ddlist [role="option"]');
    if (b) { e.stopPropagation(); if (open && open.w === b._w) close(); else show(b._w, e.detail === 0); return; }
    if (op) { var w = op.closest('.ddlist')._w; close(); setTimeout(function () { if (w.isConnected) refresh(w); }, 0); return; }
    if (open && !(t.closest && t.closest('.ddlist'))) close();
  }, true);
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (open) {
      var os = optsOf(open.w), i = os.indexOf(document.activeElement), k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Home' || k === 'End') { e.preventDefault(); e.stopPropagation(); var n = k === 'Home' ? 0 : k === 'End' ? os.length - 1 : Math.max(0, Math.min(os.length - 1, (i < 0 ? -1 : i) + (k === 'ArrowDown' ? 1 : -1))); if (os[n]) os[n].focus(); return; }
      if (k === 'Enter' || k === ' ') { e.preventDefault(); e.stopPropagation(); var o = os[i] || os.filter(function (q) { return q.getAttribute('aria-pressed') === 'true'; })[0]; var w = open.w; if (o) o.click(); else close(true); if (w.isConnected && document.activeElement === document.body) try { w._btn.focus({ preventScroll: true }); } catch (x) { /* none */ } return; }
      if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
      if (k === 'Tab') { close(true); return; }
      return;
    }
    if (t && t.classList && t.classList.contains('ddbtn') && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); show(t._w); }
  }, true);
  window.addEventListener('resize', function () { close(); });
  document.addEventListener('scroll', function (e) { if (!open || (e.target && e.target.closest && e.target.closest('.ddlist'))) return; var r = open.w._btn.getBoundingClientRect(); if (r.bottom < 0 || r.top > window.innerHeight) close(); else place(open.w); }, true);
  function boot() { scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  /* (demo 6) a small "are you sure" box in the page (Enter: the default button, Esc: cancel): ask(text, yesWord, onYes, { bad, no }) */
  var asked = null;
  function ask(html, yes, fn, o) {
    o = o || {}; asked = { fn: fn, back: document.activeElement };
    window.UI.overlay('<div class="dlg askdlg" role="alertdialog" aria-modal="true" aria-labelledby="askT"><h2 id="askT">' + (o.title || 'Are you sure?') + '</h2><p class="lead">' + html + '</p>' +
      '<div class="btnrow"><span style="flex:1"></span><button type="button" class="btn" data-ov="close" title="Esc">' + (o.no || 'Cancel') + '</button><button type="button" class="btn ' + (o.bad ? 'bad' : 'primary') + '" data-ok data-askyes title="Enter">' + yes + '</button></div></div>');
    setTimeout(function () { var y = document.querySelector('[data-askyes]'); if (y) try { y.focus(); } catch (x) { /* none */ } }, 0);
  }
  document.addEventListener('click', function (e) {
    var y = e.target.closest && e.target.closest('[data-askyes]'); if (!y || !asked) return; e.stopPropagation(); var a = asked; asked = null; window.UI.closeOverlay(); a.fn();
  }, true);
  window.UIdd = { scan: scan, close: close, refresh: refresh, isOpen: function () { return !!open; }, ask: ask };
})();
