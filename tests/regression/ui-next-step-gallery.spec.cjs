/* What the user saw: on a phone the Next step strip took two lines of the map, its Capture button did the same as the bottom bar's camera, and
   there was no count of the captures on the map.
   Found: 2026-12-17 (third interface demo; reworked 2026-12-19). Fixed in: Beta 7.64 / 2.45.65.
   The rule it guards: on a phone (no body.deskpane) no words cover the map. The strip is one round button at the bottom right (#sumIcon) with the
   photo gallery icon (never the camera), the number of captures on it (#sumCount: none in a new project, 99+ above 99) and the state's colour
   (data-state: step, ready, visit, none). A tap opens the records on their Photos view, with the next step at their top (#listNext: the strip's own words and step,
   #listNextStep with that step's icon, running it). Whatever hides the strip hides the button. A computer keeps the strip as it was, and has no
   #listNext.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, email and place is made up.
   Run: node --test tests/regression/ui-next-step-gallery.spec.cjs (or python3 tests/run_all.py --only ui-next-step-gallery). */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { start, open, poles, openProject, metaEdit, asked, press, closeAll, src, COMPUTER, T0 } = require('./_app.cjs');

const P = { new: 'DEMO GALLERY NEW', plan: 'DEMO GALLERY PLAN', poles: 'DEMO GALLERY POLES', fat: 'DEMO GALLERY FAT', patDone: 'DEMO GALLERY PAT DONE', many: 'DEMO GALLERY MANY' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036, DONE = '2026-11-02T08:00:00.000Z';
const sv = (project, id, el, poleId, k, extra) => ({ id, project, element: el, poleId, poleType: el === 'Pole' ? 'Concrete' : undefined, status: 'Existing', lat: LA0, lon: LO0 + k * DD,
  created: `2026-11-01T08:0${Math.min(9, Math.max(0, k + 1))}:00.000Z`, updated: T0, takenAt: T0, by: 'Juan Demo', boq: el === 'Pole' ? { owner: 'Electric', clamp: '8-10' } : undefined, ...(extra || {}) });
const def = (st) => ({ id: `d-gal-${st}`, cat: 'Pole', item: 'Leaning pole', sev: 'Minor', notes: '', pid: null, status: st, stage: 'PAT', foundAt: T0, foundBy: 'Juan Demo', remarks: '',
  ...(st !== 'Open' ? { fixedAt: T0, fixedBy: 'DEMO CREW', fixedStage: 'Cleanup' } : {}) });
const acc = (id, project, poleId, k, st) => ({ id, project, kind: 'acceptance', element: 'Pole', poleId, poleType: 'Concrete', lat: LA0 + 0.002, lon: LO0 + k * DD, created: T0, updated: T0, takenAt: T0, by: 'Juan Demo', photos: [], details: [], defs: [def(st)] });
const PLAN = [sv(P.plan, 'gs1', 'Site', 'DEMO SITE 1', -1, { siteKind: 'Tower' }), sv(P.plan, 'gp1', 'Pole', 'CC-8501', 0), sv(P.plan, 'gp2', 'Pole', 'CC-8502', 1), sv(P.plan, 'gp3', 'Pole', 'CC-8503', 2),
  sv(P.plan, 'gf1', 'ODF', 'ODF-0001', 3), sv(P.plan, 'gc1', 'Closure', 'CL-0001', 1, { lat: LA0 + 0.00001 })];
const LINKS = [['gs1', 'gp1', 'F12'], ['gp1', 'gp2', 'F12'], ['gp2', 'gp3', 'F12'], ['gp3', 'gf1', 'F12']];
const am = (stage, extra) => ({ mode: 'acceptance', stage, contractor: 'DEMO CONTRACTOR', site: 'DEMO SITE', ...(extra || {}) });
const PROJECTS = {
  [P.new]: { recs: [], meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [] } },
  [P.plan]: { recs: PLAN, meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [] } },
  [P.poles]: { recs: poles(P.poles, 3, { tag: 'galpl', first: 8601 }), meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [] } },
  [P.fat]: { recs: [acc('ga1', P.fat, 'CC-8701', 0, 'Rectified')], meta: am('FAT', { fromPat: P.patDone, fromStage: 'Cleanup' }) },
  [P.patDone]: { recs: [acc('ga2', P.patDone, 'CC-8711', 1, 'Open')], meta: am('PAT', { completedAt: DONE }) },
  [P.many]: { recs: poles(P.many, 120, { tag: 'galmany', first: 8801 }), meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [] } },
};
/** The strip's words for each step, read from app.js (STRIP_LINES): { 'Link the route': ['Link the route', line, button], … }. */
const LINES = (() => { const t = src('app.js'), a = t.indexOf('const STRIP_LINES = {'), b = t.indexOf('};', a), out = {};
  for (const m of t.slice(a, b).matchAll(/'([^']+)': \['([^']*)', '([^']*)', '([^']*)'\]/g)) out[m[1]] = [m[2], m[3], m[4]];
  assert.ok(Object.keys(out).length >= 10, 'STRIP_LINES read from app.js'); return out; })();

