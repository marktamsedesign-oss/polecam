/* Regression test. What the user asked for (2026-12-14, the 7.57 prompt, part 4): before anything is opened, every shared file says what it holds,
   the same for one project and for a file of several (a bundle). Before 7.57 a project file opened with no word of what it held, and a bundle said
   less than a single project. Fixed in 7.57 / 2.45.58: one summary (fileHolds) for both; the single project's lines (holdsText) and a bundle's line
   per project (holdsLine, under "N projects from <who> · <company>, shared <when> · made with G-eSAA <x>") name the same things.
   The screen itself, with a made-up project of each kind: tests/regression/share-replace-keepboth.spec.cjs.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs');

const APP = R.src('app.js');
const part = (start, end) => { const i = APP.indexOf(start); assert.ok(i > 0, start); const j = APP.indexOf(end, i); assert.ok(j > i, end); return APP.slice(i, j); };
const fieldsOf = (code) => new Set([...code.matchAll(/\bH\.(\w+)/g)].map((m) => m[1]));

test('a bundle\'s line per project names everything a single project\'s summary names', () => {
  const single = fieldsOf(part('const holdsText = (H) => [', '].join(\'\\n\');')), line = fieldsOf(part('const holdsLine = (H) => [', '.join(\' · \');'));
  const head = new Set(['who', 'company', 'at', 'n', 'app', 'backup', /* (the bundle says these once, for the whole file: who sent it, when, with which app) */ 'tplHere' /* (this phone's own template: the single summary says it is used when the file has none; a bundle's line names only what the file holds) */]);
  const missing = [...single].filter((k) => !head.has(k) && !line.has(k)).sort();
  assert.deepEqual(missing, [], `in the single summary but not in a bundle's line: ${missing.join(', ')}`);
  for (const k of ['kind', 'records', 'photos', 'drw', 'look', 'tpl', 'spl', 'cef', 'cefTpl']) assert.ok(line.has(k), `a bundle's line names ${k}`);
});

test('a bundle says who sent it, from which company, when and with which app, as a single project does', () => {
  const open = part('async function openBundle(z, f) {', 'if (other && !(await ask(');
  assert.match(open, /projects from \$\{who\}\$\{from\.company \? ` · \$\{from\.company\}` : ''\}, shared \$\{fmtTime\(b\.exported\)/, 'who, company, when');
  assert.match(open, /made with G-eSAA \$\{fileApp\(from\)\}/, 'the app that made it');
  assert.match(open, /fileHolds\(meta, \{ who, first, company: from\.company/, 'each project summed up by the same fileHolds');
  const single = part('const holdsText = (H) => [', '].join(\'\\n\');');
  assert.match(single, /From \$\{H\.who\}\$\{H\.company \? ` · \$\{H\.company\}` : ''\}/); assert.match(single, /Made with G-eSAA \$\{H\.app\}/);
});
