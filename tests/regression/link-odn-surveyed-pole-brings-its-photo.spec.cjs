/* Regression test (data link 53; the owner's list of 29 Dec 2026, gap N2). What the user saw: an electric pole found on site, DP-900, photographed, then used in place of the design's new pole PP-0002: the record had its
   ID, type and remarks, and no photo. With a photo on PP-0002 too, that photo stayed as if it was DP-900's, and PP-0002's remarks were lost.
   Found: 2026-12-28. Fixed in: Beta 7.83 / 2.45.85.
   The rule: the surveyed pole's photos come with it, first; the new pole's own photo stays as one more, its label the new pole's ID; both remarks stay. Records and photos are written together or not at all. Undo: both
   poles as they were, each with its own pictures. A record with one photo has no list of photos: its photo is kept under the record's own ID.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and picture is made up (_odnroads.cjs).
   Run: node --test tests/regression/link-odn-surveyed-pole-brings-its-photo.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const F = require('./_odnpole.cjs'), { H, R } = F; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const run = (name, fn) => test(name, { timeout: 200000 }, async () => { const V = await H.open(env, `DEMO ${name.replace(/[^a-z0-9]/gi, '').slice(0, 16).toUpperCase()}`); try { await H.design(V.page); await fn(V.page, V); assert.deepEqual(V.errors, []); } finally { await V.ctx.close(); } });

run('1. only the surveyed pole has a photo: it is the record’s, here and in a share opened by somebody else', async (page, V) => {
  await F.survey(page, 'PP-0002', { photo: 'A' }); await F.use(page, 'PP-0002'); assert.deepEqual(await F.photos(page, 'DP-900'), ['Photo: A']); assert.equal(await F.pics(page), 1, 'no picture left over');
  const P = await page.evaluate(() => window.__polecam.S.project), f = await R.share(env, page, P, 'DEMO_POLE.zip'), B = await env.open({ dev: R.COMPUTER, user: R.MARIA, projects: {} }); try { await R.openWith(B.page, f, 'Open'); assert.deepEqual(await F.photos(B.page, 'DP-900'), ['Photo: A']); assert.deepEqual(B.errors, []); } finally { await B.ctx.close(); }
});
run('2 and 4. both have a photo and remarks: the surveyed one’s first, the other with the new pole’s ID; Undo', async (page) => {
  await F.survey(page, 'PP-0002', { photo: 'A' }); await F.work(page, 'PP-0002', { photo: 'B', remarks: 'Owner allows it' }); const was = await F.all(page); await F.use(page, 'PP-0002'); assert.deepEqual(await F.photos(page, 'DP-900'), ['Photo: A', 'PP-0002: B']); assert.equal((await F.rec(page, 'DP-900')).remarks, 'found on site / Owner allows it');
  await F.undo(page); assert.deepEqual(await F.photos(page, 'DP-900'), ['Photo: A']); assert.deepEqual(await F.photos(page, 'PP-0002'), ['Photo: B']); assert.deepEqual(await F.all(page), was, 'both as they were, with their pictures');
});
run('3 and 4. three photos: all three, in their order; Undo', async (page) => { await F.survey(page, 'PP-0002', { photo: 'A', more: ['C', 'D'] }); const was = await F.all(page); await F.use(page, 'PP-0002'); assert.deepEqual(await F.photos(page, 'DP-900'), ['Overview: A', 'Detail 1: C', 'Detail 2: D']); await F.undo(page); assert.deepEqual(await F.all(page), was); });
run('4. only the surveyed pole has one: Undo gives it back', async (page) => { await F.survey(page, 'PP-0002', { photo: 'A' }); const was = await F.all(page); await F.use(page, 'PP-0002'); await F.undo(page); assert.deepEqual(await F.all(page), was); assert.deepEqual(await F.photos(page, 'PP-0002'), []); });
run('5. the photos cannot be written: said, and both poles are as before', async (page) => {
  await F.survey(page, 'PP-0002', { photo: 'A' }); await F.work(page, 'PP-0002', { photo: 'B' }); const was = await F.all(page); await page.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { if (this.name === 'photos') throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); return put.apply(this, arguments); }; });
  await F.use(page, 'PP-0002', true); assert.match((await R.said(page)).slice(-1)[0], /^Not changed: the computer could not keep the photos of the two poles/); assert.deepEqual(await F.all(page), was);
});
