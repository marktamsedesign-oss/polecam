/* REGRESSION TEST. Found: 2026-12-19 (New project form and Projects demo). Fixed in: Beta 7.66 / 2.45.67.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, email and place is made up.
   Run: node --test tests/regression/share-folder.spec.cjs. SHOTS_DIR=folder keeps screenshots.
   What the owner asked for (B10): a project folder's ⋯ has Share the project…, one sheet: What (every task of the project ticked; untick any),
   With (the team's field partners, a coworker, As a file), Share. A field partner gets each ticked task through the team mailbox, one task at a
   time (as Send does); a coworker, or As a file, gets one file with every ticked task (as Share several projects makes it). A task's ⋯ has
   Share this task…: the same sheet with that task alone. The phone that opens the file puts the tasks in one project folder under their
   territory, by their details, with their records and photos.
   No mailbox server: the team's field partners are given, and each send recorded, by a test hook (pfAuto.shareFake). No page errors. Uses
   isolated browser profiles and a local HTTP server on a free port. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fsp = require('node:fs/promises');
const path = require('node:path');
const A = require('./_app.cjs');

const SHOTS = process.env.SHOTS_DIR || '';
let env;
before(async () => { env = await A.start(); });
after(async () => { if (env) await env.stop(); });

const T0 = '2026-12-10T08:00:00.000Z';
const F = 'DEMOSHR_S21_PLA21_ECHO';
const SF = [['Project Name', 'DEMOSHR'], ['Serial Number', 'S21'], ['PLA ID', 'PLA21'], ['Site name', 'ECHO']];
const N = { plan: `${F}_ASPLAN`, built: `${F}_ASBUILT`, pat: `${F}_PAT` };
const OTHER = 'DEMO OTHER SURVEY';
const DPH = 'shdph000000001';
const PARTNERS = [{ email: 'ana@demo-contractor.example', name: 'Ana Reyes', status: 'in' }, { email: 'ben@demo-contractor.example', name: 'Ben Cruz', status: 'in' }];
function data() {
  const withPh = (L) => L.map((r) => ({ ...r, photos: [{ pid: r.id, label: 'Photo' }] }));
  const meta = (o) => ({ siteFields: SF, territory: 'T5', ...o });
  const pat = A.poles(N.pat, 1, { tag: 'shpat', first: 9401 }).map((r) => ({ ...r, status: undefined, photos: [], details: [], defs: [{ id: 'd1', cat: 'Pole', item: 'Leaning pole', sev: 'Minor', notes: '', pid: DPH, status: 'Open', stage: 'PAT', foundAt: T0, foundBy: 'Ana Reyes', remarks: '' }] }));
  return {
    [N.plan]: { recs: withPh(A.poles(N.plan, 2, { tag: 'shpln' })), meta: meta({ mode: 'survey', purpose: 'As-plan' }) },
    [N.built]: { recs: withPh(A.poles(N.built, 2, { tag: 'shblt', first: 9201 })), meta: meta({ mode: 'survey', purpose: 'As-built' }) },
    [N.pat]: { recs: pat, meta: meta({ mode: 'acceptance', stage: 'PAT', date: '2026-12-18' }) },
    [OTHER]: { recs: A.poles(OTHER, 1, { tag: 'shoth' }), meta: { mode: 'survey', purpose: 'As-plan' } },
  };
}
const pidsOf = (P) => [...P[N.plan].recs.map((r) => r.id), ...P[N.built].recs.map((r) => r.id), DPH];
async function phone(dev) {
  const P = data();
  const o = await env.open({ projects: P, project: OTHER, photos: pidsOf(P), dev: dev || { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true } });
  await o.page.evaluate(() => { const b = document.getElementById('pfMoveOk'); if (b && b.offsetParent) b.click(); });
  return o;
}
const shot = async (page, name) => { if (SHOTS) { await fsp.mkdir(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
async function until(page, fn, arg, s) { for (let i = 0; i < (s || 20) * 5; i++) { if (await page.evaluate(fn, arg)) return; await page.waitForTimeout(200); } throw new Error(`not so after ${s || 20} s: ${fn}`); }
async function openProjects(page) { await A.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(700); }
const menu = (page) => page.evaluate(() => (document.getElementById('pfMenu').hidden ? null : [...document.querySelectorAll('#pfMenu button, #pfMenu hr')].map((b) => (b.tagName === 'HR' ? '-' : b.textContent))));
async function menuPick(page, label) { await until(page, () => !document.getElementById('pfMenu').hidden, null, 10); await page.evaluate((l) => { const b = [...document.querySelectorAll('#pfMenu button')].find((x) => x.textContent === l); if (!b) throw new Error(`no ${l}`); b.click(); }, label); await page.waitForTimeout(300); }
const fid = (page, name) => page.evaluate((n) => (window.__polecam.pfold.list().find((f) => f.name === n) || {}).id || '', name);
const fRow = async (page, box, name) => `#${box} [data-pf="f:${await fid(page, name)}"]`;
async function folderMenu(page, box, name) { await page.click(`${await fRow(page, box, name)} .pf-more`); await page.waitForTimeout(250); return menu(page); }
async function taskMenu(page, name) { await page.click(`#taskList button.tmtool.pfmove[aria-label="More ${name}"]`); await page.waitForTimeout(250); return menu(page); }
/** The Share sheet as the user sees it. */
const sheet = (page) => page.evaluate(() => {
  const $ = (id) => document.getElementById(id), chips = (id) => [...$(id).querySelectorAll('button')].map((b) => ({ t: b.textContent, on: b.getAttribute('aria-pressed') === 'true' }));
  return { open: !$('shareProj').hidden, title: $('shareT').textContent, fold: $('shareFold').hidden ? '' : $('shareFold').textContent, what: chips('shareWhat'), with: chips('shareWith'), hint: $('shareHint').textContent,
    wErr: !$('shareWErr').hidden, tErr: !$('shareTErr').hidden, go: $('shareGo').textContent };
});
const chip = (page, box, label) => page.evaluate(([b, l]) => { const x = [...document.querySelectorAll(`#${b} button`)].find((y) => y.textContent === l); if (!x) throw new Error(`no ${l}`); x.click(); }, [box, label]);
const recsOf = (page, n) => page.evaluate((n) => JSON.parse(JSON.stringify(window.__polecam.points.filter((p) => p.project === n).map((r) => ({ poleId: r.poleId, photos: r.photos, defs: (r.defs || []).map((d) => [d.item, d.pid]) })).sort((a, b) => (a.poleId < b.poleId ? -1 : 1)))), n);
const photoKeys = (page) => page.evaluate(async () => {
  const d = await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const L = await new Promise((res) => { const q = d.transaction('photos').objectStore('photos').getAll(); q.onsuccess = () => res(q.result); q.onerror = () => res([]); }); d.close();
  return L.filter((x) => x.clean || x.thumb).map((x) => String(x.id)).sort();
});

