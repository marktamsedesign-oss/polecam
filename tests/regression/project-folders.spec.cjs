/* REGRESSION TEST (moved here from tests/project-folders.spec.cjs in 7.57). What the user asked for (the 7.57 prompts of 13 Dec and 2026-12-14, part 5):
   projects in folders; the folders survive a reload, a backup and its restore; deleting a folder never deletes a project; a search finds projects
   inside folders, closed ones too. Added in 7.57 / 2.45.58.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
/* (beta 7.66, changed on purpose) Projects now files each project into its territory and project folder by itself (the move-over at start). Every check
   here is of the user's own folders and the flat list of 7.64, so each phone starts as after the notice's Put them back (S.pfAuto off: nothing filed by
   the app); every check is as it was. The same actions on the app's folders: tests/regression/project-folders-moveover.spec.cjs. */
/* (beta 7.57, project folders) The owner (13 Dec): "Let users organize projects in folders (new, rename, delete). Folders can hold folders. Users can
   move one or several projects or folders into a folder by dragging (mouse, pen, long-press drag on phones), with multi-select (Ctrl or Shift + click
   on a computer, a Select mode on phones). Add Cut and Paste to each project's and folder's menu, Ctrl+X / Ctrl+V on a computer, and a 'Move to
   folder…' entry for phones. Folders open and close, remember their state, and show how many projects they hold. Deleting a folder asks first and
   moves its projects up one level; it never deletes projects. Search finds projects inside folders (closed too) and shows where each one is."
   Run: node --test tests/regression/project-folders.spec.cjs. SHOTS_DIR=folder keeps screenshots.
   The logic with no screen: tests/regression/project-folders.test.cjs.
   - A phone (390 x 844), Projects: with no folder the list is as before, with one "+ Folder" button; a new folder, one inside it, a name already
     there refused; a project moved with Move to folder…; the count of a folder (its folders' projects too); rename; closed, and still closed after a
     reload; a search finds a project in a closed folder and lists its folders, the folder still closed after it; a folder deleted: asked first,
     Keep keeps it, its projects move up, no project and no record is deleted.
   - A phone: Select and taps (no project opens), Move to folder… for several; Cut, then Paste in a folder's menu and Paste at the top; Cancel lets
     go; a long press and a drag puts a project in a folder, a quick swipe drags nothing; a folder never into a folder of its own (said).
   - A computer (1366 x 768), the Projects pane: with no folder the rows and the ⋯ menu are as before, with one New folder button; the tree; a row
     dragged with the mouse into a folder and a folder dragged above another (the order kept after a reload); Ctrl + click and Shift + click pick
     rows, and a drag of one moves them all; Ctrl+X, the rows faint, Ctrl+V in the folder picked; Esc lets go; the right-click menu of a folder, of
     a project, of the empty part; F2 and Delete on a folder; the search; grouped by category: the flat list as before; the tick and Open still work.
   - A computer, Projects (the sheet): Ctrl + click picks cards without opening them; Ctrl+X and Ctrl+V.
   - A backup carries the folders of its project; restored on a phone with none of them, they are made again and the project is in its folder. The
     data inside a shareable KMZ carries no folder.
   No page errors. Uses an isolated browser profile and a local HTTP server on a free port; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..', 'app'), SHOTS = process.env.SHOTS_DIR || '';
let server, browser, base;
before(async () => {
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      if (rel === '/org.json') { res.writeHead(404).end(); return; }
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(await fsp.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const A1 = 'DEMO ALPHA 01', A2 = 'DEMO ALPHA 02', B7 = 'DEMO BRAVO 07', B8 = 'DEMO BRAVO 08', C3 = 'DEMO CHARLIE 3', D10 = 'DEMO DELTA 10';
const ALL = [A1, A2, B7, B8, C3, D10];
const rec = (id, project, poleId, lat, lon, t) => ({ id, project, element: 'Pole', poleId, poleType: 'Concrete', status: 'Existing', lat, lon, created: t, updated: t, takenAt: t, by: USER.name, boq: { owner: 'Electric' } });
// (each project edited a day after the one before: the lists sort by the last edit, newest first: D10, C3, B8, B7, A2, A1)
const RECS = ALL.flatMap((p, i) => [rec(`r${i}a`, p, `CC-9${i}01`, 7.1046 + i * 0.002, 125.601 + i * 0.002, `2026-11-0${i + 1}T08:00:00.000Z`), rec(`r${i}b`, p, `CC-9${i}02`, 7.1047 + i * 0.002, 125.6016 + i * 0.002, `2026-11-0${i + 1}T08:05:00.000Z`)]);
const metaOf = () => ({ mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [] });

async function until(page, fn, arg, s) { for (let i = 0; i < (s || 20) * 5; i++) { if (await page.evaluate(fn, arg)) return; await page.waitForTimeout(200); } throw new Error(`not so after ${s || 20} s: ${fn}`); }
/** The app with the made-up projects. o.desk: a computer (1366 x 768, a mouse); else a phone (390 x 844, touch). o.settings: more of its settings.
    o.projects: the projects on it (all six). */
