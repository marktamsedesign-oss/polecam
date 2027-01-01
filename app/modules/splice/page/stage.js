/* G-eSAA · Splicing details · the page (part 2: the stage: the sheet drawn, zoom and pan, tap, select, drag, size, turn) */
(function () {
  'use strict';
  var C = window.UIcore, ST = C.ST, $ = C.$, esc = C.esc, SP = C.SP, H = C.H;
  var LAY = SP.LAYERS, CAP = SP.CAP || 0.718;
  var rgbOf = function (p) { return (p.col && p.col.rgb) || (LAY[p.lay] || LAY.TEXT)[1]; };
  var lwOf = function (p) { return p.lw || (LAY[p.lay] || LAY.TEXT)[2]; };
  var dashOf = function (p) { return p.dash != null ? !!p.dash : !!(LAY[p.lay] || [])[3]; }; /* ((stage 40, item 153) a line of its own look) */
  var f2 = function (v) { return Math.round(v * 100) / 100; };

  /* ---------- the sheet as SVG: the engine's primitives, each part a group (data-part) a tap can find ---------- */
  function primSVG(p) {
    var c = rgbOf(p);
    if (p.k === 'pl') return '<' + (p.close ? 'polygon' : 'polyline') + ' points="' + p.pts.map(function (q) { return f2(q[0]) + ',' + f2(H - q[1]); }).join(' ') + '" fill="none" stroke="' + c + '" stroke-width="' + f2(Math.max(0.12, lwOf(p))) + '"' + (dashOf(p) ? ' stroke-dasharray="2.6 1.3"' : '') + ' stroke-linejoin="round"/>';
    if (p.k === 'fl') return '<polygon points="' + p.pts.map(function (q) { return f2(q[0]) + ',' + f2(H - q[1]); }).join(' ') + '" fill="' + c + '"/>';
    if (p.k === 'ci') return '<circle cx="' + f2(p.c[0]) + '" cy="' + f2(H - p.c[1]) + '" r="' + f2(p.r) + '" fill="' + (p.fill ? c : 'none') + '" stroke="' + c + '" stroke-width="' + f2(Math.max(0.12, lwOf(p))) + '"/>';
    if (p.k === 'tx' && SP.txSVG) return SP.txSVG(p, H, c, f2, esc); /* ((stage 37, item 138) as the engine's toSVG: its font, italic, underline, shadow) */
    if (p.k === 'tx') { var x = f2(p.p[0]), y = f2(H - p.p[1]); return '<text x="' + x + '" y="' + y + '" font-size="' + f2(p.h / CAP) + '"' + (p.bold ? ' font-weight="bold"' : '') + ' fill="' + (c === '#ffffff' && !p.wt ? '#111111' : c) + '" text-anchor="' + (p.al === 'c' ? 'middle' : p.al === 'r' ? 'end' : 'start') + '"' + (p.rot ? ' transform="rotate(' + f2(-p.rot) + ' ' + x + ' ' + y + ')"' : '') + '>' + esc(p.s) + '</text>'; }
    return '';
  }
  function sheetSVG(prims) {
    var o = [], cur = null;
    /* ((stage 32, item 93) a cable's words' arrow: a group of its own (data-ldr), drawn again while its words or its oval are dragged) */
    prims.forEach(function (p) { var k = p.part || (p.ldr ? '>' + p.ldr : ''); if (k !== cur) { if (cur !== null) o.push('</g>'); o.push('<g' + (k ? (k[0] === '>' ? ' data-ldr="' + esc(k.slice(1)) + '"' : ' data-part="' + esc(k) + '"') : '') + '>'); cur = k; } o.push(primSVG(p)); });
    if (cur !== null) o.push('</g>'); return o.join('');
  }
  function renderStage() {
    var O = C.out(), sv = $('sv');
    /* (item 85) model space: an open canvas (no border, no title block), the sheets' frames drawn on it */
    sv.innerHTML = '<g class="sheet"><rect x="-30000" y="-30000" width="60000" height="60000" fill="#ffffff"/>' + sheetSVG(O.prims) + '</g><g id="selL"></g>';
    if (!ST.vb[ST.view]) fit(); else applyVB(); drawSel();
  }
  /* ---------- the view: the sheet in the stage, zoomed and panned (screen mm: x right, y down) ---------- */
  function stageRect() { return $('stage').getBoundingClientRect(); }
  function padBottom() { if (!C.phone()) return 0; var pn = $('panel'), pk = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--peek')) || 88, h = pn ? pn.getBoundingClientRect().height : pk; return Math.min(window.innerHeight * 0.6, (ST.panelOn ? Math.max(pk, h) : pk)) + 4; }
  function fit() {
    /* (item 85) the drawing and its sheets' frames, all of them */
    var U = null; C.out().boxes.forEach(function (e) { var b = e.box; U = U ? [Math.min(U[0], b[0]), Math.min(U[1], b[1]), Math.max(U[2], b[2]), Math.max(U[3], b[3])] : b.slice(); });
    if (!U) U = [0, 0, C.W0, H]; U = [U[0] - 6, U[1] - 6, U[2] + 6, U[3] + 6];
    var bw = U[2] - U[0], bh = U[3] - U[1], r = stageRect(), top = 64, bot = padBottom() + 8, w = Math.max(100, r.width - 16), h = Math.max(100, r.height - top - bot), k = Math.min(w / bw, h / bh);
    var vw = r.width / k, vh = r.height / k, cx = (U[0] + U[2]) / 2, cy = H - (U[1] + U[3]) / 2 - ((top - bot) / 2) / k;
    ST.vb[ST.view] = { x: cx - vw / 2, y: cy - vh / 2, w: vw, h: vh }; applyVB();
  }
  function applyVB() { var v = ST.vb[ST.view], sv = $('sv'); if (!v) return; sv.setAttribute('viewBox', [v.x, v.y, v.w, v.h].map(f2).join(' ')); }
  var k = function () { var r = stageRect(), v = ST.vb[ST.view]; return r.width / v.w; }; /* pixels a mm */
  /* (stage 31) the drawing's own mapping (its viewBox, as the browser fits it into the stage): the stage can change its shape after a fit */
  function toMM(cx, cy) { var sv = $('sv'), m = sv && sv.getScreenCTM ? sv.getScreenCTM() : null; if (m && m.a) { var t = sv.createSVGPoint(); t.x = cx; t.y = cy; var q = t.matrixTransform(m.inverse()); return [q.x, q.y]; }
    var r = stageRect(), v = ST.vb[ST.view]; return [v.x + (cx - r.left) / r.width * v.w, v.y + (cy - r.top) / r.height * v.h]; }
  function zoomAt(f, cx, cy) {
    var v = ST.vb[ST.view], r = stageRect(); if (cx == null) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
    var m = toMM(cx, cy), nw = Math.min(C.W0 * 4, Math.max(8, v.w / f)), s = nw / v.w;
    ST.vb[ST.view] = { x: m[0] - (m[0] - v.x) * s, y: m[1] - (m[1] - v.y) * s, w: nw, h: v.h * s }; applyVB(); drawSel();
  }
  /* the view moved so that a part is in the middle (and big enough to see) */
  function showPart(key, minPx) {
    var b = boxOf(key); if (!b) return; var r = stageRect(), v = ST.vb[ST.view] || {}, w = b[2] - b[0], h = b[3] - b[1], kk = r.width / v.w;
    var need = minPx || 140, kz = Math.max(kk, Math.min(need / Math.max(w, 1), need / Math.max(h, 1), 9));
    if (Math.max(w, h) * kk < need) { var vw = r.width / kz, vh = r.height / kz; ST.vb[ST.view] = { x: (b[0] + b[2]) / 2 - vw / 2, y: H - (b[1] + b[3]) / 2 - vh / 2, w: vw, h: vh }; }
    else { ST.vb[ST.view] = { x: (b[0] + b[2]) / 2 - v.w / 2, y: H - (b[1] + b[3]) / 2 - v.h / 2, w: v.w, h: v.h }; }
    applyVB(); drawSel();
  }
  function flash(key) { var b = boxOf(key); if (!b) return; var L = $('selL'); if (!L) return; var g = 1.2; L.insertAdjacentHTML('beforeend', '<rect class="flash" x="' + f2(b[0] - g) + '" y="' + f2(H - b[3] - g) + '" width="' + f2(b[2] - b[0] + 2 * g) + '" height="' + f2(b[3] - b[1] + 2 * g) + '" rx="1"/>'); setTimeout(drawSel, 2600); }

  /* ---------- a tap: the part under it (nearest of what is drawn there), sheet mm (y up) ---------- */
  function boxOf(key) { return C.boxK(key); } /* ([E56] a group's too: its pieces' together) */
  function dSeg(px, py, a, b) { var vx = b[0] - a[0], vy = b[1] - a[1], L = vx * vx + vy * vy, t = L ? Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / L)) : 0; return Math.hypot(px - a[0] - t * vx, py - a[1] - t * vy); }
  function inPoly(px, py, pts) { var c = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) { var a = pts[i], b = pts[j]; if ((a[1] > py) !== (b[1] > py) && px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function dPrim(p, x, y) {
    if (p.k === 'pl' || p.k === 'fl') { if (p.k === 'fl' && inPoly(x, y, p.pts)) return 0; var d = Infinity, n = p.pts.length; for (var i = 0; i + 1 < n; i++) d = Math.min(d, dSeg(x, y, p.pts[i], p.pts[i + 1])); if (p.close && n > 2) d = Math.min(d, dSeg(x, y, p.pts[n - 1], p.pts[0])); return d; }
    if (p.k === 'ci') { var dc = Math.hypot(x - p.c[0], y - p.c[1]); return p.fill || p.r < 1.5 ? Math.max(0, dc - p.r) : Math.abs(dc - p.r); }
    if (p.k === 'tx') { var b = SP.primBox([p]); return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] ? 0 : Math.max(b[0] - x, 0, x - b[2]) + Math.max(b[1] - y, 0, y - b[3]); }
    return Infinity;
  }
  /* every part under the point, the nearest (then the smallest) first: a tap takes the first; (demo 5) a slower second tap on the same spot the next */
  function hitAll(cx, cy) { var m = toMM(cx, cy); return hitIn(C.out(), m[0], H - m[1], 7 / k()); }
  function hitIn(O, x, y, tol) {
    var L = [];
    O.boxes.forEach(function (e, key) {
      var b = e.box; if (x < b[0] - tol || x > b[2] + tol || y < b[1] - tol || y > b[3] + tol) return;
      var d = Infinity; e.idx.forEach(function (i) { var p = O.prims[i]; if (p && p.part === key) d = Math.min(d, dPrim(p, x, y)); });
      if (d > tol) return; L.push({ key: key, d: d, area: (b[2] - b[0]) * (b[3] - b[1]) + (key === 'title' ? 1e6 : 0) });
    });
    L.sort(function (a, b) { return Math.abs(a.d - b.d) > 0.15 ? a.d - b.d : a.area - b.area; });
    return L.map(function (h) { return h.key; });
  }
  function hitAt(cx, cy) { return hitAll(cx, cy)[0] || null; }
  /* (stage 34, item 111, the owner: "unable to select elements or labels ... (check others as well)") a tap or a right-click inside an element's
     own box where nothing of it is drawn (the detailed drawing's closures, ODFs and dummy NAPs are a frame round their rows): that element, the
     smallest when one is inside another. A drag from there still draws a selection box (onDown keeps hitAt). */
  function insideAt(cx, cy) { var m = toMM(cx, cy); return insideIn(C.out(), m[0], H - m[1]); }
  function insideIn(O, x, y) {
    var best = null, ba = Infinity;
    O.boxes.forEach(function (e, key) { if (!/^sym:/.test(key)) return; var b = e.box; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return; var ar = (b[2] - b[0]) * (b[3] - b[1]); if (ar < ba) { ba = ar; best = key; } });
    return best;
  }
  function pickAt(cx, cy) { return hitAt(cx, cy) || insideAt(cx, cy); }
  /** (item 69) the screen point (the page's client px) of a sheet point (mm, y up), and the parts there */
  function scrOf(xy) { var sv = $('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = xy[0]; t.y = H - xy[1]; var q = t.matrixTransform(m); return [q.x, q.y]; }
  function hitAllMM(xy) { var s = scrOf(xy); return hitAll(s[0], s[1]); }

  /* ---------- (stage 32, item 91, the owner: "if clicked and drag from left to right creates a selection box that selects only objects completely
     inside the box, while dragging from right to left creates a selection box that selects anything inside or touched by the box") a box picks
     elements, cables' bundles (lines) and words, never a fiber, a splice or a port row on its own, nor a sheet's frame, the legend or the title ---------- */
  var boxable = function (k) { var a = String(k).split(':')[0]; return /^(sym|lbl|tag|cab|clbl|len|note)$/.test(a) || (a === 'fib' && ST.view !== 'det'); };
  function segIn(a, b, x0, y0, x1, y1) { /* (Liang-Barsky: the segment a-b meets the box) */
    var t0 = 0, t1 = 1, dx = b[0] - a[0], dy = b[1] - a[1], P = [-dx, dx, -dy, dy], Q = [a[0] - x0, x1 - a[0], a[1] - y0, y1 - a[1]];
    for (var i = 0; i < 4; i++) { if (!P[i]) { if (Q[i] < 0) return false; continue; } var r = Q[i] / P[i]; if (P[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } }
    return true;
  }
  function touches(p, x0, y0, x1, y1) {
    if (p.k === 'pl' || p.k === 'fl') { var n = p.pts.length; for (var i = 0; i + 1 < n; i++) if (segIn(p.pts[i], p.pts[i + 1], x0, y0, x1, y1)) return true; if ((p.close || p.k === 'fl') && n > 2 && segIn(p.pts[n - 1], p.pts[0], x0, y0, x1, y1)) return true; return n === 1 && segIn(p.pts[0], p.pts[0], x0, y0, x1, y1); }
    if (p.k === 'ci') { var cx = Math.max(x0, Math.min(x1, p.c[0])), cy = Math.max(y0, Math.min(y1, p.c[1])), d = Math.hypot(cx - p.c[0], cy - p.c[1]); return d <= p.r; }
    var b = SP.primBox([p]); return !(b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1);
  }
  /** the parts in the box from p0 to p1 (sheet mm, y up): mode 'w' (a window) wholly inside, 'c' (a crossing) inside or touched */
  function inBox(p0, p1, mode) {
    var O = C.out(), x0 = Math.min(p0[0], p1[0]), x1 = Math.max(p0[0], p1[0]), y0 = Math.min(p0[1], p1[1]), y1 = Math.max(p0[1], p1[1]), out = [];
    O.boxes.forEach(function (e, k) {
      if (!boxable(k)) return; var b = e.box, inside = b[0] >= x0 && b[2] <= x1 && b[1] >= y0 && b[3] <= y1;
      if (inside) { out.push(k); return; } if (mode === 'w' || b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1) return;
      if (e.idx.some(function (i) { var q = O.prims[i]; return q && q.part === k && touches(q, x0, y0, x1, y1); })) out.push(k);
    });
    return out;
  }
  /** (item 92) of what is moved together, what moves of itself: an element's words, tags, splices and ports go with it; a cable's words with its
     line (single line; on the detailed drawing a bundle's words stay where they are, Q6); a cable (and its words) between two elements moved together with them (it is drawn again between them) */
  function rootsOf(keys) {
    var set = {}; keys.forEach(function (k) { set[k] = 1; });
    var ends = function (k) { var c = String(C.partInfo(k).cab || '').split('~'); return c.length >= 3 ? [c[1], c[2]] : null; };
    return keys.filter(function (k) {
      var a = C.pkOf(k); /* (beta 7.57, E2: a part's key read by the engine's partParse) */
      if ((a.kind === 'lbl' || a.kind === 'tag' || a.kind === 'spl' || a.kind === 'port') && set['sym:' + a.id]) return false;
      if (a.kind === 'fib' && ST.view !== 'det' && a.id != null && set['sym:' + a.id]) return false;
      if (a.kind === 'cab' || a.kind === 'clbl' || a.kind === 'len') {
        if (a.kind !== 'cab' && ST.view !== 'det' && set['cab:' + a.cab]) return false; /* (the detailed drawing: a bundle's words stay where they are, Q6) */
        var e = ends(k); if (e && set['sym:' + e[0]] && set['sym:' + e[1]]) return false;
      }
      return true;
    });
  }

  /* ---------- the selection: a box round each part (the Drawing's), its corner squares size it, its round handle turns it ---------- */
  /* (demo 7, item 52: "the animated connection is continuous (no gaps or restarts)") its lines chained end to end into one polyline each (the
     single line's cables across the symbols between them), so the moving dash runs on without restarting */
  function chainPl(polys, tol) {
    var left = polys.map(function (p) { return p.slice(); }), out = [], d = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }, d0 = d;
    /* (the detailed drawing: a fiber passing a closure uncut goes on at the same height: bridged across the box) */
    if (typeof tol === 'object') { var T0 = tol; d = function (a, b) { var e = d0(a, b); return e <= T0.near || (Math.abs(a[1] - b[1]) < T0.dy && Math.abs(a[0] - b[0]) <= T0.dx) ? 0 : e + 1e9; }; tol = 0; }
    while (left.length) {
      var c = left.shift(), grown = true;
      /* the nearest piece first, so a closure's own line is taken before a bridge across it (no stretch drawn twice) */
      while (grown) { grown = false; var bi = -1, bw = 0, bv = Infinity, h = c[0], t = c[c.length - 1];
        for (var i = 0; i < left.length; i++) { var q = left[i], r = q.slice().reverse();
          [[d(t, q[0]), 1, q], [d(t, r[0]), 1, r], [d(h, q[q.length - 1]), 0, q], [d(h, r[r.length - 1]), 0, r]].forEach(function (o, w) { var v = o[0] <= tol ? (w % 2 ? d0(w < 2 ? t : h, w < 2 ? r[0] : r[r.length - 1]) : d0(w < 2 ? t : h, w < 2 ? q[0] : q[q.length - 1])) : Infinity; if (v < bv) { bv = v; bi = i; bw = w; } }); }
        if (bi < 0) break; var q2 = left[bi], r2 = q2.slice().reverse();
        c = bw === 0 ? c.concat(q2) : bw === 1 ? c.concat(r2) : bw === 2 ? q2.concat(c) : r2.concat(c); left.splice(bi, 1); grown = true; }
      out.push(c.filter(function (pt, j) { return !j || d0(pt, c[j - 1]) > 1e-6; }));
    }
    return out;
  }
  /* the lines of a lit way on a drawing's prims */
  function linesOf(prims, parts) {
    var set = {}, ps = [], ln = {}; parts.forEach(function (k2) { set[k2] = 1; var m = /^lane:(.+)\|(\d+)$/.exec(k2); if (m) (ln[m[1]] = ln[m[1]] || {})[m[2]] = 1; });
    /* (item 73: 'cab:<key>@FIBER_ACTIVE', one layer of a part; stage 30, item 82: 'lane:<key>|13', the lane of the rest that carries F13 and its passes) */
    var onLane = function (p) { return p.lnf && p.lnc && p.lnc.some(function (n) { return ln[n] && p.lnf.some(function (f) { return ln[n][f]; }); }); };
    prims.forEach(function (p) { if (p.k === 'pl' && ((p.part && (set[p.part] || set[p.part + '@' + p.lay] || (p.way && set[p.part + '@way']))) || onLane(p)) && p.pts && p.pts.length > 1) ps.push(p.pts); });
    return ps;
  }
  function flowG(parts, color, attr, cls) {
    var ps = linesOf(C.out().prims, parts);
    if (!ps.length) return '';
    /* (beta 7.33, the owner's photo 1: on a phone the moving dash sat as thick blocks along the cable) its width and dashes in the sheet's own
       units, worked out here for the zoom: about 2 mm of sheet wide and 4 mm dashes, as demo 7 showed them on a computer, never under 2 px or
       over the computer's 3.5 / 4.5 px. Fixed screen pixels (vector-effect: non-scaling-stroke) made them 5 to 7 mm of sheet at a phone's fit
       zoom, wider than the fibers they follow, and leaned on non-scaling-stroke, which browsers draw differently */
    var cs = chainPl(ps, ST.view === 'det' ? { near: 0.5, dy: 0.3, dx: 20 } : 14), kk = k(), DUR = 0.9, L = 0, at = null, out = [];
    var px = function (mm, lo, hi) { return Math.max(lo, Math.min(hi, mm * kk)); }, wU = (cls === 'path' ? px(2.1, 2, 4.5) : px(1.7, 1.6, 3.5)) / kk, dU = px(3.8, 4, 8) / kk, gU = px(3.3, 3.5, 7) / kk, PER = dU + gU;
    flowKf(PER);
    /* the rest that could not be chained: one dash phase along them all, from the left (a chain starts where the one before it left off) */
    var dd = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }, len = function (c) { var t = 0; for (var i = 1; i < c.length; i++) t += dd(c[i], c[i - 1]); return t; };
    while (cs.length) {
      var bi = 0, br = false, bd = Infinity;
      cs.forEach(function (c, i) { [[c[0], false], [c[c.length - 1], true]].forEach(function (e) { var v = at ? dd(at, e[0]) : e[0][0]; if (v < bd) { bd = v; bi = i; br = e[1]; } }); });
      var c = cs.splice(bi, 1)[0]; if (br) c = c.slice().reverse();
      if (at) L += dd(at, c[0]);
      var ph = (L % PER + PER) % PER;
      out.push('<polyline style="animation-delay:' + (ph / PER * DUR - DUR).toFixed(3) + 's" points="' + c.map(function (q) { return f2(q[0]) + ',' + f2(H - q[1]); }).join(' ') + '"/>');
      L += len(c); at = c[c.length - 1];
    }
    var pl = out;
    return '<g class="flow' + (cls ? ' ' + cls : '') + '" ' + attr + ' style="--fc:' + (color || '#d71920') + ';stroke-width:' + f2(wU) + 'px;stroke-dasharray:' + f2(dU) + 'px ' + f2(gU) + 'px">' + pl.join('') + '</g>';
  }
  /* the dash's one period (sheet units) for the moving dash: the keyframes rewritten when the zoom changes it (no jump when it loops) */
  var kfPer = null;
  function flowKf(per) {
    var v = f2(per); if (v === kfPer) return; kfPer = v;
    var st = $('flowKf'); if (!st) { st = document.createElement('style'); st.id = 'flowKf'; document.head.appendChild(st); }
    st.textContent = '@keyframes flowdashU{from{stroke-dashoffset:0}to{stroke-dashoffset:-' + v + 'px}}';
  }
  /* (stage 35, item 121) one side of the closure whose page is open (UIspl.sidesLit): its cables' lines under a wide soft stroke in its colour,
     its letter in a round badge on its first cable a little out from the closure; nothing to tap (screen only).
     Where it goes: page/letters.js (beta 8.2: directly above its cable, no line to it); it covers no words, the other badge or the closure */
  var wordsK = null, LET = window.UIletters;
  function wordBoxes() { var O = C.out(); if (wordsK && wordsK.o === O && wordsK.v === ST.view) return wordsK.b; wordsK = { o: O, v: ST.view, b: LET.words(O.prims, SP) }; return wordsK.b; }
  /* only: its letter alone (beta 8.0: a cable that is on neither of the two sides) */
  function sideG(s, kk, taken, only) {
    var set = {}, ps = []; s.parts.forEach(function (q) { set[q] = 1; });
    var det = ST.view === 'det', pre = det ? s.det : [], on = function (q) { return det ? pre.some(function (x) { return q.indexOf(x) === 0; }) : set[q]; };
    C.out().prims.forEach(function (p) { if (p.k === 'pl' && p.part && on(p.part) && p.pts && p.pts.length > 1) ps.push(p); });
    if (!ps.length) return '';
    var wU = Math.max(6, Math.min(14, 3.4 * kk)) / kk, rU = Math.max(8, Math.min(12, 2.4 * kk)) / kk, pt = function (q) { return f2(q[0]) + ',' + f2(H - q[1]); };
    var lines = ps.map(function (p) { return '<polyline points="' + p.pts.map(pt).join(' ') + '"/>'; }).join(''), badge = '', cb = boxOf('sym:' + s.at);
    var first = ps.filter(function (p) { return det ? p.part.indexOf(pre[0]) === 0 : p.part === s.parts[0]; });
    if (first.length && cb) {
      var c = [(cb[0] + cb[2]) / 2, (cb[1] + cb[3]) / 2], best = null;
      first.forEach(function (p) { [0, p.pts.length - 1].forEach(function (i) { var d = Math.hypot(p.pts[i][0] - c[0], p.pts[i][1] - c[1]); if (!best || d < best.d) best = { d: d, p: p, i: i }; }); });
      var q = best.i ? best.p.pts.slice().reverse() : best.p.pts, avoid = wordBoxes().concat([cb], taken || []), pl = LET.place(q, c, rU, kk, avoid);
      if (pl) {
        var at = pl.at, r = pl.r; if (taken) taken.push([at[0] - r, at[1] - r, at[0] + r, at[1] + r]);
        badge = LET.badge(s.hole, pl, H);
      }
    }
    if (only) return badge ? '<g class="sideoth" data-key="' + esc(s.key) + '" style="--sc:' + s.color + '"><title>' + esc(s.words) + '</title>' + badge + '</g>' : '';
    return '<g class="sidelit ' + s.side + '" data-side="' + s.side + '" data-key="' + esc(s.key) + '" style="--sc:' + s.color + '"><title>' + esc(s.words) + '</title><g class="sdln" style="stroke-width:' + f2(wU) + 'px">' + lines + '</g>' + badge + '</g>';
  }
  /* (beta 7.84) one link lit at a time, the same here, on the Map and on the Drawing: what is picked here goes to the app (tell), what is lit there comes here (AskPage.light, main.js). LQ: what both know already */
  var LQ = 'null', QUIET = false; function tell() { var q = window.UIenc && window.UIenc.linkOf ? window.UIenc.linkOf(ST.path) : null, k0 = JSON.stringify(q || null); if (QUIET || k0 === LQ) { if (QUIET) LQ = k0; return; } LQ = k0; if (C.HOST && C.HOST.light) C.HOST.light(q); }
  function lightFrom(q) { var k0 = JSON.stringify(q || null); if (k0 === LQ || !ST.ctx) return; QUIET = true; try { ST.path = q ? (window.UIenc.linkPath(q, ST.view, 'link') || null) : null; if (ST.path) { ST.path.view = ST.view; ST.path.tap = true; } drawSel(); LQ = k0; } finally { QUIET = false; } if (window.UIwhole) window.UIwhole.mark(); }
  /* ---- (beta 8.4, the owner: "on the link highligther, can you allow it also on the Whole Splicing?") the same on the whole drawing (whole.js): what a tap there lights, and what is lit already, by the same rules, looked up on that drawing's own parts
     (in Edit too: the whole drawing is only looked at). It is the page's one link (ST.path): the Map and the Drawing show it as well ---- */
  function onWhole(D, v, fn) { var O = D.out || (D.out = { prims: D.prims, boxes: SP.partBoxes(D.prims) }), was = ST.out[v], md = ST.mode; ST.out[v] = O; ST.mode = 'view'; try { return fn(O); } finally { if (was) ST.out[v] = was; else delete ST.out[v]; ST.mode = md; } }
  function wholeTap(D, v, x, y, tol) {
    var wy = null; onWhole(D, v, function (O) { var L = hitIn(O, x, y, tol).slice(0, 5), s = insideIn(O, x, y); if (s && L.indexOf(s) < 0) L.push(s); L.concat(L.map(function (key) { var m = /^lbl:([^:]+):[nr]/.exec(key) || /^(?:clbl|len):(.+)$/.exec(key); return m ? (key[0] === 'l' && key[1] === 'b' ? 'sym:' : 'cab:') + m[1] : ''; }).filter(Boolean)).some(function (key) { wy = window.UIenc.pathOf(key, v); return !!wy; }); }); /* (the words of a site, a closure or a cable: what they name) */ if (!wy) return false;
    ST.path = Object.assign(wy, { view: v, tap: true }); ST.lit = null; drawSel(); return true;
  }
  function wholeLit(D, v) {
    var P = ST.path, E = window.UIenc; if (!P) return null; return onWhole(D, v, function (O) {
      var T = P.trace && E.fiberTrace(P.trace.k, P.trace.f), p = T ? { parts: E.traceParts(T, v), ends: P.ends, color: P.color, say: P.say } : P.view === v && P.key && P.key !== 'link' ? E.pathOf(P.key, v) : null, q = p ? null : E.linkOf(P); p = p || (q && E.linkPath(q, v, 'link')); if (!p) return null; var L = linesOf(O.prims, p.parts); if (!L.length) return null;
      var w = String(p.say || ''), i = w.indexOf(': '), g = 1.2; return { L: L, F: [], Z: (p.ends || []).map(function (e) { return C.boxK(e, v); }).filter(Boolean).map(function (b) { return [[b[0] - g, b[1] - g], [b[2] + g, b[1] - g], [b[2] + g, b[3] + g], [b[0] - g, b[3] + g]]; }), color: p.color, name: i > 0 ? w.slice(0, i) : 'Link', sub: i > 0 ? w.slice(i + 2) : w }; });
  }
  function wholeDrop() { ST.path = null; ST.lit = null; drawSel(); }
  /* closed: the sheets go on with it, in the view they have */
  function wholeClosed() { var P = ST.path, q = P && P.view !== ST.view ? window.UIenc.linkOf(P) : null; if (P && P.view !== ST.view) { ST.path = q ? window.UIenc.linkPath(q, ST.view, 'link') : null; if (ST.path) { ST.path.view = ST.view; ST.path.tap = true; } } drawSel(); }
  function drawSel() {
    try { tell(); } catch (e) { /* the light stays on this page */ }
    var L = $('selL'); if (!L) return; var o = [], kk = k(), g = 3 / kk;
    /* (stage 35, item 121, the owner: "Highlight on the SLD which side it is being selected") the left and right cables picked on a closure's page */
    if (window.UIspl && window.UIspl.sidesLit) { var taken = []; window.UIspl.sidesLit().forEach(function (s) { o.push(sideG(s, kk, taken)); }); window.UIspl.othersLit().concat(window.UIterm && window.UIterm.lettersLit ? window.UIterm.lettersLit() : []).forEach(function (s) { o.push(sideG(s, kk, taken, true)); }); }
    if (ST.lit && ST.mode === 'view' && ST.sel.indexOf(ST.lit) < 0) { var lb = boxOf(ST.lit); if (lb) o.push('<rect class="hv lit" x="' + f2(lb[0] - g) + '" y="' + f2(H - lb[3] - g) + '" width="' + f2(lb[2] - lb[0] + 2 * g) + '" height="' + f2(lb[3] - lb[1] + 2 * g) + '" rx="' + f2(2 / kk) + '"/>'); } /* ((stage 40, item 155) lit by a tap) */
    if (ST.hover && ST.mode === 'view' && ST.hover !== ST.lit) { var hb = boxOf(ST.hover); if (hb) o.push('<rect class="hv" x="' + f2(hb[0] - g) + '" y="' + f2(H - hb[3] - g) + '" width="' + f2(hb[2] - hb[0] + 2 * g) + '" height="' + f2(hb[3] - hb[1] + 2 * g) + '" rx="' + f2(2 / kk) + '"/>'); }
    /* (demo 4, the owner: "highlight them so that users can see where is the part we are working with ... a highlight on which end to end
       connectivity we are setting on is a great help as well (animated is also good)") the enclosure whose page is open: a halo; the connection
       being set: its lines end to end, a dash moving along them (still where the system asks for reduced motion) */
    if (ST.focusConn && window.UIenc) { var cn = (ST.connBy || {})[ST.focusConn]; o.push(flowG(window.UIenc.connParts(ST.focusConn, ST.view), cn ? cn.color : '#d71920', 'data-conn="' + esc(ST.focusConn) + '"')); }
    /* (demo 7, item 46) a fiber's whole path, from a tap on its port's or fiber's label: translucent, moving */
    if (ST.path && ST.path.view === ST.view) o.push(flowG(ST.path.parts, ST.path.color, 'data-path="' + esc(ST.path.key) + '"', 'path'));
    /* (item 73) where a traced existing fiber ends: a blue halo on each end */
    if (ST.path && ST.path.view === ST.view && ST.path.ends) ST.path.ends.forEach(function (key) { var b = boxOf(key), gh = 5 / kk; if (b) o.push('<rect class="trend" data-end="' + esc(key) + '" x="' + f2(b[0] - gh) + '" y="' + f2(H - b[3] - gh) + '" width="' + f2(b[2] - b[0] + 2 * gh) + '" height="' + f2(b[3] - b[1] + 2 * gh) + '" rx="' + f2(3 / kk) + '"/>'); });
    if (ST.place) (ST.place.pts || []).forEach(function (id, i) { var pb = boxOf('sym:' + id), gp = 6 / kk; if (pb) o.push('<rect class="snap' + (i === ST.place.pts.length - 1 ? ' last' : '') + '" x="' + f2(pb[0] - gp) + '" y="' + f2(H - pb[3] - gp) + '" width="' + f2(pb[2] - pb[0] + 2 * gp) + '" height="' + f2(pb[3] - pb[1] + 2 * gp) + '" rx="' + f2(3 / kk) + '"/>'); });
    /* (stage 31, item 86) a point added only here, not on the As-Plan: a quiet dotted corner mark (on the screen only, not printed) */
    window.UIcore.notPlan().forEach(function (id) { var b = boxOf('sym:' + id), gn = 2.5 / kk; if (b) o.push('<g class="notplan"><title>' + esc(window.UIcore.ptName(id)) + ': not on the As-Plan (added here)</title><rect x="' + f2(b[0] - gn) + '" y="' + f2(H - b[3] - gn) + '" width="' + f2(b[2] - b[0] + 2 * gn) + '" height="' + f2(b[3] - b[1] + 2 * gn) + '" rx="' + f2(2 / kk) + '"/></g>'); });
    if (ST.work) { var wb = boxOf('sym:' + ST.work), gw = 7 / kk; if (wb) o.push('<rect class="workbox" data-work="' + esc(ST.work) + '" x="' + f2(wb[0] - gw) + '" y="' + f2(H - wb[3] - gw) + '" width="' + f2(wb[2] - wb[0] + 2 * gw) + '" height="' + f2(wb[3] - wb[1] + 2 * gw) + '" rx="' + f2(4 / kk) + '"/>'); }
    /* (demo 5) what one tap selected: the amber halo, in View and in Edit (a double-tap, a double-click or Enter opens it) */
    ST.sel.forEach(function (key) { var b = boxOf(key), gh = 4 / kk; if (!b || (ST.work && key === 'sym:' + ST.work)) return; o.push('<rect class="pick" data-pick="' + esc(key) + '" x="' + f2(b[0] - gh) + '" y="' + f2(H - b[3] - gh) + '" width="' + f2(b[2] - b[0] + 2 * gh) + '" height="' + f2(b[3] - b[1] + 2 * gh) + '" rx="' + f2(3 / kk) + '"/>'); });
    if (ST.mode === 'edit') ST.sel.forEach(function (key) { var b = boxOf(key); if (!b) return; o.push('<rect class="selbox" data-sel="' + esc(key) + '" x="' + f2(b[0] - g) + '" y="' + f2(H - b[3] - g) + '" width="' + f2(b[2] - b[0] + 2 * g) + '" height="' + f2(b[3] - b[1] + 2 * g) + '"/>'); });
    if (ST.mode === 'edit' && ST.sel.length === 1) {
      var key = ST.sel[0], b = boxOf(key), info = C.partInfo(key);
      if (b) {
        var x0 = b[0] - g, x1 = b[2] + g, y0 = H - b[3] - g, y1 = H - b[1] + g, s = 9 / kk, r = 7 / kk;
        if (info.can.size) [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(function (q, i) { o.push('<rect class="hdl" data-h="sz" data-i="' + i + '" x="' + f2(q[0] - s / 2) + '" y="' + f2(q[1] - s / 2) + '" width="' + f2(s) + '" height="' + f2(s) + '"/>'); });
        /* (Beta 7.35, item 63) a cable line on the single line: a round handle at each end; dragged to another side of its box, it ends there */
        var cE = window.UItb && window.UItb.cabEnds(); if (cE && !ST.viewOnly) endsOf(key).forEach(function (q, i) { o.push('<circle class="hdl cend" data-h="end" data-i="' + i + '" cx="' + f2(q.p[0]) + '" cy="' + f2(H - q.p[1]) + '" r="' + f2(r) + '"/>'); });
        if (info.can.turn) { var cx = (x0 + x1) / 2, ry = y0 - 22 / kk; o.push('<line class="hdlln" x1="' + f2(cx) + '" y1="' + f2(y0) + '" x2="' + f2(cx) + '" y2="' + f2(ry) + '" stroke="#1c7ed6" stroke-width="1" vector-effect="non-scaling-stroke"/><circle class="hdl rot" data-h="rot" cx="' + f2(cx) + '" cy="' + f2(ry) + '" r="' + f2(r) + '"/>'); }
      }
    }
    L.innerHTML = o.join('');
  }
  /* (item 63) a cable line's two ends: where each is now and the box (symbol) it ends on */
  function endsOf(key) {
    var O = C.out(), ln = O.prims.filter(function (p) { return p.part === key && p.k === 'pl'; })[0], a = key.slice(4).split('~'); if (!ln || a.length < 3) return [];
    var pts = [ln.pts[0], ln.pts[ln.pts.length - 1]], ids = [a[1], a[2]].filter(function (id) { return boxOf('sym:' + id); }); if (ids.length < 2) return [];
    var dB = function (p, b) { return Math.hypot(Math.max(b[0] - p[0], 0, p[0] - b[2]), Math.max(b[1] - p[1], 0, p[1] - b[3])); };
    var d0 = dB(pts[0], boxOf('sym:' + ids[0])) + dB(pts[1], boxOf('sym:' + ids[1])), d1 = dB(pts[0], boxOf('sym:' + ids[1])) + dB(pts[1], boxOf('sym:' + ids[0]));
    if (d1 < d0) ids.reverse(); return pts.map(function (p, i) { return { p: p, id: ids[i] }; });
  }
  /** (stage 32, item 97) the element a cable's end handle is over (sheet mm, y up), not either of its own ends: an ODF, a closure, a dummy NAP or a
      bypass; null: none (the end stays, on the side nearest) */
  function endTarget(a, p) {
    var c = String(a.key).slice(4).split('~'), O = C.out(), out = null, best = Infinity;
    O.boxes.forEach(function (e, k2) { if (!/^sym:/.test(k2)) return; var id = k2.slice(4), b = e.box; if (id === c[1] || id === c[2]) return;
      if (p[0] < b[0] - 1 || p[0] > b[2] + 1 || p[1] < b[1] - 1 || p[1] > b[3] + 1) return; var t = C.ptType(id); if (!(t === 'site' || t === 'closure' || t === 'dnap')) return;
      var d = Math.hypot(p[0] - (b[0] + b[2]) / 2, p[1] - (b[1] + b[3]) / 2); if (d < best) { best = d; out = id; } });
    return out;
  }
  /** the side of a box nearest a point (sheet mm, y up): the middle of its left, right, top or bottom side */
  function sideAt(b, p) { var c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], M = { L: [b[0], c[1]], R: [b[2], c[1]], T: [c[0], b[3]], B: [c[0], b[1]] }, best = 'L', bd = Infinity;
    Object.keys(M).forEach(function (s) { var d = Math.hypot(p[0] - M[s][0], p[1] - M[s][1]); if (d < bd) { bd = d; best = s; } }); return best; }
  var sideLine = function (b, s) { return { seg: s === 'L' ? [b[0], b[1], b[0], b[3]] : s === 'R' ? [b[2], b[1], b[2], b[3]] : s === 'T' ? [b[0], b[3], b[2], b[3]] : [b[0], b[1], b[2], b[1]] }; };
  /* the parts a move takes with it: each selected one, and a symbol's words, fibers, splices and ports */
  function followers(keys) {
    var out = keys.slice(), O = C.out(), syms = {}; keys.forEach(function (k) { if (/^sym:/.test(k)) syms[k.slice(4)] = 1; });
    /* (stage 32, item 92) a cable's words with its line or bundle; a cable between two moved elements, its words (and on the detailed drawing its fibers) */
    O.boxes.forEach(function (e, k2) { var a = C.pkOf(k2); if (ST.view !== 'det' && (a.kind === 'clbl' || a.kind === 'len') && out.indexOf('cab:' + a.cab) >= 0 && out.indexOf(k2) < 0) out.push(k2); /* (Q6: a bundle's words stay; its arrow follows) */
      if (/^(cab|clbl)$/.test(a.kind) || (ST.view === 'det' && a.kind === 'fib')) { var c = String(C.partInfo(k2).cab || '').split('~'); if (c.length >= 3 && syms[c[1]] && syms[c[2]] && out.indexOf(k2) < 0) out.push(k2); } });
    keys.forEach(function (key) { if (key.indexOf('sym:') !== 0) return; var id = key.slice(4); O.boxes.forEach(function (e, k2) { var a = C.pkOf(k2);
      if (((a.kind === 'lbl' || a.kind === 'tag' || a.kind === 'spl' || a.kind === 'port') && a.id === id) || (ST.view !== 'det' && a.kind === 'fib' && a.id === id)) if (out.indexOf(k2) < 0) out.push(k2); }); }); /* ([E56] each piece of its words) */
    return out;
  }
  /* (Beta 7.35, item 62, the owner: "just give the user a guide on how to straighten it vs other elements") smart guides while dragging: the
     selection's left, centre and right (top, middle, bottom) snap to another element's within 6 px, a line across the sheet showing it; Alt: none */
  function guideData(keys) {
    var O = C.out(), mine = {}, U = null, xs = [], ys = []; followers(keys).forEach(function (k2) { mine[k2] = 1; });
    keys.forEach(function (k2) { var b = boxOf(k2); if (b) U = U ? [Math.min(U[0], b[0]), Math.min(U[1], b[1]), Math.max(U[2], b[2]), Math.max(U[3], b[3])] : b.slice(); });
    O.boxes.forEach(function (e, k2) { if (mine[k2] || !/^(sym|note):/.test(k2)) return; var b = e.box; xs.push(b[0], (b[0] + b[2]) / 2, b[2]); ys.push(b[1], (b[1] + b[3]) / 2, b[3]); });
    return U && (xs.length || ys.length) ? { U: U, xs: xs, ys: ys } : null;
  }
  function snapOf(G, mx, my, kk, off) {
    var out = { d: [mx, my], lines: [] }; if (!G || off) return out; var U = G.U, thr = 6 / kk;
    var near = function (L, cs) { var best = null; L.forEach(function (v) { cs.forEach(function (c) { var d = v - c; if (Math.abs(d) <= thr && (!best || Math.abs(d) < Math.abs(best.d))) best = { d: d, v: v }; }); }); return best; };
    var bx = near(G.xs, [U[0] + mx, (U[0] + U[2]) / 2 + mx, U[2] + mx]), by = near(G.ys, [U[1] - my, (U[1] + U[3]) / 2 - my, U[3] - my]);
    if (bx) { out.d[0] = mx + bx.d; out.lines.push({ x: bx.v }); } if (by) { out.d[1] = my - by.d; out.lines.push({ y: by.v }); }
    return out;
  }
  function guides(L) {
    var g = $('guideL'); if (!g) { var sl = $('selL'); if (!sl) return; sl.insertAdjacentHTML('beforeend', '<g id="guideL"></g>'); g = $('guideL'); }
    g.innerHTML = (L || []).map(function (q) { return q.seg ? '<line class="guide side" x1="' + f2(q.seg[0]) + '" y1="' + f2(H - q.seg[1]) + '" x2="' + f2(q.seg[2]) + '" y2="' + f2(H - q.seg[3]) + '"/>' : q.x != null ? '<line class="guide" x1="' + f2(q.x) + '" y1="0" x2="' + f2(q.x) + '" y2="' + H + '"/>' : '<line class="guide" x1="0" y1="' + f2(H - q.y) + '" x2="' + C.W0 + '" y2="' + f2(H - q.y) + '"/>'; }).join('');
  }
  /* (stage 32, item 93) a cable's words' arrow while its words or its oval are dragged: as the engine draws it ([E51] leaderTo), from the words'
     side nearest the oval to the oval's edge */
  function ldrPts(b, c, rx, ry) {
    var gx = Math.max(b[0] - c[0], 0, c[0] - b[2]), gy = Math.max(b[1] - c[1], 0, c[1] - b[3]); if (!gx && !gy) return null;
    var cl = function (v, lo, hi) { return lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)); };
    var s = gy >= gx ? [cl(c[0], b[0] + 0.3, b[2] - 0.3), c[1] < b[1] ? b[1] : b[3]] : [c[0] < b[0] ? b[0] : b[2], cl(c[1], b[1] + 0.3, b[3] - 0.3)];
    var vx = s[0] - c[0], vy = s[1] - c[1], t = 1 / Math.sqrt(Math.pow(vx / rx, 2) + Math.pow(vy / ry, 2)); if (!(t < 1)) return null;
    var e = [c[0] + t * vx, c[1] + t * vy], d = Math.hypot(e[0] - s[0], e[1] - s[1]); if (d < 1.2) return null; var ux = (e[0] - s[0]) / d, uy = (e[1] - s[1]) / d;
    return { ln: [s, [e[0] - ux * 0.8, e[1] - uy * 0.8]], hd: [e, [e[0] - ux - uy * 0.38, e[1] - uy + ux * 0.38], [e[0] - ux + uy * 0.38, e[1] - uy - ux * 0.38]] };
  }
  function liveLdrs(keys) {
    var O = C.out(), on = {}, out = []; keys.forEach(function (k2) { on[k2] = 1; });
    [].slice.call(document.querySelectorAll('#sv g[data-ldr]')).forEach(function (g) {
      var lk = g.getAttribute('data-ldr'), ck = 'cab:' + lk.slice(5), wm = !!on[lk], om = !!on[ck]; if (!wm && !om) return;
      var tb = null; O.prims.forEach(function (q) { if (q.part === lk && q.k === 'tx') { var b = SP.primBox([q]); tb = tb ? [Math.min(tb[0], b[0]), Math.min(tb[1], b[1]), Math.max(tb[2], b[2]), Math.max(tb[3], b[3])] : b; } });
      var ov = O.prims.filter(function (q) { return q.ov && q.part === ck; })[0]; if (!tb || !ov) return;
      var xs = ov.pts.map(function (q) { return q[0]; }), ys = ov.pts.map(function (q) { return q[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      var col = (g.querySelector('polyline') || g.querySelector('polygon') || { getAttribute: function () { return '#111'; } }).getAttribute(g.querySelector('polyline') ? 'stroke' : 'fill');
      out.push({ g: g, wm: wm, om: om, b: [tb[0] - 0.45, tb[1] - 0.45, tb[2] + 0.45, tb[3] + 0.45], c: [(x0 + x1) / 2, (y0 + y1) / 2], rx: (x1 - x0) / 2, ry: (y1 - y0) / 2, col: col });
    });
    return out;
  }
  function liveLdrDraw(L, mx, my) {
    (L || []).forEach(function (o) {
      var d = [mx, -my], b = o.wm ? [o.b[0] + d[0], o.b[1] + d[1], o.b[2] + d[0], o.b[3] + d[1]] : o.b, c = o.om ? [o.c[0] + d[0], o.c[1] + d[1]] : o.c, q = ldrPts(b, c, o.rx, o.ry);
      var P = function (pts) { return pts.map(function (v) { return f2(v[0]) + ',' + f2(H - v[1]); }).join(' '); };
      o.g.removeAttribute('transform'); o.g.innerHTML = q ? '<polyline points="' + P(q.ln) + '" fill="none" stroke="' + o.col + '" stroke-width="0.13"/><polygon points="' + P(q.hd) + '" fill="' + o.col + '"/>' : '';
    });
  }
  /* (stage 34, item 106, the owner: "Moving labels affects or moves un selected labels": the amber frame stayed while the words went) what
     marks the selection of the parts that move goes with them while they are dragged: each one's amber frame and box, the open element's halo,
     and the one selected's handles */
  function selMarks(keys) {
    var set = {}, out = []; keys.forEach(function (k2) { set[k2] = 1; });
    [].slice.call(document.querySelectorAll('#selL .selbox, #selL .pick, #selL .workbox')).forEach(function (el) { var k2 = el.getAttribute('data-sel') || el.getAttribute('data-pick') || ('sym:' + el.getAttribute('data-work')); if (set[k2]) out.push(el); });
    if (ST.sel.length === 1 && set[ST.sel[0]]) out = out.concat([].slice.call(document.querySelectorAll('#selL .hdl, #selL .hdlln')));
    return out;
  }
  var groupsOf = function (keys) { var out = []; keys.forEach(function (k2) { out = out.concat([].slice.call(document.querySelectorAll('#sv g[data-part="' + (window.CSS && CSS.escape ? CSS.escape(k2) : k2) + '"]'))); }); return out; };
  /* an edit's own units: the drawing's (before it was placed on the sheet: a sheet mm / s) or the sheet's (the legend, the connections, the title block) */
  /* (item 79, [E42]) a label the drawing moved clear of what it met: a hand move starts from where it is drawn */
  var autoFrom = function (key, o) { if (/^frm:/.test(key) && C.frmBake(ST.view)) o = Object.assign({}, ST.E[ST.view][key], o.hide ? { hide: true } : {}); /* (stage 31, item 90: the frames written down first) */ delete o.kp; delete o.pl; /* (item 87: moved by hand now) */ var au = C.out().auto || {}, g = C.grpOf(key); if (!o.dx && !o.dy) { var a = au[key] || (g && au[g]); if (a) { o.dx = a[0]; o.dy = a[1]; } }
    /* ([E56] a piece of words the app moved as a whole: from there; the other pieces kept where they are drawn, not put back) */
    if (g && au[g]) { var E = ST.E[ST.view]; C.out().boxes.forEach(function (e, k2) { if (k2 !== key && C.grpOf(k2) === g && !(E[k2] && (E[k2].dx || E[k2].dy))) E[k2] = Object.assign({}, E[k2], { dx: au[g][0], dy: au[g][1], kp: 1 }); }); }
    return o; };
  var unitOf = function (key) { return /^(legend|conn|title|frm:\d+)$/.test(key) ? 1 : (C.out().place.s || 1); }; /* (item 78: a sheet's frame, [E41]) */

  /* ---------- the pointer: tap (select or open), drag (move what is selected, or pan), the handles (size, turn), two fingers (zoom) ---------- */
  var P = new Map(), act = null;
  /* (demo 5, the owner: "click - Select ODF, closure, dummy nap. double click open to edit details") as the app's Drawing (drwTapAt): a second tap
     within DBL_MS on the same spot (16 px) opens; a mouse's double-click (the dblclick event) opens; a slower second tap there takes the next part */
  var DBL_MS = 300, tapPrev = null, lastPT = 'mouse';
  function openKey(key) {
    if (!key) return; var r = C.routeOf(key); if (ST.sel.length !== 1 || ST.sel[0] !== key) { ST.sel = [key]; drawSel(); window.UI.renderInfo(); }
    /* (Beta 7.34, item 70) in Edit a text's words open where they are (page/edit.js); in View it opens what it belongs to */
    if (ST.mode === 'edit' && !ST.place && window.UIedit && window.UIedit.inText(key)) return;
    if (r === 'title') { window.UItb.openTitle(); return; }
    if (r) window.UI.openPanel(r, { from: 'tap', open: true }); else window.UI.toast(C.partInfo(key).name + ': nothing to open (select it in Edit to move it)');
  }
  function onDbl(e) {
    if (lastPT !== 'mouse') return; /* (a finger's double-tap is opened on its second tap) */
    if (ST.place || Date.now() - (ST.placedT || 0) < 700) { e.preventDefault(); return; } /* (stage 31, F4: placing, each click is a point; the double-click that finished it opens nothing) */
    if (e.target.closest && e.target.closest('.drwtb,.rtools,.info,.chg,.viewchip,button')) return;
    /* (the double-click's first click may have taken the next part under it: the part selected before it opens) */
    var pv = tapPrev, key = pv && pv.mouse && Date.now() - pv.t < 900 && Math.hypot(e.clientX - pv.x, e.clientY - pv.y) <= 12 ? (pv.from || pv.sel) : pickAt(e.clientX, e.clientY);
    tapPrev = null; if (key) { e.preventDefault(); dblKey(key); }
  }
  /* (stage 40, item 155, the owner: "selecting by double click, and esc deselect it") in View a single tap or click only lights what is under it
     (ST.lit: no bar, no menu, so panning and looking open nothing); a double tap or double-click selects it (its bar, its path), as a tap did
     before; a double tap on what is selected opens it. In Edit as the Drawing's Edit: a tap selects, a double tap opens (a text: its words) */
  function dblKey(key) { if (ST.mode === 'edit' || (ST.sel.length === 1 && ST.sel[0] === key)) { openKey(key); return; } selKey(key); }
  function selKey(key) {
    ST.sel = key ? [key] : []; ST.lit = null; ST.more = false;
    var pth = key && window.UIenc ? window.UIenc.pathOf(key, ST.view) : null; ST.path = pth ? Object.assign(pth, { view: ST.view }) : null;
    if (pth) window.UI.toast('Its path: ' + pth.say + ' (Esc: stop)');
    if (pth && !pth.link && pth.ends && pth.conns.length === 1 && window.UIpanel && ST.connBy && ST.connBy[pth.conns[0]]) {
      var ca = 'con:' + pth.conns[0]; if (C.phone() && !ST.panelOn) { ST.panel = { at: ca }; window.UIpanel.renderPanel(); } else if (ST.panel.at !== ca) window.UIpanel.openPanel(ca, { from: 'tap' });
    }
    drawSel(); window.UI.renderInfo();
  }
  function onDown(e) {
    lastPT = e.pointerType || 'mouse'; if (e.button === 2) return; if (e.button === 1) e.preventDefault(); /* (item 91: the middle button pans, never the browser's autoscroll) */ if (e.target.closest && e.target.closest('.drwtb,.rtools,.info,.chg,.viewchip,button')) return; var st = $('stage'); st.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (P.size === 2) { var pts = [].concat(Array.from(P.values())); boxDraw(null); act = { kind: 'pinch', d0: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), vb: Object.assign({}, ST.vb[ST.view]), m0: [(pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2], k0: k() }; return; } /* (stage 32: two fingers move the sheet as they zoom it) */
    var h = e.target && e.target.getAttribute && e.target.getAttribute('data-h');
    if (h === 'end' && ST.sel.length === 1) { var en = endsOf(ST.sel[0])[+e.target.getAttribute('data-i')]; if (en) act = { kind: 'end', x0: e.clientX, y0: e.clientY, key: ST.sel[0], id: en.id, el: e.target, c0: [+e.target.getAttribute('cx'), +e.target.getAttribute('cy')], moved: false }; return; }
    if (h && ST.sel.length === 1) { var b = boxOf(ST.sel[0]); act = { kind: h === 'rot' ? 'turn' : 'size', x0: e.clientX, y0: e.clientY, key: ST.sel[0], c: [(b[0] + b[2]) / 2, H - (b[1] + b[3]) / 2], moved: false }; return; }
    var key = hitAt(e.clientX, e.clientY);
    /* (Beta 7.35, item 67) a long press (a finger, still, 550 ms): the drawing's menu there */
    /* (stage 32, Q2, the owner: "both") in Edit a long press on empty paper arms a box: a drag then draws it from there; let go without moving: the
       menu (on an element: its menu at once, as before) */
    if (e.pointerType === 'touch' || e.pointerType === 'pen') { var lp = { x: e.clientX, y: e.clientY, key: key }; clearTimeout(lpT); lpT = setTimeout(function () { if (!act || act.kind !== 'tap' || act.moved || P.size !== 1 || act.x0 !== lp.x || act.y0 !== lp.y) return;
      if (lpBox(lp.key)) { act.lp = true; act.box = true; boxDraw({ dot: [lp.x, lp.y] }); try { if (navigator.vibrate) navigator.vibrate(12); } catch (x) { /* none */ } return; }
      act = null; lpAt = Date.now(); ctxAt(lp.x, lp.y, lp.key || insideAt(lp.x, lp.y)); }, 550); }
    /* (stage 32, Q1: "as in CAD") a mouse's middle button, or Space held, pans */
    var spc = SPACE.on && e.button === 0 && (e.pointerType || 'mouse') === 'mouse'; if (spc) SPACE.used = true;
    act = { kind: 'tap', x0: e.clientX, y0: e.clientY, key: key, vb: Object.assign({}, ST.vb[ST.view]), shift: e.shiftKey || e.ctrlKey || e.metaKey || ST.multi, moved: false, t0: Date.now(), mouse: e.pointerType === 'mouse', pan: e.button === 1 || spc, box: !spc && !ST.carry && boxStart(key, e), carry: !!ST.carry && e.button === 0 };
  }
  /* (stage 32, item 91) in Edit a drag that starts on empty paper (a mouse's, or anyone's with the Select box tool on) draws a selection box: left to
     right a window, right to left a crossing; the middle button still pans, a finger still pans unless the tool is on. On the tool, a drag that
     starts on an item not selected boxes too (a selected one moves the selection). While a command asks "Select objects:" a box answers it. */
  function boxStart(key, e) {
    if (ST.mode !== 'edit' || ST.place || e.button !== 0) return false;
    if (window.UIcmd && window.UIcmd.wants() && window.UIcmd.kind() !== 'select') return false;
    var mouse = (e.pointerType || 'mouse') === 'mouse', free = freeKey(key);
    if (ST.boxTool) return free || ST.sel.indexOf(key) < 0;
    return mouse && free;
  }
  /** (Q2) a long press may start a box: in Edit, on empty paper (a fiber's lane on the detailed drawing, a frame, the title block), nothing being
      placed, no command waiting for a point */
  var freeKey = function (key) { return !key || (ST.view === 'det' && /^fib:/.test(key)) || key === 'title' || /^frm:/.test(key); };
  function lpBox(key) { return ST.mode === 'edit' && !ST.viewOnly && !ST.place && !ST.carry && freeKey(key) && !(window.UIcmd && window.UIcmd.wants() && window.UIcmd.kind() !== 'select'); }
  /* (Q1) Space held: a mouse's drag pans; let go without a drag: Space as it was (the command line's Enter, or its last command again) */
  var SPACE = { on: false, used: false };
  function spaceKey(e) { var t = e.target, o = $('ovl'); if (e.ctrlKey || e.metaKey || e.altKey || (o && !o.hidden)) return false; if (t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName || '') || t.isContentEditable)) return false; return !(t && t.closest && t.closest('button, a, select, summary, [role=button], [role=tab], .ovl, .ctxm, .ddlist, .poptx, .gecmd-sheet')); }
  function spaceOff() { SPACE.on = false; var st = $('stage'); if (st) st.classList.remove('spacepan'); }
  function boxRect(a, cx, cy) { var m0 = toMM(a.x0, a.y0), m1 = toMM(cx, cy); return { p0: [m0[0], H - m0[1]], p1: [m1[0], H - m1[1]], mode: cx >= a.x0 ? 'w' : 'c' }; }
  function boxDraw(r) {
    var L = $('selL'); if (!L) return; var g = $('boxL'); if (!g) { L.insertAdjacentHTML('beforeend', '<g id="boxL"></g>'); g = $('boxL'); }
    if (!r) { g.innerHTML = ''; return; }
    if (r.dot) { var m = toMM(r.dot[0], r.dot[1]); g.innerHTML = '<circle class="boxdot" cx="' + f2(m[0]) + '" cy="' + f2(m[1]) + '" r="' + f2(9 / k()) + '" fill="rgba(28,126,214,.18)" stroke="rgba(28,126,214,.95)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>'; return; }
    var y = ((window.GeCmd && window.GeCmd.boxStyle) || {})[r.mode] || (r.mode === 'w' ? { stroke: 'rgba(28,126,214,.95)', fill: 'rgba(28,126,214,.10)', dash: [] } : { stroke: 'rgba(47,158,68,.95)', fill: 'rgba(47,158,68,.10)', dash: [6, 4] });
    var x0 = Math.min(r.p0[0], r.p1[0]), x1 = Math.max(r.p0[0], r.p1[0]), y0 = H - Math.max(r.p0[1], r.p1[1]), y1 = H - Math.min(r.p0[1], r.p1[1]);
    g.innerHTML = '<rect class="boxsel ' + r.mode + '" data-box="' + r.mode + '" x="' + f2(x0) + '" y="' + f2(y0) + '" width="' + f2(x1 - x0) + '" height="' + f2(y1 - y0) + '" fill="' + y.fill + '" stroke="' + y.stroke + '" stroke-width="1.5" vector-effect="non-scaling-stroke"' + (y.dash && y.dash.length ? ' stroke-dasharray="' + y.dash.join(' ') + '"' : '') + '/>';
  }
  /** what a box picked: a command asking "Select objects:" takes it; else the selection (Shift, or Select more: each one added or taken off) */
  function boxDone(r, shift) {
    boxDraw(null); var ids = inBox(r.p0, r.p1, r.mode);
    if (window.UIcmd && window.UIcmd.box(ids, shift)) { drawSel(); return; }
    if (shift) ids.forEach(function (k2) { var i = ST.sel.indexOf(k2); if (i >= 0) ST.sel.splice(i, 1); else ST.sel.push(k2); }); else ST.sel = ids;
    ST.more = false; ST.pal = ''; ST.path = null; window.UI.renderTb(); drawSel(); window.UI.renderInfo(); if (ST.sel.length === 1 && window.UIpanel) window.UIpanel.follow(ST.sel[0]);
  }
  /* ---------- (stage 32, item 95) Copy with a mouse: the copies' outlines follow the pointer, on no other part (UIedit.freeD); a click puts them
     there (one Undo), Esc or a right-click stops ---------- */
  var carryRaf = 0, carryAt = null;
  function carryStart(ids, base) { carryOff(); ST.carry = { ids: ids.slice(), base: base, B: ids.map(function (k) { var U = null; followers([k]).forEach(function (k2) { var b = boxOf(k2); if (b) U = U ? [Math.min(U[0], b[0]), Math.min(U[1], b[1]), Math.max(U[2], b[2]), Math.max(U[3], b[3])] : b.slice(); }); return U; }).filter(Boolean) }; $('stage').classList.add('carrying'); }
  function carryOff() { if (!ST.carry) return; ST.carry = null; carryAt = null; $('stage').classList.remove('carrying'); boxDraw(null); }
  function carryD(cx, cy) { var m = toMM(cx, cy), c = ST.carry, d0 = [m[0] - c.base[0], H - m[1] - c.base[1]]; return (window.UIedit && window.UIedit.freeD(c.ids, d0)) || d0; }
  function carryDraw(d) {
    var L = $('selL'); if (!L || !ST.carry) return; var g = $('boxL'); if (!g) { L.insertAdjacentHTML('beforeend', '<g id="boxL"></g>'); g = $('boxL'); }
    g.innerHTML = ST.carry.B.map(function (b) { return '<rect class="carry" x="' + f2(b[0] + d[0]) + '" y="' + f2(H - b[3] - d[1]) + '" width="' + f2(b[2] - b[0]) + '" height="' + f2(b[3] - b[1]) + '" fill="rgba(217,114,0,.10)" stroke="rgba(217,114,0,.95)" stroke-width="1.5" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>'; }).join('');
  }
  function onMove(e) {
    if (!P.has(e.pointerId) && ST.carry && e.pointerType === 'mouse') { carryAt = [e.clientX, e.clientY]; if (!carryRaf) carryRaf = requestAnimationFrame(function () { carryRaf = 0; if (ST.carry && carryAt) carryDraw(carryD(carryAt[0], carryAt[1])); }); return; }
    if (!P.has(e.pointerId)) { if (e.pointerType === 'mouse') { var hk = hitAt(e.clientX, e.clientY); if (hk !== ST.hover) { ST.hover = hk; drawSel(); } $('stage').style.cursor = hk ? 'pointer' : ''; } return; }
    P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!act) return;
    if (act.kind === 'pinch' && P.size === 2) { if (!pinchGo) pinchGo = window.GeZoom.frame(pinch); pinchGo(act); return; }
    var dx = e.clientX - act.x0, dy = e.clientY - act.y0;
    if (!act.moved && Math.hypot(dx, dy) < 5) return;
    if (!act.moved) { act.moved = true;
      if (act.kind === 'tap' && act.carry) { act.kind = 'pan'; $('stage').classList.add('panning'); } /* (item 95: carrying copies, a drag moves the sheet) */
      else if (act.kind === 'tap') {
        /* (stage 31, F1b) on the detailed drawing a drag that starts on a splice or a port row moves its element (its fibers with it); on a
           fiber's lane it pans: a part of an element never comes off it */
        if (act.box && !act.pan) { act.kind = 'box'; clearTimeout(lpT); }
        else if (ST.view === 'det' && act.key) { var ka = C.pkOf(act.key, 'det'); if ((ka.kind === 'spl' || ka.kind === 'port') && boxOf('sym:' + ka.id)) act.key = 'sym:' + ka.id; else if (ka.kind === 'fib') act.key = null; }
        if (act.kind === 'box') { /* (item 91) */ }
        else if (act.pan) { act.kind = 'pan'; $('stage').classList.add('panning'); }
        else if (ST.mode === 'edit' && act.key && act.key !== 'title' && !(window.UIcmd && window.UIcmd.wants())) { if (ST.sel.indexOf(act.key) < 0) { ST.sel = act.shift ? ST.sel.concat([act.key]) : [act.key]; window.UI.renderTb(); drawSel(); } act.kind = 'move'; act.keys = rootsOf(ST.sel.filter(function (k2) { return C.partInfo(k2).can.move; })); act.ldr = liveLdrs(followers(act.keys)); act.g = groupsOf(followers(act.keys)).concat(selMarks(followers(act.keys))); act.gd = guideData(act.keys); }
        else { act.kind = 'pan'; $('stage').classList.add('panning'); }
      }
    }
    var kk = k();
    if (act.kind === 'box') { act.r = boxRect(act, e.clientX, e.clientY); boxDraw(act.r); return; }
    if (act.kind === 'pan') { var v = act.vb; ST.vb[ST.view] = { x: v.x - dx / kk, y: v.y - dy / kk, w: v.w, h: v.h }; applyVB(); return; }
    if (act.kind === 'move') { var mx = dx / kk, my = dy / kk, sn = snapOf(act.gd, mx, my, kk, e.altKey); mx = sn.d[0]; my = sn.d[1];
      var tr = 'translate(' + f2(mx) + ' ' + f2(my) + ')'; act.g.forEach(function (g) { g.setAttribute('transform', tr); }); act.d = [mx, my]; guides(sn.lines); liveLdrDraw(act.ldr, mx, my); return; }
    if (act.kind === 'end') { var mm = toMM(e.clientX, e.clientY), bx = boxOf('sym:' + act.id); act.el.setAttribute('cx', f2(mm[0])); act.el.setAttribute('cy', f2(mm[1]));
      /* (stage 32, item 97) dropped on another element: the cable's end goes there (a cable placed here); its outline says so */
      act.to = endTarget(act, [mm[0], H - mm[1]]); if (act.to) { var tb = boxOf('sym:' + act.to); guides(['L', 'R', 'T', 'B'].map(function (s2) { return sideLine(tb, s2); })); return; }
      if (bx) { act.side = sideAt(bx, [mm[0], H - mm[1]]); guides([sideLine(bx, act.side)]); } return; }
    if (act.kind === 'size' || act.kind === 'turn') {
      var m0 = toMM(act.x0, act.y0), m1 = toMM(e.clientX, e.clientY), c = act.c, gs = groupsOf(followers([act.key]));
      if (act.kind === 'size') { var f = Math.max(0.2, Math.min(5, Math.hypot(m1[0] - c[0], m1[1] - c[1]) / Math.max(0.5, Math.hypot(m0[0] - c[0], m0[1] - c[1])))); act.f = f; gs.forEach(function (g) { g.setAttribute('transform', 'translate(' + f2(c[0]) + ' ' + f2(c[1]) + ') scale(' + f2(f) + ') translate(' + f2(-c[0]) + ' ' + f2(-c[1]) + ')'); }); }
      else { var a0 = Math.atan2(m0[1] - c[1], m0[0] - c[0]), a1 = Math.atan2(m1[1] - c[1], m1[0] - c[0]), deg = (a1 - a0) * 180 / Math.PI; if (!e.shiftKey) deg = Math.round(deg / 15) * 15; act.deg = deg; gs.forEach(function (g) { g.setAttribute('transform', 'rotate(' + f2(deg) + ' ' + f2(c[0]) + ' ' + f2(c[1]) + ')'); }); }
      act.moved = true;
    }
  }
  function onUp(e) {
    P.delete(e.pointerId); $('stage').classList.remove('panning'); var a = act; if (P.size) return; act = null; if (!a) return;
    if (a.kind === 'pinch' || a.kind === 'pan') { drawSel(); return; }
    if (a.kind === 'box') { boxDone(a.r || boxRect(a, e.clientX, e.clientY), a.shift); return; }
    if (a.pan && a.kind === 'tap') return; /* (a middle click selects nothing) */
    if (a.carry && a.kind === 'tap' && !a.moved && ST.carry) { var cy0 = ST.carry, cd = carryD(a.x0, a.y0); carryOff(); var cr = window.UIedit.copyMake(cy0.ids, cd); window.UI.toast(cr.say, cr.made.length ? '' : 'bad'); return; } /* (item 95: the click puts the copies) */
    if (a.lp && a.kind === 'tap' && !a.moved) { boxDraw(null); lpAt = Date.now(); ctxAt(a.x0, a.y0, a.key || insideAt(a.x0, a.y0)); return; } /* (Q2: a long press let go without a drag: the menu) */
    if (a.kind === 'move' && a.d && !a.mouse && tapPrev && Date.now() - tapPrev.t <= DBL_MS + 250 && a.t0 - tapPrev.t <= DBL_MS && Math.hypot(e.clientX - tapPrev.x, e.clientY - tapPrev.y) <= 16) { tapPrev = null; renderStage(); dblKey(a.key); return; }
    if (a.kind === 'move' && a.d && a.mouse && Math.hypot(a.d[0] * k(), a.d[1] * k()) < 6 && tapPrev && a.t0 - tapPrev.t <= 500) { renderStage(); return; } /* (a double-click's jitter: no nudge) */
    if (a.kind === 'move' && a.d) { var d = a.d, keys = a.keys; C.change(keys.length > 1 ? keys.length + ' items moved' : C.partInfo(keys[0]).name + ' moved', function () { keys.forEach(function (key) { var u = unitOf(key), E = ST.E[ST.view], o = autoFrom(key, Object.assign({}, E[key])); o.dx = +((o.dx || 0) + d[0] / u).toFixed(3); o.dy = +((o.dy || 0) - d[1] / u).toFixed(3); E[key] = o; }); }, { quiet: true, words: true }); if (keys.length === 1 && window.UIpanel) window.UIpanel.follow(keys[0]); return; }
    if (a.kind === 'end') { guides([]); if (a.moved && a.to && window.UIenc) { if (!window.UIenc.repoint(a.key, a.id, a.to)) drawSel(); return; } if (a.moved && a.side) { if (!window.UItb.setEnd(a.key, a.id, a.side)) drawSel(); } else drawSel(); return; }
    if (a.kind === 'size' && a.f) { C.change('resized', function () { var E = ST.E[ST.view], o = Object.assign({}, E[a.key]); o.s = +Math.max(0.2, Math.min(5, (o.s || 1) * a.f)).toFixed(3); E[a.key] = o; }, { quiet: true, words: true }); return; }
    if (a.kind === 'turn' && a.deg != null) { C.change('turned', function () { var E = ST.E[ST.view], o = Object.assign({}, E[a.key]); o.rot = +(((o.rot || 0) - a.deg) % 360).toFixed(1); E[a.key] = o; }, { quiet: true, words: true }); return; }
    if (a.kind === 'tap' && !a.moved) {
      /* (item 69) a command asking for a point or for what to select: the tap is its answer */
      if (window.UIcmd && window.UIcmd.wants()) { var mc = toMM(a.x0, a.y0); window.UIcmd.tap([mc[0], H - mc[1]], { clientX: a.x0, clientY: a.y0, shiftKey: a.shift }); return; }
      /* (demo 7, item 50) placing: the tap places it (where tapped, on the cable tapped, or the cable's next point). (stage 31, F4) before
         the double-tap's opening: a cable's last point tapped twice at a double-tap's pace finishes it */
      if (ST.place && window.UIenc) { tapPrev = null; var mm = toMM(a.x0, a.y0); window.UIenc.placeTap(a.key, [mm[0], H - mm[1]]); return; }
      var now = Date.now(), pv = tapPrev, near = pv && Math.hypot(a.x0 - pv.x, a.y0 - pv.y) <= (a.mouse ? 12 : 16), key = a.key || insideAt(a.x0, a.y0); /* (item 111) */
      /* a double-tap (a finger: the second tap within 300 ms on the same spot): open what the first tap selected */
      if (!a.mouse && near && a.t0 - pv.t <= DBL_MS && pv.sel && !a.shift) { tapPrev = null; dblKey(pv.from || pv.sel); return; }
      /* a mouse's second click of a double-click: the dblclick event opens it; the selection stays */
      if (a.mouse && near && a.t0 - pv.t <= 500 && pv.sel && !a.shift) { tapPrev = Object.assign({}, pv, { t: pv.t }); return; }
      /* a slower second tap on the same spot: the next part under it */
      var from = null; if (near && pv.sel && now - pv.t < 2500 && !a.shift && (ST.mode !== 'edit' ? ST.lit === pv.sel || (ST.sel.length === 1 && ST.sel[0] === pv.sel) : ST.sel.length === 1 && ST.sel[0] === pv.sel)) { var all = hitAll(a.x0, a.y0); if (all.length > 1) { var i0 = all.indexOf(pv.sel); key = all[(i0 + 1) % all.length]; from = pv.sel; } }
      tapPrev = { x: a.x0, y: a.y0, t: now, sel: key, mouse: a.mouse, from: from };
      if (ST.mode === 'edit') {
        if (!key) { ST.sel = []; ST.more = false; ST.pal = ''; }
        else if (a.shift) { var i = ST.sel.indexOf(key); if (i >= 0) ST.sel.splice(i, 1); else ST.sel.push(key); }
        else ST.sel = [key];
        ST.more = false; ST.pal = ''; window.UI.renderTb(); drawSel(); window.UI.renderInfo(); if (ST.sel.length === 1 && window.UIpanel) window.UIpanel.follow(ST.sel[0]);
      } else {
        /* (stage 40, item 155) View: a tap lights it only; on empty paper nothing is selected or lit, its path stops */
        /* (beta 7.76, the owner: "add link highlighter (same on the access) showing where it passess thru if i clicked a fiber or NAP ports or ODF ports or
           Splitter") and its way with it: a port's, a fiber's, a splice's, a splitter's; still nothing selected, no bar and no menu */
        if (key) { ST.lit = key; var wy = window.UIenc ? window.UIenc.pathOf(key, ST.view) : null; if (wy) { ST.path = Object.assign(wy, { view: ST.view, tap: true }); window.UI.toast('Its path: ' + wy.say + ' (Esc: stop)'); } else if (ST.path && ST.path.tap) ST.path = null; drawSel(); return; }
        ST.sel = []; ST.lit = null;
      }
      /* (demo 7, item 46) a port's or a fiber's label: its whole path, end to end (Esc or a tap on empty paper stops it) */
      var pth = key && window.UIenc ? window.UIenc.pathOf(key, ST.view) : null; ST.path = pth ? Object.assign(pth, { view: ST.view }) : null;
      if (pth) window.UI.toast('Its path: ' + pth.say + ' (Esc: stop)');
      /* ([E56] stage 33, item 102) a connection's own range or line picked: the panel shows that connection (a phone's lowered sheet stays lowered) */
      if (pth && !pth.link && pth.ends && pth.conns.length === 1 && window.UIpanel && ST.connBy && ST.connBy[pth.conns[0]]) {
        var ca = 'con:' + pth.conns[0]; if (C.phone() && !ST.panelOn) { ST.panel = { at: ca }; window.UIpanel.renderPanel(); } else if (ST.panel.at !== ca) window.UIpanel.openPanel(ca, { from: 'tap' });
      }
      if (ST.mode !== 'edit') { drawSel(); window.UI.renderInfo(); } else drawSel();
    }
  }
  var lpT = null, lpAt = 0;
  function ctxAt(cx, cy, key) { if (!window.UIctx) return; var m = toMM(cx, cy); window.UIctx.open(cx, cy, key, [m[0], H - m[1]]); }
  /* (item 67) a right-click on the drawing (and a phone's own long press, where it sends one): the drawing's menu there, not the browser's */
  function onCtx(e) { if (e.target.closest && e.target.closest('.drwtb,.rtools,.info,.chg,.viewchip,button')) return; e.preventDefault(); if (Date.now() - lpAt < 900) return; if (act && act.kind !== 'tap') return;
    if (ST.carry) { carryOff(); act = null; P.clear(); window.UI.toast('Copy: stopped'); return; } /* (item 95) */
    if (act && !act.mouse && lpBox(act.key)) return; /* (Q2: a phone's own long press in Edit: ours decides, a box or the menu) */ act = null; P.clear(); ctxAt(e.clientX, e.clientY, pickAt(e.clientX, e.clientY)); }
  /* (beta 7.80) a notch glides in, a trackpad goes with the fingers, one drawing a frame; always about the pointer */
  var pinchGo = null; function pinch(a0) { if (act !== a0 || P.size !== 2) return; var pts = Array.from(P.values()), d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), f = d / act.d0, mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2, k0 = act.k0 || k(); ST.vb[ST.view] = Object.assign({}, act.vb, { x: act.vb.x - (mx - (act.m0 || [mx])[0]) / k0, y: act.vb.y - (my - (act.m0 || [0, my])[1]) / k0 }); applyVB(); zoomAt(f, mx, my); } /* (two fingers: once a frame) */
  var glide = null; function onWheel(e) { e.preventDefault(); var Z = window.GeZoom; if (!glide) glide = Z.glide({ step: function (dz, x, y) { zoomAt(Math.pow(2, dz), x, y); } }); glide.by(Z.stepOf(e, 0.26), e.clientX, e.clientY, Math.abs(e.deltaY) < 50); }
  function nudge(dx, dy) {
    var keys = rootsOf(ST.sel.filter(function (k2) { return C.partInfo(k2).can.move; })); if (!keys.length) return;
    C.change(keys.length > 1 ? keys.length + ' items nudged' : 'nudged', function () { keys.forEach(function (key) { var u = unitOf(key), E = ST.E[ST.view], o = autoFrom(key, Object.assign({}, E[key])); o.dx = +((o.dx || 0) + dx / u).toFixed(3); o.dy = +((o.dy || 0) + dy / u).toFixed(3); E[key] = o; }); }, { quiet: true, words: true });
  }
  function bind() {
    var st = $('stage');
    st.addEventListener('pointerdown', onDown); st.addEventListener('pointermove', onMove); st.addEventListener('pointerup', onUp); st.addEventListener('pointercancel', onUp);
    st.addEventListener('pointerleave', function () { if (ST.hover) { ST.hover = null; drawSel(); } });
    st.addEventListener('dblclick', onDbl); st.addEventListener('contextmenu', onCtx);
    st.addEventListener('wheel', onWheel, { passive: false });
    document.addEventListener('pointerdown', function (e) { lastPT = e.pointerType || 'mouse'; }, true); /* (item 95: a mouse's or a finger's Copy) */
    window.addEventListener('keydown', function (e) { if (e.key !== ' ' || e._again || !spaceKey(e)) return; e.preventDefault(); if (!SPACE.on) { SPACE.on = true; SPACE.used = false; st.classList.add('spacepan'); } }, true);
    window.addEventListener('keyup', function (e) { if (e.key !== ' ' || !SPACE.on) return; var used = SPACE.used; spaceOff(); if (used) return; var ev = new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }); ev._again = true; (document.activeElement || document.body).dispatchEvent(ev); }, true);
    window.addEventListener('blur', spaceOff);
    var bxb = $('boxBtn'); if (bxb) bxb.addEventListener('click', function () { ST.boxTool = !ST.boxTool; window.UI.render(); window.UI.toast(ST.boxTool ? 'Select box: drag round what to select (left to right: wholly inside; right to left: touched too). Two fingers move the sheet.' : 'Select box off: a finger\'s drag moves the sheet (a long press, then a drag, still draws a box)'); }); /* (stage 32, item 91) */
    document.querySelectorAll('.rtools [data-z]').forEach(function (b) { b.addEventListener('click', function () { var z = b.getAttribute('data-z'); if (z === 'fit') fit(); else zoomAt(z === 'in' ? 1.4 : 1 / 1.4); drawSel(); }); });
    window.addEventListener('resize', function () { var v = ST.vb[ST.view]; if (v) { var r = stageRect(), kk = r.width / v.w; ST.vb[ST.view] = { x: v.x, y: v.y, w: r.width / kk, h: r.height / kk }; applyVB(); } window.UI.renderTb(); drawSel(); });
  }
  window.UIstage = { wholeTap: wholeTap, wholeLit: wholeLit, wholeDrop: wholeDrop, wholeClosed: wholeClosed, lightFrom: lightFrom, selKey: selKey, dblKey: dblKey, insideAt: insideAt, pickAt: pickAt, space: function () { return SPACE.on; }, ptype: function () { return lastPT; }, carryStart: carryStart, carryOff: carryOff, followers: followers, inBox: inBox, rootsOf: rootsOf, boxable: boxable, from: autoFrom, snapOf: snapOf, guideData: guideData, unitOf: unitOf, openKey: openKey, hitAll: hitAll, renderStage: renderStage, fit: fit, applyVB: applyVB, zoomAt: zoomAt, showPart: showPart, flash: flash, drawSel: drawSel, boxOf: boxOf, hitAt: hitAt, hitAllMM: hitAllMM, scrOf: scrOf, bind: bind, nudge: nudge, unitOf: unitOf, toMM: toMM, k: k };
})();
