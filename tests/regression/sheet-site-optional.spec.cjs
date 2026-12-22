/* Regression test. Found: 2026-12-19 (New project form and Projects demo). Fixed in: Beta 7.66 / 2.45.67.
   What the owner saw: New project made the online sheet's site look required and locked what it filled in. With the sheet's "Site required"
   on, a Survey or a PAT could not be made without a site of the sheet ("Your admin requires a site from the online sheet…"), the site's filled
   details were locked in New project and in Project details, and a project typed by hand was refused. The owner's prompt (B3): the online
   sheet is a shortcut, never required; nothing is locked; the picker shows only when there is an online sheet.
   The rule it guards: a project can always be made from typed details; a site of the sheet only fills them in, and every detail stays editable.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, email, number and place is made up.
   Run: node --test tests/regression/sheet-site-optional.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs');

let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const U = 'https://sheet.example.invalid/exec';
const COLS = (proj, serial, pla, site) => [['Project Name', proj], ['Serial Number', serial], ['PLA ID', pla], ['Site name', site]];
const ROW = (id, terr, proj, serial, pla, site) => ({ id, project: site, site: pla, category: '', contractor: 'DEMO CONTRACTOR', company: '', status: 'Active', region: 'MIN', territory: terr, cols: COLS(proj, serial, pla, site), extra: [['Project Name', proj], ['Serial Number', serial]] });
/** The phone's online sheet: two sites, one in T2 (its PLA ID left empty) and one in T3, with "Site required" on. */
const SHEET = { src: U, at: '2026-12-19T08:00:00.000Z', name: 'DEMO SHEET', siteRequired: true, companies: [], packs: [],
  tasks: [ROW('DT-0002', 'T2', 'DEMO-C', 'TRS-DEMO-0031', '', 'DEMOSITE CHARLIE'), ROW('DT-0003', 'T3', 'DEMO-D', 'TRS-DEMO-0041', 'MIN0041', 'DEMOSITE DELTA')] };

