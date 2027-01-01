/* Regression test (data links 18 and 46; the owner's gap 30, 25 Dec 2026). What the user saw: a project with a power meter test and its photos came to a phone that had it already, and was kept beside it (Keep
   both). In the copy the readings were there, but each port's photo was an empty square, "not on this device", although it was on the phone.
   Found: 2026-12-25. Fixed in: Beta 7.79 / 2.45.81.
   The rule: a copy's port photos have ids of their own that still say what they are (opmp…), and show. A copy made on beta 7.78, whose ids lost that start, shows them too, with nothing in it rewritten. The two
   projects never share a photo. The splicing page opens the photos of the power meter tests of its own project, and no other.
   (Beta 7.80, the owner: a photo for each trial, always from the camera of a phone or tablet, a small icon in the form, the unit beside each number.)
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and photo is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-port-photo-in-a-kept-copy.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const P = 'DEMO METER', COPY = 'DEMO METER (from Juan)', OLD = 'my31xcx009kyvpi';
const jpg = async (page) => Buffer.from(await page.evaluate(() => { const v = document.createElement('canvas'); v.width = 600; v.height = 800; const g = v.getContext('2d'); g.fillStyle = '#234'; g.fillRect(0, 0, 600, 800); g.fillStyle = '#cfe8cf'; g.fillRect(120, 160, 360, 240); return v.toDataURL('image/jpeg', 0.8).split(',')[1]; }), 'base64');
/** The power meter test of a project, as its records keep it, and the pole's id. */
const opm = (page, n) => page.evaluate((p) => { const r = window.__polecam.points.find((x) => x.project === p && x.poleId === 'DP-A3'); return { id: r.id, h: r.opm ? JSON.parse(JSON.stringify(r.opm[1])) : null }; }, n);
const stored = (page, pid) => page.evaluate((x) => new Promise((res) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const g = r.result.transaction('photos').objectStore('photos').get(x); g.onsuccess = () => { r.result.close(); res(!!(g.result && g.result.clean)); }; }; }), pid);
/** That test opened from its pole in the project named: { fr, port 1's picture (its src's start, or ''), the line over the ports }. */
async function testOf(page, n) {
  await R.openProject(page, n); await N.synced(page); const { id } = await opm(page, n); await page.evaluate((k) => window.__polecam.splice.open('', { test: k }), `${id}:1`); let fr = null; for (let i = 0; i < 100 && !fr; i++) { fr = page.frames().find((f) => /modules\/odn\/splice\.html/.test(f.url())) || null; if (!fr) await page.waitForTimeout(100); }
  await fr.waitForSelector('#olMap'); await page.waitForTimeout(700); return { fr, src: await seen(fr), say: (await fr.textContent('#olSay')).trim() };
}
/** Port 1's photo seen large (its src's start, or ''). */
async function seen(fr) { if (!await fr.$('.oph.has[data-p="1"]')) return 'no picture'; await fr.click('.oph[data-p="1"]'); await fr.page().waitForTimeout(500); const s = await fr.evaluate(() => (document.querySelector('.ovi img').getAttribute('src') || '').slice(0, 10)); await fr.click('[data-act="ophoff"]'); return s; }
const shut = async (page, fr) => { await fr.click('.dlg .x'); await page.waitForSelector('#spliceSheet', { state: 'hidden' }); await page.waitForTimeout(500); }, SHOWN = 'data:image', LINE = '1 of 16 ports read · 1 with a photo';
let FILE = '', ID = '';
/** Juan's project with one reading and one photo, sent whole. */
async function sent() {
  if (FILE) return; const L = W.toApp(P), A = await env.open({ dev: R.TABLET, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } }); try {
    const a = await jpg(A.page), { fr } = await testOf(A.page, P); await fr.fill('[data-opm="ref"]', '3'); await fr.press('[data-opm="ref"]', 'Enter'); await fr.fill('[data-opm="t.1.0"]', '19'); await fr.press('[data-opm="t.1.0"]', 'Enter');
    const [fc] = await Promise.all([A.page.waitForEvent('filechooser'), fr.click('.oph[data-p="1"]')]); await fc.setFiles({ name: 'meter.jpg', mimeType: 'image/jpeg', buffer: a }); await fr.waitForSelector('.oph.has[data-p="1"]'); await shut(A.page, fr); ID = (await opm(A.page, P)).h.ph[1]; assert.match(ID, /^opmp/); FILE = await R.share(env, A.page, P, 'kept.zip'); assert.deepEqual(A.errors, []);
  } finally { await A.ctx.close(); }
}

