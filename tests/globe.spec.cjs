/* (beta 7.51, Globe) The owner (7 Dec): "a new button on the app with a icon image of globe/earth (themed blue), this will only be shown by default to
   replace camera capture at the center tab of the app for desktop or non mobile devices ... to create a table top high level plan in kmz format"; a
   Layers pane above the Projects, a search above it; a path along the roads of the road packs; Ctrl+F for a site or a lat/long. His comments on the
   demo (11 Dec): "allow export on each element when right clicked", "allow to adjust the layer+project pane size by the user", "deselecting a folder
   should deselect all under it", "make the text on the interface a little bit smaller to pack more layers rows", "allow folder selection to be edited
   (right clicked) and share the same style+icon", "ensure ASDW or arrow keys is usable".
   Run: node --test tests/globe.spec.cjs (or python3 tests/run_all.py --only globe.spec). SHOTS_DIR=folder keeps screenshots.
   The app on a computer (1280 x 900, a mouse) and on a small phone (360 x 740), a made-up road pack (tests/fixtures/mkosm.py,
   tools/osm-pack/make_road_packs.py) imported as a user imports one; nothing reaches the internet.
   - A computer, two views ((beta 7.52) the owner, 11 Dec, on 7.51: "Clicking Capture icon goes back to previous View and the Globe icon will go
     here.. meaning the user can swap view same as this was before … in Globe, the record on the left lower tab should be hidden and if it is in
     capture then go to photo2 view"). The Globe view: Globe in the middle of the bottom bar, the small camera under the location button, the Find
     box, the Layers and the Projects one under the other; no Records button, no capture list. The small camera brings the Capture view (it does not
     open the camera): the screen as before 7.51, Capture in the middle (it opens the camera), the capture list above the bottom bar (it opens the
     records), the small Globe under the location button, the Layers and what the Globe drew put away, Find still there. The view used last comes
     back after a reload. A phone: no Globe, the camera in the bottom bar, as before.
   - Layers: a folder, pins by the folder's right-click menu, the folder's tick goes to all in it (half-ticked when one is off), a right-click on an
     element exports it alone, a folder's Edit gives its pins one icon and one colour, the rows are small, the line between Layers and Projects and
     the pane's edge are dragged; all of it kept after a reload.
   - A path: its legs follow the roads of the road pack (clicks on the map, a record's pin under a click does not open); Shift+click a straight leg;
     a right-click undoes; Enter finishes; Continue from its end; where no road pack covers: said, drawn straight; Esc cancels; a polygon.
     W A S D and the arrow keys move the map with the Globe on and while drawing; the arrows of an open menu move in the menu.
   - Find: Ctrl+F and back; not while a list is open or while typing elsewhere; exact matches first, then whole words, partial only when nothing
     better; a site pin of another project asks before switching; a record's form opens only when asked; a lat/long: the map goes there, a temporary
     pin (not a record), the card (6 decimals), Copy, Street View, Add to Globe, Add Pin here; nothing typed and no place in the app's log.
   - Import (CSV, KML, KMZ) and Export KMZ (the whole plan, read back).
   - (beta 7.53) the owner (11 Dec): "import error limit to 30mb. can you remove this limit? i am dealing with a large number of data", "do not
     show all of the labels. if the user zoom then show other labels as necessary", "make necessary adjustment that a large amount of kmz be able
     to load/handled by the app without an error". A large plan: a made-up KMZ of 37 MB with 24,400 items (over the old 30 MB and 5,000 items) is
     read with its count (Cancel stops it) and imported; all of it in view: a part of the pins and a few names, more names zoomed in, every pin
     and its name close up; the pointer, a click (its balloon) and a right-click (its menu) on a pin of the canvas; a long list has only the rows
     in view on the page; a row dragged in it and a folder unticked are kept after a reload; Export KMZ is packed and reads back whole.
   - (beta 7.53) "add a drag and drop on layers to re arrange … i want do draw folder to another folder … a multiple folder or pins or elements
     will be allow to be drag and drop to arrange": a folder into a folder, a row between two rows (a line shows where), several rows picked with
     Ctrl + click and Shift + click moved together, a folder never into itself (said), Esc; the order kept after a reload.
   - (beta 7.53) "if globe button is used, the projects can also be deselect (add a deselect or select button on projects": in the Globe view the
     project you work on has a tick too (its pins leave the map, nothing is deleted) and the tick on the Projects heading is for all; the Capture
     view shows it always; kept after a reload; it comes back when its name is clicked, one of its records is found or another project is opened.
   - (beta 7.55) the owner (13 Dec): "under Globe, Can you add Copy, Cut and paste function if a layer or a map element is right clicked?": Copy and
     Cut in the menu of a row, of a folder, of an element on the map and of several picked rows; Paste only once something was copied or cut: into a
     folder, after an item, at the end of the list (the empty Layers); a copy pasted again and again, a folder with all in it, each a new item of its
     own with the same name, place, description and data; cut rows faint, Esc lets them go, a cut folder never into itself, pasted where it was cut:
     nothing moves; a description of 9,000 characters kept whole (7.54 still cut it at 4,000 as it was put in the Layers); nothing of it in the app
     log but how many; kept after a reload, what was copied is not.
   - (beta 7.57) the owner (14 Dec): the photos of a KMZ's pins (in files/ of the KMZ) are kept and shown: a picture whose src is the Globe's own
     key shows the picture the Globe keeps; an http, a data: and a javascript: source still never load (the address stays a link, the others the
     word [picture]). The whole of it: tests/regression/globe-*.spec.cjs.
   No page errors. Uses an isolated browser profile and a local HTTP server on a free port; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { chromium } = require('playwright');
const GC = require(path.join(__dirname, '..', 'app', 'modules', 'globe', 'globecore.js'));

const root = path.resolve(__dirname, '..', 'app'), SHOTS = process.env.SHOTS_DIR || '';
/** (beta 7.53) What the Globe has on the map, drawn again now: its items are on one canvas (the pin being edited is a marker of its own). */
const onMap = (page) => page.evaluate(() => { const g = window.__polecam.globe; g.drawNow(); const d = g.G.drawn; return { pins: d.pins + document.querySelectorAll('#map .gg-pin').length, vecs: d.vecs, names: d.names, thin: d.thin, wait: d.wait }; });
const A = 'DEMO PLAN A', B = 'DEMO PLAN B', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const mk = (id, project, element, poleId, lat, lon) => ({ id, project, element, poleId, ...(element === 'Pole' ? { poleType: 'Concrete' } : {}), status: 'Existing', lat, lon, accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: USER.name });
// project A (open): six poles along the road pack's Made-up Street and a site pin; project B: a site pin, an ODC and a pole
const RECS = [0, 1, 2, 3, 4, 5].map((i) => mk(`a${i + 1}`, A, 'Pole', `CC-${9101 + i}`, 7.10004, 125.6006 + i * 0.0003))
  .concat([mk('s1', A, 'Site', 'MIN164', 7.1012, 125.6031), mk('s2', B, 'Site', 'TOWER MIN164', 7.1052, 125.6101), mk('s3', B, 'ODC', 'MIN1640', 7.1062, 125.6111), mk('b1', B, 'Pole', 'MIN164', 7.1063, 125.6112)]);

let server, browser, base, PACK;
before(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-spec-')), src = path.join(tmp, 'osm'), out = path.join(tmp, 'packs');
  for (const [cmd, args] of [['python3', ['-I', path.join(__dirname, 'fixtures', 'mkosm.py'), src]], ['python3', ['-I', path.join(root, '..', 'tools', 'osm-pack', 'make_road_packs.py'), src, '--out', out, '--date', '2026-11-30']]]) { const r = spawnSync(cmd, args, { encoding: 'utf8' }); assert.equal(r.status, 0, `${r.stdout}${r.stderr}`); }
  PACK = path.join(out, 'G-eSAA roads - Demo Region - 2026-11-30.roadpack');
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

/** ((beta 7.86) the owner: an import goes in the Temporary folder unless the user says so; these tests are of the Layers that are kept: the list itself is chosen in the Import box) */
const saved = (page) => page.selectOption('#ggImpInto', '');
const until = async (page, fn, arg, secs) => { try { await page.waitForFunction(fn, arg, { timeout: (secs || 15) * 1000, polling: 100 }); } catch (e) { throw new Error(`waited ${secs || 15} s for: ${String(fn).slice(0, 160)}`); } };
async function boot(page) {
  await page.goto(base + 'index.html');
  await until(page, () => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0 && !!window.GeGlobe && !!window.GeGlobe.loaded, null, 60);
  await page.evaluate(() => window.GeGlobe.loaded); await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast'); new MutationObserver(() => { const s = t.textContent; if (s && window.__toasts[window.__toasts.length - 1] !== s) window.__toasts.push(s); }).observe(t, { childList: true, characterData: true, subtree: true }); });
}
async function open(phone) {
  const ctx = await browser.newContext({ viewport: phone ? { width: 360, height: 740 } : { width: 1280, height: 900 }, ...(phone ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: 1, acceptDownloads: true, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, A, B, USER }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2);
      r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); };
      r.onerror = () => rej(r.error); });
    const meta = () => ({ mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR' });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [A, B], project: A, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, meta: { [A]: meta(), [B]: meta() } }));
  }, { RECS, A, B, USER });
  await boot(page);
  return { ctx, page, errors };
}
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `globe-${name}.png`) }); } };
const vis = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none'; }, sel);
const box = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; }, sel);
const view = (page, lat, lon, z) => page.evaluate(([la, lo, zz]) => { window.__polecam.map.setView([la, lo], zz, { animate: false }); }, [lat, lon, z]);
const xy = (page, lat, lon) => page.evaluate(([la, lo]) => { const m = window.__polecam.map, p = m.latLngToContainerPoint([la, lo]), r = m.getContainer().getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y }; }, [lat, lon]);
const tap = async (page, lat, lon, o) => { const p = await xy(page, lat, lon); if (o && o.shift) await page.keyboard.down('Shift'); await page.mouse.click(p.x, p.y, o && o.right ? { button: 'right' } : {}); if (o && o.shift) await page.keyboard.up('Shift'); await page.waitForTimeout(120); };
const G = (page) => page.evaluate(() => window.__polecam.globe.G.items.map((x) => ({ ...x })));
const toasts = (page) => page.evaluate(() => window.__toasts.splice(0));
const menu = (page) => page.evaluate(() => (document.getElementById('ggCtx').hidden ? null : [...document.querySelectorAll('#ggCtx button')].map((b) => b.textContent.trim())));
const rowMenu = async (page, name) => { await page.click(`#ggRows .gg-lrow:has(.nm:text-is("${name}")) .nm`, { button: 'right' }); await page.waitForTimeout(80); };
const pick = async (page, label) => { await page.click(`#ggCtx button:has-text("${label}")`); await page.waitForTimeout(120); };
const edName = async (page, name) => { await until(page, () => !document.getElementById('ggEd').hidden); await page.fill('#ggEdName', name); await page.click('#ggEdDone'); await page.waitForTimeout(80); };
const kmlOf = async (file) => { const u8 = new Uint8Array(fs.readFileSync(file)), names = GC.zipList(u8).map((e) => e.name), kmls = await GC.kmzKmls(u8); return { names, read: GC.kmlRead(kmls[0].text || kmls[0], {}) }; };

