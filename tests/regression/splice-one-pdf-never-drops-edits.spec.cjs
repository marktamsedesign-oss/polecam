/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: when the splicing engine (pipe.js) failed or could not be loaded, the One PDF printed the splicing details drawn the old
     way, without any of the edits made on the splicing page, and said nothing (the app log only); pipe.js was not tried again until a restart.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E16).
   Run: node --test tests/regression/splice-one-pdf-never-drops-edits.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const X = require('./_splice-app.cjs');

let env;
before(async () => { env = await X.start(); });
after(async () => { if (env) await env.stop(); });

/* saved work with an edit easy to find: the single line's PINEWOOD EXCHANGE symbol in magenta (1 0 1 in the PDF) */
const work = () => X.kept({ E: { sld: { 'sym:d7site01': X.H.MARK }, det: {} }, set: { ek: 2 } });
const MAGENTA = /\b1 0 1 (RG|rg)\b/;

test('the engine fails as the One PDF is made: the splicing details are not printed without their edits, and the One PDF says so', async () => {
  const { ctx, page, errors } = await X.openApp(env, { splice2: work() });
  const ok = await X.onePdf(page);
  assert.equal(ok.pipe, true); assert.match(ok.bytes, MAGENTA, 'the edit printed');
  await page.evaluate(() => { window.SplicePipe.recompute = () => { throw new Error('a made-up failure'); }; });
  await assert.rejects(page.evaluate(() => window.__polecam.splice.pdf()), /could not be drawn/, 'not drawn without its edits');
  const one = await page.evaluate((b64) => window.__polecam.splice.onePdf([{ label: 'Plan', b64 }]), X.tinyPdf());
  assert.match(one.toast, /the splicing details could not be drawn: not in it/, 'said when the One PDF is offered: ' + one.toast);
  assert.match(one.sum, /not in it: Splicing details/, 'and in what the PDF holds: ' + one.sum);
  assert.deepEqual(errors, []); await ctx.close();
});

test('pipe.js cannot be loaded at first: the One PDF says the splicing details could not be drawn; once it can, the next One PDF draws them with their edits', async () => {
  const fail = ['modules/splice/pipe.js'];
  const { ctx, page, errors } = await X.openApp(env, { splice2: work(), fail });
  await assert.rejects(page.evaluate(() => window.__polecam.splice.pdf()), /could not be drawn/, 'not drawn the old way without its edits');
  fail.length = 0; /* (reachable again) */
  const r = await X.onePdf(page);
  assert.equal(r.pipe, true, 'tried again'); assert.match(r.bytes, MAGENTA, 'the edit printed');
  assert.deepEqual(errors, []); await ctx.close();
});