/** The camera's picture: a made-up scene (sky, a grey pole with two wires, grass, grain), 720 x 1280, one frame of a Y4M video, written here and
 *  not stored. The browser's own test pattern has no detail, and the app refuses such a photo (as it should). */
function video(file) {
  const W = 720, H = 1280, y = Buffer.alloc(W * H), uv = Buffer.alloc((W / 2) * (H / 2) * 2, 128); let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff - 0.5; };
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    let v = r < 1000 ? 180 : 95; if (c >= 260 && c < 460) v = 125 + ((c - 260) % 23 < 2 ? -40 : 0); if (Math.abs(r - 230 - c * 0.08) < 3 || Math.abs(r - 360 - c * 0.08) < 3) v = 25;
    y[r * W + c] = Math.max(0, Math.min(255, Math.round(v + rnd() * (r < 1000 ? 14 : 40))));
  }
  fs.writeFileSync(file, Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${H} F30:1 Ip A1:1 C420jpeg\nFRAME\n`), y, uv]));
}
let env, A, vdir;
before(async () => {
  vdir = fs.mkdtempSync(path.join(os.tmpdir(), 'gesaa-gallery-cam-')); const vid = path.join(vdir, 'pole.y4m'); video(vid);
  env = await start({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${vid}`] }); // (the fake camera: a capture as on a phone)
  A = await open(env, { projects: PROJECTS, project: P.new, ctx: { permissions: ['geolocation', 'camera'], geolocation: { latitude: LA0, longitude: LO0, accuracy: 3 } } });
});
after(async () => { if (env) await env.stop(); if (vdir) fs.rmSync(vdir, { recursive: true, force: true }); });