test('a computer, two views swapped by the small round button under the location button: the Globe view (Globe in the middle, the small camera, the Layers) and the Capture view (the screen as before: Capture in the middle, the capture list, the small Globe); a computer opens in the Globe view, its tools always in the top bar (beta 7.67); a phone: as before', async () => {
  const { ctx, page, errors } = await open(false);
  const cls = (c) => page.evaluate((x) => document.body.classList.contains(x), c), parent = (id) => page.evaluate((x) => { const p = document.getElementById(x).parentNode; return p.id || p.className; }, id);
  const camOpen = () => page.evaluate(() => !document.getElementById('camera').hidden || !document.getElementById('askBox').hidden), drawn = async () => { const d = await onMap(page); return d.pins + d.vecs; };
  const kept = () => page.evaluate(() => (JSON.parse(localStorage.getItem('polecam.settings')).pane || {}).gcap || 0);
  assert.equal(await cls('deskpane'), true, 'the computer layout'); assert.equal(await cls('gg-cap'), false, 'the first time: the Globe view');
  // ---- the Globe view ----
  for (const s of ['#ggBtn', '#ggFind', '#ggLay', '#ggSplit', '#captureBtn', '#drawBtn', '#exportBtn']) assert.equal(await vis(page, s), true, `${s} shows`);
  assert.equal(await vis(page, '#listBtn'), false, 'no Records button'); assert.equal(await vis(page, '#mapSummary'), false, 'no capture list in the Globe view');
  let gb = await box(page, '#ggBtn'), bar = await box(page, '#bottombar'), cap = await box(page, '#captureBtn'), loc = await box(page, '#locateBtn');
  assert.ok(Math.abs(gb.cx - (bar.x + bar.w / 2)) < 200 && gb.cy > bar.y - 20, 'Globe sits in the bottom bar');
  assert.ok(gb.w >= 60, 'the big round button'); assert.ok(cap.w <= 52, 'the small camera');
  assert.equal(await parent('captureBtn'), 'mapbtns', 'the camera is with the map buttons'); assert.equal(await parent('ggBtn'), 'bottombar');
  assert.ok(cap.y > loc.y + loc.h - 2 && Math.abs(cap.cx - loc.cx) < 6, 'the camera is right under the location button');
  assert.ok(cap.y + cap.h <= bar.y + 2, 'the camera is above the bottom bar');
  // the three parts of the pane, one under the other: Find, Layers, Projects
  const f = await box(page, '#ggFind'), l = await box(page, '#ggLay'), ph = await box(page, '#projPane .pp-head');
  assert.ok(f.y < l.y && l.y + l.h <= ph.y + 12, 'Find, then Layers, then Projects');
  assert.equal(await page.getAttribute('#ggQ', 'placeholder'), 'Site name, ID or lat, long');
  // a pin of the Globe, to see it put away and brought back
  // ((beta 7.67, the owner: "if Globe is set then these buttons … must be available always … the top will have a app version, toolbar + projects + refresh") the tools, with no click first
  assert.equal(await vis(page, '#ggBar'), true, 'the Globe\'s tools are there from the start'); assert.equal(await parent('ggBar'), 'topbar'); assert.equal(await page.getAttribute('#ggBtn', 'aria-pressed'), 'true');
  { const bb = await box(page, '#brandBtn'), gg = await box(page, '#ggBar'), pb = await box(page, '#projectBtn'), tb = await box(page, '#topbar'); assert.ok(bb.x + bb.w <= gg.x && gg.x + gg.w <= pb.x && pb.x + pb.w <= tb.w, 'the app and its version, the tools, then the project'); assert.ok(pb.w <= 470 && tb.h <= 64, `the project's button is as wide as its name (${pb.w}), the bar one row (${tb.h})`); }
  await view(page, 7.1012, 125.6031, 17); await page.click('#ggBar [data-g="pin"]'); await tap(page, 7.1016, 125.6040); await edName(page, 'GLOBE PIN ONE');
  assert.deepEqual((await G(page)).filter((x) => x.type === 'pin').map((x) => x.name), ['GLOBE PIN ONE']); assert.ok(await drawn() >= 1, 'the pin is on the map');
  await shot(page, '1-globe-view');
  // ---- the small camera: the Capture view (the camera does not open) ----
  await page.click('#captureBtn'); await page.waitForTimeout(250);
  assert.equal(await camOpen(), false, 'the small camera swaps the view: the camera stays shut'); assert.equal(await cls('gg-cap'), true, 'the Capture view'); assert.equal(await kept(), 1);
  assert.equal(await parent('captureBtn'), 'bottombar', 'Capture is back in the bottom bar'); assert.equal(await parent('ggBtn'), 'mapbtns', 'the Globe took its place');
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#bottombar > button')].filter((b) => b.getClientRects().length).map((b) => b.id)), ['drawBtn', 'captureBtn', 'exportBtn', 'settingsBtn', 'tutorialBtn'], 'the bottom bar as it was: Drawing, Capture, Export, Settings, Tutorial');
  gb = await box(page, '#ggBtn'); bar = await box(page, '#bottombar'); cap = await box(page, '#captureBtn'); loc = await box(page, '#locateBtn'); const sum = await box(page, '#mapSummary');
  assert.ok(cap.w >= 60 && cap.cy > bar.y - 20 && Math.abs(cap.cx - (bar.x + bar.w / 2)) < 200, 'the big Capture in the bottom bar');
  assert.ok(gb.w <= 52 && gb.y > loc.y + loc.h - 2 && Math.abs(gb.cx - loc.cx) < 6, 'the small Globe right under the location button');
  assert.equal(await vis(page, '#mapSummary'), true, 'the capture list is back'); assert.ok(sum.y + sum.h <= bar.y + 2 && gb.y + gb.h <= sum.y + 2, 'above the bottom bar, the map buttons above it');
  const pane = await box(page, '#projPane'); assert.ok(sum.x >= pane.x + pane.w && sum.x + sum.w > loc.cx, 'from the pane to the right edge, as before');
  assert.equal(await vis(page, '#listBtn'), false, 'no Records button here either');
  for (const s of ['#ggLay', '#ggSplit', '#ggBar', '#ggEd']) assert.equal(await vis(page, s), false, `${s} is put away`);
  assert.equal(await vis(page, '#ggFind'), true, 'Find stays'); const f2 = await box(page, '#ggFind'), ph2 = await box(page, '#projPane .pp-head'); assert.ok(ph2.y - (f2.y + f2.h) < 12, 'the Projects right under Find');
  assert.equal(await drawn(), 0, 'what the Globe drew is off the map'); assert.equal((await G(page)).length > 0, true, 'and still kept');
  assert.equal(await page.evaluate(() => window.__polecam.globe.set(true)), false, 'the Globe\'s tools stay off in the Capture view');
  await page.keyboard.press('Control+f'); assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'ggQ', 'Ctrl+F: the Find box, here too');
  await page.fill('#ggQ', 'GLOBE PIN'); await page.waitForTimeout(150); assert.deepEqual(await page.evaluate(() => window.__polecam.globe.F.res.length), 0, 'Find leaves the Globe\'s own pins out while they are put away');
  await page.fill('#ggQ', 'MIN164'); await page.waitForTimeout(150); assert.ok(await page.evaluate(() => window.__polecam.globe.F.res.some((m) => m.e.kind === 'site')), 'and finds the sites as before');
  await page.fill('#ggQ', ''); await page.keyboard.press('Escape');
  await shot(page, '1-capture-view');
  // the capture list opens the records; Capture opens the camera
  await page.click('#sumRecords'); await until(page, () => !document.getElementById('list').hidden); // (B5, interface fixes: Records on the strip; the strip holds the next step's button too)
  // ((beta 7.67, changed on purpose; the owner: "on computer setup, the default is Globe not capture") after a reload: the Globe view, whichever was used last; the Capture view again by its button
  await boot(page); assert.equal(await cls('gg-cap'), false, 'after a reload: the Globe view'); assert.equal(await parent('captureBtn'), 'mapbtns'); assert.equal(await parent('ggBtn'), 'bottombar'); assert.ok(await drawn() >= 1); assert.equal(await vis(page, '#ggBar'), true);
  await page.click('#captureBtn'); await page.waitForTimeout(250); assert.equal(await cls('gg-cap'), true); assert.equal(await drawn(), 0);
  await page.click('#captureBtn'); await until(page, () => !document.getElementById('camera').hidden || !document.getElementById('askBox').hidden);
  await boot(page); await page.click('#captureBtn'); await page.waitForTimeout(250);
  // ---- the small Globe: back to the Globe view ----
  await page.click('#ggBtn'); await page.waitForTimeout(250);
  assert.equal(await cls('gg-cap'), false, 'the Globe view'); assert.equal(await kept(), 0); assert.equal(await parent('captureBtn'), 'mapbtns'); assert.equal(await parent('ggBtn'), 'bottombar');
  assert.equal(await page.getAttribute('#ggBtn', 'aria-pressed'), 'true', '(beta 7.67) the Globe view: its tools with it'); assert.equal(await vis(page, '#ggBar'), true);
  for (const s of ['#ggLay', '#ggSplit', '#ggFind']) assert.equal(await vis(page, s), true, `${s} is back`);
  assert.equal(await vis(page, '#mapSummary'), false); assert.ok(await drawn() >= 1, 'the Globe\'s pin is on the map again');
  await page.click('#ggBtn'); assert.equal(await page.getAttribute('#ggBtn', 'aria-pressed'), 'true', 'Globe in the middle'); assert.equal(await vis(page, '#ggBar'), true, '(beta 7.67) a click on it never puts the tools away');
  // an app's own step that presses Capture for the user (the checklist's Capture) still opens the camera
  await page.evaluate(() => document.getElementById('captureBtn').click()); await until(page, () => !document.getElementById('camera').hidden || !document.getElementById('askBox').hidden);
  assert.equal(await cls('gg-cap'), false); await boot(page);
  // the tutorial brings the view that shows what it rings
  await page.evaluate(() => window.GeGlobe.forStep('#mapSummary')); assert.equal(await cls('gg-cap'), true, 'the capture list: the Capture view');
  await page.evaluate(() => window.GeGlobe.forStep('#ggLay')); assert.equal(await cls('gg-cap'), false, 'the Layers: the Globe view');
  await page.evaluate(() => window.GeGlobe.forStep('#exportBtn')); assert.equal(await cls('gg-cap'), false, 'any other control: the view stays');
  await page.evaluate(() => window.GeGlobe.forStep('#mapSummary')); assert.equal(await cls('gg-cap'), true); await page.evaluate(() => window.GeGlobe.stepsEnd()); assert.equal(await cls('gg-cap'), false, '(beta 7.67) the tour over: the view it began in');
  // with a list open, Globe waits (and says so)
  await page.evaluate(() => document.getElementById('listBtn').click()); await until(page, () => !document.getElementById('list').hidden);
  await toasts(page); await page.evaluate(() => document.querySelector('#ggBar [data-g="pin"]').click()); assert.equal(await page.evaluate(() => window.GeGlobe.busy()), false, '(beta 7.67) no tool is taken up beside an open list');
  assert.ok((await toasts(page)).some((t) => /Close what is open first/.test(t)));
  await page.evaluate(() => document.getElementById('ggBtn').click()); assert.equal(await page.getAttribute('#ggBtn', 'aria-pressed'), 'true');
  assert.ok((await toasts(page)).some((t) => /Close what is open first/.test(t)));
  assert.deepEqual(errors, []); await ctx.close();

  const P = await open(true);
  assert.equal(await P.page.evaluate(() => document.body.classList.contains('deskpane')), false);
  for (const s of ['#ggBtn', '#ggFind', '#ggLay', '#ggSplit', '#ggBar']) assert.equal(await vis(P.page, s), false, `${s} does not show on a phone`);
  assert.equal(await P.page.evaluate(() => document.body.classList.contains('gg-cap')), false); assert.equal(await P.page.evaluate(() => document.getElementById('ggBtn').parentNode.id), 'bottombar');
  assert.equal(await P.page.evaluate(() => document.getElementById('captureBtn').parentNode.id), 'bottombar', 'the camera is in the bottom bar');
  assert.equal(await vis(P.page, '#captureBtn'), true); assert.equal(await vis(P.page, '#sumIcon'), true, 'the capture list is there on a phone: (beta 7.64, changed on purpose) its round button'); assert.equal(await vis(P.page, '#sumTitle'), false, '(beta 7.64) and no strip of words over the map');
  assert.equal(await P.page.evaluate(() => window.__polecam.globe.set(true)), false, 'Globe cannot be turned on on a phone');
  assert.equal(await P.page.evaluate(() => window.GeGlobe.busy()), false);
  await P.page.keyboard.press('Control+f'); assert.notEqual(await P.page.evaluate(() => document.activeElement && document.activeElement.id), 'ggQ');
  await shot(P.page, '1-phone');
  assert.deepEqual(P.errors, []); await P.ctx.close();
});

test('Layers: a folder and its pins, the tick goes to all in it, export one element, one icon and style for a folder, small rows, the sizes; kept after a reload', async () => {
  const { ctx, page, errors } = await open(false);
  await view(page, 7.1010, 125.6030, 16);
  await page.click('#ggBtn'); assert.equal(await page.getAttribute('#ggBtn', 'aria-pressed'), 'true'); assert.equal(await vis(page, '#ggBar'), true);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#ggBar button')].map((b) => b.textContent.trim())), ['Folder', 'Pin', 'Path', 'Polygon', 'Import', 'Export KMZ']);
  await page.click('#ggBar [data-g="folder"]'); await edName(page, 'DEMO AREA 1'); // ((beta 7.80, interface fix 21, changed on purpose) Folder is in the top bar only)
  // the folder's right-click menu
  await rowMenu(page, 'DEMO AREA 1');
  assert.deepEqual(await menu(page), ['New folder', 'New pin', 'New path', 'New polygon', 'Copy', 'Cut', 'Import KMZ, KML or CSV…', 'Export this folder as KMZ', 'Edit: name, icon and style of all in it', 'Delete']);
  await pick(page, 'New pin'); assert.equal(await page.evaluate(() => window.GeGlobe.busy()), true, 'a tool is on');
  await tap(page, 7.1015, 125.6020); await edName(page, 'DEMO SITE 1');
  await rowMenu(page, 'DEMO AREA 1'); await pick(page, 'New pin'); await tap(page, 7.1005, 125.6040); await edName(page, 'DEMO SITE 2');
  let it = await G(page); const fid = it.find((x) => x.name === 'DEMO AREA 1').id;
  assert.deepEqual(it.map((x) => [x.type, x.name, x.parent]), [['folder', 'DEMO AREA 1', null], ['pin', 'DEMO SITE 1', fid], ['pin', 'DEMO SITE 2', fid]]);
  assert.equal((await onMap(page)).pins, 2, 'two pins on the map');
  assert.equal(await page.evaluate(() => window.GeGlobe.busy()), false);
  // the rows are small (11 Dec: "a little bit smaller to pack more layers rows")
  const row = await page.evaluate(() => { const r = document.querySelector('#ggRows .gg-lrow'), n = r.querySelector('.nm'); return { h: r.getBoundingClientRect().height, fs: parseFloat(getComputedStyle(n).fontSize) }; });
  assert.ok(row.h <= 26 && row.fs <= 13, `a row is ${row.h}px high, its name ${row.fs}px`);
  // the folder's tick: off takes all under it off, on puts them back; one off: half-ticked
  const tick = (name) => `#ggRows .gg-lrow:has(.nm:text-is("${name}")) input[type=checkbox]`;
  await page.uncheck(tick('DEMO AREA 1')); it = await G(page); assert.deepEqual(it.map((x) => x.vis), [false, false, false]);
  assert.equal((await onMap(page)).pins, 0, 'nothing of the folder on the map');
  assert.equal(await page.isChecked(tick('DEMO SITE 1')), false); assert.equal(await page.isChecked(tick('DEMO SITE 2')), false);
  await page.check(tick('DEMO AREA 1')); it = await G(page); assert.ok(it.every((x) => x.vis !== false)); assert.equal((await onMap(page)).pins, 2);
  await page.uncheck(tick('DEMO SITE 2')); assert.equal(await page.locator(tick('DEMO AREA 1')).evaluate((b) => b.indeterminate), true, 'the folder is half-ticked');
  assert.equal((await onMap(page)).pins, 1);
  await page.check(tick('DEMO SITE 2'));
  // a right-click on an element: Export this pin as KMZ (11 Dec)
  await rowMenu(page, 'DEMO SITE 1');
  assert.deepEqual(await menu(page), ['Edit', 'Show on the map', 'Copy', 'Cut', 'Export this pin as KMZ', 'Delete']);
  await pick(page, 'Export this pin as KMZ'); assert.equal(await vis(page, '#ggKmz'), true);
  const kml1 = await page.inputValue('#ggKmzText'); assert.equal((kml1.match(/<Placemark/g) || []).length, 1); assert.ok(kml1.includes('DEMO SITE 1') && !kml1.includes('DEMO SITE 2'));
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#ggKmzSave')]);
  assert.equal(dl.suggestedFilename(), 'DEMO SITE 1.kmz'); const one = await kmlOf(await dl.path());
  assert.ok(one.names.includes('doc.kml')); assert.deepEqual(one.read.items.map((x) => `${x.type}:${x.name}`), ['pin:DEMO SITE 1']);
  await page.click('#ggKmzClose');
  // the same from the pin on the map
  const p1 = await xy(page, 7.1015, 125.6020); await page.mouse.click(p1.x, p1.y - 8, { button: 'right' }); await page.waitForTimeout(100);
  assert.ok((await menu(page) || []).includes('Export this pin as KMZ'), 'the pin on the map has the same menu'); await page.keyboard.press('Escape'); assert.equal(await menu(page), null);
  // a folder's Edit: one icon, one colour for all in it (11 Dec)
  await rowMenu(page, 'DEMO AREA 1'); await pick(page, 'Edit: name, icon and style of all in it');
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#ggEdTabs button')].map((b) => b.textContent)), ['Description', 'Icon', 'Style & colour']);
  await page.click('#ggEdTab_icon'); await page.click('#ggEdBody .gg-icons button[data-v="tower"]');
  await page.click('#ggEdTab_style'); await page.click('#ggEdBody .gg-pal button[data-a="color"][data-g="pin"][data-v="#e03131"]');
  it = await G(page); assert.deepEqual(it.filter((x) => x.type === 'pin').map((x) => [x.icon, x.color]), [['tower', '#e03131'], ['tower', '#e03131']]);
  // the editor: a window over the map, dragged by its title, where it was left the next time
  const e0 = await box(page, '#ggEd'), hd = await box(page, '#ggEdTitle');
  await page.mouse.move(hd.cx, hd.cy); await page.mouse.down(); await page.mouse.move(hd.cx - 140, hd.cy + 60, { steps: 4 }); await page.mouse.up();
  const e1 = await box(page, '#ggEd'); assert.ok(Math.abs(e1.x - (e0.x - 140)) < 3 && Math.abs(e1.y - (e0.y + 60)) < 3, 'the window moved with the mouse');
  await page.click('#ggEdDone'); assert.equal(await vis(page, '#ggEd'), false);
  // an element's own editor: extended data
  await rowMenu(page, 'DEMO SITE 1'); await pick(page, 'Edit'); const e2 = await box(page, '#ggEd'); assert.ok(Math.abs(e2.x - e1.x) < 3 && Math.abs(e2.y - e1.y) < 3, 'it opens where it was left');
  assert.equal(await page.getAttribute('#ggEdTab_style', 'aria-selected'), 'true', 'the tab last used'); await page.click('#ggEdTab_desc');
  await page.fill('#ggEdDesc', 'For the survey contractor'); await page.click('#ggEdBody [data-a="addrow"]'); await page.fill('#ggEdk0', 'Owner'); await page.fill('#ggEdv0', 'DEMO TELCO');
  await page.keyboard.press('Escape'); assert.equal(await vis(page, '#ggEd'), false, 'Esc closes the editor');
  // the sizes: the line between Layers and Projects, and the pane's edge (11 Dec)
  const h0 = (await box(page, '#ggLay')).h, sp = await box(page, '#ggSplit');
  await page.mouse.move(sp.cx, sp.cy); await page.mouse.down(); await page.mouse.move(sp.cx, sp.cy + 90, { steps: 4 }); await page.mouse.up();
  const h1 = (await box(page, '#ggLay')).h; assert.ok(Math.abs(h1 - (h0 + 90)) < 4, `Layers ${h0} → ${h1}`);
  const w0 = (await box(page, '#projPane')).w, gr = await box(page, '#ppGrip');
  await page.mouse.move(gr.cx, gr.cy); await page.mouse.down(); await page.mouse.move(gr.cx + 60, gr.cy, { steps: 4 }); await page.mouse.up();
  const w1 = (await box(page, '#projPane')).w; assert.ok(Math.abs(w1 - (w0 + 60)) < 4, `the pane ${w0} → ${w1}`);
  await shot(page, '2-layers');
  await page.click('#ggLayTog'); assert.ok((await box(page, '#ggLay')).h < 50, 'Layers closed: only its title'); await page.click('#ggLayTog');
  // all of it kept after a reload
  await page.evaluate(() => { window.__polecam.globe.saveNow(); window.__polecam.persist(); }); await page.waitForTimeout(400);
  await boot(page);
  it = await G(page);
  assert.deepEqual(it.map((x) => [x.type, x.name, x.icon || '', x.color || '']), [['folder', 'DEMO AREA 1', '', ''], ['pin', 'DEMO SITE 1', 'tower', '#e03131'], ['pin', 'DEMO SITE 2', 'tower', '#e03131']]);
  assert.deepEqual(it[1].data, [{ k: 'Owner', v: 'DEMO TELCO' }]); assert.equal(it[1].desc, 'For the survey contractor');
  assert.ok(Math.abs((await box(page, '#ggLay')).h - h1) < 4, 'the Layers height is kept'); assert.ok(Math.abs((await box(page, '#projPane')).w - w1) < 4, 'the pane width is kept');
  assert.equal((await onMap(page)).pins, 2, 'the layers show on the map with the Globe off');
  assert.equal(await page.locator('#ggRows .gg-lrow').count(), 3);
  // delete: the folder and what is in it, after a question
  await rowMenu(page, 'DEMO AREA 1'); await pick(page, 'Delete'); await until(page, () => !document.getElementById('askBox').hidden);
  assert.match(await page.textContent('#askText'), /2 items in it/); await page.click('#askBox .row button:has-text("Delete")'); await page.waitForTimeout(200);
  assert.deepEqual(await G(page), []);
  assert.deepEqual(errors, []); await ctx.close();
});

