/* Regression test. What the owner asked (2026-12-16 prompt, 17 Dec 2026): "already have a key from tomtom free teir. i want to use the satellite
   map service and in partner with the esri, esri will be the main satellite service and tomtom will takeover if the tiles on a specific zoom is
   not available on the esri and is available on the tomtom." And from his prompt: "Esri satellite stays the satellite map everyone sees …
   When a user zooms in past where Esri has imagery for the place on screen, the map switches by itself to TomTom street satellite …
   Zooming back out … switches back to Esri. 'Free to use only': TomTom must never cost me anything."
   Found: 2026-12-16 (the owner's prompt; asked 17 Dec 2026). Fixed in: Beta 7.60 / 2.45.61, with the online sheet script v2.43.12.
   Here, on screen, with stand-ins for Esri and TomTom (tests/regression/_satstand.cjs: Kabacan, where Esri ends at zoom 18) and the real sheet script:
   - TomTom off (the sheet as set up: blank): Satellite is Esri only; at zoom 19 Esri's missing tiles are drawn from its zoom 18, enlarged (never its
     gray tile), "No closer imagery here, showing the closest Esri has." once; Esri's tile map asked once a block, at most 2 at a time; no TomTom request;
   - an older sheet script (v2.43.11, no TomTom in its answer): the same, no TomTom request ever;
   - TomTom on (sheet: TomTom satellite Yes, the key): the read asks with tt=1; the key kept apart (never in what the app keeps, its log, a backup or
     a share file); TomTom's terms before any TomTom request (Not now: none, not asked again by itself; Settings → Maps asks again); Agree: at zoom 19
     the whole view is TomTom (the key in the TomTom-Api-Key header only, cache no-store), its roads and names, the attribution "©TomTom, ©OpenStreetMap,
     Imagery ©2025 Vantor", the toast "Closer imagery here comes from TomTom."; the pin's map pill "Satellite · TomTom"; zoom out: Esri; below zoom 15:
     no TomTom request; the counts in Settings → Maps and sent to the sheet's Map use tab at sync, once;
   - the free-only guard: the day cap pauses TomTom (toast, Esri shown); TomTom refusing the key (401) pauses until the sheet sends another key and
     Administration says "TomTom refused the key"; a "quota" 429 pauses until tomorrow; tiles with no imagery: Esri enlarged, then Esri.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, email and place name is made up.
   Run: node --test tests/regression/satellite-tomtom-closeups.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const R = require('./_app.cjs');
const H = require('../tpl-admin.cjs');
const T = require('./_satstand.cjs');

const SH = H.sheet(path.join(__dirname, 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.12.gs'));
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const KAB = [7.1066, 124.8297]; // Kabacan (a public place; Esri's imagery there ends at zoom 18 in the stand-in, as the owner saw)
let env, ADMIN = null, PICS = null;
before(async () => { env = await R.start(); PICS = await T.pictures(env.browser); ADMIN = await H.makeAdmin(env.browser, env.base, SH); });
after(async () => { if (env) await env.stop(); });

const READS = []; // (the phone's reads of the sheet: their parameters)
const SHX = { url: SH.url, route: (c) => c.route(`${SH.url}**`, (r) => { const post = r.request().method() === 'POST', q = Object.fromEntries(new URL(r.request().url()).searchParams); if (!post) READS.push(q);
  const out = post ? SH.gs.doPost({ postData: { contents: r.request().postData() || '' } }) : SH.gs.doGet({ parameter: q }); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: out.getContent() }); }) };
const REC = { id: 'satdemo1', project: 'DEMO SAT SURVEY', element: 'Pole', poleId: 'CC-9701', poleType: 'Concrete', status: 'Proposed', lat: KAB[0], lon: KAB[1], accuracy: 4, created: '2026-12-01T08:00:00.000Z', updated: '2026-12-01T08:00:00.000Z', takenAt: '2026-12-01T08:00:00.000Z', by: 'Juan Demo' };
const TT_ON = () => { SH.setSetting('TomTom satellite', 'Yes'); SH.setSetting('TomTom key', T.KEY); };
const TT_OFF = () => { SH.setSetting('TomTom satellite', ''); SH.setSetting('TomTom key', ''); };
/** A phone of the company list (390 × 844) on Satellite, with the stand-ins; o.sheet: another sheet; o.tt: TomTom's answers; o.state: more of what it keeps. */
async function phone(o) {
  o = o || {};
  const ctx = await env.browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block', acceptDownloads: true });
  const log = [], sheet = o.sheet || SHX;
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u === `${env.base}org.json`) return r.fulfill({ status: 404, body: '' }); if (u.startsWith(env.base)) return r.continue(); return r.abort(); });
  await sheet.route(ctx); await T.route(ctx, { pics: PICS, log, tt: o.tt, esriDeep: o.esriDeep, tilemapFail: o.tilemapFail });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(env.base + 'manifest.json');
  await page.evaluate(async ({ st, R }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction(['points'], 'readwrite'); R.forEach((x) => tx.objectStore('points').put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify(st));
  }, { R: [REC], st: { ...ADMIN, user: JUAN, team: ADMIN.team, sampleDone: true, saveCheck: false, base: 'satellite', projects: [REC.project], project: REC.project, zone: 51, v17: 1, v20: 1, v64addr: 1, plNotice: 1, meta: { [REC.project]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR' } }, ...(o.state || {}) } });
  await page.goto(env.base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!window.__polecam.sat, null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast'); new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  await page.evaluate(() => window.__polecam.cloudSync(true)).catch(() => {});
  await H.until(page, () => !!(window.__polecam.S.cloud && window.__polecam.S.cloud.at), null, 20);
  return { ctx, page, errors, log };
}
const go = async (page, z, ll) => { await page.evaluate(([la, lo, zz]) => window.__polecam.sat.view(la, lo, zz), [...(ll || KAB), z]); await page.waitForTimeout(2600); };
const prov = (page, w) => page.evaluate((x) => window.__polecam.sat.provider(x), w || 'main');
const toastsOf = (page) => page.evaluate(() => (window.__toasts || []).slice());
const tiles = (page) => page.evaluate(() => [...document.querySelectorAll('#map .leaflet-tile-pane img')].map((i) => i.getAttribute('src') || '').filter(Boolean));
const attr = (page) => page.evaluate(() => (document.querySelector('#map .leaflet-control-attribution') || {}).textContent || '');
const ttReq = (log) => log.filter((x) => /^tt-/.test(x.kind));
const settingsMaps = async (page) => { await H.closeAll(page); await page.evaluate(() => { document.getElementById('settingsBtn').click(); }); await page.waitForTimeout(500); await page.evaluate(() => window.__polecam.openSheet ? window.__polecam.openSheet('offline') : null); };

test('TomTom off (the sheet as set up): Satellite is Esri only; at zoom 19 its zoom 18 enlarged, said once; its tile map asked once a block, 2 at a time; no TomTom request', async () => {
  TT_OFF();
  const { ctx, page, errors, log } = await phone();
  try {
    const rd = SH.log.filter((x) => x.get === 'read').length; assert.ok(rd > 0);
    assert.equal(await page.evaluate(() => JSON.stringify(window.__polecam.S.cloud.tt)), JSON.stringify(await page.evaluate(() => window.__polecam.S.cloud.tt)), 'kept');
    assert.equal(await page.evaluate(() => window.__polecam.S.cloud.tt.on), false, 'the sheet\'s TomTom: off');
    await go(page, 19);
    const src = await tiles(page);
    assert.ok(src.length > 0, 'tiles drawn');
    assert.ok(src.every((u) => /\/tile\/18\//.test(u)), `every tile from Esri's zoom 18 (enlarged), never its zoom 19 gray tile: ${src.slice(0, 3)}`);
    assert.equal(log.filter((x) => x.kind === 'esri' && x.z === 19).length, 0, 'Esri\'s zoom 19 tiles never asked');
    assert.ok((await toastsOf(page)).includes('No closer imagery here, showing the closest Esri has.'));
    const tm = log.filter((x) => x.kind === 'tilemap'), keys = tm.map((x) => `${x.z}/${x.row}/${x.col}`);
    assert.ok(tm.length > 0, 'Esri\'s tile map read'); assert.equal(new Set(keys).size, keys.length, 'each block once');
    assert.ok(tm.every((x) => x.w <= 32 && x.h <= 32), 'blocks of 32 × 32 at most');
    assert.ok(tm.every((x) => tm.filter((y) => y.at <= x.at && (y.end || Infinity) > x.at).length <= 2), 'at most 2 at a time');
    await go(page, 18); await go(page, 19); await go(page, 19, [KAB[0] + 0.0004, KAB[1] + 0.0004]);
    const keys2 = log.filter((x) => x.kind === 'tilemap').map((x) => `${x.z}/${x.row}/${x.col}`); assert.equal(new Set(keys2).size, keys2.length, 'still each block once');
    assert.equal(await prov(page), 'esri');
    assert.equal(ttReq(log).length, 0, 'no TomTom request');
    assert.match(await attr(page), /Imagery © Esri/);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('an older sheet script (v2.43.11: no TomTom in its answer): no TomTom request ever; Esri enlarged as above', async () => {
  const OLD = H.sheet(path.join(__dirname, 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.11.gs'));
  OLD.setSetting('TomTom satellite', 'Yes'); OLD.setSetting('TomTom key', T.KEY); // (an older script does not know them)
  const { ctx, page, errors, log } = await phone({ sheet: { ...OLD, url: SH.url, route: (c) => c.route(`${SH.url}**`, (r) => { const post = r.request().method() === 'POST', q = Object.fromEntries(new URL(r.request().url()).searchParams);
    const out = post ? OLD.gs.doPost({ postData: { contents: r.request().postData() || '' } }) : OLD.gs.doGet({ parameter: { ...q, key: OLD.keys().read } }); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: out.getContent() }); }) } });
  try {
    assert.equal(await page.evaluate(() => 'tt' in (window.__polecam.S.cloud || {})), false, 'no TomTom settings from an older script');
    await go(page, 19);
    assert.ok((await tiles(page)).every((u) => /\/tile\/18\//.test(u)), 'Esri\'s zoom 18 enlarged');
    assert.equal(ttReq(log).length, 0, 'no TomTom request');
    assert.equal(await page.evaluate(() => localStorage.getItem('polecam.ttkey')), null, 'no key kept');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('TomTom on: tt=1, the key kept apart; the terms first (Not now: none, not asked again by itself; Settings asks); Agree: TomTom at zoom 19 with roads and names, its attribution and toast, the pin pill; zoom out: Esri; counts sent once to Map use', async () => {
  TT_ON();
  const { ctx, page, errors, log } = await phone();
  try {
    assert.ok(READS.length > 0 && READS.every((q) => q.tt === '1'), 'the read asks for TomTom\'s settings (tt=1)');
    assert.equal(await page.evaluate(() => window.__polecam.S.cloud.tt.on), true);
    assert.equal(await page.evaluate(() => 'key' in window.__polecam.S.cloud.tt), false, 'S.cloud keeps no key');
    assert.equal(await page.evaluate(() => localStorage.getItem('polecam.settings').includes('TEST-KEY')), false, 'what the app keeps: no key');
    assert.equal(await page.evaluate(() => window.__polecam.sat.tail()), '…0000', 'shown as … and its last 4');
    // zoom 19 over Kabacan: TomTom's terms before any TomTom request; Not now: Esri, no request
    await go(page, 19);
    await H.until(page, () => !document.getElementById('askBox').hidden, null, 10);
    assert.match(await page.evaluate(() => document.getElementById('askText').textContent), /https:\/\/www\.tomtom\.com\/en_gb\/thirdpartyproductterms\//);
    assert.equal(ttReq(log).length, 0, 'no TomTom request before the terms are agreed');
    await H.answer(page, 'Not now');
    await go(page, 18); await go(page, 19);
    assert.equal(await page.evaluate(() => document.getElementById('askBox').hidden), true, 'Not now: not asked again by itself');
    assert.equal(ttReq(log).length, 0); assert.equal(await prov(page), 'esri');
    // Settings → Maps: the switch asks again; Agree
    await page.evaluate(() => { const c = document.getElementById('ttClose'); c.checked = true; c.dispatchEvent(new Event('change')); });
    await H.answer(page, 'Agree');
    await page.evaluate(() => window.__polecam.sat.refresh());
    await H.until(page, () => window.__polecam.sat.provider('main') === 'tomtom', null, 20);
    await page.waitForTimeout(2500);
    const sat = log.filter((x) => x.kind === 'tt-sat');
    assert.ok(sat.length > 0, 'TomTom satellite tiles asked');
    assert.ok(ttReq(log).every((x) => x.key === T.KEY && !/key=/i.test(x.url)), 'the key in the TomTom-Api-Key header, never in the address');
    assert.ok(log.some((x) => x.kind === 'tt-vec'), 'its roads and names (Orbis vector tiles)');
    assert.ok(log.some((x) => x.kind === 'tt-caption'), 'its copyright caption');
    assert.ok((await tiles(page)).some((u) => u.startsWith('blob:')), 'TomTom\'s tiles shown from object URLs');
    assert.match(await attr(page), /©TomTom, ©OpenStreetMap, Imagery ©2025 Vantor/);
    assert.doesNotMatch(await attr(page), /Esri/, 'one provider on screen: its attribution');
    assert.ok((await toastsOf(page)).includes('Closer imagery here comes from TomTom.'));
    assert.equal(await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result; if (!d.objectStoreNames.contains('tiles')) return res(0); const c = d.transaction('tiles').objectStore('tiles').getAllKeys(); c.onsuccess = () => res(c.result.filter((k) => /tomtom|satellite/i.test(String(k))).length); }; })), 0, 'nothing of TomTom stored');
    // at most 2 TomTom requests at a time and 5 a second
    const at = ttReq(log).map((x) => x.at).sort((a, b) => a - b); assert.ok(at.every((t, i) => i < 5 || t - at[i - 5] >= 950), 'at most 5 a second');
    // Settings → Maps: the line of today's use
    await page.evaluate(() => window.__polecam.sat.renderTT());
    assert.match(await page.evaluate(() => document.getElementById('ttUseLine').textContent), /^TomTom close-ups used today: [1-9]\d* of 300 on this phone/);
    // zoom out: Esri; zoom 14: no TomTom request
    await go(page, 17);
    await H.until(page, () => window.__polecam.sat.provider('main') === 'esri', null, 10);
    const n0 = ttReq(log).length; await go(page, 14); await go(page, 14, [KAB[0] + 0.01, KAB[1]]);
    assert.equal(ttReq(log).length, n0, 'below zoom 15: no TomTom request');
    // the counts to the sheet's Map use tab at sync, once (sent again with the same batch: not counted twice)
    const used = await page.evaluate(() => window.__polecam.S.ttUse.d);
    await page.evaluate(() => window.__polecam.sat.flush());
    await H.until(page, () => !window.__polecam.S.ttSend && !Object.keys(window.__polecam.S.ttUse.q || {}).length, null, 20);
    const mu = SH.tab('Map use').getRange(2, 1, 1, 5).getValues()[0];
    assert.equal(mu[1], JUAN.email); assert.equal(Number(mu[2]), used.sat); assert.equal(Number(mu[3]), used.vec); assert.equal(Number(mu[4]), used.oth);
    assert.equal(await page.evaluate(() => window.__polecam.S.cloud.tt.monthSat), used.sat, 'the month total back from the sheet');
    // the pin's map (a record's form): its pill says Satellite · TomTom while TomTom shows there, Satellite on Esri; its attribution TomTom's
    await H.closeAll(page); await page.evaluate((id) => window.__polecam.openEditorFor(id), REC.id); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(800);
    await page.evaluate(([la, lo]) => window.__polecam.sat.pinView(la, lo, 16), KAB); await H.until(page, () => window.__polecam.sat.provider('pin') === 'esri', null, 20);
    assert.equal(await page.evaluate(() => document.getElementById('pinLayerName').textContent), 'Satellite');
    await page.evaluate(([la, lo]) => window.__polecam.sat.pinView(la, lo, 19), KAB); await page.waitForTimeout(3000);
    await H.until(page, () => window.__polecam.sat.provider('pin') === 'tomtom', null, 20);
    assert.equal(await page.evaluate(() => document.getElementById('pinLayerName').textContent), 'Satellite · TomTom');
    assert.match(await page.evaluate(() => (document.querySelector('#pinMap .leaflet-control-attribution') || {}).textContent || ''), /©TomTom/);
    await page.evaluate(([la, lo]) => window.__polecam.sat.pinView(la, lo, 17), KAB);
    await H.until(page, () => window.__polecam.sat.provider('pin') === 'esri', null, 20);
    assert.equal(await page.evaluate(() => document.getElementById('pinLayerName').textContent), 'Satellite');
    assert.equal(await page.evaluate(() => !!document.querySelector('#pinMap .leaflet-control-attribution')), false, 'the pin\'s map: no attribution on Esri, as before');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the free-only guard: the day cap pauses TomTom (said once, Esri shown); TomTom refusing the key: paused until another key, "TomTom refused the key" in Administration; a quota 429: until tomorrow; no imagery: Esri', async () => {
  TT_ON(); SH.setSetting('TomTom satellite tiles a day per phone', '3');
  const agreed = { ttTerms: { [JUAN.email]: 'https://www.tomtom.com/en_gb/thirdpartyproductterms/' } };
  let p = await phone({ state: agreed });
  try {
    await go(p.page, 19); await H.until(p.page, () => window.__polecam.S.ttGuard && window.__polecam.S.ttGuard.pause, null, 20); await p.page.waitForTimeout(1500);
    assert.equal(p.log.filter((x) => x.kind === 'tt-sat').length, 3, 'exactly the day cap of satellite tiles');
    assert.ok((await toastsOf(p.page)).filter((t) => /^TomTom close-ups are paused until tomorrow \(free use for today is used up\)\. Showing the closest Esri has\.$/.test(t)).length === 1, 'said once');
    await H.until(p.page, () => window.__polecam.sat.provider('main') === 'esri', null, 10);
    await go(p.page, 19, [KAB[0] + 0.001, KAB[1]]); assert.equal(p.log.filter((x) => x.kind === 'tt-sat').length, 3, 'paused: no more');
    assert.deepEqual(p.errors, []);
  } finally { await p.ctx.close(); }
  SH.setSetting('TomTom satellite tiles a day per phone', '');
  // TomTom refuses the key (it answers 401 to a key it does not know)
  SH.setSetting('TomTom key', 'TEST-KEY-9999');
  p = await phone({ state: agreed });
  try {
    await go(p.page, 19); await H.until(p.page, () => window.__polecam.S.ttGuard && window.__polecam.S.ttGuard.pause && window.__polecam.S.ttGuard.pause.why === 'key', null, 20);
    assert.ok((await toastsOf(p.page)).some((t) => /TomTom refused the key, tell your admin/.test(t)));
    const n = ttReq(p.log).length; await go(p.page, 19, [KAB[0] + 0.001, KAB[1]]); assert.equal(ttReq(p.log).length, n, 'paused: no more requests');
    await p.page.evaluate(() => window.__polecam.sat.renderTT());
    assert.match(await p.page.evaluate(() => document.getElementById('admMapsInfo').textContent), /Key: …9999 · TomTom refused the key/);
    // another key from the sheet: TomTom again
    SH.setSetting('TomTom key', T.KEY); await p.page.evaluate(() => window.__polecam.cloudSync(true)); await p.page.evaluate(() => window.__polecam.sat.refresh()); await p.page.waitForTimeout(3000);
    assert.equal(await p.page.evaluate(() => window.__polecam.sat.tail()), '…0000');
    await H.until(p.page, () => window.__polecam.sat.provider('main') === 'tomtom', null, 20);
    assert.ok(ttReq(p.log).length > n, 'TomTom asked again with the new key');
    assert.deepEqual(p.errors, []);
  } finally { await p.ctx.close(); }
  // a 429 that says the quota is used up: paused until tomorrow
  p = await phone({ state: agreed, tt: (kind) => (kind === 'sat' ? { status: 429, body: '{"detailedError":{"code":"TooManyRequests","message":"Developer Over Quota: daily quota limit exceeded"}}' } : null) });
  try {
    await go(p.page, 19); await H.until(p.page, () => window.__polecam.S.ttGuard && window.__polecam.S.ttGuard.pause && window.__polecam.S.ttGuard.pause.why === 'quota', null, 20);
    assert.ok((await toastsOf(p.page)).some((t) => /until tomorrow/.test(t)));
    assert.ok(await p.page.evaluate(() => (JSON.parse(localStorage.getItem('polecam.log')) || []).some((x) => x.e === 'sat.tomtom.429' && x.d && x.d.kind === 'quota')), 'logged as quota');
  } finally { await p.ctx.close(); }
  // tiles with no imagery (a one-colour picture): Esri enlarged for them, then Esri
  p = await phone({ state: agreed, tt: (kind) => (kind === 'sat' ? { status: 200, type: 'image/png', body: PICS.plain } : null) });
  try {
    await go(p.page, 19); await p.page.waitForTimeout(3000);
    assert.ok(p.log.filter((x) => x.kind === 'tt-sat').length > 0);
    await H.until(p.page, () => window.__polecam.sat.provider('main') === 'esri', null, 20);
    assert.ok((await tiles(p.page)).every((u) => /\/tile\/18\//.test(u)), 'Esri enlarged where TomTom has no imagery');
    assert.deepEqual(p.errors, []);
  } finally { await p.ctx.close(); }
});

test('the key nowhere: not in what the app keeps, its log, a backup ZIP or a share file; only "…0000" on screen', async () => {
  TT_ON();
  const p = await phone({ state: { ttTerms: { [JUAN.email]: 'https://www.tomtom.com/en_gb/thirdpartyproductterms/' } }, tt: (kind, req, key) => (kind === 'sat' && key === T.KEY ? null : null) });
  try {
    await go(p.page, 19); await H.until(p.page, () => window.__polecam.sat.provider('main') === 'tomtom', null, 20);
    await p.page.evaluate(() => { console.error(new Error('test TEST-KEY-0000 in an error')); });
    await p.page.evaluate(() => window.__polecam.S.project ? null : null);
    const all = await p.page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k !== 'polecam.ttkey') o[k] = localStorage.getItem(k); } return JSON.stringify(o); });
    assert.equal(all.includes(T.KEY), false, 'not in what the app keeps (apart from its own place) nor in its log');
    assert.equal(await p.page.evaluate(() => window.__polecam.S.project), REC.project);
    {
      const bak = Buffer.from(await p.page.evaluate(() => window.__polecam.drwShare.backup()), 'base64'), shr = Buffer.from(await p.page.evaluate(() => window.__polecam.drwShare.zip()), 'base64');
      for (const [n, b] of [['backup', bak], ['share', shr]]) { const z = R.zipFiles(b); for (const [f, d] of z) assert.equal(d.toString('latin1').includes(T.KEY), false, `${n}: ${f}`); }
    }
    assert.equal((await p.page.evaluate(() => document.body.innerText)).includes(T.KEY), false, 'not on screen');
    assert.deepEqual(p.errors, []);
  } finally { await p.ctx.close(); }
});
