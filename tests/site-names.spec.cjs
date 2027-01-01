/* (stage 36, item 129) The owner: "... inside the CEF sites names takes its details from project details ... it should be by default the site project
   details will be put to splicing details and CEF, but if there is an added details on SITE NAME / ID, that would be treated as site name of that tower or
   site." One rule for a site's name and ID, read by the CEF's Site details and site label and by the splicing page's names of the sites (spliceData):
   - a site with a name of its own (its survey record's SITE NAME / ID typed by the user, "NAME / ID" or the name alone; or typed in its CEF plan's Site
     details) is named by it, and the project's site name, PLA ID and serial number (the project's own site's) are not printed as its own;
   - a site with none (SITE-0001, the generic ID given at Save) takes the project's details as before;
   - a name changed in one place shows in the others (the record's form: the CEF and the splicing page; the CEF's Site details: the splicing page);
   - an older CEF plan keeps what was typed in its Site details; what it had taken from the project follows the site's own name once it has one.
   Run: node --test tests/site-names.spec.cjs. Uses an isolated browser profile and a local HTTP server on a free port; every name, number and place is
   made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', 'app');
let server, browser, base;
before(async () => {
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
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

const NAME = 'DEMO SITE NAMES TEST', T0 = '2026-11-01T08:00:00.000Z', PROJ = 'DEMO RELOC', SERIAL = 'OWO-0000-002';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const SF = [['Project Name', PROJ], ['Serial Number', SERIAL], ['PLA ID', 'DEMO-0002'], ['Site name', 'DEMO_SITE']];
/* two poles; site1 with no name of its own (the generic SITE-0001), site2 named by the user in its record */
const RECS = [['s1', 'CC-9001', 7.10465, 125.6010], ['s2', 'CC-9002', 7.10470, 125.6050]].map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Existing', lat, lon, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric' } }))
  .concat([['site1', 'SITE-0001', 7.10490, 125.6030, 'Proposed'], ['site2', 'DEMO NORTH / DMO-N1', 7.10520, 125.6070, 'Existing']].map(([id, poleId, lat, lon, status], i) => ({ id, project: NAME, element: 'Site', poleId, status, lat, lon, created: `2026-11-01T08:1${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name })));

async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, SF }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [], cables24: true, siteFields: SF } } }));
  }, { RECS, NAME, USER, SF });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length >= 1, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  return { ctx, page, errors };
}
/** The CEF plan of a site pin opened in its editor (start: a new plan, the made-up sample site, not marked sample), on its Site tab. */
async function cef(page, pin, start) {
  assert.equal(await page.evaluate((p) => window.__polecam.cef.open(null, { pin: p }), pin), true);
  let fr = null;
  for (let i = 0; i < 80; i++) { await page.waitForTimeout(300); fr = page.frames().find((f) => /modules\/cef\/cef\.html/.test(f.url())); if (fr && await fr.evaluate(() => !!(window.CEF && CEF.ready && CEF.ready())).catch(() => false)) break; fr = null; }
  assert.ok(fr, 'the editor is ready');
  if (start) await fr.evaluate(() => { const s = sampleSite(); s.sample = false; CEF.test.start(s); CEF.flush(); });
  await fr.evaluate(() => { openTab = 'site'; tab = tabSync = 'site'; sel = null; refresh(true); });
  await page.waitForTimeout(300);
  return fr;
}
const close = async (page) => { await page.evaluate(() => window.__cefHost.close()); await page.waitForTimeout(600); };
/** What the editor shows of the site: its Site details' name and ID, the site label's lines, the Site label row (each line: its key, what it shows),
    the project details the editor was given for the label. */
const shown = (fr) => fr.evaluate(() => { const g = (k) => document.getElementById('f_' + k.replace(/\W/g, '_'));
  return { name: g('site.name').value, id: g('site.id').value, lines: siteTitle(ROOT).split('\n').filter(Boolean), row: [...document.querySelectorAll('.tlr')].map((r) => [r.querySelector('.eye').id.replace('f_site_tl_', ''), r.querySelector('.tlv').textContent]), proj: APP.proj }; });
async function type(fr, k, v) {
  const sel = `#f_${k.replace(/\W/g, '_')}`;
  await fr.fill(sel, v); await fr.evaluate((s) => document.querySelector(s).dispatchEvent(new Event('change', { bubbles: true })), sel); await fr.waitForTimeout(250);
}
/** The sites' names as the splicing page is given them (spliceData). */
const spliceNames = (page) => page.evaluate(() => Object.fromEntries(window.__polecam.splice.data().records.filter((r) => r.element === 'Site').map((r) => [r.id, r.poleId])));
const planOf = (page, pin) => page.evaluate((p) => { const x = window.__polecam.cef.plans().find((q) => q.pin === p); return x ? { id: x.id, site: x.sk.site } : null; }, pin);
const siteOf = async (page, pin) => { const p = await planOf(page, pin); return page.evaluate((id) => window.__polecam.cef.site(null, id), p.id); };
/** The site's record renamed in its form (SITE NAME / ID typed, Save), as a user does. */
async function rename(page, id, v) {
  await page.evaluate((x) => window.__polecam.openEditorFor(x), id); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(600);
  await page.fill('#poleId', v); await page.click('#edSave'); await page.waitForSelector('#editor', { state: 'hidden', timeout: 30000 }); await page.waitForTimeout(800);
  assert.equal(await page.evaluate((x) => window.__polecam.points.find((p) => p.id === x).poleId, id), v, 'the record saved with it');
}
const NOT = 'not this site\'s';

test('(stage 36, item 129) a site named in its record: the CEF and the splicing page name it so, without the project\'s PLA ID and serial number; a site with no name of its own: the project\'s details as before', async () => {
  const { ctx, page, errors } = await open();
  try {
    assert.deepEqual(await spliceNames(page), { site1: 'DEMO_SITE / DEMO-0002', site2: 'DEMO NORTH / DMO-N1' }, 'the splicing page: SITE-0001 takes the project\'s site name and PLA ID; the named site its own');
    let fr = await cef(page, 'site2', true), V = await shown(fr);
    assert.deepEqual([V.name, V.id], ['DEMO NORTH', 'DMO-N1'], 'its CEF\'s Site details: the record\'s name and ID');
    assert.deepEqual(V.lines, ['DEMO NORTH', 'DMO-N1'], 'its site label: its own name and ID; not the project\'s PLA ID nor its serial number');
    assert.deepEqual(V.row, [['name', 'DEMO NORTH'], ['pla', NOT], ['ser', NOT], ['id', 'DMO-N1']], 'the Site label row says why');
    assert.deepEqual(V.proj, {}, 'the project\'s details are not given for its label');
    await fr.evaluate(() => CEF.flush()); await close(page);
    assert.deepEqual(await siteOf(page, 'site2'), { name: 'DEMO NORTH', id: 'DMO-N1', link: PROJ, serial: '', own: [] }, 'kept from the record, not typed');
    fr = await cef(page, 'site1', true); V = await shown(fr);
    assert.deepEqual([V.name, V.id, V.lines], ['DEMO_SITE', 'DEMO-0002', ['DEMO_SITE', 'DEMO-0002', SERIAL]], 'SITE-0001 (no name of its own): the project\'s site name, PLA ID and serial number as before');
    assert.deepEqual(V.proj, { name: 'DEMO_SITE', pla: 'DEMO-0002', ser: SERIAL });
    await fr.evaluate(() => CEF.flush()); await close(page);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('(stage 36, item 129) a name changed in one place shows in the others: typed in the CEF (the splicing page), the record renamed (the CEF and the splicing page); a plan\'s typed name kept', async () => {
  const { ctx, page, errors } = await open();
  try {
    /* both plans made (site1's took the project's details, as an older plan did) */
    let fr = await cef(page, 'site1', true); await fr.evaluate(() => CEF.flush()); await close(page);
    assert.deepEqual([(await planOf(page, 'site1')).site.name, (await planOf(page, 'site1')).site.id], ['DEMO_SITE', 'DEMO-0002'], 'site1\'s plan kept the project\'s');
    fr = await cef(page, 'site2', true);
    /* the CEF: a name typed in site2's Site details: the splicing page names it so */
    await type(fr, 'site.name', 'DEMO NORTH B'); await fr.evaluate(() => CEF.flush());
    assert.deepEqual((await shown(fr)).lines, ['DEMO NORTH B', 'DMO-N1'], 'its label');
    await close(page);
    assert.deepEqual(await siteOf(page, 'site2'), { name: 'DEMO NORTH B', id: 'DMO-N1', link: PROJ, serial: '', own: ['name'] }, 'the plan\'s own name');
    assert.equal((await spliceNames(page)).site2, 'DEMO NORTH B / DMO-N1', 'the splicing page: the CEF\'s name');
    /* the record: site1 named in its form: its CEF plan (which had the project's) and the splicing page follow */
    await rename(page, 'site1', 'DEMO EAST / DMO-E1');
    assert.deepEqual(await siteOf(page, 'site1'), { name: 'DEMO EAST', id: 'DMO-E1', link: PROJ, serial: '', own: [] }, 'its CEF plan: the record\'s, no longer the project\'s');
    assert.equal((await spliceNames(page)).site1, 'DEMO EAST / DMO-E1', 'the splicing page: the record\'s');
    fr = await cef(page, 'site1'); let V = await shown(fr);
    assert.deepEqual([V.name, V.id, V.lines, V.proj], ['DEMO EAST', 'DMO-E1', ['DEMO EAST', 'DMO-E1'], {}], 'the CEF opened again: its Site details and label');
    await close(page);
    /* site2's record renamed: the name typed in its CEF stays (the plan's own); the ID, not typed there, follows the record */
    await rename(page, 'site2', 'DEMO NORTH C / DMO-N2');
    assert.deepEqual(await siteOf(page, 'site2'), { name: 'DEMO NORTH B', id: 'DMO-N2', link: PROJ, serial: '', own: ['name'] }, 'the typed name kept, the ID the record\'s');
    assert.equal((await spliceNames(page)).site2, 'DEMO NORTH B / DMO-N2');
    /* a name alone (no ID after a slash): the name only, no project's PLA ID */
    await rename(page, 'site1', 'DEMO EAST');
    assert.equal((await spliceNames(page)).site1, 'DEMO EAST', 'the splicing page: the name alone');
    fr = await cef(page, 'site1'); V = await shown(fr);
    assert.deepEqual([V.name, V.id, V.lines], ['DEMO EAST', '', ['DEMO EAST']], 'the CEF: the name alone, no ID of the project\'s');
    await close(page);
    /* back to SITE-0001 (cleared: the generic ID): the project's details again */
    await rename(page, 'site1', 'SITE-0001');
    assert.equal((await spliceNames(page)).site1, 'DEMO_SITE / DEMO-0002', 'the project\'s again');
    assert.deepEqual(await siteOf(page, 'site1'), { name: 'DEMO_SITE', id: 'DEMO-0002', link: PROJ, serial: '', own: [] });
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
