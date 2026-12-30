/* G-eSAA · ODN splicing · the way a light goes (beta 7.76, the owner: "can you add link highlighter (same on the access) showing where it passes through if I clicked a fiber or NAP ports or ODF ports or Splitter
   (show NAPs it splitted into if a 1:4 splitter is selected or a ODF ports)?"). Rules only, no page: splpage.js draws them over the sheets.
     of(B, q)       q: { lcp } | { lcp, out } | { nap } | { port } | { fid, f, i0, i1 } (a fiber of a cable between two of its places) | { fid, a, b, i0, i1 } (several) | { fid } (all that a cable carries)
                       (beta 7.83) | { odf: 1 } (every link of the ODF) | { clo: a record's id } (what is spliced in that closure: the cables that start there, or the one it stands in the middle of)
                    → { segs: [{ fid, f, i0, i1 }], outs, lcps, naps, ports: {…: 1}, lit, port (the ODF's), spare } (null: nothing there)
     on(T, tr)      does a part of a drawing lie on it: its tag, or several (spldraw.js puts them: ['c', cable, i0, i1] | ['d'] (the ODF) | ['f', cable, from, to, i0, i1] | ['l', lcp] | ['o', lcp, output] | ['z', nap] | ['p', port, port])
     ask(B, tr)     what a tapped tag asks for (q)
     say(B, q, T)   { name, sub } in words */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./spl.js')); else root.GeOdnTrace = factory(root.GeOdnSpl); })(typeof self !== 'undefined' ? self : this, function (X) {
  'use strict';
  function none() { return { segs: [], outs: {}, lcps: {}, naps: {}, ports: {}, lit: false, port: 0, spare: false }; }
  function way(T, P) { P.forEach(function (p) { T.segs.push({ fid: p.fid, f: p.f, i0: p.i0, i1: p.i1, up: p.up }); }); }
  /* an LCP's feed from the ODF, and what these outputs of its 1:4 go to */
  function light(B, T, key, outs) {
    var l = B.lcp[key]; if (!l) return; T.lit = true; if (!T.lcps[key]) { T.lcps[key] = 1; way(T, l.feed.path); if (l.feed.ok && l.feed.port) { T.ports[l.feed.port] = 1; T.port = T.port || l.feed.port; } }
    outs.forEach(function (n) { var o = l.outs[n]; if (!o || T.outs[key + '|' + n]) return; T.outs[key + '|' + n] = 1; way(T, o.path); if (o.to && !o.cap) T.naps[o.to] = 1; });
  }
  var ALL = [1, 2, 3, 4];
  /* a fiber with no light: from the ODF's side to where it ends, through the closures it is spliced in, as far as no light is on it */
  function run(B, T, fid, f, at) {
    var c = B.cab[fid], seen = {}, go = function (k, u, i, d) {
      if (seen[k.fid + '|' + u + '|' + d]) return; seen[k.fid + '|' + u + '|' + d] = 1; var L = (k.used[u] || []), n = k.ids.length - 1, a = i, b = i, end = d < 0 ? 0 : n;
      L.forEach(function (s) { if (d < 0 && s.i1 <= i) end = Math.max(end, s.i1); if (d > 0 && s.i0 >= i) end = Math.min(end, s.i0); });
      /* (down: cut where it is spliced onto another cable; up: at its start, onto the one it comes from) */
      var J = B.joints.filter(function (q) { return q.up === k.fid && q.pairs.some(function (p) { return p[0] === u; }); }), j = d > 0 ? J.filter(function (q) { return q.i > i && q.i <= end; }).sort(function (x, y) { return x.i - y.i; })[0] : null; if (j) end = j.i; else if (d < 0) J.forEach(function (q) { if (q.i < i) end = Math.max(end, q.i); });
      if (d < 0) a = end; else b = end; if (b > a) T.segs.push({ fid: k.fid, f: u, i0: a, i1: b, up: !a && (d < 0 || i === 0 && k !== c) }); if (j) { go(B.cab[j.fid], j.pairs.filter(function (p) { return p[0] === u; })[0][1], 0, 1); return; }
      if (d < 0 && end === 0) { var up = B.joint[k.fid], q = up && up.pairs.filter(function (p) { return p[1] === u; })[0]; if (q) go(B.cab[up.up], q[0], up.i, -1); else if (!k.up) { var pt = B.portOf(k, u); if (pt) { T.ports[pt] = 1; T.port = pt; } } } };
    if (!c || f < 1 || f > c.cores) return; T.spare = true; go(c, f, at, -1); go(c, f, at, 1);
  }
  function of(B, q) {
    var T = none(); if (!B || !q) return null;
    if (q.odf) { B.lcps.forEach(function (l) { light(B, T, l.key, ALL); }); return T.lit ? T : null; }
    if (q.clo) { var id = String(q.clo), at = function (k) { return k.ids.map(String).indexOf(id); }, K = B.cables.filter(function (k) { return k.up && at(k) === 0; }).map(function (k) { return [k, 0, k.ids.length - 1]; }); if (!K.length) K = B.cables.filter(function (k) { return at(k) >= 0; }).map(function (k) { var i = at(k); return [k, Math.max(0, i - 0.5), Math.min(k.ids.length - 1, i + 0.5)]; });
      K.forEach(function (w) { for (var u = 1; u <= w[0].cores; u++) B.lit(w[0].fid, u, w[1], w[2], '').forEach(function (s) { light(B, T, s.l, s.out ? [s.out] : ALL); }); }); return T.lit ? T : null; }
    if (q.nap) { var z = B.nap[q.nap]; if (!z) return null; T.naps[q.nap] = 1; z.from.forEach(function (s) { light(B, T, s.lcp, [s.out]); }); return T; }
    if (q.lcp) { if (!B.lcp[q.lcp]) return null; light(B, T, q.lcp, q.out ? [q.out] : ALL); return T; }
    if (q.port) { T.ports[q.port] = 1; T.port = q.port; B.lcps.filter(function (l) { return l.feed.ok && l.feed.port === q.port; }).forEach(function (l) { light(B, T, l.key, ALL); }); if (T.lit) return T;
      B.cables.filter(function (c) { return !c.up && c.legs.length; }).forEach(function (c) { for (var u = 1; u <= c.cores; u++) if (B.portOf(c, u) === q.port) run(B, T, c.fid, u, 0); }); return T; }
    var c = B.cab[q.fid]; if (!c) return null; var n = c.ids.length - 1, i0 = q.i0 == null ? 0 : q.i0, i1 = q.i1 == null ? n : q.i1, a = q.f || q.a || 1, b = q.f || q.b || c.cores, f, any = false;
    for (f = a; f <= b; f++) B.lit(c.fid, f, i0, i1, '').forEach(function (s) { any = true; light(B, T, s.l, s.out ? [s.out] : ALL); });
    if (!any) for (f = a; f <= b; f++) run(B, T, c.fid, f, Math.max(0, Math.min(n, (i0 + i1) / 2))); return T;
  }
  /* (two stretches of a cable: more than a point in common; (beta 7.84) a from before 0: the cable's start, in its closure: lit by the light that comes in there, also where the LCP is on the closure's own pole; (beta 7.86, the owner, photo 2) not by the LCP's outputs, whose fibers are cut before its box) */
  var over = function (s, a, b) { return (s.i0 < b - 1e-9 && s.i1 > a + 1e-9) || (a < 0 && Math.min(s.i0, s.i1) <= 1e-9 && !!s.up); };
  function one(T, t) {
    var k = t[0]; if (k === 'l') return !!T.lcps[t[1]]; if (k === 'o') return !!T.outs[t[1] + '|' + t[2]]; if (k === 'z') return !!T.naps[t[1]]; if (k === 'p') { for (var p = t[1]; p <= t[2]; p++) if (T.ports[p]) return true; return false; }
    if (k === 'd') return Object.keys(T.ports).length > 0; if (k === 'c') return T.segs.some(function (s) { return s.fid === t[1] && over(s, t[2], t[3]); }); if (k === 'f') return T.segs.some(function (s) { return s.fid === t[1] && s.f >= t[2] && s.f <= t[3] && over(s, t[4], t[5]); }); return false;
  }
  function list(tr) { return !tr ? [] : Array.isArray(tr[0]) ? tr : [tr]; }
  function on(T, tr) { return list(tr).some(function (t) { return one(T, t); }); }
  function ask(B, tr) { var t = list(tr)[0], k = t && t[0]; return !k ? null : k === 'l' ? { lcp: t[1] } : k === 'o' ? { lcp: t[1], out: t[2] } : k === 'z' ? { nap: t[1] } : k === 'p' ? { port: t[1] } : k === 'd' ? { odf: 1 } : k === 'c' ? { fid: t[1], i0: t[2], i1: t[3] } : t[2] === t[3] ? { fid: t[1], f: t[2], i0: t[4], i1: t[5] } : { fid: t[1], a: t[2], b: t[3], i0: t[4], i1: t[5] }; }
  function say(B, q, T) {
    if (!q || !T) return null; var N = Object.keys(T.naps).map(function (k) { return B.nap[k].id; }).sort(function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); }), L = Object.keys(T.lcps).map(function (k) { return B.lcp[k].name; }), naps = N.length > 6 ? N.length + ' NAPs: ' + N.slice(0, 5).join(', ') + '…' : N.join(', ') || 'no NAP yet', port = T.port ? 'ODF port ' + T.port : 'not from the ODF', c = q.fid && B.cab[q.fid];
    var rg = function (a, b) { return a === b ? 'F' + a : 'F' + a + '-' + b; };
    if (q.nap) { var z = B.nap[q.nap]; return { name: z.id, sub: z.from.length ? port + ' → ' + z.from.map(function (s) { return B.lcp[s.lcp].name; }).filter(function (v, i, A) { return A.indexOf(v) === i; }).join(', ') + ' output ' + z.from.map(function (s) { return s.out; }).join(' and ') + ' → ' + z.id : 'No light reaches it yet' }; }
    if (q.lcp && q.out) return { name: B.lcp[q.lcp].name + ', output ' + q.out, sub: port + ' → ' + (N.length ? naps : 'capped, no NAP') }; if (q.lcp) return { name: B.lcp[q.lcp].name + ' 1:4', sub: port + ' → ' + naps };
    if (q.odf) return { name: B.odf.name, sub: (L.length > 3 ? L.length + ' LCPs' : L.join(', ')) + ' → ' + naps }; if (q.clo) return { name: B.name(q.clo), sub: (Object.keys(T.ports).length > 1 ? Object.keys(T.ports).length + ' ODF ports' : port) + ' → ' + (L.length > 3 ? L.length + ' LCPs' : L.join(', ')) + ' → ' + naps };
    if (q.port) { if (T.lit) return { name: 'ODF port ' + q.port, sub: L.join(', ') + ' 1:4 → ' + naps }; var s = T.segs[0]; return { name: 'ODF port ' + q.port, sub: s ? 'Spare: F' + s.f + ' of ' + B.cab[s.fid].name + ', no light on it' : 'No cable on it' }; }
    var nm = (q.f ? 'F' + q.f + ' ' + X.colorName(q.f) : q.a ? rg(q.a, q.b) : c.name) + (q.f || q.a ? ' of ' + c.name : ''); if (T.lit) return { name: nm, sub: port + ' → ' + (L.length > 3 ? L.length + ' LCPs' : L.join(', ')) + ' → ' + naps };
    return { name: nm, sub: q.f ? 'Spare, no light on it' + (T.port ? ' · ODF port ' + T.port : '') : 'Spare fibers, no light on them' };
  }
  return { of: of, on: on, ask: ask, say: say };
});
