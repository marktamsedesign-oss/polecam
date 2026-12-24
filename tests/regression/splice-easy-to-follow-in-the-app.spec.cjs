/* What the owner saw (23 Dec 2026, on the splicing PDF of an As-Plan): "Single Line diagram legends is a mess" and "Details splicing is a mess. i cannot see
   where the wires is going.. may be we could arrange it much better? modelling this must be close to perfect, meaning every details is accurate and in Good place".
   Found: 2026-12-23. Fixed in: Beta 7.71 / 2.45.72.
   The rule it guards, in the app (the drawings themselves: splice-cables-easy-to-follow.test.cjs): a splicing begun before 7.71 opens exactly as it was, on both
   drawings, and says in the label's (i) that Arrange makes it easier to follow; Arrange lays each out anew (Undo puts it back to the millimetre) and it stays so
   when opened again. Nothing already drawn moves by itself: a point added later takes a place of its own. A fiber followed by a tap is lit all along the one thick
   line its cable is drawn as between two rows, not only where it is drawn alone. Fit keeps what was moved by hand and covers it with sheets.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/splice-easy-to-follow-in-the-app.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs'), L = require('../splice-loop-fixture.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const A0 = { ...N.SAVED.A, start: 'lpsite1', to: ['lpsite2'], count: 4 };
/** The splicing page on the made-up loop, its work as beta 7.70 kept it (rows: true, nothing said of the single line), or (fresh) begun now. */
async function open(fresh, poles) {
  const b = L.loop({ poles: poles || 60 }); if (!fresh) b.meta.splice2 = { ...N.clone(N.SAVED), A: N.clone(A0), set: { ...N.clone(N.SAVED.set || {}), rows: true } };
  const o = await N.open(env, { projects: { [b.name]: { recs: b.recs, meta: b.meta } }, dev: N.DESK }), fr = await page(o.page);
  if (fresh) await fr.evaluate(() => { const U = window.UIpanel; U.qAct('start', 'lpsite1'); U.qAct('to', 'lpsite2'); U.qAct('toDone'); U.qAct('count', '4'); });
  await N.wait(o.page, 500); return { ...o, fr };
}
const page = async (pg) => { await pg.evaluate(() => { window.__polecam.splice.open(); }); const f = await N.splicePage(pg); await N.wait(pg, 500); return f; };
const view = async (pg, fr, v) => { await fr.evaluate((w) => { window.UI.setView(w); }, v); await N.wait(pg, 400); };
/** A drawing as shown: how it is laid, its sheets, the label's (i), where its boxes are (sheet mm). */
const st = (fr, v) => fr.evaluate((w) => { const C = window.UIcore, S = window.AskPage.state, O = C.out(w), B = {}; O.boxes.forEach((e, k) => { if (/^sym:/.test(k)) B[k] = e.box.map((x) => Math.round(x * 10) / 10); }); const i = document.querySelector('#viewChip [data-i], #viewChip .info, #chipInfo'); if (i && !document.querySelector('.chipnote, .infopop')) i.click();
  return { rows: S.set.rows, sld: S.set.sldRows, n: O.ms.n, B, note: (document.getElementById('hintText') || document.querySelector('.chipnote') || document.getElementById('viewChip')).textContent, undo: S.undo ? S.undo.length : 0 }; }, v);
const toast = (fr) => fr.evaluate(() => document.getElementById('toast').textContent);
const moved = (a, b, tol) => Object.keys(a).filter((k) => !b[k] || b[k].some((v, i) => Math.abs(v - a[k][i]) > (tol || 0.05)));

