/* Regression test (found 2026-12-14 in the 7.57 prompt, part 6, the template's fonts; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a template whose text styles use a font the app does not carry (a company's own TrueType font, Arial Narrow, an SHX big font) was
     printed and drawn in the nearest font without a word: the plan looked different from the template and nothing said why. The owner: "When a template
     uses a font that isn't bundled, fall back to the closest family as today, and say so once per template: in the template check in Administration
     ("Fonts not bundled: XYZ.ttf, printed as Liberation Sans") and as a small note on the Drawing. Never fail the export because of a font."
   Now: the Drawing shows a small note naming the fonts its plan's texts are in that the app does not carry and what prints them, once for each
     template (not again as the Drawing opens or the app starts again); Administration's template check (Load a testing template) says the same line;
     the export goes on with the stand-ins.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part 6, the template's text styles: the notices).
   Run: node --test tests/regression/fonts-not-bundled-said.spec.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const FX = require('../plan-fonts-fixture.cjs');
const H = require('../tpl-admin.cjs');
const A = require('./_fonts-drawing.cjs'); // (the app, the made-up project on the made-up template with a text style of every kind of font)
const { open, reopen, drawing, shown, fontNote, fontNoteShown, noteParts, exportDxf } = A;

A.useApp();
const WANT = ['ARIALN.TTF, printed as Liberation Sans narrowed', 'DemoGrotesk.ttf, printed as Liberation Sans', 'demobig.shx, printed as Hershey simplex'];

test('the fonts not bundled: named once for the template on the Drawing, and in Administration\'s template check; the export goes on', async () => {
  const { ctx, page, errors } = await open();
  await fontNote(page, true); await drawing(page); await shown(page);
  let N = await fontNoteShown(page);
  assert.ok(N.shown, 'the Drawing says so'); assert.match(N.text, /^Fonts not bundled: /); assert.deepEqual(noteParts(N.text), WANT, 'each font the plan\'s texts are in that is not bundled, and what prints it');
  await page.click('#drawFontNoteOk');
  await reopen(page); await fontNote(page, true); await drawing(page); await shown(page); await page.waitForTimeout(1000);
  N = await fontNote(page); assert.equal(N.shown, false, 'once for the template: not again after the app starts again'); assert.equal(N.said, 1);
  const ex = await exportDxf(page); assert.ok(ex.text.length > 1000, 'the export is not stopped by a font');
  assert.deepEqual(errors, []);
  await ctx.close();
  // Administration › Plan templates › Load (testing): the check's words
  const SH = H.sheet(path.join(__dirname, 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.7.gs')), { browser, base } = A.app(), ADMIN = await H.makeAdmin(browser, base, SH);
  const B = await H.open(browser, base, { desk: true, state: ADMIN, sheet: SH });
  await H.admin(B.page);
  await B.page.setInputFiles('#admTplGeoLoadFile', { name: 'demo-fonts-template.dxf', mimeType: 'application/dxf', buffer: Buffer.from(FX.withTexts(A.SEED, FX.demoTexts([787270, 786290]))) });
  await H.until(B.page, () => !document.getElementById('askBox').hidden && document.getElementById('askTitle').textContent === 'Testing template ready', null, 30);
  const q = await H.answer(B.page, 'OK'), L = q.split('\n').filter((l) => /^Fonts not bundled: /.test(l));
  assert.equal(L.length, 1, `the check says it in one line: ${q}`); assert.deepEqual(noteParts(L[0]), WANT);
  assert.deepEqual(B.errors, []);
  await B.ctx.close();
});
