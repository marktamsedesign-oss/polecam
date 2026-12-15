/* Regression test (found 2026-12-14 in the Dec 14 app scan, item C3; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a street's name moved (or styled, hidden) on the Drawing jumped to the same street's name on another sheet, or was lost, once
     a sheet before it went or came: its id was the street and its sheet's number (road:MADE-UP ST#1).
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part C, item 3).
   Checked here, in the app on a computer with a made-up project: edits saved by an app before 7.57 under the ids of then (a street's name moved,
   turned and coloured, another one hidden) are renamed once in the project to the ids now (the street and its sheet's place; their dates with
   them), still drawn and exported, and the export sends the ids now.
   Run: node --test tests/regression/street-name-sheet.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_drawing.cjs');

before(H.start); after(H.stop);
const T1 = '2026-11-20T09:00:00.000Z';

test('street names\' edits saved under the ids of before 7.57 (#n) are renamed once, drawn and exported', async () => {
  let roads, sheets; { const { ctx, page } = await H.open('std', null); const e = await H.exportPlan(page); roads = e.movable.filter((m) => m.kind === 'road'); sheets = e.sheets; await ctx.close(); }
  const oldId = (m) => { const k = sheets.findIndex((b) => m.anchor[0] > b[0] && m.anchor[0] < b[2] && m.anchor[1] > b[1] && m.anchor[1] < b[3]); assert.ok(k >= 0, `${m.id}: on a sheet`); return `road:${m.id.slice(5).replace(/@.*$/, '')}#${k + 1}`; };
  const A = roads.find((m) => /^road:MADE-UP ST@/.test(m.id)), B = roads.find((m) => /^road:SAMPLE AVE@/.test(m.id)); assert.ok(A && B, `both streets named: ${roads.map((m) => m.id)}`);
  const oA = oldId(A), oB = oldId(B), pin = { at: [A.box[0] - A.anchor[0] + 6, A.box[1] - A.anchor[1] - 8], rot: 15 };
  const SAVED = { mvPin: { [oA]: pin }, mvStyle: { [oA]: { color: 3 } }, mvHide: { [oB]: true }, drwAt: { mvPin: { [oA]: T1 }, mvStyle: { [oA]: T1 }, mvHide: { [oB]: T1 } } }; // (as an app before 7.57 kept them)
  const { ctx, page, errors } = await H.open('std', SAVED);
  await H.drawing(page); await H.shown(page);
  for (let i = 0; i < 40 && (await H.kept(page)).mvPin[oA]; i++) await page.waitForTimeout(250);
  const K = await H.kept(page);
  assert.deepEqual([K.mvPin, K.mvStyle, K.mvHide], [{ [A.id]: pin }, { [A.id]: { color: 3 } }, { [B.id]: true }], 'renamed to the street and its sheet\'s place');
  assert.deepEqual([K.drwAt.mvPin, K.drwAt.mvStyle, K.drwAt.mvHide], [{ [A.id]: T1 }, { [A.id]: T1 }, { [B.id]: T1 }], 'when each was made: with it');
  assert.ok(!/road:[^"]*#\d/.test(JSON.stringify(K)), 'nothing left under an id of before');
  const a = await H.itemOf(page, A.id); assert.equal(a.how, 'by hand'); assert.ok(Math.hypot(a.box[0] - A.anchor[0] - pin.at[0], a.box[1] - A.anchor[1] - pin.at[1]) < 0.01 && Math.abs(a.box[4] - 15) < 1e-6, 'drawn where it was put, turned');
  assert.ok((await H.itemOf(page, B.id)).hidden, 'the other one hidden');
  const e = await H.exportPlan(page);
  assert.deepEqual(Object.keys(e.job.pins).filter((k) => k.startsWith('road:')), [A.id], 'the export sends the id now'); assert.equal(e.idsMoved, null, 'nothing left to rename');
  const x = e.movable.find((m) => m.id === A.id); assert.equal(x.how, 'by hand'); assert.ok(Math.hypot(x.box[0] - a.box[0], x.box[1] - a.box[1]) < 0.01, 'the export: where it was put');
  assert.ok(e.movable.find((m) => m.id === B.id).hidden, 'the export: hidden'); assert.equal(e.job.style[A.id].color, 3);
  assert.deepEqual(errors, []); await ctx.close();
});
