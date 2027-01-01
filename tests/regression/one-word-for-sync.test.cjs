/* Regression test (the owner's interface prompt, fix 23, pick H). What the user saw: nine words for one idea: Sync, Sync now, Check, Refresh, Refresh list, Refresh from the sheet, Read the sheet now; and "Update list" and
   "Check now", which do something else.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: a button that reads the online sheet (or the team's mailbox) is called "Sync". The two that do not have a name of their own: "Use a new join link" (asks for a join link or a QR code) and "Test the mailbox"
   (sends a small test file and deletes it). No text of the app or of its tutorial names an old word.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Run: node --test tests/regression/one-word-for-sync.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const T = Object.fromEntries(['index.html', 'app.js', 'tutorial.js'].map((f) => [f, fs.readFileSync(path.join(__dirname, '../../app', f), 'utf8')]));
const WORD = { syncBtn: /aria-label="Sync with the online sheet"/, cloudSyncBtn: />Sync</, teamUpdate: />Use a new join link</, mbxCheckIn: />Sync</, tmRefresh: />Sync</, mbxSetRefresh: />Sync</, crRefresh: />Sync</, tmMbxCheck: />Test the mailbox</, packRefresh: />Sync</, admCoRefresh: />Sync</, admListsSync: />Sync</ };

test('each button has its word', () => { for (const [id, re] of Object.entries(WORD)) { const m = new RegExp(`<button[^>]*\\bid="${id}"[^>]*>[^<]*<`).exec(T['index.html']); assert.ok(m, `${id}: there`); assert.match(m[0], re, id); assert.ok(!new RegExp(`\\$\\('${id}'\\)\\.textContent\\s*=\\s*[^;]*(Refresh|Check|Update list|Sync now)`).test(T['app.js']), `${id}: app.js keeps its word`); } });
test('no text names an old word', () => { for (const [f, s] of Object.entries(T)) for (const w of ['Sync now', 'Update list', 'Refresh list', 'Refresh from the sheet', 'Read the sheet now', 'Check now', 'tap Refresh', 'Tap Refresh', '**Refresh**', 'Refresh in Settings', 'refresh icon']) assert.ok(!s.includes(w), `${f}: "${w}": …${s.slice(Math.max(0, s.indexOf(w) - 60), s.indexOf(w) + 60)}…`); });
test('Only when I tap Sync is a choice still', () => assert.match(T['index.html'], /Only when I tap Sync/));
