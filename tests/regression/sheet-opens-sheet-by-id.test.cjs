/* Regression test. What the user saw (Found: 2026-12-17, on G-eSAA 2.45.60): "The company list could not be downloaded (Load failed)" on the web
   join screen and "No invite made ... Failed to fetch" on Android: the online sheet's web app was deployed from a company Google Workspace
   account whose "Who has access" offers only "Only myself" or "Anyone within <company>", and the phones' requests carry no sign-in.
   Fixed in: Beta 7.59 / 2.45.60 (no app change: the online sheet script v2.43.11, 17 Dec): the owner asked to replace SpreadsheetApp.getActiveSpreadsheet() with
   SpreadsheetApp.openById("<the sheet's ID>"), so the script can run as a standalone script in another account, deployed with Anyone.
   Rule: the script opens the sheet only through book_() (SHEET_ID; blank: the attached sheet), never getActiveSpreadsheet() elsewhere, and
   answers every request as v2.43.10 did. Runs tests/regression/v243/sheet/sheet_stub_test_v24311.js (its quick part; run_all.py runs it whole).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { spawnSync } = require('child_process');

test('the online sheet script v2.43.11 opens the sheet by its ID and answers as v2.43.10', () => {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'v243', 'sheet', 'sheet_stub_test_v24311.js')], { env: { ...process.env, SHEET_TEST_QUICK: '1' }, encoding: 'utf8', timeout: 300000 });
  const out = r.stdout || '', m = /^(\d+) passed, (\d+) failed/m.exec(out);
  assert.ok(m, 'no result line:\n' + out.slice(-2000) + (r.stderr || ''));
  assert.equal(+m[2], 0, out.split('\n').filter((l) => /^FAIL|^ +got/.test(l)).join('\n'));
  assert.ok(+m[1] >= 17, 'too few checks ran: ' + m[0]);
});
