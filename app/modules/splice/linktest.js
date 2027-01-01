/* G-eSAA · CORE and ACCESS splicing · the loss budget of a connection, and its test: OTDR and power meter (beta 7.86, the owner, 30 Dec 2026: "On the Access ODF, allow also to add a OPM and OTDR Test on either ODF ports of both ends since it is
   connected, then we can assume that the result is the same so the app just copy the input from one end to the another with note where it came from. add also budget loss for access and core"). Rules only, no page and no app in it: the ODF's page
   (page/odftest.js) shows them, the engine's fiber termination plan reads the same readings. ODN projects have their own (modules/odn/loss.js); the values are the same test form's.
     The readings are kept as before 7.86, per port: A.read['<point>|<port>'] = { otdr: '1.25 km' | '1032 m', opm: '0.42 dB' | '-18.2 dBm', date }. A reading typed at one end is the other end's too (at()), said with the port it came from. A
     reading typed there itself stays there. The splices changed: a port reads from the port that is at its other end now.
     The budget: the cable (dB/km × its length) + a splice at each closure on the way + the connectors (one at each ODF; two more for each patch cord on the way) + the termination. A.loss: a project's own values, only what differs. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GeLinkTest = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* (no splitter on the way; 1310 nm, the wavelength with the most loss in a kilometer, unless the project says another; ref: the light source's level, for a meter that shows dBm) */
  var RATES = { wl: 1310, a1310: 0.35, a1490: 0.29, a1550: 0.25, splice: 0.15, coup: 0.25, term: 0.6, ref: null }, WAVES = [1310, 1490, 1550];
  var NAMES = { a1310: 'Cable, 1310 nm, a km', a1490: 'Cable, 1490 nm, a km', a1550: 'Cable, 1550 nm, a km', splice: 'A splice', coup: 'A connector', term: 'Termination', ref: 'Light source, dBm' };
  var num = function (v) { if (v === '' || v == null) return null; var n = typeof v === 'number' ? v : parseFloat(String(v).replace(/,/g, '.').replace(/\u2212|\u2013/g, '-')); return isFinite(n) ? n : null; };
  var rnd = function (v, d) { var k = Math.pow(10, d); return Math.round(v * k) / k; };
  function rates(o) { var R = {}; Object.keys(RATES).forEach(function (k) { var v = o ? num(o[k]) : null; R[k] = k === 'wl' ? (WAVES.indexOf(v) >= 0 ? v : RATES.wl) : k === 'ref' ? (v != null && Math.abs(v) <= 60 ? v : null) : v != null && Math.abs(v) <= 60 ? Math.abs(v) : RATES[k]; }); return R; }
  /** What a project keeps of them: only what differs; null: nothing. */
  function ratesOwn(R) { var o = {}; Object.keys(RATES).forEach(function (k) { if (R[k] != null && R[k] !== RATES[k]) o[k] = R[k]; }); return Object.keys(o).length ? o : null; }
  /** A reading as typed: { v, u }. */
  function parse(t) { var m = /^\s*([-\u2212]?[0-9]*[.,]?[0-9]+)\s*([a-zA-Z]*)/.exec(String(t == null ? '' : t)); return m ? { v: num(m[1]), u: m[2] || '' } : { v: null, u: '' }; }
  /** An OTDR reading in km (no unit: km). */
  function kmOf(t) { var p = parse(t); return p.v == null || p.v < 0 ? null : /^m$/i.test(p.u) ? rnd(p.v / 1000, 6) : p.v; }
  /** The budget of a way { km (null: a cable with no length yet), splices, patches }: { ok, why, km, kmBy: 'route' | 'otdr', rows: [{ k, n, rate, db }], db (minus) }. otdr: the length read by OTDR, used in place of the route's. */
  function budget(w, R, otdr) {
    var km = otdr != null ? otdr : w.km, c = 2 + 2 * (w.patches || 0), row = function (k, r, n) { return { k: k, n: n, rate: r, db: n == null ? null : rnd(-r * n, 6) }; }, L = [row('att', R['a' + R.wl], km), row('splice', R.splice, w.splices || 0), row('coup', R.coup, c), row('term', R.term, 1)];
    return { ok: km != null, why: km == null ? 'A cable on its way has no length yet: type the length read by OTDR.' : '', km: km, kmBy: otdr != null ? 'otdr' : 'route', wl: R.wl, rows: L, db: km == null ? null : rnd(L.reduce(function (t, x) { return t + x.db; }, 0), 3) };
  }
  /** What a power meter reading says: { v (minus; as read), un (1: dB, the loss itself; 0: dBm), la: the loss (minus) or null, need: dBm and no light source level }. A number typed with no minus (a phone's number keys have none) is taken with it. */
  function loss(t, R) { var p = parse(t); if (p.v == null) return null; var un = /^dbm$/i.test(p.u) ? 0 : 1, v = rnd(-Math.abs(p.v), 3); return { v: v, un: un, la: un ? v : R.ref == null ? null : rnd(v - R.ref, 3), need: !un && R.ref == null }; }
  var over = function (la, db) { return la != null && db != null && la < db - 0.0005; };

  /* ---- the readings of a port and of the port at its other end ---- */
  /* (each port keeps only what was typed there (e: 1) or, for the connection's first port, on the connection's page; what the other end has is read from it, never kept twice: so no copy is ever out of date) */
  /** The reading of a port as it is used: { otdr, opm, date, fo, fp: that value is the other end's, from: the port at the other end when any is, e: typed at a port, at: the port it was typed at }, or null. */
  function at(R, key, far) {
    var o = (R || {})[key] || null, q = far ? (R || {})[far] || null : null, r = { otdr: (o && o.otdr) || '', opm: (o && o.opm) || '', date: (o && o.date) || '', fo: false, fp: false, from: '', e: !!(o && o.e) };
    if (q && !r.otdr && q.otdr) { r.otdr = q.otdr; r.fo = true; } if (q && !r.opm && q.opm) { r.opm = q.opm; r.fp = true; } if (r.fo || r.fp) { r.from = far; if (!(o && (o.otdr || o.opm))) { r.date = q.date || r.date; r.e = !!q.e; } } return r.otdr || r.opm || r.date ? r : null;
  }
  var empty = function (r) { return !r || !(r.otdr || r.opm); };
  /** What is typed at a port: { o, p, date } (null: as it is; '': taken off). e: typed at the port itself. The readings with it; what it is given stays. */
  function put(R0, key, t, e) { var R = Object.assign({}, R0), w = R[key] || {}, n = { date: t.date != null ? t.date : w.date || '', otdr: t.o != null ? t.o : w.otdr || '', opm: t.p != null ? t.p : w.opm || '' }; if (e || w.e) n.e = 1; if (empty(n) && (e || w.e || !n.date)) delete R[key]; else R[key] = n; return R; }
  /** A connection's readings in one line of its record (A.ctest): the highest loss and the longest length read, the last date. */
  function sum(L) { var d = '', o = null, p = null; L.forEach(function (r) { if (!r) return; if (r.date > d) d = r.date; var k = kmOf(r.otdr); if (k != null && (!o || k > o.k)) o = { k: k, t: r.otdr }; var q = parse(r.opm); if (q.v != null && (!p || Math.abs(q.v) > p.v)) p = { v: Math.abs(q.v), t: r.opm, u: q.u }; }); return d || o || p ? { date: d, loss: p && !/^dbm$/i.test(p.u) ? p.v : null, otdr: o ? o.t : false, opm: p ? p.t : '' } : null; }
  var dB = function (v) { return v == null ? '–' : (v < 0 ? '−' : '') + Math.abs(v).toFixed(2) + ' dB'; };

  /** The workbook: each port of each connection, from its start to its end. T: [{ no, name, a, b, rows: [{ pa, pb, f, r (at()), fromName }], w (the way) }]; o: A.loss; w: { name, built }. */
  function sheets(T, o, w) {
    var R = rates(o), bd = { left: 'thin', right: 'thin', top: 'thin', bottom: 'thin', color: 'FFB0B7BD' }, hd = { font: { b: 1, sz: 9 }, fill: 'FFDDE2E6', border: bd, align: { h: 'center', v: 'center', wrap: 1 } }, ce = function (h, f, c, b) { return { font: { sz: 9, b: b ? 1 : 0, color: c || undefined }, border: bd, align: { h: h || 'center', v: 'center', wrap: 1 }, fmt: f || undefined, numFmt: f || undefined }; };
    var H = ['Connection', 'From', 'Port', 'To', 'Port', 'Fiber', 'Length, km', 'Length by', 'Splices', 'Connectors', 'Loss budget, dB', 'OTDR', 'OPM', 'Loss read, dB', 'Result', 'Date', 'Read at'], rows = [[{ v: 'LOSS BUDGET, OTDR AND POWER METER RESULTS', s: { font: { b: 1, sz: 13 } } }], [{ v: String(w.name || '') + (w.built ? ' (As-Built)' : ' (As-Plan)') + ', ' + R.wl + ' nm', s: { font: { sz: 10 } } }], [], H.map(function (t) { return { v: t, s: hd }; })];
    T.forEach(function (x) { x.rows.forEach(function (q) { var r = q.r, b = budget(x.w, R, r ? kmOf(r.otdr) : null), l = r ? loss(r.opm, R) : null, bad = !x.free && l && over(l.la, b.db), res = x.free ? (l && l.need ? 'No light source level' : r && !empty(r) ? 'Read' : 'Files only') : !l ? (r && r.otdr ? 'Length read' : 'Not read yet') : l.need ? 'No light source level' : b.db == null ? b.why : bad ? 'Over the budget' : 'Within the budget';
      rows.push([[x.name, 'left'], [x.a, 'left'], [q.pa == null ? '' : 'P' + q.pa], [x.b, 'left'], [q.pb == null ? '' : 'P' + q.pb], [q.f == null ? '' : 'F' + q.f], [b.km == null ? '' : b.km, '', '0.000'], [b.km == null ? '' : b.kmBy === 'otdr' ? 'OTDR' : 'Route'], [x.free ? '' : x.w.splices], [x.free ? '' : 2 + 2 * (x.w.patches || 0)], [x.free || b.db == null ? '' : b.db, '', '0.000'], [r ? r.otdr || '' : ''], [r ? r.opm || '' : ''], [l && l.la != null ? l.la : '', '', '0.000'], [res, 'left', '', bad ? 'FFC92A2A' : '', bad], [r ? r.date || '' : ''], [(q.at || '') + (q.files ? (q.at ? ' · ' : '') + q.files + (q.files > 1 ? ' files' : ' file') : ''), 'left']].map(function (c) { var y = { s: ce(c[1], c[2], c[3], c[4]) }; if (c[0] !== '') y.v = c[0]; return y; })); }); });
    rows.push([], [{ v: 'Loss budget: the cable, a splice at each closure on the way, the connectors (one at each ODF, two for each patch cord) and the termination. The two ports of a connection are one light path: a reading typed at one end is the other end’s too, and Read at says where it was taken.', s: { font: { sz: 9 } } }]);
    return [{ name: 'Loss and tests', cols: [14, 22, 7, 22, 7, 7, 9, 9, 8, 10, 11, 11, 11, 11, 20, 11, 24], rows: rows, heights: [20, 14, 6, 28], freezeRow: 4, page: { paper: 9, orientation: 'landscape', fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.4 } } }];
  }
  return { RATES: RATES, WAVES: WAVES, NAMES: NAMES, num: num, rates: rates, ratesOwn: ratesOwn, parse: parse, kmOf: kmOf, budget: budget, loss: loss, over: over, at: at, put: put, empty: empty, sum: sum, dB: dB, sheets: sheets };
});