test('a path follows the roads of the road pack; straight, undo, finish, continue; no pack: said and straight; a polygon; W A S D and the arrows', async () => {
  const { ctx, page, errors } = await open(false);
  await page.setInputFiles('#packFileInput', PACK);
  await until(page, () => Object.values(window.__polecam.S.packs || {}).some((p) => p.done && p.kind === 'roads'), null, 30);
  await page.waitForTimeout(300); await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); document.querySelectorAll('.overlay:not([hidden])').forEach((o) => { const b = o.querySelector('button'); if (b && o.id !== 'ggImp' && o.id !== 'ggKmz') b.click(); }); });
  await until(page, () => !document.querySelector('.overlay:not([hidden])') && !document.querySelector('section.sheet:not([hidden])'), null, 10);
  await toasts(page);
  await view(page, 7.1022, 125.6060, 15);
  await page.click('#ggBtn'); await page.click('#ggBar [data-g="line"]');
  assert.equal(await vis(page, '#ggDraw'), true); assert.equal(await page.getAttribute('#ggDbMode [data-mode="roads"]', 'aria-pressed'), 'true', 'Roads is the usual way');
  // the first click on a record's pin: the place is taken, the record does not open
  await tap(page, 7.10004, 125.6021); assert.equal(await vis(page, '#editor'), false, 'a record under the click does not open while drawing');
  assert.equal(await page.evaluate(() => !!window.__polecam.globe.D.start), true);
  await tap(page, 7.1050, 125.6101); await until(page, () => window.__polecam.globe.D.legs.length === 1 && !window.__polecam.globe.D.busy);
  let leg = await page.evaluate(() => window.__polecam.globe.D.legs[0]); const len = GC.lenLL(leg.pts);
  assert.equal(leg.kind, 'road'); assert.ok(len > 1380 && len < 1480, `the leg along Made-up Street and Sample Avenue is ${Math.round(len)} m (straight: about 1,040 m)`);
  assert.ok(leg.pts.some(([la, lo]) => Math.abs(la - 7.1) < 0.0002 && Math.abs(lo - 125.61) < 0.0002), 'it turns at the corner of the two roads');
  assert.match(await page.textContent('#ggDbStats'), /1\.4\d? km/);
  await shot(page, '3-road');
  // Shift+click: one straight leg; a right-click undoes it
  await tap(page, 7.1070, 125.6040, { shift: true }); await until(page, () => window.__polecam.globe.D.legs.length === 2);
  assert.equal(await page.evaluate(() => window.__polecam.globe.D.legs[1].kind), 'straight');
  await tap(page, 7.1040, 125.6030, { right: true }); await until(page, () => window.__polecam.globe.D.legs.length === 1);
  assert.equal(await menu(page), null, 'a right-click while drawing is Undo, not a menu');
  // W A S D and the arrows move the map while drawing (11 Dec: "ensure ASDW or arrow keys is usable")
  const c = () => page.evaluate(() => { const q = window.__polecam.map.getCenter(); return [q.lat, q.lng]; });
  await page.mouse.move(700, 500); const c0 = await c();
  await page.keyboard.press('d'); await page.waitForTimeout(500); const c1 = await c(); assert.ok(c1[1] > c0[1] + 1e-5, 'D moves the map east');
  await page.keyboard.press('a'); await page.waitForTimeout(500); const c2 = await c(); assert.ok(c2[1] < c1[1] - 1e-5, 'A moves it west');
  await page.keyboard.press('w'); await page.waitForTimeout(500); const c3 = await c(); assert.ok(c3[0] > c2[0] + 1e-5, 'W moves it north');
  await page.keyboard.press('s'); await page.waitForTimeout(500); const c4 = await c(); assert.ok(c4[0] < c3[0] - 1e-5, 'S moves it south');
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500); const c5 = await c(); assert.ok(c5[1] > c4[1] + 1e-5, 'the right arrow moves it east');
  await page.keyboard.press('ArrowUp'); await page.waitForTimeout(500); const c6 = await c(); assert.ok(c6[0] > c5[0] + 1e-5, 'the up arrow moves it north');
  assert.equal(await page.evaluate(() => window.__polecam.globe.D.legs.length), 1, 'the drawing is as it was');
  // Enter finishes: a path in the Layers, its editor open
  await page.keyboard.press('Enter'); await until(page, () => !window.__polecam.globe.D && !document.getElementById('ggEd').hidden);
  await edName(page, 'DEMO ROUTE 1');
  let it = await G(page); assert.deepEqual(it.map((x) => [x.type, x.name]), [['line', 'DEMO ROUTE 1']]); const n0 = it[0].pts.length, L0 = GC.lenLL(it[0].pts);
  assert.ok(Math.abs(L0 - len) < 1);
  // the keys with the Globe on and nothing being drawn; an open menu keeps its own arrows
  await page.mouse.move(700, 500); const k0 = await c(); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(500); const k1 = await c(); assert.ok(k1[1] < k0[1] - 1e-5, 'the left arrow moves the map');
  await rowMenu(page, 'DEMO ROUTE 1');
  assert.deepEqual(await menu(page), ['Edit', 'Show on the map', 'Continue from its start', 'Continue from its end', 'Copy', 'Cut', 'Export this path as KMZ', 'Delete']);
  await page.keyboard.press('ArrowDown'); await page.waitForTimeout(300); const k2 = await c();
  assert.ok(Math.abs(k2[0] - k1[0]) < 1e-9 && Math.abs(k2[1] - k1[1]) < 1e-9, 'the arrows of an open menu do not move the map');
  assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Show on the map');
  // Continue from its end
  await pick(page, 'Continue from its end'); assert.match(await page.textContent('#ggDbTitle'), /Continue DEMO ROUTE 1/);
  await view(page, 7.1022, 125.6060, 15);
  await tap(page, 7.1080, 125.6100); await until(page, () => window.__polecam.globe.D.legs.length === 1 && !window.__polecam.globe.D.busy);
  await page.click('#ggDbFinish'); await until(page, () => !window.__polecam.globe.D);
  it = await G(page); assert.equal(it.length, 1); assert.ok(it[0].pts.length > n0 && GC.lenLL(it[0].pts) > L0 + 300, 'the same path, longer');
  // Straight, and Esc cancels
  await page.click('#ggBar [data-g="line"]'); await page.click('#ggDbMode [data-mode="straight"]');
  await tap(page, 7.1010, 125.6020); await tap(page, 7.1040, 125.6090); await until(page, () => window.__polecam.globe.D.legs.length === 1);
  assert.equal(await page.evaluate(() => window.__polecam.globe.D.legs[0].kind), 'straight');
  await toasts(page); await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => !!window.__polecam.globe.D), false);
  assert.ok((await toasts(page)).some((t) => /Path cancelled: nothing was added/.test(t))); assert.equal((await G(page)).length, 1);
  // where no road pack covers: said, drawn straight
  await view(page, 8.0000, 126.0000, 16); await page.click('#ggBar [data-g="line"]');
  await tap(page, 8.0005, 125.9990); await tap(page, 7.9995, 126.0012); await until(page, () => window.__polecam.globe.D.legs.length === 1 && !window.__polecam.globe.D.busy);
  assert.equal(await page.evaluate(() => window.__polecam.globe.D.legs[0].kind), 'straight');
  assert.ok((await toasts(page)).some((t) => t === 'No road pack on this computer covers this place: this leg is drawn straight.'));
  await page.keyboard.press('Escape');
  // a polygon: corners, its area, Enter
  await view(page, 7.1022, 125.6060, 15); await page.click('#ggBar [data-g="poly"]');
  assert.equal(await vis(page, '#ggDbMode'), false, 'a polygon has no Roads / Straight');
  await tap(page, 7.1030, 125.6030); await tap(page, 7.1030, 125.6050); await tap(page, 7.1045, 125.6050); await until(page, () => window.__polecam.globe.D.legs.length === 2);
  assert.match(await page.textContent('#ggDbStats'), /ha|m²/);
  await page.keyboard.press('Enter'); await until(page, () => !window.__polecam.globe.D && !document.getElementById('ggEd').hidden); await edName(page, 'DEMO ZONE 1');
  it = await G(page); assert.deepEqual(it.map((x) => [x.type, x.name]), [['line', 'DEMO ROUTE 1'], ['poly', 'DEMO ZONE 1']]); assert.equal(it[1].pts.length, 3);
  // Close: the tools go, the layers stay on the map
  assert.equal(await vis(page, '#ggBar'), true, '(beta 7.67, changed on purpose) the tools have no Close: they stay in the top bar');
  { const d = await onMap(page); assert.ok(d.pins + d.vecs >= 2); }
  // nothing of where it was drawn is in the app's log
  await page.waitForTimeout(1700); const log = await page.evaluate(() => localStorage.getItem('polecam.log') || '');
  assert.ok(/globe\.leg/.test(log) && /globe\.add/.test(log), 'the log has the Globe steps'); assert.ok(!/7\.10\d|125\.6\d|8\.000|126\.00|DEMO ROUTE|DEMO ZONE/.test(log), 'and no place or name');
  assert.deepEqual(errors, []); await ctx.close();
});

