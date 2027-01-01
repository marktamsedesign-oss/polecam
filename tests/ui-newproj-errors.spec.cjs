/* (B6, interface fixes; beta 7.66, the New project form) Territory, Project, Task, Type, errors under each field.
   Run: node --test tests/ui-newproj-errors.spec.cjs (or python3 tests/run_all.py --only ui-newproj-errors).
   Changed on purpose in beta 7.66 (B1.4, B3.2, B4.2): the new order and words; no Purpose row for PAT, Defects and FAT; no Location box (it is
   built from the project details, under "On the form"); no admin-required check (the online sheet is optional); the "already a project on this
   phone" check of a typed name is replaced by names made unique (a second As-Built is …_ASBUILT2).
   A phone (390 x 844) with one made-up project already on it (DEMO EXISTING B6) and no territory in Settings:
   - The form: Territory (T1 to T8), Project (the details to type: no online sheet here), and nothing more until the project has a detail; then
     four Task tiles with one word each (Survey, PAT, Defects, FAT; the old card lines in their titles); #npCat, #npPurpose and #npName out of
     sight; no `required` in the form (no browser bubble), aria-required kept; the vendor, the representative and the location as plain text.
   - Create with nothing chosen: "Choose the territory." and "Pick a site or type the project details." under their fields, "2 things to fill in,
     marked in red." by the buttons, the territory brought into view, no project made, no toast. A territory and a detail: "Choose a task.";
     the Survey tile: "Choose a type." (the Type row: As-Plan, As-Built, Audit, CEF-Plan, with icons).
   - No start date: "Choose the day the survey starts."; the first Type tile gets the focus.
   - Defects without a file: "Choose the PAT it starts from." under From PAT; a PAT: no Type row, no From row, "Starts empty", and "needed before
     you complete" only under what is empty on the form.
   - A second As-Built of the same project: …_ASBUILT2, inside the same folder ("Already in Projects"), the top bar "<site name> · As-Built 2".
   - #npCat set as the team code and the tests set it (selectOption, a change event) moves the tiles; a name given outright is created as before.
   No page errors. Uses an isolated browser profile and a local HTTP server on a free port; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', 'app');
let server, browser, base, ctx, page;
const errors = [];
const USER = { name: 'Rina Castro', mobile: '09170000007', email: 'rina@demo-telco.example', company: 'DEMO TELCO' };
const OLD = 'DEMO EXISTING B6';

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
  ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(({ USER, OLD }) => {
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [OLD], project: OLD, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      meta: { [OLD]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO TELCO', startDate: '2026-11-01' } } }));
  }, { USER, OLD });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('newProjBtn'), null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

async function closeAll() {
  for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => [...document.querySelectorAll('section.sheet')].some((s) => !s.hidden)))) return; await page.goBack(); await page.waitForTimeout(250); }
}
async function openForm() {
  await closeAll();
  await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])');
  await page.click('#newProjBtn'); await page.waitForSelector('#newProj:not([hidden])'); await page.waitForTimeout(300);
}
/** What the form says: each error line shown (by its box), the marked boxes, the foot line. */
const said = () => page.evaluate(() => {
  const out = {};
  document.querySelectorAll('#newProj .ferr').forEach((e) => { if (!e.hidden && e.getClientRects().length) out[e.closest('.field').id] = e.textContent; });
  return { err: out, marked: [...document.querySelectorAll('#newProj .field.invalid')].map((b) => b.id), foot: document.getElementById('npErr').hidden ? '' : document.getElementById('npErr').textContent,
    toast: (() => { const t = document.getElementById('toast'); return t && !t.hidden ? t.textContent : ''; })() };
});
const nProjects = () => page.evaluate(() => window.__polecam.S.projects.length);

const vis = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && !e.closest('[hidden]'); }, sel);
async function details(proj, serial, pla, site) {
  for (const [i, v] of [proj, serial, pla, site].entries()) await page.fill(`#npSiteFields input >> nth=${i}`, v);
  await page.waitForTimeout(150);
}

