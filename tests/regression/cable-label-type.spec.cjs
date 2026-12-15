/* Regression test (found 2026-12-14 in the Dec 14 app scan, item C9; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a cable label moved (or styled, turned, hidden) on the Drawing went back to where the plan puts it, as it was, once its
     span's cable was given another type: the label's id was its words with its span (cab:PROPOSED 12C FIG-8 AE|s6|s7), so new words made it
     another item and its edits were left behind.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part C, item 9).
   Checked here, in the app on a computer with a made-up project (spans on no cable, so their labels have no RUN): a label moved and coloured on
   the Drawing keeps both when its span's cable type changes (same id, placed by hand, the same place, its colour), in the export too; and edits
   saved by an app before 7.57 under the old ids (a label moved and coloured, another one hidden) are renamed once in the project (their dates
   with them), still printed, and a later edit of them (Back to automatic) is not undone by the old id.
   Run: node --test tests/regression/cable-label-type.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_drawing.cjs');

before(H.start); after(H.stop);
const K2 = (a, b) => (String(a) < String(b) ? `${a}|${b}` : `${b}|${a}`);
const near = (a, b, tol, say) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol, `${say}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
const T1 = '2026-11-20T09:00:00.000Z';

/** The first cable label the plan writes by itself, on the Drawing of a fresh copy of the made-up project. */
async function firstCable(labels) {
  const { ctx, page } = await H.open(labels, null); await H.drawing(page); await H.shown(page);
  const c = (await H.items(page)).find((x) => x.kind === 'cable'); assert.ok(c, 'a cable label on the plan'); const m = await H.itemOf(page, c.id); await ctx.close(); return m;
}

test('a cable label moved and coloured keeps both when its cable type changes (Drawing and export)', async () => {
  const { ctx, page, errors } = await H.open('std', null);
  await H.drawing(page); const s0 = await H.shown(page);
  const c = (await H.items(page)).find((x) => x.kind === 'cable'); assert.ok(c, 'a cable label on the plan');
  const m0 = await H.itemOf(page, c.id); assert.match(m0.id, /^cab:LINE 1\|s\d+\|s\d+$/, 'keyed by its span, not its words');
  await page.evaluate((id) => window.__polecam.drwTest.move([id], [5, 8]), m0.id); await page.waitForTimeout(300);
  await page.evaluate((id) => { window.__polecam.drwTest.sel([id]); window.__polecam.drwTest.act('pal', '3'); }, m0.id); await page.waitForTimeout(300);
  const K = await H.kept(page), pin = K.cabPin && K.cabPin[m0.key]; assert.ok(pin && Array.isArray(pin.at), `moved: kept ${JSON.stringify(K.cabPin)}`);
  assert.equal(((K.mvStyle || {})[m0.id] || {}).color, 3, `coloured: kept ${JSON.stringify(K.mvStyle)}`);
  const s1 = await H.shown(page, (x) => x.n > s0.n), m1 = await H.itemOf(page, m0.id); assert.equal(m1.how, 'by hand'); const at1 = [m1.box[0], m1.box[1]];
  // its span's cable given another type (12 cores → 24 cores): other words on its label
  await page.evaluate(([n, span]) => { const S = window.__polecam.S, m = S.meta[n], k = (a, b) => (String(a) < String(b) ? `${a}|${b}` : `${b}|${a}`);
    S.meta[n] = { ...m, links: m.links.map((l) => (k(l[0], l[1]) === k(span[0], span[1]) ? [l[0], l[1], 'F24'] : l)) }; window.__polecam.persist(); }, [H.NAME, m0.span]);
  await H.drawing(page); await H.shown(page, (x) => x.n > s1.n);
  const m2 = await H.itemOf(page, m0.id); assert.ok(m2, `the same item after the type change (${m0.id})`);
  assert.notEqual(m2.name, m0.name, `its words changed with the type (${m0.name} → ${m2.name})`);
  assert.equal(m2.how, 'by hand', 'still placed by hand'); near([m2.box[0], m2.box[1]], at1, 0.01, 'where it was put');
  const e = await H.exportPlan(page), x = e.movable.find((q) => q.id === m0.id);
  assert.ok(x && x.how === 'by hand', `the export: placed by hand (${JSON.stringify(x)})`); near([x.box[0], x.box[1]], at1, 0.01, 'the export: where it was put');
  assert.equal(((e.job.style || {})[m0.id] || {}).color, 3, 'the export: its colour'); assert.equal(e.idsMoved, null, 'nothing kept under an old id');
  assert.deepEqual(errors, []); await ctx.close();
});

