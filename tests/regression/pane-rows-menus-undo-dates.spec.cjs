/* REGRESSION TEST. Found: 2026-12-22 (the owner's request on Beta 7.66). Fixed in: Beta 7.67 / 2.45.68.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, email and place is made up.
   Run: node --test tests/regression/pane-rows-menus-undo-dates.spec.cjs
   What the owner asked for, in the computer's Projects pane: "add, collapse or expand all folder when right clicked"; "on the project folder name,
   can you add a little details on that folder when expanded … its project name and date added. on the subfolders or task, add only the task as the
   name … compress the details so that it will not take up so much space"; "allow some undo function on the project pane"; "add a date added
   sorting. aside from name". Every row and button that was there stays (the task's buttons show when the row is pointed at or focused). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_pane.cjs');

let env;
before(async () => { env = await P.start(); });
after(async () => { await env.stop(); });
const computer = (more) => env.open({ dev: P.COMPUTER, projects: P.projects(), ...(more || {}) });
const FA = P.fname('A'), FB = P.fname('B'), FC = P.fname('C');
const undoBtn = (page) => page.evaluate(() => { const b = document.getElementById('ppUndoBtn'); return b.disabled ? '' : b.title; });
const undo = async (page) => { await page.click('#ppUndoBtn'); await page.waitForTimeout(350); };

test('right-click: Expand all folders and Collapse all folders, on a folder, a task and the empty part of the list; the ⋯ menus keep their own rows', async () => {
  const { ctx, page, errors } = await computer();
  const ALL = ['[Territory T3]', `  [${FA}]`, '    As-Built', '    As-Plan', `  [${FB}]`, '    As-Plan', '[Territory T5]', `  [${FC}]`, '    As-Plan'], TOP = ['[Territory T3]', '[Territory T5]'];
  assert.deepEqual((await P.tree(page)).slice().sort(), ALL.slice().sort(), 'the made-up projects in their folders');
  await P.rightClick(page, FA); let m = await P.menu(page); assert.ok(m.includes('Expand all folders') && m.includes('Collapse all folders'), m.join(', '));
  for (const was of ['Add a task…', 'Share the project…', 'New folder inside…', 'Rename…', 'Delete project…', 'Cut', 'Move to folder…', 'Delete the folder…']) assert.ok(m.includes(was), `still there: ${was}`);
  await P.pick(page, 'Collapse all folders'); assert.deepEqual(await P.tree(page), TOP);
  await P.rightClick(page, 'Territory T5'); await P.pick(page, 'Expand all folders'); assert.deepEqual((await P.tree(page)).slice().sort(), ALL.slice().sort());
  await P.rightClick(page, P.NAME.CP); m = await P.menu(page); assert.deepEqual(m.slice(-3), ['-', 'Expand all folders', 'Collapse all folders'], 'on a task'); await page.keyboard.press('Escape');
  // the empty part of the list, and the pane's heading
  await page.evaluate(() => document.getElementById('ppBody').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 500 }))); await page.waitForTimeout(150);
  m = await P.menu(page); assert.ok(m.includes('Collapse all folders'), 'on the empty part'); await P.pick(page, 'Collapse all folders'); assert.deepEqual(await P.tree(page), TOP);
  await page.click('#projPane .pp-head', { button: 'right', position: { x: 90, y: 6 } }); await page.waitForTimeout(150); await P.pick(page, 'Expand all folders'); assert.equal((await P.tree(page)).length, ALL.length);
  // kept after a reload; the ⋯ button's menu has only its own rows
  await P.rightClick(page, FA); await P.pick(page, 'Collapse all folders'); assert.equal(await page.evaluate(() => (JSON.parse(localStorage.getItem('polecam.settings')).projFolders || []).every((f) => f.open === false)), true);
  await page.click('#ppRows .pf-fold .pf-more'); await page.waitForTimeout(150); m = await P.menu(page); assert.ok(m.length && !m.includes('Expand all folders'), m.join(', '));
  assert.deepEqual(errors, []); await ctx.close();
});

test('an open project folder has one small line, its Project Name and its date; a task is one line with only its task as the name; its buttons show when the row is pointed at or focused', async () => {
  const { ctx, page, errors } = await computer();
  const look = (key) => page.evaluate((k) => { const r = [...document.querySelectorAll('#ppRows [data-pf]')].find((x) => (x.classList.contains('pf-fold') ? x.querySelector('.pf-nm').textContent === k : x.dataset.name === k)), d = r.querySelector('.pf-dt'); return { h: Math.round(r.getBoundingClientRect().height), dt: d && d.getClientRects().length ? d.textContent : '', title: r.title }; }, key);
  const a = await look(FA); assert.match(a.dt, /^DEMO FIBER BUILD 2026 · Started .*Nov.*2026$|^DEMO FIBER BUILD 2026 · Started .*2026.*$/, a.dt);
  assert.equal((await look('Territory T3')).dt, '', 'a territory has none');
  for (const n of Object.values(P.NAME)) { const r = await look(n); assert.ok(r.h <= 34, `one line: ${n} ${r.h}`); }
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#ppRows .pp-row .pp-name')].map((x) => x.textContent).sort()), ['As-Built', 'As-Plan', 'As-Plan', 'As-Plan']);
  // closed: no line
  const arrow = async () => { const h = await (await P.row(page, FA)).asElement().$('.pf-tw'); await h.click({ position: { x: 7, y: 10 } }); await page.waitForTimeout(200); };
  await arrow(); assert.equal((await look(FA)).dt, ''); await arrow(); assert.notEqual((await look(FA)).dt, '');
  // the row's buttons: put away, there on hover and on keyboard focus, nothing removed
  const ics = (n) => page.evaluate((k) => { const r = [...document.querySelectorAll('#ppRows .pp-row')].find((x) => x.dataset.name === k), b = [...r.querySelectorAll('.pp-ics button')]; return { n: b.length, seen: b.filter((x) => { const c = getComputedStyle(x.closest('.pp-ics')); return x.getClientRects().length && c.visibility !== 'hidden' && Number(c.opacity) > 0.5; }).length }; }, n);
  await page.mouse.move(900, 300); await page.waitForTimeout(300); let i = await ics(P.NAME.BP); assert.ok(i.n >= 2); assert.equal(i.seen, 0);
  await (await P.row(page, P.NAME.BP)).asElement().scrollIntoViewIfNeeded(); await (await P.row(page, P.NAME.BP)).asElement().hover(); await page.waitForTimeout(300); i = await ics(P.NAME.BP); assert.equal(i.seen, i.n, 'pointed at: all of them');
  await page.mouse.move(900, 300); await page.evaluate((k) => [...document.querySelectorAll('#ppRows .pp-row')].find((x) => x.dataset.name === k).querySelector('.pp-ics button').focus({ focusVisible: true }), P.NAME.BP); await page.waitForTimeout(300); i = await ics(P.NAME.BP); assert.equal(i.seen, i.n, 'focused: all of them');
  // no sideways scroll at the pane's usual width
  assert.ok(await page.evaluate(() => { const b = document.getElementById('ppBody'); return b.scrollWidth <= b.clientWidth + 1; }));
  assert.deepEqual(errors, []); await ctx.close();
});

test('Undo: a move, a folder made, renamed and deleted, a territory set, a task and a project deleted; the button, the right-click menu and Ctrl+Z; records never touched', async () => {
  const { ctx, page, errors } = await computer(); const F = () => page.evaluate(() => (window.__polecam.S.projFolders || []).map((f) => f.name).sort());
  const recs0 = await page.evaluate(() => window.__polecam.points.map((p) => p.id).sort()), w0 = await P.where(page), f0 = await F();
  assert.equal(await undoBtn(page), '', 'nothing to undo at first'); await P.rightClick(page, FA); assert.ok(!(await P.menu(page)).some((x) => /^Undo/.test(x))); await page.keyboard.press('Escape');
  // a folder made, then renamed; both undone one by one
  await page.click('#ppFoldBtn'); await page.fill('#promptInput', 'MY FOLDER'); await page.click('#promptYes'); await page.waitForTimeout(300); assert.equal(await undoBtn(page), 'Undo: folder made (Ctrl+Z)');
  await P.rightClick(page, 'MY FOLDER'); await P.pick(page, 'Rename…'); await page.fill('#promptInput', 'OTHER NAME'); await page.click('#promptYes'); await page.waitForTimeout(300); assert.ok((await F()).includes('OTHER NAME'));
  await undo(page); assert.ok((await F()).includes('MY FOLDER')); assert.ok(!(await F()).includes('OTHER NAME'));
  // a task moved out, by the pane's own call; undone from the right-click menu
  await page.evaluate((n) => { const S = window.__polecam.S, id = S.projFolders.find((f) => f.name === 'MY FOLDER').id; window.__polecam.pfold.move([`p:${n}`], id); }, P.NAME.CP); await page.waitForTimeout(300);
  assert.equal((await P.where(page))[P.NAME.CP], 'MY FOLDER'); assert.equal(await undoBtn(page), 'Undo: project moved (Ctrl+Z)');
  await P.rightClick(page, FA); assert.ok((await P.menu(page)).includes('Undo: project moved')); await P.pick(page, 'Undo: project moved'); await page.waitForTimeout(250); assert.deepEqual(await P.where(page), w0);
  await undo(page); assert.deepEqual(await F(), f0, 'the folder made is gone again'); assert.equal(await undoBtn(page), '');
  // the folder deleted (its projects stay), then Ctrl+Z
  await P.rightClick(page, FA); await P.pick(page, 'Delete the folder…'); await P.asked(page, 4000); await page.evaluate(() => [...document.querySelectorAll('#askBox .row button')].find((b) => /^Delete/.test(b.textContent)).click()); await page.waitForTimeout(400);
  assert.ok(!(await F()).includes(FA)); await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.keyboard.press('Control+z'); await page.waitForTimeout(350); assert.deepEqual(await F(), f0); assert.deepEqual(await P.where(page), w0);
  // a task deleted: back with its records, in its folder
  const yes = async () => { for (let i = 0; i < 4; i++) { const a = await P.asked(page, 2000); if (!a) break; const b = a.b.map((x) => x.t || x).find((x) => /^Delete/.test(x)); if (!b) break; await P.press(page, b); await page.waitForTimeout(500); } };
  await page.evaluate((n) => [...document.querySelectorAll('#ppRows .pp-row')].find((x) => x.dataset.name === n).querySelector('.pp-more').click(), P.NAME.AB); await page.waitForTimeout(150);
  await page.evaluate(() => [...document.querySelectorAll('#ppMenu button')].find((b) => b.textContent === 'Delete…').click()); await yes();
  await P.settled(page); assert.equal(await page.evaluate((n) => window.__polecam.S.projects.includes(n), P.NAME.AB), false, 'deleted'); assert.equal(await undoBtn(page), 'Undo: task deleted (Ctrl+Z)');
  await undo(page); await P.settled(page); assert.deepEqual(await P.where(page), w0, 'back in its folder'); assert.deepEqual(await page.evaluate(() => window.__polecam.points.map((p) => p.id).sort()), recs0, 'with its records');
  // a territory set, and a whole project deleted (its two tasks)
  await P.rightClick(page, FB); await P.pick(page, 'Set territory…'); await P.asked(page, 4000); await P.press(page, 'T8'); await page.waitForTimeout(400); assert.equal((await P.where(page))[P.NAME.BP], `Territory T8 > ${FB}`); assert.equal(await undoBtn(page), 'Undo: territory set (Ctrl+Z)');
  await undo(page); assert.deepEqual(await P.where(page), w0); assert.equal(await page.evaluate((n) => window.__polecam.S.meta[n].territory, P.NAME.BP), 'T3');
  await P.rightClick(page, FA); await P.pick(page, 'Delete project…'); await yes(); await P.settled(page); assert.deepEqual(Object.keys(await P.where(page)).sort(), [P.NAME.BP, P.NAME.CP].sort()); assert.equal(await undoBtn(page), 'Undo: project deleted (Ctrl+Z)');
  await undo(page); await P.settled(page); assert.deepEqual(await P.where(page), w0, 'both tasks back'); assert.deepEqual(await page.evaluate(() => window.__polecam.points.map((p) => p.id).sort()), recs0);
  assert.deepEqual(errors, []); await ctx.close();
});

test('Date added: sorted newest and oldest first, the folders with it; kept through a rename and a reload; a project from before 7.67 has the day it started', async () => {
  const { ctx, page, errors } = await computer(); const heads = async () => (await P.tree(page)).filter((x) => /^ {2}\[/.test(x)).map((x) => x.trim().slice(1, -1));
  const sort = async (v) => { await page.click('#ppSortBtn'); await page.waitForTimeout(120); await page.click(`#ppMenu [data-v="${v}"]`); await page.waitForTimeout(250); };
  await page.click('#ppSortBtn'); await page.waitForTimeout(120); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#ppMenu [data-v]')].map((b) => b.dataset.v).slice(0, 5)), ['new', 'old', 'added', 'addedOld', 'name']);
  assert.ok(await page.evaluate(() => { const m = document.getElementById('ppMenu').getBoundingClientRect(), p = document.getElementById('projPane').getBoundingClientRect(); return m.top >= p.top && m.bottom <= p.bottom + 1; }), 'the menu is all inside the pane'); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  await sort('added'); assert.deepEqual(await heads(), [FC, FB, FA], 'newest first (C 1 Dec, B 10 Nov, A 1 Nov)');
  await sort('addedOld'); assert.deepEqual(await heads(), [FA, FB, FC], 'oldest first');
  // one made today is the newest, said as Added
  await P.form(page, 'T3', ['DEMO EXPANSION', 'SN-0009', 'DEMO109', 'INDIA RIDGE'], 'As-plan'); await page.click('#npCreate'); const nn = await P.made(page), NF = 'DEMO EXPANSION_SN-0009_DEMO109_INDIA RIDGE';
  await sort('added'); assert.deepEqual(await heads(), [NF, FB, FA, FC].slice(0, 3).concat(FC), 'its territory first, by its newest');
  assert.match(await page.evaluate((k) => [...document.querySelectorAll('#ppRows .pf-fold')].find((r) => r.querySelector('.pf-nm').textContent === k).querySelector('.pf-dt').textContent, NF), /^DEMO EXPANSION · Added /);
  const kept = await page.evaluate((n) => window.__polecam.S.pfAdded[n], nn); assert.match(kept, /^\d{4}-\d\d-\d\dT/);
  assert.match(await page.evaluate((n) => window.__polecam.S.pfAdded[n], P.NAME.AP), /^~2026-11-0[12]/, 'before 7.67: the day it started, marked as such');
  await page.reload(); await page.waitForFunction(() => window.__gesaaUp && window.__polecam.points.length > 0); await page.waitForTimeout(1200);
  assert.equal(await page.evaluate((n) => window.__polecam.S.pfAdded[n], nn), kept); assert.equal(await page.evaluate(() => window.__polecam.S.pane.sort), 'added');
  assert.deepEqual(errors, []); await ctx.close();
});

test('a narrow pane: the task\'s name comes first, its figures show whole or not at all, nothing past the row\'s edge (found by smoke21 in the full run of 7.67: the task you work on had no name at 240 px)', async () => {
  const { ctx, page, errors } = await computer();
  await page.evaluate((n) => { window.__polecam.S.project = n; window.__polecam.persist(); }, P.NAME.AP); await page.reload(); await page.waitForTimeout(1500);
  const at = async (w) => { await page.evaluate((x) => document.getElementById('projPane').style.setProperty('width', `${x}px`, 'important'), w); await page.waitForTimeout(150);
    return page.evaluate(() => [...document.querySelectorAll('#ppRows .pp-row')].map((r) => { const b = r.getBoundingClientRect(), n = r.querySelector('.pp-name'), m = r.querySelector('.pp-meta'), q = m.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(n); // (exact widths: a hundredth of a pixel short already cuts the name)
      const figs = [...m.children].map((x) => x.getBoundingClientRect()).filter((k) => k.width && k.top < q.bottom - 3);
      return { t: n.textContent, here: !!r.querySelector('.pp-here'), name: n.getBoundingClientRect().width, full: g.getBoundingClientRect().width, figs: figs.length, cut: figs.some((k) => k.left < q.left - 0.5 || k.right > q.right + 0.5), over: [...r.querySelectorAll('button, .pp-meta, .pp-name')].some((x) => x.getBoundingClientRect().right > b.right + 0.5) }; })); };
  for (const w of [240, 260, 300, 340]) { const L = await at(w); assert.equal(L.length, 4); assert.equal(L.filter((r) => r.here).length, 1);
    for (const r of L) { assert.ok(!r.over && !r.cut, `${w} px: ${JSON.stringify(r)}`); assert.ok(w === 240 && r.here ? r.name >= 28 : r.name >= r.full, `${w} px, the name: ${JSON.stringify(r)}`); } }
  assert.ok((await at(340)).every((r) => r.here || r.figs >= 1), 'room beside the name: the figures show ((beta 7.68, changed on purpose) the task you work on says "Working on" there)');
  assert.deepEqual(errors, []); await ctx.close();
});
