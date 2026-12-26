/* Regression test. What the user saw (Found: 2026-12-15 (second interface review)): Delete removed a project, its records and photos at once (no PIN
   since 7.17), and the question said "… photos and offline maps are removed from this phone. … This can't be undone.": one wrong tap lost a day's survey.
   Fixed in: Beta 7.59 / 2.45.60: Delete (the project's card, Project details, the ⋯ menu) asks "Delete “<name>”?" / "It moves to Recently deleted
   for 7 days, then it's removed from this phone." (a shared project: "Teammates keep their own copy."), Keep or Delete, no PIN. The project's
   whole-project file (the file Share and backups use) is kept on the phone before anything is deleted; a bar says "Deleted “<name>”" with Undo.
   Projects › Recently deleted lists each one (its records, when it is removed for good) with Restore, and Empty now. A restore brings back its
   records, photos, Drawing edits, splicing details and CEF plans as they were, its folder and its share numbers; a project of that name on the
   phone again: Replace / Keep both / Cancel. After 7 days the copy is removed for good. No room to keep it: asked to delete it for good (Keep keeps it).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up.
   Run: node --test tests/regression/recently-deleted.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs');

let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const NAME = 'DEMO KEPT SURVEY', NAME2 = 'DEMO OTHER SURVEY', T0 = R.T0;
const RECS = R.poles(NAME, 6, { tag: 'rd26rec' }), RECS2 = R.poles(NAME2, 2, { tag: 'rd26two', first: 9201 });
const PH2 = 'rd26pho0000001', NOTE_PH = 'drwnDEMO0000009', SPL_PH = 'splpDEMO0000009', CEF_PH = 'cefpDEMO0000009';
RECS[0].photos = [{ pid: RECS[0].id, label: 'Photo' }, { pid: PH2, label: 'Side' }];
const IDS = RECS.map((r) => r.id);
const META = { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: R.row(RECS), linksAt: T0, cables24: true,
  splice2: { v: 2, A: { started: true, start: IDS[0], photos: { p1: [{ id: SPL_PH }] } }, D: { rec: { [IDS[1]]: { poleId: 'CC-9102' } } }, E: {}, title: { note: 'DEMO NOTE' }, set: { tube: 'lowest' }, at: T0, by: R.JUAN.name, o: 'juan', made: T0 },
  cef: { plans: [{ id: 'cefDEMO9', pin: IDS[0], sk: { site: { name: 'DEMO SITE' }, els: [{ id: 'e1', k: 'rack', x: 10, y: 20 }], runs: [], photos: [{ id: CEF_PH }] }, at: T0, by: R.JUAN.name, o: 'juan', made: T0 }], gone: {} },
  mvPin: { [`lbl:${IDS[1]}`]: { dx: 12, dy: -6 } }, mvStyle: { [`lbl:${IDS[2]}`]: { color: '#c62828' } }, mvHide: { [`num:${IDS[3]}`]: 1 },
  drwNotes: [{ id: 'ntDEMO09', at: [500010, 785020], text: 'DEMO NOTE ON THE PLAN', photo: { pid: NOTE_PH } }] };
const PIDS = [...IDS, PH2, NOTE_PH, SPL_PH, CEF_PH];

async function phone(o) {
  const p = await R.open(env, { dev: (o && o.dev) || R.PHONE, projects: { [NAME]: { recs: RECS, meta: { ...META, ...((o && o.meta) || {}) } }, [NAME2]: { recs: RECS2 } }, project: NAME, photos: PIDS, settings: (o && o.settings) || null });
  await p.page.evaluate(() => { window.__pinAsked = []; const pb = document.getElementById('pinBox'); new MutationObserver(() => { if (!pb.hidden) window.__pinAsked.push(document.getElementById('pinTitle').textContent); }).observe(pb, { attributes: true, attributeFilter: ['hidden'] }); });
  return p;
}
async function until(page, fn, arg, s) { for (let i = 0; i < (s || 20) * 5; i++) { if (await page.evaluate(fn, arg)) return; await page.waitForTimeout(200); } throw new Error(`not so after ${s || 20} s: ${fn}`); }
/** A stored photo's bytes as a short word ('': not on the phone). */
const phOf = (page, pids) => page.evaluate(async (L) => {
  const d = await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }), out = {};
  for (const pid of L) { const rec = await new Promise((res) => { const q = d.transaction('photos').objectStore('photos').get(pid); q.onsuccess = () => res(q.result); q.onerror = () => res(null); });
    if (!rec || !rec.clean) { out[pid] = ''; continue; } const u = new Uint8Array(rec.clean.__ab ? rec.clean.__ab : await rec.clean.arrayBuffer()); let h = 0; for (let i = 0; i < u.length; i++) h = (Math.imul(h, 31) + u[i]) | 0; out[pid] = `${u.length}:${h >>> 0}`; }
  d.close(); return out;
}, pids);
const binKeys = (page) => page.evaluate(async () => { const d = await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); const k = await new Promise((res) => { const q = d.transaction('packs').objectStore('packs').getAllKeys(); q.onsuccess = () => res(q.result.map(String)); }); d.close(); return k.filter((x) => x.startsWith('~bin:')); });
/** The project as this phone has it: its records, its details (what Delete removes and a restore must bring back), its photos. */
async function stateOf(page, n) { const meta = await R.metaOf(page, n); if (meta) delete meta.cid; /* (the credits' project key: made by its first file, a share, a backup or this copy) */ return { recs: await R.recsOf(page, n), meta, photos: await phOf(page, PIDS) }; }
async function projectsScreen(page) { await R.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(600); }
/* (beta 7.80, interface fix 13, changed on purpose: one Delete for a project) the card's Delete is R.tapDelete: its ⋯ More › Delete task…; the button in Project details is not shown any more */
/** Projects › the open project's card › Delete › Delete: kept in Recently deleted. */
async function deleteIt(page, n) {
  await projectsScreen(page); await R.tapDelete(page, n); const q = await R.asked(page); await R.press(page, 'Delete');
  await until(page, (x) => !window.__polecam.S.projects.includes(x) && !document.getElementById('binBar').hidden, n, 30); return q;
}
const binShown = (page) => page.evaluate(() => [...document.querySelectorAll('#binList .binrow')].map((r) => ({ name: r.querySelector('b').textContent, n: r.querySelector('.bn').textContent, when: r.querySelector('.bw').textContent, btn: r.querySelector('button').textContent })));
async function binScreen(page) { await projectsScreen(page); await page.click('#binRow'); await until(page, () => !document.getElementById('binSheet').hidden, null, 10); await page.waitForTimeout(400); }
const D = '(?:\\w{3} \\d{1,2}, \\d{4}|\\d{1,2} \\w{3} \\d{4})'; // (a date as the phone writes it)
const TEXT = 'It moves to Recently deleted for 7 days, then it\'s removed from this phone.', TEXTC = TEXT.replace('phone', 'computer'); // ((beta 7.68, changed on purpose) on a computer the app says "this computer")

