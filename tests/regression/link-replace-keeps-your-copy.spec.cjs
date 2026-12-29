/* Regression test (data link 18; the owner's list of 29 Dec 2026, gap N1). What the user saw: a colleague's copy of a project taken with Replace on a phone that was almost full: "The quota has been exceeded.", a few of
   the colleague's records there, none of the user's own, and nothing in Recently deleted.
   Found: 2026-12-28. Fixed in: Beta 7.83 / 2.45.85.
   The rule: Replace reads the whole file first, keeps this device's copy in Recently deleted, and only then takes it away. When the new copy is not whole in the storage, this device's is put back exactly as it was, also
   after the app was closed halfway; when even that is not possible it is in Recently deleted, whole. A Replace that worked leaves one line, "Replaced today" (the newest only). Keep both keeps nothing there.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-replace-keeps-your-copy.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
const R = require('./_app.cjs'), W = require('./_odnnet.cjs'), G = require('./_odnkml.cjs'), P = 'DEMO ODN'; let env = null, FILE = '';
/** The made-up network with a remark on each of its 18 records; mine: 3 of its 4 cables. */
const proj = (w) => { const L = W.toApp(P); L.recs.forEach((r, i) => { r.remarks = `${w} ${i}`; }); if (w === 'mine') L.meta.fibers = L.meta.fibers.slice(0, 3); return { [P]: { recs: L.recs, meta: { ...L.meta, contractor: `DEMO ${w.toUpperCase()}` } } }; };
const PH = ['a3', 'a6', 'b3'].map((x) => W.toApp(P).id(x));
before(async () => { env = await R.start(); const A = await env.open({ dev: R.COMPUTER, user: R.MARIA, project: P, projects: proj('file'), photos: PH }); FILE = await R.share(env, A.page, P, 'DEMO_ODN.zip'); await A.ctx.close(); }); after(async () => { if (env) await env.stop(); });
/** What is really kept: the records in the device's storage by their remark, the cables in the settings text, the lines of Recently deleted. */
const kept = (page) => page.evaluate(async (n) => {
  const d = await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }), all = (s) => new Promise((res) => { const q = d.transaction(s).objectStore(s).getAll(); q.onsuccess = () => res(q.result); }), L = (await all('points')).filter((p) => p.project === n), ph = (await all('photos')).length, packs = (await all('packs')).map((x) => x.k); d.close();
  const S = JSON.parse(localStorage.getItem('polecam.settings')), m = S.meta[n] || {}; return { mine: L.filter((p) => /^mine/.test(p.remarks)).length, file: L.filter((p) => /^file/.test(p.remarks)).length, cables: (m.fibers || []).length, who: m.contractor || '', projects: S.projects.filter((x) => x === n).length, bin: (S.bin || []).filter((x) => x.name === n).map((x) => x.records), under: !!S.repl, ph, binFiles: packs.filter((k) => /^~bin:/.test(k)).length, ref: !!(S.refs || {})[n] && packs.includes(`~ref:${S.refs[n].id}`) };
}, P);
/** A write that fails: store, and (o) only a record whose remarks fit o.re, from the o.from-th such write on, one (o.one) or all after it; o.hang: it never answers. */
const failing = (page, o) => page.evaluate((q) => {
  const put = window.__put = window.__put || IDBObjectStore.prototype.put; let n = 0; IDBObjectStore.prototype.put = function (v) {
    const hit = this.name === q.store && (!q.re || new RegExp(q.re).test(String(v && v.remarks))); if (hit) n++; if (!hit || n < q.from || (q.one && n > q.from)) return put.apply(this, arguments);
    if (q.hang) { const s = this, spin = () => { const r = s.get('~none'); r.onsuccess = () => spin(); }; spin(); return {}; } throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); }; }, { from: 1, ...o });
const works = (page) => page.evaluate(() => { IDBObjectStore.prototype.put = window.__put; });
const juan = (o) => env.open({ dev: R.PHONE, user: R.JUAN, project: P, projects: proj('mine'), photos: PH, ...o }), replace = async (page, file) => { await R.offer(page, file || FILE); await R.press(page, 'Replace'); await R.settled(page); }, said = async (page) => (await R.said(page)).join('\n');
const MINE = { mine: 18, file: 0, cables: 3, who: 'DEMO MINE', projects: 1 }, few = (k) => ({ mine: k.mine, file: k.file, cables: k.cables, who: k.who, projects: k.projects });
/** Recently deleted, as the list shows it. */
const list = async (page) => { await R.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(500); if (await page.evaluate(() => document.getElementById('binRowBox').hidden)) return []; await page.click('#binRow'); await page.waitForTimeout(400); return page.evaluate(() => [...document.querySelectorAll('#binList .binrow')].map((r) => `${r.querySelector('b').textContent} | ${r.querySelector('.bn').textContent} | ${r.querySelector('.bw').textContent.split(' · ')[0]}`)); };

