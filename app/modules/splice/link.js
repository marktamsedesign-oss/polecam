/* G-eSAA · the link highlighter on CORE and ACCESS (beta 7.84; the owner, 29 Dec 2026: "Every Common Features on Access/Core Network type must be the same to ODN as well"; finalized that day: the link highlighter, the same on the
   Map, the Drawing and the splicing). What an element is on, from end to end: used by the app (the Map, the Drawing) and by the splicing page, on what the splicing worked out (pipe.js recompute: ctx). As modules/odn/trace.js on ODN.
     GeLink.of(ctx, q) → { conns: [the connections' keys], pcs: [{ key, fid, path }], ends: [points], pts: { every record on it: 1 }, name, sub }, or null
     q: { pt: a record } a closure, a Dummy NAP, a NAP, an LCP, an ODF or its site · { fid } a cable (RUN) · { k } a piece of one · { cn: [keys] } connections, by their first cable and fiber
   With connections there (the user said where the fibers go): every connection through that element, whole. With none yet: its cable, on through each place where just one other cable goes on, until it branches or ends. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GeLink = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var bare = function (id) { return String(id == null ? '' : id).replace(/^off:/, ''); };
  /** Which record a point of the network stands for (a cable's bare end: the point it ends at). */
  function net(ctx) { var B = ctx.B, by = {}, at = {}; (B.pieces || []).forEach(function (p) { by[p.key] = p; [p.from, p.to].forEach(function (e) { (at[e] = at[e] || []).push(p); }); }); return { by: by, at: at, pt: B.ptBy || {} }; }
  var pathOf = function (p) { return (p.path && p.path.length ? p.path : [bare(p.from), bare(p.to)]).map(String); };
  /** nameOf(point): how the app or the page names it (none: the splicing's own name). */
  function of(ctx, q, nameOf) {
    if (!ctx || !ctx.B || !q) return null; var N = net(ctx), J = ctx.J || {}, conns = J.conns || [], id = q.pt != null ? String(q.pt) : '', same = function (x) { return bare(x) === id; };
    var on = function (p) { return q.k != null ? p.key === q.k : q.fid != null ? String(p.fid) === String(q.fid) : pathOf(p).indexOf(id) >= 0 || same(p.from) || same(p.to); };
    var C = conns.filter(function (c) { if (q.cn) return q.cn.indexOf(c.key) >= 0; if (id && (same(c.start) || same(c.end))) return true; return c.pieces.some(function (s) { return N.by[s.k] && on(N.by[s.k]); }); }), P = {}, ends = [];
    var end = function (e) { e = bare(e); if (ends.indexOf(e) < 0) ends.push(e); };
    if (C.length) C.forEach(function (c) { c.pieces.forEach(function (s) { if (N.by[s.k]) P[s.k] = N.by[s.k]; }); end(c.start); end(c.end); });
    else { if (q.cn) return null; var go = (ctx.B.pieces || []).filter(on); if (!go.length) return null; go.forEach(function (p) { P[p.key] = p; });
      var todo = []; go.forEach(function (p) { todo.push([p, p.from], [p, p.to]); }); while (todo.length) { var t = todo.pop(), L = N.at[t[1]] || [], k = (N.pt[t[1]] || {}).type; if (k !== 'site' && L.length === 2 && (k !== 'nap')) { var o = L[0] === t[0] ? L[1] : L[0]; if (!P[o.key]) { P[o.key] = o; todo.push([o, o.from === t[1] ? o.to : o.from]); } } else if (L.filter(function (x) { return P[x.key]; }).length < 2) end(t[1]); } }
    var pcs = Object.keys(P).map(function (k2) { return { key: k2, fid: P[k2].fid, path: pathOf(P[k2]) }; }), pts = {}; pcs.forEach(function (p) { p.path.forEach(function (x) { pts[x] = 1; }); }); ends.forEach(function (x) { pts[x] = 1; });
    var T = { conns: C.map(function (c) { return c.key; }), ids: C.map(function (c) { return c.id; }), pcs: pcs, ends: ends, pts: pts }, s = say(ctx, q, T, C, N, nameOf || function () { return ''; }); T.name = s.name; T.sub = s.sub; return T;
  }
  var nm0 = function (N, e) { var p = N.pt[e] || N.pt['off:' + e]; return p ? String(p.name || p.code || p.fdu || '').trim() || 'a point with no ID' : 'the cable’s end'; }, KIND = { closure: 'Closure', dnap: 'Dummy NAP', nap: 'NAP', site: 'ODF of', meet: 'Joint' };
  var rng = function (L) { L = L.slice().sort(function (a, b) { return a - b; }); var R = []; L.forEach(function (f) { var z = R[R.length - 1]; if (z && f === z[1] + 1) z[1] = f; else R.push([f, f]); }); return 'F' + R.map(function (z) { return z[0] === z[1] ? z[0] : z[0] + '-' + z[1]; }).join(','); };
  function say(ctx, q, T, C, N, own) {
    var nm = function (n0, e) { return String(own(bare(e)) || '') || nm0(n0, e); }, p = q.pt != null ? N.pt[q.pt] || N.pt['off:' + q.pt] : null, name = p ? (KIND[p.type] ? KIND[p.type] + ' ' : '') + nm(N, p.id) : C.length === 1 && C[0].label ? C[0].label : q.fid != null || q.k != null ? 'This cable' : C.length ? C.length + ' connection' + (C.length > 1 ? 's' : '') : 'Link';
    var E = T.ends.map(function (e) { return nm(N, e); }), n = C.reduce(function (t, c) { return t + c.n; }, 0); return { name: name, sub: (E.length === 2 ? E.join(' → ') : E.length + ' ends') + (C.length === 1 ? ' · ' + rng(C[0].pieces[0].list) : n ? ' · ' + n + ' fibers' : ' · no fiber given yet') };
  }
  return { of: of };
});
