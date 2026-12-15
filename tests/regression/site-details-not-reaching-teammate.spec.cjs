/* REGRESSION TEST. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   What the user saw (the app scan of 2026-12-14, item C1): the site details changed in Project details (the site name, the PLA ID, the territory…)
   did not reach a teammate who already had the project. The plan's title blocks, the dummy NAP id and the CEF plan read them first (siteFields),
   so the two phones printed different plans of one project.
   Fixed in Beta 7.57 / 2.45.58: siteFields is one of the project's own settings that travel (DRW_PRJ), and a file opened with Replace or
   Keep both carries it whole.
   Run: node --test tests/regression/site-details-not-reaching-teammate.spec.cjs   (made-up users, names and places) */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs');

let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const NAME = 'DEMO SITE DETAILS';
const OLD = [['Site name', 'DEMO SITE OLD'], ['PLA ID', 'PLA-DEMO-1'], ['Territory', 'DEMO NORTH']];
const NEW = [['Site name', 'DEMO SITE NEW'], ['PLA ID', 'PLA-DEMO-2'], ['Territory', 'DEMO SOUTH'], ['Serial number', 'SN-DEMO-77']];

test('the site details are among the project’s settings that travel', () => {
  const app = R.src('app.js'), DRW_MAP = R.listOf(app, 'DRW_MAP'), DRW_ONE = R.listOf(app, 'DRW_ONE'), DRW_PRJ = R.listOf(app, 'DRW_PRJ');
  assert.ok(DRW_PRJ.includes('siteFields'), 'siteFields is in DRW_PRJ'); assert.ok(DRW_MAP.length && DRW_ONE.length);
});

test('Juan changes the site details; Maria, who had the project, has them after Replace, and in the copy after Keep both', { timeout: 300000 }, async () => {
  const X = await R.shareRound(env, NAME, { metaA: { mode: 'survey', purpose: 'As-plan', siteFields: OLD, siteName: 'DEMO SITE OLD', plaId: 'PLA-DEMO-1' }, metaB: { mode: 'survey', purpose: 'As-plan', siteFields: OLD, siteName: 'DEMO SITE OLD', plaId: 'PLA-DEMO-1' },
    editA: (page) => R.metaEdit(page, NAME, { siteFields: NEW, siteName: 'DEMO SITE NEW', plaId: 'PLA-DEMO-2' }) });
  try {
    assert.deepEqual(X.mine.siteFields, OLD, 'Maria’s copy before: the older details');
    assert.deepEqual(X.file.points[0].meta.siteFields, NEW, 'the file carries them');
    assert.deepEqual(X.file.points[0].drawing.stores.siteFields, NEW, 'and its Drawing pack too, as one item');
    assert.deepEqual(X.replaced.siteFields, NEW, 'Replace: Maria’s copy has Juan’s site details'); assert.equal(X.replaced.siteName, 'DEMO SITE NEW'); assert.equal(X.replaced.plaId, 'PLA-DEMO-2');
    assert.equal(X.bothName, `${NAME} (from Juan)`); assert.deepEqual(X.both.siteFields, NEW, 'Keep both: the copy has them too');
    assert.deepEqual((await R.metaOf(X.B.page, NAME)).siteFields, NEW, 'and the one replaced before stays as it was');
    assert.deepEqual(X.A.errors, []); assert.deepEqual(X.B.errors, []);
  } finally { await X.close(); }
});
