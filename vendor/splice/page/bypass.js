/* G-eSAA · Splicing details · the page (part 9: the bypass face).
   The owner (4 Dec): "bypass is a term that we are using to let the connection from 1st and 2nd ODF under the same site to be connected via a
   patch cord to establish a connetivity ... without splicing ... done usually for the sites that is not yet part of the build but ultimately can
   be part if loop inserted in between ... a closure like approach is needed wherein the user will just click the port the same way as the
   splicing is done but this time use a ODF and patch cord animated model". A bypass site's page: its two patch panels (ODF1 the first cable's,
   ODF2 the other's) side by side, each port with its fiber; tap a port on each side (or drag from one to the other) to make a cord, 1 or 2 (a
   pair) at a time; Next free, Same numbers; a tap on a cord: its state, Disconnect (or Delete). The cords are its "splices" (A.spl): the
   connection passes through them as through a closure; the drawings print BYPASS, PORT …, the cords. */
(function () {
  'use strict';
  var C = window.UIcore, ST = C.ST, $ = C.$, esc = C.esc, SP = C.SP, nm = C.ptName, JC = window.UIjoinCore;
  var Jn = function () { return ST.ctx.J; }, B = function () { return ST.ctx.B; }, ctx = function () { return ST.ctx; };
  var fr = function (a, p) { return SP.fmtRanges(a, p || ''); };
  var STN = { tested: 'Tested', spliced: 'Patched, test later', planned: 'Planned', future: 'For the future' };
  var G = { W: 360, col: 118, row: 17, hdr: 20, sq: 9 };

  function isByp(id) { var p = B().ptBy[id]; return !!(p && p.bypass); }
  function pcOf(k) { return (B().pieces || []).filter(function (p) { return p.key === k; })[0] || null; }
  /* ODF1 takes the first cable (as the drawing has it), ODF2 the other */
  function sides(id) { var S = Jn().C(id), ord = (B().pieces || []).map(function (p) { return p.key; }); return S.ends.slice().sort(function (a, b) { return ord.indexOf(a) - ord.indexOf(b); }).slice(0, 2); }
  function bx(id) { if (!ST.byx || ST.byx.id !== id) ST.byx = { id: id, unit: 'fiber', pick: null, sel: null, fresh: [] }; return ST.byx; }
  var n0 = function (x) { return x.unit === 'pair' ? 2 : 1; };
  var liveOf = function (k) { var ci = (ctx().baseInfo || {})[k]; return new Set(ci ? ci.live.concat(ci.liveAtFdu || []) : []); };
  function connOf(j) { return (Jn().conns || []).filter(function (cn) { return cn.joins.indexOf(j) >= 0 || cn.joins.some(function (q) { return q.id === j.id; }); })[0] || null; }
  function odfOf(id, i) { var p = B().ptBy[id] || {}, o = (p.odfs || [])[i] || {}; return { name: o.name || 'ODF' + (i + 1), ports: +o.ports || 0, status: o.status || p.status }; }
  /* a port's state on side i: its cord, in use now (live), free, or no fiber (past the cable's size) */
  function pstate(S, k, f, size, live) {
    if (f > size) return { none: true };
    var j = S.idx.get(JC.ekey(k, f)); if (j) { var o = j.a.k === k && j.a.f === f ? j.b : j.a; return { j: j, o: o }; }
    if (live.has(f)) return { live: true };
    return {};
  }
  function layout(id, S, x, k, i) {
    var p = pcOf(k) || { size: 0 }, od = odfOf(id, i), N = Math.max(od.ports, p.size || 0), key = id + '|' + i, op = (ST.byOpen = ST.byOpen || {})[key], live = liveOf(k), y = 4, pos = {}, rows = [];
    if (!op) { op = {}; S.joins.forEach(function (j) { [j.a, j.b].forEach(function (e) { if (e.k === k) op[Math.ceil(e.f / 12)] = 1; }); });
      for (var t0 = 1; t0 * 12 - 11 <= Math.min(N, p.size); t0++) { var fr0 = 0; for (var q = t0 * 12 - 11; q <= Math.min(p.size, t0 * 12); q++) if (!live.has(q) && !S.idx.get(JC.ekey(k, q))) fr0++; if (fr0) { op[t0] = 1; break; } }
      ST.byOpen[key] = op; }
    for (var t = 1; (t - 1) * 12 < N; t++) {
      var f0 = (t - 1) * 12 + 1, f1 = Math.min(N, t * 12), nc = 0, nl = 0, hy = y;
      for (var f = f0; f <= f1; f++) { var s = pstate(S, k, f, p.size, live); if (s.j) nc++; else if (s.live) nl++; }
      rows.push({ t: t, y: hy, f0: f0, f1: f1, open: !!op[t], sum: nc ? nc + ' corded' : nl ? nl + ' in use' : f0 > p.size ? 'no fiber' : 'free' });
      y += G.hdr; if (op[t]) for (f = f0; f <= f1; f++) { pos[f] = y + G.row / 2; y += G.row; } else for (f = f0; f <= f1; f++) pos[f] = hy + G.hdr / 2 - 1;
      rows[rows.length - 1].y1 = y; y += 3;
    }
    var L = i === 0;
    return { k: k, i: i, p: p, od: od, N: N, rows: rows, pos: pos, h: y, live: live, x0: L ? 0 : G.W - G.col, px: L ? G.col - 7 : G.W - G.col + 7, L: L };
  }
  function face(id, S, x, two) {
    var A = layout(id, S, x, two[0], 0), Bq = layout(id, S, x, two[1], 1), H = Math.max(A.h, Bq.h) + 6, o = [];
    o.push('<svg id="bySvg" viewBox="0 0 ' + G.W + ' ' + H + '" role="img" aria-label="' + esc(A.od.name + ' and ' + Bq.od.name + ' side by side, their ports and the patch cords between') + '">');
    /* the cords under the panels' ports: a sagging cord between the two ports, its light running along it (still under reduced motion) */
    var cords = [];
    S.joins.forEach(function (j) {
      var a = j.a.k === two[0] ? j.a : j.b.k === two[0] ? j.b : null; if (!a) return; var b = a === j.a ? j.b : j.a; if (b.k !== two[1]) return;
      var y1 = A.pos[a.f], y2 = Bq.pos[b.f]; if (y1 == null || y2 == null) return;
      var cn = connOf(j), col = cn ? cn.color : '#d71920', x1 = A.px + 5, x2 = Bq.px - 5, sag = 18 + Math.min(30, Math.abs(y2 - y1) * 0.12), on = x.sel === j.id, nw = x.fresh.indexOf(j.id) >= 0;
      var d = 'M' + x1 + ' ' + y1 + ' C' + (x1 + 44) + ' ' + (y1 + sag) + ' ' + (x2 - 44) + ' ' + (y2 + sag) + ' ' + x2 + ' ' + y2;
      cords.push('<g class="cord' + (on ? ' on' : '') + (nw ? ' nw' : '') + '" data-by="cord" data-v="' + esc(j.id) + '" role="button" tabindex="0" aria-label="' + esc('Patch cord ' + A.od.name + ' P' + a.f + ' to ' + Bq.od.name + ' P' + b.f + (cn ? ', ' + cn.label : '') + ': its state, Disconnect') + '">' +
        '<path class="chit" d="' + d + '"/>' + (on ? '<path class="csel" d="' + d + '"/>' : '') + '<path class="cbody" d="' + d + '" stroke="' + col + '"' + (j.st === 'planned' ? ' stroke-dasharray="7 3"' : j.st === 'future' ? ' stroke-dasharray="2 3"' : '') + ' pathLength="100"/>' +
        '<path class="cflow" d="' + d + '" pathLength="100"/><circle cx="' + x1 + '" cy="' + y1 + '" r="2.6" fill="' + col + '"/><circle cx="' + x2 + '" cy="' + y2 + '" r="2.6" fill="' + col + '"/><title>' + esc(A.od.name + ' P' + a.f + ' → ' + Bq.od.name + ' P' + b.f + (cn ? ' · ' + cn.label + ' → ' + nm(cn.end) : ' · not in a connection yet') + ' · ' + STN[j.st]) + '</title></g>');
    });
    [A, Bq].forEach(function (Ls) { o.push(panel(id, S, x, Ls, Ls === A ? Bq : A)); });
    o.push('<g class="cords">' + cords.join('') + '</g>');
    o.push('<line id="byRub" x1="0" y1="0" x2="0" y2="0" stroke="#1c7ed6" stroke-width="2" stroke-dasharray="4 3" visibility="hidden"/></svg>');
    return o.join('');
  }
  function panel(id, S, x, Ls, other) {
    var o = [], k = Ls.k, L = Ls.L, x0 = Ls.x0, pk = x.pick && x.pick.k === k ? x.pick.f : null, c = C.cabOf(k) || {}, far = Ls.p.from === id ? Ls.p.to : Ls.p.from;
    o.push('<g class="bypan"><rect x="' + x0 + '" y="0" width="' + G.col + '" height="' + (Ls.h + 2) + '" rx="8" class="pbox"/>');
    Ls.rows.forEach(function (r) {
      o.push('<g class="byhd" data-by="grp" data-k="' + esc(k) + '" data-v="' + r.t + '" role="button" tabindex="0" aria-expanded="' + r.open + '" aria-label="' + esc(Ls.od.name + ' ports ' + r.f0 + '-' + r.f1 + ': ' + r.sum) + '"><rect x="' + (x0 + 3) + '" y="' + r.y + '" width="' + (G.col - 6) + '" height="' + (G.hdr - 3) + '" rx="5"/>' +
        '<text x="' + (x0 + 9) + '" y="' + (r.y + 12.5) + '" class="th">' + (r.open ? '▾ ' : '▸ ') + 'P' + r.f0 + '-' + r.f1 + ' <tspan class="tm">' + esc(r.sum) + '</tspan></text></g>');
      if (!r.open) return;
      for (var f = r.f0; f <= r.f1; f++) {
        var y = Ls.pos[f], s = pstate(S, k, f, Ls.p.size, Ls.live), fc = f <= Ls.p.size ? SP.fiberColor(f, Ls.p.fpt || 12).fiber : null, sx = L ? Ls.px - G.sq / 2 : Ls.px - G.sq / 2;
        var word = s.none ? 'no fiber' : s.live ? 'in use' : s.j ? '→ P' + s.o.f : 'free';
        o.push('<g class="bport' + (s.j ? ' cd' : s.live ? ' us' : s.none ? ' no' : '') + (pk === f ? ' pk' : '') + '" data-by="port" data-k="' + esc(k) + '" data-f="' + f + '" data-side="' + (L ? 'L' : 'R') + '" role="button" tabindex="' + (s.none || s.live ? -1 : 0) + '" aria-label="' + esc(Ls.od.name + ' port ' + f + ': ' + (fc ? 'F' + f + ' ' + fc.name + ', ' : '') + word) + '">' +
          '<rect x="' + (x0 + 4) + '" y="' + (y - G.row / 2 + 1) + '" width="' + (G.col - 8) + '" height="' + (G.row - 2) + '" rx="4" class="hit"/>' +
          (pk === f ? '<circle cx="' + Ls.px + '" cy="' + y + '" r="8.5" class="pkh"/>' : '') +
          '<rect x="' + sx + '" y="' + (y - G.sq / 2) + '" width="' + G.sq + '" height="' + G.sq + '" rx="1.5" class="sq"/>' + (s.live ? '<path d="M' + (sx + 1.5) + ' ' + (y - 3) + 'l6 6m0 -6l-6 6" class="x"/>' : '') +
          (fc ? '<circle cx="' + (L ? x0 + 9 : x0 + G.col - 9) + '" cy="' + y + '" r="3.4" fill="' + fc.rgb + '" stroke="#444" stroke-width=".6"/>' : '') +
          '<text x="' + (L ? x0 + 16 : x0 + G.col - 16) + '" y="' + (y + 3.4) + '" text-anchor="' + (L ? 'start' : 'end') + '" class="pn"><tspan class="pb">P' + f + '</tspan> ' + (fc ? 'F' + f : '') + ' <tspan class="tm">' + esc(word) + '</tspan></text></g>');
      }
    });
    o.push('</g>');
    return o.join('');
    }
  function html(id) {
    var S = Jn().C(id), x = bx(id), two = sides(id), p = B().ptBy[id] || {}, h = '';
    if (two.length < 2) return h + '<div class="msg info">A bypass joins two cables\' ODFs: one cable reaches ' + esc(nm(id)) + ' so far. Add the other (on the canvas, or in Route).</div>';
    var A = odfOf(id, 0), Bq = odfOf(id, 1), ca = C.cabOf(two[0]) || {}, cb = C.cabOf(two[1]) || {}, pa = pcOf(two[0]) || {}, pb = pcOf(two[1]) || {};
    var nC = S.joins.length, cn = Jn().conns.filter(function (q) { return q.joins.some(function (j) { return j.at === id; }); });
    h += '<div class="bysum"><b>Bypass</b> · ' + esc(A.name) + ' (' + esc(ca.name || pa.size + 'C') + ' ← ' + esc(nm(pa.from === id ? pa.to : pa.from)) + ') to ' + esc(Bq.name) + ' (' + esc(cb.name || pb.size + 'C') + ' → ' + esc(nm(pb.from === id ? pb.to : pb.from)) + ') · <b id="byCount">' + nC + ' patch cord' + (nC === 1 ? '' : 's') + '</b> · no splicing' +
      (cn.length ? '<br><small>' + esc(cn.map(function (q) { return q.label + ' → ' + nm(q.end); }).join(', ')) + ' passes through the cords</small>' : '') + '</div>';
    var tip = 'Tap a port on ' + A.name + ', then one on ' + Bq.name + ' (or drag from one to the other): a patch cord between them, ' + (x.unit === 'pair' ? 'a pair (2) at a time' : 'one at a time') + '. A port in use now (crossed) is not taken. Tap a cord: its state, Disconnect (or press Delete).';
    var key = '<span class="spllg"><span><i class="sqk"></i>a free port</span><span><i class="sqk cd"></i>a port with a cord</span><span><i class="sqk us"></i>in use now (live)</span><span><i class="ln" style="border-top:2px solid #d71920"></i>a patch cord (dashed: planned)</span><span><i class="d"></i>its fiber\'s colour (F on the port)</span></span>';
    h += '<div class="chips npair"><span class="lbl">At a time</span><span class="useg" role="group" aria-label="Count in"><button type="button" class="chip sm" data-by="unit" data-v="fiber" aria-pressed="' + (x.unit !== 'pair') + '">Fibers</button><button type="button" class="chip sm" data-by="unit" data-v="pair" aria-pressed="' + (x.unit === 'pair') + '">Pairs</button></span>' +
      '<button type="button" class="chip sm" data-by="next" title="The lowest free ports on each side">Next free</button><button type="button" class="chip sm" data-by="same" title="' + esc(x.pick ? 'P' + x.pick.f + ' to the same port number on the other side' : 'The lowest port number free on both sides, to the same number') + '">Same numbers</button></div>';
    /* (demo 7, item 36) (i) and Key in the heading row above the two columns, at its right */
    h += '<div class="splbar"><span class="lbl">ODF1 ⇄ ODF2</span><span class="sp"></span>' + C.info(tip, 'How to patch', { id: 'byTip' }) + C.info(key, 'Key: ports and cords', { txt: 'Key', cls: 'key' }) + '</div>';
    h += '<div class="spl byp" id="byBox">' + face(id, S, x, two) + '</div>';
    if (x.sel) h += selBar(id, S, x, two);
    h += '<div class="btnrow bylater"><button type="button" class="btn sm" disabled title="Later: when the site joins the build">Loop the site in (later)</button><small class="mut">Later: when ' + esc(nm(id)) + ' is looped in, its cords become connections to the site\'s own equipment: each fiber from ODF1 to its equipment and on from it to ODF2, in place of the cord.</small></div>';
    if (((ST.A.byp || {})[id] != null) || p.bypass) h += '<div class="btnrow"><button type="button" class="btn sm ghost" data-by="off" data-v="' + esc(id) + '">Not a bypass: both cables end here</button></div>';
    return h;
  }
  function selBar(id, S, x, two) {
    var j = S.joins.filter(function (q) { return q.id === x.sel; })[0]; if (!j) { x.sel = null; return ''; }
    var a = j.a.k === two[0] ? j.a : j.b, b = a === j.a ? j.b : j.a, cn = connOf(j);
    return '<div class="selbar"><b>' + esc(odfOf(id, 0).name) + ' P' + a.f + ' ⇄ ' + esc(odfOf(id, 1).name) + ' P' + b.f + '</b><small>' + (cn ? esc(cn.label + ' → ' + nm(cn.end)) : 'Not in a connection yet') + ' · a patch cord</small>' +
      '<div class="chips ddrow" data-dd="State">' + JC.ST8.map(function (st) { return '<button type="button" class="chip sm st-' + st + '" data-by="jst" data-v="' + st + '" aria-pressed="' + (j.st === st) + '">' + STN[st] + '</button>'; }).join('') +
      '<button type="button" class="chip sm bad" data-ddout data-by="disc" title="Disconnect (Delete)">Disconnect</button></div></div>';
  }
  /* (demo 6, item 25) a cord: n at a time from a on ODF1's cable to b on ODF2's; a port taken or in use (live) refused, past the end refused */
  function cord(id, a, b, n) {
    var S = Jn().C(id), two = sides(id), x = bx(id), pairs = [];
    if (a.k !== two[0]) { var t = a; a = b; b = t; }
    for (var i = 0; i < n; i++) {
      var e1 = { k: a.k, f: a.f + i }, e2 = { k: b.k, f: b.f + i }, p1 = pcOf(e1.k), p2 = pcOf(e2.k);
      if (e1.f > p1.size || e2.f > p2.size) { window.UI.toast('No cord: ' + n + ' run past the last fiber (' + (e1.f > p1.size ? p1.size : p2.size) + ')', 'bad'); return false; }
      for (var e of [e1, e2]) { var j = S.idx.get(JC.ekey(e.k, e.f)); if (j) { window.UI.toast('No cord: P' + e.f + ' on ' + odfOf(id, e.k === two[0] ? 0 : 1).name + ' has a cord already. Disconnect it first', 'bad'); return false; }
        if (liveOf(e.k).has(e.f)) { window.UI.toast('No cord: P' + e.f + ' on ' + odfOf(id, e.k === two[0] ? 0 : 1).name + ' is in use now (live)', 'bad'); return false; } }
      pairs.push([e1, e2]);
    }
    var say = odfOf(id, 0).name + ' ' + fr(pairs.map(function (q) { return q[0].f; }), 'P') + ' → ' + odfOf(id, 1).name + ' ' + fr(pairs.map(function (q) { return q[1].f; }), 'P');
    C.change(pairs.length + ' patch cord' + (pairs.length > 1 ? 's' : '') + ' at ' + nm(id), function () { var s = JC.touch(ST.A, Jn(), id); pairs.forEach(function (q) { s.joins.push({ a: q[0], b: q[1], st: 'planned' }); }); },
      { say: 'Patch cord' + (pairs.length > 1 ? 's' : '') + ' at ' + nm(id) + ': ' + say });
    var S2 = Jn().C(id); x.fresh = pairs.map(function (q) { var j = S2.idx.get(JC.ekey(q[0].k, q[0].f)); return j && j.id; }).filter(Boolean); x.pick = null; x.sel = null;
    clearTimeout(cord.t); cord.t = setTimeout(function () { x.fresh = []; }, 1600);
    if (/^enc:/.test(ST.panel.at || '')) window.UIpanel.renderPanel();
    return true;
  }
  function free(S, k, f, n, size) { for (var i = 0; i < n; i++) { var g = f + i; if (g > size || S.idx.get(JC.ekey(k, g)) || liveOf(k).has(g)) return false; } return true; }
  function lowest(S, k, n, size, from) { for (var f = from || 1; f + n - 1 <= size; f++) if (free(S, k, f, n, size)) return f; return 0; }
  function act(a, v, el) {
    var id = String(ST.panel.at || '').slice(4); if (!isByp(id) && a !== 'off') return; var x = bx(id), S = Jn().C(id), two = sides(id);
    if (a === 'unit') { x.unit = v; window.UIpanel.renderPanel(); return; }
    if (a === 'grp') { var key = id + '|' + (el.getAttribute('data-k') === two[0] ? 0 : 1); ST.byOpen[key] = ST.byOpen[key] || {}; ST.byOpen[key][v] = !ST.byOpen[key][v]; window.UIpanel.renderPanel(); return; }
    if (a === 'cord') { x.sel = x.sel === v ? null : v; x.pick = null; window.UIpanel.renderPanel(); return; }
    if (a === 'jst' || a === 'disc') { if (!x.sel) return; window.UIspl.setJoins(id, a, [x.sel], v); if (a === 'disc') x.sel = null; return; }
    var n = n0(x), pa = pcOf(two[0]), pb = pcOf(two[1]);
    if (a === 'next') { var fa = x.pick && x.pick.k === two[0] ? x.pick.f : lowest(S, two[0], n, pa.size), fb = x.pick && x.pick.k === two[1] ? x.pick.f : lowest(S, two[1], n, pb.size); if (!fa || !fb) { window.UI.toast('No ' + n + ' free port' + (n > 1 ? 's' : '') + ' in a row on ' + (fa ? odfOf(id, 1).name : odfOf(id, 0).name), 'bad'); return; } cord(id, { k: two[0], f: fa }, { k: two[1], f: fb }, n); return; }
    if (a === 'same') { var f0 = x.pick ? x.pick.f : 0; if (!f0) for (var f = 1; f <= Math.min(pa.size, pb.size); f++) if (free(S, two[0], f, n, pa.size) && free(S, two[1], f, n, pb.size)) { f0 = f; break; }
      if (!f0) { window.UI.toast('No port number free on both sides', 'bad'); return; } cord(id, { k: two[0], f: f0 }, { k: two[1], f: f0 }, n); return; }
    if (a === 'off') { var on = false; C.change(nm(v) + ': not a bypass', function () { ST.A.byp = Object.assign({}, ST.A.byp); ST.A.byp[v] = on; }, { say: nm(v) + ' is a site again: both cables end on its ODF (no cords)' }); window.UIpanel.openPanel((C.ptType(v) === 'closure' ? 'enc:' : 'fdu:') + v); return; }
  }
  function tap(d) {
    var id = String(ST.panel.at || '').slice(4), x = bx(id), S = Jn().C(id), p = pcOf(d.k), s = pstate(S, d.k, d.f, p.size, liveOf(d.k));
    if (s.none) { window.UI.toast('P' + d.f + ': no fiber of the ' + p.size + 'C reaches it', 'bad'); return; }
    if (s.j) { x.sel = s.j.id; x.pick = null; window.UIpanel.renderPanel(); return; }
    if (s.live) { window.UI.toast('P' + d.f + ' is in use now (live)', 'bad'); return; }
    if (x.pick && x.pick.k !== d.k) { cord(id, x.pick, d, n0(x)); return; }
    x.pick = x.pick && x.pick.k === d.k && x.pick.f === d.f ? null : { k: d.k, f: d.f }; x.sel = null; window.UIpanel.renderPanel();
  }
  var drag = null;
  function svgPt(sv, e) { var p = sv.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; var m = sv.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 }; }
  function portOf(t) { var g = t && t.closest && t.closest('[data-by="port"]'); return g ? { k: g.getAttribute('data-k'), f: +g.getAttribute('data-f'), side: g.getAttribute('data-side'), g: g } : null; }
  function bind() {
    var sv = $('bySvg'); if (!sv) return;
    sv.addEventListener('pointerdown', function (e) { var d = portOf(e.target); if (!d) return; e.preventDefault(); try { sv.setPointerCapture(e.pointerId); } catch (x) { /* none */ } var q = d.g.querySelector('.sq'); drag = { d: d, x: e.clientX, y: e.clientY, moved: false, cx: +q.getAttribute('x') + G.sq / 2, cy: +q.getAttribute('y') + G.sq / 2 }; });
    sv.addEventListener('pointermove', function (e) { if (!drag) return; if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; drag.moved = true; var r = $('byRub'), p = svgPt(sv, e); r.setAttribute('x1', drag.cx); r.setAttribute('y1', drag.cy); r.setAttribute('x2', p.x); r.setAttribute('y2', p.y); r.setAttribute('visibility', 'visible'); });
    sv.addEventListener('pointerup', function (e) { var D = drag; drag = null; if (!D) return; var r = $('byRub'); if (r) r.setAttribute('visibility', 'hidden');
      if (D.moved) { var t = portOf(document.elementFromPoint(e.clientX, e.clientY)); if (t && t.side !== D.d.side) cord(String(ST.panel.at).slice(4), D.d, t, n0(bx(String(ST.panel.at).slice(4)))); return; }
      tap(D.d); });
    sv.addEventListener('pointercancel', function () { drag = null; var r = $('byRub'); if (r) r.setAttribute('visibility', 'hidden'); });
    sv.addEventListener('keydown', function (e) { if (e.key !== 'Enter' && e.key !== ' ') return; var d = portOf(e.target); if (d) { e.preventDefault(); e.stopPropagation(); tap(d); } });
  }
  /* the Delete key: the cord picked disconnected */
  function delKey() { var at = String(ST.panel.at || ''); if (!/^enc:/.test(at) || !isByp(at.slice(4)) || !ST.byx || ST.byx.id !== at.slice(4) || !ST.byx.sel) return false; act('disc'); return true; }

  /* ---------- making one: a site where two cables end (not this work's start or homing): Make a bypass (two ODFs), + second ODF: bypass (one) ---------- */
  function odfsAt(id) { var r = (ST.P.records || []).filter(function (q) { return q.id === id; })[0]; if (!r) return []; return (ST.P.records || []).filter(function (q) { return q.element === 'ODF' && (q.id === r._odf || (r._odfs || []).indexOf(q.id) >= 0 || (Math.abs(q.lat - r.lat) < 0.0005 && Math.abs(q.lon - r.lon) < 0.0005)); }); }
  function canByp(id) {
    var p = B().ptBy[id], r = (ST.P.records || []).filter(function (q) { return q.id === id; })[0]; if (!p || !r || r.element !== 'Site' || p.bypass) return false;
    var a = ST.A; if (a.start === id || (a.to || []).indexOf(id) >= 0) return false;
    return (B().pieces || []).filter(function (q) { return q.from === id || q.to === id; }).length >= 2;
  }
  /* (demo 7, item 35: "Make a bypass on every site / ODF page; if only one cable ends there, it asks which second cable or offers to add one") */
  function offerHtml(id) {
    var p0 = B().ptBy[id], r0 = (ST.P.records || []).concat((ST.A.canvas || {}).recs || []).filter(function (q) { return q.id === id; })[0];
    if (!canByp(id) && p0 && !p0.bypass && C.ptType(id) === 'site' && r0 && r0.element === 'Site') {
      var nC = (B().pieces || []).filter(function (q) { return q.from === id || q.to === id; }).length, a0 = ST.A, ends = a0.start === id || (a0.to || []).indexOf(id) >= 0;
      return '<div class="msg info byoffer"><b>Make a bypass?</b> ' + (ends ? esc(nm(id)) + ' is where a connection starts or ends (in the build): a bypass is a site not in the build, its two cables joined by patch cords.' :
        'One cable ends on ' + esc(nm(id)) + ': a bypass joins two cables by patch cords. Add the second cable from it (tap its other points), and it is made a bypass.') +
        (ends ? '' : '<div class="btnrow"><button type="button" class="btn sm primary" data-by="second" data-v="' + esc(id) + '"><svg class="ic" aria-hidden="true"><use href="#ce-patch"/></svg>Make a bypass: + its second cable</button></div>') + '</div>';
    }
    if (!canByp(id)) return '';
    var n = odfsAt(id).length;
    return '<div class="msg info byoffer"><b>A bypass here?</b> ' + esc(nm(id)) + ' is not in the build and two cables end on it: its two ODFs can be joined by patch cords (no splicing), so the connection passes through. ' +
      '<div class="btnrow"><button type="button" class="btn sm primary" data-by="make" data-v="' + esc(id) + '" title="Make ' + esc(nm(id)) + ' a bypass"><svg class="ic" aria-hidden="true"><use href="#ce-patch"/></svg>' + (n >= 2 ? 'Make a bypass' : '+ second ODF: bypass') + '</button></div></div>';
  }
  function make(id) {
    var n = odfsAt(id).length;
    C.change(nm(id) + ': a bypass', function () { ST.A.byp = Object.assign({}, ST.A.byp); ST.A.byp[id] = true; }, { say: nm(id) + ' is a bypass now' + (n < 2 ? ' (a second ODF added)' : '') + ': its ODF1 and ODF2 joined by patch cords, no splicing. Tap a port on each side to patch' });
    window.UIpanel.openPanel('enc:' + id);
  }
  /* the canvas: + Bypass site (a site with two ODFs, not in the build) */
  function cvRecs(name, code, xy, at) {
    var all = (((ST.A.canvas || {}).recs) || []).concat(ST.P.records || []), n = 1; while (all.some(function (r) { return r.id === 'cb' + n; })) n++; var id = 'cb' + n;
    return [at({ id: id, element: 'Site', poleId: name + (code ? ' / ' + code : ''), status: 'Existing', siteKind: 'Tower', bypass: true, _odfs: [id + 'a', id + 'b'], boq: {} }, xy[0], xy[1]),
      at({ id: id + 'a', element: 'ODF', poleId: 'FDU_001', status: 'Existing', boq: { odf: '48F' } }, xy[0] - 10, xy[1] - 18), at({ id: id + 'b', element: 'ODF', poleId: 'FDU_002', status: 'Existing', boq: { odf: '48F' } }, xy[0] + 10, xy[1] - 18)];
  }
  /* (A.byp in the records: a site made a bypass, or not; a second ODF added when it has one) */
  function inject(P, A) { return C.PIPE.enc.injectByp(P, A); }
  /* the Ask layer's offer: a site between two cables, not in the build (a to-note item) */
  function offers() { return (ctx().model.points || []).filter(function (p) { return C.ptType(p.id) === 'site' && canByp(p.id); }).map(function (p) { return { key: 'byp:' + p.id, kind: 'soft', title: 'A bypass at ' + nm(p.id) + '?', sub: 'Two cables end at a site not in the build: its ODFs can be joined by patch cords, so the connection passes', go: 'fdu:' + p.id }; }); }

  window.UIbyp = { isByp: isByp, html: html, bind: bind, act: function (a, v, el) { if (a === 'make') return make(v); if (a === 'second') return window.UIenc.placeStart('cab', { from: v, thenByp: v }); if (a === 'port') return; return act(a, v, el); }, cord: cord, tap: tap, delKey: delKey, offerHtml: offerHtml, canByp: canByp, make: make, cvRecs: cvRecs, inject: inject, offers: offers, sides: sides, bx: bx };
})();