test('Find: Ctrl+F and back; best matches first; another project asks first; a lat/long drops a temporary pin; nothing typed is logged', async () => {
  const { ctx, page, errors } = await open(false);
  const active = () => page.evaluate(() => (document.activeElement && document.activeElement.id) || '');
  await page.mouse.move(700, 500);
  await page.keyboard.press('Control+f'); assert.equal(await active(), 'ggQ', 'Ctrl+F: the Find box');
  await page.keyboard.press('Control+f'); assert.notEqual(await active(), 'ggQ', 'Ctrl+F again: back to the map');
  await page.keyboard.press('Meta+f'); assert.equal(await active(), 'ggQ', 'Cmd+F too'); await page.keyboard.press('Escape'); assert.notEqual(await active(), 'ggQ', 'Esc: back to the map');
  // not while typing in another field, not while a list is open
  await page.click('#ppQ'); await page.keyboard.press('Control+f'); assert.equal(await active(), 'ppQ', 'typing elsewhere: the key is left alone');
  await page.evaluate(() => document.activeElement.blur());
  await page.evaluate(() => document.getElementById('listBtn').click()); await until(page, () => !document.getElementById('list').hidden); await page.keyboard.press('Control+f'); assert.notEqual(await active(), 'ggQ', 'a list is open: the key is left alone');
  await boot(page); await page.mouse.move(700, 500);
  const n0 = await page.evaluate(() => window.__polecam.points.length);
  // text: exact first, then whole words; partial only when nothing better
  await page.keyboard.press('Control+f'); await page.keyboard.type('min164');
  assert.equal(await page.textContent('#ggFindN'), '2');
  const rows = () => page.evaluate(() => [...document.querySelectorAll('#ggFindList .r')].map((r) => [r.querySelector('b').textContent, r.querySelector('span').textContent, r.querySelector('i').textContent]));
  assert.deepEqual(await rows(), [['MIN164', 'Site · this project', 'exact'], ['TOWER MIN164', `Site · in ${B}`, 'word']], 'a pole of another project and a partial match are not listed');
  await shot(page, '4-find');
  await page.keyboard.press('Enter'); await page.waitForTimeout(250);
  assert.match(await page.textContent('#ggCard'), /MIN164.*Site · this project · match 1 of 2/s); assert.equal(await page.textContent('#ggFindN'), '1 of 2');
  let ct = await page.evaluate(() => { const m = window.__polecam.map, q = m.getCenter(); return [q.lat, q.lng, m.getZoom()]; });
  assert.ok(Math.abs(ct[0] - 7.1012) < 0.0006 && Math.abs(ct[1] - 125.6031) < 0.0006 && ct[2] >= 18, 'the map goes to the site, close');
  assert.equal(await page.locator('#map .gg-ring').count(), 1); assert.equal(await vis(page, '#editor'), false, 'its form does not open by itself');
  await page.click('#ggCard [data-fc="form"]'); await until(page, () => !document.getElementById('editor').hidden);
  await boot(page); await page.mouse.move(700, 500);
  await page.keyboard.press('Control+f'); await page.keyboard.type('MIN164'); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
  assert.match(await page.textContent('#ggCard'), /TOWER MIN164.*match 2 of 2/s);
  assert.equal(await page.evaluate(() => window.__polecam.S.project), A);
  await page.click('#ggCard [data-fc="switch"]'); await until(page, () => !document.getElementById('askBox').hidden);
  assert.equal(await page.textContent('#askTitle'), 'Switch project?'); await page.click('#askBox .row button:has-text("Cancel")'); await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => window.__polecam.S.project), A, 'Cancel: the project stays');
  await page.click('#ggCard [data-fc="switch"]'); await until(page, () => !document.getElementById('askBox').hidden); await page.click('#askBox .row button:has-text("Switch")');
  await until(page, (b) => window.__polecam.S.project === b, B);
  await page.evaluate((a) => window.__polecam.openTask ? window.__polecam.openTask(a) : null, A).catch(() => {}); await boot(page); await page.mouse.move(700, 500);
  await page.fill('#ggQ', 'in16'); assert.equal(await page.textContent('#ggFindN'), String((await rows()).length)); assert.ok((await rows()).every((r) => r[2] === 'part'), 'only partial matches: they are listed');
  await page.fill('#ggQ', 'no such site 9'); assert.equal(await page.textContent('#ggFindN'), '0'); assert.match(await page.textContent('#ggFindList'), /Nothing matches/);
  // a lat/long
  await page.fill('#ggQ', '7.1052, 125.6101'); assert.equal(await page.textContent('#ggFindN'), 'lat, long');
  await page.focus('#ggQ'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
  ct = await page.evaluate(() => { const m = window.__polecam.map, q = m.getCenter(); return [q.lat, q.lng, m.getZoom()]; });
  assert.ok(Math.abs(ct[0] - 7.1052) < 0.0006 && Math.abs(ct[1] - 125.6101) < 0.0006 && ct[2] >= 18, 'the map goes there, zoom 18 or closer');
  assert.equal(await page.locator('#map .gg-tpin').count(), 1, 'a temporary pin'); assert.equal(await page.textContent('#ggCardLL'), '7.105200, 125.610100');
  assert.equal(await page.evaluate(() => window.__polecam.points.length), n0, 'not a record');
  await shot(page, '4-latlong');
  await toasts(page); await page.click('#ggCard [data-fc="copy"]'); await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), '7.105200, 125.610100');
  await page.evaluate(() => { window.__opened = []; const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.target === '_blank') window.__opened.push(this.href); else c.call(this); }; }); // (a link to outside: kept, not followed)
  await page.click('#ggCard [data-fc="sv"]'); await page.waitForTimeout(150);
  assert.deepEqual(await page.evaluate(() => window.__opened), ['https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=7.105200,125.610100'], 'Street View at the place');
  // other ways of writing a place
  for (const [q, want] of [['N 7° 6\' 18.72" E 125° 36\' 36.36"', '7.105200, 125.610100'], ['125.6101, 7.1052', null], ['7.1052 125.6101', '7.105200, 125.610100']]) { await page.fill('#ggQ', q); const n = await page.textContent('#ggFindN'); if (want) assert.equal(n, 'lat, long', q); }
  await page.fill('#ggQ', '7.1052, 125.6101'); await page.focus('#ggQ'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  await page.click('#ggCard [data-fc="x"]'); assert.equal(await page.locator('#map .gg-tpin').count(), 0, '✕ takes the temporary pin away'); assert.equal(await vis(page, '#ggCard'), false);
  // Add Pin here: the app's own Add Pin, at the place; Add to Globe: a Globe pin
  await page.focus('#ggQ'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  await page.click('#ggCard [data-fc="addpin"]'); await until(page, () => !document.getElementById('askBox').hidden); assert.equal(await page.evaluate(() => window.__polecam.points.length), n0);
  await boot(page); await page.mouse.move(700, 500);
  await page.fill('#ggQ', '7.1052, 125.6101'); await page.focus('#ggQ'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  await page.click('#ggCard [data-fc="toglobe"]'); await until(page, () => !document.getElementById('ggEd').hidden);
  const it = await G(page); assert.deepEqual(it.map((x) => [x.type, x.name, x.lat, x.lon]), [['pin', '7.105200, 125.610100', 7.1052, 125.6101]]);
  await page.click('#ggEdDone');
  // a Globe item is found too
  await page.fill('#ggQ', '7.105200, 125.610100x'); await page.fill('#ggQ', 'DEMO NOTHING');
  // the log: no search text, no place
  await page.waitForTimeout(1700); const log = await page.evaluate(() => localStorage.getItem('polecam.log') || '');
  assert.ok(/globe\.find/.test(log), 'the log has the Find steps'); assert.ok(!/min164|MIN164|TOWER|7\.1052|125\.6101|no such site|in16/.test(log), 'and nothing typed, no place');
  assert.deepEqual(errors, []); await ctx.close();
});

test('Import a CSV, a KML and a KMZ; Export KMZ: the whole plan, read back', async () => {
  const { ctx, page, errors } = await open(false);
  await page.click('#ggBtn');
  const give = async (name, data, mimeType) => { await page.setInputFiles('#ggFile', { name, mimeType: mimeType || 'application/octet-stream', buffer: Buffer.from(data) }); await until(page, () => !document.getElementById('ggImp').hidden && !/^Reading/.test(document.getElementById('ggImpSum').textContent)); }; // (beta 7.58) the box opens as the file is read ("Reading…", since 7.53): the summary once it is read
  await give('demo sites.csv', 'Name,Latitude,Longitude,Owner\nDEMO CSV 1,7.1010,125.6010,DEMO TELCO\nDEMO CSV 2,7.1020,125.6020,DEMO TELCO\n', 'text/csv');
  assert.match(await page.textContent('#ggImpSum'), /2 pins/); await saved(page); await page.click('#ggImpYes'); await page.waitForTimeout(250);
  const kml = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO KML</name><Folder><name>DEMO HLD</name>
<Placemark><name>DEMO FEEDER</name><Style><LineStyle><color>ff0000ff</color><width>3</width></LineStyle></Style><LineString><coordinates>125.6010,7.1010,0 125.6020,7.1020,0 125.6030,7.1020,0</coordinates></LineString></Placemark>
<Placemark><name>DEMO SERVING AREA</name><Polygon><outerBoundaryIs><LinearRing><coordinates>125.60,7.10 125.61,7.10 125.61,7.11 125.60,7.10</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Folder></Document></kml>`;
  await give('demo.kml', kml, 'application/vnd.google-earth.kml+xml'); await saved(page); await page.click('#ggImpYes'); await page.waitForTimeout(250);
  const kmz = GC.makeZip([{ name: 'doc.kml', data: `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO KMZ</name><Placemark><name>DEMO KMZ PIN</name><Point><coordinates>125.6040,7.1040,0</coordinates></Point></Placemark></Document></kml>` }]);
  await give('demo.kmz', kmz, 'application/vnd.google-earth.kmz'); await saved(page); await page.click('#ggImpYes'); await page.waitForTimeout(250);
  const it = await G(page), names = it.map((x) => `${x.type}:${x.name}`);
  for (const w of ['pin:DEMO CSV 1', 'pin:DEMO CSV 2', 'folder:DEMO HLD', 'line:DEMO FEEDER', 'poly:DEMO SERVING AREA', 'pin:DEMO KMZ PIN']) assert.ok(names.includes(w), `${w} in ${names.join(', ')}`);
  assert.deepEqual(it.find((x) => x.name === 'DEMO CSV 1').data, [{ k: 'Owner', v: 'DEMO TELCO' }]);
  assert.equal(it.find((x) => x.name === 'DEMO FEEDER').color, '#ff0000'); assert.equal(it.find((x) => x.name === 'DEMO FEEDER').width, 3);
  assert.equal(await page.locator('#ggLayN').textContent(), '5');
  // a file that is not one of them: said, nothing added
  await toasts(page); await page.setInputFiles('#ggFile', { name: 'demo.txt', mimeType: 'text/plain', buffer: Buffer.from('just some words\nand more words\n') }); await page.waitForTimeout(400);
  assert.equal((await G(page)).length, it.length); if (await vis(page, '#ggImp')) await page.click('#ggImpNo');
  // Export KMZ: all of it
  await page.click('#ggBar [data-g="kmz"]'); assert.equal(await vis(page, '#ggKmz'), true);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#ggKmzSave')]);
  assert.match(dl.suggestedFilename(), /^G-eSAA table-top plan \d{4}-\d{2}-\d{2}\.kmz$/);
  const out = await kmlOf(await dl.path()), back = out.read.items.map((x) => `${x.type}:${x.name}`);
  assert.ok(out.names.includes('doc.kml') && out.names.some((n) => /\.png$/.test(n)), 'doc.kml and the pins\' icons');
  for (const w of ['pin:DEMO CSV 1', 'pin:DEMO CSV 2', 'folder:DEMO HLD', 'line:DEMO FEEDER', 'poly:DEMO SERVING AREA', 'pin:DEMO KMZ PIN']) assert.ok(back.includes(w), `${w} read back`);
  assert.deepEqual(out.read.items.find((x) => x.name === 'DEMO CSV 1').data, [{ k: 'Owner', v: 'DEMO TELCO' }]);
  await page.click('#ggKmzClose');
  // a folder alone
  await rowMenu(page, 'DEMO HLD'); await pick(page, 'Export this folder as KMZ');
  const [d2] = await Promise.all([page.waitForEvent('download'), page.click('#ggKmzSave')]); assert.equal(d2.suggestedFilename(), 'DEMO HLD.kmz');
  assert.deepEqual((await kmlOf(await d2.path())).read.items.filter((x) => x.type !== 'folder').map((x) => x.name).sort(), ['DEMO FEEDER', 'DEMO SERVING AREA']);
  await page.keyboard.press('Escape'); assert.equal(await vis(page, '#ggKmz'), false, 'Esc closes the box');
  await shot(page, '5-import');
  assert.deepEqual(errors, []); await ctx.close();
});

/* ---- beta 7.53: large plans, rows dragged, the projects' ticks ---- */
/** A made-up large plan as a KMZ on the disk (not packed, as some tools write one), with a picture file inside that makes it larger than the old
    limit of 30 MB: areas × per pins on a grid 0.002° apart (names fit beside each other from zoom 16), 300 paths and 100 polygons. */
async function bigKmz(file, areas, per) {
  function* kml() {
    yield '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Made-up plan</name>\n<Style id="s1"><IconStyle><color>ff0000ff</color><Icon><href>http://maps.google.com/mapfiles/kml/pushpin/red-pushpin.png</href></Icon></IconStyle></Style>\n<Style id="l1"><LineStyle><color>ff008cf0</color><width>3</width></LineStyle><PolyStyle><color>5500ff00</color></PolyStyle></Style>\n';
    const cols = 160; let k = 0;
    for (let f = 0; f < areas; f++) {
      let buf = `<Folder><name>AREA ${f + 1}</name><open>0</open>\n`;
      for (let i = 0; i < per; i++, k++) buf += `<Placemark><name>MU-${String(k).padStart(5, '0')}</name><description><![CDATA[Made-up site <b>${k}</b>]]></description><styleUrl>#s1</styleUrl><ExtendedData><Data name="Area"><value>${f + 1}</value></Data></ExtendedData><Point><coordinates>${(125 + (k % cols) * 0.002).toFixed(6)},${(7 + Math.floor(k / cols) * 0.002).toFixed(6)},0</coordinates></Point></Placemark>\n`;
      yield `${buf}</Folder>\n`;
    }
    let buf = '<Folder><name>Routes</name><open>0</open>\n';
    for (let i = 0; i < 300; i++) { let c = ''; for (let j = 0; j < 30; j++) c += `${(125 + j * 0.01 + (i % 7) * 0.001).toFixed(6)},${(7 + i * 0.001).toFixed(6)},0 `; buf += `<Placemark><name>Route ${i + 1}</name><styleUrl>#l1</styleUrl><LineString><coordinates>${c}</coordinates></LineString></Placemark>\n`; }
    for (let i = 0; i < 100; i++) { const lo = 125 + (i % 10) * 0.03, la = 7 + Math.floor(i / 10) * 0.03; buf += `<Placemark><name>Zone ${i + 1}</name><styleUrl>#l1</styleUrl><Polygon><outerBoundaryIs><LinearRing><coordinates>${lo},${la} ${lo + 0.01},${la} ${lo + 0.01},${la + 0.01} ${lo},${la + 0.01} ${lo},${la}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>\n`; }
    yield `${buf}</Folder>\n</Document></kml>\n`;
  }
  const z = await GC.zipPack([{ name: 'files/site-photo.jpg', data: new Uint8Array(31 * 1048576), pack: false }, { name: 'doc.kml', pieces: kml() }], { pack: false });
  fs.writeFileSync(file, Buffer.concat(z.parts.map((q) => (typeof q === 'string' ? Buffer.from(q) : Buffer.from(q.buffer, q.byteOffset, q.byteLength)))));
  return fs.statSync(file).size;
}
const rowSel = (name) => `#ggRows .gg-lrow:has(.nm:text-is("${name}"))`;
/** A row dragged onto another (fy: how far down that row the pointer is let go, 0…1). What the pane showed just before the button was let go. */
const dragRow = async (page, from, to, fy, o) => {
  const bb = async (sel) => { const l = page.locator(sel); await l.scrollIntoViewIfNeeded(); const r = await l.boundingBox(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const a = await bb(`${rowSel(from)} .nm`), b = await bb(rowSel(to));
  await page.mouse.move(a.x + a.w / 2, a.y + a.h / 2); await page.mouse.down(); await page.mouse.move(a.x + a.w / 2 + 4, a.y + a.h / 2 + 9, { steps: 2 }); await page.mouse.move(b.x + 90, b.y + b.h * fy, { steps: 6 }); await page.waitForTimeout(80);
  const st = await page.evaluate(() => { const d = window.__polecam.globe.DND; return { on: d.on, ok: d.ok, where: d.where, n: d.ids ? d.ids.length : 0, line: !document.getElementById('ggDropLine').hidden, lit: document.querySelectorAll('#ggRows .dropin').length, ghost: document.getElementById('ggDragGhost').hidden ? null : document.getElementById('ggDragGhost').textContent }; });
  if (o && o.shot) await shot(page, o.shot); if (o && o.esc) await page.keyboard.press('Escape'); await page.mouse.up(); await page.waitForTimeout(150); return st;
};
/** The Layers as a tree: folders with what is in them, in the list's order. */
const tree = (page) => page.evaluate(() => { const L = window.__polecam.globe.G.items, walk = (pid) => L.filter((x) => (x.parent || null) === pid).map((x) => (x.type === 'folder' ? `${x.name}[${walk(x.id)}]` : x.name)).join(' '); return walk(null); });

test('a large plan (over the old 30 MB and 5,000 items): read with its count, Cancel; names where there is room, more zoomed in; a long list; a click on the canvas; kept after a reload; the KMZ packed', { timeout: 300000 }, async () => {
  const { ctx, page, errors } = await open(false);
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'globe-big-')), 'made-up plan.kmz'), size = await bigKmz(file, 24, 1000);
  assert.ok(size > 30 * 1048576, `the file is larger than the old limit: ${(size / 1048576).toFixed(1)} MB`);
  await page.click('#ggBtn');
  // Cancel while it is read (or right after): nothing is added
  await page.setInputFiles('#ggFile', file); await page.click('#ggImpNo'); await page.waitForTimeout(1200);
  assert.equal(await vis(page, '#ggImp'), false); assert.equal((await G(page)).length, 0, 'cancelled: nothing added'); assert.equal(await page.evaluate(() => window.GeGlobe.busy()), false);
  // read: what it holds; imported
  await page.evaluate(() => { document.getElementById('ggFile').value = ''; }); await page.setInputFiles('#ggFile', file); await until(page, () => !document.getElementById('ggImp').hidden, null, 20); await until(page, () => !document.getElementById('ggImpYes').hidden, null, 120);
  assert.equal(await page.textContent('#ggImpSum'), '24,000 pins, 300 paths, 100 polygons, in 25 folders.'); assert.match(await page.textContent('#ggImpMore'), /A large plan: zoomed out, the map shows a part of the pins/);
  await shot(page, '6-big-read'); await saved(page); await page.click('#ggImpYes'); await until(page, () => window.__polecam.globe.G.items.length > 24000, null, 60); await page.waitForTimeout(600);
  assert.equal(await page.evaluate(() => window.__polecam.globe.G.items.length), 24426, '24,400 items, 25 folders and the folder they are put in'); assert.equal(await page.textContent('#ggLayN'), '24400');
  assert.ok((await toasts(page)).some((t) => /24,400 items imported into “Made-up plan”/.test(t)));
  // the map, all of it in view: a part of the pins, a few names; zoomed in: more names; closer: every pin and its name
  const all = await onMap(page); assert.equal(all.pins + all.thin, 24000, JSON.stringify(all)); assert.ok(all.thin > 15000 && all.pins > 300, JSON.stringify(all)); assert.equal(all.vecs, 400);
  assert.ok(all.names > 5 && all.names < all.pins / 3, `a few names, not one for every pin: ${JSON.stringify(all)}`); await shot(page, '6-big-all');
  await view(page, 7.15, 125.16, 14); await page.waitForTimeout(300); const mid = await onMap(page); assert.ok(mid.names > all.names && mid.names < mid.pins, `more names, zoomed in: ${JSON.stringify(mid)}`); await shot(page, '6-big-z14');
  await view(page, 7.15, 125.16, 17); await page.waitForTimeout(300); const near = await onMap(page); assert.ok(near.pins >= 12 && near.thin === 0 && near.names <= near.pins && near.names >= near.pins * 0.75 && near.names / near.pins > mid.names / mid.pins, `every pin, and the name of each one in view (a name that would start past the map's edge is not written): ${JSON.stringify(near)}`); await shot(page, '6-big-z17');
  assert.ok(await page.evaluate(() => window.__polecam.globe.CV.ms) < 400, 'drawn quickly');
  // the pointer over a pin, a click (its balloon) and a right-click (its menu); beside it: nothing
  const p0 = await page.evaluate(() => { const g = window.__polecam.globe, c = window.__polecam.map.getCenter(); let best = null, bd = 1e9; for (const x of g.G.items) if (x.type === 'pin') { const d = Math.hypot(x.lat - c.lat, x.lon - c.lng); if (d < bd) { bd = d; best = x; } } return { id: best.id, name: best.name, lat: best.lat, lon: best.lon }; });
  const q = await xy(page, p0.lat, p0.lon); await page.mouse.move(q.x, q.y - 12); await page.waitForTimeout(150); assert.equal(await page.evaluate(() => document.getElementById('map').classList.contains('gg-hot')), true, 'the pointer shows it can be clicked');
  await page.mouse.move(q.x + 45, q.y + 45); await page.waitForTimeout(150); assert.equal(await page.evaluate(() => document.getElementById('map').classList.contains('gg-hot')), false);
  await page.mouse.click(q.x, q.y - 12); await page.waitForTimeout(250); assert.equal(await page.evaluate(() => window.__polecam.globe.G.sel), p0.id); assert.equal(await page.textContent('.gg-ball .n'), p0.name);
  await page.keyboard.press('Escape'); await page.mouse.click(q.x, q.y - 12, { button: 'right' }); await page.waitForTimeout(200); assert.ok((await menu(page)).includes('Edit'), 'its menu'); await page.keyboard.press('Escape');
  // a long list: only the rows in view are on the page; scrolled to its end
  await page.evaluate(() => { window.__polecam.globe.G.sel = null; document.getElementById('ggLayBody').scrollTop = 0; }); await page.click(`${rowSel('AREA 2')} .tw`); await page.waitForTimeout(200);
  let lv = await page.evaluate(() => ({ rows: window.__polecam.globe.LV.rows.length, dom: document.querySelectorAll('#ggRows .gg-lrow').length, virt: window.__polecam.globe.LV.virt })); assert.equal(lv.rows, 1026, 'the folder they are in, 24 areas, Routes and the 1,000 pins of the area opened'); assert.equal(lv.virt, true); assert.ok(lv.dom < 120, JSON.stringify(lv));
  await page.evaluate(() => { const b = document.getElementById('ggLayBody'); b.scrollTop = b.scrollHeight; }); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('#ggRows .gg-lrow .nm')].pop().textContent), 'Routes'); await shot(page, '6-big-list');
  // a pin dragged from the long list into another folder; a folder unticked: its pins leave the map
  await page.evaluate(() => { document.getElementById('ggLayBody').scrollTop = 0; }); await page.waitForTimeout(300);
  const mv = await dragRow(page, 'MU-01003', 'AREA 1', 0.5); assert.equal(mv.ok && mv.where, 'into', JSON.stringify(mv));
  assert.equal(await page.evaluate(() => { const g = window.__polecam.globe.G.items, it = g.find((x) => x.name === 'MU-01003'); return g.find((x) => x.id === it.parent).name; }), 'AREA 1');
  await page.evaluate(() => { document.getElementById('ggLayBody').scrollTop = 0; }); await page.waitForTimeout(200);
  for (const f of ['AREA 1', 'AREA 2']) { await page.click(`${rowSel(f)} .tw`); await page.waitForTimeout(150); } // (the folder it was dropped into opened; both closed again: a short list)
  assert.equal(await page.evaluate(() => window.__polecam.globe.LV.virt), false); await page.click(`${rowSel('AREA 3')} input[data-a=vis]`); await page.waitForTimeout(200);
  await page.evaluate(() => window.__polecam.map.fitBounds([[7, 125], [7.3, 125.32]], { animate: false })); await page.waitForTimeout(300); const less = await onMap(page); assert.equal(less.pins + less.thin, 23000, 'a folder of 1,000 unticked');
  // kept after a reload (a large plan: only what changed was written again)
  await page.evaluate(() => window.__polecam.globe.saveNow()); await page.reload(); await boot(page);
  const kept = await page.evaluate(() => { const g = window.__polecam.globe.G.items, it = g.find((x) => x.name === 'MU-01003'); return { n: g.length, in: g.find((x) => x.id === it.parent).name, off: g.filter((x) => x.vis === false).length, last: g.filter((x) => x.parent === it.parent).pop().name, desc: g.find((x) => x.name === 'MU-00007').desc, data: g.find((x) => x.name === 'MU-00007').data }; });
  assert.deepEqual(kept, { n: 24426, in: 'AREA 1', off: 1001, last: 'MU-01003', desc: 'Made-up site <b>7</b>', data: [{ k: 'Area', v: '1' }] });
  // Export KMZ: a large plan's KML is not shown as text; the file is packed and reads back whole
  await page.click('#ggBtn'); await page.click('#ggBar [data-g="kmz"]'); assert.match(await page.textContent('#ggKmzSum'), /26 folders, 24,000 pins, 300 paths, 100 polygons\. Hidden items go in too, unticked\. A large plan: its KML is not shown here, save the KMZ\./); assert.equal(await vis(page, '#ggKmzText'), false);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#ggKmzSave')]); const u8 = new Uint8Array(fs.readFileSync(await dl.path())), dir = await GC.zipDir(u8);
  assert.equal(dir[0].name, 'doc.kml'); assert.equal(dir[0].method, 8, 'packed'); assert.ok(u8.length < dir[0].usize / 5, `${u8.length} bytes for ${dir[0].usize} of KML`);
  const rd = GC.kmlReader(); await GC.kmzEach(u8, () => rd); const back = rd.end(); assert.equal(back.items.filter((x) => x.type !== 'folder').length, 24400); assert.equal(back.items.filter((x) => x.vis === false).length, 1001);
  assert.match(await page.textContent('#ggKmzSay'), /\.kmz saved \(.* KB\)\. Open it in Google Earth\./); await page.click('#ggKmzClose');
  // the packed KMZ comes back in through Import
  await page.setInputFiles('#ggFile', await dl.path()); await until(page, () => !document.getElementById('ggImpYes').hidden, null, 120); assert.equal(await page.textContent('#ggImpSum'), '24,000 pins, 300 paths, 100 polygons, in 26 folders.'); await page.click('#ggImpNo');
  assert.deepEqual(errors, []); await ctx.close();
});

