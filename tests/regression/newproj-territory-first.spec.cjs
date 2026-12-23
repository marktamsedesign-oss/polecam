/* Regression test. Found: 2026-12-19 (New project form and Projects demo). Fixed in: Beta 7.66 / 2.45.67.
   What the owner saw: on New project the task category came after five rows though it decides the rest; "Project Name" was asked twice with two
   meanings (the sheet's column and the name in G-eSAA); Location repeated the serial number, PLA ID and site name; PAT, cleanup and FAT showed a
   Purpose row with its one chip already chosen; the browser's "Please fill out this field" bubble showed over the chips; there was no territory.
   The owner's prompt (B1, B2, B4): Territory, Project (with its folder), Task, Type, then what the task needs; every row shown; a red message
   under each field in screen order and one line by the buttons; the project's folder named from its details and each task inside it named
   after the folder and its task (…_ASPLAN, …_ASBUILT, a second one …_ASBUILT2); meta.territory saved.
   The rule it guards: the form asks territory first and project second, and names what it makes from the project's details.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, email, number and place is made up.
   Run: node --test tests/regression/newproj-territory-first.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs');

let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const DET = ['DEMO-H', 'TRS-DEMO-0081', 'MIN0081', 'DEMOSITE HOTEL'], FOLDER = DET.join('_'), LOC = DET.slice(1).join('_');
async function phone(terrs, dev) {
  return env.open({ dev, user: { ...R.JUAN, regions: ['MIN'], terrs }, projects: { 'DEMO START': { recs: [], meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR' } } } });
}
async function form(page) {
  await R.closeAll(page); await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])');
  await page.click('#newProjBtn'); await page.waitForSelector('#newProj:not([hidden])'); await page.waitForTimeout(300);
}
const typeAll = async (page, vals) => { for (const [i, v] of vals.entries()) await page.fill(`#npSiteFields input >> nth=${i}`, v); await page.waitForTimeout(150); };
/** The red lines shown, in screen order (top to bottom), and the line by the buttons. */
const said = (page) => page.evaluate(() => ({ err: [...document.querySelectorAll('#newProj .ferr')].filter((e) => !e.hidden && e.getClientRects().length).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map((e) => e.textContent),
  foot: document.getElementById('npErr').hidden ? '' : document.getElementById('npErr').textContent }));
async function create(page, again) { // (again: the button of the question about a second task of the same kind, beta 7.67)
  await page.click('#npCreate');
  if (again) { const a = await R.asked(page, 3000); assert.equal(a && a.t, 'This project already has an As-Built'); await R.press(page, again); }
  for (let i = 0; i < 60; i++) { await page.waitForTimeout(150); if (await page.evaluate(() => document.getElementById('newProj').hidden && document.getElementById('busy').hidden)) break; }
  await page.waitForTimeout(400);
  return page.evaluate(() => { const pc = window.__polecam, n = pc.S.project, m = pc.S.meta[n] || {}; return { name: n, bar: `${document.getElementById('modeBadge').textContent} ${document.getElementById('projectName').textContent}`, m: { territory: m.territory, site: m.site, purpose: m.purpose, stage: m.stage } }; });
}

