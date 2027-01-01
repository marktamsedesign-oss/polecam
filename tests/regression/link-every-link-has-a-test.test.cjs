/* Regression test (the list of data links; the owner, 24 Dec 2026: "the regression test it needs to check on every updates"). What the user would see without it: a name, a number or a count
   that no longer reaches the next place (the network, the splicing, the BOQ, the KMZ, the As-Built), and no test that says so.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77 (locked in).
   The rule: DATA-LINKS.txt lists every place data moves from and to, once each, with the test files that check it; each file is there and, in this folder, required (REQUIRED.txt); every
   link- test is named by a link; CLAUDE.md says to run them at every update.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Run: node --test tests/regression/link-every-link-has-a-test.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..', '..', 'app'), lines = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const LINKS = lines('DATA-LINKS.txt').map((l) => { const [no, way, what, files, ...more] = l.split(' | '); return { l, no: +no, way, what, files: (files || '').split(', ').filter(Boolean), more }; }), REQ = lines('REQUIRED.txt');

test('links 1 to 41 (and any added later) are all there, once each, with where from, where to and what moves', () => {
  const no = LINKS.map((x) => x.no); assert.ok(no.length >= 41, `${no.length} links`); assert.deepEqual(no, no.map((_, i) => i + 1), 'each once, in order');
  for (const x of LINKS) { assert.match(x.way || '', /^\S.* > \S.*$/, x.l); assert.ok(x.what && !x.more.length, x.l); }
});
test('each link has at least one test file; each file is there; each one of this folder is in REQUIRED.txt', () => {
  for (const x of LINKS) { assert.ok(x.files.length, `link ${x.no} has no test`); for (const f of x.files) { assert.match(f, /\.(test|spec)\.cjs$/, x.l); const own = !f.includes('/'); assert.ok(fs.existsSync(own ? path.join(__dirname, f) : path.join(ROOT, '..', f)), `link ${x.no}: ${f} is not there`); if (own) assert.ok(REQ.includes(f), `link ${x.no}: ${f} is not in REQUIRED.txt`); } }
});
test('every link- test is in REQUIRED.txt and named by a link (this one checks them all)', () => {
  const named = new Set(LINKS.flatMap((x) => x.files)); for (const f of fs.readdirSync(__dirname).filter((n) => /^link-.*\.(test|spec)\.cjs$/.test(n))) { assert.ok(REQ.includes(f), `${f} is not in REQUIRED.txt`); if (f !== path.basename(__filename)) assert.ok(named.has(f), `${f} is named by no link`); }
});
test('CLAUDE.md has the "## Data links" block with the command; the check at every push runs the same tests', () => {
  const T = fs.readFileSync(path.join(ROOT, '..', 'CLAUDE.md'), 'utf8'), i = T.indexOf('\n## Data links\n'); assert.ok(i > 0, 'the block'); const B = T.slice(i + 1, (T.indexOf('\n## ', i + 5) + 1 || T.length + 1) - 1); for (const w of ['node --test tests/regression/link-*.cjs', 'tests/regression/DATA-LINKS.txt', 'n of n']) assert.ok(B.includes(w), w);
  const W = fs.readFileSync(path.join(ROOT, '..', '.github', 'workflows', 'data-links.yml'), 'utf8'); assert.match(W, /branches: \[beta, main\]/); assert.ok(W.includes('node --test tests/regression/link-*.cjs')); assert.match(W, /contents: read/);
});
