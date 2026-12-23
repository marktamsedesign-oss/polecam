/* REGRESSION TEST. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   What the user saw (the app scan of 2026-12-14, item C5): a custom pole type (Settings › Pole types, e.g. "DPT DEMO PRIVATE") was known on the
   phone that had it only. On a teammate's phone the poles of that type had no prefix, so their marks, owner and plan rows came out differently.
   Fixed in Beta 7.57 / 2.45.58: a pole of a custom type keeps its prefix when it is saved (typeP), and the custom types a project's poles use go
   with the project (pmeta().poleTypes, one of DRW_PRJ); a record's prefix is its own, else the project's list, else the phone's types.
   Run: node --test tests/regression/custom-pole-types-one-phone-only.spec.cjs   (made-up users, names, types and places) */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs');

let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const NAME = 'DEMO SITE CUSTOM TYPES';
const TYPE = { p: 'DPT', n: 'DEMO PRIVATE' };

test('the project’s custom pole types are among its settings that travel', () => {
  assert.ok(R.listOf(R.src('app.js'), 'DRW_PRJ').includes('poleTypes'), 'poleTypes is in DRW_PRJ');
});

test('Juan’s poles of his own type DEMO PRIVATE (DPT): on Maria’s phone, which has no such type, they have the DPT prefix and mark after Replace and Keep both', { timeout: 300000 }, async () => {
  const recs = R.poles(NAME, 4).map((r, i) => (i < 3 ? { ...r, poleType: TYPE.n, status: 'Existing', ...(i === 2 ? { boq: {} } : {}) } : r)); // (1–3: DEMO PRIVATE, kept before beta 7.57: no prefix of their own; 3: no owner)
  const pre = (page, id) => page.evaluate((x) => window.__polecam.shareOpen.pre(x), id);
  const X = await R.shareRound(env, NAME, { recs, settingsA: { myTypes: [TYPE] }, editA: async (page) => {
    assert.equal((await pre(page, recs[0].id)).pre, 'DPT', 'on Juan’s phone, from his types');
    await page.evaluate((id) => window.__polecam.openEditorFor(id), recs[1].id); await page.waitForTimeout(900); // (a pole saved again in the editor keeps its prefix)
    await page.evaluate(() => document.getElementById('edSave').click());
    for (let i = 0; i < 40 && !(await pre(page, recs[1].id)).typeP; i++) { await page.waitForTimeout(150); const a = await R.asked(page, 150); if (a) await R.press(page, a.b.find((b) => /save|ok|yes/i.test(b)) || a.b[a.b.length - 1]); }
    assert.equal((await pre(page, recs[1].id)).typeP, 'DPT', 'saved: the pole keeps its type’s prefix');
  } });
  try {
    assert.deepEqual(X.file.points[0].drawing.stores.poleTypes, [{ n: TYPE.n, p: TYPE.p }], 'the file carries the project’s custom types');
    assert.deepEqual(X.replaced.poleTypes, [{ n: TYPE.n, p: TYPE.p }], 'Replace: Maria’s copy has them');
    const B = X.B.page;
    assert.equal(await B.evaluate(() => window.__polecam.poleTypes().some((t) => t.p === 'DPT')), false, 'Maria’s phone has no such type of its own (none added to her types)');
    for (const r of recs.slice(0, 3)) assert.equal((await pre(B, r.id)).pre, 'DPT', `${r.poleId}: the DPT prefix on Maria’s phone`);
    assert.equal((await pre(B, recs[1].id)).typeP, 'DPT', 'the pole saved again carries its prefix');
    assert.equal((await pre(B, recs[2].id)).mark, 'DPT', 'a DPT pole with no owner: marked DPT (it was “_none” there)');
    assert.equal((await pre(B, recs[3].id)).pre, 'CC', 'a Concrete pole as before');
    const bothIds = (await R.recsOf(B, X.bothName)).filter((r) => r.poleType === TYPE.n).map((r) => r.id);
    assert.equal(bothIds.length, 3); for (const id of bothIds) assert.equal((await pre(B, id)).pre, 'DPT', 'Keep both: the copy’s poles too');
    assert.deepEqual(X.A.errors, []); assert.deepEqual(X.B.errors, []);
  } finally { await X.close(); }
});
