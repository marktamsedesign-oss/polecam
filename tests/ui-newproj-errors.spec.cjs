/* (B6, interface fixes) The new project form: the task category as four cards, the purpose as chips, errors under each field.
   Run: node --test tests/ui-newproj-errors.spec.cjs (or python3 tests/run_all.py --only ui-newproj-errors).
   A phone (390 x 844) with one made-up project already on it (DEMO EXISTING B6):
   - The form shows four cards (Survey, PAT, Defect cleanup, FAT) with their lines; #npCat and #npPurpose are out of sight; the vendor and the
     representative read as plain text, not as boxes.
   - Create with nothing chosen: "Choose what kind of task this is." under the cards and "Type a name for the project." under the name, the
     boxes marked, one line at the foot, the cards brought into view, no project made, no toast.
   - Tapping a card sets #npCat (the kind error goes); the purpose chips follow; Create with no purpose: "Choose the purpose."; no start date:
     "Choose the day the survey starts."; a name already on this phone: "“DEMO EXISTING B6” is already a project on this phone. Add a number or
     the date."
   - A defect cleanup without its KMZ: "Choose the PAT KMZ you were sent. The cleanup starts from its pins." under the KMZ.
   - A PAT: "needed before you complete" under the location, the vendor and the representative (none on a survey).
   - Your admin requires a site from the online sheet: said under the site.
   - #npCat set as the team code and the tests set it (selectOption, a change event) moves the cards with it.
   - A valid survey (Survey card, As-Plan Creation chip, a name) is created as before.
   No page errors. Uses an isolated browser profile and a local HTTP server on a free port; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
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

test('the form: four cards with their lines; the selects out of sight; the vendor and the representative as plain text', async () => {
  await openForm();
  const f = await page.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.opacity !== '0' && cs.visibility !== 'hidden'; };
    const box = (id) => { const cs = getComputedStyle(document.getElementById(id)); return [cs.borderTopWidth, cs.backgroundColor]; };
    return { cards: [...document.querySelectorAll('#npCatCards .catcard')].map((b) => [b.dataset.cat, b.querySelector('b').textContent, b.querySelector('small').textContent, vis(b)]),
      sel: [vis(document.getElementById('npCat')), vis(document.getElementById('npPurpose'))], chips: document.getElementById('npPurposeChips').textContent, vendor: box('npVendor'),
      tall: Math.min(...[...document.querySelectorAll('#npCatCards .catcard')].map((b) => b.getBoundingClientRect().height)) };
  });
  assert.deepEqual(f.cards, [
    ['survey', 'Survey', 'Capture the poles and the cable route: a plan, an as-built or an audit', true],
    ['PAT', 'PAT', 'Inspect the contractor\'s build and list the defects', true],
    ['Cleanup', 'Defect cleanup', 'Fix the defects from a PAT, with a photo of each fix', true],
    ['FAT', 'FAT', 'Check each fix and accept the work', true]]);
  assert.ok(f.tall >= 44, `cards at least 44 px tall (${f.tall})`);
  assert.deepEqual(f.sel, [false, false], 'the selects are out of sight');
  assert.equal(f.chips, 'Choose the task category first.');
  assert.deepEqual(f.vendor, ['0px', 'rgba(0, 0, 0, 0)'], 'the vendor reads as plain text');
  await page.click('#npCatCards [data-cat="PAT"]'); await page.waitForTimeout(200);
  const rep = await page.evaluate(() => { const cs = getComputedStyle(document.getElementById('npRep')); return [cs.borderTopWidth, cs.backgroundColor, document.getElementById('npRep').value]; });
  assert.deepEqual(rep, ['0px', 'rgba(0, 0, 0, 0)', USER.name], 'the representative reads as plain text');
});

test('Create with nothing chosen: the kind and the name said under their fields, the cards in view, no project made, no toast', async () => {
  await openForm();
  const n0 = await nProjects();
  await page.evaluate(() => { document.querySelector('#newProj .body').scrollTop = 9999; });
  await page.click('#npCreate'); await page.waitForTimeout(400);
  const s = await said();
  assert.deepEqual(s.err, { npCatBox: 'Choose what kind of task this is.', npNameBox: 'Type a name for the project.' });
  assert.deepEqual(s.marked.sort(), ['npCatBox', 'npNameBox']);
  assert.equal(s.foot, 'Fix the fields marked in red.');
  assert.doesNotMatch(s.toast, /already exists|Choose the PAT KMZ|not your part|requires a site|Required|name for the project|kind of task/, 'no toast of the form');
  assert.equal(await nProjects(), n0, 'no project made');
  assert.ok(await page.evaluate(() => { const r = document.getElementById('npCatErr').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'the kind error is in view');
  // a card: #npCat follows, the kind error goes, the purpose chips come
  await page.click('#npCatCards [data-cat="survey"]'); await page.waitForTimeout(250);
  const c = await page.evaluate(() => ({ cat: document.getElementById('npCat').value, pressed: [...document.querySelectorAll('#npCatCards .catcard')].map((b) => b.getAttribute('aria-pressed')),
    chips: [...document.querySelectorAll('#npPurposeChips .chip')].map((b) => [b.dataset.p, b.textContent]) }));
  assert.equal(c.cat, 'survey');
  assert.deepEqual(c.pressed, ['true', 'false', 'false', 'false']);
  assert.deepEqual(c.chips.map((x) => x[0]), ['As-plan', 'As-built', 'Audit', 'CEF-plan']);
  assert.deepEqual(c.chips.slice(0, 3).map((x) => x[1]), ['As-Plan Creation', 'As-Built Creation', 'Audit']);
  const s2 = await said();
  assert.deepEqual(s2.err, { npPurposeBox: 'Choose the purpose.', npNameBox: 'Type a name for the project.' }, 'the kind error went; the purpose is asked for');
});

test('purpose, start date and a name already on this phone: each said under its field', async () => {
  await openForm();
  await page.click('#npCatCards [data-cat="survey"]'); await page.waitForTimeout(200);
  await page.fill('#npName', OLD); await page.fill('#npStart', '');
  await page.click('#npCreate'); await page.waitForTimeout(400);
  let s = await said();
  assert.deepEqual(s.err, { npPurposeBox: 'Choose the purpose.', npNameBox: `“${OLD}” is already a project on this phone. Add a number or the date.`, npStartBox: 'Choose the day the survey starts.' });
  assert.ok(await page.evaluate(() => document.activeElement && document.activeElement.closest('#npPurposeChips') !== null), 'the first chip has the focus');
  await page.click('#npPurposeChips [data-p="As-plan"]'); await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.getElementById('npPurpose').value), 'As-plan');
  await page.fill('#npName', `${OLD} 2`); await page.fill('#npStart', '2026-12-01'); await page.waitForTimeout(200);
  s = await said();
  assert.deepEqual(s.err, {}, 'all fixed, nothing said'); assert.equal(s.foot, '');
  await page.click('#npCancel'); await page.waitForTimeout(300);
});

test('a defect cleanup without its KMZ: said under the KMZ; a PAT: "needed before you complete" under the location, vendor and representative', async () => {
  await openForm();
  const n0 = await nProjects();
  await page.click('#npCatCards [data-cat="Cleanup"]'); await page.waitForTimeout(200);
  await page.click('#npCreate'); await page.waitForTimeout(400);
  const s = await said();
  assert.deepEqual(s.err, { npKmzBox: 'Choose the PAT KMZ you were sent. The cleanup starts from its pins.', npNameBox: 'Type a name for the project.' });
  assert.doesNotMatch(s.toast, /already exists|Choose the PAT KMZ|not your part|requires a site|Required|name for the project|kind of task/, 'no toast of the form'); assert.equal(await nProjects(), n0);
  const needs = () => page.evaluate(() => ['npLocNeed', 'npVendorNeed', 'npRepNeed'].map((id) => { const e = document.getElementById(id); return !e.hidden && e.getClientRects().length > 0 ? e.textContent : ''; }));
  assert.deepEqual(await needs(), ['', '', ''], 'not on a cleanup');
  await page.click('#npCatCards [data-cat="PAT"]'); await page.waitForTimeout(200);
  assert.deepEqual(await needs(), ['needed before you complete', 'needed before you complete', 'needed before you complete']);
  assert.deepEqual((await said()).err, { npNameBox: 'Type a name for the project.' }, 'a PAT needs no KMZ');
  await page.click('#npCatCards [data-cat="survey"]'); await page.waitForTimeout(200);
  assert.deepEqual(await needs(), ['', '', ''], 'not on a survey');
  await page.click('#npCancel'); await page.waitForTimeout(300);
});

test('your admin requires a site of the online sheet: said under the site', async () => {
  await closeAll();
  await page.evaluate(() => { const S = window.__polecam.S, U = 'https://sheet.example.invalid/exec'; S.team = { ...(S.team || {}), src: { url: U } }; S.cloud = { src: U, siteRequired: true, at: new Date().toISOString(), name: 'DEMO SHEET', companies: [], tasks: [], packs: [] }; });
  await openForm();
  await page.click('#npCatCards [data-cat="PAT"]'); await page.fill('#npName', 'DEMO PAT B6'); await page.waitForTimeout(200);
  await page.click('#npCreate'); await page.waitForTimeout(400);
  const s = await said();
  assert.deepEqual(s.err, { npSiteBox: 'Your admin requires a site from the online sheet for a new Survey or PAT: choose it here.' });
  assert.ok(!(await page.evaluate(() => window.__polecam.S.projects.includes('DEMO PAT B6'))), 'not made');
  await page.click('#npCatCards [data-cat="FAT"]'); await page.waitForTimeout(200);
  assert.deepEqual((await said()).err, {}, 'a FAT needs no site of the sheet');
  await page.click('#npCancel'); await page.waitForTimeout(300);
  await page.evaluate(() => { const S = window.__polecam.S; delete S.team.src; delete S.cloud; window.__polecam.persist(); });
});

test('#npCat set as the team code and the tests set it moves the cards; a valid survey is created as before', async () => {
  await openForm();
  await page.selectOption('#npCat', 'FAT'); await page.waitForTimeout(200);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#npCatCards .catcard')].map((b) => b.getAttribute('aria-pressed'))), ['false', 'false', 'false', 'true']);
  await page.selectOption('#npCat', 'survey'); await page.selectOption('#npPurpose', 'As-built'); await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.querySelector('#npPurposeChips [aria-pressed="true"]').dataset.p), 'As-built');
  await page.click('#npPurposeChips [data-p="As-plan"]'); await page.fill('#npName', 'DEMO NEW B6');
  await page.click('#npCreate'); await page.waitForTimeout(900);
  const r = await page.evaluate(() => { const pc = window.__polecam; return { open: !document.getElementById('newProj').hidden, cur: pc.S.project, m: pc.S.meta['DEMO NEW B6'] || null }; });
  assert.equal(r.open, false, 'the form closed');
  assert.equal(r.cur, 'DEMO NEW B6');
  assert.equal(r.m && r.m.mode, 'survey'); assert.equal(r.m.purpose, 'As-plan'); assert.match(r.m.startDate || '', /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(errors, [], 'no page errors');
});