test('edits saved under the ids of before 7.57 are renamed once, still printed, and a later edit is not undone by the old id', async () => {
  const c = await firstCable('std'), words = c.name, [a, b] = c.span, oldA = `${words}|${K2(a, b)}`, oldB = `${words}|${K2('s2', 's3')}`, newA = c.key, newB = `LINE 1|${K2('s2', 's3')}`;
  assert.notEqual(K2(a, b), K2('s2', 's3'), 'two spans');
  const pinA = { at: [c.box[0] - c.anchor[0] + 5, c.box[1] - c.anchor[1] + 8], rot: c.box[4] }, pinB = { at: [0, 6], rot: 0 };
  const SAVED = { cabPin: { [oldA]: pinA, [oldB]: pinB }, mvStyle: { [`cab:${oldA}`]: { color: 3 } }, mvHide: { [`cab:${oldB}`]: true },
    drwAt: { cabPin: { [oldA]: T1, [oldB]: T1 }, mvStyle: { [`cab:${oldA}`]: T1 }, mvHide: { [`cab:${oldB}`]: T1 } } }; // (as an app before 7.57 kept them)
  const { ctx, page, errors } = await H.open('std', SAVED);
  await H.drawing(page); await H.shown(page);
  for (let i = 0; i < 40 && (await H.kept(page)).cabPin[oldA]; i++) await page.waitForTimeout(250);
  const K = await H.kept(page);
  assert.deepEqual(K.cabPin, { [newA]: pinA, [newB]: pinB }, 'its places, renamed');
  assert.deepEqual(K.mvStyle, { [`cab:${newA}`]: { color: 3 } }, 'its colour, renamed'); assert.deepEqual(K.mvHide, { [`cab:${newB}`]: true }, 'hidden, renamed');
  assert.deepEqual([K.drwAt.cabPin, K.drwAt.mvStyle, K.drwAt.mvHide], [{ [newA]: T1, [newB]: T1 }, { [`cab:${newA}`]: T1 }, { [`cab:${newB}`]: T1 }], 'when each was made: with it (renaming is no edit)');
  assert.ok(!JSON.stringify(K).includes(`${words}|`), 'nothing left under an old id');
  const A = await H.itemOf(page, `cab:${newA}`); assert.equal(A.how, 'by hand'); near([A.box[0], A.box[1]], [c.anchor[0] + pinA.at[0], c.anchor[1] + pinA.at[1]], 0.01, 'drawn where it was put');
  const B = await H.itemOf(page, `cab:${newB}`); assert.ok(B && B.hidden, 'the other one hidden');
  let e = await H.exportPlan(page);
  assert.deepEqual(Object.keys(e.job.cabPin).sort(), [newA, newB].sort(), 'the export sends the ids now'); assert.equal(e.idsMoved, null, 'nothing left to rename');
  const xA = e.movable.find((q) => q.id === `cab:${newA}`), xB = e.movable.find((q) => q.id === `cab:${newB}`);
  assert.equal(xA.how, 'by hand'); near([xA.box[0], xA.box[1]], [A.box[0], A.box[1]], 0.01, 'the export: where it was put'); assert.equal(e.job.style[`cab:${newA}`].color, 3); assert.ok(xB.hidden, 'the export: hidden');
  // Back to automatic: the old id does not keep it placed by hand
  await H.drawing(page); const s1 = await H.shown(page);
  await page.evaluate((id) => { window.__polecam.drwTest.sel([id]); window.__polecam.drwTest.act('auto'); }, `cab:${newA}`); await page.waitForTimeout(400);
  assert.ok(!((await H.kept(page)).cabPin || {})[newA], 'its place let go');
  await H.shown(page, (x) => x.n > s1.n);
  e = await H.exportPlan(page); const xA2 = e.movable.find((q) => q.id === `cab:${newA}`); assert.ok(!xA2 || xA2.how === 'auto', `the export: placed by the plan again, or left to the others on its sheet (${JSON.stringify(xA2)})`);
  assert.ok(!(e.job.cabPin || {})[newA] && !(e.job.cabPin || {})[oldA], 'no place of its own sent');
  assert.deepEqual(errors, []); await ctx.close();
});
