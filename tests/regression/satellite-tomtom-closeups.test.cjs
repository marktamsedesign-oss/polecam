/* Regression test. What the owner asked (2026-12-16 prompt, 17 Dec 2026): "already have a key from tomtom free teir. i want to use the satellite
   map service and in partner with the esri, esri will be the main satellite service and tomtom will takeover if the tiles on a specific zoom is
   not available on the esri and is available on the tomtom." And: "'Free to use only': TomTom must never cost me anything."
   Found: 2026-12-16 (the owner's prompt; asked 17 Dec 2026). Fixed in: Beta 7.60 / 2.45.61, with the online sheet script v2.43.12.
   Here, without a screen (modules/satclose/satcore.js and the files):
   - Esri's tile map read in blocks of 32 × 32 (a 422: no tiles; an answer smaller than asked; a capped memory);
   - the choice: below "TomTom from zoom": Esri; Esri has every tile: Esri; a quarter or more missing: TomTom; less: Esri enlarged; back to Esri only
     under a tenth or on zooming out; TomTom never asked to decide; Esri's deepest real level for a missing tile;
   - the counts per UTC day and month (no place, key or URL), the caps (a day per phone; a month: the sheet's total and this phone's unsent counts),
     sent once (a batch confirmed, then taken off);
   - TomTom's answers: 401/403 pause until another key; 429: once again after 2 s, 3 in a row 15 minutes, 3 such pauses: until tomorrow; a quota
     429: until tomorrow; 5xx: no pause; after a pause one probe; the pause toasts word for word;
   - TomTom's own queue: 2 at a time, 5 a second, newest first, tiles gone dropped;
   - the key: shown "…" and its last 4, taken out of any text; never in the repository (only the made-up TEST-KEY-0000 in the tests);
   - nothing of TomTom stored (no IndexedDB, no Cache Storage, no-store; sw.js returns early for api.tomtom.com); TomTom only in modules/satclose,
     never in the Drawing, the vicinity or CEF map, exports, packs or the Globe; the key in the TomTom-Api-Key header; no TomTom SDK;
   - the version numbers, SHELL, the tutorial topics, the README and CLAUDE.md sections; the sheet script v2.43.12's stub test.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Run: node --test tests/regression/satellite-tomtom-closeups.test.cjs */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync, execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..', 'app');
const SC = require('../../app/modules/satclose/satcore.js');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const T0 = Date.UTC(2026, 11, 17, 10, 0, 0);

test('Esri\'s tile map: blocks of 32 × 32, a 422 is no tiles, an answer smaller than asked, kept in a capped memory', () => {
  const b = SC.blockOf(19, 443944, 251762);
  assert.deepEqual([b.z, b.row, b.col, b.w, b.h, b.key], [19, 251744, 443936, 32, 32, '19/251744/443936']);
  assert.match(SC.tilemapUrl(b), /^https:\/\/server\.arcgisonline\.com\/ArcGIS\/rest\/services\/World_Imagery\/MapServer\/tilemap\/19\/251744\/443936\/32\/32\?f=json$/);
  assert.deepEqual(SC.blockOf(3, 5, 6).w, 8, 'a level smaller than a block: the whole level');
  assert.equal(SC.parseTilemap(b, 422, null).data.every((v) => v === 0), true, '422: no tiles');
  assert.equal(SC.parseTilemap(b, 500, null), null); assert.equal(SC.parseTilemap(b, 200, { error: 1 }), null);
  const part = SC.parseTilemap(b, 200, { data: Array(16 * 8).fill(1), location: { left: b.col, top: b.row, width: 16, height: 8 }, valid: true });
  assert.equal(part.data.reduce((a, v) => a + v, 0), 128, 'a smaller answer: only its tiles are 1');
  const cov = new SC.Coverage(3, 12); cov.put(b, part);
  assert.equal(cov.get(19, b.col, b.row), 1); assert.equal(cov.get(19, b.col + 20, b.row), 0); assert.equal(cov.get(19, b.col + 40, b.row), undefined, 'another block: not known');
  assert.equal(cov.get(12, 1, 1), 1, 'up to level 12: every tile (not asked)');
  for (let i = 1; i <= 4; i++) cov.put(SC.blockOf(18, i * 32, 0), { data: new Uint8Array(1024) });
  assert.equal(cov.m.size, 3, 'capped'); assert.equal(cov.has(b.key), false, 'the oldest dropped');
});

