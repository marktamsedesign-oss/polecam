/* G-eSAA · Splicing details · the page (part 5: a closure as an intersection). The owner (4 Dec): "if closure has multiple cable in (think of
   it as a multipath intersection and a signal is the car passing through (connectivity))": the closure's face (its main FOC through the oval port, in
   and out, the other cables at its round ports), any two cable ends opened side by side, fiber joined to fiber (a tap on each side, or a drag; 1, 2, 6
   or 12 pairs at a time), every splice in a table with its state and Disconnect, the app's choice until changed and Back to automatic. */
(function () {
  'use strict';
  var C = window.UIcore, ST = C.ST, $ = C.$, esc = C.esc, SP = C.SP, nm = C.ptName, JC = window.UIjoinCore;
  var ctx = function () { return ST.ctx; }, Jn = function () { return ST.ctx.J; };
  var fr = function (a, p) { return SP.fmtRanges(a, p || ''); }, cap1 = C.cap1;
  var G = { W: 360, col: 140, hdr: 22, row: 16, r: 5.2 };
  var TIA = function (i) { return SP.FIBER[(i - 1) % 12]; };
  var STN = { planned: 'Planned', spliced: 'Spliced', tested: 'Tested', future: 'For the future' };
  var pcOf = function (k) { return JC.netOf(ctx().B).byK.get(k); };
  var farOf = function (k, id) { var p = pcOf(k); return p ? JC.farOf(p, id) : ''; };
  /** a cable end at a closure in words: its cable (ID-leg, else size and new / existing) toward its far end */
  function endName(k, id, short) { var p = pcOf(k), c = C.cabOf(k) || {}; if (!p) return k; var cab = c.name || (p.size + 'C ' + (p.status === 'existing' ? 'existing' : 'new') + (c.meth ? ' ' + c.meth : '')); /* (item 125) */ return short ? cab : cab + ' → ' + nm(farOf(k, id)); }
  var cut = function (t, n) { t = String(t); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  /* (stage 33, item 100, the owner's photo 2: "24AY27-233…" cut off at the panel's edge) the words of a row kept inside their column: measured
     in the diagram's own units (its fonts in px), the name in them shortened with … (the whole on a hover, a long press) */
  var MC = null, FAM = null;
  function tw(t, font) { try { if (!MC) MC = document.createElement('canvas').getContext('2d'); MC.font = font; return MC.measureText(String(t)).width; } catch (e) { return String(t).length * 6.2; } }
  function fnt(w, px, mono) { if (!FAM) { var cs = getComputedStyle(document.documentElement); FAM = { s: (cs.getPropertyValue('--sans') || '').trim() || 'sans-serif', m: (cs.getPropertyValue('--mono') || '').trim() || 'monospace' }; } return w + ' ' + px + 'px ' + (mono ? FAM.m : FAM.s); }
  /** name (then post after it) in room wide, in font f: the name shortened with … to fit */
  function fitIn(room, f, name, post) {
    name = String(name); post = post || ''; if (tw(name + post, f) <= room) return name;
    var lo = 0, hi = name.length; while (lo < hi) { var m = (lo + hi + 1) >> 1; if (tw(name.slice(0, m) + '…' + post, f) <= room) lo = m; else hi = m - 1; }
    return lo ? name.slice(0, lo).replace(/[\s·-]+$/, '') + '…' : '…';
  }
  /* (demo 4, the owner: "allow user to select fiber pair or per fiber so that it can pick correct numbers as needed") n at a time: pairs (2 fibers
     each, so Pairs 3 = 6 fibers) or fibers (Fibers 3 = 3) */
  var cnt = function (x) { return x.n * (x.unit === 'pair' ? 2 : 1); };
  var connOfJoin = function (j) { var cs = Jn().conns; for (var i = 0; i < cs.length; i++) if (cs[i].joins.indexOf(j) >= 0) return cs[i]; return null; };

  /* ---------- the closure now, and which two ends are open ---------- */
  function cur(id) {
    var S = Jn().C(id), x = ST.cx && ST.cx.id === id ? ST.cx : null;
    if (!x) { var A = S.main ? S.main.ends[0] : S.ends[0], o = S.ends.filter(function (k) { return k !== A; }), J0 = S.joins.filter(function (j) { return j.a.k === A || j.b.k === A; })[0];
      var Bk = J0 ? (J0.a.k === A ? J0.b.k : J0.a.k) : (S.ends.filter(function (k) { return S.main && S.main.ends.indexOf(k) < 0; })[0] || o[0]);
      if (S.main && S.main.ends.indexOf(A) >= 0 && S.main.ends.indexOf(Bk) < 0) { var t = A; A = Bk; Bk = t; } // (the other cable on the left, the main on the right)
      /* (demo 7, item 37: "the default splicing view follows the single line") A, toward the start, on the left; B, onward, on the right; the
         branches (C…) below, faded, labelled. Whenever the page opens */
      var oA = sideKey(id, S, 'A'), oB = sideKey(id, S, 'B') || sideKey(id, S, 'C');
      if (oA && oB && oA !== oB) { A = oA; Bk = oB; }
      x = ST.cx = { id: id, A: A, B: Bk, n: 1, pick: null, sel: null }; }
    if (S.ends.indexOf(x.A) < 0) x.A = S.ends[0]; if (S.ends.indexOf(x.B) < 0 || x.B === x.A) x.B = S.ends.filter(function (k) { return k !== x.A; })[0];
    return { S: S, x: x };
  }

  /* (demo 7, item 37) each cable end's place on the single line (A left, B right, C… below) and where it leads */
  function orient(id) { var P = ctx().plan, O = SP.orient ? SP.orient(P, id) : [], m = {}; O.forEach(function (e) { m[e.key] = e; }); return { list: O, by: m }; }
  function sideKey(id, S, r) { var ks = orient(id).list.filter(function (e) { return e.role === r && S.ends.indexOf(e.key) >= 0; }).map(function (e) { return e.key; }), mm = ks.filter(function (k) { return S.main && S.main.ends.indexOf(k) >= 0; }); return mm[0] || ks[0] || null; }
  /** (beta 7.86, the owner, 30 Dec 2026, photos 10 and 11: "the letter label is not align, im ok if you put the A,B, C letter as long as it is align on all of its displays") One letter per cable end of a closure, the same on the drawing, in its ports, in the two
      lists, on the fibers' headings and in what is typed: its place on the single line (A toward the start, B onward, C the branches); an end with no place there: the next letter not used. Before, the drawing and the ports said A and B for the left and the right one. */
  function tagOf(id, k) {
    var O = orient(id), e = O.by[k]; if (e) return e.tag; var had = O.list.map(function (q) { return q.tag; }), i = Jn().C(id).ends.filter(function (q) { return !O.by[q]; }).indexOf(k); if (i < 0) return '';
    return 'ABCDEFGHJKLMNP'.split('').filter(function (c) { return had.every(function (t) { return t.charAt(0) !== c; }); })[i] || '';
  }
  function leadOf(id, k) {
    var e = orient(id).by[k]; if (!e) return { tag: tagOf(id, k), txt: '→ ' + nm(farOf(k, id)) };
    var N = e.path.map(nm), end = N[N.length - 1], via = N.slice(0, -1);
    return { tag: e.tag, role: e.role, txt: e.role === 'A' ? '← ' + end + (via.length ? ' (via ' + via.join(', ') + ')' : '') : e.role === 'B' ? '→ ' + end + (via.length ? ' (via ' + via.join(', ') + ')' : '') : '↓ → ' + N.join(' → ') };
  }
  function cabCol(k) { var c = C.cabOf(k) || pcOf(k) || {}; return c.status === 'existing' ? '#1f5fd6' : '#d71920'; }
  /* the orientation strip: a mini single line of this closure (A left, B right, C… down), in the cables' colours; tap one to bring it in */
  function stripHtml(id, S, x) {
    var O = orient(id).list.filter(function (e) { return S.ends.indexOf(e.key) >= 0; }); if (!O.length) return '';
    var one = function (e) { var L = leadOf(id, e.key), on = e.key === x.A ? 'L' : e.key === x.B ? 'R' : '';
      return '<button type="button" class="oe ' + e.role + (on ? ' on' : '') + '" data-cx="ostrip" data-v="' + esc(e.key) + '" style="--cc:' + cabCol(e.key) + '" title="' + esc(endName(e.key, id, true) + ' ' + L.txt + (on ? ' · open on the ' + (on === 'L' ? 'left' : 'right') : ' · tap to bring it in')) + '"><b>' + esc(L.tag) + '</b><span>' + esc(endName(e.key, id, true)) + '</span><small>' + esc(L.txt) + '</small></button>'; };
    var As = O.filter(function (e) { return e.role === 'A'; }), Bs = O.filter(function (e) { return e.role === 'B'; }), Cs = O.filter(function (e) { return e.role === 'C'; });
    return '<div class="ostrip" role="group" aria-label="' + esc(nm(id)) + ' on the single line: A left, B right, C below">' + As.map(one).join('') + '<span class="onode" aria-hidden="true"><i></i>' + esc(nm(id)) + '</span>' + Bs.map(one).join('') + (Cs.length ? '<span class="ocs">' + Cs.map(one).join('') + '</span>' : '') + '</div>';
  }

  /* (stage 35, item 121, the owner: "Highlight on the SLD which side it is being selected? this is to help users on their selected homing side")
     while a page with the left and right pickers is open (and the panel shown): the two cables picked, each from the closure to where it leads
     (its cables on the single line, the same cable's first where two run side by side; their fibers on the detailed drawing), with its letter (tagOf, the same as in its ports) and its
     colour (red new, blue existing). Screen only: drawn on the selection layer, never on the sheets, the PDF or the DXF */
  function sidesLit() {
    var at = String((ST.panel || {}).at || ''), x = ST.cx; if (!x || !ST.panelOn || !/^(enc|fdu):/.test(at) || at.slice(4) !== x.id || !document.querySelector('#pbody .sides')) return [];
    var P = ctx().plan, O = orient(x.id), out = [];
    [['L', x.A], ['R', x.B]].forEach(function (s) {
      var key = s[1], e = O.by[key], parts = ['cab:' + key]; if (!key) return;
      if (e && P && P.adj) for (var i = 0; i + 1 < e.path.length; i++) { var es = (P.adj.get(e.path[i]) || []).filter(function (q) { return q.o === e.path[i + 1]; }), q1 = es.filter(function (q) { return q.c.fid === e.fid; })[0] || es[0]; if (q1 && parts.indexOf('cab:' + q1.c.key) < 0) parts.push('cab:' + q1.c.key); }
      out.push({ det: parts.map(function (q) { return 'fib:' + q.slice(4) + '|'; }) /* (beta 7.57, E2: its fibers' parts start with their cable's own key) */, side: s[0], key: key, at: x.id, hole: tagOf(x.id, key), tag: e ? e.tag : '', color: cabCol(key), parts: parts, words: (s[0] === 'L' ? 'Left' : 'Right') + ' (' + tagOf(x.id, key) + '): ' + endName(key, x.id, true) + ' ' + leadOf(x.id, key).txt });
    });
    return out;
  }

  /** (beta 8.0, the owner, photo 4) The other cable ends of the closure whose page is open: their letters stand on the drawing too. */
  function othersLit() {
    if (!sidesLit().length) return []; var x = ST.cx, O = orient(x.id); return O.list.filter(function (e) { return e.key !== x.A && e.key !== x.B; }).map(function (e) { return { det: ['fib:' + e.key + '|'], side: '', key: e.key, at: x.id, hole: tagOf(x.id, e.key), tag: e.tag, color: cabCol(e.key), parts: ['cab:' + e.key], words: tagOf(x.id, e.key) + ': ' + endName(e.key, x.id, true) + ' ' + leadOf(x.id, e.key).txt }; });
  }
  /* (stage 33, item 101) the two sides: each a list of its cable ends (A, B, C …, where each leads), the other's end swaps them */
  function sidesHtml(id, S, x) {
    var ks = orient(id).list.map(function (e) { return e.key; }).filter(function (k) { return S.ends.indexOf(k) >= 0; }); S.ends.forEach(function (k) { if (ks.indexOf(k) < 0) ks.push(k); });
    var one = function (sd, now) { return '<span class="chips ddrow sdsel ' + sd + '" data-dd="' + (sd === 'L' ? 'Left' : 'Right') + ' side">' + ks.map(function (k) { var L = leadOf(id, k), w = (L.tag ? L.tag + ' · ' : '') + endName(k, id, true);
      return '<button type="button" class="chip sm" data-cx="side' + sd + '" data-v="' + esc(k) + '" aria-pressed="' + (k === now) + '" data-ddtx="' + esc(w + ' ' + L.txt) + '" style="--cc:' + cabCol(k) + '">' + esc(w) + ' <small>' + esc(L.txt) + '</small></button>'; }).join('') + '</span>'; };
    return '<div class="sides">' + one('L', x.A) + '<button type="button" class="ib sw" data-cx="swap" title="Swap the two sides" aria-label="Swap the two sides">⇆</button>' + one('R', x.B) + '</div>';
  }

  /* ---------- the face: the base of a dome closure (the owner's photo): the main's oval port (two holes, in and out), the round ports ---------- */
  function faceSVG(id, S, x) {
    var W = 360, H = 206, cx = 180, cy = 102, R = 76, o = ['<svg id="cxFace" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="The closure\'s cable entry">'];
    o.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" class="fbase"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (R - 10) + '" class="fring"/>');
    var M = S.main, others = S.ends.filter(function (k) { return !M || M.ends.indexOf(k) < 0; }), pos = {}, used = {};
    /* the main: its oval port at the foot, its holes left (in) and right (out) */
    var ox = cx, oy = cy + 42; o.push('<ellipse cx="' + ox + '" cy="' + oy + '" rx="31" ry="15" class="foval"/>');
    var holes = M ? M.ends.slice() : []; if (holes.length === 2 && (orient(id).by[holes[1]] || {}).role === 'A') holes.reverse(); /* (demo 7, item 37) A's hole on the left, as on the single line */
    [[-14, holes[0]], [14, holes[1]]].forEach(function (h) { var k = h[1]; pos[k || 'none' + h[0]] = [ox + h[0], oy];
      o.push(k ? port(k, ox + h[0], oy, 10, true) : '<circle cx="' + (ox + h[0]) + '" cy="' + oy + '" r="10" class="fhole free"/>'); });
    /* the round ports around the top: each other cable, then the free ones */
    var N = Math.max(5, others.length + 1), slots = []; for (var i = 0; i < N; i++) { var a = Math.PI * (1.08 + 0.84 * (i / (N - 1))); slots.push([cx + 48 * Math.cos(a), cy + 48 * Math.sin(a) + 6]); }
    others.forEach(function (k, i) { pos[k] = slots[i]; o.push(port(k, slots[i][0], slots[i][1], 12, false)); });
    for (var f = others.length; f < N; f++) o.push('<g class="fport free" data-cx="freeport" role="button" tabindex="0" aria-label="A free port: add an existing cable"><circle cx="' + slots[f][0].toFixed(1) + '" cy="' + slots[f][1].toFixed(1) + '" r="9"/><text x="' + slots[f][0].toFixed(1) + '" y="' + (slots[f][1] + 3).toFixed(1) + '">+</text></g>');
    /* inside: what joins which (a line per pair of ends, its count), the main's express through the oval */
    var pairs = {}; S.joins.forEach(function (j) { var g = [j.a.k, j.b.k].sort().join('~'); (pairs[g] = pairs[g] || []).push(j); });
    var lines = [], tl = [];
    Object.keys(pairs).forEach(function (g) { var ks = g.split('~'), P1 = pos[ks[0]], P2 = pos[ks[1]]; if (!P1 || !P2) return; var js = pairs[g], cn = connOfJoin(js[0]), col = cn ? cn.color : '#868e96';
      var mx = (P1[0] + P2[0]) / 2, my = (P1[1] + P2[1]) / 2, qx = mx + (cx - mx) * 0.5, qy = my + (cy - my) * 0.5 - 6;
      /* (demo 3) two counts in the same place: the next one a line lower */
      while (tl.some(function (t) { return Math.abs(t[0] - qx) < 18 && Math.abs(t[1] - qy) < 11; })) qy += 11; tl.push([qx, qy]);
      lines.push('<path d="M' + P1[0].toFixed(1) + ' ' + P1[1].toFixed(1) + ' Q' + qx.toFixed(1) + ' ' + qy.toFixed(1) + ' ' + P2[0].toFixed(1) + ' ' + P2[1].toFixed(1) + '" class="fjoin" stroke="' + col + '"' + (cn ? '' : ' stroke-dasharray="4 3"') + '/>' +
        '<text x="' + qx.toFixed(1) + '" y="' + (qy - 2).toFixed(1) + '" class="fcount">' + js.length + 'F</text>'); });
    if (M && M.ends.length === 2) lines.push('<path d="M' + (ox - 15) + ' ' + oy + ' Q' + ox + ' ' + (oy - 26) + ' ' + (ox + 15) + ' ' + oy + '" class="fexp"/><text x="' + ox + '" y="' + (oy - 22) + '" class="fcount ex">' + S.express.length + ' express</text>');
    o.splice(3, 0, lines.join(''));
    /* (demo 3) its splices of its size (a hybrid closure takes as many as its size; fibers passing through uncut not counted) */
    var lim = window.UIenc.limit(id), nj = S.joins.length;
    o.push('<text x="' + cx + '" y="15" text-anchor="middle" class="fcnt' + (lim && nj > lim ? ' over' : '') + '" id="cxCount">' + nj + ' of ' + (lim || '?') + ' splices</text>');
    o.push('</svg>');
    return o.join('');
    function port(k, px, py, r, main) {
      var p = pcOf(k), ex = p && p.status === 'existing', side = x.A === k ? 'A' : x.B === k ? 'B' : '', far = farOf(k, id), lab = endName(k, id, true), left = px < cx;
      /* (its words outside the closure's base, a thin line to its port, as on a drawing) */
      var lx = left ? cx - R - 4 : cx + R + 4, ly = main ? py + 4 : py, an = left ? 'end' : 'start', key = (left ? 'L' : 'R') + Math.round(ly / 22);
      while (used[key]) { ly += 22; key = (left ? 'L' : 'R') + Math.round(ly / 22); } used[key] = 1;
      return '<g class="fport' + (ex ? ' ex' : ' nw') + (side ? ' on' : '') + '" data-cx="port" data-v="' + esc(k) + '" role="button" tabindex="0" aria-label="' + esc(endName(k, id)) + '">' +
        '<path d="M' + (px + (left ? -r : r)).toFixed(1) + ' ' + py.toFixed(1) + ' L' + (lx + (left ? 2 : -2)).toFixed(1) + ' ' + (ly - 3).toFixed(1) + '" class="flead"/><circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="' + r + '"/>' +
        '<text x="' + px.toFixed(1) + '" y="' + (py + 3.5).toFixed(1) + '" class="fsz">' + esc(tagOf(id, k) || p.size) + '</text>' +
        '<text x="' + lx.toFixed(1) + '" y="' + (ly - 1).toFixed(1) + '" text-anchor="' + an + '" class="flab">' + esc(cut(lab, 17)) + '</text><text x="' + lx.toFixed(1) + '" y="' + (ly + 9).toFixed(1) + '" text-anchor="' + an + '" class="flab2">' + esc(cut(p.size + 'C → ' + nm(far) + (main ? ' · main' : ''), 21)) + '</text></g>';
    }
  }

  /* ---------- the two ends side by side: buffers down each side, fibers in the colour order, the joins across ---------- */
  function fstate(S, k, f, live) {
    var j = S.idx.get(JC.ekey(k, f)); if (j) { var o2 = j.a.k === k && j.a.f === f ? j.b : j.a; return { j: j, o: o2 }; }
    var mk = markOf(S.id, k, f), iu = mk === 'broken' && ST.A.fmark[S.id][k][f] === 'inuse'; if (mk && !live.has(f) && !(iu && bldOf(k, f))) return { mark: mk }; /* (stage 38, item 145: marked broken or spare here) */
    var onM = S.main && S.main.ends.length === 2 && S.main.ends.indexOf(k) >= 0, fc = onM && S.fcut && S.fcut.has(f);
    if (live.has(f) && !fc) return { live: true }; /* (item 59: a main fiber cut by a join found here no longer passes: cut, free) */
    if (onM) return S.cut.has(f) ? { cut: true, fc: fc } : { ex: true, bld: bldOf(k, f) };
    return {};
  }
  /* (stage 29, item 75, the owner: "shows F14-15 is used, can you put red color to signal that it will be used as propose fiber to use by this
     new build?") the connection of this build that runs on fiber f of a cable end (null: none): an express fiber it uses is this build's */
  /* (stage 38, item 145) a fiber of a cable end marked broken or spare at this closure (A.fmark { closure: { cable end: { fiber: mark } } }; [E70]) */
  function markOf(id, k, f) { var m = ST.A.fmark && ST.A.fmark[id] && ST.A.fmark[id][k]; return m && window.GeFibMark.isBrk(m[f]) ? 'broken' : (m && m[f] === 'spare' && 'spare') || ''; }
  /* (beta 8.2) what is known of a fiber from elsewhere too: its port at the ODF in reserve or broken, tagged broken at its other end: { st, say, own } or null */
  function seenOf(k, f) { var J = Jn(); return (J && J.marks && J.marks[JC.ekey(k, f)]) || null; }
  function bldOf(k, f) { var cs = ST.connBy || {}; for (var id in cs) { var c = cs[id]; if (c && (c.pieces || []).some(function (p) { return p.k === k && (p.list || []).indexOf(f) >= 0; })) return c; } return null; }
  var liveOf = function (k) { var ci = (ctx().baseInfo || {})[k]; return new Set(ci ? ci.live.concat(ci.liveAtFdu || []) : []); };
  function layout(S, x, k, sd) {
    var p = pcOf(k), size = p.size, fpt = p.fpt || 12, nT = Math.ceil(size / fpt), key = S.id + '|' + k, op = (ST.splOpen = ST.splOpen || {})[key], y = 2, pos = {}, rows = [], live = liveOf(k), x0 = sd === 'L' ? 0 : G.W - G.col;
    if (!op) { op = {}; S.joins.forEach(function (j) { [j.a, j.b].forEach(function (e) { if (e.k === k) op[Math.ceil(e.f / fpt)] = 1; }); });
      if (!Object.keys(op).length) for (var t0 = 1; t0 <= nT; t0++) { var fr0 = 0; for (var q = (t0 - 1) * fpt + 1; q <= Math.min(size, t0 * fpt); q++) if (!live.has(q)) fr0++; if (fr0) { op[t0] = 1; break; } }
      if (nT <= 1) op[1] = 1; ST.splOpen[key] = op; }
    for (var t = 1; t <= nT; t++) {
      var f0 = (t - 1) * fpt + 1, f1 = Math.min(size, t * fpt), hy = y, nj = 0, nl = 0, ne = 0, nf = 0;
      var nb = 0, nk = { broken: 0, spare: 0 }; for (var f = f0; f <= f1; f++) { var s = fstate(S, k, f, live); if (s.j && s.j.found) nf++; else if (s.j) nj++; else if (s.mark) nk[s.mark]++; else if (s.live) nl++; else if (s.ex) { ne++; if (s.bld) nb++; } }
      var mkw = [nk.broken ? nk.broken + ' broken' : '', nk.spare ? nk.spare + ' spare' : ''].filter(Boolean).join(' · '); /* (item 145) */
      rows.push({ t: t, y: hy, f0: f0, f1: f1, open: !!op[t], nb: nb, sum: [[nj ? nj + ' spliced' : '', nf ? nf + ' as found' : ''].filter(Boolean).join(' · ') || (nl ? nl + ' in use' : ne ? (nb ? nb + ' this build' + (ne > nb ? ' · ' + (ne - nb) + ' express' : '') : ne + ' express') : (f1 - f0 + 1 - nk.broken - nk.spare > 0 ? (f1 - f0 + 1 - nk.broken - nk.spare) + ' free' : '')), mkw].filter(Boolean).join(' · ') });
      /* (stage 33, item 100) its head on two lines when it is wider than its column (its numbers and what they do under its colour) */
      var rw = rows[rows.length - 1], nT0 = cap1(TIA(t).name) + (t > 12 ? ' ' + t : ''); rw.nmT = nT0; rw.two = tw((op[t] ? '▾ ' : '▸ ') + nT0 + ' ', fnt(700, 10.5)) + tw('F' + f0 + '-' + f1 + ' · ' + rw.sum, fnt(500, 9.5)) > G.col - 18; rw.hh = G.hdr + (rw.two ? 11 : 0);
      y += rw.hh;
      if (op[t]) for (f = f0; f <= f1; f++) { pos[f] = y + G.row / 2; y += G.row; } else for (f = f0; f <= f1; f++) pos[f] = hy + rw.hh / 2;
      rows[rows.length - 1].y1 = y; y += 3;
    }
    return { k: k, p: p, rows: rows, pos: pos, h: y, x0: x0, dx: sd === 'L' ? G.col - 8 : G.W - G.col + 8, sd: sd, live: live, fpt: fpt };
  }
  /* (demo 5, the owner: "i can only see the red connections but the violet is not. i want to see both ... just make it a little transparent so
     that the current selected cable is not covered overwhelmingly") every splice of the two open ends: to the other side in full, to any other
     cable end faded, to that end's own column (only its spliced fibers) under the right one; a tap on a faded one brings that end in on the right */
  function extras(S, x, R) {
    var byE = {}, order = S.ends.slice();
    S.joins.forEach(function (j) {
      if ((j.a.k === x.A && j.b.k === x.B) || (j.a.k === x.B && j.b.k === x.A)) return;
      [[j.a, j.b], [j.b, j.a]].forEach(function (q) { var me = q[0], ot = q[1]; if ((me.k === x.A || me.k === x.B) && ot.k !== x.A && ot.k !== x.B) (byE[ot.k] = byE[ot.k] || []).push({ j: j, me: me, ot: ot }); });
    });
    var y0 = R.h + 12, X = [];
    order.filter(function (k) { return byE[k]; }).forEach(function (k) {
      var list = byE[k].sort(function (a, b) { return a.ot.f - b.ot.f; }), col = { k: k, y: y0, pos: {}, list: list }, y = y0 + G.hdr + 12;
      list.forEach(function (q) { if (col.pos[q.ot.f] == null) { col.pos[q.ot.f] = y + G.row / 2; y += G.row; } });
      col.y1 = y + 2; y0 = y + 12; X.push(col);
    });
    return { X: X, h: y0 };
  }
  /* (stage 33, item 100, the owner: "edit details pane, can you allow user to adjust the size as needed?") the diagram as wide as the panel lets it
     (its words at their own size, never under 360 wide, the columns wider with it): a wider panel shows more of each row's words */
  function fitW() { var b = $('splBox') || $('pbody'), w = b ? b.clientWidth - (b.id === 'pbody' ? 28 : 0) : 0; G.W = Math.round(Math.max(360, Math.min(760, w || 360))); G.col = Math.round((G.W - 80) / 2); }
  function pairSVG(S, x) {
    fitW(); var L = layout(S, x, x.A, 'L'), R = layout(S, x, x.B, 'R'), E = extras(S, x, R), H = Math.max(L.h, E.X.length ? E.h : R.h) + 4;
    var o = ['<svg id="splSvg" viewBox="0 0 ' + G.W + ' ' + H + '" role="img" aria-label="The fibers of the two cable ends' + (E.X.length ? ', and the splices to ' + E.X.length + ' other cable end' + (E.X.length > 1 ? 's' : '') + ' (faded)' : '') + '">'];
    var xr = G.W - G.col, rdx = R.dx;
    /* the faded ones first (under), their columns, then the pair in full (on top) */
    var fc = [];
    E.X.forEach(function (col) { col.list.forEach(function (q) {
      var cn = connOfJoin(q.j), c = cn ? cn.color : '#868e96', y2 = col.pos[q.ot.f], d;
      if (q.me.k === x.A) { var y1 = L.pos[q.me.f], mx = (L.dx + rdx) / 2; d = 'M' + L.dx + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + rdx + ' ' + y2; }
      else { var yb = R.pos[q.me.f], bl = Math.min(74, 20 + Math.abs(y2 - yb) * 0.14); d = 'M' + rdx + ' ' + yb + ' C' + (rdx - bl) + ' ' + yb + ' ' + (rdx - bl) + ' ' + y2 + ' ' + rdx + ' ' + y2; }
      fc.push('<path class="xjoin" data-cx="bring" data-v="' + esc(col.k) + '" d="' + d + '" stroke="' + c + '"' + (q.j.st === 'future' ? ' stroke-dasharray="2 3"' : q.j.st === 'planned' ? ' stroke-dasharray="6 3"' : '') + '><title>' + esc(endName(q.me.k, S.id, true) + ' F' + q.me.f + ' ⇄ ' + endName(q.ot.k, S.id, true) + ' F' + q.ot.f + (cn ? ' · ' + cn.label : '') + ': tap to bring it in on the right') + '</title></path>');
    }); });
    if (fc.length) o.push('<g class="xj" opacity=".38">' + fc.join('') + '</g>');
    E.X.forEach(function (col) {
      var k = col.k, p = pcOf(k), nm1 = endName(k, S.id, true), far = nm(farOf(k, S.id)), g = ['<g class="xcol" data-cx="bring" data-v="' + esc(k) + '" role="button" tabindex="0" aria-label="' + esc(nm1 + ' → ' + far + ': ' + col.list.length + ' splice' + (col.list.length > 1 ? 's' : '') + ' to the open ends. Bring it in on the right') + '" opacity=".5">'];
      g.push('<rect x="' + xr + '" y="' + col.y + '" width="' + G.col + '" height="' + (col.y1 - col.y) + '" rx="6" fill="#f1f3f5" stroke="#868e96" stroke-dasharray="3 2"/>');
      g.push('<text x="' + (xr + 8) + '" y="' + (col.y + 14) + '" class="th">' + esc(cut(nm1, 21)) + '</text><text x="' + (xr + 8) + '" y="' + (col.y + 27) + '" class="th tm">→ ' + esc(cut(far + (S.main && S.main.ends.indexOf(k) >= 0 ? ' · main' : ''), 20)) + '</text>');
      Object.keys(col.pos).forEach(function (f0) { var f = +f0, y = col.pos[f], c = SP.fiberColor(f, (p && p.fpt) || 12).fiber, q = col.list.filter(function (z) { return z.ot.f === f; })[0], cn = connOfJoin(q.j);
        g.push('<circle cx="' + rdx + '" cy="' + y + '" r="' + G.r + '" fill="' + c.rgb + '" stroke="#444" stroke-width=".7"/><text x="' + (rdx + 10) + '" y="' + (y + 3.6) + '" class="fn">F' + f + ' <tspan class="tm">' + c.ab + ' · ' + esc(cn ? cn.label.replace('Connection ', 'conn ') : '← ' + (q.me.k === x.A ? 'left' : 'right') + ' F' + q.me.f) + '</tspan></text>'); });
      o.push(g.join('') + '</g>');
    });
    /* (demo 6, item 22; item 72, the owner: "must be the same splicing animation or design vs what is on the new splicing") the main's two
       ends side by side, each fiber passing uncut drawn as the splices are, a curve from its dot to its dot, in the existing style: in use
       (live) solid blue, express (unused) light blue, one this build uses red (item 75); a straight splice its fiber's colour with a splice
       mark (below, with the splices); a folded buffer one curved band and how many */
    var mainPair = S.main && S.main.ends.length === 2 && S.main.ends.indexOf(x.A) >= 0 && S.main.ends.indexOf(x.B) >= 0;
    if (mainPair) {
      var pt = [], mxp = (L.dx + R.dx) / 2, cv = function (y1, y2) { return 'M' + L.dx + ' ' + y1 + ' C' + mxp + ' ' + y1 + ' ' + mxp + ' ' + y2 + ' ' + R.dx + ' ' + y2; };
      L.rows.forEach(function (rL, i) {
        var rR = R.rows[i]; if (!rR) return; var nP = 0, nL = 0, nS = 0, nF = 0, nB = 0;
        for (var f = rL.f0; f <= rL.f1; f++) {
          var jA = S.idx.get(JC.ekey(x.A, f)), jB = S.idx.get(JC.ekey(x.B, f)), lv = L.live.has(f) || R.live.has(f), bd = !lv && (bldOf(x.A, f) || bldOf(x.B, f));
          if (jA && jA === jB) { nS++; continue; } if (jA && jA.found) nF++; if (jA || jB || S.cut.has(f)) continue; if (lv) nL++; else if (bd) nB++; else nP++;
          var tc0 = x.trace && x.trace.keys[JC.ekey(x.A, f)] ? ' trc' : '';
          if (rL.open && rR.open) pt.push('<path class="pthru' + (lv ? ' live' : bd ? ' bld' : '') + tc0 + '" d="' + cv(L.pos[f], R.pos[f]) + '"><title>F' + f + (lv ? ': in use (live), passes through uncut' : bd ? ': passes through uncut, used by this build (' + esc(bd.label || 'a connection') + ')' : ': express, passes through uncut') + '</title></path>');
        }
        if ((!rL.open || !rR.open) && nP + nL + nS + nF + nB) {
          var yl = rL.open ? (L.pos[rL.f0] + L.pos[rL.f1]) / 2 : rL.y + rL.hh / 2, yr = rR.open ? (R.pos[rR.f0] + R.pos[rR.f1]) / 2 : rR.y + rR.hh / 2, tc = TIA(rL.t);
          var wl = [nS ? nS + ' straight' : '', nB ? nB + ' this build' : '', nP ? nP + ' express' : '', nL ? nL + ' in use' : '', nF ? nF + ' as found' : ''].filter(Boolean), w = wl.join(' · '), ty = (yl + yr) / 2 + (i === 0 ? 12 : -4 - (wl.length - 1) * 10);
          pt.push('<g class="pband' + (nB ? ' bld' : nL && !nP ? ' live' : '') + '"><path d="' + cv(yl, yr) + '" stroke="' + tc.rgb + '"/><path class="pbc" d="' + cv(yl, yr) + '"/><text x="' + mxp + '" y="' + ty + '" text-anchor="middle">' + wl.map(function (q, n) { return '<tspan x="' + mxp + '"' + (n ? ' dy="10"' : '') + '>' + esc(q) + '</tspan>'; }).join('') + '</text><title>' + esc(cap1(tc.name) + ' buffer F' + rL.f0 + '-' + rL.f1 + ': ' + w) + '</title></g>');
        }
      });
      if (pt.length) o.push('<g class="pts">' + pt.join('') + '</g>');
    }
    /* the connection being set (or the splice picked): a translucent band under its curves (demo 5: 45%, thinner) */
    var hl = [];
    S.joins.forEach(function (j) {
      var a = j.a.k === x.A && j.b.k === x.B ? j.a : j.b.k === x.A && j.a.k === x.B ? j.b : null; if (!a) return; var b = a === j.a ? j.b : j.a;
      var cn = connOfJoin(j), col = cn ? cn.color : '#868e96', y1 = L.pos[a.f], y2 = R.pos[b.f], mx = (L.dx + R.dx) / 2, on = x.sel === j.id, fo = cn && ST.focusConn === cn.id, d = 'M' + L.dx + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + R.dx + ' ' + y2;
      if (on || fo) hl.push('<path class="hlu' + (on ? ' on' : '') + '" d="' + d + '" stroke="' + col + '"/>');
      if (mainPair && a.f === b.f && y1 === y2) { var fcol = SP.fiberColor(a.f, L.fpt).fiber.rgb;
        o.push('<g class="jstr' + (on ? ' on' : '') + '" data-cx="jsel" data-v="' + esc(j.id) + '"><path class="jsu" d="' + d + '"/><path class="join" d="' + d + '" stroke="' + fcol + '" stroke-width="2"' + (j.st === 'future' ? ' stroke-dasharray="2 3"' : j.st === 'planned' ? ' stroke-dasharray="6 3"' : '') + '/><circle cx="' + mx + '" cy="' + y1 + '" r="3.4" fill="' + (cn ? col : '#fff') + '" stroke="#333" stroke-width="1"/><title>F' + a.f + ' straight spliced' + (cn ? ' · ' + esc(cn.label) : '') + '</title></g>'); return; }
      o.push('<path class="join' + (on ? ' on' : '') + '" data-cx="jsel" data-v="' + esc(j.id) + '" d="' + d + '" stroke="' + col + '" stroke-width="2"' + (j.st === 'future' ? ' stroke-dasharray="2 3"' : j.st === 'planned' ? ' stroke-dasharray="6 3"' : '') + '/>');
    });
    if (hl.length) { var at0 = o.length - S.joins.filter(function (j) { return (j.a.k === x.A && j.b.k === x.B) || (j.b.k === x.A && j.a.k === x.B); }).length; o.splice(at0, 0, '<g class="hlg">' + hl.join('') + '</g>'); }
    /* (item 59) the joins found here, as they are: existing (in use), solid, crossing where they are not straight; a tap selects one */
    (S.found || []).forEach(function (j) {
      var a = j.a.k === x.A && j.b.k === x.B ? j.a : j.b.k === x.A && j.a.k === x.B ? j.b : null; if (!a) return; var b = a === j.a ? j.b : j.a;
      var cn = connOfJoin(j), y1 = L.pos[a.f], y2 = R.pos[b.f], mx = (L.dx + R.dx) / 2, on = x.sel === j.id, d = 'M' + L.dx + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + R.dx + ' ' + y2;
      o.push('<g class="jfound' + (on ? ' on' : '') + (x.trace && x.trace.keys[JC.ekey(a.k, a.f)] ? ' trc' : '') + '" data-cx="jsel" data-v="' + esc(j.id) + '"><path class="jfu" d="' + d + '"/><path class="join' + (cn ? '' : ' fnd') + (on ? ' on' : '') + '" d="' + d + '"' + (cn ? ' stroke="' + cn.color + '"' : '') + ' stroke-width="1.8"/>' + (y1 === y2 ? '<circle class="fmk" cx="' + mx + '" cy="' + y1 + '" r="3.4"' + (cn ? ' fill="' + cn.color + '"' : '') + '/>' : '') + '<title>F' + a.f + ' ⇄ F' + b.f + ': joined as found (an existing join, in use; not a splice of this work)' + (cn ? ' · ' + esc(cn.label) : '') + '</title></g>');
    });
    [L, R].forEach(function (Ls) { o.push(sideSVG(S, x, Ls)); });
    o.push('<line id="splRub" x1="0" y1="0" x2="0" y2="0" stroke="#1c7ed6" stroke-width="2" stroke-dasharray="4 3" visibility="hidden"/></svg>');
    return o.join('');
  }
  function sideSVG(S, x, Ls) {
    var o = [], sd = Ls.sd, x0 = Ls.x0, k = Ls.k, R = sd === 'R', onM = S.main && S.main.ends.length === 2 && S.main.ends.indexOf(k) >= 0, fl = ST.flashSpl && ST.flashSpl.k === k ? ST.flashSpl.f : [], pk = x.pick && x.pick.k === k ? x.pick.f : null, other = R ? x.A : x.B;
    Ls.rows.forEach(function (r) {
      var tc = TIA(r.t), tx = R ? x0 + 8 : x0 + 14, nmT = r.nmT, hd = (r.open ? '▾ ' : '▸ ') + nmT + ' ', fs = fnt(500, 9.5), sm = 'F' + r.f0 + '-' + r.f1 + ' · ' + r.sum;
      var mp = 0; if (x.ms) for (var fq = r.f0; fq <= r.f1; fq++) if (x.ms.set[msK(k, fq)]) mp++; /* (item 145: its fibers picked, all or some) */
      o.push('<g class="tb' + (mp ? (mp === r.f1 - r.f0 + 1 ? ' ms' : ' msp') : '') + '" data-cx="tube" data-k="' + esc(k) + '" data-v="' + r.t + '">' + (mp ? '<title>' + mp + ' of its fibers picked</title>' : '') + '<rect x="' + x0 + '" y="' + r.y + '" width="' + G.col + '" height="' + (r.open ? r.y1 - r.y : r.hh - 2) + '" rx="6" fill="' + tc.rgb + '" fill-opacity=".13" stroke="' + tc.rgb + '" stroke-opacity=".55"/>' +
        '<rect x="' + (R ? x0 + G.col - 6 : x0) + '" y="' + r.y + '" width="6" height="' + (r.open ? r.y1 - r.y : r.hh - 2) + '" rx="3" fill="' + tc.rgb + '" stroke="#555" stroke-width=".4"/>' +
        /* (item 100: wider than its column: its numbers and what they do on a second line, still kept inside it) */
        (r.two ? '<text x="' + tx + '" y="' + (r.y + 14) + '" class="th">' + esc(hd) + '<tspan class="tm">' + esc(fitIn(G.col - 18 - tw(hd, fnt(700, 10.5)), fs, 'F' + r.f0 + '-' + r.f1)) + '</tspan></text><text x="' + (tx + 10) + '" y="' + (r.y + 25) + '" class="th tm">' + esc(fitIn(G.col - 28, fs, r.sum)) + '<title>' + esc(nmT + ' ' + sm) + '</title></text></g>'
          : '<text x="' + tx + '" y="' + (r.y + 14) + '" class="th">' + esc(hd) + '<tspan class="tm">' + esc(sm) + '</tspan></text></g>'));
      if (!r.open) return;
      for (var f = r.f0; f <= r.f1; f++) {
        var y = Ls.pos[f], c = SP.fiberColor(f, Ls.fpt).fiber, s = fstate(S, k, f, Ls.live), dx = Ls.dx, cn = s.j ? connOfJoin(s.j) : null, here = s.j && s.o.k === other, ring = s.j ? (cn ? cn.color : s.j.found ? 'ex' : '#868e96') : s.live && onM ? 'ex' : null;
        var word = s.mark ? s.mark : s.live ? 'in use' : s.ex ? (s.bld ? 'this build' : 'express') : s.cut ? 'cut, free' : s.j && s.j.found ? (here ? 'as found' : 'found → ' + endName(s.o.k, S.id, true) + ' F' + s.o.f) : s.j ? (here ? (cn ? cn.label.replace('Connection ', 'conn ') : s.j.str ? 'straight' : STN[s.j.st].toLowerCase()) : '→ ' + endName(s.o.k, S.id, true) + ' F' + s.o.f) : '';
        var sn = s.mark ? null : seenOf(k, f); if (sn) word = (sn.st === 'reserve' ? 'reserved' : sn.st === 'broken' ? 'broken' : 'spare') + (word ? ' · ' + word : ''); /* ((beta 8.2) its port at the ODF, or its other end) */
        /* (item 100: kept inside its column: the far cable's name shortened, its fiber kept; the whole on a hover) */
        var full = word, far = s.j && !here ? endName(s.o.k, S.id, true) : '', at = far ? word.indexOf(far) : -1;
        if (word) { var fm = fnt(500, 9.5, true), room = G.col - 26 - tw('F' + f + ' ', fnt(600, 10, true)) - tw(c.ab + ' · ', fm);
          word = at >= 0 ? word.slice(0, at) + fitIn(room - tw(word.slice(0, at), fm), fm, far, word.slice(at + far.length)) + word.slice(at + far.length) : fitIn(room, fm, word); }
        if (s.bld) ring = '#d71920'; var thick = here || s.bld || (s.live && onM);
        o.push('<g class="dot' + (s.live ? ' us' : '') + (s.ex ? ' xp' : '') + (s.bld ? ' bld' : '') + (s.j ? ' jd' : '') + (s.mark ? ' mk ' + s.mark : '') + (sn ? ' sn ' + sn.st : '') + (x.ms && x.ms.set[msK(k, f)] ? ' ms' : '') + (x.trace && x.trace.keys[JC.ekey(k, f)] ? ' trc' : '') + '" data-cx="dot" data-k="' + esc(k) + '" data-f="' + f + '" data-side="' + sd + '">' +
          '<rect x="' + (R ? dx - 6 : x0 + 8) + '" y="' + (y - G.row / 2 + 1) + '" width="' + (G.col - 16) + '" height="' + (G.row - 2) + '" fill="transparent"/>' + (sn ? '<rect class="snb" x="' + (R ? dx - 7 : x0 + 9) + '" y="' + (y - G.row / 2 + 1.5) + '" width="' + (G.col - 17) + '" height="' + (G.row - 3) + '" rx="4"><title>' + esc('F' + f + ': ' + sn.say) + '</title></rect>' : '') +
          (pk === f ? '<circle cx="' + dx + '" cy="' + y + '" r="9.5" fill="#ffd43b" fill-opacity=".6" stroke="#e8a400" stroke-width="1.5"/>' : '') +
          (fl.indexOf(f) >= 0 ? '<circle class="bad" cx="' + dx + '" cy="' + y + '" r="9.5"/>' : '') +
          (ring ? '<circle cx="' + dx + '" cy="' + y + '" r="' + (G.r + 2.4) + '" fill="none"' + (ring === 'ex' ? ' class="rgx"' : ' stroke="' + ring + '"') + ' stroke-width="' + (thick ? (s.live ? 1.6 : 2.4) : 1.4) + '"' + (thick ? '' : ' stroke-dasharray="2 1.5"') + '/>' : '') +
          '<circle cx="' + dx + '" cy="' + y + '" r="' + G.r + '" fill="' + c.rgb + '" stroke="#444" stroke-width=".7"' + (s.live ? ' fill-opacity=".28" stroke-dasharray="1.5 1.2"' : s.ex ? ' fill-opacity=".55"' : '') + '/>' +
          (s.live ? '<path d="M' + (dx - 3) + ' ' + (y - 3) + 'l6 6m0 -6l-6 6" stroke="#555" stroke-width="1.1"/>' : '') +
          (s.mark === 'broken' || (sn && sn.st === 'broken') ? '<path class="mkx" d="M' + (dx - 7) + ' ' + (y + 5) + 'L' + (dx + 7) + ' ' + (y - 5) + '"/>' : s.mark === 'spare' ? '<circle class="mks" cx="' + dx + '" cy="' + y + '" r="' + (G.r + 2.6) + '"/>' : '') +
          '<text x="' + (R ? dx + 10 : dx - 10) + '" y="' + (y + 3.6) + '" text-anchor="' + (R ? 'start' : 'end') + '" class="fn' + (s.bld ? ' bld' : s.live || s.ex ? ' us' : '') + '">F' + f + ' <tspan class="tm">' + c.ab + (word ? ' · ' + esc(word) : '') + '</tspan>' + (s.bld ? '<title>F' + f + ': passes uncut, used by this build (' + esc(s.bld.label || 'a connection') + ')</title>' : word !== full ? '<title>F' + f + ' ' + esc(c.ab + ' · ' + full) + '</title>' : '') + '</text></g>');
      }
    });
    return o.join('');
  }

  /* ---------- the panel ---------- */
  function html(id) {
    var P4 = window.UIpanel, cs = cur(id), S = cs.S, x = cs.x, cl = (ctx().plan.closures || []).filter(function (q) { return q.id === id; })[0];
    var h = P4.top(C.encWord(id), esc(C.encKind(id)) + (cl && cl.kind ? ' · ' + esc(cl.kind.toLowerCase()) : '') + ' · ' + S.ends.length + ' cable ends · ' + (S.user ? '<b>changed by you</b>' : 'the app\'s choice'));
    h += window.UIbyp ? window.UIbyp.offerHtml(id) : ''; /* (stage 33, item 101: its type, size and TBF in its details card) */
    Jn().conf.filter(function (q) { return q.at === id && q.kind !== 'port' && q.kind !== 'cef'; }).forEach(function (q) { h += '<div class="msg bad">' + esc(confText(q)) + '</div>'; });
    h += window.UIpanel.cefMsgs(id); /* (stage 36: what its CEF closure did not carry over, with Checked) */
    var ar = C.recOfApp(C.encRec(id, C.ptType(id))); if (ar && ar.aclo) h += '<div class="msg info">Added by the app (Plan style › Automatic closures). Splicing work here makes it yours.</div>'; /* ((beta 7.59)) */
    h += sparesHtml(id);
    if (window.UIbyp && window.UIbyp.isByp(id)) return h + window.UIbyp.html(id);
    if (S.ends.length < 2) return h + '<div class="msg info">One cable ends here: nothing to splice.</div>';
    h += '<div class="sec">Cable Entry' + C.info('Tap one: its cable opens below, on the left or the right. Its letter is the same on the drawing, here and below: A toward the start, B onward, C a branch. + adds an existing cable at a free port.', 'About the cable entry') + '</div><div class="spl face">' + faceSVG(id, S, x) + '</div>';
    return h + body(id);
  }
  /* (demo 4) the splicing itself: a closure's, and a dummy NAP's (it splices like a closure). (demo 5, item 19) kept as they were: the face, the
     fiber columns with their curves; the rest one line each (a tap opens it), the help behind an (i), the key behind Key */
  function body(id) {
    var cs = cur(id), S = cs.S, x = cs.x, h = '';
    if (S.ends.length < 2) return '<div class="msg info tipx">One cable ends here: nothing to splice between cables' + (C.ptType(id) === 'dnap' ? ' (its fibers end on its ports). Add a light cable at an extra port (+ above) to splice to it.' : '.') + '</div>';
    var isM = function (k) { return S.main && S.main.ends.indexOf(k) >= 0; };
    /* (stage 33, item 101, as the owner approved in the demo) its heading (its splices, the express), the two sides as two lists (⇆ swaps
       them), Fibers | Pairs, how many, Auto ▾ (Next free, Same numbers, Back to automatic) and Undo in one row; the diagram as it was */
    var nS = window.UIenc.count(id), nX = S.main && S.express ? S.express.length : 0;
    h += '<div class="wh">Splicing <span class="m">' + nS + ' splice' + (nS === 1 ? '' : 's') + (nX ? ' · ' + nX + ' express' : '') + '</span></div>';
    h += sidesHtml(id, S, x);
    var colHd = function (k, sd) { var L = leadOf(id, k); return '<div class="ch ' + sd + '" style="--cc:' + cabCol(k) + '"><b>' + (L.tag ? '<i class="tg">' + esc(L.tag) + '</i> ' : '') + esc(endName(k, id, true)) + (isM(k) ? ' <small>· main</small>' : '') + '</b><small>' + esc(L.txt) + '</small></div>'; };
    /* (demo 3, the owner: "allow other values as needed.. special case only requires 1 splicing and not in pair") (demo 5: one control, Fibers | Pairs
       and a count chip; its numbers in a menu) */
    var std = [1, 2, 6, 12], oth = std.indexOf(x.n) < 0, pr = x.unit === 'pair', chip = pr ? x.n + (x.n === 1 ? ' pair' : ' pairs') : String(x.n);
    var menu = '<span class="mh">How many at a time</span><span class="menu2">' + std.map(function (n) { return '<button type="button" class="chip sm" data-cx="n" data-v="' + n + '" aria-pressed="' + (x.n === n && !x.other) + '"' + (n === 1 && !pr ? ' title="One splice, not a pair"' : '') + '>' + (n === 1 && !pr ? '1 single' : pr ? n + (n === 1 ? ' pair' : ' pairs') : n) + '</button>'; }).join('') +
      '<button type="button" class="chip sm" data-cx="nother" aria-pressed="' + (oth || !!x.other) + '">' + (oth && !x.other ? 'Other: ' + x.n : 'Other…') + '</button></span>';
    var nf = pr ? x.n + (x.n === 1 ? ' pair' : ' pairs') + ' (' + cnt(x) + ')' : cnt(x) > 1 ? cnt(x) + ' fibers' : '1 fiber';
    var auto = '<span class="ibw"><button type="button" class="chip sm autobtn" data-pop="1" data-menu="1" aria-haspopup="true" aria-expanded="false" title="Splice for you: the next free fibers, the same numbers, or back to the app\'s choice" aria-label="Auto: splice for you">Auto ▾</button><span class="poptx menu" hidden data-w="250"><span class="menu2 col">' +
      '<button type="button" class="mi" data-cx="next" title="The lowest free fibers on each side, ' + cnt(x) + ' at a time">Next free: ' + nf + '</button><button type="button" class="mi" data-cx="same" title="The picked fiber (or the lowest free) to the same number on the other side">Same numbers</button>' +
      '<button type="button" class="mi" data-cx="auto"' + (S.user ? '' : ' disabled') + ' title="Its splices as the app sets them">Back to automatic' + (S.user ? '' : ' <small>the app\'s choice now</small>') + '</button></span></span></span>';
    h += '<div class="chips npair"><span class="lbl tipx">At a time</span><span class="useg" role="group" aria-label="Count in"><button type="button" class="chip sm" data-cx="unit" data-v="fiber" aria-pressed="' + !pr + '">Fibers</button><button type="button" class="chip sm" data-cx="unit" data-v="pair" aria-pressed="' + pr + '">Pairs</button></span>' +
      '<span class="ibw"><button type="button" class="chip sm cntchip" id="nChip" data-pop="1" data-menu="1" aria-haspopup="true" aria-expanded="false" title="How many at a time: 1, 2, 6, 12 or any number" aria-label="How many at a time: ' + esc(chip) + '">' + esc(chip) + ' ▾</button><span class="poptx menu" hidden>' + menu + '</span></span>' +
      (x.other ? '<span class="nother"><input type="number" id="nOther" min="1" max="144" step="1" inputmode="numeric" value="' + (oth ? x.n : 3) + '" aria-label="How many at a time"><button type="button" class="btn sm" data-cx="nset" data-ok title="OK (Enter)">OK</button></span>' : '') + '<span class="nsum tipx" id="nSum">= ' + cnt(x) + (cnt(x) === 1 ? ' fiber' : ' fibers') + '</span>' + auto + '<button type="button" class="chip sm" data-cx="undo" title="Undo the last change (Ctrl+Z)">Undo</button></div>';
    if (!ST.viewOnly) h += msTop(id, S, x); /* (stage 38, item 145) */
    var key = '<span class="spllg"><span><i class="d"></i>free</span><span><i class="d xp"></i>express (main, uncut)</span><span><i class="d lg"></i>spliced</span><span><i class="d us"></i>in use (tap it, then the fiber it is joined to: as found)</span><span><i class="ln fdj"></i>joined as found (existing, in use; a splice mark when straight)</span><span><i class="d pk"></i>picked</span><span><i class="ln"></i>a splice (dashed: planned)</span><span><i class="ln fd"></i>to another cable end (faded): tap it to bring that end in</span>' + (S.main && S.main.ends.length === 2 && S.main.ends.indexOf(x.A) >= 0 && S.main.ends.indexOf(x.B) >= 0 ? '<span><i class="ln pl"></i>in use (live), passing uncut</span><span><i class="ln pt"></i>express: passes uncut, unused</span><span><i class="ln pr"></i>passes uncut, used by this build</span><span><i class="ln ps"><b></b></i>straight spliced: its fiber\'s colour, a splice mark</span><span><i class="ln pb"></i>a folded buffer: one curved band, how many</span>' : '') + '</span>';
    h += '<div class="splbar"><span class="lbl">Left ⇄ Right</span><span class="sp"></span>' + (x.pick ? '' : C.info(tipOf(S, x), 'How to splice', { id: 'splTip' })) + C.info(key, 'Key: what the dots and lines mean', { txt: 'Key', cls: 'key' }) + '</div>' +
      '<div class="splcols">' + colHd(x.A, 'L') + colHd(x.B, 'R') + '</div>';
    h += '<div class="spl' + (x.ms && x.ms.on ? ' mson' : '') + '" id="splBox">' + pairSVG(S, x) + '</div>';
    /* (beta 8.2, the owner: "clicking ... ports move the screen ... do this update to all elements with ports") what to do next floats at the foot of the page: above the fibers it pushed them down under the finger */
    if (x.pick) h += '<p class="spltip fl" id="splTip">' + tipOf(S, x) + tagBtn(id, x.pick) + ((pcOf(x.pick.k) || {}).status === 'existing' ? ' ' + trBtn(x.pick.k, x.pick.f) : '') + '</p>';
    if (x.ms && x.ms.on && !ST.viewOnly) h += msBar(id, S, x);
    if (x.trace) h += '<div class="trcbar" role="status"><b>Where it ends</b><span>' + esc(x.trace.say) + '</span><small>The moving blue dash on the drawing; its line here moves too.</small><div class="btnrow"><button type="button" class="btn sm" data-cx="trstop">Stop</button></div></div>';
    if (x.sel) h += selBar(S, x); if (window.UIfib) h += window.UIfib.rows(id);
    h += foundHtml(id, S, x);
    var mn = mainHtml(id, S, true); if (mn && mn.no) h += mn.no; /* (the main through here: in its details card; its warning here too) */
    h += tableHtml(id, S);
    return h;
  }
  /* (Beta 7.35, item 59, the owner: "allow to re arrange fiber splicing on the in use or active fibers ... to correct record vs actual") the
     joins found here, buffer by buffer, each buffer (or the whole cable) back to straight with one button */
  var bufOf = function (k, f) { var p = pcOf(k); return Math.ceil(f / ((p && p.fpt) || 12)); };
  function foundHtml(id, S, x) {
    var F = S.found || []; if (!F.length) return '';
    var g = {}, ord = [];
    F.forEach(function (j) { var a = j.a.k === x.B || (j.b.k === x.A) ? j.b : j.a, b = a === j.a ? j.b : j.a, t = bufOf(a.k, a.f), key = a.k + '|' + t; if (!g[key]) { g[key] = { k: a.k, t: t, L: [] }; ord.push(key); } g[key].L.push([a, b]); });
    var h = ord.map(function (key) { var q = g[key], tc = TIA(q.t), p = pcOf(q.k) || {}, fpt = p.fpt || 12;
      q.L.sort(function (u, v) { return u[0].f - v[0].f; });
      return '<div class="srow fnd" role="row"><span class="legdot" style="--lc:' + tc.rgb + '"></span><span class="tx"><b>' + esc(cap1(tc.name)) + ' buffer F' + ((q.t - 1) * fpt + 1) + '-' + Math.min(p.size || 0, q.t * fpt) + ' · ' + esc(endName(q.k, id, true)) + '</b><small class="mono">' + esc(q.L.map(function (z) { return 'F' + z[0].f + '→F' + z[1].f; }).join(', ')) + '</small></span>' +
        '<button type="button" class="btn sm" data-cx="fbuf" data-k="' + esc(q.k) + '" data-v="' + q.t + '" title="Its joins found taken out: the fibers pass as recorded again">Straight again</button></div>'; }).join('');
    var ks = []; F.forEach(function (j) { [j.a.k, j.b.k].forEach(function (k) { if (ks.indexOf(k) < 0) ks.push(k); }); });
    var all = ks.filter(function (k) { return S.main && S.main.ends.indexOf(k) >= 0; })[0] || ks[0];
    h += '<div class="btnrow"><button type="button" class="btn sm ghost" data-cx="fall" data-k="' + esc(all) + '">Straight again: the whole cable</button></div>';
    return C.fold('e.found', 'Joined as found', F.length + ' join' + (F.length > 1 ? 's' : '') + ' · existing, in use', '<div class="stbl" role="table">' + h + '</div>', false, { id: 'foundBtn', side: C.info('A fiber in use joined to another fiber than the record says (re-spliced by a repair, crossing): tap the fiber in use on one side, then the fiber it is joined to on the other. An existing join: no splice of this work, not in its count nor the BOQ; the connections, the ports\' far ends and the trace follow it. Straight again takes the joins out (a buffer, or the whole cable).', 'About joined as found') });
  }
  /* a fiber in use joined (as found) to a fiber on the other side, n in order: kept in A.asf; the fibers' old joins found taken out first */
  var touchE = function (j, e) { return (j.a.k === e.k && +j.a.f === e.f) || (j.b.k === e.k && +j.b.f === e.f); };
  function found(id, e1, e2, n) {
    var cs = cur(id), S = cs.S, x = cs.x, p1 = pcOf(e1.k), p2 = pcOf(e2.k), L = [], warn = [];
    if (e1.k === e2.k) { flash(e2.k, [e2.f], 'Not joined: both are the same cable end'); return false; }
    if (p1.status !== 'existing' || p2.status !== 'existing') { var nk = p1.status !== 'existing' ? e1.k : e2.k; flash(nk, [], 'Not joined: ' + endName(nk, id, true) + ' is a new cable. A fiber in use is joined as found only to an existing cable (a splice to a new cable is this work\'s: a fiber in use is only straight spliced)'); return false; }
    var mm = S.main && S.main.ends.length === 2 && S.main.ends.indexOf(e1.k) >= 0 && S.main.ends.indexOf(e2.k) >= 0;
    for (var i = 0; i < n; i++) {
      var a = { k: e1.k, f: e1.f + i }, b = { k: e2.k, f: e2.f + i };
      if (a.f > p1.size || b.f > p2.size) { flash(a.f > p1.size ? a.k : b.k, [], 'Not joined: ' + n + ' fibers run past the end of the ' + (a.f > p1.size ? p1.size : p2.size) + 'C'); return false; }
      [a, b].forEach(function (e) { var j = S.idx.get(JC.ekey(e.k, e.f)); if (j && !j.found) warn.push('F' + e.f + ' of ' + endName(e.k, id, true) + ' (' + (connOfJoin(j) ? connOfJoin(j).label : 'a splice of this work') + ')');
        else Jn().conns.forEach(function (c) { if (c.pieces.some(function (p) { return p.k === e.k && p.list.indexOf(e.f) >= 0; })) warn.push('F' + e.f + ' of ' + endName(e.k, id, true) + ' (' + c.label + ')'); }); });
      L.push({ a: a, b: b, same: mm && a.f === b.f });
    }
    var had = ((ST.A.asf || {})[id] || []).filter(function (j) { return L.some(function (q) { return touchE(j, q.a) || touchE(j, q.b); }); }).length;
    if (L.every(function (q) { return q.same; }) && !had) { flash(e1.k, [], fr(L.map(function (q) { return q.a.f; }), 'F') + ' passes through uncut already, as recorded'); x.pick = null; return false; }
    var ok = C.change('joined as found at ' + nm(id), function () {
      var A = ST.A; A.asf = Object.assign({}, A.asf); var list = (A.asf[id] || []).filter(function (j) { return !L.some(function (q) { return touchE(j, q.a) || touchE(j, q.b); }); });
      L.forEach(function (q) { if (!q.same) list.push({ a: q.a, b: q.b }); }); if (list.length) A.asf[id] = list; else delete A.asf[id];
    }, { say: 'Joined as found at ' + nm(id) + ': ' + endName(e1.k, id, true) + ' ' + fr(L.map(function (q) { return q.a.f; }), 'F') + ' ⇄ ' + endName(e2.k, id, true) + ' ' + fr(L.map(function (q) { return q.b.f; }), 'F') });
    x.pick = null;
    if (warn.length) setTimeout(function () { window.UI.toast('Joined as found. Careful: ' + warn.filter(function (w, i2, A2) { return A2.indexOf(w) === i2; }).join(', ') + ' ' + (warn.length > 1 ? 'were' : 'was') + ' used by this work: it moves to free fibers, or is said in red above', 'bad'); }, 60);
    return ok !== false;
  }
  /* (item 59) Straight again: the joins found here taken out (these ids; a buffer of a cable end; every one on a cable end) */
  function straightAgain(id, test, what) {
    var L = ((ST.A.asf || {})[id] || []), out = L.filter(test); if (!out.length) return 0;
    C.change('straight again at ' + nm(id), function () { var A = ST.A; A.asf = Object.assign({}, A.asf); var keep = (A.asf[id] || []).filter(function (j) { return !test(j); }); if (keep.length) A.asf[id] = keep; else delete A.asf[id]; },
      { say: nm(id) + ': ' + what + ' straight again (' + out.length + ' join' + (out.length > 1 ? 's' : '') + ' found taken out)' });
    return out.length;
  }
  /* (demo 5, the owner: "dummy NAP or hybrid closures needs straight splicing every 2km and 4km respectively. So express (main uncut) does not mean no
     splicing on these cases ... straight splicings (ordered splicing but also allow the user to specify splicing fibers connections if needed)") */
  function mainHtml(id, S, fld) {
    var M = S.main; if (!M || M.ends.length !== 2) return fld ? null : '';
    var J = Jn(), app = (J.strApp || J.strS).get(id) || null, on = !!S.str, user = !!(ST.A.str && ST.A.str[id] != null), appOn = !!(app && app.on), K = JC.strKm(ST.A);
    var kw = app && app.light ? 'dummy NAP or hybrid closure' : app && app.k === 'dnap' ? 'dummy NAP' : 'hybrid closure'; /* ((stage 36, item 136) a light cable: either, within its distance) */
    var reason = app && app.auto ? (app.late ? JC.km(app.len) + ' uncut since ' + nm(app.from) + ', and no ' + kw + ' before ' + (app.every / 1000) + ' km: the first one after it straight splices the main'
      : JC.km(app.len) + ' uncut since ' + nm(app.from) + ', ' + JC.km(app.nextLen) + ' by ' + nm(app.next) + ': a ' + kw + ' straight splices the main every ' + (app.every / 1000) + ' km') : '';
    var why = !user ? (on ? 'The app\'s suggestion: ' + reason + '.' : 'The app\'s suggestion: express. It straight splices the main where it would pass ' + K.dnap + ' km uncut on a light cable (at a dummy NAP or hybrid closure), or ' + K.clo + ' km on any other cable (at a hybrid closure) (Project settings).')
      : 'Your choice' + (appOn === on ? ' (the app suggests it too' + (reason ? ': ' + reason : '') + ').' : ': the app suggests ' + (appOn ? 'Straight spliced here (' + reason + ').' : 'Express here.'));
    var freeCut = Array.from(S.cut).filter(function (f) { return !S.idx.get(JC.ekey(M.ends[0], f)) && !S.idx.get(JC.ekey(M.ends[1], f)); }).sort(function (a, b) { return a - b; });
    var mine = S.joins.filter(function (j) { return !j.str && M.ends.indexOf(j.a.k) >= 0 && M.ends.indexOf(j.b.k) >= 0; });
    var sum = on ? 'Straight spliced ' + (S.strF.length ? fr(S.strF, 'F') : '(none free)') + (mine.length || S.nostr.length ? ' · ' + (mine.length + S.nostr.length) + ' changed' : '') : 'Express ' + (S.express.length ? fr(S.express, 'F') : 'none') + (function () { var b = S.express.filter(function (f) { return M.ends.some(function (k) { return bldOf(k, f); }); }); return b.length ? ' · this build ' + fr(b, 'F') : ''; })() + (S.cut.size ? ' · cut ' + fr(Array.from(S.cut), 'F') : '');
    var no = ST.strNo && ST.strNo.id === id ? ST.strNo.w : null;
    var b = '<div class="seg2 ddrow" role="group" aria-label="The main through here" data-dd="The main through here"><button type="button" class="chip" data-cx="str" data-v="0" aria-pressed="' + !on + '">Express (uncut)</button><button type="button" class="chip" data-cx="str" data-v="1" aria-pressed="' + on + '">Straight spliced</button></div>' +
      '<p class="why" id="strWhy">' + esc(why) + '</p>' +
      (no ? '<div class="msg bad" id="strNo">' + esc(no.text) + '<div class="btnrow">' + (no.dnap ? (connEnd(id) ? '<small>It is the small cell\'s ODF (connections end on its ports): it stays a dummy NAP, and the main passes it express.</small>' : '<button type="button" class="btn sm" data-cx="toclo">To closure</button>') : '<button type="button" class="btn sm" data-cx="sizeopen">Change size</button>') + '</div></div>' : '') +
      '<div class="msg info" id="expMsg">' + (on ? '<b>Straight spliced:</b> ' + (S.strF.length ? fr(S.strF, 'F') : 'none') + ' <small>(cut, F1 to F1, F2 to F2…; each a splice: in its count and the BOQ)</small>' + (S.nostr.length ? '<br><b>Taken out by you:</b> ' + fr(S.nostr, 'F') : '') + (mine.length ? '<br><b>Spliced by you:</b> ' + mine.map(function (j) { return 'F' + j.a.f + '→F' + j.b.f; }).join(', ') : '') :
        '<b>Express (uncut):</b> ' + (S.express.length ? fr(S.express, 'F') : 'none') + '<br><b>Cut here:</b> ' + (S.cut.size ? fr(Array.from(S.cut), 'F') : 'none') + ' <small>(a fiber of the main is cut when you splice it here)</small>') + '</div>' +
      '<div class="btnrow">' + (!on && freeCut.length ? '<button type="button" class="btn sm" data-cx="uncut">Put back uncut: ' + fr(freeCut, 'F') + '</button>' : '') + (user ? '<button type="button" class="btn sm ghost" data-cx="strauto">Back to the app\'s suggestion</button>' : '') + '</div>';
    /* (stage 33, item 101) a field of its details card: the choice, what it does (a tip), its buttons; its warning on the page too */
    if (fld) { var bx = b.split('<p class="why"'); return { l: 'Main cable here', v: sum, need: no ? 'see the warning below' : '', ctl: bx[0], x: '<p class="why tipx"' + bx[1].replace('class="msg info" id="expMsg"', 'class="msg info tipx" id="expMsg"').replace(/<div class="msg bad" id="strNo">[\s\S]*?<\/div><\/div>/, ''), no: no ? (b.match(/<div class="msg bad" id="strNo">[\s\S]*?<\/div><\/div>/) || [''])[0] : '' }; }
    return C.fold('e.main', 'Main through here', sum, b, !!no, { id: 'mainBtn', side: C.info('Express: the main passes uncut. Straight spliced: every fiber of the main cut and spliced in order (F1 to F1…), up to the smaller side; a dummy NAP every ' + K.dnap + ' km, a hybrid closure every ' + K.clo + ' km. Tap a straight splice to disconnect it; splice a fiber to another (F5 to F7): that splice says changed by you.', 'About the main through here') });
  }
  /* (a dummy NAP connections end on stays one: no To closure there) */
  function connEnd(id) { return ST.A.start === id || (ST.A.to || []).indexOf(id) >= 0 || Jn().conns.some(function (cn) { return cn.start === id || cn.end === id; }); }
  function tipOf(S, x) {
    var sn = x.pick && seenOf(x.pick.k, x.pick.f); /* (beta 8.2) */
    if (x.pick && x.pick.live) return (sn ? '<b>F' + x.pick.f + ': ' + esc(sn.say) + '.</b> ' : '') + '<b>F' + x.pick.f + ' (in use) picked on the ' + (x.pick.side === 'L' ? 'left' : 'right') + '.</b> Now tap the fiber it is joined to on the ' + (x.pick.side === 'L' ? 'right' : 'left') + ': recorded as found, an existing join (not a splice of this work).' + (cnt(x) > 1 ? ' ' + cnt(x) + ' fibers in order.' : '');
    if (sn) return '<b>F' + x.pick.f + ': ' + esc(sn.say) + '.</b> Tap a fiber on the ' + (x.pick.side === 'L' ? 'right' : 'left') + ' to splice it all the same.'; /* (beta 8.2) */
    if (x.pick) return '<b>F' + x.pick.f + ' picked on the ' + (x.pick.side === 'L' ? 'left' : 'right') + '.</b> Now tap a fiber on the ' + (x.pick.side === 'L' ? 'right' : 'left') + (cnt(x) > 1 ? ': ' + cnt(x) + ' splices are made from there, in order' + (x.unit === 'pair' ? ' (' + x.n + ' pairs)' : '') + '.' : ': one splice.');
    return 'Tap a fiber on each side (or drag from one to the other) to splice them; tap a splice to change its state or disconnect it (or press Delete). Any two cable ends: tap their ports above. A faded splice goes to another cable end: tap it to bring that end in on the right.';
  }
  /* (beta 8.2, the owner: "can you allow user to tag a fiber if it is broken?") the picked fiber's tag: one tap, one Undo */
  function tagBtn(id, q) { if (ST.viewOnly) return ''; var sn = seenOf(q.k, q.f), on = !!(sn && sn.own && sn.st === 'broken'); return ' <button type="button" class="btn sm tagb" data-cx="tagb" data-k="' + esc(q.k) + '" data-v="' + q.f + '" data-on="' + (on ? 1 : 0) + '">' + (on ? 'Not broken' : 'Tag as broken') + '</button>'; }
  /* (beta 8.3) the two fibers of a splice picked: either may be the broken one */
  function tagTwo(id, j) { return !window.UIfib || ST.viewOnly ? '' : '<div class="chips fbc">' + [j.a, j.b].map(function (e) { return window.UIfib.chip(id, e.k, +e.f, 'F' + e.f + ' of ' + endName(e.k, id, true)); }).join('') + '</div>'; }
  /* (beta 8.3) what a fiber is in use for, in words ('' nothing): a connection of this build, a splice at either end, a live service. mv: may the app take the work off it by itself (its choice at both ends)? */
  function useOf(k, f) {
    var p = pcOf(k); if (!p) return null; var c = bldOf(k, f), J = Jn(), by = [], ends = [p.from, p.to]; ends.forEach(function (e) { var S = J.C(e), j = S && S.idx.get(JC.ekey(k, f)); if (j) by.push({ at: e, found: !!j.found }); }); if (!c && !by.length && !liveOf(k).has(f)) return null;
    return { say: c ? c.label || 'a connection' : by.length ? (by[0].found ? 'an existing join at ' : 'a splice at ') + nm(by[0].at) : 'a live service', conn: c, mv: !!c && !ends.some(function (e) { return ST.A.spl && ST.A.spl[e]; }) };
  }
  /* (beta 8.3) the broken fibers' tags, one step each (Undo): set at this point, seen and taken off at either end of the cable */
  var FMk = function () { return window.GeFibMark; }, brkWord = function (k, F) { return fr(F, 'F') + ' of ' + cabLbl(k); }, cabLbl = function (k) { var p = pcOf(k), c = C.cabOf(k) || {}; return (p && p.cid) || c.name || (p ? p.size + 'C' : k); };
  function brkTag(id, k, F) {
    var iu = F.filter(function (f) { return useOf(k, f); });
    return C.change('tagged broken at ' + nm(id), function () { FMk().tag(ST.A, { k: k, F: F, end: id, at: id, date: window.UIfib.today(), use: function (f) { return iu.indexOf(f) >= 0; } }); }, { say: brkWord(k, F) + ' tagged broken' + (iu.length ? ' · ' + (iu.length < F.length ? fr(iu, 'F') + ' ' : '') + 'in use: nothing is moved' : ' (kept out of this work)'), always: true });
  }
  function brkOff(id, k, F) { return C.change('not broken at ' + nm(id), function () { FMk().untag(ST.A, k, F); }, { say: brkWord(k, F) + ' not broken any more', always: true }); }
  function brkMove(id, k, F) {
    var n = function () { return Jn().conns.reduce(function (t, c) { return t + c.pieces.reduce(function (q, p) { return q + p.list.length; }, 0); }, 0); }, n0 = n(), u0 = ST.undo.length; if (!C.change('work moved off ' + fr(F, 'F'), function () { FMk().free(ST.A, k, F); }, { say: 'The work is on other fibers now, off ' + brkWord(k, F), always: true })) return;
    if (ST.undo.length > u0 && (n() < n0 || F.some(function (f) { return useOf(k, f); }))) { C.undo(); window.UI.toast('Not moved: no other fiber is free all the way. Splice it by hand.', 'bad'); }
  }
  function brkItems(id) {
    var o = [], J = Jn(); (JC.netOf(ctx().B).at.get(id) || []).forEach(function (p) { for (var f = 1; f <= p.size; f++) { var m = J.marks && J.marks[JC.ekey(p.key, f)]; if (!m || !m.own || m.st !== 'broken') continue; var u = useOf(p.key, f), far = p.from === id ? p.to : p.from, tg = window.UIterm && C.ptType(id) !== 'closure' && window.UIterm.letOf ? '' : tagOf(id, p.key);
      o.push({ k: p.key, f: f, cab: (tg ? tg + ' · ' : '') + cabLbl(p.key) + ' → ' + nm(far), d: m.d || {}, use: u ? 'It carries ' + u.say + ': nothing is moved' + (u.mv ? '.' : ' by itself. Splice another fiber in its place.') : '', mv: u && u.mv && m.v === 'inuse' ? 'Move the work off it' : '' }); } }); return o;
  }
  if (window.UIfib) window.UIfib.host = { ro: function () { return !!ST.viewOnly; }, items: brkItems, mark: seenOf, pick: function (id) { var x = Jn().C(id) ? cur(id).x : null; return x && x.pick ? { k: x.pick.k, f: x.pick.f } : window.UIterm && window.UIterm.picked ? window.UIterm.picked(id) : null; }, name: nm, tag: function (id, k, F) { brkTag(id, k, F); }, untag: brkOff, move: brkMove, draw: function () { window.UIpanel.renderPanel(); },
    set: function (id, k, F, w, v) { if (!C.change('what happened to ' + fr(F, 'F'), function () { FMk().set(ST.A, k, F, w, v, id); }, { say: brkWord(k, F) + ': ' + (w === 'm' ? 'the metres' : w === 'rem' ? 'the remarks' : 'what happened') + ' kept' })) window.UIpanel.renderPanel(); } };
  /* (item 73) the button that traces an existing fiber to where it ends */
  function trBtn(k, f) { return '<button type="button" class="btn sm trbtn" data-cx="trace" data-k="' + esc(k) + '" data-v="' + f + '" title="Trace it both ways to where it ends (a moving dash on the drawing)">Where does F' + f + ' end?</button>'; }
  function selBar(S, x) {
    var fj = (S.found || []).filter(function (q) { return q.id === x.sel; })[0];
    if (fj) { var cf = connOfJoin(fj); return '<div class="selbar fnd"><b>' + esc(endName(fj.a.k, S.id, true)) + ' F' + fj.a.f + ' ⇄ ' + esc(endName(fj.b.k, S.id, true)) + ' F' + fj.b.f + '</b><small>Joined as found: an existing join, in use (not a splice of this work, not in the BOQ)' + (cf ? ' · ' + esc(cf.label) : '') + '</small>' +
      '<div class="btnrow"><button type="button" class="btn sm" data-cx="fstr" data-j="' + esc(fj.id) + '" title="Take this join out: the fibers pass through as recorded again (Delete)">Straight again</button>' + trBtn(fj.a.k, fj.a.f) + '</div>' + tagTwo(S.id, fj) + '</div>'; }
    var j = S.joins.filter(function (q) { return q.id === x.sel; })[0]; if (!j) { x.sel = null; return ''; } var cn = connOfJoin(j);
    return '<div class="selbar"><b>' + esc(endName(j.a.k, S.id, true)) + ' F' + j.a.f + ' ⇄ ' + esc(endName(j.b.k, S.id, true)) + ' F' + j.b.f + '</b><small>' + (cn ? esc(cn.label + ' → ' + nm(cn.end)) : 'Not in a connection yet') + esc(jWord(S, j)) + '</small>' +
      '<div class="chips ddrow" data-dd="State">' + JC.ST8.map(function (st) { return '<button type="button" class="chip sm st-' + st + '" data-cx="jst" data-v="' + st + '" data-j="' + esc(j.id) + '" aria-pressed="' + (j.st === st) + '">' + STN[st] + '</button>'; }).join('') + '<button type="button" class="chip sm bad" data-ddout data-cx="disc" data-j="' + esc(j.id) + '" title="Disconnect (Delete)">Disconnect</button></div>' + tagTwo(S.id, j) + '</div>';
  }
  /* a splice's word: the app's choice, a straight splice of the main, or (a straight spliced main) changed by you */
  function jWord(S, j) { var mm = S.main && S.main.ends.indexOf(j.a.k) >= 0 && S.main.ends.indexOf(j.b.k) >= 0; return j.str ? ' · straight splice' : S.str && mm && !j.auto ? ' · changed by you' : j.auto ? ' · the app\'s choice' : ''; }
  /* every splice at the closure, one row per run of fibers (same two ends, state, connection), each with its state and Disconnect */
  function tableHtml(id, S) {
    var rows = [], key = function (j) { var cn = connOfJoin(j); return [j.a.k, j.b.k, j.st, cn ? cn.id : '', j.auto ? 1 : 0, j.str ? 1 : 0].join('|'); };
    S.joins.slice().sort(function (p, q) { return p.a.k < q.a.k ? -1 : p.a.k > q.a.k ? 1 : p.b.k < q.b.k ? -1 : p.b.k > q.b.k ? 1 : p.a.f - q.a.f; }).forEach(function (j) {
      var r = rows[rows.length - 1]; if (r && r.key === key(j) && j.a.f === r.js[r.js.length - 1].a.f + 1 && j.b.f === r.js[r.js.length - 1].b.f + 1) r.js.push(j); else rows.push({ key: key(j), js: [j] }); });
    var lim = window.UIenc.limit(id), dn = C.ptType(id) === 'dnap', sumT = S.joins.length + ' of ' + (lim || '?') + (lim ? (dn ? ' (dummy NAP)' : ' (' + lim + 'C closure)') : '') + (S.strF.length ? ' · ' + S.strF.length + ' straight' : ''), h = '';
    if (!rows.length) return C.fold('e.spl', 'Splices here', sumT, '<div class="msg info">None yet' + (S.main && S.main.ends.length === 2 ? ': the main passes through uncut.' : '.') + '</div>', false, { id: 'splTblBtn' });
    h += '<div class="stbl" role="table">';
    rows.forEach(function (r) {
      var j0 = r.js[0], cn = connOfJoin(j0), ids = r.js.map(function (j) { return j.id; }).join(','), fa = r.js.map(function (j) { return j.a.f; }), fb = r.js.map(function (j) { return j.b.f; });
      h += '<div class="srow" role="row" style="--lc:' + (cn ? cn.color : '#868e96') + '"><span class="legdot"></span><span class="tx"><b><span class="mono">' + esc(fr(fa, 'F')) + '</span> ' + esc(endName(j0.a.k, id)) + '</b><b>⇄ <span class="mono">' + esc(fr(fb, 'F')) + '</span> ' + esc(endName(j0.b.k, id)) + '</b>' +
        '<small>' + (cn ? esc(cn.label + ' → ' + nm(cn.end) + ' P' + fr((cn.leg && cn.leg.portsB) || [])) : j0.str ? 'the main, in order' : 'not in a connection yet') + esc(jWord(S, j0)) + '</small>' +
        '<span class="chips ddrow" data-dd="State">' + JC.ST8.map(function (st) { return '<button type="button" class="chip xs st-' + st + '" data-cx="jst" data-v="' + st + '" data-j="' + esc(ids) + '" aria-pressed="' + (j0.st === st) + '">' + STN[st] + '</button>'; }).join('') + '</span></span>' +
        '<button type="button" class="btn sm" data-cx="disc" data-j="' + esc(ids) + '" title="Disconnect (Delete)">Disconnect</button></div>';
    });
    return C.fold('e.spl', 'Splices here', sumT, h + '</div>', false, { id: 'splTblBtn' });
  }
  function confText(q) {
    if (q.kind === 'stop') return 'From ' + nm(q.start) + ', ' + fr(q.fibers, 'F') + ' ' + q.text + ' ' + nm(q.at) + ' (no splice there)';
    if (q.kind === 'engine') return q.c.label + ': ' + q.text;
    if (q.kind === 'port') return (q.c ? q.c.label + ' ' : '') + q.text + ' at ' + nm(q.at);
    return q.text + (q.at ? ' (' + nm(q.at) + ')' : '');
  }

  /* ---------- splicing: checked first (an end spliced already here, a fiber in use), then kept (the closure the user's from now on) ---------- */
  function flash(k, fs, msg) {
    ST.flashSpl = { k: k, f: fs }; window.UI.toast(msg, 'bad'); window.UIpanel.renderPanel();
    clearTimeout(flash.t); flash.t = setTimeout(function () { ST.flashSpl = null; if (/^enc:/.test(ST.panel.at || '')) window.UIpanel.renderPanel(); }, 1800);
  }
  /* the pairs P ([[{ k, f }, { k, f }]]) checked before they are spliced: { ok, pairs, disp } or why not { k, f: [], say } (nothing changed) */
  function whyPairs(id, S, P) {
    var pairs = [], disp = [];
    for (var i = 0; i < P.length; i++) {
      var a = P[i][0], b = P[i][1], p1 = pcOf(a.k), p2 = pcOf(b.k);
      if (a.k === b.k) return { k: b.k, f: [b.f], say: 'Not spliced: both are the same cable end' };
      if (!p1 || !p2) return { k: '', f: [], say: 'Not spliced: that cable does not end here' };
      if (a.f > p1.size || b.f > p2.size) return { k: a.f > p1.size ? a.k : b.k, f: [Math.min(a.f > p1.size ? a.f : b.f, a.f > p1.size ? p1.size : p2.size)], say: 'Not spliced: ' + P.length + ' pairs run past the end of the ' + (a.f > p1.size ? p1.size : p2.size) + 'C' };
      for (var e of [a, b]) { var w = JC.whyNot({ infoBy: ctx().baseInfo || {} }, S, e.k, e.f), jx = S.idx.get(JC.ekey(e.k, e.f)), mk = markOf(id, e.k, e.f);
        if (w && w.why === 'joined' && jx && jx.str) { if (disp.indexOf(jx) < 0) disp.push(jx); continue; } /* (demo 5: a straight splice of the main gives way: the new one is the user's, changed by you) */
        if (w && w.why === 'joined') return { k: e.k, f: [e.f], say: 'Not spliced: F' + e.f + ' of ' + endName(e.k, id) + ' is spliced already here, to ' + endName(w.o.k, id, true) + ' F' + w.o.f + '. Disconnect it first' };
        if (w && w.why === 'live' && a.f !== b.f) return { k: e.k, f: [e.f], say: 'Not spliced: F' + e.f + ' of ' + endName(e.k, id, true) + ' is in use (live) now (an active fiber is only straight spliced: to the same fiber)' }; /* (demo 6, item 22: an active fiber straight spliced is no error: it stays active) */
        if (mk) return { k: e.k, f: [e.f], say: 'Not spliced: F' + e.f + ' of ' + endName(e.k, id, true) + ' is marked ' + mk + ' here. Clear its mark first' }; } /* (stage 38, item 145) */
      pairs.push([a, b]);
    }
    return { ok: true, pairs: pairs, disp: disp };
  }
  /* e1's n fibers from e1.f spliced to e2's from e2.f, in order; (stage 38, item 145) list: these pairs instead (several at once), one step */
  function splice(id, e1, e2, n, list) {
    var cs = cur(id), S = cs.S, x = cs.x, P = list || [];
    if (!list) for (var i = 0; i < n; i++) P.push([{ k: e1.k, f: e1.f + i }, { k: e2.k, f: e2.f + i }]); else { if (!P.length) return false; e1 = P[0][0]; e2 = P[0][1]; }
    var W = whyPairs(id, S, P); if (!W.ok) { flash(W.k, W.f, W.say); return false; }
    var pairs = W.pairs, disp = W.disp;
    if (overLimit(id, S, pairs.length - disp.length, e1.k)) return false;
    var st = 'planned', cutNow = [], A = ST.A, tbfCl = [];
    C.change(pairs.length + ' fiber' + (pairs.length > 1 ? 's' : '') + ' spliced at ' + nm(id), function () {
      /* (demo 6, item 28) a TBF there cleared on the cable ends the user now splices */
      if (A.ctbf && (A.ctbf[id + '|' + e1.k] || A.ctbf[id + '|' + e2.k])) { A.ctbf = Object.assign({}, A.ctbf); [e1.k, e2.k].forEach(function (k) { if (A.ctbf[id + '|' + k]) { delete A.ctbf[id + '|' + k]; tbfCl.push(endName(k, id, true)); } }); }
      var s = JC.touch(A, Jn(), id); pairs.forEach(function (pq) { s.joins.push({ a: pq[0], b: pq[1], st: st });
        [pq[0], pq[1]].forEach(function (e) { if (S.main && S.main.ends.length === 2 && S.main.ends.indexOf(e.k) >= 0 && s.cut.indexOf(e.f) < 0) { s.cut.push(e.f); cutNow.push(e.f); } }); });
    }, { say: 'Spliced at ' + nm(id) + ': ' + endName(e1.k, id, true) + ' ' + fr(pairs.map(function (q) { return q[0].f; }), 'F') + ' ⇄ ' + endName(e2.k, id, true) + ' ' + fr(pairs.map(function (q) { return q[1].f; }), 'F') });
    if (tbfCl.length) setTimeout(function () { window.UI.toast('Spliced. TBF cleared at ' + nm(id) + ' on ' + tbfCl.join(', ') + ': you spliced its fibers here, so they print'); }, 60);
    if (cutNow.length && !S.str) setTimeout(function () { window.UI.toast('Spliced. ' + fr(cutNow, 'F') + ' of the main ' + (cutNow.length > 1 ? 'are' : 'is') + ' cut here now: no longer passing through'); }, 60);
    if (disp.length) setTimeout(function () { window.UI.toast('Spliced, changed by you: the straight splice' + (disp.length > 1 ? 's' : '') + ' ' + fr(disp.map(function (j) { return j.a.f; }), 'F') + ' of the main gave way (their other ends stay cut, free)'); }, 60);
    x.pick = null;
    /* (demo 4) the connection being set: highlighted on the drawing, end to end */
    var cn = Jn().conns.filter(function (c) { return c.joins.some(function (j) { return j.at === id && ((j.a.k === e1.k && j.a.f === e1.f) || (j.b.k === e1.k && j.b.f === e1.f)); }); })[0];
    ST.focusConn = cn ? cn.id : null; if (window.UIstage) window.UIstage.drawSel();
    return true;
  }
  /* (demo 3) a hybrid closure takes as many splices as its size: one past it is refused, with the reason */
  function overLimit(id, S, n, k) {
    var lim = window.UIenc.limit(id), have = window.UIenc.count(id), dn = C.ptType(id) === 'dnap'; if (!lim || have + n <= lim) return false;
    flash(k, [], 'Not spliced: ' + nm(id) + (dn ? ' is a dummy NAP: 24 splices at most (its ports and its splices), ' : ' is a ' + lim + 'C closure: ' + lim + ' splices at most, ') + have + ' made' + (have < lim ? ', room for ' + (lim - have) : '') + (dn ? '. Use a hybrid closure for more' : '. Change its size (Its size, above), or splice fewer')); return true;
  }
  function lowestFree(S, k, from, n) { var p = pcOf(k), live = liveOf(k); for (var f = from || 1; f + n - 1 <= p.size; f++) { var ok = true; for (var i = 0; i < n; i++) { var s = fstate(S, k, f + i, live); if (s.j || s.live || s.mark) { ok = false; break; } } if (ok) return f; } return 0; }
  /* (stage 37, decision 5) the spare fibers the page spliced through by itself at a CEF plan's closure (stage 36: the RUN's fibers no connection
     of this work used, carried onto the UG cable so each runs on as before; A.spl[id].joins with cef): one button takes them off (kept in
     A.spl[id].spares, the fibers then end here), one puts them back where their fibers are still free. Undo either way; the splice count,
     the BOQ, the FTP and the drawings follow */
  function sparesOf(id) { var s = (ST.A.spl || {})[id] || {}; return { on: (s.joins || []).filter(function (j) { return j && j.cef; }), off: Array.isArray(s.spares) ? s.spares : [] }; }
  function sparesHtml(id) {
    var o = sparesOf(id); if (!o.on.length && !o.off.length) return ''; var ro = !!ST.viewOnly, fl = function (L) { return SP.fmtRanges(L.map(function (j) { return +j.a.f; }), 'F'); };
    var h = '<div class="msg info spares">';
    if (o.on.length) h += '<b>' + o.on.length + ' spare fiber' + (o.on.length > 1 ? 's' : '') + ' spliced through</b> (' + esc(fl(o.on)) + '): no connection of this work uses ' + (o.on.length > 1 ? 'them' : 'it') + '; the app spliced ' + (o.on.length > 1 ? 'them' : 'it') + ' through when the closure came in, so ' + (o.on.length > 1 ? 'each runs' : 'it runs') + ' on as before. ';
    if (o.off.length) h += '<b>' + o.off.length + ' spare fiber' + (o.off.length > 1 ? 's' : '') + ' left unspliced</b> (' + esc(fl(o.off)) + '): ' + (o.off.length > 1 ? 'they end' : 'it ends') + ' here. ';
    if (!ro) h += '<div class="btnrow">' + (o.on.length ? '<button type="button" class="btn sm" data-cx="spares" data-v="off" title="Take these splices off: the fibers end here (Undo puts them back)">Leave the spares unspliced</button>' : '') +
      (o.off.length ? '<button type="button" class="btn sm" data-cx="spares" data-v="on" title="Splice them through again, each to the same fiber on the cable on">Splice the spares through</button>' : '') + '</div>';
    return h + '</div>';
  }
  function setSpares(id, on) {
    var o = sparesOf(id), s0 = (ST.A.spl || {})[id]; if (!s0 || (on ? !o.off.length : !o.on.length)) return false;
    var used = {}; (s0.joins || []).forEach(function (j) { if (j && !j.cef) { used[j.a.k + '|' + j.a.f] = used[j.b.k + '|' + j.b.f] = 1; } });
    var back = on ? o.off.filter(function (j) { return !used[j.a.k + '|' + j.a.f] && !used[j.b.k + '|' + j.b.f]; }) : [], stay = on ? o.off.filter(function (j) { return back.indexOf(j) < 0; }) : [];
    if (on && !back.length) { window.UI.toast('Not spliced: ' + (stay.length > 1 ? 'their fibers are' : 'its fiber is') + ' spliced to others here now', 'bad'); return false; }
    var n = on ? back.length : o.on.length;
    /* (taking them off: a spare that is live at a far ODF, the ports that would lose it said first) */
    var live = {}; if (!on && window.UIenc.fiberTrace) o.on.forEach(function (j) { var T = window.UIenc.fiberTrace(j.a.k, j.a.f); (T ? T.ends : []).forEach(function (e) { if (e.live && e.kind === 'site') (live[e.at] = live[e.at] || []).push(+e.port || +e.f); }); });
    var lv = Object.keys(live).map(function (at) { return nm(at) + ' ' + SP.fmtRanges(live[at], 'P'); }).join(', ');
    var go = function () { C.change(nm(id) + ': ' + (on ? 'spares spliced through' : 'spares left unspliced'), function () {
      ST.A.spl = Object.assign({}, ST.A.spl); var s = JSON.parse(JSON.stringify(ST.A.spl[id]));
      if (on) { s.joins = (s.joins || []).concat(JSON.parse(JSON.stringify(back))); if (stay.length) s.spares = JSON.parse(JSON.stringify(stay)); else delete s.spares; }
      else { s.spares = (s.spares || []).concat(s.joins.filter(function (j) { return j && j.cef; })); s.joins = s.joins.filter(function (j) { return !(j && j.cef); }); }
      ST.A.spl[id] = s;
    }, { say: nm(id) + ': ' + n + ' spare splice' + (n > 1 ? 's' : '') + (on ? ' put back: ' + (n > 1 ? 'each fiber runs' : 'the fiber runs') + ' on' + (stay.length ? ' (' + stay.length + ' not: spliced to others now)' : '') : ' taken off: ' + (n > 1 ? 'the fibers end' : 'the fiber ends') + ' here') + ' · Undo ' + (on ? 'takes them off' : 'puts them back'), always: true }); };
    if (lv) window.UIdd.ask('Leave the ' + n + ' spare fiber' + (n > 1 ? 's' : '') + ' unspliced at <b>' + esc(nm(id)) + '</b>? Live at <b>' + esc(lv) + '</b>: taken off here, ' + (n > 1 ? 'they end' : 'it ends') + ' at this closure. Undo puts them back.', 'Leave them unspliced', go, { bad: true, title: 'Spare fibers live at a site' });
    else go();
    return true;
  }
  function act(a, v, el) {
    var id = (ST.panel.at || '').slice(4);
    if (a === 'spares') { setSpares(id, v === 'on'); return; }
    if (a === 'dnfree') { window.UIenc.addForm(id, v); return; }
    if (a === 'dncab') { window.UIpanel.openPanel('cab:' + v); return; }
    if (a === 'esize') { window.UIenc.setSize(id, v); return; }
    if (a === 'freeport') { window.UIenc.addForm(id); return; }
    var cs = cur(id), S = cs.S, x = cs.x;
    /* (demo 5, item 15) the main through here: Express or Straight spliced; back to the app's suggestion; refused: To closure, Change size */
    if (a === 'str') { window.UIenc.setStr(id, v === '1'); return; }
    if (a === 'strauto') { window.UIenc.strAuto(id); return; }
    if (a === 'toclo') { ST.strNo = null; window.UIenc.toType([id], 'closure'); window.UIpanel.openPanel(C.pageOf(id)); return; }
    if (a === 'sizeopen') { ST.strNo = null; C.setOpen('e.size', true); ST.detOpen = Object.assign({}, ST.detOpen); ST.detOpen[id] = true; window.UIpanel.renderPanel(); var sb = $('encSize'); if (sb && sb.scrollIntoView) sb.scrollIntoView({ block: 'center' }); return; }
    /* (demo 5, item 18) a faded splice (or its column): that cable end brought in on the right */
    if (a === 'ostrip') { if (v === x.A || v === x.B) return; var oe = orient(id).by[v] || {}; if (oe.role === 'A') { x.A = v; x.lastSide = 'A'; } else { x.B = v; x.lastSide = 'B'; } x.pick = null; x.sel = null; window.UIpanel.renderPanel(); window.UI.toast(endName(v, id) + ': open on the ' + (oe.role === 'A' ? 'left' : 'right')); return; }
    if (a === 'bring') { if (v === x.A || v === x.B) return; x.B = v; x.lastSide = 'B'; x.pick = null; x.sel = null; window.UIpanel.renderPanel(); window.UI.toast(endName(v, id) + ': open on the right'); return; }
    if (a === 'port') { if (v === x.A || v === x.B) { window.UI.toast(endName(v, id) + ': open on the ' + (v === x.A ? 'left' : 'right')); return; } if (x.lastSide === 'B') { x.A = v; x.lastSide = 'A'; } else { x.B = v; x.lastSide = 'B'; } x.pick = null; x.sel = null; window.UIpanel.renderPanel(); return; }
    if (a === 'sideL' || a === 'sideR') { var L1 = a === 'sideL'; if (v === (L1 ? x.A : x.B)) return; if (v === (L1 ? x.B : x.A)) { var t0 = x.A; x.A = x.B; x.B = t0; } else if (L1) x.A = v; else x.B = v; x.pick = null; x.sel = null; window.UIpanel.renderPanel(); return; }
    if (a === 'undo') { C.undo(); return; }
    /* (stage 38, item 145) several at once */
    if (a === 'ms') { if (x.ms && x.ms.on) x.ms = null; else x.ms = { on: true, set: (x.ms && x.ms.set) || {} }; x.pick = null; x.sel = null; window.UIpanel.renderPanel(); return; }
    if (a === 'msdone') { x.ms = null; window.UIpanel.renderPanel(); return; }
    if (a === 'msdo') { var MP = msPlans(id); msRun(id, MP[v]); return; }
    if (a === 'msgo') { var P0 = msTyped(id, x.typed || ''); if (!P0) return; msRun(id, P0); return; }
    if (a === 'swap') { var t = x.A; x.A = x.B; x.B = t; x.pick = null; window.UIpanel.renderPanel(); return; }
    if (a === 'n') { x.n = +v; x.other = false; window.UIpanel.renderPanel(); return; }
    if (a === 'unit') { x.unit = v === 'pair' ? 'pair' : 'fiber'; window.UIpanel.renderPanel(); window.UI.toast(x.unit === 'pair' ? 'Counted in pairs: ' + x.n + ' = ' + cnt(x) + ' fibers' : 'Counted in fibers: ' + x.n + ' = ' + cnt(x) + (cnt(x) === 1 ? ' fiber' : ' fibers')); return; }
    if (a === 'nother') { x.other = !x.other; window.UIpanel.renderPanel(); if (x.other) setTimeout(function () { var e = $('nOther'); if (e) { e.focus(); e.select(); } }, 30); return; }
    if (a === 'nset') { var e0 = $('nOther'), k0 = Math.round(+(v != null && v !== '' ? v : e0 ? e0.value : 0)); if (!(k0 >= 1 && k0 <= 144)) { window.UI.toast('Type a number of splices, 1 to 144', 'bad'); return; } x.n = k0; x.other = false; window.UIpanel.renderPanel(); window.UI.toast(k0 + (x.unit === 'pair' ? (k0 === 1 ? ' pair' : ' pairs') + ' (' + cnt(x) + ' fibers)' : k0 === 1 ? ' fiber' : ' fibers') + ' at a time'); return; }
    if (a === 'tube' && x.ms && x.ms.on) { var kt = el.getAttribute('data-k'), pt = pcOf(kt), fp = (pt && pt.fpt) || 12, Lt = []; for (var ft = (+v - 1) * fp + 1; ft <= Math.min(pt ? pt.size : 0, +v * fp); ft++) Lt.push(ft);
      msAdd(x, kt, Lt, Lt.every(function (f) { return x.ms.set[msK(kt, f)]; })); window.UIpanel.renderPanel(); return; } /* (item 145: a buffer's heading picks its fibers; all picked: none) */
    if (a === 'tube') { var k = el.getAttribute('data-k'), key = id + '|' + k, o = ST.splOpen[key] = Object.assign({}, ST.splOpen[key]); if (o[v]) delete o[v]; else o[v] = 1; window.UIpanel.renderPanel(); return; }
    if (a === 'jsel') { x.sel = x.sel === v ? null : v; var jj = S.joins.filter(function (q) { return q.id === x.sel; })[0], cj = jj && connOfJoin(jj); if (cj) ST.focusConn = cj.id; window.UIpanel.renderPanel(); return; }
    if ((a === 'next' || a === 'same') && overLimit(id, S, cnt(x), x.A)) return;
    if (a === 'next') { var fa = lowestFree(S, x.A, 1, cnt(x)), fb = lowestFree(S, x.B, 1, cnt(x)); if (!fa || !fb) { flash(!fa ? x.A : x.B, [], 'No ' + cnt(x) + ' free fibers in a row on ' + endName(!fa ? x.A : x.B, id, true)); return; } splice(id, { k: x.A, f: fa }, { k: x.B, f: fb }, cnt(x)); return; }
    if (a === 'same') { var p0 = x.pick, f0 = p0 ? p0.f : lowestFree(S, x.A, 1, cnt(x)); if (!f0) return; var e1 = p0 ? { k: p0.k, f: p0.f } : { k: x.A, f: f0 }, e2 = { k: e1.k === x.A ? x.B : x.A, f: f0 }; splice(id, e1, e2, cnt(x)); return; }
    if (a === 'auto') { C.change('back to the app\'s choice at ' + nm(id), function () { ST.A.spl = Object.assign({}, ST.A.spl); delete ST.A.spl[id]; }, { say: nm(id) + ': back to the app\'s choice' }); x.sel = null; return; }
    if (a === 'uncut') { C.change('put back uncut at ' + nm(id), function () { var s = JC.touch(ST.A, Jn(), id); s.cut = s.cut.filter(function (f) { return s.joins.some(function (j) { return (S.main.ends.indexOf(j.a.k) >= 0 && j.a.f === f) || (S.main.ends.indexOf(j.b.k) >= 0 && j.b.f === f); }); }); }, { say: 'The main\'s free cut fibers pass through again' }); return; }
    if (a === 'fstr') { var ids = String(el.getAttribute('data-j') || '').split(','), fjs = (S.found || []).filter(function (q) { return ids.indexOf(q.id) >= 0; });
      straightAgain(id, function (j) { return fjs.some(function (q) { return touchE(j, q.a) && touchE(j, q.b); }); }, fjs.length > 1 ? 'these fibers' : 'F' + (fjs[0] ? fjs[0].a.f : '')); x.sel = null; return; }
    if (a === 'fbuf' || a === 'fall') { var fk = el.getAttribute('data-k'), t2 = +v, inB = function (e) { return e.k === fk && (a === 'fall' || bufOf(e.k, +e.f) === t2); };
      straightAgain(id, function (j) { return inB(j.a) || inB(j.b); }, a === 'fall' ? endName(fk, id, true) : cap1(TIA(t2).name) + ' buffer of ' + endName(fk, id, true)); x.sel = null; return; }
    /* (item 73) an existing fiber traced (its words here, the moving dash on the drawing and on its line here); Stop */
    if (a === 'tagb') { var bk = el.getAttribute('data-k'); cur(id).x.pick = null; if (el.getAttribute('data-on') === '1') brkOff(id, bk, [+v]); else brkTag(id, bk, [+v]); return; } /* (beta 8.2; 8.3: any fiber, at either end) */
    if (a === 'trace') { var T = window.UIenc.showTrace(el.getAttribute('data-k'), +v, true); if (!T) { window.UI.toast('Nothing to trace from there', 'bad'); return; }
      var tk = {}; T.steps.forEach(function (s0) { tk[JC.ekey(s0.k, s0.f)] = 1; }); x.trace = { k: T.k, f: T.f, say: T.say, keys: tk }; x.pick = null; window.UIpanel.renderPanel(); window.UI.toast(T.say); return; }
    if (a === 'trstop') { x.trace = null; if (ST.path && /^trace:/.test(ST.path.key)) { ST.path = null; window.UIstage.drawSel(); } window.UIpanel.renderPanel(); return; }
    if (a === 'jst' || a === 'disc') { setJoins(id, a, String(el.getAttribute('data-j') || '').split(','), v); if (a === 'disc') x.sel = null; }
  }
  /* a state for, or Disconnect, these splices at closure id (the panel's buttons, the Delete key) */
  function setJoins(id, a, ids, v) {
    var S = Jn().C(id), js = S.joins.filter(function (j) { return ids.indexOf(j.id) >= 0; }); if (!js.length) return 0;
    {
      var same = function (q, j) { return q.a.k === j.a.k && q.a.f === j.a.f && q.b.k === j.b.k && q.b.f === j.b.f; };
      /* (demo 5) a straight splice of the main is the switch's, not stored: its state kept by fiber (strSt), a disconnected one taken out (nostr) */
      var sj = js.filter(function (j) { return j.str; }), uj = js.filter(function (j) { return !j.str; });
      if (a === 'jst') C.change('splice state', function () { var s = JC.touch(ST.A, Jn(), id); s.joins.forEach(function (q) { if (uj.some(function (j) { return same(q, j); })) { q.st = v; q.auto = false; } }); if (sj.length) { s.strSt = Object.assign({}, s.strSt); sj.forEach(function (j) { s.strSt[j.a.f] = v; }); } }, { say: js.length + ' splice' + (js.length > 1 ? 's' : '') + ': ' + STN[v].toLowerCase() });
      else { C.change('disconnected at ' + nm(id), function () { var s = JC.touch(ST.A, Jn(), id); s.joins = s.joins.filter(function (q) { return !uj.some(function (j) { return same(q, j); }); }); if (sj.length) s.nostr = (s.nostr || []).concat(sj.map(function (j) { return j.a.f; })).filter(function (f, i, arr) { return arr.indexOf(f) === i; }).sort(function (p1, p2) { return p1 - p2; }); }, { say: 'Disconnected at ' + nm(id) + ': ' + fr(js.map(function (j) { return j.a.f; }), 'F') + ' ⇄ ' + fr(js.map(function (j) { return j.b.f; }), 'F') + (sj.length ? ' (taken out of the straight splicing: it stays cut)' : '') + ' · Undo brings it back' }); }
    }
    return js.length;
  }
  /* (demo 6, item 20) Delete on the drawing: the splices selected there (spl:closure:cable:fiber) disconnected, one step per closure */
  function discParts(keys) {
    var by = {}, n = 0; keys.forEach(function (k) { var a = C.pkOf(k, 'det'), id = a.id, pk = a.cab, f = +a.f; if (a.kind !== 'spl' || !pk) return; var S = Jn().C(id); if (!S) return;
      var j = S.idx.get(JC.ekey(pk, f)); if (j) (by[id] = by[id] || []).indexOf(j.id) < 0 && by[id].push(j.id); });
    Object.keys(by).forEach(function (id) { n += setJoins(id, 'disc', by[id]); });
    if (!n) window.UI.toast('No splice there to disconnect', 'bad'); else { ST.sel = []; window.UI.render(); }
    return n;
  }

  /* ---------- (stage 38, item 145, the owner: "can you also add this to the closures/dummy NAP?") a closure's (or a dummy NAP's) fibers several
     at once: Pick several (a tap picks a fiber on either side, a buffer's heading all of its fibers), a drag along one side (its fibers from the
     first to the last), or typed ("F13-24 → F13-24 of B", "cut F25-36", "through F1-12", "unsplice F1-12", "broken F5", "spare F25-36"); then
     spliced (to the other side's picked, the same numbers or the next free), unspliced, the main's passed through or cut, marked broken or
     spare (or cleared), a dummy NAP's to its pigtails. One step each (Undo); the splice count, the BOQ, the FTP and the drawings follow. A
     single tap, outside Pick several, and a drag from one side to the other, are as they were ---------- */
  var msK = function (k, f) { return k + '|' + f; }, num = function (a, b) { return a - b; };
  function msOf(x, k) { var o = []; if (!x.ms) return o; Object.keys(x.ms.set).forEach(function (q) { var i = q.lastIndexOf('|'); if (q.slice(0, i) === k) o.push(+q.slice(i + 1)); }); return o.sort(num); }
  function msAdd(x, k, L, off) { x.ms = x.ms || { on: true, set: {} }; L.forEach(function (f) { if (off) delete x.ms.set[msK(k, f)]; else x.ms.set[msK(k, f)] = 1; }); }
  /* the cable ends here in the order of the sides' lists (cable 1, 2 …) */
  function endsList(id, S) { var ks = orient(id).list.map(function (e) { return e.key; }).filter(function (k) { return S.ends.indexOf(k) >= 0; }); S.ends.forEach(function (k) { if (ks.indexOf(k) < 0) ks.push(k); }); return ks; }
  var isMain = function (S, k) { return !!(S.main && S.main.ends.length === 2 && S.main.ends.indexOf(k) >= 0); };
  /* what the picked (or typed) can do: { ok, say, go } or why not { say } */
  function msPlan(id, op, k, F, k2, F2) {
    var cs = cur(id), S = cs.S, x = cs.x, live = liveOf(k), st = function (f) { return fstate(S, k, f, live); }, w = fr(F, 'F') + ' of ' + endName(k, id, true);
    if (!F.length) return { say: 'Not yet: which fibers? (F1-12)' };
    var p = pcOf(k); if (!p) return { say: 'Not yet: that cable does not end here' };
    var past = F.filter(function (f) { return f > p.size; }); if (past.length) return { say: 'Not yet: ' + endName(k, id, true) + ' has ' + p.size + ' fibers (no ' + fr(past, 'F') + ')' };
    if (op === 'pair') {
      var p2 = pcOf(k2); if (!p2) return { say: 'Not yet: that cable does not end here' };
      if (k2 === k) return { say: 'Not yet: both are the same cable end (pick the other side\'s cable: of B, of cable 2)' };
      if (F2.length === 1 && F.length > 1) F2 = F.map(function (f, i) { return F2[0] + i; });
      if (F2.length !== F.length) return { say: 'Not yet: ' + F.length + ' fiber' + (F.length > 1 ? 's' : '') + ' (' + fr(F, 'F') + '), ' + F2.length + ' on the other side (' + fr(F2, 'F') + ')' };
      var P = F.map(function (f, i) { return [{ k: k, f: f }, { k: k2, f: F2[i] }]; }), W = whyPairs(id, S, P); if (!W.ok) return { say: W.say.replace(/^Not spliced:/, 'Not yet:') };
      var lim = window.UIenc.limit(id), have = window.UIenc.count(id), nN = W.pairs.length - W.disp.length; if (lim && have + nN > lim) return { say: 'Not yet: ' + nm(id) + ' takes ' + lim + ' splices at most, ' + have + ' made (room for ' + Math.max(0, lim - have) + ')' };
      var Lp = function (q, i) { return q.map(function (z) { return z[i].f; }); };
      return { ok: true, say: 'Will splice ' + endName(k, id, true) + ' ' + fr(F, 'F') + ' ⇄ ' + endName(k2, id, true) + ' ' + fr(F2, 'F'), go: function () { var A0 = x.A, B0 = x.B; if (k !== A0 && k !== B0) x.A = k; if (k2 !== x.A && k2 !== x.B) x.B = k2; if (!splice(id, null, null, 0, P)) return 0; openT(id, k, Lp(P, 0)); openT(id, k2, Lp(P, 1)); return P.length; } };
    }
    if (op === 'unsplice') {
      var js = []; F.forEach(function (f) { var s0 = st(f); if (s0.j && !s0.j.found && js.indexOf(s0.j) < 0) js.push(s0.j); });
      if (!js.length) return { say: 'Nothing to unsplice: ' + w + ' not spliced here' + (F.some(function (f) { var s1 = st(f); return s1.j && s1.j.found; }) ? ' (joined as found: Straight again, on its splice)' : '') };
      return { ok: true, say: 'Will unsplice ' + js.length + ' splice' + (js.length > 1 ? 's' : '') + ' (' + fr(js.map(function (j) { return j.a.k === k ? j.a.f : j.b.f; }), 'F') + ' of ' + endName(k, id, true) + ')', go: function () { x.sel = null; return setJoins(id, 'disc', js.map(function (j) { return j.id; })); } };
    }
    if (op === 'cut' || op === 'thru') {
      if (!isMain(S, k)) return { say: 'Not yet: ' + (S.main && S.main.ends.length === 2 ? endName(k, id, true) + ' is not the main: ' : '') + 'cut and through are for the main\'s fibers passing through here' };
      var M = S.main, jo = F.filter(function (f) { return M.ends.some(function (k3) { var j = S.idx.get(JC.ekey(k3, f)); return j && !j.str; }); });
      if (jo.length) return { say: 'Not yet: ' + fr(jo, 'F') + ' of the main ' + (jo.length > 1 ? 'are' : 'is') + ' spliced here. Unsplice ' + (jo.length > 1 ? 'them' : 'it') + ' first' };
      var mk0 = F.filter(function (f) { return M.ends.some(function (k3) { return markOf(id, k3, f); }); });
      if (S.str) { var no = S.nostr, ch = op === 'cut' ? F.filter(function (f) { return no.indexOf(f) < 0; }) : F.filter(function (f) { return no.indexOf(f) >= 0; });
        if (!ch.length) return { say: fr(F, 'F') + ' of the main ' + (op === 'cut' ? 'cut, free here already' : 'straight spliced already') };
        if (op === 'thru' && mk0.length) return { say: 'Not yet: ' + fr(mk0, 'F') + ' marked here. Clear the mark first' };
        return { ok: true, say: op === 'cut' ? 'Will take ' + fr(ch, 'F') + ' of the main out of its straight splicing: cut, free on both sides' : 'Will straight splice ' + fr(ch, 'F') + ' of the main again (F to the same F)',
          go: function () { return C.change((op === 'cut' ? 'cut' : 'straight spliced again') + ' at ' + nm(id), function () { var s2 = JC.touch(ST.A, Jn(), id), n0 = (s2.nostr || []).map(Number); s2.nostr = (op === 'cut' ? n0.concat(ch) : n0.filter(function (f) { return ch.indexOf(f) < 0; })).filter(function (f, i, a) { return a.indexOf(f) === i; }).sort(num); },
            { say: nm(id) + ': ' + fr(ch, 'F') + ' of the main ' + (op === 'cut' ? 'cut, free on both sides (out of its straight splicing)' : 'straight spliced again') + ' · Undo brings ' + (ch.length > 1 ? 'them' : 'it') + ' back', always: true }); } };
      }
      var lv = F.filter(function (f) { return M.ends.some(function (k3) { return liveOf(k3).has(f); }); }), cut0 = S.cutBase || S.cut;
      if (op === 'cut') { if (lv.length) return { say: 'Not yet: ' + fr(lv, 'F') + ' of the main ' + (lv.length > 1 ? 'are' : 'is') + ' in use (live): ' + (lv.length > 1 ? 'they pass' : 'it passes') + ' through' };
        var bd = F.filter(function (f) { return !cut0.has(f) && (bldOf(M.ends[0], f) || bldOf(M.ends[1], f)); }); if (bd.length) { var bc = bldOf(M.ends[0], bd[0]) || bldOf(M.ends[1], bd[0]); return { say: 'Not yet: ' + fr(bd, 'F') + ' of the main ' + (bd.length > 1 ? 'carry' : 'carries') + ' this build (' + (bc.label || 'a connection') + ') through here' }; } }
      var tc = S.term && S.term.size ? F.filter(function (f) { return M.ends.some(function (k3) { return (S.term.get(k3) || []).indexOf(f) >= 0; }); }) : [];
      if (op === 'thru' && tc.length) return { say: 'Not yet: ' + fr(tc, 'F') + ' of the main ' + (tc.length > 1 ? 'end' : 'ends') + ' on ' + nm(id) + '\'s ports (its terminations: take ' + (tc.length > 1 ? 'them' : 'it') + ' off there first)' };
      if (op === 'thru' && mk0.length) return { say: 'Not yet: ' + fr(mk0, 'F') + ' marked here. Clear the mark first' };
      var ch2 = op === 'cut' ? F.filter(function (f) { return !cut0.has(f); }) : F.filter(function (f) { return cut0.has(f); });
      if (!ch2.length) return { say: fr(F, 'F') + ' of the main ' + (op === 'cut' ? 'cut, free here already' : 'passing through uncut already') };
      return { ok: true, say: op === 'cut' ? 'Will cut ' + fr(ch2, 'F') + ' of the main here: free on both sides, to splice' : 'Will pass ' + fr(ch2, 'F') + ' of the main through uncut (express)',
        go: function () { return C.change((op === 'cut' ? 'cut' : 'passed through') + ' at ' + nm(id), function () { var s2 = JC.touch(ST.A, Jn(), id), c0 = s2.cut.map(Number); s2.cut = (op === 'cut' ? c0.concat(ch2) : c0.filter(function (f) { return ch2.indexOf(f) < 0; })).filter(function (f, i, a) { return a.indexOf(f) === i; }).sort(num); },
          { say: nm(id) + ': ' + fr(ch2, 'F') + ' of the main ' + (op === 'cut' ? 'cut here, free on both sides' : 'passes through uncut (express)') + ' · Undo brings ' + (ch2.length > 1 ? 'them' : 'it') + ' back', always: true }); } };
    }
    if (op === 'broken' || op === 'spare' || op === 'clear') {
      var ob = op === 'clear' ? F.filter(function (f) { var s7 = seenOf(k, f); return s7 && s7.own && s7.st === 'broken'; }) : []; if (ob.length && !F.some(function (f) { return markOf(id, k, f) === 'spare'; })) return { ok: true, say: 'Will clear the mark of ' + fr(ob, 'F') + ' of ' + endName(k, id, true), go: function () { return brkOff(id, k, ob); } };
      var bad = F.filter(function (f) { var s3 = st(f); return s3.j || s3.live; });
      if (op === 'broken') { var nb = F.filter(function (f) { var s6 = seenOf(k, f); return !(s6 && s6.own && s6.st === 'broken'); }), iu = nb.filter(function (f) { return useOf(k, f); }); if (!nb.length) return { say: w + ' marked broken already' };
        return { ok: true, say: 'Will mark ' + fr(nb, 'F') + ' of ' + endName(k, id, true) + ' broken' + (iu.length ? ' (' + (iu.length < nb.length ? fr(iu, 'F') + ' ' : '') + 'in use: nothing is moved)' : ': kept out of this work'), go: function () { return brkTag(id, k, nb); } }; } /* (beta 8.3: also one in use) */
      if (op !== 'clear' && bad.length) { var s4 = st(bad[0]); return { say: 'Not yet: ' + fr(bad, 'F') + ' of ' + endName(k, id, true) + ' ' + (bad.length > 1 ? 'are' : 'is') + ' ' + (s4.live ? 'in use (live)' : 'spliced here') + ': only a free fiber is marked' + (s4.j ? ' (unsplice it first)' : '') }; }
      var bl = op === 'clear' ? [] : F.filter(function (f) { var s5 = st(f); return s5.bld; });
      if (bl.length) return { say: 'Not yet: ' + fr(bl, 'F') + ' of ' + endName(k, id, true) + ' ' + (bl.length > 1 ? 'carry' : 'carries') + ' this build (' + (st(bl[0]).bld.label || 'a connection') + ') through here' };
      var want = op === 'clear' ? '' : op, ch3 = F.filter(function (f) { return markOf(id, k, f) !== want; });
      if (!ch3.length) return { say: op === 'clear' ? 'Nothing to clear: ' + w + ' not marked' : w + ' marked ' + op + ' already' };
      return { ok: true, say: op === 'clear' ? 'Will clear the mark of ' + fr(ch3, 'F') + ' of ' + endName(k, id, true) : 'Will mark ' + fr(ch3, 'F') + ' of ' + endName(k, id, true) + ' ' + op + ': kept out of this work',
        go: function () { return C.change((want ? 'marked ' + want : 'mark cleared') + ' at ' + nm(id), function () { var A = ST.A; A.fmark = Object.assign({}, A.fmark); var at = Object.assign({}, A.fmark[id]), m = Object.assign({}, at[k]);
          ch3.forEach(function (f) { if (want) m[f] = want; else delete m[f]; }); if (Object.keys(m).length) at[k] = m; else delete at[k]; if (Object.keys(at).length) A.fmark[id] = at; else delete A.fmark[id]; if (!Object.keys(A.fmark).length) delete A.fmark; if (!want) window.GeFibMark.untag(A, k, ch3); },
          { say: nm(id) + ': ' + fr(ch3, 'F') + ' of ' + endName(k, id, true) + (want ? ' marked ' + want + ' (kept out of this work)' : ', the mark cleared') + ' · Undo brings ' + (want ? 'them back' : 'it back'), always: true }); } };
    }
    if (op === 'pig') {
      var T = window.UIterm; if (C.ptType(id) !== 'dnap' || !T || !T.pigPlan) return { say: 'Not yet: only a dummy NAP has pigtails here' };
      var sp = F.filter(function (f) { return st(f).j; }); if (sp.length) return { say: 'Not yet: ' + fr(sp, 'F') + ' of ' + endName(k, id, true) + ' spliced here. Unsplice ' + (sp.length > 1 ? 'them' : 'it') + ' first' };
      var mk2 = F.filter(function (f) { return markOf(id, k, f); }); if (mk2.length) return { say: 'Not yet: ' + fr(mk2, 'F') + ' marked here. Clear the mark first' };
      var PL = T.pigPlan(id, k, F); if (!PL || !PL.ok) return { say: (PL && PL.say) || 'Not yet' };
      /* (the main's fibers put on its pigtails are cut there, in the same step: they no longer pass through) */
      var cm = isMain(S, k) ? PL.F.filter(function (f) { return !(S.cutBase || S.cut).has(f); }) : [];
      return { ok: true, say: PL.say + (cm.length ? ' (the main cut there)' : ''), go: function () { var n0 = ST.undo.length; if (!T.pigRun(id, PL)) return 0;
        if (cm.length && ST.undo.length > n0) { C.change('cut at ' + nm(id), function () { var s2 = JC.touch(ST.A, Jn(), id); s2.cut = s2.cut.map(Number).concat(cm).filter(function (f, i, a) { return a.indexOf(f) === i; }).sort(num); }, { say: PL.done + ' · ' + fr(cm, 'F') + ' of the main cut there', always: true }); oneStep(n0); }
        return 1; } };
    }
    return { say: 'Not yet' };
  }
  /* typed: "F13-24 → F13-24 of B" (of cable 2, of left / right, of its name), "F1-12" (the same numbers to the other side), "cut F25-36",
     "through F1-12", "unsplice F1-12 of A", "broken F5", "spare F25-36", "clear F5", "pigtails F1-6" (a dummy NAP): { ok, say, go } or { say } */
  /* (beta 8.2) every order of the line, as at an ODF (odfview.js orders): one after the other, each on what the one before left, one step of Undo */
  function msTyped(id, s) {
    var L = window.UIodf.orders(s, 'F'); if (L.length < 2) return msOne(id, L[0] || ''); var Q = L.map(function (o) { return msOne(id, o); }), bad = Q.map(function (q) { return !!q && q.ok; }).indexOf(false);
    if (bad >= 0) return { say: (bad + 1) + '. ' + (Q[bad] ? Q[bad].say : L[bad]) };
    return { ok: true, say: Q.map(function (q, i) { return (i + 1) + '. ' + q.say; }).join(' · '), go: function () { var n0 = ST.undo.length, n = 0; L.forEach(function (o) { var q = msOne(id, o); if (q && q.ok && q.go()) n++; }); oneStep(n0); return n; } };
  }
  function msOne(id, s) {
    var cs = cur(id), S = cs.S, x = cs.x, t = String(s || '').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim(), lo = t.toLowerCase(); if (!t) return null;
    var ks = endsList(id, S), dn = C.ptType(id) === 'dnap';
    var VB = /^(cut|through|thru|pass(?: through| thru)?|uncut|express|unsplice|disconnect|broken|spare|clear|unmark|(?:to )?(?:its )?pigtails?|drop|terminate)\b/, vb = (lo.match(VB) || [])[1] || '';
    if (!vb) { var ve = lo.match(/\b(cut|through|thru|uncut|express|unsplice|disconnect|broken|spare|clear|unmark|pigtails?)$/); if (ve) { vb = ve[1]; lo = lo.slice(0, lo.length - ve[0].length).trim(); } } else lo = lo.slice(vb.length).trim();
    var op = !vb ? 'pair' : /^cut$/.test(vb) ? 'cut' : /^(through|thru|pass|uncut|express)/.test(vb) ? 'thru' : /^(unsplice|disconnect)$/.test(vb) ? 'unsplice' : vb === 'broken' ? 'broken' : vb === 'spare' ? 'spare' : /^(clear|unmark)$/.test(vb) ? 'clear' : 'pig';
    var fib = function (q) { var m = q.match(/(?:^|[^a-z])f(?:ibers?)?\s*(\d[\d\s,-]*)/); return m ? SP.parseRanges(m[1].replace(/[\s,-]+$/, '')) : null; };
    var cab = function (q) {
      var m = q.match(/\b(?:of|on|in)\s+(.+)$/), r = m ? m[1].trim() : ''; if (!r) return { k: '' };
      var c = r.match(/^(?:cable\s*)?(\d+)$/); if (c) return ks[+c[1] - 1] ? { k: ks[+c[1] - 1] } : { say: 'Not yet: no cable ' + c[1] + ' here (' + ks.length + ' cable ends: 1 to ' + ks.length + ')' };
      if (r === 'left') return { k: x.A }; if (r === 'right') return { k: x.B }; if (r === 'main' && S.main && S.main.ends.length === 2) return { k: S.main.ends[0] };
      var tg = ks.filter(function (k) { return String(leadOf(id, k).tag || '').toLowerCase() === r; }); if (tg.length) return { k: tg[0] };
      var nmk = ks.filter(function (k) { var n0 = endName(k, id, true).toLowerCase(); return n0 === r || n0.indexOf(r) >= 0; }); if (nmk.length === 1) return { k: nmk[0] };
      return { say: 'Not yet: no cable "' + r + '" here (' + ks.map(function (k, i) { return (leadOf(id, k).tag || i + 1); }).join(', ') + ')' };
    };
    var help = 'Type: F13-24 to F13-24 of B, cut F25-36, through F1-12, unsplice F1-12, broken F5, spare F25-36' + (dn ? ', pigtails F1-6' : '');
    if (op === 'pair') {
      var parts = lo.split(/\s*(?:→|->|=>|>|\bto\b)\s*/), L0 = fib(parts[0] || ''), R0 = parts.length > 1 ? fib(parts[1]) : null;
      if (!L0 || !L0.length) return { say: help };
      var c1 = cab(parts[0]); if (c1.say) return c1; var c2 = parts.length > 1 ? cab(parts[1]) : { k: '' }; if (c2.say) return c2;
      var k1 = c1.k || x.A, k2 = c2.k || (k1 === x.B ? x.A : x.B);
      if (parts.length > 1 && (!R0 || !R0.length)) return { say: 'Not yet: which fibers on the other side? (' + fr(L0, 'F') + ' to F1-12 of B)' };
      return msPlan(id, 'pair', k1, L0, k2, R0 && R0.length ? R0 : L0.slice());
    }
    var F = fib(lo); if (!F || !F.length) return { say: 'Not yet: which fibers? (' + vb + ' F1-12)' };
    var c3 = cab(lo); if (c3.say) return c3;
    var k3 = c3.k || ((op === 'cut' || op === 'thru') && S.main && S.main.ends.length === 2 ? (isMain(S, x.A) ? x.A : S.main.ends[0]) : x.A);
    return msPlan(id, op, k3, F);
  }
  /* the plans of the picked: one side (to the same numbers or the next free on the other side), both sides (each to each in order) */
  function msPlans(id) {
    var cs = cur(id), S = cs.S, x = cs.x, LA = msOf(x, x.A), LB = msOf(x, x.B), one = LA.length ? x.A : x.B, L = LA.length ? LA : LB, ot = one === x.A ? x.B : x.A, o = {};
    if (LA.length && LB.length) o.pair = msPlan(id, 'pair', x.A, LA, x.B, LB);
    else if (L.length) { o.same = msPlan(id, 'pair', one, L, ot, L.slice()); var ff = freeRunOf(S, ot, L.length); o.next = ff ? msPlan(id, 'pair', one, L, ot, ff) : { say: 'Not yet: fewer than ' + L.length + ' free fibers on ' + endName(ot, id, true) }; }
    var all = [[x.A, LA], [x.B, LB]].filter(function (q) { return q[1].length; });
    ['unsplice', 'cut', 'thru', 'broken', 'spare', 'clear', 'pig'].forEach(function (op) {
      var Ps = all.map(function (q) { return msPlan(id, op, q[0], q[1]); }), ok = Ps.filter(function (q) { return q.ok; });
      if (op === 'cut' || op === 'thru') { var mq = all.filter(function (q) { return isMain(S, q[0]); }); if (!mq.length) { o[op] = null; return; } Ps = [msPlan(id, op, mq[0][0], mq.reduce(function (a, q) { return a.concat(q[1].filter(function (f) { return a.indexOf(f) < 0; })); }, []).sort(num))]; ok = Ps.filter(function (q) { return q.ok; }); }
      if (op === 'pig' && C.ptType(id) !== 'dnap') { o[op] = null; return; }
      o[op] = !ok.length ? { say: (Ps[0] || {}).say || 'Not yet' } : { ok: true, say: ok.map(function (q) { return q.say; }).join(' · '), go: function () { var n0 = ST.undo.length, n = 0; ok.forEach(function (q, i) { var g = Ps.indexOf(q), r = i && all[g] ? msPlan(id, op, all[g][0], all[g][1]) : q; if (r.ok && r.go()) n++; }); oneStep(n0); return n; } };
    });
    return o;
  }
  /* the buffers of fibers F of cable end k opened on the diagram (the splices just made in sight) */
  function openT(id, k, F) { var p = pcOf(k), fp = (p && p.fpt) || 12, key = id + '|' + k; ST.splOpen = ST.splOpen || {}; var o = ST.splOpen[key] = Object.assign({}, ST.splOpen[key]); F.forEach(function (f) { o[Math.ceil(f / fp)] = 1; }); }
  /* the steps made since the undo list was n0 long, one step (Undo takes them back together) */
  function oneStep(n0) { if (ST.undo.length > n0 + 1) { var f0 = ST.undo[n0]; ST.undo.splice(n0); ST.undo.push({ s: f0.s, what: f0.what }); } }
  /* free fibers in a row on cable end k (the first run long enough), else null */
  function freeRunOf(S, k, n) { var f = lowestFree(S, k, 1, n); if (!f) return null; var o = []; for (var i = 0; i < n; i++) o.push(f + i); return o; }
  function msRun(id, PL) {
    var x = cur(id).x; if (!PL || !PL.ok) { if (PL) window.UI.toast(PL.say, 'bad'); return false; }
    var r = PL.go(); if (r) { if (x.ms) { if (x.ms.on) x.ms.set = {}; else x.ms = null; } x.typed = ''; window.UIpanel.renderPanel(); }
    return !!r;
  }
  function msTop(id, S, x) {
    var on = !!(x.ms && x.ms.on), T = x.typed || '', P0 = T ? msTyped(id, T) : null, dn = C.ptType(id) === 'dnap';
    return window.UIodf.typeRow({ box: 'cxMs', cls: 'cxms', id: 'cxType', go: 'cxGo', say: 'cxSay', act: 'data-cx="msgo"', v: T, off: !(P0 && P0.ok), msg: P0 ? P0.say : '', bad: !!P0 && !P0.ok, ph: 'F13-24 to F13-24 of B, cut F25-36', aria: 'Type a change: F13-24 to F13-24 of B, cut F25-36, through F1-12, unsplice F1-12, broken F5, spare F25-36' + (dn ? ', pigtails F1-6' : ''),
      pick: '<button type="button" class="chip sm" data-cx="ms" aria-pressed="' + on + '" title="Tap fibers on either side, or a buffer\'s heading, or drag along a side; then splice them, unsplice, through, cut or mark them">Pick several</button>', keys: [['F', 'F fibers'], ['to', 'to']].concat(endsList(id, S).map(function (k) { var l = leadOf(id, k).tag; return ['of ' + l, 'of ' + l]; }).filter(function (q) { return /[A-Z]$/.test(q[0]); }).slice(0, 5), [[',', ', next'], ['cut', 'cut'], ['through', 'through'], ['unsplice', 'unsplice'], ['broken', 'broken'], ['spare', 'spare']]) });
  }
  function msBar(id, S, x) {
    var LA = msOf(x, x.A), LB = msOf(x, x.B), n = LA.length + LB.length, done = '<button type="button" class="chip sm" data-cx="msdone">Done</button>';
    if (!n) return '<div class="selbar msbar" id="cxMsBar"><b>Pick several</b><small>Tap fibers on either side, or a buffer\'s heading; or drag along a side.</small><div class="chips">' + done + '</div></div>';
    var MP = msPlans(id), b = function (v, label, cls) { var q = MP[v]; if (q === null || q === undefined) return ''; return '<button type="button" class="chip sm' + (cls ? ' ' + cls : '') + '" data-cx="msdo" data-v="' + v + '"' + (q.ok ? ' title="' + esc(q.say) + '"' : ' disabled title="' + esc(q.say) + '"') + '>' + label + '</button>'; };
    var w = [LA.length ? 'Left ' + fr(LA, 'F') : '', LB.length ? 'Right ' + fr(LB, 'F') : ''].filter(Boolean).join(' · ');
    var c = { sp: 0, fr: 0, mk: 0 }; [[x.A, LA], [x.B, LB]].forEach(function (q) { var lv = liveOf(q[0]); q[1].forEach(function (f) { var s0 = fstate(S, q[0], f, lv); if (s0.j) c.sp++; else if (s0.mark) c.mk++; else if (!s0.live && !s0.ex) c.fr++; }); });
    return '<div class="selbar msbar" id="cxMsBar" role="group" aria-label="Picked fibers"><b>' + esc(w) + ' · ' + n + ' fiber' + (n > 1 ? 's' : '') + ' picked</b><small>' + c.sp + ' spliced · ' + c.fr + ' free · ' + c.mk + ' marked</small><div class="chips">' +
      (MP.pair ? b('pair', 'Splice them') : b('same', 'Splice: same numbers') + b('next', 'Splice: next free')) + b('unsplice', 'Unsplice', 'bad') + b('thru', 'Through') + b('cut', 'Cut') + b('pig', 'To its pigtails') +
      b('broken', '<i class="sw broken"></i>Broken') + b('spare', 'Spare') + b('clear', 'Clear mark') + done + '</div></div>';
  }
  function msBind(id) {
    var ty = $('cxType'); if (!ty || ty._b) return; ty._b = 1;
    ty.addEventListener('input', function () { var x = cur(id).x, P0 = msTyped(id, x.typed = ty.value), sy = $('cxSay'), g = $('cxGo'); if (sy) { sy.hidden = !P0; sy.textContent = P0 ? P0.say : ''; sy.classList.toggle('bad', !!P0 && !P0.ok); } if (g) g.disabled = !(P0 && P0.ok); });
    ty.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; e.preventDefault(); act('msgo'); });
  }

  /* ---------- the pointer on the fibers: a tap picks a fiber (a spliced one: its splice), a drag from one side to the other splices ---------- */
  var drag = null;
  function svgPt(sv, e) { var p = sv.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; var m = sv.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 }; }
  function dotOf(el) { var g = el && el.closest && el.closest('[data-cx="dot"]'); return g ? { k: g.getAttribute('data-k'), f: +g.getAttribute('data-f'), side: g.getAttribute('data-side') } : null; }
  function bind() {
    var sv = $('splSvg'); if (!sv) return;
    sv.addEventListener('pointerdown', function (e) { var d = dotOf(e.target); if (!d) return; e.preventDefault(); try { sv.setPointerCapture(e.pointerId); } catch (x) { /* none */ }
      var c = e.target.closest('[data-cx="dot"]').querySelector('circle:last-of-type'); drag = { d: d, x: e.clientX, y: e.clientY, moved: false, cx: +c.getAttribute('cx'), cy: +c.getAttribute('cy') }; });
    /* (stage 38, item 145) along one side: its fibers from the first to the last lit as it goes, picked when let go */
    var lit = function (t) { sv.querySelectorAll('.dot.msv').forEach(function (g) { g.classList.remove('msv'); }); if (!t) return; var a = Math.min(t.f0, t.f1), b = Math.max(t.f0, t.f1);
      sv.querySelectorAll('.dot[data-side="' + t.side + '"]').forEach(function (g) { var f = +g.getAttribute('data-f'); if (f >= a && f <= b) g.classList.add('msv'); }); };
    sv.addEventListener('pointermove', function (e) { if (!drag) return; if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; drag.moved = true;
      var r = $('splRub'), p = svgPt(sv, e), t = dotOf(document.elementFromPoint(e.clientX, e.clientY)), one = t && t.side === drag.d.side && t.k === drag.d.k;
      if (one || (drag.along && !t)) { if (one) drag.along = { side: t.side, f0: drag.d.f, f1: t.f }; r.setAttribute('visibility', 'hidden'); lit(drag.along); return; }
      drag.along = null; lit(null); r.setAttribute('x1', drag.cx); r.setAttribute('y1', drag.cy); r.setAttribute('x2', p.x); r.setAttribute('y2', p.y); r.setAttribute('visibility', 'visible'); });
    var up = function (e) { var D = drag; drag = null; if (!D) return; var r = $('splRub'); if (r) r.setAttribute('visibility', 'hidden'); lit(null);
      if (D.moved && D.along && !ST.viewOnly) { var t1 = dotOf(document.elementFromPoint(e.clientX, e.clientY)), f1 = t1 && t1.side === D.d.side && t1.k === D.d.k ? t1.f : D.along.f1, id1 = ST.panel.at.slice(4), x1 = cur(id1).x, Lr = [];
        for (var q = Math.min(D.d.f, f1); q <= Math.max(D.d.f, f1); q++) Lr.push(q); if (Lr.length < 2) return;
        msAdd(x1, D.d.k, Lr); x1.ms.on = true; x1.pick = null; x1.sel = null; window.UIpanel.renderPanel(); return; }
      if (D.moved) { var t = dotOf(document.elementFromPoint(e.clientX, e.clientY)); if (t && t.side !== D.d.side) { var id = ST.panel.at.slice(4), cs = cur(id), x = cs.x, lv = fstate(cs.S, D.d.k, D.d.f, liveOf(D.d.k)).live || fstate(cs.S, t.k, t.f, liveOf(t.k)).live;
        (lv ? found : splice)(id, D.d.side === 'L' ? D.d : t, D.d.side === 'L' ? t : D.d, cnt(x)); } return; } /* (item 59: from or to a fiber in use: joined as found) */
      tap(D.d); };
    sv.addEventListener('pointerup', up); sv.addEventListener('pointercancel', function () { drag = null; lit(null); var r = $('splRub'); if (r) r.setAttribute('visibility', 'hidden'); });
    var id0 = String(ST.panel.at || '').slice(4); if (id0) msBind(id0);
  }
  function tap(d) {
    var id = ST.panel.at.slice(4), cs = cur(id), S = cs.S, x = cs.x, s = fstate(S, d.k, d.f, liveOf(d.k));
    if (x.ms && x.ms.on) { msAdd(x, d.k, [d.f], !!x.ms.set[msK(d.k, d.f)]); x.pick = null; x.sel = null; window.UIpanel.renderPanel(); return; } /* (stage 38, item 145) */
    /* (item 59) a fiber in use on either side: the two joined as found (an existing join); else a splice of this work */
    if (x.pick && x.pick.side !== d.side) { var p = x.pick, L2 = p.side === 'L' ? p : d, R2 = p.side === 'L' ? d : p; if (p.live || s.live) found(id, L2, R2, cnt(x)); else splice(id, L2, R2, cnt(x)); return; }
    if (s.j) { x.sel = s.j.id; x.pick = null; var cj = connOfJoin(s.j); if (cj) ST.focusConn = cj.id; window.UIpanel.renderPanel(); return; }
    if (s.live) { var lp = x.pick && x.pick.k === d.k && x.pick.f === d.f; x.pick = lp ? null : { k: d.k, f: d.f, side: d.side, live: true }; x.sel = null; window.UIpanel.renderPanel(); if (!lp) window.UI.toast('F' + d.f + ' of ' + endName(d.k, id, true) + ' is in use: tap the fiber it is joined to on the other side (as found)'); return; }
    x.pick = x.pick && x.pick.k === d.k && x.pick.f === d.f ? null : d; x.sel = null; window.UIpanel.renderPanel();
  }
  window.UIspl = { tagOf: tagOf, setSpares: setSpares, sparesOf: sparesOf, sidesLit: sidesLit, othersLit: othersLit, found: found, straightAgain: straightAgain, orient: orient, leadOf: leadOf, setJoins: setJoins, discParts: discParts, mainHtml: mainHtml, pairSVG: pairSVG, body: body, cnt: cnt, html: html, bind: bind, act: act, splice: splice, tap: tap, cur: cur, endName: endName, confText: confText, STN: STN };
})();
