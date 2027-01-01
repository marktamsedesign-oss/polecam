/* Regression test. What the user saw: an As-Built with CEF plans (an As-Built started from its As-Plan copies them, beta 7.61 / 7.62) showed
   no CEF plan on the Projects screen, though the plans opened from the site's record and from the Drawing's CEF button: easy to think them
   missing. (The owner's gap list of 18 Dec 2026, G3-3; the owner: "Yes, include it".)
   Found: 2026-12-18 (Found 18 Dec 2026: the owner's gap list, G3-3). Fixed in: Beta 7.63 / 2.45.64.
   The rule: the Projects screen lists the site CEF plans of an As-Built that has them, as it does for an As-Plan (cefOnFor): a row for each
   site (Open, or Add where the site has none, as its record offers), and a plan whose site pin is not in the project. An As-Built with no CEF
   plan, and an acceptance project, show none; a CEF-Plan project shows its one row.
   Every name, number and place is made up (tests/splice-cef-fixture.cjs).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const CF = require('../splice-cef-fixture.cjs');

const root = path.resolve(__dirname, '..', '..', 'app');
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@example.invalid', company: 'DEMO CONTRACTOR' };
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

after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

const wait = (page, ms) => page.waitForTimeout(ms);
const clone = (x) => JSON.parse(JSON.stringify(x));
const BASE = CF.build();
const asBuilt = (b) => { b.meta.purpose = 'As-built'; };
const noPlan = (...ids) => (b) => { b.meta.cef.plans = b.meta.cef.plans.filter((p) => !ids.includes(p.id)); };
/** A phone with the made-up project (edit(b) first), its toasts kept in window.__toasts. */
async function phone(edit, user) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = clone(BASE); if (edit) edit(b);
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta } }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER: user || JUAN });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast');
    new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  return { ctx, page, errors, b };
}
/** ((beta 7.69, changed on purpose) the splicing details' row beside them left out: projects-splicing-row.spec.cjs has it)
    The Projects screen's CEF rows: [text (the time it was saved left out), its buttons]. */
async function rows(page) {
  await page.evaluate(() => { const s = document.querySelector('section.sheet:not([hidden])'); if (!s) document.getElementById('projectBtn').click(); }); await wait(page, 700);
  return page.evaluate(() => { const box = document.getElementById('curCef'); if (!box || box.hidden) return []; return [...box.querySelectorAll('.cefrow:not([data-spl])')].map((d) => [d.querySelector('span').textContent.replace(/ · saved .*$/, ' · saved'), ...[...d.querySelectorAll('button')].map((b) => b.textContent)]); });
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await wait(page, 500); } };
/** Row i's Open clicked: the CEF plan the editor opened (its id and site pin), then the editor closed. */
async function openRow(page, i) {
  await rows(page);
  await page.evaluate((k) => document.querySelectorAll('#curCef .cefrow')[k].querySelector('button[data-cef="open"]').click(), i);
  let now = null; for (let t = 0; t < 40 && !now; t++) { await wait(page, 250); now = await page.evaluate(() => window.__polecam.cef.now()); }
  await wait(page, 800); await page.evaluate(() => { try { window.__cefHost.close(); } catch (e) { /* none */ } }); await wait(page, 800); await closeAll(page);
  return now ? { id: now.id, pin: now.pin } : null;
}
const MPL = 'CEF plan of MAPLE HILL / MPL01 · saved', CDR = 'CEF plan of CEDAR POINT / CDR02 · saved';

test('1. An As-Built with two CEF plans: two rows, each opens its own plan; with one plan, the other site\'s row offers Add (as its record does)', async () => {
  { const { ctx, page, errors } = await phone(asBuilt);
    assert.deepEqual(await rows(page), [[MPL, 'Open', 'Delete'], [CDR, 'Open', 'Delete']], 'a row for each site\'s CEF plan');
    assert.deepEqual(await openRow(page, 0), { id: 'cefmpl01', pin: 'cfsite01' }, 'MAPLE HILL\'s row opens MAPLE HILL\'s plan');
    assert.deepEqual(await openRow(page, 1), { id: 'cefcdr02', pin: 'cfsite02' }, 'CEDAR POINT\'s row opens CEDAR POINT\'s plan');
    assert.deepEqual(errors, []); await ctx.close(); }
  { const { ctx, page, errors } = await phone((b) => { asBuilt(b); noPlan('cefcdr02')(b); });
    assert.deepEqual(await rows(page), [[MPL, 'Open', 'Delete'], ['CEF plan of CEDAR POINT / CDR02 · none yet', 'Add']], 'one plan; CEDAR POINT none yet');
    assert.deepEqual(errors, []); await ctx.close(); }
});

test('2. (As before) an As-Plan: its rows as before, "none yet" included', async () => {
  { const { ctx, page, errors } = await phone();
    assert.deepEqual(await rows(page), [[MPL, 'Open', 'Delete'], [CDR, 'Open', 'Delete']]);
    assert.deepEqual(await openRow(page, 1), { id: 'cefcdr02', pin: 'cfsite02' });
    assert.deepEqual(errors, []); await ctx.close(); }
  { const { ctx, page, errors } = await phone(noPlan('cefmpl01', 'cefcdr02'));
    assert.deepEqual(await rows(page), [['CEF plan of MAPLE HILL / MPL01 · none yet', 'Add'], ['CEF plan of CEDAR POINT / CDR02 · none yet', 'Add']]);
    assert.deepEqual(errors, []); await ctx.close(); }
});

test('3. (As before) a CEF-Plan project: its one row; an acceptance project and an As-Built with no CEF plan: none', async () => {
  { const { ctx, page, errors } = await phone((b) => { b.meta.purpose = 'CEF-plan'; b.meta.cef.plans = b.meta.cef.plans.filter((p) => p.id === 'cefmpl01').map((p) => ({ ...p, pin: '' })); b.recs = b.recs.filter((r) => r.element !== 'Site'); });
    const R = await rows(page);
    assert.equal(R.length, 1, 'one row: ' + JSON.stringify(R));
    assert.equal(R[0][0], 'CEF plan of MPL01 · saved', 'named by its site ID, as before'); assert.deepEqual(R[0].slice(1), ['Open the CEF plan']);
    assert.deepEqual(errors, []); await ctx.close(); }
  { const { ctx, page, errors } = await phone((b) => { b.meta.mode = 'acceptance'; });
    assert.deepEqual(await rows(page), [], 'acceptance: none');
    assert.deepEqual(errors, []); await ctx.close(); }
  { const { ctx, page, errors } = await phone((b) => { asBuilt(b); noPlan('cefmpl01', 'cefcdr02')(b); });
    assert.deepEqual(await rows(page), [], 'an As-Built with no CEF plan: none');
    assert.deepEqual(errors, []); await ctx.close(); }
});
