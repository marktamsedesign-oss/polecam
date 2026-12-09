/* (2.45.45, offline) The owner: "check if the app works perfectly fine on offline mode provided each user downloaded an offline map … the app should
   be able to work as per last version loaded"; a phone sent showing "G-eSAA v2.15.0" over an empty map. Found: the website's offline copy took
   each file from the internet first and kept it one by one, so on a weak signal after an update the page of one version ran the code of another
   (and was kept so for offline): the app did not start, and the page's placeholders showed. And with signal bars but no data the map stayed
   empty (the offline map only when the phone said it was offline).
   - the start check: an app.js that stops, or does not come, is said (the reason, Try again, Open anyway), never the empty placeholders;
   - signal bars but no data (requests never answered), or nothing answering: the offline map by itself where a map pack covers the place;
   - the website: one whole version at a time. A later version that came in part on a weak signal: nothing of it kept, the page and code still
     one version, offline too; with a good signal: downloaded whole, waits, said, taken at the next start; a download of two releases mixed
     (the site changing while it came): not kept.
   Run: node --test tests/offline.spec.cjs (or python3 tests/run_all.py --only offline). The map pack: tests/regression/fixtures/maps (made for
   tests); the project and names made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const PACK = path.join(__dirname, 'regression', 'fixtures', 'maps', 'davao_watusi_test.pmtiles'), LL = [7.1030, 125.6170];
const SW0 = fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), APP0 = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const VER = /const APP_VER = '([\d.]+)'/.exec(APP0)[1], NEXT = VER.replace(/\d+$/, (d) => String(+d + 50)); // (a made-up later version)
/** The site as served: the repository; or (next) a later version (sw.js and app.js with its number); fail: paths whose connection drops; old: app.js of now under next's sw.js. */
const site = { next: false, fail: new Set(), oldApp: false };
let server, browser, base, TMP;
before(async () => {
  TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'gesaa-offline-'));
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (site.fail.has(rel)) { req.socket.destroy(); return; }
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm' };
      let body = await fsp.readFile(file);
      if (site.next && rel === '/sw.js') body = SW0.replace(`polecam-v${VER}`, `polecam-v${NEXT}`);
      if (site.next && rel === '/app.js' && !site.oldApp) body = APP0.replace(`const APP_VER = '${VER}'`, `const APP_VER = '${NEXT}'`);
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding' }); res.end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); fs.rmSync(TMP, { recursive: true, force: true }); });

const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const INIT = `(() => {
  try { const k = 'polecam.settings'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ projects: ['DEMO OFFLINE'], project: 'DEMO OFFLINE', sampleDone: true, saveCheck: false, zone: 51,
    user: ${JSON.stringify(USER)}, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, tutDone: true, meta: { 'DEMO OFFLINE': { mode: 'survey', purpose: 'As-plan' } } }));
    localStorage.removeItem('polecam.draft'); } catch (e) {}
  window.__toasts = []; document.addEventListener('DOMContentLoaded', () => { const t = document.getElementById('toast'); if (t) new MutationObserver(() => { const s = (t.textContent || '').trim(); if (s && window.__toasts[window.__toasts.length - 1] !== s) window.__toasts.push(s); }).observe(t, { childList: true, subtree: true, characterData: true }); });
})();`;
/** A phone (sw: the website's offline copy used, else blocked as in the APK); outside requests refused, or (net.hang) never answered. */
async function phone(name, sw, net) {
  const ctx = await chromium.launchPersistentContext(path.join(TMP, name), { headless: true, executablePath: process.env.CHROME_PATH || undefined, viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: sw ? 'allow' : 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (net && net.hang) { setTimeout(() => r.abort('timedout').catch(() => {}), 30000); return; } return r.abort('internetdisconnected'); });
  await ctx.addInitScript(INIT);
  const page = ctx.pages()[0] || await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  return { ctx, page, errors };
}
async function ready(page, ms) {
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && !!window.__polecam.S, null, { timeout: ms || 60000 });
  await page.waitForTimeout(1200); await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); document.querySelectorAll('section.sheet').forEach((s) => { s.hidden = true; }); });
}
const st = (page) => page.evaluate(async () => { const S = window.__polecam && window.__polecam.S, tp = document.querySelector('#map .leaflet-tile-pane'), reg = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration() : null;
  return { brand: (document.getElementById('brandVer') || {}).textContent || '', up: !!window.__gesaaUp, fail: !!document.getElementById('startFail'), base: S && S.base, tiles: tp ? tp.querySelectorAll('.leaflet-tile-loaded').length : -1, toasts: (window.__toasts || []).slice(-4),
    ctl: !!(navigator.serviceWorker && navigator.serviceWorker.controller), waiting: !!(reg && reg.waiting), installing: !!(reg && reg.installing), caches: self.caches ? await caches.keys() : [] }; });