test('the form: territory, project details, then four Task tiles; the selects out of sight; no required; plain-text lines', async () => {
  await openForm();
  const f0 = await page.evaluate(() => ({ terrs: [...document.querySelectorAll('#npTerrChips .chip')].map((b) => [b.textContent, b.getAttribute('aria-pressed')]),
    rest: document.getElementById('npRest').hidden, sheet: document.getElementById('npSiteBox').hidden, boxes: document.querySelectorAll('#npSiteFields input').length,
    req: [...document.querySelectorAll('#newProj [required]')].map((e) => e.id), aria: ['npCat', 'npPurpose', 'npStart'].map((id) => document.getElementById(id).getAttribute('aria-required')) }));
  assert.deepEqual(f0.terrs.map((x) => x[0]), ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8']);
  assert.ok(f0.terrs.every((x) => x[1] === 'false'), 'no territory in Settings: none chosen');
  assert.equal(f0.rest, true, 'Task and what follows wait for the project');
  assert.equal(f0.sheet, true, 'no online sheet: no site picker');
  assert.ok(f0.boxes >= 4, 'the details to type');
  assert.deepEqual(f0.req, [], 'no required: no browser bubble');
  assert.deepEqual(f0.aria, ['true', 'true', 'true']);
  await page.fill('#npSiteFields input >> nth=3', 'DEMOSITE ALPHA'); await page.waitForTimeout(150);
  const f = await page.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.opacity !== '0' && cs.visibility !== 'hidden'; };
    const box = (id) => { const cs = getComputedStyle(document.getElementById(id)); return [cs.borderTopWidth, cs.backgroundColor]; };
    return { rest: document.getElementById('npRest').hidden, tiles: [...document.querySelectorAll('#npCatCards .catcard')].map((b) => [b.dataset.cat, b.querySelector('b').textContent, b.title, vis(b), !!b.querySelector('svg')]),
      sel: ['npCat', 'npPurpose', 'npName'].map((id) => vis(document.getElementById(id))), type: document.getElementById('npPurposeBox').hidden, vendor: box('npVendor'), loc: box('npLoc'),
      tall: Math.min(...[...document.querySelectorAll('#npCatCards .catcard')].map((b) => b.getBoundingClientRect().height)) };
  });
  assert.equal(f.rest, false, 'a detail typed: Task shows');
  assert.deepEqual(f.tiles, [
    ['survey', 'Survey', 'Capture the poles and the cable route: a plan, an as-built or an audit', true, true],
    ['PAT', 'PAT', 'Inspect the contractor\'s build and list the defects', true, true],
    ['Cleanup', 'Defects', 'Fix the defects from a PAT, with a photo of each fix', true, true],
    ['FAT', 'FAT', 'Check each fix and accept the work', true, true]]);
  assert.ok(f.tall >= 44, `tiles at least 44 px tall (${f.tall})`);
  assert.deepEqual(f.sel, [false, false, false], 'the selects and the outright name are out of sight');
  assert.equal(f.type, true, 'no Type row before a Survey');
  assert.deepEqual(f.vendor, ['0px', 'rgba(0, 0, 0, 0)'], 'the vendor reads as plain text');
  assert.deepEqual(f.loc, ['0px', 'rgba(0, 0, 0, 0)'], 'the location reads as plain text');
  await page.click('#npCatCards [data-cat="PAT"]'); await page.waitForTimeout(200);
  const rep = await page.evaluate(() => { const cs = getComputedStyle(document.getElementById('npRep')); return [cs.borderTopWidth, cs.backgroundColor, document.getElementById('npRep').value]; });
  assert.deepEqual(rep, ['0px', 'rgba(0, 0, 0, 0)', USER.name], 'the representative reads as plain text');
});

