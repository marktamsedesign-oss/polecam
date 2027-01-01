/* Regression test, the door's part of file-words-are-never-code.spec.cjs (the owner's settings prompt of 29 Dec 2026, 1.1). What a project's file brings in goes through takeIn (core.js): known fields only, each of its kind and length, no key that
   is not data, clean ids; what a person typed stays letter for letter.
   Found: 2026-12-29. Fixed in: Beta 7.85 / 2.45.87.
   The rules: every field the app gives a record, or a project's details, is a known one (else it would not come back from a file: add it to REC_KNOWN or META_KNOWN); a file made by the app comes in as it is.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/file-fields-known.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), root = path.join(__dirname, '../..', 'app'), C = require(path.join(root, 'core.js')), src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const all = (re, s) => [...s.matchAll(re)].map((m) => m[1]), NOT = new Set('innerHTML textContent className onerror onsuccess onupgradeneeded onblocked value style dataset checked disabled hidden title href download target rel scrollTop appendChild'.split(' '));
test('every field the app gives a record is a known one', () => {
  const read = new Set(all(/\b(?:p|r|rec|ed|pt|p0|r0)\.([a-zA-Z_]\w*)\b(?!\s*\()/g, src)), given = all(/\b(?:rec|r|p|ed|pt|r0|p0|next)\.([a-zA-Z_]\w*)\s*(?:=(?!=)|\|\|=|\+=)/g, src).filter((n) => read.has(n)); let inObj = []; for (const m of src.matchAll(/\{ \.\.\.(?:p|r|rec|points\[i\]|r0|p0), ([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g)) inObj = inObj.concat(all(/(?:^|, )([a-zA-Z_]\w*)(?=\s*[:,]|$)/g, m[1]));
  const miss = [...new Set(given.concat(inObj))].filter((n) => !NOT.has(n) && !C.REC_KNOWN.has(n)); assert.ok(given.length > 100 && inObj.length > 50); assert.deepEqual(miss, [], `add to REC_KNOWN in core.js: ${miss}`);
});
test('every detail the app gives a project is a known one', () => {
  let L = all(/pmeta\([^()]*\)\.([a-zA-Z_]\w*)/g, src).concat(all(/S\.meta\[[^\]]+\]\.([a-zA-Z_]\w*)/g, src)); for (const m of src.matchAll(/S\.meta\[[^\]]+\] = \{ \.\.\.(?:pmeta\([^()]*\)|m0?|nm|S\.meta\[\w+\]), ([^{}]*(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}[^{}]*)*)\}/g)) L = L.concat(all(/(?:^|, )([a-zA-Z_]\w*)(?=\s*[:,]|$)/g, m[1]));
  const miss = [...new Set(L)].filter((n) => !NOT.has(n) && !C.META_KNOWN.has(n)); assert.ok(L.length > 200); assert.deepEqual(miss, [], `add to META_KNOWN in core.js: ${miss}`);
});
test('taken in: data only, known only, of its kind, clean ids; words as they were typed', () => {
  const words = '<img src=x onerror=alert(1)> "Ñandú" & Co\'s', bad = 'a1"><script>', f = JSON.parse(JSON.stringify({ project: words, points: [{ id: bad, project: words, poleId: words, remarks: words, lat: '7.1', lon: 125.6, boxes: '<b>2</b>', models: ['odc', words], marks: { a: 1 }, element: { x: 1 }, nonsense: 1, boq: { clamp: words } }, { id: 'demo2', lat: 7, lon: 125 }, 'no record', { poleId: 'no id' }], meta: { siteLink: 'javascript:alert(1)', fibers: [{ n: '3<b>', fid: 'demof', path: [bad, 'demo2'] }, { n: '2', fid: 'demog', path: ['demo2', bad] }], links: [[bad, 'demo2']], nonsense: words, remarks: words } })); const raw = JSON.stringify(f).replace('"nonsense":1', '"__proto__":{"polluted":1},"constructor":1'), gone = new Set(), o = C.takeIn(JSON.parse(raw), gone);
  assert.equal(o.points.length, 2); const p = o.points[0]; assert.equal(p.id, 'a1script'); assert.deepEqual([p.poleId, p.remarks, p.boq.clamp, p.project, o.project], [words, words, words, words, words], 'letter for letter'); assert.deepEqual([p.lat, p.lon], [7.1, 125.6]); for (const k of ['boxes', 'marks', 'element', 'nonsense', 'constructor']) assert.ok(!Object.prototype.hasOwnProperty.call(p, k), k); assert.equal({}.polluted, undefined); assert.equal(Object.getPrototypeOf(p), Object.prototype);
  assert.equal(o.meta.siteLink, ''); assert.deepEqual(o.meta.fibers.map((x) => [x.n, x.path]), [[0, ['a1script', 'demo2']], [2, ['demo2', 'a1script']]]); assert.deepEqual(o.meta.links, [['a1script', 'demo2']]); assert.ok(gone.has('meta.nonsense') && !('nonsense' in o.meta)); assert.equal(C.takeIn({ points: [{ id: 'x1', remarks: 'a'.repeat(30000) }] }).points[0].remarks.length, 20000);
});
test('a Folder link is a page of Google Drive, or none', () => {
  assert.equal(C.driveLink('https://drive.google.com/drive/folders/demo'), 'https://drive.google.com/drive/folders/demo'); for (const u of ['http://drive.google.com/x', 'https://drive.google.com.demo.example/x', 'javascript:alert(1)', 'https://demo@drive.google.com/x', 'file:///x', '', null, 'drive.google.com/x']) assert.equal(C.driveLink(u), '', String(u));
});
