/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: once a label's words were edited on the splicing page, later changes to its data (a closure's ID, an FDU's size, its
     ports, a cable's ID) never showed in it, and nothing said so: the label kept the old value as typed.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E22).
   Run: node --test tests/regression/splice-label-says-data-changed.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const X = require('./_splice-app.cjs');

let env;
before(async () => { env = await X.start(); });
after(async () => { if (env) await env.stop(); });

const K = 'lbl:d7tp20:n'; /* CL-0720's name on the single line: PROPOSED CLOSURE / CL-0720 (its closure ID from its record) */
const drawn = (fr) => fr.evaluate((k) => window.UIcore.out('sld').prims.filter((p) => p.k === 'tx' && p.part === k).map((p) => p.s), K);
const ed = (fr) => fr.evaluate((k) => JSON.parse(JSON.stringify(window.AskPage.state.E.sld[k] || null)), K);
const open = async (page, fr) => { await fr.evaluate((k) => window.UIedit.inText(k), K); await page.waitForTimeout(600); };
const mark = (fr) => fr.evaluate(() => { const m = document.getElementById('gtMark'); return m ? m.textContent : null; });

test('a label\'s words typed, then its closure\'s ID changed: Edit text says the data changed (the words typed not overwritten); "Use the new value" takes it, the other words typed stay; Save keeps the words typed', async () => {
  const { ctx, page, errors } = await X.openApp(env, { splice2: X.kept() });
  const fr = await X.openSplicing(page); assert.ok(fr, 'the splicing page');
  await fr.evaluate(() => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UI.render(); }); await page.waitForTimeout(300);
  assert.deepEqual(await drawn(fr), ['PROPOSED CLOSURE', 'CL-0720']);
  /* its words typed: a line added */
  await open(page, fr); assert.equal(await mark(fr), null, 'nothing changed yet: no mark');
  await fr.fill('#geTxt textarea', 'PROPOSED CLOSURE\nCL-0720\nDEMO SPLICE NOTE'); await fr.click('#gtYes'); await page.waitForTimeout(600);
  assert.deepEqual(await ed(fr), { text: ['PROPOSED CLOSURE', 'CL-0720', 'DEMO SPLICE NOTE'], was: ['PROPOSED CLOSURE', 'CL-0720'] }, 'the plan\'s lines kept with the words typed');
  /* its data changed: the closure's ID (Edit all details, to its record) */
  await fr.evaluate(() => window.UIedit.detForm('d7tp20')); await page.waitForTimeout(300);
  await fr.fill('#dfId', 'cl-0799'); await fr.click('[data-df="save"]'); await page.waitForTimeout(900);
  assert.equal(await page.evaluate(() => window.__polecam.points.find((p) => p.id === 'd7tp20').closureId), 'CL-0799', 'its record');
  assert.deepEqual(await drawn(fr), ['PROPOSED CLOSURE', 'CL-0720', 'DEMO SPLICE NOTE'], 'the words typed are not overwritten');
  /* Edit text says so */
  await open(page, fr);
  assert.match(String(await mark(fr)), /The data changed since you edited this label: line 2 "CL-0720" → "CL-0799"\. Save keeps your words\.\s*Use the new value/);
  assert.equal(await fr.evaluate(() => document.querySelector('#geTxt textarea').value), 'PROPOSED CLOSURE\nCL-0720\nDEMO SPLICE NOTE', 'the words typed, as they are');
  const n0 = await fr.evaluate(() => window.AskPage.state.undo.length);
  await fr.click('#gtUse'); await page.waitForTimeout(600);
  assert.equal(await fr.evaluate(() => !!(window.GeTxt.now && window.GeTxt.now(document))), false, 'one tap: saved and closed');
  assert.deepEqual(await drawn(fr), ['PROPOSED CLOSURE', 'CL-0799', 'DEMO SPLICE NOTE'], 'the new ID, the line typed kept');
  assert.deepEqual(await ed(fr), { text: ['PROPOSED CLOSURE', 'CL-0799', 'DEMO SPLICE NOTE'], was: ['PROPOSED CLOSURE', 'CL-0799'] });
  assert.equal(await fr.evaluate(() => window.AskPage.state.undo.length), n0 + 1, 'one Undo step');
  await open(page, fr); assert.equal(await mark(fr), null, 'no mark now'); await fr.press('#geTxt textarea', 'Escape'); await page.waitForTimeout(250);
  /* Undo: the words typed back, the mark again; Save as they are: kept, the mark gone until the data changes again */
  await fr.evaluate(() => window.UIcore.undo()); await page.waitForTimeout(700);
  assert.deepEqual(await drawn(fr), ['PROPOSED CLOSURE', 'CL-0720', 'DEMO SPLICE NOTE'], 'Undo');
  await open(page, fr); assert.match(String(await mark(fr)), /line 2 "CL-0720" → "CL-0799"/);
  await fr.click('#gtYes'); await page.waitForTimeout(600);
  assert.deepEqual(await ed(fr), { text: ['PROPOSED CLOSURE', 'CL-0720', 'DEMO SPLICE NOTE'], was: ['PROPOSED CLOSURE', 'CL-0799'] }, 'Save: the words typed kept');
  assert.deepEqual(await drawn(fr), ['PROPOSED CLOSURE', 'CL-0720', 'DEMO SPLICE NOTE']);
  await open(page, fr); assert.equal(await mark(fr), null, 'not said again'); await fr.press('#geTxt textarea', 'Escape'); await page.waitForTimeout(250);
  assert.deepEqual(errors, []); await ctx.close();
});

test('an older project\'s words typed (saved before 7.57, no plan\'s lines with them): drawn as typed, no mark, nothing changed by opening it', async () => {
  const { ctx, page, errors } = await X.openApp(env, { splice2: X.kept({ E: { sld: { [K]: { text: ['PROPOSED CLOSURE', 'CL-0700'] } }, det: {} } }) });
  const fr = await X.openSplicing(page); assert.ok(fr, 'the splicing page');
  await fr.evaluate(() => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UI.render(); }); await page.waitForTimeout(300);
  assert.deepEqual(await drawn(fr), ['PROPOSED CLOSURE', 'CL-0700']);
  await open(page, fr); assert.equal(await mark(fr), null); await fr.press('#geTxt textarea', 'Escape'); await page.waitForTimeout(250);
  assert.deepEqual(await ed(fr), { text: ['PROPOSED CLOSURE', 'CL-0700'] });
  assert.deepEqual(errors, []); await ctx.close();
});
