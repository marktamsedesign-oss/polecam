/* REGRESSION TEST. Found: 2026-12-19 (New project form and Projects demo). Fixed in: Beta 7.66 / 2.45.67.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, email and place is made up.
   Run: node --test tests/regression/add-task-from-earlier.spec.cjs. SHOTS_DIR=folder keeps screenshots.
   What the owner asked for (B6, B7, B9; the owner's answer of 19 Dec: "it will use the asbuilt as reference but it will not create a new plan from
   that as build. it will create a list of defects to be pass down to next task defect cleanup until FAT"): a project folder's ⋯ (a right-click on a
   computer) has Add a task…, one sheet: the task (As-Built, PAT, Defects, FAT, Audit, CEF-Plan, As-Plan), what it starts from (an earlier task of
   this project, the newest picked for you; one not completed shown and not chosen), and Add. The new task goes in the same project folder, with the
   project's territory and details and its inner name.
   - An As-Built from the As-Plan: the As-Plan's records, each with the As-Plan record's photos by their ids (its own photo a link to the
     As-Plan's: no photo stored twice), and the As-Plan as its reference.
   - A PAT: starts empty (no record of the As-Built copied); the project's As-Built is its reference on the map (view only).
   - Defects from the completed PAT of this project: the same as opening that PAT shared as a file (its records, defects and photos; patId,
     fromPat, fromStage), its photos used by their ids. A PAT not completed, or one with no defects, cannot be chosen; FAT needs a completed cleanup.
   - A task's ⋯: an As-Plan offers Start As-Built from this; a completed PAT with defects Start Defects from this; each opens the sheet set so.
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

const T0 = '2026-12-10T08:00:00.000Z';
const F = 'DEMOADD_S11_PLA11_DELTA';
const SF = [['Project Name', 'DEMOADD'], ['Serial Number', 'S11'], ['PLA ID', 'PLA11'], ['Site name', 'DELTA']];
const N = { plan: `${F}_ASPLAN`, pat: `${F}_PAT`, pat2: `${F}_PAT2`, pat3: `${F}_PAT3`, built: `${F}_ASBUILT`, def: `${F}_CLEANUP`, newPat: `${F}_PAT4` };
const OTHER = 'DEMO OTHER SURVEY';
const XPH = 'adxph000000001', DPH = ['addph000000001', 'addph000000002', 'addph000000003'];
const def = (id, pid, item) => ({ id, cat: 'Pole', item, sev: 'Minor', notes: '', pid, status: 'Open', stage: 'PAT', foundAt: T0, foundBy: 'Ana Reyes', remarks: '' });
function data() {
  const plan = A.poles(N.plan, 3, { tag: 'adpln' }).map((r, i) => ({ ...r, photos: [{ pid: r.id, label: 'Photo' }, ...(i === 0 ? [{ pid: XPH, label: 'Photo 2' }] : [])] }));
  const acc = (name, tag, n, defs) => A.poles(name, n, { tag, first: 9301 }).map((r, i) => ({ ...r, status: undefined, photos: [], details: [], defs: defs[i] || [] }));
  const meta = (o) => ({ siteFields: SF, territory: 'T3', ...o });
  return {
    [N.plan]: { recs: plan, meta: meta({ mode: 'survey', purpose: 'As-plan' }) },
    [N.pat]: { recs: acc(N.pat, 'adpat', 2, [[def('d1', DPH[0], 'Leaning pole')], [def('d2', DPH[1], 'Missing tag')]]), meta: meta({ mode: 'acceptance', stage: 'PAT', completedAt: '2026-12-18T09:00:00.000Z', date: '2026-12-18' }) },
    [N.pat2]: { recs: acc(N.pat2, 'adpt2', 1, [[def('d3', DPH[2], 'Loose clamp')]]), meta: meta({ mode: 'acceptance', stage: 'PAT', date: '2026-12-19' }) },
    [N.pat3]: { recs: [], meta: meta({ mode: 'acceptance', stage: 'PAT', completedAt: '2026-12-17T09:00:00.000Z', noDefects: true, date: '2026-12-17' }) },
    [OTHER]: { recs: A.poles(OTHER, 1, { tag: 'adoth' }), meta: { mode: 'survey', purpose: 'As-plan' } },
  };
}
async function phone(dev) {
  const P = data(), photos = [...P[N.plan].recs.map((r) => r.id), XPH, ...DPH];
  const o = await env.open({ projects: P, project: OTHER, photos, dev: dev || { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true } });
  await o.page.evaluate(() => { const b = document.getElementById('pfMoveOk'); if (b && b.offsetParent) b.click(); });
  return o;
}
const shot = async (page, name) => { if (SHOTS) { await fsp.mkdir(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
async function until(page, fn, arg, s) { for (let i = 0; i < (s || 20) * 5; i++) { if (await page.evaluate(fn, arg)) return; await page.waitForTimeout(200); } throw new Error(`not so after ${s || 20} s: ${fn}`); }
async function openProjects(page) { await A.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(700); }
const menu = (page) => page.evaluate(() => (document.getElementById('pfMenu').hidden ? null : [...document.querySelectorAll('#pfMenu button, #pfMenu hr')].map((b) => (b.tagName === 'HR' ? '-' : b.textContent))));
async function menuPick(page, label) { await until(page, () => !document.getElementById('pfMenu').hidden, null, 10); await page.evaluate((l) => { const b = [...document.querySelectorAll('#pfMenu button')].find((x) => x.textContent === l); if (!b) throw new Error(`no ${l}`); b.click(); }, label); await page.waitForTimeout(350); }
const fid = (page, name) => page.evaluate((n) => (window.__polecam.pfold.list().find((f) => f.name === n) || {}).id || '', name);
const fRow = async (page, box, name) => `#${box} [data-pf="f:${await fid(page, name)}"]`;
async function folderMenu(page, box, name) { await page.click(`${await fRow(page, box, name)} .pf-more`); await page.waitForTimeout(250); return menu(page); }
/** Esc in the open menu (where the keyboard is). */
async function menuEsc(page) { await page.evaluate(() => { const b = document.querySelector('#pfMenu button'); if (b) b.focus(); }); await page.keyboard.press('Escape'); await page.waitForTimeout(200); assert.equal(await page.evaluate(() => document.getElementById('pfMenu').hidden), true); }
async function taskMenu(page, name) { await page.click(`#taskList button.tmtool.pfmove[aria-label="More ${name}"]`); await page.waitForTimeout(250); return menu(page); }
/** The sheet as the user sees it. */
const sheet = (page) => page.evaluate(() => {
  const $ = (id) => document.getElementById(id), vis = (id) => !$(id).hidden, chips = (id) => [...$(id).querySelectorAll('button')].map((b) => ({ t: b.textContent, on: b.getAttribute('aria-pressed') === 'true', off: b.disabled }));
  return { open: vis('addTask'), fold: $('addTaskFold').textContent, tiles: [...$('addTaskTiles').querySelectorAll('button')].map((b) => ({ t: b.textContent, on: b.getAttribute('aria-pressed') === 'true' })), kErr: vis('addTaskKErr'),
    from: vis('addTaskFromBox') ? { q: $('addTaskFT').textContent, chips: chips('addTaskFrom'), hint: $('addTaskFromHint').textContent, err: vis('addTaskFErr') } : null,
    hint: vis('addTaskHint') ? $('addTaskHint').textContent : '', who: vis('addTaskWhoBox'), go: $('addTaskGo').textContent };
});
const tile = (page, label) => page.evaluate((l) => [...document.querySelectorAll('#addTaskTiles button')].find((b) => b.textContent === l).click(), label);
/** The photo store, raw: each entry's id, whether it keeps a picture, and the photo it links to. */
const store = (page) => page.evaluate(async () => {
  const d = await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const L = await new Promise((res) => { const q = d.transaction('photos').objectStore('photos').getAll(); q.onsuccess = () => res(q.result); q.onerror = () => res([]); }); d.close();
  return Object.fromEntries(L.map((x) => [x.id, { pic: !!(x.clean || x.thumb), link: x.link || '' }]));
});
const recsOf = (page, n) => page.evaluate((n) => JSON.parse(JSON.stringify(window.__polecam.points.filter((p) => p.project === n).sort((a, b) => (String(a.patId || a.fromPlan || a.id) < String(b.patId || b.fromPlan || b.id) ? -1 : 1)))), n);
const metaOf = (page, n) => page.evaluate((n) => JSON.parse(JSON.stringify(window.__polecam.S.meta[n] || null)), n);