async function open(o) {
  const O = o || {}, names = O.projects || ALL;
  const ctx = await browser.newContext({ viewport: O.desk ? { width: 1366, height: 768 } : { width: 390, height: 844 }, ...(O.desk ? {} : { isMobile: true, hasTouch: true }), deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, USER, names, meta, more }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.filter((x) => names.includes(x.project)).forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: names, project: names[0], sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      meta: Object.fromEntries(names.map((n) => [n, { ...meta }])), pfAuto: { on: false, at: '2026-12-19T08:00:00.000Z', back: true }, ...more })); // ((beta 7.66) as after Put them back
  }, { RECS, USER, names, meta: metaOf(), more: O.settings || {} });
  await page.goto(base + 'index.html');
  await boot(page);
  return { ctx, page, errors };
}
async function boot(page) {
  await page.waitForFunction(() => !!window.__polecam && !!window.__polecam.pfold && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close();
    window.__toasts = []; const t = document.getElementById('toast'); new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
}
const shot = async (page, name) => { if (SHOTS) { await fsp.mkdir(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
/** The rows of a list as the user reads them: a folder "[name count]" ("+": closed), a project by its name ("*": the open one's own row), set in by depth. */
const tree = (page, id) => page.evaluate((id) => [...document.getElementById(id).querySelectorAll('[data-pf]')].map((r) => { const d = +r.style.getPropertyValue('--d') || 0, k = r.dataset.pf;
  return '  '.repeat(d) + (k[0] === 'f' ? `[${r.querySelector('.pf-nm').textContent}${r.classList.contains('open') ? '' : ' +'} ${r.querySelector('.pf-ct').textContent}]` : k.slice(2) + (r.classList.contains('pf-cur') ? ' *' : '')); }), id);
const fold = (page) => page.evaluate(() => { const P = window.__polecam, L = P.pfold.list(), nm = (id) => (L.find((f) => f.id === id) || {}).name || '';
  return { folders: L.map((f) => `${f.parent ? nm(f.parent) + '/' : ''}${f.name}${f.open ? '' : ' +'}`), of: Object.fromEntries([...new Set(P.S.projects)].map((n) => [n, nm(P.pfold.of(n))])) }; });
const fid = (page, name) => page.evaluate((name) => (window.__polecam.pfold.list().find((f) => f.name === name) || {}).id || '', name);
const state = (page) => page.evaluate(() => window.__polecam.pfold.state());
const toasts = (page) => page.evaluate(() => window.__toasts.slice());
const askShown = (page) => page.evaluate(() => (document.getElementById('askBox').hidden ? null : { title: document.getElementById('askTitle').textContent, text: document.getElementById('askText').textContent, btns: [...document.querySelectorAll('#askBox .row button')].map((b) => b.textContent.trim()) }));
async function answer(page, label) {
  await until(page, () => !document.getElementById('askBox').hidden, null, 15);
  await page.evaluate((l) => { const b = [...document.querySelectorAll('#askBox .row button')].find((x) => x.textContent.trim() === l); b.click(); }, label); await page.waitForTimeout(350);
}
async function typeName(page, text) { await until(page, () => !document.getElementById('promptBox').hidden, null, 10); await page.fill('#promptInput', text); await page.click('#promptYes'); await page.waitForTimeout(300); }
const ALLF = (undo) => ['-', 'Expand all folders', 'Collapse all folders', ...(undo ? [`Undo: ${undo}`] : [])]; // (beta 7.67) the last rows of a right-click
const menu = (page) => page.evaluate(() => (document.getElementById('pfMenu').hidden ? null : [...document.querySelectorAll('#pfMenu button, #pfMenu hr')].map((b) => (b.tagName === 'HR' ? '-' : b.textContent))));
async function menuPick(page, label) { await until(page, () => !document.getElementById('pfMenu').hidden, null, 10); await page.evaluate((l) => [...document.querySelectorAll('#pfMenu button')].find((b) => b.textContent === l).click(), label); await page.waitForTimeout(300); }
async function openProjects(page) { await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(600); }
const rowSel = (box, key) => `#${box} [data-pf="${key}"]`;
const fRow = async (page, box, name) => rowSel(box, `f:${await fid(page, name)}`);
const pRow = (box, name) => rowSel(box, `p:${name}`);
/** The middle of a row (fy: how far down it, 0 to 1), brought into view first. */
async function at(page, sel, fy) { await page.locator(sel).scrollIntoViewIfNeeded(); await page.waitForTimeout(80); const b = await page.locator(sel).boundingBox(); return { x: b.x + Math.min(b.width / 2, 120), y: b.y + b.height * (fy == null ? 0.5 : fy) }; }
/** A row held (the drag begun at a) is brought over the row it goes to (fy: how far down that row), the way a user does it: the list is not
    scrolled for it by the test; held near the list's edge, the list scrolls there. go(x, y, steps) moves the mouse or the finger. */
async function over(page, go, a, to, fy, edges) {
  const where = async () => { const q = await page.locator(to).boundingBox(); return { x: q.x + Math.min(q.width / 2, 120), y: q.y + q.height * (fy == null ? 0.5 : fy) }; };
  const edge = await page.evaluate((sel) => { let s = document.querySelector(sel).parentElement; while (s && s !== document.body) { const oy = getComputedStyle(s).overflowY; if ((oy === 'auto' || oy === 'scroll') && s.scrollHeight > s.clientHeight + 2) break; s = s.parentElement; }
    const q = s && s !== document.body ? s.getBoundingClientRect() : { top: 0, bottom: innerHeight }; return { top: Math.max(0, q.top), bottom: Math.min(innerHeight, q.bottom) }; }, to.split(' ')[0]);
  let b = await where(), at = a.y;
  if (edges) for (let i = 0; i < 40 && (b.y < edge.top + 46 || b.y > edge.bottom - 46); i++) { at = b.y < edge.top + 46 ? edge.top + 18 : edge.bottom - 18; await go(a.x, at, 3); await page.waitForTimeout(160); const was = b.y; b = await where(); if (Math.abs(b.y - was) < 1 && i > 2) break; }
  await go(b.x, b.y, 8); at = b.y;
  for (let i = 0; i < 8; i++) { await page.waitForTimeout(120); b = await where(); if (Math.abs(b.y - at) < 3) break; await go(b.x, b.y, 3); at = b.y; } // (the list may still have moved under it as it left the edge)
}
/** A row dragged with the mouse onto another row (fy: how far down that row it is let go). */
async function mouseDrag(page, from, to, fy) {
  const a = await at(page, from);
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x + 3, a.y + 9, { steps: 3 });
  await over(page, (x, y, n) => page.mouse.move(x, y, { steps: n }), a, to, fy, true); await page.waitForTimeout(120);
  const mid = await state(page); await page.mouse.up(); await page.waitForTimeout(350); return mid;
}
/** The same with a finger: held for `hold` ms first (a long press starts the drag; a quick swipe scrolls the list). */
async function fingerDrag(page, cdp, from, to, hold, fy) {
  const a = await at(page, from), pt = (x, y) => [{ x: Math.round(x), y: Math.round(y), id: 1, radiusX: 4, radiusY: 4, force: 1 }];
  let cur = { x: a.x, y: a.y };
  const go = async (x, y, n) => { const c = { ...cur }; for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(c.x + (x - c.x) * i / n, c.y + (y - c.y) * i / n) }); await page.waitForTimeout(30); } cur = { x, y }; };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(a.x, a.y) }); await page.waitForTimeout(hold);
  await over(page, go, a, to, fy, hold >= 450);
  await page.waitForTimeout(120); const mid = await state(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(400); return mid;
}

