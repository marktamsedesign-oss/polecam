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

  /* (demo 6) a small "are you sure" box in the page (Enter: the default button, Esc: cancel): ask(text, yesWord, onYes, { bad, no, alt }).
     (stage 38, item 146) o.alt { label, fn, title }: a second way, its own button between Cancel and the default one */
  var asked = null;
  function ask(html, yes, fn, o) {
    o = o || {}; var alt = o.alt && o.alt.label && typeof o.alt.fn === 'function' ? o.alt : null; asked = { fn: fn, alt: alt ? alt.fn : null, back: document.activeElement };
    var esc1 = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    window.UI.overlay('<div class="dlg askdlg" role="alertdialog" aria-modal="true" aria-labelledby="askT"><h2 id="askT">' + (o.title || 'Are you sure?') + '</h2><p class="lead">' + html + '</p>' +
      '<div class="btnrow askrow"><span style="flex:1"></span><button type="button" class="btn" data-ov="close" title="Esc">' + (o.no || 'Cancel') + '</button>' + (alt ? '<button type="button" class="btn" data-askalt' + (alt.title ? ' title="' + esc1(alt.title) + '"' : '') + '>' + alt.label + '</button>' : '') + '<button type="button" class="btn ' + (o.bad ? 'bad' : 'primary') + '" data-ok data-askyes title="Enter">' + yes + '</button></div></div>');
    var t0 = document.getElementById('toast'); if (t0) t0.hidden = true; /* (stage 38: the question in full sight, its buttons not under a word said before it) */
    setTimeout(function () { var y = document.querySelector('[data-askyes]'); if (y) try { y.focus(); } catch (x) { /* none */ } }, 0);
  }
  document.addEventListener('click', function (e) {
    var y = e.target.closest && e.target.closest('[data-askyes], [data-askalt]'); if (!y || !asked) return; e.stopPropagation(); var a = asked; asked = null; window.UI.closeOverlay(); if (y.hasAttribute('data-askalt')) { if (a.alt) a.alt(); } else a.fn();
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
    var PHm = window.UIph, pk = PHm ? PHm.keyOfPart(key) : '', pn = pk ? PHm.list(pk).length : 0; /* (stage 28, item 68) its photos */
    L.push({ a: 'ph', v: pk, label: 'Photos', sub: pn ? pn + ' photo' + (pn > 1 ? 's' : '') + ': see them, add more' : 'Add from the camera or the files', why: !pk ? 'Photos go on a closure, an ODF, a dummy NAP, a bypass or a cable' : pn ? '' : ro || PHm.why() });
    if (enc && (t === 'closure' || t === 'dnap' || t === 'site') && !(window.UIbyp && window.UIbyp.isByp(enc))) { var ex = C.ptSt(enc) === 'existing'; L.push({ a: 'st', v: ex ? 'New' : 'Existing', label: ex ? 'Make new' : 'Make existing', sub: ex ? 'It is existing (blue)' : 'It is new (red)', why: ro }); }
    else if (cf) { var cs = EN.cabSt(cf); L.push({ a: 'cst', v: cs === 'new' ? 'ex' : 'new', label: cs === 'new' ? 'Make existing' : 'Make new', sub: cs === 'new' ? 'It is new (red)' : 'It is existing (blue)', why: ro }); }
    /* (stage 32, item 96) on one of several selected: Copy and Delete take them all */
    var grp = ST.sel.length > 1 && ST.sel.indexOf(key) >= 0 ? ST.sel.slice() : [key], gn = grp.length > 1 ? ' (the ' + grp.length + ' selected)' : '';
    var ncp = window.UIedit && window.UIedit.copyIds ? window.UIedit.copyIds(grp).length : 0; /* (item 95) */
    L.push({ a: 'copy', label: 'Copy' + gn, sub: C.phone() || (window.UIstage && window.UIstage.ptype() !== 'mouse') ? 'Put beside it, selected: drag to place' : 'Click where the copies go', why: ro || (!sld ? 'On the single line (the copies show here too)' : ncp ? '' : 'Not one to copy: an ODF, a closure, a dummy NAP, a bypass or a text box is') });
    /* (stage 34, item 111, the owner: "selecting elements and labels allow user to hide, delete or do some command on the that selection") Hide here
       too, as on the edit bar and the HIDE command: what is selected (several: all those that can be hidden) */
    var hk = grp.filter(function (k) { return ((C.partInfo(k) || {}).can || {}).hide; });
    L.push({ a: 'hide', label: 'Hide' + gn, sub: 'Off the sheets, the PDF and the DXF (SHOW, or Changed by hand, brings it back)', why: ro || (hk.length ? '' : 'Not one to hide') });
    var dl = EN.delOf(grp), dn = dl.pts.length + dl.cabs.length + dl.notes.length, svy = dl.pts.filter(function (id) { return !EN.placed(id); }).length + dl.cabs.filter(function (f) { return !EN.placed(f, true); }).length;
    L.push({ a: 'del', label: (dn && svy === dn ? 'Remove' : 'Delete') + gn, sub: dn && svy === dn ? 'From the splicing details (its record stays)' : '', why: ro || (dn ? '' : dl.plan && dl.plan.length ? 'On the plan: delete it there' : 'Not one to delete: hide it in Edit instead'), bad: true });
    /* (stage 40, item 156) its record on the plan (C.showRec: a NAP box's pin or pole, a closure's or dummy NAP's pin, an ODF, a site); a cable: its
       first pole. Placed on this page only: said in plain words (soft), not as an error */
    var rec = enc ? C.showRec(enc) : ''; if (!rec && cf) { var pc = C.piecesOf(cf)[0]; rec = pc && (pc.path || []).filter(function (id) { return C.appRec(id); })[0] || ''; }
    var only = 'Only on the splicing details: it was added here, not on the plan';
    L.push({ a: 'map', v: rec, label: 'Show on the map', sub: cf ? 'Its first pole on the app\'s map' : 'On the app\'s map, ringed', soft: !!rec || !!enc || !!cf, why: !C.canHost('showOnMap') ? 'The app is not here (the page opened on its own)' : !rec ? (enc || cf ? only : 'Not a point on the map') : '' });
    L.push({ a: 'drw', v: rec, label: 'Show on the Drawing', sub: cf ? 'Its first pole, centred on the app\'s Drawing' : 'Centred and picked on the app\'s Drawing', soft: !!rec || !!enc || !!cf, why: !C.canHost('showOnDrawing') ? 'The app is not here (the page opened on its own)' : !rec ? (enc || cf ? only : 'Not a point on the Drawing') : '' });
    return L;
  }
  function cmHtml(L, title, sub) {
    var it = function (x, j) { return '<button type="button" role="menuitem" class="cmi' + (x.bad ? ' bad' : '') + (x.subs ? ' hassub' : '') + '" data-cm="' + x.a + '" data-j="' + j + '"' + (x.v != null ? ' data-v="' + esc(x.v) + '"' : '') + (x.why ? ' aria-disabled="true" title="' + esc(x.why) + '"' + (x.soft ? ' data-soft="1"' : '') : '') + (x.subs ? ' aria-haspopup="menu" aria-expanded="false"' : '') + '><span class="cmt">' + esc(x.label) + (x.subs ? '<i aria-hidden="true">▸</i>' : '') + '</span>' + (x.why ? '<small>' + esc(x.why) + '</small>' : x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</button>'; };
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
    if (a === 'del' || a === 'copy') { var grp = ST.sel.length > 1 && ST.sel.indexOf(key) >= 0 ? ST.sel.slice() : [key]; if (a === 'del') EN.delItems(grp); else window.UIedit.copyStart(grp); return; } /* (stage 32, items 95, 96) */
    if (a === 'hide') { var hg = (ST.sel.length > 1 && ST.sel.indexOf(key) >= 0 ? ST.sel.slice() : [key]).filter(function (k) { return ((C.partInfo(k) || {}).can || {}).hide; }); if (!hg.length) return;
      if (ST.mode !== 'edit') window.UI.setMode('edit'); ST.sel = hg; window.UItb.tbAct('hide'); return; } /* (stage 34, item 111) */
    if (a === 'map') { window.UI.showOnMap(v); return; }
    if (a === 'drw') { window.UI.showOnDrawing(v); return; } /* (stage 29, item 71) */
    if (a === 'ph') { if (window.UIph && v) window.UIph.show(v); return; }
    if (a === 'add') {
      if (v === 'text') { EN.cvForm('text', { at: mm }); return; }
      if (v === 'cab') { var e0 = i && i.enc && /^(sym|lbl|tag)$/.test(i.kind) ? i.enc : null; EN.placeStart('cab', e0 ? { from: e0 } : {}); return; }
      EN.placeStart(v); EN.placeTap(v === 'clo' || v === 'dnap' ? key : null, mm);
    }
  }
  document.addEventListener('click', function (e) {
    if (!CM) return; var b = e.target.closest && e.target.closest('.ctxm .cmi');
    if (!b) { if (!(e.target.closest && e.target.closest('.ctxm')) && Date.now() - CM.t > 300) cmClose(); return; } /* ((beta 7.70) not by the click of the finger that opened it, beside its corner) */
    e.stopPropagation(); e.preventDefault(); if (e.detail > 0 && !CM.down) return; /* (stage 32: the finger that opened it lifted over an item: not a choice) */ if (b.getAttribute('aria-disabled') === 'true') { window.UI.toast(b.getAttribute('title'), b.getAttribute('data-soft') ? '' : 'bad', { always: true }); return; } /* ((stage 40, item 156) said each time; plain words for what is only on this page) */
    var a = b.getAttribute('data-cm'); if (a === 'addm') { cmSub(!CM.sub); return; } cmDo(a, b.getAttribute('data-v'));
  }, true);
  document.addEventListener('pointerdown', function (e) { if (CM && e.target.closest && e.target.closest('.ctxm')) CM.down = true; if (CM && !(e.target.closest && e.target.closest('.ctxm')) && Date.now() - CM.t > 300) cmClose(); }, true);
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

/* (stage 28, item 68, the owner) Photos on an element: a closure, an ODF, a dummy NAP, a bypass site, a cable. Taken with the camera or
   picked from the files, they are kept by the app in its photo store (as the Drawing's photo notes are: HOST.addPhoto); the work keeps only
   references (A.photos: { 'pt:<id>' | 'cab:<fid>': [{ id, at, w, h }] }), so a project's backup and its shares carry them. The element's page
   shows them (a row under its name), a tap opens one big (Previous / Next, Delete); the drawing's menu has Photos too. Undo takes a photo off
   or brings it back; view only shows them and changes nothing. They are not printed on the sheets. */
(function () {
  'use strict';
  var SRC = {}, BIG = { id: '', src: '' }, cur = null, want = '';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var C = function () { return window.UIcore; }, toast = function (m, k) { window.UI.toast(m, k); };
  var ICAM = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3.2l1.8-2.6h6l1.8 2.6H20v11H4z"/><circle cx="12" cy="13" r="3.6"/></svg>';
  var IPIC = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M5 18l5-5 4 4 2-2 3 3"/></svg>';
  /* the photos' key of a page (enc:/fdu: an element, cab: a cable) and of a part of the drawing */
  function keyOfAt(at) { at = String(at || ''); return /^(enc|fdu):/.test(at) ? 'pt:' + at.slice(4) : at.indexOf('cab:') === 0 ? 'cab:' + at.slice(4) : ''; }
  function keyOfPart(key) {
    var c = C(), i = key ? c.partInfo(key) : null; if (!i) return '';
    if (i.enc && /^(sym|lbl|tag)$/.test(i.kind)) return 'pt:' + i.enc;
    if (i.cab && /^(cab|clbl|len)$/.test(i.kind)) { var cb = c.cabOf(i.cab); return cb ? 'cab:' + cb.fid : ''; }
    return '';
  }
  function list(k) { var P = ((C().ST.A || {}).photos) || {}; return Array.isArray(P[k]) ? P[k].filter(function (x) { return x && typeof x.id === 'string'; }) : []; }
  function nameOf(k) { var c = C(), id = k.slice(k.indexOf(':') + 1); return k.indexOf('ot:') === 0 ? 'the OTDR test of ' + c.ptName(id.slice(0, id.lastIndexOf('|'))) + ' P' + id.slice(id.lastIndexOf('|') + 1) : k.indexOf('rd:') === 0 ? 'the meter at ' + c.ptName(id.slice(0, id.lastIndexOf('|'))) + ' P' + id.slice(id.lastIndexOf('|') + 1) : k.indexOf('pt:') === 0 ? c.encWord(id) : 'Cable ' + window.UIenc.cabName(id); }
  /* why photos cannot be added here ('' : they can) */
  function why() { var c = C(); return c.ST.viewOnly ? 'View only: ' + c.viewWhy() + '. Nothing is changed here.' : !c.canHost('addPhoto') ? 'The app keeps the photos: open this page from the Drawing' : ''; }
  function when(t) { var d = new Date(t || ''); return isNaN(d) ? '' : d.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function thumb(x, k, j, n) {
    return '<button type="button" class="pht" data-pho="view" data-v="' + esc(k) + '|' + j + '" aria-label="Photo ' + (j + 1) + ' of ' + n + (x.at ? ', ' + esc(when(x.at)) : '') + ' (open it)" title="Open it">' +
      '<img alt="" data-phid="' + esc(x.id) + '"' + (SRC[x.id] ? ' src="' + SRC[x.id] + '"' : '') + '></button>';
  }
  /** The element's photos on its page (a row under its name). */
  function row(at) {
    var k = keyOfAt(at); if (!k) return ''; var L = list(k), w = why(), ro = !!C().ST.viewOnly;
    var dis = function (t) { return t ? ' aria-disabled="true" title="' + esc(t) + '"' : ''; };
    return '<div class="phrow" data-phk="' + esc(k) + '"><span class="lbl">Photos</span>' + (L.length ? '<span class="phs">' + L.map(function (x, j) { return thumb(x, k, j, L.length); }).join('') + '</span>' : '<small class="mut">' + (ro ? 'None' : 'None yet: from the camera or the files') + '</small>') +
      (ro ? '' : '<span class="phadd"><button type="button" class="btn sm" data-pho="cam" data-v="' + esc(k) + '"' + dis(w) + (w ? '' : ' title="Take a photo of it with the camera"') + '>' + ICAM + 'Camera</button>' +
        '<button type="button" class="btn sm" data-pho="pick" data-v="' + esc(k) + '"' + dis(w) + (w ? '' : ' title="Pick photos from the files"') + '>' + IPIC + 'Files</button></span>') + '</div>';
  }
  /** The small copies, from the app (once each). */
  function fill() {
    var c = C(); if (!c.canHost('photo')) return;
    document.querySelectorAll('img[data-phid]:not([src])').forEach(function (im) {
      var id = im.getAttribute('data-phid'); if (SRC[id] === '') { im.parentNode.classList.add('miss'); return; }
      Promise.resolve().then(function () { return c.HOST.photo(id, false); }).then(function (s) {
        SRC[id] = s || ''; document.querySelectorAll('img[data-phid="' + id + '"]').forEach(function (e) { if (s) e.src = s; else { e.parentNode.classList.add('miss'); e.parentNode.title = 'This photo is not on this phone (it did not come with the file)'; } });
      }, function () { /* tried again on the next page */ });
    });
  }
  function input(cam) {
    var id = cam ? 'phCam' : 'phPick', e = document.getElementById(id); if (e) return e;
    e = document.createElement('input'); e.type = 'file'; e.id = id; e.accept = 'image/*'; e.hidden = true; e.tabIndex = -1; e.setAttribute('aria-hidden', 'true');
    if (cam) e.setAttribute('capture', 'environment'); else e.multiple = true;
    e.addEventListener('change', function () { var F = [].slice.call(e.files || []); e.value = ''; if (F.length && want) add(want, F); });
    document.body.appendChild(e); return e;
  }
  /** Photos added to an element: each kept by the app first, then one change (one Undo step). */
  function add(k, F) {
    var c = C(), w = why(); if (w) { toast(w, 'bad'); return Promise.resolve(false); }
    var out = [], bad = 0, last = '', i = 0, isPdf = function (f) { return k.indexOf('ot:') === 0 && (f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '')); }; /* ((beta 8.0) an OTDR's result can be a PDF) */
    var next = function () {
      if (i >= F.length) return Promise.resolve();
      var f = F[i++]; return Promise.resolve().then(function () { return isPdf(f) ? c.HOST.addDoc(f) : c.HOST.addPhoto(f); }).then(function (r) { if (r && r.id) { var x = { id: String(r.id), at: new Date().toISOString(), w: +r.w || 0, h: +r.h || 0 }; if (r.t === 'pdf') { x.t = 'pdf'; x.nm = String(f.name || 'OTDR.pdf').slice(0, 80); } out.push(x); } else bad++; }, function (e) { bad++; last = (e && e.message) || ''; }).then(next);
    };
    return next().then(function () {
      if (!out.length) { toast('Photo not added' + (last ? ': ' + last : ''), 'bad'); return false; }
      var n = out.length; c.change(n > 1 ? n + ' photos added' : 'photo added', function () { var A = c.ST.A; A.photos = Object.assign({}, A.photos); A.photos[k] = list(k).concat(out); },
        { say: (k.indexOf('ot:') === 0 ? (n > 1 ? n + ' files' : out[0].t === 'pdf' ? 'PDF' : 'Picture') : n > 1 ? n + ' photos' : 'Photo') + ' added to ' + nameOf(k) + (bad ? ' (' + bad + ' not: ' + (last || 'not a picture') + ')' : '') });
      return true;
    });
  }
  function view(k, j) {
    var L = list(k); if (!L.length) { window.UI.closeOverlay(); cur = null; return; } j = Math.max(0, Math.min(L.length - 1, j)); var x = L[j], ro = !!C().ST.viewOnly, c = C();
    cur = { k: k, j: j, id: x.id }; var src = BIG.id === x.id ? BIG.src : SRC[x.id] || '';
    window.UI.overlay('<div class="dlg phdlg" role="dialog" aria-modal="true" aria-labelledby="phT"><h2 id="phT">' + esc(nameOf(k)) + '</h2><p class="sub mut">Photo ' + (j + 1) + ' of ' + L.length + (x.at ? ' · ' + esc(when(x.at)) : '') + (x.t === 'pdf' ? ' · ' + esc(x.nm || 'PDF') : '') + '</p>' +
      '<div class="phbig"><img id="phBig" alt="Photo ' + (j + 1) + ' of ' + esc(nameOf(k)) + '"' + (src ? ' src="' + src + '"' : '') + '><span class="phmiss" hidden>This photo is not on this phone (it did not come with the file).</span></div>' +
      '<div class="btnrow">' + (L.length > 1 ? '<button type="button" class="btn" data-pho="prev" title="Previous (←)">‹ Previous</button><button type="button" class="btn" data-pho="next" title="Next (→)">Next ›</button>' : '') + '<span style="flex:1"></span>' +
      (x.t === 'pdf' ? '<button type="button" class="btn primary" data-pho="pdf">Open the PDF</button>' : '') + (ro ? '' : '<button type="button" class="btn bad-o" data-pho="del" title="Delete this photo (Undo brings it back)">Delete</button>') + '<button type="button" class="btn primary" data-ov="close" data-ok title="Esc">Close</button></div></div>');
    if (BIG.id !== x.id && c.canHost('photo')) Promise.resolve().then(function () { return c.HOST.photo(x.id, x.t !== 'pdf'); }).then(function (s) {
      if (s) BIG = { id: x.id, src: s }; if (!cur || cur.id !== x.id) return; var im = document.getElementById('phBig'), m = document.querySelector('.phmiss'); if (!im) return;
      if (s) im.src = s; else if (!src) { im.hidden = true; if (m) m.hidden = false; }
    }, function () { /* the small copy stays */ });
    else if (!src && !c.canHost('photo')) { var m0 = document.querySelector('.phmiss'); if (m0) m0.hidden = false; }
  }
  function del() {
    if (!cur) return; var c = C(), k = cur.k, id = cur.id, j = cur.j; if (c.ST.viewOnly) return;
    c.change('photo deleted', function () { var A = c.ST.A, N = list(k).filter(function (y) { return y.id !== id; }); A.photos = Object.assign({}, A.photos); if (N.length) A.photos[k] = N; else delete A.photos[k]; },
      { say: 'Photo deleted from ' + nameOf(k) + ' (Undo brings it back)' });
    if (list(k).length) view(k, Math.min(j, list(k).length - 1)); else { window.UI.closeOverlay(); cur = null; }
  }
  function act(a, v) {
    if (a === 'cam' || a === 'pick') { var w = why(); if (w) { toast(w, 'bad'); return; } want = v; input(a === 'cam').click(); return; }
    if (a === 'view') { var p = String(v).split('|'); view(p[0], +p[1] || 0); return; }
    if (a === 'prev' || a === 'next') { if (cur) view(cur.k, (cur.j + (a === 'next' ? 1 : -1) + list(cur.k).length) % list(cur.k).length); return; }
    if (a === 'pdf') { if (cur && C().canHost('openDoc')) { var px = list(cur.k)[cur.j]; Promise.resolve(C().HOST.openDoc(cur.id, (px && px.nm) || 'OTDR.pdf')).then(function (r) { if (r && r.ok === false) toast(r.msg || 'Not opened', 'bad'); }, function (e) { toast('Not opened: ' + ((e && e.message) || 'try again'), 'bad'); }); } return; }
    if (a === 'del') { del(); if (window.UIport && window.UIport.isOpen()) window.UIport.draw(); }
  }
  /** Photos from the drawing's menu: the element's page, its photos row in view (its Camera button in focus). */
  function show(k) {
    var at = k.indexOf('pt:') === 0 ? C().routeOf('sym:' + k.slice(3)) : 'cab:' + k.slice(4); if (!at) return;
    window.UI.openPanel(at, { from: 'tap', open: true });
    var go = function () { var r = document.querySelector('.phrow[data-phk="' + k + '"]'); if (!r || r.contains(document.activeElement)) return; try { r.scrollIntoView({ block: 'nearest' }); } catch (e) { /* none */ } var b = r.querySelector('button:not([aria-disabled="true"])'); if (b) try { b.focus({ preventScroll: true }); } catch (e) { /* none */ } };
    setTimeout(go, 60); setTimeout(go, 450); /* (a phone's sheet may draw the page again as it opens) */
  }
  document.addEventListener('keydown', function (e) {
    if (!cur || !document.querySelector('#ovl .phdlg')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); act(e.key === 'ArrowRight' ? 'next' : 'prev'); }
  }, true);
  window.UIph = { row: row, fill: fill, act: act, add: add, list: list, keyOfAt: keyOfAt, keyOfPart: keyOfPart, nameOf: nameOf, why: why, show: show, view: view };
})();
