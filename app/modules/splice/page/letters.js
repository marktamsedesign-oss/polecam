/* The splicing pages (CORE, ACCESS and ODN) · the letters A, B, C of the cable ends of a closure, a box or an ODF, on the drawing beside each cable (screen only: never on the sheets, the PDF or the DXF).
   (beta 8.2, the owner, 1 Jan 2027, photo 2: "C label on the left has a line that i think poiting to subfeeder 1, can we remove the Line and place the Letter directly above its cable that referring to?") a letter stands directly above its own cable, close to the closure, touching it, with no line to it;
   (stage 36, item 127: "can you put it in a way that it never blocks other labels or text details ?") where words, another letter or the closure are in the way: a little higher (over the cable's own tag), further along, else directly under the cable, else on it; smaller where there is no room; at the last, none.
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
  /* q: the cable, from the closure outward; avoid: the boxes it must not cover; within: the sheet [x0, y0, x1, y1] it has to stay on, where there is one. { at, r } */
  function place(q, c, rU, kk, avoid, within) {
    var L = 0; for (var j = 1; j < q.length; j++) L += Math.hypot(q[j][0] - q[j - 1][0], q[j][1] - q[j - 1][1]);
    var gap = 2 / kk, over = function (at, r) { var m = r + gap; if (within && (at[0] - m < within[0] || at[1] - m < within[1] || at[0] + m > within[2] || at[1] + m > within[3])) return 1; for (var i = 0; i < avoid.length; i++) { var b = avoid[i]; if (at[0] - m < b[2] && at[0] + m > b[0] && at[1] - m < b[3] && at[1] + m > b[1]) return 1; } return 0; };
    /* (a short piece, as a sub-feeder's stub at its tag: on past its end, over the tag) */
    var pt = function (d) { var a = along(q, Math.min(d, L)); if (!a) { var n = q.length - 1, A = q[n - 1], B = q[n], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; a = { p: B, u: [(B[0] - A[0]) / l, (B[1] - A[1]) / l] }; } return d > L ? { p: [a.p[0] + a.u[0] * (d - L), a.p[1] + a.u[1] * (d - L)], u: a.u } : a; };
    var up = function (u) { var n = [-u[1], u[0]]; return n[1] < -0.2 || (Math.abs(n[1]) <= 0.2 && n[0] < 0) ? [-n[0], -n[1]] : n; };
    var R = [rU, rU * 0.8, Math.max(rU * 0.62, 6 / kk)];
    for (var ri = 0; ri < R.length; ri++) {
      var r = R[ri], step = Math.max(r * 0.4, 0.2), near = Math.min(L, Math.max(r * 6, Math.min(70 / kk, 18))) + r * 1.6, far = Math.max(near, Math.min(L, 280 / kk)), t = r * 1.08;
      var Z = [[t, 0, near], [t + 2.7, 0, near], [t, near, far], [-t, 0, near], [-t - 2.7, 0, near], [0, 0, far]];
      for (var zi = 0; zi < Z.length; zi++) for (var d = Z[zi][1]; d <= Z[zi][2] + 1e-9; d += step) {
        if (!Z[zi][0] && d > L) break; var a = pt(d), n = up(a.u), at = [a.p[0] + n[0] * Z[zi][0], a.p[1] + n[1] * Z[zi][0]], o = over(at, r); if (!o) return { at: at, r: r }; }
    }
    return null;
  }
  /** The letter as drawn at pl (place()); H: the sheet's height (the page counts down). */
  function badge(letter, pl, H) { var at = pl.at, r = pl.r; return '<g class="sdbadge" data-hole="' + esc(letter) + '">' + '<circle cx="' + f2(at[0]) + '" cy="' + f2(H - at[1]) + '" r="' + f2(r) + '"/><text x="' + f2(at[0]) + '" y="' + f2(H - at[1]) + '" style="font-size:' + f2(r * 1.15) + 'px">' + esc(letter) + '</text></g>'; }
  /** The way out of c along the line P: from the point of it nearest to c to its first (back) or its last point; none given: the longer one. */
  function outward(P, c, back) {
    var best = null; for (var j = 1; j < P.length; j++) { var a = P[j - 1], b = P[j], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / L)) : 0, q = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(q[0] - c[0], q[1] - c[1]); if (!best || d < best.d - 1e-9) best = { d: d, j: j, q: q }; }
    if (!best) return null; var A = [best.q].concat(P.slice(0, best.j).reverse()), B = [best.q].concat(P.slice(best.j)), len = function (Q) { var s = 0; for (var i = 1; i < Q.length; i++) s += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); return s; }, la = len(A), lb = len(B), one = la < 0.5 ? B : lb < 0.5 ? A : back == null ? (la > lb ? A : B) : back ? A : B;
    return { d: best.d, q: one, len: len(one) };
  }
  return { words: words, along: along, place: place, badge: badge, outward: outward };
});
