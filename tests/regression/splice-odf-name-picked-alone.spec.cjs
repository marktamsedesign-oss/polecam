/* Regression test. What the user saw (Found: 2026-12-16, on 2.45.58, the single line diagram in Edit): two ODFs picked differently. An existing
   ODF at an exchange: a click on its name picked the name alone (moved on its own, its details stayed). An ODF at the far end of a new cable,
   not named yet (NOT NAMED YET, FDU ID TBF, Capacity, Active: TBC, Vacant: TBC): a click on its name or on its details picked the name and every
   detail as one, its box round the ODF too. The owner: "1 selection is detach to other text details while the other one selected both".
   Cause: a point's words are pieces (its name lbl:<id>:n, its details lbl:<id>:r, each connection's line), but an end off the map has an id
   with a ":" in it (off:<pole>), so its words stayed one part (lbl:off:<pole>).
   Fixed in: Beta 7.59 / 2.45.60: every ODF as the exchange's (the owner: "Like picture 1: name alone"): a click on the name picks the name, on
   the details the details, on the ODF's box the ODF; the name moved alone leaves the details and the ODF where they are. Work saved before keeps
   its edits: an edit on the old key (lbl:off:<pole>, the whole of the words) still moves, turns, hides or rewrites all of them as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up.
   Run: node --test tests/regression/splice-odf-name-picked-alone.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const X = require('./_splice-app.cjs');
const H = X.H;

/* the made-up project with a new 12C from the closure CL-0820 north on four new poles, ending on a plain pole: an existing FDU not named yet */
const POLES = ['d7xq01', 'd7xq02', 'd7xq03', 'd7xq04'], OFF = 'off:d7xq04';
function farEnd(b) {
  const n20 = b.recs.find((r) => r.id === 'd7tn20');
  POLES.forEach((id, i) => { const r = JSON.parse(JSON.stringify(n20)); Object.assign(r, { id, poleId: 'PP-09' + String(i + 1).padStart(2, '0'), status: 'Proposed', closure: false, closureId: '',
    boq: { height: '9.14m', cls: '7A', clamp: '8-10' }, lat: n20.lat + (i + 1) * 50 / 111320, lon: n20.lon, created: '2026-12-01T05:0' + i + ':00.000Z', takenAt: '2026-12-01T05:0' + i + ':00.000Z' }); b.recs.push(r); });
  const p3 = ['d7tn20'].concat(POLES);
  b.meta.fibers.push({ n: 3, fid: 'd7f3', cab: 'F12', side: 'auto', ex: false, path: p3, fromSt: '', toSt: '', o: 'demo surveyor', t: '2026-12-01T05:10:00.000Z' });
  b.meta.links = b.meta.links.concat(p3.slice(1).map((id, i) => [p3[i], id, 'F12']));
}
const saved = (E) => X.kept({ A: { to: ['d7site01'] }, E: E || { sld: {}, det: {} }, set: { ek: 2 } });

/* the engine alone (as the One PDF draws it): the far end's words under an edit saved on the old key */
test('the engine: an end off the map has its pieces on both drawings, and an edit saved on its old key acts on all of them as before', () => {
  const b = H.F.build(); farEnd(b); const proj = () => H.AK.fromApp(H.F.hostData(b)), K = 'lbl:' + OFF;
  const draw = (v, e) => { const E = { sld: {}, det: {} }; if (e) E[v][K] = e; const r = H.PIPE.recompute(proj(), saved(E), { stage: 'plan' }); return H.prims(r, v); };
  const txt = (P) => P.filter((q) => q.k === 'tx' && q.part && q.part.indexOf(K + ':') === 0).map((q) => ({ part: q.part, grp: q.grp, s: String(q.s), p: q.p }));
  for (const v of ['sld', 'det']) {
    const T0 = txt(draw(v));
    assert.deepEqual(T0.filter((t) => t.s === 'NOT NAMED YET').map((t) => t.part), [K + ':n'], v + ': its name, a piece of its own');
    assert.ok(T0.some((t) => t.s === 'FDU ID TBF' && t.part === K + ':r') && T0.some((t) => /^Capacity: /.test(t.s) && t.part === K + ':r'), v + ': its details, a piece of their own');
    assert.ok(T0.every((t) => t.grp === K), v + ': each piece of its group, ' + K);
    assert.equal(draw(v).filter((q) => q.part === K).length, 0, v + ': no part of the old key left');
    /* moved (as 7.57 and 7.58 kept a move of the whole, in the drawing's units): every piece by as much, the way it was moved */
    const T1 = txt(draw(v, { dx: 12, dy: -6 })), d = [T1[0].p[0] - T0[0].p[0], T1[0].p[1] - T0[0].p[1]];
    assert.equal(T1.length, T0.length);
    assert.ok(d[0] > 1 && Math.abs(d[0] + 2 * d[1]) < 0.01, v + ': moved the way it was moved (' + JSON.stringify(d) + ')');
    T0.forEach((t, i) => { assert.equal(T1[i].s, t.s); assert.ok(Math.abs(T1[i].p[0] - t.p[0] - d[0]) < 0.01 && Math.abs(T1[i].p[1] - t.p[1] - d[1]) < 0.01, v + ': ' + t.s + ' moved with the others'); });
    assert.equal(txt(draw(v, { hide: true })).length, 0, v + ': hidden, all of it');
    assert.deepEqual(txt(draw(v, { text: ['DEMO ODF', 'DEMO FDU'] })).map((t) => t.s), ['DEMO ODF', 'DEMO FDU'], v + ': its words typed, all of it');
  }
});

