/* (2.45.45, offline) The offline copy's rules, read from the files (no browser). The owner: "the app should be able to work as per last version
   loaded"; a phone sent showing "G-eSAA v2.15.0" over an empty map (a page and code of two versions, after an update on a weak signal).
   - sw.js's VERSION and app.js's APP_VER the same number (and on beta, VERSION's -b part and APP_BETA): sw.js keeps a new version only when
     its app.js is that number, so a release with the two apart would never reach the website's users.
   - sw.js: a new version waits, whole, until the app takes it ('gesaa-activate'); the app's own files from the copy in use.
   - index.html: the start check (GESAA_START) before the app's scripts, asked right after app.js; no "v2.15.0" placeholder.
   - app.js: says it started on its last line (window.__gesaaUp); takes a waiting version first thing.
   - (beta 7.51, one reload) app.js: a version that comes whole while the app is open is taken by itself, and the app loads again, only when the
     app has just started (or been come back to) and nothing is open; never twice within a minute (no loop of reloads).
   Run: node --test tests/offline.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..', 'app'), rd = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const sw = rd('sw.js'), app = rd('app.js'), html = rd('index.html');

test('sw.js VERSION and app.js APP_VER are the same number (and the beta part and APP_BETA)', () => {
  const v = /const VERSION = 'polecam-v(\d+\.\d+\.\d+)(?:-b(\d+(?:\.\d+){0,2}))?'/.exec(sw), a = /const APP_VER = '([\d.]+)'/.exec(app), b = /const APP_BETA = '([\d.]+)'/.exec(app);
  assert.ok(v && a, 'both found');
  assert.equal(a[1], v[1], `app.js APP_VER ${a[1]} and sw.js VERSION ${v[1]}: change them together (a version whose app.js is another number is not kept by sw.js)`);
  if (v[2]) assert.equal(b && b[1], v[2], `sw.js VERSION -b${v[2]} and app.js APP_BETA ${b && b[1]}: change them together`);
});

test('sw.js: one whole version at a time (it waits until the app takes it; the app\'s own files from the copy in use)', () => {
  const inst = /self\.addEventListener\('install'[\s\S]*?\n\}\);/.exec(sw);
  assert.ok(inst, 'the install step');
  assert.ok(!/skipWaiting/.test(inst[0]), 'no skipWaiting while installing: a new version never replaces the one under an open page');
  assert.match(inst[0], /addAll\(SHELL/); assert.match(inst[0], /APP_VER/, 'kept only when its app.js is this VERSION');
  assert.match(sw, /'gesaa-activate'[\s\S]{0,80}skipWaiting\(\)/, 'taken when the app says so');
  assert.match(sw, /SHELL_PATHS\.has\(u\.pathname\)\)\s*\{\s*e\.respondWith\(caches\.open\(CACHE\)\.then\(\(c\) => c\.match\(req/, 'the app\'s own files: the copy first');
  assert.ok(!/hit \|\| c\.match\('index\.html'\)\)\)\)/.test(sw), 'a missing script is never answered with the page');
});

test('index.html: the start check before the app\'s scripts, asked right after app.js; no stale version placeholder', () => {
  const g = html.indexOf('window.GESAA_START = {'), first = html.indexOf('<script src='), check = html.indexOf('<script src="app.js"></script>\n<script>if (window.GESAA_START) window.GESAA_START.check();</script>');
  assert.ok(g > 0 && g < first, 'GESAA_START defined before the first script file');
  assert.ok(check > 0, 'asked right after app.js (the APK workflows edit the app.js line itself: kept as it is)');
  assert.match(html, /<small id="brandVer"><\/small>/, 'no "v2.15.0" placeholder: app.js writes the version');
  assert.ok(!/<script src="https?:/.test(html), 'no script from the internet');
});

test('app.js: says it started on its last line, and takes a waiting whole version first thing', () => {
  assert.match(app, /\n {2}window\.__gesaaUp = true;[^\n]*\n\}\)\(\);\s*$/, 'window.__gesaaUp = true is the last line of app.js');
  const top = app.slice(0, 2500);
  assert.match(top, /'gesaa-activate'/, 'a waiting version taken before anything else');
});

test('(beta 7.51) app.js: a version that has come whole is taken by itself only just after a start, with nothing open, and never twice within a minute', () => {
  const a = app.indexOf("sw.register('sw.js')"), blk = app.slice(app.lastIndexOf('(beta 7.51, one reload)', a), a + 700);
  assert.ok(a > 0 && blk.length > 700, 'the registration');
  assert.match(blk, /w\.state === 'installed'\) take\(reg\)/, 'taken when it has come whole');
  const take = /const take = \(reg\) => \{[\s\S]*?\n {4}\};/.exec(blk); assert.ok(take, 'take');
  assert.match(take[0], /if \(!\(reg\.waiting && reg\.active\)\) return;/, 'only a newer version over one in use (not the first copy kept)');
  assert.match(take[0], /if \(swLately\(\) \|\| !swSoon\(\)\) \{ told\(false\); return; \}/, 'not twice within a minute, not long after the start: said, and left for the next start');
  assert.match(take[0], /if \(!swIdle\(\)\) \{ told\(true\);/, 'never under an open screen');
  assert.ok(take[0].indexOf('swIdle()') < take[0].indexOf('swUse(reg)'), 'the check before the take');
  assert.match(blk, /const swIdle = \(\) => !stack\.length && \$\('busy'\)\.hidden/, 'nothing open, nothing being done');
  assert.match(app, /function swUse\(reg\) \{[\s\S]{0,400}sessionStorage\.setItem\('gesaa\.swUse'/, 'each take noted (the one-minute rule)');
});
