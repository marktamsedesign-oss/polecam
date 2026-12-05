/* Ask & Draw: an ODF's or a dummy NAP's terminations (stage 29, item 74), as the closure's LEFT ⇄ RIGHT shows its splices.
   The owner: "on the odf or the NAP, can you create a termination connection as shown on the photo1 but with minor changes, on the odf or
   dummy nap we are terminating(splicing) fiber to pigtails in which these pigtails end are the ports of that odf or dummy nap. This is vital as
   some odf is connected to 2 different cables terminating on different pigtails. Or some pigtails was not terminated ... Add also a button that
   allow to auto straight splice the odf to its single fiber, or auto splice the odf each half to 2 fiber and allow 3rd option to be freely set
   by the user ... Add also a indication on the ports that aside from live ports, there will be a reserve ports or a broken ports or
   unterminated ports".
   The cables arriving on the left, a buffer at a time; the pigtails P1..Pn on the right (n: the ODF's size, a dummy NAP's pigtails), or another
   cable arriving (a fiber to fiber join in the ODF). A tap on a fiber then a pigtail (or a drag) terminates it there. Kept in
   A.term[id] = { mode: 'straight' | 'halves' | 'free', map: [{ k: cable end, f, p }], ff: [{ a: { k, f }, b: { k, f } }], pst: { port:
   'reserve' | 'broken' } }; none: as the app sets them (today's live ports terminated on their own fibers). The engine prints them ([E40]). */