let env;
before(async () => { env = await X.start(); });
after(async () => { if (env) await env.stop(); });

async function open(E) {
  const { ctx, page, errors } = await X.openApp(env, { edit: farEnd, splice2: saved(E) });
  const fr = await X.openSplicing(page); assert.ok(fr, 'the splicing page');
  await fr.evaluate(() => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UI.render(); }); await page.waitForTimeout(400);
  const fb = await (await fr.frameElement()).boundingBox();
  return { ctx, page, errors, fr, fb };
}
/* a part's box (sheet mm), a group's too */
const boxOf = (fr, k) => fr.evaluate((key) => { const b = window.UIstage.boxOf(key); return b && b.map((v) => +v.toFixed(2)); }, k);
/* the page's own point (px in its frame) of the middle of a part's line of words (re: its words), else of the lower part of its box */
const pointOf = (fr, k, re) => fr.evaluate(([key, src]) => {
  const O = window.UIcore.out(), q = src ? O.prims.find((p) => p.part === key && p.k === 'tx' && new RegExp(src).test(String(p.s))) : null, b = q ? window.Splice.primBox([q]) : window.UIstage.boxOf(key);
  const xy = q ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] : [(b[0] + b[2]) / 2, b[1] + (b[3] - b[1]) * 0.25];
  const sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = xy[0]; t.y = window.UIcore.H - xy[1]; const r = t.matrixTransform(m); return [r.x, r.y];
}, [k, re ? re.source : null]);
const sel = (fr) => fr.evaluate(() => window.AskPage.state.sel.slice());
const unsel = (fr) => fr.evaluate(() => { window.AskPage.state.sel = []; window.UIstage.drawSel(); });
const inside = (a, b) => a[0] >= b[0] - 0.01 && a[1] >= b[1] - 0.01 && a[2] <= b[2] + 0.01 && a[3] <= b[3] + 0.01;
const apart = (a, b) => a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1];

test('the page: a click on an ODF\'s name picks the name alone, on its details the details, on its box the ODF: at an exchange and at a far end not named yet; the name moves alone', async () => {
  const { ctx, page, errors, fr, fb } = await open();
  for (const [what, id, name] of [['the exchange\'s ODF', 'd7site01', /PINEWOOD EXCHANGE/], ['the far end\'s ODF (NOT NAMED YET)', OFF, /NOT NAMED YET/]]) {
    const N = 'lbl:' + id + ':n', R = 'lbl:' + id + ':r', S = 'sym:' + id;
    const bN = await boxOf(fr, N), bR = await boxOf(fr, R), bS = await boxOf(fr, S);
    assert.ok(bN && bR && bS, what + ': its name, its details and its box drawn, each a part');
    assert.ok(apart(bN, bR) && apart(bN, bS), what + ': its name clear of its details and its box');
    await fr.evaluate((k) => window.UIstage.showPart(k, 260), S); await page.waitForTimeout(400);
    const click = async (k, re) => { await unsel(fr); await page.waitForTimeout(700); const p = await pointOf(fr, k, re); await page.mouse.click(fb.x + p[0], fb.y + p[1]); await page.waitForTimeout(700); return sel(fr); };
    assert.deepEqual(await click(N, name), [N], what + ': a click on its name picks its name alone');
    const pick = await fr.evaluate(() => { const r = document.querySelector('#selL .selbox'); return r ? r.getAttribute('data-sel') : null; });
    assert.equal(pick, N, what + ': the selection box is the name\'s');
    assert.deepEqual(await click(R, /^Capacity: /), [R], what + ': a click on its details picks its details');
    assert.deepEqual(await click(S, null), [S], what + ': a click on its box picks the ODF');
    assert.ok(inside(bN, await boxOf(fr, 'lbl:' + id)) && inside(bR, await boxOf(fr, 'lbl:' + id)), what + ': its words\' group holds both');
    /* its name dragged: the name alone moves */
    await unsel(fr); await page.waitForTimeout(700);
    const p = await pointOf(fr, N, name); await page.mouse.click(fb.x + p[0], fb.y + p[1]); await page.waitForTimeout(700);
    assert.deepEqual(await sel(fr), [N]);
    await page.mouse.move(fb.x + p[0], fb.y + p[1]); await page.mouse.down(); await page.mouse.move(fb.x + p[0] + 10, fb.y + p[1] - 8, { steps: 3 }); await page.mouse.move(fb.x + p[0] + 30, fb.y + p[1] - 40, { steps: 6 });
    await page.mouse.up(); await page.waitForTimeout(700);
    const e = await fr.evaluate((k) => window.AskPage.state.E.sld[k] || null, N);
    assert.ok(e && (e.dx || e.dy), what + ': its name\'s own move kept (' + JSON.stringify(e) + ')');
    const bN2 = await boxOf(fr, N);
    assert.ok(Math.abs(bN2[1] - bN[1]) > 1, what + ': its name moved');
    assert.deepEqual(await boxOf(fr, R), bR, what + ': its details stay where they were');
    assert.deepEqual(await boxOf(fr, S), bS, what + ': the ODF stays where it was');
    assert.equal(await fr.evaluate((k) => !!window.AskPage.state.E.sld[k], R), false, what + ': nothing written on its details');
  }
  /* the detailed drawing: the same pieces */
  await fr.evaluate(() => { window.UI.setView('det'); window.UI.render(); }); await page.waitForTimeout(400);
  for (const id of ['d7site01', OFF]) assert.ok((await boxOf(fr, 'lbl:' + id + ':n')) && (await boxOf(fr, 'lbl:' + id + ':r')), id + ': its name and its details, pieces on the detailed drawing too');
  assert.deepEqual(errors, []); await ctx.close();
});

