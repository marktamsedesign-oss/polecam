/* G-eSAA, ODN (FTTH): what a design costs, and the fewest closures that make it cheaper (beta 8.2). No screen in here. The ODN's Auto design only: CORE and ACCESS keep their own rules on where a closure goes.
   The owner, 1 Jan 2027: "Can we minimize the propose closures for ODN auto design? Closure is priced at 35k php per material and 72C at 768 php per meter and a 12C at 320 php per meter and then a cable attachment to electrical fee
   of 450 php per cable attachment per year, knowing all of these, can the app decide when to put a closure in a more economical way? atleast this is for ODN auto design rule".
     GeOdnCost.prices(meta)   { on, clo, c12, c72, att, years }: the owner's prices, or the project's own (meta.odn.cost); on: false = a closure wherever a sub-feeder leaves, as before
     GeOdnCost.per(pr, cores) the price of a metre of a cable of that size: 12C and 72C are given; another size lies on the line through the two
     GeOdnCost.sum(runs, closures, at, pr)  { cable, clo, att, total, m, n }
     GeOdnCost.fewer(F, kids, o)  one main cable and what leaves it: where the closures go so that the whole costs least
   The rule: a sub-feeder need not start where it turns off. It may start at a closure nearer the OLT, or at the ODF itself, and run beside the main cable on the same poles: that costs its metres and an attachment on each pole, and saves a
   closure. Every choice is counted (from the OLT outwards, the cheapest way to each closure), and the cheapest one taken. No pole takes more than MOST cables this way.
   The main cable stays as it is (o.keep; the owner, 27 Dec 2026: "Feeder will always be the main trunk of the desing"). Without keep it may end at an earlier closure, or not be there at all: that is offered with its price, never done by itself. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GeOdnCost = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DEF = { clo: 35000, c12: 320, c72: 768, att: 450, years: 5 }, TOP = { clo: 1e7, c12: 1e5, c72: 1e5, att: 1e5, years: 30 }, MOST = 4;
  function prices(meta) { var c = (((meta || {}).odn || {}).cost) || {}, o = { on: c.on !== false }; Object.keys(DEF).forEach(function (k) { var v = +c[k]; o[k] = c[k] != null && c[k] !== '' && isFinite(v) && v >= 0 ? Math.min(TOP[k], v) : DEF[k]; }); return o; }
  function per(pr, cores) { var n = +cores || 12; return Math.max(0, n <= 12 ? pr.c12 : pr.c12 + (pr.c72 - pr.c12) * (n - 12) / 60); }
  /* the metres of a path and the poles it is attached to (at(id): { x, y, pole }) */
  function along(path, at) { var m = 0, n = 0; path.forEach(function (id, i) { var p = at(id), q = i ? at(path[i - 1]) : null; if (p && q) m += Math.hypot(p.x - q.x, p.y - q.y); if (p && p.pole) n++; }); return { m: m, n: n }; }
  function sum(runs, closures, at, pr) { var S = { cable: 0, att: 0, clo: closures * pr.clo, m: 0, n: 0 }; runs.forEach(function (r) { var a = along(r.path, at); S.m += a.m; S.n += a.n; S.cable += a.m * per(pr, r.cores); S.att += a.n * pr.att * pr.years; }); S.total = S.cable + S.att + S.clo; return S; }
  /** F: { path, cores }; kids: [{ path, cores }] each starting on it. o: { pr, at, must(id): a closure stays there (an LCP in it, another cable of the site), free(id): one is there already, box(id): a NAP or an LCP stands there (no other sub-feeder is led past it: a box is read as being on the cable that passes it), keep: the main cable to its end, with its closure there }.
      → null (nothing cheaper), or { kids: [how many places of F.path each one now starts before its own], from: [where], end: the place the main cable ends (0: it is not needed), was, now } */
  function fewer(F, kids, o) {
    var P = F.path, pr = o.pr, at = o.at, n = P.length, D = [0], A = [0], X = [0], idx = kids.map(function (k) { return P.indexOf(k.path[0]); }), by = {}, N = []; if (n < 2 || !kids.length || idx.some(function (i) { return i < 1; })) return null;
    for (var i = 1; i < n; i++) { var s = along([P[i - 1], P[i]], at), p = at(P[i]); D.push(D[i - 1] + s.m); A.push(A[i - 1] + (p && p.pole ? 1 : 0)); X.push(X[i - 1] + (o.box && o.box(P[i]) ? 1 : 0)); }
    idx.forEach(function (i, k) { (by[i] = by[i] || []).push(k); }); P.forEach(function (id, i) { if (i && (by[i] || o.must(id))) N.push(i); }); if (!N.length) return null;
    var att = pr.att * pr.years, p0 = per(pr, F.cores), clo = function (i) { return o.free(P[i]) ? 0 : pr.clo; }, must = function (i) { return (o.keep && i === N[N.length - 1]) || !!o.must(P[i]); };
    /* a sub-feeder from place j to its own place i: its metres, and the poles from j on up to the one before i */
    var beside = function (k, j) { var i = idx[k]; return (D[i] - D[j]) * per(pr, kids[k].cores) + (i > j ? (A[i - 1] - (j ? A[j - 1] : 0)) * att : 0); };
    /* those between p and j from p; the main cable beside them when it goes on to j. null: too many on a pole, or a closure that has to stay is among them */
    var seg = function (p, j) { var t = 0, c = j == null ? 0 : 1; for (var q = 0; q < N.length; q++) { var i = N[q]; if (i <= p || (j != null && i >= j)) continue; if (must(i) || (by[i] && X[i] > X[p])) return null; (by[i] || []).forEach(function (k) { t += beside(k, p); c++; }); } return c > MOST ? null : t; };
    var best = {}, pick = null; best[0] = { c: 0, up: null };
    N.forEach(function (j) { [0].concat(N).forEach(function (p) { if (p >= j || !best[p]) return; var s = seg(p, j); if (s == null) return; var c = best[p].c + s + (D[j] - D[p]) * p0 + (A[j] - A[p]) * att + clo(j); if (!best[j] || c < best[j].c - 1e-6) best[j] = { c: c, up: p }; }); });
    Object.keys(best).map(Number).forEach(function (j) { var s = seg(j, null); if (s != null && (!pick || best[j].c + s < pick.c - 1e-6)) pick = { c: best[j].c + s, j: j }; }); if (!pick) return null;
    var C = [], z = pick.j; while (z != null) { C.unshift(z); z = best[z].up; } var was = D[n - 1] * p0 + A[n - 1] * att + N.reduce(function (t, i) { return t + clo(i); }, 0); if (pick.c > was - 1) return null;
    var from = idx.map(function (i) { return C.filter(function (c) { return c <= i; }).pop(); }); return { from: from, kids: from.map(function (f, k) { return idx[k] - f; }), end: o.keep ? n - 1 : pick.j, was: was, now: pick.c, clos: C.length - 1, wasClos: N.length };
  }
  return { DEF: DEF, MOST: MOST, prices: prices, per: per, along: along, sum: sum, fewer: fewer };
});