async function until(page, ok, ms, what) { let s = null; for (let i = 0; i < (ms || 60000) / 500; i++) { s = await st(page); if (ok(s)) return s; await page.waitForTimeout(500); } throw new Error(`${what || 'not reached'}: ${JSON.stringify(s)}`); }
const cacheVer = (page) => page.evaluate(async () => { const o = {}; for (const k of await caches.keys()) { const r = await (await caches.open(k)).match('app.js'); o[k] = r ? (/const APP_VER = '([\d.]+)'/.exec(await r.text()) || [])[1] : null; } return o; });
async function addPack(page) {
  await page.evaluate(() => document.getElementById('offlineBtn').click()); await page.waitForTimeout(800);
  await page.setInputFiles('#packFileInput', PACK); await page.waitForTimeout(2000);
  for (let i = 0; i < 60 && (await page.evaluate(() => !document.getElementById('busy').hidden)); i++) await page.waitForTimeout(500);
  await page.evaluate(([la, lo]) => { document.querySelectorAll('section.sheet').forEach((s) => { s.hidden = true; }); window.__polecam.map.invalidateSize(); window.__polecam.map.setView([la, lo], 16, { animate: false }); }, LL);
  await page.waitForTimeout(800);
}

test('the start check: an app.js that stops at once, or that does not come, is said (the reason, Try again, Open anyway), never the page\'s empty placeholders', async () => {
  const { ctx, page } = await phone('guard', false);
  await page.route('**/app.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: "(() => { document.getElementById('noSuchThing').addEventListener('click', () => {}); window.__gesaaUp = true; })();" }));
  await page.goto(base + 'index.html');
  const g = await page.waitForFunction(() => { const d = document.getElementById('startFail'); return d && { t: d.innerText, retry: !!document.getElementById('startFailRetry'), open: !!document.getElementById('startFailOpen'), brand: document.getElementById('brandVer').textContent }; }, null, { timeout: 15000 }).then((h) => h.jsonValue());
  assert.match(g.t, /^G-eSAA did not start/); assert.match(g.t, /safe on this phone/); assert.match(g.t, /Reason \(for the admin\): .*noSuchThing|Reason \(for the admin\): .*null/); assert.ok(g.retry && g.open, 'Try again, Open anyway'); assert.equal(g.brand, '', 'no version placeholder');
  await page.click('#startFailOpen'); assert.equal(await page.evaluate(() => !!document.getElementById('startFail')), false, 'Open anyway: gone');
  await page.unroute('**/app.js'); await page.route('**/app.js', (r) => r.abort('connectionreset'));
  await page.reload(); const t = await page.waitForFunction(() => { const d = document.getElementById('startFail'); return d && d.innerText; }, null, { timeout: 15000 }).then((h) => h.jsonValue());
  assert.match(t, /could not load app\.js/);
  await page.unroute('**/app.js'); await page.reload(); await ready(page);
  const s = await st(page); assert.ok(s.up && !s.fail, `started: nothing said ${JSON.stringify(s)}`); assert.equal(s.brand, `v${VER}`);
  await ctx.close();
});

test('signal bars but no data (requests never answered), or nothing answering: the offline map by itself where a map pack covers the place', async () => {
  for (const hang of [true, false]) {
    const net = { hang: false }, { ctx, page, errors } = await phone(`map-${hang}`, false, net);
    await page.goto(base + 'index.html'); await ready(page); await addPack(page);
    await page.evaluate(() => { window.__polecam.S.base = 'street'; window.__polecam.persist(); }); net.hang = hang;
    await page.reload(); await ready(page); const t0 = Date.now();
    const s = await until(page, (x) => x.base === 'offline' && x.tiles > 0, 20000, `${hang ? 'no data' : 'refused'}: the offline map`);
    assert.equal(await page.evaluate(() => navigator.onLine), true, 'the phone says it is online');
    assert.ok(Date.now() - t0 < 15000, `${hang ? 'no data' : 'refused'}: within the street map's wait (${Date.now() - t0} ms)`);
    assert.ok(s.toasts.some((x) => /The online map is not coming — showing the offline map \(davao watusi test\)/.test(x)), `said ${JSON.stringify(s.toasts)}`);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('the website version: one whole version at a time (a later one that came in part is not kept, nor one of two releases mixed; a whole one waits, is said, and is taken at the next start), offline too', async () => {
  site.next = false; site.fail = new Set(); site.oldApp = false;
  const { ctx, page, errors } = await phone('web', true);
  try {
    await page.goto(base + 'index.html'); await ready(page); await until(page, (x) => x.ctl && x.caches.length === 1, 60000, 'the offline copy');
    // a later version pushed; opened on a weak signal (index.html does not come)
    site.next = true; site.fail = new Set(['/index.html']);
    await page.reload(); await ready(page); await page.waitForTimeout(4000); let s = await st(page);
    assert.ok(s.up && !s.fail && s.brand === `v${VER}` && !s.waiting, `the page and code still one version ${JSON.stringify(s)}`); const V = await cacheVer(page); assert.deepEqual(Object.values(V).filter(Boolean), [VER], `nothing of the later version kept (a copy it began stays empty until the next version is taken) ${JSON.stringify(V)}`);
    await ctx.setOffline(true); await page.reload(); await ready(page); s = await st(page); assert.ok(s.up && s.brand === `v${VER}`, `offline: opens ${JSON.stringify(s)}`); await ctx.setOffline(false);
    // two releases mixed (app.js of now under the later sw.js): not kept
    site.fail = new Set(); site.oldApp = true; await page.reload(); await ready(page); await page.waitForTimeout(6000); s = await st(page);
    assert.ok(!s.waiting && !s.installing && s.brand === `v${VER}`, `a mixed download not kept ${JSON.stringify(s)}`);
    // a good signal: downloaded whole, waits (not under the open page), said
    site.oldApp = false; await page.reload(); await ready(page);
    s = await until(page, (x) => x.waiting, 90000, 'the later version waiting'); assert.equal(s.brand, `v${VER}`, 'the open page stays as it is');
    s = await until(page, (x) => x.toasts.some((t) => /A new version of G-eSAA is ready/.test(t)), 10000, 'said');
    // the next start: taken at once, one copy kept; offline: the later version
    await page.reload(); await page.waitForTimeout(2500); await ready(page);
    s = await until(page, (x) => x.brand === `v${NEXT}` && !x.waiting && x.caches.length === 1, 30000, 'taken at the next start');
    await ctx.setOffline(true); await page.reload(); await ready(page); s = await st(page); assert.ok(s.up && s.brand === `v${NEXT}`, `offline: the later version ${JSON.stringify(s)}`);
    assert.deepEqual(errors, []);
  } finally { site.next = false; site.fail = new Set(); site.oldApp = false; await ctx.close(); }
});
