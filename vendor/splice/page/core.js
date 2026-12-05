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
  var COLS = [[0, 'As the plan', ''], [1, 'Red', '#e03131'], [2, 'Yellow', '#f2c500'], [3, 'Green', '#2b8a3e'], [4, 'Cyan', '#0aa5c8'], [5, 'Blue', '#1f5fd6'], [6, 'Magenta', '#c2255c'], [7, 'Black', '#111111'], [8, 'Grey', '#7a8691']];
  var HLS = [['#FFFF00', 'Yellow'], ['#FFF3A0', 'Light yellow'], ['#C8F7C5', 'Light green'], ['#CDE8FF', 'Light blue'], ['#FFD1E8', 'Pink'], ['#FFD8A8', 'Light orange'], ['#FFFFFF', 'White']];

  var ST = { P: null, A: null, D: null, set: { stage: 'plan', tube: 'lowest' }, E: { sld: {}, det: {} }, title: {}, name: '', viewOnly: '', busy: false, dirty: false, host: !!HOST,
    view: 'sld', mode: 'view', sel: [], ctx: null, model: null, out: {}, vb: {}, undo: [], redo: [], panel: { at: 'home' }, sheetH: 'half',
    legSel: null, join: null, flash: null, splAll: {}, showDone: false, more: false, pal: '', multi: false, panelOn: true, hover: null };

  /* ---------- the work kept by the app: after a change made here only (opening and looking write nothing), a moment after it ---------- */
  var keepT = 0, keepSaid = '';
  function payload() { return { v: 2, A: ST.A, D: ST.D, E: ST.E, title: ST.title, set: ST.set }; }
  function save() {
    clearTimeout(keepT); keepT = 0; if (!HOST || !READY || ST.viewOnly || !ST.A || !ST.dirty) return;
    ST.dirty = false;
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
    ST.name = String(proj.name || proj.id || ''); ST.viewOnly = String(o.viewOnly || '');
    ST.undo = []; ST.redo = []; ST.sel = []; ST.panel = { at: 'home' }; ST.vb = {}; ST.legSel = null; ST.join = null; ST.more = false; ST.pal = ''; ST.multi = false; ST.path = null; ST.dirty = false;
    recompute(); window.UI.render(); window.UI.fit();
  }

  /* ---------- the pipeline: the answers to the model (the Ask core, the joins, the enclosures), the model to the drawing (splice.js) ---------- */
  function recompute() {
    var ctx = PIPE.compute(ST.P, ST.A, ST.D, ST.set, { E: ST.E, title: ST.title, lanesOff: ST.lanesOff });
    ST.ctx = ctx; ST.model = ctx.model; ST.out = {}; ST.kmap = ctx.kmap; ST.connBy = ctx.connBy; ST.legBy = ST.connBy;
  }
  function out(v) {
    v = v || ST.view; if (ST.out[v]) return ST.out[v];
    var m = Object.assign({}, ST.model, { modelSpace: true }), r = SP.build(m, [v === 'det' ? 'detailed' : 'sld']); /* (items 78, 85: model space, its sheets' frames drawn over it, [E41] [E44]) */
    var sh = r.sheets[0], pl = (r.place && r.place[v]) || { s: 1, px: 0, py: 0 }, prims = sh.prims.filter(function (p) { return p.lay !== 'GRID' && p.part !== 'title'; }); /* (item 85: no border or title block on the canvas: the A3 view and the export have them) */
    ST.out[v] = { sheet: sh, prims: prims, place: pl, boxes: SP.partBoxes(prims), n: r.sheets.length, follow: (r.plan && r.plan.rowsFollow) || [], ms: (r.plan && r.plan.mspace && r.plan.mspace[v]) || null, auto: (r.plan && r.plan.auto && r.plan.auto[v]) || {} };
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
  /* a record's kind as the app reads it: a closure first, then a dummy NAP on a pole */
  function kindOfRec(r) { if (!r) return ''; if (r.closure || r.closureId) return 'closure'; return (r.element || 'Pole') === 'Pole' && (r.nap || r.napId) && /dummy/i.test((r.boq || {}).napType || '') ? 'dnap' : ''; }
  /* what the app kept out of the record (setEnclosure's overlay): the page keeps it in its answers */
  function overlaid(res, key) { return !!(res && (res.overlay || []).indexOf(key) >= 0); }
  function written(res, key) { return !!(res && res.ok !== false && (res.written || []).indexOf(key) >= 0); }

  /* ---------- the app's writes: one op each ({ k: 'odf' | 'run' | 'enc' | 'fdu', id, v }), with the op that puts it back (inv) ---------- */
  function op(k, id, v, back) { var f = { k: k, id: id, v: v }, b = { k: k, id: id, v: back }; f.inv = b; b.inv = f; return f; }
  var CALL = { odf: 'setOdfSize', run: 'setRun', enc: 'setEnclosure', fdu: 'setFdu' };
  function hostOne(x) {
    if (!canHost(CALL[x.k])) return Promise.resolve({ ok: false, msg: 'This G-eSAA cannot write it yet: update the app' });
    try { return Promise.resolve(HOST[CALL[x.k]](x.id, x.v)); } catch (e) { return Promise.reject(e); }
  }
  function hostSeq(list) {
    var last = null, res = [], i = 0;
    var next = function () {
      if (i >= list.length) return Promise.resolve({ ok: true, project: last, res: res });
      var x = list[i++];
      return hostOne(x).then(function (r) { if (!r || !r.ok) return { ok: false, msg: r && r.msg, cancelled: !!(r && r.cancelled), at: i - 1 }; if (r.project) last = r.project; res.push(r); return next(); });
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
    var moved = legMoves(was); if (opt && opt.say) window.UI.toast(opt.say + (moved && !opt.only ? ' · ' + moved : '')); else if (moved && !(opt && opt.quiet)) window.UI.toast(moved);
  }
  /** what: its words (Undo: …); fn(res): the change to the answers (res: the app's answers to opt.host, in order); opt: { say, quiet, only,
      host: [op…] the app's writes, made first } */
  /* (Beta 7.35, item 62, the owner: "if i add a connections cable ... the canvas automatically re allign everything.. disable this and allow user
     to re arrange") the single line stays where it is: its place on the sheet kept (E.sld['@pin'], the engine's [E36]) and each symbol (and each
     word moved by hand) put back where it was after a change, unless the change itself moved it. In Edit, or once anything is arranged by hand;
     opt.keep false (Start again, All back to automatic, Fit to the sheet): as the plan puts it */
  /* (item 78, model space: "never re-layout") the detailed drawing too: E.det['@pin'] ([E41]), its boxes put back where they were */
  var VIEWS = ['sld', 'det'];
  function arranged(v) { var E = ST.E[v] || {}; return ST.mode === 'edit' || Object.keys(E).some(function (k) { return k[0] === '@' || (E[k] && (E[k].dx || E[k].dy)); }); }
  function keepStart(opt) {
    if (opt.keep === false || !ST.model) return null;
    var K = { v: {} };
    VIEWS.forEach(function (v) {
      if (!(opt.keep || arranged(v))) return;
      var O = out(v); if (!O || O.n > 1 || !O.place) return;
      var E0 = ST.E[v] || {}, c = {}; O.boxes.forEach(function (e, k) { if (/^sym:/.test(k) || (/^lbl:/.test(k) && E0[k] && (E0[k].dx || E0[k].dy))) c[k] = [(e.box[0] + e.box[2]) / 2, (e.box[1] + e.box[3]) / 2]; });
      var k1 = { c: c, was: {}, added: false, E0: JSON.stringify(E0) };
      Object.keys(c).forEach(function (k) { k1.was[k] = JSON.stringify(E0[k] || null); });
      if (!E0['@pin']) { ST.E[v] = Object.assign({}, E0, { '@pin': { s: +O.place.s.toFixed(5), px: +O.place.px.toFixed(3), py: +O.place.py.toFixed(3) } }); k1.added = true; bake(v, O.ms); k1.Eb = JSON.stringify(ST.E[v]); }
      K.v[v] = k1;
    });
    return Object.keys(K.v).length ? K : null;
  }
  /* (item 85, [E44]) placed by hand from now on: the frames the fit gave and its moves of the legend and the CONNECTIONS box written down */
  function bake(v, ms) {
    var E = ST.E[v]; if (!ms || !ms.fit) { delete E['@fit']; return; }
    var r2 = function (x) { return +(+x).toFixed(3); };
    Object.keys(E).forEach(function (k) { if (/^frm:/.test(k)) delete E[k]; }); delete E['@fit'];
    E['@sheets'] = ms.frames.length - 1;
    ms.frames.forEach(function (f) { var dx = r2(f.x - f.i * ms.fw), dy = r2(f.y); if (dx || dy) E['frm:' + f.i] = { dx: dx, dy: dy }; });
    ['legend', 'conn'].forEach(function (k) { var o = ms.off && ms.off[k]; if (o && (o[0] || o[1])) { var e = Object.assign({}, E[k]); e.dx = r2((e.dx || 0) + o[0]); e.dy = r2((e.dy || 0) + o[1]); E[k] = e; } });
  }
  /* the pins keepStart added, taken off (a change that did nothing, or failed) */
  function unpin(K) { if (K) Object.keys(K.v).forEach(function (v) { if (K.v[v].added && ST.E[v]) { ST.E[v] = JSON.parse(K.v[v].E0); } }); }
  function keepEnd(K, before) {
    var vs = Object.keys(K.v), add = vs.filter(function (v) { return K.v[v].added; });
    if (add.length) { var cur = {}; add.forEach(function (v) { cur[v] = ST.E[v]; if (JSON.stringify(ST.E[v]) === K.v[v].Eb) ST.E[v] = JSON.parse(K.v[v].E0); }); var same = snap() === before; add.forEach(function (v) { ST.E[v] = cur[v]; }); if (same) { unpin(K); return; } } /* (the pin and the frames written down only: no change) */
    var pass = function (re) {
      recompute();
      vs.forEach(function (v) {
        var k1 = K.v[v], O = out(v), E = ST.E[v] = Object.assign({}, ST.E[v]), s = ((E['@pin'] || {}).s) || O.place.s || 1;
        Object.keys(k1.c).forEach(function (k) { if (!re.test(k) || JSON.stringify(E[k] || null) !== k1.was[k]) return; var e = O.boxes.get(k); if (!e) return;
          var dx = k1.c[k][0] - (e.box[0] + e.box[2]) / 2, dy = k1.c[k][1] - (e.box[1] + e.box[3]) / 2; if (Math.abs(dx) + Math.abs(dy) < 0.02) return;
          var o = Object.assign({}, E[k]); o.dx = +((o.dx || 0) + dx / s).toFixed(3); o.dy = +((o.dy || 0) + dy / s).toFixed(3); E[k] = o; k1.was[k] = JSON.stringify(o); });
      });
    };
    pass(/^sym:/); pass(/^lbl:/);
  }
  function change(what, fn, opt) {
    opt = opt || {};
    if (blocked()) { window.UI.render(); return false; }
    if (opt.host && opt.host.length) return hostChange(what, fn, opt);
    var before = snap(), was = legSnapshot(), K = keepStart(opt);
    fn([]); if (K) keepEnd(K, before); var after = snap(); if (after === before) { window.UI.render(); return false; }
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
        ST.busy = false; fn(r.res || []); if (K) keepEnd(K, before);
        ST.undo.push({ s: before, what: what, run: r.undo, back: ops }); if (ST.undo.length > 80) ST.undo.shift(); ST.redo = [];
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
  function ptSt(id) { var p = B().ptBy[id]; return p ? p.status : 'existing'; }
  function encWord(id) { var t = ptType(id), n = ptName(id), bp = B().ptBy[id]; if (bp && bp.bypass) return 'Bypass site ' + n; return t === 'closure' ? 'Closure ' + n : t === 'dnap' ? (dnUse(id) === 'closure' ? 'Dummy NAP ' : 'Small cell ') + n : n; }
  /* a dummy NAP no fiber ends on and with no ODF ports given splices, like a closure (Beta 7.33, the owner: "just remove splicing only") */
  function dnUse(id) { return ST.ctx ? PIPE.enc.dnUse({ A: ST.A, ctx: ST.ctx }, id) : ''; }
  function encKind(id) { var t = ptType(id), bp = B().ptBy[id]; if (bp && bp.bypass) return 'a site not in the build · ODF1 to ODF2 by patch cords'; return t === 'closure' ? (ptSt(id) === 'existing' ? 'existing closure' : 'proposed closure') : t === 'dnap' ? (ptSt(id) === 'existing' ? 'existing dummy NAP' : 'new dummy NAP') : (ptSt(id) === 'existing' ? 'existing homing · ODF' : 'new site · ODF'); }
  function cabOf(key) { return (ST.ctx.cab || {})[key] || null; }
  function shortCab(key) { var c = cabOf(key); return c ? c.size + 'C ' + (c.status === 'existing' ? 'existing' : 'new') + ' ' + ptName(c.from) + '–' + ptName(c.to) : key; }
  function cabTitle(key) { var c = cabOf(key); return c ? (c.name || 'TBF') + ' · ' + c.size + 'C ' + (c.status === 'existing' ? 'existing' : 'new') : 'Cable'; }
  function runOf(fid) { return (ST.P.runs || []).filter(function (r) { return r.fid === fid; })[0] || null; }
  function piecesOf(fid) { return B().pieces.filter(function (p) { return p.fid === fid; }); }
  /* a cable's ID and an existing cable's leg as the drawings print them: typed here, else its RUN's own (SplicePipe.cidMaps) */
  function cidOf(fid) { return String((((ST.ctx && ST.ctx.cids) || {}).cid || {})[fid] || ''); }
  function clegOf(fid) { return String((((ST.ctx && ST.ctx.cids) || {}).cleg || {})[fid] || ''); }
  /* a part's words and what the bar may do with it */
  function partInfo(key, view) {
    view = view || ST.view; var a = String(key).split(':'), kd = a[0], o = { key: key, kind: kd, name: '', sub: '', can: { move: 1, size: 1, turn: 1, color: 1, hl: 1, hide: 1, text: 0, order: 1 } };
    var ck = function (k) { return view === 'det' ? ST.kmap[k] : k; };
    if (kd === 'sym') { o.enc = a[1]; o.name = encWord(a[1]); o.sub = view === 'det' ? 'its box' : 'its symbol'; }
    else if (kd === 'lbl') { o.enc = a[1]; o.name = encWord(a[1]); o.sub = 'its words'; o.can.text = 1; }
    else if (kd === 'tag') { o.enc = a[1]; o.name = encWord(a[1]); o.sub = 'its As-Built tag'; o.can.text = 1; }
    else if (kd === 'cab') { o.cab = view === 'det' ? ST.kmap[a[1]] : a.slice(1).join(':'); o.name = 'Cable ' + cabTitle(o.cab); o.sub = view === 'det' ? 'its bundle of fibers' : 'its line'; }
    else if (kd === 'clbl') { o.cab = view === 'det' ? ST.kmap[a[1]] : a.slice(1).join(':'); o.name = 'Cable ' + cabTitle(o.cab); o.sub = 'its words'; o.can.text = 1; }
    else if (kd === 'len') { o.cab = ST.kmap[a[1]]; o.name = 'Cable ' + cabTitle(o.cab); o.sub = 'its length'; o.can.text = 1; }
    else if (kd === 'fib' && view !== 'det') { o.cab = ck(a[1]); o.enc = a[2]; o.name = 'Fibers at ' + encWord(a[2]); o.sub = shortCab(o.cab); o.can.text = 1; }
    else if (kd === 'fib') { o.cab = ST.kmap[a[1]]; o.name = 'Fiber F' + a[2]; o.sub = shortCab(o.cab); o.fiber = +a[2]; }
    else if (kd === 'spl') { o.enc = a[1]; o.cab = ST.kmap[a[2]]; o.name = 'Splice at ' + encWord(a[1]); o.sub = 'F' + a[3] + ' of ' + shortCab(o.cab); }
    else if (kd === 'port') { o.enc = a[1]; o.name = 'Port P' + a[2]; o.sub = encWord(a[1]); o.can.text = 1; }
    else if (kd === 'legend') { o.name = 'Legend'; o.sub = 'the key to the symbols'; o.can.turn = 0; }
    else if (kd === 'conn') { o.name = 'Connections'; o.sub = 'one row per leg'; o.can.turn = 0; }
    else if (kd === 'frm') { o.name = 'Sheet ' + (+a[1] + 1); o.sub = 'what is inside it prints on a sheet of its own'; o.can = { move: 1, size: 0, turn: 0, color: 0, hl: 0, hide: 1, text: 0, order: 0 }; }
    else if (kd === 'title') { o.name = 'Title block'; o.sub = 'and the frame'; o.can = { move: 0, size: 0, turn: 0, color: 1, hl: 0, hide: 0, text: 1, order: 0 }; }
    else if (kd === 'note') { o.name = 'Text box'; o.sub = 'your words on the drawing'; o.can.text = 1; }
    else { o.name = key; }
    return o;
  }
  /* what a part's tap opens in View, and the bar's Splicing ›: an enclosure, an ODF, a cable */
  function routeOf(key, view) {
    var p = partInfo(key, view);
    if (p.enc) { var t = ptType(p.enc); return t === 'closure' ? 'enc:' + p.enc : 'fdu:' + p.enc; } /* (a dummy NAP: its page has its splicing too) */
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
  function info(html, label, o) { o = o || {}; return '<span class="ibw"><button type="button" class="ib' + (o.cls ? ' ' + o.cls : '') + '" data-pop="1" aria-expanded="false" aria-label="' + esc(label || 'About this') + '" title="' + esc(label || 'About this') + '">' + (o.txt || 'i') + '</button><span class="poptx" hidden' + (o.id ? ' id="' + o.id + '"' : '') + '>' + html + '</span></span>'; }
  window.UIcore = { READY: READY, ST: ST, HOST: HOST, PIPE: PIPE, isOpen: isOpen, setOpen: setOpen, fold: fold, info: info, CHEV: CHEV, unfold: function (on) { UNFOLD = !!on; }, foldsKept: function () { return Object.assign({}, FOLD); }, $: $, esc: esc, clone: clone, H: H, W0: W0, phone: phone, LEGC: LEGC, COLS: COLS, HLS: HLS, SP: SP, AK: AK,
    keep: keep, flush: flush, save: save, openProject: openProject, recompute: recompute, out: out, sheetsAll: sheetsAll, change: change, undo: undo, redo: redo, cap1: cap1, viewWhy: viewWhy,
    op: op, canHost: canHost, appRec: appRec, appRun: appRun, recOfApp: recOfApp, runOfApp: runOfApp, encRec: encRec, kindOfRec: kindOfRec, overlaid: overlaid, written: written,
    ptName: ptName, ptType: ptType, ptSt: ptSt, encWord: encWord, encKind: encKind, dnUse: dnUse, cabOf: cabOf, shortCab: shortCab, cabTitle: cabTitle, runOf: runOf, piecesOf: piecesOf, cidOf: cidOf, clegOf: clegOf,
    partInfo: partInfo, routeOf: routeOf, snap: snap };
})();