(function () {
  'use strict';
  var C = window.UIcore, ST = C.ST, esc = C.esc, SP = C.SP, nm = C.ptName, JC = window.UIjoinCore;
  var ctx = function () { return ST.ctx; };
  var G = { W: 360, col: 150, row: 18, top: 10 }, PG = 12, EXB = '#1f5fd6', NWR = '#d71920';
  var fr = function (a, p) { return SP.fmtRanges(a, p || ''); };
  var site = function (id) { var s = ctx() && ctx().plan && ctx().plan.sites; return s && s.get ? s.get(id) || null : null; };
  var endsAt = function (id) { return (JC.netOf(ctx().B).at.get(id) || []).slice(); };
  var pcOf = function (k) { return JC.netOf(ctx().B).byK.get(k) || null; };
  var cabW = function (k) { var p = pcOf(k), c = C.cabOf(k) || {}; return p ? (c.name || p.size + 'C ' + (p.status === 'existing' ? 'existing' : 'new')) : k; };
  function nPig(id) { if (C.ptType(id) === 'dnap') return window.UIenc.pigN(id) || 0; var s = site(id); return s ? s.cap || 0 : 0; }
  function T0(id) { var t = (ST.A.term || {})[id]; return t && typeof t === 'object' ? t : {}; }
  /* the terminations now: as set, else as the app sets them (the engine's windows) */
  function curMap(id) {
    var t = T0(id); if (Array.isArray(t.map)) return t.map.map(function (e) { return { k: e.k, f: +e.f, p: +e.p }; });
    var s = site(id), o = []; if (s) (s.term || []).forEach(function (w) { w.fibers.forEach(function (f, i) { o.push({ k: w.c.key, f: f, p: w.ports[i] }); }); });
    return o;
  }
  function liveSet(id) { var v = (ST.A.live || {})[id]; return typeof v === 'string' && /^[\d,\s-]+$/.test(v) && v.trim() ? SP.parseRanges(v) : []; }
  function workSet(id) { var s = site(id), o = []; if (s) (s.ends || []).forEach(function (e) { (e.ports || []).forEach(function (q) { if (q != null) o.push(q); }); }); return o; }
  /* a port's state: live, this work's, reserve, broken, unterminated, vacant */
  function stateOf(id, p, M) {
    var ps = T0(id).pst || {}; if (ps[p] === 'broken') return 'broken'; if (ps[p] === 'reserve') return 'reserve';
    if (workSet(id).indexOf(p) >= 0) return 'work'; if (liveSet(id).indexOf(p) >= 0) return 'live';
    return (M || curMap(id)).some(function (e) { return e.p === p; }) ? 'vacant' : 'unterm';
  }
  var WORD = { live: 'live', work: 'this work\'s', reserve: 'reserve', broken: 'broken', unterm: 'unterminated', vacant: 'vacant' };
  /* (for the trace, item 73) the port a fiber is terminated on at a site (null: none; undefined: not known), and the fiber on a port */
  function portOf(id, k, f) { var s = site(id); if (!s) return undefined; var M = curMap(id), e = M.filter(function (q) { return q.k === k && q.f === +f; })[0]; return e ? e.p : null; }
  function fiberOf(id, p) { var s = site(id); if (!s) return null; var e = curMap(id).filter(function (q) { return q.p === +p; })[0]; return e ? { k: e.k, f: e.f } : false; }
  function ffOf(id, k, f) { var j = (T0(id).ff || []).filter(function (q) { return (q.a.k === k && +q.a.f === +f) || (q.b.k === k && +q.b.f === +f); })[0]; return j ? (j.a.k === k && +j.a.f === +f ? j.b : j.a) : null; }

  function xOf(id) {
    var X = ST.termX = ST.termX || {}, E = endsAt(id); if (!X[id]) X[id] = { k: '', lp: 1, rp: 1, rk: '', pick: null, sel: null };
    var x = X[id]; if (!E.some(function (p) { return p.key === x.k; })) x.k = E.length ? (E.filter(function (p) { return p.status === 'existing'; })[0] || E[0]).key : '';
    if (x.rk && (x.rk === x.k || !E.some(function (p) { return p.key === x.rk; }))) x.rk = '';
    return x;
  }
  function svg(id, x) {
    var n = nPig(id), M = curMap(id), L = pcOf(x.k); if (!L) return '';
    var fpt = L.fpt || 12, f0 = (x.lp - 1) * fpt + 1, f1 = Math.min(L.size, x.lp * fpt), R = x.rk ? pcOf(x.rk) : null, rf = R ? R.fpt || 12 : PG;
    var r0 = (x.rp - 1) * rf + 1, r1 = R ? Math.min(R.size, x.rp * rf) : Math.min(n, x.rp * PG), rows = Math.max(f1 - f0 + 1, r1 - r0 + 1, 1);
    var H = G.top * 2 + rows * G.row, ly = function (f) { return G.top + (f - f0 + 0.5) * G.row; }, ry = function (q) { return G.top + (q - r0 + 0.5) * G.row; };
    var lx = G.col - 10, rx = G.W - G.col + 10, mx = (lx + rx) / 2, col = L.status === 'existing' ? EXB : NWR, o = ['<svg id="tmSvg" viewBox="0 0 ' + G.W + ' ' + H + '" width="100%" role="img" aria-label="Terminations at ' + esc(nm(id)) + '">'];
    var cv = function (y1, y2) { return 'M' + lx + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + rx + ' ' + y2; };
    /* the lines first: a termination (or a join) a curve; to a pigtail out of view a stub and its number */
    for (var f = f0; f <= f1; f++) {
      if (!R) { var e = M.filter(function (q) { return q.k === x.k && q.f === f; })[0]; if (!e) continue; var on = x.sel === e.p ? ' on' : '';
        if (e.p >= r0 && e.p <= r1) o.push('<path class="tml' + on + '" d="' + cv(ly(f), ry(e.p)) + '" stroke="' + col + '"><title>F' + f + ' → P' + e.p + '</title></path>');
        else o.push('<path class="tml stub" d="M' + lx + ' ' + ly(f) + ' h34" stroke="' + col + '"/><text class="tmx" x="' + (lx + 37) + '" y="' + (ly(f) + 3.4) + '">P' + e.p + '</text>'); }
      else { var j = ffOf(id, x.k, f); if (!j || j.k !== x.rk) continue; if (j.f >= r0 && j.f <= r1) o.push('<path class="tml ff" d="' + cv(ly(f), ry(j.f)) + '" stroke="' + col + '"/>'); else o.push('<path class="tml stub" d="M' + lx + ' ' + ly(f) + ' h34" stroke="' + col + '"/><text class="tmx" x="' + (lx + 37) + '" y="' + (ly(f) + 3.4) + '">F' + j.f + '</text>'); }
    }
    for (var g = f0; g <= f1; g++) {
      var c = SP.fiberColor(g, fpt).fiber, me = M.filter(function (q) { return q.k === x.k && q.f === g; })[0], jj = ffOf(id, x.k, g), pk = x.pick && x.pick.side === 'L' && x.pick.f === g;
      var w = me ? '→ P' + me.p : jj ? '⇄ F' + jj.f : 'free';
      o.push('<g class="tmd" data-tm="fib" data-v="' + g + '"><rect x="0" y="' + (ly(g) - G.row / 2 + 1) + '" width="' + G.col + '" height="' + (G.row - 2) + '" fill="transparent"/>' + (pk ? '<circle cx="' + lx + '" cy="' + ly(g) + '" r="9.5" class="tpk"/>' : '') +
        '<circle cx="' + lx + '" cy="' + ly(g) + '" r="5.2" fill="' + c.rgb + '" stroke="#444" stroke-width=".7"/><text x="' + (lx - 10) + '" y="' + (ly(g) + 3.6) + '" text-anchor="end" class="fn' + (me || jj ? '' : ' us') + '">F' + g + ' <tspan class="tm">' + c.ab + ' · ' + esc(w) + '</tspan></text></g>');
    }
    for (var q = r0; q <= r1; q++) {
      var pk2 = x.pick && x.pick.side === 'R' && x.pick.f === q;
      if (R) { var c2 = SP.fiberColor(q, rf).fiber; o.push('<g class="tmd" data-tm="rfib" data-v="' + q + '">' + (pk2 ? '<circle cx="' + rx + '" cy="' + ry(q) + '" r="9.5" class="tpk"/>' : '') + '<rect x="' + (rx - 6) + '" y="' + (ry(q) - G.row / 2 + 1) + '" width="' + G.col + '" height="' + (G.row - 2) + '" fill="transparent"/><circle cx="' + rx + '" cy="' + ry(q) + '" r="5.2" fill="' + c2.rgb + '" stroke="#444" stroke-width=".7"/><text x="' + (rx + 10) + '" y="' + (ry(q) + 3.6) + '" class="fn">F' + q + ' <tspan class="tm">' + c2.ab + '</tspan></text></g>'); continue; }
      var st = stateOf(id, q, M), e2 = M.filter(function (z) { return z.p === q; })[0], ow = e2 ? (e2.k === x.k ? 'F' + e2.f : cabW(e2.k) + ' F' + e2.f) : '';
      o.push('<g class="tmd tp ' + st + (x.sel === q ? ' on' : '') + '" data-tm="pig" data-v="' + q + '">' + (pk2 || x.sel === q ? '<circle cx="' + rx + '" cy="' + ry(q) + '" r="9.5" class="tpk"/>' : '') + '<rect x="' + (rx - 6) + '" y="' + (ry(q) - G.row / 2 + 1) + '" width="' + G.col + '" height="' + (G.row - 2) + '" fill="transparent"/>' +
        '<rect class="pq" x="' + (rx - 5.5) + '" y="' + (ry(q) - 5.5) + '" width="11" height="11" rx="2"/>' + (st === 'broken' ? '<path d="M' + (rx - 3.5) + ' ' + (ry(q) - 3.5) + 'l7 7m0 -7l-7 7" class="px"/>' : '') +
        '<text x="' + (rx + 10) + '" y="' + (ry(q) + 3.6) + '" class="fn">P' + q + ' <tspan class="tm">' + esc(WORD[st]) + (ow ? ' · ' + esc(ow) : '') + '</tspan></text></g>');
    }
    return o.join('') + '</svg>';
  }
  var pager = function (a, n, per, cur, pre) { var o = []; for (var i = 1; (i - 1) * per < n; i++) o.push('<button type="button" class="chip sm" data-tm="' + a + '" data-v="' + i + '" aria-pressed="' + (cur === i) + '">' + pre + ((i - 1) * per + 1) + '-' + Math.min(n, i * per) + '</button>'); return o.length > 1 ? '<div class="chips tmpg">' + o.join('') + '</div>' : ''; };
  function html(id) {
    var E = endsAt(id), n = nPig(id); if (!E.length || !site(id)) return '';
    var x = xOf(id), L = pcOf(x.k), t = T0(id), M = curMap(id), mode = Array.isArray(t.map) ? t.mode || 'free' : '';
    var un = []; for (var q = 1; q <= n; q++) if (stateOf(id, q, M) === 'unterm') un.push(q);
    var key = '<span class="spllg tmkey"><span><i class="tq live"></i>live</span><span><i class="tq work"></i>this work\'s</span><span><i class="tq reserve"></i>reserve</span><span><i class="tq broken"></i>broken</span><span><i class="tq unterm"></i>unterminated (no fiber)</span><span><i class="tq vacant"></i>vacant</span></span>';
    var h = '<div class="sec">Terminations' + C.info('Each cable\'s fibers terminated (spliced) on the pigtails, whose ends are the ' + (C.ptType(id) === 'dnap' ? 'dummy NAP\'s' : 'ODF\'s') + ' ports. Tap a fiber on the left, then a pigtail on the right (or drag from one to the other). Tap a pigtail to set it reserve or broken, or to take its fiber off. On the right, another cable instead: a fiber to fiber join in the ' + (C.ptType(id) === 'dnap' ? 'dummy NAP' : 'ODF') + '.', 'About the terminations') + C.info(key, 'Key: the pigtails', { txt: 'Key', cls: 'key' }) + '</div>';
    h += '<div class="chips tmmode" role="group" aria-label="Terminate"><button type="button" class="chip" data-tm="straight" aria-pressed="' + (mode === 'straight') + '" title="One cable: F1 to P1, F2 to P2 …">Straight</button><button type="button" class="chip" data-tm="halves" aria-pressed="' + (mode === 'halves') + '" title="Two cables: the first on P1-' + Math.ceil(n / 2) + ', the second on P' + (Math.ceil(n / 2) + 1) + '-' + n + '">Halves</button><button type="button" class="chip" data-tm="free" aria-pressed="' + (mode === 'free') + '" title="Your own: as found on site">Free</button>' + (mode ? '<button type="button" class="chip sm" data-tm="auto" title="Back to the app\'s: each cable on its own ports, today\'s live ports on their fibers">As the app sets</button>' : '') + '</div>';
    h += '<p class="lead"><small>' + (mode ? (mode === 'straight' ? 'Straight: ' : mode === 'halves' ? 'Halves: ' : 'Free: ') + 'as you set them.' : 'As the app sets them: each cable on its own ports, today\'s live ports on their fibers.') + ' ' + n + ' pigtails · ' + M.length + ' terminated' + (un.length ? ' · <b>' + fr(un, 'P') + ' unterminated</b>' : '') + '.</small></p>';
    if (E.length > 1) h += '<div class="chips tmends"><span class="lbl">Left</span>' + E.map(function (p) { return '<button type="button" class="chip sm" data-tm="lk" data-v="' + esc(p.key) + '" aria-pressed="' + (p.key === x.k) + '">' + esc(cabW(p.key)) + '</button>'; }).join('') + '</div>' +
      '<div class="chips tmends"><span class="lbl">Right</span><button type="button" class="chip sm" data-tm="rk" data-v="" aria-pressed="' + !x.rk + '">Pigtails</button>' + E.filter(function (p) { return p.key !== x.k; }).map(function (p) { return '<button type="button" class="chip sm" data-tm="rk" data-v="' + esc(p.key) + '" aria-pressed="' + (p.key === x.rk) + '">' + esc(cabW(p.key)) + '</button>'; }).join('') + '</div>';
    var R = x.rk ? pcOf(x.rk) : null;
    h += '<div class="tmpgs"><div>' + pager('lp', L.size, L.fpt || 12, x.lp, 'F') + '</div><div class="r">' + pager('rp', R ? R.size : n, R ? R.fpt || 12 : PG, x.rp, R ? 'F' : 'P') + '</div></div>';
    if (x.pick) h += '<p class="spltip">' + (x.pick.side === 'L' ? '<b>F' + x.pick.f + ' picked.</b> Now tap ' + (R ? 'a fiber of ' + esc(cabW(x.rk)) + ' to join them.' : 'a pigtail to terminate it there.') : '<b>P' + x.pick.f + ' picked.</b> Now tap a fiber on the left.') + '</p>';
    h += '<div class="spl tm" id="tmBox">' + svg(id, x) + '</div>';
    if (x.sel != null && !R) { var se = M.filter(function (z) { return z.p === x.sel; })[0], st = stateOf(id, x.sel, M), ps = (t.pst || {})[x.sel];
      h += '<div class="selbar"><b>P' + x.sel + ' · ' + esc(WORD[st]) + '</b><small>' + (se ? 'F' + se.f + ' of ' + esc(cabW(se.k)) + ' terminated here' : 'No fiber terminated here') + '</small><div class="chips">' +
        '<button type="button" class="chip sm" data-tm="pst" data-v="reserve" aria-pressed="' + (ps === 'reserve') + '">Reserve</button><button type="button" class="chip sm" data-tm="pst" data-v="broken" aria-pressed="' + (ps === 'broken') + '">Broken</button>' + (ps ? '<button type="button" class="chip sm" data-tm="pst" data-v="">Clear</button>' : '') +
        (se ? '<button type="button" class="chip sm bad" data-tm="unterm" data-v="' + x.sel + '">Take its fiber off</button>' : '') + '</div></div>'; }
    return h;
  }
  /* ---------- the changes (one step each, Undo) ---------- */
  function edit(id, what, fn, say) {
    C.change(what + ' at ' + nm(id), function () { var A = ST.A; A.term = Object.assign({}, A.term); var t = Object.assign({}, A.term[id]); if (!Array.isArray(t.map)) { t.map = curMap(id); t.mode = 'free'; } t.map = t.map.slice(); fn(t); A.term[id] = t; }, { say: say });
  }
  function terminate(id, k, f, p) { edit(id, 'termination', function (t) { t.map = t.map.filter(function (e) { return !(e.k === k && +e.f === +f) && +e.p !== +p; }); t.map.push({ k: k, f: +f, p: +p }); t.mode = 'free'; }, nm(id) + ': F' + f + ' of ' + cabW(k) + ' on P' + p); }
  function act(a, v) {
    var id = String((ST.panel || {}).at || '').slice(4), x = xOf(id), n = nPig(id), E = endsAt(id), re = function () { window.UIpanel.renderPanel(); };
    if (a === 'lk') { x.k = v; x.lp = 1; x.pick = null; if (x.rk === v) x.rk = ''; re(); return; }
    if (a === 'rk') { x.rk = v || ''; x.rp = 1; x.pick = null; x.sel = null; re(); return; }
    if (a === 'lp') { x.lp = +v; re(); return; } if (a === 'rp') { x.rp = +v; re(); return; }
    if (a === 'fib' || a === 'pig' || a === 'rfib') {
      var side = a === 'fib' ? 'L' : 'R', q = +v, P = x.pick;
      if (P && P.side !== side) { var f = side === 'L' ? q : P.f, o = side === 'L' ? P.f : q; x.pick = null; x.sel = null;
        if (x.rk) { var k2 = x.rk, k1 = x.k; edit(id, 'join', function (t) { t.ff = (t.ff || []).filter(function (j) { return !((j.a.k === k1 && +j.a.f === f) || (j.b.k === k1 && +j.b.f === f) || (j.a.k === k2 && +j.a.f === o) || (j.b.k === k2 && +j.b.f === o)); }); t.ff.push({ a: { k: k1, f: f }, b: { k: k2, f: o } }); }, nm(id) + ': F' + f + ' of ' + cabW(k1) + ' joined to F' + o + ' of ' + cabW(k2)); }
        else terminate(id, x.k, f, o); return; }
      if (a === 'pig' && !P) { x.sel = x.sel === q ? null : q; re(); return; }
      x.pick = P && P.side === side && P.f === q ? null : { side: side, f: q }; x.sel = null; re(); return;
    }
    if (a === 'pst') { var p0 = x.sel; edit(id, 'port state', function (t) { t.pst = Object.assign({}, t.pst); if (v) t.pst[p0] = v; else delete t.pst[p0]; }, nm(id) + ': P' + p0 + (v ? ' ' + v : ' cleared')); return; }
    if (a === 'unterm') { var p1 = +v; edit(id, 'termination', function (t) { t.map = t.map.filter(function (e) { return +e.p !== p1; }); }, nm(id) + ': P' + p1 + ' unterminated'); x.sel = null; return; }
    if (a === 'straight') { var L = pcOf(x.k); if (!L) return; edit(id, 'Straight', function (t) { t.map = []; for (var f2 = 1; f2 <= Math.min(L.size, n); f2++) t.map.push({ k: L.key, f: f2, p: f2 }); t.mode = 'straight'; }, nm(id) + ': Straight, ' + cabW(L.key) + ' F1-' + Math.min(L.size, n) + ' on P1-' + Math.min(L.size, n)); return; }
    if (a === 'halves') { var two = [pcOf(x.k)].concat(E.filter(function (p) { return p.key !== x.k; })).filter(Boolean).slice(0, 2);
      if (two.length < 2) { window.UI.toast('Halves needs two cables here: one cable arrives at ' + nm(id) + ' (Straight puts it on all its pigtails)', 'bad'); return; }
      var h2 = Math.ceil(n / 2); edit(id, 'Halves', function (t) { t.map = []; for (var i = 1; i <= Math.min(two[0].size, h2); i++) t.map.push({ k: two[0].key, f: i, p: i }); for (var j = 1; j <= Math.min(two[1].size, n - h2); j++) t.map.push({ k: two[1].key, f: j, p: h2 + j }); t.mode = 'halves'; }, nm(id) + ': Halves, ' + cabW(two[0].key) + ' on P1-' + h2 + ', ' + cabW(two[1].key) + ' on P' + (h2 + 1) + '-' + n); return; }
    if (a === 'free') { edit(id, 'Free', function (t) { t.mode = 'free'; }, nm(id) + ': Free, as you set them'); return; }
    if (a === 'auto') { C.change('terminations as the app sets them at ' + nm(id), function () { var A = ST.A; A.term = Object.assign({}, A.term); var t = Object.assign({}, A.term[id]); delete t.map; delete t.mode; delete t.ff; A.term[id] = t; }, { say: nm(id) + ': terminations as the app sets them' }); }
  }
  /* a drag from a fiber to a pigtail (or the other way): the same as the two taps */
  var drag = null;
  function bind() {
    var sv = document.getElementById('tmSvg'); if (!sv || sv._b) return; sv._b = 1;
    var at = function (el) { var g = el && el.closest && el.closest('[data-tm]'); return g ? { a: g.getAttribute('data-tm'), v: g.getAttribute('data-v') } : null; };
    sv.addEventListener('pointerdown', function (e) { var d = at(e.target); if (d) drag = { d: d, x: e.clientX, y: e.clientY }; });
    sv.addEventListener('pointerup', function (e) { var D = drag; drag = null; if (!D || Math.hypot(e.clientX - D.x, e.clientY - D.y) < 8) return; var t = at(document.elementFromPoint(e.clientX, e.clientY)); if (!t || (t.a === 'fib') === (D.d.a === 'fib')) return;
      var id = String(ST.panel.at).slice(4), x = xOf(id); x.pick = null; act(D.d.a, D.d.v); act(t.a, t.v); });
  }
  window.UIterm = { html: html, act: act, bind: bind, portOf: portOf, fiberOf: fiberOf, ffOf: ffOf, curMap: curMap, stateOf: stateOf, nPig: nPig };
})();