test('1 and 7. a record of the file cannot be written: mine is back, exactly, its reference KMZ too', { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await juan(); try {
    await G.load(page, G.kml(), 'DEMO REF.kml'); const meta = await R.metaOf(page, P), recs = await R.recsOf(page, P), k0 = await kept(page); assert.equal(k0.ref, true); await failing(page, { store: 'points', re: '^file', from: 6, one: true }); await replace(page);
    const k = await kept(page); assert.deepEqual(few(k), MINE); assert.ok((await said(page)).includes(`The new copy did not fit or could not be read. Your “${P}” is back as it was.`), await said(page)); assert.deepEqual(await R.recsOf(page, P), recs); const m = await R.metaOf(page, P); assert.deepEqual(m, meta, 'its details, word for word'); assert.equal(k.ref, true, 'its reference KMZ'); assert.equal(k.ph, k0.ph, 'its photos'); assert.equal(k.under, false); assert.deepEqual(k.bin, [], 'nothing left in Recently deleted'); assert.equal(k.binFiles, 0); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('2. a photo of the file is damaged: nothing is touched', { timeout: 200000 }, async () => {
  const F = R.zipFiles(fs.readFileSync(FILE)), name = [...F.keys()].find((n) => /^photos\/.*\.jpg$/.test(n)); assert.ok(name, 'the file has a photo'); F.set(name, Buffer.from('not a picture')); const bad = env.tmp('DEMO_BAD.zip'); fs.writeFileSync(bad, R.zipOf(F));
  const { page, ctx, errors } = await juan(); try { const recs = await R.recsOf(page, P); await replace(page, bad); assert.ok((await said(page)).includes(`The file is damaged or not whole. Your “${P}” is unchanged. Ask for the file again.`), await said(page)); const k = await kept(page); assert.deepEqual(few(k), MINE); assert.deepEqual([k.bin, k.binFiles, k.under], [[], 0, false]); assert.deepEqual(await R.recsOf(page, P), recs); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});

test('3. no room for the safety copy: it stops before anything is taken away', { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await juan(); try { await failing(page, { store: 'packs' }); await replace(page); assert.ok((await said(page)).includes(`There isn’t room to replace “${P}” safely. Your copy is unchanged. Free some space, then open the file again.`), await said(page)); const k = await kept(page); assert.deepEqual(few(k), MINE); assert.deepEqual([k.bin, k.under], [[], false]); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});

test('4. the app closed halfway: mine is back when it opens again, and it is said', { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await juan(); try {
    const recs = await R.recsOf(page, P); await failing(page, { store: 'points', re: '^file', from: 6, hang: true }); await R.offer(page, FILE); await R.press(page, 'Replace'); await page.waitForFunction(() => window.__polecam.points.filter((p) => /^file/.test(p.remarks)).length >= 5, null, { timeout: 30000, polling: 200 });
    await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const t = document.getElementById('toast'); if (t) new MutationObserver(() => { const s = t.textContent.trim(); if (s) window.__said.push(s); }).observe(t, { childList: true, characterData: true, subtree: true }); }); }); await page.reload(); await page.waitForFunction(() => !!window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); await page.waitForTimeout(2500); await R.settled(page);
    const k = await kept(page); assert.deepEqual(few(k), MINE); assert.deepEqual([k.under, k.bin], [false, []]); assert.ok((await said(page)).includes(`Replacing “${P}” was cut short: your copy is back as it was.`), await said(page)); assert.deepEqual(await R.recsOf(page, P), recs); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('5. mine cannot be put back either: it is in Recently deleted, whole; Restore brings it back', { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await juan(); try {
    const recs = await R.recsOf(page, P); await failing(page, { store: 'points', from: 6 }); await replace(page); assert.ok((await said(page)).includes(`The new copy did not fit. Your “${P}” is in Recently deleted: free some space, then restore it.`), await said(page)); let k = await kept(page); assert.deepEqual([k.bin, k.under, k.projects, k.mine + k.file], [[18], false, 0, 0], 'no half of it is left');
    await works(page); await list(page); await page.evaluate(() => document.querySelector('#binList .binrow button').click()); await page.waitForFunction((n) => window.__polecam.S.projects.includes(n), P, { timeout: 30000 }); await R.settled(page); k = await kept(page); assert.deepEqual(few(k), MINE); assert.deepEqual(await R.recsOf(page, P), recs); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('6 and 8. it works: the file’s project, one line “Replaced today”, the newest only; Keep both: no line', { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await juan(); try {
    await replace(page); let k = await kept(page); assert.deepEqual(few(k), { mine: 0, file: 18, cables: 4, who: 'DEMO FILE', projects: 1 }); assert.equal(k.under, false); assert.deepEqual(await list(page), [`${P} | 18 records | Replaced today`]);
    await replace(page); assert.deepEqual(await list(page), [`${P} | 18 records | Replaced today`], 'the newest only'); k = await kept(page); assert.equal(k.binFiles, 1); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
  const B = await juan(); try { await R.offer(B.page, FILE); await R.press(B.page, 'Keep both'); await R.settled(B.page); assert.equal((await R.projects(B.page)).length, 2); assert.deepEqual(await list(B.page), []); assert.deepEqual(few(await kept(B.page)), MINE); assert.deepEqual(B.errors, []); } finally { await B.ctx.close(); }
});
