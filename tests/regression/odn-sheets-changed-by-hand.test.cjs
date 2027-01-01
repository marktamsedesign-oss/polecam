/* Regression test. The owner, 29 Dec 2026: "Every Common Features on Access/Core Network type must be the same to ODN as well since we do have common standards". What is moved, sized, coloured, written or hidden by hand on an ODN's
   single line and detailed splicing, as on ACCESS: the same edits (Splice.applyEdits), on the parts of the ODN's sheets.
   Found: 2026-12-29. Fixed in: Beta 7.84 / 2.45.86.
   The rules: every thing of a sheet has its name, once in a view; nothing changed by hand: the sheets are what they were; a box moved takes its words and what is in it, and every line that met another one still meets it, level or upright; its
   way lit follows it; words, colour, highlight and hide print in the PDF and the DXF as on the page; a text box is on its sheet.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_odnspl.cjs, _odnnet.cjs).
   Run: node --test tests/regression/odn-sheets-changed-by-hand.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnspl.cjs'); const root = require('node:path').join(__dirname, '../../app'); require(root + '/modules/splice/splice.js'); const SP = globalThis.Splice;
const sheetsOf = (model, v, E) => SP.build({ ...model, edits: E ? { [v]: E } : {} }, [v === 'det' ? 'detailed' : 'sld']).sheets;
const demo = () => { const D = H.draw(null, ['sld']); return D.r.model; }, D2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const segD = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l)) : 0; return D2(p, [a[0] + t * vx, a[1] + t * vy]); }, onLine = (p, q) => q.pts.slice(1).some((z, i) => segD(p, q.pts[i], z) < 0.06);
/** The lines of a sheet that meet: [i, which end, j]: the end of line i is on line j. */
const meets = (P) => { const O = P.map((p, i) => ({ p, i })).filter(({ p }) => p.k === 'pl' && !p.close && p.part && p.part !== 'title' && p.part !== 'legend' && p.part !== 'counts'), R = []; O.forEach(({ p, i }) => [0, p.pts.length - 1].forEach((e) => O.forEach(({ p: q, i: j }) => { if (i !== j && onLine(p.pts[e], q)) R.push([i, e ? 1 : 0, j]); }))); return R; };
const end = (p, w) => p.pts[w ? p.pts.length - 1 : 0], syms = (P) => [...SP.partBoxes(P)].filter(([k]) => /^sym:(nap|clo|pt)=/.test(k)).map(([k, e]) => [k, e.box]);
/* (random made-up networks, as odn-splice-many-networks.test.cjs) */
const LN = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }, NP = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } };
function town(seed, size) {
  let s = seed; const R = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }, pick = (n) => Math.floor(R() * n), pts = [], runs = [], at = []; let id = 0, fid = 0, lc = 0;
  const add = (x, y, k) => { const i = `z${++id}`; pts.push([i, x, y, k]); return i; }, run = (path) => { fid += 1; runs.push({ fid: `x${fid}`, n: 10 + fid, size, ex: false, cid: '', path }); };
  for (let g = 0, legs = 1 + pick(2); g < legs; g++) { const y = 300 + g * 400, p = [g ? 'f4' : 'f2'], L = 2 + pick(6); for (let i = 0; i < L; i++) { const k = i === 0 || (R() < 0.35 && lc < 8) ? LN : NP; if (k === LN) lc++; const q = add(60 + i * 60, y, k); p.push(q); at.push([q, 60 + i * 60, y]); } run(p); }
  for (let b = 0, nb = 1 + pick(3); b < nb; b++) { const [q, x, y] = at[pick(at.length)], L = 1 + pick(5), p = [q], dy = 40 + b * 40; for (let i = 0; i < L; i++) { const k = i === 0 && R() < 0.7 ? LN : NP, a = add(x + 20 + i * 50, y + dy, k); p.push(a); if (R() < 0.3) at.push([a, x + 20 + i * 50, y + dy]); } run(p); }
  return { pts, runs };
}
test('every thing of a sheet has its name, once in a view; nothing changed by hand: as it was', () => {
  const m = demo(); for (const v of ['sld', 'det']) { const S = sheetsOf(m, v), at = new Map(); S.forEach((s, i) => { s.prims.forEach((p) => { if (p.k === 'tx') assert.ok(p.part, `${v} ${p.s}`); }); SP.partBoxes(s.prims).forEach((_, k) => { if (/^(sym|lbl|cab):/.test(k)) { assert.ok(!at.has(k), `${k} on sheets ${at.get(k) + 1} and ${i + 1}`); at.set(k, i); } }); }); assert.ok([...at.keys()].some((k) => /^sym:nap=/.test(k)));
    assert.deepEqual(sheetsOf(m, v, {}).map((s) => SP.toSVG(s)), S.map((s) => SP.toSVG(s))); const e = SP.odnEdits(S, { 'sym:nap=gone=1': { dx: 5 } }); assert.deepEqual(e.map((s) => SP.toSVG(s)), S.map((s) => SP.toSVG(s)), 'a thing that is no more: nothing'); }
});
test('a box moved by hand: every line that met another still meets it, level or upright, and its words go with it (both versions, both drawings)', () => {
  let moved = 0; const M = [demo()]; for (const [H0, no, size] of [[H, ['r2', 'r4'], 12], [require('./_odnv1.cjs'), ['r2', 'r3', 'r4', 'r5'], 12]]) for (let n = 0; n < 12; n++) { const r = H0.draw({ no, ...town(1000 + n * 7919, size) }, ['sld']); M.push(r.r ? r.r.model : H0.run({ no, ...town(1000 + n * 7919, size) }).model); }
  for (const m of M) for (const v of ['sld', 'det']) sheetsOf(m, v).slice(0, 4).forEach((s, si, all) => { const P = s.prims, J = meets(P); syms(P).slice(0, 6).forEach(([k, b], n) => {
    const d = [[4, -7], [-3, 5], [0, -6], [6, 0]][n % 4], E = { [k]: { dx: d[0], dy: d[1] } }, Q = SP.odnEdits(all, E, si).prims; assert.equal(Q.length, P.length); moved++;
    J.forEach(([i, w, j]) => { const e0 = end(P[i], w); assert.ok(onLine(end(Q[i], w), Q[j]), `${v} ${k}: ${P[i].part} came off ${P[j].part} at ${e0.map((z) => z.toFixed(1))}`); });
    Q.forEach((q, i) => { if (q.k !== 'pl' || q.close || q.pts === P[i].pts) return; const sq = (p) => p.pts.slice(1).every((z, t) => Math.abs(z[0] - p.pts[t][0]) < 0.02 || Math.abs(z[1] - p.pts[t][1]) < 0.02); if (sq(P[i])) assert.ok(sq(q), `${v} ${k}: ${q.part} runs across`); });
    P.forEach((p, i) => { if (p.k === 'tx' && p.grp === 'lbl:' + k.slice(4)) assert.ok(Math.abs(Q[i].p[0] - p.p[0] - d[0]) < 1e-6 && Math.abs(Q[i].p[1] - p.p[1] - d[1]) < 1e-6, `${k}: its word ${p.s}`); }); void b; }); });
  assert.ok(moved > 150, `${moved} boxes moved`);
});
test('words, colour, highlight, size, hide and a text box: on the page, in the PDF and in the DXF', () => {
  const m = demo(), S = sheetsOf(m, 'sld'), T = (L) => L.flatMap((s) => s.prims.filter((p) => p.k === 'tx').map((p) => p.s)), nm = S[0].prims.find((p) => /^lbl:nap=.*:n$/.test(p.part || '')), pole = S[0].prims.find((p) => /^lbl:nap=.*:r$/.test(p.part || '')), nap = [...SP.partBoxes(S[0].prims).keys()].find((k) => /^sym:nap=/.test(k));
  const E = { [nm.part]: { text: ['CHECKED ON SITE'], col: { rgb: '#1f5fd6', aci: 5 }, hl: '#FFFF00' }, [pole.part]: { hide: true }, [nap]: { s: 1.5 }, '@notes': [{ id: 't1', sh: 0, x: 200, y: 90, s: 'ASK THE TEAM' }, { id: 't2', sh: 9, x: 200, y: 80, s: 'ON THE LAST SHEET' }] }, Q = sheetsOf(m, 'sld', E);
  assert.ok(T(Q).includes('CHECKED ON SITE') && !T(Q).includes(nm.s) && !T(Q).includes(pole.s)); const q = Q[0].prims.find((p) => p.s === 'CHECKED ON SITE'); assert.equal(q.col.rgb, '#1f5fd6'); assert.ok(Q[0].prims.some((p) => p.k === 'fl' && p.hlf && p.part === nm.part)); assert.deepEqual(['ASK THE TEAM', 'ON THE LAST SHEET'].map((x) => T(Q).includes(x)), [true, true]);
  const w = (P) => { const b = SP.partBoxes(P).get(nap).box; return b[2] - b[0]; }; assert.ok(Math.abs(w(Q[0].prims) / w(S[0].prims) - 1.5) < 0.01); const dxf = String(SP.toDXF(Q)); assert.ok(dxf.includes('CHECKED ON SITE') && dxf.includes('ASK THE TEAM') && !dxf.includes(pole.s + '\n'));
});
test('the way lit through a moved box follows it', () => {
  const D = H.draw(null, ['sld']), S = D.sheets, i = S.findIndex((s) => s.prims.some((p) => p.via)); if (i < 0) return; const p0 = S[i].prims.find((p) => p.via && /^sym:nap=/.test(p.part || '')) || S[i].prims.find((p) => p.via), k = p0.part, Q = SP.odnEdits(S, { [k]: { dx: 0, dy: -8 } }, i).prims, n = S[i].prims.indexOf(p0); const inside = p0.via[0].pts, now = Q[n].via[0].pts, b = SP.partBoxes(S[i].prims).get(k).box, mid = (L) => L.filter((z) => z[0] > b[0] + 0.5 && z[0] < b[2] - 0.5).map((z) => z[1]); if (mid(inside).length) assert.ok(mid(now).some((y) => mid(inside).some((y0) => Math.abs(y - y0 + 8) < 0.01)));
});
