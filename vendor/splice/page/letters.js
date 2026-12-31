/* The splicing pages (CORE, ACCESS and ODN) · the letters A, B, C of the cable ends of a closure, a box or an ODF, on the drawing beside each cable (screen only: never on the sheets, the PDF or the DXF).
   (stage 36, item 127, the owner: "can you put it in a way that it never blocks other labels or text details ?") a letter goes where it covers no words, no other letter and not the closure: along its own cable near the closure first; else a little off its cable
   there, a tick back to it; else further along; else round the closure; smaller where there is no room; at the last, none.
   (beta 8.0, the owner, 31 Dec 2026, photo 4: "i want also to see the label A, B and C where it is on the Single line diagram or on the detaild splicing as a reference") one file for the three network types, and every end has its letter, not only the two open. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.UIletters = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var f2 = function (v) { return Math.round(v * 100) / 100; }, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  /** The room of every line of words on a drawing. */
  function words(prims, SP) { /* (beta 7.71: with the room a letter's top and foot, and a wider font, take on the screen: the badge met the numbers of fibers close together, zoomed in) */
    var b = []; prims.forEach(function (p) { if (p.k === 'tx' && String(p.s == null ? '' : p.s).trim()) { var q = SP.primBox([p]), g = 0.32 * (p.h || 0), up = p.rot && p.rot % 180, w = 0.08 * (up ? q[3] - q[1] : q[2] - q[0]); if (isFinite(q[0])) b.push(up ? [q[0] - g, q[1] - w, q[2] + g, q[3] + w] : [q[0] - w, q[1] - g, q[2] + w, q[3] + g]); } });
    return b;
  }
  function along(q, d) { /* the point d along the line q (from its first point), and the way it runs there */
    for (var j = 1; j < q.length; j++) { var a = q[j - 1], b = q[j], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len > 1e-9 && d <= len) return { p: [a[0] + (b[0] - a[0]) * d / len, a[1] + (b[1] - a[1]) * d / len], u: [(b[0] - a[0]) / len, (b[1] - a[1]) / len] }; d -= len; }
    return null;
  }
  /* (within: the sheet [x0, y0, x1, y1] it has to stay on, where there is one) */
  function place(q, c, rU, kk, avoid, within) {
    var L = 0; for (var j = 1; j < q.length; j++) L += Math.hypot(q[j][0] - q[j - 1][0], q[j][1] - q[j - 1][1]);
    var gap = 2 / kk, free = function (at, r) { var m = r + gap; if (within && (at[0] - m < within[0] || at[1] - m < within[1] || at[0] + m > within[2] || at[1] + m > within[3])) return false; for (var i = 0; i < avoid.length; i++) { var b = avoid[i]; if (at[0] - m < b[2] && at[0] + m > b[0] && at[1] - m < b[3] && at[1] + m > b[1]) return false; } return true; };
    var R = [rU, rU * 0.78, Math.max(rU * 0.6, 6 / kk)];
    for (var ri = 0; ri < R.length; ri++) {
      var r = R[ri], d0 = Math.max(Math.min(7, L * 0.5), r + 14 / kk), step = Math.max(r * 0.5, 0.2), near = Math.min(L - r * 0.5, d0 + Math.max(r * 3, Math.min(60 / kk, 16))), far = Math.min(L - r * 0.5, d0 + 260 / kk), d, a;
      for (d = d0; d <= near; d += step) { a = along(q, d); if (a && free(a.p, r)) return { at: a.p, r: r }; }
      for (d = d0; d <= near + step; d += step) { a = along(q, Math.min(d, L)); if (!a) break; var n = [-a.u[1], a.u[0]];
        for (var oi = 0; oi < 3; oi++) for (var sg = 1; sg >= -1; sg -= 2) { var o = [r * 2.3, r * 3.4, r * 4.8][oi] * sg, at = [a.p[0] + n[0] * o, a.p[1] + n[1] * o]; if (free(at, r)) return { at: at, r: r, tick: a.p }; } }
      for (d = near; d <= far; d += step) { a = along(q, d); if (a && free(a.p, r)) return { at: a.p, r: r }; }
      var foot = along(q, Math.min(L, d0)) || { p: q[0] };
      for (var rr = 2.6; rr <= 9; rr += 1.6) for (var t = 0; t < 16; t++) { var w = t * Math.PI / 8, at2 = [c[0] + Math.cos(w) * r * rr, c[1] + Math.sin(w) * r * rr]; if (free(at2, r)) return { at: at2, r: r, tick: foot.p }; }
    }
    return null;
  }
  /** The letter as drawn at pl (place()); H: the sheet's height (the page counts down). */
  function badge(letter, pl, H) { var at = pl.at, r = pl.r; return '<g class="sdbadge" data-hole="' + esc(letter) + '">' + (pl.tick ? '<line class="sdtick" x1="' + f2(pl.tick[0]) + '" y1="' + f2(H - pl.tick[1]) + '" x2="' + f2(at[0]) + '" y2="' + f2(H - at[1]) + '"/>' : '') + '<circle cx="' + f2(at[0]) + '" cy="' + f2(H - at[1]) + '" r="' + f2(r) + '"/><text x="' + f2(at[0]) + '" y="' + f2(H - at[1]) + '" style="font-size:' + f2(r * 1.15) + 'px">' + esc(letter) + '</text></g>'; }
  /** The way out of c along the line P: from the point of it nearest to c to its first (back) or its last point; none given: the longer one. */
  function outward(P, c, back) {
    var best = null; for (var j = 1; j < P.length; j++) { var a = P[j - 1], b = P[j], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / L)) : 0, q = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(q[0] - c[0], q[1] - c[1]); if (!best || d < best.d - 1e-9) best = { d: d, j: j, q: q }; }
    if (!best) return null; var A = [best.q].concat(P.slice(0, best.j).reverse()), B = [best.q].concat(P.slice(best.j)), len = function (Q) { var s = 0; for (var i = 1; i < Q.length; i++) s += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); return s; }, la = len(A), lb = len(B), one = la < 0.5 ? B : lb < 0.5 ? A : back == null ? (la > lb ? A : B) : back ? A : B;
    return { d: best.d, q: one, len: len(one) };
  }
  return { words: words, along: along, place: place, badge: badge, outward: outward };
});
