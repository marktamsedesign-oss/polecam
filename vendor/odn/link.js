/* G-eSAA, ODN (FTTH): linking the poles the way a planner would, and the auto design (beta 7.72, ODN session 10; the owner's decisions D18 and D19). No screen in here: the
   app shows what this proposes, writes it when it is accepted (one Undo) and draws it dashed before. CORE and ACCESS never use it (theirs: C.autoLinks, capture order).
     GeOdnLink.link(I, o)     the cables that are missing: { runs: [{ role: 'feeder' | 'carrier' | 'leg' | 'second' | 'branch' (Version 1) | 'way', cores, path }], away: [{ id, why }], loose, n, notes }
     GeOdnLink.design(I, o)   the same, then the NAPs of the clusters (scenario 2), the LCPs and the closures: + { boxes: [{ id, nap, lcp, clo }], P, T (the network with them) }
   I: { records, runs: as GeOdn.tree's, spans: [[a, b]], roads: [{ coords, hw, name }], lines: [[[lat, lon] ...] ...] (the reference's survey paths), areas }
   o: { maxSpan (200), meta (the project's), out: { id: 1 } (poles left out), clusters: 'all' (more NAPs in a cluster that has some) | false }
   The nine rules: 1 poles in the order they stand on their road (roadNet, walk); 2 a road crossed only where needed, by the shortest crossing (a crossing costs its length again and
   30 m); 3 no span over maxSpan, and one over 80 m only where no pole stands on the way; 4 existing pole lines and cables first (half their length); 5 one shared feeder as far as the NAPs lie beyond it, and 6 each NAP to it by the
   shortest way along poles (grow: always the nearest one left, onto what is there); 7 an LCP's N01 to N04 in order on one cable (strings, walkNaps); 8 the reference's survey paths
   where it has them (half their length); 9 a proposal, with the poles it cannot reach (away). */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./odn.js')); else root.GeOdnLink = make(root.GeOdn); })(typeof self !== 'undefined' ? self : this, function (O) {
  'use strict';
  var SNAP = 30, LINE = 20, CROSS = 30, OFF = 60, FAR = 0.5, LONG = 80, BOTH = 3, LOTS = 20, WEAK = /^(footway|steps|path|cycleway|pedestrian|corridor|bridleway|track|platform)/, SIZES = [12, 24, 48, 72, 144];
  var key = function (a, b) { return a < b ? a + '|' + b : b + '|' + a; }, dist = O.dist;
  /* a small heap: [[cost, value] ...] */
  function Heap() { this.a = []; }
  Heap.prototype.push = function (c, v) { var a = this.a, i = a.length; a.push([c, v]); while (i) { var p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; var t = a[p]; a[p] = a[i]; a[i] = t; i = p; } };
  Heap.prototype.pop = function () { var a = this.a, top = a[0], z = a.pop(); if (a.length) { a[0] = z; for (var i = 0; ;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; var t = a[m]; a[m] = a[i]; a[i] = t; i = m; } } return top; };
  function Grid(c) { this.c = c; this.m = {}; }
  Grid.prototype.k = function (x, y) { return Math.floor(x / this.c) + ',' + Math.floor(y / this.c); };
  Grid.prototype.box = function (x0, y0, x1, y1, f) { var c = this.c; for (var i = Math.floor(Math.min(x0, x1) / c); i <= Math.floor(Math.max(x0, x1) / c); i++) for (var j = Math.floor(Math.min(y0, y1) / c); j <= Math.floor(Math.max(y0, y1) / c); j++) f(i + ',' + j); };
  Grid.prototype.add = function (x0, y0, x1, y1, v) { var m = this.m; this.box(x0, y0, x1, y1, function (k) { (m[k] = m[k] || []).push(v); }); };
  Grid.prototype.near = function (x0, y0, x1, y1) { var m = this.m, seen = {}, out = []; this.box(x0, y0, x1, y1, function (k) { (m[k] || []).forEach(function (v) { if (!seen[v]) { seen[v] = 1; out.push(v); } }); }); return out; };
  /* the nearest place of a segment to a point: { t, d } */
  function onSeg(s, x, y) { var dx = s.bx - s.ax, dy = s.by - s.ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (y - s.ay) * dy) / L)) : 0; return { t: t, d: Math.hypot(s.ax + t * dx - x, s.ay + t * dy - y) }; }
  function hits(p, q, s) { var o = function (ax, ay, bx, by, cx, cy) { return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); }; return o(p.x, p.y, q.x, q.y, s.ax, s.ay) * o(p.x, p.y, q.x, q.y, s.bx, s.by) < 0 && o(s.ax, s.ay, s.bx, s.by, p.x, p.y) * o(s.ax, s.ay, s.bx, s.by, q.x, q.y) < 0; }

  /** The roads as segments that meet: a way's end within 4 m of another way is a corner of it, too. */
  function roadNet(roads, xy) {
    var N = {}, n = 0, S = [], G = new Grid(60), deg = {}, node = function (x, y) { var k = Math.round(x * 5) + ',' + Math.round(y * 5); if (N[k] == null) N[k] = n++; return N[k]; };
    (roads || []).forEach(function (r, w) { var weak = WEAK.test(r.hw || ''), P = (r.coords || []).map(function (c) { var q = xy(c[0], c[1]); q.n = node(q.x, q.y); return q; }); for (var i = 1; i < P.length; i++) { var a = P[i - 1], b = P[i]; if (a.n === b.n) continue; var s = { i: S.length, a: a.n, b: b.n, ax: a.x, ay: a.y, bx: b.x, by: b.y, w: w, weak: weak, big: /^(motorway|trunk|primary|secondary)/.test(r.hw || ''), len: Math.hypot(b.x - a.x, b.y - a.y), on: [] }; S.push(s); G.add(a.x, a.y, b.x, b.y, s.i); }
      if (P.length > 1) [P[0], P[P.length - 1]].forEach(function (e) { (deg[e.n] = deg[e.n] || { e: e, w: {} }).w[w] = 1; }); });
    Object.keys(deg).forEach(function (k) { var e = deg[k].e; G.near(e.x - 4, e.y - 4, e.x + 4, e.y + 4).forEach(function (i) { var s = S[i]; if (s.a === e.n || s.b === e.n || deg[k].w[s.w]) return; var q = onSeg(s, e.x, e.y); if (q.d <= 4) s.on.push({ t: q.t, n: e.n }); }); });
    return { S: S, G: G, n: n };
  }
  /** Which points can be joined, and what each span costs: { id: [{ to, d, c, why }] }. */
  function edges(I, o) {
    var M = o.maxSpan, by = {}, P = I.points, p0 = P[0], k = p0 ? 111320 * Math.cos(p0.lat * Math.PI / 180) : 1, xy = function (la, lo) { return { x: (lo - p0.lon) * k, y: (la - p0.lat) * 110574 }; }, E = {}, adj = {};
    P.forEach(function (p, i) { var q = xy(p.lat, p.lon); p.x = q.x; p.y = q.y; p.i = i; by[p.id] = p; adj[p.id] = []; });
    var put = function (p, q, c, why) { if (p === q) return; var kk = key(p.id, q.id), e = E[kk], d = Math.hypot(p.x - q.x, p.y - q.y); if (why !== 'old' && why !== 'survey') c += Math.max(0, d - LONG) + d * d / 800; if (e && e.c <= c) return; if (why === 'road' || why === 'cross') { c += 5 * stray(p, q, d); if (e && e.c <= c) return; } E[kk] = { a: p.id, b: q.id, d: d, c: c, why: why }; }; /* (a long span only where there is no pole on the way; no pole on the way passed over; round a corner by the poles of the streets, not over the lots) */
    var R = roadNet(I.roads, xy), any = R.S.length > 0;
    /* how far over the lots a span goes: from the nearest road, more than LOTS, at its farthest (between two streets, its middle) */
    var stray = function (p, q, d) { var w = 0; if (!any || d < 2 * LOTS) return 0; for (var i = 1; i < 4; i++) { var x = p.x + (q.x - p.x) * i / 4, y = p.y + (q.y - p.y) * i / 4, m = Math.min(d / 2, 80), b = m; R.G.near(x - m, y - m, x + m, y + m).forEach(function (j) { b = Math.min(b, onSeg(R.S[j], x, y).d); }); w = Math.max(w, b); } return Math.max(0, w - LOTS); };
    /* each pole on its road (a site is not on one); a pole at a corner on both: every road about as near (BOTH) as the nearest */
    P.forEach(function (p) { if (p.t !== 'pole') return; var W = {}, b = null; R.G.near(p.x - SNAP, p.y - SNAP, p.x + SNAP, p.y + SNAP).forEach(function (i) { var s = R.S[i], q = onSeg(s, p.x, p.y), d = q.d + (s.weak ? 8 : 0); if (q.d > SNAP) return; if (!W[s.w] || d < W[s.w].d) W[s.w] = { s: s, t: q.t, d: d }; if (!b || d < b.d) b = W[s.w]; }); if (!b) return; p.road = b.s; p.on = {}; Object.keys(W).forEach(function (w) { if (W[w].d <= b.d + BOTH) { p.on[w] = 1; W[w].s.on.push({ t: W[w].t, p: p }); } }); });
    /* the roads a span crosses: the one its two poles stand on, else those of either (all: every one), a road crossed there and back again not */
    var cross = function (p, q, all) { var C = {}, x = 0, a = p.on || {}, b = q.on || {}, two = Object.keys(a).some(function (w) { return b[w]; }); R.G.near(p.x, p.y, q.x, q.y).forEach(function (i) { var s = R.S[i]; if (s.weak || (!all && !(two ? a[s.w] && b[s.w] : a[s.w] || b[s.w]))) return; if (hits(p, q, s)) C[s.w] = { n: ((C[s.w] || {}).n || 0) + 1, big: s.big }; }); Object.keys(C).forEach(function (w) { if (C[w].n % 2) x = Math.max(x, C[w].big ? 2 : 1); }); return x; };
    if (any) {
      var A = {}, tie = function (a, b, l) { (A[a] = A[a] || []).push([b, l]); (A[b] = A[b] || []).push([a, l]); };
      R.S.forEach(function (s) { var L = [{ t: 0, n: s.a }].concat(s.on.sort(function (a, b) { return a.t - b.t; }), [{ t: 1, n: s.b }]); for (var i = 1; i < L.length; i++) tie(L[i - 1].p ? 'p' + L[i - 1].p.i : L[i - 1].n, L[i].p ? 'p' + L[i].p.i : L[i].n, (L[i].t - L[i - 1].t) * s.len); });
      /* from each pole both ways along the roads: the next pole on its own side, and the ones across before it */
      P.forEach(function (p) { if (!p.road) return; var H = new Heap(), done = {}; H.push(0, ['p' + p.i, 0]);
        while (H.a.length) { var h = H.pop(), v = h[1][0], pass = h[1][1]; if (done[v] || h[0] > M * 1.6) continue; done[v] = 1;
          if (typeof v === 'string' && v !== 'p' + p.i && v[0] === 'p') { var q = P[+v.slice(1)], d = Math.hypot(p.x - q.x, p.y - q.y); if (d > M) continue; var x = cross(p, q); put(p, q, d + (x ? d + CROSS * x : 0), x ? 'cross' : 'road'); if (!x || ++pass > 3) continue; }
          (A[v] || []).forEach(function (e) { if (!done[e[0]]) H.push(h[0] + e[1], [e[0], pass]); }); } });
    }
    /* the nearest ones: two poles with no other pole nearer to both (where there is no road, or no road pack) */
    var G = new Grid(M); P.forEach(function (p) { G.add(p.x, p.y, p.x, p.y, p.i); }); P.forEach(function (p) { p.nb = G.near(p.x - M, p.y - M, p.x + M, p.y + M).map(function (i) { return P[i]; }).filter(function (q) { return q !== p && Math.hypot(p.x - q.x, p.y - q.y) <= M; }); });
    P.forEach(function (p) { p.nb.forEach(function (q) { if (q.i < p.i) return; var d = Math.hypot(p.x - q.x, p.y - q.y), site = p.t !== 'pole' || q.t !== 'pole'; if (p.nb.some(function (r) { return r !== q && Math.hypot(p.x - r.x, p.y - r.y) < d && Math.hypot(q.x - r.x, q.y - r.y) < d; })) return;
      var x = any ? cross(p, q, true) : 0; put(p, q, (any && !site ? d * 2 + OFF : d) + (x ? d + CROSS * x : 0), x ? 'cross' : 'near'); }); });
    /* the reference's survey paths: the poles along one, in its order */
    (I.lines || []).forEach(function (L) { var Q = L.map(function (c) { return xy(c[0], c[1]); }), at = 0, W = []; for (var i = 1; i < Q.length; i++) { var s = { ax: Q[i - 1].x, ay: Q[i - 1].y, bx: Q[i].x, by: Q[i].y }, len = Math.hypot(s.bx - s.ax, s.by - s.ay); G.near(Math.min(s.ax, s.bx) - LINE, Math.min(s.ay, s.by) - LINE, Math.max(s.ax, s.bx) + LINE, Math.max(s.ay, s.by) + LINE).forEach(function (j) { var q = onSeg(s, P[j].x, P[j].y); if (q.d <= LINE) W.push({ p: P[j], s: at + q.t * len, d: q.d }); }); at += len; }
      var best = {}; W.forEach(function (w) { if (!best[w.p.id] || w.d < best[w.p.id].d) best[w.p.id] = w; }); Object.keys(best).map(function (q) { return best[q]; }).sort(function (a, b) { return a.s - b.s; }).forEach(function (w, j, Z) { if (!j) return; var a = Z[j - 1].p, d = Math.hypot(a.x - w.p.x, a.y - w.p.y); if (d <= M) put(a, w.p, d * 0.5, 'survey'); }); });
    /* what is there: the spans and the cables */
    (I.spans || []).concat((I.runs || []).reduce(function (L, r) { return L.concat(r.path.slice(1).map(function (b, i) { return [r.path[i], b]; })); }, [])).forEach(function (s) { var a = by[s[0]], b = by[s[1]]; if (a && b) put(a, b, Math.hypot(a.x - b.x, a.y - b.y) * 0.5, 'old'); });
    Object.keys(E).forEach(function (q) { var e = E[q]; adj[e.a].push({ to: e.b, d: e.d, c: e.c, why: e.why }); adj[e.b].push({ to: e.a, d: e.d, c: e.c, why: e.why }); });
    return { adj: adj, by: by, E: E, roads: any };
  }

  /** The tree: from what is there (start: ids; from[id]: the metres from the OLT to it), always the target nearest left, by the shortest way, a share (FAR) of the way back to the
      OLT counted with it (so the cable goes along the main road and into each street from there, not round the block from street to street):
      { up: { id: the point before it }, got: [ids], miss: [ids] }. */
  function grow(X, start, targets, from) {
    var on = {}, up = {}, left = {}, n = 0, far = {}; start.forEach(function (id) { if (X.by[id]) { on[id] = 1; far[id] = (from || {})[id] || 0; } }); targets.forEach(function (id) { if (X.by[id] && !on[id] && !left[id]) { left[id] = 1; n++; } }); var got = [];
    while (n) { var H = new Heap(), done = {}, prev = {}, hit = ''; Object.keys(on).forEach(function (id) { H.push(far[id] * FAR, [id, '']); });
      while (H.a.length) { var h = H.pop(), v = h[1][0]; if (done[v]) continue; done[v] = 1; prev[v] = h[1][1]; if (left[v]) { hit = v; break; } X.adj[v].forEach(function (e) { if (!done[e.to]) H.push(h[0] + e.c, [e.to, v]); }); }
      if (!hit) break; var way = []; for (var q = hit; !on[q]; q = prev[q]) way.unshift(q); way.forEach(function (q) { on[q] = 1; up[q] = prev[q]; far[q] = far[prev[q]] + dist(X.by[prev[q]], X.by[q]); if (left[q]) { delete left[q]; n--; got.push(q); } }); }
    return { up: up, got: got, miss: Object.keys(left) };
  }
  /** The tree as strings: from a point the heaviest way goes on, the others are strings of their own: [{ from (where it leaves), path, kids: [{ at: its place on this path, S }] }]. */
  function strings(up, load, on) {
    var kid = {}, roots = []; Object.keys(up).forEach(function (id) { (kid[up[id]] = kid[up[id]] || []).push(id); }); Object.keys(kid).forEach(function (id) { if (up[id] == null) roots.push(id); });
    var w = {}, sum = function (id0) { var st = [id0], ord = []; while (st.length) { var v = st.pop(); ord.push(v); (kid[v] || []).forEach(function (c) { st.push(c); }); } ord.reverse().forEach(function (v) { w[v] = (load[v] || 0) + (kid[v] || []).reduce(function (t, c) { return t + w[c]; }, 0); }); }; roots.forEach(sum);
    var make = function (from, first) { var S = { from: from, path: [from, first], base: 0, kids: [], load: w[first] }, v = first; for (;;) { var K = (kid[v] || []).slice().sort(function (a, b) { return (on && on[v] ? (b === on[v] ? 1 : 0) - (a === on[v] ? 1 : 0) : 0) || w[b] - w[a] || (a < b ? -1 : 1); }); K.slice(1).forEach(function (c) { S.kids.push({ at: S.path.length - 1, S: make(v, c) }); }); if (!K.length) return S; v = K[0]; S.path.push(v); } };
    return roots.reduce(function (L, r) { return L.concat((kid[r] || []).slice().sort(function (a, b) { return w[b] - w[a] || (a < b ? -1 : 1); }).map(function (c) { return make(r, c); })); }, []);
  }
  /* rule 7 and D19: the NAPs along a cable, four to an LCP, none farther from its N01 than 500 m (600 m rather than leave one alone). Z: [{ i, s (metres along), lcp (an LCP stands
     there, no NAP) }]; has(i): an LCP stands at that place already; first: how many the first one takes (its other NAPs are on the second cable) -> [{ i (where the LCP goes), z, has }] */
  function walkNaps(Z, U, has, first) {
    var G = [], cur = null; Z.forEach(function (z, k) { if (z.lcp) { cur = { i: z.i, z: [], has: true }; G.push(cur); return; } var d = cur && cur.z.length ? z.s - cur.z[0].s : 0, nx = Z[k + 1], alone = !nx || nx.lcp || nx.s - z.s > U.span, h = has && has(z.i) && !(cur && cur.has && cur.i === z.i), cap = G.length === 1 && first ? first : U.napsPerLcp;
      if (!cur || h || cur.z.length >= cap || d > U.span + U.spanMore || (d > U.span && !alone)) { cur = { i: z.i, z: [z], has: !!h }; G.push(cur); } else cur.z.push(z); }); return G; }
  /* (beta 7.73) Version 1's: two NAPs to an LCP, its N01 and its N02; tiny: the side streets with one NAP on them [{ at: its place on this cable, len }]: one that leaves at or after an
     N01, before the next NAP, has that LCP's N02 (on a branch) -> the same, with kid: the side street */
  function walkNaps1(Z, U, has, tiny) {
    var G = [], cur = null, took = []; Z.forEach(function (z, k) { if (z.lcp) { cur = { i: z.i, z: [], has: true, cap: U.napsPerLcp }; G.push(cur); return; } var d = cur && cur.z.length ? z.s - cur.z[0].s : 0, nx = Z[k + 1], h = has && has(z.i) && !(cur && cur.has && cur.i === z.i);
      if (cur && !h && cur.z.length < cur.cap && d <= U.span + U.spanMore) { cur.z.push(z); return; } var K = (tiny || []).filter(function (q) { return took.indexOf(q) < 0 && q.at >= z.i && (!nx || nx.lcp || nx.i > q.at) && q.len <= U.span + U.spanMore; })[0] || null; if (K) took.push(K);
      cur = { i: z.i, z: [z], has: !!h, cap: K ? U.napsPerLcp - 1 : U.napsPerLcp, kid: K }; G.push(cur); }); return G; }
  /* (beta 7.81, the owner, 26 Dec 2026: "LCP must be maximized and should not be treated as unlimited. design anchors on the lowest LCP design as much as possible") The fewest 1:4s for the NAPs of a string and of
     the streets that leave it, no NAP farther along the cable from its LCP than q.lim. A 1:4 has four outputs, a NAP takes one for each of its splitters (z.w). An LCP stands at its nearest NAP, or, where only side streets
     meet, in a closure at that corner (q.can); it takes what follows it on the string up to the next LCP and, whole, the side streets that leave there (kids), so that what a street has too little of for a 1:4 of its own goes
     with its neighbours. The same number: the one that needs the 100 m extra the least, then the one that fills its first 1:4s, then the shorter way. S.cost: [1:4s, NAPs past q.span, how full the first ones are, metres]; S.groups: [{ i: the LCP's place, z, kids, clo }] */
  var OUTS = 4, plus = function (a, b) { return a.map(function (v, i) { return v + b[i]; }); }, less = function (a, b) { for (var i = 0; i < 4; i++) if (Math.abs(a[i] - b[i]) > 1e-6) return a[i] < b[i]; return false; };
  function fewest(S, q) {
    S.kids.forEach(function (k) { fewest(k.S, q); }); S.all = { n: 0, w: 0, far: 0, m: 0, lcp: false }; var A = S.all, take = function (n, w, far, m) { A.n += n; A.w += w; A.far = Math.max(A.far, far); A.m += m; }, E = S.Z.map(function (z) { if (z.lcp || z.has) A.lcp = true; if (!z.lcp) take(1, z.w, z.s, z.s); return { i: z.i, s: z.s, w: z.w, z: z, own: !!(z.lcp || z.has), bare: !!z.lcp }; }), base = [0, 0, 0, 0];
    S.kids.forEach(function (k) { var a = k.S.all, d = S.s[k.at]; if (a.lcp) A.lcp = true; if (!a.n) { if (a.lcp) base = plus(base, k.S.cost); return; } take(a.n, a.w, d + a.far, a.m + d * a.n); if (!a.lcp && a.w <= OUTS && a.n <= q.most && a.far <= q.lim) E.push({ i: k.at, s: d, w: a.w, n: a.n, far: a.far, m: a.m, k: k }); else base = plus(base, k.S.cost); });
    E.sort(function (a, b) { return a.i - b.i || (a.k ? 1 : 0) - (b.k ? 1 : 0) || (a.k ? a.w - b.w || a.far - b.far : 0); }); var n = E.length, B = []; B[n] = { c: [0, 0, 0, 0] };
    for (var j = n - 1; j >= 0; j--) { var x = E[j], best = x.k ? { c: plus(x.k.S.cost, B[j + 1].c), to: j + 1 } : null; if (!x.k || q.can(S.path[x.i])) {
      var Z = [], K = [], skip = [0, 0, 0, 0], w = 0, m = 0, long = 0; for (var e = j; e < n; e++) { var y = E[e], d = y.s - x.s; if (y.own && e > j) break; if (y.bare) { if (e > j) break; } else if (!y.k) { if (w + y.w > OUTS || Z.length + 1 > q.most || d > q.lim) break; Z.push(y); w += y.w; m += d; if (d > q.span) long++; } else if (d + y.far <= q.lim) K.push(y); else skip = plus(skip, y.k.S.cost);
        /* which of the side streets it takes: what saves the most */
        var C = K.slice().sort(function (a, b) { return (a === x ? -1 : b === x ? 1 : 0) || b.k.S.cost[0] - a.k.S.cost[0] || a.w - b.w || a.far - b.far; }), T = C.slice(0, 9), pick = null; for (var bits = 0; bits < 1 << T.length; bits++) { if (x.k && !(bits & 1)) continue; var w2 = w, n2 = Z.length, m2 = m, l2 = long, c2 = skip, M = []; C.forEach(function (y2, t) { if (t < 9 && bits & (1 << t)) { w2 += y2.w; n2 += y2.n; m2 += y2.m + (y2.s - x.s) * y2.n; if (y2.s - x.s + y2.far > q.span) l2++; M.push(y2.k); } else c2 = plus(c2, y2.k.S.cost); });
          if (w2 > OUTS || n2 > q.most || (x.k && M.length + (Z.length ? 1 : 0) < 2)) continue; var c = plus(plus([1, l2, B[e + 1].c[2] / 8 - B[e + 1].c[2] - n2, m2 + (x.k ? 1 : 0)], c2), B[e + 1].c); if (!pick || less(c, pick.c)) pick = { c: c, to: e + 1, g: { i: x.i, z: Z.map(function (v) { return v.z; }), kids: M, clo: !!x.k, has: x.own } }; }
        if (pick && (!best || less(pick.c, best.c))) best = pick; } } B[j] = best; }
    S.cost = plus(base, B[0].c); S.groups = []; for (var p = 0; p < n; p = B[p].to) if (B[p].g) S.groups.push(B[p].g); return S;
  }
  /* whose NAPs are whose: { a cable's fid: [{ i, pole, s }] } along it, a NAP on a leg and on what carries it the leg's */
  function own(T, B, by) { var M = {}, two = function (c) { return c.second ? 1 : 0; }; T.cables.forEach(function (c) { var s = 0; c.s = c.ids.map(function (id, i) { return i ? (s += dist(by[c.ids[i - 1]], by[id])) : 0; }); });
    B.forEach(function (b) { if (b.lcp) return; var W = T.cables.map(function (c) { return { c: c, i: c.ids.indexOf(b.pole) }; }).filter(function (w) { return w.i >= 0; }); if (!W.length) return; var S = W.filter(function (w) { return w.c.role === 'sub' && w.i > 0; }); if (S.length) W = S;
      W = W.filter(function (w) { return !W.some(function (q) { return q !== w && q.c.up === w.c.fid && !two(q.c); }); }).sort(function (p, q) { return two(p.c) - two(q.c); }); (M[W[0].c.fid] = M[W[0].c.fid] || []).push({ i: W[0].i, pole: b.pole, s: W[0].c.s[W[0].i] }); });
    Object.keys(M).forEach(function (f) { M[f].sort(function (p, q) { return p.i - q.i; }); }); return M; }
  /* an existing cable's NAPs and LCPs in order, and is it a second cable (NAPs only, from the first box of the cable it leaves)? */
  function along(c, M, lcp) { var Z = M[c.fid] || []; return Z.concat(c.ids.map(function (id, i) { return lcp[id] && !Z.some(function (z) { return z.i === i; }) ? { i: i, s: c.s[i], lcp: true } : null; }).filter(function (z) { return z && (z.i || c.up); })).sort(function (p, q) { return p.i - q.i || (p.lcp ? -1 : 1); }); }

  var size = function (n) { return SIZES.filter(function (s) { return s >= n; })[0] || SIZES[SIZES.length - 1]; };
  /** The network's points: the poles, what stands on a cable or a span already, the OLT site. */
  function pointsOf(I) { var on = {}; (I.runs || []).forEach(function (r) { r.path.forEach(function (id) { on[id] = 1; }); }); (I.spans || []).forEach(function (s) { on[s[0]] = on[s[1]] = 1; });
    return I.records.filter(function (r) { return isFinite(r.lat) && isFinite(r.lon) && (r.element === 'Pole' || on[r.id] || (r.element === 'Site' && r.siteKind === 'OLT')); }).map(function (r) { return { id: r.id, lat: +r.lat, lon: +r.lon, t: r.element === 'Pole' ? 'pole' : r.element === 'Site' ? 'site' : 'box' }; }); }
  var nm = function (I, id) { var r = I.records.filter(function (x) { return x.id === id; })[0] || {}; return String(r.poleId || '').split(' / ')[0].trim() || 'a pole with no ID'; };

  function link(I, o) {
    o = o || {}; var U = O.setOf(o.meta || {}).rules, V1 = O.setOf(o.meta || {}).ver === 1, LC = U.legCores || 12, M = o.maxSpan || 200, notes = [], out = { runs: [], away: [], loose: 0, notes: notes, n: {} }, P = pointsOf(I); if (o.out) P = P.filter(function (p) { return p.t !== 'pole' || !o.out[p.id]; });
    var olt = I.records.filter(function (r) { return r.element === 'Site' && r.siteKind === 'OLT'; })[0]; if (!olt) { out.why = 'Put the OLT site first (Add Pin \u203a OLT): the feeder starts there.'; return out; }
    var T = O.tree({ records: I.records, runs: I.runs || [] }, o.meta), X = edges({ points: P, runs: I.runs, spans: I.spans, roads: I.roads, lines: I.lines }, { maxSpan: M }), start = [olt.id], mine = {}, from = {}; out.X = X; out.roads = X.roads; out.from = from;
    T.cables.forEach(function (c) { var m = c.at; c.ids.forEach(function (id, i) { if (i) m += dist(X.by[c.ids[i - 1]], X.by[id]); if (!mine[id]) { mine[id] = c; start.push(id); from[id] = m; } }); });
    /* what is to be reached: the boxes; with none in the project every pole */
    var ord = +(((o.meta || {}).odn || {}).ord) === 1, fresh = !T.cables.length, Q = { span: U.span, lim: U.span + U.spanMore, most: V1 ? OUTS : U.napsPerLcp, can: function (id) { var p = X.by[id]; return !V1 && p && p.t === 'pole' && !(wt[id] || []).length; } };
    var on = {}; start.forEach(function (id) { on[id] = 1; }); var B = O.boxes({ records: I.records, runs: I.runs || [] }, on), load = {}, wt = {}, tgt = []; B.forEach(function (b) { if (b.lcp) { if (!load[b.pole]) load[b.pole] = 0; } else { load[b.pole] = (load[b.pole] || 0) + 1; (wt[b.pole] = wt[b.pole] || []).push(O.splitsOf(o.meta || {}, b.key, O.ports(b.t))); } if (tgt.indexOf(b.pole) < 0) tgt.push(b.pole); }); var all = !tgt.length; if (all) { tgt = P.filter(function (p) { return p.t === 'pole'; }).map(function (p) { return p.id; }); tgt.forEach(function (id) { load[id] = 1; }); }
    var g = grow(X, start, tgt, from); g.miss.concat(tgt.filter(function (id) { return !X.by[id]; })).forEach(function (id) { var p = X.by[id], near = p ? X.adj[id].length : 0; out.away.push({ id: id, why: !p ? 'not on a pole' : near ? 'its poles are more than ' + M + ' m from the rest' : 'no pole within ' + M + ' m of it' }); });
    var used = {}; Object.keys(g.up).forEach(function (id) { used[id] = 1; }); out.loose = all ? 0 : P.filter(function (p) { return p.t === 'pole' && !used[p.id] && !on[p.id] && tgt.indexOf(p.id) < 0; }).length;
    var span = function (a, b) { return dist(X.by[a], X.by[b]); }, lcp = {}; B.forEach(function (b) { if (b.lcp) lcp[b.pole] = 1; });
    var run = function (role, cores, path, on) { if (path.length > 1) out.runs.push({ role: role, cores: cores, path: path, own: !on }); }; /* (own: a cable that starts there, not the last one going on) */
    var full = {}; T.legs.forEach(function (g) { for (var x = T.cables.filter(function (c) { return c.fid === g.fid; })[0]; x; x = T.cables.filter(function (c) { return c.fid === x.up; })[0]) full[x.fid] = (full[x.fid] || 0) + 1; }); var gone = {}, M0 = own(T, B, X.by); out.T0 = T; out.M0 = M0; out.lcp = lcp; out.gone = gone; out.at = []; /* (at: where the auto design puts an LCP: { path, i, lo: the first place on it that is this cable's }) */
    if (all) { var way = function (S, root) { run(root ? 'feeder' : 'way', root ? U.feeder || 72 : LC, S.path); S.kids.forEach(function (k) { way(k.S); }); }; strings(g.up, load).forEach(function (S) { way(S, S.from === olt.id); }); }
    else strings(g.up, load, o.design && fresh ? best() : null).forEach(function (S) { S.root = S.from === olt.id; var c = mine[S.from]; if (!S.root && c && c.role === 'sub' && !c.second && !c.br && c.cores <= LC && c.ids[c.ids.length - 1] === S.from && !gone[c.fid]) { gone[c.fid] = 1; S.goes = c; S.base = c.ids.length - 1; S.path = c.ids.concat(S.path.slice(1)); S.kids.forEach(function (k) { k.at += S.base; }); } if (o.design && fresh) { alongs(S); fewest(S, Q); legs2(S); } else legs(S); total(S); place(S, true); });
    /* (beta 7.81) the auto design of a network with no cable yet: the fewest 1:4s. Which street goes straight on at a corner is changed where that saves one (best) */
    function alongs(S) { var s = [0]; S.path.slice(1).forEach(function (id, i) { s.push(s[i] + span(S.path[i], id)); }); S.s = s; S.Z = []; S.path.forEach(function (id, i) { if (i) { if (lcp[id] && !wt[id]) S.Z.push({ i: i, s: s[i], w: 0, lcp: true }); (wt[id] || []).forEach(function (w, n) { S.Z.push({ i: i, s: s[i], w: w, has: !n && !!lcp[id] }); }); } }); S.kids.forEach(function (k) { alongs(k.S); }); }
    function best() { var on = {}, kid = {}, cost = function () { return strings(g.up, load, on).reduce(function (t, S) { alongs(S); return t + fewest(S, Q).cost[0]; }, 0); }, now = cost(), W = strings(g.up, load), J = [], low = Math.ceil(Object.keys(wt).reduce(function (t, id) { return t + (X.by[id] ? wt[id].reduce(function (a, b) { return a + b; }, 0) : 0); }, 0) / OUTS);
      (function dig(L) { L.forEach(function (S) { S.kids.forEach(function (k) { var v = S.path[k.at]; if (!kid[v]) { kid[v] = []; J.push(v); if (S.path[k.at + 1]) kid[v].push(S.path[k.at + 1]); } kid[v].push(k.S.path[1]); }); dig(S.kids.map(function (k) { return k.S; })); }); })(W);
      for (var turn = 0, more = true; more && turn < 3 && now > low && J.length < 400; turn++) { more = false; J.forEach(function (v) { kid[v].forEach(function (c) { if (now <= low) return; var was = on[v]; if (was === c) return; on[v] = c; var t = cost(); if (t < now) { now = t; more = true; } else if (was) on[v] = was; else delete on[v]; }); }); } return on; }
    /* the groups in legs of five; where each side street's cable starts: at its corner, on the leg's fibers, or, on Version 1 and where the leg has no fiber left for it (F1 and F2 go past a leg's first LCP, F3 has the next one's light), at the LCP itself */
    function legs2(S) { S.kids.forEach(function (k) { legs2(k.S); }); S.legs = []; var G = S.groups.slice(); while (G.length) { var one1 = V1 && G[0].z.filter(function (z) { return z.i > G[0].i; }).length > 2, L = { G: G.splice(0, one1 ? 1 : U.perLeg), second: null, par: 0, brs: [] }; /* (Version 1 has no second cable: a first LCP with three NAPs along its leg has the leg to itself) */ S.legs.push(L); L.G.forEach(function (q, n) {
      var K = q.kids.slice().sort(function (a, b) { return a.at - b.at; }), main = q.z.filter(function (z) { return z.i > q.i; }), away = K.filter(function (k) { return k.at > q.i; }), ride = main.length + away.reduce(function (t, k) { return t + k.S.all.n; }, 0), first = !n && L.G.length > 1, off = [];
      if (V1) off = away; else if (first) away.slice().sort(function (a, b) { return (ride - a.S.all.n > 2 ? 1 : 0) - (ride - b.S.all.n > 2 ? 1 : 0) || S.s[a.at] - S.s[b.at]; }).forEach(function (k) { if (ride > 2) { off.push(k); ride -= k.S.all.n; } }); if (!V1 && first && !ord && main.length < 3 && main.length + K.reduce(function (t, k) { return t + k.S.all.n; }, 0) > (q.clo ? 3 : 2)) off = away; /* (numbered as before beta 7.80: the farthest is the N04, on F3) */ if (!V1 && first && ride > 2 && !K.length) L.par = main[main.length - 1].i;
      var sec = false; q.to = main.length ? main[main.length - 1].i : q.i; K.forEach(function (k) { k.leg = L; var at = off.indexOf(k) >= 0 || k.at === q.i ? q.i : k.at, two = !V1 && !n && at === q.i && !sec; if (two) sec = true; if (at > q.i) q.to = Math.max(q.to, k.at); L.brs.push({ i: at, k: k, second: two }); }); }); } }
    function twigs(S) { S.kids.forEach(function (k) { if (!k.S.all.n) return; run('branch', LC, k.S.path); twigs(k.S); }); } /* (a street off a side street) */
    /* a string's NAPs in legs of five LCPs; a branch with one or two NAPs right after a leg's first LCP: its second cable (D8) */
    function legs(S) {
      var s = [0]; S.path.slice(1).forEach(function (id, i) { s.push(s[i] + span(S.path[i], id)); }); S.s = s; S.Z = []; if (S.goes) S.Z = along(S.goes, M0, lcp); S.path.forEach(function (id, i) { if (i <= S.base && (S.goes || !i)) return; for (var n = 0; n < (load[id] || 0); n++) S.Z.push({ i: i, s: s[i] }); if (!load[id] && lcp[id]) S.Z.push({ i: i, s: s[i], lcp: true }); });
      S.kids.forEach(function (k) { legs(k.S); k.tiny = !k.S.kids.length && k.S.Z.length <= 2 && k.S.Z.length > 0 && !k.S.path.slice(1).some(function (id) { return lcp[id]; }); });
      S.legs = []; var Z = S.Z.slice(), has = function (i) { return lcp[S.path[i]]; };
      if (V1) { /* (Version 1: five LCPs of two NAPs to a leg; a side street with one NAP is a branch of it) */
        var tiny = S.kids.filter(function (k) { return k.tiny && k.S.Z.length === 1 && !k.S.Z[0].lcp; }).map(function (k) { return { at: k.at, len: k.S.s[k.S.s.length - 1], k: k }; }).sort(function (a, b) { return a.at - b.at; }), G1 = walkNaps1(Z, U, has, tiny);
        while (G1.length) { var L1 = { G: G1.splice(0, U.perLeg), second: null, par: 0, brs: [] }; L1.G.forEach(function (g) { if (g.kid) { g.kid.k.leg = L1; L1.brs.push({ i: g.i, k: g.kid.k }); } }); S.legs.push(L1); } return; }
      while (Z.length) { var z0 = Z[0], pick = null, G = walkNaps(Z, U, has);
        var n0 = G[0].z[0] || z0; if (!(S.goes && !S.legs.length && T.cables.some(function (c) { return c.second && c.ids[0] === S.path[G[0].i]; }))) S.kids.filter(function (k) { return k.tiny && !k.leg && k.at >= G[0].i && s[k.at] - n0.s + k.S.s[k.S.s.length - 1] <= U.span + U.spanMore; }).sort(function (a, b) { return s[a.at] + a.S.s[a.S.s.length - 1] - s[b.at] - b.S.s[b.S.s.length - 1]; }).some(function (k) { var G2 = walkNaps(Z, U, has, U.napsPerLcp - k.S.Z.length); if (G2[1] && G2[1].i <= k.at) return false; pick = k; G = G2; return true; });
        /* (more LCPs on the leg, no branch: the first one's N03 and N04 get their second cable along the leg's own poles, F3 has the next LCP's light) */
        var g0 = G[0], par = !pick && G.length > 1 && g0.z.length > 3 && (o.design || g0.has) && g0.z[2].i > g0.i && !(S.goes && !S.legs.length && T.cables.some(function (c) { return c.second && c.ids[0] === S.path[g0.i]; })) ? g0.z[g0.z.length - 1].i : 0;
        var L = { G: G.slice(0, U.perLeg), second: pick, par: par }; if (pick) pick.leg = L; S.legs.push(L); Z = Z.slice(L.G.reduce(function (n, q) { return n + q.z.length; }, 0) + L.G.filter(function (q) { return q.has && Z.some(function (z) { return z.lcp && z.i === q.i; }); }).length); }
    }
    function total(S) { return (S.total = S.legs.length + S.kids.reduce(function (n, k) { return n + (k.leg ? 0 : total(k.S)); }, 0)); }
    /* a new cable off one that was there: off the first one up its way that has room for its legs (a 12C leg has none); with none, a feeder of its own from the OLT */
    function room4(S, n) { var c = S.goes || mine[S.from], i = S.goes ? 0 : c.ids.indexOf(S.from), pre = [], up = function () { i = Math.max(0, T.cables.filter(function (x) { return x.fid === c.up; })[0] ? c.ui : 0); c = T.cables.filter(function (x) { return x.fid === c.up; })[0]; };
      if (S.goes) up(); while (c) { var left = (c.cores || SIZES[SIZES.length - 1]) - ((full[c.fid] || 0) + n) * U.legFibers; if (left >= 0 && c.cores > LC) { for (var x = c; x; x = T.cables.filter(function (q) { return q.fid === x.up; })[0]) full[x.fid] = (full[x.fid] || 0) + n; S.pre = pre; return; } pre = c.ids.slice(0, i).concat(pre); up(); }
      S.pre = pre; S.own = true; }
    function place(S, top) {
      var kids = S.kids.filter(function (k) { return !k.leg; }), rest = S.legs.filter(function (L) { return !(S.goes && L === S.legs[0]); }), total = rest.length + kids.reduce(function (n, k) { return n + k.S.total; }, 0), prev = 0, last = 0, cut = function (a, b) { return (a ? [] : S.pre || []).concat(S.path.slice(a, b + 1)); };
      if (top && !S.root && total) room4(S, total); var root = S.root || S.own, one = !root && total <= 1;
      if (one && !rest.length && kids.length) kids[0].S.pre = (S.pre || []).concat(S.path.slice(0, kids[0].at)); /* (one leg, on a side street: it comes all the way itself) */
      S.legs.forEach(function (L) { var e = L.G[L.G.length - 1]; L.a = L.G[0].i; L.b = e.to != null ? e.to : e.z.length ? e.z[e.z.length - 1].i : e.i; if (rest.indexOf(L) < 0) { L.tap = S.base; prev = L.b; return; } if (one) { L.tap = 0; return; } var t = L.a - 1, q = t; if (S.root && t < 1) t = 1; else { while (q > prev && (load[S.path[q]] || lcp[S.path[q]])) q--; if (q > prev || (q === prev && !load[S.path[q]] && q > (S.root ? 0 : -1))) t = q; } L.tap = Math.max(t, S.root ? 1 : 0); last = Math.max(last, L.tap); prev = L.b; });
      /* (the last leg starts where the last street leaves: the big cable goes no farther than it has to) */
      var Z = rest[rest.length - 1], far = kids.reduce(function (n, k) { return Math.max(n, k.at); }, 0), b0 = S.legs.length > 1 ? S.legs[S.legs.length - 2].b : 0; if (Z && !one && far > S.base && far >= b0 && far < Z.tap) { Z.tap = far; last = rest.reduce(function (n, L) { return Math.max(n, L.tap); }, 0); }
      kids.forEach(function (k) { last = Math.max(last, k.at); }); var need = (root ? total : total - rest.filter(function (L) { return !L.tap; }).length) * U.legFibers;
      if (!one && (last || root) && need) run(root ? 'feeder' : 'carrier', size(Math.max(root ? 72 : 24, need)), cut(0, last)); if (need > SIZES[SIZES.length - 1]) notes.push(need / U.legFibers + ' legs need ' + need + ' fibers: more than one ' + SIZES[SIZES.length - 1] + 'C.');
      S.legs.forEach(function (L) { var on = rest.indexOf(L) < 0; L.G.forEach(function (q) { if (!q.has) out.at.push({ path: S.path, i: q.i, lo: on ? 0 : L.tap, clo: q.clo }); }); run('leg', LC, on ? S.path.slice(S.base, L.b + 1) : cut(L.tap, L.b), on); (L.brs || []).forEach(function (q) { run(q.second ? 'second' : 'branch', q.second ? U.second || 12 : LC, S.path.slice(q.i, q.k.at + 1).concat(q.k.S.path.slice(1))); if (q.k.S.all) twigs(q.k.S); }); if (L.par) run('second', U.second || 12, S.path.slice(L.a, L.par + 1)); if (L.second) run('second', U.second || 12, S.path.slice(L.a, L.second.at + 1).concat(L.second.S.path.slice(1))); }); kids.forEach(function (k) { place(k.S); });
    }
    /* in numbers */
    var seen = {}; out.spans = []; out.runs.forEach(function (r) { r.path.slice(1).forEach(function (b, i) { var k = key(r.path[i], b); if (!seen[k]) { seen[k] = 1; out.spans.push([r.path[i], b]); } }); });
    var E = out.spans.map(function (q) { return X.E[key(q[0], q[1])] || { d: span(q[0], q[1]), why: 'old' }; }), kind = function (w) { return E.filter(function (e) { return e.why === w; }).length; }; out.n = { spans: E.length, m: Math.round(E.reduce(function (t, e) { return t + e.d; }, 0)), long: Math.round(E.reduce(function (t, e) { return Math.max(t, e.d); }, 0)), cross: kind('cross'), survey: kind('survey'), near: kind('near'), reached: g.got.length };
    if (!X.roads && E.length) notes.push('No roads found for this place (no road pack, none online): linked by the nearest poles. Check the corners and the crossings.'); return out;
  }

  /* ---- the auto design ---- */
  var put = function (r, what, nap) { var b = r.boq = Object.assign({}, r.boq); if (what === 'clo') { r.closure = true; b.cloSt = 'New'; return; } var t = what === 'lcp' ? 'LCP 1x4' : nap; if (!r.nap) { r.nap = true; b.napType = t; b.napSt = 'New'; r.napId = ''; } else { r.nap2 = true; b.nap2Type = t; b.nap2St = 'New'; r.nap2Id = ''; } };
  var room = function (r) { return r && r.element !== 'Site' && !(r.nap && r.nap2); };
  /** Scenario 2: the NAPs a cluster's lines need (its name's ending, D15), spread along its poles: { add: [ids], say: [..] }. */
  function clusterNaps(I, o, meta, L) {
    var size0 = O.setOf(meta).nap, add = [], say = [], more = 0; var C = (I.areas || []).filter(function (a) { return a.k === 'cluster'; }), have = {}; O.boxes({ records: I.records, runs: I.runs || [] }, {}).forEach(function (b) { if (!b.lcp) have[b.pole] = (have[b.pole] || 0) + 1; });
    C.forEach(function (a) { var n = O.lineCount(a.name); if (n == null) { say.push('Cluster ' + (a.name || '(no name)') + ' has no line count in its name (as "cluster1 - 40L"): no NAP placed for it.'); return; }
      var inside = I.records.filter(function (r) { return r.element === 'Pole' && O.within([+r.lat, +r.lon], a.pts); }), all = Math.ceil(n / size0), is = inside.reduce(function (t, r) { return t + (have[r.id] || 0); }, 0), need = all - is; if (need <= 0) return;
      if (is && o.clusters !== 'all') { more += need; say.push('Cluster ' + a.name + ' has ' + is + ' of the ' + all + ' NAPs its ' + n + ' lines need (1:' + size0 + ').'); return; }
      var ok = {}; inside.forEach(function (r) { if (room(r) && !r.nap && add.indexOf(r.id) < 0 && L.X.by[r.id]) ok[r.id] = 1; });
      /* the cluster's poles in the order a cable passes them, and as many of them as it needs, evenly along it */
      var olt = I.records.filter(function (r) { return r.element === 'Site' && r.siteKind === 'OLT'; })[0], g = grow(L.X, [olt.id].concat(Object.keys(L.on || {})), Object.keys(ok), L.from), W = {}, seq = [], at = 0; g.got.forEach(function (id) { W[id] = 1; });
      var walk = function (S) { S.path.forEach(function (id, i) { if (i) at += dist(L.X.by[S.path[i - 1]], L.X.by[id]); if (ok[id] && !seq.some(function (q) { return q.id === id; })) { seq.push({ id: id, s: at, of: S }); S.has = (S.has || 0) + 1; } }); S.kids.forEach(function (k) { k.S.side = 1; walk(k.S); }); }; strings(g.up, W).forEach(function (S) { walk(S); }); inside.forEach(function (r) { if (ok[r.id] && (L.on || {})[r.id]) seq.unshift({ id: r.id, s: 0 }); });
      for (var j = seq.length - 1; j >= 0 && seq.length > need; j--) if (seq[j].of && seq[j].of.side && seq[j].of.has === 1) seq.splice(j, 1); /* (a pole alone up a side street: only when the others are not enough) */
      var s0 = seq.length ? seq[0].s : 0, len = seq.length ? seq[seq.length - 1].s - s0 : 0, got = 0; for (var i = 0; i < need && seq.length; i++) { var want = s0 + len * (i + 0.5) / need, b = 0; seq.forEach(function (q, j) { if (Math.abs(q.s - want) < Math.abs(seq[b].s - want)) b = j; }); add.push(seq[b].id); seq.splice(b, 1); got++; }
      if (got < need) say.push('Cluster ' + a.name + ' needs ' + need + ' more NAP' + (need === 1 ? '' : 's') + ' (1:' + size0 + ') and has ' + got + ' free pole' + (got === 1 ? '' : 's') + ' inside it that can be reached.'); });
    return { add: add, say: say, more: more };
  }
  /** (beta 7.81, the owner: "if there is an update, allow user to click auto design as needed to recompute") The project as it is without the design it has: its new cables, the LCPs and the closures the app put (their
      marks, boq.odnApp). The NAPs, the poles, what is existing and what was put by hand stay. { I, runs: [fid], lcps: [record], clos: [record] } */
  function bare(I) {
    var out = { runs: [], lcps: [], clos: [] }, has = function (r, m) { return (' ' + ((r.boq || {}).odnApp || '') + ' ').indexOf(' ' + m + ' ') >= 0; };
    var R = I.records.map(function (r0) { var r = r0, b = r.boq || {}, cut = function (f) { if (r === r0) r = Object.assign({}, r0, { boq: Object.assign({}, r0.boq) }); f(r); };
      if (r0.nap && r0.nap2 && has(r0, 'n2') && O.isLcp(b.nap2Type) && b.nap2St !== 'Existing') { cut(function (q) { q.nap2 = false; q.nap2Id = ''; }); out.lcps.push(r0.id); } else if (r0.nap && !r0.nap2 && has(r0, 'n1') && O.isLcp(b.napType) && b.napSt !== 'Existing') { cut(function (q) { q.nap = false; q.napId = ''; }); out.lcps.push(r0.id); }
      if (r0.closure && has(r0, 'clo') && b.cloSt !== 'Existing') { cut(function (q) { q.closure = false; q.closureId = ''; }); out.clos.push(r0.id); } return r; });
    var K = (I.runs || []).filter(function (r) { if (r.ex) return true; out.runs.push(r.fid); return false; }); out.I = Object.assign({}, I, { records: R, runs: K }); return out;
  }
  /** o.again: all of it worked out anew (bare()); the answer has takes: what it takes away. */
  function design(I, o) {
    if (o && o.again) { var Q0 = bare(I), m1 = o.meta || {}, D0 = design(Q0.I, Object.assign({}, o, { again: false, meta: Object.assign({}, m1, { odn: Object.assign({}, m1.odn, { ord: 1, lock: null }) }) })); D0.takes = Q0; return D0; }
    o = o || {}; var meta = o.meta || {}, U = O.setOf(meta).rules, V1 = O.setOf(meta).ver === 1, nap = O.napType(meta), P = { records: I.records.map(function (r) { return Object.assign({}, r, { boq: Object.assign({}, r.boq) }); }), runs: (I.runs || []).slice() }, by = {}, boxes = {}; P.records.forEach(function (r) { by[r.id] = r; });
    var box = function (id, what) { var b = boxes[id] = boxes[id] || { id: id, nap: 0, lcp: 0, clo: 0 }; b[what]++; put(by[id], what, nap); }, J = function () { return { records: P.records, runs: P.runs, spans: I.spans, roads: I.roads, lines: I.lines, areas: I.areas }; };
    var first = link(J(), o); if (first.why) return first; var say = [], more = 0;
    if (o.clusters !== false && (I.areas || []).some(function (a) { return a.k === 'cluster'; })) { first.on = {}; O.tree(P, meta).cables.forEach(function (c) { c.ids.slice(1).forEach(function (id) { first.on[id] = 1; }); }); var c2 = clusterNaps(J(), o, meta, first); c2.add.forEach(function (id) { box(id, 'nap'); }); say = c2.say; more = c2.more; }
    if (!P.records.some(function (r) { return (r.nap && !O.isLcp(r.boq.napType) && !O.isDummy(r.boq.napType)) || (r.nap2 && !O.isLcp(r.boq.nap2Type)) || r.element === 'NAP'; })) { first.why = 'No NAPs yet: put them on their poles, or draw the clusters with their lines in the name (as "cluster1 - 40L").'; first.runs = []; first.notes = say; return first; }
    var L = link(J(), Object.assign({}, o, { design: true })); L.notes = say.concat(L.notes); var add = function (r) { if (L.runs.indexOf(r) < 0) L.runs.push(r); r.fid = 'new' + (I.runs || []).length + '-' + (L.runs.indexOf(r) + 1); P.runs.push({ fid: r.fid, n: 1000 + P.runs.length, ex: false, size: r.cores, cid: '', path: r.path, own: r.own }); }; L.runs.forEach(add);
    /* the LCPs: along each cable one for every four NAPs, in its N01's box; no room there: in a closure before it. The new cables' as link() laid them; then the cables that were there */
    var T = L.T0, cable = {}, lcp = L.lcp, M = L.M0, spots = L.at.map(function (q) { return { ids: q.path, i: q.i, lo: q.lo, clo: q.clo }; }); T.cables.forEach(function (c) { cable[c.fid] = c; });
    T.cables.forEach(function (c) { if (L.gone[c.fid] || c.second || !(M[c.fid] || []).length) return; var u = cable[c.up], K = T.cables.filter(function (k) { return k.up === c.fid; });
      if (V1) { var one = function (k) { return !lcp[k.ids[0]] || k.br ? (M[k.fid] || []).length === 1 && !(M[k.fid] || []).some(function (z) { return lcp[z.pole]; }) && !T.cables.some(function (q) { return q.up === k.fid; }) : false; }; /* (Version 1: a cable with one NAP that leaves a leg: a branch, its NAP the N02 of the LCP before) */
        if (u && u.role === 'sub' && one(c) && (M[c.up] || []).length) return; walkNaps1(along(c, M, lcp), U, function (i) { return lcp[c.ids[i]]; }, c.role === 'sub' ? K.filter(one).map(function (k) { return { at: c.ids.indexOf(k.ids[0]), len: k.s[k.s.length - 1] }; }) : []).forEach(function (g) { if (!g.has) spots.push({ ids: c.ids, i: g.i, lo: 0 }); }); return; }
      if (u && !K.length && M[c.fid].length <= 2 && (M[c.up] || [])[0] && M[c.up][0].pole === c.ids[0] && !M[c.fid].some(function (z) { return lcp[z.pole]; })) return; /* (a second cable drawn before its LCP) */
      var two = K.filter(function (k) { return !lcp[k.ids[0]] || k.second; }).filter(function (k) { return k.ids[0] === M[c.fid][0].pole && (M[k.fid] || []).length && (M[k.fid] || []).length <= 2; })[0];
      var G = walkNaps(along(c, M, lcp), U, function (i) { return lcp[c.ids[i]]; }, two ? U.napsPerLcp - M[two.fid].length : 0), g0 = G[0]; G.forEach(function (g) { if (!g.has) spots.push({ ids: c.ids, i: g.i, lo: 0 }); });
      if (!two && G.length > 1 && g0.z.length > 3 && g0.z[2].i > g0.i) add({ role: 'second', cores: U.second || 12, path: c.ids.slice(g0.i, g0.z[g0.z.length - 1].i + 1), own: true }); });
    spots.forEach(function (q) { var i = q.i, id = q.ids[i], j = i; if (room(by[id])) { box(id, 'lcp'); lcp[id] = 1; if (q.clo && !by[id].closure) box(id, 'clo'); return; } var busy = function (n) { return !room(by[q.ids[n]]) || by[q.ids[n]].nap || lcp[q.ids[n]]; };
      do { j--; } while (j > q.lo && j > i - 6 && busy(j)); if (j >= Math.max(q.lo, 1) && !busy(j)) { id = q.ids[j]; box(id, 'lcp'); lcp[id] = 1; if (!by[id].closure) box(id, 'clo'); } else L.notes.push(nm(I, q.ids[i]) + ' has two boxes already and no free pole before it: put its LCP by hand.'); });
    /* the closures: where a cable leaves another (a second cable leaves its N01: none) */
    O.tree(P, meta).cables.forEach(function (c) { var id = c.ids[0]; if (!c.up || c.second || (c.br && by[id] && by[id].nap) || !by[id] || by[id].element !== 'Pole' || by[id].closure) return; box(id, 'clo'); });
    L.T = O.tree(P, meta); L.P = P; L.boxes = Object.keys(boxes).map(function (k) { return boxes[k]; }); var sum = function (k) { return L.boxes.reduce(function (t, b) { return t + b[k]; }, 0); }; L.n.naps = sum('nap'); L.n.lcps = sum('lcp'); L.n.clos = sum('clo'); L.more = more; return L;
  }
  return { bare: bare, link: link, design: design, edges: edges, pointsOf: pointsOf, walkNaps: walkNaps, walkNaps1: walkNaps1, strings: strings, grow: grow };
});
