/* G-eSAA · Splicing details · the page (part 10: editing everything, Beta 7.34's feedback, stage 28).
   Item 70, the owner: everything on the drawing editable in Edit. A drawing's words edited where they are (a double-click, or a finger's
   double-tap, on a text in Edit); an element's details (its ID, its pole or site name, its size, New or Existing, its words) in one form from its
   page, one Undo step. A record's field goes back to the record where the app takes it (setEnclosure, setFdu, setOdfSize); anything else is
   kept with the splicing (D.rec, A.encSize, D.odf, A.st, the drawing's edits). */
(function () {
  'use strict';
  var C = window.UIcore, ST = C.ST, $ = C.$, esc = C.esc, H = C.H, nm = C.ptName;
  var B = function () { return ST.ctx.B; }, EN = function () { return window.UIenc; };
  var val = function (i) { var e = $(i); return e ? String(e.value || '').trim() : ''; };
  var toast = function (m, k) { window.UI.toast(m, k); };

  /* ---------- a drawing's words, where they are ---------- */
  function linesOf(key, view) {
    var O = C.out(view), L = [], grp = !O.boxes.has(key); O.prims.forEach(function (p) { if ((grp ? p.grp === key : p.part === key) && p.k === 'tx') L.push(p); });
    if (!grp) L.sort(function (a, b) { return b.p[1] - a.p[1] || a.p[0] - b.p[0]; }); return L; /* ([E56] a group's: its pieces' lines in the order they are drawn) */
  }
  var noteOf = function (key) { var id = String(key).slice(5); return (ST.A.texts || []).filter(function (t) { return t.id === id; })[0] || null; };
  var edOf = function (key, view) { return ((ST.E || {})[view || ST.view] || {})[key] || {}; };
  /* what the box shows: a text box of yours its words; the others what is drawn (the words typed for it, else the plan's) */
  function wordsOf(key) {
    if (/^note:/.test(key)) { var t = noteOf(key), e0 = edOf(key); return e0.text ? e0.text.slice() : t ? [String(t.s)] : []; }
    var e = edOf(key); return e.text ? e.text.slice() : linesOf(key).map(function (p) { return p.s; });
  }
  function canWords(key) { var i = C.partInfo(key); return !!(i.can && i.can.text) && i.kind !== 'title'; }
  var IT = null; /* the open box: { key, el, L0 } */
  /** opens the box on a text part (Edit); false: not a text part (the caller opens it as before) */
  function inText(key) {
    if (!key || !canWords(key)) return false;
    closeIn(true);
    var b = window.UIstage.boxOf(key); if (!b) return false;
    var r = $('stage').getBoundingClientRect(), v = ST.vb[ST.view], kk = r.width / v.w, L = wordsOf(key);
    var hs = linesOf(key).map(function (p) { return p.h; }), hmm = hs.length ? Math.max.apply(null, hs) : 2.5;
    var fpx = Math.max(13, Math.min(20, hmm / (C.SP.CAP || 0.718) * kk));
    var x = r.left + (b[0] - v.x) * kk, y = r.top + (H - b[3] - v.y) * kk, w = (b[2] - b[0]) * kk;
    var el = document.createElement('div'); el.className = 'intx'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Edit its words');
    var ph = C.phone(), e = edOf(key), auto = !!e.text && !/^note:/.test(key);
    el.innerHTML = '<textarea id="inTx" rows="' + Math.max(1, L.length) + '" spellcheck="false" autocapitalize="characters" aria-label="' + esc(C.partInfo(key).name + ': its words, one line per line') + '" style="font-size:' + Math.round(fpx) + 'px">' + esc(L.join('\n')) + '</textarea>' +
      '<div class="intxb">' + (ph ? '' : '<small>Ctrl+Enter or click away: save · Esc: cancel</small>') + '<span style="flex:1"></span>' + (auto ? '<button type="button" class="btn sm ghost" data-in="auto" title="Back to the plan\'s own words">Automatic</button>' : '') +
      '<button type="button" class="btn sm" data-in="no">Cancel</button><button type="button" class="btn sm primary" data-in="ok">Save</button></div>';
    document.body.appendChild(el);
    var W = Math.max(ph ? 220 : 300, Math.min(window.innerWidth - 16, Math.max(w + 24, 0), 560)), lx = Math.max(8, Math.min(window.innerWidth - W - 8, x - 6));
    el.style.width = W + 'px'; el.style.left = lx + 'px';
    var eh = el.offsetHeight, ty = Math.max(8, Math.min(window.innerHeight - eh - 8, y - 6)); el.style.top = ty + 'px';
    var ta = el.querySelector('textarea'); IT = { key: key, el: el, L0: L.join('\n') };
    var fit = function () { ta.style.height = 'auto'; ta.style.height = Math.min(window.innerHeight * 0.5, ta.scrollHeight + 2) + 'px'; }; fit();
    ta.addEventListener('input', fit);
    ta.addEventListener('keydown', function (ev) {
      ev.stopPropagation();
      if (ev.key === 'Escape') { ev.preventDefault(); closeIn(false); return; }
      if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey) && !ev.isComposing) { ev.preventDefault(); closeIn(true); }
    });
    /* a tap elsewhere saves it (as the Drawing's own text); its buttons keep the focus in the box until they act */
    ta.addEventListener('blur', function () { setTimeout(function () { if (IT && IT.el === el && !el.contains(document.activeElement)) closeIn(true); }, 0); });
    el.addEventListener('mousedown', function (ev) { if (ev.target.closest('button')) ev.preventDefault(); });
    el.addEventListener('click', function (ev) { var bt = ev.target.closest('[data-in]'); if (!bt) return; ev.stopPropagation(); var a = bt.getAttribute('data-in'); if (a === 'auto') { var k0 = IT.key; el.remove(); IT = null; window.UItb.setWords(k0, null); return; } closeIn(a === 'ok'); });
    setTimeout(function () { try { ta.focus(); ta.select(); } catch (x2) { /* gone */ } }, 0);
    return true;
  }
  function closeIn(save) {
    var it = IT; if (!it) return; IT = null; var raw = it.el.querySelector('textarea').value; it.el.remove();
    if (!save || raw.replace(/\r/g, '') === it.L0) return;
    var L = raw.replace(/\r/g, '').split('\n').map(function (s) { return s.toUpperCase(); }); while (L.length > 1 && !L[L.length - 1].trim()) L.pop();
    if (/^note:/.test(it.key)) {
      var id = it.key.slice(5), s = L.join(' ').replace(/\s+/g, ' ').trim();
      if (!s) { toast('A text box needs its words: Delete removes it', 'bad'); return; }
      C.change('text box edited', function () {
        ST.A.texts = (ST.A.texts || []).map(function (t) { return t.id === id ? Object.assign({}, t, { s: s }) : t; });
        ['sld', 'det'].forEach(function (v) { var E = ST.E[v]; if (E && E[it.key] && E[it.key].text) { var o = Object.assign({}, E[it.key]); delete o.text; if (Object.keys(o).length) E[it.key] = o; else delete E[it.key]; } });
      }, { say: 'Text box: "' + s + '"' });
      return;
    }
    window.UItb.setWords(it.key, L.join('').trim() ? L : null);
  }
  var isOpen = function () { return !!IT; };

  /* ---------- an element's details in one form: a placed one its own form (ptForm: everything is its own); one of the survey: its ID (the record,
     where the app takes it), its pole's ID or its site's name (kept with the splicing), its size, New or Existing, its words on this drawing ---------- */
  var recOf = function (id) { return (ST.P.records || []).filter(function (r) { return r.id === id; })[0] || null; };
  var poleNow = function (id) { var o = (ST.D.rec || {})[id] || {}, r = recOf(id) || {}; return String(o.poleId != null ? o.poleId : r.poleId || ''); };
  function detForm(id) {
    var p = B().ptBy[id]; if (p && p.bypass && window.UIbyp && window.UIbyp.detForm) { window.UIbyp.detForm(id); return; } /* (item 60) its two FDUs */
    if (EN().placed(id)) { EN().ptForm(id); return; }
    if (!p) return; var t = C.ptType(id), f = EN().recField(id), r = recOf(id);
    var site = t === 'site', word = site ? 'The ODF' : t === 'dnap' ? 'The dummy NAP' : 'The closure', pole = poleNow(id), pa = pole.split(' / ');
    var h = '<div class="dlg xform" role="dialog" aria-label="Its details"><button class="x" type="button" data-ov="close" aria-label="Close">✕</button><h2>' + esc(word) + ' · ' + esc(nm(id)) + '</h2>' +
      '<p class="lead"><small>Its ID goes back to its survey record' + (C.canHost('setEnclosure') || C.canHost('setFdu') ? '' : ' when the app takes it') + '; the rest is kept with the splicing (its record is unchanged).</small></p>';
    if (f) h += '<div class="xf"><label for="dfId">' + esc(f.what.charAt(0).toUpperCase() + f.what.slice(1)) + (f.pre ? ' <small>after ' + esc(f.pre) + '</small>' : '') + '</label><input id="dfId" class="mono" value="' + esc(f.val) + '" autocomplete="off"></div>';
    if (r && site) h += '<div class="xf"><label for="dfPole">Site name <small>in bold beside it</small></label><input id="dfPole" value="' + esc(pa[0]) + '" autocomplete="off"></div>';
    else if (r) h += '<div class="xf"><label for="dfPole">' + (r.element === 'Handhole' ? 'Its handhole' : 'Its pole') + '</label><input id="dfPole" class="mono" value="' + esc(pole) + '" autocomplete="off"></div>';
    if (t === 'closure') { var s0 = EN().sizeOf(id) || 0, SZ = EN().CLO_SIZES.concat(s0 && EN().CLO_SIZES.indexOf(s0) < 0 ? [s0] : []).sort(function (a, b) { return a - b; });
      h += '<div class="xf"><label for="dfSize">Size</label><select id="dfSize">' + SZ.map(function (n) { return '<option value="' + n + '"' + (n === s0 ? ' selected' : '') + '>' + n + 'C</option>'; }).join('') + '</select></div>'; }
    if (site) h += '<div class="xf"><label for="dfSize">ODF size</label>' + EN().odfSizeSel('dfSize', odfNow(id)) + '</div>';
    h += '<div class="xf"><label for="dfSt">Record status</label>' + EN().stSel('dfSt', C.ptSt(id) === 'existing' ? 'Existing' : 'New') + '</div>';
    var lk = 'lbl:' + id; if (C.boxK(lk)) { var W0 = wordsOf(lk); h += '<div class="xf"><label for="dfW">Its words on the ' + (ST.view === 'det' ? 'detailed drawing' : 'single line diagram') + ' <small>one line per line; empty: the plan\'s</small></label><textarea id="dfW" rows="' + Math.max(2, W0.length) + '" spellcheck="false">' + esc(W0.join('\n')) + '</textarea></div>'; }
    h += '<div class="btnrow"><span style="flex:1"></span><button type="button" class="btn" data-ov="close">Cancel</button><button type="button" class="btn primary" data-df="save" data-v="' + esc(id) + '">Save</button></div></div>';
    window.UI.overlay(h); setTimeout(function () { var e = $('dfId') || $('dfPole'); if (e) { e.focus(); e.select(); } }, 30);
  }
  function odfNow(id) {
    var p = B().ptBy[id] || {}, rid = p.odf; if (rid && ST.D.odf && rid in ST.D.odf) return +ST.D.odf[rid] || 0; if (!rid && ST.A.size && id in ST.A.size) return +ST.A.size[id] || 0;
    var o = rid ? ((C.recOfApp(rid) || recOf(rid) || {}).boq || {}).odf : ''; return parseInt(String(o || ''), 10) || 0;
  }
  function detSave(id) {
    var p = B().ptBy[id]; if (!p) return; var t = C.ptType(id), f = EN().recField(id), r = recOf(id), ops = [], post = [], say = [];
    /* its ID: the record's (setEnclosure name, setFdu), else kept (D.rec) */
    var v = val('dfId').toUpperCase();
    if (f && $('dfId')) {
      if (!v) { toast('Give it an ID', 'bad'); return; }
      if (v !== f.val.toUpperCase()) {
        var fdu = f.field === 'poleId', op = !C.appRec(f.rec) ? null : fdu ? (C.canHost('setFdu') ? C.op('fdu', f.rec, v, f.raw) : null) : (C.canHost('setEnclosure') ? C.op('enc', C.encRec(id, f.t), { name: v }, { name: f.raw }) : null), i = op ? ops.push(op) - 1 : -1;
        post.push(function (res) { ST.D.rec = Object.assign({}, ST.D.rec); var o = Object.assign({}, ST.D.rec[f.rec]);
          if (i >= 0 && (fdu ? !!(res[i] && res[i].ok) : C.written(res[i], 'name'))) delete o[f.field]; else o[f.field] = v;
          if (Object.keys(o).length) ST.D.rec[f.rec] = o; else delete ST.D.rec[f.rec]; });
        say.push(f.what + ' ' + f.pre + v);
      }
    }
    /* its pole's ID, its site's name: kept with the splicing (D.rec) */
    if (r && $('dfPole')) {
      var pv = val('dfPole').toUpperCase(), cur = poleNow(id), code = cur.split(' / ')[1], full = t === 'site' ? pv + (code ? ' / ' + code : '') : pv;
      if (pv && full !== cur) post.push(function () { ST.D.rec = Object.assign({}, ST.D.rec); var o = Object.assign({}, ST.D.rec[id]); if (full === String(r.poleId || '')) delete o.poleId; else o.poleId = full; if (Object.keys(o).length) ST.D.rec[id] = o; else delete ST.D.rec[id]; }), say.push((t === 'site' ? 'site ' : 'on ') + pv);
    }
    /* its size: a closure's (setEnclosure size, else A.encSize), an ODF's (setOdfSize, else D.odf) */
    var sz = +val('dfSize');
    if (t === 'closure' && $('dfSize') && sz && sz !== EN().sizeOf(id)) {
      var rid = C.encRec(id, 'closure'), r0 = C.recOfApp(id), old = r0 ? String(((r0.boq || {}).clo) || '') : '', hop = C.appRec(id) && C.canHost('setEnclosure') ? C.op('enc', rid, { size: sz + 'C' }, { size: old }) : null, j = hop ? ops.push(hop) - 1 : -1;
      post.push(function (res) { ST.A.encSize = Object.assign({}, ST.A.encSize); var held = j >= 0 && !C.overlaid(res[j], 'size') && parseInt(String(((C.recOfApp(id) || {}).boq || {}).clo || ''), 10) === sz; if (held) delete ST.A.encSize[id]; else ST.A.encSize[id] = sz; });
      say.push(sz + 'C');
    }
    if (t === 'site' && $('dfSize') && sz !== odfNow(id)) {
      var od = p.odf, from = od ? parseInt(String(((C.recOfApp(od) || {}).boq || {}).odf || ''), 10) || 0 : 0, oop = od && C.appRec(od) && C.canHost('setOdfSize') && sz !== from ? C.op('odf', od, sz, from) : null; if (oop) ops.push(oop);
      post.push(function () { if (od && C.appRec(od) && C.canHost('setOdfSize')) { if (ST.D.odf && od in ST.D.odf) { ST.D.odf = Object.assign({}, ST.D.odf); delete ST.D.odf[od]; } return; }
        if (od) { ST.D.odf = Object.assign({}, ST.D.odf); ST.D.odf[od] = sz; } else { ST.A.size = Object.assign({}, ST.A.size); ST.A.size[id] = sz; } });
      say.push(sz ? sz + ' ports' : 'size not known yet');
    }
    /* New or Existing (A.st) */
    var st = val('dfSt'); if (st && (C.ptSt(id) === 'existing') !== (st === 'Existing')) { post.push(function () { EN().stMut(id, st); }); say.push(st.toLowerCase()); }
    /* its words on this drawing (the drawing's edits) */
    var lk = 'lbl:' + id, ta = $('dfW');
    if (ta) { var W1 = ta.value.replace(/\r/g, ''), W0 = wordsOf(lk).join('\n'); if (W1 !== W0) { var L = W1.split('\n').map(function (s) { return s.toUpperCase(); }); while (L.length > 1 && !L[L.length - 1].trim()) L.pop(); var vw = ST.view;
      post.push(function () { var E = ST.E[vw], o = Object.assign({}, E[lk]); if (L.join('').trim()) o.text = L; else delete o.text; if (Object.keys(o).length) E[lk] = o; else delete E[lk];
        Object.keys(E).forEach(function (k2) { if (k2.indexOf(lk + ':') !== 0 || !E[k2] || !E[k2].text) return; var o2 = Object.assign({}, E[k2]); delete o2.text; if (Object.keys(o2).length) E[k2] = o2; else delete E[k2]; }); }); say.push('its words'); } } /* ([E56] the whole: its pieces' own words go into it) */
    window.UI.closeOverlay();
    if (!post.length) return; /* (stage 31, item 87: saved as it came, nothing to say) */
    C.change(nm(id) + ': details', function (res) { post.forEach(function (fn) { fn(res || []); }); }, { host: ops.length ? ops : null, say: nm(id) + ': ' + say.join(', ') + (ops.length ? ' (its ID and size on its record)' : '') });
  }
  /* the button on an element's page (beside Delete) */
  function detBtn(id, cab) { return '<button type="button" class="btn sm" data-ed="' + (cab ? 'cab' : 'det') + '" data-v="' + esc(id) + '" title="Its details in one form: ID, ' + (cab ? 'size, New or Existing' : 'pole, size, New or Existing, its words') + '">Edit details…</button>'; }
  function act(a, v) {
    if (a === 'det') { detForm(v); return; }
    if (a === 'cab') { if (EN().placed(v, true)) EN().cabForm(v); else window.UI.openPanel('cab:' + v); return; }
    if (a === 'save') { detSave(v); return; }
  }

  window.UIedit = { inText: inText, closeIn: closeIn, isOpen: isOpen, wordsOf: wordsOf, canWords: canWords, detForm: detForm, detSave: detSave, detBtn: detBtn, act: act, odfNow: odfNow };

  /* ---------- (Beta 7.35, item 69) the command line (vendor/cmd/cmdline.js, as on the Drawing and the CEF editor) on the splicing drawing, in
     Edit: a letter typed opens it at the pointer (a phone: the drawing's ⋯ menu, Commands). COPY (CO: a new point, a new ID, where asked; a
     closure or a dummy NAP onto the cable there; a text box), MOVE (M: as a drag), ROTATE (RO: in steps of 90°, about its middle or a base
     point), ERASE (E, DELETE: as Delete), ALIGN (AL: same row, same column, equal spacing), HIDE, SHOW, COLOR, DRAWORDER, RESET, TEXT, UNDO,
     REDO, ZOOM, PAN, DIST, ID. Points are the sheet's millimetres (x right, y up); each command one Undo step. ---------- */
  var CMD = null;
  var stg = function () { return window.UIstage; }, movable = function (k) { return !!(C.out().boxes.has(k) && (C.partInfo(k).can || {}).move); };
  function cmdOn() { var o = $('ovl'); return !!(ST.ctx && ST.mode === 'edit' && (!o || o.hidden) && !ST.place && !IT && !(window.UIctx && window.UIctx.isOpen())); }
  function cmdEdits(what, keys, fn) {
    keys = keys.filter(function (k) { return C.out().boxes.has(k); }); if (!keys.length) return 0;
    var ok = C.change(what, function () { if (keys.some(function (k) { return /^frm:/.test(k); })) C.frmBake(ST.view); /* (stage 31, item 90) */ var E = ST.E[ST.view] = Object.assign({}, ST.E[ST.view]); keys.forEach(function (k) { var o = Object.assign({}, E[k]); fn(o, k);
      Object.keys(o).forEach(function (f) { if (o[f] == null || o[f] === '' || (o[f] === 0 && (f === 'dx' || f === 'dy' || f === 'rot'))) delete o[f]; }); if (o.s === 1) delete o.s; if (Object.keys(o).length) E[k] = o; else delete E[k]; }); }, { quiet: true, words: true });
    return ok ? keys.length : 0;
  }
  var many = function (n, a, b) { return n + ' ' + (n === 1 ? a : b); };
  function cmdAttach() {
    if (CMD || !window.GeCmd || !$('stage')) return;
    CMD = window.GeCmd.attach({
      name: 'splice', bar: $('stage'), ov: $('stage'), phone: function () { return C.phone(); }, on: cmdOn,
      keyOk: function (e, how) { var t = e.target; if (t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName || '') || t.isContentEditable)) return false; if (t && t.closest && t.closest('.ovl,.ctxm,.ddlist,.poptx,.gecmd-sheet')) return false;
        if (e.key === ' ' && !e._again && stg() && stg().space && !(t && t.closest && t.closest('button, a, select, summary, [role=button], [role=tab]'))) return false; /* (stage 32, Q1: Space + drag pans; Space let go without a drag comes again as e._again) */
        if (how === 'repeat' || (how !== true && (e.key === ' ' || e.key === 'Enter'))) return !(t && t.closest && t.closest('button, a, select, summary, [role=button], [role=tab]')) && !(e.key === 'Enter' && ST.sel.length === 1);
        return true; },
      toWorld: function (x, y) { var m = stg().toMM(x, y); return [m[0], C.H - m[1]]; }, toScreen: function (p) { return stg().scrOf(p); },
      sel: function () { return ST.sel.slice(); }, selSet: function (ids) { ST.sel = (ids || []).slice(); window.UI.renderTb(); stg().drawSel(); window.UI.renderInfo(); },
      has: function (k) { return C.out().boxes.has(k); }, pick: function (p, e) { return e && e.clientX != null ? stg().hitAt(e.clientX, e.clientY) : (stg().hitAllMM(p)[0] || null); },
      all: function () { var L = []; C.out().boxes.forEach(function (e, k) { if (/^(sym|note):/.test(k)) L.push(k); }); return L; },
      outline: function (k) { var b = stg().boxOf(k); return b ? { pts: [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], closed: true } : null; }, selDraw: true,
      inBox: function (p0, p1, mode) { return stg().inBox(p0, p1, mode); }, /* (stage 32, item 91) "Select objects:" W / C, or a box dragged */
      edit: function () { if (ST.viewOnly) { toast('View only: nothing is changed here', 'bad'); return false; } return true; },
      mark: function () { return ST.undo.length; },
      merge: mergeUndo,
      say: function (t) { toast(t); },
      words: { COPY: 'Copy: a new one (a new ID) at the second point', MOVE: 'Move (as a drag)', ROTATE: 'Rotate: in steps of 90°', ERASE: 'Erase (delete, as Delete)', HIDE: 'Hide: off the sheets, the PDF and the DXF', TEXT: 'Text: a text box of yours, where you click', ID: 'ID point: its place on the sheet (mm)', RESET: 'Back to automatic (as the plan puts it)' },
      ops: {
        copy: function (ids, d) { var r = copyMake(ids, d); return { say: r.say }; }, /* (stage 32, item 95: never on another part; item 96: one Undo) */
        move: function (ids, d) { ids = stg().rootsOf(ids.filter(movable)); /* (item 92: what moves of itself) */ var n = cmdEdits(ids.length > 1 ? ids.length + ' items moved' : 'moved', ids, function (o, k) { var u = stg().unitOf(k); stg().from(k, o); o.dx = +((o.dx || 0) + d[0] / u).toFixed(3); o.dy = +((o.dy || 0) + d[1] / u).toFixed(3); });
          return { say: n ? many(n, 'item', 'items') + ' moved' : 'Nothing selected can be moved' }; },
        rotate: function (ids, a, base) {
          var q = Math.round(a / 90) * 90; if (!(((q % 360) + 360) % 360)) return { say: 'Not turned: ROTATE turns in steps of 90° (type 90, 180 or 270, or click a quarter round)' };
          var r = q * Math.PI / 180, cs = Math.round(Math.cos(r)), sn = Math.round(Math.sin(r)), keys = stg().rootsOf(ids.filter(function (k) { return (C.partInfo(k).can || {}).turn && C.out().boxes.has(k); }));
          if (!base && keys.filter(movable).length > 1) base = midOf(keys.filter(movable)); /* (stage 32, item 96: a group turns as one, about its middle) */
          var n = cmdEdits('turned ' + q + '°', keys, function (o, k) { o.rot = +((((o.rot || 0) + q) % 360 + 360) % 360).toFixed(1);
            if (base && movable(k)) { var b = stg().boxOf(k), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], x = c[0] - base[0], y = c[1] - base[1], u = stg().unitOf(k); stg().from(k, o); o.dx = +((o.dx || 0) + (base[0] + x * cs - y * sn - c[0]) / u).toFixed(3); o.dy = +((o.dy || 0) + (base[1] + x * sn + y * cs - c[1]) / u).toFixed(3); } });
          return { say: n ? many(n, 'item', 'items') + ' turned ' + q + '°' + (q !== Math.round(a) ? ' (in steps of 90°)' : '') : 'Nothing selected can be turned' }; },
        erase: function (ids) { var dl = window.UIenc.delOf(ids); if (!(dl.pts.length + dl.cabs.length + dl.notes.length)) return { say: 'Nothing selected can be deleted (Hide leaves a part off the drawing)' }; window.UIenc.delItems(ids); ST.sel = ST.sel.filter(function (k) { return C.out().boxes.has(k); }); return null; },
        hide: function (ids) { var n = cmdEdits('hidden', ids.filter(function (k) { return (C.partInfo(k).can || {}).hide; }), function (o) { o.hide = true; }); ST.sel = []; window.UI.render(); return { say: n ? many(n, 'item', 'items') + ' hidden (SHOW brings them back)' : 'Nothing selected can be hidden' }; },
        show: function (ids) { var E = ST.E[ST.view] || {}, L = (ids || Object.keys(E)).filter(function (k) { return E[k] && E[k].hide; }); if (!L.length) return { say: 'Nothing is hidden' }; cmdEdits('shown again', L, function (o) { delete o.hide; }); return { say: many(L.length, 'item', 'items') + ' shown again' }; },
        color: function (ids, v) { var c = C.COLS.filter(function (x) { return x[0] === +v; })[0]; cmdEdits('coloured', ids.filter(function (k) { return (C.partInfo(k).can || {}).color; }), function (o) { if (c && c[0]) o.col = { rgb: c[2], aci: c[0] }; else delete o.col; }); return null; },
        order: function (ids, v) { cmdEdits(v === 'back' || v === 'backward' ? 'sent to back' : 'brought to front', ids.filter(function (k) { return (C.partInfo(k).can || {}).order; }), function (o) { o.z = v === 'back' || v === 'backward' ? 'back' : 'front'; }); return null; },
        reset: function (ids) { var E = ST.E[ST.view] || {}, L = (ids || Object.keys(E)).filter(function (k) { return k[0] !== '@' && E[k] && Object.keys(E[k]).length; }); if (!L.length) return { say: 'Nothing changed by hand' + (ids ? ' in what is selected' : '') };
          cmdEdits('back to automatic', L, function (o) { Object.keys(o).forEach(function (f) { delete o[f]; }); }); return { say: many(L.length, 'item', 'items') + ' back to automatic' }; },
        text: function (p) { window.UIenc.cvForm('text', { at: p }); return null; },
        undo: function () { if (!ST.undo.length) return { say: 'Nothing to undo' }; C.undo(); return null; }, redo: function () { if (!ST.redo.length) return { say: 'Nothing to redo' }; C.redo(); return null; },
        zoom: function (k, a, b) { if (k === 'e') { stg().fit(); return null; } if (k === 'in' || k === 'out') { stg().zoomAt(k === 'in' ? 1.4 : 1 / 1.4); return null; } if (k === 'f') { stg().zoomAt(+a > 0 ? +a : 1); return null; }
          var P = k === 'w' ? [a, b] : (a || []).map(function (id) { var bx = stg().boxOf(id); return bx ? [[bx[0], bx[1]], [bx[2], bx[3]]] : []; }).reduce(function (x, y) { return x.concat(y); }, []); if (!P.length) return { say: 'Nothing to zoom to' };
          var xs = P.map(function (q) { return q[0]; }), ys = P.map(function (q) { return q[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), g = Math.max(4, 0.1 * Math.max(x1 - x0, y1 - y0));
          var R = $('stage').getBoundingClientRect(), w = Math.max(x1 - x0 + 2 * g, (y1 - y0 + 2 * g) * R.width / R.height); ST.vb[ST.view] = { x: (x0 + x1) / 2 - w / 2, y: C.H - (y0 + y1) / 2 - w * R.height / R.width / 2, w: w, h: w * R.height / R.width }; stg().applyVB(); stg().drawSel(); return null; },
        pan: function (d) { var v = ST.vb[ST.view]; if (!v) return null; ST.vb[ST.view] = { x: v.x - d[0], y: v.y + d[1], w: v.w, h: v.h }; stg().applyVB(); stg().drawSel(); return null; },
        idSay: function (p) { return 'X = ' + p[0].toFixed(1) + ' mm  Y = ' + p[1].toFixed(1) + ' mm on the sheet (from its bottom left)'; }
      },
      more: [{ name: 'ALIGN', alias: ['AL'], words: 'Align: same row, same column, or equal spacing', group: 'Edit', need: 'edit', sel: true, run: async function (c) {
        var ids = await c.sel(); if (!ids.length) { c.say('Nothing selected'); return; }
        var a = await c.ask({ kind: 'choice', prompt: 'Align [Row/Column/Across/Down] <Row>:', opts: [{ name: 'Row', v: 'h' }, { name: 'Column', v: 'v' }, { name: 'Across', v: 'sx' }, { name: 'Down', v: 'sy' }], enter: true });
        ST.sel = ids.slice(); window.UItb.align(a.opt ? a.opt.v : 'h'); } }]
    });
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#cmdBtn'); if (!b) return; e.stopPropagation(); if (window.UI.closePop) window.UI.closePop(); if (ST.viewOnly) { toast('View only: nothing is changed here', 'bad'); return; } if (ST.mode !== 'edit') window.UI.setMode('edit'); if (CMD) CMD.list(); }, true);
  cmdAttach();
  /* ---------- (stage 32, item 95, the owner: "for the copy, allow user to drag it away from overlapping other details"; item 96: "select group
     will execute the command as whole") Copy (the bar, the drawing's menu, COPY): what can be copied (an ODF, a closure, a dummy NAP, a bypass,
     a text box), as one group; the copies never on another part. With a mouse they follow the pointer until a click puts them (Esc stops); a
     finger: beside them in free room, selected, to drag. One Undo step. The copies come without fibers (Q4: joined in the panel) ---------- */
  function mergeUndo(mk, what) { if (ST.undo.length > mk + 1) { var f = ST.undo[mk]; ST.undo.splice(mk, ST.undo.length - mk, { s: f.s, what: String(what || f.what).toLowerCase() }); window.UI.render(); } }
  function encOf(k) { var i = C.partInfo(k); return i.enc && /^(sym|lbl|tag)$/.test(i.kind) ? i.enc : null; }
  function copyable(k) { if (/^note:/.test(k)) return true; var id = encOf(k), t = id ? C.ptType(id) : ''; return !!id && (!!(window.UIbyp && window.UIbyp.isByp(id)) || t === 'site' || t === 'closure' || t === 'dnap'); }
  /** a closure's or a dummy NAP's copy goes on a cable (the plan then gives it room between its neighbours) */
  function onCab(k) { var id = encOf(k), t = id ? C.ptType(id) : ''; return (t === 'closure' || t === 'dnap') && !(window.UIbyp && window.UIbyp.isByp(id)); }
  /** what of the selection a copy takes: each part once (an element's words go with it) */
  function copyIds(ids) { var seen = {}, out = []; stg().rootsOf(ids.filter(copyable)).forEach(function (k) { var id = encOf(k), u = id ? 'sym:' + id : k; if (!seen[u] && C.out().boxes.has(u)) { seen[u] = 1; out.push(u); } }); return out; }
  var uni = function (L) { var U = null; L.forEach(function (b) { if (b) U = U ? [Math.min(U[0], b[0]), Math.min(U[1], b[1]), Math.max(U[2], b[2]), Math.max(U[3], b[3])] : b.slice(); }); return U; };
  function midOf(ids) { var U = uni(ids.map(function (k) { return stg().boxOf(k); })); return U ? [(U[0] + U[2]) / 2, (U[1] + U[3]) / 2] : [0, 0]; }
  /** each copied part's room: its box with its words and tags (sheet mm, y up) */
  function roomOf(ids) { return ids.map(function (k) { return { k: k, b: uni(stg().followers([k]).map(function (k2) { return stg().boxOf(k2); })), cab: onCab(k) }; }).filter(function (o) { return o.b; }); }
  /** the nearest point of a cable line on the single line to p (sheet mm, y up) */
  function cabNear(p) { var best = null; C.out().prims.forEach(function (q) { if (!q.pts || q.pts.length < 2 || !/^cab:/.test(q.part || '') || q.k !== 'pl') return;
    for (var j = 0; j + 1 < q.pts.length; j++) { var a = q.pts[j], b = q.pts[j + 1], vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l)) : 0, x = [a[0] + t * vx, a[1] + t * vy], d = Math.hypot(x[0] - p[0], x[1] - p[1]); if (!best || d < best.d) best = { d: d, p: x }; } });
    return best; }
  /** where the copies go: the move nearest d0 (sheet mm) that puts each copy on no other part (2 mm clear, the ones copied too) and each closure
      or dummy NAP on a cable; null: none within 90 mm */
  function freeD(ids, d0) {
    ids = copyIds(ids); var R = roomOf(ids), O = C.out(), oth = [], g = 2; if (!R.length) return null;
    O.boxes.forEach(function (e, k2) { if (/^(sym|note|lbl|tag|clbl|len|legend|conn|title)(:|$)/.test(k2)) oth.push(e.box); });
    var c1 = R.filter(function (o) { return o.cab; })[0], mid = function (o) { return [(o.b[0] + o.b[2]) / 2, (o.b[1] + o.b[3]) / 2]; };
    var ok = function (d) { return R.every(function (o) { if (o.cab) { var n = cabNear([mid(o)[0] + d[0], mid(o)[1] + d[1]]); return n && n.d < 0.6; }
      var q = [o.b[0] + d[0] - g, o.b[1] + d[1] - g, o.b[2] + d[0] + g, o.b[3] + d[1] + g]; return oth.every(function (b) { return q[2] <= b[0] || q[0] >= b[2] || q[3] <= b[1] || q[1] >= b[3]; }); }); };
    /* (one on a cable: each try put on the cable nearest it, the others moved as much) */
    var snapD = function (d) { if (!c1) return d; var m = mid(c1), n = cabNear([m[0] + d[0], m[1] + d[1]]); return n && n.d < 30 ? [n.p[0] - m[0], n.p[1] - m[1]] : null; };
    var tries = [d0]; for (var r = 3; r <= 90; r += 3) for (var a = 0; a < 24; a++) tries.push([d0[0] + r * Math.cos(a * Math.PI / 12), d0[1] + r * Math.sin(a * Math.PI / 12)]);
    for (var i = 0; i < tries.length; i++) { var d = snapD(tries[i]); if (d && (Math.abs(d[0]) + Math.abs(d[1]) > 0.5) && ok(d)) return d; }
    return null;
  }
  /** the copies made, moved d (sheet mm) from what they copy (put clear of the other parts), one Undo step; selected. { say, made } */
  function copyMake(ids, d) {
    ids = copyIds(ids); if (ST.view !== 'sld') return { say: 'Copy on the single line: the copies show on the detailed drawing too', made: [] };
    if (!ids.length) return { say: 'Nothing selected can be copied (an ODF, a closure, a dummy NAP, a bypass or a text box can)', made: [] };
    var dd = freeD(ids, d) || d, mk = ST.undo.length, why = '', made = [], ctr = ids.map(function (k) { var b = stg().boxOf(k); return b ? [(b[0] + b[2]) / 2 + dd[0], (b[1] + b[3]) / 2 + dd[1]] : null; });
    ids.forEach(function (k, i) { if (!ctr[i]) return; var r = window.UIenc.copyAt(k, ctr[i]); if (r && r.key) made.push(r.key); else if (r && r.why) why = r.why; });
    mergeUndo(mk, made.length > 1 ? made.length + ' copies made' : 'copied');
    if (made.length) { ST.sel = made.filter(function (k) { return C.out().boxes.has(k); }); window.UI.render(); }
    var n = made.length; return { made: made, say: n ? many(n, 'copy', 'copies') + ' made, each with a new ID, not joined (join their fibers in the panel)' + (why ? '; ' + why : '') + ' · Undo takes ' + (n === 1 ? 'it' : 'them') + ' back' : (why || 'Nothing to copy') };
  }
  /** Copy (the bar, the drawing's menu): with a mouse the copies follow the pointer; a finger: beside them, selected, to drag */
  function copyStart(ids) {
    ids = copyIds(ids || ST.sel); if (ST.viewOnly) { toast('View only: nothing is changed here', 'bad'); return; }
    if (ST.view !== 'sld') { toast('Copy on the single line: the copies show on the detailed drawing too', 'bad'); return; }
    if (!ids.length) { toast('Nothing selected can be copied (an ODF, a closure, a dummy NAP, a bypass or a text box can)', 'bad'); return; }
    if (stg().ptype() === 'mouse' && !C.phone()) { stg().carryStart(ids, midOf(ids)); toast('Copy: click where ' + (ids.length > 1 ? 'they go' : 'it goes') + ' (never on another part) · Esc: stop'); return; }
    var R = roomOf(ids), U = uni(R.map(function (o) { return o.b; })), d = freeD(ids, [U[2] - U[0] + 6, 0]);
    if (!d) { toast('No free room near ' + (ids.length > 1 ? 'them' : 'it') + ' for a copy: make room, or use COPY', 'bad'); return; }
    var r = copyMake(ids, d); toast(r.made.length ? r.say.replace(' made,', ' put beside ' + (ids.length > 1 ? 'them' : 'it') + ', selected: drag to place,') : r.say, r.made.length ? '' : 'bad');
  }
  window.UIedit.copyable = copyable; window.UIedit.copyStart = copyStart; window.UIedit.copyMake = copyMake; window.UIedit.freeD = freeD; window.UIedit.copyIds = copyIds; window.UIedit.midOf = midOf; window.UIedit.mergeUndo = mergeUndo;
  window.UIcmd = { wants: function () { return !!(CMD && CMD.wants()); }, tap: function (p, e) { return !!(CMD && CMD.tap(p, e)); }, ctl: function () { return CMD; },
    /* (stage 32, item 91) a box dragged while "Select objects:" waits: its answer (remove: Shift); what the command waits for */
    box: function (ids, remove) { return !!(CMD && CMD.boxSel && CMD.boxSel(ids, !!remove)); }, kind: function () { return CMD ? CMD.state().kind : null; } };
})();
