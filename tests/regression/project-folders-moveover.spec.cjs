/* REGRESSION TEST. Found: 2026-12-19 (New project form and Projects demo). Fixed in: Beta 7.66 / 2.45.67.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, email and place is made up.
   Run: node --test tests/regression/project-folders-moveover.spec.cjs. SHOTS_DIR=folder keeps screenshots.
   What the owner asked for (B5): Projects shows Territory › project folder › its tasks, on a phone and a computer. A phone with projects from 7.64 is
   moved over once: every project filed by its territory and its details (Serial Number_PLA ID_Site name first, then the sheet row, then its own name),
   the ones in the user's own folders left where they are, one notice ("Your <n> projects are now in <m> project folders. Nothing was renamed or
   changed inside them. Folders you made yourself stay as they are.", OK and Put them back). Put them back gives the 7.64 list again; Sort into
   project folders files them again. The app's folders are 7.57 folders with a mark, so Cut, Paste, Move to folder…, a drag, Rename and Delete the
   folder work on them as on the user's own, and so does the search; a backup carries them. The logic with no screen: project-folders.test.cjs.
   - A phone (360 x 780) with 7.64's data: flat projects of every kind (As-Plan, CEF-Plan, As-Built, PAT, Defects, FAT of one site; an Audit of
     another; one with no details; one with details and no territory) and two folders of the user's own (one inside the other, one project in each).
     The user's folders unchanged; no project renamed; every record, photo and project's details the same (the details: only where each is filed is
     added); the notice counts; the tree; a name on one line with "…" (all of it on hover); the details card (✕ and Esc); no row wider than the
     phone. Put them back: the 7.64 list exactly, still so after a reload; Sort into project folders: filed again, kept after a reload.
   - A phone: OK: the notice goes, and stays gone after a reload. On the app's folders, Rename…, Cut and Paste into this folder, Move to folder… (into the user's folder), Delete the folder… (its tasks
     move up, none deleted), Delete project… (each task in Recently deleted on its own); a task moved by hand stays where it was put after a reload;
     the search finds a task in a closed app folder, with its folders.
   - A computer (1366 x 900): Projects and its pane show the same tree as the phone; a task dragged with the mouse into another app folder.
   - A backup of a filed task, restored on a phone with none of these folders: Territory › project folder made again (the same ids) and the task in it.
   No page errors. Uses an isolated browser profile and a local HTTP server on a free port. */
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