test('Layers: rows picked with Ctrl and Shift and dragged: a folder into a folder, several at once, between two rows, never into itself, Esc; kept after a reload', async () => {
  const { ctx, page, errors } = await open(false);
  await page.click('#ggBtn');
  const pin = (n, i) => `<Placemark><name>${n}</name><Point><coordinates>${(125.601 + i * 0.001).toFixed(4)},7.101,0</coordinates></Point></Placemark>`;
  const kml = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO ARRANGE</name><Folder><name>NORTH</name><open>1</open>${pin('N1', 0)}${pin('N2', 1)}</Folder><Folder><name>SOUTH</name><open>1</open>${pin('S1', 2)}</Folder><Folder><name>EAST</name><open>1</open></Folder>${pin('T1', 3)}${pin('T2', 4)}${pin('T3', 5)}</Document></kml>`;
  await page.setInputFiles('#ggFile', { name: 'demo arrange.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(kml) }); await until(page, () => !document.getElementById('ggImpYes').hidden); await saved(page); await page.click('#ggImpYes'); await page.waitForTimeout(300);
  assert.equal(await tree(page), 'DEMO ARRANGE[NORTH[N1 N2] SOUTH[S1] EAST[] T1 T2 T3]');
  // a folder dragged onto a folder goes into it, with what it holds; the folder is lit while the pointer is over it
  let d = await dragRow(page, 'SOUTH', 'EAST', 0.5, { shot: '7-drag-into' }); assert.deepEqual(d, { on: true, ok: true, where: 'into', n: 1, line: false, lit: 1, ghost: 'SOUTH' });
  assert.equal(await tree(page), 'DEMO ARRANGE[NORTH[N1 N2] EAST[SOUTH[S1]] T1 T2 T3]'); assert.equal(await page.evaluate(() => document.body.classList.contains('gg-dnd')), false);
  // a row between two rows: a line shows where
  d = await dragRow(page, 'T3', 'N2', 0.2, { shot: '7-drag-line' }); assert.deepEqual([d.ok, d.where, d.line, d.lit], [true, 'before', true, 0]); assert.equal(await tree(page), 'DEMO ARRANGE[NORTH[N1 T3 N2] EAST[SOUTH[S1]] T1 T2]');
  d = await dragRow(page, 'T3', 'T2', 0.8); assert.equal(d.where, 'after'); assert.equal(await tree(page), 'DEMO ARRANGE[NORTH[N1 N2] EAST[SOUTH[S1]] T1 T2 T3]');
  // Ctrl + click picks several (and unpicks); they go together, in the list's order
  await page.click(`${rowSel('T1')} .nm`); await page.keyboard.press('Escape'); await page.click(`${rowSel('N2')} .nm`, { modifiers: ['Control'] }); await page.click(`${rowSel('T3')} .nm`, { modifiers: ['Control'] }); await page.click(`${rowSel('T2')} .nm`, { modifiers: ['Control'] }); await page.click(`${rowSel('T2')} .nm`, { modifiers: ['Control'] });
  assert.deepEqual(await page.evaluate(() => [...window.__polecam.globe.G.multi].map((id) => window.__polecam.globe.G.items.find((x) => x.id === id).name).sort()), ['N2', 'T1', 'T3']);
  assert.equal(await page.locator('#ggRows .gg-lrow.msel, #ggRows .gg-lrow.sel').count(), 3, 'the picked rows are marked'); await until(page, () => !document.querySelector('.gg-ball'), null, 3); await shot(page, '7-picked'); // no balloon while picking (the map takes a closed one away 0.2 s later: wait for that, do not look at once)
  d = await dragRow(page, 'T1', 'SOUTH', 0.5); assert.deepEqual([d.ok, d.where, d.n, d.ghost], [true, 'into', 3, '3 items']); assert.equal(await tree(page), 'DEMO ARRANGE[NORTH[N1] EAST[SOUTH[S1 N2 T1 T3]] T2]');
  // Shift + click: all the rows from the selected one to the one clicked
  await page.click(`${rowSel('S1')} .nm`); await page.keyboard.press('Escape'); await page.click(`${rowSel('T1')} .nm`, { modifiers: ['Shift'] });
  assert.deepEqual(await page.evaluate(() => [...window.__polecam.globe.G.multi].map((id) => window.__polecam.globe.G.items.find((x) => x.id === id).name)), ['S1', 'N2', 'T1']);
  d = await dragRow(page, 'N2', 'NORTH', 0.5); assert.equal(d.n, 3); assert.equal(await tree(page), 'DEMO ARRANGE[NORTH[N1 S1 N2 T1] EAST[SOUTH[T3]] T2]');
  // a folder never into itself or into a folder inside it: said, nothing moves; Esc lets go
  await toasts(page); d = await dragRow(page, 'EAST', 'SOUTH', 0.5); assert.deepEqual([d.on, d.ok, d.lit], [true, false, 0]); assert.ok((await toasts(page)).some((t) => /a folder cannot be put into itself/.test(t)));
  d = await dragRow(page, 'T2', 'NORTH', 0.5, { esc: true }); assert.equal(d.ok, true); assert.equal(await tree(page), 'DEMO ARRANGE[NORTH[N1 S1 N2 T1] EAST[SOUTH[T3]] T2]', 'nothing moved');
  // a plain click on a row after a drag is a click again (the map goes there)
  await page.click(`${rowSel('T2')} .nm`); await page.waitForTimeout(250); assert.equal(await page.textContent('.gg-ball .n'), 'T2'); await page.keyboard.press('Escape');
  // kept after a reload, the order too
  await page.evaluate(() => window.__polecam.globe.saveNow()); await page.reload(); await boot(page);
  assert.equal(await tree(page), 'DEMO ARRANGE[NORTH[N1 S1 N2 T1] EAST[SOUTH[T3]] T2]');
  assert.deepEqual(errors, []); await ctx.close();
});

test('Projects in the Globe view: the project you work on can be unticked too, one tick for all; the Capture view shows it always; it comes back when the map goes to it', async () => {
  const { ctx, page, errors } = await open(false);
  const st = () => page.evaluate(() => { const row = (n) => [...document.querySelectorAll('#ppRows .pp-row')].find((r) => r.dataset.name === n).querySelector('input'), a = row('DEMO PLAN A'), b = row('DEMO PLAN B'), s = document.getElementById('ppSel'), mk = document.querySelector('#map .leaflet-overlay-pane path.leaflet-interactive');
    return { a: a.checked, aOff: a.disabled, b: b.checked, all: s.indeterminate ? 'some' : s.checked ? 'all' : 'none', poles: !!mk && getComputedStyle(mk).visibility === 'visible', hid: document.body.classList.contains('pp-nowork') }; });
  const rowIn = (n) => `#ppRows .pp-row[data-name="${n}"] input`;
  await view(page, 7.10004, 125.6012, 18); await page.waitForTimeout(400);
  assert.deepEqual(await st(), { a: true, aOff: false, b: false, all: 'some', poles: true, hid: false }, 'the Globe view: the project you work on has a tick you can take off');
  const pole = await xy(page, 7.10004, 125.6006), under = () => page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return !!(e && e.closest('.leaflet-overlay-pane .leaflet-interactive')); }, [pole.x, pole.y]);
  assert.equal(await under(), true);
  // unticked: its pins and labels leave the map (nothing is deleted); the tick for all shows none
  await page.click(rowIn(A)); await page.waitForTimeout(150); assert.deepEqual(await st(), { a: false, aOff: false, b: false, all: 'none', poles: false, hid: true }); assert.equal(await under(), false, 'a click there no longer meets a pole');
  assert.equal(await page.evaluate(() => window.__polecam.points.length), 10, 'its records are all there'); await shot(page, '8-project-off');
  // the tick on the Projects heading: all of them on the map, then none
  await page.click('#ppSel'); await page.waitForTimeout(150); assert.deepEqual(await st(), { a: true, aOff: false, b: true, all: 'all', poles: true, hid: false });
  await page.click('#ppSel'); await page.waitForTimeout(150); assert.deepEqual(await st(), { a: false, aOff: false, b: false, all: 'none', poles: false, hid: true });
  assert.equal(await page.evaluate(() => !document.getElementById('ppAll').offsetParent && !document.getElementById('ppNone').offsetParent), true, '(beta 7.80, interface fix 20, changed on purpose) no line Show all · Hide all: the tick does it');
  // the Capture view: the project you work on is always shown (its tick cannot be taken off there); back in the Globe view it is as it was left
  await page.click('#captureBtn'); await page.waitForTimeout(250); assert.deepEqual(await st(), { a: true, aOff: true, b: false, all: 'some', poles: true, hid: false });
  await page.click('#ggBtn'); await page.waitForTimeout(250); assert.deepEqual(await st(), { a: false, aOff: false, b: false, all: 'none', poles: false, hid: true });
  // kept after a reload
  await page.reload(); await boot(page); await view(page, 7.10004, 125.6012, 18); await page.waitForTimeout(300); assert.deepEqual(await st(), { a: false, aOff: false, b: false, all: 'none', poles: false, hid: true });
  // its name clicked (the map goes there): it is on the map again
  await page.click(`#ppRows .pp-row[data-name="${A}"] .pp-name`); await page.waitForTimeout(300); assert.deepEqual(await st(), { a: true, aOff: false, b: false, all: 'some', poles: true, hid: false });
  // one of its sites found: on the map again
  await page.click(rowIn(A)); await page.waitForTimeout(150); assert.equal((await st()).hid, true);
  await page.fill('#ggQ', 'CC-9103'); await page.keyboard.press('Enter'); await page.waitForTimeout(400); assert.equal((await st()).hid, false, 'a record of it found: shown again'); await page.keyboard.press('Escape');
  // another project opened: that one is on the map; the one left unticked stays off
  await page.click(rowIn(A)); await page.waitForTimeout(150); await page.hover(`#ppRows .pp-row[data-name="${B}"]`); await page.click(`#ppRows .pp-row[data-name="${B}"] .pp-open`); await until(page, () => window.__polecam.S.project === 'DEMO PLAN B', null, 20); await page.waitForTimeout(500);
  const s2 = await st(); assert.deepEqual([s2.b, s2.a, s2.hid, s2.all], [true, false, false, 'some'], JSON.stringify(s2));
  // a phone: no pane, nothing hidden
  assert.deepEqual(errors, []); await ctx.close();
  const ph = await open(true); assert.equal(await ph.page.evaluate(() => document.body.classList.contains('pp-nowork')), false); assert.deepEqual(ph.errors, []); await ph.ctx.close();
});

