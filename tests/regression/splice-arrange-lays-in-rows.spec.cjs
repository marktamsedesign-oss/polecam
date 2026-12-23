/* What the owner saw (23 Dec 2026): the detailed splicing of a 10 km loop on 17 sheets ("is there a way we can compress this detailed splicing details? it
   takes up too many sheet"), and what they chose: "Fold when I press Arrange (Recommended)": nothing already there moves by itself; new projects fold on
   their own; in an old one Arrange is pressed once, and Undo puts it back.
   Found: 2026-12-23. Fixed in: Beta 7.70 / 2.45.71.
   The rule it guards, in the app: a splicing begun now has its detailed drawing in rows on a few sheets, and the label ("PDF: n sheets"), the A3 sheets and the
   One PDF say the same number. One begun before 7.70 opens as it was, says in the label's (i) how it takes fewer, folds at Arrange, comes back with Undo, and
   stays folded when the page is closed and opened again. A box moved by hand in a drawing in rows moves alone: the others, the rows and the sheets stay.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/splice-arrange-lays-in-rows.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs'), L = require('../splice-loop-fixture.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const A0 = { ...N.SAVED.A, start: 'lpsite1', to: ['lpsite2'], count: 4 };
/** The splicing page on the made-up loop: old: work kept by an earlier version, all answered; not: a project with none yet, answered here. */
async function loop(old, poles) {
  const b = L.loop({ poles: poles || 60 }); if (old) b.meta.splice2 = { ...N.clone(N.SAVED), A: N.clone(A0) };
  const o = await N.open(env, { projects: { [b.name]: { recs: b.recs, meta: b.meta } }, dev: N.DESK }); const fr = await page(o.page);
  if (!old) await fr.evaluate(() => { const U = window.UIpanel; U.qAct('start', 'lpsite1'); U.qAct('to', 'lpsite2'); U.qAct('toDone'); U.qAct('count', '4'); });
  await fr.click('[data-view="det"]'); await N.wait(o.page, 500); return { ...o, fr };
}
const page = async (pg) => { await pg.evaluate(() => { window.__polecam.splice.open(); }); const f = await N.splicePage(pg); await N.wait(pg, 500); return f; };
/** The detailed drawing as shown: its setting, its sheets, what the label says, what is kept of its places, where its boxes are (mm, rounded). */
const st = (fr) => fr.evaluate(() => { const C = window.UIcore, S = window.AskPage.state, O = C.out('det'), B = {}; O.boxes.forEach((e, k) => { if (/^sym:/.test(k)) B[k] = e.box.map((v) => Math.round(v * 10) / 10); }); return { rows: S.set.rows || false, n: O.ms.n, all: C.sheetsAll().length, det: C.sheetsAll().filter((x) => x.vw === 'det').length, chip: document.querySelector('#viewChip .shcount').textContent, keys: Object.keys(S.E.det || {}).filter((k) => k[0] === '@').sort(), B, undo: S.undo.length, i: document.querySelector('#viewChip .poptx') ? document.querySelector('#viewChip .poptx').textContent : '' }; });
const chip = (s) => `PDF: ${s.all} sheets`; /* (the single line's and the detailed drawing's) */

test('1. a splicing begun now: in rows, on a few sheets; the label, the A3 sheets and the One PDF the same', async () => {
  const { ctx, page: pg, fr, errors } = await loop(false, 125); const s = await st(fr); assert.equal(s.rows, 2, 'the rows of beta 7.71'); assert.ok(s.n <= 5, `${s.n} sheets`); assert.equal(s.chip, chip(s)); assert.equal(s.det, s.n, 'a sheet a frame'); assert.doesNotMatch(s.i, /Fewer sheets/, 'nothing to say');
  await fr.click('#doneBtn'); await N.wait(pg, 900); const pdf = await pg.evaluate(() => window.__polecam.splice.pdf().then((r) => ({ sheets: r.sheets, labels: r.labels }))); assert.equal(pdf.sheets, s.all, `the One PDF: ${JSON.stringify(pdf)}`); assert.deepEqual(errors, []); await ctx.close();
});