test('1. The order: Territory, Project, its folder, Task, Type, From, Start date, On the form, Reference map, Remarks; Task waits for the project', async () => {
  const { page, errors } = await phone(['T3']);
  await form(page);
  const shown = (ids) => page.evaluate((L) => L.filter((id) => { const e = document.getElementById(id); return e && e.getClientRects().length > 0 && !e.closest('[hidden]'); }), ids);
  const ALL = ['npTerrBox', 'npDetBox', 'npNameBox', 'npCatBox', 'npPurposeBox', 'npFromBox', 'npStartBox', 'npOnForm', 'npKmzBox', 'npNotes'];
  assert.deepEqual(await shown(ALL), ['npTerrBox', 'npDetBox'], 'at first: the territory and the project only');
  await typeAll(page, DET);
  assert.deepEqual(await shown(ALL), ['npTerrBox', 'npDetBox', 'npNameBox', 'npCatBox', 'npOnForm', 'npKmzBox', 'npNotes'], 'a detail typed: the folder line, Task, On the form, Reference map, Remarks');
  await page.click('#npCatCards [data-cat="survey"]'); await page.click('#npPurposeChips [data-p="As-plan"]'); await page.waitForTimeout(200);
  const r = await create(page);
  assert.equal(r.name, `${FOLDER}_ASPLAN`);
  await page.evaluate((n) => { const pc = window.__polecam; pc.points.push({ id: 'ntf00000000001', project: n, element: 'Pole', poleId: 'CC-8101', lat: 7.1047, lon: 125.601, status: 'Proposed', photos: [] }); }, r.name); // a record: an As-Plan with records is offered (beta 7.61)
  await form(page);
  await typeAll(page, DET);
  await page.click('#npCatCards [data-cat="survey"]'); await page.click('#npPurposeChips [data-p="As-built"]'); await page.waitForTimeout(200);
  const vis = await shown(ALL);
  assert.deepEqual(vis, ALL, 'an As-Built with an As-Plan of this project on the phone: every row');
  const tops = await page.evaluate((L) => L.map((id) => document.getElementById(id).getBoundingClientRect().top), ALL);
  assert.deepEqual(tops, [...tops].sort((a, b) => a - b), 'top to bottom in that order');
  const from = await page.evaluate(() => ({ label: document.getElementById('npFromT').textContent.trim(), opts: [...document.getElementById('npFromPlan').options].map((o) => [o.value, o.textContent]) }));
  assert.equal(from.label, 'From As-Plan optional');
  assert.deepEqual(from.opts, [['', 'No: start empty'], [`${FOLDER}_ASPLAN`, `As-Plan · ${FOLDER}`]], 'the As-Plan of this folder, by its task');
  const on = await page.evaluate(() => [document.getElementById('npLoc').value, document.getElementById('npLoc').readOnly]);
  assert.deepEqual(on, [LOC, true], 'Location: built from the details, not a box');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('2. Territory first: one in Settings is chosen; Create with nothing: the red lines in screen order and one line by the buttons; no browser bubble', async () => {
  for (const [terrs, want] of [[['T3'], ['Pick a site or type the project details.']], [['T2', 'T3'], ['Choose the territory.', 'Pick a site or type the project details.']]]) {
    const { page, errors } = await phone(terrs);
    await form(page);
    assert.equal(await page.evaluate(() => (document.querySelector('#npTerrChips [aria-pressed="true"]') || {}).textContent || ''), terrs.length === 1 ? 'T3' : '', 'one territory in Settings: chosen; two: none');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#newProj [required]')].map((e) => e.id)), [], 'no required: no browser bubble');
    await page.click('#npCreate'); await page.waitForTimeout(300);
    const s = await said(page);
    assert.deepEqual(s.err, want);
    assert.equal(s.foot, want.length === 1 ? '1 thing to fill in, marked in red.' : '2 things to fill in, marked in red.');
    assert.equal(await page.evaluate(() => window.__polecam.S.projects.length), 1, 'nothing made');
    if (terrs.length === 2) {
      assert.ok(await page.evaluate(() => !!document.activeElement && !!document.activeElement.closest('#npTerrChips')), 'the territory has the focus');
      await page.click('#npTerrChips .chip:has-text("T2")'); await page.waitForTimeout(200);
      assert.deepEqual((await said(page)).err, ['Pick a site or type the project details.'], 'the territory chosen: its line goes');
    }
    await typeAll(page, DET);
    assert.deepEqual((await said(page)).err, ['Choose a task.']);
    await page.click('#npCatCards [data-cat="survey"]'); await page.fill('#npStart', ''); await page.click('#npCreate'); await page.waitForTimeout(300);
    assert.deepEqual((await said(page)).err, ['Choose a type.', 'Choose the day the survey starts.']);
    await page.click('#npCatCards [data-cat="Cleanup"]'); await page.waitForTimeout(200);
    assert.deepEqual((await said(page)).err, ['Choose the PAT it starts from.'], 'Defects: from a PAT');
    await page.click('#npCatCards [data-cat="PAT"]'); await page.waitForTimeout(200);
    assert.deepEqual(await said(page), { err: [], foot: '' }, 'a PAT: nothing more to fill in');
    const r = await create(page);
    assert.equal(r.name, `${FOLDER}_PAT`); assert.equal(r.m.stage, 'PAT');
    assert.equal(r.m.territory, terrs.length === 1 ? 'T3' : 'T2', 'meta.territory saved');
    assert.equal(r.bar, 'PAT DEMOSITE HOTEL', 'the top bar: its badge says the task, its title the site ((beta 7.69, changed on purpose) it was "DEMOSITE HOTEL · PAT")');
    assert.deepEqual(errors, []);
    await page.context().close();
  }
});

test('3. The folder and the tasks inside: names from the details, a second As-Built …_ASBUILT2, Change keeps a name typed; file names do not repeat the task', async () => {
  const { page, errors } = await phone(['T3']);
  const made = [];
  for (const kind of ['As-built', 'As-built', 'Audit']) {
    await form(page); await typeAll(page, DET);
    await page.click('#npCatCards [data-cat="survey"]'); await page.click(`#npPurposeChips [data-p="${kind}"]`); await page.waitForTimeout(200);
    made.push(await create(page, kind === 'As-built' && made.length ? 'Make As-Built 2' : '')); // ((beta 7.67, changed on purpose) a second As-Built of the same project is asked first)
  }
  assert.deepEqual(made.map((x) => x.name), [`${FOLDER}_ASBUILT`, `${FOLDER}_ASBUILT2`, `${FOLDER}_AUDIT`]);
  assert.deepEqual(made.map((x) => x.bar), ['AS-BUILT DEMOSITE HOTEL', 'AS-BUILT DEMOSITE HOTEL (2)', 'AUDIT DEMOSITE HOTEL']); // ((beta 7.69, changed on purpose) the badge says the task, the title the site; they were "DEMOSITE HOTEL · As-Built" …)
  assert.ok(made.every((x) => x.m.site === LOC && x.m.territory === 'T3'));
  await page.evaluate(() => document.getElementById('exportBtn').click()); await page.waitForTimeout(500);
  const bk = await page.textContent('#bkName');
  assert.match(bk, new RegExp(`^${FOLDER.replace(/ /g, '_')}_AUDIT_\\d{8}`), 'the backup file (spaces as _): the task\'s name once');
  assert.doesNotMatch(bk, /AUDIT_AUDIT/);
  await form(page); await typeAll(page, DET);
  await page.click('#npFolderChange'); await page.waitForTimeout(150);
  assert.equal(await page.inputValue('#npFolderIn'), FOLDER, 'Change: the folder\'s name to change');
  await page.fill('#npFolderIn', 'DEMO HOTEL WORKS'); await page.waitForTimeout(150);
  await page.click('#npCatCards [data-cat="survey"]'); await page.click('#npPurposeChips [data-p="As-plan"]'); await page.waitForTimeout(200);
  const own = await create(page);
  assert.equal(own.name, 'DEMO HOTEL WORKS_ASPLAN', 'a name typed after Change');
  await form(page); await typeAll(page, ['DEMO-J']);
  assert.equal(await page.textContent('#npFolderName'), 'DEMO-J', 'one detail: the folder is that detail');
  assert.match(await page.textContent('#npFolderHint'), /^New folder in T3/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('4. Phone and computer: no sideways scroll at 360 px; every control 44 px or more; on a computer the form 860 px at most, Task and Type four across, the details two across', async () => {
  for (const [dev, desk] of [[{ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }, false], [R.COMPUTER, true]]) {
    const { page, errors } = await phone(['T3'], dev);
    await form(page); await typeAll(page, DET);
    await page.click('#npCatCards [data-cat="survey"]'); await page.click('#npPurposeChips [data-p="As-built"]'); await page.waitForTimeout(250);
    const m = await page.evaluate(() => {
      const sc = document.getElementById('newProj'), out = { wide: document.documentElement.scrollWidth - innerWidth, low: [] };
      for (const e of sc.querySelectorAll('button, select, input:not([type=file]), textarea, .chip')) {
        const r = e.getBoundingClientRect(); if (!r.width || e.closest('[hidden]') || e.classList.contains('vh') || e.classList.contains('astext')) continue;
        if (r.height < 43.5) out.low.push(`${e.id || e.className || e.tagName} ${Math.round(r.height)}`);
      }
      const row = (sel) => new Set([...document.querySelectorAll(sel)].map((e) => Math.round(e.getBoundingClientRect().top))).size;
      out.form = Math.round(document.querySelector('#newProj .npform').getBoundingClientRect().width);
      out.tiles = row('#npCatCards .catcard'); out.type = row('#npPurposeChips .chip'); out.fields = row('#npSiteFields .sf');
      return out;
    });
    assert.ok(m.wide <= 0, `no sideways scroll (${m.wide})`);
    assert.deepEqual(m.low, [], 'every control 44 px or more');
    assert.equal(m.tiles, 1, 'the Task tiles in one row of four'); assert.equal(m.type, 1, 'the Type row: one row of four');
    if (desk) { assert.ok(m.form <= 860, `the form ${m.form} px`); assert.equal(m.fields, 2, 'the details two across'); }
    assert.deepEqual(errors, []);
    await page.context().close();
  }
});
