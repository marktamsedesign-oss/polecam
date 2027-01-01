/* (B7, interface fixes) Text size and tap targets on the field screens.
   Run: node --test tests/ui-text-size.spec.cjs (or python3 tests/run_all.py --only ui-text-size).
   - A fresh install (nothing saved) starts at Normal (1.0), labelled "Normal (default)"; Small is still a choice. A phone with 0.9 saved keeps
     0.9; a phone updated from an earlier version (settings kept, no size chosen) keeps the Small it showed (0.9).
   - At the default size on a phone (390 x 844), on the field screens (the map's top bar, buttons, strip and bottom bar in a survey, a PAT and
     a cleanup; Projects, with a folder (beta 7.57) too; New project, empty and with its errors; the profile, on first use and from Settings; Records; Find; a record's
     defects with the defect panel open; the visit card, with More open): no visible text computes under 13px and no visible button, .btn,
     .chip or select is under 44px tall. Exceptions, each with its reason (EXCEPT below): the map's credits line (the map library's own, as
     the map draws it), text for screen readers only (.sr, 1px), and the vendor and the representative on New project (read-only, shown as
     plain text, not a control).
   - At 360 x 640 with the text size at 1.45, the same screens do not overflow sideways.
   - (the Outdoor look) Settings › Theme › Outdoor (bright sun): the page stays Light (data-theme="light") with data-look="outdoor": a pure white
     page and panels, black text, the edges of buttons, chips and fields 2px and dark; kept, and on the page from its first frame after a reload;
     Light again takes it away.
   - (beta 7.66: changed on purpose) At the largest size (1.45, 360 x 740), 44px or more tall and on the screen (a tick: 24px or more, in a row
     44px or more): New project's territory chips, its Task tiles and Type row; the Projects tree's ticks, Map, ⋯ and each task's buttons; Add a
     task's seven tiles; and on a computer (1366 x 768) the Globe's Layers heading tick, 24px or more.
   - (beta 7.66, the New project form: changed on purpose) New project is measured empty (the territory chips and the project details), with
     the territory and project errors, with a Survey (the Task tiles and the Type row) and as a PAT with its errors; the Location joins the vendor
     and the representative as read-only plain text ("On the form").
   - (beta 7.64, gallery button: changed on purpose) On a phone the strip shows no words: its round button (#sumIcon) opens Records and the next
     step is at their top, so the walk opens Records and runs the cleanup's step through it (openRecords, runStep: tests/regression/_app.cjs); the
     map's measures include the round button and its number. At the largest size (1.45, 360 x 740): the round button is 44px or more, on the
     screen and over no map button, its number whole and readable; the step button at the top of the records is 44px or more, and so are
     Records' List and Photos tabs (B2), whole and on the screen.
   No page errors. Uses isolated browser profiles and a local HTTP server on a free port; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const { runStep, openRecords } = require('./regression/_app.cjs'); // (beta 7.64) on a phone: the round button

const root = path.resolve(__dirname, '..', 'app');
let server, browser, base;
const errors = [];
const USER = { name: 'Lea Ramos', mobile: '09170000008', email: 'lea@demo-telco.example', company: 'DEMO TELCO' };
const T0 = '2026-11-01T08:00:00.000Z';
const P = { plan: 'DEMO PLAN B7', pat: 'DEMO PAT B7', cl: 'DEMO CLEANUP B7' };
const LA = 7.10465, LO = 125.601, DD = 0.00036;
const sv = (id, el, poleId, k) => ({ id, project: P.plan, element: el, poleId, poleType: el === 'Pole' ? 'Concrete' : undefined, status: 'Existing', lat: LA, lon: LO + k * DD, created: T0, updated: T0, takenAt: T0, by: USER.name, boq: {} });
const def = () => ({ id: `d-${Math.random().toString(36).slice(2, 8)}`, cat: 'Pole', item: 'Leaning pole', sev: 'Minor', notes: '', status: 'Open', stage: 'PAT', foundAt: T0, foundBy: USER.name, remarks: '' });
const acc = (id, project, poleId, k) => ({ id, project, kind: 'acceptance', element: 'Pole', poleId, poleType: 'Concrete', lat: LA + 0.002, lon: LO + k * DD, created: T0, updated: T0, takenAt: T0, by: USER.name, photos: [], details: [], defs: [def()] });
const RECS = [sv('p1', 'Pole', 'CC-7701', 0), sv('p2', 'Pole', 'CC-7702', 1), sv('p3', 'Pole', 'CC-7703', 2), acc('a1', P.pat, 'CC-7711', 0), acc('a2', P.cl, 'CC-7721', 1)];
const META = { [P.plan]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO TELCO', links: [['p1', 'p2', 'F12']] }, [P.pat]: { mode: 'acceptance', stage: 'PAT', site: 'DEMO SITE', contractor: 'DEMO TELCO' },
  [P.cl]: { mode: 'acceptance', stage: 'Cleanup', fromPat: P.pat } };
const SETTINGS = { projects: Object.values(P), project: P.plan, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, meta: META };
/** What is let off, and why. */
const EXCEPT = [
  ['.leaflet-control-attribution', 'the map\'s credits line: the map library\'s own, drawn as the map draws it'],
  ['.sr', 'words for screen readers only (1px, not seen)'],
  ['#npVendor, #npRep, #npLoc', 'read-only, shown as plain text on New project (B6; beta 7.66: the Location too, "On the form"): not a control'],
  ['#svColors .sw', 'the pole form\'s round colours: 30 px to look at, 44 px to tap (tests/regression/ui-pole-form-buttons-44.spec.cjs)'],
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
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

/** A phone of its own: settings (null: a fresh install) and records. */
async function phone(settings, viewport) {
  const ctx = await browser.newContext({ viewport: viewport || { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  if (settings) {
    await page.evaluate(async ({ RECS, settings }) => {
      await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
        r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
      localStorage.setItem('polecam.settings', JSON.stringify(settings));
    }, { RECS, settings });
  }
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn'), null, { timeout: 60000 });
  if (settings) await page.waitForFunction(() => window.__polecam.points.length > 0, null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  return { ctx, page };
}
const size = (page) => page.evaluate(() => ({ fs: getComputedStyle(document.documentElement).getPropertyValue('--fs').trim(), sel: document.getElementById('setTextSize').value, saved: window.__polecam.S.textScale,
  labels: [...document.getElementById('setTextSize').options].map((o) => `${o.value} ${o.textContent}`) }));

/** Each visible text under 13px, each visible control under 44px tall, and what goes past the screen's sides, under the roots given. */
const measure = (page, sel) => page.evaluate(([sel, except]) => {
  const roots = [...document.querySelectorAll(sel)], skip = except.map((x) => x[0]).join(', ');
  const vis = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getClientRects().length > 0;
  const name = (e) => e.tagName.toLowerCase() + (e.id ? `#${e.id}` : '') + (typeof e.className === 'string' && e.className.trim() ? `.${e.className.trim().split(/\s+/).join('.')}` : '');
  const small = [], low = [], wide = [];
  for (const r of roots) for (const e of [r, ...r.querySelectorAll('*')]) {
    if (!vis(e) || e.closest(skip) || e.closest('svg, canvas, .leaflet-pane')) continue;
    const q = e.getBoundingClientRect();
    const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
    if (own && q.width > 1 && parseFloat(getComputedStyle(e).fontSize) < 12.95) small.push(`${getComputedStyle(e).fontSize} ${name(e)} «${own.slice(0, 30)}»`);
    if (e.matches('button, .btn, .chip, select') && q.width > 1 && q.height < 43.5) low.push(`${Math.round(q.height)}px ${name(e)} «${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)}»`);
    if (q.width > 1 && (q.right > innerWidth + 0.5 || q.left < -0.5)) {
      let c = e.parentElement, inBox = false; // a row that scrolls or clips sideways inside the screen is not past its sides
      while (c) { const o = getComputedStyle(c).overflowX; if (['auto', 'scroll', 'hidden'].includes(o)) { const cr = c.getBoundingClientRect(); if (cr.right <= innerWidth + 0.5 && cr.left >= -0.5) { inBox = true; break; } } c = c.parentElement; }
      if (!inBox) wide.push(`${Math.round(q.left)}..${Math.round(q.right)} ${name(e)}`);
    }
  }
  return { small: [...new Set(small)], low: [...new Set(low)], wide: [...new Set(wide)], doc: document.documentElement.scrollWidth - innerWidth };
}, [sel, EXCEPT]);

async function closeAll(page) {
  await page.evaluate(() => { const v = document.getElementById('vcClose'); if (v && v.getClientRects().length) v.click(); });
  for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => [...document.querySelectorAll('section.sheet')].some((s) => !s.hidden)))) return; await page.goBack(); await page.waitForTimeout(250); }
}
async function use(page, name) {
  await closeAll(page);
  await page.evaluate((n) => { const pc = window.__polecam; pc.S.project = n; pc.persist(); pc.renderPoles(); }, name);
  await page.waitForTimeout(500);
}
const MAP = '#topbar, .mapbtns, #mapSummary, #bottombar, #map .leaflet-control-container';
/** Walks the field screens, measuring each: [screen, result]. */
async function walk(page) {
  const out = [];
  const at = async (label, sel) => out.push([label, await measure(page, sel)]);
  await use(page, P.plan); await at('map, survey', MAP);
  await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])'); await page.waitForTimeout(400); await at('Projects', '#projects');
  if (!(await page.evaluate(() => (window.__polecam.S.projFolders || []).length))) { // (beta 7.57's folders) a folder, and the Select bar
    await page.click('#pfNewBtn'); await page.waitForSelector('#promptInput:visible'); await page.fill('#promptInput', 'DEMO FOLDER B7'); await page.click('#promptYes'); await page.waitForTimeout(500);
  }
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('#projects .pf-row')].some((r) => r.getClientRects().length > 0)), 'a folder row shows');
  await at('Projects with a folder', '#projects');
  await page.click('#newProjBtn'); await page.waitForSelector('#newProj:not([hidden])'); await page.waitForTimeout(300); await at('New project', '#newProj');
  await page.click('#npCreate'); await page.waitForTimeout(300); await at('New project with its errors (territory, project)', '#newProj'); // ((beta 7.66) the territory chips and the details first
  await page.fill('#npSiteFields input >> nth=0', 'DEMO-T'); await page.click('#npCatCards [data-cat="survey"]'); await page.waitForTimeout(300); await at('New project, a Survey: the Task tiles and the Type row', '#newProj');
  await page.click('#npCatCards [data-cat="PAT"]'); await page.click('#npCreate'); await page.waitForTimeout(300); await at('New project, a PAT with its errors', '#newProj');
  await closeAll(page);
  await page.click('#settingsBtn'); await page.waitForSelector('#settings:not([hidden])'); await page.click('#editMe'); await page.waitForSelector('#profile:not([hidden])'); await page.waitForTimeout(300); await at('Profile', '#profile');
  await closeAll(page);
  await openRecords(page); await page.waitForSelector('#list:not([hidden])'); await page.waitForTimeout(400); await at('Records', '#list'); // ((beta 7.64) on a phone: the round button)
  await closeAll(page);
  await page.click('#findBtn'); await page.waitForSelector('#find:not([hidden])'); await page.fill('#findQ', 'CC'); await page.waitForTimeout(500); await at('Find', '#find');
  await closeAll(page); await use(page, P.plan); await page.evaluate(() => window.__polecam.newAt({ lat: 7.105, lon: 125.602 })); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(500); // ((beta 7.80, interface fix 2) the pole form too, each of its tabs)
  for (let i = 0, k = await page.evaluate(() => document.querySelectorAll('#edTabs button').length); i < k; i++) { const t = await page.evaluate((j) => { const b = document.querySelectorAll('#edTabs button')[j]; b.click(); return b.textContent.trim(); }, i); await page.waitForTimeout(250); await at(`the pole form, ${t}`, '#editor'); }
  await closeAll(page);
  await use(page, P.pat); await at('map, PAT', MAP);
  await page.evaluate(() => window.__polecam.openEditorFor('a1')); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(500);
  await page.click('#addDefBtn'); await page.waitForSelector('#defPanel:not([hidden])'); await page.waitForTimeout(300); await at('a record\'s defects, the defect panel open', '#defBox');
  await use(page, P.cl); await at('map, cleanup', MAP);
  await runStep(page); await page.waitForSelector('#visitCard:not([hidden])'); await page.waitForTimeout(500); await at('the visit card', '#visitCard'); // ((beta 7.64) on a phone: the round button, then Open the pin at the top of the records)
  const more = await page.evaluate(() => { const b = [...document.querySelectorAll('#visitCard button')].find((x) => /^More/.test(x.textContent.trim())); if (b) b.click(); return !!b; });
  assert.ok(more, 'the visit card has More'); await page.waitForTimeout(300); await at('the visit card, More open', '#visitCard');
  await closeAll(page);
  return out;
}