const page = () => A.page;
/** What a phone shows at the bottom right: the round button, its badge, the strip's words, the map buttons. */
const look = (pg) => pg.evaluate(() => {
  const $ = (id) => document.getElementById(id), R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const vis = (e) => !!e && e.getClientRects().length > 0 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const g = $('sumIcon'), c = $('sumCount'), ms = $('mapSummary');
  const btns = [...document.querySelectorAll('.mapbtns > button')].filter(vis).map((b) => ({ id: b.id, ...R(b) }));
  return { icon: vis(g), rect: R(g), state: g.dataset.state, label: g.getAttribute('aria-label'), title: g.title, uses: [...g.querySelectorAll('use')].map((u) => u.getAttribute('href')),
    own: [...g.childNodes].filter((n) => n !== c).map((n) => n.textContent).join('').trim(), badge: vis(c) ? c.textContent : null, msText: ms.innerText.trim(),
    words: ['sumTitle', 'sumSub', 'sumStep', 'sumRecords', 'sumPills'].filter((id) => vis($(id))), btns, w: innerWidth, h: innerHeight, bar: R($('bottombar')),
    routing: document.body.classList.contains('routing'), xcbar: document.body.classList.contains('xcbar'), strip: vis(ms) && ms.getBoundingClientRect().width > 60 };
});
/** The records opened by the round button: the view, and the Next block at their top. The records are closed again after. */
async function next(pg) {
  await pg.click('#sumIcon'); await pg.waitForSelector('#list:not([hidden])', { timeout: 8000 }); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => { const $ = (id) => document.getElementById(id), L = $('listNext'), on = !L.hidden && L.getClientRects().length > 0, b = $('listNextStep');
    return { on, title: on ? $('listNextTitle').textContent : null, line: on ? $('listNextSub').textContent : null, btn: on ? b.textContent.trim() : null, ico: on ? b.dataset.ico : null,
      use: on ? b.querySelector('use').getAttribute('href') : null, view: $('list').dataset.view || 'list', photosSel: ($('listViewPhotos') || {}).getAttribute ? $('listViewPhotos').getAttribute('aria-selected') : null }; });
  return r;
}
const back = async (pg) => { await closeAll(pg); await pg.waitForTimeout(200); };
/** A capture as the user makes it: the camera, the shutter, the ID, Save. */
async function capture(pg, id, k) {
  const at = { latitude: LA0 + k * 0.0004, longitude: LO0, accuracy: 3 }, gps = setInterval(() => { A.ctx.setGeolocation(at).catch(() => {}); }, 1000); // (a phone's GPS: a fix every second)
  try {
    await A.ctx.setGeolocation(at); await pg.waitForTimeout(1300);
    await pg.click('#captureBtn'); await pg.waitForSelector('#shutter', { state: 'visible', timeout: 15000 }); await pg.waitForTimeout(1300);
    await pg.click('#shutter'); await pg.waitForTimeout(2500);
    try { if (await pg.isVisible('#scanSkip')) await pg.click('#scanSkip', { timeout: 3000 }); } catch { /* the ID reader finished by itself */ }
    await pg.waitForSelector('#editor:not([hidden])', { timeout: 15000 }); await pg.waitForTimeout(600);
    await pg.fill('#poleId', id);
    await pg.evaluate(() => [...document.querySelectorAll('#edSave, #edSaveTop')].find((e) => e.getClientRects().length).click());
    for (let i = 0; i < 3; i++) { const q = await asked(pg, 1500); if (!q) break; await press(pg, q.b.find((x) => /save|yes|keep|ok/i.test(x)) || q.b[q.b.length - 1]); }
    await pg.waitForSelector('#editor', { state: 'hidden', timeout: 15000 }); await pg.waitForTimeout(700);
  } finally { clearInterval(gps); }
}
/** A record deleted as the user does it: its record opened, the red bin, Delete. */
async function remove(pg, poleId) {
  const id = await pg.evaluate((x) => (window.__polecam.points.find((p) => p.poleId === x && p.project === window.__polecam.S.project) || {}).id, poleId); assert.ok(id, `${poleId} is there`);
  await pg.evaluate((x) => window.__polecam.openEditorFor(x), id); await pg.waitForSelector('#editor:not([hidden])', { timeout: 10000 }); await pg.waitForTimeout(400);
  await pg.click('#edTrash'); const q = await asked(pg, 6000); assert.ok(q && /^Delete /.test(q.t), `the question: ${JSON.stringify(q)}`); await press(pg, 'Delete');
  await pg.waitForSelector('#editor', { state: 'hidden', timeout: 10000 }); await pg.waitForTimeout(600); await back(pg);
}
/** A project opened from Projects, as the user does it; a completed one from its Completed list (and the list set back to In progress). */
async function use(pg, n) {
  if (n !== P.patDone) { await openProject(pg, n); return; }
  await closeAll(pg); if (await pg.evaluate((x) => window.__polecam.S.project === x, n)) return;
  const chip = (re) => pg.evaluate((r) => { const b = [...document.querySelectorAll('#projects button')].find((x) => new RegExp(r).test(x.textContent.trim())); if (!b) throw new Error(`no chip ${r}`); b.click(); }, re);
  await pg.click('#projectBtn'); await pg.waitForSelector('#projects:not([hidden])', { timeout: 8000 }); await pg.waitForTimeout(400);
  await chip('^Completed · '); await pg.waitForTimeout(400);
  await pg.evaluate((x) => { const c = [...document.querySelectorAll('#taskList [data-name]')].find((e) => e.dataset.name === x); if (!c) throw new Error(`no card for ${x}`); (c.matches('.task') ? c : c.querySelector('.task') || c).click(); }, n);
  for (let i = 0; i < 60; i++) { await pg.waitForTimeout(150); if (await pg.evaluate((x) => window.__polecam.S.project === x, n)) break; }
  await pg.waitForTimeout(500); await closeAll(pg);
  await pg.click('#projectBtn'); await pg.waitForSelector('#projects:not([hidden])', { timeout: 8000 }); await pg.waitForTimeout(300); await chip('^In progress · '); await pg.waitForTimeout(200); await closeAll(pg);
  assert.equal(await pg.evaluate(() => window.__polecam.S.project), n, `${n} is the open project`);
}
const noStrip = (s, when) => { assert.deepEqual(s.words, [], `${when}: none of the strip's words show: ${JSON.stringify(s)}`); assert.equal(s.strip, false, `${when}: no strip across the map`); };