test('a plan kept by Beta 7.51 or 7.52 (the whole list in one record) is read by 7.53, then kept in parts; the record of before is left as it is', async () => {
  const { ctx, page, errors } = await open(false);
  await page.click('#ggBtn');
  const pin = (n, i, more) => `<Placemark><name>${n}</name>${more || ''}<Point><coordinates>${(125.601 + i * 0.001).toFixed(4)},7.101,0</coordinates></Point></Placemark>`;
  const kml = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO OLD PLAN</name><Folder><name>OLD SITES</name><open>1</open>${pin('OLD 1', 0, '<description>kept</description>')}${pin('OLD 2', 1, '<visibility>0</visibility>')}</Folder><Placemark><name>OLD ROUTE</name><LineString><coordinates>125.601,7.102,0 125.603,7.102,0</coordinates></LineString></Placemark></Document></kml>`;
  await page.setInputFiles('#ggFile', { name: 'demo old.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(kml) }); await until(page, () => !document.getElementById('ggImpYes').hidden); await saved(page); await page.click('#ggImpYes'); await page.waitForTimeout(300);
  assert.equal(await tree(page), 'DEMO OLD PLAN[OLD SITES[OLD 1 OLD 2] OLD ROUTE]');
  // the list as 7.52 kept it: one record named layers, and nothing else in the store
  const old = await page.evaluate(() => { const g = window.__polecam.globe.G; return JSON.parse(JSON.stringify({ v: 1, seq: g.seq, n: g.n, last: g.last, items: g.items })); });
  await page.evaluate(() => window.__polecam.globe.saveNow()); await page.goto(base + 'manifest.json');
  // (beta 7.57: the database is opened as it is, with no version named: it has a second store since then, for the pictures)
  const db = (f) => page.evaluate(([fn, arg]) => new Promise((res, rej) => { const F = new Function('st', 'arg', 'out', fn) /* ((beta 7.85) made at once: later the page allows no code from words) */, rq = indexedDB.open('polecam-globe'); rq.onsuccess = () => { const d = rq.result, tx = d.transaction('kv', 'readwrite'), st = tx.objectStore('kv'), out = {}; F(st, arg, out); tx.oncomplete = () => { d.close(); res(out); }; tx.onerror = () => rej(tx.error); }; rq.onerror = () => rej(rq.error); }), f);
  await db(['st.clear(); st.put(arg, "layers");', old]);
  const keys = () => db(['st.getAllKeys().onsuccess = (e) => { out.keys = e.target.result; }; st.get("layers").onsuccess = (e) => { out.old = e.target.result; };', null]);
  assert.deepEqual((await keys()).keys, ['layers']);
  await boot(page); assert.equal(await tree(page), 'DEMO OLD PLAN[OLD SITES[OLD 1 OLD 2] OLD ROUTE]', 'read from the record of before');
  let it = await G(page); assert.equal(it.find((x) => x.name === 'OLD 1').desc, 'kept'); assert.equal(it.find((x) => x.name === 'OLD 2').vis, false); assert.equal(it.find((x) => x.name === 'OLD ROUTE').pts.length, 2);
  // a change, and it is kept in parts from then on; the record of before is not touched
  await page.click('#ggBtn'); await rowMenu(page, 'OLD SITES'); await pick(page, 'New pin'); await tap(page, 7.1015, 125.6015); await edName(page, 'NEW IN 7.53');
  await page.evaluate(() => window.__polecam.globe.saveNow()); const k = await keys(); assert.deepEqual(k.keys.sort(), ['c0', 'layers', 'layers2']); assert.deepEqual(k.old, old, 'the record of before: as it was');
  await page.reload(); await boot(page); assert.equal(await tree(page), 'DEMO OLD PLAN[OLD SITES[OLD 1 OLD 2 NEW IN 7.53] OLD ROUTE]');
  it = await G(page); assert.equal(it.find((x) => x.name === 'OLD 2').vis, false); assert.equal(it.find((x) => x.name === 'OLD 1').desc, 'kept');
  assert.deepEqual(errors, []); await ctx.close();
});

// (beta 7.54) The owner, 12 Dec, with a recording of a path of his own KMZ clicked: "the app does open the table baloon but it also moves the
// map location away from the clicked item and worst the extended data is not readable and cannot be scrolldown". His file's description is
// HTML written for Google Earth (a box of a fixed size, a heading, a link to a drive, a table) and it holds 200 fields of extended data.
// The plan here is made up, in that form, with what a hostile file could hold beside it.
test('the balloon: the map stays where it is; a description written as HTML is shown as that, made safe, its links open in a new tab; the extended data wrap and scroll; never off the map', async () => {
  const { ctx, page, errors } = await open(false);
  await page.click('#ggBtn');
  const xe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const rows15 = Array.from({ length: 15 }, (_, i) => `<tr data-field="F${i}" bgcolor="#f4f7fa"><th scope="row" width="132">Field_<wbr>${i}</th><td width="240">VALUE_<wbr>${i}</td></tr>`).join('');
  const html = `<div class="box" style="width:400px;height:420px;overflow-y:auto;position:fixed;top:0" tabindex="0" onclick="window.__bad=1"><h3>DEMO_<wbr>ROUTE_<wbr>ONE — <span class="len">1,234.500 meters</span></h3><p><b>Note:</b> needs review.</p>`
    + `<p><a href="https://drive.example.com/drive/folders/DEMO" target="_self" onclick="window.__bad=2" style="color:red">Open Google Drive &#8599;</a></p>`
    + `<script>window.__bad=3</script><img src="x" onerror="window.__bad=4"><iframe src="https://evil.example.com/"></iframe><a href="javascript:window.__bad=5">bad link</a><style>.gg-ball{display:none}</style><form><input name="q"><button>send</button></form><svg onload="window.__bad=6"><text>drawn</text></svg>`
    + `<table class="data" width="372" style="width:372px;table-layout:fixed"><thead><tr><th scope="col">FIELD</th><th scope="col">DATA VALUE</th></tr></thead><tbody>${rows15}</tbody></table><p>All the values are in the extended data.</p></div>`;
  const long = JSON.stringify({ note: 'x'.repeat(900), link: 'https://example.com/z' });
  const data = Array.from({ length: 200 }, (_, i) => `<Data name="${i === 8 ? 'A_very_long_name_of_a_field_that_goes_on_and_on_Row_' : 'Field_'}${i}"><value>${i % 2 ? '' : i === 4 ? 'https://drive.example.com/file/d/DEMO4' : i === 6 ? xe(long) : `VALUE ${i}`}</value></Data>`).join('');
  const NAME = 'DEMO_ROUTE_ONE_WITH_A_LONG_NAME_THAT_HAS_NO_SPACES_AT_ALL_IN_IT_AND_GOES_ON — 1,234.500 meters';
  const kml = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO BALLOON</name>`
    + `<Placemark><name>${NAME}</name><description>${xe(html)}</description><ExtendedData>${data}</ExtendedData><LineString><coordinates>125.6000,7.1000,0 125.6100,7.1100,0</coordinates></LineString></Placemark>`
    + `<Placemark><name>PLAIN</name><description>First line\nSecond line: see https://example.com/plain.</description><Point><coordinates>125.6200,7.1200,0</coordinates></Point></Placemark>`
    + `<Placemark><name>LITE</name><description>${xe('Tom &amp; Co <b>bold</b>\nsee https://example.com/lite')}</description><Point><coordinates>125.6210,7.1200,0</coordinates></Point></Placemark>`
    + `<Placemark><name>NO WORDS</name><description>${xe('<script>window.__bad=7</script><br><style>b{}</style>')}</description><Point><coordinates>125.6230,7.1200,0</coordinates></Point></Placemark>`
    + `<Placemark><name>ONLY DATA</name><ExtendedData><Data name="Owner"><value>DEMO</value></Data><Data name="Empty"><value></value></Data></ExtendedData><Point><coordinates>125.6220,7.1200,0</coordinates></Point></Placemark></Document></kml>`;
  await page.setInputFiles('#ggFile', { name: 'demo balloon.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(kml) }); await until(page, () => !document.getElementById('ggImpYes').hidden); await saved(page); await page.click('#ggImpYes'); await page.waitForTimeout(300);
  const it = (await G(page)).find((x) => x.type === 'line'); assert.equal(it.desc, html, 'the description is kept as the file wrote it'); assert.equal(it.data.length, 200);
  const where = () => page.evaluate(() => { const m = window.__polecam.map, c = m.getCenter(); return `${c.lat.toFixed(7)},${c.lng.toFixed(7)},${m.getZoom()}`; });
  const inMap = () => page.evaluate(() => { const p = document.querySelector('.leaflet-popup.gg-pop'), m = document.getElementById('map'); if (!p) return null; const a = p.getBoundingClientRect(), b = m.getBoundingClientRect(); const over = ['#gpsPill', '#legendBtn', '#ggBar', '.mapbtns', '#ggBtn'].filter((s) => { const e = document.querySelector(s), r = e && e.getBoundingClientRect(); return r && r.width > 0 && r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top; });
    return { in: !over.length && a.left >= b.left - 1 && a.top >= b.top - 1 && a.right <= b.right + 1 && a.bottom <= b.bottom + 1, over, x: a.left, y: a.top, r: a.right, b: a.bottom, w: a.width, h: a.height, mh: b.height, side: p.classList.contains('gg-side') }; });
  // 1. the path clicked on the map: the map does not move, the balloon is whole inside the map
  await view(page, 7.105, 125.605, 14); await page.waitForTimeout(300); let w0 = await where(), q = await xy(page, 7.105, 125.605);
  await page.mouse.click(q.x, q.y); await page.waitForTimeout(400);
  assert.equal(await page.textContent('.gg-ball .n'), NAME); assert.equal(await where(), w0, 'the map is where it was'); let b = await inMap(); assert.ok(b.in && b.h <= b.mh, `the balloon is inside the map: ${JSON.stringify(b)}`);
  assert.ok(await page.evaluate(() => { const n = document.querySelector('.gg-ball .n'), p = document.querySelector('.leaflet-popup.gg-pop .leaflet-popup-content-wrapper').getBoundingClientRect(), r = n.getBoundingClientRect(); return r.right <= p.right && n.scrollWidth <= n.clientWidth + 1; }), 'a long name wraps inside the balloon');
  // 2. the description: Google Earth's HTML shown as that, and nothing of it that could act
  const d = await page.evaluate(() => { const e = document.querySelector('.gg-ball .d'), a = e.querySelector('a'); const attrs = new Set(); e.querySelectorAll('*').forEach((x) => { for (const k of x.attributes) attrs.add(k.name); });
    return { html: e.classList.contains('html'), rows: e.querySelectorAll('table tr').length, head: e.querySelector('h3').textContent, bold: e.querySelector('p b').textContent, a: { href: a.getAttribute('href'), target: a.target, rel: a.rel, text: a.textContent }, links: e.querySelectorAll('a').length,
      gone: e.querySelectorAll('script, img, iframe, style, form, input, button, svg, text').length, attrs: [...attrs].sort(), text: e.textContent, bad: window.__bad === undefined, pos: getComputedStyle(e.firstElementChild).position, w: e.firstElementChild.getBoundingClientRect().width, bw: document.querySelector('.gg-ball .bd').getBoundingClientRect().width }; });
  assert.equal(d.html, true); assert.equal(d.rows, 16, 'its table'); assert.equal(d.head, 'DEMO_ROUTE_ONE — 1,234.500 meters'); assert.equal(d.bold, 'Note:');
  assert.deepEqual(d.a, { href: 'https://drive.example.com/drive/folders/DEMO', target: '_blank', rel: 'noopener noreferrer', text: 'Open Google Drive ↗' }); assert.equal(d.links, 1, 'a javascript: address is no link');
  assert.equal(d.gone, 0, 'no script, picture, frame, style, form or drawing'); assert.deepEqual(d.attrs, ['href', 'rel', 'target'], 'no style, class or on… of the file'); assert.equal(d.bad, true, 'nothing of the file ran');
  assert.ok(d.text.includes('bad link') && d.text.includes('[picture]') && !d.text.includes('window.__bad') && !d.text.includes('drawn') && !d.text.includes('send'), d.text.slice(0, 300)); assert.equal(d.pos, 'static'); assert.ok(d.w <= d.bw + 1, 'the file\'s own 400 px box is not kept');
  // dark words on white in the dark theme too
  assert.deepEqual(await page.evaluate(() => { const h = document.documentElement, was = h.dataset.theme; h.dataset.theme = 'dark'; const w = getComputedStyle(document.querySelector('.gg-pop .leaflet-popup-content-wrapper')), out = [w.backgroundColor, getComputedStyle(document.querySelector('.gg-ball .n')).color]; if (was === undefined) delete h.dataset.theme; else h.dataset.theme = was; return out; }), ['rgb(255, 255, 255)', 'rgb(19, 32, 51)']);
  await shot(page, '10-balloon');
  // 3. it scrolls: the name and the buttons stay, the wheel moves what is between and not the map
  const sc = () => page.evaluate(() => { const e = document.querySelector('.gg-ball .bd'), r = e.getBoundingClientRect(), bt = document.querySelector('.gg-ball [data-ggball="edit"]').getBoundingClientRect(), m = document.getElementById('map').getBoundingClientRect(); return { sh: e.scrollHeight, ch: e.clientHeight, top: e.scrollTop, cx: r.left + r.width / 2, cy: r.top + r.height / 2, edit: bt.bottom <= m.bottom && bt.top >= m.top && bt.height > 0 }; });
  let s = await sc(); assert.ok(s.sh > s.ch + 50 && s.top === 0 && s.edit, `more than fits, Edit in view: ${JSON.stringify(s)}`);
  await page.mouse.move(s.cx, s.cy); await page.mouse.wheel(0, 300); await page.waitForTimeout(400); s = await sc(); assert.ok(s.top >= Math.min(250, s.sh - s.ch - 1), `scrolled: ${JSON.stringify(s)}`); assert.equal(await where(), w0, 'the wheel over the balloon does not zoom the map');
  // 4. the extended data: one closed line under a description; opened: two columns that wrap, a field with no value not listed, an address opens, a long value cut
  assert.equal(await page.evaluate(() => document.querySelector('.gg-ball details.x').open), false); assert.equal(await page.textContent('.gg-ball details.x > summary'), 'Extended data · 100 fields');
  await page.click('.gg-ball details.x > summary'); await page.waitForTimeout(250);
  const x = await page.evaluate(() => { const t = document.querySelector('.gg-ball .x table'), tr = [...t.rows], cell = (k) => tr.find((r) => r.cells[0].textContent === k).cells[1], T = t.getBoundingClientRect().width, c4 = cell('Field_4').querySelector('a'), c6 = cell('Field_6'), k8 = tr.find((r) => r.cells[0].textContent.startsWith('A_very_long')).cells[0];
    return { rows: tr.length, kw: tr[0].cells[0].getBoundingClientRect().width / T, vw: tr[0].cells[1].getBoundingClientRect().width / T, over: t.scrollWidth <= t.parentElement.clientWidth + 1, a4: c4 && [c4.getAttribute('href'), c4.target, c4.rel], n6: c6.textContent.length, more: c6.querySelector('.gg-more').textContent, k8: k8.scrollWidth <= k8.clientWidth + 1, nt: document.querySelector('.gg-ball .nt').textContent }; });
  assert.equal(x.rows, 100); assert.ok(x.kw > 0.3 && x.kw < 0.45 && x.vw > 0.5 && x.over && x.k8, `two columns that wrap: ${JSON.stringify(x)}`); assert.deepEqual(x.a4, ['https://drive.example.com/file/d/DEMO4', '_blank', 'noopener noreferrer']);
  assert.ok(x.n6 < 420 && x.more === 'more'); assert.equal(x.nt, '100 fields with no value are not listed here (Edit shows them).');
  await page.evaluate(() => { const b = [...document.querySelectorAll('.gg-ball .gg-more')][0]; b.scrollIntoView({ block: 'center' }); }); await page.click('.gg-ball .gg-more');
  assert.deepEqual(await page.evaluate(() => { const b = document.querySelector('.gg-ball .gg-more'), td = b.parentElement; return [b.textContent, td.querySelector('span').textContent.length > 900, td.querySelector('a').getAttribute('href')]; }), ['less', true, 'https://example.com/z']);
  b = await inMap(); assert.ok(b.in, `opened, still inside the map: ${JSON.stringify(b)}`); assert.equal(await where(), w0); await shot(page, '10-balloon-fields');
  // 5. a link opens another tab; the app stays as it is
  await page.evaluate(() => { document.querySelector('.gg-ball .bd').scrollTop = 0; });
  const [tab] = await Promise.all([ctx.waitForEvent('page'), page.click('.gg-ball .d a')]); await tab.close(); assert.equal(await vis(page, '.gg-ball'), true); assert.equal(await where(), w0);
  // 6. an item near the map's top edge: the balloon goes beside it, inside the map; the map still does not move, the item stays seen
  await page.keyboard.press('Escape'); await until(page, () => !document.querySelector('.gg-ball'), null, 3);
  await page.evaluate(() => { const m = window.__polecam.map, p = m.latLngToContainerPoint([7.105, 125.605]); m.panBy([0, p.y - 40], { animate: false }); }); await page.waitForTimeout(300); w0 = await where(); q = await xy(page, 7.105, 125.605);
  await page.mouse.click(q.x, q.y); await page.waitForTimeout(400); b = await inMap(); assert.ok(b && b.in && b.side, `beside it, inside the map: ${JSON.stringify(b)}`); assert.equal(await where(), w0);
  assert.ok(q.x < b.x || q.x > b.r || q.y < b.y || q.y > b.b, 'the clicked place is not under the balloon'); assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.gg-pop .leaflet-popup-tip-container')).display), 'none'); await shot(page, '10-balloon-side');
  // Zoom to it: the map goes there (asked for), and the balloon is put again, inside the map
  await page.click('.gg-ball [data-ggball="zoom"]'); await page.waitForTimeout(400); b = await inMap(); assert.ok(b && b.in, JSON.stringify(b)); assert.notEqual(await where(), w0);
  // 7. a plain description keeps its lines and its address opens; a little HTML in a plain one; extended data alone: shown open
  await page.keyboard.press('Escape'); await page.click(`${rowSel('PLAIN')} .nm`); await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(() => { const e = document.querySelector('.gg-ball .d'), a = e.querySelector('a'); return [e.classList.contains('html'), getComputedStyle(e).whiteSpace, e.textContent, a.getAttribute('href'), a.target]; }), [false, 'pre-wrap', 'First line\nSecond line: see https://example.com/plain.', 'https://example.com/plain', '_blank']);
  b = await inMap(); assert.ok(b.in && !b.side, 'a small balloon above its pin, as before');
  await page.keyboard.press('Escape'); await page.click(`${rowSel('LITE')} .nm`); await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(() => { const e = document.querySelector('.gg-ball .d'); return [e.classList.contains('html'), e.textContent, e.querySelector('b').textContent, e.querySelector('a').getAttribute('href')]; }), [false, 'Tom & Co bold\nsee https://example.com/lite', 'bold', 'https://example.com/lite']);
  await page.keyboard.press('Escape'); await page.click(`${rowSel('ONLY DATA')} .nm`); await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(() => { const e = document.querySelector('.gg-ball'); return [!!e.querySelector('details'), !!e.querySelector('.d'), [...e.querySelectorAll('.x table td')].map((t) => t.textContent), e.querySelector('.nt').textContent]; }), [false, false, ['Owner', 'DEMO'], '1 field with no value is not listed here (Edit shows it).']);
  await page.keyboard.press('Escape'); await page.click(`${rowSel('NO WORDS')} .nm`); await page.waitForTimeout(300); assert.deepEqual(await page.evaluate(() => [!!document.querySelector('.gg-ball .d'), !!document.querySelector('.gg-ball .bd'), window.__bad === undefined]), [false, false, true], 'HTML with no words: no description, and none of it runs');
  // the window made smaller with a tall balloon open: it is put again, still inside the map
  await page.keyboard.press('Escape'); await view(page, 7.105, 125.605, 14); await page.waitForTimeout(300); q = await xy(page, 7.105, 125.605); await page.mouse.click(q.x, q.y); await page.waitForTimeout(300);
  await page.setViewportSize({ width: 1280, height: 640 }); await page.waitForTimeout(500); b = await inMap(); assert.ok(b && b.x >= 0 && b.y >= 56 && b.b <= 640 && !b.over.includes('#ggBar'), `after the window is sized: ${JSON.stringify(b)}`); await page.setViewportSize({ width: 1280, height: 900 }); await page.waitForTimeout(300);
  // 8. the KMZ made from it holds the description as it was read
  const out = await page.evaluate(() => window.__polecam.globe.kml()); const back = GC.kmlRead(out); assert.equal(back.items.find((i) => i.type === 'line').desc, html);
  assert.deepEqual(errors, []); await ctx.close();
});

