/* Regression test (the owner's list of 29 Dec 2026, gap N3). What the user saw: the app open in two tabs, a cable drawn in the first, a small setting changed in the second: the cable was gone, and nothing was said.
   Found: 2026-12-28. Fixed in: Beta 7.83 / 2.45.85.
   The rule: one window of a browser works. Another one that opens is covered and writes nothing (settings or records); Use here stops the first, which finishes its saving and is covered, and loads this one again with
   the newest data. A record not saved yet in the other window is said. One window, a reload, a crash: no cover. A browser with no BroadcastChannel: the newest window works. The beta and G-eSAA may be open at once.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/two-windows-one-writes.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), W = require('./_odnnet.cjs'), K = require('./_link.cjs'), P = 'DEMO ODN'; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const L = W.toApp(P), one = (o) => env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } }, ...o });
/** A window of the same browser opened (path: another address of the app); its errors. */
async function win(ctx, path) { const page = await ctx.newPage(); page.errs = []; page.on('pageerror', (e) => page.errs.push(e.message)); await page.goto(env.base + (path || 'index.html')); await page.waitForFunction(() => !!window.__polecam && (window.__polecam.win() === 'off' || window.__polecam.points.length > 0), null, { timeout: 60000 }); await page.waitForTimeout(900); return page; }
const cover = (page) => page.evaluate(() => { const c = document.getElementById('winCover'); return c.hidden ? null : { t: document.getElementById('winTitle').textContent, say: document.getElementById('winSay').textContent, more: document.getElementById('winMore').hidden ? '' : document.getElementById('winMore').textContent, b: document.getElementById('winHere').textContent }; });
const cables = (page) => page.evaluate((n) => (JSON.parse(localStorage.getItem('polecam.settings')).meta[n].fibers || []).length, P);
/** A cable drawn (from DP-A7 on to DP-B3), kept as the app keeps a change; whether this window may. */
const draw = (page) => page.evaluate((n) => { const V = window.__polecam, m = V.S.meta[n], id = (k) => V.points.find((p) => p.poleId === k).id; m.fibers = [...m.fibers, { ...m.fibers[1], n: 5, fid: 'demo5', path: [id('DP-A7'), id('DP-B3')] }]; return V.persist(); }, P);
const setting = (page, v) => page.evaluate((x) => { const V = window.__polecam; if (!V.S) return null; V.S.textScale = x; return V.persist(); }, v);
const FIRST = { t: 'G-eSAA is open in another window', say: 'Two windows would write over each other’s work, so only one is used at a time.', more: '', b: 'Use here' };

test('1, 2 and 3. the second window is covered and writes nothing; Use here: it has the newest, the first is covered; closed and loaded again: no cover', { timeout: 200000 }, async () => {
  const { page: A, ctx, errors } = await one(); try {
    assert.equal(await cover(A), null); const B = await win(ctx); assert.deepEqual(await cover(B), FIRST); await draw(A); assert.equal(await cables(A), 5); await setting(B, 1.2); assert.equal(await cables(A), 5, 'the cable drawn in the first window is kept'); assert.equal(await cover(A), null);
    await B.click('#winHere'); await B.waitForFunction(() => !!window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); await B.waitForTimeout(900); assert.equal(await cover(B), null); assert.equal(await B.evaluate((n) => window.__polecam.S.meta[n].fibers.length, P), 5);
    assert.deepEqual(await cover(A), { ...FIRST, say: 'You went on in the other window. What you saved here is there too.' }); await A.evaluate((n) => { const V = window.__polecam; V.S.meta[n].fibers = []; return V.persist(); }, P); assert.equal(await cables(B), 5, 'nothing the first does is saved'); const wrote = await A.evaluate(async () => { try { await window.__polecam.odn.sync(); } catch (e) { return String(e.message); } return ''; }); assert.ok(wrote === '' || /another window/.test(wrote)); await setting(B, 1.1); assert.equal(await cables(B), 5);
    const C = await win(ctx); assert.deepEqual(await cover(C), FIRST, 'a third one: covered'); await B.close({ runBeforeUnload: false }); await A.close(); await C.reload(); await C.waitForFunction(() => window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); await C.waitForTimeout(600); assert.equal(await cover(C), null, 'alone: no cover'); assert.deepEqual([...errors, ...C.errs], []);
  } finally { await ctx.close(); }
});

test('4. one window loaded again three times, and after a crash: no cover, and what is changed at once is kept', { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await one(); try {
    for (let i = 0; i < 3; i++) { await page.reload(); await page.waitForFunction(() => window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); assert.equal(await cover(page), null); assert.equal(await setting(page, 1 + i / 10), true); }
    await page.evaluate(() => localStorage.setItem('polecam.win', 'gone-with-a-crash')); await page.reload(); await page.waitForFunction(() => window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); assert.equal(await cover(page), null, 'a mark left by a crash does not block'); assert.equal(await page.evaluate(() => window.__polecam.win()), 'mine'); assert.equal(await setting(page, 1.35), true); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('5. a browser with no BroadcastChannel: the newest window works, the older one is covered', { timeout: 200000 }, async () => {
  const { page: A, ctx, errors } = await one(); try { await ctx.addInitScript(() => { delete window.BroadcastChannel; }); await A.reload(); await A.waitForFunction(() => window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); await A.waitForTimeout(500); await draw(A); const B = await win(ctx); assert.equal(await cover(B), null); assert.equal(await B.evaluate((n) => window.__polecam.S.meta[n].fibers.length, P), 5); await A.waitForTimeout(300); assert.ok(await cover(A), 'the older one is covered'); await setting(A, 1.3); assert.equal(await cables(B), 5); assert.deepEqual([...errors, ...B.errs], []); } finally { await ctx.close(); }
});

test('6. a record open and not saved in the first window: said on the cover', { timeout: 200000 }, async () => {
  const { page: A, ctx, errors } = await one(); try {
    await A.evaluate((i) => window.__polecam.openEditorFor(i), await K.idOf(A, 'DP-A3')); await A.waitForSelector('#editor:not([hidden])'); await A.waitForTimeout(1300); await A.evaluate(() => { const e = document.getElementById('remarks') || document.querySelector('#editor textarea'); e.value = 'not saved yet'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await A.waitForTimeout(300);
    const B = await win(ctx); assert.deepEqual(await cover(B), { ...FIRST, more: 'The other window has a record open that isn’t saved yet: save it there first.' }); assert.deepEqual([...errors, ...B.errs], []);
  } finally { await ctx.close(); }
});

test('7. G-eSAA Beta and G-eSAA open at once: neither is covered', { timeout: 200000 }, async () => {
  const { page: A, ctx, errors } = await one(); try { await ctx.route('**/beta/**', async (r) => { const u = r.request().url().replace('/beta/', '/'); const f = await fetch(u); await r.fulfill({ status: f.status, headers: { 'content-type': f.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await f.arrayBuffer()) }); }); const B = await ctx.newPage(); await B.goto(`${env.base}beta/index.html`); await B.waitForFunction(() => !!window.__polecam, null, { timeout: 60000 }); await B.waitForTimeout(1500); assert.equal(await cover(B), null); assert.equal(await cover(A), null); assert.equal(await B.evaluate(() => window.__polecam.win()), 'mine'); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