test('the choice: Esri unless a quarter is missing; back only under a tenth or zooming out; Esri\'s deepest real level', () => {
  const cov = new SC.Coverage(100, 12), cfg = SC.cfgFrom({ on: true });
  const b19 = SC.blockOf(19, 0, 0), b18 = SC.blockOf(18, 0, 0);
  const d19 = new Uint8Array(1024); const tiles = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) tiles.push({ x, y }); // 20 tiles on screen
  const set = (n) => { d19.fill(1); tiles.slice(0, n).forEach((t) => { d19[t.y * 32 + t.x] = 0; }); cov.put(b19, { data: d19 }); };
  cov.put(b18, { data: new Uint8Array(1024).fill(1) });
  const D = (n, cur, more) => { set(n); return SC.decide({ z: 19, tiles, cov, cfg, current: cur, ttUsable: true, ...(more || {}) }).use; };
  assert.equal(D(0, 'esri'), 'esri', 'every tile: Esri');
  assert.equal(D(4, 'esri'), 'esri', 'a fifth missing: Esri (enlarged)');
  assert.equal(D(5, 'esri'), 'tomtom', 'a quarter missing: TomTom');
  assert.equal(D(3, 'tomtom'), 'tomtom', 'TomTom showing, 15 % missing: stays');
  assert.equal(D(2, 'tomtom'), 'tomtom', '10 %: stays');
  assert.equal(D(1, 'tomtom'), 'esri', 'under a tenth: back to Esri');
  assert.equal(D(3, 'tomtom', { zoomedOut: true }), 'esri', 'zoomed out: chosen as from Esri');
  assert.equal(D(20, 'esri', { z: 14 }), 'esri', 'below TomTom from zoom: Esri always');
  assert.equal(D(20, 'esri', { ttUsable: false }), 'esri', 'TomTom may not be used: Esri');
  assert.equal(SC.decide({ z: 19, tiles: [{ x: 900, y: 900 }], cov, cfg, current: 'esri', ttUsable: true }).known, false, 'not known yet: wait (Esri)');
  assert.equal(SC.decide({ z: 21, tiles, cov, cfg, current: 'esri', ttUsable: true }).use, 'tomtom', 'zoom 21: tiles of 19');
  set(20); assert.equal(SC.deepest(cov, 19, 3, 2, 19, false), 18, 'Esri\'s deepest real level: 18');
  const fc = new SC.Coverage(100, 12); assert.equal(SC.esriHas(fc, 19, 1, 1, 18, true), 0, 'tile map not read: "Esri ends at zoom"'); assert.equal(SC.esriHas(fc, 18, 1, 1, 18, true), 1);
  assert.equal(SC.decide({ z: 19, tiles, cov: fc, cfg: SC.cfgFrom({ on: true, esriEnd: 18 }), failed: true, current: 'esri', ttUsable: true }).use, 'tomtom');
  const src = rd('modules/satclose/satmap.js'), ev = src.slice(src.indexOf('async function evaluate()'), src.indexOf('function swap('));
  assert.doesNotMatch(ev, /ttGet|TT_SAT|fetch/, 'the choice never asks TomTom');
});