test('Keep both: the photo has an id of its own, still told by its start, and shows; removed there, the first project keeps its own', { timeout: 300000 }, async () => {
  await sent(); const B = await env.open({ dev: R.PHONE, user: R.MARIA, projects: {} }), { page } = B; try {
    await R.openWith(page, FILE, 'Open'); await R.openWith(page, FILE, 'Keep both'); const c = await opm(page, COPY), pid = c.h.ph[1]; assert.deepEqual([c.h.ref, c.h.t], [3, { 1: [-19, null] }]); assert.notEqual(pid, ID); assert.equal(await stored(page, pid), true); let t = await testOf(page, COPY); assert.deepEqual([t.src, t.say], [SHOWN, LINE], 'the copy shows its photo'); assert.match(pid, /^opmp/, 'still told by its start');
    /* apart: removed in the copy */ await t.fr.click('.oph[data-p="1"]'); await t.fr.click('[data-act="ophdel"]'); await Q.saved(page, t.fr); await shut(page, t.fr); assert.equal((await opm(page, COPY)).h.ph, undefined); assert.equal(await stored(page, pid), false); assert.equal(await stored(page, ID), true, 'the first project’s own'); t = await testOf(page, P); assert.deepEqual([t.src, t.say], [SHOWN, LINE]); await shut(page, t.fr); assert.deepEqual(B.errors, []);
  } finally { await B.ctx.close(); }
});

test('Open on a phone without it, and Replace: the id as sent, and the photo shows', { timeout: 300000 }, async () => {
  await sent(); const B = await env.open({ dev: R.PHONE, user: R.MARIA, projects: {} }), { page } = B; try {
    for (const how of ['Open', 'Replace']) { await R.openWith(page, FILE, how, ['Replace']); assert.equal((await opm(page, P)).h.ph[1], ID, how); const t = await testOf(page, P); assert.deepEqual([t.src, t.say], [SHOWN, LINE], how); await shut(page, t.fr); } assert.deepEqual(B.errors, []);
  } finally { await B.ctx.close(); }
});

test('a copy made on beta 7.78 (an id with nothing in front): it shows, and is not rewritten; no other photo opens', { timeout: 300000 }, async () => {
  await sent(); const B = await env.open({ dev: R.COMPUTER, user: R.MARIA, projects: {} }), { page } = B; try {
    await R.openWith(page, FILE, 'Open'); await page.evaluate(([o, a]) => new Promise((res) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, x = d.transaction(['photos', 'points'], 'readwrite'), g = x.objectStore('photos').get(o); g.onsuccess = () => { [a, 'myotherphoto1', 'opmpother12345'].forEach((id) => x.objectStore('photos').put({ ...g.result, id })); }; const p = window.__polecam.points.find((q) => q.poleId === 'DP-A3'); p.opm[1].ph[1] = a; x.objectStore('points').put(JSON.parse(JSON.stringify(p))); x.oncomplete = () => { d.close(); res(); }; }; }), [ID, OLD]);
    const t = await testOf(page, P); assert.deepEqual([t.src, t.say], [SHOWN, LINE]); const H = await page.evaluate(async ([a]) => { const h = window.__spliceHost, n = async (f, id) => String(await h[f](id)).slice(0, 10); return { mine: await n('opmSrc', a), other: await n('opmSrc', 'myotherphoto1'), away: await n('opmSrc', 'opmpother12345'), spl: [await n('photo', a), await n('photo', 'myotherphoto1'), await n('photo', 'opmpother12345')] }; }, [OLD]); assert.deepEqual(H, { mine: SHOWN, other: '', away: '', spl: ['', '', ''] }, 'only the photos of this project’s tests'); await shut(page, t.fr); assert.equal((await opm(page, P)).h.ph[1], OLD, 'nothing rewritten'); assert.deepEqual(B.errors, []);
  } finally { await B.ctx.close(); }
});
