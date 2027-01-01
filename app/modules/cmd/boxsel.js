/* (stage 32, item 91, box selection) The owner: "can you add on the command selecting via box? if clicked and drag from left to right creates a selection
   box that selects only objects completely inside the box, while dragging from right to left creates a selection box that selects anything inside or
   touched by the box. this will help the user move or copy portions as needed.. apply it to the asplan drawing, CEF and splicings."

   What the Drawing (index.html, app.js) and the CEF editor (modules/cef/cef.html, ui.js) share for it; each page has its own gesture and its own items:
   - which box a drag makes: a window (dragged left to right: only what is wholly inside) or a crossing (right to left: what is inside or touched);
   - whether a shape (its outline, or its lines) is wholly inside a box, or touched by it;
   - the selection after a box: what is in it (a plain box), or what was selected with the box's items added and those already selected taken away
     (Shift held, or Select several on);
   - the box drawn over the page while it is dragged, in the command line's look (GeCmd.boxStyle: a window a solid blue outline and a light blue fill,
     a crossing a dashed green outline and a light green fill), the same as the splicing drawings and the command line's own W / C box;
   - (the owner: "copies must never land on top of other details") whether two shapes overlap, and the free room nearest a place for copies.
   Nothing here is loaded from the internet; nothing is kept. tests/box-select.test.cjs runs the shapes' part in Node. */
