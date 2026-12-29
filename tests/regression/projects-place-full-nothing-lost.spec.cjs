/* Regression test (the owner's list of 29 Dec 2026, gap N4). What the user saw: many projects on the device, 30 cables drawn, all on the screen; once a minute "free some space" on a phone with 40 GB free; the next
   morning the 30 cables were gone. The details of all projects live in one text in localStorage, which stops at about 5 million characters whatever the device has.
   Found: 2026-12-28. Fixed in: Beta 7.83 / 2.45.85.
   The rule: when that text does not fit, all of it goes into the larger storage (packs, ~set:over) and is taken from there at the next start; localStorage keeps its last good text, never emptied. It fits again: kept
   there, and the safety copy goes. Both changed (an older version used in between): asked. Neither possible: said at once. Settings › Storage says how much of the place is used; from 80 % it is said once a day.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/projects-place-full-nothing-lost.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), W = require('./_odnnet.cjs'), P = 'DEMO ODN', B = 'DEMO BIG'; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/** The project, and another with much in its details; what the toast says is kept in __said after a reload too. */
async function open(o) {
  const L = W.toApp(P), e = await env.open({ dev: R.PHONE, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta }, [B]: { recs: R.poles(B, 2, { tag: 'big' }), meta: { mode: 'survey', purpose: 'As-plan', refNote: 'x'.repeat((o && o.big) || 60000) } } } });
  await e.page.addInitScript(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { const lim = +sessionStorage.getItem('demo.lim'); if (lim && /\.settings$/.test(k) && String(v).length > lim) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); return set.apply(this, arguments); };
    const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v) { if (sessionStorage.getItem('demo.nopacks') && this.name === 'packs') throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); return put.apply(this, arguments); };
    document.addEventListener('DOMContentLoaded', () => { const t = document.getElementById('toast'); if (t) new MutationObserver(() => { const s = t.textContent.trim(); if (s) window.__said.push(s); }).observe(t, { childList: true, characterData: true, subtree: true }); }); });
  await up(e.page); return e;
}
const up = async (page) => { await page.reload(); await ready(page); }, ready = async (page) => { await page.waitForFunction(() => window.__polecam && window.__polecam.points.length > 0 && document.getElementById('exportBtn'), null, { timeout: 60000 }); await page.waitForTimeout(900); };
/** From now on the text can only grow by so many characters. */
const full = (page, room) => page.evaluate((n) => { sessionStorage.setItem('demo.lim', String(localStorage.getItem("polecam.settings").length + n)); }, room || 40), free = (page) => page.evaluate(() => sessionStorage.removeItem('demo.lim'));
const draw = (page, n) => page.evaluate(([p, k]) => { const V = window.__polecam, m = V.S.meta[p]; for (let i = 0; i < k; i++) { m.fibers = [...m.fibers, { ...m.fibers[1], n: 5 + i, fid: `demo${5 + i}` }]; V.persist(); } }, [P, n]);
const now = (page) => page.evaluate(async (p) => { const V = window.__polecam, d = await new Promise((r) => { const q = indexedDB.open('polecam'); q.onsuccess = () => r(q.result); }), c = await new Promise((r) => { const q = d.transaction('packs').objectStore('packs').get('~set:over'); q.onsuccess = () => r(q.result); }); d.close(); return { screen: V.S.meta[p].fibers.length, kept: JSON.parse(localStorage.getItem('polecam.settings')).meta[p].fibers.length, copy: c ? JSON.parse(c.text).meta[p].fibers.length : 0 }; }, P);
const said = async (page) => (await R.said(page)).join('\n'), FULL = 'The place for cables and plans is full. Your work is kept in a safety copy on this device. Delete a project you no longer need: it stays 7 days in Recently deleted.';
const gauge = async (page) => { await R.closeAll(page); await page.evaluate(() => { document.getElementById('settingsBtn') ? document.getElementById('settingsBtn').click() : 0; document.getElementById('goStorage').click(); }); await page.waitForTimeout(900); return page.evaluate(() => (document.getElementById('placeInfo') || {}).textContent || ''); };

