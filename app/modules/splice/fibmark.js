/* G-eSAA: a fiber tagged broken, and what really happened to it (beta 8.3). No screen in here. One file for CORE, ACCESS and the ODN.
   The owner, 1 Jan 2027: "for the broken fiber, allow it to be set anywhere, on the closure details, on the ODF details, by clicking the fiber we can tag it broken and the broken tag be viewable on the other end of that cable connected to it. tag and remarks also to
   be properly tag what really happen."
   Kept in the splicing's answers (A), so it goes with a share, a backup and an As-Built:
     A.fmark   CORE, ACCESS: { the point it was tagged at: { piece of cable: { fiber: 'broken' | 'inuse' | 'spare' } } } · ODN: { cable: { fiber: 'broken' } }
               'broken': kept out of the work. 'inuse': broken too, and it had a splice, a connection or a live service when it was tagged: nothing is moved by itself, the work stays on it until the user moves it
     A.fnote   { piece or cable: { fiber: { what, m, from, rem, at, date } } }: what happened (WHAT), the metres to the break and the point they are counted from (from: where they were typed; none: where it was tagged), remarks, the point and the day it was tagged
   A break is the cable's, not the closure's: the tag and its remarks are the same at both ends of the cable, and taken off at either end.
     GeFibMark.tag(A, { k, F, at, end, use(f), date })  end: the point (CORE, ACCESS), none on an ODN
     GeFibMark.untag(A, k, F) · set(A, k, F, field, value, at) · note(A, k, f) · state(A, k, f) · words(note, nameOf) · short(note, nameOf, max) · runs(items) */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GeFibMark = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var WHAT = ['Cut', 'No light', 'High loss', 'Bent or crushed', 'Burnt', 'Bad splice', 'Bad connector'], FLD = ['what', 'm', 'from', 'rem', 'at', 'date'];
  var isObj = function (x) { return !!x && typeof x === 'object' && !Array.isArray(x); }, isBrk = function (v) { return v === 'broken' || v === 'inuse'; }, T = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  var fmtM = function (m) { var n = +m; return isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' m' : ''; };
  function clean(d) { var o = {}; if (!isObj(d)) return o; FLD.forEach(function (k) { var v = T(d[k]).slice(0, k === 'rem' ? 120 : 60); if (v && (k !== 'm' || (isFinite(+v) && +v >= 0))) o[k] = v; }); return o; }
  function note(A, k, f) { var n = ((A || {}).fnote || {})[k]; return clean(isObj(n) ? n[f] : null); }
  /* the marks of a cable: each { by: the point ('' on an ODN), m: { fiber: mark } } */
  function marksOf(A, k) { var M = (A || {}).fmark, o = []; if (!isObj(M)) return o; Object.keys(M).forEach(function (e) { var v = M[e]; if (!isObj(v)) return; if (e === String(k) && !Object.keys(v).some(function (x) { return isObj(v[x]); })) o.push({ by: '', m: v }); else if (isObj(v[k])) o.push({ by: e, m: v[k] }); }); return o; }
  /** A fiber's tag: null, or { v: 'broken' | 'inuse', by: the point it was tagged at }. */
  function state(A, k, f) { var r = null; marksOf(A, k).forEach(function (q) { if (!r && isBrk(q.m[f])) r = { v: q.m[f], by: q.by }; }); return r; }
  function putNote(A, k, F, fn) {
    var N = Object.assign({}, A.fnote), c = Object.assign({}, N[k]); F.forEach(function (f) { var d = clean(fn(clean(c[f]))); if (Object.keys(d).length) c[f] = d; else delete c[f]; });
    if (Object.keys(c).length) N[k] = c; else delete N[k]; if (Object.keys(N).length) A.fnote = N; else delete A.fnote;
  }
  function putMark(A, path, F, v) {
    var M = Object.assign({}, A.fmark), lv = [M]; path.forEach(function (p) { var o = lv[lv.length - 1]; o[p] = Object.assign({}, o[p]); lv.push(o[p]); }); var m = lv[lv.length - 1]; F.forEach(function (f) { var x = typeof v === 'function' ? v(f) : v; if (x) m[f] = x; else delete m[f]; });
    for (var i = path.length; i > 0; i--) if (!Object.keys(lv[i]).length) delete lv[i - 1][path[i - 1]]; if (Object.keys(M).length) A.fmark = M; else delete A.fmark;
  }
  /** Tagged broken: A is changed (its own fmark and fnote are new objects). A fiber tagged already keeps its remarks. */
  function tag(A, o) {
    var F = o.F.map(Number), was = F.filter(function (f) { return state(A, o.k, f); }), now = F.filter(function (f) { return was.indexOf(f) < 0; }), use = o.use || function () { return false; };
    putMark(A, o.end == null ? [o.k] : [o.end, o.k], now, function (f) { return o.end != null && use(f) ? 'inuse' : 'broken'; });
    putNote(A, o.k, now, function () { return { at: o.at == null ? o.end : o.at, date: o.date }; }); return A;
  }
  /** Not broken any more, whichever end it was tagged at; its remarks go with it. */
  function untag(A, k, F) {
    marksOf(A, k).forEach(function (q) { var L = F.map(Number).filter(function (f) { return isBrk(q.m[f]); }); if (L.length) putMark(A, q.by === '' ? [k] : [q.by, k], L, ''); }); putNote(A, k, F, function () { return {}; }); return A;
  }
  /** One of what is known of it: 'what', 'm', 'rem'. The metres are counted from the point they were typed at. */
  function set(A, k, F, key, v, at) { putNote(A, k, F, function (d) { d[key] = v; if (key === 'm') { if (T(v) === '' || at == null || at === d.at) delete d.from; else d.from = at; } return d; }); return A; }
  /** The work taken off a broken fiber: kept out of the work from now on, so the app chooses another one. */
  function free(A, k, F) { marksOf(A, k).forEach(function (q) { var L = F.map(Number).filter(function (f) { return q.m[f] === 'inuse'; }); if (L.length) putMark(A, q.by === '' ? [k] : [q.by, k], L, 'broken'); }); return A; }
  /** What happened, in words: 'Cut at 120 m from CL-0712: hit by a truck' ('' when nothing is said). */
  function words(d, nameOf) { d = clean(d); var fr = d.from || d.at, at = d.m ? 'at ' + fmtM(d.m) + (fr && nameOf && nameOf(fr) ? ' from ' + nameOf(fr) : '') : '', a = [d.what || (at ? 'Break' : ''), at].filter(Boolean).join(' '); return a + (d.rem ? (a ? ': ' : '') + d.rem : ''); }
  /** The same for a drawing: upper case, not longer than max. */
  function short(d, nameOf, max) { var s = words(d, nameOf).toUpperCase().replace(/ M(?= FROM|:|$)/, 'M'); return max && s.length > max ? s.slice(0, max - 1).replace(/[\s:,.]+$/, '') + '…' : s; }
  /** Fibers in a row with the same said of them, one line each: items [{ k, f, … }] in order, same(a, b): may they share it? → [[item, …], …] */
  function runs(L, same) { var G = []; L.forEach(function (x) { var g = G[G.length - 1], y = g && g[g.length - 1]; if (y && y.k === x.k && +y.f === +x.f - 1 && same(y, x)) g.push(x); else G.push([x]); }); return G; }
  /** A drawing's lines for the broken fibers at a point: items [{ f, d: note, c: the cable, where the point has more than one }] → ['BROKEN: F5-8 OF 72E-0701 (CUT: …)', …], three at most (the others in one, without what happened). */
  function lines(L, nameOf, fmt, max) {
    var by = {}, K = [], put = function (c, t, f) { var k = c + '\u0001' + t; if (!by[k]) { by[k] = { c: c, t: t, F: [] }; K.push(by[k]); } if (by[k].F.indexOf(+f) < 0) by[k].F.push(+f); }, num = function (a, b) { return a - b; };
    L.forEach(function (x) { put(T(x.c).toUpperCase(), short(x.d, nameOf, max), x.f); }); K.forEach(function (g) { g.F.sort(num); }); K.sort(function (a, b) { return (a.t ? 1 : 0) - (b.t ? 1 : 0) || a.F[0] - b.F[0]; });
    if (K.length > 3) { var o = K.slice(2); K = K.slice(0, 2); by = {}; o.forEach(function (g) { g.F.forEach(function (f) { put(g.c, '', f); }); }); K.forEach(function (g) { g.F.sort(num); }); }
    return K.map(function (g) { return 'BROKEN: ' + fmt(g.F) + (g.c ? ' OF ' + g.c : '') + (g.t ? ' (' + g.t + ')' : ''); });
  }
  return { WHAT: WHAT, isBrk: isBrk, note: note, state: state, tag: tag, untag: untag, set: set, free: free, words: words, short: short, runs: runs, lines: lines };
});
