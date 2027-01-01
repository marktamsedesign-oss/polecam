/* (B2, interface fixes) The defect form: the photo first, and "How serious is it?" chosen, never assumed.
   Run: node --test tests/ui-defect-severity.spec.cjs (or python3 tests/run_all.py --only ui-defect-severity).
   A phone with a PAT project (made up), a record taken with the camera opens the defect form:
   - the photo tile "Take the defect photo" ("A photo of the defect itself, not the whole pole.") is the first thing in the form; under
     "How serious is it?" three buttons Note, Minor, Major; nothing chosen at the start (the hidden #defSevSel is empty too);
     the notes are "Notes (optional)".
   - Add to punchlist with a defect ticked and no severity: "Choose how serious it is: Note, Minor or Major." under the buttons, nothing added,
     the form stays open.
   - Save with the form open and no severity: nothing saved, the editor stays open, the same error shows.
   - #defSevSel set by code (as tour.py, t2425a.py, t2427c.py do) moves the buttons; Major tapped sets #defSevSel to Major; Add then Save:
     the saved defect has sev Major; the list shows "Major defect" with MD small beside it (the code kept: SEV_CODE).
   - A record saved before (Minor, and one of an old version with no sev) reads back as "Minor defect" · D.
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
const USER = { name: 'Ana Reyes', mobile: '09170000002', email: 'ana@demo-telco.example', company: 'DEMO TELCO' };
const P = 'DEMO PAT B2', T0 = '2026-11-01T08:00:00.000Z';
const rec = (id, poleId, lat, lon, defs) => ({ id, project: P, kind: 'acceptance', element: 'Pole', poleId, poleType: 'Concrete', lat, lon, created: T0, updated: T0, takenAt: T0, by: USER.name,
  photos: [], details: [], defs });
const RECS = [
  rec('pm1', 'CC-7101', 7.10465, 125.6010, [{ id: 'dm1', cat: 'Pole', item: 'Leaning pole', sev: 'Minor', notes: '', pid: null, status: 'Open', stage: 'PAT', foundAt: T0, foundBy: USER.name, remarks: '' }]),
  rec('po1', 'CC-7102', 7.10470, 125.6050, [{ id: 'do1', cat: 'Pole', item: 'Leaning pole', notes: '', pid: null, status: 'Open', stage: 'PAT', foundAt: T0, foundBy: USER.name, remarks: '' }]) // (an old version's: no sev)
];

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
  await page.evaluate(async ({ RECS, USER, P }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [P], project: P, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      meta: { [P]: { mode: 'acceptance', stage: 'PAT', contractor: 'DEMO CONTRACTOR', site: 'DEMO SITE' } } }));
  }, { RECS, USER, P });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(async () => {
    const d = document.querySelector('dialog[open]'); if (d) d.close();
    window.__toasts = []; const t = document.getElementById('toast'); new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true });
    const c = document.createElement('canvas'); c.width = 800; c.height = 600; const g = c.getContext('2d'); g.fillStyle = '#5c7cfa'; g.fillRect(0, 0, 800, 600); g.fillStyle = '#fff'; g.font = 'bold 60px sans-serif'; g.fillText('DEMO DEFECT', 60, 300);
    window.__blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
  });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

const shown = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length > 0; }, sel);
const sevState = () => page.evaluate(() => ({ sel: document.getElementById('defSevSel').value, pressed: [...document.querySelectorAll('#defSevBox .sevbtn')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.sev) }));
const saved = (poleId) => page.evaluate((id) => window.__polecam.points.find((p) => p.poleId === id) || null, poleId);
async function closePhoto() { // (one photo a pin: the photo just taken opens full size first)
  await page.waitForFunction(() => !document.getElementById('photoView').hidden, null, { timeout: 2000 }).catch(() => {});
  await page.evaluate(() => { if (!document.getElementById('photoView').hidden) document.getElementById('pvClose').click(); });
}
async function newRecord(poleId) {
  await page.evaluate(async (poleId) => {
    await window.__polecam.openEditor({ mode: 'new', poleId, type: 'Concrete', gps: { lat: 7.1051, lon: 125.6031, acc: 3 }, takenAt: new Date().toISOString(), source: 'camera', blob: window.__blob });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, poleId);
  await page.waitForSelector('#editor:not([hidden])'); await closePhoto(); await page.waitForTimeout(400);
}

test('a new defect: the photo first, "How serious is it?" with nothing chosen, Notes (optional)', async () => {
  await newRecord('CC-7201');
  assert.ok(await shown('#defPanel'), 'the defect form is open for the photo just taken');
  const f = await page.evaluate(() => {
    const P = document.getElementById('defPanel'), tile = document.getElementById('defPhotoBtn');
    const before = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    return { tile: document.getElementById('defPhotoT').textContent, line: tile.querySelector('small').textContent, first: before(tile, document.getElementById('defCatSel')) && before(tile, document.getElementById('defSevBox')) && before(tile, document.getElementById('defNotes')) && P.firstElementChild.contains(tile),
      photos: !document.getElementById('defPhotos').hidden && before(document.getElementById('defPhotos'), document.getElementById('defCatSel')),
      head: document.getElementById('defSevT').textContent, btns: [...document.querySelectorAll('#defSevBox .sevbtn')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()),
      selHidden: document.getElementById('defSevSel').hidden, notes: document.getElementById('defNotes').closest('label').firstChild.textContent.trim(), ph: document.getElementById('defNotes').placeholder,
      noCategory: !/CATEGORY/.test(P.textContent) };
  });
  assert.equal(f.tile, '📷 Retake the defect photo', 'the photo just taken is the defect photo'); // (the tile reads "Take the defect photo" with none: the last test)
  assert.equal(f.line, 'A photo of the defect itself, not the whole pole.');
  assert.ok(f.first, 'the photo tile comes first in the form');
  assert.ok(f.photos, 'the photo just taken shows at the top (As found photos)');
  assert.equal(f.head, 'How serious is it?');
  assert.deepEqual(f.btns, ['Note For the record. Nothing to fix.', 'Minor Needs fixing (D)', 'Major Serious. Needs fixing (MD)']);
  assert.ok(f.selHidden, '#defSevSel stays in the page, hidden');
  assert.equal(f.notes, 'Notes (optional)'); assert.equal(f.ph, 'Exact spot, what the contractor must do');
  assert.ok(f.noCategory, 'no CATEGORY label');
  assert.deepEqual(await sevState(), { sel: '', pressed: [] }, 'nothing chosen at the start');
  assert.equal(await shown('#defSevErr'), false);
});

test('Add to punchlist with a defect ticked and no severity: the error under the buttons, nothing added, the form stays open', async () => {
  await page.selectOption('#defCatSel', 'Pole');
  if (!(await shown('#defItems'))) await page.click('#defItemsBtn');
  await page.locator('#defItems .chip').first().click();
  await page.click('#defAdd'); await page.waitForTimeout(400);
  assert.ok(await shown('#defSevErr'), 'the error shows');
  assert.equal(await page.textContent('#defSevErr'), 'Choose how serious it is: Note, Minor or Major.');
  assert.ok(await page.evaluate(() => { const e = document.getElementById('defSevErr'), b = document.getElementById('defSevBox'); return !!(b.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING); }), 'under the buttons');
  assert.ok(await shown('#defPanel'), 'the form stays open');
  assert.equal(await page.locator('#defList .defcard').count(), 0, 'nothing added');
});

test('Save with the form open and no severity: nothing saved, the editor stays open, the error shows', async () => {
  const n0 = await page.evaluate(() => window.__polecam.points.length);
  await page.evaluate(() => { document.getElementById('defSevErr').hidden = true; });
  await page.evaluate(() => { const b = [...document.querySelectorAll('#edSave, #edSaveTop')].find((e) => e.getClientRects().length); b.click(); });
  await page.waitForTimeout(1500);
  assert.ok(await shown('#editor'), 'the editor stays open');
  assert.ok(await shown('#defSevErr'), 'the error shows again');
  assert.ok(await shown('#defPanel'), 'the defect form stays open');
  assert.equal(await page.evaluate(() => window.__polecam.points.length), n0, 'no record saved');
  assert.equal(await saved('CC-7201'), null);
});

test('#defSevSel and the buttons in step both ways; Major: the saved defect is Major, shown "Major defect" MD', async () => {
  await page.evaluate(() => { const e = document.getElementById('defSevSel'); e.value = 'Note'; e.dispatchEvent(new Event('change', { bubbles: true })); }); // (as common.pick does)
  assert.deepEqual(await sevState(), { sel: 'Note', pressed: ['Note'] }, 'the select set by code moves the buttons');
  await page.click('#defSevBox .sevbtn[data-sev="Major"]');
  assert.deepEqual(await sevState(), { sel: 'Major', pressed: ['Major'] }, 'Major tapped sets #defSevSel');
  assert.equal(await shown('#defSevErr'), false, 'the error goes once one is chosen');
  await page.click('#defAdd'); await page.waitForTimeout(400);
  assert.equal(await shown('#defPanel'), false, 'added: the form closes');
  const card = await page.evaluate(() => { const t = document.querySelector('#defList .defcard .t'); return { text: t.textContent, b: t.querySelector('b').textContent, code: t.querySelector('small.sevc').textContent }; });
  assert.equal(card.b, 'Major defect'); assert.equal(card.code, 'MD'); assert.match(card.text, /^Major defect MD · Pole: /);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#edSave, #edSaveTop')].find((e) => e.getClientRects().length); b.click(); });
  await page.waitForFunction(() => document.getElementById('editor').hidden, null, { timeout: 20000 });
  const r = await saved('CC-7201');
  assert.ok(r, 'saved'); assert.equal(r.defs.length, 1); assert.equal(r.defs[0].sev, 'Major', 'the saved defect has sev Major');
});

test('records saved before read back: Minor, and an old one with no severity, as "Minor defect" D', async () => {
  for (const [id, pole] of [['pm1', 'CC-7101'], ['po1', 'CC-7102']]) {
    await page.evaluate((x) => window.__polecam.openEditorFor(x), id); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(700);
    const t = await page.evaluate(() => { const t = document.querySelector('#defList .defcard .t'); return t && { b: t.querySelector('b').textContent, code: t.querySelector('small.sevc').textContent, text: t.textContent }; });
    assert.ok(t, `${pole}: its defect is listed`);
    assert.equal(t.b, 'Minor defect', pole); assert.equal(t.code, 'D', pole); assert.equal(t.text, 'Minor defect D · Pole: Leaning pole', pole);
    assert.equal(await shown('#defPanel'), false, 'no defect form opened for a record saved before');
    if (id === 'pm1') { // + Add a defect: no photo yet, the tile first, nothing chosen
      await page.evaluate(() => document.getElementById('addDefBtn').click()); await page.waitForTimeout(400);
      assert.ok(await shown('#defPhotoBtn'), 'the photo tile shows');
      assert.equal(await page.textContent('#defPhotoT'), '📷 Take the defect photo');
      assert.deepEqual(await sevState(), { sel: '', pressed: [] }, 'nothing chosen');
      await page.click('#defCancel');
    }
    await page.evaluate(() => document.getElementById('edClose').click()); await page.waitForTimeout(500);
    await page.evaluate(() => { const b = document.querySelector('#askBox button.primary, #askBox button'); if (b && !document.getElementById('askBox').hidden) b.click(); });
  }
  assert.deepEqual(errors, [], 'no page errors');
});