test('a fresh install starts at Normal (1.0), "Normal (default)"; its first-use profile at that size', async () => {
  const { ctx, page } = await phone(null);
  const s = await size(page);
  assert.equal(s.fs, '1'); assert.equal(s.sel, '1');
  assert.ok(s.labels.includes('1 Normal (default)') && s.labels.includes('0.9 Small'), s.labels.join(' | '));
  assert.ok(await page.evaluate(() => !document.getElementById('profile').hidden), 'the profile opens on first use');
  const m = await measure(page, '#profile');
  assert.deepEqual([m.small, m.low], [[], []], 'first-use profile');
  await ctx.close();
});

test('a saved 0.9 stays 0.9; a phone updated from an earlier version keeps the Small it showed', async () => {
  for (const [label, extra] of [['saved 0.9', { textScale: 0.9 }], ['updated, none chosen', {}]]) {
    const { ctx, page } = await phone({ ...SETTINGS, ...extra });
    const s = await size(page);
    assert.deepEqual([s.fs, s.sel, s.saved], ['0.9', '0.9', 0.9], label);
    await ctx.close();
  }
  const { ctx, page } = await phone({ ...SETTINGS, textScale: 1.3 });
  assert.equal((await size(page)).fs, '1.3', 'any size chosen is kept');
  await ctx.close();
});

