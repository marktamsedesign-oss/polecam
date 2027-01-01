/* (beta 7.72, ODN) An ODN (FTTH) project: its network type and settings, and the network's own rules. No screen and no app in here: the app,
   the splicing page and the tests use the same file (window.GeOdn, module.exports in Node). Every rule here is the owner's (README "ODN").
   Session 2: the network type of a project and an ODN project's settings, kept with the project (meta.net, meta.odn). Session 4: tree(), the network from the
   route: which cable is a feeder, which a sub-feeder, each LCP's number and fiber, each NAP's ID, and the notes. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GeOdn = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var NETS = [['core', 'CORE'], ['access', 'ACCESS'], ['odn', 'ODN']], NET_LABEL = { core: 'CORE', access: 'ACCESS', odn: 'ODN' };
  /** The network type of a project (its meta); none kept: ACCESS, as every project made before 7.72. An acceptance project keeps the same word. */
  function netOf(m) { var n = m && m.net; return NET_LABEL[n] ? n : 'access'; }
  /** The company's rules of Version 2, each changeable in the project (meta.odn.rules). */
  var RULES = {
    perLeg: 5,        // LCPs on a leg (sub-feeder)
    feed: 2,          // the first LCP's fiber on its leg (F2), the next ones on F3, F4 …
    legFibers: 12,    // ODF fibers of a leg (leg 1 F1-12, leg 2 F13-24 …)
    legCores: 12,     // the size of a leg's cable: the smallest there is
    no0: 901,         // the first LCP's number (L901)
    noMax: 960,       // the last one
    outs: [1, 2, 3],  // the leg's fibers the 1:4's outputs 1, 2, 3 ride to N02, N03, N04; output 4 feeds the N01's own splitter
    second: 12,       // the second cable of a leg's first LCP: its cores
    outs2: [2, 3],    // (session 7) that second cable's fibers to the N03 and the N04
    napsPerLcp: 4,    // N01 to N04
    span: 500, spanMore: 100 }; // NAP to NAP of one LCP along the cable, and the extra allowed (m)
  /** (beta 7.73) Version 1's: ODF fibers in sixes, F2 to F6 a leg's LCPs. Its cable is a 12C light cable ((beta 7.75) the owner:
      "there is no 6C fiber right now. 12C light cable is the smallest as of now"): F7 to F12 are its spares. A 6C drawn before is still read as a leg, until it is changed. The 1:4's output 4 feeds the N01's own splitter, outputs 1 to 3 go on
      to the N02 to N04 on F1 to F3 (F3 taken by the next LCP's light: a spare one, F7 on). (beta 7.83, the owner, 29 Dec 2026: "the NAP on the pole shows 1:16 but on the details splicing it shows 2x1:8.. it should be 1:16 only")
      A NAP 1x16 is one 1:16 here too, four to an LCP; one set by hand on two 1:8s takes two outputs (3 and 4 for the N01, two of the first for another), and with two in every new box (odn.sp: 2) an LCP has two NAPs. A cable that leaves a leg is its branch: its LCPs are the leg's, on the leg's six fibers. */
  var RULES1 = { perLeg: 5, feed: 2, legFibers: 6, legCores: 12, no0: 901, noMax: 999, outs: [1, 2, 3], second: 12, outs2: [1, 2], napsPerLcp: 4, span: 500, spanMore: 100 };
  /** The company's rules of a version, and where a project keeps its own changes to them (meta.odn). */
  var rulesOf = function (v) { return +v === 1 ? RULES1 : RULES; }, rulesKey = function (v) { return +v === 1 ? 'rules1' : 'rules'; };
  var ver = function (v) { return +v === 1 ? 1 : 2; }, size = function (v) { return +v === 8 ? 8 : 16; };
  /** (beta 7.76.1, the owner: "is there a way wherein user can change the splitter used from 2pcs of 1:8 into 1pc of 1:16? or vice versa?") How many splitters light a NAP of 16 ports, by its box's key:
      one 1:16 in both versions ((beta 7.83) Version 1 had two 1:8s before), unless it is set the other way (m.odn.split: { key: 1 or 2 }).
      (beta 7.77, the owner: "NAP box only holds 16 ports, meaning it is either 1 1:16 or 2 1:8", and an 1x8 has "8 ports active with addtl 8 for future upgrades") Every NAP box has 16 ports; NAP 1x8
      is a box with one 1:8 in it: 8 ports active, the other 8 for a future upgrade (its lines: 8). m.odn.sp: 2 when a new box starts with two 1:8s. */
  var spOf = function (m) { var o = (m && m.odn) || {}, v = +o.sp || 0; return v === 2 ? 2 : 1; };
  function splitsOf(m, key, n) { var o = (m && m.odn) || {}, v = +((o.split || {})[key]) || 0; return n > 8 ? (v === 1 || v === 2 ? v : spOf(m)) : 1; }
  /** What starts a new box changed ({ nap: 16 or 8, sp: 1 or 2 }): the project's odn settings to write, every box there is now kept on the splitters it has. P: its records. */
  function napPut(P, m, nap, sp) { var o = (m && m.odn) || {}, d = 1, r = { nap: +nap === 8 ? 8 : 16 }; if (r.nap === 8 || +sp === spOf(m)) return r; var m2 = { odn: Object.assign({}, o, { sp: +sp }) }, S = {};
    r.sp = +sp === d ? 0 : +sp; boxes(P, {}).forEach(function (x) { if (x.lcp || ports(x.t) <= 8) return; var n = splitsOf(m, x.key, 16); if (n !== spOf(m2)) S[x.key] = n; }); r.split = S; return r; }
  /** The whole m.odn.split with that NAP on n splitters (what a new box starts with: no entry). */
  function splitPut(m, key, n) { var o = (m && m.odn) || {}, S = {}; Object.keys(o.split || {}).forEach(function (k) { if (k !== key) S[k] = o.split[k]; }); if (+n !== spOf(m)) S[key] = +n === 2 ? 2 : 1; return S; }
  /** An ODN project's settings, every one with its default: Version 2, NAP 1:16, automatic closures off, the loops at boxes counted and not drawn. */
  function setOf(m) { var o = (m && m.odn) || {}, r = {}, R0 = rulesOf(o.ver), own = o[rulesKey(o.ver)] || {}; for (var k in R0) r[k] = own[k] != null ? own[k] : R0[k]; if (+o.ver === 1 && own.napsPerLcp == null && size(o.nap) === 16 && spOf(m) === 2) r.napsPerLcp = 2; /* (two 1:8s in every new box: two outputs each) */
    return { ver: ver(o.ver), nap: size(o.nap), sp: spOf(m), aclo: o.aclo === true, loops: o.loops === true, type: o.type === true, block: String(o.block || '').trim(), rules: r }; }
  /** (beta 7.81, the owner: "allow user to choose how many ODF ports to use") The ODF ports a leg takes: [least (its LCPs' last fiber), most (its cable's cores), the version's own, now], and the project's settings with
      another number (meta.odn's change; the version's own number is not kept). */
  function legPorts(m) { var o = setOf(m), U = o.rules, R0 = rulesOf(o.ver); return { min: Math.max(6, U.feed + U.perLeg - 1), max: U.legCores || 12, own: R0.legFibers, now: U.legFibers }; }
  function legPut(m, n) { var o = (m && m.odn) || {}, k = rulesKey(o.ver), q = legPorts(m), r = Object.assign({}, o[k] || {}), z = {}; n = Math.min(q.max, Math.max(q.min, Math.round(+n) || q.own)); if (n === q.own) delete r.legFibers; else r.legFibers = n; z[k] = Object.keys(r).length ? r : null; return z; }
  /** How the project's areas are drawn (meta.odn.draw): NAP boundaries and clusters, each shown or not, its colour and its line (thin, thick, dashed). */
  /* ((beta 7.75, the owner's photo 9) each with its line's style (solid, dashed, dashdot: a dash and two dots, boxes: a line with boxes on it), its width in mm as printed and its colour. Version 1 starts
     as the company draws them: the NAP boundary thick and orange with a dash and two dots, the cluster magenta with boxes. A project's own choice is kept; one from before: thin, thick or dashed) */
  var AREA_DRAW = { nap: { on: true, color: '#2f9e44', line: 'dashed', w: 0.25 }, cluster: { on: true, color: '#9c36b5', line: 'solid', w: 0.5 } }, AREA_DRAW1 = { nap: { on: true, color: '#ff7f00', line: 'dashdot', w: 1 }, cluster: { on: true, color: '#ff00ff', line: 'boxes', w: 0.5 } };
  var AREA_LINES = ['solid', 'dashed', 'dashdot', 'boxes'], AREA_WIDTHS = [0.25, 0.35, 0.5, 0.7, 1, 1.4, 2], AREA_WAS = { thin: ['solid', 0.25], thick: ['solid', 0.5] };
  /* (beta 7.76) their names written on the plan, the Drawing and the map: yes, unless switched off (Plan style) */
  function areaNames(m) { var o = (m && m.odn && m.odn.draw) || {}; return o.names !== false; }
  /* (beta 7.76.1, the owner: "adjust the offset ... not big but just wide enough to see the cables differently (and allow the user to change the offset if right clicked or plan style)") the space between
     cables that run on one street, as a factor of the usual one (1.25 m at the plan's usual size): meta.odn.draw.gap, the project's own, 1 when none is chosen. */
  var CABLE_GAPS = [[0.7, 'Closest'], [1, 'Close'], [1.5, 'Wider'], [2.2, 'Wide'], [3, 'Widest']];
  function gapOf(m) { var g = +(((m && m.odn && m.odn.draw) || {}).gap || 1); return CABLE_GAPS.some(function (x) { return x[0] === g; }) ? g : 1; }
  function drawOf(m) { var o = (m && m.odn && m.odn.draw) || {}, V = setOf(m).ver === 1 ? AREA_DRAW1 : AREA_DRAW, r = {}; ['nap', 'cluster'].forEach(function (k) { var a = o[k] || {}, z = V[k], was = AREA_WAS[a.line], own = a.line === 'dashed' && a.w == null ? 0.25 : null; r[k] = { on: a.on == null ? z.on : a.on === true, color: /^#[0-9a-f]{6}$/i.test(a.color || '') ? a.color : z.color, line: was ? was[0] : AREA_LINES.indexOf(a.line) >= 0 ? a.line : z.line, w: AREA_WIDTHS.indexOf(+a.w) >= 0 ? +a.w : was ? was[1] : own || z.w }; }); return r; }
  /* a path of places in metres: its edges, and the path between two lengths along it (closed: round and round) */
  function pathOf(L, closed) {
    var E = [], P = 0, n = L.length; for (var i = 0; i < (closed ? n : n - 1); i++) { var a = L[i], b = L[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > 1e-6) { E.push({ a: a, b: b, u: [(b[0] - a[0]) / d, (b[1] - a[1]) / d], d: d, s: P }); P += d; } }
    var edge = function (s) { if (closed) s = ((s % P) + P) % P; for (var q = E.length - 1; q > 0 && E[q].s > s; q--); return [E[q], s - E[q].s]; }, at = function (s) { var z = edge(s), e = z[0]; return [e.a[0] + e.u[0] * z[1], e.a[1] + e.u[1] * z[1]]; };
    return { E: E, P: P, edge: function (s) { return edge(s)[0]; }, at: at, cut: function (s1, s2) { var K = [at(s1)]; (closed ? [0, P] : [0]).forEach(function (o) { E.forEach(function (x) { if (x.s + o > s1 + 1e-6 && x.s + o < s2 - 1e-6) K.push(x.a.slice()); }); }); K.push(closed || s2 < P - 1e-6 ? at(s2) : L[n - 1].slice()); return K; } };
  }
  /* the line with boxes on it: { lines, boxes }. A box every 60 m or so (three at least round an area, where they fit), 8 m wide, turned with its line and clear of the corners; the line stops at each */
  function boxLine(L, open, side, step) {
    side = side || 8; step = step || 60; var W = pathOf(L, !open), P = W.P, h = side / 2, S = [], lines = [], boxes = [], k; if (!W.E.length) return { lines: [], boxes: [] };
    var c = Math.max(open ? 1 : 3, Math.round(P / step)); while (c && P / c < side * 2.5) c--; if (!c) return { lines: [open ? L.slice() : L.concat([L[0]])], boxes: [] };
    for (k = 0; k < c; k++) { var s0 = (k + 0.5) * P / c, e = W.edge(s0); if (e.d >= side * 1.5) s0 = Math.min(Math.max(s0, e.s + side * 0.75), e.s + e.d - side * 0.75); if (!S.length || s0 - S[S.length - 1] >= side * 1.6) S.push(s0); } if (!open && S.length > 1 && S[0] + P - S[S.length - 1] < side * 1.6) S.pop();
    S.forEach(function (s) { var A = W.at(s - h), B = W.at(s + h), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; boxes.push([[-h, -h], [h, -h], [h, h], [-h, h]].map(function (z) { return [m[0] + u[0] * z[0] - u[1] * z[1], m[1] + u[1] * z[0] + u[0] * z[1]]; })); });
    if (open) [0].concat(S.map(function (s) { return s + h; })).forEach(function (s, j) { lines.push(W.cut(s, j < S.length ? S[j] - h : P)); }); else S.forEach(function (s, j) { lines.push(W.cut(s + h, (j + 1 < S.length ? S[j + 1] : S[0] + P) - h)); });
    return { lines: lines, boxes: boxes };
  }
  /* the parts of a ring that no ring before it has drawn (a side two areas share, or a part of it: within half a metre); null: all of it */
  function freeParts(ring, before) {
    var W = pathOf(ring, true), any = false, F = []; W.E.forEach(function (e) {
      var C = []; before.forEach(function (R) { pathOf(R, true).E.forEach(function (x) { var t = function (p) { return (p[0] - e.a[0]) * e.u[0] + (p[1] - e.a[1]) * e.u[1]; }, o = function (p) { return (p[1] - e.a[1]) * e.u[0] - (p[0] - e.a[0]) * e.u[1]; }, t1 = t(x.a), t2 = t(x.b), o1 = o(x.a), o2 = o(x.b), a = Math.max(0, Math.min(t1, t2)), b = Math.min(e.d, Math.max(t1, t2)); if (b - a < 1) return; var off = function (v) { return Math.abs(o1 + (o2 - o1) * (v - t1) / (t2 - t1)); }; if (off(a) < 0.5 && off(b) < 0.5) C.push([a, b]); }); });
      var s = 0; C.sort(function (p, q) { return p[0] - q[0]; }).forEach(function (q) { any = true; if (q[0] - s > 0.5) F.push([e.s + s, e.s + q[0]]); s = Math.max(s, q[1]); }); if (e.d - s > (s ? 0.5 : 0)) F.push([e.s + s, e.s + e.d]); });
    if (!any) return null; var J = []; F.forEach(function (q) { var l = J[J.length - 1]; if (l && Math.abs(l[1] - q[0]) < 1e-6) l[1] = q[1]; else J.push(q.slice()); }); if (J.length > 1 && J[0][0] < 1e-6 && Math.abs(J[J.length - 1][1] - W.P) < 1e-6) J[0] = [J.pop()[0], J[0][1] + W.P]; return J.map(function (q) { return W.cut(q[0], q[1]); });
  }
  /* (beta 7.75) how each area's line is drawn: areas [{ k, pts }] in metres, D = drawOf. For each: null (its ring whole, as it is) or { lines, boxes }. A side two areas of a kind share is drawn once: two
     lines of dashes over each other look solid */
  function areaLines(areas, D) { var B = { nap: [], cluster: [] }; return areas.map(function (a) { var d = D[a.k], q = B[a.k], r = null; if (!d || !q) return null; if (d.line === 'dashdot' || d.line === 'boxes') { var F = freeParts(a.pts, q); if (d.line === 'dashdot') r = F ? { lines: F, boxes: [] } : null; else if (!F) r = boxLine(a.pts); else { r = { lines: [], boxes: [] }; F.forEach(function (l) { var x = boxLine(l, true); r.lines = r.lines.concat(x.lines); r.boxes = r.boxes.concat(x.boxes); }); } } q.push(a.pts); return r; }); }
  /* the same for areas in [lat, lon] */
  function areaLinesLL(areas, D) { var z = areas.filter(function (a) { return a.pts && a.pts.length; })[0]; if (!z) return []; var o = z.pts[0], kx = 111320 * Math.cos(o[0] * Math.PI / 180), ky = 110574, bk = function (L) { return L.map(function (q) { return [o[0] + q[1] / ky, o[1] + q[0] / kx]; }); }; return areaLines(areas.map(function (a) { return { k: a.k, pts: (a.pts || []).map(function (p) { return [(p[1] - o[1]) * kx, (p[0] - o[0]) * ky]; }) }; }), D).map(function (r) { return r && { lines: r.lines.map(bk), boxes: r.boxes.map(bk) }; }); }
  function napType(m) { return setOf(m).nap === 8 ? 'NAP 1x8' : 'NAP 1x16'; }

  /* ---- a made-up sample picture of each version, drawn for the app (nothing from a reference file): how an LCP and its NAPs look on the plan ---- */
  function sample(v) { /* ((beta 7.73) as the plan draws them: small boxes on the cable, within the road, the names beside them along it) */
    var R = '#d62828', T = function (x, y, s, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" font-size="' + (o.h || 8) + '" fill="' + (o.c || '#1d2733') + '" text-anchor="' + (o.a || 'middle') + '" font-family="sans-serif"' + (o.b ? ' font-weight="700"' : '') + '>' + s + '</text>'; };
    var pole = function (x) { return '<circle cx="' + x + '" cy="56" r="2.6" fill="#fff" stroke="#1d2733" stroke-width="1.2"/>'; }, name = function (x, a, b) { return T(x, 76, a, { h: 7.4, b: 1, c: R }) + T(x, 85, b, { h: 7, c: R }); };
    /* Version 2's: a D with its splitter in it; Version 1's: a capsule, the NAP's with a second line in it */
    var dbox = function (x) { return '<path d="M' + x + ' 48h13a8 8 0 0 1 0 16h-13z" fill="#fff" stroke="' + R + '" stroke-width="1.6"/><path d="M' + (x + 3) + ' 56l5-4M' + (x + 3) + ' 56h7M' + (x + 3) + ' 56l5 4" stroke="' + R + '" stroke-width="0.9" fill="none"/>'; };
    var cap = function (x, w, t, two) { var r = function (d) { return '<rect x="' + (x + d) + '" y="' + (48 + d) + '" width="' + (w - 2 * d) + '" height="' + (16 - 2 * d) + '" rx="' + (8 - d) + '" fill="#fff" stroke="' + R + '" stroke-width="1.3"/>'; }; return r(0) + (two ? r(1.8) : '') + '<path d="M' + (x + 5) + ' 56l4.5-3v6z" fill="none" stroke="' + R + '" stroke-width="1"/>' + T(x + w / 2 + 4, 59, t, { h: 8, b: 1, c: R }); };
    var h = '<svg viewBox="0 0 320 128" role="img" aria-label="A made-up sample of ODN Version ' + v + '" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="128" fill="#fff"/><path d="M0 36h320M0 108h320" stroke="#c9d2dc" stroke-width="1.2"/>' + T(286, 101, 'MADE-UP ST', { h: 6, c: '#8a97a6' }) + '<path d="M8 56H312" stroke="' + R + '" stroke-width="1.6" stroke-dasharray="9 3" fill="none"/>', X = v === 2 ? [22, 98, 174, 250] : [22, 122, 200, 270];
    X.forEach(function (x) { h += pole(x); });
    if (v === 2) { X.forEach(function (x, i) { h += dbox(x + 8) + (i ? name(x + 19, 'L901_N0' + (i + 1), '') : name(x + 19, 'L901', 'L901_N01')); }); h += T(90, 28, 'PROPOSED 12C AE SUB-FEEDER 1', { h: 6.6, c: R }); }
    else { h += cap(30, 27, 'L4') + cap(60, 32, 'N16', 1) + name(60, 'L901_N01', 'L901') + cap(208, 32, 'N16', 1) + name(224, 'L901_N02', '16 PORTS') + T(90, 28, 'PROPOSED 12C AE SUB-FEEDER 1', { h: 6.6, c: R }); }
    return h + '</svg>';
  }
  var SAY = { 2: 'Version 2. A sub-feeder of 12 fibers. The LCP (a 1:4) stands in its first NAP, N01, and feeds four NAPs of one 1:16 each: L901_N01 to L901_N04.', 1: 'Version 1. A sub-feeder of 12 fibers. The LCP (L4, a 1:4) stands beside its N01 and feeds up to four NAPs of one 1:16 each: L901_N01 to L901_N04.' };

  /* ================= session 4: the network from the route (D3, D6, D7, D8) =================
     tree(P, m): P { records, runs } as the splicing details get them (records: id, element, siteKind, lat, lon, status, poleId, closure, nap, napId, nap2,
     nap2Id, boq { napType, napSt, nap2Type, nap2St }; runs: fid, n, ex, size, cid, path), m the project's meta (its rules, its LCPs set by hand: odn.lcp).
     Nothing is changed in it. It gives
       cables: [{ fid, fids, role 'feeder' | 'sub', no, name, up (the cable it leaves), at (metres from the OLT where it starts), leg, second (its LCP's key), cores, ids }]
       legs:   [{ no, cable (its number in cables), f0 (its ODF fibers start after it), lcps: [keys] }]
       lcps:   [{ key, rec, pole, cable, leg, k, f (its fiber on the leg), odf (its ODF fiber), no, id, hand, hold 'nap' | 'closure' | 'alone', naps: [keys], second }]
       naps:   [{ key, rec, pole, lcp, n, id, cable, size }]
       notes:  [{ k, t, rec, fid, naps }]: said, never stopping anything.
     A box's key: its record's id, ':1' or ':2' for a pole's first and second box, ':0' for a pin of its own. */
  var R0 = 6371008.8, RD = Math.PI / 180;
  function dist(a, b) { if (!a || !b) return 0; var x = (b.lon - a.lon) * RD * Math.cos((a.lat + b.lat) / 2 * RD), y = (b.lat - a.lat) * RD; return Math.sqrt(x * x + y * y) * R0; }
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var isLcp = function (t) { return /lcp/i.test(t || ''); }, isDummy = function (t) { return /dummy/i.test(t || ''); };
  /** The ports of a NAP: 1x8 is 8; a 1x16, one changed to 1:16 and a Double NAP (two 1x8) 16. */
  /* (the ports active: the box itself has 16) */
  function ports(t) { return /1\s*[x:]\s*8\b/i.test(t || '') ? 8 : 16; }
  /** The boxes of the project: { key, rec, pole (the record it stands on), t, lcp, id, slot }. Existing ones and dummy NAPs are not the new network's. */
  function boxes(P, on) {
    var out = [], poles = P.records.filter(function (r) { return r.element === 'Pole' || on[r.id]; });
    P.records.forEach(function (r) { var b = r.boq || {};
      if (r.element === 'NAP') { if (r.status === 'Existing' || isDummy(b.napType)) return; var best = null, bd = 30; poles.forEach(function (p) { if (p.element === 'NAP') return; var d = dist(r, p) - (on[p.id] ? 0.5 : 0); if (d < bd) { bd = d; best = p; } });
        out.push({ key: r.id + ':0', rec: r.id, slot: 0, pole: best ? best.id : r.id, t: b.napType || 'NAP 1x8', id: String(r.poleId || ''), own: b.idOdn || '' }); return; }
      if (r.nap && b.napSt !== 'Existing' && !isDummy(b.napType)) out.push({ key: r.id + ':1', rec: r.id, slot: 1, pole: r.id, t: b.napType || 'NAP 1x8', id: String(r.napId || ''), own: b.napOdn || '' });
      if (r.nap && r.nap2 && b.nap2St !== 'Existing' && !isDummy(b.nap2Type)) out.push({ key: r.id + ':2', rec: r.id, slot: 2, pole: r.id, t: b.nap2Type || 'NAP 1x16', id: String(r.nap2Id || ''), own: b.nap2Odn || '' }); });
    out.forEach(function (x) { x.lcp = isLcp(x.t); }); return out;
  }
  /** (beta 7.77, the owner: "can you put on this BOQ and Grid BOQ the number of NAP Box, how many 1:4 and how many 1:8 or 1:16") The new boxes and the splitters in them, all and by record:
      { nap, s4, s8, s16, dn, at: { record: the same } } (nap: NAP boxes; s4: the LCPs' 1:4; s8, s16: the splitters the NAPs are on). (Beta 7.85, the owner, 29 Dec 2026, on a sheet with 18 NAPs of 1:16 and three Dummy NAPs that said 18: "so
      the total NAP boxes count should be 21") A new Dummy NAP is a NAP box too, with no splitter (dn: how many of the boxes are). An LCP is in its N01's box: not counted, wherever that stands. */
  function qty(P, m) {
    var Q = { nap: 0, s4: 0, s8: 0, s16: 0, dn: 0, at: {} }; boxes(P, {}).forEach(function (x) { var a = Q.at[x.rec] = Q.at[x.rec] || { nap: 0, s4: 0, s8: 0, s16: 0 }, put = function (k, n) { Q[k] += n; a[k] += n; }; if (x.lcp) { put(/1\s*[x:]\s*16/i.test(x.t) ? 's16' : /1\s*[x:]\s*8/i.test(x.t) ? 's8' : 's4', /double/i.test(x.t) ? 2 : 1); return; }
      var p = ports(x.t), n = splitsOf(m, x.key, p); put('nap', 1); put(p / n > 8 ? 's16' : 's8', n); });
    P.records.forEach(function (r) { var b = r.boq || {}, n = r.element === 'NAP' ? (r.status !== 'Existing' && isDummy(b.napType) ? 1 : 0) : (r.nap && b.napSt !== 'Existing' && isDummy(b.napType) ? 1 : 0) + (r.nap && r.nap2 && b.nap2St !== 'Existing' && isDummy(b.nap2Type) ? 1 : 0) + ((r.closure || r.closureId) && b.cloDn && b.cloSt !== 'Existing' ? 1 : 0); if (!n) return;
      var a = Q.at[r.id] = Q.at[r.id] || { nap: 0, s4: 0, s8: 0, s16: 0 }; Q.nap += n; Q.dn += n; a.nap += n; }); return Q;
  }
  /** (beta 7.76, data link 27) The name a person gave a box: its record's ID, unless the app wrote it there (own) or it is a pin's generic NAP-0001. built: an As-Built's record says what was planned, whoever wrote it. */
  function nameOf(x, built) { var t = String(x.id || '').trim(); return !t || (!built && t === x.own) || (!x.slot && /^NAP-\d{4}$/.test(t)) ? '' : t; }
  /** (beta 7.83, the owner, 29 Dec 2026, photo 1: "for the closures on the 12C fiber, please use Dummy NAP every time") A closure whose box is a Dummy NAP: boq.cloDn on its record. It stays a closure for every link (its
      splices, its place in the lists, the KMZ); its sign, its name, its ID (DN-0001) and its row in the BOQ are a Dummy NAP's. lightAt: only 12C cables (or less) pass at that place: it is to be one. */
  function isDn(r) { return !!(r && (r.closure || r.closureId ? (r.boq || {}).cloDn : dnSlot(r))); }
  /** (beta 7.84, the owner, 29 Dec 2026, photo 1: "ODN dummy NAP should have the same model as the Dummy NAP on Access network type ... Dummy NAP access/odn id will be always PLA ID_Cable Number_Dummy NAP number (ex. MIN123_C01_D01)")
      A Dummy NAP is a box of its pole as on ACCESS: a NAP box of the kind Dummy NAP, with its size, New or Existing and its ID (napType, napSz, napSt, napId, or the second box's). dnSlot: which box it is (0: none).
      shut(r): the record as the network reads it: a pole with a Dummy NAP is a place where fibers are spliced, as one with a closure (closure, closureId, boq.clo, cloSt, cloDn from its box). A pole with a closure too: the closure. */
  function dnSlot(r) { var b = (r && r.boq) || {}; return !r || r.element === 'NAP' ? 0 : (r.nap || r.napId) && isDummy(b.napType) ? 1 : (r.nap2 || r.nap2Id) && isDummy(b.nap2Type) ? 2 : 0; }
  function shutRec(r) { if (!r || r.closure || r.closureId || r.shut) return r; var k = dnSlot(r), b = r.boq || {}; if (!k) return r; return Object.assign({}, r, { closure: true, closureId: String((k === 1 ? r.napId : r.nap2Id) || ''), shut: k, boq: Object.assign({}, b, { cloDn: 1, clo: (k === 1 ? b.napSz : b.nap2Sz) || '12C', cloSt: (k === 1 ? b.napSt : b.nap2St) || 'New' }) }); }
  /** A Dummy NAP put on a pole's record (changed in place) in its first free box; false: both are taken. */
  function dnPut(r, id, sz, st) { var b = r.boq = r.boq || {}, k = !(r.nap || r.napId) ? 1 : !(r.nap2 || r.nap2Id) ? 2 : 0; if (!k) return 0; if (k === 1) { r.nap = true; r.napId = id || ''; b.napType = 'Dummy NAP'; b.napSz = sz || '12C'; b.napSt = st || 'New'; } else { r.nap2 = true; r.nap2Id = id || ''; b.nap2Type = 'Dummy NAP'; b.nap2Sz = sz || '12C'; b.nap2St = st || 'New'; } return k; }
  /** The number in a Dummy NAP's ID (C01): of the sub-feeder that passes the pole or starts there, with all its branches (the owner: "The sub-feeder's number"); no sub-feeder there: 1. T: tree(). */
  function dnCable(T, id) { var by = {}, C = (T && T.cables) || []; C.forEach(function (c) { by[c.fid] = c; }); var W = C.filter(function (c) { return c.role === 'sub' && c.ids.map(String).indexOf(String(id)) >= 0; }).sort(function (a, b) { return (a.ids.map(String).indexOf(String(id)) ? 0 : 1) - (b.ids.map(String).indexOf(String(id)) ? 0 : 1); }), c = W[0]; while (c && c.br && by[c.br] && by[c.br] !== c) c = by[c.br]; return (c && +c.no) || 1; }
  function lightAt(T, id) { var L = ((T && T.cables) || []).filter(function (c) { return c.ids.map(String).indexOf(String(id)) >= 0; }); return L.length > 0 && L.every(function (c) { return +c.cores > 0 && +c.cores <= 12; }); }
  /** (beta 7.76, data links 24 and 29) The places where a closure or a dummy NAP stands (new NAPs and LCPs: boxes): on a pole's record, or a pin of its own beside the pole. on: the places on a cable. */
  function shutAt(P, on) {
    var S = {}, near = function (r) { if (on[r.id]) return r.id; var b = '', bd = 30; P.records.forEach(function (p) { if (!on[p.id]) return; var d = dist(r, p); if (d < bd) { bd = d; b = p.id; } }); return b; };
    P.records.forEach(function (r) { var b = r.boq || {}; if (r.element === 'Closure' || (r.element === 'NAP' && isDummy(b.napType))) S[near(r)] = 1; else if (r.closure || r.closureId || (r.nap && isDummy(b.napType)) || (r.nap2 && isDummy(b.nap2Type))) S[r.id] = 1; }); return S;
  }
  /** The ODF the legs end on: the one a CEF plan has first, then one at the OLT, then any. { r, name (its FDU ID, else the CEF's own), ports, need, say: in words when its ports are too few }. T: { olt, need, legFibers }. */
  function odfOf(P, T) {
    var olt = T.olt, L = (P.records || []).filter(function (r) { return r.element === 'ODF'; }).map(function (r, i) { return [r.cef ? 0 : olt && dist(olt, r) < 60 ? 1 : 2, i, r]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), r = L.length ? L[0][2] : null, id = r ? String(r.poleId || '').trim() : '', k = T.legFibers;
    var o = { r: r, name: !r ? 'ODF' : id || (r.cef ? String(r.cef.label || '').trim() || 'ODF' : String(r.closureId || r.napId || '').trim() || 'no ID'), ports: r ? +(/(\d+)/.exec(String((r.boq || {}).odf || '')) || [])[1] || 0 : 0, need: T.need || 0, say: '' };
    if (o.need && o.ports && o.need > o.ports) o.say = (o.name === 'no ID' ? 'The ODF' : o.name) + ' has ' + o.ports + ' ports and the legs need ' + o.need + ' (' + (k === 12 ? 'twelve' : k === 6 ? 'six' : k) + ' each).'; return o;
  }
  /** (beta 7.80, the owner: "add also an option if the user wants OLT_NAP ID or LCP ID") What stands before every LCP and NAP ID of this project: its OLT ID (meta.odn.pre 1: on, preId: that ID, kept by the app from
      Project details); '': nothing, as it comes. */
  function preOf(m) { var o = (m && m.odn) || {}; return +o.pre === 1 ? String(o.preId || '').trim().replace(/\s+/g, ' ') : ''; }
  function tree(P, m) {
    var U = setOf(m).rules, hand = (m && m.odn && m.odn.lcp) || {}, LK = (m && m.odn && m.odn.lock) || {}, V1 = setOf(m).ver === 1, by = {}, on = {}, notes = [], note = function (k, t, o) { var x = { k: k, t: t }; for (var i in o || {}) x[i] = o[i]; notes.push(x); };
    /* (beta 7.80, the owner: "your NAP numbering does not follow ordering via NAP geolocation in reference to its cable route … the number should follow nap number in order as much as possible. LCP ID on the other hand must
       be based on the odf ports it leads to"; "allow user to reorder or rename nap id and lcp id") RT: this project's NAPs are numbered by their metres along the cables from their LCP (meta.odn.ord 1: new projects, and
       an older one when its user presses the button; what is there never changes by itself). HN: a NAP's number by hand (meta.odn.naps { NAP: [LCP, N] }). NOS: the number of an LCP whose ODF port was changed by hand,
       that port's (the splicing's A.nos, spl.js follow). */
    var OD = (m && m.odn) || {}, RT = +OD.ord === 1, TK = (P.runs || []).some(function (r) { return r.tk; }) /* (beta 7.82) designed with one trunk (a mark on its cables): every cable that leaves a sub-feeder is its branch, on its own fibers; no second cables */, HN = OD.naps || {}, SA = ((m && m.splice2) || {}).A || {}, NOS = ((+SA.ver === 1) === V1 && SA.nos) || {} /* (the other version's stand aside with its splicing) */, PRE = preOf(m); PRE = PRE ? PRE + '_' : '';
    var BU = !!LK.built; /* (beta 7.76, data link 40) an As-Built: its numbers are the ones planned (builtOf) */
    if ((+LK.ver === 1) !== V1 && !(LK.ver == null && LK.naps && !LK.lcps && !LK.legs)) LK = {}; /* (what an export of the other version issued; the names of a reference KMZ kept with no version, before beta 7.76, are the project's own version's) */
    P = Object.assign({}, P, { records: P.records.map(shutRec) }); P.records.forEach(function (r) { by[r.id] = r; }); var runs = P.runs.filter(function (r) { return r.path && r.path.length > 1; }).slice().sort(function (a, b) { return a.n - b.n; });
    runs.forEach(function (r) { r.path.forEach(function (id) { on[id] = 1; }); });
    var nm = function (id) { var r = by[id]; return r ? String(r.poleId || r.closureId || r.napId || '').trim() || (r.element === 'Site' ? 'the site' : 'a ' + String(r.element || 'pole').toLowerCase() + ' with no ID') : 'a point'; };
    var B = boxes(P, on), at = {}; B.forEach(function (x) { (at[x.pole] = at[x.pole] || []).push(x); });
    var lcpAt = function (id) { return (at[id] || []).filter(function (x) { return x.lcp; }); };
    /* the OLT site, and the ODFs at it: where the feeders start */
    var olt = P.records.filter(function (r) { return r.element === 'Site' && r.siteKind === 'OLT'; }), odf = P.records.filter(function (r) { return r.element === 'ODF'; }), root = {}, any = runs.length > 0;
    var src = olt.length ? olt : P.records.filter(function (r) { return r.element === 'Site' && on[r.id]; }); src.forEach(function (r) { root[r.id] = 1; });
    odf.forEach(function (r) { if (!src.length || src.some(function (s) { return dist(s, r) < 60; })) root[r.id] = 1; });
    if (any && !olt.length) note('noolt', src.length ? 'No OLT site: ' + nm(src[0].id) + ' is taken as the OLT. Add the OLT (Add Pin › OLT), or set its kind.' : 'No OLT site: add it (Add Pin › OLT) and start the feeder there.');
    /* the cables, from the OLT outward */
    var C = [], used = {}, len = function (ids) { var s = 0; for (var i = 1; i < ids.length; i++) s += dist(by[ids[i - 1]], by[ids[i]]); return s; };
    /* is it a leg's own cable: up to 12C; on Version 1 a 12C that 6C legs leave (drawn before beta 7.75) is what carries them, as it was */
    var legCable = function (c) { return !!c.cores && (c.cores <= U.legFibers || (c.cores <= U.legCores && !runs.some(function (q) { return q.size && q.size <= U.legFibers && !q.ex === !c.ex && c.fids.indexOf(q.fid) < 0 && [q.path[0], q.path[q.path.length - 1]].some(function (id) { return c.ids.indexOf(id) > 0; }); }))); };
    var hasLcp = function (r, start) { return r.path.some(function (id) { return id !== start && lcpAt(id).length > C.filter(function (c) { return c.role === 'sub' && legCable(c) && c.ids.indexOf(id) > 0; }).length && !C.some(function (c) { var j = c.ids.indexOf(id); return c.role === 'sub' && j >= 0 && j < c.ids.indexOf(start); }); }); }; /* (session 10: an LCP on a leg already, or back along the cable this one leaves, is not led to: that is a second cable) */
    var add = function (r, ids, up, i) { used[r.fid] = 1; var c = { i: C.length, fid: r.fid, fids: [r.fid], n: r.n, ex: !!r.ex, cores: r.size || 0, cid: r.cid || '', ids: ids, up: up ? up.i : -1, ui: i || 0, role: up ? 'sub' : 'feeder', odf: !up && !!r.tk && !r.ex && +r.size > 0 && +r.size <= 24 /* ((beta 8.2) one the auto design starts at the ODF, beside the main trunk: a sub-feeder by name) */ };
      c.at = up ? up.at + len(up.ids.slice(0, (i || 0) + 1)) : 0; C.push(c); grow(c); return c; };
    var dir = function (r, id) { return r.path[0] === id ? r.path.slice() : r.path[r.path.length - 1] === id ? r.path.slice().reverse() : null; };
    /* a cable that goes on from this one's end, of the same size, is the same cable (a feeder drawn in two RUNs): one only, or, for a sub-feeder, the first of them; not one the auto design made to start there (own, session 10) */
    function grow(c) { for (;;) { var end = c.ids[c.ids.length - 1], L = runs.filter(function (r) { return !used[r.fid] && !(r.own && r.path[0] === end) && !!r.ex === c.ex && (r.size || 0) === c.cores && !root[end] && dir(r, end); });
      if (!L.length || (c.role === 'feeder' && (L.length > 1 || lcpAt(end).length))) return; used[L[0].fid] = 1; c.fids.push(L[0].fid); (c.join = c.join || []).push(c.ids.length - 1); c.ids = c.ids.concat(dir(L[0], end).slice(1)); } }
    runs.forEach(function (r) { if (used[r.fid]) return; var k = -1; r.path.forEach(function (id, i) { if (root[id] && (k < 0 || Math.min(i, r.path.length - 1 - i) < Math.min(k, r.path.length - 1 - k))) k = i; }); if (k < 0) return;
      add(r, k <= r.path.length - 1 - k ? r.path.slice(k) : r.path.slice(0, k + 1).reverse(), null, 0); });
    /* what leaves them: first the cables that carry LCPs (or lead to one), nearest the OLT first; then the ones with NAPs only, from the leg whose LCP stands where they start */
    var leads = function (r, from, seen) { seen = seen || {}; seen[r.fid] = 1; if (hasLcp(r, from)) return true; return runs.some(function (q) { if (used[q.fid] || seen[q.fid]) return false; var e = [q.path[0], q.path[q.path.length - 1]].filter(function (id) { return id !== from && r.path.indexOf(id) >= 0 && !C.some(function (c) { return c.ids.indexOf(id) >= 0; }); }); return e.length && leads(q, e[0], seen); }); };
    /* (an LCP in the closure a cable starts at, on the feeder: that cable's first one) */
    var starts = function (id) { return lcpAt(id).length > C.filter(function (c) { return c.role === 'sub' && c.ids[0] === id; }).length && !C.some(function (c) { return c.role === 'sub' && c.ids.indexOf(id) > 0; }) && C.some(function (c) { return c.role === 'feeder' && c.ids.indexOf(id) >= 0; }); };
    /* the cables an LCP at a pole is on: the sub-feeder that passes it, else the ones that start there (one each), else the feeder; (session 10) a leg before the cable that only carries legs past there */
    var whose = function (id, list) { var W = [], ord = list || C, at0 = function (c) { return c.ids.indexOf(id); }; ord.forEach(function (c) { if (c.role === 'sub' && at0(c) > 0) W.push(c); }); ord.forEach(function (c) { if (c.role === 'sub' && at0(c) === 0 && !(W.length && W.some(function (w) { return w.i === c.up; }))) W.push(c); }); if (!W.length) ord.forEach(function (c) { if (c.role === 'feeder' && at0(c) >= 0) W.push(c); });
      if (W.length > 1) { var W2 = W.filter(function (c) { return !W.some(function (k) { return k.up === c.i && k.ui < at0(c) && at0(k) > 0 && !lcpAt(k.ids[0]).length; }); }); if (W2.length) W = W2; var leg = W.filter(function (c) { return (!c.cores || legCable(c)) && at0(c) > 0; }); if (leg.length) W = leg.concat(W.filter(function (c) { return leg.indexOf(c) < 0; })); if (TK) { var mine = function (c) { return lcpAt(id).some(function (x) { var f = ((by[x.rec] || {}).boq || {}).odnOn; return f && c.fids.indexOf(f) >= 0; }) ? 1 : 0; }; W = W.slice().sort(function (a, b) { return mine(b) - mine(a); }); } /* (two sub-feeders on the same poles: the one whose LCP it is says so) */ } return W; };
    var seek = function (want) { for (;;) { var best = null; runs.forEach(function (r) { if (used[r.fid]) return; [r.path[0], r.path[r.path.length - 1]].forEach(function (id, end) { var ids = end ? r.path.slice().reverse() : r.path.slice(); if (end && r.own && C.some(function (c) { return c.ids.indexOf(r.path[0]) >= 0; })) return; /* (beta 7.81: one the auto design made to start there is not read from its other end) */ if (want && !leads(r, id) && !starts(id) && !(r.of && !end)) return;
        C.forEach(function (c) { var i = c.ids.indexOf(id); if (i < 0) return; if (r.of && !end && C.some(function (k) { return k.fids.indexOf(r.of) >= 0; }) && c.fids.indexOf(r.of) < 0) return; /* (beta 7.82: a branch the auto design made: off its own sub-feeder, also where both start in one closure) */ var d = c.at + len(c.ids.slice(0, i + 1)), rank = want ? (c.role === 'feeder' ? 0 : 1) + (leads(r, id) ? 0 : 0.2) : c.role === 'feeder' ? 2 : whose(id).slice(0, lcpAt(id).length).indexOf(c) >= 0 ? 0 : i > 0 ? 1 : 3; /* (session 10: from the leg the LCP is on, not from a cable that only carries that leg) */
          if (!best || rank < best.rank || (rank === best.rank && (d < best.d - 0.01 || (Math.abs(d - best.d) <= 0.01 && r.n < best.r.n)))) best = { r: r, ids: ids, c: c, i: i, d: d, rank: rank }; }); }); });
      if (!best) return; add(best.r, best.ids, best.c, best.i); } };
    seek(true); seek(false);
    runs.forEach(function (r) { if (!used[r.fid]) note('apart', 'RUN ' + r.n + ' is on no feeder: neither of its ends is on a cable that comes from the OLT.', { fid: r.fid }); });
    /* the order down the network: a feeder, what leaves it from the OLT on, and so on */
    var key = function (c) { var K = [], x = c; while (x) { K.unshift(x.up < 0 ? x.n : x.ui + x.n / 1000); x = x.up < 0 ? null : C[x.up]; } return K; };
    var cmp = function (a, b) { for (var i = 0; i < Math.max(a.length, b.length); i++) { if (a[i] == null) return -1; if (b[i] == null) return 1; if (a[i] !== b[i]) return a[i] - b[i]; } return 0; };
    var order = C.slice().sort(function (a, b) { return cmp(key(a), key(b)); });
    /* each LCP on its cable: the sub-feeder that passes it, else the ones that start there (one each), else the feeder */
    var L = [], LB = {}; Object.keys(at).forEach(function (id) { var X = lcpAt(id); if (!X.length) return; var W = whose(id, order);
      X.forEach(function (x, i) { var c = W[Math.min(i, W.length - 1)]; if (!c) return; var naps = (at[id] || []).filter(function (y) { return !y.lcp; }), l = { key: x.key, x: x, rec: x.rec, pole: id, cable: c.i, i: c.ids.indexOf(id), typed: x.id, hold: naps.length > i ? 'nap' : by[id] && (by[id].closure || by[id].closureId) ? 'closure' : 'alone', naps: [], second: '' }; L.push(l); LB[x.key] = l; }); });
    B.forEach(function (x) { if (x.lcp && !LB[x.key]) note('lcpoff', 'The LCP at ' + nm(x.pole) + ' is on no cable from the OLT.', { rec: x.rec }); });
    /* the legs, and each LCP's fiber and number */
    /* (a cable that leaves a leg's own cable (12F; on Version 2 where it leads to an LCP) is a branch of it: it carries the leg's own fibers) */
    var toL = {}; L.forEach(function (l) { for (var c = C[l.cable]; c && !toL[c.i]; c = c.up < 0 ? null : C[c.up]) toL[c.i] = 1; });
    var legRoot = function (c) { while ((V1 || TK || toL[c.i]) && c.up >= 0 && C[c.up].role === 'sub' && legCable(C[c.up])) c = C[c.up]; return c; }, placeKey = function (l) { var K = [l.i], c = C[l.cable]; while (c.i !== legRoot(c).i) { K.unshift(c.ui); c = C[c.up]; } return K; };
    C.forEach(function (c) { var r = legRoot(c); if (r !== c) c.br = r.i; });
    var legs = []; order.forEach(function (c) { if (c.br != null) return; var X = L.filter(function (l) { return legRoot(C[l.cable]) === c; }); if (!X.length) return; X.sort(function (a, b) { return cmp(placeKey(a), placeKey(b)) || (a.key < b.key ? -1 : 1); }); legs.push({ cable: c.i, x: c.role === 'feeder' ? X[0].i : -1, lcps: X }); });
    /* (session 7) an export locked them (meta.odn.lock): the legs, the LCPs' fibers and numbers and the sub-feeders' numbers stay as issued; what is new takes the next free ones */
    var KG = LK.legs || {}, KL = LK.lcps || {}, KS = LK.subs || {}, give = function (list, kept, set, res) { var u = {}, n = 0; list.forEach(function (x) { var k = +kept[C[x.cable == null ? x.i : x.cable].fid]; if (k >= 1 && !u[k]) { u[k] = 1; set(x, k); } }); (res || []).forEach(function (k) { u[k] = 1; }); return function () { do { n++; } while (u[n]); u[n] = 1; return n; }; };
    /* (beta 7.76, data link 40) on an As-Built what was planned and is not there keeps its number, its fiber and its leg: what is added on site takes free ones. A leg's cable drawn again has the leg of its LCPs */
    var legOf = function (q) { var i = q && +q[1] >= U.no0 ? +q[1] - U.no0 : -1; return i >= 0 && U.feed + i % U.perLeg === +q[0] ? Math.floor(i / U.perLeg) + 1 : 0; }, goneNo = {}, goneF = {}, planned = [];
    if (BU) { var G2 = {}; Object.keys(KG).forEach(function (f) { G2[f] = KG[f]; planned.push(+KG[f]); });
      legs.forEach(function (g) { var f = C[g.cable].fid, q = 0; if (G2[f]) return; g.lcps.forEach(function (l) { q = q || legOf(KL[l.key]); }); if (!q || legs.some(function (h) { return +G2[C[h.cable].fid] === q; })) return; G2[f] = q; Object.keys(KG).forEach(function (o) { if (+KG[o] !== q || !KS[o] || KS[f]) return; var S2 = {}; Object.keys(KS).forEach(function (x) { S2[x] = KS[x]; }); S2[f] = KS[o]; KS = S2; }); }); KG = G2;
      Object.keys(KL).forEach(function (k) { if (LB[k]) return; var n = legOf(KL[k]); goneNo[KL[k][1]] = 1; if (n) { (goneF[n] = goneF[n] || {})[KL[k][0]] = 1; planned.push(n); } }); }
    var nextLeg = give(legs, KG, function (g, k) { g.no = k; }, planned); legs.forEach(function (g) { if (!g.no) g.no = nextLeg(); }); legs.sort(function (a, b) { return a.no - b.no; });
    var kept = function (key) { var h = hand[key], k = KL[key]; if (h && h.id && !h.f && !h.no) h = null; /* (only its name by hand) */ return h || (k ? { f: k[0], no: k[1], lock: true } : null); };
    /* (beta 7.83, the owner's gap 39) the numbers LCPs of any leg have already, from a port changed by hand (NOS) or an earlier issue (KL), not typed ones: an LCP with no number of its own passes over the fiber of such a
       number; when only such fibers are left in its leg, it takes one of them and a number of the leg that nobody has */
    var used = {}, ownNo = function (l) { var h = kept(l.key); return +NOS[l.key] || (h && +h.no) || 0; }, given = function (no) { return used[no] || goneNo[no]; }; legs.forEach(function (g) { g.lcps.forEach(function (l) { var k = KL[l.key], h = hand[l.key], no = +NOS[l.key] || (h && (h.f || h.no) ? 0 : k ? +k[1] : 0); if (no) used[no] = 1; }); });
    legs.forEach(function (g) { g.f0 = (g.no - 1) * U.legFibers; C[g.cable].leg = g.no; var top = U.feed + U.perLeg - 1, taken = {}, next = U.feed, no1 = U.no0 + (g.no - 1) * U.perLeg, noAt = function (f) { return f >= U.feed && f <= top ? no1 + f - U.feed : 0; }, over = [];
      g.lcps.forEach(function (l) { var h = kept(l.key); if (h && +h.f >= 1 && +h.f <= U.legFibers && !(h.lock && taken[+h.f])) { l.f = +h.f; if (!h.lock) l.hand = true; taken[l.f] = 1; } }); var goneL = goneF[g.no] || {};
      g.lcps.forEach(function (l, k) { l.leg = g.no; l.k = k; var h = kept(l.key); var own0 = ownNo(l), pass = function (f) { return !own0 && !!used[noAt(f)]; }, last = 0; if (!l.f && BU) { var f0 = U.feed; while (taken[f0] || pass(f0) || (f0 <= top && (goneL[f0] || goneNo[noAt(f0)]))) { if (!taken[f0] && !goneL[f0] && pass(f0) && over.indexOf(f0) < 0) over.push(f0); f0++; } l.f = f0; } if (!l.f) { while (taken[next] || pass(next)) { if (!taken[next]) over.push(next); next++; } l.f = next; }
        if (l.f > top && !own0 && over.length) { l.f = last = over.shift(); } taken[l.f] = 1; if (l.f >= next) next = l.f + 1; l.over = l.f > top;
        l.odf = g.f0 + l.f; l.no = h && +h.no ? +h.no : l.over || l.f < U.feed ? 0 : noAt(l.f); if (last) { l.no = 0; for (var q0 = no1; q0 < no1 + U.perLeg && !l.no; q0++) if (!given(q0) && !g.lcps.some(function (x) { return x !== l && x.no === q0; })) l.no = q0; if (!l.no) l.over = true; } if (h && +h.no && !h.lock) l.hand = true; if (+NOS[l.key]) l.no = +NOS[l.key]; var own = String((hand[l.key] || {}).id || '').trim(); if (own) l.hand = true; l.base = own || (l.no ? 'L' + l.no : ''); l.id = l.base ? PRE + l.base : ''; l.name = nameOf(l.x, BU) || l.id; }); });
    var LCP = []; legs.forEach(function (g) { LCP = LCP.concat(g.lcps); });
    /* the names: FEEDER 1, 2 …; the sub-feeders that lead to LCPs in order, then the second cables, then the other NAP cables */
    var fn = 0; order.forEach(function (c) { if (c.role === 'feeder' && !c.odf) c.no = ++fn; }); var subs = order.filter(function (c) { return (c.role === 'sub' || c.odf) && c.br == null; }), nextSub = give(subs, KS, function (c, k) { c.no = k; });
    var kids = function (c) { return C.filter(function (x) { return x.up === c.i; }); }, toLcp = function (c) { return !!c.leg || kids(c).some(toLcp); };
    subs.forEach(function (r) { var X = order.filter(function (c) { return c.br === r.i; }), nx = give(X, KS, function (c, k) { c.no = k; }); X.forEach(function (c) { if (!c.no) c.no = nx(); }); });
    order.forEach(function (c) { if ((c.role === 'sub' || c.odf) && toLcp(c) && !c.no) c.no = nextSub(); });
    if (!V1 && !TK) legs.forEach(function (g) { var l = g.lcps[0], K = order.filter(function (c) { return (!c.no || KS[c.fid]) && !toLcp(c) && c.up === l.cable && c.ids[0] === l.pole; }); if (K.length) { K[0].second = l.key; l.second = K[0].fid; if (!K[0].no) K[0].no = nextSub(); } });
    order.forEach(function (c) { if (!c.no) c.no = nextSub(); }); var sn = subs.reduce(function (n, c) { return Math.max(n, c.no); }, 0); C.forEach(function (c) { c.name = (c.role === 'feeder' && !c.odf ? (V1 ? 'MAIN FEEDER ' : 'FEEDER ') : 'SUB-FEEDER ') + (c.br != null ? C[c.br].no + ' BRANCH ' : '') + c.no; });
    /* each NAP under the LCP that feeds it: the last one before it as seen from the OLT, along its own cable and the ones that one leaves */
    var above = function (c, i) { for (;;) { var X = L.filter(function (l) { return l.cable === c.i && l.i <= i; }); if (X.length) { X.sort(function (a, b) { return b.i - a.i || (a.key < b.key ? 1 : -1); }); return X[0]; } if (c.up < 0) return null; i = c.ui; c = C[c.up]; } };
    var N = [], many = []; B.forEach(function (x) { if (x.lcp) return; var W = C.map(function (c) { return { c: c, i: c.ids.indexOf(x.pole) }; }).filter(function (w) { return w.i >= 0; }), here = L.filter(function (l) { return l.pole === x.pole; });
      if (!W.length) { note('nocable', nm(x.pole) + ': its NAP is on no cable.', { rec: x.rec, pole: x.pole }); return; }
      if (here.length) { var same = B.filter(function (y) { return !y.lcp && y.pole === x.pole; }), l = here[Math.min(same.indexOf(x), here.length - 1)]; N.push({ x: x, l: l, c: C[l.cable], i: l.i }); return; }
      var S2 = W.filter(function (w) { return w.c.role === 'sub' && w.i > 0; }), T = S2.length ? S2 : W; if (T.length === 1) N.push({ x: x, l: above(T[0].c, T[0].i), c: T[0].c, i: T[0].i }); else many.push({ x: x, T: T }); });
    /* (beta 7.73, Version 2) a NAP the reference names for an LCP on a branch that leaves its cable before it (lock.naps: [LCP, N, 1]): that LCP's, fed back over the branch */
    var KR = V1 ? {} : LK.naps || {}, ofRef = function (z) { var q = KR[z.x.key], h = q && q[2] ? LB[q[0]] : null, c = h && C[h.cable]; if (h && h !== z.l && c.up === z.c.i && c.ui < z.i) z.l = h; return z; };
    many.sort(function (a, b) { return a.T[0].i - b.T[0].i; }).forEach(function (q) { var best = null; q.T.forEach(function (w) { var l = above(w.c, w.i), k = l ? N.filter(function (z) { return z.l === l; }).length : 99, s = (!l ? 1000 : k >= U.napsPerLcp ? 100 : 0) + (w.c.role === 'feeder' ? 10 : 0) + (l && (w.c.second === l.key ? k < 2 : l.second && k >= 2) ? 5 : 0) + k; /* (session 10: a second cable on the leg's own poles: N02 is the leg's, N03 and N04 its) */ if (!best || s < best.s) best = { s: s, l: l, w: w }; }); N.push({ x: q.x, l: best.l, c: best.w.c, i: best.w.i }); });
    N.forEach(ofRef); var naps = []; LCP.forEach(function (l) { var X = N.filter(function (z) { return z.l === l; }), far = function (z) { var d = 0, c = z.c, i = z.i; while (c.i !== l.cable && c.up >= 0) { d += 1e6; i = c.ui; c = C[c.up]; } return (z.x.pole === l.pole ? -1 : 0) + d + (d ? (z.c.second ? 0 : 1e5 * z.c.no) + z.i : z.i); };
      var part = function (c, i, j) { return len(c.ids.slice(Math.min(i, j), Math.max(i, j) + 1)); }, metres = function (z) { if (z.x.pole === l.pole) return 0; var d = 0, c = z.c, i = z.i, q = C[l.cable]; while (c.i !== l.cable) { if (q.up === c.i && i > q.ui) return d + part(q, 0, l.i) + part(c, q.ui, i); d += part(c, 0, i); if (c.up < 0) return d; i = c.ui; c = C[c.up]; } return d + part(c, l.i, i); };
      X.forEach(function (z) { z.d = Math.round(metres(z) * 10) / 10; }); if (RT) far = function (z) { return z.x.pole === l.pole ? -1 : Math.round(z.d) + (z.c.i === l.cable ? 0 : 0.3); }; /* (as far, to the metre: the leg's own first) */
      X.sort(function (a, b) { return far(a) - far(b) || (a.x.key < b.x.key ? -1 : 1); });
      var KN = LK.naps || {}, un = {}, nn = 0, rs = {}; X.forEach(function (z) { var q = HN[z.x.key]; if (q && q[0] === l.key && q[1] >= 1 && !un[q[1]]) { un[q[1]] = 1; z.n = +q[1]; z.hand = true; } }); if (BU) Object.keys(KN).forEach(function (k) { if (KN[k][0] === l.key && !N.some(function (z) { return z.x.key === k; })) rs[KN[k][1]] = 1; }); /* (an As-Built's NAP that is not there: its N last) */ X.forEach(function (z) { var q = KN[z.x.key]; if (!z.n && q && q[0] === l.key && q[1] >= 1 && !un[q[1]]) { un[q[1]] = 1; z.n = q[1]; } }); X.forEach(function (z) { if (z.n) return; if (BU) for (var i = 1; i <= Math.max(4, U.napsPerLcp); i++) if (!un[i] && !rs[i]) { un[i] = 1; z.n = i; return; } do { nn++; } while (un[nn]); un[nn] = 1; z.n = nn; }); if (LK.naps || OD.naps || RT) X.sort(function (a, b) { return a.n - b.n; }); /* (as an export issued them) */
      X.forEach(function (z) { l.naps.push(z.x.key); naps.push({ key: z.x.key, rec: z.x.rec, pole: z.x.pole, lcp: l.key, n: z.n, id: l.id ? l.id + '_N' + pad(z.n) : '', cable: z.c.i, size: ports(z.x.t), typed: z.x.id, d: z.d, hand: !!z.hand }); var z1 = naps[naps.length - 1]; z1.name = nameOf(z.x, BU) || z1.id; });
      var one = X.every(function (z) { var p = ports(z.x.t); return p < 16 || splitsOf(m, z.x.key, p) === 1; }), all8 = V1 && X.every(function (z) { return ports(z.x.t) < 16 || splitsOf(m, z.x.key, 16) === 2; }), e8 = X.reduce(function (n, z) { return n + splitsOf(m, z.x.key, ports(z.x.t)); }, 0); if (!one && e8 > 4) note('naps', (l.name || 'The LCP at ' + nm(l.pole)) + ' has ' + X.length + ' NAPs with ' + e8 + (all8 ? ' 1:8s' : ' splitters') + ': a 1:4 feeds four.', { rec: l.rec });
      else if (X.length > (V1 ? 4 : U.napsPerLcp)) note('naps', (l.name || 'The LCP at ' + nm(l.pole)) + ' has ' + X.length + ' NAPs: a 1:4 feeds ' + (V1 ? 4 : U.napsPerLcp) + '.', { rec: l.rec }); });
    N.forEach(function (z) { if (z.l) return; var later = L.filter(function (l) { return l.cable === z.c.i && l.i > z.i; })[0]; note('before', nm(z.x.pole) + (later ? ': its NAP stands before ' + (later.name || 'the LCP') + ' as seen from the OLT; an LCP comes before its NAPs.' : ': its NAP has no LCP before it.'), { rec: z.x.rec }); });
    legs.forEach(function (g) { var c = C[g.cable], l = g.lcps[0], O = g.lcps.filter(function (x) { return x.over; });
      if (O.length && g.lcps.length <= U.perLeg) note('lcps', c.name + ': no number is free for ' + (O.length === 1 ? 'the LCP' : O.length + ' LCPs') + ' added (' + O.map(function (x) { return nm(x.pole); }).join(', ') + '). What was planned and is not built keeps its number.', { fid: c.fid });
      else if (O.length) note('lcps', c.name + ' has ' + g.lcps.length + ' LCPs: a leg takes ' + U.perLeg + ' (F' + U.feed + ' to F' + (U.feed + U.perLeg - 1) + '). ' + (O.length === 1 ? 'The last one has' : 'The last ' + O.length + ' have') + ' no number.', { fid: c.fid });
      if (V1 || TK) return; /* (Version 1 has no second cable: its N02 rides F1 and F2; (beta 7.82) nor one designed with a trunk: spare fibers) */
      /* the first LCP's fourth NAP on the leg itself: F3 has its light and the next LCP's */
      var past = function (x, l) { var c = C[x.cable], i = x.i; while (c && c.i !== l.cable) { i = c.ui; c = c.up < 0 ? null : C[c.up]; } return c ? i : -1; }; /* (how far along the first LCP's cable another one's light goes: it may leave on a branch) */ var fr = {}; g.lcps.forEach(function (x) { fr[x.f] = x; }); var own = naps.filter(function (z) { return z.lcp === l.key && z.cable === l.cable && z.n > 1; }), fOut = function (z) { var H = (((m && m.splice2 || {}).A || {}).outs || {})[l.key] || {}, k = Object.keys(H).filter(function (n) { return H[n].to === z.key; })[0]; return k ? H[k].f || U.outs[k - 1] : H[z.n - 1] ? 0 : U.outs[z.n - 2]; } /* (its fiber as chosen in the splicing, else the rule's) */, clash = own.filter(function (z) { var x = fr[fOut(z)]; return x && x !== l && past(x, l) > l.i; })[0]; if (RT && l.second) clash = null; /* (its fiber is another one then: spl.js) */
      var near = function (x) { var b = null, bd = 1e9; legs.forEach(function (q) { var d = dist(by[q.lcps[0].pole], by[x.pole]); if (d < bd) { bd = d; b = q; } }); return b; }; // (a loose NAP is offered to the nearest first LCP only)
      var free = B.filter(function (x) { return !x.lcp && !on[x.pole] && near(x) === g; }).map(function (x) { return { x: x, d: dist(by[l.pole], by[x.pole]) }; }).filter(function (q) { return q.d <= U.span + U.spanMore; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 2);
      if (clash) note('two', (l.name || 'The first LCP') + ': F' + fOut(clash) + ' would carry two lights, its ' + 'N' + pad(clash.n) + '\u2019s and ' + (fr[fOut(clash)].name || 'the next LCP') + '\u2019s. Give its N03 and N04 a second cable from its N01 (' + U.second + 'F).', { rec: l.rec, second: l.key });
      if (!l.second && free.length && l.naps.length < U.napsPerLcp) note('second', (l.name || 'The first LCP') + ': the nearest NAPs with no cable are ' + free.map(function (q) { return nm(q.x.pole); }).join(' and ') + ' (' + Math.round(free[0].d) + ' m' + (free[1] ? ', ' + Math.round(free[1].d) + ' m' : '') + '). Draw its second cable from its N01 to them (' + U.second + 'F): it is SUB-FEEDER ' + (sn + 1) + '.', { rec: l.rec, second: l.key, naps: free.map(function (q) { return q.x.key; }) }); });
    var dup = {}; LCP.forEach(function (l) { if (!l.no) return; if (dup[l.no]) note('dup', 'Two LCPs are ' + l.id + ': change one.', { rec: l.rec }); dup[l.no] = 1; if (l.no > U.noMax && !l.hand) note('nomax', l.id + ' is past L' + U.noMax + '.', { rec: l.rec }); });
    /* (beta 7.76, data link 27) two boxes with one name, one of them typed */
    var said = {}; LCP.concat(naps).forEach(function (x) { var k = String(x.name || '').trim().toUpperCase(); if (k) (said[k] = said[k] || []).push(x); }); Object.keys(said).forEach(function (k) { var X = said[k]; if (X.length < 2 || !X.some(function (x) { return x.name !== x.id; })) return; note('same', X.length + ' boxes are ' + X[0].name + ': ' + X.map(function (x) { return (LB[x.key] ? 'the LCP at ' : 'the NAP at ') + nm(x.pole); }).join(' and ') + '. Change the ID of one.', { rec: X[X.length - 1].rec }); });
    order.forEach(function (c) { var G = legs.filter(function (g) { var x = C[g.cable]; while (x) { if (x === c) return true; x = x.up < 0 ? null : C[x.up]; } return false; }), need = G.length * U.legFibers; if (c.cores && need > c.cores) note('cores', c.name + ' is ' + c.cores + 'C and carries ' + G.length + ' legs: ' + need + ' fibers.', { fid: c.fid }); });
    /* (beta 7.76, data links 24 and 29) where cables are spliced, two RUNs of one cable that meet or a cable that leaves another to feed a box, with no closure and no box that takes the splice: said, nothing is stopped by it */
    var shut = shutAt(P, on), fed = {}, bare = [], open = function (id) { if (!id || root[id] || shut[id] || at[id] || bare.some(function (x) { return x.pole === id; })) return; var k = C.reduce(function (n, c) { return c.ids.indexOf(id) >= 0 ? Math.max(n, c.cores) : n; }, 0); bare.push({ pole: id, cores: k }); };
    L.forEach(function (l) { for (var c = C[l.cable]; c; c = c.up < 0 ? null : C[c.up]) fed[c.i] = 1; }); N.forEach(function (z) { if (z.l) for (var c = z.c; c; c = c.up < 0 ? null : C[c.up]) fed[c.i] = 1; });
    order.forEach(function (c) { if (c.ex) return; if (c.up >= 0 && fed[c.i]) open(c.ids[0]); (c.join || []).forEach(function (i) { open(c.ids[i]); }); });
    bare.forEach(function (x) { note('bare', 'Cables are spliced at ' + nm(x.pole) + ' and it has no closure: add one' + (x.cores ? ' (its largest cable is ' + x.cores + 'C)' : '') + '.', { rec: x.pole, clo: x.pole }); });
    /* (data links 24 and 29) an ODF with fewer ports than the legs need */
    var F = odfOf(P, { olt: olt[0] || src[0] || null, need: legs.reduce(function (n, g) { return Math.max(n, g.f0 + U.legFibers); }, 0), legFibers: U.legFibers }); if (F.say) note('odf', F.say, { rec: F.r.cef ? (olt[0] || src[0] || {}).id : F.r.id });
    return { bare: bare, tk: TK, cables: order.map(function (c) { return { fid: c.fid, fids: c.fids, n: c.n, role: c.role, no: c.no, name: c.name, up: c.up < 0 ? '' : C[c.up].fid, ui: c.ui, at: Math.round(c.at), leg: c.leg || 0, br: c.br != null ? C[c.br].fid : '', second: c.second || '', cores: c.cores, ex: c.ex, ids: c.ids }; }),
      legs: legs.map(function (g) { return { no: g.no, fid: C[g.cable].fid, name: C[g.cable].name, f0: g.f0, lcps: g.lcps.map(function (l) { return l.key; }) }; }),
      lcps: LCP.map(function (l) { return { key: l.key, rec: l.rec, pole: l.pole, fid: C[l.cable].fid, leg: l.leg, k: l.k, f: l.f, odf: l.odf, no: l.no, id: l.id, name: l.name, base: l.base, hand: !!l.hand, hold: l.hold, naps: l.naps, second: l.second, typed: l.typed }; }),
      naps: naps.map(function (z) { return { key: z.key, rec: z.rec, pole: z.pole, lcp: z.lcp, n: z.n, id: z.id, name: z.name, fid: C[z.cable].fid, size: z.size, typed: z.typed, d: z.d, hand: z.hand }; }), notes: notes,
      n: { lcps: B.filter(function (x) { return x.lcp; }).length, naps: B.filter(function (x) { return !x.lcp; }).length } };
  }
  /** (beta 7.80) The LCPs whose NAPs are numbered another way than the route goes (nearest first): their keys. An order set by hand is as it should be. */
  function offRoute(T) { return T.lcps.filter(function (l) { var Z = T.naps.filter(function (z) { return z.lcp === l.key; }).sort(function (a, b) { return a.n - b.n; }), last = -1; return !Z.some(function (z) { return z.hand; }) && Z.some(function (z) { var d = z.pole === l.pole ? -0.5 : z.d, bad = d < last - 1; last = Math.max(last, d); return bad; }); }).map(function (l) { return l.key; }); }
  /** The number an ODF port gives an LCP: each leg's own fibers of its twelve (Version 1: of its six) in order, a port skipped skips its number; 0: a port of a fiber that feeds none. */
  function noOfPort(U, port) { var f = (port - 1) % U.legFibers + 1, g = Math.floor((port - 1) / U.legFibers); return port >= 1 && f >= U.feed && f < U.feed + U.perLeg ? U.no0 + g * U.perLeg + f - U.feed : 0; }
  /** What an export keeps of a network's numbers (meta.odn.lock): the legs, the sub-feeders, each LCP's fiber and number, each NAP's N (T: its tree, or a splicing plan; was: what was kept before). An As-Built's keeps what was planned and is not there. */
  function lockOf(T, ver, was) {
    var W = was || {}, K = { legs: {}, subs: {}, lcps: {}, naps: {} }; T.naps.forEach(function (z) { var q = (W.naps || {})[z.key]; if (z.lcp) K.naps[z.key] = q && q[2] && q[0] === z.lcp ? [z.lcp, z.n, 1] : [z.lcp, z.n]; }); T.legs.forEach(function (g) { K.legs[g.fid] = g.no; }); T.cables.forEach(function (c) { if (c.role === 'sub') K.subs[c.fid] = c.no; }); T.lcps.forEach(function (l) { K.lcps[l.key] = [l.f, l.no]; });
    if (ver === 1) K.ver = 1; return W.built ? builtOf(K, W) : K;
  }
  /** (beta 7.76, data link 40) An As-Built's numbers: its own (K) as they are, and those of W (its As-Plan's, or what it kept before) that it has not. */
  function builtOf(K, W) { var R = {}; ['legs', 'subs', 'lcps', 'naps'].forEach(function (k) { R[k] = Object.assign({}, (K || {})[k]); Object.keys((W || {})[k] || {}).forEach(function (x) { if (!(x in R[k])) R[k][x] = W[k][x]; }); }); if (+((K || {}).ver || (W || {}).ver) === 1) R.ver = 1; R.built = (W || {}).built || (K || {}).built || 1; return R; }
  /** The numbers an As-Built's own records say, where its As-Plan is not on the device: the IDs the app wrote on them (T: its tree with nothing kept, U: its rules). An LCP that only its NAPs name keeps its number. */
  function lockFrom(T, U, ver, own) {
    var K = { legs: {}, subs: {}, lcps: {}, naps: {} }, at = {}, by = {}, spot = function (no) { var i = no - U.no0; return i >= 0 ? [U.feed + i % U.perLeg, no] : null; }, leg = function (no) { return Math.floor((no - U.no0) / U.perLeg) + 1; };
    T.lcps.forEach(function (l) { by[l.key] = l; var m = /(?:^|_)L(\d+)$/.exec(own[l.key] || ''), q = m && spot(+m[1]); if (!q || at[+m[1]]) return; K.lcps[l.key] = q; at[+m[1]] = l.key; }); T.legs.forEach(function (g) { var u = 0; g.lcps.forEach(function (k) { if (!u && K.lcps[k]) u = leg(K.lcps[k][1]); }); if (u && !Object.keys(K.legs).some(function (f) { return K.legs[f] === u; })) K.legs[g.fid] = u; });
    T.naps.forEach(function (z) { var m = /(?:^|_)L(\d+)_N(\d+)$/.exec(own[z.key] || ''); if (!m) return; var no = +m[1]; if (at[no]) { K.naps[z.key] = [at[no], +m[2]]; return; } if (spot(no)) K.lcps['L' + no] = spot(no); }); Object.keys(own).forEach(function (k) { var m = /(?:^|_)L(\d+)_N\d+$/.exec(own[k] || ''); if (m && !at[+m[1]] && spot(+m[1])) K.lcps['L' + +m[1]] = spot(+m[1]); });
    if (ver === 1) K.ver = 1; return K;
  }
  /** A RUN's name on ODN: its cable's own ID, then FEEDER or SUB-FEEDER and its number where CORE and ACCESS have a leg number ('' : on no feeder). */
  function names(T, runs) { var o = {}; T.cables.forEach(function (c) { c.fids.forEach(function (f) { o[f] = c.name; }); }); var v = {}; (runs || []).forEach(function (r) { var n = o[r.fid] || '', id = String(r.cid || '').trim(); v[r.fid] = [id, n].filter(Boolean).join(' '); }); return v; }
  /** What is kept in the project (meta.odn.tree): ids, numbers and fibers only. */
  function keep(T) { return { v: 1, cables: T.cables.map(function (c) { return [c.fid, c.role === 'feeder' && !c.odf ? 'F' : c.br ? 'B' : 'S', c.no]; }), lcps: T.lcps.map(function (l) { return [l.key, l.leg, l.f, l.no]; }), naps: T.naps.map(function (z) { return [z.key, z.lcp, z.n]; }) }; }


  /* ---- session 6: the project's areas (meta.odn.areas: [{ id, k: 'nap' | 'cluster', name, nap: the NAP's box key or '', pts: [[lat, lon] …], src }]) ---- */
  /** A cluster's lines, from its name's ending: "cluster1 - 40L" is 40; none written: null. */
  function lineCount(name) { var m = /[-\u2010-\u2015]\s*(\d{1,6})\s*L\s*$/i.exec(String(name || '')); return m ? +m[1] : null; }
  var flat = function (pts, o) { var k = 111320 * Math.cos(o[0] * Math.PI / 180); return pts.map(function (p) { return [(p[1] - o[1]) * k, (p[0] - o[0]) * 110574]; }); };
  var ringOf = function (pts) { var P = (pts || []).filter(function (p) { return p && isFinite(p[0]) && isFinite(p[1]); }), n = P.length; return n > 1 && P[0][0] === P[n - 1][0] && P[0][1] === P[n - 1][1] ? P.slice(0, n - 1) : P; };
  var area2 = function (P) { var s = 0; for (var i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return s / 2; }; // (signed, m2)
  var side = function (a, b, p) { return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); };
  /** The ring in triangles (ears cut), counter-clockwise. */
  function tris(P0) {
    var P = P0.slice(), T = [], guard = 0; if (area2(P) < 0) P.reverse();
    while (P.length > 3 && guard++ < 5000) { var cut = false;
      for (var i = 0; i < P.length; i++) { var a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length], w = side(a, b, c); if (w <= 1e-9) { if (Math.abs(w) <= 1e-9) { P.splice(i, 1); cut = true; break; } continue; }
        if (P.some(function (q) { return q !== a && q !== b && q !== c && side(a, b, q) > 1e-9 && side(b, c, q) > 1e-9 && side(c, a, q) > 1e-9; })) continue; T.push([a, b, c]); P.splice(i, 1); cut = true; break; }
      if (!cut) break; }
    if (P.length === 3 && side(P[0], P[1], P[2]) > 1e-9) T.push(P); return T;
  }
  var clip = function (A, B) { var P = A; for (var i = 0; i < B.length && P.length; i++) { var a = B[i], b = B[(i + 1) % B.length], out = []; for (var k = 0; k < P.length; k++) { var p = P[k], q = P[(k + 1) % P.length], sp = side(a, b, p), sq = side(a, b, q); if (sp >= 0) out.push(p); if ((sp > 0 && sq < 0) || (sp < 0 && sq > 0)) { var t = sp / (sp - sq); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } } P = out; } return P; };
  /** What two areas share: { m2, at: [lat, lon] its middle }; nothing: m2 0. */
  function shared(A, B) {
    var a = ringOf(A), b = ringOf(B), r = { m2: 0, at: null }; if (a.length < 3 || b.length < 3) return r; var o = a[0], X = tris(flat(a, o)), Y = tris(flat(b, o)), s = 0, cx = 0, cy = 0;
    X.forEach(function (p) { Y.forEach(function (q) { var c = clip(p, q); if (c.length < 3) return; var m = Math.abs(area2(c)); if (!(m > 1e-6)) return; s += m; cx += m * c.reduce(function (t, z) { return t + z[0]; }, 0) / c.length; cy += m * c.reduce(function (t, z) { return t + z[1]; }, 0) / c.length; }); });
    r.m2 = s; if (s > 0) r.at = [o[0] + cy / s / 110574, o[1] + cx / s / (111320 * Math.cos(o[0] * Math.PI / 180))]; return r;
  }
  function areaM2(pts) { var P = ringOf(pts); return P.length < 3 ? 0 : Math.abs(area2(flat(P, P[0]))); }
  /** Its sides cross each other: a shape like an 8. */
  function crossed(pts) { var P0 = ringOf(pts), P = P0.length ? flat(P0, P0[0]) : [], n = P.length; for (var i = 0; i < n; i++) for (var j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; var a = P[i], b = P[(i + 1) % n], c = P[j], d = P[(j + 1) % n]; if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true; } return false; }
  function within(p, pts) { var R = ringOf(pts), c = false; for (var i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][0] > p[0]) !== (R[j][0] > p[0]) && p[1] < (R[j][1] - R[i][1]) * (p[0] - R[i][0]) / (R[j][0] - R[i][0]) + R[i][1]) c = !c; return c; }
  var OVER_M2 = 2; // (two boundaries drawn along one line: what a finger leaves between them is no overlap)
  /** Why this area can't be kept as drawn, or null: { why: 'few' | 'crossed' | 'overlap', other, m2, at }. Only NAP boundaries may not overlap (D14). */
  function areaBad(a, all) {
    var P = ringOf(a.pts); if (P.length < 3) return { why: 'few' }; if (crossed(P)) return { why: 'crossed' }; if (!(areaM2(P) > 1)) return { why: 'few' }; if (a.k !== 'nap') return null; var worst = null;
    (all || []).forEach(function (b) { if (b.k !== 'nap' || b.id === a.id) return; var s = shared(P, b.pts); if (s.m2 > OVER_M2 && (!worst || s.m2 > worst.m2)) worst = { why: 'overlap', other: b, m2: s.m2, at: s.at }; }); return worst;
  }
  /** One way to write a NAP's ID however it is typed: L901_N01, L901N1, l901-n01; anything else in capitals, single spaces. */
  function napKeyName(s) { var t = String(s || '').trim().toUpperCase(), m = /(?:^|[^A-Z0-9])L?\s*(\d{3})\s*[\s_.\-\/]*N(?:AP)?\s*[\s_.\-]*0*(\d{1,2})(?!\d)/.exec(' ' + t); return m ? 'L' + m[1] + '_N' + ('0' + m[2]).slice(-2) : t.replace(/\s+/g, ' '); }
  /** The areas of a reference KMZ (polys: [{ n: name, f: folder, c: [[lat, lon] …] }]) as the project's: a name ending "- 40L" is a cluster; one named as a NAP, or in a
      folder or with a name that says NAP or boundary, is a NAP's boundary (matched to a NAP by its ID; none: no NAP yet); the rest is left. naps: [{ key, id }].
      Returns { take: [areas], left: [{ name, why }], noNap: how many boundaries have no NAP yet, changed: [{ was, now, outline }] the project's clusters and NAP boundaries that the reference
      has changed (now: with the old one's id, NAP and place kept; outline: its corners differ) }. (beta 7.76.1, data link 23) ask: boundaries too, each matched by its NAP (not set: one whose NAP has a boundary is left, as before). */
  /** What a reference's area is: 'cluster' (its name ends "- 40L", or it is in a folder CLUSTER ID, CLUSTERS), 'nap' (named as a NAP, or its name or folder says NAP or boundary) or ''. */
  function areaKind(name, folder) { var n = String(name || ''), f = String(folder || ''); return lineCount(n) != null ? 'cluster' : /^L\d{3}_N\d\d$/.test(napKeyName(n)) || /\bNAPS?\b|BOUNDAR/i.test(n + ' ' + f) ? 'nap' : /\bCLUSTER\s*ID\b/i.test(f) ? 'cluster' : ''; } /* (a folder CLUSTER ID, as the company names it) */
  /** (beta 7.76, data link 23) A cluster's name as it is matched: without its line count, capitals and spaces ("Cluster 1 - 40L" and "cluster1 - 60L" are one). */
  function clusterKey(name) { return String(name || '').replace(/[-\u2010-\u2015]\s*\d{1,6}\s*L\s*$/i, '').replace(/\s+/g, '').toLowerCase(); }
  /** (beta 7.81, the owner: "add also the cluster and NAP boundary be edited including its details") What an area says of itself (area.d), cleaned: brgy (barangay or subdivision), town, homes (a number), note; null: nothing. */
  var AREA_D = ['brgy', 'town', 'homes', 'note'];
  function areaD(d) { var r = {}; AREA_D.forEach(function (k) { var v = String((d && d[k]) == null ? '' : d[k]).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim(); if (k === 'homes') { v = Math.round(+v.replace(/,/g, '')); if (v > 0 && v < 1e6) r.homes = v; } else if (v) r[k] = v.slice(0, k === 'note' ? 280 : 60); }); return Object.keys(r).length ? r : null; }
  /** A cluster's name in its two parts, and put together again: { id, lines (null: none) } <-> "cluster1 - 40L". */
  function clusterParts(name) { return { id: String(name || '').replace(/\s*[-\u2010-\u2015]\s*\d{1,6}\s*L\s*$/i, '').trim(), lines: lineCount(name) }; }
  function clusterName(id, lines) { id = String(id || '').trim(); return lines == null || lines === '' || !(+lines >= 0) ? id : id + ' - ' + Math.round(+lines) + 'L'; }
  /** The same corners, from whichever corner and whichever way round they are listed. */
  function sameRing(a, b) { var n = a.length, eq = function (p, q) { return Math.abs(p[0] - q[0]) < 2e-7 && Math.abs(p[1] - q[1]) < 2e-7; }; if (n !== b.length || !n) return false; for (var k = 0; k < n; k++) for (var d = 1; d > -2; d -= 2) { var ok = true; for (var i = 0; i < n && ok; i++) ok = eq(a[i], b[(((k + d * i) % n) + n) % n]); if (ok) return true; } return false; }
  /** A revised reference: which cluster of it is which of the project's (old), one to one: the same outline and name; the same name (two of them: the one it lies over); the same outline under another
      name. L: [{ name, pts }]. Returns for each: { was, how: 'same' | 'changed' }, { why } (it can't be told) or null (new). */
  function clustersAgain(L, old) {
    var out = L.map(function () { return null; }), free = old.slice(), put = function (i, w, how) { out[i] = { was: w, how: how }; free.splice(free.indexOf(w), 1); }, key = L.map(function (x) { return clusterKey(x.name); });
    [true, false].forEach(function (count) { L.forEach(function (x, i) { if (out[i]) return; var w = free.filter(function (o) { return clusterKey(o.name) === key[i] && sameRing(o.pts, x.pts) && (!count || lineCount(o.name) === lineCount(x.name)); })[0]; if (w) put(i, w, count ? 'same' : 'changed'); }); });
    for (var go = true; go;) { go = false; L.forEach(function (x, i) { if (out[i] || !key[i]) return; var W = free.filter(function (o) { return clusterKey(o.name) === key[i]; }), rivals = L.filter(function (y, j) { return j !== i && !out[j] && key[j] === key[i]; }); if (!W.length) return;
      if (W.length > 1 || rivals.length) { var over = function (y, o) { return shared(y.pts, o.pts).m2 > OVER_M2; }; W = W.filter(function (o) { return over(x, o) && !rivals.some(function (y) { return over(y, o); }); }); } if (W.length === 1) { put(i, W[0], 'changed'); go = true; } }); }
    L.forEach(function (x, i) { if (out[i]) return; var w = free.filter(function (o) { return sameRing(o.pts, x.pts); })[0]; if (w) { put(i, w, 'changed'); return; } if (key[i] && free.some(function (o) { return clusterKey(o.name) === key[i]; })) out[i] = { why: 'more than one cluster has this name, and it lies over none of them alone: rename one, or change it by hand' }; }); return out;
  }
  function areasFrom(polys, naps, have, id, ask) {
    var by = {}, all = (have || []).slice(), R = { take: [], left: [], noNap: 0, byPlace: 0, changed: [] }, old = ask ? (have || []).filter(function (b) { return b.k === 'nap' && b.nap && b.pts; }) : [], again = []; (naps || []).forEach(function (z) { if (z.id) by[napKeyName(z.id)] = z.key; });
    var same = function (a, b) { return a.k === b.k && (ask && a.k === 'nap' ? sameRing(a.pts, b.pts) : a.pts.length === b.pts.length && a.pts.every(function (p, i) { return Math.abs(p[0] - b.pts[i][0]) < 2e-7 && Math.abs(p[1] - b.pts[i][1]) < 2e-7; })); };
    var G = (polys || []).map(function (g) { var name = String(g.n || '').trim(); return { name: name, pts: ringOf(g.c).map(function (p) { return [+(+p[0]).toFixed(7), +(+p[1]).toFixed(7)]; }), k: lineCount(name) == null && by[napKeyName(name)] != null ? 'nap' : areaKind(name, g.f) }; }),
      C = G.filter(function (g) { return g.k === 'cluster' && g.pts.length > 2; }), M = clustersAgain(C, all.filter(function (a) { return a.k === 'cluster' && a.pts; }));
    (polys || []).forEach(function (g, gi) {
      var name = G[gi].name, pts = G[gi].pts, kn = napKeyName(name), k = G[gi].k, say = name || '(no name)', m = M[C.indexOf(G[gi])] || null;
      if (m && m.how === 'same') { R.left.push({ name: say, why: 'in the project already' }); return; } if (m && m.why) { R.left.push({ name: say, why: m.why }); return; }
      if (m) { var now = {}; for (var x in m.was) now[x] = m.was[x]; now.name = name; now.pts = pts; now.src = 'kmz'; if (areaD(g.d)) now.d = areaD(g.d); var no = areaBad(now, []); if (no) R.left.push({ name: say, why: no.why === 'crossed' ? 'its sides cross each other' : 'too few corners' }); else R.changed.push({ was: m.was, now: now, outline: !sameRing(m.was.pts, pts) }); return; } /* ((beta 7.76, data link 23) asked, not added a second time) */
      if (!k) { R.left.push({ name: say, why: 'not a cluster (its name has no line count, as \u201c- 40L\u201d) and not named as a NAP' }); return; }
      var a = { id: id(), k: k, name: name, nap: k === 'nap' && by[kn] != null ? by[kn] : '', pts: pts, src: 'kmz' }; if (areaD(g.d)) a.d = areaD(g.d);
      if (k === 'nap' && !a.nap && pts.length > 2) { /* (beta 7.73) its name is no NAP's here: the one NAP that stands in it, where it has no boundary yet */
        var inn = (naps || []).filter(function (z) { return z.c && within(z.c, pts); }); if (inn.length === 1 && !all.some(function (b) { return b.k === 'nap' && b.nap === inn[0].key; }) && !(polys || []).some(function (q) { return q !== g && by[napKeyName(q.n)] === inn[0].key; })) { a.nap = inn[0].key; a.placed = 1; } }
      if (all.some(function (b) { return same(a, b); })) { R.left.push({ name: say, why: 'in the project already' }); return; }
      var mine = k !== 'nap' ? null : old.filter(function (b) { return a.nap ? b.nap === a.nap : kn && napKeyName(b.name) === kn; })[0]; /* (by its NAP; one whose NAP is called something else now: by the name it came with) */
      if (mine && !again.some(function (c) { return c.was === mine; }) && !G.some(function (q) { return q.k === 'nap' && q !== G[gi] && sameRing(q.pts, mine.pts) && (napKeyName(q.name) === kn || by[napKeyName(q.name)] === mine.nap); })) { var nw = {}; for (var y in mine) nw[y] = mine[y]; nw.name = name || mine.name; nw.pts = pts; nw.src = 'kmz'; if (areaD(g.d)) nw.d = areaD(g.d); again.push({ was: mine, now: nw, outline: true, say: say }); return; }
      if (mine || a.nap && all.some(function (b) { return b.k === 'nap' && b.nap === a.nap; })) { R.left.push({ name: say, why: 'its NAP has a boundary already' }); return; }
      var bad = areaBad(a, all); if (bad) { R.left.push({ name: say, why: bad.why === 'overlap' ? 'overlaps the boundary ' + (bad.other.name || '(no name)') + ' by ' + Math.round(bad.m2) + ' m\u00b2' : bad.why === 'crossed' ? 'its sides cross each other' : 'too few corners' }); return; }
      if (a.placed) { delete a.placed; R.byPlace++; } all.push(a); R.take.push(a); if (k === 'nap' && !a.nap) R.noNap++; });
    /* each changed boundary against the others as they will be (two with a common side that moved go together); one that would lie over another NAP's is not offered */
    for (var i = again.length - 1; i >= 0; i--) { var c = again[i], will = all.map(function (b) { var q = again.filter(function (x) { return x.was === b; })[0]; return q ? q.now : b; }), bd = areaBad(c.now, will); if (!bd) continue; again.splice(i, 1); i = again.length;
      R.left.push({ name: c.say, why: bd.why === 'overlap' ? 'overlaps the boundary ' + (bd.other.name || '(no name)') + ' by ' + Math.round(bd.m2) + ' m\u00b2' : bd.why === 'crossed' ? 'its sides cross each other' : 'too few corners' }); }
    again.forEach(function (c) { delete c.say; R.changed.push(c); }); return R;
  }
  /** (beta 7.76, data links 34 and 36) What stays behind when a NAP is taken off its pole: the boundaries (areas) and the loss figures and readings (record.opm, by slot) of a NAP that is not there any more.
      recs: the records, naps: the NAPs that are there ([{ key }]). Returns [{ key: its 'record:slot', rec, areas: [their ids], opm: its own or null }]; nothing is changed. */
  function leftBehind(recs, naps, areas) {
    var on = {}, L = [], by = {}, of = function (key) { if (!by[key]) { by[key] = { key: key, rec: key.replace(/:\d+$/, ''), areas: [], opm: null }; L.push(by[key]); } return by[key]; }; (naps || []).forEach(function (z) { on[z.key] = 1; });
    (areas || []).forEach(function (a) { if (a.k === 'nap' && a.nap && !on[a.nap]) of(String(a.nap)).areas.push(a.id); }); (recs || []).forEach(function (r) { Object.keys(r.opm || {}).forEach(function (s) { var k = r.id + ':' + s, o = r.opm[s]; if (!on[k] && o && Object.keys(o).length) of(k).opm = o; }); }); return L;
  }
  /** The lines the clusters hold: { lines, n: clusters with a count, none: without }. */
  function clusterLines(areas) { var r = { lines: 0, n: 0, none: 0 }; (areas || []).forEach(function (a) { if (a.k !== 'cluster') return; var n = lineCount(a.name); if (n == null) r.none++; else { r.lines += n; r.n++; } }); return r; }
  /** (beta 7.84) What the user of a CORE or ACCESS project has on (meta.plook; Plan style): { sd: cables side by side, gap, nm: a cable's name between closures, rd: boxes inside the road }. */
  function lookOf(m) { var q = (m && m.plook) || {}, g = +q.gap; return { sd: !!q.sd, nm: !!q.nm, rd: !!q.rd, gap: CABLE_GAPS.some(function (x) { return x[0] === g; }) ? g : 1 }; }
  return { lookOf: lookOf, isDn: isDn, dnSlot: dnSlot, shut: shutRec, dnPut: dnPut, dnCable: dnCable, lightAt: lightAt, AREA_D: AREA_D, areaD: areaD, clusterParts: clusterParts, clusterName: clusterName, legPorts: legPorts, legPut: legPut, preOf: preOf, offRoute: offRoute, noOfPort: noOfPort, qty: qty, odfOf: odfOf, nameOf: nameOf, lockOf: lockOf, builtOf: builtOf, lockFrom: lockFrom, boxes: boxes, AREA_DRAW: AREA_DRAW, AREA_DRAW1: AREA_DRAW1, AREA_LINES: AREA_LINES, AREA_WIDTHS: AREA_WIDTHS, boxLine: boxLine, areaLines: areaLines, areaLinesLL: areaLinesLL, drawOf: drawOf, areaNames: areaNames, splitsOf: splitsOf, splitPut: splitPut, spOf: spOf, napPut: napPut, CABLE_GAPS: CABLE_GAPS, gapOf: gapOf, lineCount: lineCount, shared: shared, areaM2: areaM2, crossed: crossed, within: within, areaBad: areaBad, napKeyName: napKeyName, areaKind: areaKind, areasFrom: areasFrom, clusterLines: clusterLines, clusterKey: clusterKey, leftBehind: leftBehind, NETS: NETS, NET_LABEL: NET_LABEL, RULES: RULES, RULES1: RULES1, rulesOf: rulesOf, rulesKey: rulesKey, netOf: netOf, setOf: setOf, napType: napType, sample: sample, SAY: SAY, tree: tree, names: names, keep: keep, ports: ports, isLcp: isLcp, isDummy: isDummy, dist: dist };
});
