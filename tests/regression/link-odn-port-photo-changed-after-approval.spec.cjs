/* Regression test (data links 34 and 46; the owner's gap 31, 25 Dec 2026). What the user saw: a power meter test approved by its witness, then the photo of a port changed or removed: nothing happened, and the
   approver's name stood under a photo they never saw. A changed reading took the approval off, as it should.
   Found: 2026-12-25. Fixed in: Beta 7.79 / 2.45.81.
   The rule: a port's photo changed or removed after the approval ends the test's approval (said) and the project's on-site approval, as a changed reading does. The owner's choice: a photo ADDED to a port that had
   none leaves both. Tested by stays; a witness typed by hand stays; Undo brings the photo and the witness back, not the project's approval.
   (Beta 7.80, the owner: a photo for each trial, always from the camera of a phone or tablet, a small icon in the form, the unit beside each number.)
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and photo is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-port-photo-changed-after-approval.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const P = 'DEMO METER', PH = 'A photo changed after the approval: it is taken off. Approve the test again.', RD = /The readings changed after the approval/, MARIA = ['Maria Demo', '2026-12-25', 1], NONE = [undefined, undefined, undefined];
const OPM = { ref: 3, t: { 1: [-19, null], 2: [-19.2, null] }, ph: { 1: 'opmpabc123def456', 2: 'opmpabc123def457' }, by: 'Juan Demo', byd: '2026-12-25', wit: 'Maria Demo', witd: '2026-12-25', witA: 1 };
const jpg = async (page, c) => Buffer.from(await page.evaluate((k) => { const v = document.createElement('canvas'); v.width = 600; v.height = 800; const g = v.getContext('2d'); g.fillStyle = k; g.fillRect(0, 0, 600, 800); return v.toDataURL('image/jpeg', 0.8).split(',')[1]; }, c), 'base64');
const state = (page) => page.evaluate((p) => { const V = window.__polecam, h = V.points.find((x) => x.poleId === 'DP-A3').opm[1]; return { w: [h.wit, h.witd, h.witA], by: h.by, ph: Object.keys(h.ph || {}), task: !!V.S.meta[p].approval }; }, P);
/** The approved test, opened; f(page, fr, said): what is done, then what the records say. */
async function on(dev, o, f) {
  const L = W.toApp(P); L.recs.find((r) => r.poleId === 'DP-A3').opm = { 1: { ...JSON.parse(JSON.stringify(OPM)), ...o } }; if (o && o.witA === null) delete L.recs.find((r) => r.poleId === 'DP-A3').opm[1].witA; const { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: { ...L.meta, approval: { n: 'Maria Demo', at: '2026-12-25T02:00:00Z' } } } } });
  try {
    const b = await jpg(page, '#234'); await page.evaluate(([s, ids]) => new Promise((res) => { const u = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), r = indexedDB.open('polecam'); r.onsuccess = () => { const x = r.result.transaction('photos', 'readwrite'), B = () => new Blob([u], { type: 'image/jpeg' }); ids.forEach((id) => x.objectStore('photos').put({ id, clean: B(), thumb: B() })); x.oncomplete = () => { r.result.close(); res(); }; }; }), [b.toString('base64'), Object.values(OPM.ph)]);
    await N.synced(page); const key = await page.evaluate(() => `${window.__polecam.points.find((x) => x.poleId === 'DP-A3').id}:1`); await page.evaluate((k) => window.__polecam.splice.open('', { test: k }), key); let fr = null; for (let i = 0; i < 100 && !fr; i++) { fr = page.frames().find((x) => /modules\/odn\/splice\.html/.test(x.url())) || null; if (!fr) await page.waitForTimeout(100); } await fr.waitForSelector('#olMap'); await page.waitForTimeout(400);
    await fr.evaluate(() => { window.__t = []; new MutationObserver(() => { const e = document.getElementById('toast'); if (!e.hidden) window.__t.push(e.textContent); }).observe(document.getElementById('toast'), { childList: true, subtree: true, characterData: true, attributes: true }); }); assert.deepEqual(await state(page), { w: o && o.witA === null ? ['Maria Demo', '2026-12-25', undefined] : MARIA, by: 'Juan Demo', ph: ['1', '2'], task: true });
    await f(page, fr, () => fr.evaluate(() => window.__t.join(' | ')), await jpg(page, '#623')); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
}
const pick = async (page, fr, sel, buf) => { const [fc] = await Promise.all([page.waitForEvent('filechooser'), fr.click(sel)]); await fc.setFiles({ name: 'meter.jpg', mimeType: 'image/jpeg', buffer: buf }); await page.waitForTimeout(700); await Q.saved(page, fr); };
const remove = async (page, fr, p) => { await fr.click(`.oph[data-p="${p}"]`); await fr.click('[data-act="ophdel"]'); await Q.saved(page, fr); };

test('the photo of a port changed: the approval of the test and of the project are off, and it is said; Tested by stays', { timeout: 200000 }, () => on(R.PHONE, null, async (page, fr, said, b) => {
  await fr.click('.oph[data-p="2"]'); await pick(page, fr, '[data-act="ophnew"]', b); assert.deepEqual(await state(page), { w: NONE, by: 'Juan Demo', ph: ['1', '2'], task: false }); assert.ok((await said()).includes(PH), await said()); await fr.click('[data-act="ophoff"]'); assert.equal(await fr.inputValue('[data-opm="wit"]'), '', 'the form too');
}));
test('removed: the same; Undo brings the photo and the witness back, not the project’s approval', { timeout: 200000 }, () => on(R.COMPUTER, null, async (page, fr, said) => {
  await remove(page, fr, 2); assert.deepEqual(await state(page), { w: NONE, by: 'Juan Demo', ph: ['1'], task: false }); assert.ok((await said()).includes(PH), await said());
  await fr.evaluate(() => window.AskPage.undo()); await Q.saved(page, fr); assert.deepEqual(await state(page), { w: MARIA, by: 'Juan Demo', ph: ['1', '2'], task: false });
}));
test('a photo added to a port that had none: both approvals stay, nothing said; a reading changed: off, with its own words', { timeout: 200000 }, () => on(R.TABLET, null, async (page, fr, said, b) => {
  await pick(page, fr, '.oph[data-p="3"]', b); assert.deepEqual(await state(page), { w: MARIA, by: 'Juan Demo', ph: ['1', '2', '3'], task: true }); assert.doesNotMatch(await said(), /approval/);
  await fr.fill('[data-opm="t.1.0"]', '20'); await fr.press('[data-opm="t.1.0"]', 'Enter'); await Q.saved(page, fr); assert.deepEqual(await state(page), { w: NONE, by: 'Juan Demo', ph: ['1', '2', '3'], task: false }); assert.match(await said(), RD); assert.ok(!(await said()).includes(PH));
}));
test('a witness typed by hand stays when a photo is removed', { timeout: 200000 }, () => on(R.COMPUTER, { witA: null }, async (page, fr, said) => {
  await remove(page, fr, 2); const s = await state(page); assert.deepEqual([s.w, s.ph], [['Maria Demo', '2026-12-25', undefined], ['1']]); assert.ok(!(await said()).includes(PH));
}));
