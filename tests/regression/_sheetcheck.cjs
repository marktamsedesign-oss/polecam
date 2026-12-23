/* Shared by the drawing tests (beta 7.72). Not a test itself (its name starts with "_"). problems({ sheets, SP }): words over words, a line through words, anything off its sheet:
   ['sheet 2: words "F1" over "CL-01"' …], none on a good drawing. */
'use strict';
const HV = { ' ': .278, '-': .333, '.': .278, ',': .278, '/': .278, ':': .278, '·': .278, '(': .333, ')': .333, "'": .191, '’': .222, I: .278, J: .5, M: .833, W: .944 };
const wide = (s, h, b) => [...String(s)].reduce((t, c) => t + (HV[c] || (/[0-9]/.test(c) ? .556 : /[A-Z]/.test(c) ? .69 : .52)) * (b ? 1.03 : 1), 0) * h / 0.72; // (a capital's height is 0.72 of the font's size)
const box = (t) => { const w = wide(t.s, t.h, t.bold), a = t.al === 'c' ? -w / 2 : t.al === 'r' ? -w : 0; return t.rot === 90 ? [t.p[0] - t.h, t.p[1] + a, t.p[0], t.p[1] + a + w] : [t.p[0] + a, t.p[1], t.p[0] + a + w, t.p[1] + t.h]; };
function problems(D) {
  const out = new Set(), SH = D.SP.SHEET;
  D.sheets.forEach((s, i) => { const nm = `sheet ${i + 1}`, own = s.prims.filter((p) => p.part !== 'title'), T = own.filter((p) => p.k === 'tx').map((t) => ({ t, b: box(t) })), e = 0.2, R = [SH.M, SH.M + SH.TB, SH.W - SH.M, SH.H - SH.M];
    own.forEach((p) => (p.pts || (p.k === 'tx' ? [[box(p)[0], box(p)[1]], [box(p)[2], box(p)[3]]] : p.c ? [p.c] : [])).forEach((q) => { if (q[0] < R[0] - 0.01 || q[0] > R[2] + 0.01 || q[1] < R[1] - 0.01 || q[1] > R[3] + 0.01) out.add(`${nm}: off the sheet ${p.s || p.lay}`); }));
    T.forEach((a, k) => T.slice(k + 1).forEach((b) => { if (a.b[0] + e < b.b[2] && b.b[0] + e < a.b[2] && a.b[1] + e < b.b[3] && b.b[1] + e < a.b[3]) out.add(`${nm}: words "${a.t.s}" over "${b.t.s}"`); }));
    const S = own.filter((p) => p.k === 'pl').flatMap((p) => { const P = p.close ? p.pts.concat([p.pts[0]]) : p.pts; return P.slice(1).map((q, n) => [P[n], q, p.lay]); });
    T.forEach(({ t, b }) => { const x0 = b[0] + 0.25, y0 = b[1] + 0.15, x1 = b[2] - 0.25, y1 = b[3] - 0.15; S.forEach(([p, q, lay]) => { let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1]; for (const [d, n0, n1] of [[dx, x0 - p[0], x1 - p[0]], [dy, y0 - p[1], y1 - p[1]]]) { if (Math.abs(d) < 1e-9) { if (n0 > 0 || n1 < 0) return; continue; } let u = n0 / d, v = n1 / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return; } out.add(`${nm}: a line (${lay}) through "${t.s}"`); }); }); });
  return [...out];
}
module.exports = { problems, box, wide };
