/* (beta 7.72, ODN session 7) The splicing of an ODN (FTTH) project, Version 2: every fiber from the ODF to each LCP's 1:4 and from its four outputs to the NAPs,
   given by the company's rules (vendor/odn/odn.js RULES, the project's own in meta.odn.rules) and changed by hand on the ODN splicing page. No screen and no app
   in here: the page, the app's One PDF, its BOQ and the tests use the same file (window.GeOdnSpl, module.exports in Node). CORE and ACCESS never use it: theirs is
   vendor/splice (Ask, SplicePipe).
     plan(P, m, A): P the project as the splicing details get it (records, runs, title …), m its meta (m.odn: rules, lcp, lock), A the work kept (meta.splice2.A):
       A.outs  { LCP key: { 1 … 4: { to: NAP key or '' (capped), f: the fiber, when not the rule's } } }   an output changed by hand
       A.joins { cable fid: [[fiber of the cable above, fiber of this one] …] }                              a closure where that cable starts, spliced by hand
       A.kept  { outs: { LCP key: { n: [NAP key, fiber] } } }                                                as an export issued them (lock): a NAP added later takes a free output
     Nothing in them is changed; every function that changes something gives a new A (or a new m.odn) back.
   The rules (D7, D8): the ODF's fibers in twelves per leg; on a leg F2 to F6 feed its LCPs, F1 comes from no ODF fiber, F7 to F12 are spare. The 1:4's outputs 1, 2, 3
   go to N02, N03, N04 on F1, F2, F3 of the leg; output 4 to the N01's own splitter. A leg's first LCP sends its N03 and N04 on a second cable, on F2 and F3. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./odn.js')); else root.GeOdnSpl = make(root.GeOdn); })(typeof self !== 'undefined' ? self : this, function (O) {
  'use strict';
  var clone = function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }, has = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };
  var FIBER = ['Blue', 'Orange', 'Green', 'Brown', 'Slate', 'White', 'Red', 'Black', 'Yellow', 'Violet', 'Rose', 'Aqua'];
  /** A fiber's color name (12 to a tube). */
  function colorName(f) { return FIBER[(f - 1) % 12]; }
  function recName(r) { if (!r) return '?'; return r.element === 'Site' ? String(r.poleId || 'OLT').split(' / ')[0] : String(r.poleId || r.closureId || r.napId || '').trim() || 'no ID'; }

  /** The OLT site's CEF plan (ODN session 9): the app gives the feeder cut at the riser pole, its stretch from the ODF as the CEF's UG cable (run.cef, run.cut: { run, site, clo }).
      Here they are the one feeder again, from the OLT on, so its name and its fibers are the plan's; the UG cable is kept beside it: UG[feeder's fid] = { node, cores, cable, len }. */
  function cefIn(P) {
    var cut = (P.runs || []).filter(function (r) { return r.cef && r.cut; }), UG = {}; if (!cut.length) return { P: P, UG: UG };
    var runs = P.runs.filter(function (r) { return cut.indexOf(r) < 0; }).map(function (r) {
      var u = cut.filter(function (x) { return x.cut.run === r.fid; })[0], n = r.path.length, end = u && r.path[0] !== u.cut.clo; if (!u || (end && r.path[n - 1] !== u.cut.clo)) return r;
      var put = function (a, v) { return Array.isArray(a) ? (end ? a.concat([v]) : [v].concat(a)) : a; }; UG[r.fid] = { fid: u.fid, node: u.cut.clo, cores: +u.size || 0, cable: String(u.cable || '').trim() || (u.size ? u.size + 'C' : ''), len: u.len == null ? null : +u.len };
      var q = clone(r); q.path = put(r.path, u.cut.site); q.segW = put(r.segW, u.len == null ? 0 : +u.len); q.loopW = put(r.loopW, 0); return q; });
    return { P: Object.assign({}, P, { runs: runs }), UG: UG };
  }

  /** (beta 7.73) The work kept, for the version the project is set to now: what was spliced by hand (or kept by an export) in the other version stands aside in A.other
      and comes back with it. No A.ver: Version 2. */
  function forVer(A, v) { A = A || {}; if ((+A.ver === 1 ? 1 : 2) === v) return A; var was = Object.assign({}, A), N = Object.assign({}, A.other || {}); delete was.other; if (Object.keys(was).some(function (k) { return k !== 'started' && k !== 'ver'; })) N.other = was; if (v === 1) N.ver = 1; else delete N.ver; if (A.started) N.started = true; return N; }

  /* (beta 7.80) the numbers of the LCPs on a port changed by hand are this A's */
  function withA(m, A) { var o = (m || {}).splice2 || {}; return Object.assign({}, m, { splice2: Object.assign({}, o, { A: Object.assign({}, o.A, { nos: (A || {}).nos, ver: (A || {}).ver }) }) }); }
  function plan(P, m, A) {
    P = Object.assign({}, P, { records: (P.records || []).map(O.shut) }); var CF = cefIn(P), V = O.setOf(m).ver, V1 = V === 1; P = CF.P; A = forVer(A, V); var T = O.tree(P, withA(m, A)), U = O.setOf(m).rules, by = {}, iss = [], note = function (k, t, o) { var x = { k: k, t: t, bad: true }; for (var i in o || {}) x[i] = o[i]; iss.push(x); };
    (P.records || []).forEach(function (r) { by[r.id] = r; }); var runs = {}; (P.runs || []).forEach(function (r) { runs[r.fid] = r; });
    var nm = function (id) { return recName(by[id]); }, cab = {}, L = U.legFibers;
    var cables = T.cables.map(function (c) { var r = runs[c.fid] || {}, o = { fid: c.fid, fids: c.fids, n: c.n, role: c.role, no: c.no, name: c.name, up: c.up, leg: c.leg, second: c.second, ex: c.ex, ids: c.ids, cid: String(r.cid || ''), meth: String(r.meth || (r.ex && has(A.cmeth, c.fid) && A.cmeth[c.fid]) || ''), /* (an existing cable the route says nothing of: as said on the page, A.cmeth) */ fpt: r.fpt === 6 ? 6 : 12, br: c.br || '', noSize: !c.cores, cores: c.cores || (c.role === 'feeder' ? 72 : U.legCores), legs: [], used: {}, seg: [] }; cab[c.fid] = o;
      /* (each stretch's metres as the plan writes them, its loops with it; none where the plan has no figure) */
      c.fids.forEach(function (fid) { var q = runs[fid], W = q && q.segW; if (!W) return; q.path.forEach(function (id, i) { if (!i || W[i - 1] == null) return; var a = c.ids.indexOf(q.path[i - 1]), b = c.ids.indexOf(id); if (a < 0 || Math.abs(a - b) !== 1) return; o.seg[Math.min(a, b)] = W[i - 1] + ((q.loopW || [])[i] || 0) + (i === 1 ? (q.loopW || [])[0] || 0 : 0); }); });
      c.fids.forEach(function (fid) { var g = CF.UG[fid], i = g ? c.ids.indexOf(g.node) : -1; if (i > 0 && !c.up) { o.ug = Object.assign({ i: i }, g); if (g.len == null) o.seg[0] = null; } }); return o; }); // (o.ug: the CEF's UG cable from the ODF to the closure on the riser pole)
    var isEx = function (key, clo) { var r = by[String(key).replace(/:\d+$/, '')] || {}, b = r.boq || {}; return r.status === 'Existing' && (clo ? b.cloSt !== 'New' : !/:2$/.test(key) ? b.napSt !== 'New' : b.nap2St !== 'New') || (clo ? b.cloSt : /:2$/.test(key) ? b.nap2St : b.napSt) === 'Existing'; };
    /* the metres of a cable between two of its places (null: the plan has none) */
    var len = function (c, i0, i1) { var t = 0; for (var i = i0; i < i1; i++) { if (c.seg[i] == null) return null; t += c.seg[i]; } return i1 > i0 ? t : null; };
    /* the legs that ride each cable, its own first, then in their order: each takes twelve fibers of it */
    var legs = T.legs.map(function (g) { return { no: g.no, fid: g.fid, name: g.name, f0: g.f0, keys: g.lcps, lcps: [] }; });
    legs.forEach(function (g) { var c = cab[g.fid]; c.legs.unshift(g); for (c = cab[c.up]; c; c = cab[c.up]) c.legs.push(g); });
    var base = function (c, g) { return c.legs.indexOf(g) * L; };
    /* ---- the ODF (its notes: below, with the others) ---- */
    var olt = (P.records || []).filter(function (r) { return r.element === 'Site' && r.siteKind === 'OLT'; })[0] || by[(cables.filter(function (c) { return c.role === 'feeder'; })[0] || { ids: [] }).ids[0]] || null;
    /* (the one its CEF plan has first, then one at the OLT, then any; its name: the FDU ID, else the one beside the site, else the CEF's own) */
    var OF = O.odfOf(P, { olt: olt, need: legs.reduce(function (n, g) { return Math.max(n, g.f0 + L); }, 0), legFibers: L }), odfR = OF.r, ports = OF.ports, need = OF.need;
    /* (beta 7.76, the owner: "can you show the whole ODF ports here? including the spare, since if the engg wants, spare can be use as needed") the spare fibers of a cable from the ODF: on the ports after the legs',
       in order, as far as the ODF has ports: { cable: { u0: its first spare fiber, p0: that one's port, n } }; free: the ports no fiber is on */
    var spare = {}, next = need + 1; cables.forEach(function (c) { if (c.up || !c.legs.length) return; var u0 = c.legs.length * L + 1, top = c.ug && c.ug.cores ? Math.min(c.cores, c.ug.cores) : c.cores, n = Math.max(0, top - u0 + 1); if (ports) n = Math.max(0, Math.min(n, ports - next + 1)); if (n) { spare[c.fid] = { u0: u0, p0: next, n: n }; next += n; } });
    /* the ODF port of a feeder's fiber: the leg whose twelve it is in, else its spare port */
    var portOf = function (c, u) { var g = c.legs[Math.floor((u - 1) / L)], s = spare[c.fid]; return g ? g.f0 + (u - 1) % L + 1 : s && u >= s.u0 && u < s.u0 + s.n ? s.p0 + u - s.u0 : 0; };
    var lcps = {}, LL = T.lcps.map(function (l) { var c = cab[l.fid], o = { key: l.key, id: l.name /* (beta 7.76) the name shown: the ID a person typed, else the app's (own) */, own: l.id, no: l.no, rec: l.rec, pole: l.pole, at: nm(l.pole), fid: l.fid, leg: l.leg, k: l.k, f: l.f, hand: l.hand, hold: l.hold, second: l.second, ex: isEx(l.key), i: c.ids.indexOf(l.pole), naps: l.naps, name: l.name || 'LCP at ' + nm(l.pole), feed: null, outs: [] }; lcps[l.key] = o; return o; });
    legs.forEach(function (g) { g.lcps = g.keys.map(function (k) { return lcps[k]; }); });
    /* (Version 1: a branch with LCPs of the leg on it carries the leg's fibers too) */
    var onWay = function (l, fid) { for (var c = cab[l.fid]; c; c = cab[c.up]) if (c.fid === fid) return true; return false; }; legs.forEach(function (g) { g.lcps.forEach(function (l) { for (var c = cab[l.fid]; c && c.fid !== g.fid; c = cab[c.up]) if (c.legs.indexOf(g) < 0) c.legs.push(g); }); });
    var naps = {}, NL = T.naps.map(function (z) { var c = cab[z.fid], o = { key: z.key, id: z.name || nm(z.pole), own: z.id, rec: z.rec, pole: z.pole, at: nm(z.pole), lcp: z.lcp, n: z.n, size: z.size, split: O.splitsOf(m, z.key, z.size), ex: isEx(z.key), fid: z.fid, i: c.ids.indexOf(z.pole), from: [] }; naps[z.key] = o; return o; });
    /* ---- the closures where a cable starts: the fibers of the cable above onto its own, by the rules or by hand ---- */
    var joints = cables.filter(function (c) { return c.up && c.legs.length; }).map(function (c) {
      var u = cab[c.up], rule = []; c.legs.forEach(function (g) { g.lcps.forEach(function (l) { var x = base(u, g) + l.f, y = base(c, g) + l.f; if (onWay(l, c.fid) && x <= u.cores && y <= c.cores) rule.push([x, y]); }); }); /* (an LCP past the leg’s five has no fiber on a 6C: not spliced) */ rule.sort(function (a, b) { return a[1] - b[1]; });
      var hand = has(A.joins, c.fid) && Array.isArray(A.joins[c.fid]), pairs = hand ? A.joins[c.fid].filter(function (q) { return q[0] >= 1 && q[0] <= u.cores && q[1] >= 1 && q[1] <= c.cores; }).map(function (q) { return [+q[0], +q[1]]; }) : rule;
      return { fid: c.fid, up: c.up, br: !!c.br, node: c.ids[0], i: u.ids.indexOf(c.ids[0]), at: nm(c.ids[0]), name: String((by[c.ids[0]] || {}).closureId || '').trim() || nm(c.ids[0]), rule: rule, pairs: pairs, hand: hand, ex: isEx(c.ids[0], true) };
    }), jOf = {}; joints.forEach(function (j) { jOf[j.fid] = j; });
    /* ---- what lights each fiber: use[fid] = [{ f, i0, i1, k: whose light, l: LCP key, out, t: in words }] (i0, i1: the places on that cable) ---- */
    var lay = function (path, k, l, out, t) { path.forEach(function (s) { (cab[s.fid].used[s.f] = cab[s.fid].used[s.f] || []).push({ i0: Math.min(s.i0, s.i1), i1: Math.max(s.i0, s.i1), k: k, l: l, out: out, t: t, up: !!s.up }); }); };
    /* (beta 7.86, the owner, 30 Dec 2026, photo 2: "also highlighted cut fibers from reused fiber that should not connected physically to selected LCP, F7 and F1 before the LCP splitter") up: this light comes into the cable, or leaves it, by its
       start (its closure). An LCP in the first box, on the closure's own pole: its outputs go out on fibers that are cut before the box, and are not on the piece from the closure to the box; only its feed is. */
    LL.forEach(function (l) {
      var path = [], c = cab[l.fid], f = l.f, i = l.i, why = ''; // (its fiber on its own leg, then up through each closure to the ODF)
      for (;;) { if (f > c.cores) { why = c.name + ' has no F' + f + ': it is ' + c.cores + 'C'; break; } path.unshift({ fid: c.fid, f: f, i0: 0, i1: i, up: true }); if (!c.up) { if (c.ug && c.ug.cores && f > c.ug.cores) why = 'the CEF plan’s UG cable has no F' + f + ': it is ' + c.ug.cores + 'C'; break; } var j = jOf[c.fid], u = cab[c.up], q = j ? j.pairs.filter(function (x) { return x[1] === f; })[0] : null;
        if (!q) { why = 'F' + f + ' of ' + c.name + ' is not spliced at ' + (j ? j.name : nm(c.ids[0])); break; } f = q[0]; i = u.ids.indexOf(c.ids[0]); c = u; }
      var port = why ? 0 : portOf(c, f); if (!why && !port) why = 'F' + f + ' of ' + c.name + ' is on no port of the ODF';
      l.feed = { path: path, port: port, ok: !why, why: why }; lay(path, 'feed:' + l.key, l.key, 0, l.name + '’s feed'); if (why) note('nofeed', l.name + ' has no feed: ' + why + '.', { lcp: l.key, rec: l.rec });
    });
    /* ---- the four outputs of each 1:4 ---- */
    /* the way from an LCP to a NAP along the cables: [{ fid, i0, i1 }], or null */
    var way = function (l, z) {
      /* (beta 7.73, Version 2: a NAP on the cable the LCP's own one leaves, past that place: back over the LCP's cable, then on) */
      var lc = cab[l.fid], j = lc.up && !V1 && lc.up === z.fid && l.i > 0 ? cab[lc.up].ids.indexOf(lc.ids[0]) : -1; if (j >= 0 && z.i > j) return [{ fid: l.fid, i0: 0, i1: l.i, back: true }, { fid: z.fid, i0: j, i1: z.i }];
      var c = cab[z.fid], i = z.i, W = []; for (;;) { if (c.fid === l.fid && i >= l.i) { if (i > l.i) W.unshift({ fid: c.fid, i0: l.i, i1: i }); return W; } if (i > 0) W.unshift({ fid: c.fid, i0: 0, i1: i }); if (c.ids[0] === l.pole) return W; if (!c.up) return null; i = cab[c.up].ids.indexOf(c.ids[0]); c = cab[c.up]; } };
    var lit = function (fid, f, i0, i1, not) { return (cab[fid].used[f] || []).filter(function (x) { return x.k !== not && ((x.i0 < i1 && i0 < x.i1) || (i0 < 0 && x.i0 <= 0 && x.up)); }); }; /* ((beta 7.84, the owner's photos 3 and 7) before 0: in the closure it starts in, up to the first box, also when that box is on the closure's own pole: a stretch of no length on the route, but a cable all the same) */
    /* how many of a 1:4's outputs a NAP takes: one for each of its splitters (one 1:16, or set on two 1:8s: odn.js splitsOf) */
    var cap = function (z) { return z.split; }, two = {}; // (two: Version 2, the outputs that light a NAP's second 1:8)
    var darkF = []; for (var fs = U.feed + U.perLeg; fs <= L; fs++) darkF.push(fs);
    var TK = (P.runs || []).some(function (r) { return r.tk; }); /* (beta 7.82, the owner: "make the plan more cleanly") designed with one trunk: a NAP whose fiber has another light on the way gets the first free one of F1 to F3, then a spare one of the
       sub-feeder's own cable (F7 on): no cable of its own beside it */
    var ruleF = function (l, z, W, n) { // the rule's fiber to this NAP
      if (TK && z.n > 1 && !W[0].back) { var dk = function (g) { return W.every(function (w) { return g <= cab[w.fid].cores && !lit(w.fid, g, w.i0, w.i1).length; }); }, f1 = V1 ? U.outs[n - 1] || 0 : two[l.key + n] ? 0 : U.outs[z.n - 2] || 0, L1 = U.outs.slice(); for (var x = U.feed + U.perLeg; x <= 12; x++) L1.push(x); return f1 && dk(f1) ? f1 : L1.filter(dk)[0] || f1 || U.outs[0]; }
      if (V1 && (n < 3 || (n === 3 && z.n > 1))) { var g1 = U.outs[n - 1], free = function (g) { return W.every(function (w) { return !lit(w.fid, g, w.i0, w.i1).length; }); }; /* (Version 1: outputs 1, 2 and 3 on F1, F2 and F3) */
        return n === 3 && !free(g1) ? U.outs.concat(darkF.filter(function (g) { return W.every(function (w) { return g <= cab[w.fid].cores; }); })).filter(free)[0] || g1 : g1; } /* ((beta 7.81) NAPs of 8 ports, four to a 1:4: the third output's fiber has the next LCP's light, and F1 or F2 is free where one of them has a cable of its own; (beta 7.83) else a spare one, F7 on) */
      if (!V1 && z.n > 1 && z.n <= 4 && !W[0].back && !two[l.key + n]) { var s = cab[W[0].fid]; var f0 = s.second === l.key && z.n > 2 ? U.outs2[z.n - 3] : U.outs[z.n - 2], dark = function (g) { return W.every(function (w) { return !lit(w.fid, g, w.i0, w.i1).length; }); }; if (l.second && +((m || {}).odn || {}).ord === 1 && !dark(f0)) f0 = U.outs.concat(darkF).filter(dark)[0] || f0; /* (beta 7.80: numbered by the route, the far NAP on the leg can be the N04; the next LCP's light is on F3 there, and F1 or F2 is free; (beta 7.81) an LCP in a closure with three NAPs along the leg: neither is, a spare one, F7 on) */ return f0; }
      /* (an LCP in a closure before its N01: the N01 on the LCP's own fiber, free after it, unless an output rides it; else the first spare one) */
      var own = l.outs.map(function (o) { return o && o.f; }), pick = [l.f]; for (var f = U.feed + U.perLeg; f <= L; f++) pick.push(f); for (f = 1; f <= L; f++) if (pick.indexOf(f) < 0) pick.push(f);
      return pick.filter(function (g) { return own.indexOf(g) < 0 && W.every(function (w) { return !lit(w.fid, g, w.i0, w.i1).length; }); })[0] || l.f; };
    LL.forEach(function (l) {
      var H = (A.outs || {})[l.key] || {}, took = {}, set = [0, null, null, null, null]; [1, 2, 3, 4].forEach(function (n) { if (has(H, n)) { set[n] = { to: H[n].to && naps[H[n].to] ? H[n].to : '', f: +H[n].f || 0, hand: true, gone: H[n].to && !naps[H[n].to] }; if (set[n].to) took[set[n].to] = (took[set[n].to] || 0) + 1; } }); var full = function (k) { return (took[k] || 0) >= (naps[k] ? cap(naps[k]) : 1); };
      /* (as an export issued them: those first; what came after takes the outputs left, in order) */
      var K = ((A.kept || {}).outs || {})[l.key] || null, kf = {}, kk = function (n, k) { return V1 || (naps[k] && naps[k].split > 1) ? n + k : k; }; if (K) { [1, 2, 3, 4].concat(V1 ? [4, 3, 2, 1] : []).forEach(function (n, j) { var q = K[n]; if (!q || !naps[q[0]] || (V1 && (naps[q[0]].n === 1) !== (j > 3))) return; if (q[1] && !kf[kk(n, q[0])]) kf[kk(n, q[0])] = +q[1]; if (!set[n] && !full(q[0])) { set[n] = { to: q[0], f: 0, hand: false }; took[q[0]] = (took[q[0]] || 0) + 1; } }); }
      /* (Version 1: the N01's 1:8s on the last outputs, 4 then 3; the next NAPs' on the first ones left) */
      if (V1) l.naps.map(function (k) { return naps[k]; }).sort(function (a, b) { return a.n - b.n; }).forEach(function (z) { (z.n === 1 ? [4, 3, 2, 1] : [1, 2, 3, 4]).forEach(function (n) { if (set[n] || full(z.key)) return; set[n] = { to: z.key, f: 0, hand: false }; took[z.key] = (took[z.key] || 0) + 1; }); });
      [1, 2, 3, 4].forEach(function (n) { if (set[n]) return; var Z = l.naps.map(function (k) { return naps[k]; }), z = Z.filter(function (x) { return x.n === (n === 4 ? 1 : n + 1) && !took[x.key]; })[0]; if (!z && K) z = Z.filter(function (x) { return !took[x.key] && x.pole !== l.pole; })[0]; set[n] = { to: z ? z.key : '', f: 0, hand: false }; if (z) took[z.key] = 1; });
      /* (beta 7.76.1, Version 2: a NAP on two 1:8s: its second one on an output nothing else needs, the N01's from the last on) */
      if (!V1) { l.naps.map(function (k) { return naps[k]; }).filter(function (z) { return z.split > 1 && took[z.key] === 1; }).forEach(function (z) { var n = (z.n === 1 ? [4, 3, 2, 1] : [1, 2, 3, 4]).filter(function (i) { return !set[i].to && !set[i].hand; })[0]; if (n) { set[n] = { to: z.key, f: 0, hand: false }; took[z.key] = 2; } }); var met = {}; [1, 2, 3, 4].forEach(function (n) { var k = set[n].to; if (!k) return; if (met[k]) two[l.key + n] = 1; met[k] = 1; }); }
      [1, 2, 3, 4].sort(function (a, b) { return (two[l.key + a] || 0) - (two[l.key + b] || 0) || a - b; }).forEach(function (n) { var s = set[n], z = s.to ? naps[s.to] : null, o = { n: n, to: s.to, hand: s.hand, cap: !z, here: !!z && z.pole === l.pole, f: 0, path: [], ruleF: 0 }; l.outs[n] = o; if (!z) return; z.from.push({ lcp: l.key, out: n });
        if (o.here) return; var W = way(l, z); if (!W || !W.length) { o.why = 'no cable from ' + l.name + ' reaches it'; note('noway', l.name + ', output ' + n + ': no cable from it reaches ' + z.id + '.', { lcp: l.key, out: n, rec: z.rec }); return; }
        o.way = W; o.ruleF = ruleF(l, z, W, n); o.autoF = kf[kk(n, s.to)] || o.ruleF; o.f = s.f || o.autoF; o.path = W.map(function (w, k) { var q = { fid: w.fid, f: o.f, i0: w.i0, i1: w.i1 }; if (w.back) q.back = true; if (!Math.min(w.i0, w.i1) && (k || w.fid !== l.fid || (W[k + 1] && cab[w.fid].up === W[k + 1].fid))) q.up = true; return q; }); lay(o.path, 'out:' + l.key + ':' + n, l.key, n, l.name + '’s output ' + n);
        o.path.forEach(function (w) { if (o.f > cab[w.fid].cores) note('cores', l.name + ', output ' + n + ': ' + cab[w.fid].name + ' has no F' + o.f + ' (it is ' + cab[w.fid].cores + 'C).', { lcp: l.key, out: n, fid: w.fid }); }); });
    });
    /* ---- the checks: two lights on one fiber, two outputs into one NAP, a NAP with no light, an output with no NAP ---- */
    var said = {}; cables.forEach(function (c) { Object.keys(c.used).forEach(function (f) { var X = c.used[f]; X.forEach(function (a, i) { X.slice(i + 1).forEach(function (b) { if (a.k === b.k || !(a.i0 < b.i1 && b.i0 < a.i1)) return; var k = c.fid + f + a.k + b.k; if (said[k]) return; said[k] = 1; a.two = b.two = true;
      var o = a.out ? a : b, l = lcps[o.l]; note('lights', 'F' + f + ' of ' + c.name + ' carries two lights between ' + nm(c.ids[Math.max(a.i0, b.i0)]) + ' and ' + nm(c.ids[Math.min(a.i1, b.i1)]) + ': ' + a.t + ' and ' + b.t + '.', { lcp: o.l, out: o.out, fid: c.fid, f: +f, rec: l && l.rec }); }); }); }); });
    NL.forEach(function (z) { var over = z.from.length - cap(z); if (over > 0) note('twice', z.id + (z.split > 1 ? ' has two 1:8s and gets ' + z.from.length + ' lights: ' : ' gets two lights: ') + z.from.map(function (q) { return lcps[q.lcp].name + '’s output ' + q.out; }).join(' and ') + '.', { nap: z.key, lcp: z.from[1].lcp, out: z.from[1].out, rec: z.rec });
      else if (z.from.length && over < 0) note('half', z.id + ': one of its two 1:8s has no light (only ' + lcps[z.from[0].lcp].name + '’s output ' + z.from[0].out + ' goes to it).', { nap: z.key, lcp: z.lcp, rec: z.rec });
      else if (!z.from.length) note('dark', z.id + (z.id === z.at ? '' : ' (' + z.at + ')') + ' has no light: no output of an LCP goes to it.', { nap: z.key, lcp: z.lcp, rec: z.rec }); });
    LL.forEach(function (l) { var C = [1, 2, 3, 4].filter(function (n) { return l.outs[n].cap; }); if (C.length) note('cap', l.name + ': output' + (C.length > 1 ? 's ' : ' ') + C.join(', ') + (C.length > 1 ? ' have' : ' has') + ' no NAP: capped.', { lcp: l.key, outs: C, rec: l.rec, bad: false }); });
    /* the network's own notes that change the splicing (the two lights of session 4 are found here for themselves) */
    if (P.oltChk) note('olt', P.oltChk.t, { bad: P.oltChk.k === 'differ' }); /* (beta 7.78, the owner: the OLT in Project details, here and on its pin "should be align else flagged it"; a tap asks which one is right) */
    T.notes.forEach(function (x) { if (x.k === 'two' || x.k === 'odf') return; note('net', x.t, { rec: x.rec, fid: x.fid, net: x.k, bad: ['same', 'noolt', 'apart', 'lcpoff', 'nocable', 'before', 'lcps', 'dup', 'bare'].indexOf(x.k) >= 0 }); });
    /* ---- the ODF ---- */
    var odf = { rec: odfR ? odfR.id : '', name: OF.name, cef: !!(odfR && odfR.cef), ports: ports, need: need, free: ports && next <= ports ? [next, ports] : null, conn: (odfR && odfR.boq && odfR.boq.conn) || 'APC', ex: !!odfR && odfR.status === 'Existing' };
    if (OF.say) note('odf', OF.say, { rec: odf.rec }); if (need && !odfR) note('odf', 'No ODF at the OLT yet: add it (Add Pin › ODF) with its size.', {});
    /* ---- the splices, by the place they are in (for the BOQ and the drawings) ---- */
    var at = {}, sp = function (id, n, w) { if (!(n > 0)) return; var x = at[id] = at[id] || { id: id, name: String((by[id] || {}).closureId || '').trim() || nm(id), n: 0, w: {} }; x.n += n; x.w[w] = (x.w[w] || 0) + n; };
    cables.forEach(function (c) { c.runJoins = []; c.fids.slice(1).forEach(function (fid) { var r = runs[fid], e = r && [r.path[0], r.path[r.path.length - 1]].map(function (id) { return c.ids.indexOf(id); }).filter(function (i) { return i > 0; }).sort(function (a, b) { return a - b; })[0]; if (e > 0 && e < c.ids.length - 1) { c.runJoins.push(e); sp(c.ids[e], c.cores, 'straight'); } }); if (c.ug) { if (c.runJoins.indexOf(c.ug.i) < 0) c.runJoins.push(c.ug.i); sp(c.ug.node, Math.min(c.cores, c.ug.cores || c.cores), 'riser'); if (c.ug.cores && c.legs.length * L > c.ug.cores) note('ug', 'The CEF plan’s UG cable at the OLT is ' + c.ug.cores + 'C and the legs on ' + c.name + ' need ' + c.legs.length * L + ' (' + (L === 12 ? 'twelve' : L === 6 ? 'six' : L) + ' each).', { fid: c.fid }); } });
    /* (beta 7.83, the owner's gap N6: "all fibers are spliced straight through in it, and it counts as one splice in the loss budget") a closure in the middle of a cable (the drum ends there): a joint of that cable, as
       where two runs of one cable meet. Where a cable starts, or an LCP or a NAP stands, it is that one's. Several cables through one closure: the first from the OLT has it. c.mids: { its place on the cable: 1 } */
    { var busyAt = {}, mine = {}; cables.forEach(function (c) { if (c.up) busyAt[c.ids[0]] = 1; }); LL.concat(NL).forEach(function (x) { busyAt[x.pole] = 1; });
      cables.forEach(function (c) { c.mids = {}; c.ids.forEach(function (id, i) { var r = by[id]; if (!i || i === c.ids.length - 1 || !r || !(r.closure || r.closureId) || busyAt[id] || mine[id] || c.runJoins.indexOf(i) >= 0) return; mine[id] = 1; c.mids[i] = 1; c.runJoins.push(i); sp(id, c.cores, 'straight'); }); c.runJoins.sort(function (a, b) { return a - b; }); }); }
    joints.forEach(function (j) { sp(j.node, j.pairs.length, 'joint'); });
    LL.forEach(function (l) { if (l.i > 0 || !cab[l.fid].up) sp(l.pole, 1, 'feed'); [1, 2, 3, 4].forEach(function (n) { var o = l.outs[n]; if (o.cap) return; if (o.here) { sp(l.pole, 1, 'own'); return; } if (!o.path.length) return; sp(l.pole, 1, 'out'); o.path.slice(1).forEach(function (w) { sp(cab[o.path[0].back ? o.path[0].fid : w.fid].ids[0], 1, 'branch'); }); sp(naps[o.to].pole, 1, 'nap'); }); });
    var bad = iss.filter(function (x) { return x.bad; }).length;
    return { P: P, m: m, A: A, U: U, T: T, ver: V, cap: cap, title: P.title || {}, olt: { id: olt ? olt.id : '', name: recName(olt), full: olt && olt.siteKind === 'OLT' ? String(olt.poleId || recName(olt)) : recName(olt), /* (its name and its ID) */ ex: !olt || olt.status === 'Existing' }, odf: odf, cables: cables, cab: cab, legs: legs, lcps: LL, lcp: lcps, naps: NL, nap: naps, joints: joints, joint: jOf, issues: iss, bad: bad,
      splices: Object.keys(at).map(function (k) { return at[k]; }), nm: nm, by: by, name: function (id) { return String((by[id] || {}).closureId || '').trim() || nm(id); }, exClo: function (id) { return isEx(id, true); }, base: base, portOf: portOf, spare: spare, way: way, lit: lit, len: len,
      /* what a NAP arrives on: { lcp, out, f, fid (the cable at its end), here (its LCP's own output, on the pole) } */
      inOf: function (z, q) { q = q || z.from[0]; var o = q && lcps[q.lcp].outs[q.out], w = o && o.path[o.path.length - 1]; return q ? { lcp: q.lcp, out: q.out, here: o.here, f: w ? w.f : 0, fid: w ? w.fid : '' } : {}; }, counts: { lcps: LL.length, nap16: NL.filter(function (z) { return z.size === 16; }).length, nap8: NL.filter(function (z) { return z.size === 8; }).length, lines: NL.reduce(function (n, z) { return n + z.size; }, 0) } };
  }

  /* ---- what the page offers (choices) and does (each gives back a new A, or a new m.odn: { odn }) ---- */
  /** An output's NAPs to pick from, the LCP's own first: [{ key, id, at, size, now (this output has it), by (who feeds it now), ok (a cable reaches it) }]. */
  function napChoices(B, key, n) { var l = B.lcp[key]; return B.naps.filter(function (z) { return z.lcp === key || !z.from.length; }).map(function (z) { var W = z.pole === l.pole ? [] : B.way(l, z), q = z.from[0]; return { key: z.key, id: z.id, at: z.at, size: z.size, own: z.lcp === key, now: l.outs[n].to === z.key, by: q && z.from.length >= B.cap(z) ? B.lcp[q.lcp].name + ', output ' + q.out : '', ok: !!W }; }).filter(function (x) { return x.ok || x.own; }).sort(function (a, b) { return (b.own ? 1 : 0) - (a.own ? 1 : 0); }); }
  /** The fibers an output can ride to its NAP: [{ f, now, rule, by (whose light is on it there) }]; none when the NAP is on the LCP's own pole. */
  function outFibers(B, key, n) { var o = B.lcp[key].outs[n]; if (!o.way) return []; var top = Math.min.apply(null, o.way.map(function (w) { return B.cab[w.fid].cores; })), R = []; for (var f = 1; f <= Math.min(top, B.U.legFibers); f++) { var X = []; o.way.forEach(function (w) { X = X.concat(B.lit(w.fid, f, w.i0, w.i1, 'out:' + key + ':' + n)); }); R.push({ f: f, now: o.f === f, rule: o.ruleF === f, auto: o.autoF === f, by: X.length ? X[0].t : '' }); } return R; }
  /** The fibers that can feed an LCP on its leg: [{ f, now, by (the LCP it feeds now) }]. */
  function feedFibers(B, key) { var l = B.lcp[key], g = B.legs.filter(function (x) { return x.keys.indexOf(key) >= 0; })[0], R = []; for (var f = 1; f <= B.U.legFibers; f++) { var o = g.lcps.filter(function (x) { return x.f === f; })[0]; R.push({ f: f, now: l.f === f, by: o && o !== l ? o.name : '', rule: f >= B.U.feed && f < B.U.feed + B.U.perLeg }); } return R; }
  var outsPut = function (A, key, ch) { var N = clone(A || {}); N.outs = N.outs || {}; var H = N.outs[key] = N.outs[key] || {}; Object.keys(ch).forEach(function (n) { if (ch[n] == null) delete H[n]; else H[n] = ch[n]; }); if (!Object.keys(H).length) delete N.outs[key]; if (!Object.keys(N.outs).length) delete N.outs; return N; };
  /** Output n of an LCP to a NAP ('' : capped). A NAP another output of this LCP feeds: the two change places; one another LCP feeds: that output is capped. */
  function setOut(B, key, n, nap) { var l = B.lcp[key], o = l.outs[n], z = nap ? B.nap[nap] : null, q = z && z.from.length >= B.cap(z) ? z.from[z.from.length - 1] : null, A = B.A; /* (Version 1: a NAP with a 1:8 free takes this output beside the one it has) */ if (o.to === (nap || '')) return A;
    if (q && q.lcp !== key) { var c = {}; c[q.out] = { to: '' }; A = outsPut(A, q.lcp, c); } var ch = {}; ch[n] = { to: nap || '' };
    if (q && q.lcp === key) { ch[q.out] = { to: o.to }; } return outsPut(A, key, ch); }
  /** (beta 7.76.1) A NAP of 16 ports on two 1:8s or on one 1:16: { split: the new m.odn.split, A }. On one: the output it does not need any more is let go (the N01 keeps the last of its two, any other the first). */
  function setSplit(B, key, n) { var z = B.nap[key], A = B.A; if (+n === 1) { var F = z.from.slice().sort(function (a, b) { return z.n === 1 ? b.out - a.out : a.out - b.out; }); F.slice(1).forEach(function (q) { var c = {}; c[q.out] = null; if (has((A.outs || {})[q.lcp], q.out)) A = outsPut(A, q.lcp, c); }); } return { split: O.splitPut(B.m, key, n), A: A }; }
  /* (its NAP is the one the rules would give this output: no hand entry is needed for it) */
  var sameAuto = function (B, l, x) { var A = outsPut(B.A, l.key, (function () { var c = {}; c[x.n] = null; return c; })()), q = plan(B.P, B.m, A).lcp[l.key]; return q && q.outs[x.n].to === x.to; };
  /** Output n on another fiber (the rule's one: no number kept). One that another output of this LCP rides: the two change fibers. */
  function setOutFiber(B, key, n, f) { var l = B.lcp[key], o = l.outs[n]; if (!o.path.length || o.f === f) return B.A; var ch = {}, put = function (x, g) { ch[x.n] = g === x.autoF ? (x.hand && has((B.A.outs || {})[key], x.n) && !sameAuto(B, l, x) ? { to: x.to } : null) : { to: x.to, f: g }; };
    var w = o.path[0], other = [1, 2, 3, 4].map(function (k) { return l.outs[k]; }).filter(function (x) { return x !== o && x.path.length && x.f === f && x.path[0].fid === w.fid; })[0]; put(o, f); if (other) put(other, o.f); return outsPut(B.A, key, ch); }
  /** An LCP on another fiber of its leg (its number follows its fiber, D6); one that feeds another LCP: the two change places. Gives the new m.odn.lcp. */
  function setFeed(B, odn, key, f) { var H = clone((odn && odn.lcp) || {}), l = B.lcp[key], g = B.legs.filter(function (x) { return x.keys.indexOf(key) >= 0; })[0], o = g.lcps.filter(function (x) { return x !== l && x.f === f; })[0]; H[key] = { f: f }; if (o) H[o.key] = { f: l.f }; return H; }
  /** A closure's splices by hand: fiber u of the cable above onto fiber f of this cable; already so: taken off. Each fiber is in one splice only. */
  function setJoin(B, fid, u, f) { var j = B.joint[fid], N = clone(B.A || {}), on = j.pairs.some(function (q) { return q[0] === u && q[1] === f; }), P = j.pairs.filter(function (q) { return q[0] !== u && q[1] !== f; }).map(function (q) { return q.slice(); }); if (!on) P.push([u, f]); return joinsPut(N, j, P); }
  var joinsPut = function (N, j, P) { P.sort(function (a, b) { return a[1] - b[1]; }); N.joins = N.joins || {}; if (JSON.stringify(P) === JSON.stringify(j.rule)) delete N.joins[j.fid]; else N.joins[j.fid] = P; if (!Object.keys(N.joins).length) delete N.joins; return N; };
  /** Every fiber of the legs that pass, straight through (the spares too), or only what the rules splice. */
  function joinAll(B, fid, all) { var j = B.joint[fid], N = clone(B.A || {}); if (!all) return joinsPut(N, j, j.rule.map(function (q) { return q.slice(); })); var c = B.cab[fid], u = B.cab[j.up], P = [], got = {}; j.pairs.forEach(function (q) { P.push(q.slice()); got['u' + q[0]] = got['f' + q[1]] = 1; });
    c.legs.forEach(function (g) { for (var i = 1; i <= B.U.legFibers; i++) { var a = B.base(u, g) + i, b = B.base(c, g) + i; if (b <= c.cores && a <= u.cores && !got['u' + a] && !got['f' + b]) P.push([a, b]); } }); return joinsPut(N, j, P); }
  /** An LCP's outputs back to the rules. */
  function byRules(B, key) { var ch = {}; [1, 2, 3, 4].forEach(function (n) { ch[n] = null; }); return outsPut(B.A, key, ch); }
  /** The fibers given again by the rules: what an export kept and every change by hand taken off (rules and LCP fibers set by hand: the caller's). */
  function afresh(A) { var N = clone(A || {}); delete N.other; delete N.outs; delete N.joins; delete N.nos; delete N.kept; delete N.locked; return N; }
  /** What an export locks: { odn: m.odn's new lock (legs, sub-feeders, each LCP's fiber and number, each NAP's N), A: every output's NAP and fiber and every closure's splices as issued }. */
  function lock(B) { var K = O.lockOf(B, B.ver, ((B.m || {}).odn || {}).lock); var A = clone(B.A || {}); A.locked = true; A.kept = { outs: {} }; B.lcps.forEach(function (l) { var H = {}; [1, 2, 3, 4].forEach(function (n) { var o = l.outs[n]; if (!o.cap) H[n] = o.f ? [o.to, o.f] : [o.to]; }); A.kept.outs[l.key] = H; }); return { odn: K, A: A }; }
  /** The ODF's ports as the fiber termination plan lists them (Splice's ftp rows: the same table, sheets and CSV). */
  function ftpRows(B) {
    var R = [], L = B.U.legFibers, feeder = function (g) { var c = B.cab[g.fid]; while (c.up) c = B.cab[c.up]; return c; };
    B.legs.forEach(function (g) { var c = feeder(g); for (var i = 1; i <= L; i++) { var u = B.base(c, g) + i, port = g.f0 + i, l = B.lcps.filter(function (x) { return x.feed.ok && x.feed.port === port; })[0], over = u > c.cores;
      R.push({ at: B.odf.rec || B.olt.id, site: B.olt.name.toUpperCase(), fdu: B.odf.name.toUpperCase(), port: port, fiber: over ? '' : u, cable: c.name + (c.cid ? ' ' + c.cid : ''), ctype: c.ug ? (c.ug.cores || c.cores) + 'C FOC UG' : c.cores + 'C FOC' + (c.meth ? ' ' + c.meth : ''), cmeth: c.ug ? 'UG' : c.meth, far: l ? l.name + ' (1:4) · ' + l.at + ' · ' + g.name + ' F' + l.f : '', state: over ? 'UNTERMINATED' : l ? 'PLANNED' : 'SPARE', otdr: '', opm: '', date: '' }); } });
    /* (beta 7.76) a spare port that an LCP is fed from */
    B.lcps.filter(function (l) { return l.feed.ok && spareOf(B, l.feed.port); }).forEach(function (l) { var p0 = l.feed.path[0], c = B.cab[p0.fid]; R.push({ at: B.odf.rec || B.olt.id, site: B.olt.name.toUpperCase(), fdu: B.odf.name.toUpperCase(), port: l.feed.port, fiber: p0.f, cable: c.name + (c.cid ? ' ' + c.cid : ''), ctype: c.ug ? (c.ug.cores || c.cores) + 'C FOC UG' : c.cores + 'C FOC' + (c.meth ? ' ' + c.meth : ''), cmeth: c.ug ? 'UG' : c.meth, far: l.name + ' (1:4) · ' + l.at, state: 'PLANNED', otdr: '', opm: '', date: '' }); });
    return R.sort(function (a, b) { return a.port - b.port; });
  }
  /** The cable and the fiber a spare port of the ODF is on: { c, u }, or null (a leg's port, a free one). */
  function spareOf(B, port) { var R = null; Object.keys(B.spare).forEach(function (fid) { var s = B.spare[fid]; if (port >= s.p0 && port < s.p0 + s.n) R = { c: B.cab[fid], u: s.u0 + port - s.p0 }; }); return R; }
  /** (beta 7.76) The ODF ports an LCP can be fed from by a splice in the closure its leg starts in: [{ port, u, by (the LCP on it), now, spare }]; none for a leg straight from the ODF. */
  function portChoices(B, key) { var l = B.lcp[key], P = l.feed.path, c = P.length > 1 && l.feed.ok ? B.cab[P[0].fid] : null, R = []; if (!c) return R; for (var u = 1; u <= c.cores; u++) { var p = B.portOf(c, u); if (!p) continue; var o = B.lcps.filter(function (x) { return x.feed.ok && x.feed.port === p; })[0]; R.push({ port: p, u: u, now: o === l, by: o && o !== l ? o.name : '', spare: !!spareOf(B, p) }); } return R; }
  /** (beta 7.80, the owner: "LCP ID … must be based on the odf ports it leads to"; the ID follows when the port is changed by hand) The splices A became from B's: each LCP on another port than before has that port's number
      (A.nos { LCP: number }; back on the port of the rules: its own again). A port that gives no number (F1 and F7 to F12 of a twelve) leaves the number it had. */
  /* m: the project's settings as they are now, where they change with it */
  function follow(B, A, m) {
    if (!A || JSON.stringify(A.joins || {}) === JSON.stringify((B.A || {}).joins || {})) return A; var N = plan(B.P, m || B.m, A), nos = Object.assign({}, A.nos), ch = false;
    N.lcps.forEach(function (l) { var was = B.lcp[l.key]; if (!was || !l.feed.ok || l.feed.port === was.feed.port) return; var g = N.legs.filter(function (x) { return x.keys.indexOf(l.key) >= 0; })[0], no = O.noOfPort(N.U, l.feed.port); ch = true; if (g && l.feed.port === g.f0 + l.f) delete nos[l.key]; else if (no) nos[l.key] = no; else if (was.no) nos[l.key] = was.no; });
    if (!ch) return A; var R = clone(A); if (Object.keys(nos).length) R.nos = nos; else delete R.nos; return R;
  }
  /** An LCP fed from another ODF port: its fiber of the feeder changed in that closure. One another LCP is on: the two change places. Null: not possible. */
  function setPort(B, key, port) { var l = B.lcp[key], q = portChoices(B, key).filter(function (x) { return x.port === port; })[0]; if (!q || q.now) return null; var j = l.feed.path[1], old = l.feed.path[0].f, o = B.lcps.filter(function (x) { return x !== l && x.feed.ok && x.feed.port === port; })[0]; if (o && o.feed.path.length < 2) return null;
    var A = setJoin(B, j.fid, q.u, j.f); if (!o) return A; var N = plan(B.P, B.m, A), k = o.feed.path[1], P = N.joint[k.fid].pairs.filter(function (x) { return x[1] !== k.f && x[0] !== old; }).map(function (x) { return x.slice(); }); P.push([old, k.f]); return joinsPut(clone(A), N.joint[k.fid], P); }
  /** (beta 7.76.1, data links 27 and 28) An LCP that is not on the port the rules give its fiber: on one picked by hand, or taken apart in a closure spliced by hand. */
  function ownPort(B, key) { var l = B.lcp[key], g = B.legs.filter(function (x) { return x.keys.indexOf(key) >= 0; })[0], c; if (l.feed.ok) return l.feed.port !== g.f0 + l.f; for (c = B.cab[l.fid]; c; c = B.cab[c.up]) if (B.joint[c.fid] && B.joint[c.fid].hand) return true; return false; }
  /** (beta 7.76.1; the owner on a port picked by hand: "It keeps that port (as set)") The splices made by hand when the fibers of LCPs change (H: the new m.odn.lcp, as setFeed gives it), the LCPs that
      move along with them too: one on the rule's port follows the rule; one on a port picked by hand keeps it, the feeder's fiber on its new fiber; one taken apart stays apart; a port or a fiber that is
      taken: the two change places, and so do the splices of spare fibers, which stay. auto: the LCP put back on the rule's port as well. Gives the new A; nothing spliced by hand: A as it is. */
  function refeed(B, H, auto) {
    var N = clone(B.A || {}); if (!Object.keys(N.joins || {}).length) return B.A; var bare = clone(B.A), m = Object.assign({}, B.m, { odn: Object.assign({}, (B.m || {}).odn, { lcp: H }) }); delete bare.joins;
    var R0 = plan(B.P, B.m, bare), R1 = plan(B.P, m, bare), K = B.lcps.map(function (l) { return l.key; }), way = {}, old = {}, to = {}, stay = {};
    K.forEach(function (k) { var l = B.lcp[k], w = [], c; for (c = B.cab[l.fid]; c; c = B.cab[c.up]) w.unshift(c.fid); way[k] = w;
      var line = function (x) { var o = w.map(function () { return 0; }), d = w.length - x.feed.path.length; x.feed.path.forEach(function (s, i) { o[d + i] = s.f; }); return o; }; // (its fiber on each cable from the ODF on; 0: not spliced up to there)
      var a = old[k] = line(l), r0 = line(R0.lcp[k]), r1 = line(R1.lcp[k]); stay[k] = k !== auto && R1.lcp[k].f === l.f;
      var two = B.lcps.some(function (x) { return x !== l && x.fid === l.fid && x.f === l.f; }); // (two LCPs given one fiber by hand: one splice, the other one's)
      to[k] = stay[k] ? a.slice() : k === auto || two || a[0] === r0[0] || r1.indexOf(0) >= 0 ? r1 : a[0] ? [a[0]].concat(r1.slice(1)) : r1.map(function (f, i) { return a[i] ? f : 0; }); });
    /* the feeders' fibers: one that the rules give now is taken; who was on it gets the one left */
    var top = {}, on = function (fid, u) { return K.filter(function (k) { return way[k][0] === fid && top[k] === u; })[0]; }; K.forEach(function (k) { top[k] = old[k][0]; });
    K.forEach(function (k) { var u = to[k][0], c = way[k][0], o; if (stay[k] || top[k] === u) return; o = u ? on(c, u) : ''; var left = top[k]; top[k] = u; if (!o) return; top[o] = 0;
      if (!left) { var X = [R1.lcp[o].feed.path.length === way[o].length ? R1.lcp[o].feed.path[0].f : 0]; for (var i = 1; i <= B.cab[c].cores; i++) X.push(i); left = X.filter(function (x) { return x && B.portOf(B.cab[c], x) && !on(c, x); })[0] || 0; } top[o] = left; });
    K.forEach(function (k) { to[k][0] = top[k]; }); K.sort(function (a, b) { return stay[b] - stay[a]; });
    /* the cables between: each fiber for one LCP (its own cable's is the LCP's fiber; one that did not move keeps its own where it can) */
    var occ = {}, put = function (k, i) { var fid = way[k][i], O2 = occ[fid] = occ[fid] || {}, c = B.cab[fid], X = [to[k][i], old[k][i]]; for (var f = 1; f <= c.cores; f++) X.push(f); f = X.filter(function (x) { return x && !O2[x]; })[0] || 0; O2[f] = k; to[k][i] = f; };
    K.forEach(function (k) { var i = way[k].length - 1; if (i && to[k][i]) (occ[way[k][i]] = occ[way[k][i]] || {})[to[k][i]] = k; }); [true, false].forEach(function (s) { K.forEach(function (k) { if (stay[k] === s) for (var i = 1; i < way[k].length - 1; i++) if (to[k][i]) put(k, i); }); });
    B.joints.forEach(function (j) { var was = {}, now = {}, P = [], uf = [{}, {}]; K.forEach(function (k) { var i = way[k].indexOf(j.fid); if (i < 1) return; if (old[k][i - 1] && old[k][i]) was[k] = [old[k][i - 1], old[k][i]]; if (to[k][i - 1] && to[k][i] && !uf[0][to[k][i - 1]] && !uf[1][to[k][i]]) { now[k] = [to[k][i - 1], to[k][i]]; uf[0][now[k][0]] = uf[1][now[k][1]] = k; P.push(now[k]); } });
      var place = function (x, s) { while (x && uf[s][x]) x = was[uf[s][x]] ? was[uf[s][x]][s] : 0; return x; }; // (a spare splice where an LCP is now: onto the fiber that LCP left)
      j.pairs.forEach(function (q) { if (K.some(function (k) { return was[k] && was[k][0] === q[0] && was[k][1] === q[1]; })) return; var u = place(q[0], 0), f = place(q[1], 1); if (u && f) P.push([u, f]); });
      if (j.hand || JSON.stringify(P.slice().sort(function (a, b) { return a[1] - b[1]; })) !== JSON.stringify(R1.joint[j.fid].rule)) joinsPut(N, R1.joint[j.fid], P); });
    return N;
  }
  /** The BOQ's counts, as SplicePipe gives them for CORE and ACCESS. */
  /* (what stands only in a CEF plan has no record to name it by: its name with it) */
  function cefNm(q, id, f) { if (/^cef/.test(String(id || ''))) { var n = f(); if (n && n !== id) q.name = n; } return q; }
  function boq(B) { return { where: 'Closure / NAP', splices: B.splices.map(function (x) { return cefNm({ enc: x.id, n: x.n }, x.id, function () { return B.name(x.id); }); }), terminations: B.legs.length ? [cefNm({ at: B.odf.rec || B.olt.id, n: B.legs.length * B.U.legFibers + B.lcps.filter(function (l) { return l.feed.ok && spareOf(B, l.feed.port); }).length }, B.odf.rec, function () { return B.odf.name; })] : [], patchCords: 0 }; }
  /** (beta 7.74) The splicing pole by pole, as a team walks it: a group per cable (each leg's, then its branches; a feeder only where something is spliced on it), its places from
      the ODF's side on, each with every splice made there. The same splices as B.splices counts, each once.
      [{ fid, from (the place it starts at), stops: [{ key, id (the place), i, name, at, clo, lcps, naps, items, n (splices), pass: [{ fid, f }] (lit fibers that go on uncut), prev, m (metres from there), sig }] }]
      an item: { k: 'joint' | 'feed' | 'own' | 'out' | 'branch' | 'nap' | 'straight', n, a, b, l, out, z, j }, its two ends { t: 'f', fid, f, dir: 'from' | 'to', at (the place on that side) },
      { t: 'in', l } the 1:4's input, { t: 'out', l, n } its output, { t: 'nap', z, n } the NAP's splitter (n: which one, Version 1). */
  function works(B) {
    var cab = B.cab, G = [], gOf = {}, top = function (c) { while (c.up && cab[c.up].up) c = cab[c.up]; return c.fid; }, at = {}, group = function (c) { if (!gOf[c.fid]) { gOf[c.fid] = { fid: c.fid, from: c.up ? c.ids[0] : '', stops: [] }; G.push(gOf[c.fid]); B.cables.filter(function (k) { return k.up === c.fid && c.up; }).sort(function (a, b) { return c.ids.indexOf(a.ids[0]) - c.ids.indexOf(b.ids[0]); }).forEach(group); } };
    B.cables.filter(function (c) { return !c.up; }).forEach(group); B.legs.forEach(function (g) { group(cab[g.fid]); }); B.cables.forEach(group);
    /* the stop a place on a cable belongs to: where a branch starts, the cable it leaves has it (a leg's first closure: the leg's own) */
    var stop = function (fid, i) { var c = cab[fid], id = c.ids[i], u; while (i === 0 && c.up && cab[c.up].up && (u = cab[c.up].ids.indexOf(id)) >= 0) { c = cab[c.up]; i = u; } var k = top(c) + '|' + id; if (!at[k]) { at[k] = { key: k, id: id, i: i, fid: c.fid, name: B.name(id), at: B.nm(id), clo: false, lcps: [], naps: [], items: [], n: 0, pass: [] }; gOf[c.fid].stops.push(at[k]); } return at[k]; };
    var put = function (s, x) { x.n = x.n || 1; s.items.push(x); s.n += x.n; };
    B.cables.forEach(function (c) { (c.runJoins || []).forEach(function (i) { var riser = c.ug && c.ug.i === i; put(stop(c.fid, i), { k: 'straight', n: riser ? Math.min(c.cores, c.ug.cores || c.cores) : c.cores, a: { t: 'f', fid: c.fid, f: 0, dir: 'from', i: i }, b: { t: 'f', fid: c.fid, f: 0, dir: 'to', i: i } }); }); });
    B.lcps.forEach(function (l) { stop(l.fid, l.i).lcps.push(l.key); }); B.naps.forEach(function (z) { stop(z.fid, z.i).naps.push(z.key); });
    var F = function (fid, f, dir, i) { return { t: 'f', fid: fid, f: f, dir: dir, i: i }; };
    B.lcps.forEach(function (l) { if (l.i > 0 || !cab[l.fid].up) put(stop(l.fid, l.i), { k: 'feed', l: l.key, a: F(l.fid, l.f, 'from', l.i), b: { t: 'in', l: l.key } }); });
    B.lcps.forEach(function (l) { [1, 2, 3, 4].forEach(function (n) { var o = l.outs[n], s = stop(l.fid, l.i), a = { t: 'out', l: l.key, n: n }, z = o.cap ? null : B.nap[o.to], q = z ? z.from.map(function (x) { return x.lcp === l.key && x.out === n; }).indexOf(true) + 1 : 0, e = z && { t: 'nap', z: z.key, n: q }; if (!z) return;
      if (o.here) { put(s, { k: 'own', l: l.key, out: n, z: z.key, a: a, b: e }); return; } if (!o.path.length) return; var p0 = o.path[0]; put(s, { k: 'out', l: l.key, out: n, z: z.key, a: a, b: F(p0.fid, o.f, p0.back ? 'back' : 'to', p0.back ? p0.i1 : p0.i0) });
      o.path.slice(1).forEach(function (w, x) { var v = o.path[x], back = v.back; put(back ? stop(v.fid, 0) : stop(w.fid, 0), { k: 'branch', l: l.key, out: n, z: z.key, a: back ? F(v.fid, o.f, 'from2', 0) : F(v.fid, o.f, 'from', v.i1), b: F(w.fid, o.f, 'to', w.i0) }); });
      var w1 = o.path[o.path.length - 1]; put(stop(z.fid, z.i), { k: 'nap', l: l.key, out: n, z: z.key, a: F(w1.fid, o.f, 'from', w1.i1), b: e }); }); });
    B.joints.forEach(function (j) { var c = cab[j.fid], s = stop(j.fid, 0); s.clo = true; j.pairs.forEach(function (q) { var l = B.lcps.filter(function (x) { return x.fid === j.fid && x.i === 0 && x.f === q[1]; })[0]; put(s, { k: 'joint', j: j.fid, l: l ? l.key : '', a: F(j.up, q[0], 'from', j.i), b: l ? { t: 'in', l: l.key } : F(c.fid, q[1], 'to', 0) }); }); });
    /* the place on that side of a cable's fiber: the next one where something is done on it, else the cable's end */
    var busy = {}; Object.keys(at).forEach(function (k) { at[k].items.forEach(function (x) { [x.a, x.b].forEach(function (e) { if (e && e.t === 'f') busy[e.fid + '|' + at[k].id] = 1; }); }); }); /* ((beta 7.86) by cable) */ var side = function (e) { var c = cab[e.fid], d = e.dir === 'to' || e.dir === 'from2' ? 1 : -1, i = e.i + d; while (i > 0 && i < c.ids.length - 1 && !busy[c.fid + '|' + c.ids[i]]) i += d; e.at = c.ids[Math.max(0, Math.min(c.ids.length - 1, i))]; e.dir = e.dir === 'back' ? 'to' : e.dir === 'from2' ? 'from' : e.dir; delete e.i; };
    var ORD = { straight: 0, feed: 1, own: 2, out: 2, joint: 3, branch: 4, nap: 5 };
    G.forEach(function (g) { var c = cab[g.fid], was = null; g.stops.sort(function (a, b) { return a.i - b.i; }); g.stops.forEach(function (s) {
      s.items.forEach(function (x) { [x.a, x.b].forEach(function (e) { if (e.t === 'f') side(e); }); }); s.items.sort(function (a, b) { return ORD[a.k] - ORD[b.k] || (a.out || 0) - (b.out || 0) || (a.a.f || 0) - (b.a.f || 0); });
      if (s.i > 0 && s.i < c.ids.length - 1 && c.up) Object.keys(c.used).forEach(function (f) { if (c.used[f].some(function (x) { return x.i0 < s.i && s.i < x.i1; })) s.pass.push({ fid: c.fid, f: +f }); });
      var i0 = was ? was.i : 0; if (s.i > i0) { s.prev = c.ids[i0]; s.m = B.len(c, i0, s.i); } was = s;
      var w = s.items.map(function (x) { return [x.k, x.n].concat([x.a, x.b].map(function (e) { return e.t === 'f' ? e.fid + '/' + e.f + e.dir : e.t + (e.l || e.z) + (e.n || ''); })).join(' '); }).sort().join(';'), h = 5381; for (var q = 0; q < w.length; q++) h = (h * 33 + w.charCodeAt(q)) >>> 0; s.sig = h.toString(36); }); });
    return G.filter(function (g) { return g.stops.length; });
  }
  /** What the app asks for: { P, plan, model (Splice.build draws it), left, issues, fix, boq, ftp }. */
  function recompute(P, m, saved) { var B = plan(P, m, (saved && saved.A) || {}), A = B.A, F = ftpRows(B); return { P: P, A: A, plan: B, model: { kind: 'odn', plan: B, ftp: F, title: Object.assign({}, P.title || {}, (saved && saved.title) || {}), edits: (saved && saved.E) || {} /* (beta 7.84: changed by hand on the drawings) */ }, left: 0, issues: B.bad, fix: B.bad, boq: boq(B), ftp: F }; }

  return { plan: plan, follow: follow, forVer: forVer, recompute: recompute, napChoices: napChoices, outFibers: outFibers, feedFibers: feedFibers, setOut: setOut, setSplit: setSplit, setOutFiber: setOutFiber, setFeed: setFeed, setJoin: setJoin, spareOf: spareOf, portChoices: portChoices, setPort: setPort, ownPort: ownPort, refeed: refeed, joinAll: joinAll, byRules: byRules, afresh: afresh, lock: lock, ftpRows: ftpRows, works: works, boq: boq, colorName: colorName, recName: recName };
});