// (beta 7.57) The owner, 14 Dec: a KMZ exported by G-eSAA holds its pins' photos in files/, and the Globe showed the word [picture] for each.
test('a picture in a balloon: the Globe\'s own key shows the picture it keeps; an http, a data: and a javascript: source still never load', async () => {
  const { ctx, page, errors } = await open(false); const asked = []; page.on('request', (r) => { if (!r.url().startsWith(base) && !r.url().startsWith('blob:')) asked.push(r.url()); });
  const jpg = Buffer.from(await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 160; c.height = 120; const g = c.getContext('2d'); g.fillStyle = '#c92a2a'; g.fillRect(0, 0, 160, 120); return c.toDataURL('image/jpeg', 0.8).split(',')[1]; }), 'base64');
  const desc = '<img src="files/DEMO-1.jpg" width="320" onload="window.__bad=1"/><br/><img src="http://p.example/a.jpg" onerror="window.__bad=2"/><img src="https://p.example/b.jpg"/><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" onload="window.__bad=3"/><img src="javascript:window.__bad=4"/><img src="blob:http://p.example/1"/><img src="file:///c:/x.jpg"/>Existing';
  const kmz = GC.makeZip([{ name: 'doc.kml', data: `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO PICTURES</name><Placemark><name>DEMO PIC 1</name><description><![CDATA[${desc}]]></description><Point><coordinates>125.6200,7.1200,0</coordinates></Point></Placemark></Document></kml>` }, { name: 'files/DEMO-1.jpg', data: new Uint8Array(jpg) }]);
  await page.click('#ggBtn'); await page.setInputFiles('#ggFile', { name: 'demo pictures.kmz', mimeType: 'application/vnd.google-earth.kmz', buffer: Buffer.from(kmz) }); await until(page, () => !document.getElementById('ggImpYes').hidden);
  await saved(page); await page.click('#ggImpYes'); await until(page, () => document.getElementById('ggImp').hidden && !window.GeGlobe.busy()); await page.waitForTimeout(300);
  const it = (await G(page)).find((x) => x.name === 'DEMO PIC 1'); assert.match(it.desc, /^<img src="gimg:[0-9a-f]{32}" width="320" onload="window\.__bad=1"\/><br\/><img src="http:\/\/p\.example\/a\.jpg"/, 'the photo of the KMZ has the Globe\'s own key; the rest is as it was written');
  await view(page, 7.12, 125.62, 16); await page.waitForTimeout(300); const q = await page.evaluate((id) => { const a = window.__polecam.globe.at(id), r = window.__polecam.map.getContainer().getBoundingClientRect(); return { x: r.left + a.x, y: r.top + a.y }; }, it.id);
  await page.mouse.click(q.x, q.y); await page.waitForTimeout(700);
  const d = await page.evaluate(() => { const e = document.querySelector('.gg-ball .d'), ims = [...e.querySelectorAll('img')]; return { ims: ims.map((im) => [im.src.split(':')[0], im.complete && im.naturalWidth, Math.round(im.getBoundingClientRect().width), [...im.attributes].map((k) => k.name).sort().join(' ')]), links: [...e.querySelectorAll('a')].map((a) => [a.getAttribute('href'), a.textContent, a.target, a.rel]), text: e.textContent, bad: window.__bad, all: [...document.querySelectorAll('img')].filter((im) => /^(https?:\/\/p\.example|data:image\/gif|javascript:|file:)/.test(im.getAttribute('src') || '')).length }; });
  assert.deepEqual(d.ims, [['blob', 160, 320, 'alt class draggable src style']], 'one picture: the one the Globe keeps, made by the Globe'); assert.equal(d.text, 'PicturePicture[picture][picture][picture][picture]Existing');
  assert.deepEqual(d.links, [['http://p.example/a.jpg', 'Picture', '_blank', 'noopener noreferrer'], ['https://p.example/b.jpg', 'Picture', '_blank', 'noopener noreferrer']], 'an address stays a link'); assert.equal(d.bad, undefined, 'nothing of the file ran'); assert.equal(d.all, 0);
  assert.deepEqual(asked.filter((u) => /p\.example/.test(u)), [], 'no address of the file was asked for');
  assert.deepEqual(errors, []); await ctx.close();
});

