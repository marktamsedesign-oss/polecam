/* G-eSAA · Splicing details · the page (part 1: state, the app, the pipeline, the parts).
   The app (window.parent.__spliceHost) gives the project (its records and cables) and keeps the work (meta.splice2: { v: 2, A, D, E, title,
   set }); the pipeline (pipe.js, SplicePipe) turns the answers into the model and the plan, the engine (splice.js) draws it. A size, a cable's
   ID, an enclosure's type, size or name is written on the project's own record or cable through the app first; what a record cannot hold
   stays in the answers. Nothing of the project is kept in this browser: only the folds (which sections are open). */
(function () {
  'use strict';
  var SP = window.Splice, AK = window.Ask, PIPE = window.SplicePipe;
  /* the engine, the Ask core and the pipeline all loaded (the website opened with no signal could miss one): else the page only says so */
  var READY = !!(SP && typeof SP.build === 'function' && AK && typeof AK.fromApp === 'function' && PIPE && typeof PIPE.open === 'function' && typeof PIPE.compute === 'function' && PIPE.enc);
  if (!READY) PIPE = { enc: {}, LEGC: [], crossings: function () { return []; } };
  var HOST = (function () { try { return window.parent !== window && window.parent.__spliceHost ? window.parent.__spliceHost : null; } catch (e) { return null; } })();
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var clone = function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); };
  var H = 297, W0 = 420;
  var phone = function () { return window.innerWidth < 900; };
  var LEGC = PIPE.LEGC;
  /* the Drawing's colours (Colour) and highlights (Highlight) */
  var COLS = SP.COLS;
  var HLS = SP.HLS; /* ((beta 7.84) in ../splice.js: an ODN's Edit has the same) */

  var ST = { P: null, A: null, D: null, set: { stage: 'plan', tube: 'lowest' }, E: { sld: {}, det: {} }, title: {}, name: '', viewOnly: '', busy: false, dirty: false, host: !!HOST,
    view: 'sld', mode: 'view', sel: [], ctx: null, model: null, logo: null, /* ((beta 7.59) the Company logo the app gave (Splice.logo), or none) */ out: {}, vb: {}, undo: [], redo: [], panel: { at: 'home' }, sheetH: 'half',
    legSel: null, join: null, flash: null, splAll: {}, showDone: false, more: false, pal: '', multi: false, panelOn: true, hover: null };

  /* ---------- the work kept by the app: after a change made here only (opening and looking write nothing), a moment after it ---------- */
  var keepT = 0, keepSaid = '';
  function payload() { return { v: 2, A: ST.A, D: ST.D, E: ST.E, title: ST.title, set: ST.set }; }
  function save() {
    clearTimeout(keepT); keepT = 0; if (!HOST || !READY || ST.viewOnly || !ST.A || !ST.dirty) return;
    ST.dirty = false; try { atRec(); } catch (e) { /* (where the points are: kept next time) */ }
    var bad = function (m) { ST.dirty = true; m = String(m || 'try again'); if (m !== keepSaid && window.UI) window.UI.toast('Not saved: ' + m, 'bad'); keepSaid = m; };
    try { Promise.resolve(HOST.save(payload())).then(function (r) { if (r === false || (r && r.ok === false)) bad(r && r.msg); else keepSaid = ''; }, function (e) { bad(e && e.message); }); }
    catch (e) { bad(e && e.message); }
  }
  function keep() { if (!HOST || ST.viewOnly || !ST.dirty) return; clearTimeout(keepT); keepT = setTimeout(save, 500); }
  /** now: the app is closing the page (Done, the phone's Back) */
  function flush() { var a = document.activeElement; if (a && (a.id === 'cidIn' || a.id === 'clegIn') && window.UIpanel) { try { a.blur(); } catch (e) { /* none */ } } save(); }

  /* ---------- a project: the app's (Ask.fromApp of its data), the work it keeps (saved2, or a v1 save upgraded) ---------- */
  function openProject(proj, saved, o) {
    o = o || {}; var s = PIPE.open(proj, saved, { stage: o.stage });
    ST.P = s.P; ST.A = s.A; ST.D = s.D; ST.set = s.set; ST.E = s.E; ST.title = s.title; ST.from = s.v;
    ST.name = String(proj.name || proj.id || ''); ST.viewOnly = String(o.viewOnly || ''); ST.seen = {};
    ST.undo = []; ST.redo = []; ST.sel = []; ST.panel = { at: 'home' }; ST.vb = {}; ST.legSel = null; ST.join = null; ST.more = false; ST.pal = ''; ST.multi = false; ST.path = null; ST.dirty = false;
    recompute();
    /* (beta 7.57, E2) edits saved before 7.57 (kept by a cable's place in the list, a connection's number): on their keys of now,
       once, by the plan as it opens (the pipeline's keysNow; kept by the app with the next change made here, as all else) */
    if (PIPE.keysNow && PIPE.keysNow(ST, ST.ctx)) ST.out = {};
    /* (beta 7.57, E15) each text box its own place (A.texts[i].at): an older project's where it is drawn now, once (kept with the next change) */
    if (PIPE.notesAt && PIPE.notesAt(ST, ST.ctx)) recompute();
    try { syncOpen(); } catch (e) { /* (as the plan lays it) */ } window.UI.render(); window.UI.fit();
  }

  /* ---------- the pipeline: the answers to the model (the Ask core, the joins, the enclosures), the model to the drawing (splice.js) ---------- */
  function recompute() {
    var ctx = PIPE.compute(ST.P, ST.A, ST.D, ST.set, { E: ST.E, title: ST.title }); /* (beta 7.57, E7: the fiber order is ST.set.lanesOff, saved) */
    ST.ctx = ctx; ST.model = ctx.model; if (ST.logo) ST.model.logo = ST.logo; /* ((beta 7.59) printed in the title block) */ ST.out = {}; ST.kmap = ctx.kmap; ST.connBy = ctx.connBy; ST.legBy = ST.connBy;
  }
  function out(v) {
    v = v || ST.view; if (ST.out[v]) return ST.out[v];
    var m = Object.assign({}, ST.model, { modelSpace: true }), r = SP.build(m, [v === 'det' ? 'detailed' : 'sld']); /* (items 78, 85: model space, its sheets' frames drawn over it, [E41] [E44]) */
    var sh = r.sheets[0], pl = (r.place && r.place[v]) || { s: 1, px: 0, py: 0 }, prims = sh.prims.filter(function (p) { return p.lay !== 'GRID' && p.part !== 'title'; }); /* (item 85: no border or title block on the canvas: the A3 view and the export have them) */
    ST.out[v] = { sheet: sh, prims: prims, place: pl, boxes: SP.partBoxes(prims), n: r.sheets.length, follow: (r.plan && r.plan.rowsFollow) || [], fold: (v === 'det' && r.plan && r.plan.detFold) || null, ms: (r.plan && r.plan.mspace && r.plan.mspace[v]) || null, auto: (r.plan && r.plan.auto && r.plan.auto[v]) || {}, picks: (r.plan && r.plan.lblPick && r.plan.lblPick[v]) || {} };
    return ST.out[v];
  }
  /* the A3 sheets as they print: the single line diagram, then the detailed drawing (a key map and grid sheets when it is large); the FTP
     (fiber termination plan) is an export of its own */
  function sheetsAll() { return SP.build(ST.model, ['sld', 'detailed']).sheets; }

  /* ---------- the app's records and cables: what the project has as the app gave it (P._base), not the page's own points and cables ---------- */
  var base = function () { return (ST.P && ST.P._base) || { records: (ST.P && ST.P.records) || [], runs: (ST.P && ST.P.runs) || [] }; };
  function appRec(id) { return !!HOST && !!id && base().records.some(function (r) { return r.id === id; }); }
  function appRun(fid) { return !!HOST && !!fid && base().runs.some(function (R) { return R.fid === fid; }); }
  function recOfApp(id) { return base().records.filter(function (r) { return r.id === id; })[0] || null; }
  function runOfApp(fid) { return base().runs.filter(function (R) { return R.fid === fid; })[0] || null; }
  function canHost(f) { return !!HOST && typeof HOST[f] === 'function'; }
  /* the record that holds a point's closure or dummy NAP: a Closure or NAP pin folded onto its pole (P.pins), else the point's own record */
  function encRec(id, t) { var pin = ((ST.P && ST.P.pins) || {})[id]; return (pin && pin[t === 'dnap' ? 'dnap' : 'closure']) || id; }
  /* (stage 40, item 156, the owner: "i have added the LCP on the drawing ... if i want to view from the splicing to the drawing it makes an error")
     the app's record Show on the map / on the Drawing goes to for a point of the page: a NAP box its pin (a NAP pin on the pole) or its pole (the
     pole's own box), a closure or dummy NAP its pin when it was put as one, else the point's own record; '' a point placed on this page only.
     (A pin is folded onto its pole here, so it is not among the page's records: P.folded has it) */
  function planRec(r) { return appRec(r) || (!!HOST && !!r && Object.prototype.hasOwnProperty.call((ST.P && ST.P.folded) || {}, r)); }
  function showRec(id) {
    if (!id) return ''; var B = ST.ctx && ST.ctx.B, p = B && B.ptBy ? B.ptBy[id] : null;
    if (p && p.type === 'nap') return p.pin && p.src && planRec(p.src) ? p.src : appRec(p.pole) ? p.pole : '';
    var t = p ? p.type : '', r = t === 'closure' || t === 'dnap' ? encRec(id, t) : id; return planRec(r) ? r : appRec(id) ? id : '';
  }
  /* a record's kind as the app reads it: a closure first, then a dummy NAP on a pole */
  function kindOfRec(r) { if (!r) return ''; if (r.closure || r.closureId) return 'closure'; return (r.element || 'Pole') === 'Pole' && (r.nap || r.napId) && /dummy/i.test((r.boq || {}).napType || '') ? 'dnap' : ''; }
  /* what the app kept out of the record (setEnclosure's overlay): the page keeps it in its answers */
  function overlaid(res, key) { return !!(res && (res.overlay || []).indexOf(key) >= 0); }
  function written(res, key) { return !!(res && res.ok !== false && (res.written || []).indexOf(key) >= 0); }

  /* ---------- the app's writes: one op each ({ k: 'odf' | 'run' | 'enc' | 'fdu', id, v }), with the op that puts it back (inv) ---------- */
  function op(k, id, v, back) { var f = { k: k, id: id, v: v }, b = { k: k, id: id, v: back }; f.inv = b; b.inv = f; return f; }
  /* (stage 38, items 146 and 147) plan: a change of the plan itself (a closure taken off, two cables made one, a closure or dummy NAP added): the
     app answers what undoes it (back), put on the op that undoes it (and the change again on the op that redoes it) */
  var CALL = { odf: 'setOdfSize', run: 'setRun', enc: 'setEnclosure', fdu: 'setFdu', plan: 'planEdit', clo: 'cloAdd' }; /* ((beta 7.59) clo: Automatic closures' Add them, its Undo and Redo) */
  function hostOne(x) {
    if (!canHost(CALL[x.k])) return Promise.resolve({ ok: false, msg: 'This G-eSAA cannot write it yet: update the app' });
    try { return Promise.resolve(HOST[CALL[x.k]](x.id, x.v)); } catch (e) { return Promise.reject(e); }
  }
  function hostSeq(list) {
    var last = null, res = [], i = 0;
    var next = function () {
      if (i >= list.length) return Promise.resolve({ ok: true, project: last, res: res });
      var x = list[i++];
      return hostOne(x).then(function (r) { if (!r || !r.ok) return { ok: false, msg: r && r.msg, cancelled: !!(r && r.cancelled), at: i - 1 }; if (r.project) last = r.project; if (r.back !== undefined && x.inv) x.inv.v = r.back; res.push(r); return next(); });
    };
    return next();
  }
  /** the ops in order; one that fails puts back those already written. { ok, project, res: [each answer], undo: [the ops that put it all back] } */
  function hostRun(ops) {
    return hostSeq(ops).then(function (r) {
      if (r.ok) { r.undo = ops.map(function (x) { return x.inv; }).reverse(); return r; }
      var back = ops.slice(0, r.at).map(function (x) { return x.inv; }).reverse();
      return (back.length ? hostSeq(back) : Promise.resolve()).then(function () { return r; }, function () { return r; });
    }).then(null, function (e) { return { ok: false, msg: (e && e.message) || 'try again' }; });
  }
  /* the project as the app has it now: the one its answer carried, else asked for */
  function fresh(proj) {
    var p = proj ? Promise.resolve(proj) : canHost('data') ? Promise.resolve(HOST.data()) : Promise.resolve(null);
    return p.then(function (d) { if (d && d.records) ST.P = AK.fromApp(d); });
  }

  /* ---------- changes, undo and redo: the answers, the page's data, the stage's settings and the drawing's edits, one step each; a write
     to the app's records goes first and is undone with it ---------- */
  var snap = function () { return JSON.stringify({ A: ST.A, D: ST.D, set: ST.set, E: ST.E, title: ST.title }); };
  function restore(s) { var o = JSON.parse(s); ST.A = o.A; ST.D = o.D; ST.set = o.set; ST.E = o.E; ST.title = o.title; ST.dirty = true; recompute(); keep(); }
  function blocked() {
    if (ST.viewOnly) { window.UI.toast('View only: ' + viewWhy() + '. Nothing is changed here.', 'bad'); return true; }
    if (ST.busy) { window.UI.toast('Saving…'); return true; }
    return false;
  }
  var viewWhy = function () { return String(ST.viewOnly || '').split(/: /)[0].replace(/\.$/, '') || 'this project'; };
  function said(opt, was) {
    var moved = legMoves(was); if (opt && opt.say) window.UI.toast(opt.say + (moved && !opt.only ? ' · ' + moved : ''), '', opt.always ? { always: true } : null); else if (moved && !(opt && opt.quiet)) window.UI.toast(moved);
  }
  /** what: its words (Undo: …); fn(res): the change to the answers (res: the app's answers to opt.host, in order); opt: { say, quiet, only,
      host: [op…] the app's writes, made first } */
  /* (Beta 7.35, item 62, the owner: "if i add a connections cable ... the canvas automatically re allign everything.. disable this and allow user
     to re arrange") the single line stays where it is: its place on the sheet kept (E.sld['@pin'], the engine's [E36]) and each symbol (and each
     word moved by hand) put back where it was after a change, unless the change itself moved it. In Edit, or once anything is arranged by hand;
     opt.keep false (Start again, All back to automatic, Fit to the sheet): as the plan puts it */
  /* (item 78, model space: "never re-layout") the detailed drawing too: E.det['@pin'] ([E41]), its boxes put back where they were */
  var VIEWS = ['sld', 'det'];
  /* (stage 31, S5: "as i add more elements on the single line diagram, the more the detailed splicing details destroys itself") once the first
     questions are answered (where the work starts, where its fibers go, how many), both drawings are kept: the detailed drawing goes through
     the same changes whether or not it is opened between them. Before that, a drawing is kept only once seen (F9); one not seen yet is laid
     out by the first answers, as the plan puts it */
  function firstDone() { var a = ST.A || {}; return !!(a.started && a.toDone && a.countDone); }
  function arranged(v) { var E = ST.E[v] || {}, sn = ST.seen || {}; return ST.mode === 'edit' || !!sn[v] || (!!(sn.sld || sn.det) && firstDone()) || Object.keys(E).some(function (k) { return k[0] === '@' || (E[k] && (E[k].dx || E[k].dy)); }); }
  /** where a cable's bundle (its oval) is on a drawing: its middle; null: not drawn */
  function cabMid(k, v) { var o = out(v).prims.filter(function (q) { return q.ov && q.part === k && q.pts; })[0]; if (!o) return null; var xs = o.pts.map(function (p) { return p[0]; }), ys = o.pts.map(function (p) { return p[1]; }); return [(Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2]; }
  function keepStart(opt) {
    if (opt.keep === false || !ST.model) return null;
    var K = { v: {} };
    VIEWS.forEach(function (v) {
      if (!(opt.keep || arranged(v))) return;
      var O = out(v); if (!O || O.n > 1 || !O.place) return;
      /* (stage 34, item 106) words moved by hand (opt.words): every other word on that drawing noted too, put back if the move would shift it */
      var wd = opt.words && v === ST.view ? /^(lbl|tag):/ : null; /* (an element's words: a cable's and its fibers' words lie along their stretch as it runs) */
      var r2 = rows2(v), sc = {}, E0 = ST.E[v] || {}, c = {}; if (r2) O.boxes.forEach(function (e, k) { if (/^sym:/.test(k)) sc[k.slice(4)] = [(e.box[0] + e.box[2]) / 2, (e.box[1] + e.box[3]) / 2]; });
      O.boxes.forEach(function (e, k) { if ((/^sym:/.test(k) && !r2) || ((/^lbl:/.test(k) || (v === 'det' && /^(clbl|len):/.test(k))) && E0[k] && (E0[k].dx || E0[k].dy)) || (wd && wd.test(k))) c[k] = [(e.box[0] + e.box[2]) / 2, (e.box[1] + e.box[3]) / 2]; });
      if (v === 'det' && ST.set.rows && !r2) Object.keys(E0).forEach(function (k) { var m = /^cab:/.test(k) && E0[k] && (E0[k].dx || E0[k].dy) ? cabMid(k, v) : null; if (m) c[k] = m; }); /* ((beta 7.70) in rows a cable's bundle is midway on its run: one moved by hand is put back where it was when a box at the run's end grows) */
      Object.keys(E0).forEach(function (k) { var b = /^lbl:(off:)?[^:]+$/.test(k) && E0[k] && (E0[k].dx || E0[k].dy) ? boxK(k, v) : null; if (b) c[k] = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }); /* ([E56] an older project's words moved as a whole; (beta 7.59) an end off the map's too, lbl:off:<pole>) */
      var ov = {}, sb = []; O.boxes.forEach(function (e, k) { if (/^sym:/.test(k)) sb.push([k, e.box]); }); /* (the boxes on each other before the change: left as they are) */
      sb.forEach(function (a, i) { sb.slice(i + 1).forEach(function (b) { if (a[1][0] < b[1][2] && a[1][2] > b[1][0] && a[1][1] < b[1][3] && a[1][3] > b[1][1]) ov[a[0] + '|' + b[0]] = ov[b[0] + '|' + a[0]] = 1; }); });
      var nc = {}; O.boxes.forEach(function (e, k) { if (/^note:/.test(k)) nc[k] = [e.box[0], e.box[3]]; }); /* ((beta 7.57, E15) each text box's top left corner) */
      var k1 = { c: c, nc: nc, was: {}, added: false, E0: JSON.stringify(E0), lh: O.picks || null, ov: ov, wd: wd, r2: r2, sc: sc }; /* ([E48] where each label is now: tried first after the change) */
      Object.keys(c).concat(Object.keys(nc)).forEach(function (k) { k1.was[k] = JSON.stringify(E0[k] || null); });
      if (!E0['@pin']) { ST.E[v] = Object.assign({}, E0, { '@pin': pinOf(O.place) }); foldIn(v, O); k1.added = true; bake(v, O.ms); k1.Eb = JSON.stringify(ST.E[v]); }
      K.v[v] = k1;
    });
    return Object.keys(K.v).length ? K : null;
  }
  /* (item 85, [E44]) placed by hand from now on. (stage 31, item 90, [E47]) the frames are not written down: kept where it is, they cover the
     drawing and follow it as it grows, until a frame is moved, hidden or added (frmBake) */
  /* ((beta 7.70, [E75]) the detailed drawing's rows as they are: kept with its place) */
  function foldIn(v, O) { if (v === 'det' && O && O.fold && !ST.E.det['@fold']) ST.E.det['@fold'] = O.fold; }
  /* ((beta 7.71) its place on the sheet; the single line's with how many sheets its rows are on, the engine's [E78]) */
  function pinOf(pl) { var p = { s: +pl.s.toFixed(5), px: +pl.px.toFixed(3), py: +pl.py.toFixed(3) }; if (pl.r > 1) p.r = pl.r; return p; }
  /* ((beta 7.71, the engine's [E76]) the detailed drawing in rows from left to right and back: the engine keeps each point where it is on its row, and lays the rows out again only
     when something no longer has its room: its boxes are not put back one by one) */
  function rows2(v) { var O = v === 'det' ? out(v) : null; return !!(O && O.fold && O.fold.v === 2); }
  function foldNow() { var O = out('det'), E = ST.E.det; if (!E || !E['@pin'] || !O || !O.fold || O.fold.v !== 2) return; if (JSON.stringify(E['@fold']) !== JSON.stringify(O.fold)) { E = ST.E.det = Object.assign({}, E); E['@fold'] = O.fold; } if (Math.abs(E['@pin'].s - O.fold.s) > 1e-4 && Math.abs(E['@pin'].px - O.place.px) < 0.5) E['@pin'] = Object.assign({}, E['@pin'], { s: +O.fold.s.toFixed(5) }); }
  function bake(v, ms) { delete ST.E[v]['@fit']; void ms; }
  /* (stage 31, item 90) the frames as they are now written down as set by hand, with the legend's and the CONNECTIONS box's places: before a
     frame is moved, hidden or a sheet added (E: the view's edits, changed in place) */
  function frmBake(v) {
    var O = out(v), ms = O && O.ms; if (!ms || !(ms.auto || ms.fit)) return false;
    var E = ST.E[v]; if (!E) E = ST.E[v] = {}; if (E['@sheets'] != null || Object.keys(E).some(function (k) { return /^frm:/.test(k); })) return false;
    var r2 = function (x) { return +(+x).toFixed(3); };
    delete E['@fit']; if (!E['@pin'] && O.place) E['@pin'] = pinOf(O.place); foldIn(v, O);
    var top = Math.max.apply(null, ms.frames.map(function (f) { return f.i; })), has = {}; E['@sheets'] = top;
    ms.frames.forEach(function (f) { has[f.i] = 1; var dx = r2(f.x - f.i * ms.fw), dy = r2(f.y); if (dx || dy) E['frm:' + f.i] = { dx: dx, dy: dy }; });
    for (var fi = 0; fi < top; fi++) if (!has[fi]) E['frm:' + fi] = { hide: true }; /* ([E49] a blank frame the app left out stays out) */
    ['legend', 'conn'].forEach(function (k) { var o = ms.off && ms.off[k]; if (o && (o[0] || o[1])) { var e = Object.assign({}, E[k]); e.dx = r2((e.dx || 0) + o[0]); e.dy = r2((e.dy || 0) + o[1]); E[k] = e; } });
    return true;
  }
  /* the pins keepStart added, taken off (a change that did nothing, or failed) */
  function unpin(K) { if (K) Object.keys(K.v).forEach(function (v) { if (K.v[v].added && ST.E[v]) { ST.E[v] = JSON.parse(K.v[v].E0); } }); }
  function keepEnd(K, before) {
    var vs = Object.keys(K.v), add = vs.filter(function (v) { return K.v[v].added; });
    if (add.length) { var cur = {}; add.forEach(function (v) { cur[v] = ST.E[v]; if (JSON.stringify(ST.E[v]) === K.v[v].Eb) ST.E[v] = JSON.parse(K.v[v].E0); }); var same = snap() === before; add.forEach(function (v) { ST.E[v] = cur[v]; }); if (same) { unpin(K); return; } } /* (the pin and the frames written down only: no change) */
    /* ([E56] stage 33, item 98) an element this change moves (its symbol's edit changed): its words go with it as they are to it, not kept where they were */
    var mv = {}; vs.forEach(function (v) { var E0 = JSON.parse(K.v[v].E0), E1 = ST.E[v] || {}, m = mv[v] = {};
      Object.keys(E0).concat(Object.keys(E1)).forEach(function (k) { if (/^sym:/.test(k) && JSON.stringify(E0[k] || null) !== JSON.stringify(E1[k] || null)) m[k.slice(4)] = 1; }); });
    /* ((stage 37, item 138) a piece of a label laid out anew by Edit text's format (its own, or its kind's: All like it): the label's other pieces
       stacked with it by the engine, not put back where they were) */
    var LAYF = ['al', 'wr', 'sp', 'ts', 'fnt', 'b'], lay = function (e) { e = e || {}; return JSON.stringify(LAYF.map(function (f) { return e[f] == null ? null : e[f]; })); }, gch = {};
    vs.forEach(function (v) { var E0 = JSON.parse(K.v[v].E0), E1 = ST.E[v] || {}, g = gch[v] = {}, f0 = E0['@fmt'] || {}, f1 = E1['@fmt'] || {}, kd = {};
      Object.keys(f0).concat(Object.keys(f1)).forEach(function (x) { if (lay(f0[x]) !== lay(f1[x])) kd[x] = 1; });
      Object.keys(E0).concat(Object.keys(E1), Object.keys(K.v[v].c)).forEach(function (k) { var gk = grpOf(k, v); if (gk && (lay(E0[k]) !== lay(E1[k]) || (SP.partKind && kd[SP.partKind(k, ptType)]))) g[gk] = 1; }); });
    var pass = function (re, w) {
      recompute();
      vs.forEach(function (v) {
        var k1 = K.v[v], O = out(v), E = ST.E[v] = Object.assign({}, ST.E[v]), s = ((E['@pin'] || {}).s) || O.place.s || 1;
        /* ((beta 7.71) in rows the engine keeps: words moved by hand go with their point where its rows were laid again) */
        var went = {}; if (k1.r2) { var cc = function (id) { var b = O.boxes.get('sym:' + id); return b ? [(b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2] : null; }; Object.keys(k1.sc).forEach(function (id) { var q = cc(id), a = k1.sc[id]; if (!q || Math.abs(q[0] - a[0]) + Math.abs(q[1] - a[1]) > 0.3) went[id] = 1; }); }
        var gone = function (k) { if (!k1.r2) return false; var a = pkOf(k, v), pc = ST.ctx.B.pieces.filter(function (p) { return p.key === (a.cab || (/^cab:/.test(k) ? k.slice(4) : '')); })[0]; return !!(went[a.id] || (pc && (went[pc.from] || went[pc.to]))); };
        Object.keys(k1.c).forEach(function (k) { if (gone(k)) return; var ww = w && k1.wd && k1.wd.test(k) && !Object.keys(mv[v]).length; if (!(re.test(k) || ww) || JSON.stringify(E[k] || null) !== k1.was[k]) return; if (/^(lbl|tag):/.test(k) && mv[v][pkOf(k, v).id]) return; if (gch[v][grpOf(k, v)]) return; var cb = /^cab:/.test(k), pc = cb ? ST.ctx.B.pieces.filter(function (p) { return p.key === k.slice(4); })[0] : null; if (cb && (!pc || mv[v][pc.from] || mv[v][pc.to])) return; /* (an end of it moved by hand: it goes with it) */ var bm = cb ? cabMid(k, v) : null, bx = cb ? bm && bm.concat(bm) : boxK(k, v); if (!bx) return;
          var dx = k1.c[k][0] - (bx[0] + bx[2]) / 2, dy = k1.c[k][1] - (bx[1] + bx[3]) / 2; if (Math.abs(dx) + Math.abs(dy) < 0.02) return;
          /* (a word the app placed ([E42]) is drawn where its own place and the app's move put it: kept, its own place is where it was, less that move) */
          var o = Object.assign({}, E[k]), mine = (o.dx || o.dy) && !o.kp, au = !(o.dx || o.dy) ? (O.auto || {})[k] || (O.auto || {})[grpOf(k, v)] || null : null; o.dx = +((o.dx || 0) + dx / s + (au ? au[0] : 0)).toFixed(3); o.dy = +((o.dy || 0) + dy / s + (au ? au[1] : 0)).toFixed(3); if (!mine) o.kp = 1; /* (stage 31, item 87: kept by the app, not moved by hand) */ E[k] = o; k1.was[k] = JSON.stringify(o); });
      });
    };
    vs.forEach(function (v) { var h = K.v[v].lh; if (h && Object.keys(h).length) ST.E[v] = Object.assign({}, ST.E[v], { '@lh': h }); }); /* (stage 31, F7) [E48] */
    pass(/^sym:/); placeNew(vs.filter(function (v) { return !K.v[v].r2; }).map(function (v) { return { v: v, c: K.v[v].c, E0: JSON.parse(K.v[v].E0) }; })); unclash(K, vs.filter(function (v) { return v === 'det' && !K.v[v].r2; })); if (vs.some(function (v) { return Object.keys(K.v[v].c).some(function (k) { return /^cab:/.test(k); }); })) pass(/^cab:/); pass(/^(lbl|clbl|len):/, true); /* ((stage 32, item 97, Q6) a cable's words moved by hand on the detailed drawing: where they were put, whatever the change lays again; their arrow follows) */
    notesBack(K, vs); if (K.v.det && K.v.det.r2) { recompute(); foldNow(); }
  }
  /* (beta 7.57, E15, the owner: "Splicing text boxes drift ~2.4 mm when another is added, ~0.6 mm when a closure is hidden") each text box put
     back where it was on the sheet (its top left corner, so new words grow to the right) after a change that did not move it itself: its own
     place (A.texts[i].at) never moves on the drawing, but the drawing's top can (a text box added above, a closure hidden), as the symbols are */
  function notesBack(K, vs) {
    vs.forEach(function (v) {
      var k1 = K.v[v], nc = (k1 && k1.nc) || {}; if (!Object.keys(nc).length) return;
      recompute(); var O = out(v), E = ST.E[v] = Object.assign({}, ST.E[v]), s = ((E['@pin'] || {}).s) || O.place.s || 1;
      Object.keys(nc).forEach(function (k) { if (JSON.stringify(E[k] || null) !== k1.was[k]) return; var bx = boxK(k, v); if (!bx) return;
        var dx = nc[k][0] - bx[0], dy = nc[k][1] - bx[3]; if (Math.abs(dx) + Math.abs(dy) < 0.02) return;
        var o = Object.assign({}, E[k]), mine = (o.dx || o.dy) && !o.kp; o.dx = +((o.dx || 0) + dx / s).toFixed(3); o.dy = +((o.dy || 0) + dy / s).toFixed(3); if (!mine) o.kp = 1; E[k] = o; });
    });
  }
  /* (stage 31, S3: a closure or an ODF grown taller with more cables, kept where it was, reaches into its neighbour) two boxes on each other:
     the one the app keeps moves clear of the other, the shorter way; one moved by hand never moves */
  function unclash(K, vs) {
    var did = false;
    vs.forEach(function (v) {
      var k1 = K.v[v]; if (!k1) return; var E0 = JSON.parse(k1.E0);
      for (var it = 0; it < 8; it++) {
        recompute(); var O = out(v); if (!O || !O.place || O.n > 1) return;
        var E = ST.E[v] = Object.assign({}, ST.E[v]), s = ((E['@pin'] || {}).s) || O.place.s || 1, m = 3 * s, mx = 24 * s, L = [], hit = null; /* (room beside it for the cables that come in: a way down past it and the end's words) */
        O.boxes.forEach(function (e, k) { if (/^sym:/.test(k)) L.push({ k: k, b: e.box }); });
        /* (moved by hand, before or by this change: never moved here; new in this change: moved first) */
        var mine = function (k) { var o = E[k] || {}, o0 = E0[k] || {}; return !!(((o.dx || o.dy) && !o.kp) || (+o.dx || 0) !== (+o0.dx || 0) && !o.kp || (+o.dy || 0) !== (+o0.dy || 0) && !o.kp); }, fresh = function (k) { return !k1.c[k]; };
        for (var i = 0; i < L.length && !hit; i++) for (var j = i + 1; j < L.length && !hit; j++) { var a0 = L[i].b, b0 = L[j].b; if (a0[0] < b0[2] - 0.2 && a0[2] > b0[0] + 0.2 && a0[1] < b0[3] - 0.2 && a0[3] > b0[1] + 0.2 && !k1.ov[L[i].k + '|' + L[j].k] && !(mine(L[i].k) && mine(L[j].k))) hit = [L[i], L[j]]; }
        if (!hit) break;
        /* (the one that moves: not one moved by hand; a new one first; else the right or lower one) */
        var ca = function (q) { return [(q.b[0] + q.b[2]) / 2, (q.b[1] + q.b[3]) / 2]; }, Q = mine(hit[1].k) || (!mine(hit[0].k) && (fresh(hit[0].k) && !fresh(hit[1].k) || fresh(hit[0].k) === fresh(hit[1].k) && ca(hit[0])[0] > ca(hit[1])[0] + 1e-6)) ? [hit[1], hit[0]] : hit;
        var a = Q[0].b, b = Q[1].b;
        /* (the shortest of the four ways that puts it on no other box; else the shortest) */
        var D = [[a[2] + mx - b[0], 0], [a[0] - mx - b[2], 0], [0, a[3] + m - b[1]], [0, a[1] - m - b[3]]].sort(function (x, y) { return Math.abs(x[0] + x[1]) - Math.abs(y[0] + y[1]); });
        var free = function (dd) { var q = [b[0] + dd[0], b[1] + dd[1], b[2] + dd[0], b[3] + dd[1]]; return L.every(function (o) { return o.k === Q[1].k || k1.ov[o.k + '|' + Q[1].k] || !(q[0] < o.b[2] - 0.2 && q[2] > o.b[0] + 0.2 && q[1] < o.b[3] - 0.2 && q[3] > o.b[1] + 0.2); }); };
        var d = D.filter(free)[0] || D[0];
        var o = Object.assign({}, E[Q[1].k]); o.dx = +((o.dx || 0) + d[0] / s).toFixed(3); o.dy = +((o.dy || 0) + d[1] / s).toFixed(3); o.kp = 1; E[Q[1].k] = o; did = true;
      }
    });
    if (did) recompute(); return did;
  }
  /* (stage 31, item 86, the owner: "allow changes but smoothly") a point new on a drawing kept where it is: placed from the point before it
     on its cables as the plan spaces them (its offset from that point in the plan's own layout), never over another box; (F13) a point put
     between two (a closure or dummy NAP on a cable): in the middle of the room between them as drawn, and only where that room is too small,
     the point after it and everything right of it move right by what is missing (their places among themselves kept), so its cables run
     straight, never back through a box. L: [{ v, c: the centres the points had (sheet mm), E0: the
     view's edits before }]; a point placed where tapped (its own move in this change) stays there */
  function placeNew(L) {
    var P = null; try { P = SP.assign(ST.model); } catch (e) { return false; } if (!P || !P.cables) return false; var did = false;
    L.forEach(function (x) { var tries = [];
      recompute(); var v = x.v, O = out(v); if (!O || !O.place) return;
      var E = ST.E[v] = Object.assign({}, ST.E[v]), s = ((E['@pin'] || {}).s) || O.place.s || 1, cen = function (k) { var e = O.boxes.get(k); return e ? [(e.box[0] + e.box[2]) / 2, (e.box[1] + e.box[3]) / 2] : null; };
      var news = []; O.boxes.forEach(function (e, k) { if (/^sym:/.test(k) && !x.c[k] && JSON.stringify(E[k] || null) === JSON.stringify(x.E0[k] || null) && !(E[k] && (E[k].dx || E[k].dy) && !E[k].kp)) news.push(k); });
      if (!news.length) return;
      var fresh = function (k) { var c = cen(k), e = E[k] || {}; return c ? [c[0] - (+e.dx || 0) * s, c[1] - (+e.dy || 0) * s] : null; };
      var cur = {}; Object.keys(x.c).forEach(function (k) { if (O.boxes.has(k)) cur[k] = x.c[k].slice(); });
      var bxOf = function (k) { var b = O.boxes.get(k).box, c = cen(k), q = cur[k] || c; return [b[0] - c[0] + q[0], b[1] - c[1] + q[1], b[2] - c[0] + q[0], b[3] - c[1] + q[1]]; };
      /* ((stage 32, Q7, item 97: "a part moved by hand is never moved again by the app") a box moved by hand stays: the room is made by the others, the
         new point finds free room) */
      var hand = function (q) { var e = (x.E0 || {})[q] || E[q]; return !!(e && (e.dx || e.dy) && !e.kp); };
      var shift = {}, mvR = function (x0, d) { Object.keys(cur).forEach(function (q) { if (cur[q][0] >= x0 && !hand(q)) { cur[q][0] += d; shift[q] = (shift[q] || 0) + d; } }); };
      news.forEach(function (k) {
        var id = k.slice(4), nb = [], c0 = cen(k), f0 = fresh(k), b0 = O.boxes.get(k).box; if (!c0 || !f0) return;
        P.cables.forEach(function (c) { var o = c.from === id ? c.to : c.to === id ? c.from : null; if (o && cur['sym:' + o] && nb.indexOf('sym:' + o) < 0) nb.push('sym:' + o); });
        var want = c0, w = b0[2] - b0[0], h = b0[3] - b0[1], m = 3 * s, at = function (p) { return [p[0] - w / 2, p[1] - h / 2, p[0] + w / 2, p[1] + h / 2]; };
        if (nb.length) {
          var lefts = nb.filter(function (q) { return fresh(q)[0] < f0[0] - 1e-6; }).sort(function (a, b) { return fresh(b)[0] - fresh(a)[0]; }), A = lefts[0] || nb[0], fa = fresh(A);
          var rights = nb.filter(function (q) { return fresh(q)[0] > f0[0] + 1e-6; }).sort(function (a, b) { return fresh(a)[0] - fresh(b)[0]; }), Bq = lefts.length ? rights[0] : null;
          if (Bq && Math.abs(cur[Bq][0] - cur[A][0]) >= Math.abs(cur[Bq][1] - cur[A][1])) {
            /* (F13, item 86: "changes only that element and its cables") between the two points it was put between, as they are drawn: in the
               middle of the room between their boxes; only where that room is too small, the point after it and everything right of it move
               right by what is missing */
            /* (the room it needs: on the detailed drawing as the plan spaces the three (its lanes jog there), on the single line its words') */
            var ba = bxOf(A), bb = bxOf(Bq), room = bb[0] - ba[2], fb = fresh(Bq), wa = ba[2] - ba[0], wb = bb[2] - bb[0];
            var need = v === 'det' ? Math.max(w + 2 * 14 * s, (fb[0] - wb / 2) - (fa[0] + wa / 2)) : w + 2 * 16 * s;
            if (room < need) { mvR(bb[0] - 0.01, need - room); bb = bxOf(Bq); }
            want = [(ba[2] + bb[0]) / 2, (cur[A][1] + cur[Bq][1]) / 2];
          } else {
            want = [cur[A][0] + f0[0] - fa[0], cur[A][1] + f0[1] - fa[1]];
            /* (the points after it on its cables: as far from it as the plan spaces them, at least) */
            rights.forEach(function (q) { var need = want[0] + fresh(q)[0] - f0[0], b = bxOf(q); if (cur[q][0] < need - 0.5) mvR(b[0] - 0.01, need - cur[q][0]); });
          }
        }
        var taken = Object.keys(cur).map(bxOf), meets = function (b) { return taken.some(function (t) { return b[0] < t[2] + m && b[2] > t[0] - m && b[1] < t[3] + m && b[3] > t[1] - m; }); }, alt = [];
        /* (the places on no other box, nearest first: the first taken; on the detailed drawing the next ones kept for roomFor) */
        if (!meets(at(want))) alt.push(want);
        for (var t = 1; t <= 8 && alt.length < 10; t++) [[0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1]].forEach(function (u) { var p = [want[0] + u[0] * t * (w + m), want[1] + u[1] * t * (h + m)]; if (alt.length < 10 && !meets(at(p))) alt.push(p); });
        var best = alt[0] || want; if (v === 'det') tries.push([k, alt.slice(1)]);
        cur[k] = best; x.c[k] = best;
        var dx = best[0] - c0[0], dy = best[1] - c0[1]; if (Math.abs(dx) + Math.abs(dy) < 0.02) return;
        var o = Object.assign({}, E[k]); o.dx = +((o.dx || 0) + dx / s).toFixed(3); o.dy = +((o.dy || 0) + dy / s).toFixed(3); o.kp = 1; E[k] = o; did = true;
      });
      Object.keys(shift).forEach(function (q) { if (!shift[q] || news.indexOf(q) >= 0) return; var o = Object.assign({}, E[q]), mine = (o.dx || o.dy) && !o.kp; o.dx = +((o.dx || 0) + shift[q] / s).toFixed(3); if (!mine) o.kp = 1; E[q] = o; x.c[q] = cur[q].slice(); did = true; });
      tries.forEach(function (tq) { if (roomFor(P, tq[0], tq[1], s)) { did = true; x.c[tq[0]] = cen2(tq[0]); } });
    });
    if (did) recompute(); return did;
  }
  /* (stage 31, S5: a closure added on the single line, placed on the detailed drawing beside a box with no room for its cables: they ran through
     that box) the lines on the detailed drawing that run through a box they neither start nor end at, counted where the point k is one of the
     two: its cables through another box, another's lines through its box */
  function crossAt(P, O, k) {
    var id = k.slice(4), mineC = {}, R = [], n = 0;
    P.cables.forEach(function (c) { if (c.from === id || c.to === id) mineC[c.key] = 1; }); /* (beta 7.57, E2: a line's cable by its own key, as its part names it) */
    O.prims.forEach(function (q) { if (q.k === 'fl' && q.lay === 'HILITE' && q.part && /^sym:/.test(q.part) && q.pts && q.pts.length === 4) { var xs = q.pts.map(function (p) { return p[0]; }), ys = q.pts.map(function (p) { return p[1]; }); R.push({ k: q.part, r: [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)] }); } });
    var near = function (p, r) { return p[0] > r[0] - 1.5 && p[0] < r[2] + 1.5 && p[1] > r[1] - 1.5 && p[1] < r[3] + 1.5; };
    var hits = function (a, b, r) { var t0 = 0, t1 = 1, dx = b[0] - a[0], dy = b[1] - a[1], ok = true;
      [[-dx, a[0] - r[0]], [dx, r[2] - a[0]], [-dy, a[1] - r[1]], [dy, r[3] - a[1]]].forEach(function (c) { if (!ok) return; var p = c[0], q = c[1]; if (p === 0) { if (q < 0) ok = false; return; } var u = q / p; if (p < 0) { if (u > t1) ok = false; else if (u > t0) t0 = u; } else { if (u < t0) ok = false; else if (u < t1) t1 = u; } });
      return ok && t1 - t0 > 1e-6; };
    O.prims.forEach(function (q) {
      if (q.k !== 'pl' || !/^FIBER/.test(q.lay || '') || q.ldr || !q.pts || q.pts.length < 2) return; var mm = q.part ? pkOf(q.part, 'det') : null; if (!mm || !(mm.kind === 'cab' || mm.kind === 'fib') || mm.cab == null) return;
      var a = q.pts[0], b = q.pts[q.pts.length - 1], own = !!mineC[mm.cab];
      R.forEach(function (x) { if (!own && x.k !== k) return; if (near(a, x.r) || near(b, x.r)) return; var sh = [x.r[0] + 0.6, x.r[1] + 0.6, x.r[2] - 0.6, x.r[3] - 0.6]; if (sh[2] <= sh[0] || sh[3] <= sh[1]) return;
        for (var i = 1; i < q.pts.length; i++) if (hits(q.pts[i - 1], q.pts[i], sh)) { n++; break; } });
    });
    return n;
  }
  function cen2(k) { var e = out('det').boxes.get(k); return e ? [(e.box[0] + e.box[2]) / 2, (e.box[1] + e.box[3]) / 2] : null; }
  /* a point placed on the detailed drawing whose lines run through a box: the next free places tried, nearest first (at most 8), the one where
     fewest do kept (the drawing built for each: its cables routed as they will be) */
  function roomFor(P, k, alt, s) {
    if (!alt.length) return false; recompute(); var O = out('det'); if (!O || !O.boxes.has(k)) return false;
    var n0 = crossAt(P, O, k); if (!n0) return false;
    var c0 = cen2(k), o0 = ST.E.det[k] || {}, best = null, bn = n0;
    for (var i = 0; i < alt.length && i < 8 && bn; i++) {
      var o = Object.assign({}, o0); o.dx = +((+o0.dx || 0) + (alt[i][0] - c0[0]) / s).toFixed(3); o.dy = +((+o0.dy || 0) + (alt[i][1] - c0[1]) / s).toFixed(3); o.kp = 1;
      ST.E.det = Object.assign({}, ST.E.det); ST.E.det[k] = o; recompute(); var n = crossAt(P, out('det'), k); if (n < bn) { bn = n; best = o; }
    }
    ST.E.det = Object.assign({}, ST.E.det); ST.E.det[k] = best || o0; recompute(); return !!best;
  }
  /* (stage 31, item 86, the owner: "this both must synchronize with each other") a point moved by hand on the single line moves on the detailed
     drawing too, as far as the detailed drawing's spacing makes it (its own moves there kept on top); before: the snapshot before the change */
  function mirror(before) {
    try {
      var EB = JSON.parse(before).E || {}, E0 = EB.sld || {}, D = [];
      /* (a point the change itself moved is the user's now, though the app had kept it: its kp let go, on either drawing) */
      VIEWS.forEach(function (v) { var Ev = ST.E[v] || {}, Eb = EB[v] || {}; Object.keys(Ev).forEach(function (k) { var b = Ev[k], a = Eb[k] || {}; if (/^sym:/.test(k) && b && b.kp && ((+b.dx || 0) !== (+a.dx || 0) || (+b.dy || 0) !== (+a.dy || 0))) { var o = Object.assign({}, b); delete o.kp; ST.E[v] = Object.assign({}, ST.E[v]); ST.E[v][k] = o; } }); });
      var E1 = ST.E.sld || {};
      Object.keys(E1).concat(Object.keys(E0)).forEach(function (k) { if (!/^sym:/.test(k) || D.some(function (d) { return d[0] === k; })) return; var a = E0[k] || {}, b = E1[k] || {}, dx = (+b.dx || 0) - (+a.dx || 0), dy = (+b.dy || 0) - (+a.dy || 0); if (Math.abs(dx) + Math.abs(dy) > 1e-6 && !b.pl) D.push([k, dx, dy]); }); /* (a point placed where tapped: placed on the detailed drawing by its neighbours, placeNew) */
      if (!D.length) return; var A = ST.out.sld, B = ST.out.det; if (!A || !B || !A.place || !B.place) return;
      var sa = A.place.s || 1, sb = B.place.s || 1, pa = [], pb = [];
      A.boxes.forEach(function (e, k) { if (/^sym:/.test(k) && B.boxes.has(k)) { var f = B.boxes.get(k).box; pa.push([(e.box[0] + e.box[2]) / 2 / sa, (e.box[1] + e.box[3]) / 2 / sa]); pb.push([(f[0] + f[2]) / 2 / sb, (f[1] + f[3]) / 2 / sb]); } });
      var span = function (Lp, i) { var lo = Infinity, hi = -Infinity; Lp.forEach(function (q) { lo = Math.min(lo, q[i]); hi = Math.max(hi, q[i]); }); return hi - lo; };
      var rx = span(pa, 0) > 1 ? span(pb, 0) / span(pa, 0) : 2, ry = span(pa, 1) > 1 ? span(pb, 1) / span(pa, 1) : rx;
      var E = ST.E.det = Object.assign({}, ST.E.det);
      /* (never onto another box there: where the scaled move would land on one, a little further the same way) */
      var taken = [], m = 3 * sb; B.boxes.forEach(function (e, k) { if (/^sym:/.test(k) && !D.some(function (d) { return d[0] === k; })) taken.push(e.box); });
      var close = false, hit = function (b, g) { g = g == null ? m : g; return taken.some(function (t) { return b[0] < t[2] + g && b[2] > t[0] - g && b[1] < t[3] + g && b[3] > t[1] - g; }); };
      D.forEach(function (d) { if (!B.boxes.has(d[0])) return; var b0 = B.boxes.get(d[0]).box, mx = d[1] * rx * sb, my = d[2] * ry * sb, w = b0[2] - b0[0], h = b0[3] - b0[1], at = function (x, y) { return [b0[0] + x, b0[1] + y, b0[2] + x, b0[3] + y]; };
        if (hit(at(mx, my))) { var L = Math.hypot(mx, my) || 1, ux = mx / L, uy = my / L, st = (Math.abs(ux) * (w + m) + Math.abs(uy) * (h + m)) / 2; for (var t = 1; t <= 16; t++) { var x = mx + ux * st * t, y = my + uy * st * t; if (!hit(at(x, y))) { mx = x; my = y; break; } } }
        if (hit(at(mx, my), 14 * sb)) close = true; taken.push(at(mx, my)); var o = Object.assign({}, E[d[0]]); delete o.kp; o.dx = +((o.dx || 0) + mx / sb).toFixed(3); o.dy = +((o.dy || 0) + my / sb).toFixed(3); E[d[0]] = o; });
      /* (beta 7.71: a box grows as its cables come in on another side of it: one that grew onto its neighbour a little further on, up or down as it went) */
      for (var g = 0; close && g < 4; g++) { recompute(); var O2 = out('det'), did = false; D.forEach(function (d) { var e = O2.boxes.get(d[0]); if (!e) return; var b = e.box, dn = d[2] < 0, by = 0;
        O2.boxes.forEach(function (f, k) { if (k === d[0] || !/^sym:/.test(k)) return; var t = f.box; if (b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]) by = Math.max(by, dn ? b[3] - t[1] : t[3] - b[1]); });
        if (by) { var o = Object.assign({}, ST.E.det[d[0]]); o.dy = +((o.dy || 0) + (dn ? -1 : 1) * (by + m) / sb).toFixed(3); ST.E.det = Object.assign({}, ST.E.det); ST.E.det[d[0]] = o; did = true; } }); if (!did) break; }
    } catch (e) { /* (the single line's move stands) */ }
  }
  /* (stage 31, item 86, the As-Plan: "sync with the As-Plan as well") where each point is on a drawing kept where it is (E[view]['@at'], sheet
     mm), written when the work is saved; opened again after the survey changed (a closure added, moved or removed, a cable re-routed): each
     point put back there, a new one beside its neighbours, one removed gone; never a reshuffle */
  function atRec() {
    VIEWS.forEach(function (v) { var E = ST.E[v]; if (!E || !E['@pin']) return; if (rows2(v)) { delete E['@at']; foldNow(); return; } var O = out(v); if (!O) return; var at = {}; O.boxes.forEach(function (e, k) { if (/^sym:/.test(k)) at[k] = [+((e.box[0] + e.box[2]) / 2).toFixed(2), +((e.box[1] + e.box[3]) / 2).toFixed(2)]; }); E['@at'] = at; });
  }
  function syncOpen() {
    var L = [];
    VIEWS.forEach(function (v) {
      var E = ST.E[v]; if (!E || !E['@pin'] || !E['@at'] || rows2(v)) return; var O = out(v); if (!O || !O.place) return; var s = E['@pin'].s || O.place.s || 1, at = E['@at'], E2 = ST.E[v] = Object.assign({}, E), n = 0;
      Object.keys(at).forEach(function (k) { var e = O.boxes.get(k); if (!e) return; var dx = at[k][0] - (e.box[0] + e.box[2]) / 2, dy = at[k][1] - (e.box[1] + e.box[3]) / 2; if (Math.abs(dx) + Math.abs(dy) < 0.05) return;
        var o = Object.assign({}, E2[k]), mine = (o.dx || o.dy) && !o.kp; o.dx = +((o.dx || 0) + dx / s).toFixed(3); o.dy = +((o.dy || 0) + dy / s).toFixed(3); if (!mine) o.kp = 1; E2[k] = o; n++; });
      L.push({ v: v, c: at, E0: E2 });
    });
    if (!L.length) return; recompute(); placeNew(L);
  }
  /* (beta 7.57, E15, the owner: "Splicing text boxes drift ~2.4 mm when another is added") a text box just added (or copied) given its own place
     where it is drawn (its offset by putAt, Add here, in it), in the same step: then another added or a closure hidden never moves it */
  function notesNow() { if (!PIPE.noteFree || !PIPE.noteFree(ST.A)) return; recompute(); PIPE.notesAt(ST, ST.ctx); }
  function change(what, fn, opt) {
    opt = opt || {};
    if (blocked()) { window.UI.render(); return false; }
    if (opt.host && opt.host.length) return hostChange(what, fn, opt);
    var before = snap(), was = legSnapshot(), K = keepStart(opt);
    fn([]); notesNow(); mirror(before); if (K) keepEnd(K, before); var after = snap(); if (after === before) { window.UI.render(); return false; }
    ST.undo.push({ s: before, what: what }); if (ST.undo.length > 80) ST.undo.shift(); ST.redo = [];
    ST.dirty = true; recompute(); keep(); window.UI.render(); said(opt, was);
    return true;
  }
  function hostChange(what, fn, opt) {
    var before = snap(), was = legSnapshot(), ops = opt.host, K = keepStart(opt);
    ST.busy = true; window.UI.render();
    var fail = function (m) { unpin(K); ST.busy = false; window.UI.render(); window.UI.toast('Not saved: ' + (m || 'try again'), 'bad'); };
    hostRun(ops).then(function (r) {
      if (!r.ok) { unpin(K); ST.busy = false; window.UI.render(); if (!r.cancelled) window.UI.toast(r.msg || 'Not saved. Try again.', 'bad'); return; }
      return fresh(r.project).then(function () {
        ST.busy = false; fn(r.res || []); notesNow(); mirror(before); if (K) keepEnd(K, before);
        ST.undo.push({ s: before, what: what, run: r.undo, back: ops }); if (ST.undo.length > 80) ST.undo.shift(); ST.redo = [];
        if (opt.look) { recompute(); window.UI.render(); said(opt, was); return; } /* ((beta 7.61, E) a step the app took on its own records as the page opened: Undo takes it back; the splicing work is not saved for it (opening and looking writes nothing) */
        ST.dirty = true; recompute(); keep(); window.UI.render(); said(opt, was);
      });
    }).then(null, function (e) { fail(e && e.message); });
    return true;
  }
  function step(from, to, word) {
    if (!from.length || blocked()) return; var u = from.pop(), now = snap();
    var done = function () { to.push({ s: now, what: u.what, run: u.back, back: u.run }); restore(u.s); window.UI.render(); window.UI.toast(word + u.what); };
    if (!u.run || !u.run.length) { done(); return; }
    ST.busy = true; window.UI.render();
    hostRun(u.run).then(function (r) {
      if (!r.ok) { ST.busy = false; from.push(u); window.UI.render(); if (!r.cancelled) window.UI.toast((word === 'Undone: ' ? 'Not undone: ' : 'Not redone: ') + (r.msg || 'try again'), 'bad'); return; }
      return fresh(r.project).then(function () { ST.busy = false; done(); });
    }).then(null, function (e) { ST.busy = false; window.UI.render(); window.UI.toast('Not done: ' + ((e && e.message) || 'try again'), 'bad'); });
  }
  /** (beta 8.0) The last step taken back without a word, as if it had not been taken (the first tap of a double-tap: porttest.js). false: there is none, or it changed the app's records too. */
  function takeBack() { var u = ST.undo[ST.undo.length - 1]; if (!u || u.run || blocked()) return false; ST.undo.pop(); restore(u.s); window.UI.render(); return true; }
  function undo() { step(ST.undo, ST.redo, 'Undone: '); }
  function redo() { step(ST.redo, ST.undo, 'Redone: '); }
  /* what an answer did to the fibers: said at once (a leg moved to other fibers, or short of them) */
  function legSnapshot() { var o = {}; ((ST.ctx && ST.ctx.J && ST.ctx.J.conns) || []).forEach(function (c) { o[c.key] = c.pieces.map(function (p) { return SP.fmtRanges(p.list, 'F'); }).join('|') + '>' + c.end; }); return o; }
  function legMoves(was) {
    var say = [], now = legSnapshot(), n0 = Object.keys(was).length, n1 = Object.keys(now).length;
    if (n1 > n0) say.push((n1 - n0 === 1 ? 'a new connection' : (n1 - n0) + ' new connections') + ': ' + ST.ctx.J.conns.filter(function (c) { return !(c.key in was); }).map(function (c) { return c.label + ' → ' + ptName(c.end); }).join(', '));
    else if (n1 < n0) say.push(n0 - n1 === 1 ? 'one connection less' : (n0 - n1) + ' connections less');
    return say.join(' · ');
  }
  var cap1 = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); };

  /* ---------- names: points, cables, legs, parts ---------- */
  var B = function () { return ST.ctx.B; };
  function ptName(id) { return AK.nameOf(B(), ST.A, id) || id; }
  function ptType(id) { if (String(id).indexOf('off:') === 0) return 'site'; var p = B().ptBy[id]; return p ? p.type : ''; }
  /* (stage 31, item 86, the owner: "sync with the As-Plan as well") the points added only on this page (A.canvas), when the project has an
     As-Plan (its surveyed cables, Route's RUNs): a quiet mark on the drawing and one row in the count's list; on a blank canvas nothing is marked */
  function notPlan() { var cvr = (((ST.A || {}).canvas) || {}).recs || [], by = (ST.ctx && ST.ctx.B && B().ptBy) || {}, ET = (ST.A || {}).encType || {};
    /* (stage 37, item 141) and a closure put here where cables meet on the plan with no closure */
    var mk = Object.keys(ET).filter(function (id) { return ET[id] && ET[id].from === 'pole' && by[id] && by[id].type === 'closure' && !cvr.some(function (r) { return r.id === id; }); });
    if ((!cvr.length && !mk.length) || !((ST.P || {}).runs || []).length) return []; return cvr.filter(function (r) { return r.element !== 'ODF' && by[r.id]; }).map(function (r) { return r.id; }).concat(mk); }
  function ptSt(id) { var p = B().ptBy[id]; return p ? p.status : 'existing'; }
  /* (stage 37, item 141) a point's page: a closure's splice panel (enc:), where cables meet with no closure on the plan (meet:), else its ports (fdu:) */
  function pageOf(id) { var t = ptType(id); return (t === 'closure' ? 'enc:' : t === 'meet' ? 'meet:' : t === 'nap' ? 'nap:' : 'fdu:') + id; } /* ((stage 39, item 149) a NAP box: nap:) */
  function encWord(id) { var t = ptType(id), n = ptName(id), bp = B().ptBy[id]; if (bp && bp.bypass) return 'Bypass site ' + n; return t === 'closure' ? 'Closure ' + n : t === 'meet' ? 'Cables meet at ' + n : t === 'nap' ? (/NAP|LCP/i.test(n) ? '' : bp.lcp ? 'LCP ' : 'NAP box ') + n : t === 'dnap' ? (dnUse(id) === 'closure' ? 'Dummy NAP ' : 'Small cell ') + n : n; }
  /* a dummy NAP no fiber ends on and with no ODF ports given splices, like a closure (Beta 7.33, the owner: "just remove splicing only") */
  function dnUse(id) { return ST.ctx ? PIPE.enc.dnUse({ A: ST.A, ctx: ST.ctx }, id) : ''; }
  function encKind(id) { var t = ptType(id), bp = B().ptBy[id]; if (bp && bp.bypass) return 'a site not in the build · ODF1 to ODF2 by patch cords'; return t === 'closure' ? (ptSt(id) === 'existing' ? 'existing closure' : 'proposed closure') : t === 'meet' ? 'no closure on the plan: no fiber goes on' : t === 'nap' ? (ptSt(id) === 'existing' ? 'existing ' : 'new ') + bp.kind + ' · ' + (bp.n > 1 ? bp.n + ' splitters 1:' + bp.ratio : 'splitter 1:' + bp.ratio) + ' · on ' + (bp.at || 'its pole') : t === 'dnap' ? (ptSt(id) === 'existing' ? 'existing dummy NAP' : 'new dummy NAP') : (ptSt(id) === 'existing' ? 'existing homing · ODF' : 'new site · ODF'); }
  function cabOf(key) { return (ST.ctx.cab || {})[key] || null; }
  /* (stage 35, item 125) a cable's size in words with its placement: 72C new AE, 72C existing UG (none when not known) */
  function cabSz(c) { return c ? c.size + 'C ' + (c.status === 'existing' ? 'existing' : 'new') + (c.meth ? ' ' + c.meth : '') : ''; }
  function shortCab(key) { var c = cabOf(key); return c ? cabSz(c) + ' ' + ptName(c.from) + '–' + ptName(c.to) : key; }
  function cabTitle(key) { var c = cabOf(key); return c ? (c.name || 'TBF') + ' · ' + cabSz(c) : 'Cable'; }
  function runOf(fid) { return (ST.P.runs || []).filter(function (r) { return r.fid === fid; })[0] || null; }
  function piecesOf(fid) { return B().pieces.filter(function (p) { return p.fid === fid; }); }
  /* a cable's ID and an existing cable's leg as the drawings print them: typed here, else its RUN's own (SplicePipe.cidMaps) */
  function cidOf(fid) { return String((((ST.ctx && ST.ctx.cids) || {}).cid || {})[fid] || ''); }
  function clegOf(fid) { return String((((ST.ctx && ST.ctx.cids) || {}).cleg || {})[fid] || ''); }
  /* [E56] (stage 33, items 98 and 102) a point's words in pieces (lbl:<id>:n its name, :r its record, :c<leg> a connection's line, :u<n> a future
     cable's note) and a cable's fibers' words at a point, a line per connection (fib:<k>:<id>:<leg>): the group a piece is of ('lbl:<id>',
     'fib:<k>:<id>'), else null */
  /* (beta 7.57, E2: a part's key is read in one place, the engine's partParse; a cable is named by its own key, fib:<cable's key>|<id>|<piece>) */
  function pkOf(key, view) { return SP.partParse(key, view || ST.view); }
  function grpOf(key, view) { var a = pkOf(key, view); return a.kind === 'lbl' && a.pc != null ? 'lbl:' + a.id : a.kind === 'fib' && a.pc != null && (view || ST.view) !== 'det' ? SP.partKey.fibS(a.cab, a.id) : null; }
  /* the connections a piece's line holds (its prims' cn), as the drawing has them */
  function connIn(key, view) { var O = out(view), L = []; if (!O) return L; O.prims.forEach(function (q) { if (q.part === key && q.cn) [].concat(q.cn).forEach(function (c) { c = String(c); if (L.indexOf(c) < 0) L.push(c); }); }); return L; }
  /* a part's box, or a group's (its pieces' together); null: not on the drawing */
  function boxK(key, view) {
    var O = out(view); if (!O) return null; var e = O.boxes.get(key); if (e) return e.box;
    var a = pkOf(key, view); if (!((a.kind === 'lbl' && a.pc == null) || (a.kind === 'fib' && a.id != null && a.pc == null && (view || ST.view) !== 'det'))) return null;
    var U = null; O.boxes.forEach(function (e2, k2) { if (grpOf(k2, view) !== key) return; var b = e2.box; U = U ? [Math.min(U[0], b[0]), Math.min(U[1], b[1]), Math.max(U[2], b[2]), Math.max(U[3], b[3])] : b.slice(); });
    return U;
  }
  /* a part's words and what the bar may do with it */
  function partInfo(key, view) {
    view = view || ST.view; var a = pkOf(key, view), kd = a.kind, o = { key: key, kind: kd, name: '', sub: '', can: { move: 1, size: 1, turn: 1, color: 1, hl: 1, hide: 1, text: 0, order: 1 } };
    if (kd === 'sym') { o.enc = a.id; o.name = encWord(a.id); o.sub = view === 'det' ? 'its box' : 'its symbol'; }
    else if (kd === 'lbl') { o.enc = a.id; o.name = encWord(a.id); o.sub = a.pc === 'n' ? 'its name' : a.pc === 'r' ? 'its details' : /^c/.test(a.pc || '') ? 'a connection\'s line' : /^u/.test(a.pc || '') ? 'its future cable' : a.pc === 'pn' ? 'its port notes' : 'its words'; o.can.text = 1; if (/^c/.test(a.pc || '')) o.conn = connIn(key, view); } /* ([E56] a piece of its words) */
    else if (kd === 'tag') { o.enc = a.id; o.name = encWord(a.id); o.sub = 'its As-Built tag'; o.can.text = 1; }
    else if (kd === 'cab') { o.cab = a.cab; o.name = 'Cable ' + cabTitle(o.cab); o.sub = view === 'det' ? 'its bundle of fibers' : 'its line'; o.can.size = 0; o.can.turn = 0; } /* (stage 32, item 92: moved, it is drawn again between its ends; sized or turned it would come off them) */
    else if (kd === 'clbl') { o.cab = a.cab; o.name = 'Cable ' + cabTitle(o.cab); o.sub = 'its words'; o.can.text = 1; }
    else if (kd === 'len') { o.cab = a.cab; o.name = 'Cable ' + cabTitle(o.cab); o.sub = 'its length'; o.can.text = 1; }
    else if (kd === 'fib' && view !== 'det') { o.cab = a.cab; o.enc = a.id; o.name = 'Fibers at ' + encWord(a.id); o.sub = shortCab(o.cab); o.can.text = 1; o.conn = connIn(key, view); if (o.conn.length === 1 && ST.connBy && ST.connBy[o.conn[0]]) o.sub += ' · ' + ST.connBy[o.conn[0]].label; } /* ([E56] a line per connection) */
    /* (stage 31, F1b) a fiber, a splice or a port row of the detailed drawing never moves on its own (its element moves, its fibers with it) */
    else if (kd === 'fib') { o.cab = a.cab; o.name = 'Fiber F' + a.f; o.sub = shortCab(o.cab); o.fiber = +a.f; o.can.move = 0; }
    else if (kd === 'spl') { o.enc = a.id; o.cab = a.cab; o.name = 'Splice at ' + encWord(a.id); o.sub = 'F' + a.f + ' of ' + shortCab(o.cab); o.can.move = 0; }
    else if (kd === 'port') { o.enc = a.id; o.name = 'Port P' + a.f; o.sub = encWord(a.id); o.can.text = 1; o.can.move = 0; }
    else if (kd === 'legend') { o.name = 'Legend'; o.sub = 'the key to the symbols'; o.can.turn = 0; }
    else if (kd === 'conn') { o.name = 'Connections'; o.sub = 'one row per leg'; o.can.turn = 0; }
    else if (kd === 'frm') { var fo = ((out(ST.view) || {}).ms || {}).frames || [], fj = fo.map(function (f) { return f.i; }).indexOf(+a.id); o.name = 'Sheet ' + ((fj >= 0 ? fj : +a.id) + 1); o.sub = 'what is inside it prints on a sheet of its own'; o.can = { move: 1, size: 0, turn: 0, color: 0, hl: 0, hide: 1, text: 0, order: 0 }; }
    else if (kd === 'title') { o.name = 'Title block'; o.sub = 'and the frame'; o.can = { move: 0, size: 0, turn: 0, color: 1, hl: 0, hide: 0, text: 1, order: 0 }; }
    else if (kd === 'note') { o.name = 'Text box'; o.sub = 'your words on the drawing'; o.can.text = 1; }
    else { o.name = key; }
    return o;
  }
  /* what a part's tap opens in View, and the bar's Splicing ›: an enclosure, an ODF, a cable */
  function routeOf(key, view) {
    var p = partInfo(key, view);
    if (p.conn && p.conn.length === 1 && ST.connBy && ST.connBy[p.conn[0]]) return 'con:' + p.conn[0]; /* ([E56] a connection's own line: its page) */
    if (p.enc) return pageOf(p.enc); /* (a dummy NAP: its page has its splicing too) */
    if (p.cab) { var c = cabOf(p.cab); return c ? 'cab:' + c.fid : ''; }
    if (p.kind === 'conn' || p.kind === 'legend') return 'home';
    if (p.kind === 'title') return 'title';
    return '';
  }

  /* ---------- a section folded to one line (its summary, a chevron), each fold remembered in this browser; a help text behind an (i) ---------- */
  var FKEY = 'gesaa-splice-folds', FOLD = (function () { try { return JSON.parse(localStorage.getItem(FKEY) || '{}') || {}; } catch (e) { return {}; } })(), UNFOLD = false;
  function isOpen(key, def) { return UNFOLD || (FOLD[key] != null ? !!FOLD[key] : !!def); }
  function setOpen(key, on) { FOLD[key] = on ? 1 : 0; try { localStorage.setItem(FKEY, JSON.stringify(FOLD)); } catch (e) { /* kept for this visit */ } }
  var CHEV = '<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2.5 7.5 6 4 9.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /** a folded section: its head (a title, a one-line summary, the chevron; a tap opens or closes it), its body when open. o: { id, cls, side: html beside the head } */
  function fold(key, title, sum, body, def, o) {
    o = o || {}; var on = isOpen(key, def);
    return '<section class="fsec' + (on ? ' open' : '') + (o.cls ? ' ' + o.cls : '') + '" data-fsec="' + esc(key) + '"><div class="fhrow"><button type="button" class="fhd" data-fold="' + esc(key) + '" aria-expanded="' + on + '"' + (o.id ? ' id="' + o.id + '"' : '') + ' title="' + (on ? 'Fold' : 'Open') + ': ' + esc(String(title).replace(/<[^>]+>/g, '')) + '">' +
      '<span class="ft">' + title + '</span>' + (sum ? '<span class="fs">' + sum + '</span>' : '') + CHEV + '</button>' + (o.side || '') + '</div>' + (on ? '<div class="fbody">' + body + '</div>' : '') + '</section>';
  }
  /** an (i): its text in a popover. label: what it is about (its title / aria-label) */
  /* (stage 33, item 101) an (i) is a tip: on an element's page only with ⋯ › Show tips (its "!" and Key stay) */
  function info(html, label, o) { o = o || {}; return '<span class="ibw' + (o.txt ? '' : ' tipi') + '"><button type="button" class="ib' + (o.cls ? ' ' + o.cls : '') + '" data-pop="1" aria-expanded="false" aria-label="' + esc(label || 'About this') + '" title="' + esc(label || 'About this') + '">' + (o.txt || 'i') + '</button><span class="poptx" hidden' + (o.id ? ' id="' + o.id + '"' : '') + '>' + html + '</span></span>'; }
  window.UIcore = { notPlan: notPlan, frmBake: frmBake, READY: READY, ST: ST, HOST: HOST, PIPE: PIPE, isOpen: isOpen, setOpen: setOpen, fold: fold, info: info, CHEV: CHEV, unfold: function (on) { UNFOLD = !!on; }, foldsKept: function () { return Object.assign({}, FOLD); }, $: $, esc: esc, clone: clone, H: H, W0: W0, phone: phone, LEGC: LEGC, COLS: COLS, HLS: HLS, SP: SP, AK: AK,
    keep: keep, flush: flush, save: save, openProject: openProject, recompute: recompute, out: out, sheetsAll: sheetsAll, change: change, undo: undo, redo: redo, takeBack: takeBack, cap1: cap1, viewWhy: viewWhy,
    op: op, canHost: canHost, appRec: appRec, appRun: appRun, recOfApp: recOfApp, runOfApp: runOfApp, encRec: encRec, showRec: showRec, planRec: planRec, kindOfRec: kindOfRec, overlaid: overlaid, written: written,
    ptName: ptName, ptType: ptType, pageOf: pageOf, ptSt: ptSt, encWord: encWord, encKind: encKind, dnUse: dnUse, cabOf: cabOf, shortCab: shortCab, cabSz: cabSz, cabTitle: cabTitle, runOf: runOf, piecesOf: piecesOf, cidOf: cidOf, clegOf: clegOf,
    partInfo: partInfo, routeOf: routeOf, snap: snap, boxK: boxK, grpOf: grpOf, pkOf: pkOf };
})();