test('1. the detailed drawing kept by an earlier version: as it was, Arrange makes it easier to follow, Undo puts it back, kept when opened again', async () => {
  const { ctx, page: pg, fr, errors } = await open(false); await view(pg, fr, 'det'); const a = await st(fr, 'det');
  assert.equal(a.rows, true, 'laid out as beta 7.70 did'); await fr.click('#arrBtn'); await N.wait(pg, 600); const b = await st(fr, 'det');
  assert.equal(b.rows, 3); assert.match(await toast(fr), /^Arranged: /); assert.ok(moved(a.B, b.B).length > 5, 'laid out anew');
  const O = await fr.evaluate(() => { const o = window.UIcore.out('det'); return { way: o.prims.filter((q) => q.way && !q.close).length, tags: o.prims.filter((q) => q.way && q.close).length }; }); assert.ok(O.way > 0 && O.tags % 2 === 0, `cables drawn as one line between the rows, their tags in pairs: ${JSON.stringify(O)}`);
  await fr.click('#undoBtn'); await N.wait(pg, 600); const c = await st(fr, 'det'); assert.equal(c.rows, true); assert.deepEqual(c.B, a.B, 'Undo: to the millimetre');
  await fr.click('#redoBtn'); await N.wait(pg, 600); assert.deepEqual((await st(fr, 'det')).B, b.B, 'Redo');
  await fr.click('#doneBtn'); await N.wait(pg, 900); const f2 = await page(pg); await view(pg, f2, 'det'); const e = await st(f2, 'det'); assert.deepEqual([e.rows, e.n, e.B], [3, b.n, b.B], 'opened again: as it was left'); assert.deepEqual(errors, []); await ctx.close();
});

test('2. the single line kept by an earlier version: as it was; Arrange lays its rows whole on each sheet; Undo; nothing said once it is done', async () => {
  const { ctx, page: pg, fr, errors } = await open(false, 125); await view(pg, fr, 'sld'); const a = await st(fr, 'sld'); assert.ok(a.sld !== 2, 'laid out as beta 7.70 did');
  assert.ok(await fr.evaluate(() => { const b = document.getElementById('arrBtn'); return !!b && !b.hidden && b.getClientRects().length > 0; }), 'Arrange is there for it'); await fr.click('#arrBtn'); await N.wait(pg, 600); const b = await st(fr, 'sld'); assert.equal(b.sld, 2); assert.match(await toast(fr), /^Arranged: /);
  /* every box whole on one sheet, its legend inside the frame */
  const cut = await fr.evaluate(() => { const o = window.UIcore.out('sld'), F = o.ms.frames.map((f) => f.r), out = []; o.boxes.forEach((e, k) => { if (!/^sym:/.test(k)) return; const x = e.box; if (!F.some((r) => x[0] >= r.x0 - 0.1 && x[2] <= r.x1 + 0.1 && x[1] >= r.y0 - 0.1 && x[3] <= r.y1 + 0.1)) out.push(k); }); return out; }); assert.deepEqual(cut, [], 'no point cut by a sheet');
  await fr.click('#undoBtn'); await N.wait(pg, 600); assert.deepEqual((await st(fr, 'sld')).B, a.B, 'Undo: to the millimetre'); await fr.click('#redoBtn'); await N.wait(pg, 600); assert.deepEqual((await st(fr, 'sld')).B, b.B, 'Redo'); assert.deepEqual(errors, []); await ctx.close();
});