test('Add a task on a phone: As-Built from the As-Plan (its photos by their ids, the As-Plan its reference), then a PAT with the As-Built as its reference', async () => {
  const { ctx, page, errors } = await phone();
  try {
    const folder = await fid(page, F); assert.ok(folder, 'the project folder made at the move-over');
    await openProjects(page);
    const M = await folderMenu(page, 'taskList', F);
    assert.ok(M.includes('Add a task…'), `the folder's ⋯ has Add a task…: ${JSON.stringify(M)}`);
    for (const t of ['Open on the map', 'Share the project…', 'Rename…', 'Cut', 'Move to folder…', 'Delete project…']) assert.ok(M.includes(t), `and still ${t}`);
    await menuPick(page, 'Add a task…');
    let s = await sheet(page);
    assert.equal(s.open, true, 'the sheet opens'); assert.equal(s.fold, F, 'it names the project folder');
    assert.deepEqual(s.tiles.map((x) => x.t), ['As-Built', 'PAT', 'Defects', 'FAT', 'Audit', 'CEF-Plan', 'As-Plan']); assert.ok(s.tiles.every((x) => !x.on), 'no task chosen for you');
    assert.equal(s.from, null); assert.equal(s.who, false, 'no team: no Who does it');
    const n0 = await page.evaluate(() => window.__polecam.S.projects.length);
    await page.click('#addTaskGo'); s = await sheet(page);
    assert.equal(s.kErr, true, 'Add with no task: "Choose a task."'); assert.equal(await page.evaluate(() => window.__polecam.S.projects.length), n0, 'nothing made');
    await tile(page, 'As-Built'); await page.waitForTimeout(150); s = await sheet(page);
    assert.equal(s.kErr, false); assert.equal(s.from.q, 'From As-Plan');
    assert.deepEqual(s.from.chips, [{ t: 'As-Plan', on: true, off: false }, { t: 'Start empty', on: false, off: false }], 'the As-Plan of this project picked for you; or Start empty');
    assert.match(s.from.hint, /photos are used as they are, not copied/);
    await shot(page, 'add-asbuilt');
    const before = await store(page), pics0 = Object.values(before).filter((x) => x.pic).length;
    await page.click('#addTaskGo');
    await until(page, (n) => window.__polecam.S.project === n, N.built, 30);
    assert.equal(await page.evaluate(() => document.getElementById('addTask').hidden), true, 'the sheet closes');
    // the new task: in the same project folder, with the project's territory, details and inner name
    const m = await metaOf(page, N.built);
    assert.equal(m.purpose, 'As-built'); assert.equal(m.folder, folder, 'in the same project folder'); assert.equal(m.territory, 'T3'); assert.deepEqual(m.siteFields, SF); assert.equal(m.fromPlan.name, N.plan);
    assert.ok(await page.evaluate(([n, f]) => window.__polecam.pfAuto.tasks(f).includes(n), [N.built, folder]), 'listed in that folder');
    // its records: the As-Plan's, each with the As-Plan record's photos by their ids; its own photo a link (no photo stored twice)
    const plan = await recsOf(page, N.plan), built = await recsOf(page, N.built), links = await page.evaluate(() => window.__polecam.pfAuto.links());
    assert.equal(built.length, 3);
    built.forEach((r, i) => {
      assert.equal(r.fromPlan, plan[i].id); assert.equal(r.photos[0].pid, r.id, 'its own photo under its id, as every record');
      assert.equal(links[r.id], plan[i].id, 'a link to the As-Plan record\'s photo');
    });
    assert.deepEqual(built[0].photos.map((x) => x.pid), [built[0].id, XPH], 'its second photo: the As-Plan\'s, by its id');
    const after = await store(page);
    assert.equal(Object.values(after).filter((x) => x.pic).length, pics0, 'no picture stored twice');
    for (const r of built) assert.deepEqual(after[r.id], { pic: false, link: plan.find((p) => p.id === r.fromPlan).id });
    for (const r of built) assert.equal(await page.evaluate((id) => window.__polecam.cef.has(id), r.id), true, 'each shows its photo (read through the link)');
    assert.equal(await page.evaluate((n) => (window.__polecam.S.refs[n] || {}).name, N.built), `${N.plan} (As-Plan)`, 'the As-Plan is its reference');
    // a PAT: starts empty; the As-Built its reference on the map (view only)
    await openProjects(page); await folderMenu(page, 'taskList', F); await menuPick(page, 'Add a task…');
    await tile(page, 'PAT'); await page.waitForTimeout(150); s = await sheet(page);
    assert.equal(s.from, null, 'a PAT starts from nothing'); assert.match(s.hint, /Starts empty: only the defects you find/); assert.match(s.hint, /reference on the map is the As-Built “As-Built” \(view only\)/);
    await page.click('#addTaskGo');
    await until(page, (n) => window.__polecam.S.project === n, N.newPat, 30);
    const pm = await metaOf(page, N.newPat);
    assert.equal(pm.mode, 'acceptance'); assert.equal(pm.stage, 'PAT'); assert.equal(pm.folder, folder); assert.deepEqual(pm.siteFields, SF);
    assert.equal((await recsOf(page, N.newPat)).length, 0, 'no record of the As-Built copied into the PAT');
    assert.equal(await page.evaluate((n) => (window.__polecam.S.refs[n] || {}).name, N.newPat), `${N.built} (As-Built)`, 'the As-Built is its reference');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('Defects from the completed PAT of this project: the same as the PAT shared as a file; one not completed, or with no defects, not chosen; the tasks\' next-task items', async () => {
  const { ctx, page, errors } = await phone();
  try {
    const folder = await fid(page, F);
    await openProjects(page);
    // the task's ⋯: next-task items (All: the completed tasks listed too)
    await page.evaluate(() => [...document.querySelectorAll('#projects .chip')].find((b) => /^All · /.test(b.textContent)).click()); await page.waitForTimeout(300);
    let M = await taskMenu(page, N.plan); assert.ok(M.includes('Start As-Built from this'), JSON.stringify(M)); assert.ok(!M.includes('Start As-Built and send…'), 'no team: no send');
    await menuEsc(page);
    M = await taskMenu(page, N.pat2); assert.ok(!M.includes('Start Defects from this'), 'a PAT not completed: no Defects');
    await menuEsc(page);
    M = await taskMenu(page, N.pat3); assert.ok(!M.includes('Start Defects from this'), 'a PAT with no defects: no Defects');
    await menuEsc(page);
    M = await taskMenu(page, N.pat); assert.ok(M.includes('Start Defects from this'), JSON.stringify(M));
    await menuPick(page, 'Start Defects from this');
    let s = await sheet(page);
    assert.deepEqual(s.tiles.filter((x) => x.on).map((x) => x.t), ['Defects']); assert.equal(s.from.q, 'From PAT');
    assert.deepEqual(s.from.chips, [{ t: 'PAT', on: true, off: false }, { t: 'PAT 3 (no defects)', on: false, off: true }, { t: 'PAT 2 (not completed)', on: false, off: true }], 'the newest first (completed, else its last edit); the PAT picked; the others shown, not chosen');
    assert.match(s.from.hint, /Uses the PAT’s defects and photos, not copied/);
    // FAT: no completed cleanup in this project yet
    await tile(page, 'FAT'); await page.waitForTimeout(150); s = await sheet(page);
    assert.equal(s.from.q, 'From Defects'); assert.deepEqual(s.from.chips, []); assert.match(s.from.hint, /No Defects in this project/);
    await page.click('#addTaskGo'); s = await sheet(page); assert.equal(s.from.err, true, 'FAT with nothing to start from: "Choose what it starts from."');
    await tile(page, 'Defects'); await page.waitForTimeout(150);
    await shot(page, 'add-defects');
    const pics0 = Object.values(await store(page)).filter((x) => x.pic).length;
    await page.click('#addTaskGo');
    await until(page, (n) => window.__polecam.S.project === n, N.def, 30);
    const m = await metaOf(page, N.def);
    assert.equal(m.mode, 'acceptance'); assert.equal(m.stage, 'Cleanup'); assert.equal(m.fromPat, N.pat); assert.equal(m.fromStage, 'PAT'); assert.equal(m.fromProject, N.pat);
    assert.equal(m.folder, folder, 'in the same project folder'); assert.equal(m.territory, 'T3'); assert.deepEqual(m.siteFields, SF);
    assert.equal(Object.values(await store(page)).filter((x) => x.pic).length, pics0, 'the PAT\'s photos used by their ids: none stored twice');
    const pat = await recsOf(page, N.pat), mine = await recsOf(page, N.def);
    assert.deepEqual(mine.map((r) => r.patId), pat.map((r) => r.id), 'each PAT record once, by its patId');
    assert.deepEqual(mine.map((r) => r.defs.map((d) => d.pid)), [[DPH[0]], [DPH[1]]], 'the defects\' photos by their ids');
    // the same PAT shared as a file and opened as New project opens it: the same records, defects and photos
    await page.evaluate((n) => { window.__polecam.S.project = n; }, N.pat);
    const b64 = await page.evaluate(() => window.__polecam.pfAuto.accKmz());
    const fileName = await page.evaluate(([b, n]) => window.__polecam.pfAuto.stageFile(b, 'Cleanup', n), [b64, 'DEMO FILE CLEANUP']);
    assert.equal(fileName, 'DEMO FILE CLEANUP');
    const file = await recsOf(page, fileName), fm = await metaOf(page, fileName);
    const strip = (L) => L.map((r) => { const { id, project, updated, ...rest } = r; return rest; });
    assert.deepEqual(strip(mine), strip(file), 'the records: as from the file');
    for (const k of ['mode', 'stage', 'fromPat', 'fromStage', 'siteFields', 'territory']) assert.deepEqual(m[k], fm[k], `the details' ${k}: as from the file`);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('Add a task on a computer: a right-click on the project folder; Esc and ✕ close the sheet; the row\'s ⋯ too', async () => {
  const { ctx, page, errors } = await phone({ viewport: { width: 1366, height: 900 } });
  try {
    await openProjects(page);
    await page.click(await fRow(page, 'taskList', F), { button: 'right' }); await page.waitForTimeout(250);
    const M = await menu(page); assert.ok(M && M.includes('Add a task…'), `the right-click menu: ${JSON.stringify(M)}`);
    await menuPick(page, 'Add a task…'); assert.equal((await sheet(page)).open, true);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200); assert.equal((await sheet(page)).open, false, 'Esc closes it');
    await folderMenu(page, 'taskList', F); await menuPick(page, 'Add a task…'); assert.equal((await sheet(page)).open, true);
    await page.click('#addTaskX'); await page.waitForTimeout(200); assert.equal((await sheet(page)).open, false, '✕ closes it');
    const box = await page.evaluate(() => { document.getElementById('addTask').hidden = false; const r = document.getElementById('addTask').getBoundingClientRect(); document.getElementById('addTask').hidden = true; return [r.width, r.right]; });
    assert.ok(box[0] <= 560 && box[1] <= 1366, `the sheet fits: ${box}`);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
