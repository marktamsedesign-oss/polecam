/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: the splicing page's "Fiber order: by number" changed the detailed drawing on the screen only: it was not saved with
     the work, so the One PDF (and the page opened again) drew the fibers in the other order ("fewer crossings").
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E7).
   Run: node --test tests/regression/splice-fiber-order-by-number-prints.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_splice.cjs');
const { PIPE, SP } = H;

const det = (m) => JSON.stringify(SP.build(m, ['detailed']).sheets).replace(/"g":"g\d+"/g, '"g"');
const MORE = { to: ['d7site01', 'd7site02'], count: 3 }; // (two homings: fibers that go both ways at CL-0720)

test('saved "by number" (set.lanesOff): the One PDF\'s recompute draws by number, as the page draws it; saved again as it was', () => {
  const sv = H.saved({ A: MORE, set: { ek: 2, lanesOff: true } }), r = H.open(sv);
  assert.equal(r.set.lanesOff, true, 'read from the saved work'); assert.equal(r.model.noLanes, true, 'the engine told');
  const st = PIPE.open(H.proj(), sv, { stage: 'plan' }), page = PIPE.compute(st.P, st.A, st.D, st.set, { E: st.E, title: st.title });
  assert.equal(det(r.model), det(page.model), 'the page and the One PDF: the same detailed drawing');
  assert.notEqual(det(r.model), det(H.open(H.saved({ A: MORE, set: { ek: 2 } })).model), 'and not the "fewer crossings" drawing');
  assert.equal(H.again(sv, r).set.lanesOff, true, 'kept when the work is saved again');
  const b = H.open(H.saved({ A: MORE, set: { ek: 2 } }), { stage: 'built' }), bo = H.open(H.saved({ A: MORE, set: { ek: 2, lanesOff: true } }), { stage: 'built' });
  assert.notEqual(det(bo.model), det(b.model), 'As-Built too');
});

test('work saved without it (before 7.57, or "fewer crossings"): as before', () => {
  const r = H.open(H.saved({ A: MORE }));
  assert.equal(r.set.lanesOff, undefined); assert.ok(!r.model.noLanes);
});
