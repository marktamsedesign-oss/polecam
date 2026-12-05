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

  /* ---------- (Beta 7.35, item 67) the drawing's own menu: a right-click (a computer) or a long press (a phone) on the drawing or on an
     element. Add here ▸ (the Add palette's items, placed at that point), Open (its splicing), Edit details, Existing / New, Delete, Show on the
     map (the app's map, its record ringed); what cannot be done there is greyed with the reason. The arrows move, Enter chooses, → opens Add
     here, ← or Esc closes; the ContextMenu key (or Shift+F10) opens it on what is selected. ---------- */
  var CM = null, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ADDS = [['site', 'ODF', 'Its site and FDU, here'], ['dnap', 'Dummy NAP', 'On the cable here'], ['clo', 'Closure', 'On the cable here'], ['byp', 'Bypass', 'A bypass site (two FDUs), here'], ['cab', 'Cable', 'From here: tap the next points'], ['text', 'Text box', 'Your words, here']];
  /** what the menu offers on a part (or on the paper: key null): [{ a, label, sub, why (greyed: the reason), v }] */
  function cmItems(key, mm) {
    var C = window.UIcore, ST = C.ST, EN = window.UIenc, i = key ? C.partInfo(key) : null, ro = ST.viewOnly ? 'View only: nothing is changed here' : '', L = [];
    var sld = ST.view === 'sld', onCab = key && /^cab:/.test(key) && sld, enc = i && i.enc && /^(sym|lbl|tag)$/.test(i.kind) ? i.enc : null, t = enc ? C.ptType(enc) : '';
    var subs = ADDS.map(function (x) { var why = ro || (!sld ? 'On the single line only' : '');
      if (!why && (x[0] === 'dnap' || x[0] === 'clo') && !onCab) why = 'Right-click (or long-press) a cable to put it on';
      if (!why && x[0] === 'cab' && enc && !(t === 'site' || t === 'closure' || t === 'dnap')) why = 'A cable starts at an ODF, a closure or a dummy NAP';
      return { a: 'add', v: x[0], label: x[1], sub: x[0] === 'cab' && enc ? 'From ' + C.encWord(enc) + ': tap the next points' : x[2], why: why }; });
    L.push({ a: 'addm', label: 'Add here', subs: subs, why: ro || (!sld ? 'On the single line only' : '') });
    if (!key) return L;
    var r = C.routeOf(key); L.push({ a: 'open', label: 'Open', sub: r === 'title' ? 'The title block' : r && r.indexOf('cab:') === 0 ? 'The cable' : 'Its splicing', why: r && r !== 'home' ? '' : 'Nothing to open here' });
    var det = enc || (i.cab && /^(cab|clbl|len)$/.test(i.kind)) || i.kind === 'title' || (i.can && i.can.text); L.push({ a: 'det', label: 'Edit details', sub: enc ? 'ID, pole, size, New or Existing, its words' : i.cab ? 'ID, size, New or Existing' : 'Its words', why: ro || (det ? '' : 'Nothing to edit here') });
    var cf = i.cab && /^(cab|clbl|len)$/.test(i.kind) ? (C.cabOf(i.cab) || {}).fid : '';
    if (enc && (t === 'closure' || t === 'dnap' || t === 'site') && !(window.UIbyp && window.UIbyp.isByp(enc))) { var ex = C.ptSt(enc) === 'existing'; L.push({ a: 'st', v: ex ? 'New' : 'Existing', label: ex ? 'Make new' : 'Make existing', sub: ex ? 'It is existing (blue)' : 'It is new (red)', why: ro }); }
    else if (cf) { var cs = EN.cabSt(cf); L.push({ a: 'cst', v: cs === 'new' ? 'ex' : 'new', label: cs === 'new' ? 'Make existing' : 'Make new', sub: cs === 'new' ? 'It is new (red)' : 'It is existing (blue)', why: ro }); }
    var dl = EN.delOf([key]), dn = dl.pts.length + dl.cabs.length + dl.notes.length, svy = dl.pts.filter(function (id) { return !EN.placed(id); }).length + dl.cabs.filter(function (f) { return !EN.placed(f, true); }).length;
    L.push({ a: 'del', label: dn && svy === dn ? 'Remove' : 'Delete', sub: dn && svy === dn ? 'From the splicing details (its record stays)' : '', why: ro || (dn ? '' : 'Not one to delete: hide it in Edit instead'), bad: true });
    var rec = enc || ''; if (!rec && cf) { var pc = C.piecesOf(cf)[0]; rec = pc && (pc.path || []).filter(function (id) { return C.appRec(id); })[0] || ''; }
    L.push({ a: 'map', v: rec, label: 'Show on the map', sub: cf ? 'Its first pole on the app\'s map' : 'On the app\'s map, ringed', why: !C.canHost('showOnMap') ? 'The app is not here (the page opened on its own)' : !rec || !C.appRec(rec) ? (enc || cf ? 'Placed here: it has no survey record on the map' : 'Not a point on the map') : '' });
    return L;
  }
  function cmHtml(L, title, sub) {
    var it = function (x, j) { return '<button type="button" role="menuitem" class="cmi' + (x.bad ? ' bad' : '') + (x.subs ? ' hassub' : '') + '" data-cm="' + x.a + '" data-j="' + j + '"' + (x.v != null ? ' data-v="' + esc(x.v) + '"' : '') + (x.why ? ' aria-disabled="true" title="' + esc(x.why) + '"' : '') + (x.subs ? ' aria-haspopup="menu" aria-expanded="false"' : '') + '><span class="cmt">' + esc(x.label) + (x.subs ? '<i aria-hidden="true">▸</i>' : '') + '</span>' + (x.why ? '<small>' + esc(x.why) + '</small>' : x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</button>'; };
    return '<div class="cmh">' + esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>' + L.map(it).join('');
  }
  function cmOpen(cx, cy, key, mm) {
    var C = window.UIcore; if (!C || !C.ST.ctx) return; cmClose(); var ST = C.ST;
    if (key && !(ST.sel.length === 1 && ST.sel[0] === key) && ST.sel.indexOf(key) < 0) { ST.sel = [key]; if (window.UI.renderTb) window.UI.renderTb(); if (window.UIstage) window.UIstage.drawSel(); window.UI.renderInfo(); }
    var L = cmItems(key, mm), i = key ? C.partInfo(key) : null, m = document.createElement('div');
    m.id = 'ctxm'; m.className = 'ctxm'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', key ? i.name + ': menu' : 'The drawing: menu');
    m.innerHTML = cmHtml(L, key ? i.name : 'Here on the drawing', key ? i.sub : ST.view === 'sld' ? 'The single line' : 'The detailed drawing'); document.body.appendChild(m);
    CM = { el: m, L: L, key: key, mm: mm, sub: null, back: document.activeElement, t: Date.now() };
    var W = window.innerWidth, H = window.innerHeight, w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(W - w - 8, cx)) + 'px'; m.style.top = Math.max(8, Math.min(H - h - 8, cy)) + 'px';
    cmFocus(0);
  }
  function cmClose(back) { if (!CM) return; var o = CM; CM = null; if (o.sub) o.sub.remove(); o.el.remove(); if (back && o.back && o.back.focus) try { o.back.focus({ preventScroll: true }); } catch (e) { /* gone */ } }
  function cmBtns(el) { return [].slice.call(el.querySelectorAll('.cmi')); }
  function cmFocus(j, el) { var B = cmBtns(el || CM.el).filter(function (b) { return b.getAttribute('aria-disabled') !== 'true'; }); if (!B.length) B = cmBtns(el || CM.el); var b = B[Math.max(0, Math.min(B.length - 1, j))]; if (b) try { b.focus({ preventScroll: true }); } catch (e) { /* none */ } }
  function cmSub(open) {
    if (!CM) return; var hb = CM.el.querySelector('.cmi.hassub'); if (!hb) return;
    if (!open) { if (CM.sub) { CM.sub.remove(); CM.sub = null; hb.setAttribute('aria-expanded', 'false'); try { hb.focus(); } catch (e) { /* none */ } } return; }
    if (CM.sub || hb.getAttribute('aria-disabled') === 'true') return; var x = CM.L.filter(function (q) { return q.subs; })[0], s = document.createElement('div');
    s.className = 'ctxm sub'; s.setAttribute('role', 'menu'); s.setAttribute('aria-label', 'Add here'); s.innerHTML = x.subs.map(function (q, j) { return '<button type="button" role="menuitem" class="cmi" data-cm="add" data-v="' + q.v + '" data-j="' + j + '"' + (q.why ? ' aria-disabled="true" title="' + esc(q.why) + '"' : '') + '><span class="cmt">' + esc(q.label) + '</span><small>' + esc(q.why || q.sub) + '</small></button>'; }).join('');
    document.body.appendChild(s); CM.sub = s; hb.setAttribute('aria-expanded', 'true');
    var r = hb.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, w = s.offsetWidth, h = s.offsetHeight, nar = W < 600;
    var left = nar ? Math.max(8, Math.min(W - w - 8, r.left + 16)) : (r.right + w + 8 <= W ? r.right + 2 : Math.max(8, r.left - w - 2)), top = nar ? r.bottom + 2 : r.top - 6;
    s.style.left = left + 'px'; s.style.top = Math.max(8, Math.min(H - h - 8, top)) + 'px'; cmFocus(0, s);
  }
  function cmDo(a, v) {
    var C = window.UIcore, ST = C.ST, EN = window.UIenc, o = CM, key = o.key, mm = o.mm, i = key ? C.partInfo(key) : null; cmClose();
    if (a === 'open') { var r = C.routeOf(key); if (r === 'title') window.UItb.openTitle(); else if (r) window.UI.openPanel(r, { from: 'tap', open: true }); return; }
    if (a === 'det') { var enc = i.enc && /^(sym|lbl|tag)$/.test(i.kind) ? i.enc : null;
      if (enc) { if (window.UIbyp && window.UIbyp.isByp(enc) && window.UIbyp.detForm) window.UIbyp.detForm(enc); else window.UIedit.detForm(enc); return; }
      if (i.cab && /^(cab|clbl|len)$/.test(i.kind)) { var c = C.cabOf(i.cab); if (c) window.UIedit.act('cab', c.fid); return; }
      if (i.kind === 'title') { window.UItb.openTitle(); return; } window.UItb.openText(key); return; }
    if (a === 'st') { EN.setSt(i.enc, v); return; }
    if (a === 'cst') { EN.setCabSt((C.cabOf(i.cab) || {}).fid, v); return; }
    if (a === 'del') { EN.delItems([key]); return; }
    if (a === 'map') { window.UI.showOnMap(v); return; }
    if (a === 'add') {
      if (v === 'text') { EN.cvForm('text', { at: mm }); return; }
      if (v === 'cab') { var e0 = i && i.enc && /^(sym|lbl|tag)$/.test(i.kind) ? i.enc : null; EN.placeStart('cab', e0 ? { from: e0 } : {}); return; }
      EN.placeStart(v); EN.placeTap(v === 'clo' || v === 'dnap' ? key : null, mm);
    }
  }
  document.addEventListener('click', function (e) {
    if (!CM) return; var b = e.target.closest && e.target.closest('.ctxm .cmi');
    if (!b) { if (!(e.target.closest && e.target.closest('.ctxm'))) cmClose(); return; }
    e.stopPropagation(); e.preventDefault(); if (b.getAttribute('aria-disabled') === 'true') { window.UI.toast(b.getAttribute('title'), 'bad'); return; }
    var a = b.getAttribute('data-cm'); if (a === 'addm') { cmSub(!CM.sub); return; } cmDo(a, b.getAttribute('data-v'));
  }, true);
  document.addEventListener('pointerdown', function (e) { if (CM && !(e.target.closest && e.target.closest('.ctxm')) && Date.now() - CM.t > 300) cmClose(); }, true);
  document.addEventListener('keydown', function (e) {
    var C = window.UIcore;
    if (!CM) { if ((e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) && C && C.ST.sel.length && !(e.target.closest && e.target.closest('input,textarea,select,.ov'))) { var b = window.UIstage.boxOf(C.ST.sel[0]); if (!b) return; e.preventDefault();
      var sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = (b[0] + b[2]) / 2; t.y = 297 - (b[1] + b[3]) / 2; var q = t.matrixTransform(m); cmOpen(q.x, q.y, C.ST.sel[0], [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]); } return; }
    var inSub = CM.sub && CM.sub.contains(document.activeElement), host = inSub ? CM.sub : CM.el, B = cmBtns(host).filter(function (x) { return x.getAttribute('aria-disabled') !== 'true'; }), j = B.indexOf(document.activeElement), k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Home' || k === 'End') { e.preventDefault(); e.stopPropagation(); var n = k === 'Home' ? 0 : k === 'End' ? B.length - 1 : (j + (k === 'ArrowDown' ? 1 : -1) + B.length) % B.length; if (B[n]) B[n].focus(); return; }
    if (k === 'ArrowRight' && !inSub && document.activeElement && document.activeElement.classList.contains('hassub')) { e.preventDefault(); e.stopPropagation(); cmSub(true); return; }
    if (k === 'ArrowLeft' && inSub) { e.preventDefault(); e.stopPropagation(); cmSub(false); return; }
    if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); if (inSub) cmSub(false); else cmClose(true); return; }
    if (k === 'Tab') { e.preventDefault(); cmClose(true); }
  }, true);
  window.addEventListener('resize', function () { cmClose(); });
  window.UIctx = { open: cmOpen, close: cmClose, isOpen: function () { return !!CM; }, items: cmItems };
})();
