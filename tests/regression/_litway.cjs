/* Shared by the tests of the link highlighter (beta 7.84, the owner's photos 3 and 7 of 29 Dec 2026: "the highlighter does show a continues highlight ... this is a very important features"). Not a test itself.
     broken(D, T) → what is wrong with the light of each NAP on these sheets: the lit lines, as the page paints them (splpage.js light: every open line, closed shape and dot whose tag is on the way), must be one
     unbroken way by eye, from the ODF's port to the NAP's sign: line touches line (or a splitter, a dot), and where a cable goes on elsewhere both ends of the letter or number are lit. No line lit in the middle of nowhere. */
'use strict';
const EPS = 0.45, tags = (p) => (Array.isArray(p.tr[0]) ? p.tr : [p.tr]);
const dSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
/** A lit part as lines: [[a, b] …]. */
const lines = (p) => { if (p.k === 'ci') return [[p.c, p.c]]; const P = p.pts || (p.a ? [p.a, p.b] : []), L = P.slice(1).map((q, i) => [P[i], q]); if (p.close && P.length > 2) L.push([P[P.length - 1], P[0]]); return L; };
const inside = (q, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > q[1]) !== (P[j][1] > q[1]) && q[0] < (P[j][0] - P[i][0]) * (q[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const touch = (x, y) => { for (const [a, b] of x.L) for (const [c, d] of y.L) if (Math.min(dSeg(a, c, d), dSeg(b, c, d), dSeg(c, a, b), dSeg(d, a, b)) < EPS) return true; return (x.P && y.L.some(([c, d]) => inside(c, x.P) || inside(d, x.P))) || (y.P && x.L.some(([c, d]) => inside(c, y.P) || inside(d, y.P))) || false; };
function way(sheets, B, T, key) {
  const t = T.of(B, { nap: key }), N = []; if (!t || !t.lit) return null; sheets.forEach((s, i) => s.prims.forEach((p) => { (p.via || []).forEach((v) => { if (T.on(t, v.tr)) N.push({ s: i, L: lines({ k: 'pl', pts: v.pts }), tr: tags(v) }); }); if (!p.tr || p.k === 'tx' || p.k === 'fl' || !T.on(t, p.tr)) return; const L = lines(p); if (!L.length) return; N.push({ s: i, L, P: p.close && p.pts, lk: p.lk, tr: tags(p) }); }));
  /* (the ODF: its lit port, and the row its fibers leave by) */
  const port = N.filter((n) => n.tr.some((q) => q[0] === 'p' || q[0] === 'd')), seen = new Set(port), go = port.slice(); if (!port.length) return { no: 'the ODF is not lit', N, seen }; const row = (a, b) => a.s === b.s && b.tr.some((q) => (q[0] === 'f' || q[0] === 'c') && !B.cab[q[1]].up) && b.L.some(([p, q]) => a.L.some(([c]) => (Math.abs(p[1] - c[1]) < 5 || Math.abs(q[1] - c[1]) < 5) && Math.min(p[0], q[0]) - c[0] < 110)); N.forEach((n) => { if (!seen.has(n) && port.some((p) => row(p, n))) { seen.add(n); go.push(n); } });
  while (go.length) { const a = go.pop(); for (const b of N) { if (seen.has(b)) continue; if ((a.s === b.s && touch(a, b)) || (a.lk && b.lk && a.lk[0] === b.lk[0] && a.lk[1] === -b.lk[1])) { seen.add(b); go.push(b); } } }
  return { N, seen, end: N.filter((n) => n.tr.some((q) => q[0] === 'z' && q[1] === key)) };
}
/** Of every NAP: its light not whole. sheets: of one view. */
function broken(sheets, B, T) {
  const out = []; for (const z of B.naps) { if (!z.from.length) continue; const w = way(sheets, B, T, z.key); if (!w) { out.push(`${z.id}: no light`); continue; } if (w.no) { out.push(`${z.id}: ${w.no}`); continue; } if (!w.end.length) out.push(`${z.id}: its sign is not lit`); else if (!w.end.some((n) => w.seen.has(n))) out.push(`${z.id}: the light does not reach it`); const off = w.N.filter((n) => !w.seen.has(n)); if (off.length) out.push(`${z.id}: ${off.length} lit parts stand alone, first ${JSON.stringify(off[0].tr[0])} on sheet ${off[0].s + 1} at ${off[0].L[0][0].map(Math.round)}`); }
  return out;
}
module.exports = { broken, way };