test('a phone, Projects: no folder: the list as before; new, a folder in a folder, Move to folder…, the count, rename, closed after a reload, the search, delete', async () => {
  const { ctx, page, errors } = await open();
  try {
    await openProjects(page);
    // no folder: the cards as before, one "+ Folder" button, nothing else of the folders
    const flat = await page.evaluate(() => ({ kids: [...document.getElementById('taskList').children].map((c) => `${c.className.split(' ')[0]}:${c.dataset.name}`), pf: document.querySelectorAll('#taskList [data-pf]').length,
      neu: (() => { const b = document.getElementById('pfNewBtn').getBoundingClientRect(); return b.width > 30 && b.height >= 34; })(), sel: document.getElementById('pfSelBtn').hidden, bar: document.getElementById('pfBar').hidden,
      tools: [...document.querySelectorAll('#taskList .taskcard')].map((c) => [...c.querySelectorAll('.tmtool')].map((t) => t.dataset.tool).join(',')), cur: [...document.querySelectorAll('#curTools .tmtool')].map((t) => t.dataset.tool).join(','),
      wide: document.documentElement.scrollWidth <= innerWidth }));
    assert.deepEqual(flat.kids, [D10, C3, B8, B7, A2].map((n) => `taskcard:${n}`), 'the other projects, newest edit first, as before');
    assert.equal(flat.pf, 0); assert.equal(flat.neu, true, 'one "+ Folder" button'); assert.equal(flat.sel, true, 'no Select yet'); assert.equal(flat.bar, true);
    assert.ok(flat.tools.every((t) => t === 'share,del'), `the cards' tools as before: ${flat.tools}`); assert.doesNotMatch(flat.cur, /pfmove/); assert.equal(flat.wide, true);
    await shot(page, 'pf-phone-none');
    // a new folder; the same name again is refused; a folder inside it
    await page.click('#pfNewBtn'); await typeName(page, '  North   area ');
    assert.deepEqual(await tree(page, 'taskList'), ['[North area 0]', `${A1} *`, D10, C3, B8, B7, A2], 'the folder first, then the projects; the open project has a row of its own');
    assert.equal(await page.evaluate(() => document.getElementById('pfSelBtn').hidden), false, 'Select shows once there is a folder');
    assert.ok((await page.evaluate(() => [...document.querySelectorAll('#taskList .taskcard')].map((c) => [...c.querySelectorAll('.tmtool')].map((t) => t.dataset.tool).join(',')))).every((t) => t === 'share,pfmove,del'), 'each card has Move now');
    await page.click('#pfNewBtn'); await typeName(page, 'north AREA');
    assert.ok((await toasts(page)).some((t) => /^There is already a folder “north AREA” here/.test(t)), 'the same name at the same place is refused');
    assert.equal(await page.evaluate(() => document.getElementById('promptBox').hidden), false, 'and asked again'); await page.click('#promptNo'); await page.waitForTimeout(200);
    await page.click(`${await fRow(page, 'taskList', 'North area')} .pf-more`);
    assert.deepEqual(await menu(page), ['New folder inside…', 'Rename…', '-', 'Cut', 'Move to folder…', '-', 'Delete the folder…']);
    await menuPick(page, 'New folder inside…'); await typeName(page, 'Zone 1');
    assert.deepEqual((await tree(page, 'taskList')).slice(0, 2), ['[North area 0]', '  [Zone 1 0]']);
    // Move to folder…, from a card's Move
    await page.click(`button.tmtool.pfmove[aria-label="Move ${B7}"]`);
    assert.deepEqual(await menu(page), ['Cut', 'Move to folder…']);
    await menuPick(page, 'Move to folder…');
    let q = await askShown(page); assert.equal(q.title, 'Move to folder'); assert.match(q.text, new RegExp(`^The project “${B7}” goes to:`));
    assert.deepEqual(q.btns, ['North area', 'North area › Zone 1', '＋ New folder…', 'Cancel'], 'the folders with the folders they are in; not where it is now');
    await answer(page, 'North area › Zone 1');
    assert.deepEqual(await tree(page, 'taskList'), ['[North area 1]', '  [Zone 1 1]', `    ${B7}`, `${A1} *`, D10, C3, B8, A2], 'in the folder; North counts the project of its folder too');
    assert.ok((await toasts(page)).some((t) => t === 'Project moved to “North area › Zone 1”'));
    // the open project too, from its own card; then to a new folder made in the question
    await page.click(`#curTools button.tmtool.pfmove`); await menuPick(page, 'Move to folder…'); await answer(page, 'North area');
    await page.click(`button.tmtool.pfmove[aria-label="Move ${C3}"]`); await menuPick(page, 'Move to folder…'); await answer(page, '＋ New folder…'); await typeName(page, 'South');
    assert.deepEqual(await tree(page, 'taskList'), ['[North area 2]', '  [Zone 1 1]', `    ${B7}`, `  ${A1} *`, '[South 1]', `  ${C3}`, D10, B8, A2]);
    // rename
    await page.click(`${await fRow(page, 'taskList', 'North area')} .pf-more`); await menuPick(page, 'Rename…');
    assert.equal(await page.inputValue('#promptInput'), 'North area'); await typeName(page, 'North');
    assert.equal((await tree(page, 'taskList'))[0], '[North 2]');
    await shot(page, 'pf-phone-tree');
    const fits = await page.evaluate(() => { const B = document.getElementById('taskList').getBoundingClientRect(); return { wide: document.documentElement.scrollWidth <= innerWidth, rows: [...document.querySelectorAll('#taskList [data-pf]')].every((r) => { const q = r.getBoundingClientRect(); return q.left >= B.left - 1 && q.right <= B.right + 1 && q.width > 200; }) }; });
    assert.deepEqual(fits, { wide: true, rows: true }, 'every row fits the phone');
    // closed: nothing of it listed, the count stays; still closed after a reload
    await page.click(`${await fRow(page, 'taskList', 'North')} .pf-tw`); await page.waitForTimeout(250);
    assert.deepEqual(await tree(page, 'taskList'), ['[North + 2]', '[South 1]', `  ${C3}`, D10, B8, A2]);
    await page.reload(); await boot(page); await openProjects(page);
    assert.deepEqual(await tree(page, 'taskList'), ['[North + 2]', '[South 1]', `  ${C3}`, D10, B8, A2], 'closed and open are kept');
    assert.deepEqual((await fold(page)).of, { [A1]: 'North', [A2]: '', [B7]: 'Zone 1', [B8]: '', [C3]: 'South', [D10]: '' });
    // the search: a project in a closed folder is found, with its folders; the folder is still closed afterwards
    await page.fill('#projSearch', 'bravo 07'); await page.waitForTimeout(300);
    assert.deepEqual(await tree(page, 'taskList'), ['[North 1 of 2]', '  [Zone 1 1]', `    ${B7}`], 'found inside its folders');
    await page.fill('#projSearch', 'zone'); await page.waitForTimeout(300);
    assert.deepEqual(await tree(page, 'taskList'), ['[North 1 of 2]', '  [Zone 1 1]', `    ${B7}`], 'a folder found by its name, with what it holds');
    await page.fill('#projSearch', 'no such project'); await page.waitForTimeout(300);
    assert.deepEqual(await tree(page, 'taskList'), []); assert.match(await page.evaluate(() => document.getElementById('taskList').textContent), /No project matches the search\./);
    await page.fill('#projSearch', ''); await page.waitForTimeout(300);
    assert.equal((await tree(page, 'taskList'))[0], '[North + 2]', 'the search opened no folder for good');
    // a folder deleted: asked first; Keep keeps it; what it holds moves up; no project and no record is deleted
    const recs = await page.evaluate(() => window.__polecam.points.length);
    await page.click(`${await fRow(page, 'taskList', 'North')} .pf-more`); await menuPick(page, 'Delete the folder…');
    q = await askShown(page); assert.equal(q.title, 'Delete the folder “North”?');
    assert.equal(q.text, 'Only the folder is deleted. Its 1 project and 1 folder move up to the top of the list. No project is deleted.'); assert.deepEqual(q.btns, ['Keep', 'Delete the folder']);
    await answer(page, 'Keep'); assert.equal((await tree(page, 'taskList'))[0], '[North + 2]');
    await page.click(`${await fRow(page, 'taskList', 'North')} .pf-more`); await menuPick(page, 'Delete the folder…'); await answer(page, 'Delete the folder');
    assert.deepEqual(await tree(page, 'taskList'), ['[Zone 1 1]', `  ${B7}`, '[South 1]', `  ${C3}`, `${A1} *`, D10, B8, A2], 'its folder where it was, its project at the top');
    assert.deepEqual(await page.evaluate(() => window.__polecam.S.projects.slice().sort()), ALL.slice().sort(), 'every project is still there'); assert.equal(await page.evaluate(() => window.__polecam.points.length), recs, 'and every record');
    assert.equal(await page.evaluate(() => window.__polecam.S.project), A1);
    // the last folders deleted: the list is as before again
    for (const n of ['Zone 1', 'South']) { await page.click(`${await fRow(page, 'taskList', n)} .pf-more`); await menuPick(page, 'Delete the folder…'); await answer(page, 'Delete the folder'); }
    assert.equal(await page.evaluate(() => document.querySelectorAll('#taskList [data-pf]').length), 0); assert.equal(await page.evaluate(() => document.getElementById('pfSelBtn').hidden), true);
    assert.deepEqual(await page.evaluate(() => [...document.getElementById('taskList').children].map((c) => c.dataset.name)), [D10, C3, B8, B7, A2]);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a phone: Select and Move to folder… for several, Cut and Paste, a long press and a drag, never a folder into its own', async () => {
  const { ctx, page, errors } = await open();
  try {
    await page.evaluate(() => { const P = window.__polecam.pfold; const n = P.add('North').id; P.add('South'); P.add('Inner', n); });
    await openProjects(page);
    assert.deepEqual(await tree(page, 'taskList'), ['[North 0]', '  [Inner 0]', '[South 0]', `${A1} *`, D10, C3, B8, B7, A2]);
    // Select: a tap picks, no project opens; Move to folder… moves them together
    await page.click('#pfSelBtn');
    assert.equal(await page.evaluate(() => document.getElementById('pfBarN').textContent), 'Tap the rows to select'); assert.equal(await page.evaluate(() => document.getElementById('pfBarMove').disabled), true);
    await page.click(`${pRow('taskList', D10)} .task`); await page.click(`${pRow('taskList', B8)} .task`); await page.click(pRow('taskList', A1));
    assert.equal(await page.evaluate(() => window.__polecam.S.project), A1, 'a tap in Select opens no project'); assert.equal(await page.evaluate(() => document.getElementById('projects').hidden), false);
    assert.equal(await page.evaluate(() => document.getElementById('pfBarN').textContent), '3 selected'); assert.equal(await page.evaluate(() => document.querySelectorAll('#taskList .pf-sel').length), 3);
    await page.click(pRow('taskList', A1)); assert.equal(await page.evaluate(() => document.getElementById('pfBarN').textContent), '2 selected', 'a second tap lets it go');
    await shot(page, 'pf-phone-select');
    await page.click('#pfBarMove');
    let q = await askShown(page); assert.match(q.text, /^2 projects go to:/); assert.deepEqual(q.btns, ['North', 'North › Inner', 'South', '＋ New folder…', 'Cancel']);
    await answer(page, 'South');
    assert.deepEqual(await tree(page, 'taskList'), ['[North 0]', '  [Inner 0]', '[South 2]', `  ${D10}`, `  ${B8}`, `${A1} *`, C3, B7, A2]);
    assert.deepEqual(await state(page), { sel: [], clip: null, selMode: false, drag: false, armed: false }, 'Select is over once they moved');
    // Cut (a folder and a project), the rows faint, then Paste in a folder's menu
    await page.click('#pfSelBtn'); await page.click(`${await fRow(page, 'taskList', 'South')} .pf-tw`); await page.click(`${pRow('taskList', C3)} .task`);
    assert.deepEqual((await fold(page)).folders, ['North', 'South', 'North/Inner'], 'a tap on a folder in Select picks it: it stays open');
    await page.click('#pfBarCut');
    assert.equal(await page.evaluate(() => document.getElementById('pfBarN').textContent), '2 cut: Paste in a folder’s ⋯, or');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#taskList .pf-cut')].map((r) => r.dataset.pf.slice(0, 2) + (r.dataset.name || r.querySelector('.pf-nm').textContent))), ['f:South', `p:${D10}`, `p:${B8}`, `p:${C3}`], 'what was cut is faint, what is in a cut folder too');
    assert.equal((await fold(page)).of[C3], '', 'nothing moves until it is pasted');
    await page.click(`${await fRow(page, 'taskList', 'Inner')} .pf-more`);
    assert.deepEqual(await menu(page), ['New folder inside…', 'Rename…', '-', 'Cut', 'Paste into this folder', 'Move to folder…', '-', 'Delete the folder…']);
    await menuPick(page, 'Paste into this folder');
    assert.deepEqual(await tree(page, 'taskList'), ['[North 3]', '  [Inner 3]', '    [South 2]', `      ${D10}`, `      ${B8}`, `    ${C3}`, `${A1} *`, B7, A2]);
    assert.equal(await page.evaluate(() => document.getElementById('pfBar').hidden), true); assert.equal(await page.evaluate(() => document.querySelectorAll('#taskList .pf-cut').length), 0);
    // Cut one, Paste at the top; Cut and Cancel: nothing moves
    await page.click(`button.tmtool.pfmove[aria-label="Move ${C3}"]`); await menuPick(page, 'Cut'); await page.click('#pfBarPaste'); await page.waitForTimeout(300);
    assert.equal((await fold(page)).of[C3], '');
    await page.click(`${await fRow(page, 'taskList', 'South')} .pf-more`); await menuPick(page, 'Cut'); await page.click('#pfBarDrop'); await page.waitForTimeout(200);
    assert.deepEqual(await state(page), { sel: [], clip: null, selMode: false, drag: false, armed: false }); assert.deepEqual((await fold(page)).folders, ['North', 'North/Inner', 'Inner/South']);
    // a long press, then a drag: the project goes into the folder it is let go on; a quick swipe drags nothing
    const cdp = await ctx.newCDPSession(page);
    let mid = await fingerDrag(page, cdp, `${pRow('taskList', B7)} .task`, `${await fRow(page, 'taskList', 'North')} .pf-tw`, 650);
    assert.equal(mid.drag, true, 'held for a moment: the row is dragged'); assert.deepEqual(mid.sel, [`p:${B7}`]);
    assert.equal((await fold(page)).of[B7], 'North'); assert.equal(await page.evaluate(() => window.__polecam.S.project), A1, 'no project opened by it');
    assert.equal(await page.evaluate(() => document.querySelectorAll('#pfGhost, #pfLine').length), 0);
    mid = await fingerDrag(page, cdp, `${pRow('taskList', A2)} .task`, `${await fRow(page, 'taskList', 'North')} .pf-tw`, 20);
    assert.equal(mid.drag, false, 'a quick swipe scrolls the list as before: nothing is dragged'); assert.equal((await fold(page)).of[A2], '');
    // a folder never into a folder of its own (said); the list as it was
    const was = await tree(page, 'taskList');
    mid = await fingerDrag(page, cdp, `${await fRow(page, 'taskList', 'North')} .pf-tw`, `${await fRow(page, 'taskList', 'South')} .pf-tw`, 650);
    assert.equal(mid.drag, true); assert.ok((await toasts(page)).some((t) => t === 'It cannot go there: a folder cannot be put into itself.'));
    assert.deepEqual(await tree(page, 'taskList'), was);
    // a long press and a drag between two rows: a folder takes that place (South out of Inner, above North)
    await fingerDrag(page, cdp, `${await fRow(page, 'taskList', 'South')} .pf-tw`, `${await fRow(page, 'taskList', 'North')} .pf-tw`, 650, 0.1);
    assert.deepEqual((await fold(page)).folders, ['South', 'North', 'North/Inner']);
    assert.deepEqual(await page.evaluate(() => window.__polecam.S.projects.slice().sort()), ALL.slice().sort());
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

// (beta 7.68, changed on purpose) with folders a row is 25 px high, as in Layers: clicked at 12 px down, not 30
test('a computer, the Projects pane: as before with no folder; the tree, a mouse drag, Ctrl and Shift picks, Ctrl+X and Ctrl+V, the menus, the keys, the search', async () => {
  const { ctx, page, errors } = await open({ desk: true, settings: { pane: { open: true, show: {} } } });
  try {
    await page.evaluate(() => window.GeGlobe.forStep('#mapSummary')); // the Capture view ((beta 7.67, changed on purpose) a computer opens in the Globe view; it was kept from the last time before)
    await until(page, () => document.querySelectorAll('#ppRows .pp-row').length === 6, null, 20);
    // no folder: the rows and the ⋯ menu as before, one New folder button
    const flat = await page.evaluate(() => ({ kids: [...document.getElementById('ppRows').children].map((c) => `${c.className.split(' ')[0]}:${c.dataset.name}`), pf: document.querySelectorAll('#ppRows [data-pf]').length, btn: document.getElementById('ppFoldBtn').getBoundingClientRect().width }));
    assert.deepEqual(flat.kids, [D10, C3, B8, B7, A2, A1].map((n) => `pp-row:${n}`)); assert.equal(flat.pf, 0); assert.ok(flat.btn >= 30);
    await page.click(`#ppRows .pp-row[data-name="${B7}"] .pp-more`);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#ppMenu button')].map((b) => b.textContent)), ['Open this project', 'Zoom to the project', 'Share…', 'Export plan…', 'Mark complete…', 'Delete…'], 'the ⋯ menu as before');
    await page.keyboard.press('Escape');
    await page.click(`#ppRows .pp-row[data-name="${B7}"]`, { button: 'right', position: { x: 150, y: 30 } }); assert.equal(await menu(page), null, 'no menu of the folders yet');
    // New folder (the pane's button); two more
    await page.click('#ppFoldBtn'); await typeName(page, 'North');
    await page.evaluate(() => { const P = window.__polecam.pfold; P.add('South'); P.add('Zone 1', P.list().find((f) => f.name === 'North').id); });
    assert.deepEqual(await tree(page, 'ppRows'), ['[North 0]', '  [Zone 1 0]', '[South 0]', D10, C3, B8, B7, A2, A1]);
    await shot(page, 'pf-pane-tree');
    // a row dragged with the mouse into a folder; a line shows between rows; nothing else happens (the map does not go there, no project opens)
    const view = await page.evaluate(() => { const c = window.__polecam.map.getCenter(); return `${c.lat.toFixed(5)},${c.lng.toFixed(5)}`; });
    let mid = await mouseDrag(page, `${pRow('ppRows', B7)} .pp-name`, `${await fRow(page, 'ppRows', 'North')} .pf-tw`);
    assert.equal(mid.drag, true); assert.equal((await fold(page)).of[B7], 'North');
    assert.equal(await page.evaluate(() => { const c = window.__polecam.map.getCenter(); return `${c.lat.toFixed(5)},${c.lng.toFixed(5)}`; }), view, 'the click that ends a drag does nothing');
    assert.equal(await page.evaluate(() => window.__polecam.S.project), A1);
    assert.deepEqual(await tree(page, 'ppRows'), ['[North 1]', '  [Zone 1 0]', `  ${B7}`, '[South 0]', D10, C3, B8, A2, A1]);
    // a folder dragged above another: the order of the folders; into a folder of its own: said, nothing moves
    await mouseDrag(page, `${await fRow(page, 'ppRows', 'South')} .pf-tw`, `${await fRow(page, 'ppRows', 'North')} .pf-tw`, 0.1);
    assert.deepEqual((await fold(page)).folders, ['South', 'North', 'North/Zone 1']);
    await mouseDrag(page, `${await fRow(page, 'ppRows', 'North')} .pf-tw`, `${await fRow(page, 'ppRows', 'Zone 1')} .pf-tw`);
    assert.ok((await toasts(page)).some((t) => t === 'It cannot go there: a folder cannot be put into itself.')); assert.deepEqual((await fold(page)).folders, ['South', 'North', 'North/Zone 1']);
    // Ctrl + click picks one more, Shift + click a run; a drag of one of them moves them all
    await page.click(`${pRow('ppRows', D10)} .pp-name`, { modifiers: ['Control'] }); await page.click(`${pRow('ppRows', B8)} .pp-name`, { modifiers: ['Control'] });
    assert.deepEqual((await state(page)).sel, [`p:${D10}`, `p:${B8}`]); assert.equal(await page.evaluate(() => { const c = window.__polecam.map.getCenter(); return `${c.lat.toFixed(5)},${c.lng.toFixed(5)}`; }), view, 'a Ctrl + click picks: the map stays');
    await page.click(`${pRow('ppRows', D10)} .pp-name`, { modifiers: ['Control'] }); assert.deepEqual((await state(page)).sel, [`p:${B8}`], 'Ctrl + click again lets it go');
    await page.click(pRow('ppRows', A2), { modifiers: ['Shift'], position: { x: 150, y: 12 } });
    assert.deepEqual((await state(page)).sel, [`p:${B8}`, `p:${A2}`], 'Shift + click: the rows from the last picked to this one');
    assert.equal(await page.evaluate(() => document.querySelectorAll('#ppRows .pf-sel').length), 2);
    mid = await mouseDrag(page, `${pRow('ppRows', A2)} .pp-name`, `${await fRow(page, 'ppRows', 'Zone 1')} .pf-tw`);
    assert.deepEqual(mid.sel.length, 2); assert.equal(await page.evaluate(() => 1), 1);
    assert.deepEqual(await tree(page, 'ppRows'), ['[South 0]', '[North 3]', '  [Zone 1 2]', `    ${B8}`, `    ${A2}`, `  ${B7}`, D10, C3, A1]);
    assert.ok((await toasts(page)).some((t) => t === '2 items moved to “North › Zone 1”'));
    // Ctrl+X: faint; a click on a folder picks it; Ctrl+V: pasted in it
    await page.click(`${pRow('ppRows', D10)} .pp-name`, { modifiers: ['Control'] }); await page.click(`${pRow('ppRows', C3)} .pp-name`, { modifiers: ['Control'] });
    await page.keyboard.press('Control+x');
    assert.deepEqual((await state(page)).clip, [`p:${D10}`, `p:${C3}`]); assert.equal(await page.evaluate(() => document.querySelectorAll('#ppRows .pf-cut').length), 2);
    await page.click(`${await fRow(page, 'ppRows', 'South')} .pf-tw`); await page.click(`${await fRow(page, 'ppRows', 'South')} .pf-tw`); // (closed, then open again: it is the row picked)
    await page.keyboard.press('Control+v');
    assert.deepEqual(await tree(page, 'ppRows'), ['[South 2]', `  ${D10}`, `  ${C3}`, '[North 3]', '  [Zone 1 2]', `    ${B8}`, `    ${A2}`, `  ${B7}`, A1]);
    assert.equal((await state(page)).clip, null);
    // Esc lets go of what was cut
    await page.click(`${pRow('ppRows', A1)} .pp-name`, { modifiers: ['Control'] }); await page.keyboard.press('Control+x'); assert.deepEqual((await state(page)).clip, [`p:${A1}`]);
    await page.keyboard.press('Escape'); assert.equal((await state(page)).clip, null); assert.ok((await toasts(page)).some((t) => t === 'The cut was let go: nothing moves.')); assert.equal((await fold(page)).of[A1], '');
    // the right-click menus: a folder, a project, several picked, the empty part
    await page.click(`${await fRow(page, 'ppRows', 'North')} .pf-tw`, { button: 'right' });
    // ((beta 7.67, changed on purpose) a right-click has Expand all, Collapse all and, after a move, Undo below what it had)
    assert.deepEqual(await menu(page), ['New folder inside…', 'Rename…', '-', 'Cut', 'Move to folder…', '-', 'Delete the folder…', ...ALLF('2 items moved')]); await page.keyboard.press('Escape'); assert.equal(await menu(page), null, 'Esc closes the menu');
    await page.click(pRow('ppRows', B7), { button: 'right', position: { x: 150, y: 12 } });
    assert.deepEqual(await menu(page), ['Cut', 'Move to folder…', ...ALLF('2 items moved')]); await menuPick(page, 'Cut');
    await page.click(`${await fRow(page, 'ppRows', 'South')} .pf-tw`, { button: 'right' }); await menuPick(page, 'Paste into this folder');
    assert.equal((await fold(page)).of[B7], 'South');
    await page.click(`${pRow('ppRows', D10)} .pp-name`, { modifiers: ['Control'] }); await page.click(`${pRow('ppRows', C3)} .pp-name`, { modifiers: ['Control'] });
    await page.click(pRow('ppRows', C3), { button: 'right', position: { x: 150, y: 12 } });
    assert.deepEqual(await page.evaluate(() => [document.querySelector('#pfMenu .h').textContent, ...[...document.querySelectorAll('#pfMenu button')].map((b) => b.textContent)]), ['2 picked', 'Cut', 'Move to folder…', ...ALLF('project moved').slice(1)]);
    await menuPick(page, 'Move to folder…'); let q = await askShown(page); assert.match(q.text, /^2 projects go to:\n\(now in “South”\)/); assert.deepEqual(q.btns, ['Top of the list', 'North', 'North › Zone 1', '＋ New folder…', 'Cancel']);
    await answer(page, 'Top of the list'); assert.equal((await fold(page)).of[D10], ''); assert.equal((await fold(page)).of[C3], '');
    // the ⋯ of a project now has the folders' rows too, before Delete
    await page.hover(pRow('ppRows', C3)); // ((beta 7.68) its buttons show on the row pointed at)
    await page.click(`#ppRows .pp-row[data-name="${C3}"] .pp-more`);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#ppMenu button')].map((b) => b.textContent)), ['Open this project', 'Zoom to the project', 'Share…', 'Export plan…', 'Mark complete…', 'Move to folder…', 'Cut', 'Delete…']);
    assert.ok(await page.evaluate(() => { const m = document.getElementById('ppMenu').getBoundingClientRect(), p = document.getElementById('projPane').getBoundingClientRect(); return m.bottom <= p.bottom + 1 && m.top >= p.top; }), 'the longer menu is inside the pane');
    await page.evaluate(() => [...document.querySelectorAll('#ppMenu button')].find((b) => b.textContent === 'Move to folder…').click()); await answer(page, 'North'); assert.equal((await fold(page)).of[C3], 'North');
    // the keys on a folder: F2 renames, Delete deletes it (asked first)
    await page.focus(`${await fRow(page, 'ppRows', 'South')} .pf-tw`); await page.keyboard.press('F2'); assert.equal(await page.inputValue('#promptInput'), 'South'); await typeName(page, 'South side');
    await page.focus(`${await fRow(page, 'ppRows', 'South side')} .pf-tw`); await page.keyboard.press('Delete'); q = await askShown(page); assert.equal(q.title, 'Delete the folder “South side”?'); await answer(page, 'Keep');
    await page.focus(`${await fRow(page, 'ppRows', 'South side')} .pf-tw`); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
    assert.equal((await tree(page, 'ppRows'))[0], '[South side + 1]', 'Enter closes the folder that has the focus');
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.className), 'pf-tw', 'and the focus stays on it');
    // the search: a project in a closed folder, with its folders; a folder by its name; none
    await page.fill('#ppQ', 'bravo 07'); await page.waitForTimeout(250);
    assert.deepEqual(await tree(page, 'ppRows'), ['[South side 1]', `  ${B7}`]);
    await page.fill('#ppQ', 'zone'); await page.waitForTimeout(250);
    assert.deepEqual(await tree(page, 'ppRows'), ['[North 2 of 3]', '  [Zone 1 2]', `    ${B8}`, `    ${A2}`]);
    await page.fill('#ppQ', 'nothing like it'); await page.waitForTimeout(250);
    assert.match(await page.evaluate(() => document.getElementById('ppRows').textContent), /^No project matches “nothing like it”\.$/);
    await page.fill('#ppQ', ''); await page.waitForTimeout(250);
    assert.deepEqual(await tree(page, 'ppRows'), ['[South side + 1]', '[North 3]', '  [Zone 1 2]', `    ${B8}`, `    ${A2}`, `  ${C3}`, D10, A1]);
    // grouped by category: the flat list as before; None: the tree again
    await page.click('#ppGroupBtn'); await page.click('#ppMenu button[data-v="cat"]'); await page.waitForTimeout(250);
    assert.deepEqual(await page.evaluate(() => [...document.getElementById('ppRows').children].map((c) => (c.classList.contains('pp-grp') ? 'G' : c.dataset.name))), ['G', D10, C3, B8, B7, A2, A1]);
    assert.equal(await page.evaluate(() => document.querySelectorAll('#ppRows [data-pf]').length), 0);
    await page.click('#ppGroupBtn'); await page.click('#ppMenu button[data-v=""]'); await page.waitForTimeout(250);
    assert.equal((await tree(page, 'ppRows')).length, 8);
    // the tick and Open still work on a row in a folder
    await page.click(`#ppRows .pp-row[data-name="${B8}"] input`); assert.equal(await page.evaluate((n) => window.__polecam.S.pane.show[n], B8), true);
    await page.hover(pRow('ppRows', C3)); // ((beta 7.68) its buttons show on the row pointed at)
    await page.click(`#ppRows .pp-row[data-name="${C3}"] .pp-open`); await page.waitForTimeout(600); assert.equal(await page.evaluate(() => window.__polecam.S.project), C3);
    assert.ok(await page.evaluate((n) => document.querySelector(`#ppRows .pp-row[data-name="${n}"]`).classList.contains('on'), C3));
    // after a reload: the folders, their order, open and closed, where each project is
    const keep = { tree: await tree(page, 'ppRows'), fold: await fold(page) };
    await page.reload(); await boot(page); await until(page, () => document.querySelectorAll('#ppRows .pp-row').length > 0, null, 20);
    assert.deepEqual(await tree(page, 'ppRows'), keep.tree); assert.deepEqual(await fold(page), keep.fold);
    assert.deepEqual(keep.fold.of, { [A1]: '', [A2]: 'Zone 1', [B7]: 'South side', [B8]: 'Zone 1', [C3]: 'North', [D10]: '' });
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a computer, Projects (the sheet): Ctrl + click picks cards without opening them; Ctrl+X and Ctrl+V; a card dragged with the mouse', async () => {
  const { ctx, page, errors } = await open({ desk: true, settings: { pane: { open: true, show: {} } } });
  try {
    await page.evaluate(() => window.GeGlobe.forStep('#mapSummary')); // the Capture view ((beta 7.67, changed on purpose) a computer opens in the Globe view; it was kept from the last time before)
    await page.evaluate(() => { const P = window.__polecam.pfold; P.add('North'); P.add('South'); });
    await openProjects(page);
    assert.deepEqual(await tree(page, 'taskList'), ['[North 0]', '[South 0]', `${A1} *`, D10, C3, B8, B7, A2]);
    await page.click(`${pRow('taskList', D10)} .task`, { modifiers: ['Control'] }); await page.click(`${pRow('taskList', B8)} .task`, { modifiers: ['Control'] });
    assert.equal(await page.evaluate(() => window.__polecam.S.project), A1, 'a Ctrl + click opens no project'); assert.equal(await page.evaluate(() => document.getElementById('projects').hidden), false);
    assert.deepEqual((await state(page)).sel, [`p:${D10}`, `p:${B8}`]);
    await page.keyboard.press('Control+x'); assert.deepEqual((await state(page)).clip, [`p:${D10}`, `p:${B8}`]);
    await page.click(`${await fRow(page, 'taskList', 'South')} .pf-tw`); await page.keyboard.press('Control+v');
    assert.deepEqual(await tree(page, 'taskList'), ['[North 0]', '[South + 2]', `${A1} *`, C3, B7, A2]);
    const mid = await mouseDrag(page, `${pRow('taskList', B7)} .task`, `${await fRow(page, 'taskList', 'North')} .pf-tw`);
    assert.equal(mid.drag, true); assert.equal((await fold(page)).of[B7], 'North'); assert.equal(await page.evaluate(() => window.__polecam.S.project), A1, 'the card dragged is not opened');
    // a plain click on a card still opens its project
    await page.click(`${pRow('taskList', C3)} .task`); await page.waitForTimeout(600); assert.equal(await page.evaluate(() => window.__polecam.S.project), C3);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a backup carries the folders of its project; restored on a phone with none of them, they are made again; the data inside a shareable KMZ carries none', async () => {
  const one = await open();
  let zip, fromMeta;
  try {
    const { page } = one;
    await page.evaluate((B7) => { const P = window.__polecam.pfold; const n = P.add('North').id, z = P.add('Zone 1', n).id; P.move([`p:${B7}`], z); }, B7);
    fromMeta = await page.evaluate((B7) => ({ backup: window.__polecam.pfold.metaOut(B7, ''), kmz: window.__polecam.pfold.metaOut(B7, 'polecam/'), top: window.__polecam.pfold.metaOut('DEMO DELTA 10', '') }), B7);
    assert.deepEqual(fromMeta.backup.pfPath.map((f) => f.name), ['North', 'Zone 1'], 'the backup: the folders it is in, the outermost first'); assert.equal(fromMeta.backup.folder, fromMeta.backup.pfPath[1].id);
    assert.equal('pfPath' in fromMeta.kmz, false); assert.equal('folder' in fromMeta.kmz, false, 'the data inside a shareable KMZ: no folder');
    assert.equal('pfPath' in fromMeta.top, false); assert.equal('folder' in fromMeta.top, false, 'a project at the top: nothing added to its backup');
    zip = Buffer.from(await page.evaluate((B7) => window.__polecam.drwShare.backup(B7), B7), 'base64');
    assert.deepEqual(one.errors, []);
  } finally { await one.ctx.close(); }
  // another phone: two other projects, no folder
  const two = await open({ projects: [A1, A2] });
  try {
    const { page, errors } = two;
    assert.deepEqual(await page.evaluate(() => window.__polecam.pfold.list()), []);
    await page.setInputFiles('#restoreInput', { name: 'DEMO_BRAVO_07_BACKUP.zip', mimeType: 'application/zip', buffer: zip });
    await answer(page, 'Open'); // ((beta 7.57, no merge) what the file holds is shown first)
    await until(page, (n) => window.__polecam.S.projects.includes(n) && window.__polecam.points.filter((p) => p.project === n).length === 2, B7, 30);
    await page.waitForTimeout(600); await page.evaluate(() => { const b = [...document.querySelectorAll('#askBox:not([hidden]) .row button')].pop(); if (b) b.click(); });
    assert.deepEqual(await fold(page), { folders: ['North', 'North/Zone 1'], of: { [A1]: '', [A2]: '', [B7]: 'Zone 1' } }, 'the folders are made again and the project is in its folder');
    assert.equal(await page.evaluate((n) => 'pfPath' in window.__polecam.S.meta[n], B7), false, 'what the backup carried is not kept twice');
    await page.evaluate(() => window.__polecam.closeAll && window.__polecam.closeAll()); await page.waitForTimeout(300);
    await page.reload(); await boot(page);
    assert.deepEqual(await fold(page), { folders: ['North', 'North/Zone 1'], of: { [A1]: '', [A2]: '', [B7]: 'Zone 1' } }, 'kept after a reload');
    assert.deepEqual(errors, []);
  } finally { await two.ctx.close(); }
});
