/* Regression test of the regression suite itself. What the owner asked (2026-12-14, the 7.57 prompt, part D): every 7.57 fix locked by tests that run
   on every future update, so a later change cannot quietly undo one. Added in 7.57 / 2.45.58.
   This file checks that the suite is whole: every file in tests/regression/REQUIRED.txt is here and every regression file is listed there; no
   regression test is skipped (.skip, .todo, skip:); each file says what the user saw, the date, the version it was fixed in and the rule; the test
   runner (tests/run_all.py) runs the suite every time and fails on a missing or skipped one; CLAUDE.md and tests/README.md carry the rules.
   (Beta 7.59 / 2.45.60, on purpose: a file listed in REQUIRED.txt under a "# Beta <beta> / <version>" line was found later than 7.57: its head says
   "Found: <date>" and "Fixed in: Beta <beta> / <version>" instead of 7.57's date and version; the files listed above such a line keep 7.57's.)
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DIR = __dirname, ROOT = path.resolve(DIR, '..', '..');
const files = () => fs.readdirSync(DIR).filter((n) => /\.(test|spec)\.cjs$/.test(n) && !n.startsWith('_')).sort();
const required = () => fs.readFileSync(path.join(DIR, 'REQUIRED.txt'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
/** (beta 7.59) Each listed file's release: the "# Beta <beta> / <version>" line above it in REQUIRED.txt, else none (the suite as 7.57 left it). */
const releaseOf = () => { const m = new Map(); let v = null;
  for (const l of fs.readFileSync(path.join(DIR, 'REQUIRED.txt'), 'utf8').split('\n').map((x) => x.trim())) { const h = /^# Beta (\d+\.\d+(?:\.\d+)?) \/ (\d+\.\d+\.\d+)$/.exec(l); if (h) v = { beta: h[1], ver: h[2] }; else if (l && !l.startsWith('#')) m.set(l, v); }
  return m; };
const SKIP = /\b(?:test|it|describe|suite|t)\.(?:skip|todo)\s*\(|[{,]\s*(?:skip|todo)\s*:\s*(?!false\b)/;

test('every file REQUIRED.txt lists is here, and every regression file is listed there', () => {
  const have = files(), req = required();
  assert.deepEqual(req.filter((n) => !have.includes(n)), [], 'listed in tests/regression/REQUIRED.txt but gone');
  assert.deepEqual(have.filter((n) => !req.includes(n)), [], 'in tests/regression/ but not listed in REQUIRED.txt (add it there)');
  assert.equal(new Set(req).size, req.length, 'each listed once');
  assert.ok(req.length >= 13, 'the suite as 7.57 left it, or more');
});

test('no regression test is skipped or left to do', () => {
  const code = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1'); // (its comments apart: a comment may name .skip)
  for (const n of files()) assert.doesNotMatch(code(fs.readFileSync(path.join(DIR, n), 'utf8')), SKIP, `${n} skips a test`);
});

test('each file starts by saying what the user saw, when, the version that fixed it and the rule', () => {
  const rel = releaseOf();
  for (const n of files()) {
    const t = fs.readFileSync(path.join(DIR, n), 'utf8'), head = (/^\/\*[\s\S]*?\*\//.exec(t) || [''])[0].replace(/\s+/g, ' '), v = rel.get(n);
    assert.ok(head, `${n} starts with a comment`);
    if (v) { // (beta 7.59) found later: its own date and release
      assert.match(head, /Found: 20\d\d-\d\d-\d\d\b/, `${n}: the date (Found: <date>)`);
      assert.ok(head.includes(`Fixed in: Beta ${v.beta} / ${v.ver}`), `${n}: the version (Fixed in: Beta ${v.beta} / ${v.ver})`);
    } else {
      assert.match(head, /2026-12-14/, `${n}: the date`);
      assert.match(head, /7\.57/, `${n}: the version (7.57)`); if (n !== 'regression-suite-intact.test.cjs') assert.match(head, /2\.45\.58/, `${n}: the version (2.45.58)`);
    }
    assert.match(head, /do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README/i, `${n}: the rule`);
  }
});

test('the test runner runs the suite every time and fails on a missing, unlisted or skipped test', () => {
  const r = fs.readFileSync(path.join(ROOT, 'tests', 'run_all.py'), 'utf8');
  assert.match(r, /^REG = sorted\(f'regression\/\{n\}' for n in os\.listdir\(WS\) if n\.endswith\(\('\.test\.cjs', '\.spec\.cjs'\)\)/m, 'it finds every regression file');
  assert.match(r, /sel \+= \[\(f, \[\]\) for f in REG if f not in/, 'it runs them whatever --only says');
  assert.match(r, /for msg in reg_problems\(\):/, 'a missing or unlisted file fails the run');
  assert.match(r, /# \(\?:skipped\|todo\)/, 'a skipped test fails the run');
  assert.match(fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'tests.yml'), 'utf8'), /python3 tests\/run_all\.py/, 'the Tests workflow on GitHub runs it');
});

test('CLAUDE.md and tests/README.md carry the regression rules', () => {
  for (const f of ['CLAUDE.md', 'tests/README.md']) {
    const t = fs.readFileSync(path.join(ROOT, f), 'utf8'), i = t.indexOf('Regression rules');
    assert.ok(i >= 0, `${f} has a "Regression rules" section`);
    const sec = t.slice(i, i + 2500);
    assert.match(sec, /before every push to `?beta`? or `?main`?/i, `${f}: the whole suite before every push`);
    assert.match(sec, /never delete, skip or loosen/i, `${f}: never delete, skip or loosen a regression test`);
    assert.match(sec, /same commit/i, `${f}: a deliberate change updates its test in the same commit`);
    assert.match(sec, /What changed/, `${f}: and is named in the README's What changed`);
  }
});
