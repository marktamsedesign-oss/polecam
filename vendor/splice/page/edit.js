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
    var O = C.out(view), L = []; O.prims.forEach(function (p) { if (p.part === key && p.k === 'tx') L.push(p); });
    L.sort(function (a, b) { return b.p[1] - a.p[1] || a.p[0] - b.p[0]; }); return L;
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
    var lk = 'lbl:' + id; if (C.out().boxes.get(lk)) { var W0 = wordsOf(lk); h += '<div class="xf"><label for="dfW">Its words on the ' + (ST.view === 'det' ? 'detailed drawing' : 'single line diagram') + ' <small>one line per line; empty: the plan\'s</small></label><textarea id="dfW" rows="' + Math.max(2, W0.length) + '" spellcheck="false">' + esc(W0.join('\n')) + '</textarea></div>'; }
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
      post.push(function () { var E = ST.E[vw], o = Object.assign({}, E[lk]); if (L.join('').trim()) o.text = L; else delete o.text; if (Object.keys(o).length) E[lk] = o; else delete E[lk]; }); say.push('its words'); } }
    window.UI.closeOverlay();
    if (!post.length) { toast('Nothing changed'); return; }
    C.change(nm(id) + ': details', function (res) { post.forEach(function (fn) { fn(res || []); }); }, { host: ops.length ? ops : null, say: nm(id) + ': ' + say.join(', ') + (ops.length ? ' (its ID and size on its record)' : '') });
  }
  /* the button on an element's page (beside Delete) */
  function detBtn(id, cab) { return '<button type="button" class="btn sm" data-ed="' + (cab ? 'cab' : 'det') + '" data-v="' + esc(id) + '" title="Its details in one form: ID, ' + (cab ? 'size, New or Existing' : 'pole, size, New or Existing, its words') + '">Edit details…</button>'; }
  function act(a, v) {
    if (a === 'det') { detForm(v); return; }
    if (a === 'cab') { if (EN().placed(v, true)) EN().cabForm(v); else window.UI.openPanel('cab:' + v); return; }
    if (a === 'save') { detSave(v); return; }
  }

  window.UIedit = { inText: inText, closeIn: closeIn, isOpen: isOpen, wordsOf: wordsOf, canWords: canWords, detForm: detForm, detSave: detSave, detBtn: detBtn, act: act };
})();