async function phone(terrs, sheet) {
  const P = await env.open({ user: { ...R.JUAN, regions: ['MIN'], terrs }, projects: { 'DEMO START': { recs: [], meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR' } } } });
  if (sheet) await P.page.evaluate(({ U, sheet }) => { const S = window.__polecam.S; S.team = { ...(S.team || {}), src: { url: U } }; S.cloud = sheet; window.__polecam.persist(); }, { U, sheet });
  return P;
}
async function form(page) {
  await R.closeAll(page); await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])');
  await page.click('#newProjBtn'); await page.waitForSelector('#newProj:not([hidden])'); await page.waitForTimeout(300);
}
const boxes = (page) => page.evaluate(() => { const b = document.getElementById('npSiteFields'); return { shown: !b.hidden && b.getClientRects().length > 0, head: (b.querySelector('b') || {}).textContent,
  rows: [...b.querySelectorAll('.sf')].map((r) => [r.querySelector('span').textContent, r.querySelector('input').value, r.querySelector('input').readOnly]), note: (b.querySelector('.hint') || {}).textContent || '' }; });
const typeAll = async (page, vals) => { for (const [i, v] of vals.entries()) await page.fill(`#npSiteFields input >> nth=${i}`, v); await page.waitForTimeout(150); };
const pageText = (page) => page.evaluate(() => document.getElementById('newProj').innerText);
async function create(page) {
  await page.click('#npCreate');
  for (let i = 0; i < 40; i++) { await page.waitForTimeout(150); if (await page.evaluate(() => document.getElementById('newProj').hidden)) break; }
  await page.waitForTimeout(300);
  return page.evaluate(() => { const pc = window.__polecam, n = pc.S.project, m = pc.S.meta[n] || {}; return { name: n, m: { territory: m.territory, siteFields: m.siteFields, site: m.site, plaId: m.plaId, serial: m.serial, siteName: m.siteName, stage: m.stage, purpose: m.purpose } }; });
}

test('1. No online sheet: no site picker; the project details typed make the project (its folder name, territory and title-block fields)', async () => {
  const { page, errors } = await phone(['T3']);
  await form(page);
  assert.equal(await page.evaluate(() => document.getElementById('npSiteBox').hidden), true, 'no online sheet: no picker');
  const b = await boxes(page);
  assert.equal(b.shown, true); assert.equal(b.head, 'Project details');
  assert.ok(b.rows.length >= 4 && b.rows.every((r) => r[1] === '' && r[2] === false), 'empty and editable');
  await typeAll(page, ['DEMO-E', 'TRS-DEMO-0051', 'MIN0051', 'DEMOSITE ECHO']);
  await page.click('#npCatCards [data-cat="survey"]'); await page.click('#npPurposeChips [data-p="As-plan"]'); await page.waitForTimeout(200);
  const r = await create(page);
  assert.equal(r.name, 'DEMO-E_TRS-DEMO-0051_MIN0051_DEMOSITE ECHO_ASPLAN');
  assert.equal(r.m.territory, 'T3', 'the one territory in Settings');
  assert.deepEqual([r.m.serial, r.m.plaId, r.m.siteName, r.m.site], ['TRS-DEMO-0051', 'MIN0051', 'DEMOSITE ECHO', 'TRS-DEMO-0051_MIN0051_DEMOSITE ECHO']);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('2. An online sheet with "Site required" on: the picker is optional, filtered by the territory; a site sets the territory; Edit: nothing locked', async () => {
  const { page, errors } = await phone(['T2', 'T3'], SHEET);
  await form(page);
  assert.equal(await page.evaluate(() => document.querySelector('#npTerrChips [aria-pressed="true"]')), null, 'two territories in Settings: none chosen');
  assert.equal(await page.textContent('#npSiteLbl'), 'From the online sheet (optional)');
  await page.click('#npSitesBtn'); await page.waitForTimeout(250);
  const names = async () => { // the list opened (a tap on a territory closes it, as a tap outside it does)
    if (await page.evaluate(() => document.getElementById('npSites').hidden)) { await page.click('#npSitesBtn'); await page.waitForTimeout(250); }
    return page.evaluate(() => [...document.querySelectorAll('#npSiteList button b')].map((b) => b.textContent));
  };
  let n = await names();
  assert.equal(n.length, 2, 'no territory chosen: both sites');
  await page.click('#npTerrChips .chip:has-text("T3")'); await page.waitForTimeout(250);
  n = await names();
  assert.equal(n.length, 1, 'T3: its site only'); assert.match(n[0], /DEMOSITE DELTA/);
  await page.click('#npTerrChips .chip:has-text("T2")'); await page.waitForTimeout(250);
  n = await names();
  assert.equal(n.length, 1, 'T2: its site only'); assert.match(n[0], /DEMOSITE CHARLIE/);
  await page.locator('#npSiteList button:has-text("DEMOSITE CHARLIE")').click(); await page.waitForTimeout(300);
  const card = await page.evaluate(() => ({ shown: !document.getElementById('npSiteRow').hidden, name: document.getElementById('npSiteName').textContent, dl: document.getElementById('npSiteDl').textContent,
    terr: (document.querySelector('#npTerrChips [aria-pressed="true"]') || {}).textContent, folder: document.getElementById('npFolderName').textContent }));
  assert.equal(card.shown, true, 'the site as one card');
  assert.match(card.name, /DEMOSITE CHARLIE/);
  assert.match(card.dl, /TRS-DEMO-0031/); assert.match(card.dl, /DEMO-C/);
  assert.equal(card.terr, 'T2', 'the site\'s territory');
  assert.equal(card.folder, 'DEMO-C_TRS-DEMO-0031_DEMOSITE CHARLIE');
  assert.equal((await boxes(page)).shown, false, 'the boxes wait for Edit');
  await page.click('#npSiteEdit'); await page.waitForTimeout(250);
  const b = await boxes(page);
  assert.equal(b.shown, true);
  assert.deepEqual(b.rows.map((r) => r[2]), b.rows.map(() => false), 'no detail locked');
  assert.doesNotMatch(b.note, /locked/);
  await page.fill('#npSiteFields input >> nth=2', 'MIN0031'); await page.waitForTimeout(200);
  assert.equal(await page.textContent('#npFolderName'), 'DEMO-C_TRS-DEMO-0031_MIN0031_DEMOSITE CHARLIE', 'the PLA ID typed joins the folder name');
  await page.click('#npCatCards [data-cat="PAT"]'); await page.waitForTimeout(200);
  const r = await create(page);
  assert.equal(r.name, 'DEMO-C_TRS-DEMO-0031_MIN0031_DEMOSITE CHARLIE_PAT');
  assert.equal(r.m.stage, 'PAT'); assert.equal(r.m.territory, 'T2');
  assert.deepEqual(r.m.siteFields, COLS('DEMO-C', 'TRS-DEMO-0031', 'MIN0031', 'DEMOSITE CHARLIE'));
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('3. "Site required" on: a Survey and a PAT typed by hand (no site of the sheet) are made; nothing says a site is required', async () => {
  const { page, errors } = await phone(['T3'], SHEET);
  for (const [k, vals] of [['survey', ['DEMO-F', 'TRS-DEMO-0061', 'MIN0061', 'DEMOSITE FOXTROT']], ['PAT', ['DEMO-G', 'TRS-DEMO-0071', 'MIN0071', 'DEMOSITE GOLF']]]) {
    await form(page);
    await page.click('#npCreate'); await page.waitForTimeout(300);
    assert.doesNotMatch(await pageText(page), /requires a site|admin requires|Site required/i, 'nothing says a site is required');
    await typeAll(page, vals);
    await page.click(`#npCatCards [data-cat="${k}"]`); if (k === 'survey') await page.click('#npPurposeChips [data-p="As-plan"]'); await page.waitForTimeout(200);
    const r = await create(page);
    assert.equal(r.name, `${vals.join('_')}_${k === 'survey' ? 'ASPLAN' : 'PAT'}`, `${k} made`);
    assert.equal(r.m.territory, 'T3');
  }
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('4. Project details: every detail can be changed with "Site required" on, and the change is kept', async () => {
  const { page, errors } = await phone(['T2', 'T3'], SHEET);
  await form(page);
  await page.click('#npSitesBtn'); await page.waitForTimeout(250);
  await page.locator('#npSiteList button:has-text("DEMOSITE DELTA")').click(); await page.waitForTimeout(250);
  await page.click('#npCatCards [data-cat="survey"]'); await page.click('#npPurposeChips [data-p="As-plan"]'); await page.waitForTimeout(200);
  const r = await create(page);
  await R.closeAll(page); await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])');
  await page.evaluate(() => { const d = document.getElementById('curMore'); if (d) d.open = true; }); await page.waitForTimeout(300);
  const rows = await page.evaluate(() => [...document.querySelectorAll('#curSiteFields .sf')].map((x) => [x.querySelector('span').textContent, x.querySelector('input').readOnly]));
  assert.ok(rows.length >= 4, 'Project details shows the details');
  assert.ok(rows.every((x) => x[1] === false), 'none locked');
  await page.fill('#curSiteFields input[data-i="0"]', 'DEMO-D 2'); await page.waitForTimeout(250);
  const f = await page.evaluate((n) => (window.__polecam.S.meta[n] || {}).siteFields[0], r.name);
  assert.deepEqual(f, ['Project Name', 'DEMO-D 2']);
  assert.deepEqual(errors, []);
  await page.context().close();
});
