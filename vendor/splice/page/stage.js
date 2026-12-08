/* G-eSAA · Splicing details · the page (part 2: the stage: the sheet drawn, zoom and pan, tap, select, drag, size, turn) */
(function () {
  'use strict';
  var C = window.UIcore, ST = C.ST, $ = C.$, esc = C.esc, SP = C.SP, H = C.H;
  var LAY = SP.LAYERS, CAP = SP.CAP || 0.718;
  var rgbOf = function (p) { return (p.col && p.col.rgb) || (LAY[p.lay] || LAY.TEXT)[1]; };
  var lwOf = function (p) { return p.lw || (LAY[p.lay] || LAY.TEXT)[2]; };
  var dashOf = function (p) { return !!(LAY[p.lay] || [])[3]; };
  var f2 = function (v) { return Math.round(v * 100) / 100; };

  /* ---------- the sheet as SVG: the engine's primitives, each part a group (data-part) a tap can find ---------- */
  function primSVG(p) {
    var c = rgbOf(p);
    if (p.k === 'pl') return '<' + (p.close ? 'polygon' : 'polyline') + ' points="' + p.pts.map(function (q) { return f2(q[0]) + ',' + f2(H - q[1]); }).join(' ') + '" fill="none" stroke="' + c + '" stroke-width="' + f2(Math.max(0.12, lwOf(p))) + '"' + (dashOf(p) ? ' stroke-dasharray="2.6 1.3"' : '') + ' stroke-linejoin="round"/>';
    if (p.k === 'fl') return '<polygon points="' + p.pts.map(function (q) { return f2(q[0]) + ',' + f2(H - q[1]); }).join(' ') + '" fill="' + c + '"/>';
    if (p.k === 'ci') return '<circle cx="' + f2(p.c[0]) + '" cy="' + f2(H - p.c[1]) + '" r="' + f2(p.r) + '" fill="' + (p.fill ? c : 'none') + '" stroke="' + c + '" stroke-width="' + f2(Math.max(0.12, lwOf(p))) + '"/>';
    if (p.k === 'tx') { var x = f2(p.p[0]), y = f2(H - p.p[1]); return '<text x="' + x + '" y="' + y + '" font-size="' + f2(p.h / CAP) + '"' + (p.bold ? ' font-weight="bold"' : '') + ' fill="' + (c === '#ffffff' ? '#111111' : c) + '" text-anchor="' + (p.al === 'c' ? 'middle' : p.al === 'r' ? 'end' : 'start') + '"' + (p.rot ? ' transform="rotate(' + f2(-p.rot) + ' ' + x + ' ' + y + ')"' : '') + '>' + esc(p.s) + '</text>'; }
    return '';
  }
  function sheetSVG(prims) {
    var o = [], cur = null;
    prims.forEach(function (p) { var k = p.part || ''; if (k !== cur) { if (cur !== null) o.push('</g>'); o.push('<g' + (k ? ' data-part="' + esc(k) + '"' : '') + '>'); cur = k; } o.push(primSVG(p)); });
    if (cur !== null) o.push('</g>'); return o.join('');
  }
  function renderStage() {
    var O = C.out(), sv = $('sv');
    /* (item 85) model space: an open canvas (no border, no title block), the sheets' frames drawn on it */
    sv.innerHTML = '<g class="sheet"><rect x="-6000" y="-6000" width="12000" height="12000" fill="#ffffff"/>' + sheetSVG(O.prims) + '</g><g id="selL"></g>';
    if (!ST.vb[ST.view]) fit(); else applyVB(); drawSel();
  }
  /* ---------- the view: the sheet in the stage, zoomed and panned (screen mm: x right, y down) ---------- */
  function stageRect() { return $('stage').getBoundingClientRect(); }
  function padBottom() { if (!C.phone()) return 0; var pn = $('panel'), h = pn ? pn.getBoundingClientRect().height : 132; return Math.min(window.innerHeight * 0.6, (ST.panelOn ? Math.max(132, h) : 132)) + 4; }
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
  function boxOf(key) { var e = C.out().boxes.get(key); return e ? e.box : null; }
  function dSeg(px, py, a, b) { var vx = b[0] - a[0], vy = b[1] - a[1], L = vx * vx + vy * vy, t = L ? Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / L)) : 0; return Math.hypot(px - a[0] - t * vx, py - a[1] - t * vy); }
  function inPoly(px, py, pts) { var c = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) { var a = pts[i], b = pts[j]; if ((a[1] > py) !== (b[1] > py) && px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function dPrim(p, x, y) {
    if (p.k === 'pl' || p.k === 'fl') { if (p.k === 'fl' && inPoly(x, y, p.pts)) return 0; var d = Infinity, n = p.pts.length; for (var i = 0; i + 1 < n; i++) d = Math.min(d, dSeg(x, y, p.pts[i], p.pts[i + 1])); if (p.close && n > 2) d = Math.min(d, dSeg(x, y, p.pts[n - 1], p.pts[0])); return d; }
    if (p.k === 'ci') { var dc = Math.hypot(x - p.c[0], y - p.c[1]); return p.fill || p.r < 1.5 ? Math.max(0, dc - p.r) : Math.abs(dc - p.r); }
    if (p.k === 'tx') { var b = SP.primBox([p]); return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] ? 0 : Math.max(b[0] - x, 0, x - b[2]) + Math.max(b[1] - y, 0, y - b[3]); }
    return Infinity;
  }
  /* every part under the point, the nearest (then the smallest) first: a tap takes the first; (demo 5) a slower second tap on the same spot the next */
  function hitAll(cx, cy) {
    var O = C.out(), m = toMM(cx, cy), x = m[0], y = H - m[1], tol = 7 / k(), L = [];
    O.boxes.forEach(function (e, key) {
      var b = e.box; if (x < b[0] - tol || x > b[2] + tol || y < b[1] - tol || y > b[3] + tol) return;
      var d = Infinity; e.idx.forEach(function (i) { var p = O.prims[i]; if (p && p.part === key) d = Math.min(d, dPrim(p, x, y)); });
      if (d > tol) return; L.push({ key: key, d: d, area: (b[2] - b[0]) * (b[3] - b[1]) + (key === 'title' ? 1e6 : 0) });
    });
    L.sort(function (a, b) { return Math.abs(a.d - b.d) > 0.15 ? a.d - b.d : a.area - b.area; });
    return L.map(function (h) { return h.key; });
  }
  function hitAt(cx, cy) { return hitAll(cx, cy)[0] || null; }
  /** (item 69) the screen point (the page's client px) of a sheet point (mm, y up), and the parts there */
  function scrOf(xy) { var sv = $('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = xy[0]; t.y = H - xy[1]; var q = t.matrixTransform(m); return [q.x, q.y]; }
  function hitAllMM(xy) { var s = scrOf(xy); return hitAll(s[0], s[1]); }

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
  function flowG(parts, color, attr, cls) {
    var set = {}, ps = [], ln = {}; parts.forEach(function (k2) { set[k2] = 1; var m = /^lane:([^:]+):(\d+)$/.exec(k2); if (m) (ln[m[1]] = ln[m[1]] || {})[m[2]] = 1; });
    /* (item 73: 'cab:0@FIBER_ACTIVE', one layer of a part; stage 30, item 82: 'lane:0:13', the lane of the rest that carries F13 and its passes) */
    var onLane = function (p) { return p.lnf && p.lnc && p.lnc.some(function (n) { return ln[n] && p.lnf.some(function (f) { return ln[n][f]; }); }); };
    C.out().prims.forEach(function (p) { if (p.k === 'pl' && ((p.part && (set[p.part] || set[p.part + '@' + p.lay])) || onLane(p)) && p.pts && p.pts.length > 1) ps.push(p.pts); });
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
  function drawSel() {
    var L = $('selL'); if (!L) return; var o = [], kk = k(), g = 3 / kk;
    if (ST.hover && ST.mode === 'view') { var hb = boxOf(ST.hover); if (hb) o.push('<rect class="hv" x="' + f2(hb[0] - g) + '" y="' + f2(H - hb[3] - g) + '" width="' + f2(hb[2] - hb[0] + 2 * g) + '" height="' + f2(hb[3] - hb[1] + 2 * g) + '" rx="' + f2(2 / kk) + '"/>'); }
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
        if (info.can.turn) { var cx = (x0 + x1) / 2, ry = y0 - 22 / kk; o.push('<line x1="' + f2(cx) + '" y1="' + f2(y0) + '" x2="' + f2(cx) + '" y2="' + f2(ry) + '" stroke="#1c7ed6" stroke-width="1" vector-effect="non-scaling-stroke"/><circle class="hdl rot" data-h="rot" cx="' + f2(cx) + '" cy="' + f2(ry) + '" r="' + f2(r) + '"/>'); }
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
  /** the side of a box nearest a point (sheet mm, y up): the middle of its left, right, top or bottom side */
  function sideAt(b, p) { var c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], M = { L: [b[0], c[1]], R: [b[2], c[1]], T: [c[0], b[3]], B: [c[0], b[1]] }, best = 'L', bd = Infinity;
    Object.keys(M).forEach(function (s) { var d = Math.hypot(p[0] - M[s][0], p[1] - M[s][1]); if (d < bd) { bd = d; best = s; } }); return best; }
  var sideLine = function (b, s) { return { seg: s === 'L' ? [b[0], b[1], b[0], b[3]] : s === 'R' ? [b[2], b[1], b[2], b[3]] : s === 'T' ? [b[0], b[3], b[2], b[3]] : [b[0], b[1], b[2], b[1]] }; };
  /* the parts a move takes with it: each selected one, and a symbol's words, fibers, splices and ports */
  function followers(keys) {
    var out = keys.slice(), O = C.out();
    keys.forEach(function (key) { if (key.indexOf('sym:') !== 0) return; var id = key.slice(4); O.boxes.forEach(function (e, k2) { var a = k2.split(':');
      if (k2 === 'lbl:' + id || ((a[0] === 'tag' || a[0] === 'spl' || a[0] === 'port') && a[1] === id) || (ST.view !== 'det' && a[0] === 'fib' && a.length === 3 && a[2] === id)) if (out.indexOf(k2) < 0) out.push(k2); }); });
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
  var groupsOf = function (keys) { var out = []; keys.forEach(function (k2) { out = out.concat([].slice.call(document.querySelectorAll('#sv g[data-part="' + (window.CSS && CSS.escape ? CSS.escape(k2) : k2) + '"]'))); }); return out; };
  /* an edit's own units: the drawing's (before it was placed on the sheet: a sheet mm / s) or the sheet's (the legend, the connections, the title block) */
  /* (item 79, [E42]) a label the drawing moved clear of what it met: a hand move starts from where it is drawn */
  var autoFrom = function (key, o) { if (/^frm:/.test(key) && C.frmBake(ST.view)) o = Object.assign({}, ST.E[ST.view][key], o.hide ? { hide: true } : {}); /* (stage 31, item 90: the frames written down first) */ delete o.kp; delete o.pl; /* (item 87: moved by hand now) */ if (!o.dx && !o.dy) { var a = (C.out().auto || {})[key]; if (a) { o.dx = a[0]; o.dy = a[1]; } } return o; };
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
    var pv = tapPrev, key = pv && pv.mouse && Date.now() - pv.t < 900 && Math.hypot(e.clientX - pv.x, e.clientY - pv.y) <= 12 ? (pv.from || pv.sel) : hitAt(e.clientX, e.clientY);
    tapPrev = null; if (key) { e.preventDefault(); openKey(key); }
  }
  function onDown(e) {
    lastPT = e.pointerType || 'mouse'; if (e.button === 2) return; if (e.target.closest && e.target.closest('.drwtb,.rtools,.info,.chg,.viewchip,button')) return; var st = $('stage'); st.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (P.size === 2) { var pts = [].concat(Array.from(P.values())); act = { kind: 'pinch', d0: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), vb: Object.assign({}, ST.vb[ST.view]) }; return; }
    var h = e.target && e.target.getAttribute && e.target.getAttribute('data-h');
    if (h === 'end' && ST.sel.length === 1) { var en = endsOf(ST.sel[0])[+e.target.getAttribute('data-i')]; if (en) act = { kind: 'end', x0: e.clientX, y0: e.clientY, key: ST.sel[0], id: en.id, el: e.target, c0: [+e.target.getAttribute('cx'), +e.target.getAttribute('cy')], moved: false }; return; }
    if (h && ST.sel.length === 1) { var b = boxOf(ST.sel[0]); act = { kind: h === 'rot' ? 'turn' : 'size', x0: e.clientX, y0: e.clientY, key: ST.sel[0], c: [(b[0] + b[2]) / 2, H - (b[1] + b[3]) / 2], moved: false }; return; }
    var key = hitAt(e.clientX, e.clientY);
    /* (Beta 7.35, item 67) a long press (a finger, still, 550 ms): the drawing's menu there */
    if (e.pointerType === 'touch' || e.pointerType === 'pen') { var lp = { x: e.clientX, y: e.clientY, key: key }; clearTimeout(lpT); lpT = setTimeout(function () { if (!act || act.kind !== 'tap' || act.moved || P.size !== 1 || act.x0 !== lp.x || act.y0 !== lp.y) return; act = null; lpAt = Date.now(); ctxAt(lp.x, lp.y, lp.key); }, 550); }
    act = { kind: 'tap', x0: e.clientX, y0: e.clientY, key: key, vb: Object.assign({}, ST.vb[ST.view]), shift: e.shiftKey || e.ctrlKey || e.metaKey || ST.multi, moved: false, t0: Date.now(), mouse: e.pointerType === 'mouse' };
  }
  function onMove(e) {
    if (!P.has(e.pointerId)) { if (e.pointerType === 'mouse') { var hk = hitAt(e.clientX, e.clientY); if (hk !== ST.hover) { ST.hover = hk; drawSel(); } $('stage').style.cursor = hk ? 'pointer' : ''; } return; }
    P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!act) return;
    if (act.kind === 'pinch' && P.size === 2) { var pts = Array.from(P.values()), d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), f = d / act.d0; ST.vb[ST.view] = Object.assign({}, act.vb); zoomAt(f, (pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2); return; }
    var dx = e.clientX - act.x0, dy = e.clientY - act.y0;
    if (!act.moved && Math.hypot(dx, dy) < 5) return;
    if (!act.moved) { act.moved = true;
      if (act.kind === 'tap') {
        /* (stage 31, F1b) on the detailed drawing a drag that starts on a splice or a port row moves its element (its fibers with it); on a
           fiber's lane it pans: a part of an element never comes off it */
        if (ST.view === 'det' && act.key) { var ka = String(act.key).split(':'); if ((ka[0] === 'spl' || ka[0] === 'port') && boxOf('sym:' + ka[1])) act.key = 'sym:' + ka[1]; else if (ka[0] === 'fib') act.key = null; }
        if (ST.mode === 'edit' && act.key && act.key !== 'title' && !(window.UIcmd && window.UIcmd.wants())) { if (ST.sel.indexOf(act.key) < 0) { ST.sel = act.shift ? ST.sel.concat([act.key]) : [act.key]; window.UI.renderTb(); drawSel(); } act.kind = 'move'; act.keys = ST.sel.filter(function (k2) { return C.partInfo(k2).can.move; }); act.g = groupsOf(followers(act.keys)).concat([].slice.call(document.querySelectorAll('#selL .selbox'))); act.gd = guideData(act.keys); }
        else { act.kind = 'pan'; $('stage').classList.add('panning'); }
      }
    }
    var kk = k();
    if (act.kind === 'pan') { var v = act.vb; ST.vb[ST.view] = { x: v.x - dx / kk, y: v.y - dy / kk, w: v.w, h: v.h }; applyVB(); return; }
    if (act.kind === 'move') { var mx = dx / kk, my = dy / kk, sn = snapOf(act.gd, mx, my, kk, e.altKey); mx = sn.d[0]; my = sn.d[1];
      var tr = 'translate(' + f2(mx) + ' ' + f2(my) + ')'; act.g.forEach(function (g) { g.setAttribute('transform', tr); }); act.d = [mx, my]; guides(sn.lines); return; }
    if (act.kind === 'end') { var mm = toMM(e.clientX, e.clientY), bx = boxOf('sym:' + act.id); act.el.setAttribute('cx', f2(mm[0])); act.el.setAttribute('cy', f2(mm[1])); if (bx) { act.side = sideAt(bx, [mm[0], H - mm[1]]); guides([sideLine(bx, act.side)]); } return; }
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
    if (a.kind === 'move' && a.d && !a.mouse && tapPrev && Date.now() - tapPrev.t <= DBL_MS + 250 && a.t0 - tapPrev.t <= DBL_MS && Math.hypot(e.clientX - tapPrev.x, e.clientY - tapPrev.y) <= 16) { tapPrev = null; renderStage(); openKey(a.key); return; }
    if (a.kind === 'move' && a.d && a.mouse && Math.hypot(a.d[0] * k(), a.d[1] * k()) < 6 && tapPrev && a.t0 - tapPrev.t <= 500) { renderStage(); return; } /* (a double-click's jitter: no nudge) */
    if (a.kind === 'move' && a.d) { var d = a.d, keys = a.keys; C.change(keys.length > 1 ? keys.length + ' items moved' : C.partInfo(keys[0]).name + ' moved', function () { keys.forEach(function (key) { var u = unitOf(key), E = ST.E[ST.view], o = autoFrom(key, Object.assign({}, E[key])); o.dx = +((o.dx || 0) + d[0] / u).toFixed(3); o.dy = +((o.dy || 0) - d[1] / u).toFixed(3); E[key] = o; }); }, { quiet: true }); if (keys.length === 1 && window.UIpanel) window.UIpanel.follow(keys[0]); return; }
    if (a.kind === 'end') { guides([]); if (a.moved && a.side) { if (!window.UItb.setEnd(a.key, a.id, a.side)) drawSel(); } else drawSel(); return; }
    if (a.kind === 'size' && a.f) { C.change('resized', function () { var E = ST.E[ST.view], o = Object.assign({}, E[a.key]); o.s = +Math.max(0.2, Math.min(5, (o.s || 1) * a.f)).toFixed(3); E[a.key] = o; }, { quiet: true }); return; }
    if (a.kind === 'turn' && a.deg != null) { C.change('turned', function () { var E = ST.E[ST.view], o = Object.assign({}, E[a.key]); o.rot = +(((o.rot || 0) - a.deg) % 360).toFixed(1); E[a.key] = o; }, { quiet: true }); return; }
    if (a.kind === 'tap' && !a.moved) {
      /* (item 69) a command asking for a point or for what to select: the tap is its answer */
      if (window.UIcmd && window.UIcmd.wants()) { var mc = toMM(a.x0, a.y0); window.UIcmd.tap([mc[0], H - mc[1]], { clientX: a.x0, clientY: a.y0, shiftKey: a.shift }); return; }
      /* (demo 7, item 50) placing: the tap places it (where tapped, on the cable tapped, or the cable's next point). (stage 31, F4) before
         the double-tap's opening: a cable's last point tapped twice at a double-tap's pace finishes it */
      if (ST.place && window.UIenc) { tapPrev = null; var mm = toMM(a.x0, a.y0); window.UIenc.placeTap(a.key, [mm[0], H - mm[1]]); return; }
      var now = Date.now(), pv = tapPrev, near = pv && Math.hypot(a.x0 - pv.x, a.y0 - pv.y) <= (a.mouse ? 12 : 16), key = a.key;
      /* a double-tap (a finger: the second tap within 300 ms on the same spot): open what the first tap selected */
      if (!a.mouse && near && a.t0 - pv.t <= DBL_MS && pv.sel && !a.shift) { tapPrev = null; openKey(pv.from || pv.sel); return; }
      /* a mouse's second click of a double-click: the dblclick event opens it; the selection stays */
      if (a.mouse && near && a.t0 - pv.t <= 500 && pv.sel && !a.shift) { tapPrev = Object.assign({}, pv, { t: pv.t }); return; }
      /* a slower second tap on the same spot: the next part under it */
      var from = null; if (near && pv.sel && now - pv.t < 2500 && !a.shift && ST.sel.length === 1 && ST.sel[0] === pv.sel) { var all = hitAll(a.x0, a.y0); if (all.length > 1) { var i0 = all.indexOf(pv.sel); key = all[(i0 + 1) % all.length]; from = pv.sel; } }
      tapPrev = { x: a.x0, y: a.y0, t: now, sel: key, mouse: a.mouse, from: from };
      if (ST.mode === 'edit') {
        if (!key) { ST.sel = []; ST.more = false; ST.pal = ''; }
        else if (a.shift) { var i = ST.sel.indexOf(key); if (i >= 0) ST.sel.splice(i, 1); else ST.sel.push(key); }
        else ST.sel = [key];
        ST.more = false; ST.pal = ''; window.UI.renderTb(); drawSel(); window.UI.renderInfo(); if (ST.sel.length === 1 && window.UIpanel) window.UIpanel.follow(ST.sel[0]);
      } else {
        ST.sel = key ? [key] : [];
      }
      /* (demo 7, item 46) a port's or a fiber's label: its whole path, end to end (Esc or a tap on empty paper stops it) */
      var pth = key && window.UIenc ? window.UIenc.pathOf(key, ST.view) : null; ST.path = pth ? Object.assign(pth, { view: ST.view }) : null;
      if (pth) window.UI.toast('Its path: ' + pth.say + ' (Esc: stop)');
      if (ST.mode !== 'edit') { drawSel(); window.UI.renderInfo(); } else drawSel();
    }
  }
  var lpT = null, lpAt = 0;
  function ctxAt(cx, cy, key) { if (!window.UIctx) return; var m = toMM(cx, cy); window.UIctx.open(cx, cy, key, [m[0], H - m[1]]); }
  /* (item 67) a right-click on the drawing (and a phone's own long press, where it sends one): the drawing's menu there, not the browser's */
  function onCtx(e) { if (e.target.closest && e.target.closest('.drwtb,.rtools,.info,.chg,.viewchip,button')) return; e.preventDefault(); if (Date.now() - lpAt < 900) return; if (act && act.kind !== 'tap') return; act = null; P.clear(); ctxAt(e.clientX, e.clientY, hitAt(e.clientX, e.clientY)); }
  function onWheel(e) { e.preventDefault(); var f = Math.exp(-(e.deltaY || 0) * (e.ctrlKey ? 0.01 : 0.0018)); zoomAt(f, e.clientX, e.clientY); }
  function nudge(dx, dy) {
    var keys = ST.sel.filter(function (k2) { return C.partInfo(k2).can.move; }); if (!keys.length) return;
    C.change(keys.length > 1 ? keys.length + ' items nudged' : 'nudged', function () { keys.forEach(function (key) { var u = unitOf(key), E = ST.E[ST.view], o = autoFrom(key, Object.assign({}, E[key])); o.dx = +((o.dx || 0) + dx / u).toFixed(3); o.dy = +((o.dy || 0) + dy / u).toFixed(3); E[key] = o; }); }, { quiet: true });
  }
  function bind() {
    var st = $('stage');
    st.addEventListener('pointerdown', onDown); st.addEventListener('pointermove', onMove); st.addEventListener('pointerup', onUp); st.addEventListener('pointercancel', onUp);
    st.addEventListener('pointerleave', function () { if (ST.hover) { ST.hover = null; drawSel(); } });
    st.addEventListener('dblclick', onDbl); st.addEventListener('contextmenu', onCtx);
    st.addEventListener('wheel', onWheel, { passive: false });
    document.querySelectorAll('.rtools [data-z]').forEach(function (b) { b.addEventListener('click', function () { var z = b.getAttribute('data-z'); if (z === 'fit') fit(); else zoomAt(z === 'in' ? 1.4 : 1 / 1.4); drawSel(); }); });
    window.addEventListener('resize', function () { var v = ST.vb[ST.view]; if (v) { var r = stageRect(), kk = r.width / v.w; ST.vb[ST.view] = { x: v.x, y: v.y, w: r.width / kk, h: r.height / kk }; applyVB(); } window.UI.renderTb(); drawSel(); });
  }
  window.UIstage = { from: autoFrom, snapOf: snapOf, guideData: guideData, unitOf: unitOf, openKey: openKey, hitAll: hitAll, renderStage: renderStage, fit: fit, applyVB: applyVB, zoomAt: zoomAt, showPart: showPart, flash: flash, drawSel: drawSel, boxOf: boxOf, hitAt: hitAt, hitAllMM: hitAllMM, scrOf: scrOf, bind: bind, nudge: nudge, unitOf: unitOf, toMM: toMM, k: k };
})();
