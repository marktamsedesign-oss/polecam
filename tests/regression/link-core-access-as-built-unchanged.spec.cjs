/* Regression test (guard; data link 20; the owner, 24 Dec 2026: "the regression test it needs to check on every updates"). What it guards: odn-guard-core-access-unchanged locks what an As-Plan
   of a CORE or ACCESS project makes; this one locks what an As-Built started from it makes: its BOQ (the Excel file's planned, built and difference too), KMZ, cable names, plan labels and
   splicing data, as Beta 7.76 made them before the data link fixes (tests/fixtures/link-guard-as-built.json, made once, 24 Dec 2026; dates and record ids left out).
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77 (locked in: it was right before).
   (Changed on purpose in the same beta, the owner's data link prompt, its gap 16: in the BOQ file the planned number of the fiber splices and terminations is the As-Plan's own, 7 and 1, and the
   difference 0; both said planned 0 before. Only those cells of the fixture were changed: link-as-built-boq-planned-numbers.spec.cjs has the rule.)
   The rule: a data link fix for ODN must not change a CORE or ACCESS As-Built. The fixture is never made again to let a change pass.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (tests/odn-guard-fixture.cjs).
   Run: node --test tests/regression/link-core-access-as-built-unchanged.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), A = require('../link-guard-as-built.cjs'), WAS = require('../fixtures/link-guard-as-built.json');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

for (const net of ['access', 'core']) test(`an As-Built started from the guard's As-Plan as ${net.toUpperCase()}: BOQ, KMZ, cable names, plan labels and splicing data as before`, { timeout: 240000 }, async () => {
  const { errors, out } = await A.asBuilt(R, env, net); assert.deepEqual(errors, []); assert.deepEqual(Object.keys(out).sort(), Object.keys(WAS).sort()); for (const k of Object.keys(WAS)) assert.deepEqual(out[k], WAS[k], `${k}, as before`);
});