test('Create with nothing chosen: the territory and the project said under their fields, then the task, then the type', async () => {
  await openForm();
  const n0 = await nProjects();
  await page.evaluate(() => { document.querySelector('#newProj .body').scrollTop = 9999; });
  await page.click('#npCreate'); await page.waitForTimeout(400);
  const s = await said();
  assert.deepEqual(s.err, { npTerrBox: 'Choose the territory.', npDetBox: 'Pick a site or type the project details.' });
  assert.deepEqual(s.marked.sort(), ['npDetBox', 'npTerrBox']);
  assert.equal(s.foot, '2 things to fill in, marked in red.');
  assert.doesNotMatch(s.toast, /already|not your part|requires a site|Required|territory|project details|Choose a/, 'no toast of the form');
  assert.equal(await nProjects(), n0, 'no project made');
  assert.ok(await page.evaluate(() => { const r = document.getElementById('npTerrErr').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'the territory error is in view');
  await page.click('#npTerrChips .chip:has-text("T2")'); await page.waitForTimeout(200);
  assert.deepEqual((await said()).err, { npDetBox: 'Pick a site or type the project details.' }, 'the territory error went');
  await details('DEMO-A', 'TRS-DEMO-0001', 'MIN0001', 'DEMOSITE ALPHA');
  let s2 = await said();
  assert.deepEqual(s2.err, { npCatBox: 'Choose a task.' }, 'the project error went; the task is asked for');
  assert.equal(s2.foot, '1 thing to fill in, marked in red.');
  await page.click('#npCatCards [data-cat="survey"]'); await page.waitForTimeout(250);
  const c = await page.evaluate(() => ({ cat: document.getElementById('npCat').value, pressed: [...document.querySelectorAll('#npCatCards .catcard')].map((b) => b.getAttribute('aria-pressed')),
    chips: [...document.querySelectorAll('#npPurposeChips .chip')].map((b) => [b.dataset.p, b.textContent.trim(), !!b.querySelector('svg')]), w: [...document.querySelectorAll('#npPurposeChips .chip')].map((b) => Math.round(b.getBoundingClientRect().top)) }));
  assert.equal(c.cat, 'survey');
  assert.deepEqual(c.pressed, ['true', 'false', 'false', 'false']);
  assert.deepEqual(c.chips, [['As-plan', 'As-Plan', true], ['As-built', 'As-Built', true], ['Audit', 'Audit', true], ['CEF-plan', 'CEF-Plan', true]]);
  assert.equal(new Set(c.w).size, 1, 'one row of four');
  s2 = await said();
  assert.deepEqual(s2.err, { npPurposeBox: 'Choose a type.' }, 'the task error went; the type is asked for');
  await page.click('#npCancel'); await page.waitForTimeout(300);
  assert.equal(await nProjects(), n0, 'still no project made');
});

test('type and start date: each said under its field; the first Type tile gets the focus', async () => {
  await openForm();
  await page.click('#npTerrChips .chip:has-text("T2")'); await details('DEMO-A', 'TRS-DEMO-0001', 'MIN0001', 'DEMOSITE ALPHA');
  await page.click('#npCatCards [data-cat="survey"]'); await page.waitForTimeout(200);
  await page.fill('#npStart', '');
  await page.click('#npCreate'); await page.waitForTimeout(400);
  let s = await said();
  assert.deepEqual(s.err, { npPurposeBox: 'Choose a type.', npStartBox: 'Choose the day the survey starts.' });
  assert.equal(s.foot, '2 things to fill in, marked in red.');
  assert.ok(await page.evaluate(() => document.activeElement && document.activeElement.closest('#npPurposeChips') !== null), 'the first Type tile has the focus');
  await page.click('#npPurposeChips [data-p="As-plan"]'); await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.getElementById('npPurpose').value), 'As-plan');
  await page.fill('#npStart', '2026-12-01'); await page.waitForTimeout(200);
  s = await said();
  assert.deepEqual(s.err, {}, 'all fixed, nothing said'); assert.equal(s.foot, '');
  await page.click('#npCancel'); await page.waitForTimeout(300);
});

test('Defects without a file: said under From PAT; a PAT: no Type or From row, starts empty, "needed before you complete" only where empty', async () => {
  await openForm();
  const n0 = await nProjects();
  await page.click('#npTerrChips .chip:has-text("T2")'); await page.fill('#npSiteFields input >> nth=0', 'DEMO-A'); await page.waitForTimeout(150);
  await page.click('#npCatCards [data-cat="Cleanup"]'); await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.getElementById('npFromT').textContent.trim()), 'From PAT *');
  assert.equal(await vis('#npFromFile'), true, 'Or a file you were sent…');
  assert.equal(await vis('#npPurposeBox'), false, 'no Type row for Defects');
  await page.click('#npCreate'); await page.waitForTimeout(400);
  const s = await said();
  assert.deepEqual(s.err, { npFromBox: 'Choose the PAT it starts from.' });
  assert.doesNotMatch(s.toast, /already|not your part|requires a site|Required|Choose the PAT/, 'no toast of the form'); assert.equal(await nProjects(), n0);
  const needs = () => page.evaluate(() => ['npLocNeed', 'npVendorNeed', 'npRepNeed'].map((id) => { const e = document.getElementById(id); return !e.hidden && e.getClientRects().length > 0 ? e.textContent : ''; }));
  assert.deepEqual(await needs(), ['', '', ''], 'not on a cleanup');
  await page.click('#npCatCards [data-cat="PAT"]'); await page.waitForTimeout(200);
  assert.equal(await vis('#npPurposeBox'), false, 'no Type row for a PAT');
  assert.equal(await vis('#npFromBox'), false, 'no From row for a PAT');
  assert.equal(await vis('#npPatEmpty'), true, 'Starts empty: only the defects you find');
  const on = await page.evaluate(() => ['npVendor', 'npRep', 'npLoc'].map((id) => document.getElementById(id).value));
  assert.equal(on[1], USER.name, 'the representative: you');
  assert.equal(on[2], '', 'no serial, PLA ID or site name typed: no location');
  assert.deepEqual(await needs(), ['needed before you complete', on[0] ? '' : 'needed before you complete', ''], 'only under what is empty');
  await details('DEMO-A', 'TRS-DEMO-0001', 'MIN0001', 'DEMOSITE ALPHA');
  assert.equal(await page.evaluate(() => document.getElementById('npLoc').value), 'TRS-DEMO-0001_MIN0001_DEMOSITE ALPHA', 'the location from the details');
  assert.equal((await needs())[0], '', 'the location is there now');
  assert.deepEqual((await said()).err, {}, 'a PAT needs no file');
  await page.click('#npCatCards [data-cat="survey"]'); await page.waitForTimeout(200);
  assert.deepEqual(await needs(), ['', '', ''], 'not on a survey');
  await page.click('#npCancel'); await page.waitForTimeout(300);
});