test('Copy, Cut and Paste in the right-click menus: a row, a folder, the empty Layers, an element on the map, several picked rows; a copy pasted again, a folder with all in it; cut rows faint, never into itself; a long description kept whole; kept after a reload', async () => {
  const { ctx, page, errors } = await open(false);
  await page.click('#ggBtn');
  const DESC = `${'Made-up words of a long note. '.repeat(299)}THE END OF IT.`.padEnd(9000, '.'); assert.equal(DESC.length, 9000);
  const pin = (n, i, more) => `<Placemark><name>${n}</name>${more || ''}<Point><coordinates>${(125.601 + i * 0.001).toFixed(4)},7.101,0</coordinates></Point></Placemark>`;
  const kml = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO CLIP</name><Folder><name>NORTH</name><open>1</open>${pin('N1', 0, `<description>${DESC}</description><ExtendedData><Data name="Owner"><value>DEMO OWNER</value></Data></ExtendedData>`)}${pin('N2', 1)}<Folder><name>INNER</name><open>1</open>${pin('I1', 2)}</Folder></Folder>`
    + `<Folder><name>SOUTH</name><open>1</open>${pin('S1', 3)}</Folder><Folder><name>EAST</name><open>1</open></Folder>${pin('T1', 4)}<Placemark><name>R1</name><LineString><coordinates>125.6000,7.1040,0 125.6060,7.1040,0</coordinates></LineString></Placemark></Document></kml>`;
  await page.setInputFiles('#ggFile', { name: 'demo clip.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(kml) }); await until(page, () => !document.getElementById('ggImpYes').hidden); await saved(page); await page.click('#ggImpYes'); await page.waitForTimeout(300);
  assert.equal(await tree(page), 'DEMO CLIP[NORTH[N1 N2 INNER[I1]] SOUTH[S1] EAST[] T1 R1]');
  const named = (n) => page.evaluate((nm) => window.__polecam.globe.G.items.filter((x) => x.name === nm).map((x) => ({ ...x })), n);
  const layMenu = async () => { await page.click('#ggLayT', { button: 'right' }); await page.waitForTimeout(80); };
  const cutRows = () => page.evaluate(() => [...document.querySelectorAll('#ggRows .gg-lrow.cut .nm')].map((b) => b.textContent));
  const sel = () => page.evaluate(() => { const g = window.__polecam.globe.G, it = g.items.find((x) => x.id === g.sel); return it ? it.name : null; });
  // 1. nothing copied yet: Copy and Cut, no Paste; the empty Layers: no Paste either
  await rowMenu(page, 'N1'); assert.deepEqual(await menu(page), ['Edit', 'Show on the map', 'Copy', 'Cut', 'Export this pin as KMZ', 'Delete']);
  await page.keyboard.press('Escape'); await layMenu(); assert.deepEqual(await menu(page), ['New folder', 'New pin', 'New path', 'New polygon', 'Import KMZ, KML or CSV…', 'Export KMZ', 'Back up the Globe', 'Restore the Globe from a backup…']); await page.keyboard.press('Escape');
  // 2. Copy a row; Paste on a folder: into it, a new item of its own with all it had (the 9,000 characters of its description too)
  await toasts(page); await rowMenu(page, 'N1'); await pick(page, 'Copy'); assert.ok((await toasts(page)).some((t) => t === 'Copied: 1 pin. Right-click where the copy goes, then Paste.'));
  assert.equal(await tree(page), 'DEMO CLIP[NORTH[N1 N2 INNER[I1]] SOUTH[S1] EAST[] T1 R1]', 'Copy alone changes nothing');
  await rowMenu(page, 'SOUTH'); assert.deepEqual(await menu(page), ['New folder', 'New pin', 'New path', 'New polygon', 'Copy', 'Cut', 'Paste', 'Import KMZ, KML or CSV…', 'Export this folder as KMZ', 'Edit: name, icon and style of all in it', 'Delete']);
  await shot(page, '11-paste-menu'); await pick(page, 'Paste'); assert.ok((await toasts(page)).some((t) => t === 'Pasted: 1 pin, into “SOUTH”.'));
  assert.equal(await tree(page), 'DEMO CLIP[NORTH[N1 N2 INNER[I1]] SOUTH[S1 N1] EAST[] T1 R1]'); assert.equal(await sel(page), 'N1', 'the pasted one is selected');
  let n1 = await named('N1'); assert.equal(n1.length, 2); assert.notEqual(n1[0].id, n1[1].id); assert.deepEqual([n1[1].lat, n1[1].lon, n1[1].icon, n1[1].color], [n1[0].lat, n1[0].lon, n1[0].icon, n1[0].color]);
  assert.equal(n1[0].desc, DESC, 'a description of 9,000 characters is kept whole'); assert.equal(n1[1].desc, DESC); assert.deepEqual(n1[1].data, [{ k: 'Owner', v: 'DEMO OWNER' }]);
  // 3. the same copy again: on an item, after it, in its folder; on the empty Layers, at the end of the list, in no folder
  await rowMenu(page, 'T1'); assert.deepEqual(await menu(page), ['Edit', 'Show on the map', 'Copy', 'Cut', 'Paste', 'Export this pin as KMZ', 'Delete']); await pick(page, 'Paste');
  assert.equal(await tree(page), 'DEMO CLIP[NORTH[N1 N2 INNER[I1]] SOUTH[S1 N1] EAST[] T1 N1 R1]');
  await layMenu(); assert.deepEqual(await menu(page), ['New folder', 'New pin', 'New path', 'New polygon', 'Paste', 'Import KMZ, KML or CSV…', 'Export KMZ', 'Back up the Globe', 'Restore the Globe from a backup…']); await pick(page, 'Paste');
  assert.equal(await tree(page), 'DEMO CLIP[NORTH[N1 N2 INNER[I1]] SOUTH[S1 N1] EAST[] T1 N1 R1] N1'); n1 = await named('N1'); assert.equal(new Set(n1.map((x) => x.id)).size, 4);
  // a copy is its own: changed, the one it was made from stays as it was
  await page.evaluate(() => { const L = window.__polecam.globe.G.items.filter((x) => x.name === 'N1'); L[3].data.push({ k: 'More', v: 'x' }); L[3].lat += 0.0005; });
  n1 = await named('N1'); assert.equal(n1[0].data.length, 1); assert.equal(n1[3].data.length, 2); assert.notEqual(n1[0].lat, n1[3].lat);
  // 4. an element on the map: its menu has them too; a path copied there, pasted on a pin of the map (after it)
  await view(page, 7.1025, 125.603, 16); await page.waitForTimeout(400);
  await tap(page, 7.104, 125.603, { right: true }); assert.deepEqual(await menu(page), ['Edit', 'Show on the map', 'Continue from its start', 'Continue from its end', 'Copy', 'Cut', 'Paste', 'Export this path as KMZ', 'Delete']);
  await shot(page, '11-map-menu'); await pick(page, 'Copy'); assert.ok((await toasts(page)).some((t) => /^Copied: 1 path\./.test(t)));
  { const p = await xy(page, 7.101, 125.605); await page.mouse.click(p.x, p.y - 8, { button: 'right' }); await page.waitForTimeout(120); } assert.equal(await page.textContent('#ggCtx .h'), 'T1'); await pick(page, 'Paste');
  assert.equal(await tree(page), 'DEMO CLIP[NORTH[N1 N2 INNER[I1]] SOUTH[S1 N1] EAST[] T1 R1 N1 R1] N1'); { const r = await named('R1'); assert.equal(r.length, 2); assert.deepEqual(r[0].pts, r[1].pts); assert.notEqual(r[0].id, r[1].id); }
  // 5. several picked rows, one of them right-clicked: they stay picked, Copy and Cut take them all; cut rows are faint; Esc lets them go
  await page.click(`${rowSel('S1')} .nm`); await page.keyboard.press('Escape'); await page.click(`${rowSel('N2')} .nm`, { modifiers: ['Control'] });
  await rowMenu(page, 'N2'); assert.deepEqual(await menu(page), ['Copy', 'Cut', 'Paste']); assert.equal(await page.textContent('#ggCtx .h'), '2 rows picked'); assert.equal(await page.evaluate(() => window.__polecam.globe.G.multi.size), 2);
  await pick(page, 'Cut'); assert.ok((await toasts(page)).some((t) => t === 'Cut: 2 items. Right-click where they go, then Paste.')); assert.deepEqual(await cutRows(), ['N2', 'S1']); await shot(page, '11-cut');
  assert.equal(await page.evaluate(() => { const r = document.querySelector('#ggRows .gg-lrow.cut .nm'); return +getComputedStyle(r).opacity < 0.6; }), true, 'cut rows are faint');
  await page.keyboard.press('Escape'); assert.deepEqual(await cutRows(), []); assert.ok((await toasts(page)).some((t) => /The cut was let go/.test(t)));
  await rowMenu(page, 'EAST'); assert.ok(!(await menu(page)).includes('Paste'), 'nothing to paste after Esc'); await page.keyboard.press('Escape');
  // cut again and pasted into a folder: those very items go there, once
  await page.click(`${rowSel('S1')} .nm`); await page.keyboard.press('Escape'); await page.click(`${rowSel('N2')} .nm`, { modifiers: ['Control'] }); const ids0 = (await G(page)).filter((x) => x.name === 'N2' || x.name === 'S1').map((x) => x.id).sort();
  await rowMenu(page, 'S1'); await pick(page, 'Cut'); await rowMenu(page, 'EAST'); await pick(page, 'Paste'); assert.ok((await toasts(page)).some((t) => t === 'Moved: 2 items, into “EAST”.'));
  assert.equal(await tree(page), 'DEMO CLIP[NORTH[N1 INNER[I1]] SOUTH[N1] EAST[N2 S1] T1 R1 N1 R1] N1'); assert.deepEqual((await G(page)).filter((x) => x.name === 'N2' || x.name === 'S1').map((x) => x.id).sort(), ids0, 'the same items, not copies');
  assert.deepEqual(await cutRows(), []); await rowMenu(page, 'T1'); assert.ok(!(await menu(page)).includes('Paste'), 'a cut is pasted once'); await page.keyboard.press('Escape');
  // 6. a cut folder: what is in it is faint too; never into itself (said, still cut); pasted where it was cut: nothing moves
  await rowMenu(page, 'NORTH'); await pick(page, 'Cut'); assert.ok((await toasts(page)).some((t) => t === 'Cut: 1 folder and the 3 items in it. Right-click where it goes, then Paste.')); assert.equal((await cutRows()).length, 4);
  await rowMenu(page, 'INNER'); await pick(page, 'Paste'); assert.ok((await toasts(page)).some((t) => /a folder cannot be put into itself/.test(t))); assert.equal(await tree(page), 'DEMO CLIP[NORTH[N1 INNER[I1]] SOUTH[N1] EAST[N2 S1] T1 R1 N1 R1] N1'); assert.equal((await cutRows()).length, 4);
  await rowMenu(page, 'NORTH'); await pick(page, 'Paste'); assert.ok((await toasts(page)).some((t) => /Nothing was moved/.test(t))); assert.deepEqual(await cutRows(), []); assert.equal(await tree(page), 'DEMO CLIP[NORTH[N1 INNER[I1]] SOUTH[N1] EAST[N2 S1] T1 R1 N1 R1] N1');
  await rowMenu(page, 'NORTH'); await pick(page, 'Cut'); await rowMenu(page, 'EAST'); await pick(page, 'Paste'); assert.equal(await tree(page), 'DEMO CLIP[SOUTH[N1] EAST[N2 S1 NORTH[N1 INNER[I1]]] T1 R1 N1 R1] N1');
  // 7. a folder copied with all that is in it, pasted into another folder: every one a new item, in the same order
  const before = await G(page); await rowMenu(page, 'EAST'); await pick(page, 'Copy'); assert.ok((await toasts(page)).some((t) => t === 'Copied: 1 folder and the 6 items in it. Right-click where the copy goes, then Paste.'));
  await rowMenu(page, 'SOUTH'); await pick(page, 'Paste'); assert.ok((await toasts(page)).some((t) => t === 'Pasted: 1 folder and the 6 items in it, into “SOUTH”.'));
  assert.equal(await tree(page), 'DEMO CLIP[SOUTH[N1 EAST[N2 S1 NORTH[N1 INNER[I1]]]] EAST[N2 S1 NORTH[N1 INNER[I1]]] T1 R1 N1 R1] N1');
  const now = await G(page); assert.equal(now.length, before.length + 7); assert.equal(new Set(now.map((x) => x.id)).size, now.length, 'every id is its own'); assert.ok(now.every((x) => x.parent == null || now.some((f) => f.id === x.parent && f.type === 'folder')));
  assert.deepEqual(now.filter((x) => before.some((b) => b.id === x.id)).map((x) => JSON.stringify(x)).sort(), before.map((x) => JSON.stringify(x)).sort(), 'what was copied is as it was');
  { const d = await onMap(page); assert.ok(d.pins + d.vecs >= 6, 'the copies are on the map'); }
  // 8. nothing of it in the app log but how many
  await page.waitForTimeout(1700); const log = await page.evaluate(() => localStorage.getItem('polecam.log') || '');
  assert.ok(/globe\.copy/.test(log) && /globe\.paste/.test(log) && /globe\.move/.test(log), 'the log has the steps'); assert.ok(!/7\.10\d|125\.6\d|DEMO CLIP|DEMO OWNER|NORTH|SOUTH|EAST|INNER|Made-up words/.test(log), 'and no place, no name, no description');
  // 9. kept after a reload, the order too; what was copied is not kept
  await page.evaluate(() => window.__polecam.globe.saveNow()); await page.reload(); await boot(page);
  assert.equal(await tree(page), 'DEMO CLIP[SOUTH[N1 EAST[N2 S1 NORTH[N1 INNER[I1]]]] EAST[N2 S1 NORTH[N1 INNER[I1]]] T1 R1 N1 R1] N1'); n1 = await named('N1'); assert.equal(n1.length, 5); assert.ok(n1.every((x) => x.desc === DESC), 'the long description after a reload');
  await rowMenu(page, 'T1'); assert.deepEqual(await menu(page), ['Edit', 'Show on the map', 'Copy', 'Cut', 'Export this pin as KMZ', 'Delete']); await page.keyboard.press('Escape');
  assert.deepEqual(errors, []); await ctx.close();
});