(function (root) {
  'use strict';
  const STYLE0 = { w: { stroke: 'rgba(28,126,214,.95)', fill: 'rgba(28,126,214,.10)', dash: [] }, c: { stroke: 'rgba(47,158,68,.95)', fill: 'rgba(47,158,68,.10)', dash: [6, 4] } };
  /** The box's look: the command line's (GeCmd.boxStyle), else the same written here. */
  const style = () => (root.GeCmd && root.GeCmd.boxStyle) || STYLE0;
  /** A window ('w': dragged left to right on the screen) or a crossing ('c': right to left), from the screen x where the drag began and where it is. */
  const modeOf = (x0, x1) => (x1 >= x0 ? 'w' : 'c');
  /** The box from corner a to corner b: [xmin, ymin, xmax, ymax]. */
  const rect = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
  const ptIn = (R, p) => p[0] >= R[0] && p[0] <= R[2] && p[1] >= R[1] && p[1] <= R[3];
  /** Whether the segment a-b meets the box R (an end inside, or crossing it). */
  function segHits(R, a, b) {
    if (ptIn(R, a) || ptIn(R, b)) return true;
    const dx = b[0] - a[0], dy = b[1] - a[1], P = [-dx, dx, -dy, dy], Q = [a[0] - R[0], R[2] - a[0], a[1] - R[1], R[3] - a[1]]; let t0 = 0, t1 = 1;
    for (let k = 0; k < 4; k++) {
      if (P[k] === 0) { if (Q[k] < 0) return false; continue; }
      const t = Q[k] / P[k]; if (P[k] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return t0 <= t1;
  }
  /** Whether p is inside the polygon P. */
  function inPoly(p, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1] || 1e-12) + a[0]) c = !c; } return c; }
  const ok = (p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(+p[0]) && Number.isFinite(+p[1]);
  /** A shape: { pts } (one outline or line), or { lines: [pts, …] } (several), closed: an area (the outline's last point back to its first; a box wholly
   *  inside the area touches it). Its lines, each with its points. */
  const linesOf = (s) => (s && Array.isArray(s.lines) ? s.lines : s && Array.isArray(s.pts) ? [s.pts] : []).map((L) => (L || []).filter(ok)).filter((L) => L.length);
  /** Whether the shape is wholly inside the box R. */
  function inside(R, s) { const L = linesOf(s); return L.length > 0 && L.every((P) => P.every((p) => ptIn(R, p))); }
  /** Whether the shape is inside the box R or touched by it. */
  function touches(R, s) {
    for (const P of linesOf(s)) {
      if (P.some((p) => ptIn(R, p))) return true;
      for (let k = 1; k < P.length; k++) if (segHits(R, P[k - 1], P[k])) return true;
      if (s.closed && P.length > 2) { if (segHits(R, P[P.length - 1], P[0])) return true; if (inPoly([R[0], R[1]], P)) return true; }
    }
    return false;
  }
  /** Whether the shape is taken by the box from a to b (mode 'w': wholly inside; 'c': inside or touched). */
  const takes = (a, b, mode, s) => (mode === 'c' ? touches(rect(a, b), s) : inside(rect(a, b), s));
  /** The ids of the shapes ([{ id, pts | lines, closed }]) the box from a to b takes, in their order. */
  const pick = (shapes, a, b, mode) => { const R = rect(a, b); return (shapes || []).filter((s) => s && s.id != null && (mode === 'c' ? touches(R, s) : inside(R, s))).map((s) => s.id); };
  /** The selection after a box: what was selected (cur) and what the box took (ids); add (Shift, or Select several): the box's items added and those
   *  already selected taken away; else what the box took. */
  function merge(cur, ids, add) {
    if (!add) return [...new Set(ids || [])];
    const T = new Set(ids || []), out = (cur || []).filter((id) => !T.has(id)), was = new Set(cur || []);
    for (const id of T) if (!was.has(id)) out.push(id);
    return out;
  }
  /** Whether the segments a-b and c-d meet (touching counts). */
  function segX(a, b, c, d) {
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), on = (p, q, r) => Math.min(p[0], q[0]) - 1e-9 <= r[0] && r[0] <= Math.max(p[0], q[0]) + 1e-9 && Math.min(p[1], q[1]) - 1e-9 <= r[1] && r[1] <= Math.max(p[1], q[1]) + 1e-9;
    const d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
    return (d1 === 0 && on(c, d, a)) || (d2 === 0 && on(c, d, b)) || (d3 === 0 && on(a, b, c)) || (d4 === 0 && on(a, b, d));
  }
  const segsOf = (P, closed) => { const L = []; for (let k = 1; k < P.length; k++) L.push([P[k - 1], P[k]]); if (closed && P.length > 2) L.push([P[P.length - 1], P[0]]); if (P.length === 1) L.push([P[0], P[0]]); return L; };
  /** The box round a shape: [xmin, ymin, xmax, ymax], or null. */
  function bbox(s) { let B = null; for (const P of linesOf(s)) for (const p of P) { if (!B) B = [+p[0], +p[1], +p[0], +p[1]]; else { B[0] = Math.min(B[0], p[0]); B[1] = Math.min(B[1], p[1]); B[2] = Math.max(B[2], p[0]); B[3] = Math.max(B[3], p[1]); } } return B; }
  /** Whether the shapes a and b overlap: their lines meet, or one is inside the other (an area: closed). */
  function overlap(a, b) {
    const A = bbox(a), B = bbox(b); if (!A || !B || A[0] > B[2] || B[0] > A[2] || A[1] > B[3] || B[1] > A[3]) return false;
    for (const P of linesOf(a)) for (const Q of linesOf(b)) {
      const pc = !!a.closed && P.length > 2, qc = !!b.closed && Q.length > 2;
      for (const [p1, p2] of segsOf(P, pc)) for (const [q1, q2] of segsOf(Q, qc)) if (segX(p1, p2, q1, q2)) return true;
      if (qc && inPoly(P[0], Q)) return true; if (pc && inPoly(Q[0], P)) return true;
    }
    return false;
  }
  /** Where copies go so that none lands on anything already there: shapes, the copies' outlines where their originals are ({ pts | lines, closed });
   *  others, what is there; d, the displacement asked for. The nearest free displacement, rings of o.step (default 1) round d, up to o.rings
   *  (default 30) rings: { d, moved (not where asked), full (no free room found: d as asked) }. */
  function free(shapes, others, d, o) {
    o = o || {}; const step = o.step > 0 ? o.step : 1, rings = o.rings > 0 ? o.rings : 30, S0 = (shapes || []).map((s) => ({ closed: !!s.closed, lines: linesOf(s) })).filter((s) => s.lines.length), T = (others || []).filter((t) => linesOf(t).length);
    const hit = (dx, dy) => S0.some((s) => { const m = { closed: s.closed, lines: s.lines.map((L) => L.map((p) => [p[0] + dx, p[1] + dy])) }; return T.some((t) => overlap(m, t)); });
    const g = o.grid > 0 ? (v) => Math.round(v / o.grid) * o.grid : (v) => v;
    if (!hit(d[0], d[1])) return { d: [d[0], d[1]], moved: false, full: false };
    for (let r = 1; r <= rings; r++) { const n = 8 * r; for (let k = 0; k < n; k++) { const a = (2 * Math.PI * k) / n, q = [g(d[0] + r * step * Math.cos(a)), g(d[1] + r * step * Math.sin(a))]; if (!hit(q[0], q[1])) return { d: q, moved: true, full: false }; } }
    return { d: [d[0], d[1]], moved: false, full: true };
  }
  /** The box drawn over the page from (x0, y0) to (x1, y1) (the page's pixels, where the drag began and where it is), a window or a crossing by its
   *  direction (mode: as given). doc: the page's document. */
  function show(doc, x0, y0, x1, y1, mode) {
    doc = doc || root.document; if (!doc) return null; let el = doc.getElementById('gebox');
    if (!el) {
      el = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.id = 'gebox'; el.setAttribute('aria-hidden', 'true');
      el.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:10040;pointer-events:none;overflow:visible;display:none';
      const rc = doc.createElementNS('http://www.w3.org/2000/svg', 'rect'); rc.setAttribute('stroke-width', '1.5'); el.appendChild(rc); (doc.body || doc.documentElement).appendChild(el);
    }
    const m = mode || modeOf(x0, x1), Y = style()[m === 'c' ? 'c' : 'w'], l = Math.min(x0, x1), t = Math.min(y0, y1), w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), r = el.firstChild;
    el.style.left = `${l}px`; el.style.top = `${t}px`; el.style.width = `${Math.max(1, w)}px`; el.style.height = `${Math.max(1, h)}px`; el.style.display = 'block';
    el.setAttribute('data-mode', m); r.setAttribute('x', '0.75'); r.setAttribute('y', '0.75'); r.setAttribute('width', String(Math.max(0, w - 1.5))); r.setAttribute('height', String(Math.max(0, h - 1.5)));
    r.setAttribute('fill', Y.fill); r.setAttribute('stroke', Y.stroke); r.setAttribute('stroke-dasharray', (Y.dash || []).length ? Y.dash.join(' ') : 'none');
    return el;
  }
  /** The box put away. */
  function hide(doc) { doc = doc || root.document; const el = doc && doc.getElementById('gebox'); if (el) el.style.display = 'none'; }
  /** The box shown now: { mode, x, y, w, h } (the page's pixels), or null (tests). */
  function now(doc) { doc = doc || root.document; const el = doc && doc.getElementById('gebox'); if (!el || el.style.display === 'none') return null; return { mode: el.getAttribute('data-mode'), x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: parseFloat(el.style.width), h: parseFloat(el.style.height) }; }

  root.GeBox = { modeOf, rect, inside, touches, takes, pick, merge, overlap, free, bbox, show, hide, now, style, version: 1 };
})(typeof window !== 'undefined' ? window : globalThis);