test('the page: work saved before (the far end\'s words moved as a whole, on the old key) opens with them where they were, and stays after a change', async () => {
  const a = await open(); const b0 = await boxOf(a.fr, 'lbl:' + OFF), n0 = await boxOf(a.fr, 'lbl:' + OFF + ':n'), s0 = await boxOf(a.fr, 'sym:' + OFF); await a.ctx.close();
  const { ctx, page, errors, fr } = await open({ sld: { ['lbl:' + OFF]: { dx: 20, dy: 8 } }, det: { ['lbl:' + OFF]: { dx: 10, dy: 4 } } });
  const b1 = await boxOf(fr, 'lbl:' + OFF), n1 = await boxOf(fr, 'lbl:' + OFF + ':n');
  assert.deepEqual(await boxOf(fr, 'sym:' + OFF), s0, 'the ODF where it was');
  const d = [b1[0] - b0[0], b1[1] - b0[1]];
  assert.ok(d[0] > 1 && d[1] > 0.3, 'its words drawn where they were moved to (' + JSON.stringify(d) + ')');
  assert.ok(Math.abs(n1[0] - n0[0] - d[0]) < 0.02 && Math.abs(n1[1] - n0[1] - d[1]) < 0.02, 'its name with its details, as they were moved');
  /* a change made (a text box added): they stay */
  await fr.evaluate(() => window.UIcore.change('text box added', () => { const ST = window.AskPage.state; ST.A.texts = (ST.A.texts || []).concat([{ id: 't9', s: 'DEMO NOTE' }]); })); await page.waitForTimeout(400);
  assert.deepEqual(await boxOf(fr, 'lbl:' + OFF), b1, 'a text box added: its words stay');
  /* the far end named (a long name, wider than its place was): its words kept about where they were, on both drawings, as before 7.59 */
  await fr.evaluate(() => window.UI.setView('det')); await page.waitForTimeout(300); const t1 = await boxOf(fr, 'lbl:' + OFF);
  await fr.evaluate(() => { window.UI.setView('sld'); window.UIcore.change('named', () => { const ST = window.AskPage.state; ST.A.off = Object.assign({}, ST.A.off, { d7xq04: 'A LONG MADE UP EXCHANGE NAME AT THE FAR END OF THE NEW CABLE' }); }); });
  await page.waitForTimeout(400);
  const mid = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], near = (a, b) => Math.abs(a[0] - b[0]) < 0.05 && Math.abs(a[1] - b[1]) < 0.05;
  const b2 = await boxOf(fr, 'lbl:' + OFF); assert.ok(b2[2] - b2[0] > b1[2] - b1[0] + 10, 'named: its name longer');
  assert.ok(near(mid(b2), mid(b1)), 'named: its words where they were on the single line (' + JSON.stringify([b1, b2]) + ')');
  await fr.evaluate(() => window.UI.setView('det')); await page.waitForTimeout(300); const t2 = await boxOf(fr, 'lbl:' + OFF);
  assert.ok(near(mid(t2), mid(t1)), 'named: its words where they were on the detailed drawing (' + JSON.stringify([t1, t2]) + ')');
  assert.deepEqual(errors, []); await ctx.close();
});
