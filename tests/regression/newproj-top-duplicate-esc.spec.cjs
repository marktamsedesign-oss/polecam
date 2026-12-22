/* REGRESSION TEST. Found: 2026-12-22 (the owner's request on Beta 7.66). Fixed in: Beta 7.67 / 2.45.68.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, email and place is made up.
   Run: node --test tests/regression/newproj-top-duplicate-esc.spec.cjs
   What the owner asked for: "input details on the form and click create a project put the new project on the very top. allow detecting if project
   are duplicate vs the current project folders"; "allow pressing ESC to cancel". A project just made is first in Projects, its territory and its
   folder open and marked New, whatever the sort, also above the user's own folders; a sort chosen ends that. Details like those of a project
   that is there (the Serial Number, PLA ID or Site name written another way) are said as they are typed and asked at Create (Open it, Add the
   task to it, Make a new project, Cancel); a second task of the same kind in the same project is asked too. Esc on the form is Cancel. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_pane.cjs');

let env;
before(async () => { env = await P.start(); });
after(async () => { await env.stop(); });
const computer = (more) => env.open({ dev: P.COMPUTER, projects: P.projects(), ...(more || {}) });
const NEW = ['DEMO EXPANSION', 'SN-0009', 'DEMO109', 'INDIA RIDGE'], NEWF = NEW.join('_');

test('a project just made is first in the pane, above the other territories and the user\'s own folders, open and marked New, whatever the sort; a sort chosen ends it; on a phone first in Projects too', async () => {
  const { ctx, page, errors } = await computer();
  await page.evaluate(() => { const S = window.__polecam.S; S.projFolders.unshift({ id: 'pfown1', name: 'MY FOLDER', parent: '', open: true }); S.pane.sort = 'name'; window.__polecam.persist(); });
  await P.form(page, 'T7', NEW, 'As-plan'); await page.click('#npCreate'); assert.equal(await P.made(page), `${NEWF}_ASPLAN`);
  assert.deepEqual((await P.tree(page)).slice(0, 5), ['[Territory T7]', `  [${NEWF}]`, '    As-Plan', '[MY FOLDER]', '[Territory T3]'], 'the very top, sorted by name');
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#ppRows .pf-new')].map((x) => x.closest('.pf-fold').querySelector('.pf-nm').textContent)), [NEWF], 'marked New, only it');
  assert.equal(await page.evaluate(() => document.getElementById('ppBody').scrollTop), 0, 'the list at its top');
  // a second one takes its place at the top
  await P.form(page, 'T1', ['DEMO EXPANSION', 'SN-0010', 'DEMO110', 'JULIET BAY'], 'As-plan'); await page.click('#npCreate'); await P.made(page);
  assert.deepEqual((await P.tree(page)).slice(0, 2), ['[Territory T1]', '  [DEMO EXPANSION_SN-0010_DEMO110_JULIET BAY]']);
  // the sort chosen: the order asked for
  await page.click('#ppSortBtn'); await page.click('#ppMenu [data-v="name"]'); await page.waitForTimeout(200);
  assert.deepEqual((await P.tree(page)).filter((x) => /^\[/.test(x)), ['[MY FOLDER]', '[Territory T1]', '[Territory T3]', '[Territory T5]', '[Territory T7]']);
  assert.equal(await page.evaluate(() => document.querySelectorAll('#ppRows .pf-new').length), 0);
  assert.deepEqual(errors, []); await ctx.close();

  const ph = await env.open({ projects: P.projects() });
  await ph.page.click('#projectBtn'); await ph.page.waitForSelector('#projects:not([hidden])'); await ph.page.click('#newProjBtn'); await ph.page.waitForSelector('#newProj:not([hidden])'); await ph.page.waitForTimeout(300);
  await ph.page.click('#npTerrChips .chip[data-t="T7"]'); for (const [i, v] of NEW.entries()) await ph.page.fill(`#npSiteFields input >> nth=${i}`, v);
  await ph.page.click('#npCatCards [data-cat="survey"]'); await ph.page.click('#npPurposeChips [data-p="As-plan"]'); await ph.page.click('#npCreate'); assert.equal(await P.made(ph.page), `${NEWF}_ASPLAN`);
  await ph.page.click('#projectBtn'); await ph.page.waitForSelector('#projects:not([hidden])'); await ph.page.waitForTimeout(300);
  assert.deepEqual((await P.tree(ph.page, 'taskList')).slice(0, 2), ['[Territory T7]', `  [${NEWF}]`]);
  assert.deepEqual(ph.errors, []); await ph.ctx.close();
});

test('details like those of a project that is there: said as they are typed, asked at Create; Open it, Add the task to it, Make a new project, Cancel', async () => {
  const { ctx, page, errors } = await computer();
  const like = ['DEMO RELOCATION', 'sn 0003', 'demo-103', 'CHARLIE PT'], n0 = await page.evaluate(() => window.__polecam.S.projects.length);
  const dup = () => page.evaluate(() => { const b = document.getElementById('npDup'); return b.hidden ? null : { t: b.querySelector('b').textContent, rows: [...b.querySelectorAll('.npdr')].map((r) => [r.querySelector('b').textContent, r.querySelector('small').textContent, [...r.querySelectorAll('button')].map((x) => x.textContent)]) }; });
  // a different project: nothing said, nothing asked
  await P.form(page, 'T5', NEW); assert.equal(await dup(), null); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  // the Project Name alone (many sites share one): nothing said
  await P.form(page, 'T5', ['DEMO FIBER BUILD 2026']); assert.equal(await dup(), null); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  await P.form(page, 'T5', like, 'As-built');
  const d = await dup(); assert.equal(d.t, 'A project like this is already in Projects'); assert.equal(d.rows.length, 1); assert.equal(d.rows[0][0], P.fname('C'));
  assert.match(d.rows[0][1], /^Has the same Serial Number and PLA ID\. As-Plan · Started .*2026$/); assert.deepEqual(d.rows[0][2], ['Open it', 'Add a task…']);
  // Create asks; Cancel (and Esc on the question): nothing made, the form as it was
  await page.click('#npCreate'); let a = await P.asked(page, 4000);
  assert.equal(a.t, 'Is this project already in Projects?'); assert.match(a.x, new RegExp(`“${P.fname('C')}” has the same Serial Number and PLA ID`)); assert.deepEqual(a.b.map((x) => x.t || x), ['Open it', 'Add As-Built to it', 'Make a new project', 'Cancel']);
  await P.press(page, 'Cancel'); assert.equal(await P.formOpen(page), true); assert.equal(await page.inputValue('#npSiteFields input >> nth=1'), 'sn 0003');
  await page.click('#npCreate'); await P.asked(page, 4000); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => document.getElementById('askBox').hidden), true); assert.equal(await P.formOpen(page), true, 'Esc on the question: the form stays');
  assert.equal(await page.evaluate(() => window.__polecam.S.projects.length), n0);
  // Add it there: Add a task on that folder, As-Built chosen
  await page.click('#npCreate'); await P.asked(page, 4000); await P.press(page, 'Add As-Built to it'); await page.waitForTimeout(500);
  assert.equal(await P.formOpen(page), false); assert.equal(await page.evaluate(() => document.getElementById('addTask').hidden), false);
  assert.match(await page.evaluate(() => document.getElementById('addTask').innerText), new RegExp(P.fname('C'))); assert.match(await page.evaluate(() => (document.querySelector('#addTaskTiles [aria-pressed="true"]') || {}).textContent || ''), /As-Built/);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => window.__polecam.S.projects.length), n0);
  // Open it: that project is the open one
  await P.form(page, 'T5', like, 'As-built'); await page.click('#npDup button:text-is("Open it")'); assert.equal(await P.made(page), P.NAME.CP);
  // Make a new project: made, in a folder of its own
  await P.form(page, 'T5', like, 'As-built'); await page.click('#npCreate'); await P.asked(page, 4000); await P.press(page, 'Make a new project'); assert.equal(await P.made(page), `${like.join('_')}_ASBUILT`);
  assert.equal((await P.where(page))[`${like.join('_')}_ASBUILT`], `Territory T5 > ${like.join('_')}`);
  assert.deepEqual(errors, []); await ctx.close();
});

test('the same project again: another kind of task goes in its folder with no question; a second of the same kind is said and asked', async () => {
  const { ctx, page, errors } = await computer(); const C = P.DET.C.slice(0, 4), hint = () => page.textContent('#npFolderHint');
  await P.form(page, 'T5', C, 'As-plan'); assert.equal(await hint(), 'Already in Projects, and it has an As-Plan: this would be As-Plan 2 in the same folder.');
  await page.click('#npCreate'); let a = await P.asked(page, 4000); assert.equal(a.t, 'This project already has an As-Plan'); assert.deepEqual(a.b.map((x) => x.t || x), ['Open As-Plan', 'Make As-Plan 2', 'Cancel']);
  await P.press(page, 'Open As-Plan'); assert.equal(await P.made(page), P.NAME.CP); assert.equal(await page.evaluate(() => window.__polecam.S.projects.length), 4, 'nothing made');
  await P.form(page, 'T5', C, 'As-built'); assert.equal(await hint(), 'Already in Projects: As-Built goes inside this folder.'); await page.click('#npCreate');
  assert.equal(await P.made(page), `${P.fname('C')}_ASBUILT`, 'no question'); assert.equal((await P.where(page))[`${P.fname('C')}_ASBUILT`], `Territory T5 > ${P.fname('C')}`);
  await P.form(page, 'T5', C, 'As-plan'); await page.click('#npCreate'); await P.asked(page, 4000); await P.press(page, 'Make As-Plan 2'); assert.equal(await P.made(page), `${P.fname('C')}_ASPLAN2`);
  assert.deepEqual(errors, []); await ctx.close();
});

test('Esc on New project cancels it, as its Cancel: from any box, nothing made, nothing kept in the form; the list of sites closes first; not while the project is being made', async () => {
  const { ctx, page, errors } = await computer(); const n0 = await page.evaluate(() => window.__polecam.S.projects.length);
  await P.form(page, 'T7', NEW, 'As-plan'); await page.focus('#npSiteFields input >> nth=2'); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  assert.equal(await P.formOpen(page), false, 'closed'); assert.equal(await page.evaluate(() => window.__polecam.S.projects.length), n0);
  await P.form(page); assert.equal(await page.inputValue('#npSiteFields input >> nth=1'), '', 'the next form starts empty');
  await page.evaluate(() => { document.getElementById('npSiteBox').hidden = false; document.getElementById('npSites').hidden = false; }); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.getElementById('npSites').hidden), true, 'the list first'); assert.equal(await P.formOpen(page), true);
  await page.evaluate(() => { document.getElementById('busy').hidden = false; }); await page.keyboard.press('Escape'); await page.waitForTimeout(200); assert.equal(await P.formOpen(page), true, 'while it works: it stays');
  await page.evaluate(() => { document.getElementById('busy').hidden = true; }); await page.keyboard.press('Escape'); await page.waitForTimeout(400); assert.equal(await P.formOpen(page), false);
  assert.deepEqual(errors, []); await ctx.close();
});
