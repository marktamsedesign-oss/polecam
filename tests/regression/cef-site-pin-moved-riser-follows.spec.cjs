/* Regression test. What the user saw: a site pin moved after its CEF plan was saved put the riser closure at the old spot, on an extra pole
   of its own, in the splicing details and the BOQ, until the CEF plan was opened again; nothing said the plan was out of date. (The owner's
   fix list of 17 Dec 2026, group E, gap 7.)
   Found: 2026-12-17 (the owner's fix list). Fixed in: Beta 7.61 / 2.45.62.
   The rule: the riser is placed from the site pin as it is now (the CEF's sketch is anchored at the pin, and the splicing's cached CEF
   summary is keyed by the pin's position too); while a pin is more than 5 m from where its CEF plan has it, the Drawing says "Site moved:
   open the CEF plan to update." with a button that opens that plan; opening it puts the sketch at the pin and the line goes away. A pin that
   did not move: no line, and the splicing details as before.
   Made-up project: tests/splice-cef-fixture.cjs (MAPLE HILL and CEDAR POINT, each with a CEF plan; CEDAR POINT's riser pole on TP-1005).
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
const USER = { name: 'DEMO SURVEYOR', mobile: '09170000000', email: 'tester@example.invalid', company: 'DEMO CONTRACTOR' };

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

const wait = (page, ms) => page.waitForTimeout(ms);
const M_LON = 1 / 108600; // (a metre east, in the fixture's degrees of longitude)
/** CEDAR POINT's pin as its CEF plan last took it: 30 m east of where the site record is now (the pin moved 30 m west since). */
const moved30 = (b) => { const p = b.meta.cef.plans.find((x) => x.id === 'cefcdr02'); p.sk.site.lon = String(+(+p.sk.site.lon + 30 * M_LON).toFixed(7)); };
async function load(edit) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = CF.build(); if (edit) edit(b);
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta } }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  return { ctx, page, errors, b };
}
/** The splicing details' CEF part: [{ plan, site, clos }] and the ids of the CEF's own points. */
const cefOf = (page) => page.evaluate(async () => { await window.__polecam.cefRiser.engine(); const d = window.__polecam.splice.data();
  return { cef: d.cef.map((o) => ({ plan: o.plan, site: o.site, clos: o.clos })), own: d.records.filter((r) => /^cefclo-/.test(r.id)).map((r) => r.id) }; });
/** The Drawing opened; its "Site moved" line: { shown, text, pin }. */
async function drawingNote(page) {
  await page.evaluate(() => document.getElementById('drawBtn').click()); await wait(page, 2500);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  return page.evaluate(() => { const e = document.getElementById('drawCefNote'); return { shown: !e.hidden && e.getBoundingClientRect().height > 0, text: document.getElementById('drawCefNoteT').textContent, pin: document.getElementById('drawCefNoteGo').dataset.pin }; });
}
const AS_BEFORE = [{ plan: 'cefmpl01', site: 'cfsite01', clos: ['cefclo-cefmpl01'] }, { plan: 'cefcdr02', site: 'cfsite02', clos: ['cftp05'] }];

test('1. the pin moved 30 m after the CEF plan was saved, the plan not opened again: the riser on the right pole (TP-1005), no extra pole; the Drawing says "Site moved"', async () => {
  const { ctx, page, errors } = await load(moved30);
  assert.deepEqual(await page.evaluate(() => window.__polecam.cefRiser.moved()), [{ plan: 'cefcdr02', pin: 'cfsite02', m: 30 }], 'CEDAR POINT\'s pin: 30 m from where its plan has it');
  const C = await cefOf(page);
  assert.deepEqual(C.cef, AS_BEFORE, 'CEDAR POINT\'s riser closure on TP-1005, placed from the pin as it is now');
  assert.deepEqual(C.own, ['cefclo-cefmpl01'], 'no pole of its own for CEDAR POINT\'s riser (only MAPLE HILL\'s, 14 m off the survey)');
  const n = await drawingNote(page);
  assert.equal(n.shown, true, 'the Drawing\'s line is shown');
  assert.match(n.text, /^Site moved: open the CEF plan to update\. \(CEDAR POINT( \/ CDR02)?, 30 m\)$/);
  assert.equal(n.pin, 'cfsite02', 'its button opens CEDAR POINT\'s plan');
  await page.evaluate(() => document.getElementById('drawCefNoteGo').click()); await wait(page, 2500);
  assert.equal(await page.evaluate(() => { const c = window.__polecam.cef.now(); return c && c.pin; }), 'cfsite02', 'CEDAR POINT\'s CEF plan opened');
  await page.evaluate(() => { try { window.__cefHost.close(); } catch (e) { /* none */ } }); await wait(page, 1000);
  assert.deepEqual(await page.evaluate(() => window.__polecam.cefRiser.moved()), [], 'opened: the sketch at the pin, nothing moved any more');
  assert.deepEqual(errors, []); await ctx.close();
});

test('2. the pin not moved: no line on the Drawing; the splicing details as before', async () => {
  const { ctx, page, errors } = await load();
  assert.deepEqual(await page.evaluate(() => window.__polecam.cefRiser.moved()), [], 'nothing moved');
  const C = await cefOf(page);
  assert.deepEqual(C.cef, AS_BEFORE, 'MAPLE HILL\'s riser on a pole of its own, CEDAR POINT\'s on TP-1005, as before');
  assert.deepEqual(C.own, ['cefclo-cefmpl01']);
  const n = await drawingNote(page);
  assert.equal(n.shown, false, 'no "Site moved" line');
  assert.deepEqual(errors, []); await ctx.close();
});

test('3. the pin moved while the app is open, after the splicing details were built: the riser follows the pin at once (not the summary kept from before)', async () => {
  const { ctx, page, errors } = await load();
  assert.deepEqual((await cefOf(page)).cef, AS_BEFORE, 'built once: on TP-1005');
  await page.evaluate((d) => { const s = window.__polecam.points.find((x) => x.id === 'cfsite02'); s.lon = +(s.lon + d).toFixed(7); }, 30 * M_LON); // (30 m east: the riser 30 m from TP-1005)
  const C = await cefOf(page);
  assert.deepEqual(C.cef.find((o) => o.plan === 'cefcdr02').clos, ['cefclo-cefcdr02'], 'now no survey pole within 10 m of the riser: a pole of its own');
  assert.deepEqual(await page.evaluate(() => window.__polecam.cefRiser.moved()), [{ plan: 'cefcdr02', pin: 'cfsite02', m: 30 }], 'and the move is said');
  assert.deepEqual(errors, []); await ctx.close();
});