test('1. a new survey project with no captures: no words over the map; the round button at the bottom right with no badge, the map buttons just above it; a tap left of it reaches the map', async () => {
  const pg = page(); await use(pg, P.new);
  const s = await look(pg);
  noStrip(s, 'new project'); assert.equal(s.msText, '', '#mapSummary shows no text');
  assert.ok(s.icon, 'the round button shows'); assert.equal(s.badge, null, 'no badge in a new project');
  assert.ok(s.rect.w >= 44 && s.rect.h >= 44, `44 px or more: ${JSON.stringify(s.rect)}`);
  assert.ok(s.rect.r <= s.w && s.rect.r >= s.w - 40, `at the right edge: ${JSON.stringify(s.rect)} of ${s.w}`); assert.ok(s.rect.b <= s.bar.t, 'above the bottom bar');
  const low = s.btns.reduce((m, b) => (b.b > m.b ? b : m), { b: -1 });
  assert.ok(low.b <= s.rect.t && s.rect.t - low.b <= 24, `the map buttons sit just above it: ${low.id} ${low.b} / ${s.rect.t}`);
  const hit = await pg.evaluate(({ l, t, b }) => { const out = []; for (let x = 6; x < l - 4; x += 16) for (const y of [t + 4, (t + b) / 2, b - 4]) { const e = document.elementFromPoint(x, y); out.push({ x, y, strip: !!(e && e.closest('#mapSummary')), map: !!(e && e.closest('#map')) }); }
    const e = document.elementFromPoint(l - 24, (t + b) / 2); return { out, near: !!(e && e.closest('#map')) && !e.closest('#mapSummary') }; }, s.rect);
  assert.deepEqual(hit.out.filter((p) => p.strip), [], 'nothing of the strip catches taps across the bottom of the map');
  assert.ok(hit.near, 'a tap just left of the round button reaches the map');
});

test('2. captures with the camera count on the badge (1, then 3); deleting one shows 2, deleting all shows no badge; never a strip', async () => {
  const pg = page(); await use(pg, P.new);
  await capture(pg, 'CC-8901', 1);
  let s = await look(pg); noStrip(s, 'one capture'); assert.equal(s.badge, '1', `one capture: ${JSON.stringify(s)}`); assert.match(s.label, /\b1 captured\b/);
  assert.ok(await pg.evaluate(() => document.getElementById('sumCount').classList.contains('pop')), 'the first capture pops the badge');
  await capture(pg, 'CC-8902', 2); await capture(pg, 'CC-8903', 3);
  s = await look(pg); noStrip(s, 'three captures'); assert.equal(s.badge, '3'); assert.match(s.label, /\b3 captured\b/); assert.equal(s.title, 'Records and photos (3)');
  await remove(pg, 'CC-8902');
  s = await look(pg); noStrip(s, 'one deleted'); assert.equal(s.badge, '2');
  await remove(pg, 'CC-8901'); await remove(pg, 'CC-8903');
  s = await look(pg); noStrip(s, 'all deleted'); assert.equal(s.badge, null, 'no badge'); assert.ok(s.icon, 'the round button stays'); assert.match(s.label, /\b0 captured\b/);
});

test('3. the gallery icon in every state, never the camera; the state by data-state; the count and the step in its label, no text', async () => {
  const pg = page(); const now = new Date(Date.now() + 60000).toISOString();
  const cases = [[P.plan, null, 'step', 6, /Next: Link the route$/], [P.plan, { links: LINKS, planAt: now, exports: { backup: now, dxf: now } }, 'ready', 6, /Next: Complete$/],
    [P.fat, null, 'visit', 1, /Next: CC-8701 · Pole$/], [P.patDone, null, 'none', 1, /captured\.$/]];
  try {
    for (const [n, m, st, cnt, lab] of cases) {
      if (m) await metaEdit(pg, n, m); await use(pg, n); if (m) await pg.evaluate(() => window.__polecam.renderPoles()); await pg.waitForTimeout(500);
      const s = await look(pg);
      assert.equal(s.state, st, `${n}: ${JSON.stringify(s)}`); assert.ok(s.icon, `${n}: shown`); noStrip(s, n);
      assert.deepEqual(s.uses, ['#i-gallery'], `${n}: the gallery icon only`); assert.ok(!s.uses.includes('#i-cam'), 'never the camera');
      assert.equal(s.own, '', `${n}: no words on the button`); assert.equal(s.badge, String(cnt));
      assert.match(s.label, new RegExp(`^Records and photos: ${cnt} captured\\.`)); assert.match(s.label, lab); assert.equal(s.title, `Records and photos (${cnt})`);
    }
  } finally { await metaEdit(pg, P.plan, { links: [], planAt: null, exports: {} }); await pg.evaluate(() => window.__polecam.renderPoles()); }
});

