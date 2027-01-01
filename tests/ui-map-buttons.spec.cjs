/* (B4, interface fixes) The map buttons icons only, Find on the top bar, the Drawing button only where it applies.
   Run: node --test tests/ui-map-buttons.spec.cjs (or python3 tests/run_all.py --only ui-map-buttons).
   A phone (390 x 844) with made-up projects: an As-plan survey, an Audit survey, a PAT, a defect cleanup and a FAT, each with a pole:
   - As-plan: #drawBtn reads "Drawing" and opens the Drawing; #findBtn (the magnifier on the top bar, aria-label and title "Find") opens Find.
   - Audit, PAT, cleanup, FAT: #drawBtn does not show (it never says Find), its place stays empty so Capture and the others do not move;
     #findBtn opens Find.
   - No project open: neither shows; the project button still opens Projects.
   - .mapbtns: no button shows any text (icons only, as since beta 7.12); each has an aria-label and a title.
     (beta 7.64, added on purpose) The round gallery button (#sumIcon) passes the same check: no words (only the count on its badge, #sumCount),
     an aria-label and a title.
   - 360 x 640 with the text size at its largest (1.45): the top bar does not overflow; Find stays on the screen.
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
const USER = { name: 'Rico Bautista', mobile: '09170000005', email: 'rico@demo-telco.example', company: 'DEMO TELCO' };
const T0 = '2026-11-01T08:00:00.000Z';
const P = { plan: 'DEMO PLAN B4', audit: 'DEMO AUDIT B4', pat: 'DEMO PAT B4', cl: 'DEMO CLEANUP B4', fat: 'DEMO FAT B4' };
const META = { [P.plan]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [] }, [P.audit]: { mode: 'survey', purpose: 'Audit', contractor: 'DEMO CONTRACTOR', links: [] },
  [P.pat]: { mode: 'acceptance', stage: 'PAT', contractor: 'DEMO CONTRACTOR', site: 'DEMO SITE' }, [P.cl]: { mode: 'acceptance', stage: 'Cleanup', fromPat: P.pat, contractor: 'DEMO CONTRACTOR', site: 'DEMO SITE' },
  [P.fat]: { mode: 'acceptance', stage: 'FAT', contractor: 'DEMO CONTRACTOR', site: 'DEMO SITE' } };
const sv = (id, project, poleId, lat, lon) => ({ id, project, element: 'Pole', poleId, poleType: 'Concrete', status: 'Existing', lat, lon, created: T0, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric' } });
const acc = (id, project, poleId, lat, lon) => ({ id, project, kind: 'acceptance', element: 'Pole', poleId, poleType: 'Concrete', lat, lon, created: T0, updated: T0, takenAt: T0, by: USER.name, photos: [], details: [],
  defs: [{ id: `d-${id}`, cat: 'Pole', item: 'Leaning pole', sev: 'Minor', notes: '', pid: null, status: 'Open', stage: 'PAT', foundAt: T0, foundBy: USER.name, remarks: '' }] });
const RECS = [sv('a1', P.plan, 'CC-7401', 7.10465, 125.6010), sv('a2', P.plan, 'CC-7402', 7.10475, 125.6014), sv('b1', P.audit, 'CC-7411', 7.10565, 125.6110),
  acc('c1', P.pat, 'CC-7421', 7.10665, 125.6210), acc('e1', P.cl, 'CC-7431', 7.10765, 125.6310), acc('f1', P.fat, 'CC-7441', 7.10865, 125.6410)];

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
  await page.evaluate(async ({ RECS, USER, P, META }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: Object.values(P), project: P.plan, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, meta: META }));
  }, { RECS, USER, P, META });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

async function closeAll() { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => [...document.querySelectorAll('section.sheet')].some((s) => !s.hidden)))) return; await page.goBack(); await page.waitForTimeout(250); } }
async function use(name) { await closeAll(); await page.evaluate((n) => { const pc = window.__polecam; pc.S.project = n; pc.persist(); pc.renderPoles(); }, name); await page.waitForTimeout(500); }
const x = (sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return Math.round(r.left); }, sel);
async function findOpens() {
  await page.click('#findBtn'); await page.waitForSelector('#find:not([hidden])', { timeout: 5000 });
  assert.ok(await page.isVisible('#findQ'), 'Find opens'); await closeAll();
}

test('As-plan: #drawBtn reads Drawing and opens the Drawing; Find on the top bar opens Find', async () => {
  await use(P.plan);
  assert.ok(await page.isVisible('#drawBtn')); assert.equal(await page.textContent('#drawLbl'), 'Drawing');
  assert.deepEqual(await page.evaluate(() => { const b = document.getElementById('findBtn'); return { label: b.getAttribute('aria-label'), title: b.title, icon: b.querySelector('use').getAttribute('href'), text: b.textContent.trim(), bar: b.parentNode.id }; }),
    { label: 'Find', title: 'Find', icon: '#i-find', text: '', bar: 'topbar' });
  assert.ok(await page.isVisible('#findBtn'), 'Find on the top bar');
  await findOpens();
  await page.click('#drawBtn'); await page.waitForSelector('#drawing:not([hidden])', { timeout: 20000 });
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); }); await closeAll();
});

test('Audit, PAT, cleanup and FAT: no Drawing button (its place kept), Find on the top bar opens Find', async () => {
  await use(P.plan); const cap0 = await x('#captureBtn'), exp0 = await x('#exportBtn');
  for (const n of [P.audit, P.pat, P.cl, P.fat]) {
    await use(n);
    assert.equal(await page.isVisible('#drawBtn'), false, `${n}: no Drawing button`);
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('drawBtn')).visibility), 'hidden', `${n}: it never says Find on a phone`);
    assert.equal(await x('#captureBtn'), cap0, `${n}: Capture in its place`); assert.equal(await x('#exportBtn'), exp0, `${n}: Export in its place`);
    assert.ok(await page.isVisible('#findBtn'), `${n}: Find on the top bar`);
    await findOpens();
  }
});

test('no project open: neither shows; the project button opens Projects', async () => {
  await use('');
  assert.equal(await page.isVisible('#drawBtn'), false); assert.equal(await page.isVisible('#findBtn'), false);
  await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])', { timeout: 5000 }); await closeAll();
  await use(P.plan);
});

test('.mapbtns: icons only, each with an aria-label and a title', async () => {
  const B = await page.evaluate(() => [...document.querySelectorAll('.mapbtns > button')].map((b) => ({ id: b.id, label: b.getAttribute('aria-label') || '', title: b.title || '',
    text: [...b.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && !['svg', 'I'].includes(n.nodeName) && n.nodeName.toLowerCase() !== 'svg')).map((n) => n.textContent).join('').trim(), shown: !b.hidden && b.getClientRects().length > 0 })));
  assert.ok(B.length >= 9, B.map((b) => b.id).join());
  for (const b of B) {
    assert.ok(b.label, `${b.id} has an aria-label`); assert.ok(b.title, `${b.id} has a title`);
    assert.equal(b.text, '', `${b.id} shows no text`);
  }
  assert.ok(B.filter((b) => b.shown).length >= 4, 'the map buttons show');
  const G = await page.evaluate(() => { const g = document.getElementById('sumIcon'), c = document.getElementById('sumCount'); // ((beta 7.64) the round gallery button: its badge is the count, no words)
    return { label: g.getAttribute('aria-label') || '', title: g.title || '', count: c.textContent, shown: g.getClientRects().length > 0,
      text: [...g.childNodes].filter((n) => n !== c && (n.nodeType === 3 || (n.nodeType === 1 && n.nodeName.toLowerCase() !== 'svg'))).map((n) => n.textContent).join('').trim() }; });
  assert.ok(G.shown, 'the round gallery button shows'); assert.ok(G.label, '#sumIcon has an aria-label'); assert.ok(G.title, '#sumIcon has a title');
  assert.equal(G.text, '', '#sumIcon shows no text'); assert.match(G.count, /^(\d{1,2}|99\+)?$/, '#sumCount is only the count');
});

test('360 x 640, text size 1.45: the top bar does not overflow, Find stays on the screen', async () => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.evaluate(() => { const pc = window.__polecam; pc.S.textScale = 1.45; pc.persist(); document.documentElement.style.setProperty('--fs', '1.45'); pc.renderPoles(); });
  await page.waitForTimeout(500);
  const t = await page.evaluate(() => { const bar = document.getElementById('topbar'), r = bar.getBoundingClientRect(), f = document.getElementById('findBtn').getBoundingClientRect();
    return { over: bar.scrollWidth - bar.clientWidth, right: Math.max(...[...bar.children].filter((c) => c.getClientRects().length).map((c) => c.getBoundingClientRect().right)), w: innerWidth, find: [f.left, f.right, f.width], top: r.top, h: r.height }; });
  assert.ok(t.over <= 0, `no overflow: ${JSON.stringify(t)}`); assert.ok(t.right <= t.w + 0.5, `inside the screen: ${JSON.stringify(t)}`);
  assert.ok(t.find[0] >= 0 && t.find[1] <= t.w && t.find[2] >= 44, `Find on the screen, 44 px: ${JSON.stringify(t)}`);
  await findOpens();
  assert.deepEqual(errors, [], 'no page errors');
});