test('the default size on a phone: no text under 13px, no button or chip under 44px on the field screens', async () => {
  const { ctx, page } = await phone({ ...SETTINGS, textScale: 1 });
  assert.equal((await size(page)).fs, '1');
  const bad = (await walk(page)).filter(([, m]) => m.small.length || m.low.length).map(([l, m]) => `${l}: ${[...m.small, ...m.low].join('; ')}`);
  assert.deepEqual(bad, []);
  await ctx.close();
});

test('the Outdoor look: a pure white page, black text, thicker edges; kept; Light takes it away', async () => {
  const { ctx, page } = await phone({ ...SETTINGS, textScale: 1 });
  const look = () => page.evaluate(() => { const d = document.documentElement, cs = (el) => getComputedStyle(el), btn = document.getElementById('sumRecords');
    return { theme: d.getAttribute('data-theme'), look: d.getAttribute('data-look'), bg: cs(document.body).backgroundColor, sheet: cs(document.getElementById('settings')).backgroundColor,
      ink: cs(document.body).color, edge: cs(btn).borderTopWidth, step: cs(document.getElementById('sumStep')).borderTopWidth, kept: window.__polecam.S.theme }; });
  const before = await look();
  assert.equal(before.look, null); assert.deepEqual([before.edge, before.step], ['1px', '1px']);
  await page.click('#settingsBtn'); await page.waitForSelector('#settings:not([hidden])');
  assert.deepEqual(await page.evaluate(() => [...document.getElementById('setTheme').options].map((o) => o.value)), ['light', 'dark', 'auto', 'outdoor']);
  await page.selectOption('#setTheme', 'outdoor'); await page.waitForTimeout(300);
  let o = await look();
  assert.deepEqual([o.theme, o.look, o.kept], ['light', 'outdoor', 'outdoor']);
  assert.deepEqual([o.bg, o.ink], ['rgb(255, 255, 255)', 'rgb(0, 0, 0)']);
  assert.deepEqual([o.edge, o.step], ['2px', '2px'], 'thicker edges');
  await page.reload(); await page.waitForFunction(() => !!window.__polecam); await page.waitForTimeout(800);
  o = await look();
  assert.deepEqual([o.theme, o.look, o.kept, o.bg], ['light', 'outdoor', 'outdoor', 'rgb(255, 255, 255)'], 'kept after a reload');
  await page.click('#settingsBtn'); await page.waitForSelector('#settings:not([hidden])');
  await page.selectOption('#setTheme', 'light'); await page.waitForTimeout(300);
  o = await look();
  assert.deepEqual([o.theme, o.look, o.edge], ['light', null, '1px'], 'Light again');
  await ctx.close();
});