test('4. a tap on the round button: the records on Photos with the Next block at their top, the strip\'s own words (STRIP_LINES) and the step\'s icon; its button runs the step', async () => {
  const pg = page();
  await use(pg, P.poles);
  await closeAll(pg); await pg.click('#findBtn'); await pg.waitForSelector('#find:not([hidden])', { timeout: 8000 }); await pg.click('#findAll'); await pg.waitForSelector('#list:not([hidden])', { timeout: 8000 });
  if (await pg.getAttribute('#listViewList', 'aria-selected') !== 'true') await pg.click('#listViewList'); await pg.waitForTimeout(300); // (List used last)
  assert.equal(await pg.evaluate(() => document.getElementById('list').dataset.view), 'list'); await back(pg);
  let r = await next(pg); const cap = LINES['Site, ODF / ODC and POI'];
  assert.deepEqual([r.view, r.photosSel], ['photos', 'true'], 'the round button opens the records on Photos, also when List was used last');
  assert.ok(r.on, 'the Next block shows'); assert.deepEqual([r.title, r.line, r.btn], [`Next: ${cap[0]}`, cap[1], cap[2]]);
  assert.equal(r.ico, 'i-cam', 'a capture step: the camera'); assert.equal(r.use, '#i-cam');
  await back(pg);
  await use(pg, P.plan);
  r = await next(pg); const rt = LINES['Link the route'];
  assert.deepEqual([r.title, r.line, r.btn], [`Next: ${rt[0]}`, rt[1], rt[2]]); assert.equal(r.ico, 'i-route', 'Link the route: the route'); assert.equal(r.use, '#i-route');
  await pg.click('#listNextStep'); await pg.waitForTimeout(800);
  assert.ok(await pg.evaluate(() => document.getElementById('list').hidden), 'the records close first');
  assert.ok(await pg.evaluate(() => document.body.classList.contains('routing')), 'the step ran: route mode is on');
  await pg.click('#routeBtn'); await pg.waitForTimeout(600); assert.equal(await pg.evaluate(() => document.body.classList.contains('routing')), false);
});

test('5. a completed PAT: the round button is white with its count, and the records show no Next block', async () => {
  const pg = page(); await use(pg, P.patDone);
  const s = await look(pg); assert.equal(s.state, 'none'); assert.equal(s.badge, '1');
  const bg = await pg.evaluate(() => getComputedStyle(document.getElementById('sumIcon')).backgroundColor); assert.equal(bg, 'rgb(255, 255, 255)', 'white in the light look');
  const r = await next(pg); assert.equal(r.on, false, 'no Next block'); await back(pg);
});

test('6. 120 records: the badge reads 99+, the label the real count', async () => {
  const pg = page(); await use(pg, P.many);
  const s = await look(pg); assert.equal(s.badge, '99+'); assert.match(s.label, /^Records and photos: 120 captured\./); assert.equal(s.title, 'Records and photos (120)');
  const fit = await pg.evaluate(() => { const c = document.getElementById('sumCount'); return c.scrollWidth <= c.clientWidth + 1 && c.getBoundingClientRect().right <= innerWidth; }); assert.ok(fit, 'the badge is not cut');
});

test('7. route editing and the existing-cable bar hide the round button and the strip; both come back as they were', async () => {
  const pg = page(); await use(pg, P.plan);
  const s0 = await look(pg); assert.ok(s0.icon);
  await pg.click('#routeBtn'); await pg.waitForTimeout(700);
  let s = await look(pg); assert.ok(s.routing, 'route editing'); assert.equal(s.icon, false, 'no round button while routing'); noStrip(s, 'routing');
  await pg.click('#routeBtn'); await pg.waitForTimeout(700);
  s = await look(pg); assert.ok(!s.routing); assert.ok(s.icon, 'back after routing'); assert.deepEqual([s.state, s.badge, s.label], [s0.state, s0.badge, s0.label], 'as it was');
  await pg.evaluate(() => window.__polecam.xc.start()); await pg.waitForTimeout(700);
  s = await look(pg); assert.ok(s.xcbar, 'the existing-cable bar'); assert.equal(s.icon, false, 'no round button under the existing-cable bar'); noStrip(s, 'existing cable');
  await pg.evaluate(() => document.querySelector('#xcBar [data-xc="cancel"]').click()); await pg.waitForTimeout(500);
  if (await pg.evaluate(() => document.body.classList.contains('routing'))) { await pg.click('#routeBtn'); await pg.waitForTimeout(600); }
  s = await look(pg); assert.ok(!s.xcbar && !s.routing); assert.ok(s.icon, 'back after the existing-cable bar'); assert.deepEqual([s.state, s.badge, s.label], [s0.state, s0.badge, s0.label], 'as it was');
});