test('2. one begun before 7.70: as it was; Arrange lays it in rows, Undo and Redo, kept when opened again', async () => {
  const { ctx, page: pg, fr, errors } = await loop(true); const a = await st(fr); assert.equal(a.rows, false); assert.ok(a.n >= 8, `one long row: ${a.n} sheets`); assert.equal(a.chip, chip(a)); assert.match(a.i, /^Fewer sheets: Arrange lays this drawing out in rows/); assert.equal(a.undo, 0, 'nothing changed by opening it');
  await fr.click('#arrBtn'); await N.wait(pg, 500); const b = await st(fr); assert.equal(b.rows, 2); assert.ok(b.n * 3 <= a.n, `${a.n} → ${b.n} sheets`); assert.equal(b.chip, chip(b)); assert.doesNotMatch(b.i, /Fewer sheets/); assert.match(await fr.evaluate(() => document.getElementById('toast').textContent), /^Arranged: .*as few sheets as it takes \(Undo puts it back\)$/);
  await fr.click('#undoBtn'); await N.wait(pg, 500); const c = await st(fr); assert.deepEqual([c.rows, c.n, c.keys, c.B], [a.rows, a.n, a.keys, a.B], 'Undo: as it was, to the millimetre'); await fr.click('#redoBtn'); await N.wait(pg, 500); assert.deepEqual((await st(fr)).B, b.B, 'Redo');
  await fr.click('#arrBtn'); await N.wait(pg, 300); assert.match(await fr.evaluate(() => document.getElementById('toast').textContent), /already as the app lays it out/); assert.equal((await st(fr)).undo, b.undo, 'nothing more to do');
  await fr.click('#doneBtn'); await N.wait(pg, 900); assert.equal((await pg.evaluate(() => window.__polecam.splice.of2())).set.rows, 2, 'kept with the project'); const f2 = await page(pg); await f2.click('[data-view="det"]'); await N.wait(pg, 500); const e = await st(f2); assert.deepEqual([e.rows, e.n, e.B], [2, b.n, b.B], 'opened again'); assert.deepEqual(errors, []); await ctx.close();
});

test('3. a box moved by hand in a drawing in rows moves alone, and Undo puts it back', async () => {
  const { ctx, page: pg, fr, errors } = await loop(false); const a = await st(fr), key = 'sym:lpp033~nap'; assert.ok(a.B[key], Object.keys(a.B).join()); await fr.click('[data-mode="edit"]'); await N.wait(pg, 300); await fr.evaluate((k) => { window.UIstage.showPart(k, 120); window.AskPage.state.sel = [k]; window.UI.render(); document.getElementById('toast').hidden = true; }, key); await N.wait(pg, 400);
  const off = await (await fr.frameElement()).boundingBox(), P = await fr.evaluate((b) => { const sv = document.getElementById('sv'), m = sv.getScreenCTM(), p = sv.createSVGPoint(); p.x = b[0] + 2; p.y = 297 - b[3] + 1; const q = p.matrixTransform(m); return { x: q.x, y: q.y, k: m.a }; }, a.B[key]);
  await pg.keyboard.down('Alt'); await pg.mouse.move(off.x + P.x, off.y + P.y); await pg.mouse.down(); for (let i = 1; i <= 8; i++) { await pg.mouse.move(off.x + P.x, off.y + P.y + 2.5 * P.k * i / 8); await N.wait(pg, 20); } await pg.mouse.up(); await pg.keyboard.up('Alt'); await N.wait(pg, 700);
  const b = await st(fr), moved = Object.keys(a.B).filter((k) => !b.B[k] || b.B[k].some((v, i) => Math.abs(v - a.B[k][i]) > 0.3)); assert.deepEqual(moved, [key], `only it: ${JSON.stringify([a.B[key], b.B[key]])}`); assert.equal(b.n, a.n, 'as many sheets'); assert.ok(b.keys.includes('@fold') && b.keys.includes('@pin'), `its rows kept: ${b.keys}`);
  await fr.click('#undoBtn'); await N.wait(pg, 500); assert.deepEqual((await st(fr)).B[key], a.B[key]); assert.deepEqual(errors, []); await ctx.close();
});