test('the counts: per UTC day and month, no place, key or URL; the caps; sent once', () => {
  let u = null; for (let i = 0; i < 3; i++) u = SC.useAdd(u, 'sat', T0); u = SC.useAdd(u, 'vec', T0); u = SC.useAdd(u, 'oth', T0);
  assert.deepEqual([u.day, u.mon, u.d, u.m], ['2026-12-17', '2026-12', { sat: 3, vec: 1, oth: 1 }, { sat: 3, vec: 1, oth: 1 }]);
  assert.deepEqual(Object.keys(u).sort(), ['d', 'day', 'm', 'mon', 'q'], 'only counts and dates');
  const next = SC.useRoll(u, Date.UTC(2026, 11, 18, 0, 0, 1)); assert.deepEqual([next.d.sat, next.m.sat], [0, 3], 'a new UTC day: the day starts again, the month goes on');
  assert.equal(SC.useRoll(u, Date.UTC(2027, 0, 1)).m.sat, 0, 'a new UTC month');
  const cfg = SC.cfgFrom({ on: true, satDay: 3, vecDay: 5, satMonth: 100, monthSat: 97 });
  assert.equal(SC.capHit(u, cfg, 'sat', T0).why, 'month', 'the month: the sheet\'s 97 + this phone\'s 3 unsent');
  assert.equal(SC.capHit(u, SC.cfgFrom({ on: true, satDay: 3 }), 'sat', T0).why, 'day');
  assert.equal(SC.capHit(u, SC.cfgFrom({ on: true, satDay: 3 }), 'sat', T0).until, Date.UTC(2026, 11, 18), 'until the next UTC day');
  assert.equal(SC.capHit(u, cfg, 'sat', T0).until, Date.UTC(2027, 0, 1), 'until the next UTC month');
  assert.equal(SC.capHit(u, SC.cfgFrom({ on: true }), 'vec', T0), null);
  assert.deepEqual(SC.cfgFrom(null), { on: false, fromZoom: 15, esriEnd: 19, satDay: 300, vecDay: 150, satMonth: 180000, vecMonth: 180000, monthSat: 0, monthVec: 0 }, 'blank: the defaults, off');
  const rows = SC.useUnsent(u); assert.deepEqual(rows, [{ date: '2026-12-17', sat: 3, vec: 1, oth: 1 }]);
  u = SC.useAdd(u, 'sat', T0); const sent = SC.useSent(u, rows, T0);
  assert.deepEqual(SC.useUnsent(sent), [{ date: '2026-12-17', sat: 1, vec: 0, oth: 0 }], 'what was counted after the batch stays to send');
  const app = rd('app.js');
  assert.match(app, /S\.ttSend = \{ id: `mu\$\{/, 'one batch, its id'); assert.match(app, /if \(j && j\.ok && j\.id === b\.id\)/, 'taken off only when the sheet confirms that batch');
});

test('TomTom\'s answers: the pauses, the probe, the toasts', () => {
  const tail = '…0000';
  let a = SC.onAnswer(null, 403, T0, tail); assert.deepEqual([a.act, a.pause.why], ['pause', 'key']);
  assert.ok(SC.pausedNow(a.g, T0 + 864e5 * 40, tail), 'a refused key: paused until another key');
  assert.equal(SC.pausedNow(a.g, T0, '…1111'), null, 'another key: not paused');
  assert.equal(SC.onAnswer(null, 401, T0, tail).pause.why, 'key', '401 as 403 (TomTom answers 401 to a key it does not know)');
  a = SC.onAnswer(null, 429, T0, tail, '{"detailedError":{"message":"Too many requests per second"}}', {}, false); assert.equal(a.act, 'retry', '429: once again');
  let g = null; for (let i = 0; i < 2; i++) { a = SC.onAnswer(g, 429, T0, tail, '', {}, true); g = a.g; assert.equal(a.act, 'fail'); }
  a = SC.onAnswer(g, 429, T0, tail, '', {}, true); assert.deepEqual([a.pause.why, a.pause.until], ['rate', T0 + 15 * 60000], '3 in a row: 15 minutes');
  g = a.g; for (let p = 0; p < 2; p++) for (let i = 0; i < 3; i++) { a = SC.onAnswer(g, 429, T0 + 1000, tail, '', {}, true); g = a.g; }
  assert.deepEqual([a.pause.why, a.pause.until], ['rateday', Date.UTC(2026, 11, 18)], '3 such pauses in a UTC day: until tomorrow');
  a = SC.onAnswer(null, 429, T0, tail, '{"detailedError":{"code":"TooManyRequests","message":"Developer Over Quota"}}', {}, false); assert.deepEqual([a.pause.why, a.pause.until], ['quota', Date.UTC(2026, 11, 18)], 'quota: until tomorrow');
  assert.equal(SC.kind429('daily quota limit exceeded'), 'quota'); assert.equal(SC.kind429('Too many requests per second'), 'rate'); assert.equal(SC.kind429(''), 'rate');
  assert.equal(SC.onAnswer(null, 503, T0, tail).act, 'fail', '5xx: no pause'); assert.equal(SC.onAnswer(null, 503, T0, tail).g.pause, null);
  a = SC.onAnswer(null, 429, T0, tail, 'quota', {}, false); assert.equal(a.g.probe, true, 'after a pause: a probe');
  a = SC.onAnswer(a.g, 200, Date.UTC(2026, 11, 18, 1), tail); assert.deepEqual([a.act, a.g.pause, a.g.probe], ['ok', null, false], 'the probe answered: TomTom again');
  assert.equal(SC.noImagery(204, '', 0), true); assert.equal(SC.noImagery(404, '', 0), true); assert.equal(SC.noImagery(200, 'image/jpeg', 30000, false), false); assert.equal(SC.noImagery(200, 'image/jpeg', 30000, true), true, 'one colour'); assert.equal(SC.noImagery(200, 'application/json', 300), true);
  assert.equal(SC.pauseText('day'), 'TomTom close-ups are paused until tomorrow (free use for today is used up). Showing the closest Esri has.');
  assert.equal(SC.pauseText('month'), 'TomTom close-ups are paused until next month (free use for this month is used up). Showing the closest Esri has.');
  assert.match(SC.pauseText('key'), /TomTom refused the key, tell your admin/);
});

test('TomTom\'s queue: 2 at a time, 5 a second, newest first, tiles gone dropped', async () => {
  let now = 0, timers = []; const q = new SC.RateQueue({ now: () => now, later: (f, ms) => timers.push({ f, at: now + ms }) });
  let run = 0, most = 0; const order = [], starts = [], ends = [];
  const job = (i, alive) => ({ alive: alive || (() => true), go: () => new Promise((res) => { run++; most = Math.max(most, run); order.push(i); starts.push(now); ends.push(() => { run--; res(i); }); }) });
  const P = []; for (let i = 0; i < 9; i++) P.push(q.add(job(i, i === 3 ? () => false : undefined)));
  const tick = async () => { await new Promise((r) => setImmediate(r)); };
  for (let step = 0; step < 40; step++) {
    await tick(); if (ends.length) ends.shift()();
    await tick(); now += 100; const due = timers.filter((t) => t.at <= now); timers = timers.filter((t) => t.at > now); due.forEach((t) => t.f());
  }
  const got = await Promise.all(P);
  assert.ok(most <= 2, 'at most 2 at a time'); assert.equal(got[3], null, 'a tile gone: dropped, never asked'); assert.ok(!order.includes(3));
  assert.deepEqual(order.slice(0, 3), [0, 1, 8], 'the first two at once; then the newest waiting first');
  assert.ok(starts.every((t, i) => i < 5 || t - starts[i - 5] >= 1000), 'at most 5 a second');
});

test('the key: "…" and its last 4, out of any text; only a made-up key in the repository', () => {
  assert.equal(SC.keyTail('abcdEFGH1234'), '…1234');
  assert.equal(SC.scrub('x TEST-KEY-0000 y', 'TEST-KEY-0000'), 'x …0000 y');
  assert.equal(SC.scrub('https://api.tomtom.com/x?key=SECRETVALUE&apiVersion=2', ''), 'https://api.tomtom.com/x?key=…&apiVersion=2');
  assert.deepEqual(SC.scrubAny({ m: 'a TEST-KEY-0000' }, 'TEST-KEY-0000'), { m: 'a …0000' });
  const app = rd('app.js');
  assert.match(app, /if \(logScrub\) try \{ x\.e = logScrub\(x\.e\); if \(x\.d !== undefined\) x\.d = logScrub\(x\.d\);/, 'every log entry scrubbed');
  assert.match(app, /const TT_KEY_STORE = `\$\{STORE\}\.ttkey`;/, 'the key in its own storage, never in S');
  const tc = app.slice(app.indexOf('function ttClean('), app.indexOf('\n', app.indexOf('function ttClean('))); assert.ok(tc.length > 40); assert.doesNotMatch(tc, /key/, 'S.cloud.tt keeps no key');
  let files = []; try { files = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean); } catch (e) { files = []; }
  for (const f of files.concat(['modules/satclose/satcore.js', 'modules/satclose/satmap.js'])) {
    let t = ''; try { t = fs.readFileSync(path.join(ROOT, f), 'latin1'); } catch (e) { continue; }
    assert.ok(!/TomTom-Api-Key['"]?\s*:\s*['"][A-Za-z0-9]{20,}/.test(t) && !/api\.tomtom\.com[^\s'"`]*[?&]key=[A-Za-z0-9]{20,}/.test(t), `${f}: no TomTom key`);
  }
});