test('(beta 7.64) the largest size, 360 x 740: the round button and its number on the screen, over no map button; the step button and the List and Photos tabs at the top of the records 44px or more', async () => {
  const { ctx, page } = await phone({ ...SETTINGS, textScale: 1.45 }, { width: 360, height: 740 });
  assert.equal((await size(page)).fs, '1.45');
  await use(page, P.plan);
  const g = await page.evaluate(() => {
    const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; }, hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
    const ic = document.getElementById('sumIcon'), c = document.getElementById('sumCount'), I = R(ic), C = R(c);
    const over = [...document.querySelectorAll('.mapbtns > button')].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden').filter((b) => hit(I, R(b))).map((b) => b.id);
    return { I, C, over, w: innerWidth, h: innerHeight, bar: R(document.getElementById('bottombar')), n: c.textContent, cut: c.scrollWidth > c.clientWidth + 1 || c.scrollHeight > c.clientHeight + 1, fs: parseFloat(getComputedStyle(c).fontSize), text: ic.innerText.trim() };
  });
  assert.ok(g.I.w >= 44 && g.I.h >= 44, `the round button 44px or more: ${JSON.stringify(g.I)}`);
  assert.ok(g.I.l >= 0 && g.I.r <= g.w && g.I.t >= 0 && g.I.b <= g.bar.t + 1, `on the screen, above the bottom bar: ${JSON.stringify(g)}`);
  assert.deepEqual(g.over, [], 'over no map button');
  assert.equal(g.n, '3', 'its number'); assert.equal(g.cut, false, 'the number whole'); assert.ok(g.fs >= 13, `readable: ${g.fs}px`);
  assert.ok(g.C.l >= 0 && g.C.r <= g.w && g.C.t >= 0, `the number on the screen: ${JSON.stringify(g.C)}`);
  assert.equal(g.text, '3', 'no words on it: only its number');
  await page.click('#sumIcon'); await page.waitForSelector('#list:not([hidden])'); await page.waitForTimeout(400);
  const b = await page.evaluate(() => { const r = document.getElementById('listNextStep').getBoundingClientRect(); return { h: r.height, l: r.left, r: r.right, w: innerWidth, ico: document.getElementById('listNextStep').dataset.ico }; });
  assert.ok(b.h >= 44 && b.l >= 0 && b.r <= b.w, `the step button at the top of the records: ${JSON.stringify(b)}`);
  const tabs = await page.evaluate(() => ['listViewList', 'listViewPhotos'].map((id) => { const e = document.getElementById(id), r = e.getBoundingClientRect(); return { id, h: r.height, l: r.left, r: r.right, w: innerWidth, cut: e.scrollWidth > e.clientWidth + 1, text: e.textContent }; }));
  for (const t of tabs) assert.ok(t.h >= 44 && t.l >= 0 && t.r <= t.w && !t.cut, `(beta 7.64) Records' ${t.text} tab 44px or more, whole, on the screen: ${JSON.stringify(t)}`);
  await ctx.close();
});