test('a phone: Share the project… ticks every task; a coworker gets one file; the phone that opens it puts the tasks in one project folder under their territory', async () => {
  const { ctx, page, errors } = await phone();
  let file = '';
  try {
    await openProjects(page);
    const M = await folderMenu(page, 'taskList', F);
    assert.ok(M.includes('Share the project…'), JSON.stringify(M));
    await menuPick(page, 'Share the project…');
    let s = await sheet(page);
    assert.equal(s.open, true, 'the sheet opens'); assert.equal(s.title, 'Share the project'); assert.equal(s.fold, `Territory T5 › ${F}`, 'it names the project folder, under its territory');
    assert.deepEqual(s.what, [{ t: 'PAT', on: true }, { t: 'As-Built', on: true }, { t: 'As-Plan', on: true }], 'every task of the project, ticked');
    assert.deepEqual(s.with, [{ t: 'Coworker', on: false }, { t: 'As a file', on: false }], 'no team: a coworker or a file');
    assert.equal(s.go, 'Share 3 tasks'); assert.match(s.hint, /coworker, or a file, gets one file with every ticked task/);
    // Share with no one: "Choose who gets it."; every task unticked: "Tick a task."; nothing made
    await page.click('#shareGo'); s = await sheet(page);
    assert.equal(s.open, true); assert.equal(s.tErr, true, 'no one chosen: said');
    for (const t of ['PAT', 'As-Built', 'As-Plan']) await chip(page, 'shareWhat', t);
    s = await sheet(page); assert.equal(s.go, 'Share'); await page.click('#shareGo'); s = await sheet(page); assert.equal(s.wErr, true, 'no task ticked: said');
    assert.equal(await page.evaluate(() => document.getElementById('sendBox').hidden), true, 'no file made');
    for (const t of ['PAT', 'As-Built', 'As-Plan']) await chip(page, 'shareWhat', t);
    await chip(page, 'shareWith', 'Coworker'); s = await sheet(page);
    assert.equal(s.wErr, false); assert.equal(s.tErr, false); assert.equal(s.hint, 'One file with the 3 tasks, for your coworker.');
    await shot(page, 'share-sheet');
    await page.click('#shareGo');
    await until(page, () => !document.getElementById('sendBox').hidden, null, 30);
    assert.equal(await page.evaluate(() => document.getElementById('shareProj').hidden), true, 'the sheet closes');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => document.getElementById('sendSave').click())]);
    assert.match(dl.suggestedFilename(), new RegExp(`^G-eSAA_${F}_3_tasks_\\d{4}-\\d{2}-\\d{2}\\.zip$`), 'one file named for the project');
    file = env.tmp('project.zip'); await dl.saveAs(file);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
  // the phone that opens it: the three tasks in one project folder under T5, with their records and photos
  const P = data();
  const B = await env.open({ user: A.MARIA, projects: { [OTHER]: P[OTHER] }, project: OTHER, dev: { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true } });
  try {
    await B.page.evaluate(() => { const b = document.getElementById('pfMoveOk'); if (b && b.offsetParent) b.click(); });
    const a = await A.offer(B.page, file); assert.ok(a.b.includes('Open the 3 projects'), JSON.stringify(a)); assert.match(a.x, /3 projects from Juan Demo/); await A.press(B.page, 'Open the 3 projects'); await A.settled(B.page);
    for (const n of Object.values(N)) assert.ok(await B.page.evaluate((x) => window.__polecam.S.projects.includes(x), n), `${n} opened`);
    await openProjects(B.page);
    const f = await fid(B.page, F); assert.ok(f, 'a project folder named by the project\'s details');
    const tasks = await B.page.evaluate((x) => window.__polecam.pfAuto.tasks(x).slice().sort(), f);
    assert.deepEqual(tasks, Object.values(N).sort(), 'the three tasks in it, together');
    assert.equal(await B.page.evaluate((x) => { const L = window.__polecam.pfold.list(), me = L.find((y) => y.id === x), up = L.find((y) => y.id === me.parent); return up && up.name; }, f), 'Territory T5', 'under their territory');
    for (const n of Object.values(N)) assert.deepEqual(await recsOf(B.page, n), (await (async () => P[n].recs.map((r) => ({ poleId: r.poleId, photos: r.photos, defs: (r.defs || []).map((d) => [d.item, d.pid]) })).sort((x, y) => (x.poleId < y.poleId ? -1 : 1)))()), `${n}: its records as sent`);
    const keys = await photoKeys(B.page);
    for (const k of pidsOf(P)) assert.ok(keys.includes(k), `its photo ${k} came with it`);
    await shot(B.page, 'share-received');
    assert.deepEqual(B.errors, []);
  } finally { await B.ctx.close(); }
});