test('names made unique: a second As-Built of the same project is …_ASBUILT2, in the same folder', async () => {
  const F = 'DEMO-A_TRS-DEMO-0001_MIN0001_DEMOSITE ALPHA';
  for (const n of ['', '2']) {
    await openForm();
    await page.click('#npTerrChips .chip:has-text("T2")'); await details('DEMO-A', 'TRS-DEMO-0001', 'MIN0001', 'DEMOSITE ALPHA');
    const line = await page.evaluate(() => [document.getElementById('npFolderName').textContent, document.getElementById('npFolderHint').textContent]);
    assert.equal(line[0], F, 'the folder: Project Name_Serial_PLA ID_Site name');
    await page.click('#npCatCards [data-cat="survey"]'); await page.click('#npPurposeChips [data-p="As-built"]'); await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => document.getElementById('npFolderHint').textContent), n ? 'Already in Projects, and it has an As-Built: this would be As-Built 2 in the same folder.' : 'New folder in T2, with As-Built inside.');
    await page.click('#npCreate'); await page.waitForTimeout(n ? 300 : 900);
    if (n) { // ((beta 7.67, changed on purpose) a second As-Built of the same project is asked first)
      assert.equal(await page.textContent('#askTitle'), 'This project already has an As-Built'); await page.click('#askBox button:has-text("Make As-Built 2")'); await page.waitForTimeout(900);
    }
    const r = await page.evaluate(() => { const pc = window.__polecam, m = pc.S.meta[pc.S.project] || {}; return { open: !document.getElementById('newProj').hidden, cur: pc.S.project, bar: `${document.getElementById('modeBadge').textContent} ${document.getElementById('projectName').textContent}`, m: { purpose: m.purpose, territory: m.territory, site: m.site } }; });
    assert.equal(r.open, false, 'the form closed');
    assert.equal(r.cur, `${F}_ASBUILT${n}`);
    assert.equal(r.bar, `AS-BUILT DEMOSITE ALPHA${n ? ` (${n})` : ''}`); // ((beta 7.69, changed on purpose) the badge says the task, the title the site; it was "DEMOSITE ALPHA · As-Built")
    assert.deepEqual(r.m, { purpose: 'As-built', territory: 'T2', site: 'TRS-DEMO-0001_MIN0001_DEMOSITE ALPHA' });
  }
});

test('#npCat set as the team code and the tests set it moves the tiles; a name given outright is created as before', async () => {
  await openForm();
  await page.selectOption('#npCat', 'FAT'); await page.waitForTimeout(200);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#npCatCards .catcard')].map((b) => b.getAttribute('aria-pressed'))), ['false', 'false', 'false', 'true']);
  await page.selectOption('#npCat', 'survey'); await page.selectOption('#npPurpose', 'As-built'); await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.querySelector('#npPurposeChips [aria-pressed="true"]').dataset.p), 'As-built');
  await page.fill('#npName', 'DEMO NEW B6'); await page.waitForTimeout(150);
  assert.equal(await vis('#npRest'), true, 'a name given outright: the rest shows');
  await page.click('#npPurposeChips [data-p="As-plan"]');
  await page.click('#npCreate'); await page.waitForTimeout(900);
  const r = await page.evaluate(() => { const pc = window.__polecam; return { open: !document.getElementById('newProj').hidden, cur: pc.S.project, m: pc.S.meta['DEMO NEW B6'] || null }; });
  assert.equal(r.open, false, 'the form closed');
  assert.equal(r.cur, 'DEMO NEW B6');
  assert.equal(r.m && r.m.mode, 'survey'); assert.equal(r.m.purpose, 'As-plan'); assert.match(r.m.startDate || '', /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(errors, [], 'no page errors');
});