test('1, 2 and 6. full: 30 cables drawn are there after the app is closed; the gauge says it; with room again they are kept as usual and the safety copy goes', { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await open(); try {
    await full(page); await draw(page, 30); await page.waitForTimeout(900); assert.deepEqual(await now(page), { screen: 34, kept: 4, copy: 34 }); assert.ok((await said(page)).includes(FULL), await said(page)); assert.equal(await gauge(page), 'Cables, plans and settings: 100% of their place used, full: your last changes are in a safety copy.');
    await up(page); await page.waitForTimeout(1500); await ready(page); assert.equal((await now(page)).screen, 34, 'opened again: 34 cables'); assert.equal((await now(page)).kept, 4, 'the last good text is never emptied');
    await free(page); await page.evaluate(() => { const V = window.__polecam; V.S.textScale = 1.1; V.persist(); }); await page.waitForTimeout(700); assert.deepEqual(await now(page), { screen: 34, kept: 34, copy: 0 }); await up(page); assert.deepEqual(await now(page), { screen: 34, kept: 34, copy: 0 }); assert.match(await gauge(page), /^Cables, plans and settings: \d{1,2}% of their place used\.$/); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

for (const [b, n] of [['Take the ones kept apart', 34], ['Keep what is here now', 3]]) test(`3. both changed (an older version used in between): asked; “${b}”: ${n} cables`, { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await open(); try {
    await full(page); await draw(page, 30); await page.waitForTimeout(900); await page.goto(`${env.base}manifest.json`); await page.evaluate((p) => { const S = JSON.parse(localStorage.getItem('polecam.settings')); S.meta[p].fibers = S.meta[p].fibers.slice(0, 3); localStorage.setItem('polecam.settings', JSON.stringify(S)); }, P); await page.goto(`${env.base}index.html`);
    const a = await R.asked(page, 20000); assert.ok(a, 'asked'); assert.equal(a.t, 'Take back your last changes?'); assert.deepEqual(a.b, ['Keep what is here now', 'Take the ones kept apart']); await R.press(page, b); await page.waitForTimeout(1500); await ready(page); assert.equal((await now(page)).screen, n); await up(page); await page.waitForTimeout(1200); await ready(page); assert.equal((await now(page)).screen, n, 'and at the next start, with no question'); assert.equal(await R.asked(page, 600), null); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('4. the safety copy cannot be kept either: said', { timeout: 200000 }, async () => { const { page, ctx, errors } = await open(); try { await full(page); await page.evaluate(() => sessionStorage.setItem('demo.nopacks', '1')); await draw(page, 30); await page.waitForTimeout(900); assert.ok((await said(page)).includes('This phone did not keep your last changes. Keep the app open, and share this project now.'), await said(page)); assert.equal((await now(page)).screen, 34); assert.deepEqual(errors, []); } finally { await ctx.close(); } });

test('5 and 7. not full: the same text in the same place, no safety copy; a project deleted while it is full is in Recently deleted after a reload', { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await open(); try {
    const t0 = await page.evaluate(() => localStorage.getItem('polecam.settings')); await up(page); assert.equal(await page.evaluate(() => localStorage.getItem('polecam.settings')), t0, 'a start changes nothing'); assert.equal((await now(page)).copy, 0);
    await full(page); await draw(page, 30); await page.waitForTimeout(700); await R.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(500); await R.tapDelete(page, B); await R.asked(page); await R.press(page, 'Delete'); await page.waitForFunction((b) => !window.__polecam.S.projects.includes(b), B, { timeout: 30000 }); await page.waitForTimeout(900); await up(page); await page.waitForTimeout(1200); await ready(page);
    assert.deepEqual(await page.evaluate(() => [(window.__polecam.S.bin || []).map((x) => x.name), window.__polecam.S.projects]), [[B], [P]]); assert.equal((await now(page)).screen, 34); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('6. from 80 % it is said, once a day', { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await open({ big: 4290000 }); try { const say = /Cables and plans: 8[23]% of their place is used\. See Settings › Storage\./, n = async () => (await R.said(page)).filter((x) => say.test(x)).length; await page.evaluate(() => { const V = window.__polecam; assert_day(V); function assert_day(v) { if (v.S.ovDay !== new Date().toDateString()) throw new Error('not said at the start'); } delete V.S.ovDay; /* (as on another day) */ V.persist(); }); await page.waitForTimeout(600); assert.equal(await n(), 1, await said(page)); await up(page); await page.evaluate(() => { const V = window.__polecam; V.S.textScale = 1; V.persist(); }); await page.waitForTimeout(600); assert.equal(await n(), 0, 'not again on that day'); assert.match(await gauge(page), /^Cables, plans and settings: 8[23]% of their place used\.$/); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