test('8. a computer (1280 x 800): the strip as before, with and without captures; no round button; no Next block in the records', async () => {
  const D = await open(env, { projects: PROJECTS, project: P.new, dev: { ...COMPUTER, viewport: { width: 1280, height: 800 } } });
  try {
    const pg = D.page; assert.ok(await pg.evaluate(() => document.body.classList.contains('deskpane')), 'the computer layout');
    await pg.click('#captureBtn'); await pg.waitForTimeout(400); assert.ok(await pg.evaluate(() => document.body.classList.contains('gg-cap')), 'the Capture view (the Globe view has no strip, as before)');
    for (const n of [P.new, P.plan]) {
      await use(pg, n);
      const s = await look(pg);
      assert.ok(s.strip, `${n}: the strip shows`); assert.equal(s.icon, false, `${n}: no round button`);
      assert.ok(s.words.includes('sumTitle') && s.words.includes('sumRecords'), `${n}: its words and Records: ${JSON.stringify(s.words)}`);
      if (n === P.plan) assert.equal(await pg.textContent('#sumTitle'), 'Next: Link the route');
      await pg.click('#sumRecords'); await pg.waitForSelector('#list:not([hidden])', { timeout: 8000 }); await pg.waitForTimeout(300);
      assert.equal(await pg.evaluate(() => { const L = document.getElementById('listNext'); return !L.hidden && L.getClientRects().length > 0; }), false, `${n}: no Next block`);
      await closeAll(pg);
    }
    assert.deepEqual(D.errors, [], 'no page errors on the computer');
  } finally { await D.ctx.close(); }
});

test('9. keyboard: Tab reaches the round button, Enter opens the records, closing them puts the focus back on it', async () => {
  const pg = page(); await use(pg, P.plan);
  await pg.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); });
  let at = '';
  for (let i = 0; i < 120 && at !== 'sumIcon'; i++) { await pg.keyboard.press('Tab'); at = await pg.evaluate(() => document.activeElement && document.activeElement.id); }
  assert.equal(at, 'sumIcon', 'Tab reaches the round button');
  await pg.keyboard.press('Enter'); await pg.waitForSelector('#list:not([hidden])', { timeout: 8000 }); await pg.waitForTimeout(300);
  await pg.focus('#list [data-close]'); await pg.keyboard.press('Enter'); await pg.waitForSelector('#list', { state: 'hidden', timeout: 8000 }); await pg.waitForTimeout(400);
  assert.equal(await pg.evaluate(() => document.activeElement && document.activeElement.id), 'sumIcon', 'the focus is back on the round button');
});

test('360 x 740 at the largest text size: the round button and its badge fit, clear of the map buttons and the bottom bar; no page errors', async () => {
  const pg = page(); await pg.setViewportSize({ width: 360, height: 740 });
  await pg.evaluate(() => { const pc = window.__polecam; pc.S.textScale = 1.45; pc.persist(); document.documentElement.style.setProperty('--fs', '1.45'); });
  for (const n of [P.plan, P.many, P.fat]) {
    await use(pg, n); await pg.waitForTimeout(400);
    const s = await look(pg); noStrip(s, n);
    assert.ok(s.rect.l >= 0 && s.rect.r <= s.w && s.rect.t >= 0 && s.rect.b <= s.bar.t, `${n}: on the screen above the bottom bar: ${JSON.stringify(s.rect)}`);
    const over = s.btns.filter((b) => b.l < s.rect.r && s.rect.l < b.r && b.t < s.rect.b && s.rect.t < b.b).map((b) => b.id); assert.deepEqual(over, [], `${n}: over no map button`);
    const c = await pg.evaluate(() => { const e = document.getElementById('sumCount'), r = e.getBoundingClientRect(); return { cut: e.scrollWidth > e.clientWidth + 1, r: r.right, t: r.top, w: innerWidth, fs: parseFloat(getComputedStyle(e).fontSize) }; });
    assert.ok(!c.cut && c.r <= c.w && c.t >= 0 && c.fs >= 13, `${n}: the badge is readable and not cut: ${JSON.stringify(c)}`);
  }
  assert.deepEqual(A.errors, [], 'no page errors');
});