test('Delete from the project card, from Project details and from the ⋯ menu: each asks with the new words (Keep, Delete in red), no PIN', async () => {
  const { ctx, page, errors } = await phone({ dev: R.COMPUTER });
  try {
    await projectsScreen(page); await R.tapDelete(page, NAME);
    const q = await R.asked(page);
    assert.deepEqual(q && [q.t, q.x, q.b], [`Delete “${NAME}”?`, TEXTC, ['Keep', 'Delete']]);
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('#askBox .row button')].find((b) => b.textContent === 'Delete').classList.contains('danger')), true, 'Delete in the danger style');
    await R.press(page, 'Keep'); assert.ok((await R.projects(page)).includes(NAME), 'Keep: kept');
    // Project details
    await page.evaluate(() => document.getElementById('delProject').click()); await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(() => [document.getElementById('delProjConfirm').hidden, document.getElementById('delProjText').textContent, document.getElementById('delProjYes').textContent]), [false, `Delete “${NAME}”? ${TEXTC}`, 'Delete']);
    await page.evaluate(() => document.getElementById('delProjNo').click());
    // the ⋯ menu of the project pane (a computer)
    await R.closeAll(page);
    await page.hover(`#ppRows .pp-row[data-name="${NAME2}"]`); await page.click(`#ppRows .pp-row[data-name="${NAME2}"] .pp-more`); await page.waitForTimeout(150); await page.click('#ppMenu button:text-is("Delete…")');
    const q2 = await R.asked(page);
    assert.deepEqual(q2 && [q2.t, q2.x, q2.b], [`Delete “${NAME2}”?`, TEXTC, ['Keep', 'Delete']]);
    await R.press(page, 'Keep');
    assert.deepEqual(await R.projects(page), [NAME2, NAME].sort());
    assert.deepEqual(await page.evaluate(() => window.__pinAsked), [], 'no PIN asked');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('after Delete the project is gone (records, photos, the list); Undo brings it back whole: the same records, photos, Drawing edits, splicing details and CEF plans', async () => {
  const { ctx, page, errors } = await phone();
  try {
    const was = await stateOf(page, NAME);
    assert.ok(Object.values(was.photos).every(Boolean), 'every photo is on the phone');
    await deleteIt(page, NAME);
    assert.equal(await page.evaluate(() => document.getElementById('binBarText').textContent), `Deleted “${NAME}”`);
    assert.equal(await page.evaluate((n) => window.__polecam.points.filter((p) => p.project === n).length, NAME), 0, 'its records gone');
    assert.equal(await R.metaOf(page, NAME), null, 'its details gone');
    assert.deepEqual(Object.values(await phOf(page, PIDS)).filter(Boolean), [], 'its photos gone');
    assert.equal((await binKeys(page)).length, 1, 'its copy kept');
    await page.click('#binUndo');
    await until(page, (n) => window.__polecam.S.projects.includes(n) && window.__polecam.points.filter((p) => p.project === n).length === 6, NAME, 30);
    assert.deepEqual(await stateOf(page, NAME), was, 'Undo: the project as it was');
    assert.equal(await page.evaluate(() => window.__polecam.S.project), NAME);
    assert.deepEqual(await binKeys(page), [], 'the copy goes once restored');
    assert.ok((await R.said(page)).includes(`Restored “${NAME}”`));
    assert.equal(await page.evaluate(() => document.getElementById('binRowBox').hidden), true, 'nothing in Recently deleted');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('Recently deleted lists it with the day it is removed for good; Restore after a reload brings it back whole', async () => {
  const { ctx, page, errors } = await phone();
  try {
    const was = await stateOf(page, NAME);
    await deleteIt(page, NAME);
    await page.waitForTimeout(6500); assert.equal(await page.evaluate(() => document.getElementById('binBar').hidden), true, 'the bar goes after 6 seconds');
    await page.reload(); await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn'), null, { timeout: 60000 }); await page.waitForTimeout(1500);
    await page.evaluate(() => { window.__said = []; const t = document.getElementById('toast'); new MutationObserver(() => { const s = t.textContent.trim(); if (s) window.__said.push(s); }).observe(t, { childList: true, characterData: true, subtree: true }); });
    assert.ok(!(await R.projects(page)).includes(NAME), 'still deleted after a reload');
    await projectsScreen(page);
    assert.deepEqual(await page.evaluate(() => [document.getElementById('binRowBox').hidden, document.getElementById('binRowT').textContent, document.querySelector('#binRow .t > span').textContent]), [false, 'Recently deleted · 1', 'Restore within 7 days']);
    await page.click('#binRow'); await until(page, () => !document.getElementById('binSheet').hidden, null, 10); await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => document.getElementById('binHint').textContent), 'Projects stay here for 7 days, then they\'re removed for good.');
    const L = await binShown(page);
    assert.equal(L.length, 1); assert.deepEqual([L[0].name, L[0].n, L[0].btn], [NAME, '6 records', 'Restore']);
    assert.match(L[0].when, new RegExp(`^Deleted today · removed for good on ${D}$`));
    const end = await page.evaluate(() => { const x = window.__polecam.bin.list()[0]; return new Date(Date.parse(x.deletedAt) + 7 * 86400000).toDateString(); });
    assert.equal(await page.evaluate(() => new Date(Date.parse(document.querySelector('#binList .bw').textContent.replace(/^.* on /, ''))).toDateString()), end, 'removed for good 7 days after');
    await page.click('#binList .binrow button');
    await until(page, (n) => window.__polecam.points.filter((p) => p.project === n).length === 6, NAME, 30);
    assert.deepEqual(await stateOf(page, NAME), was, 'Restore: the project as it was');
    assert.deepEqual(await binShown(page), []); assert.deepEqual(await binKeys(page), []);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('restoring when the name has been used again offers Replace / Keep both / Cancel', async () => {
  const { ctx, page, errors } = await phone();
  try {
    await deleteIt(page, NAME);
    await page.evaluate((n) => { const S = window.__polecam.S; S.projects.push(n); S.meta[n] = { mode: 'survey', purpose: 'As-plan' }; window.__polecam.persist(); }, NAME); // (a new project of that name)
    await binScreen(page); await page.click('#binList .binrow button');
    const q = await R.asked(page);
    assert.equal(q.t, `${NAME} is already on this phone`); assert.deepEqual(q.b, ['Cancel', 'Keep both', 'Replace']);
    assert.match(q.x, /^From Recently deleted\nDeleted /);
    await R.press(page, 'Cancel'); await page.waitForTimeout(400);
    assert.equal((await binShown(page)).length, 1, 'Cancel: still in Recently deleted');
    assert.equal(await page.evaluate((n) => window.__polecam.points.filter((p) => p.project === n).length, NAME), 0, 'Cancel: nothing changes');
    await page.click('#binList .binrow button'); await R.asked(page); await R.press(page, 'Keep both');
    const both = `${NAME} (from Recently deleted)`;
    await until(page, (n) => window.__polecam.points.filter((p) => p.project === n).length === 6, both, 30);
    assert.deepEqual((await R.projects(page)).filter((x) => x.startsWith(NAME)), [NAME, both]);
    assert.deepEqual(await binKeys(page), []);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('Empty now removes it and its stored copy; a copy older than 7 days is gone after a reload', async () => {
  const { ctx, page, errors } = await phone();
  try {
    await deleteIt(page, NAME);
    await binScreen(page); await page.click('#binEmpty');
    const q = await R.asked(page);
    assert.deepEqual([q.t, q.x, q.b], ['Remove 1 project for good?', 'This frees the space now. It can\'t be undone.', ['Cancel', 'Remove for good']]);
    await R.press(page, 'Remove for good'); await until(page, () => !window.__polecam.bin.list().length, null, 10);
    assert.deepEqual(await binKeys(page), [], 'its copy removed'); assert.deepEqual(await binShown(page), []);
    assert.ok((await R.said(page)).includes('Removed for good'));
    // another one, its day set back 8 days: gone at the next start
    await deleteIt(page, NAME2);
    assert.equal((await binKeys(page)).length, 1);
    await page.evaluate(() => { const S = window.__polecam.S; S.bin = S.bin.map((x) => ({ ...x, deletedAt: new Date(Date.now() - 8 * 86400000).toISOString() })); window.__polecam.persist(); });
    await page.reload(); await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn'), null, { timeout: 60000 }); await page.waitForTimeout(2000);
    assert.deepEqual(await page.evaluate(() => window.__polecam.bin.list()), [], 'older than 7 days: removed for good');
    assert.deepEqual(await binKeys(page), []);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a shared project\'s question says teammates keep their own copy; a restore puts back its share numbers and its folder', async () => {
  const shares = { n: 2, at: T0, full: true };
  const { ctx, page, errors } = await phone({ meta: { shares, folder: 'pfDEMO01' }, settings: { projFolders: [{ id: 'pfDEMO01', name: 'DEMO FOLDER', parent: '', open: true }] } });
  try {
    const q = await deleteIt(page, NAME);
    assert.equal(q.x, `${TEXT} Teammates keep their own copy.`);
    await page.click('#binUndo');
    await until(page, (n) => window.__polecam.points.filter((p) => p.project === n).length === 6, NAME, 30);
    const m = await R.metaOf(page, NAME);
    assert.deepEqual([m.shares, m.folder], [shares, 'pfDEMO01'], 'its share numbers and its folder back');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('when keeping the copy fails (no room), it asks to delete for good: Keep keeps the project, Delete for good deletes it with no copy', async () => {
  const { ctx, page, errors } = await phone();
  try {
    await page.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v, k) { if (v && typeof v.k === 'string' && v.k.startsWith('~bin:')) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); return put.call(this, v, k); }; }); // (the phone's storage full)
    await projectsScreen(page); await R.tapDelete(page, NAME); await R.asked(page); await R.press(page, 'Delete');
    const q = await R.asked(page, 20000);
    assert.deepEqual([q.t, q.x, q.b], ['Delete for good?', `There isn't room to keep “${NAME}” in Recently deleted. Delete it for good?`, ['Keep', 'Delete for good']]);
    await R.press(page, 'Keep'); await page.waitForTimeout(400);
    assert.ok((await R.projects(page)).includes(NAME), 'Keep: kept');
    assert.equal(await page.evaluate((n) => window.__polecam.points.filter((p) => p.project === n).length, NAME), 6, 'with its records');
    await R.tapDelete(page, NAME); await R.asked(page); await R.press(page, 'Delete'); await R.asked(page, 20000); await R.press(page, 'Delete for good');
    await until(page, (n) => !window.__polecam.S.projects.includes(n), NAME, 20);
    assert.deepEqual([await page.evaluate(() => window.__polecam.bin.list().length), (await binKeys(page)).length, await page.evaluate(() => document.getElementById('binBar').hidden)], [0, 0, true], 'deleted for good: no copy, no Undo');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
