/* Regression: an ODN's single line diagram: a branch starts at the box it leaves. Its cable is drawn from under that box to the branch's first NAP, on the same sheet, a branch of a
   branch the same way, and several from one box side by side; a long row goes on under itself with its cable drawn. A letter only where the two ends are on two sheets, and then under the
   box it leaves, with the other sheet's number at both ends.
   Before: a branch with a cable of its own, or a second one in a row, was drawn as a row by itself from a loose dot ("BRANCH"), and the rows were cut at letters.
   Found: 2026-12-24. Fixed in: Beta 7.74 / 2.45.75. The owner's photo of the Version 2 sample's first sheet.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnspl.cjs'), C = require('./_sheetcheck.cjs');
const LN = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }, NP = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } };
const run = (fid, n, path, size) => ({ fid, n, size: size || 12, ex: false, cid: '', path }), letters = (D) => D.sheets.flatMap((s) => s.prims.filter((p) => p.k === 'tx' && /^[A-Z]{1,2}$/.test(p.s) && /^SITE_/.test(p.lay)).map((p) => p.s)); // (changed on purpose in Beta 7.75: a letter that joins two places is in its cable's colour; the N in the sign of a Version 1 NAP is not one)
/** The cable drawn from under a box to another box: a line of cables down from the first one's outline and on to the second one's left side. */
const joined = (s, from, to) => { const a = H.near(s, from)[0], b = H.near(s, to)[0]; assert.ok(a && b, `${from} and ${to} on one sheet`);
  const L = s.prims.filter((p) => p.k === 'pl' && /^FOC/.test(p.lay)).flatMap((p) => p.pts.slice(1).map((q, i) => ({ ref: p.ref, pts: [p.pts[i], q] }))), down = L.filter(({ pts: [p, q] }) => p[0] === q[0] && Math.abs(p[0] - a[0]) < 12 && a[1] - p[1] > 2 && a[1] - p[1] < 24 && Math.abs(q[1] - b[1]) < 8); /* (changed on purpose in Beta 7.76, 16 before: Version 2's box is the owner's D, 19.6 mm high) */
  return down.some((d) => L.some(({ ref, pts: [p, q] }) => ref === d.ref && p[0] === d.pts[1][0] && p[1] === d.pts[1][1] && q[1] === p[1] && q[0] < b[0] && b[0] - q[0] < 16)); }; // (changed on purpose in Beta 7.75, 14 before: a Version 1 box is 31 mm wide, its ID at its middle, 15.5 from its left side)

test('Version 2: a branch from the box it starts at, a branch of that branch, two from one box; no letter, no loose start', () => {
  const G = { pts: [['e1', 180, 300, LN], ['e2', 240, 300, NP], ['e3', 300, 300, NP], ['h1', 180, 360, LN], ['h2', 240, 360, NP], ['h3', 180, 420, NP], ['h4', 240, 420, LN], ['h5', 300, 420, NP], ['k1', 120, 360, NP]],
    runs: [run('r5', 5, ['a5', 'e1', 'e2', 'e3']), run('r6', 6, ['e1', 'h1', 'h2']), run('r7', 7, ['h1', 'h3']), run('r8', 8, ['h2', 'h4', 'h5']), run('r9', 9, ['e1', 'k1'])] };
  const D = H.draw(G, ['sld']), B = D.B, id = (k) => B.naps.find((z) => z.key.startsWith(k + ':')).id; assert.deepEqual(C.problems(D), []); assert.deepEqual(letters(D), []);
  const s = D.sheets.find((q) => H.texts(q).includes(id('e1'))); for (const [a, b] of [['e1', 'h1'], ['h1', 'h3'], ['e1', 'k1']]) assert.ok(joined(s, id(a), id(b)), `${a} to ${b}: its cable from the box it leaves`);
  assert.equal(D.sheets.flatMap(H.texts).filter((w) => /^(BRANCH|SECOND CABLE)$|FROM L9/.test(w)).length, 0, 'no loose start'); B.naps.forEach((z) => assert.equal(D.sheets.flatMap(H.texts).filter((w) => w === z.id).length, 1, z.id));
});
test('Version 1: the same, and a branch of a branch under its own box', () => {
  const D = require('./_odnv1.cjs').draw(BIG1(), ['sld']), B = D.B, id = (k) => B.naps.find((z) => z.key.startsWith(k + ':')).id; assert.deepEqual(C.problems(D), []); assert.deepEqual(letters(D), []);
  const s = D.sheets.find((q) => H.texts(q).includes(id('h1'))); for (const [a, b] of [['h1', 'h2'], ['h2', 'h3']]) assert.ok(joined(s, id(a), id(b)), `${a} to ${b}`);
});
test('a branch that has to go to another sheet: its letter under the box it leaves, the sheets named at both ends', () => {
  /* a leg with a long branch at each of its NAPs: more than one sheet high */
  const pts = [], runs = [], leg = ['a5']; for (let i = 0; i < 6; i++) { pts.push([`m${i}`, 180 + i * 60, 300, i % 3 ? NP : LN]); leg.push(`m${i}`); const p = [`m${i}`]; for (let k = 0; k < 5; k++) { pts.push([`b${i}${k}`, 180 + i * 60, 340 + k * 40, k ? NP : LN]); p.push(`b${i}${k}`); } runs.push(run(`q${i}`, 20 + i, p)); }
  const D = H.draw({ pts, runs: [run('r5', 5, leg)].concat(runs) }, ['sld']); assert.deepEqual(C.problems(D), []); const L = letters(D); assert.ok(L.length, 'more than a sheet: letters'); L.forEach((w) => assert.equal(L.filter((q) => q === w).length, 2, `${w} at both ends`));
  const w = L[0], [a, b] = D.sheets.map((s, i) => [s, i + 1]).filter(([s]) => H.texts(s).includes(w)); assert.ok(b, 'the two ends on two sheets'); assert.ok(H.texts(a[0]).some((t) => t.includes(`SEE SHEET ${b[1]}`)) && H.texts(b[0]).some((t) => t.includes(`SEE SHEET ${a[1]}`)));
  const box = a[0].prims.filter((p) => p.k === 'tx' && /^L\d+_N\d+$/.test(p.s)).sort((p, q) => Math.hypot(p.p[0] - H.near(a[0], w)[0][0], p.p[1] - H.near(a[0], w)[0][1]) - Math.hypot(q.p[0] - H.near(a[0], w)[0][0], q.p[1] - H.near(a[0], w)[0][1]))[0]; assert.ok(H.texts(b[0]).some((t) => t.endsWith(`/ FROM ${box.s}`)), 'and the box it comes from, by name');
});
/** A leg of two networks: LCPs with NAPs, a branch off one, and a branch off that one's second box (Version 1). */
function BIG1() { const N1 = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }, clo = { closure: true, closureId: 'CL-04', boq: { clo: '72C', cloSt: 'New' } };
  return { pts: [['f6', 420, 0, clo], ['h1', 420, 50, N1], ['h2', 470, 50, N1], ['h3', 470, 100, NP], ['h4', 520, 50, NP], ['h5', 420, 100, N1], ['h6', 420, 150, NP]], no: ['r1'], runs: [{ ...run('r1b', 1, ['olt', 'f1', 'f2', 'f3', 'f4', 'f6'], 72) }, run('r7', 7, ['f6', 'h1', 'h5', 'h6'], 6), run('r8', 8, ['h1', 'h2', 'h4'], 6), run('r9', 9, ['h2', 'h3'], 6)] }; }