const SF = (proj, serial, pla, site) => [['Project Name', proj], ['Serial Number', serial], ['PLA ID', pla], ['Site name', site]];
const F1 = 'DEMOPROJ_S01_PLA01_ALPHA', LONG = 'DEMO AUDIT PROJECT WITH A RATHER LONG NAME FOR ONE ROW';
const F2 = `${LONG}_S02_PLA02_BETA`, F3 = 'DEMOGAM_S03_PLA03_GAMMA';
const T = { plan: `${F1}_ASPLAN`, cef: `${F1}_CEFPLAN`, built: `${F1}_ASBUILT`, pat: `${F1}_PAT`, def: `${F1}_CLEANUP`, fat: `${F1}_FAT`, aud: 'DEMO AUDIT BETA', old: 'OLD SURVEY X', gam: 'DEMO GAMMA NO TERRITORY', h1: 'HAND PLAN ONE', h2: 'HAND OLD TWO' };
const S1 = SF('DEMOPROJ', 'S01', 'PLA01', 'ALPHA');
const PROJECTS = () => ({
  [T.old]: { recs: A.poles(T.old, 2, { tag: 'mvold' }), meta: { mode: 'survey', purpose: 'As-plan' } },
  [T.plan]: { recs: A.poles(T.plan, 3, { tag: 'mvpln' }), meta: { mode: 'survey', purpose: 'As-plan', siteFields: S1, territory: 'T3' } },
  [T.cef]: { recs: [], meta: { mode: 'survey', purpose: 'CEF-plan', siteFields: S1, territory: 'T3' } },
  [T.built]: { recs: A.poles(T.built, 2, { tag: 'mvblt' }), meta: { mode: 'survey', purpose: 'As-built', siteFields: S1, territory: 'T3' } },
  [T.pat]: { recs: [], meta: { mode: 'acceptance', stage: 'PAT', siteFields: S1, territory: 'T3' } },
  [T.def]: { recs: [], meta: { mode: 'acceptance', stage: 'Cleanup', siteFields: S1, territory: 'T3' } },
  [T.fat]: { recs: [], meta: { mode: 'acceptance', stage: 'FAT', siteFields: S1, territory: 'T3' } },
  [T.aud]: { recs: A.poles(T.aud, 2, { tag: 'mvaud' }), meta: { mode: 'survey', purpose: 'Audit', siteFields: SF(LONG, 'S02', 'PLA02', 'BETA'), territory: 'T5' } },
  [T.gam]: { recs: A.poles(T.gam, 1, { tag: 'mvgam' }), meta: { mode: 'survey', purpose: 'As-plan', siteFields: SF('DEMOGAM', 'S03', 'PLA03', 'GAMMA') } },
  [T.h1]: { recs: A.poles(T.h1, 1, { tag: 'mvhn1' }), meta: { mode: 'survey', purpose: 'As-plan', siteFields: S1, territory: 'T3', folder: 'pfH1' } },
  [T.h2]: { recs: [], meta: { mode: 'survey', purpose: 'As-plan', folder: 'pfH2' } },
});
const HAND = [{ id: 'pfH1', name: 'My own folder', parent: '', open: true }, { id: 'pfH2', name: 'Old jobs', parent: 'pfH1', open: false }];
const FILED = [T.old, T.plan, T.cef, T.built, T.pat, T.def, T.fat, T.aud, T.gam];
const photosOfAll = (P) => Object.values(P).flatMap((p) => p.recs.map((r) => r.id));
/** The app with 7.64's data (o.pfAuto: S.pfAuto as stored; none: a phone from before 7.66). */
async function phone(o) {
  const O = o || {}, P = PROJECTS();
  return env.open({ projects: P, project: T.old, photos: photosOfAll(P), dev: O.dev || { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true }, settings: { projFolders: HAND, ...(O.pfAuto ? { pfAuto: O.pfAuto } : {}) } });
}
const shot = async (page, name) => { if (SHOTS) { await fsp.mkdir(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
async function until(page, fn, arg, s) { for (let i = 0; i < (s || 20) * 5; i++) { if (await page.evaluate(fn, arg)) return; await page.waitForTimeout(200); } throw new Error(`not so after ${s || 20} s: ${fn}`); }
async function openProjects(page) { await A.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(700); }
/** Everything a project is: its records, its details, its photos (each one's size), the projects and the user's folders. */
const dataOf = (page) => page.evaluate(async () => {
  const P = window.__polecam, d = await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const ph = await new Promise((res) => { const q = d.transaction('photos').objectStore('photos').getAll(); q.onsuccess = () => res(q.result); q.onerror = () => res([]); }); d.close();
  const recs = JSON.parse(JSON.stringify(P.points.slice().sort((a, b) => (a.id < b.id ? -1 : 1))));
  return { projects: P.S.projects.slice().sort(), recs, meta: JSON.parse(JSON.stringify(P.S.meta)), photos: Object.fromEntries(ph.map((x) => [x.id, x.clean ? x.clean.size : 0])), folders: JSON.parse(JSON.stringify(P.S.projFolders || [])) };
});
const without = (meta, keys) => Object.fromEntries(Object.entries(meta).map(([n, m]) => { const c = { ...m }; for (const k of keys) delete c[k]; return [n, c]; }));
/** A list's tree as the user reads it, in its order: "[folder]" set in by depth, a task by its project's name ("*": the open one's row). */
const tree = (page, id) => page.evaluate((id) => [...document.getElementById(id).querySelectorAll('[data-pf]')].map((r) => { const d = +r.style.getPropertyValue('--d') || 0, k = r.dataset.pf;
  return '  '.repeat(d) + (k[0] === 'f' ? `[${r.querySelector('.pf-nm').textContent}]` : k.slice(2) + (r.classList.contains('pf-cur') ? ' *' : '')); }), id);
/** The same with the tasks of each folder in name order (their order is by the last edit, which these share). */
const shape = async (page, id) => { const L = await tree(page, id), out = []; let run = [];
  const flush = () => { out.push(...run.sort()); run = []; };
  for (const x of L) { if (x.trim()[0] === '[') { flush(); out.push(x); } else run.push(x.replace(/ \*$/, '')); } flush(); return out; };
const EXPECT = ['[My own folder]', '  [Old jobs]', `  ${T.h1}`, '[Territory T3]', `  [${F1}]`, ...[T.built, T.plan, T.cef, T.def, T.fat, T.pat].map((n) => `    ${n}`), '[Territory T5]', `  [${F2}]`, `    ${T.aud}`,
  '[No territory]', `  [${F3}]`, `    ${T.gam}`, `  [${T.old}]`, `    ${T.old}`];
const fid = (page, name) => page.evaluate((n) => (window.__polecam.pfold.list().find((f) => f.name === n) || {}).id || '', name);
const fRow = async (page, box, name) => `#${box} [data-pf="f:${await fid(page, name)}"]`;
const menu = (page) => page.evaluate(() => (document.getElementById('pfMenu').hidden ? null : [...document.querySelectorAll('#pfMenu button, #pfMenu hr')].map((b) => (b.tagName === 'HR' ? '-' : b.textContent))));
async function menuPick(page, label) { await until(page, () => !document.getElementById('pfMenu').hidden, null, 10); await page.evaluate((l) => { const b = [...document.querySelectorAll('#pfMenu button')].find((x) => x.textContent === l); if (!b) throw new Error(`no ${l}`); b.click(); }, label); await page.waitForTimeout(350); }
async function typeName(page, text) { await until(page, () => !document.getElementById('promptBox').hidden, null, 10); await page.fill('#promptInput', text); await page.click('#promptYes'); await page.waitForTimeout(350); }
async function folderMenu(page, box, name) { await page.click(`${await fRow(page, box, name)} .pf-more`); await page.waitForTimeout(250); return menu(page); }
async function taskMenu(page, name) { await page.click(`#taskList button.tmtool.pfmove[aria-label="More ${name}"]`); await page.waitForTimeout(250); return menu(page); }

test('a phone with 7.64\'s projects: moved over once into Territory › project folder › tasks; nothing renamed or changed; the notice; Put them back; Sort', async () => {
  // the same data on a phone that keeps the list as 7.64 had it (Put them back): what every project is, to compare with
  const was = await phone({ pfAuto: { on: false, at: '2026-12-19T08:00:00.000Z', back: true } });
  let before0;
  try { before0 = await dataOf(was.page); assert.deepEqual(before0.folders, HAND); assert.deepEqual(was.errors, []); } finally { await was.ctx.close(); }
  const { ctx, page, errors } = await phone();
  try {
    const now = await dataOf(page);
    assert.deepEqual(now.projects, before0.projects, 'no project renamed, none added or lost');
    assert.deepEqual(now.recs, before0.recs, 'every record the same');
    assert.deepEqual(now.photos, before0.photos, 'every photo the same'); assert.equal(Object.keys(now.photos).length, 11);
    assert.deepEqual(without(now.meta, ['folder']), without(before0.meta, ['folder']), 'every project\'s details the same (only where it is filed is added)');
    assert.deepEqual(now.folders.filter((f) => !f.auto), HAND, 'the user\'s folders unchanged');
    assert.equal(now.meta[T.h1].folder, 'pfH1'); assert.equal(now.meta[T.h2].folder, 'pfH2', 'the projects in the user\'s folders stay there');
    const auto = now.folders.filter((f) => f.auto);
    assert.deepEqual(auto.map((f) => `${f.auto}:${f.name}`).sort(), ['proj:' + F1, 'proj:' + F2, 'proj:' + F3, 'proj:' + T.old, 'terr:No territory', 'terr:Territory T3', 'terr:Territory T5'].sort());
    assert.deepEqual(Object.keys(now.meta).filter((n) => now.meta[n].folder && auto.some((f) => f.id === now.meta[n].folder)).sort(), FILED.slice().sort(), 'every other project filed');
    // the notice
    await openProjects(page);
    assert.deepEqual(await page.evaluate(() => [document.getElementById('pfMoveNote').hidden, document.getElementById('pfMoveTx').textContent, [...document.querySelectorAll('#pfMoveNote button')].map((b) => b.textContent)]),
      [false, 'Your 9 projects are now in 4 project folders. Nothing was renamed or changed inside them. Folders you made yourself stay as they are.', ['Put them back', 'OK']]);
    // the tree (the user's folder "Old jobs" is closed, as it was)
    assert.deepEqual(await shape(page, 'taskList'), EXPECT.filter((x) => x !== `  ${T.h2}`));
    assert.deepEqual((await tree(page, 'taskList')).filter((x) => x.trim()[0] === '[' && !/^\s/.test(x)), ['[My own folder]', '[Territory T3]', '[Territory T5]', '[No territory]'], 'the user\'s folders first, then T1 … T8, then No territory');
    assert.ok((await tree(page, 'taskList')).includes(`    ${T.old} *`), 'the open project: its own row, in its folder');
    // a name on one line with "…", all of it on hover; the project folder's navy edge; no row wider than the phone
    const look = await page.evaluate((F2) => { const nm = [...document.querySelectorAll('#taskList .pf-proj .pf-nm')].find((x) => x.textContent === F2), cs = getComputedStyle(nm);
      const row = nm.closest('[data-pf]'), B = document.getElementById('taskList').getBoundingClientRect();
      return { one: cs.whiteSpace, dots: cs.textOverflow, cut: nm.scrollWidth > nm.clientWidth, title: nm.getAttribute('title') || nm.closest('[title]').getAttribute('title'), edge: getComputedStyle(row).borderLeftColor,
        fit: [...document.querySelectorAll('#taskList [data-pf]')].every((r) => { const q = r.getBoundingClientRect(); return q.width <= 360 && q.right <= innerWidth + 0.5 && q.left >= B.left - 1; }), wide: document.documentElement.scrollWidth <= innerWidth }; }, F2);
    assert.deepEqual([look.one, look.dots, look.cut, look.fit, look.wide], ['nowrap', 'ellipsis', true, true, true], 'one line with "…"; every row fits');
    assert.match(look.title, new RegExp(F2.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'all of it on hover');
    assert.equal(look.edge, 'rgb(31, 58, 104)', 'a project folder: the navy edge');
    await shot(page, 'mo-phone-tree');
    // the details card: the name tapped; ✕ and Esc close it; a tap elsewhere on the row opens and closes the folder
    await page.click(`${await fRow(page, 'taskList', F1)} .pf-nm`); await page.waitForTimeout(300);
    await until(page, () => !/Counting/.test(document.getElementById('pfInfoPh').textContent), null, 10);
    const card = await page.evaluate(() => [document.getElementById('pfInfo').hidden, document.getElementById('pfInfoT').textContent, [...document.querySelectorAll('#pfInfoRows dt')].map((x) => `${x.textContent}=${x.nextElementSibling.textContent}`)]);
    // ((beta 7.67, changed on purpose) the card has the day the project was added: from before 7.67, the day it started)
    assert.match(card[2].splice(card[2].findIndex((x) => /^Date added=/.test(x)), 1)[0], /^Date added=Started .*2026$/);
    assert.match(card[2].pop(), /^Photos=5 kept once, [\d.]+ MB$/, 'its photos, each kept once (B8.5: none shared between these tasks)');
    assert.deepEqual(card, [false, F1, ['Territory=T3', 'Project Name=DEMOPROJ', 'Serial Number=S01', 'PLA ID=PLA01', 'Site name=ALPHA', 'Sheet ID=—', 'Tasks=FAT, Defects, PAT, As-Built, CEF-Plan, As-Plan']]);
    await shot(page, 'mo-phone-details');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200); assert.equal(await page.evaluate(() => document.getElementById('pfInfo').hidden), true, 'Esc closes it');
    await page.click(`${await fRow(page, 'taskList', F1)} .pf-nm`); await page.waitForTimeout(200); await page.click('#pfInfoX'); await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => document.getElementById('pfInfo').hidden), true, '✕ closes it');
    await page.click(`${await fRow(page, 'taskList', F1)} .pf-ct`); await page.waitForTimeout(300);
    assert.ok(!(await tree(page, 'taskList')).includes(`    ${T.plan}`), 'a tap beside the name closes the folder');
    await page.click(`${await fRow(page, 'taskList', F1)} .pf-ct`); await page.waitForTimeout(300);
    assert.ok((await tree(page, 'taskList')).includes(`    ${T.plan}`), 'and opens it');
    // the folder's ⋯ menu and a task's
    assert.deepEqual(await folderMenu(page, 'taskList', F1), ['Add a task…', 'Open on the map', 'Edit project details…', 'Share the project…', 'Set territory…', '-', 'New folder inside…', 'Rename…', 'Delete project…', '-', 'Cut', 'Move to folder…', '-', 'Delete the folder…']);
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    const tm = await taskMenu(page, T.built);
    assert.deepEqual(tm.slice(0, 4), ['Open on the map', 'Open in Drawing', 'Open CEF plan', 'Open splicing']);
    for (const x of ['Share this task…', 'Cut', 'Move to folder…', 'Delete task…']) assert.ok(tm.includes(x), `the task's menu: ${x}`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    // Put them back (the notice's button): the 7.64 list exactly; the Projects list's Sort button files them again
    await page.click('#pfMoveUndo'); await page.waitForTimeout(400);
    const back = await dataOf(page);
    assert.deepEqual(back.folders, before0.folders, 'Put them back: the user\'s folders only, as they were'); assert.deepEqual(back.meta, before0.meta, 'every project\'s details as in 7.64');
    assert.deepEqual(await page.evaluate(() => [document.getElementById('pfMoveNote').hidden, document.getElementById('pfSortBtn').hidden, document.getElementById('pfSortBtn').textContent.trim()]), [true, false, 'Sort into project folders']);
    assert.ok((await A.said(page)).some((t) => /^Put back as they were\./.test(t)), (await A.said(page)).join(' | '));
    const reload = async () => { await page.reload(); await page.waitForFunction(() => !!window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); await page.waitForTimeout(1500); };
    await reload();
    assert.deepEqual((await dataOf(page)).folders, before0.folders, 'still as 7.64 after a reload (not moved over again)');
    await openProjects(page); await page.click('#pfSortBtn'); await page.waitForTimeout(500);
    assert.deepEqual(await shape(page, 'taskList'), EXPECT.filter((x) => x !== `  ${T.h2}`), 'Sort into project folders: filed again');
    assert.deepEqual(await page.evaluate(() => [document.getElementById('pfSortBtn').hidden, document.getElementById('pfMoveNote').hidden]), [true, true]);
    const filed = (await dataOf(page)).folders;
    await reload(); await openProjects(page);
    assert.deepEqual((await dataOf(page)).folders, filed, 'the same folders after a reload'); assert.equal(await page.evaluate(() => document.getElementById('pfMoveNote').hidden), true, 'no notice again');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a phone: OK; the app\'s folders work as the user\'s: Rename, Cut and Paste, Move to folder…, Delete the folder, Delete project; kept where put; the search', async () => {
  const { ctx, page, errors } = await phone();
  try {
    await openProjects(page); await page.click('#pfMoveOk'); await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => document.getElementById('pfMoveNote').hidden), true, 'OK: the notice goes');
    const recs = await page.evaluate(() => window.__polecam.points.length);
    // Rename…: still the app's folder (the mark kept), its tasks in it
    await folderMenu(page, 'taskList', F3); await menuPick(page, 'Rename…');
    assert.equal(await page.inputValue('#promptInput'), F3); await typeName(page, 'Gamma site');
    let L = await page.evaluate(() => window.__polecam.pfold.list()); const g = L.find((f) => f.name === 'Gamma site');
    assert.equal(g && g.auto, 'proj', 'renamed, still the app\'s folder'); assert.equal(await page.evaluate((n) => window.__polecam.pfold.of(n), T.gam), g.id);
    // Cut a task, Paste into another app folder
    await taskMenu(page, T.fat); await menuPick(page, 'Cut');
    await folderMenu(page, 'taskList', F2); await menuPick(page, 'Paste into this folder');
    assert.equal(await page.evaluate((n) => window.__polecam.pfold.of(n), T.fat), await fid(page, F2), 'Cut and Paste');
    // Move to folder… a task into the user's own folder
    await taskMenu(page, T.pat); await menuPick(page, 'Move to folder…');
    await until(page, () => !document.getElementById('askBox').hidden, null, 10);
    await page.evaluate(() => { const b = [...document.querySelectorAll('#askBox .row button')].find((x) => x.textContent.trim() === 'My own folder'); b.click(); }); await page.waitForTimeout(350);
    assert.equal(await page.evaluate((n) => window.__polecam.pfold.of(n), T.pat), 'pfH1', 'Move to folder…');
    // kept where put after a reload (the app files only what is new)
    await page.reload(); await page.waitForFunction(() => !!window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); await page.waitForTimeout(1500);
    assert.deepEqual(await page.evaluate((n) => n.map((x) => window.__polecam.pfold.of(x)), [T.fat, T.pat]), [await fid(page, F2), 'pfH1'], 'a task moved by hand stays where it was put');
    await openProjects(page);
    assert.equal(await page.evaluate(() => document.getElementById('pfMoveNote').hidden), true, 'after OK: not shown again');
    // the search: a task in a closed app folder is found, with its folders
    await page.click(`${await fRow(page, 'taskList', 'Territory T5')} .pf-tw`); await page.waitForTimeout(250);
    assert.ok(!(await tree(page, 'taskList')).some((x) => x.includes(T.aud)), 'closed');
    await page.fill('#projSearch', 'audit beta'); await page.waitForTimeout(350);
    assert.deepEqual(await tree(page, 'taskList'), ['[Territory T5]', `  [${F2}]`, `    ${T.aud}`], 'found inside the closed app folder');
    await page.fill('#projSearch', ''); await page.waitForTimeout(300);
    assert.ok(!(await tree(page, 'taskList')).some((x) => x.includes(T.aud)), 'still closed after the search');
    // Delete the folder…: only the folder; its tasks move up into the territory's folder; none deleted
    await folderMenu(page, 'taskList', F1); await menuPick(page, 'Delete the folder…');
    const q = await A.asked(page); assert.equal(q.t, `Delete the folder “${F1}”?`); await A.press(page, 'Delete the folder'); await page.waitForTimeout(300);
    assert.equal(await page.evaluate((n) => window.__polecam.pfold.of(n), T.plan), await fid(page, 'Territory T3'), 'its tasks one level up');
    assert.equal(await page.evaluate(() => window.__polecam.points.length), recs, 'no record deleted'); assert.equal(await page.evaluate(() => window.__polecam.S.projects.length), 11, 'no project deleted');
    // Delete project…: asked first, each task to Recently deleted on its own; its folder (and an empty territory) go
    await folderMenu(page, 'taskList', 'Gamma site'); await menuPick(page, 'Delete project…');
    const q2 = await A.asked(page);
    assert.deepEqual([q2.t, q2.b], ['Delete the project “Gamma site”?', ['Keep', 'Delete it']]); assert.equal(q2.x, 'Its 1 task (As-Plan) goes to Recently deleted, each on its own, for 7 days: each can be restored there.', '(beta 7.68, changed on purpose) by its task, as the list names it; its own name is in the row\'s title');
    await A.press(page, 'Delete it');
    await until(page, (n) => !window.__polecam.S.projects.includes(n), T.gam, 20);
    assert.deepEqual(await page.evaluate(() => window.__polecam.bin.list().map((x) => x.name)), [T.gam], 'one entry in Recently deleted');
    assert.ok(!(await page.evaluate(() => window.__polecam.pfold.list().some((f) => f.name === 'Gamma site'))), 'no empty project folder');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a computer: Projects and its pane show the phone\'s tree; a task dragged with the mouse into another app folder', async () => {
  const ph = await phone(); let want;
  try { await openProjects(ph.page); want = await shape(ph.page, 'taskList'); assert.deepEqual(ph.errors, []); } finally { await ph.ctx.close(); }
  const { ctx, page, errors } = await phone({ dev: { viewport: { width: 1366, height: 900 } } });
  try {
    await page.waitForTimeout(500);
    assert.deepEqual(await shape(page, 'ppRows'), want, 'the pane: the same tree as the phone');
    await openProjects(page);
    assert.deepEqual(await shape(page, 'taskList'), want, 'Projects on a computer: the same rows');
    await A.closeAll(page); await page.waitForTimeout(300);
    // a drag in the pane: As-Built into the Audit's folder
    const from = `#ppRows [data-pf="p:${T.built}"]`, to = await fRow(page, 'ppRows', F2);
    await page.locator(from).scrollIntoViewIfNeeded(); const a = await page.locator(from).boundingBox();
    await page.mouse.move(a.x + 60, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(a.x + 63, a.y + a.height / 2 + 9, { steps: 3 });
    await page.locator(to).scrollIntoViewIfNeeded(); const b = await page.locator(to).boundingBox();
    await page.mouse.move(b.x + 80, b.y + b.height / 2, { steps: 10 }); await page.waitForTimeout(150); await page.mouse.up(); await page.waitForTimeout(400);
    assert.equal(await page.evaluate((n) => window.__polecam.pfold.of(n), T.built), await fid(page, F2), 'dragged into the folder');
    await shot(page, 'mo-computer-pane');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a backup of a filed task, restored on a phone with none of these folders: Territory › project folder made again, with the same ids', async () => {
  const one = await phone(); let zip, ids;
  try {
    ids = await one.page.evaluate((n) => { const P = window.__polecam, L = P.pfold.list(), f = L.find((x) => x.id === P.pfold.of(n)); return [L.find((x) => x.id === f.parent).id, f.id]; }, T.aud);
    zip = Buffer.from(await one.page.evaluate((n) => window.__polecam.drwShare.backup(n), T.aud), 'base64');
    assert.deepEqual(one.errors, []);
  } finally { await one.ctx.close(); }
  const two = await env.open({ projects: { 'DEMO OTHER': { recs: A.poles('DEMO OTHER', 1, { tag: 'mvoth' }), meta: { mode: 'survey', purpose: 'As-plan' } } }, project: 'DEMO OTHER', dev: { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true } });
  try {
    const { page, errors } = two;
    assert.deepEqual(await page.evaluate(() => window.__polecam.pfold.list().map((f) => f.name).sort()), ['DEMO OTHER', 'No territory'], 'this phone: its own project filed');
    await page.setInputFiles('#restoreInput', { name: 'DEMO_AUDIT_BETA_BACKUP.zip', mimeType: 'application/zip', buffer: zip });
    const q = await A.asked(page); if (q && q.b.includes('Open')) await A.press(page, 'Open');
    await until(page, (n) => window.__polecam.S.projects.includes(n) && window.__polecam.points.filter((p) => p.project === n).length === 2, T.aud, 30);
    await page.waitForTimeout(600); await page.evaluate(() => { const b = [...document.querySelectorAll('#askBox:not([hidden]) .row button')].pop(); if (b) b.click(); });
    const got = await page.evaluate((n) => { const P = window.__polecam, L = P.pfold.list(), f = L.find((x) => x.id === P.pfold.of(n)), t = f && L.find((x) => x.id === f.parent); return f && t ? [t.id, f.id, t.name, f.name, t.auto, f.auto] : null; }, T.aud);
    assert.deepEqual(got, [...ids, 'Territory T5', F2, 'terr', 'proj'], 'Territory T5 › its project folder, the same ids, the app\'s folders');
    assert.equal(await page.evaluate((n) => 'pfPath' in window.__polecam.S.meta[n], T.aud), false, 'what the backup carried is not kept twice');
    assert.deepEqual(errors, []);
  } finally { await two.ctx.close(); }
});
