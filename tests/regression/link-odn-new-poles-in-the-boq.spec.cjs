/* Regression test (data link 37; the owner's list of 29 Dec 2026, gap N9). What the user saw: Auto design put three new poles; the BOQ had no line for them, only the note "Without a size yet: 3 poles": whoever orders from
   the table orders no poles.
   Found: 2026-12-28. Fixed in: Beta 7.83 / 2.45.85.
   The rule: a new pole of Auto design with no size has its line, "New Globe pole, Size not set", with the note; Set their size on the ODN network page sets one height on all that have none, and the next design's new poles
   get it. A size set on one pole stays; an existing pole in a new pole's place is not counted; a new pole put by hand with no size: the note and no line, as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name is made up (_odnroads.cjs, _odnpole.cjs).
   Run: node --test tests/regression/link-odn-new-poles-in-the-boq.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const F = require('./_odnpole.cjs'), K = require('./_link.cjs'), { H, R } = F; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const run = (name, fn) => test(name, { timeout: 200000 }, async () => { const V = await H.open(env, `DEMO ${name.replace(/[^a-z0-9]/gi, '').slice(0, 12).toUpperCase()}`); try { await H.design(V.page); await fn(V.page); assert.deepEqual(V.errors, []); } finally { await V.ctx.close(); } });
const lines = async (page) => (await page.evaluate(() => window.__polecam.boqRows())).filter((r) => r[0] === 'New Globe pole').map((r) => [r[1], r[2], r[3]]), row = (page) => page.evaluate(() => { const e = document.querySelector('.odnpps .odnrow'); return e ? [e.querySelector('.grow').textContent, e.querySelector('button').textContent] : null; });
/** ODN network › Set their size › 9.14m. */
const size = async (page) => { await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(300); const r = await row(page); await page.click('[data-ppsize]'); const a = await R.asked(page); assert.deepEqual(a.b.slice(0, 3), ['7.5m', '9.14m', '10.6m']); await R.press(page, '9.14m'); await page.waitForTimeout(400); return r; };

run('1 and 2. the line right after the design, in the rows and in the Excel file; Set their size', async (page) => {
  assert.deepEqual(await lines(page), [['Size not set', 'New', 3]]); let X = await K.boqFile(page); const of = (B) => B.rows.filter((r) => r[0] === 'New Globe pole').map((r) => r.slice(0, 4)); assert.deepEqual(of(X), [['New Globe pole', 'Size not set', 'New', 3]]); assert.ok(X.notes.some((t) => /Without a size yet: 3 poles/.test(t)), X.notes.join(' | '));
  assert.deepEqual(await size(page), ['3 new poles from Auto design, size not set', 'Set their size']); assert.equal(await row(page), null, 'nothing left to set'); assert.deepEqual(await lines(page), [['9.14m', 'New', 3]]); X = await K.boqFile(page); assert.deepEqual(of(X), [['New Globe pole', '9.14m', 'New', 3]]); assert.ok(!X.notes.some((t) => /Without a size yet: \d+ poles?/.test(t)), X.notes.join(' | '));
});
run('3. All again: the new poles have it too', async (page) => { await size(page); await page.evaluate(() => { const V = window.__polecam; for (const p of V.points.filter((x) => /^PP-/.test(x.poleId))) { p.lat = +p.lat + 0.0002; } V.renderPoles(); }); await H.propose(page); await H.accept(page); const L = await lines(page); assert.equal(L.length, 1, JSON.stringify(L)); assert.equal(L[0][0], '9.14m'); });
run('4. a size set by hand on one pole stays; Undo', async (page) => { await F.work(page, 'PP-0001', { boq: { odnApp: 'pole', height: '7.5m' } }); assert.equal((await size(page))[0], '2 new poles from Auto design, size not set'); assert.deepEqual((await lines(page)).sort(), [['7.5m', 'New', 1], ['9.14m', 'New', 2]]); await F.undo(page); assert.deepEqual((await lines(page)).sort(), [['7.5m', 'New', 1], ['Size not set', 'New', 2]]); });
run('5. a surveyed pole in the place of one: two', async (page) => { await F.survey(page, 'PP-0002', { photo: 'A' }); await F.use(page, 'PP-0002'); assert.deepEqual(await lines(page), [['Size not set', 'New', 2]]); });
run('6. a new pole put by hand, no size: no line of its own', async (page) => { await F.work(page, 'DP-S1_2', { status: 'Proposed' }); assert.deepEqual(await lines(page), [['Size not set', 'New', 3]]); });
run('7. a remark typed on one in its record: still counted', async (page) => {
  await K.edit(page, 'PP-0001', () => { const e = document.getElementById('svRemarks'); e.value = 'near the gate'; e.dispatchEvent(new Event('input', { bubbles: true })); }); assert.equal((await F.rec(page, 'PP-0001')).remarks, 'near the gate'); assert.deepEqual(await lines(page), [['Size not set', 'New', 3]]);
});
