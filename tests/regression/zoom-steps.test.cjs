/* Regression test (the owner, 26 Dec 2026: the zoom "is not smooth"). Found: 2026-12-26. Fixed in: Beta 7.80 / 2.45.82.
   The rule (modules/cmd/smoothzoom.js): a wheel's notch glides in over some frames, its steps adding up to the notch; the other way at once when turned; a trackpad's pinch counts by how far the fingers moved, not by how
   many events it sends; whatever comes within one frame is one step; at rest o.end() is called once.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Run: node --test tests/regression/zoom-steps.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), Z = require('../../app/modules/cmd/smoothzoom.js'), wait = (ms) => new Promise((r) => setTimeout(r, ms)), near = (a, b) => Math.abs(a - b) < 1e-6;
test('what an event asks for', () => {
  assert.ok(near(Z.stepOf({ deltaY: -100 }, 0.22), 0.22)); assert.ok(near(Z.stepOf({ deltaY: 100 }, 0.22), -0.22)); assert.ok(near(Z.stepOf({ deltaY: -3, deltaMode: 1 }, 0.22), 0.2178), 'lines, as some browsers say it'); assert.equal(Z.stepOf({ deltaY: 0 }, 1), 0); assert.ok(Z.stepOf({ deltaY: -5000 }, 0.22) <= 0.53, 'a thrown wheel is held in');
  let s = 0; for (let i = 0; i < 40; i++) s += Z.stepOf({ deltaY: -3, ctrlKey: true }, 0.22); let t = 0; for (let i = 0; i < 10; i++) t += Z.stepOf({ deltaY: -12, ctrlKey: true }, 0.22); assert.ok(near(s, t) && s > 1.5 && s < 2, 'a trackpad: as far as the fingers moved, in many events or few');
});
test('a notch glides in, about the pointer; a trackpad at once; one end', async () => {
  const S = []; let end = 0; const g = Z.glide({ step: (d, x, y) => S.push([d, x, y]), end: () => { end++; } }); g.by(0.22, 5, 7); await wait(450); assert.ok(S.length > 3, `${S.length} steps`); assert.ok(near(S.reduce((n, q) => n + q[0], 0), 0.22)); assert.ok(S.every((q) => q[0] > 0 && q[1] === 5 && q[2] === 7)); assert.equal(end, 1);
  S.length = 0; g.by(0.1, 1, 1, true); g.by(0.1, 1, 1, true); g.by(0.1, 2, 2, true); await wait(300); assert.equal(S.length, 1, 'all of one frame together'); assert.ok(near(S[0][0], 0.3)); assert.deepEqual(S[0].slice(1), [2, 2]); assert.equal(end, 2); S.length = 0; g.by(0.5, 1, 1); await wait(20); g.by(-0.1, 1, 1); await wait(450); assert.ok(S.reduce((n, q) => n + q[0], 0) < 0.5, 'turned the other way: the rest of the first is let go');
});