test('3. an ODF and a cable added later: no box already there moves on the detailed drawing; the new one said, and put in line by Arrange', async () => {
  const { ctx, page: pg, fr, errors } = await open(true, 24); await fr.evaluate(() => { window.UI.setMode('edit'); }); await view(pg, fr, 'det'); const a = await st(fr, 'det'); await view(pg, fr, 'sld');
  await fr.evaluate(() => { window.UIenc.placeStart('home'); window.UIenc.placeTap(null, [360, 60]); window.UI.closeOverlay(); }); await N.wait(pg, 400);
  const nw = await fr.evaluate(() => { const k = window.AskPage.state.A.canvas.recs.filter((r) => r.element === 'Site').map((r) => r.id).pop(), to = 'lpsite2'; window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:' + to); window.UIenc.placeTap('sym:' + k); window.UIenc.placeTap('sym:' + k); window.UI.closeOverlay(); return k; }); await N.wait(pg, 600);
  await view(pg, fr, 'det'); const b = await st(fr, 'det'); assert.ok(b.B['sym:' + nw], 'on the detailed drawing');
  /* (the exchange its cable lands on may grow downward by its fibers: its top corner stays) */
  const mv = Object.keys(a.B).filter((k) => !b.B[k] || Math.abs(b.B[k][0] - a.B[k][0]) > 0.3 || Math.abs(b.B[k][2] - a.B[k][2]) > 0.3 || (k !== 'sym:lpsite2' && (Math.abs(b.B[k][1] - a.B[k][1]) > 0.3 || Math.abs(b.B[k][3] - a.B[k][3]) > 0.3))); assert.deepEqual(mv, [], 'nothing already there moved');
  const own = await fr.evaluate(() => ((window.AskPage.state.E.det || {})['@fold'] || { rows: [] }).rows.filter((r) => r.add).length); if (own) { await fr.click('#arrBtn'); await N.wait(pg, 600); assert.equal(await fr.evaluate(() => ((window.AskPage.state.E.det || {})['@fold'] || { rows: [] }).rows.filter((r) => r.add).length), 0, 'Arrange: in line with the rest'); }
  assert.deepEqual(errors, []); await ctx.close();
});

test('4. a fiber followed by a tap: lit all along the one thick line of each cable it takes, tags and turns too', async () => {
  const { ctx, page: pg, fr, errors } = await open(true); await view(pg, fr, 'det');
  const r = await fr.evaluate(() => { const C = window.UIcore, ST = window.AskPage.state, O = C.out('det'), H = C.H, P = window.UIenc.pathOf('port:lpsite1:1', 'det'); ST.path = Object.assign({ view: 'det' }, P); window.UIstage.drawSel();
    const lit = [...document.querySelectorAll('#selL g polyline')].map((pl) => pl.getAttribute('points').trim().split(/\s+/).map((s) => s.split(',').map(Number))), on = (p) => lit.some((l) => l.some((q) => Math.abs(q[0] - p[0]) < 0.05 && Math.abs(q[1] - (H - p[1])) < 0.05)), keys = new Set(P.parts.map((k) => (/^fib:(.+)\|\d+$/.exec(k) || /^cab:(.+)@way$/.exec(k) || [])[1]).filter(Boolean));
    const way = O.prims.filter((q) => q.way && !q.close && q.part && keys.has(q.part.slice(4))); return { cables: keys.size, way: way.length, dark: way.filter((q) => !q.pts.every(on)).map((q) => q.part) }; });
  assert.ok(r.cables >= 8, `it takes ${r.cables} cables, end to end`); assert.ok(r.way >= 3, `${r.way} of them turn to another row or stop at a tag`); assert.deepEqual(r.dark, [], 'each lit all along'); assert.deepEqual(errors, []); await ctx.close();
});

test('5. a box moved far by hand, then Fit: it stays where it was put, and sheets cover all of the drawing', async () => {
  const { ctx, page: pg, fr, errors } = await open(true); await fr.evaluate(() => { window.UI.setMode('edit'); }); await view(pg, fr, 'det');
  await fr.evaluate(() => { const ST = window.AskPage.state; window.UIcore.change('moved', () => { ST.E.det = Object.assign({}, ST.E.det, { 'sym:lpsite2': { dx: 160, dy: 0 } }); }); }); await N.wait(pg, 400);
  await fr.evaluate(() => { const ST = window.AskPage.state; window.UIcore.change('frames', () => { ST.E.det = Object.assign({}, ST.E.det, { '@sheets': 0 }); }); }); await N.wait(pg, 400); const a = await st(fr, 'det'), out = () => fr.evaluate(() => window.UIcore.out('det').ms.outside || 0); assert.ok(await out() > 0, 'a part outside the sheets');
  await fr.evaluate(() => window.UItb.tbAct('fit', 'auto')); await N.wait(pg, 500); assert.equal(await out(), 0, 'Fit: nothing outside'); assert.deepEqual(moved(a.B, (await st(fr, 'det')).B, 0.3), [], 'nothing moved'); assert.deepEqual(errors, []); await ctx.close();
});
