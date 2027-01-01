/* Regression test. What the owner saw (Found: 2026-12-19, on Beta 7.64 / 2.45.65, the Drawing of an As-Plan): "automatically added closures and dummy
   nap on the drawing asplan/asbuilt is not selectable to be able to move both the model block and the label. allow it to move and edit as needed by
   the user." A tap on a dummy NAP box (the made-up template's box, its label written inside it) took the label alone, the smaller of the two, so a
   drag moved the words out of the box and left the box where it was; nothing said that the boxes the app added are the user's to move.
   Fixed in: Beta 7.65 / 2.45.66: a tap on a NAP box where its own label lies takes the box first, and a drag moves the box with its label and its
   ID; tapped again on the same spot, the label alone (as before). The boxes the app added (Plan style › Automatic closures) are picked and moved as
   any other: the closure slides along its cable with its label (as every closure, beta 7.12), its label goes anywhere, both picked go together; the
   information line says "Added by the app (Plan style › Automatic closures): yours to move and change like any other".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up.
   Run: node --test tests/regression/auto-closures-move-on-the-drawing.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = require('./_app.cjs');
const { withBlocks } = require('../seed-blocks.cjs');
const { editOn } = require('../drawing-edit.cjs');

/* the made-up template, with its NAP box copied as the dummy NAP's (the block the plan draws a dummy NAP with) */
const SEED = withBlocks(fs.readFileSync(path.join(R.root, '..', 'tests', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'), 'proposed NAP', ['dummy nap']);
let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const T0 = R.T0, LA0 = 7.1050, LO0 = 125.6000, RR = 6371008.8, rad = Math.PI / 180;
const dLat = (m) => m / (RR * rad), dLon = (m) => m / (RR * rad * Math.cos(LA0 * rad));
const pole = (P, id, poleId, lat, lon) => ({ id, project: P, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: R.JUAN.name, boq: { owner: 'Electric', clamp: '8-10' } });
const site = (P, id, poleId, lat, lon) => ({ id, project: P, element: 'Site', siteKind: 'Tower', poleId, status: 'Existing', lat, lon, accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: R.JUAN.name, boq: {} });
/** A made-up As-Plan: for each line [cable, km, key]: a site, then proposed poles 100 m apart along one new cable (KEY-001, KEY-002 …). */
function proj(P, lines) {
  const recs = [], F = [];
  lines.forEach(([cab, km, k], row) => {
    const lat = LA0 + dLat(row * 300), n = Math.round(km * 10), sid = `${k}s`, ids = [sid];
    recs.push(site(P, sid, `DEMO SITE ${k.toUpperCase()}`, lat, LO0));
    for (let j = 1; j <= n; j++) { const id = `${k}_${j}`; ids.push(id); recs.push(pole(P, id, `${k.toUpperCase()}-${String(j).padStart(3, '0')}`, lat, LO0 + dLon(j * 100))); }
    F.push({ n: row + 1, fid: `af${k}`, cab, side: 'auto', ex: false, path: ids, fromSt: '', toSt: '', o: R.JUAN.name, t: T0 });
  });
  return { recs, meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: F.flatMap((f) => f.path.slice(1).map((id, i) => [f.path[i], id, f.cab])), fibers: F } };
}
const mvOf = (page) => page.evaluate(() => { const M = window.__polecam.drwMv(); return { sel: M.sel || null, sels: M.sels || [], info: String(M.info || '') }; });
const where = (page, ids) => page.evaluate((L) => { const M = window.__polecam.drwMv(); return Object.fromEntries(L.map((k) => { const m = M.items.find((x) => x.id === k); return [k, m ? [m.x, m.y] : null]; })); }, ids);
async function drag(page, x, y, dx, dy) {
  await page.mouse.move(x, y); await page.mouse.down();
  for (let k = 1; k <= 8; k++) { await page.mouse.move(x + dx * k / 8, y + dy * k / 8); await page.waitForTimeout(30); }
  await page.mouse.up(); await page.waitForTimeout(900);
}
/** The Drawing looking at a record, close in */
const lookAt = async (page, r) => { await page.evaluate(([la, lo]) => { const c = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.12, c.width * 0.5, c.height * 0.5); }, [r.lat, r.lon]); await page.waitForTimeout(900); };
/** A tap on an empty place of the plan first, so that the next tap starts a new round of what is under the finger (a tap again on the same spot takes the next) */
async function clear(page) {
  const q = await page.evaluate(() => { const c = document.getElementById('drawCanvas').getBoundingClientRect();
    for (let i = 0; i < 400; i++) { const x = c.left + 20 + (i % 20) * (c.width - 40) / 19, y = c.top + 20 + Math.floor(i / 20) * (c.height - 40) / 19, C = window.__polecam.drwCands(x, y, true); if (C && !C.length) return [x, y]; } return null; });
  assert.ok(q, 'an empty place on the plan'); await page.mouse.click(q[0], q[1]); await page.waitForTimeout(400);
}
const SAY = /Added by the app \(Plan style › Automatic closures\): yours to move and change like any other/;

test('the boxes the app added: picked and moved on the Drawing as any other; a dummy NAP box tapped on its label: the box, moved with its label and ID', async () => {
  const P = 'DEMO AUTO BOXES MOVED', pr = proj(P, [['L12', 2.5, 'la'], ['F12', 4.5, 'fa']]);
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, projects: { [P]: pr }, exp: { focPct: 10 }, seed: [SEED, 'plan-seed-made-up-blocks.dxf'] });
  try {
    await R.closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click());
    const a = await R.asked(page, 8000); assert.ok(a && /^This plan needs 1 hybrid closure .* at FA-034 and 1 dummy NAP box .* at LA-017\./.test(a.x), `asked before the Drawing: ${a && a.x}`);
    await R.press(page, 'Add them'); await page.waitForTimeout(1500);
    for (let i = 0; i < 200; i++) { await page.waitForTimeout(250); const s = await page.evaluate(() => window.__polecam.drwPlan()); if (s && s.on && !s.busy) break; }
    for (let i = 0; i < 3; i++) { const q = await R.asked(page, 2500); if (!q) break; await R.press(page, q.b[q.b.length - 1]); await page.waitForTimeout(600); } // (any other question on the way: answered as a person going on would)
    const recs = await R.recsOf(page, P), C = recs.find((r) => r.id === 'fa_34'), D = recs.find((r) => r.id === 'la_17');
    assert.ok(C.closure && C.boq.cloApp && D.nap && D.boq.napApp, 'the app\'s closure at FA-034 and its dummy NAP box at LA-017, marked as the app\'s');
    await editOn(page);

    /* the app's closure: picked, said, slides along its cable with its label */
    await lookAt(page, C); let w = await where(page, ['clo:fa_34', 'clolbl:fa_34']);
    assert.ok(w['clo:fa_34'] && w['clolbl:fa_34'], 'the closure and its label are items of the plan');
    await clear(page); await page.mouse.click(...w['clo:fa_34']); await page.waitForTimeout(500);
    let s = await mvOf(page); assert.equal(s.sel, 'clo:fa_34', 'a tap on the app\'s closure: the closure'); assert.match(s.info, SAY);
    await drag(page, ...w['clo:fa_34'], 90, 0);
    let w2 = await where(page, ['clo:fa_34', 'clolbl:fa_34']);
    assert.ok(w2['clo:fa_34'][0] - w['clo:fa_34'][0] > 40, `the closure moved along its cable: ${JSON.stringify([w, w2])}`);
    assert.ok(Math.abs((w2['clolbl:fa_34'][0] - w['clolbl:fa_34'][0]) - (w2['clo:fa_34'][0] - w['clo:fa_34'][0])) < 3, 'its label with it');
    /* its label: picked, said, goes anywhere */
    await clear(page); await page.mouse.click(...w2['clolbl:fa_34']); await page.waitForTimeout(500);
    s = await mvOf(page); assert.equal(s.sel, 'clolbl:fa_34', 'a tap on its label: the label'); assert.match(s.info, SAY);
    await drag(page, ...w2['clolbl:fa_34'], -60, 50);
    const w3 = await where(page, ['clo:fa_34', 'clolbl:fa_34']);
    assert.ok(Math.abs(w3['clolbl:fa_34'][0] - w2['clolbl:fa_34'][0] + 60) < 3 && Math.abs(w3['clolbl:fa_34'][1] - w2['clolbl:fa_34'][1] - 50) < 3, `the label moved where it was dragged: ${JSON.stringify([w2, w3])}`);

    /* the app's dummy NAP box, tapped on its label inside it: the box; dragged: the box with its label and ID; tapped again there: the label alone */
    await lookAt(page, D); w = await where(page, ['nap:la_17', 'napt:la_17', 'idt:la_17']);
    assert.ok(w['nap:la_17'] && w['napt:la_17'] && w['idt:la_17'], 'the box, its label and its ID are items of the plan');
    await clear(page); await page.mouse.click(...w['napt:la_17']); await page.waitForTimeout(500);
    s = await mvOf(page); assert.deepEqual(s.sels, ['nap:la_17'], 'a tap on the box where its label lies: the box'); assert.match(s.info, SAY);
    await page.mouse.click(...w['napt:la_17']); await page.waitForTimeout(500);
    assert.deepEqual((await mvOf(page)).sels, ['napt:la_17'], 'tapped again on the same spot: its label alone');
    const off = [w['nap:la_17'][0] - 60, w['nap:la_17'][1]]; // (the box beside its label)
    await clear(page); await page.mouse.click(...off); await page.waitForTimeout(500);
    assert.deepEqual((await mvOf(page)).sels, ['nap:la_17'], 'a tap on the box beside its label: the box');
    await drag(page, ...off, 90, -70);
    w2 = await where(page, ['nap:la_17', 'napt:la_17', 'idt:la_17']);
    for (const k of ['nap:la_17', 'napt:la_17', 'idt:la_17']) assert.ok(Math.abs(w2[k][0] - w[k][0] - 90) < 3 && Math.abs(w2[k][1] - w[k][1] + 70) < 3, `${k} moved with the box: ${JSON.stringify([w[k], w2[k]])}`);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