test('nothing of TomTom stored; TomTom only on the live maps; the header key; no TomTom SDK; the files and numbers', () => {
  const sm = rd('modules/satclose/satmap.js'), app = rd('app.js'), sw = rd('sw.js');
  assert.doesNotMatch(sm, /dbPut|indexedDB|caches\.|force-cache|localStorage/, 'satmap stores nothing');
  assert.match(sm, /headers: \{ 'TomTom-Api-Key': o\.key\(\) \}, cache: 'no-store'/, 'the key in the header; no-store');
  assert.match(sm, /keepBuffer: 1, updateWhenZooming: false, updateWhenIdle: true, detectRetina: false/);
  assert.match(sm, /URL\.revokeObjectURL\(e\.tile\._ou\)/, 'object URLs freed on tileunload');
  assert.doesNotMatch(app + sm, /tomtom-maps-sdk|@tomtom-international|tt\.map\(/i, 'no TomTom SDK');
  assert.doesNotMatch(app, /api\.tomtom\.com/, 'app.js asks TomTom only through satcore\'s addresses');
  const sat = (app.match(/satLayer\(/g) || []).length; assert.ok(sat >= 2);
  assert.match(app, /if \(src === 'satellite' && live\) \{ const sl = satLayer\(live\);/, 'only a live map (main, pin) gets it');
  assert.match(app, /tilePicture\(base === 'satellite' \? SAT_SOURCE : streetSource\(\)/, 'the Drawing\'s picture: Esri');
  for (const f of ['modules/globe/globe.js', 'modules/splice/splice.html', 'reports.js', 'dxftpl.js', 'forms.js']) { try { assert.doesNotMatch(rd(f), /tomtom/i, f); } catch (e) { if (e.code !== 'ENOENT') throw e; } }
  // sw.js returns early for another origin (api.tomtom.com): run its fetch handler on a stand-in
  let handler = null; const self = { location: new URL('https://example.github.io/polecam/'), addEventListener: (k, f) => { if (k === 'fetch') handler = f; }, skipWaiting() {}, clients: { claim() {} } };
  new Function('self', 'caches', 'fetch', sw)(self, {}, () => { throw new Error('fetched'); });
  let answered = false; handler({ request: { method: 'GET', url: 'https://api.tomtom.com/maps/orbis/display/satellite/tile/19/1/1?apiVersion=2', mode: 'cors' }, respondWith: () => { answered = true; } });
  assert.equal(answered, false, 'sw.js leaves TomTom\'s requests to the network (never a Cache Storage copy)');
  assert.match(sw, /'modules\/satclose\/satcore\.js', 'modules\/satclose\/satmap\.js'/, 'in SHELL');
  // The numbers (changed on purpose in Beta 7.61 / 2.45.62, see the README): this pinned 2.45.61 / 7.60 exactly, so every later version and
  // main (no "-b" part) failed it. Now: TomTom's version or later (the sheet's tt=1 read needs the app of 7.60), and the numbers agree.
  const V = /const VERSION = 'polecam-v(\d+\.\d+\.\d+)(?:-b(\d+\.\d+(?:\.\d+)?))?';/.exec(sw), AV = /const APP_VER = '([\d.]+)';/.exec(app), AB = /const APP_BETA = '([\d.]+)';/.exec(app);
  assert.ok(V && AV && AB, 'VERSION, APP_VER and APP_BETA found');
  const atLeast = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return true; };
  assert.equal(AV[1], V[1], 'APP_VER = VERSION'); assert.ok(atLeast(V[1], '2.45.61'), `version ${V[1]} is 2.45.61 or later`);
  if (V[2]) { assert.equal(AB[1], V[2], 'APP_BETA = the -b part of VERSION'); assert.ok(atLeast(V[2], '7.60'), `beta ${V[2]} is 7.60 or later`); }
  assert.match(rd('index.html'), /<script src="modules\/satclose\/satcore\.js"><\/script><script src="modules\/satclose\/satmap\.js"><\/script>/);
  assert.match(rd('index.html'), /Use TomTom close-ups where Esri has none/); assert.match(rd('index.html'), /Roads and names on TomTom close-ups/);
  assert.equal(SC.TERMS_URL, 'https://www.tomtom.com/en_gb/thirdpartyproductterms/');
  assert.equal(SC.ttAttr('©TomTom, ©OpenStreetMap'), '©TomTom, ©OpenStreetMap, Imagery ©2025 Vantor'); assert.equal(SC.ttAttr(''), '©TomTom, ©OpenStreetMap contributors, Imagery ©Vantor');
  const ttApp = app.slice(app.indexOf('const SAT = window.GeSatCore;'), app.indexOf('function baseLayer(src, live)')) + app.slice(app.indexOf('function renderTTUse()'), app.indexOf('async function renderOffline()'));
  assert.ok(ttApp.length > 3000);
  assert.match(ttApp, /never add a card and never buy a Prepaid Package/, 'the admin text says so');
  assert.doesNotMatch((ttApp + sm + rd('modules/satclose/satcore.js')).replace(/never buy a Prepaid Package/g, ''), /prepaid|upgrade|billing|payment|my\.tomtom\.com/i, 'never a payment step, never MyTomTom from the app');
});

test('the tutorial topics, the README and CLAUDE.md say it; the sheet script v2.43.12\'s stub test passes', () => {
  const sb = {}; require('vm').runInNewContext(rd('tutorial.js'), sb, { filename: 'tutorial.js' });
  const T = sb.GESAA_TUTORIAL.topics;
  const adm = T.find((t) => t.title === 'TomTom close-ups: get and enter the free key'), usr = T.find((t) => t.title === 'Satellite close-ups (TomTom)');
  assert.ok(adm && adm.aud === 'admin', 'the admin topic'); assert.ok(usr && usr.aud === 'user', 'the user topic');
  const at = adm.steps.map((s) => s.t).join(' ');
  for (const w of [/my\.tomtom\.com/, /never add (a|one)/i, /Prepaid Package/, /Map Display API/, /TomTom key/, /TomTom satellite/, /90 days/, /UTC/, /200,000/, /evaluation/i]) assert.match(at, w);
  const readme = rd('../README.md'), cl = rd('../CLAUDE.md');
  assert.match(readme, /beta 7\.60 \/ 2\.45\.61/i); assert.match(readme, /Map use/); assert.match(readme, /v2\.43\.12/);
  assert.match(cl, /## Satellite: Esri with TomTom close-ups \(beta 7\.60\)/);
  assert.match(rd('../tests/regression/REQUIRED.txt'), /^satellite-tomtom-closeups\.test\.cjs$/m); assert.match(rd('../tests/regression/REQUIRED.txt'), /^satellite-tomtom-closeups\.spec\.cjs$/m);
  const r = spawnSync(process.execPath, [path.join(__dirname, 'v243', 'sheet', 'sheet_stub_test_v24312.js')], { encoding: 'utf8', timeout: 300000 });
  const out = r.stdout || '', m = /^(\d+) passed, (\d+) failed/m.exec(out);
  assert.ok(m, 'no result line:\n' + out.slice(-2000) + (r.stderr || ''));
  assert.equal(+m[2], 0, out.split('\n').filter((l) => /^FAIL|^ +got/.test(l)).join('\n'));
  assert.ok(+m[1] >= 30, 'too few checks ran: ' + m[0]);
});
