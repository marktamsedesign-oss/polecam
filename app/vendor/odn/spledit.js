/* G-eSAA · ODN splicing · Edit on the drawing (beta 7.84). The owner, 29 Dec 2026: "Every Common Features on Access/Core Network type must be the same to ODN as well since we do have common standards".
   The tools are the ones of CORE and ACCESS, the same files: the bar of what is selected, its colours, the list of what was changed by hand (../splice/page/toolbar.js), Edit text (../splice/page/edit.js and
   ../cmd/txtedit.js), the questions and the photos (../splice/page/menus.js), the edits on the drawing (../splice/splice.js applyEdits). This file is what joins them to an ODN's sheets: the names those files ask for
   (UIcore, UIstage, UIenc, UI) and the drawing under the pointer: select, a box round several, move with guides, size, turn, the arrow keys. How a sheet is drawn after an edit: spldraw.js parts and byHand.
   Loaded before those files; the page (splpage.js) starts it: GeOdnEdit(its hooks). */
(function () {
  'use strict';
  var SP = window.Splice, W = SP.SHEET.W, H = SP.SHEET.H, X = null, $ = function (i) { return document.getElementById(i); }, js = JSON.stringify, clone = function (o) { return o == null ? o : JSON.parse(js(o)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }, f2 = function (v) { return Math.round(v * 100) / 100; };
  var refOf = function (id) { return String(id || '').replace(/@\d+$/, '').replace(/=/g, ':'); }, phone = function () { return window.innerWidth < 900; };

  /* ---------- the state the shared files read: the selection is Edit's own; the rest is the page's ---------- */
  var ST = { sel: [], more: false, pal: '', multi: false, boxTool: false, place: null, carry: null, vb: {}, panel: {}, mode: 'view', ctx: { plan: { fdus: [] }, B: { ptBy: {} } } }, NOTE = {};
  var own = function (n, get, set) { Object.defineProperty(ST, n, { get: get, set: set || function () {} }); };
  own('view', function () { return X.ST.view === 'det' ? 'det' : 'sld'; }); own('viewOnly', function () { return X.ST.viewOnly; }); own('model', function () { return X.ST.R.model; }); own('logo', function () { return X.ST.logo; }); own('P', function () { return X.ST.P || {}; });
  own('E', function () { var e = X.ST.E; if (!e.sld) e.sld = {}; if (!e.det) e.det = {}; return e; }, function (v) { X.ST.E = v; }); own('title', function () { return X.ST.title; }, function (v) { X.ST.title = v; }); own('undo', function () { return X.ST.undo; }); own('redo', function () { return X.ST.redo; });
  own('D', function () { return X.ST.D; }, function (v) { X.ST.D = v; });
  /* (its text boxes, both drawings', as edit.js knows them; the photos of its elements, kept with the splicing) */
  Object.defineProperty(NOTE, 'texts', { get: function () { return ['sld', 'det'].reduce(function (L, v) { return L.concat((ST.E[v]['@notes'] || []).map(function (t) { return Object.assign({ v: v }, t); })); }, []); },
    set: function (L) { ['sld', 'det'].forEach(function (v) { var N = (L || []).filter(function (t) { return t.v === v; }).map(function (t) { var o = Object.assign({}, t); delete o.v; return o; }); if (N.length) ST.E[v]['@notes'] = N; else delete ST.E[v]['@notes']; }); } });
  Object.defineProperty(NOTE, 'photos', { get: function () { return X.ST.A.photos; }, set: function (v) { X.ST.A = Object.assign({}, X.ST.A, { photos: v }); } });
  own('A', function () { return NOTE; });

  /* ---------- the drawing, as the shared files ask for it: every sheet's things, and their boxes ---------- */
  var OUT = { S: null, o: null }, BX = window.WeakMap ? new WeakMap() : null;
  function boxesOf(sh) { var m = BX && BX.get(sh); if (!m) { m = SP.partBoxes(sh.prims); if (BX) BX.set(sh, m); } return m; }
  function out(view) {
    var v = (view || ST.view) === 'det' ? 'det' : 'sld', S = X.sheetsOf(v); if (OUT.S === S) return OUT.o;
    var o = { prims: [], boxes: new Map(), at: {}, place: { s: 1 }, ms: null }; S.forEach(function (sh, i) { sh.prims.forEach(function (p) { o.prims.push(p); }); boxesOf(sh).forEach(function (e, k) { if (!o.boxes.has(k)) { o.boxes.set(k, e); o.at[k] = i; } }); }); OUT = { S: S, o: o }; return o;
  }
  var boxOf = function (k) { var e = out().boxes.get(k); return e ? e.box : null; }, sheetOf = function (k) { return out().at[k]; };

  /* ---------- what a thing is, in words, and what can be done to it ---------- */
  var KIND = { nap: 'its box', lcp: 'its 1:4', clo: 'its symbol', pt: 'its symbol' }, SAYS = { n: 'its name', r: 'its run', l: 'its leg', f: 'its fibers', d: 'its length', s: 'where it goes on', x: 'its words' };
  function nameOf(ref) { var w = X.what(ref); if (w && w.name) return w.name; return ref === 'pt:olt' ? 'The OLT' : ref === 'pt:odf' ? 'The ODF' : /^cab:/.test(ref) ? 'Cable' : /^pt:/.test(ref) && X.ST.B ? X.ST.B.nm(ref.slice(3)) : ref; }
  function partInfo(key) {
    var a = SP.partParse(key), kd = a.kind, o = { key: key, kind: kd, name: '', sub: '', can: { move: 1, size: 1, turn: 1, color: 1, hl: 1, hide: 1, text: 0, order: 0 } }, r = refOf(a.id), k = r.split(':')[0];
    if (kd === 'sym') { o.enc = refOf(a.id).replace(/:/g, '='); o.name = nameOf(r); o.sub = KIND[k] || 'its symbol'; }
    else if (kd === 'lbl') { o.enc = refOf(a.id).replace(/:/g, '='); o.name = nameOf(r); o.sub = a.pc === 'n' ? 'its ID' : a.pc === 'r' ? 'its pole' : 'its words'; o.can.text = 1; }
    else if (kd === 'cab') { r = refOf(a.cab); o.cab = r.replace(/^cab:/, ''); o.name = nameOf(r); o.sub = 'its line'; o.can.move = o.can.size = o.can.turn = 0; }
    else if (kd === 'clbl') { var q = String(a.cab).split('|'); r = refOf(q[0]); if (q[0] !== '-') o.cab = r.replace(/^cab:/, ''); o.name = q[0] !== '-' ? nameOf(r) : q[1] && q[1] !== '-' ? nameOf(refOf(q[1])) : 'Words'; o.sub = SAYS[(q[2] || 'x')[0]] || 'its words'; o.can.text = 1; }
    else if (kd === 'legend') { o.name = 'Legend'; o.sub = 'the key to the symbols'; o.can.turn = 0; }
    else if (kd === 'counts') { o.name = 'Counts'; o.sub = 'how many LCPs, NAPs and lines'; o.can.turn = 0; }
    else if (kd === 'title') { o.name = 'Title block'; o.sub = 'and the frame'; o.can = { move: 0, size: 0, turn: 0, color: 0, hl: 0, hide: 0, text: 1, order: 0 }; }
    else if (kd === 'note') { o.name = 'Text box'; o.sub = 'your words on the drawing'; o.can.text = 1; }
    else o.name = key; return o;
  }
  function routeOf(key) { var p = partInfo(key); return p.enc ? (X.what(refOf(p.enc)) ? 'enc:' + p.enc : '') : p.cab ? 'cab:' + p.cab : p.kind === 'title' ? 'title' : ''; }
  /* its type, by names of an ODN's own: the ACCESS bar's Straight splice and To dummy NAP are for an ACCESS closure (an ODN's are in its panel) */
  var ptType = function (id) { return SP.odnKind('sym:' + id) && { nap: 'nap', lcp: 'lcp', clo: 'oclosure', pt: 'osite' }[String(id).split('=')[0]] || ''; };

  /* ---------- a change: one step of the page's Undo, kept with the splicing ---------- */
  function change(what, fn, opt) {
    opt = opt || {}; if (X.ST.viewOnly) { X.toast('View only: ' + X.ST.viewOnly + '. Nothing is changed here.', 'bad'); X.render(); return false; }
    var was = X.snap(), n = X.ST.undo.length, t0 = js(X.ST.title), ops = (opt.host || []).filter(function (f) { return typeof f === 'function'; }), res = ops.map(function (f) { return { ok: f() !== false }; });
    X.ST.undo.length = Math.min(X.ST.undo.length, n); X.ST.E = clone(X.ST.E); X.ST.D = clone(X.ST.D) || {}; fn(res); return X.edited(was, opt.say, ops.length > 0 || t0 !== js(X.ST.title));
  }
  var idRec = function (id) { var q = X.idOf(refOf(id)); return q && q.id ? { rec: refOf(id), field: 'name', what: q.k === 'lcp' ? 'LCP ID' : 'NAP ID', pre: '', val: q.id, raw: q.id, t: q.k } : null; };
  var CORE = window.UIcore = { ST: ST, SP: SP, $: $, esc: esc, clone: clone, H: H, W0: W, phone: phone, COLS: SP.COLS, HLS: SP.HLS, noFrames: true, out: out, boxK: boxOf, change: change, partInfo: partInfo, routeOf: routeOf, ptType: ptType, pkOf: function (k) { return SP.partParse(k); }, ptSt: function () { return 'existing'; }, ptName: function (id) { var r = refOf(id); return nameOf(r.indexOf(':') < 0 ? 'pt:' + r : r); } /* ((beta 8.1) a point by its own key: an ODF's port test said the key) */,
    encWord: function (id) { return nameOf(refOf(id)); }, encKind: function (id) { return KIND[String(id).split('=')[0]] || ''; }, cabOf: function (k) { return k ? { fid: k } : null; }, shortCab: function (k) { var w = X.what('cab:' + k); return (w && w.sub) || ''; }, frmBake: function () { return false; }, grpOf: function (k) { var a = SP.partParse(k); return a.kind === 'lbl' && a.pc ? 'lbl:' + a.id : ''; },
    canHost: function (f) { return f === 'setEnclosure' || (!!CORE.HOST && typeof CORE.HOST[f] === 'function'); }, viewWhy: function () { return X.ST.viewOnly; }, appRec: function () { return true; }, encRec: function (id) { return refOf(id); }, op: function (k, ref, ch) { return function () { return X.setId(ref, ch.name); }; }, written: function (r) { return !!(r && r.ok); }, notPlan: function () { return []; } };
  Object.defineProperty(ST.ctx.B, 'ptBy', { value: new Proxy({}, { get: function (t, id) { return typeof id === 'string' && !!idRec(id); } }) });

  /* ---------- the names the shared files call: what an ODN has none of says so ---------- */
  var none = function () { return null; }, no = function () { return false; };
  function delOf(keys) { var N = keys.filter(function (k) { return /^note:/.test(k); }), S = keys.filter(function (k) { return /^sym:/.test(k); }); return { pts: [], cabs: [], notes: N.map(function (k) { return k.slice(5); }), plan: S }; }
  function delNotes(ids) { change(ids.length > 1 ? ids.length + ' text boxes deleted' : 'text box deleted', function () { NOTE.texts = NOTE.texts.filter(function (t) { return ids.indexOf(t.id) < 0; }); ids.forEach(function (id) { ['sld', 'det'].forEach(function (v) { delete ST.E[v]['note:' + id]; }); }); }, { say: 'Deleted: Undo brings it back' }); }
  function delItems(keys) { var d = delOf(keys); if (d.notes.length) { ST.sel = []; delNotes(d.notes); return; } if (d.plan.length) X.toast(partInfo(d.plan[0]).name + ' is on the plan: delete it there, the splicing follows. Hide leaves it off this drawing.', 'bad'); }
  window.UIenc = { typeChoices: none, fromSite: no, placed: function () { return true; }, count: function () { return 0; }, limit: function () { return 0; }, countTxt: function () { return ''; }, portsN: function () { return 0; }, isX: no, isCv: no, delOf: delOf, delItems: delItems, delNotes: delNotes, removeCab: none, toType: none, setType: none, straight: none, recField: idRec, cabName: function (f) { return nameOf('cab:' + f).replace(/^Cable /, ''); } };
  window.UI = { render: function () { X.render(); }, renderTb: function () { bar(); }, renderInfo: function () { bar(); }, toast: function (m, k) { X.toast(m, k); }, overlay: function (h) { X.overlay(h); }, closeOverlay: function () { X.closeOverlay(); }, closePop: popOff, setMode: setMode, setView: function (v) { X.setView(v); }, openPanel: function (r) { openKeyRef(r); } };
  window.UIstage = { boxOf: boxOf, unitOf: function () { return 1; }, from: function (k, o) { return o; }, rootsOf: rootsOf, followers: function (L) { return L.slice(); }, showPart: showPart, flash: flash, drawSel: marks, ptype: function () { return lastPT; }, space: no, toMM: none, k: function () { return 1; }, carryStart: none, carryOff: none, zoomAt: none, fit: none, applyVB: none, inBox: none, hitAt: none, hitAllMM: none, scrOf: none, nudge: nudge };

  /* ---------- the sheet under the pointer ---------- */
  var act = null, lastPT = 'mouse', lastTap = { k: '', t: 0 };
  var edOn = function () { return ST.mode === 'edit' && X.ST.view !== 'fib' && X.ST.view !== 'ftp'; };
  var inB = function (b, p, m) { return p.x >= b[0] - m && p.x <= b[2] + m && p.y >= b[1] - m && p.y <= b[3] + m; }, area = function (b) { return (b[2] - b[0]) * (b[3] - b[1]); };
  function segD(p, a, b) { var vx = b[0] - a[0], vy = b[1] - a[1], L = vx * vx + vy * vy, t = L ? Math.max(0, Math.min(1, ((p.x - a[0]) * vx + (p.y - a[1]) * vy) / L)) : 0; return Math.hypot(p.x - a[0] - t * vx, p.y - a[1] - t * vy); }
  /** What is at a point of a sheet: a word first, then the smallest box it is in, then the nearest line; the legend, the counts, the title block last. */
  function hit(p) {
    if (!p) return ''; var tx = '', lb = null, box = null, ln = null, back = '', B = boxesOf(p.S), tol = Math.max(0.8, 7 * p.k);
    p.S.prims.forEach(function (q) { if (!q.part) return; var low = /^(legend|counts|title)$/.test(q.part); if (q.k === 'tx') { if (inB(SP.primBox([q]), p, low ? 0 : 0.5)) { if (low) back = q.part; else tx = q.part; } } else if (!low && q.k === 'pl') for (var n = 1; n < q.pts.length; n++) { var d = segD(p, q.pts[n - 1], q.pts[n]); if (d <= tol && (!ln || d < ln.d)) ln = { d: d, k: q.part }; } });
    B.forEach(function (e, k) { if (!inB(e.box, p, 0)) return; if (/^sym:/.test(k)) { if (!box || area(e.box) < box.a) box = { a: area(e.box), k: k }; } else if (/^(lbl|clbl|note):/.test(k)) { if (!lb || area(e.box) < lb.a) lb = { a: area(e.box), k: k }; } /* (between two lines of a label: the label) */ else if (/^(legend|counts)$/.test(k)) back = back || k; });
    return tx || (lb && (!box || lb.a < box.a) && lb.k) || (box && box.k) || (ln && ln.k) || back;
  }
  /* (a box takes its words and all that is in it with it: those are not moved twice) */
  function rootsOf(keys) {
    var S = keys.filter(function (k) { return /^sym:/.test(k); }).map(function (k) { return { k: k, id: k.slice(4), b: boxOf(k), i: sheetOf(k) }; }).filter(function (s) { return s.b; });
    return keys.filter(function (k) { var a = SP.partParse(k), b = boxOf(k), i = sheetOf(k), c = b && { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 }; return !S.some(function (s) { return s.k !== k && ((a.kind === 'lbl' && a.id === s.id) || (b && i === s.i && !/^(legend|counts|note:)/.test(k) && inB(s.b, c, 0) && area(b) < area(s.b))); }); });
  }
  var movable = function () { return rootsOf(ST.sel.filter(function (k) { return partInfo(k).can.move; })); };
  /** The edits of this view with some changed, on the sheets concerned, as it will be (while it is dragged). */
  function live(fn, keys) { var v = ST.view, E = Object.assign({}, ST.E[v]), S = {}; keys.forEach(function (k) { E[k] = Object.assign({}, E[k]); fn(E[k], k); S[sheetOf(k)] = 1; }); var B = X.baseOf(v); Object.keys(S).forEach(function (i) { X.paint(+i, SP.odnEdits(B, E, +i)); }); }
  function keep(what, fn, keys, say) { change(what, function () { var E = ST.E[ST.view]; keys.forEach(function (k) { var o = Object.assign({}, E[k]); fn(o, k); ['dx', 'dy', 'rot'].forEach(function (f) { if (!o[f]) delete o[f]; }); if (o.s === 1) delete o.s; if (Object.keys(o).length) E[k] = o; else delete E[k]; }); }, { say: say || '' }); }
  function nudge(dx, dy) { var L = movable(); if (L.length) keep(L.length > 1 ? L.length + ' items nudged' : 'nudged', function (o) { o.dx = +((o.dx || 0) + dx).toFixed(3); o.dy = +((o.dy || 0) + dy).toFixed(3); }, L); }

  /* ---------- the marks: what is selected, its handles, the guides, the box ---------- */
  function layer(i, now) { var sh = document.querySelector('.osh[data-sheet="' + i + '"]'), s = sh && sh.querySelector('svg.osel'); if (sh && !s && now) { sh.insertAdjacentHTML('beforeend', '<svg class="osel" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"></svg>'); s = sh.querySelector('svg.osel'); } return s; }
  var mmPx = function (i) { var sh = document.querySelector('.osh[data-sheet="' + i + '"]'), w = sh ? sh.getBoundingClientRect().width : 0; return w ? W / w : 0.3; };
  function marks(shown) {
    var S = {}, L = edOn() ? ST.sel : [], one = ST.sel.length === 1;
    L.forEach(function (key) { var i = sheetOf(key), sh = i != null && (shown && shown[i] ? shown[i] : X.sheetsOf(ST.view)[i]), e = sh && boxesOf(sh).get(key); if (!e) return; var b = e.box, kk = mmPx(i), g = 3 * kk, x0 = b[0] - g, x1 = b[2] + g, y0 = H - b[3] - g, y1 = H - b[1] + g, o = S[i] = S[i] || [], can = partInfo(key).can;
      o.push('<rect class="pick" x="' + f2(x0 - kk) + '" y="' + f2(y0 - kk) + '" width="' + f2(x1 - x0 + 2 * kk) + '" height="' + f2(y1 - y0 + 2 * kk) + '" rx="' + f2(3 * kk) + '"/><rect class="selbox" data-sel="' + esc(key) + '" x="' + f2(x0) + '" y="' + f2(y0) + '" width="' + f2(x1 - x0) + '" height="' + f2(y1 - y0) + '"/>');
      if (!one || ST.viewOnly) return; var t = lastPT === 'touch' ? 16 : 9, s = t * kk, r = (t - 2) * kk;
      if (can.size) [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(function (q) { o.push('<rect class="hdl" data-h="sz" x="' + f2(q[0] - s / 2) + '" y="' + f2(q[1] - s / 2) + '" width="' + f2(s) + '" height="' + f2(s) + '"/>'); });
      if (can.turn) { var cx = (x0 + x1) / 2, up = y0 - 26 * kk > 0, ry = up ? y0 - 22 * kk : y1 + 22 * kk; o.push('<line class="hdlln" x1="' + f2(cx) + '" y1="' + f2(up ? y0 : y1) + '" x2="' + f2(cx) + '" y2="' + f2(ry) + '"/><circle class="hdl rot" data-h="rot" cx="' + f2(cx) + '" cy="' + f2(ry) + '" r="' + f2(r) + '"/>'); } });
    document.querySelectorAll('svg.osel').forEach(function (e) { if (!S[e.parentNode.getAttribute('data-sheet')]) e.remove(); });
    /* (the marks under a finger stay the same elements while they are dragged: one taken away ends the finger's drag) */
    Object.keys(S).forEach(function (i) { var l = layer(i, true), t; if (!l) return; l.querySelectorAll('.guide,.oband,.flash').forEach(function (e) { e.remove(); }); t = l.cloneNode(false); t.innerHTML = S[i].join(''); var A = [].slice.call(l.children), N = [].slice.call(t.children);
      if (A.length === N.length && A.every(function (e, j) { return e.tagName === N[j].tagName && e.getAttribute('class') === N[j].getAttribute('class'); })) A.forEach(function (e, j) { [].slice.call(N[j].attributes).forEach(function (q) { if (e.getAttribute(q.name) !== q.value) e.setAttribute(q.name, q.value); }); }); else l.innerHTML = t.innerHTML; });
  }
  /* smart guides, as on ACCESS: the left, centre and right (top, middle, bottom) of what is dragged snap to another box's within 6 px; Alt: none */
  function guideData(L, i) {
    var U = null, xs = [], ys = []; L.forEach(function (k) { var b = boxOf(k); if (b && sheetOf(k) === i) U = U ? [Math.min(U[0], b[0]), Math.min(U[1], b[1]), Math.max(U[2], b[2]), Math.max(U[3], b[3])] : b.slice(); });
    boxesOf(X.sheetsOf(ST.view)[i]).forEach(function (e, k) { if (L.indexOf(k) >= 0 || !/^(sym:(nap|clo|pt)|note:)/.test(k)) return; var b = e.box; if (U && b[0] >= U[0] && b[2] <= U[2] && b[1] >= U[1] && b[3] <= U[3]) return; xs.push(b[0], (b[0] + b[2]) / 2, b[2]); ys.push(b[1], (b[1] + b[3]) / 2, b[3]); }); return U && xs.length ? { U: U, xs: xs, ys: ys } : null;
  }
  function snapTo(G, d, kk, off) {
    var o = { d: d.slice(), x: null, y: null }; if (!G || off) return o; var near = function (L, C) { var b = null; L.forEach(function (v) { C.forEach(function (c) { var e = v - c; if (Math.abs(e) <= 6 * kk && (!b || Math.abs(e) < Math.abs(b.e))) b = { e: e, v: v }; }); }); return b; }, U = G.U;
    var bx = near(G.xs, [U[0], (U[0] + U[2]) / 2, U[2]].map(function (v) { return v + d[0]; })), by = near(G.ys, [U[1], (U[1] + U[3]) / 2, U[3]].map(function (v) { return v + d[1]; })); if (bx) { o.d[0] += bx.e; o.x = bx.v; } if (by) { o.d[1] += by.e; o.y = by.v; } return o;
  }

  /* ---------- the pointer: a tap selects (Shift, or Select more: adds), a drag moves; a mouse's drag on empty paper boxes; a finger scrolls the sheets unless it is on what is selected ---------- */
  function down(e) {
    lastPT = e.pointerType || 'mouse'; if (!edOn() || e.button > 0) return; if (!e.isPrimary) { if (act && act.moved) X.render(); act = null; return; } var h = e.target.closest ? e.target.closest('.hdl') : null, p = X.onSheet(e.clientX, e.clientY, e.target); if (!p) return; var k = hit(p), touch = lastPT !== 'mouse', add = e.shiftKey || e.ctrlKey || e.metaKey || ST.multi;
    act = { id: e.pointerId, x: e.clientX, y: e.clientY, px: p.x, py: p.y, i: p.i, k: p.k, key: k, add: add, touch: touch, how: '', moved: false };
    if (ST.place) { act.how = 'place'; return; }
    if (h && ST.sel.length === 1) { var b = boxOf(ST.sel[0]); act.how = h.getAttribute('data-h'); act.c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; act.o = Object.assign({}, ST.E[ST.view][ST.sel[0]]); grab(e); return; }
    if (ST.boxTool || (!touch && (!k || /^(title|legend|counts)$/.test(k)) && ST.sel.indexOf(k) < 0)) { act.how = 'box'; grab(e); return; }
    if (k && ST.sel.indexOf(k) >= 0) act.how = 'move'; else if (k && !touch) { act.how = 'move'; act.pick = true; } if (act.how) grab(e);
  }
  function grab(e) { try { $('sheets').setPointerCapture(e.pointerId); } catch (x) { /* none */ } if (!act.touch) e.preventDefault(); }
  /* (a finger on what is selected, a handle, or with Select box: the sheets do not scroll) */
  function noScroll(e) { if (act && act.how && act.how !== 'place' && e.cancelable) e.preventDefault(); }
  var raf = 0, nextF = null, soon = function (f) { nextF = f; if (!raf) raf = requestAnimationFrame(function () { raf = 0; var g = nextF; nextF = null; if (g && act) g(); }); };
  function move(e) {
    if (!act || e.pointerId !== act.id) return; var dx = e.clientX - act.x, dy = e.clientY - act.y; if (!act.moved) { if (Math.hypot(dx, dy) < (act.touch ? 8 : 4)) return; if (!act.how || act.how === 'place') { if (act.touch) act = null; return; } act.moved = true; if (act.pick) { ST.sel = act.add ? ST.sel.concat(act.key) : [act.key]; bar(); } if (act.how === 'move') { act.L = movable(); act.G = guideData(act.L, act.i); } }
    var d = [dx * act.k, -dy * act.k], sh = e.shiftKey, alt = e.altKey;
    if (act.how === 'move') { if (!act.L.length) return; soon(function () { var s = snapTo(act.G, d, act.k, alt); act.d = s.d; var shown = {}; live(function (o) { o.dx = (o.dx || 0) + s.d[0]; o.dy = (o.dy || 0) + s.d[1]; }, act.L); X.shown(shown); marks(shown); var l = layer(act.i, true); if (s.x != null) l.insertAdjacentHTML('beforeend', '<line class="guide" x1="' + f2(s.x) + '" y1="0" x2="' + f2(s.x) + '" y2="' + H + '"/>'); if (s.y != null) l.insertAdjacentHTML('beforeend', '<line class="guide" x1="0" y1="' + f2(H - s.y) + '" x2="' + W + '" y2="' + f2(H - s.y) + '"/>'); }); }
    else if (act.how === 'sz' || act.how === 'rot') { var q = [act.px + d[0], act.py + d[1]], c = act.c, a0 = Math.atan2(act.py - c[1], act.px - c[0]), a1 = Math.atan2(q[1] - c[1], q[0] - c[0]);
      if (act.how === 'sz') act.v = +Math.max(0.3, Math.min(4, (act.o.s || 1) * Math.hypot(q[0] - c[0], q[1] - c[1]) / Math.max(0.5, Math.hypot(act.px - c[0], act.py - c[1])))).toFixed(3); else { var g = (act.o.rot || 0) + (a1 - a0) * 180 / Math.PI; act.v = sh ? +g.toFixed(1) : Math.round(g / 15) * 15; act.v = ((act.v % 360) + 540) % 360 - 180; }
      soon(function () { var f = act.how === 'sz' ? 's' : 'rot', shown = {}; live(function (o) { o[f] = act.v; }, ST.sel); X.shown(shown); marks(shown); }); }
    else if (act.how === 'box') { act.b = [Math.min(act.px, act.px + d[0]), Math.min(act.py, act.py + d[1]), Math.max(act.px, act.px + d[0]), Math.max(act.py, act.py + d[1])]; act.w = d[0] >= 0; soon(function () { var l = layer(act.i, true), b = act.b, r = l.querySelector('.oband'); if (r) r.remove(); l.insertAdjacentHTML('beforeend', '<rect class="oband' + (act.w ? '' : ' cross') + '" x="' + f2(b[0]) + '" y="' + f2(H - b[3]) + '" width="' + f2(b[2] - b[0]) + '" height="' + f2(b[3] - b[1]) + '"/>'); }); }
  }
  function up(e) {
    if (!act || e.pointerId !== act.id) return; var a = act; act = null; if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (e.type === 'pointercancel') { X.render(); return; }
    if (a.how === 'place') { if (!a.moved) placeAt(a); return; }
    if (!a.moved) { tapped(a); return; }
    if (a.how === 'move') { if (a.L.length && a.d) keep(a.L.length > 1 ? a.L.length + ' items moved' : 'moved', function (o) { o.dx = +((o.dx || 0) + a.d[0]).toFixed(3); o.dy = +((o.dy || 0) + a.d[1]).toFixed(3); }, a.L); else X.render(); }
    else if (a.how === 'sz' || a.how === 'rot') { if (a.v != null) keep(a.how === 'sz' ? 'size' : 'turned', function (o) { o[a.how === 'sz' ? 's' : 'rot'] = a.v; }, ST.sel.slice()); }
    else if (a.how === 'box') { var K = []; if (a.b) boxesOf(X.sheetsOf(ST.view)[a.i]).forEach(function (b, k) { if (/^(title|cab:|legend|counts)/.test(k)) return; b = b.box; if (a.w ? b[0] >= a.b[0] && b[2] <= a.b[2] && b[1] >= a.b[1] && b[3] <= a.b[3] : b[0] <= a.b[2] && b[2] >= a.b[0] && b[1] <= a.b[3] && b[3] >= a.b[1]) K.push(k); });
      ST.sel = a.add ? ST.sel.concat(K.filter(function (k) { return ST.sel.indexOf(k) < 0; })) : K; ST.boxTool = false; ST.pal = ''; bar(); if (!K.length) X.toast(a.w ? 'Nothing wholly inside the box' : 'Nothing in the box'); }
  }
  function tapped(a) {
    var k = a.key, dbl = k && lastTap.k === k && Date.now() - lastTap.t < 420; lastTap = { k: dbl ? '' : k, t: Date.now() }; if (dbl && !a.add) { ST.sel = [k]; open1(k); return; }
    if (!k) { if (!a.add) ST.sel = []; } else if (a.add) ST.sel = ST.sel.indexOf(k) >= 0 ? ST.sel.filter(function (x) { return x !== k; }) : ST.sel.concat(k); else ST.sel = [k]; ST.pal = ''; ST.more = false; bar();
  }
  /** Opened (a double-click, a double-tap, Enter): a word its Edit text, a box or a cable its splicing. */
  function open1(k) { var i = partInfo(k); bar(); if (i.can.text) window.UItb.tbAct('text'); else { var r = routeOf(k); if (r) openKeyRef(r); } }
  function openKeyRef(r) { var ref = r.indexOf('enc:') === 0 ? refOf(r.slice(4)) : r; if (r === 'title') window.UItb.openTitle(); else X.openPanel(ref); }
  function showPart(k) { var i = sheetOf(k), b = boxOf(k), sh = i != null && document.querySelector('.osh[data-sheet="' + i + '"]'), s = $('sheets'); if (!sh || !b) return; var r = sh.getBoundingClientRect(), R = s.getBoundingClientRect(), z = r.width / W; s.scrollTop += r.top + (H - (b[1] + b[3]) / 2) * z - R.top - s.clientHeight * 0.45; s.scrollLeft += r.left + (b[0] + b[2]) / 2 * z - R.left - s.clientWidth / 2; }
  function flash(k) { var i = sheetOf(k), b = boxOf(k), l = i != null && b && layer(i, true); if (!l) return; l.insertAdjacentHTML('beforeend', '<rect class="flash" x="' + f2(b[0] - 1.2) + '" y="' + f2(H - b[3] - 1.2) + '" width="' + f2(b[2] - b[0] + 2.4) + '" height="' + f2(b[3] - b[1] + 2.4) + '" rx="1"/>'); var r = l.lastElementChild; setTimeout(function () { r.remove(); }, 1500); }

  /* ---------- the row's own: View or Edit, Add, Arrange, Start again ---------- */
  function setMode(m) {
    if (m === 'edit' && X.ST.viewOnly) { X.toast('View only: ' + X.ST.viewOnly + '. Nothing is changed here.', 'bad'); return; } if (m === 'edit' && (X.ST.view === 'fib' || X.ST.view === 'ftp')) X.ST.view = 'sld'; ST.mode = m; ST.sel = []; ST.place = null; ST.pal = ''; ST.more = false; ST.multi = false; ST.boxTool = false; act = null; X.unpick(); X.render();
    if (m === 'edit' && !ST.told) { ST.told = 1; X.toast(phone() ? 'Edit: tap something, then drag it or use the bar' : 'Edit: click something to select it, drag it to move it; a drag on empty paper selects what is in the box'); }
  }
  function moved(v) { return Object.keys(ST.E[v]).filter(function (k) { var e = ST.E[v][k]; return k[0] !== '@' && !/^note:/.test(k) && e && (e.dx || e.dy || e.rot || e.s); }); }
  function arrange() { var v = ST.view, L = moved(v); if (!L.length) { X.toast('Nothing on this drawing is moved: it is as the app lays it out'); return; } ST.sel = []; change('arranged', function () { L.forEach(function (k) { var o = Object.assign({}, ST.E[v][k]); ['dx', 'dy', 'rot', 's'].forEach(function (f) { delete o[f]; }); if (Object.keys(o).length) ST.E[v][k] = o; else delete ST.E[v][k]; }); }, { say: 'Laid out again: ' + L.length + (L.length > 1 ? ' things are' : ' thing is') + ' back in line. Undo puts it back.' }); }
  function startAgain() { window.UIdd.ask('Every fiber, splice and port is given again by the rules, and what you moved, coloured or wrote on the drawings goes. The plan, its IDs, the photos and the power meter tests stay. Undo brings it all back.', 'Start again', function () { ST.sel = []; var was = X.snap(); X.ST.E = { sld: {}, det: {} }; X.afresh(was); }, { title: 'Start the splicing again?', bad: true }); }
  /* ＋ Add: a text box where the drawing is tapped; a closure or a Dummy NAP goes on its pole (the splicing follows the plan) */
  var ADD = [['note', 'ce-txtp', 'Text box'], ['clo', 'ce-pclo', 'Closure'], ['dnap', 'ce-dnap', 'Dummy NAP']], FINDP = '';
  function placeAt(a) { var id = 't' + Date.now().toString(36), at = { id: id, v: ST.view, sh: a.i, x: +a.px.toFixed(2), y: +a.py.toFixed(2), s: 'TEXT' }; ST.place = null; ST.sel = ['note:' + id]; change('text box added', function () { NOTE.texts = NOTE.texts.concat(at); }, {}); window.UItb.tbAct('text'); }
  function polesFor(k) {
    var B = X.ST.B, L = [], seen = {}; (B.cables || []).forEach(function (c) { c.ids.forEach(function (id, j) { var r = B.by[id]; if (!r || seen[id] || !(r.element === 'Pole' || !r.element) || r.closure || r.closureId || (k === 'dnap' && window.GeOdn && window.GeOdn.isDn(r))) return; if (k === 'dnap' && c.cores > 12) return; seen[id] = 1; L.push({ id: id, nm: B.nm(id), c: nameOf('cab:' + c.fid), z: (B.naps || []).filter(function (z) { return z.pole === id; }).map(function (z) { return z.id; }) }); }); }); return L;
  }
  function boxPole(k) {
    var w = k === 'clo' ? 'closure' : 'Dummy NAP', L = polesFor(k), F = L.filter(function (p) { return !FINDP || (p.nm + ' ' + p.c + ' ' + p.z.join(' ')).toUpperCase().indexOf(FINDP) >= 0; });
    X.overlay('<div class="dlg" role="dialog" aria-label="Add a ' + w + '"><button class="x" type="button" data-ov="close" aria-label="Close">✕</button><h2>Add a ' + w + '</h2><p class="lead">On which pole? Its record opens: tick ' + (k === 'clo' ? 'Closure' : 'Dummy NAP') + ' there and save. It is then on the map, on the Drawing and here.</p><div class="field"><label for="oePole">Find a pole</label><input type="text" inputmode="search" enterkeyhint="search" id="oePole" data-oek="' + k + '" value="' + esc(FINDP) + '" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>' +
      (F.length ? F.slice(0, 60).map(function (p) { return '<button type="button" class="item" data-oe="pole" data-v="' + esc(p.id) + '"><span class="tx"><b>' + esc(p.nm) + '</b><small>' + esc([p.c].concat(p.z).join(' · ')) + '</small></span></button>'; }).join('') + (F.length > 60 ? '<p class="sub mut">' + (F.length - 60) + ' more: type a part of the pole’s ID.</p>' : '') : '<div class="msg info">No pole of a cable is free for it' + (FINDP ? ' with this ID' : '') + '.</div>') + '</div>');
  }
  var POP = null;
  function popOff() { if (!POP) return false; POP.b.setAttribute('aria-expanded', 'false'); if (POP.el.id === 'moreMenu') { POP.el.hidden = true; POP.el.classList.remove('popover'); $('moreW').appendChild(POP.el); } else POP.el.remove(); POP = null; return true; }
  function pop(b, html) { var was = POP && POP.b === b; popOff(); if (was) return; var d = html ? document.createElement('span') : $('moreMenu'); if (html) { d.className = 'poptx menu addpal popover oepop'; d.setAttribute('role', 'menu'); d.innerHTML = html; } else { d.hidden = false; d.classList.add('popover'); } document.body.appendChild(d); var r = b.getBoundingClientRect(); d.style.top = r.bottom + 6 + 'px'; d.style.left = Math.max(8, Math.min(window.innerWidth - d.offsetWidth - 8, r.left)) + 'px'; b.setAttribute('aria-expanded', 'true'); POP = { b: b, el: d }; var f = d.querySelector('button:not([disabled]):not([hidden])'); if (f) f.focus({ preventScroll: true }); }
  /** The row on a phone or a tablet, as ACCESS has it: under 900 px the tools used less are in More, the same buttons; on Fibers the drawing's own are not there. */
  var ROW = ['exportBtn', 'redoBtn', 'arrBtn', 'wholeBtn', 'rulesBtn', 'resetBtn'], MARK = null, ROWK = '', small = function () { return window.innerWidth < 380; }; // (exportBtn: only on a phone under 380 px, where the row would not fit)
  function row(dr) {
    var ph = phone(), sm = small(), k = ph + '|' + dr + '|' + sm; if (k === ROWK) return; ROWK = k; popOff(); if (!MARK) MARK = ROW.map(function (id) { var b = $(id), m = document.createComment(id); b.parentNode.insertBefore(m, b); return { id: id, b: b, m: m }; });
    MARK.forEach(function (o) { if (o.id === 'exportBtn' ? ph && dr && sm : ph && (dr || o.id === 'arrBtn' || o.id === 'wholeBtn' || o.id === 'resetBtn')) $('moreMenu').appendChild(o.b); else o.m.parentNode.insertBefore(o.b, o.m.nextSibling); }); $('moreW').hidden = !ph; $('modeSeg').hidden = ph && !dr;
  }
  var tile = function (a, ic, t, v) { return '<button type="button" class="tile" role="menuitem" data-oe="' + a + '"' + (v ? ' data-v="' + v + '"' : '') + '><svg class="i"><use href="#' + ic + '"/></svg><span>' + esc(t) + '</span></button>'; };
  function onAct(a, v) {
    popOff(); if (a === 'mode') setMode(v); else if (a === 'arr') arrange(); else if (a === 'again') startAgain(); else if (a === 'box') { ST.boxTool = !ST.boxTool; bar(); if (ST.boxTool) X.toast('Drag a box round what to select'); }
    else if (a === 'note') { if (ST.mode !== 'edit') setMode('edit'); if (ST.mode !== 'edit') return; ST.place = 'note'; ST.sel = []; bar(); X.toast('Tap where the words go'); } else if (a === 'clo' || a === 'dnap') { FINDP = ''; boxPole(a); } else if (a === 'pole') { X.closeOverlay(); X.openRec(v); }
  }

  /* ---------- what is on the screen after each change ---------- */
  function bar() {
    var on = edOn(), T = window.UItb; $('draw').classList.toggle('oedit', on); $('draw').classList.toggle('oeplace', on && !!ST.place); $('draw').classList.toggle('oebox', on && !!ST.boxTool); ST.sel = on ? ST.sel.filter(function (k) { return out().boxes.has(k); }) : []; document.querySelectorAll('[data-oe="mode"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === (on ? 'edit' : 'view'))); });
    var dr = X.ST.view === 'sld' || X.ST.view === 'det', ro = !!X.ST.viewOnly; row(dr); $('addBtn').hidden = $('arrBtn').hidden = !dr || ro; $('resetBtn').hidden = ro; $('arrBtn').disabled = !dr || !moved(ST.view).length; $('boxBtn').hidden = !on; $('boxBtn').setAttribute('aria-pressed', String(!!ST.boxTool)); T.renderTb(); if (on && ST.sel.length === 1) T.renderInfo(); else { $('info').hidden = true; $('info').innerHTML = ''; } if (dr) T.renderChg(); else $('chgBtn').hidden = true; marks();
  }
  function click(e) {
    var t = e.target.closest ? e.target.closest('button,[data-ov]') : null, g = function (n) { return t.getAttribute(n); }; if (POP && !(e.target.closest && (e.target.closest('.oepop') || POP.b.contains(e.target)))) popOff(); if (!t) return;
    if (t.id === 'addBtn') { pop(t, '<span class="mh">Add to the drawing</span><span class="tiles">' + ADD.map(function (q) { return tile(q[0], q[1], q[2]); }).join('') + '</span>'); return; }
    if (t.id === 'moreBtn') { pop(t); return; }
    if (t.hasAttribute('data-oe')) { onAct(g('data-oe'), g('data-v')); return; } if (t.id === 'chgBtn') { window.UItb.openChanges(); return; } if (t.closest('#tb') && t.hasAttribute('data-a')) { window.UItb.tbAct(g('data-a'), g('data-v')); return; }
    if (t.hasAttribute('data-info')) { if (ST.sel[0]) { var r = routeOf(ST.sel[0]); if (r) openKeyRef(r); } return; } if (g('data-pho')) { window.UIph.act(g('data-pho'), g('data-v')); return; } if (t.hasAttribute('data-askyes') || t.hasAttribute('data-askalt')) return; /* (menus.js hears them itself) */
    if (g('data-ov') === 'close') X.closeOverlay(); else if (t.hasAttribute('data-chg')) window.UItb.chgAct(g('data-chg'), g('data-v'), g('data-k')); else if (t.hasAttribute('data-txt')) window.UItb.txtAct(g('data-txt'), g('data-k')); else if (t.hasAttribute('data-ttl')) window.UItb.ttlSave();
  }
  /** A key in Edit: true, it was for here. */
  function key(e) {
    if (POP && e.key === 'Escape') { popOff(); return true; } if (!edOn() || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || ''))) return false; var k = e.key;
    if (k === 'Escape') { if (act) { act = null; X.render(); return true; } if (ST.place || ST.boxTool) { ST.place = null; ST.boxTool = false; bar(); return true; } if (ST.sel.length) { ST.sel = []; bar(); return true; } return false; }
    if (!ST.sel.length || e.ctrlKey || e.metaKey) return false; var st = e.shiftKey ? 5 : 1; if (/^Arrow/.test(k)) { nudge(k === 'ArrowLeft' ? -st : k === 'ArrowRight' ? st : 0, k === 'ArrowUp' ? st : k === 'ArrowDown' ? -st : 0); return true; }
    if (k === 'Delete' || k === 'Backspace') { delItems(ST.sel.slice()); return true; } if (k === 'Enter' && !(e.target && e.target.tagName === 'BUTTON')) { open1(ST.sel[0]); return true; } return false;
  }
  function back(top) { if (window.GeTxt && window.GeTxt.isOpen(document)) { window.UIedit.closeIn(false); return true; } if (popOff()) return true; if (top || !edOn()) return false; if (ST.place || ST.boxTool || ST.sel.length) { ST.place = null; ST.boxTool = false; ST.sel = []; bar(); return true; } setMode('view'); return true; }

  /** Started by the page (its hooks: h). */
  window.GeOdnEdit = function (h) {
    X = h; Object.defineProperty(CORE, 'HOST', { get: function () { return h.host(); } }); if (window.UIedit) { window.UIedit.copyIds = function () { return []; }; }
    var s = $('sheets'); s.addEventListener('pointerdown', down); s.addEventListener('pointermove', move); s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up); s.addEventListener('touchmove', noScroll, { passive: false }); document.addEventListener('click', click);
    document.addEventListener('change', function (e) { if (e.target && e.target.id === 'hlAny') window.UItb.tbAct('hlpick', String(e.target.value || '').toUpperCase()); }); document.addEventListener('input', function (e) { var k = e.target && e.target.getAttribute && e.target.getAttribute('data-oek'); if (!k) return; FINDP = e.target.value.trim().toUpperCase(); boxPole(k); var i = $('oePole'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); });
    var PH = phone() + '|' + small(); window.addEventListener('resize', function () { var n = phone() + '|' + small(); if (n !== PH) { PH = n; ROWK = ''; bar(); } });
    return { on: edOn, after: bar, key: key, back: back, setMode: setMode, ST: ST, photos: function (ref) { return window.UIph ? window.UIph.row(/^cab:/.test(ref) ? ref : 'enc:' + ref.replace(/:/g, '=')) : ''; }, fill: function () { if (window.UIph) window.UIph.fill(); } };
  };
})();