test('a computer: Share this task… has that task alone; field partners get each ticked task through the team mailbox; Esc and ✕ close it', async () => {
  const { ctx, page, errors } = await phone({ viewport: { width: 1280, height: 900 } });
  try {
    await page.evaluate((P) => window.__polecam.pfAuto.shareFake({ partners: P }), PARTNERS);
    await openProjects(page);
    const M = await taskMenu(page, N.plan); assert.ok(M.includes('Share this task…'), JSON.stringify(M));
    await menuPick(page, 'Share this task…');
    let s = await sheet(page);
    assert.equal(s.title, 'Share “As-Plan”'); assert.deepEqual(s.what, [{ t: 'As-Plan', on: true }], 'that task alone');
    assert.deepEqual(s.with.map((x) => x.t), ['Ana Reyes', 'Ben Cruz', 'Coworker', 'As a file'], 'the team\'s field partners first');
    assert.equal(s.go, 'Share 1 task');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => document.getElementById('shareProj').hidden), true, 'Esc closes it');
    assert.equal(await page.evaluate(() => !document.getElementById('projects').hidden), true, 'and Projects stays open');
    // the folder: untick the PAT, Ana: each of the two tasks sent to her through the mailbox; no file
    await page.click(`${await fRow(page, 'taskList', F)}`, { button: 'right' }); await page.waitForTimeout(250);
    await menuPick(page, 'Share the project…');
    await chip(page, 'shareWhat', 'PAT'); await chip(page, 'shareWith', 'Ana Reyes'); s = await sheet(page);
    assert.match(s.hint, /gets the 2 tasks through the team mailbox, one task at a time\.$/);
    assert.equal(s.go, 'Share 2 tasks');
    const fit = await page.evaluate(() => { const r = document.getElementById('shareProj').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
    assert.equal(fit, true, 'the sheet fits the window');
    await shot(page, 'share-partners');
    await page.click('#shareGo'); await page.waitForTimeout(800);
    assert.deepEqual(await page.evaluate(() => window.__polecam.pfAuto.shareFake('read')), [[N.built, [PARTNERS[0].email]], [N.plan, [PARTNERS[0].email]]], 'one mailbox send per task, to her');
    assert.equal(await page.evaluate(() => document.getElementById('sendBox').hidden), true, 'no file for a field partner');
    assert.ok((await A.said(page)).some((t) => /^2 tasks sent to /.test(t)), JSON.stringify(await A.said(page)));
    // ✕ closes it; nothing sent
    await folderMenu(page, 'taskList', F); await menuPick(page, 'Share the project…');
    await chip(page, 'shareWith', 'Ben Cruz'); await page.click('#shareX'); await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => document.getElementById('shareProj').hidden), true, '✕ closes it');
    assert.equal((await page.evaluate(() => window.__polecam.pfAuto.shareFake('read'))).length, 2, 'nothing more sent');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
