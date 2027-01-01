/* The sheet script in use (docs/STRUCTURE.md, Move 7): sheet/PoleCam-online-sheet.gs is the newest numbered one, byte for byte. It holds the real sheet's ID, so nothing of either file is ever printed.
   Run: node --test tests/sheet-script.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const REPO = path.join(__dirname, '..'), DIR = path.join(REPO, 'tests', 'regression', 'v243', 'sheet'), NAME = /^PoleCam-online-sheet_v(\d+)\.(\d+)\.(\d+)\.gs$/;
test('sheet/PoleCam-online-sheet.gs is the newest numbered script', () => {
  const all = fs.readdirSync(DIR).map((f) => NAME.exec(f)).filter(Boolean).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3] - b[3]), last = all[all.length - 1]; assert.ok(last, 'there is one');
  const same = fs.readFileSync(path.join(DIR, last[0])).equals(fs.readFileSync(path.join(REPO, 'sheet', 'PoleCam-online-sheet.gs'))); assert.ok(same, `sheet/PoleCam-online-sheet.gs is not ${last[0]}: copy that file over it`);
  assert.ok(fs.readFileSync(path.join(REPO, 'sheet', 'README.md'), 'utf8').includes(`(v${last[1]}.${last[2]}.${last[3]})`), 'sheet/README.md names its version');
});
test('it is not among the files users receive', () => { const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [e.name])); assert.deepEqual(walk(path.join(REPO, 'app')).filter((f) => /\.gs$/.test(f)), []); });
