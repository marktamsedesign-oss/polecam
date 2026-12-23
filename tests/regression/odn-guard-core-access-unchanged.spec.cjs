/* Regression test (guard). What it guards: ODN (FTTH) work must not change what a CORE or ACCESS project makes. One made-up As-Plan project that uses
   today's features (tests/odn-guard-fixture.cjs) is opened in the app and its Drawing, plan (DXF), KMZ, BOQ, cable names and splicing data are
   compared with those of Beta 7.71 (tests/fixtures/odn-guard-app.json), three times: as a project made before network types, as ACCESS and as CORE.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73 (locked before the ODN work of that version).
   The rule: ODN work must not change a CORE or ACCESS project's outputs. The fixture is never made again to let a change pass.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up.
   Run: node --test tests/regression/odn-guard-core-access-unchanged.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs');
const G = require('../odn-guard-fixture.cjs');
const WAS = require('../fixtures/odn-guard-app.json');

let env; before(async () => { env = await R.start(); }); after(async () => { await env.stop(); });

for (const net of ['', 'access', 'core']) {
  test(`${net ? `a project of type ${net.toUpperCase()}` : 'a project made before network types'}: BOQ, plan, KMZ, cable names and splicing data as in Beta 7.71`, { timeout: 240000 }, async () => {
    const got = JSON.parse(JSON.stringify(await G.fromApp(R, env, net || null)));
    assert.deepEqual(got.errors, [], 'no error on the page');
    for (const k of ['boqRows', 'boqTable', 'qty', 'cabNames', 'kmz', 'planLabels', 'dxf', 'splice']) assert.deepEqual(got.out[k], WAS[k], `${k}, as before`);
    assert.ok(got.drawing > 60, `its Drawing shows the plan (${got.drawing} things on it)`);
  });
}
