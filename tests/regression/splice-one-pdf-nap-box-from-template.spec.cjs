/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: with the company template, the splicing sheets of a One PDF drew a NAP box as the plan draws it (the template's block)
     only when the splicing page had been opened since the app started; after a restart the One PDF drew the splicing's own box instead.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E8).
   Run: node --test tests/regression/splice-one-pdf-nap-box-from-template.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const X = require('./_splice-app.cjs');

let env;
before(async () => { env = await X.start(); });
after(async () => { if (env) await env.stop(); });

/** A PDF's drawing (its pages' content streams), without its Info (title, creator) */
const streams = (bytes) => (bytes.match(/stream\n[\s\S]*?\nendstream/g) || []).join('\n');
/** The made-up project with a NAP 1x8 on TP-0810's pole (d7tn10): the made-up template has a block for it */
const nap = (b) => { const r = b.recs.find((x) => x.id === 'd7tn10'); Object.assign(r, { nap: true, napId: 'NAP-0010' }); Object.assign(r.boq, { napType: 'NAP 1x8', napSt: 'New' }); };
const work = () => X.kept({ A: { to: ['d7site01', 'd7site02'], count: 3 }, set: { ek: 2 } });

test('a One PDF made after a restart, the splicing page not opened: its NAP box is the template\'s block, as when the page was opened first', async () => {
  /* the app just started (the splicing page never opened): the One PDF's splicing sheets */
  const a = await X.openApp(env, { seed: true, edit: nap, splice2: work() });
  const first = await X.onePdf(a.page);
  assert.equal(first.pipe, true, 'drawn by the splicing pipeline');
  const syms = await a.page.evaluate(async () => Object.keys(await window.__polecam.napSyms()));
  assert.deepEqual(syms, ['NAP 1x8|new'], 'the template has a block for the NAP 1x8');
  /* the splicing page opened, then the One PDF again: the page reads the template's boxes */
  const fr = await X.openSplicing(a.page); assert.ok(fr, 'the splicing page');
  assert.equal(await fr.evaluate(() => !!(window.AskPage.state.ctx.B.ptBy['d7tn10~nap'] || {}).sym), true, 'the page draws the NAP box from the template');
  const opened = await X.onePdf(a.page);
  assert.equal(streams(first.bytes), streams(opened.bytes), 'the One PDF made before the page was opened draws the NAP box as after');
  assert.deepEqual(a.errors, []); await a.ctx.close();
  /* and the template's block is what made the difference: the same work with no template draws the splicing's own box */
  const b = await X.openApp(env, { edit: nap, splice2: work() });
  const plain = await X.onePdf(b.page);
  assert.notEqual(streams(plain.bytes), streams(first.bytes), 'with no template the box is the splicing\'s own');
  assert.deepEqual(b.errors, []); await b.ctx.close();
});
