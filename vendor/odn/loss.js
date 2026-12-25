/* (beta 7.74, the owner's photos 8 and 9: "on this part, can we set the port budget loss of each NAP? … this is essential both for planning stage and asbuilt for
   reference/comparison") The loss budget of each NAP of an ODN project, and its power meter test: worked out here, with no screen and no app in it. The ODN splicing
   page, its Excel file and the tests use the same file (window.GeOdnLoss, module.exports in Node). CORE and ACCESS never use it.
     The budget is the test form's own sum: the cable (dB/km × its length) + the splices + the splitters + the coupler + the termination.
     - The length is the light's way on the route, from the ODF to the NAP, its loops with it; the length measured by OTDR when it is typed.
     - The splices are those on that way, one by one (B: vendor/odn/spl.js plan), or a number set by hand.
     - RATES: the form's values, in dB, as losses (written with a minus); a project's own in meta.odn.loss.
     A NAP's own (record.opm[its box's slot]): { km: the OTDR length, sp: the splices, ref: the reference level (dBm), t: { port: [trial 1, trial 2] } (dBm), slot (the
     ODF's), rem, by, byd (its date), wit, witd, ph: { port: the id of its photo } }. What is not there was not typed: nothing is filled in as measured. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GeOdnLoss = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var RATES = { wl: 1490, a1310: 0.35, a1490: 0.29, a1550: 0.25, splice: 0.15, s4: 7.2, s8: 10.8, s16: 13.9, s32: 16.7, coup: 0.25, term: 0.6 }, WAVES = [1310, 1490, 1550];
  var NAMES = { a1310: 'Cable, 1310 nm', a1490: 'Cable, 1490 nm', a1550: 'Cable, 1550 nm', splice: 'A splice', s4: 'Splitter 1:4', s8: 'Splitter 1:8', s16: 'Splitter 1:16', s32: 'Splitter 1:32', coup: 'Coupler', term: 'Termination' };
  var num = function (v) { if (v === '' || v == null) return null; var n = typeof v === 'number' ? v : parseFloat(String(v).replace(/,/g, '.').replace(/\u2212|\u2013/g, '-')); return isFinite(n) ? n : null; };
  var rnd = function (v, d) { var k = Math.pow(10, d); return Math.round(v * k) / k; };
  /** The project's rates: the form's, with what it has of its own (o: meta.odn.loss). */
  function rates(o) { var R = {}; Object.keys(RATES).forEach(function (k) { var v = o ? num(o[k]) : null; R[k] = k === 'wl' ? (WAVES.indexOf(v) >= 0 ? v : RATES.wl) : v != null && Math.abs(v) <= 60 ? Math.abs(v) : RATES[k]; }); return R; }
  /** What a project keeps of them: only what differs from the form's; null: nothing. */
  function ratesOwn(R) { var o = {}; Object.keys(RATES).forEach(function (k) { if (R[k] != null && R[k] !== RATES[k]) o[k] = R[k]; }); return Object.keys(o).length ? o : null; }

  /** The light's way from the ODF to a NAP: { ok, why, lcp, out, port (the ODF's), m (metres; null: a span has no length), splices: [{ id: the place, t }], split: [4, 16] }. */
  function trace(B, key) {
    var z = B.nap[key], q = z && z.from[0], l = q && B.lcp[q.lcp], o = l && l.outs[q.out], S = [], m = 0, cn = function (f) { return (B.cab[f] || {}).name || ''; }, no = function (t) { return { ok: false, why: t, lcp: l ? l.key : '', out: q ? q.out : 0, port: 0, m: null, splices: [], split: [] }; };
    if (!z) return no('It is not on the plan.'); if (!q) return no('No output of a 1:4 feeds it yet.'); if (!l.feed.ok) return no(l.name + ' has no feed: ' + l.feed.why + '.'); if (!o.here && !o.path.length) return no('No cable reaches it from ' + l.name + '.');
    var go = function (w) { var c = B.cab[w.fid], a = Math.min(w.i0, w.i1), b = Math.max(w.i0, w.i1), d = b > a ? B.len(c, a, b) : 0; m = d == null || m == null ? null : m + d; (c.runJoins || []).filter(function (i) { return i > a && i < b; }).forEach(function (i) { S.push({ id: c.ids[i], t: c.ug && c.ug.i === i ? 'the UG cable onto ' + c.name : c.name + ', joined' }); }); };
    l.feed.path.forEach(function (w, i) { if (i) S.push({ id: B.cab[w.fid].ids[0], t: cn(l.feed.path[i - 1].fid) + ' onto ' + cn(w.fid) }); go(w); });
    if (l.i > 0 || !B.cab[l.fid].up) S.push({ id: l.pole, t: 'into the 1:4 of ' + l.name }); else S[S.length - 1].t += ', into the 1:4 of ' + l.name;
    if (o.here) S.push({ id: l.pole, t: 'output ' + q.out + ' into its own splitter' });
    else { S.push({ id: l.pole, t: 'output ' + q.out + ' onto ' + cn(o.path[0].fid) }); o.path.forEach(function (w, i) { if (i) S.push({ id: B.cab[o.path[0].back ? o.path[0].fid : w.fid].ids[0], t: cn(o.path[i - 1].fid) + ' onto ' + cn(w.fid) }); go(w); }); S.push({ id: z.pole, t: 'into its splitter' }); }
    return { ok: true, why: '', lcp: l.key, out: q.out, port: l.feed.port, m: m, splices: S, split: [4, z.size / (z.split || 1) > 8 ? 16 : 8] };
  }
  /** Its loss budget: { ok, why, tr (trace), km, kmBy: 'route' | 'otdr' | '', n (splices), nBy: 'plan' | 'hand', wl, rows: [{ k, rate, n, db }], db (minus) }. R: rates(); h: its own (record.opm). */
  function budget(B, key, R, h) {
    var tr = trace(B, key), k0 = h ? num(h.km) : null, n0 = h ? num(h.sp) : null, km = k0 != null && k0 >= 0 ? k0 : tr.ok && tr.m != null ? rnd(tr.m / 1000, 3) : null, n = n0 != null && n0 >= 0 ? n0 : tr.splices.length, c = { 4: 0, 8: 0, 16: 0, 32: 0 }; tr.split.forEach(function (x) { c[x]++; });
    var row = function (k, r, x) { return { k: k, rate: r, n: x, db: x == null ? null : rnd(-r * x, 6) }; }, rows = [row('att', R['a' + R.wl], km), row('splice', R.splice, n), row('s4', R.s4, c[4]), row('s8', R.s8, c[8]), row('s16', R.s16, c[16]), row('s32', R.s32, c[32]), row('coup', R.coup, 1), row('term', R.term, 1)];
    var ok = tr.ok && km != null; return { ok: ok, why: tr.ok ? (km == null ? 'A span on its way has no length yet.' : '') : tr.why, tr: tr, km: km, kmBy: k0 != null && k0 >= 0 ? 'otdr' : km != null ? 'route' : '', n: n, nBy: n0 != null && n0 >= 0 ? 'hand' : 'plan', wl: R.wl, rows: rows, db: ok ? rnd(rows.reduce(function (t, x) { return t + x.db; }, 0), 3) : null };
  }
  /** A trial as typed: a reading at a NAP is always under 0 dBm, so one typed without its minus (a phone's number keys have none) is taken with it. */
  function trial(v) { var n = num(v); return n == null ? null : rnd(n > 0 ? -n : n, 3); }
  /** What was read: { ref, rows: [{ p, a, b, avg, la, over }] for each port, n (ports read), avg (of La), worst: { p, la } | null, over: [the ports past the budget] }. db: the budget. */
  function read(h, ports, db) {
    h = h || {}; var ref = num(h.ref), T = h.t || {}, rows = [], n = 0, sum = 0, worst = null, over = [];
    for (var p = 1; p <= ports; p++) { var t = T[p] || [], a = trial(t[0]), b = trial(t[1]), L = [a, b].filter(function (x) { return x != null; }), avg = L.length ? rnd(L.reduce(function (s, x) { return s + x; }, 0) / L.length, 5) : null, la = avg != null && ref != null ? rnd(avg - ref, 5) : null, o = la != null && db != null && la < db - 0.0005;
      if (avg != null) n++; if (la != null) { sum += la; if (!worst || la < worst.la) worst = { p: p, la: la }; } if (o) over.push(p); rows.push({ p: p, a: a, b: b, avg: avg, la: la, over: o }); }
    var k = rows.filter(function (r) { return r.la != null; }).length; return { ref: ref, rows: rows, n: n, avg: k ? rnd(sum / k, 5) : null, worst: worst, over: over };
  }
  /** Every NAP in order: [{ key, z, l, b: budget, r: read, plan: the As-Plan's { km, n, db } | null }]. own: { key: record.opm's }. */
  function table(B, o, own, plan) {
    var R = rates(o); return B.naps.slice().sort(function (a, b) { return String(a.id || '\uffff').localeCompare(String(b.id || '\uffff'), 'en', { numeric: true }); }).map(function (z) { var h = (own || {})[z.key] || null, b = budget(B, z.key, R, h); return { key: z.key, z: z, l: B.lcp[b.tr.lcp] || null, b: b, r: read(h, z.size, b.db), h: h || {}, plan: (plan || {})[z.key] || null }; });
  }
  /** What an As-Built keeps of its As-Plan's budgets, by the NAP's box: { key: [km, splices, dB] }. */
  function keep(B, o, own) { var K = {}; table(B, o, own).forEach(function (x) { if (x.b.ok) K[x.key] = [x.b.km, x.b.n, x.b.db]; }); return K; }
  var planOf = function (a) { return Array.isArray(a) ? { km: a[0], n: a[1], db: a[2] } : null; };

  /* ---- the Excel file: a summary, then a sheet per NAP laid out as the company's OPTICAL POWER METER TEST RESULTS form (the same cells, so what reads the form reads it), with its sums as formulas.
     Sheets as reports.js writes them, but with each cell's style in words (s: xstyle's), for the app to number. ---- */
  var COL = function (s) { var n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + s.charCodeAt(i) - 64; return n; }, W = 2.71, ACC = '_(* #,##0.00_);_(* \\(#,##0.00\\);_(* "-"??_);_(@_)';
  function grid() {
    var C = {}, M = [], at = function (r, c) { var k = r + ',' + c; return C[k] = C[k] || { r: r, c: c, s: {} }; }, sty = function (x, s) { Object.keys(s || {}).forEach(function (k) { x.s[k] = k === 'border' || k === 'font' || k === 'align' ? Object.assign({}, x.s[k] || {}, s[k]) : s[k]; }); };
    var ref = function (a) { var m = /^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/.exec(a); return [+m[2], COL(m[1]), +(m[4] || m[2]), COL(m[3] || m[1])]; };
    return {
      put: function (a, v, s) { var q = ref(a), x = at(q[0], q[1]); if (v && typeof v === 'object') Object.assign(x, v); else if (v != null) x.v = v; for (var r = q[0]; r <= q[2]; r++) for (var c = q[1]; c <= q[3]; c++) sty(at(r, c), s); if (a.indexOf(':') > 0) M.push(a); },
      line: function (a, sides, st) { var q = ref(a), S = sides.split(''); for (var r = q[0]; r <= q[2]; r++) for (var c = q[1]; c <= q[3]; c++) { var b = {}; S.forEach(function (d) { if (d === 'L' && c === q[1]) b.left = st; if (d === 'R' && c === q[3]) b.right = st; if (d === 'T' && r === q[0]) b.top = st; if (d === 'B' && r === q[2]) b.bottom = st; }); if (Object.keys(b).length) sty(at(r, c), { border: b }); } },
      rows: function (n) { var R = []; for (var r = 1; r <= n; r++) { var L = []; for (var k in C) if (C[k].r === r) { var x = C[k], y = { s: x.s }; if (x.f) y.f = x.f; if (x.v != null) y.v = x.v; L[x.c - 1] = y; } for (var i = 0; i < L.length; i++) if (!L[i]) L[i] = null; R.push(L); } return R; }, merges: M };
  }
  var FAM = { light: 'Light Cable', fig8: 'Figure 8 Cable', conv: 'Conventional Cable', ug: 'UG Cable', convug: 'UG Cable' };
  /** One NAP's form. x: its row of table(); R: rates(); o: { built }. */
  function form(B, x, R, o) {
    var G = grid(), F = function (sz, b, c) { return { font: Object.assign({ sz: sz }, b ? { b: 1 } : {}, c ? { color: c } : {}) }; }, S = function () { return Object.assign.apply(null, [{}].concat([].slice.call(arguments))); }, mid = { align: { h: 'center', v: 'center' } }, lft = { align: { h: 'left', v: 'center' } }, rgt = { align: { h: 'right', v: 'center' } }, h = x.h, b = x.b, tr = b.tr, l = x.l, z = x.z, und = function (a) { G.line(a, 'B', 'thin'); };
    G.put('B5:AM5', 'OPTICAL POWER METER', S(F(11, 1), mid)); G.put('B6:AM6', 'TEST RESULTS', S(F(11, 1), mid));
    var end = tr.ok && B.cab[tr.ok && !l.outs[tr.out].here ? l.outs[tr.out].path[l.outs[tr.out].path.length - 1].fid : l.fid], run = end && ((B.P || {}).runs || []).filter(function (r) { return r.fid === end.fid; })[0], fam = run ? FAM[run.fam] || '' : '';
    [['B8', 'LINK', 11, 'I8:U8', B.olt.name + (l ? ' – ' + l.name.replace(/^LCP /, '') : '')], ['B9', 'FOC CABLE TYPE', 10, 'I9:U9', end ? end.cores + ' core ' + (fam || 'Cable') + '  FOC' : ''], ['X8', 'Node A', 11, 'AD8:AM8', tr.ok ? B.odf.name + ', port ' + tr.port : ''], ['X9', 'Node B', 11, 'AD9:AM9', z.id + (z.at && z.at !== z.id ? ' at ' + z.at : '')]].forEach(function (q) { G.put(q[0], q[1], S(F(q[2]), lft)); G.put((q[0][0] === 'B' ? 'H' : 'AC') + q[0].slice(1), ':', S(F(10), mid)); G.put(q[3], q[4], S(F(10), mid)); und(q[3]); });
    G.put('B11', 'WAVE LENGTH', S(F(10), lft)); G.put('H11', ':', S(F(10), mid)); G.put('B12', 'Attenuation/Km', S(F(10), lft));
    [['I', 'J11:K11', 'J12', 1310], ['N', 'O11:P11', 'O12', 1490], ['S', 'T11:U11', 'T12', 1550]].forEach(function (q) { G.put(q[0] + '11', R.wl === q[3] ? 'X' : null, S(F(10), mid)); G.line(q[0] + '11', 'LRTB', 'thin'); G.put(q[1], q[3], S(F(10), mid)); G.put(q[2], '-' + R['a' + q[3]] + ' db/km', S(F(11), lft)); });
    G.put('X11', 'OTDR LENGTH', S(F(10), lft)); G.put('AC11', ':', S(F(10), mid)); G.put('AD11:AK11', b.km, S(F(10), mid, { fill: 'FFFFFF00' })); und('AD11:AL11'); G.put('AM11', 'km', S(F(10), rgt)); if (b.kmBy === 'route') G.put('X12', '(by the route, not measured by OTDR)', S({ font: { sz: 8, i: 1 } }, lft));
    G.line('B14:AM27', 'LRTB', 'medium');
    [['att', 'Attenuation Cable', 'dB/km', 'OTDR Length'], ['splice', 'Splice Loss', 'dB/splice', 'No. of Splice'], ['s4', 'Splitter Loss 1:4', 'dB/Splitter', 'No. of Splitter 1:4'], ['s8', 'Splitter Loss 1:8', 'dB/Splitter', 'No. of Splitter 1:8'], ['s16', 'Splitter Loss 1:16', 'dB/Splitter', 'No. of Splitter 1:16'], ['s32', 'Splitter Loss 1:32', 'dB/Splitter', 'No. of Splitter 1:32'], ['coup', 'Coupler Loss', 'dB/Coupler', 'No. of Coupler'], ['term', 'Termination Loss', 'dB/Termination', 'Termination']].forEach(function (q, i) {
      var r = 15 + i, w = b.rows[i]; G.put('C' + r, q[1], S(F(9), lft)); G.put('I' + r, '=', S(F(8), mid)); G.put('J' + r + ':L' + r, -w.rate, S(F(9), rgt)); G.put('M' + r, q[2], S(F(9), lft)); G.put('R' + r, 'X', S(F(8), mid)); G.put('S' + r + ':V' + r, i ? w.n : { f: 'AD11', v: b.km }, S(F(10), mid, { numFmt: i ? ACC : '0.000' })); und('S' + r + ':V' + r);
      G.put('X' + r, q[3], S(F(9), lft)); G.put('AD' + r, '=', S(F(9), mid)); G.put('AE' + r + ':AH' + r, { f: 'J' + r + '*S' + r, v: w.db == null ? 0 : w.db }, S(F(9), mid, { numFmt: '0.000' })); und('AE' + r + ':AH' + r); G.put('AI' + r, 'dB', S(F(9), mid)); });
    G.put('X24', 'LOSS BUDGET', S(F(8, 1), lft)); G.put('AD24', '=', S(F(9), mid)); G.put('AE24:AH24', { f: 'SUM(AE15:AG23)', v: b.rows.reduce(function (t, q) { return rnd(t + (q.db || 0), 6); }, 0) }, S(F(9), mid, { numFmt: '0.000' })); und('AE24:AH24'); G.put('AI24', 'dB', S(F(9), mid));
    G.put('C24', '(Coupler loss = ' + R.coup.toFixed(2) + ' dB)', S(F(8), lft)); G.put('C25', '(Insertion loss = 0.20 dB)', S(F(8), lft)); G.put('C26', '(Splice loss = ' + R.splice.toFixed(2) + ' dB)', S(F(8), lft)); G.put('Q25', '(Attenuation of Cable + Splice Loss + Connector Loss+ Splitter Loss + Termination Loss)', S(F(8), lft));
    G.put('B30', 'Reference Level', S(F(9), lft)); G.put('K30:N30', x.r.ref, S(F(10), mid, { numFmt: '0.00' })); und('K30:N30'); G.put('O30', 'dBm', S(F(9), lft));
    G.put('B32:I32', 'Fiber Tag', S(F(8), mid)); G.put('J32:Y32', 'Loss Reading before averaging dBm', S(F(8), mid)); G.put('Z32', 'Actual Fiber Loss, dB', S(F(8), lft)); [['B', 'E', 'ODF Slot#'], ['F', 'I', 'Port #'], ['J', 'N', 'Trial 1'], ['O', 'S', 'Trial 2'], ['T', 'Y', 'Average'], ['Z', 'AE', 'La']].forEach(function (q) { G.put(q[0] + '33:' + q[1] + '33', q[2], S(F(8), mid)); if (q[0] !== 'Z') G.line(q[0] + '33:' + q[1] + '33', 'LRTB', 'thin'); });
    G.line('B32:I32', 'RB', 'thin'); G.line('J32:Y32', 'RB', 'thin'); G.line('B32:AE33', 'LRTB', 'medium');
    for (var i = 0; i < 16; i++) { var r = 34 + i, q = x.r.rows[i] || null, on = !!q, val = function (v) { return v == null ? null : v; };
      G.put('B' + r + ':E' + r, on ? val(h.slot || null) : null, S(F(10), mid)); G.put('F' + r + ':I' + r, on ? i + 1 : null, S(F(11), mid)); G.put('J' + r + ':N' + r, on ? val(q.a) : null, S(F(10), mid, { numFmt: '0.00' })); G.put('O' + r + ':S' + r, on ? val(q.b) : null, S(F(10), mid, { numFmt: '0.00' }));
      G.put('T' + r + ':Y' + r, on ? { f: 'IF(COUNT(J' + r + ':S' + r + ')=0,"",AVERAGE(J' + r + ':S' + r + '))', v: q.avg == null ? '' : q.avg } : null, S(F(10), mid, { numFmt: '0.000' })); G.put('Z' + r + ':AE' + r, on ? { f: 'IF(OR(T' + r + '="",K30=""),"",T' + r + '-K30)', v: q.la == null ? '' : q.la } : null, S(F(10, 0, 'FFFF0000'), mid, { numFmt: '0.00000' }));
      ['B:E', 'F:I', 'J:N', 'O:S', 'T:Y', 'Z:AE'].forEach(function (c) { c = c.split(':'); G.line(c[0] + r + ':' + c[1] + r, 'LRTB', 'thin'); }); }
    G.put('Z52:AE52', { f: 'IF(COUNT(Z34:AE49)=0,"",AVERAGE(Z34:AE49))', v: x.r.avg == null ? '' : x.r.avg }, S(F(11, 0, 'FFFF0000'), mid, { numFmt: '0.00000' }));
    G.put('B66', 'Remarks :', S(F(9), lft)); wrap(h.rem, 96, 3).forEach(function (t, i) { G.put('F' + (66 + i) + ':AM' + (66 + i), t, S(F(9), lft)); }); [66, 67, 68].forEach(function (r) { und('F' + r + ':AM' + r); });
    [[70, 'Tested by :', h.by, h.byd], [74, 'Witnessed by :', h.wit, h.witd]].forEach(function (q) { G.put('B' + q[0], q[1], S(F(9), lft)); var N = String(q[2] || '').split(/\s*[,;\n]\s*/).filter(Boolean); if (N.length > 3) N = N.slice(0, 2).concat(N.slice(2).join(', ')); for (var i = 0; i < 3; i++) { var r = q[0] + i; G.put('Z' + r, 'Date :', S(F(9), rgt)); G.put('G' + r + ':V' + r, N[i] || null, S(F(9), lft)); G.put('AA' + r + ':AM' + r, N[i] && q[3] ? day(q[3]) : null, S(F(9), lft)); und('G' + r + ':AM' + r); } });
    var H = [13.5, 13.5, 13.5, 3.75, 18.75, 18.75, 3, 15, 15, 3.75, 15, 15, 6.75, 8.25, 15, 15, 15, 15, 15, 15, 15, 15, 8.25, 15, 14.25, 14.25, 7.5, 6.75, 13.5, 13.5, 3.75]; while (H.length < 76) H.push(15); H[49] = 3.75; H[65] = 22.5;
    return { name: z.id || 'NAP', cols: [1.5].concat(new Array(38).fill(W)), rows: G.rows(76), merges: G.merges, heights: H, logo: { col: 1, row: 0, w: 178, h: 74 }, page: { paper: 9, orientation: 'portrait', fitToWidth: 1, fitToHeight: 1, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.4 } }, plain: true };
  }
  function wrap(t, n, most) { var L = [], c = ''; String(t || '').replace(/\s+/g, ' ').trim().split(' ').forEach(function (w) { if (c && (c + ' ' + w).length > n && L.length < most - 1) { L.push(c); c = w; } else c = c ? c + ' ' + w : w; }); if (c) L.push(c); return L; }
  /** Ports in words: 1, 3, 7–9. */
  function ports(L) { var R = []; L.forEach(function (p) { var q = R[R.length - 1]; if (q && p === q[1] + 1) q[1] = p; else R.push([p, p]); }); return R.map(function (q) { return q[0] === q[1] ? q[0] : q[0] + (q[1] === q[0] + 1 ? ', ' : '–') + q[1]; }).join(', '); }
  function day(d) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(d || '')); return m ? +m[3] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[2] - 1] + ' ' + m[1] : String(d || ''); }
  /** (beta 7.78, the owner: a photo for each port, "one per port, in the Excel") The page of a NAP's photos, after its form: four beside each other, each under its port with its readings. pics: where the app puts them
      (px, from the sheet's corner). null: it has none. */
  function photoPage(x) {
    var P = Object.keys(x.h.ph || {}).map(Number).filter(function (p) { return p >= 1 && p <= x.z.size && x.h.ph[p]; }).sort(function (a, b) { return a - b; }); if (!P.length) return null;
    var CW = 24, IH = 168, bd = { left: 'thin', right: 'thin', top: 'thin', bottom: 'thin', color: 'FFB0B7BD' }, hd = { font: { b: 1, sz: 10 }, fill: 'FFDDE2E6', border: bd, align: { h: 'center', v: 'center' } }, R = [[{ v: (x.z.id || 'NAP') + ': PHOTOS OF THE POWER METER TEST', s: { font: { b: 1, sz: 13 } } }], [{ v: [x.z.at && x.z.at !== x.z.id ? 'At ' + x.z.at : '', x.h.by ? 'Tested by ' + x.h.by + (x.h.byd ? ', ' + day(x.h.byd) : '') : '', x.r.ref != null ? 'Reference level ' + x.r.ref.toFixed(2) + ' dBm' : ''].filter(Boolean).join(' · '), s: { font: { sz: 10 } } }], []], H = [20, 15, 6], pics = [], n2 = function (v) { return v.toFixed(2); };
    for (var i = 0; i < P.length; i += 4) {
      var y = H.reduce(function (t, h) { return t + Math.round(h * 4 / 3); }, 0) + 24, A = [], B = [], C = []; P.slice(i, i + 4).forEach(function (p, k) { var q = x.r.rows[p - 1], L = [q.a, q.b].filter(function (v) { return v != null; });
        A.push({ v: 'Port ' + p, s: hd }); B.push({ v: '', s: { border: bd } }); C.push({ v: (L.length ? L.map(n2).join(' / ') + ' dBm' : 'Not read') + (q.la != null ? '\nLoss ' + n2(q.la) + ' dB' : ''), s: { font: Object.assign({ sz: 9 }, q.over ? { color: 'FFC92A2A', b: 1 } : {}), border: bd, align: { h: 'center', v: 'center', wrap: 1 } } }); pics.push({ pid: x.h.ph[p], x: k * CW * 7 + 4, y: y + 4, w: CW * 7 - 8, h: IH * 4 / 3 - 8 }); });
      R.push(A, B, C, []); H.push(18, IH, 27, 6); }
    return { name: '', cols: [CW, CW, CW, CW], rows: R, heights: H, pics: pics, page: { paper: 9, orientation: 'portrait', fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.4 } }, plain: true };
  }
  /** The workbook's sheets: a row for each NAP, then each NAP's form (w.photos: and the page of its photos). T: table(); o: the project's rates (meta.odn.loss); w: { built, name, planName, hasPlan }. */
  function sheets(B, T, o, w) {
    var R = rates(o), built = !!w.built, cmp = built && T.some(function (x) { return x.plan; }), hd = { font: { b: 1, sz: 9 }, fill: 'FFDDE2E6', border: { left: 'thin', right: 'thin', top: 'thin', bottom: 'thin', color: 'FFB0B7BD' }, align: { h: 'center', v: 'center', wrap: 1 } }, ce = function (h, f, c, b) { return { font: Object.assign({ sz: 10 }, c ? { color: c } : {}, b ? { b: 1 } : {}), border: hd.border, align: { h: h || 'center', v: 'center', wrap: 1 }, numFmt: f || '' }; };
    var H = ['NAP', 'Pole', 'LCP', 'Output', 'ODF port', 'Length, km', 'Length by', 'Splices', 'Splitters', 'Loss budget, dB'].concat(cmp ? ['As-Plan budget, dB', 'Difference, dB'] : [], ['Ports read', 'Average loss read, dB', 'Highest loss read, dB', 'At port', 'Result']), used = {}, uniq = function (n) { var b = String(n).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 27) || 'NAP', k = b, i = 2; while (used[k.toUpperCase()]) k = b + ' ' + i++; used[k.toUpperCase()] = 1; return k; }; uniq('Summary');
    var F = T.map(function (x) { var f = form(B, x, R, w); f.name = uniq(f.name); return f; }), q = function (n) { return "'" + n.replace(/'/g, "''") + "'!"; };
    var rows = [[{ v: 'LOSS BUDGET AND POWER METER RESULTS', s: { font: { b: 1, sz: 13 } } }], [{ v: String(w.name || '') + (built ? ' (As-Built)' : ' (As-Plan)') + ', ' + R.wl + ' nm', s: { font: { sz: 10 } } }], [], H.map(function (t) { return { v: t, s: hd }; })];
    T.forEach(function (x, i) { var b = x.b, r = x.r, n = q(F[i].name), row = 5 + i, bad = r.over.length, res = b.db == null ? b.why : r.n === 0 ? 'Not read yet' : r.ref == null ? 'No reference level' : bad ? 'More loss than the budget: port ' + ports(r.over) : r.n < x.z.size ? 'Within the budget so far' : 'Within the budget', C = [[x.z.id || '', 'left'], [x.z.at || ''], [x.l ? x.l.name.replace(/^LCP /, '') : ''], [b.tr.out || ''], [b.tr.port || ''], [{ f: n + 'AD11', v: b.km == null ? '' : b.km }, '', '0.000'], [b.kmBy === 'otdr' ? 'OTDR' : b.kmBy ? 'Route' : ''], [{ f: n + 'S16', v: b.n }, '', '0'], [b.tr.split.map(function (s) { return '1:' + s; }).join(' + ')], [b.db == null ? '' : { f: n + 'AE24', v: b.db }, '', '0.000']];
      if (cmp) C.push([x.plan ? x.plan.db : '', '', '0.000'], [x.plan && b.db != null ? { f: 'J' + row + '-K' + row, v: rnd(b.db - x.plan.db, 3) } : '', '', '0.000']);
      C.push([r.n + ' of ' + x.z.size], [r.avg == null ? '' : { f: n + 'Z52', v: r.avg }, '', '0.000'], [r.worst ? { f: 'MIN(' + n + 'Z34:Z49)', v: r.worst.la } : '', '', '0.000'], [r.worst ? r.worst.p : ''], [res, 'left', '', bad ? 'FFC92A2A' : r.n && r.ref != null && b.db != null ? 'FF2B8A3E' : '', !!r.n]);
      rows.push(C.map(function (c) { var y = { s: ce(c[1], c[2], c[3], c[4]) }; if (c[0] && typeof c[0] === 'object') Object.assign(y, c[0]); else if (c[0] !== '') y.v = c[0]; return y; })); });
    rows.push([], [{ v: 'Loss budget: the cable, the splices on the light’s way from the ODF, the splitters, the coupler and the termination. A loss read is the average of the two trials less the reference level.', s: { font: { sz: 9, color: 'FF5A6570' } } }]); if (T.some(function (x) { return x.b.kmBy === 'route'; })) rows.push([{ v: 'Length by Route: from the route’s spans and loops, not measured by OTDR.', s: { font: { sz: 9, color: 'FF5A6570' } } }]);
    return [{ name: 'Summary', cols: [13, 11, 9, 8, 8, 9, 9, 8, 12, 11].concat(cmp ? [11, 11] : [], [10, 11, 11, 8, 26]), rows: rows, heights: [20, 14, 6, 28], freezeRow: 4, page: { paper: 9, orientation: 'landscape', fitToWidth: 1, fitToHeight: 0 } }].concat([].concat.apply([], F.map(function (f, i) { var p = w.photos ? photoPage(T[i]) : null; if (!p) return [f]; p.name = uniq(String(T[i].z.id || 'NAP').slice(0, 20) + ' photos'); return [f, p]; })));
  }
  return { RATES: RATES, WAVES: WAVES, NAMES: NAMES, num: num, trial: trial, rates: rates, ratesOwn: ratesOwn, trace: trace, budget: budget, read: read, table: table, keep: keep, planOf: planOf, sheets: sheets, photoPage: photoPage, ports: ports, day: day };
});
