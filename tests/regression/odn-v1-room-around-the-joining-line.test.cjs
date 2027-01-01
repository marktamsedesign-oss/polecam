/* What the owner asked (24 Dec 2026, photo 8, a Version 1 detailed splicing): "can you make a notice space between this line and the other boxes?" The line that joins a row to the one under it
   ran back 1.2 mm over that row's boxes.
   The rule it guards (modules/odn/spldraw.js, detailed): on Version 1 the joining line has at least 5 mm to the boxes under it, 4 mm to those over it and 2 mm to any words; it takes no sheet more
   where two rows went on one, and nothing runs off a sheet.
   Found: 2026-12-24. Fixed in: Beta 7.75 / 2.45.76.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/odn-v1-room-around-the-joining-line.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), V = require('./_odnv1.cjs'), C = require('./_sheetcheck.cjs');
const LN = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }, NP = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } }, run = (fid, n, size, path) => ({ fid, n, size, ex: false, cid: '', path });
const joins = (s) => s.prims.filter((p) => p.k === 'pl' && !p.close && p.pts.length === 5 && /^SITE_/.test(p.lay)).map((p) => p.pts), box = (P) => { const x = P.map((q) => q[0]), y = P.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
const boxes = (s) => s.prims.filter((p) => p.k === 'pl' && p.close && p.pts.length === 4 && /^SITE_/.test(p.lay)).map((p) => box(p.pts)), words = (s) => s.prims.filter((p) => p.k === 'tx' && p.part !== 'title').map((p) => { const w = p.s.length * p.h * 0.5, x = p.al === 'c' ? p.p[0] - w / 2 : p.al === 'r' ? p.p[0] - w : p.p[0]; return [x, p.p[1] - (p.va === 'm' ? p.h / 2 : 0), x + w, p.p[1] + (p.va === 'm' ? p.h / 2 : p.h)]; });
/** the least room of a sheet's joining lines: { under, over, words } (mm) */
const room = (s) => joins(s).reduce((r, J) => { const y = J[2][1], a = Math.min(J[2][0], J[3][0]), b = Math.max(J[2][0], J[3][0]); boxes(s).filter((q) => q[0] < b && q[2] > a).forEach((q) => { if (q[3] <= y) r.under = Math.min(r.under, y - q[3]); else r.over = Math.min(r.over, q[1] - y); }); words(s).filter((q) => q[0] < b && q[2] > a).forEach((q) => { r.words = Math.min(r.words, q[3] <= y ? y - q[3] : q[1] - y); }); return r; }, { under: 999, over: 999, words: 999 });

for (const size of [12, 6]) test(`a leg of several rows, with branches or without (${size}C): the line that comes back has its room over the boxes, under the row above and beside the words`, () => {
  let n = 0; for (const len of [6, 8, 10]) for (const kids of [[], [3], [2, 6]]) {
    const P = Array.from({ length: len }, (_, i) => [`h${i}`, 60 + i * 60, 300, i % 2 ? NP : LN]), Q = kids.filter((k) => k < len).map((k) => [`k${k}`, 60 + k * 60, 360, NP]), D = V.draw({ no: ['r2', 'r3', 'r4', 'r5'], pts: [...P, ...Q], runs: [run('q1', 10, size, ['f2', ...P.map((p) => p[0])]), ...Q.map((q, i) => run(`b${i}`, 11 + i, size, [q[0].replace('k', 'h'), q[0]]))] }, ['detailed']), what = `${len} boxes, branches at ${kids}`;
    assert.deepEqual(C.problems(D), [], what); D.sheets.forEach((s) => { n += joins(s).length; const r = room(s); assert.ok(r.under >= 5 && r.over >= 4 && r.words >= 2, `${what}: ${JSON.stringify(r)}`); });
  }
  assert.ok(n >= 5, `${n} joining lines looked at`);
});
test('two rows still go on one sheet', () => { const P = Array.from({ length: 6 }, (_, i) => [`h${i}`, 60 + i * 60, 300, i % 2 ? NP : LN]), D = V.draw({ no: ['r2', 'r3', 'r4', 'r5'], pts: P, runs: [run('q1', 10, 12, ['f2', ...P.map((p) => p[0])])] }, ['detailed']); assert.ok(D.sheets.some((s) => joins(s).length === 1)); assert.equal(D.sheets.filter((s) => s.prims.some((p) => /^nap:/.test(p.ref || ''))).length, 1); /* (changed on purpose in Beta 7.76: the ODF with all its ports is a sheet of its own there) */ });
