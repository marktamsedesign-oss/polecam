/* Regression test (the owner's settings prompt of 29 Dec 2026, 1.1: "A Content-Security-Policy in index.html and in the framed pages (CEF plan, splicing): scripts only from the app's own files, no inline script and no plug-ins").
   Found: 2026-12-29. Fixed in: Beta 7.85 / 2.45.87.
   The rules: the policy of each page allows its own script files, the page's own lines by their hash (worked out again here), WebAssembly (the photo reader) and nothing else; no page has a handler written in its HTML. The app's page gets it from
   app.js, so that the line the Android build adds has run by then. After a change of a page's inline script: work out the hash again (the value is in the message).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Run: node --test tests/regression/page-runs-only-its-own-scripts.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), root = path.join(__dirname, '../..', 'app'), rd = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const hash = (t) => `'sha256-${crypto.createHash('sha256').update(t, 'utf8').digest('base64')}'`, inline = (h) => [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]), want = (L) => `script-src 'self' ${L.map(hash).join(' ')} 'wasm-unsafe-eval'; object-src 'none'; base-uri 'self'`;
const FONTS = ['modules/fonts/fontdata.js', 'modules/fonts/gefonts.js'];
test('the app’s page: from app.js on, only its own files and its last line', () => {
  const h = rd('index.html'), I = inline(h), a = rd('app.js'), P = /const PAGE_SCRIPTS = "([^"]*)";/.exec(a); assert.ok(P, 'the policy in app.js'); assert.match(I[I.length - 1], /GESAA_START\.check/); assert.equal(P[1], want([I[I.length - 1], ...FONTS.map(rd)]), 'the hashes of the last line of index.html and of the two font files (dxfpdf.js runs them in place where they are not loaded yet)'); assert.ok(a.indexOf('PAGE_SCRIPTS') < a.indexOf('const WIN = '), 'before anything of a project is read');
  assert.ok(h.lastIndexOf('<script') > h.indexOf('<script src="app.js">'), 'nothing else after it'); assert.equal(h.slice(h.indexOf('<script src="app.js">')).match(/<script/g).length, 2);
});
for (const f of ['modules/splice/splice.html', 'modules/odn/splice.html', 'modules/cef/cef.html']) test(`${f}: its own files and its own lines`, () => { const h = rd(f), m = /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/.exec(h); assert.ok(m); assert.equal(m[1], want(inline(h))); assert.ok(m.index < h.indexOf('<script'), 'before its first script'); });
test('no handler is written in a page', () => { for (const f of ['index.html', 'modules/splice/splice.html', 'modules/odn/splice.html', 'modules/cef/cef.html']) assert.equal((rd(f).replace(/<script[\s\S]*?<\/script>/g, '').match(/\son[a-z]+="/g) || []).length, 0, f); });