/** (beta 7.66) Each visible control under the roots given: its box, and for a tick (a label round a checkbox) the height of its row. */
const boxes = (page, sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map((e) => {
  const r = e.getBoundingClientRect(), tick = e.matches('label') && !!e.querySelector('input[type=checkbox]'), row = tick ? e.parentElement.getBoundingClientRect().height : 0;
  return { n: `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${String(e.className).trim().split(/\s+/).join('.')} «${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24)}»`, w: Math.round(r.width), h: Math.round(r.height), l: r.left, r: r.right, tick, row: Math.round(row), vw: innerWidth };
}), sel);
/** 44px or more tall; a tick 24px or more in a row 44px or more; on the screen. */
const small44 = (L) => L.filter((b) => (b.tick ? b.w < 24 || b.h < 24 || b.row < 43.5 : b.h < 43.5) || b.l < -0.5 || b.r > b.vw + 0.5).map((b) => `${b.n} ${b.w}x${b.h}${b.tick ? ` row ${b.row}` : ''}`);

test('(beta 7.66, changed on purpose) the largest size, 360 x 740: New project\'s territory chips, Task tiles and Type row; the Projects tree\'s ticks and row buttons; Add a task\'s tiles: 44px or more (a tick 24px or more in a 44px row); on a computer, the Layers heading\'s tick', async () => {
  const { ctx, page } = await phone({ ...SETTINGS, textScale: 1.45, user: { ...USER, regions: ['MIN'], terrs: ['T5', 'T6'] } }, { width: 360, height: 740 });
  assert.equal((await size(page)).fs, '1.45');
  await closeAll(page); await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])');
  await page.click('#newProjBtn'); await page.waitForSelector('#newProj:not([hidden])'); await page.waitForTimeout(300);
  const terr = await boxes(page, '#npTerrChips .chip'); assert.ok(terr.length >= 2, `the territory chips: ${JSON.stringify(terr)}`);
  assert.deepEqual(small44(terr), [], 'the territory chips');
  await page.click('#npTerrChips .chip:has-text("T5")');
  for (const [i, v] of ['DEMO-Z', 'TRS-DEMO-0090', 'MIN0090', 'DEMO SITE Z'].entries()) await page.fill(`#npSiteFields input >> nth=${i}`, v);
  await page.click('#npCatCards [data-cat="survey"]'); await page.waitForTimeout(300);
  const tiles = await boxes(page, '#npCatCards .catcard, #npTaskTiles button, #npPurposeChips .chip, #npTypeRow button'); assert.ok(tiles.length >= 4, `the Task tiles and the Type row: ${JSON.stringify(tiles)}`);
  assert.deepEqual(small44(tiles), [], 'the Task tiles and the Type row');
  await page.click('#npPurposeChips .chip >> nth=0'); await page.click('#npCreate');
  await page.waitForFunction(() => document.getElementById('newProj').hidden && document.getElementById('busy').hidden, null, { timeout: 15000 }); await page.waitForTimeout(400);
  await closeAll(page); await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])'); await page.waitForTimeout(400);
  await page.evaluate(() => { for (const b of document.querySelectorAll('#taskList .pf-row .pf-tw[aria-expanded="false"]')) b.click(); }); await page.waitForTimeout(300);
  const rows = await boxes(page, '#pfMapBtn, #taskList .pf-row button, #taskList .pf-tkw, #taskList .tmtool');
  assert.ok(rows.some((b) => b.tick) && rows.some((b) => /pf-more/.test(b.n)) && rows.some((b) => /tmtool/.test(b.n)), `ticks, ⋯ and the task's buttons: ${JSON.stringify(rows)}`);
  assert.deepEqual(small44(rows), [], 'the Projects tree: ticks, Map, ⋯, the task\'s buttons');
  const fold = await page.evaluate(() => { const r = [...document.querySelectorAll('#taskList .pf-row.pf-proj')].find((x) => x.getClientRects().length); return r ? r.dataset.fid || '' : null; });
  assert.notEqual(fold, null, 'the project folder shows');
  await page.click('#taskList .pf-row.pf-proj .pf-more'); await page.waitForTimeout(250);
  await page.evaluate(() => [...document.querySelectorAll('#pfMenu button')].find((x) => x.textContent === 'Add a task…').click()); await page.waitForSelector('#addTask:not([hidden])'); await page.waitForTimeout(300);
  const at = await boxes(page, '#addTaskTiles button'); assert.equal(at.length, 7, 'Add a task\'s seven tiles');
  assert.deepEqual(small44(at), [], 'Add a task\'s tiles');
  await ctx.close();
  // a computer: the Layers heading's tick (beta 7.66, B13)
  const dc = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' }); await dc.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const dp = await dc.newPage(); dp.on('pageerror', (e) => errors.push(e.message)); await dp.goto(base + 'manifest.json');
  await dp.evaluate((st) => localStorage.setItem('polecam.settings', JSON.stringify(st)), { ...SETTINGS, textScale: 1.45 });
  await dp.goto(base + 'index.html'); await dp.waitForFunction(() => !!window.GeGlobe && !!window.GeGlobe.loaded, null, { timeout: 60000 }); await dp.evaluate(() => window.GeGlobe.loaded); await dp.waitForTimeout(1200);
  await dp.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); }); await dp.click('#ggBtn').catch(() => {}); await dp.waitForTimeout(400);
  const lay = await boxes(dp, '#ggLay .gg-head > label.gg-all');
  assert.equal(lay.length, 1, 'the Layers heading\'s tick shows'); assert.ok(lay[0].w >= 24 && lay[0].h >= 24, `24px or more: ${JSON.stringify(lay[0])}`);
  await dc.close();
});

test('360 x 640 with the text size at 1.45: the field screens do not overflow sideways', async () => {
  const { ctx, page } = await phone({ ...SETTINGS, textScale: 1.45 }, { width: 360, height: 640 });
  assert.equal((await size(page)).fs, '1.45');
  const bad = (await walk(page)).filter(([, m]) => m.wide.length || m.doc > 0).map(([l, m]) => `${l}: ${m.doc > 0 ? `page ${m.doc}px wider; ` : ''}${m.wide.join('; ')}`);
  assert.deepEqual(bad, []);
  await ctx.close();
  assert.deepEqual(errors, [], 'no page errors');
});
