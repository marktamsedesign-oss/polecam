/* (B3, interface fixes) The defect cleanup's pin card: one photo button; fixed without a photo needs a reason, and the FAT inspector reads it.
   Run: node --test tests/ui-cleanup-nophoto.spec.cjs (or python3 tests/run_all.py --only ui-cleanup-nophoto).
   The contractor's phone with a defect cleanup (made up), a pin with one open Minor defect:
   - the card: "Minor defect · D", then "Pole: Leaning pole"; one main button "📷 Take the photo of the fix", under it "More ▾" and "💬 Comment";
     no "Fixed, no photo" button.
   - More ▾ → "Fixed, but no photo…": "Fixed without a photo?", its line, the box (300 characters at most), Cancel and Mark fixed. Mark fixed with
     the box empty: "Say why there is no photo.", nothing changed; Cancel: nothing changed.
   - With a reason: the item is Rectified, fixedBy and noPhotoReason saved; "Marked fixed, reason on the record"; the card says
     "Fixed <time> by <name> · no photo: <reason>" and offers the photo of the fix and Undo fixed. Undo fixed clears both.
   - The cleanup's step still counts the item as without photo.
   - Marked fixed again, the cleanup completed and handed on (the cleanup KMZ): the inspector's phone opens it, starts the FAT, and the FAT card
     shows the reason beside the item; the FAT buttons are as before (✓ Accept, 📷 Accept with photo, ✗ Reject).
   No page errors. Uses isolated browser profiles and a local HTTP server on a free port; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', 'app');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-cleanup-nophoto-'));
let server, browser, base;
const errors = [];
const CONTRACTOR = { name: 'Paolo Santos', mobile: '09170000003', email: 'paolo@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const INSPECTOR = { name: 'Liza Ramos', mobile: '09170000004', email: 'liza@demo-telco.example', company: 'DEMO TELCO' };
const CL = 'DEMO CLEANUP B3', T0 = '2026-11-01T08:00:00.000Z';
const REASON = 'Phone camera failed, fixed by the night crew';
const RECS = [{ id: 'c1', project: CL, kind: 'acceptance', element: 'Pole', poleId: 'CC-7301', poleType: 'Concrete', lat: 7.10465, lon: 125.6010, created: T0, updated: T0, takenAt: T0, by: 'Ana Reyes', patId: 'p1',
  photos: [], details: [], defs: [{ id: 'd1', cat: 'Pole', item: 'Leaning pole', sev: 'Minor', notes: '', pid: null, status: 'Open', stage: 'PAT', foundAt: T0, foundBy: 'Ana Reyes', remarks: '' }] }];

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
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); fs.rmSync(TMP, { recursive: true, force: true }); });

async function phone(user, recs, settings) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, user, settings }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ sampleDone: true, saveCheck: false, zone: 51, user, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, ...settings }));
  }, { recs, user, settings });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn'), null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const d = document.querySelector('dialog[open]'); if (d) d.close();
    window.__toasts = []; const t = document.getElementById('toast'); new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true });
  });
  return { ctx, page };
}
const shown = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length > 0; }, sel);
const item = (page) => page.evaluate(() => { const r = window.__polecam.points.find((x) => x.project === window.__polecam.S.project && (x.defs || []).length); return r ? JSON.parse(JSON.stringify(r.defs[0])) : null; });
const card = (page) => page.evaluate(() => {
  const c = document.querySelector('#vcItems .vci'); if (!c) return null;
  const vis = (e) => !!e && !e.hidden && e.getClientRects().length > 0;
  return { t: c.querySelector('.t').textContent, code: (c.querySelector('.t small.sevc') || {}).textContent, ti: (c.querySelector('.ti') || {}).textContent, s: (c.querySelector('.s') || {}).textContent || '',
    primary: [...c.querySelectorAll('.acts .btn.primary')].filter(vis).map((b) => b.textContent), btns: [...c.querySelectorAll('.acts .btn')].filter(vis).map((b) => b.textContent) };
});
async function openCard(page, id) { // (a pin tapped on the map)
  await page.evaluate((id) => { window.__polecam.map.eachLayer((l) => { if (l._tipP && l._tipP.id === id) l.fire('click'); }); }, id);
  await page.waitForSelector('#visitCard:not([hidden])', { timeout: 10000 }); await page.waitForTimeout(400);
}
const clickText = (page, text) => page.evaluate((t) => { const b = [...document.querySelectorAll('#vcItems .acts .btn')].find((x) => x.textContent.trim() === t && x.getClientRects().length); if (!b) throw new Error(`no ${t}`); b.click(); }, text);
async function noPhoto(page) { // More ▾ (unless open) → Fixed, but no photo…
  if (!(await card(page)).btns.includes('Fixed, but no photo…')) await clickText(page, 'More ▾');
  await clickText(page, 'Fixed, but no photo…'); await askOpen(page);
}
async function askOpen(page) { await page.waitForSelector('#promptBox:not([hidden])', { timeout: 5000 }); }

let A, B, kmz;
test('the cleanup card: "Minor defect · D", the item, one main photo button, More ▾ and 💬 Comment under it', async () => {
  A = await phone(CONTRACTOR, RECS, { projects: [CL], project: CL, meta: { [CL]: { mode: 'acceptance', stage: 'Cleanup', fromPat: 'DEMO PAT B3', contractor: 'DEMO CONTRACTOR', site: 'DEMO SITE' } } });
  const page = A.page;
  if (!(await shown(page, '#visitCard'))) await openCard(page, 'c1');
  const c = await card(page);
  assert.equal(c.t, 'Minor defect · D'); assert.equal(c.code, 'D'); assert.equal(c.ti, 'Pole: Leaning pole');
  assert.deepEqual(c.primary, ['📷 Take the photo of the fix'], 'one main button');
  assert.deepEqual(c.btns, ['📷 Take the photo of the fix', 'More ▾', '💬 Comment'], 'More ▾ and 💬 Comment under it; no "Fixed, no photo"');
  assert.ok(await page.evaluate(() => { const m = document.querySelector('#vcItems .btn.primary'), w = document.querySelector('#vcItems .vci .acts').getBoundingClientRect(); return m.getBoundingClientRect().width > w.width * 0.9; }), 'the main button is full width');
});

test('More ▾ → Fixed, but no photo…: the dialog; Mark fixed with no reason: "Say why there is no photo.", nothing changed; Cancel: nothing changed', async () => {
  const page = A.page;
  await clickText(page, 'More ▾');
  assert.ok((await card(page)).btns.includes('Fixed, but no photo…'), 'More shows Fixed, but no photo…');
  await clickText(page, 'Fixed, but no photo…'); await askOpen(page);
  const d = await page.evaluate(() => ({ title: document.getElementById('promptTitle').textContent, text: document.getElementById('promptText').textContent, ph: document.getElementById('promptInput').placeholder,
    max: document.getElementById('promptInput').maxLength, yes: document.getElementById('promptYes').textContent, no: document.getElementById('promptNo').textContent }));
  assert.deepEqual(d, { title: 'Fixed without a photo?', text: 'The inspector checks the photo of the fix at FAT. Say why there is none; it goes on the record.',
    ph: 'e.g. phone camera failed, fixed by the night crew', max: 300, yes: 'Mark fixed', no: 'Cancel' });
  await page.click('#promptYes'); await page.waitForTimeout(300);
  assert.ok(await shown(page, '#promptBox'), 'the dialog stays');
  assert.ok(await shown(page, '#promptErr')); assert.equal(await page.textContent('#promptErr'), 'Say why there is no photo.');
  assert.equal((await item(page)).status, 'Open', 'nothing changed');
  await page.click('#promptNo'); await page.waitForTimeout(300);
  assert.equal(await shown(page, '#promptBox'), false);
  const it = await item(page); assert.equal(it.status, 'Open'); assert.ok(!it.fixedBy && !it.noPhotoReason, 'Cancel: nothing changed');
});

test('with a reason: Rectified, fixedBy and noPhotoReason saved, the card says why; Undo fixed clears both', async () => {
  const page = A.page;
  await noPhoto(page);
  await page.fill('#promptInput', REASON); await page.click('#promptYes');
  await page.waitForFunction(() => { const r = window.__polecam.points.find((x) => x.id && (x.defs || []).length && x.project === window.__polecam.S.project); return r && r.defs[0].status === 'Rectified'; }, null, { timeout: 10000 });
  let it = await item(page);
  assert.equal(it.status, 'Rectified'); assert.match(it.fixedBy, /Paolo Santos/); assert.equal(it.noPhotoReason, REASON); assert.ok(it.fixedAt);
  assert.ok((await page.evaluate(() => window.__toasts)).some((t) => /Marked fixed, reason on the record/.test(t)), 'the toast');
  await page.waitForTimeout(400);
  let c = await card(page);
  assert.match(c.s, new RegExp(`^Fixed .+ by Paolo Santos.* · no photo: ${REASON}$`), c.s);
  assert.deepEqual(c.btns, ['📷 Take the photo of the fix', 'Undo fixed', '💬 Comment'], 'the photo can still be taken; Undo fixed');
  // the cleanup's step still counts it among those without a photo
  const wf = await page.evaluate(() => window.__polecam.S && document.getElementById('wfSteps') ? (document.getElementById('projectBtn').click(), new Promise((r) => setTimeout(() => r(document.getElementById('wfSteps').textContent), 900))) : '');
  assert.match(wf, /1 without photo/, 'the step counts it without photo');
  await page.evaluate(() => { const b = document.querySelector('#projects [data-close], #projects .iconbtn'); if (b) b.click(); }); await page.waitForTimeout(500);
  if (!(await shown(page, '#visitCard'))) await openCard(page, 'c1');
  await clickText(page, 'Undo fixed');
  await page.waitForFunction(() => { const r = window.__polecam.points.find((x) => (x.defs || []).length && x.project === window.__polecam.S.project); return r && r.defs[0].status === 'Open'; }, null, { timeout: 10000 });
  it = await item(page);
  assert.equal(it.status, 'Open'); assert.ok(!it.fixedBy, 'fixedBy cleared'); assert.equal(it.noPhotoReason, undefined, 'noPhotoReason cleared');
});

test('the reason travels in the cleanup KMZ and shows on the FAT card; the FAT buttons are as before', async () => {
  const page = A.page;
  await page.waitForTimeout(300);
  await noPhoto(page);
  await page.fill('#promptInput', REASON); await page.click('#promptYes');
  await page.waitForFunction(() => { const r = window.__polecam.points.find((x) => (x.defs || []).length && x.project === window.__polecam.S.project); return r && r.defs[0].status === 'Rectified'; }, null, { timeout: 10000 });
  // complete the cleanup and hand it on (Save to phone: the website downloads the KMZ)
  await page.evaluate(() => { const v = document.getElementById('vcClose'); if (v && v.getClientRects().length) v.click(); }); await page.waitForTimeout(400);
  await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => document.getElementById('doneBtn').click());
  await page.waitForSelector('#askBox:not([hidden])'); await page.evaluate(() => document.querySelector('#askBox button.primary').click()); await page.waitForTimeout(900);
  assert.ok(await page.evaluate((n) => !!window.__polecam.S.meta[n].completedAt, CL), 'the cleanup is complete');
  await page.evaluate(() => document.getElementById('sendPat').click()); await page.waitForTimeout(700);
  for (let i = 0; i < 3; i++) if (await shown(page, '#askBox')) { await page.evaluate(() => document.querySelector('#askBox button.primary').click()); await page.waitForTimeout(600); }
  await page.waitForSelector('#sendBox:not([hidden])', { timeout: 60000 });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => (document.getElementById('sendSave').getClientRects().length ? document.getElementById('sendSave') : document.getElementById('sendSave2')).click())]);
  kmz = path.join(TMP, 'cleanup.kmz'); await dl.saveAs(kmz);
  assert.ok(fs.statSync(kmz).size > 500, 'the cleanup KMZ');
  // the inspector's phone
  B = await phone(INSPECTOR, [], { projects: ['DEMO OTHER'], project: 'DEMO OTHER', meta: { 'DEMO OTHER': { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [] } } });
  const pb = B.page;
  await pb.setInputFiles('#sharedInput', kmz);
  await pb.waitForSelector('#askBox:not([hidden])', { timeout: 30000 });
  const btns = await pb.evaluate(() => [...document.querySelectorAll('#askBox button')].map((b) => b.textContent));
  assert.ok(btns.some((b) => /Start the FAT/.test(b)), `offers the FAT: ${btns}`);
  await pb.evaluate(() => [...document.querySelectorAll('#askBox button')].find((b) => /Start the FAT/.test(b.textContent)).click());
  await pb.waitForFunction(() => (window.__polecam.S.meta[window.__polecam.S.project] || {}).stage === 'FAT', null, { timeout: 30000 });
  await pb.waitForTimeout(1500);
  const it = await item(pb);
  assert.equal(it.status, 'Rectified'); assert.equal(it.noPhotoReason, REASON, 'the reason came in the KMZ');
  if (!(await shown(pb, '#visitCard'))) await openCard(pb, await pb.evaluate(() => window.__polecam.points.find((x) => x.project === window.__polecam.S.project).id));
  const c = await card(pb);
  assert.match(c.s, new RegExp(`no photo: ${REASON}`), `the FAT card shows the reason: ${c.s}`);
  assert.deepEqual(c.btns.filter((b) => !/Comment/.test(b)), ['✓ Accept', '📷 Accept with photo', '✗ Reject'], 'the FAT buttons as before');
  assert.deepEqual(errors, [], 'no page errors');
});
