/* Regression test (guard). What it guards: ODN (FTTH) work must not change what a CORE or ACCESS project makes. What the app hands the plan
   builder and the splicing pipeline for one made-up As-Plan project (tests/odn-guard-fixture.cjs; tests/fixtures/odn-guard-inputs.json, as Beta
   7.71 made them) gives the same plan (its DXF's items per layer), the same splicing (points, cables, links, fibers, BOQ, FTP rows and the two
   drawings, nothing answered and answered) and the same cable names as Beta 7.71 (tests/fixtures/odn-guard-engines.json).
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73 (locked before the ODN work of that version).
   The rule: ODN work must not change a CORE or ACCESS project's outputs. The fixtures are never made again to let a change pass.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up.
   Run: node --test tests/regression/odn-guard-core-access-unchanged.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const G = require('../odn-guard-fixture.cjs');
const WAS = require('../fixtures/odn-guard-engines.json');

for (const net of ['', 'access', 'core']) {
  const now = JSON.parse(JSON.stringify(G.fromEngines(net || null))), of = net ? ` (${net.toUpperCase()})` : '';
  test(`the plan's DXF: the same items on the same layers${of}`, () => { assert.ok(Object.values(now.dxf).reduce((a, b) => a + b, 0) > 250); assert.deepEqual(now.dxf, WAS.dxf); });
  test(`the splicing with nothing answered: the same points, cables, links, questions and drawings${of}`, () => assert.deepEqual(now.fresh, WAS.fresh));
  test(`the splicing answered: the same fibers, BOQ, FTP rows and drawings${of}`, () => { assert.ok(now.answered.links > 0 && now.answered.ftp.length > 0); assert.deepEqual(now.answered, WAS.answered); });
  test(`the cable names${of}`, () => { assert.deepEqual(now.names, WAS.names); assert.ok(Object.values(now.names).some((n) => /-L1$/.test(n)), 'a leg number at the end, as CORE and ACCESS have'); });
}
