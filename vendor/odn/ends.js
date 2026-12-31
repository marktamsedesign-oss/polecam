/* G-eSAA · ODN splicing · the cable ends, splitters and splices of one place (beta 7.75, the owner's photo 10: "a way that it mimics the splicings and terminations of the access
   and core when the element is double clicked"). Rules only, no page: elpanel.js shows them. They read the plan spl.js makes and change it through spl.js, so the panel, Fibers and
   the drawings are always the same work.
     at(B, ref)              the place of a part of the drawings: its ends (cables, 1:4s, NAPs, the ODF), its splices, its pairs of ends
     tie(B, p, a, fa, b, fb) a fiber of one end onto one of the other (already so: taken apart): { A } or { O } (as change() takes them), { ask } or { no: why not }
     ties(B, p, a, b, L)     several, one after the other, as one change
     typed(t)                "F1-12 → F1-12, cut F5" as [{ op, a, b }] */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./spl.js')); else root.GeOdnEnds = factory(root.GeOdnSpl); })(typeof self !== 'undefined' ? self : this, function (X) {
  'use strict';
  var clone = function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); };
  var ID = function (B, id) { return B.name(id); };

  /* ---- the place ---- */
  /** The stop (spl.js works) a part belongs to; a place nothing is spliced at: made from the cable that passes it. */
  function stopOf(B, ref) {
    var m = /^(nap|lcp|clo|pt):(.+)$/.exec(String(ref || '')), W = X.works(B), S = []; if (!m) return null; W.forEach(function (g) { S = S.concat(g.stops); }); var k = m[1], v = m[2], id = v, f = null;
    if (k === 'lcp') { if (!B.lcp[v]) return null; id = B.lcp[v].pole; f = function (s) { return s.lcps.indexOf(v) >= 0; }; } else if (k === 'nap') { if (!B.nap[v]) return null; id = B.nap[v].pole; f = function (s) { return s.naps.indexOf(v) >= 0; }; }
    else if (k === 'clo') { if (!B.joint[v]) return null; id = B.joint[v].node; f = function (s) { return s.items.some(function (x) { return x.j === v; }); }; } else f = function (s) { return s.id === v; };
    var s = S.filter(f)[0]; if (s) return s; var c = B.cables.filter(function (q) { return q.ids.indexOf(id) >= 0; })[0]; if (!c) return null;
    return { key: c.fid + '|' + id, id: id, i: c.ids.indexOf(id), fid: c.fid, name: ID(B, id), at: B.nm(id), clo: false, lcps: k === 'lcp' ? [v] : [], naps: k === 'nap' ? [v] : [], items: [], n: 0, pass: [] };
  }
  /** What the light on a fiber of a cable is, on the side of place i (side 'u': towards the ODF): { t, l, out } or null. */
  function lightOn(B, fid, f, i, side, pre) { var a = pre ? -1 : side === 'u' ? i - 1 : i, b = a + 1, L = a < 0 && !pre ? [] : B.lit(fid, f, a, b, ''); /* (pre: a cable from its closure to the first box, on the closure's own pole) */ return L.length ? { t: L[0].t, l: L[0].l, out: L[0].out, two: L.length > 1 } : null; }

  /** (beta 7.86, the owner, 30 Dec 2026, photo 8: "i double clicked CL-0001 but the app select the NAP connected to it instead, my intention is to see the splicing inside CL-0001 ... shows a NAP box ports model instead of the same model as CL-0002") A closure with
      an LCP or a NAP on its pole: what is in the closure alone, the cable that comes and goes on, the cables that start there, and the splices between them. The boxes on the pole are places of their own (one tap away: p.stop). */
  function closureOnly(B, ref, s) {
    var v = ref.slice(4), J = B.joint[v]; if (!J || (!s.lcps.length && !s.naps.length)) return s; var K = B.joints.filter(function (j) { return j.node === s.id && j.up === J.up; }).map(function (j) { return j.fid; }), up = B.cab[J.up], i = up.ids.indexOf(s.id), items = [];
    s.items.forEach(function (x) { if (x.k === 'joint' && K.indexOf(x.j) >= 0) { var b = x.b; if (b.t !== 'f') { var l = B.lcp[x.l]; b = { t: 'f', fid: x.j, f: l.f, dir: 'to', at: B.cab[x.j].ids[Math.min(1, B.cab[x.j].ids.length - 1)] }; } items.push(Object.assign({}, x, { b: b })); } else if (x.k === 'straight' && x.a.fid === J.up) items.push(x); });
    return Object.assign({}, s, { fid: J.up, i: i, items: items, only: K.concat(J.up), boxes: s, lcps: [], naps: [] });
  }
  function at(B, ref) {
    if (/^pt:/.test(ref) && (ref.slice(3) === B.odf.rec || ref.slice(3) === B.olt.id)) return odfAt(B, ref); var s = stopOf(B, ref); if (!s) return null; if (/^clo:/.test(ref)) s = closureOnly(B, ref, s); var box0 = s.boxes || null;
    var E = {}, order = [], fids = {}, more = true, cab = B.cab, busy = {}; X.works(B).forEach(function (g) { g.stops.forEach(function (x) { if (!x.n) return; x.items.forEach(function (y) { [y.a, y.b].forEach(function (e) { if (e && e.t === 'f') busy[e.fid + '|' + x.id] = 1; }); }); }); }); /* ((beta 7.86) by cable: one that only passes a pole with another cable's closure does not go to it) */
    /* the cables at this place: the one it is on, those its splices are on, those that start here from them */
    if (s.only) { more = false; s.only.forEach(function (f) { fids[f] = 1; }); } else fids[s.fid] = 1; s.items.forEach(function (x) { [x.a, x.b].forEach(function (e) { if (e && e.t === 'f') fids[e.fid] = 1; }); }); if (s.i === 0 && cab[s.fid].up && !s.only) fids[cab[s.fid].up] = 1;
    while (more) { more = false; B.joints.forEach(function (j) { if (j.node === s.id && (fids[j.up] || fids[j.fid]) && !(fids[j.up] && fids[j.fid])) { fids[j.up] = fids[j.fid] = 1; more = true; } }); }
    var far = function (c, i, d) { var q = i + d; while (q > 0 && q < c.ids.length - 1 && !busy[c.fid + '|' + c.ids[q]]) q += d; return ID(B, c.ids[Math.max(0, Math.min(c.ids.length - 1, q))]); };
    /* (the first box of a cable that starts in this closure is on the closure's own pole: that is where it goes) */
    var onPole = function (c, i, side) { if (!box0 || i || side !== 'd') return ''; var z = B.naps.filter(function (q) { return q.fid === c.fid && q.i === 0; })[0], l = B.lcps.filter(function (q) { return q.fid === c.fid && q.i === 0; })[0]; return z ? z.id : l ? l.name : ''; };
    var put = function (e) { E[e.k] = e; order.push(e.k); };
    /* (a cable's two sides here: towards the ODF, and on from here) */
    B.cables.filter(function (c) { return fids[c.fid]; }).sort(function (a, b) { return (cab[b.fid].ids.indexOf(s.id) > 0) - (cab[a.fid].ids.indexOf(s.id) > 0); }).forEach(function (c) {
      var i = c.ids.indexOf(s.id); if (i < 0) return; var one = function (side) { put({ k: 'c:' + c.fid + ':' + side, t: 'cab', fid: c.fid, side: side, i: i, n: c.ug && c.ug.i === i && side === 'u' ? c.ug.cores || c.cores : c.cores, fpt: c.fpt || 12, name: c.ug && c.ug.i === i && side === 'u' ? c.name + ' · UG' : c.name, cid: c.cid, far: onPole(c, i, side) || far(c, i, side === 'u' ? -1 : 1), pre: !!onPole(c, i, side), ex: !!c.ex, main: i > 0 && i < c.ids.length - 1 }); };
      if (i > 0) one('u'); if (i < c.ids.length - 1) one('d'); });
    s.lcps.forEach(function (k) { var l = B.lcp[k]; put({ k: 's:' + k, t: 'split', l: k, n: 4, name: l.name, far: '1:4 splitter', ex: l.ex }); });
    s.naps.forEach(function (k) { var z = B.nap[k]; put({ k: 'n:' + k, t: 'nap', z: k, n: B.cap(z), size: z.size, name: z.id, far: z.size + ' ports', ex: z.ex }); });
    var sideOf = function (e) { var c = cab[e.fid], i = c.ids.indexOf(s.id), q = c.ids.indexOf(e.at); return 'c:' + e.fid + ':' + (q < i || (q === i && i > 0) ? 'u' : 'd'); }, endOf = function (e) { return e.t === 'f' ? { k: sideOf(e), f: e.f } : e.t === 'in' ? { k: 's:' + e.l, f: 0 } : e.t === 'out' ? { k: 's:' + e.l, f: e.n } : { k: 'n:' + e.z, f: e.n || 1 }; };
    var J = [], on = {}; s.items.forEach(function (x) { var c, i, f;
      if (x.k === 'straight') { c = cab[x.a.fid]; i = c.ids.indexOf(s.id); for (f = 1; f <= x.n; f++) J.push({ k: 'straight', a: { k: 'c:' + c.fid + ':u', f: f }, b: { k: 'c:' + c.fid + ':d', f: f }, l: '', out: 0 }); }
      else J.push({ k: x.k, a: endOf(x.a), b: endOf(x.b), l: x.l || '', out: x.out || 0, z: x.z || '', j: x.j || '' }); });
    J = J.filter(function (q) { return E[q.a.k] && E[q.b.k]; }); J.forEach(function (q) { (on[q.a.k + '|' + q.a.f] = on[q.a.k + '|' + q.a.f] || []).push(q); (on[q.b.k + '|' + q.b.f] = on[q.b.k + '|' + q.b.f] || []).push(q); });
    var sz = parseInt(String(((B.by[s.id] || {}).boq || {}).clo || ''), 10) || 0;
    return pairsOf({ ref: ref, id: s.id, i: s.i, stop: box0 || s, only: !!box0, name: s.name, at: s.at, ends: E, order: order, joins: J, on: on, n: s.items.reduce(function (n, x) { return n + (x.n || 1); }, 0), size: (B.by[s.id] || {}).closure ? sz : 0, clo: !!(B.by[s.id] || {}).closure, joints: B.joints.filter(function (j) { return j.node === s.id && fids[j.fid]; }).map(function (j) { return j.fid; }), odf: false });
  }
  /** The ODF as a place: its ports, each feeder's fibers on them (each leg's in order, B.portOf). */
  function odfAt(B, ref) {
    var E = {}, order = [], J = [], on = {}, put = function (e) { E[e.k] = e; order.push(e.k); }, n = Math.max(B.odf.ports || 0, B.odf.need || 0, B.U.legFibers);
    put({ k: 'o:', t: 'odf', n: n, name: B.odf.name, far: B.olt.name, ex: B.odf.ex, ports: B.odf.ports });
    B.cables.filter(function (c) { return !c.up && c.legs.length; }).forEach(function (c) { var k = 'c:' + c.fid + ':d'; put({ k: k, t: 'cab', fid: c.fid, side: 'd', i: 0, n: c.ug && c.ug.cores ? c.ug.cores : c.cores, fpt: c.fpt || 12, name: c.name, cid: c.cid, far: ID(B, c.ids[c.ids.length - 1]), ex: !!c.ex, main: false }); for (var u = 1; u <= c.cores; u++) { var p = B.portOf(c, u); if (p) J.push({ k: 'port', a: { k: 'o:', f: p }, b: { k: k, f: u }, l: (B.lcps.filter(function (l) { return l.feed.ok && l.feed.port === p; })[0] || {}).key || '', out: 0 }); } });
    J.forEach(function (q) { on[q.a.k + '|' + q.a.f] = [q]; on[q.b.k + '|' + q.b.f] = [q]; });
    return pairsOf({ ref: ref, id: B.odf.rec || B.olt.id, i: 0, stop: null, name: B.odf.name, at: B.olt.name, ends: E, order: order, joins: J, on: on, n: J.length, size: B.odf.ports || 0, clo: false, joints: [], odf: true });
  }
  /** The pairs of ends that are spliced to each other here, with how many: [{ a, b, n }] (a: the ODF's side). */
  /* (beta 7.86, the owner: "im ok if you put the A,B, C letter as long as it is align on all of its displays. same with ODN") p.tag: one letter per end, the same in the ports, the two lists and the headings: A the ODF's side, B the same cable onward, then the others in order */
  function pairsOf(p) { var P = {}, L = [], u = p.order.filter(function (k) { return p.ends[k].t === 'cab' && p.ends[k].side === 'u'; })[0], d = u && p.order.filter(function (k) { return p.ends[k].t === 'cab' && p.ends[k].fid === p.ends[u].fid && k !== u; })[0], T = [u, d].concat(p.order).filter(function (k, i, S) { return k && S.indexOf(k) === i; }); p.tag = {}; T.forEach(function (k, i) { p.tag[k] = i < 26 ? String.fromCharCode(65 + i) : String(i + 1); }); p.joins.forEach(function (q) { var k = q.a.k + '~' + q.b.k; if (!P[k]) L.push(P[k] = { a: q.a.k, b: q.b.k, n: 0, k: q.k }); P[k].n++; }); p.pairs = L; return p; }
  /** The two ends to show first for a part: an LCP its 1:4 and where most of its outputs go; a NAP the end its light comes from; a closure the cable above and its own. */
  function first(B, p) {
    var m = /^(nap|lcp|clo|pt):(.+)$/.exec(p.ref) || [], k = m[1], v = m[2], best = function (f) { return p.pairs.filter(f).sort(function (a, b) { return b.n - a.n; })[0]; }, q = null, O = p.order;
    if (k === 'lcp') { q = best(function (x) { return x.a === 's:' + v; }); if (q) return [q.a, q.b]; return ['s:' + v, O.filter(function (x) { return x.indexOf('c:') === 0 && /:d$/.test(x); })[0] || O.filter(function (x) { return x !== 's:' + v; })[0]]; }
    if (k === 'nap') { q = best(function (x) { return x.b === 'n:' + v; }); if (q) return [q.a, q.b]; return [O.filter(function (x) { return x.indexOf('c:') === 0; })[0], 'n:' + v]; }
    if (k === 'clo') { var j = B.joint[v], u = 'c:' + j.up + ':u'; q = p.pairs.filter(function (x) { return p.joins.some(function (y) { return y.j === v && y.a.k === x.a && y.b.k === x.b; }); })[0]; return q ? [q.a, q.b] : [p.ends[u] ? u : 'c:' + j.up + ':d', 'c:' + v + ':d']; }
    q = best(function () { return true; }); return q ? [q.a, q.b] : [O[0], O[1] || O[0]];
  }

  /* ---- what a fiber of an end is: its color, its state in a word, its light ---- */
  /** { j: its splice here (or null), st: 'joined' | 'through' | 'free' | 'none', to: { k, f } the other end, light, two } */
  function fiber(B, p, k, f) {
    var e = p.ends[k], q = (p.on[k + '|' + f] || [])[0] || null, r = { j: q, st: 'free', to: q ? (q.a.k === k && q.a.f === f ? q.b : q.a) : null, light: null }; if (q) r.st = 'joined';
    if (e.t === 'cab') { r.light = lightOn(B, e.fid, f, e.i, e.side, e.pre); var ot = p.ends['c:' + e.fid + ':' + (e.side === 'u' ? 'd' : 'u')], q2 = ot && (p.on[ot.k + '|' + f] || [])[0]; if (!q && ot && !q2 && f <= ot.n) r.st = 'through'; }
    if (e.t === 'split' && !q) r.st = f && B.lcp[e.l].outs[f].cap ? 'cap' : 'none'; if (e.t === 'nap' && !q) r.st = 'none'; return r;
  }

  /* ---- a change ---- */
  var isCab = function (e) { return e.t === 'cab'; };
  function tie(B, p, ka, fa, kb, fb) {
    var a = p.ends[ka], b = p.ends[kb], swap = function () { var e = a, f = fa; a = b; fa = fb; b = e; fb = f; }; if (!a || !b) return { no: 'That end is not here.' }; if (ka === kb) return { no: 'These two are on the same end.' };
    var is = (p.on[a.k + '|' + fa] || []).some(function (q) { return (q.a.k === b.k && q.a.f === fb) || (q.b.k === b.k && q.b.f === fb); });
    /* (beta 8.0, the owner: "re-terminated on a different fiber in the same way as the access") a port of the ODF and a fiber of a feeder; tapped again: nothing on it. What was on either changes place with it */
    if (a.t === 'odf' || b.t === 'odf') { if (b.t === 'odf') swap(); if (!isCab(b)) return { no: 'A port of the ODF takes a fiber of a feeder.' }; if (fb > B.topF(B.cab[b.fid])) return { no: 'The CEF plan’s UG cable has no F' + fb + '.' }; return is ? { A: X.setTerm(B, [[fa, null]]), say: 'Port ' + fa + ': F' + fb + ' taken off' } : { A: X.setTerm(B, [[fa, b.fid, fb]]), say: 'Port ' + fa + ' on F' + fb + ' of ' + b.name }; }
    if (isCab(b) && !isCab(a)) swap(); /* (a cable first, then a splitter; below: a the cable) */
    if (isCab(a) && isCab(b)) {
      if (a.fid === b.fid) return { no: a.name + ' passes here: each of its fibers goes on by itself.' };
      var up = function (x, y) { return B.joint[y.fid] && B.joint[y.fid].up === x.fid && B.joint[y.fid].node === p.id && y.side === 'd'; }; if (!up(a, b)) { if (up(b, a)) swap(); else return { no: a.name + ' and ' + b.name + ' are not spliced to each other here.' }; }
      if (a.side === 'd' && p.ends['c:' + a.fid + ':u']) { return { no: 'An output keeps its fiber’s number from cable to cable: open the LCP and put the output on another fiber.' }; }
      return { A: X.setJoin(B, b.fid, fa, fb), say: is ? 'F' + fa + ' taken apart from F' + fb : 'F' + fa + ' onto F' + fb };
    }
    if (isCab(a) && b.t === 'split') {
      var l = B.lcp[b.l], c = B.cab[l.fid], o;
      if (!fb) { if (is) return { no: 'The 1:4 needs its light: tap another fiber for it instead.' };
        if (l.i === 0 && c.up && a.fid === c.up && a.side === 'u') return { A: X.setJoin(B, l.fid, fa, l.f), say: 'Fed on F' + fa };
        if (a.fid !== l.fid || a.side !== 'u') return { no: 'The light comes from the ODF’s side: ' + l.name + ' is fed from ' + ((p.ends['c:' + (l.i ? l.fid : c.up || l.fid) + ':u'] || {}).name || c.name) + '.' }; if (fa > B.U.legFibers) return { no: 'A leg has F1 to F' + B.U.legFibers + '.' };
        var H = X.setFeed(B, (B.m || {}).odn || {}, b.l, fa); return { O: { lcp: H }, A: X.refeed(B, H), say: 'Fed on F' + fa }; }
      o = l.outs[fb]; if (o.cap || o.here) return { ask: { l: b.l, out: fb }, no: 'Output ' + fb + (o.cap ? ' is capped: pick its NAP first.' : ' goes to the NAP on this pole: pick another NAP for it first.') }; if (is) return { A: X.setOut(B, b.l, fb, ''), say: 'Output ' + fb + ' capped' };
      if (!o.path.length) return { ask: { l: b.l, out: fb }, no: 'No cable from here reaches ' + B.nap[o.to].id + '.' };
      if (o.path[0].fid !== a.fid || (a.side === 'u') !== !!o.path[0].back) { var w = o.path[0], g = p.ends['c:' + w.fid + ':' + (w.back ? 'u' : 'd')]; return { no: B.nap[o.to].id + ' is on ' + B.cab[w.fid].name + (g ? ' to ' + g.far : '') + ', not this way.' }; }
      if (fa > B.U.legFibers) return { no: 'A leg has F1 to F' + B.U.legFibers + '.' }; return { A: X.setOutFiber(B, b.l, fb, fa), say: l.name + ', output ' + fb + ' on F' + fa };
    }
    if (isCab(a) && b.t === 'nap') {
      var z = B.nap[b.z], q = z.from[fb - 1] || null; if (is && q) return { A: X.setOut(B, q.lcp, q.out, ''), say: z.id + ' taken off F' + fa }; var li = lightOn(B, a.fid, fa, a.i, a.side);
      if (li && li.out) return { A: X.setOut(B, li.l, li.out, b.z), say: z.id + ' on F' + fa + ', ' + B.lcp[li.l].name + '’s output ' + li.out }; if (li) return { no: 'F' + fa + ' is ' + li.t + ': a NAP takes an output of a 1:4.' };
      if (!q) return { no: 'F' + fa + ' has no light here. Tap a fiber that carries an output of a 1:4.' }; if (B.lcp[q.lcp].outs[q.out].here) return { no: z.id + ' is fed from the 1:4 on this pole.' }; if (fa > B.U.legFibers) return { no: 'A leg has F1 to F' + B.U.legFibers + '.' };
      return { A: X.setOutFiber(B, q.lcp, q.out, fa), say: B.lcp[q.lcp].name + ', output ' + q.out + ' on F' + fa };
    }
    if (a.t === 'nap' && b.t === 'split') swap(); if (a.t === 'split' && b.t === 'nap') { if (!fa) return { no: 'The 1:4’s input takes the feed, not a NAP.' }; var on = B.lcp[a.l].outs[fa]; return on.to === b.z ? { A: X.setOut(B, a.l, fa, ''), say: 'Output ' + fa + ' capped' } : { A: X.setOut(B, a.l, fa, b.z), say: 'Output ' + fa + ' to ' + B.nap[b.z].id }; }
    return { no: 'These two are not spliced to each other.' };
  }
  /** Several, [[fa, fb]…], as one change; two cables of a closure: each pair joined (never taken apart); cut: taken apart. { A?, O?, n (done), no: [why] } */
  function ties(B, ref, ka, kb, L, cut, meta) {
    var A0 = js(B.A), O0 = null, n = 0, no = [], b = B, p0 = at(B, ref);
    /* (many ports of the ODF: one change) */
    if (p0 && p0.odf && p0.ends[ka] && p0.ends[kb] && (p0.ends[ka].t === 'odf') !== (p0.ends[kb].t === 'odf')) { var pa = p0.ends[ka].t === 'odf', cb = p0.ends[pa ? kb : ka], T = []; L.forEach(function (q) { var p = pa ? q[0] : q[1], u = pa ? q[1] : q[0]; if (cut) { var k1 = pa ? ka : kb; if (!pa) { var j = (p0.on[ka + '|' + q[0]] || [])[0]; p = j ? (j.a.k === ka ? j.b.f : j.a.f) : 0; } if (p && p0.on[k1 + '|' + p]) { T.push([p, null]); n++; } return; } if (!(p >= 1 && p <= p0.ends[pa ? ka : kb].n)) { no.push('Port ' + p + ' is not there.'); return; } if (!(u >= 1 && u <= B.topF(B.cab[cb.fid]))) { no.push('F' + u + ' of ' + cb.name + ' is not there.'); return; } T.push([p, cb.fid, u]); n++; }); var NA = T.length ? X.setTerm(B, T) : B.A, o1 = { n: n, no: no.filter(function (x, i) { return no.indexOf(x) === i; }) }; if (js(NA) !== A0) o1.A = NA; return o1; }
    L.forEach(function (q) {
      var p = at(b, ref); if (!p) return; var fa = q[0], fb = q[1], ea = p.ends[ka], eb = p.ends[kb], J = (p.on[ka + '|' + fa] || []).filter(function (x) { return (x.a.k === ka ? x.b.k : x.a.k) === kb; })[0], tw = J ? (J.a.k === ka ? J.b.f : J.a.f) : null; if (cut) { if (tw == null) return; fb = tw; } else if (tw != null && tw === fb) { n++; return; }
      if (!ea || !eb || fa > ea.n || fb > eb.n || fa < (ea.t === 'split' ? 0 : 1) || fb < (eb.t === 'split' ? 0 : 1)) { no.push('F' + fa + ' or F' + fb + ' is not there.'); return; }
      var r = tie(b, p, ka, fa, kb, fb); if (!r.A && !r.O) { if (no.indexOf(r.no) < 0) no.push(r.no); return; } n++; var m = b.m, A = r.A || b.A; if (r.O) { O0 = r.O; m = Object.assign({}, m, { odn: Object.assign({}, (m || {}).odn, r.O) }); } b = X.plan(meta || B.P, m, A); });
    var out = { n: n, no: no }; if (js(b.A) !== A0) out.A = b.A; if (O0) out.O = O0; return out;
  }
  var js = JSON.stringify;
  /** What was typed: "F1-12 → F1-12, F14 → F2, cut F5-6": [{ op: 'pair' | 'cut', L: [[a, b]…] }], or { no: which part was not read }. */
  function typed(t, odf) {
    var R = [], bad = '', T = String(t || '').replace(/[–—]/g, '-').replace(/→|⇄|=>|->|=/g, '>').replace(/\s+to\s+/gi, '>'), rng = function (s) { var m = /^(?:f|p(?:orts?)?\s*|out(?:put)?\s*)?\s*(\d+)(?:\s*-\s*(?:f|p)?\s*(\d+))?(?:\s+of\s+\S.*)?$/i.exec(s.trim()); if (!m) return null; var a = +m[1], b = m[2] ? +m[2] : a, L = []; if (b < a || b - a > 287) return null; for (; a <= b; a++) L.push(a); return L; };
    var side = function (s) { return /^\s*p/i.test(s) ? 'p' : /^\s*f/i.test(s) ? 'f' : ''; }; /* ((beta 8.0) x: which side was typed first, on an ODF: P25-48 → F1-24, or F1-24 → P25-48) */
    T.split(/[,;\n]+/).map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (s) { if (bad) return; var c = /^(?:cut|unsplice|take\s+apart|off)\s+(.+)$/i.exec(s), a, b; if (c) { a = rng(c[1]); if (!a) { bad = s; return; } R.push({ op: 'cut', L: a.map(function (f) { return [f, 0]; }) }); if (odf) R[R.length - 1].x = side(c[1]); return; }
      var q = s.split('>'); a = q.length === 2 ? rng(q[0]) : null; b = q.length === 2 ? rng(q[1]) : null; if (!a || !b || (b.length !== a.length && b.length !== 1)) { bad = s; return; } if (b.length === 1) b = a.map(function (_, i) { return b[0] + i; }); R.push({ op: 'pair', L: a.map(function (f, i) { return [f, b[i]]; }) }); if (odf) R[R.length - 1].x = side(q[0]) + side(q[1]); });
    return bad ? { no: bad } : R.length ? { L: R } : { no: '' };
  }
  /** What is on a cable, fiber by fiber: [{ f, L: [{ t, l, out, i0, i1, from, to }] }], its places in order: [{ id, i, name, ref }]. */
  function along(B, fid) {
    var c = B.cab[fid]; if (!c) return null; var S = {}; X.works(B).forEach(function (g) { g.stops.forEach(function (s) { S[s.id] = S[s.id] || s; }); });
    var F = []; for (var f = 1; f <= c.cores; f++) F.push({ f: f, L: (c.used[f] || []).map(function (u) { return { t: u.t, l: u.l, out: u.out, i0: u.i0, i1: u.i1, from: ID(B, c.ids[u.i0]), to: ID(B, c.ids[u.i1]), two: !!u.two }; }).sort(function (a, b) { return a.i0 - b.i0; }) });
    var P = c.ids.map(function (id, i) { var L = B.lcps.filter(function (l) { return l.pole === id; })[0], Z = B.naps.filter(function (z) { return z.pole === id; })[0], j = B.joints.filter(function (q) { return q.node === id && (q.fid === fid || q.up === fid); })[0], s = S[id], odf = !c.up && i === 0; return !(L || Z || j || s || odf) ? null : { id: id, i: i, name: odf ? B.odf.name : ID(B, id), sub: odf ? 'ODF' : [L ? L.name : '', B.naps.filter(function (z) { return z.pole === id; }).map(function (z) { return z.id; }).join(', '), !L && !Z ? (((B.by[id] || {}).boq || {}).cloDn ? 'Dummy NAP' : 'Closure') : ''].filter(Boolean).join(' · '), ref: odf ? 'pt:' + (B.odf.rec || B.olt.id) : L ? 'lcp:' + L.key : j ? 'clo:' + j.fid : Z ? 'nap:' + Z.key : 'pt:' + id }; }).filter(Boolean);
    return { c: c, F: F, P: P };
  }
  return { at: at, first: first, fiber: fiber, tie: tie, ties: ties, typed: typed, along: along, stopOf: stopOf, lightOn: lightOn, clone: clone };
});
