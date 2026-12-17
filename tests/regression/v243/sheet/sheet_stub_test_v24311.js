#!/usr/bin/env node
/*
 * sheet_stub_test_v24311.js — offline test of PoleCam-online-sheet_v2.43.11.gs (no network, synthetic data only).
 * v2.43.11 (17 Dec 2026, no app change): v2.43.10 with the sheet opened by its ID (SHEET_ID), so the script can run as a standalone script in another
 *   Google account (deployed with Who has access: Anyone). The owner (17 Dec): replace SpreadsheetApp.getActiveSpreadsheet() with
 *   SpreadsheetApp.openById("<the sheet's ID>").
 *   - The code: SHEET_ID is the owner's sheet; getActiveSpreadsheet() is called only in book_() (the fallback for a blank SHEET_ID);
 *     every other part reads the sheet through book_().
 *   - SHEET_ID set: the sheet is opened by that ID (a copy with an ID that is not shared with the script answers nothing and says
 *     "cannot open the sheet … (SHEET_ID)"); SHEET_ID blank: the attached sheet, as v2.43.10.
 *   - Every read and write the same as v2.43.10 (setup, the reads, setList, an invite): the version aside.
 *   - The v2.43.10 test, run on v2.43.11: no check fails but the script's version.
 *
 *   node sheet_stub_test_v24311.js        (GS_FILE: test another copy; SHEET_TEST_QUICK=1: without the v2.43.10 test's run)
 *
 * Uses the stand-ins of ../e2e/sheet_env.js. Prints PASS / FAIL per check; exits 1 when any check fails.
 */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
process.env.GS_FILE = process.env.GS_FILE || path.join(__dirname, 'PoleCam-online-sheet_v2.43.11.gs');
const env = require('../e2e/sheet_env.js');
const { world } = env;
const BASE_GS = path.join(__dirname, 'PoleCam-online-sheet_v2.43.10.gs'); // (the script before this one)
const OWNER_SHEET = '14M9nWw3TqRti1Iu85-XG0HvDcLWdMjsINsAP_bwAqE8'; // (the owner's sheet, 17 Dec)

let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (info !== undefined ? '\n      got: ' + (typeof info === 'string' ? info : JSON.stringify(info).slice(0, 500)) : '')); }
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function section(t) { console.log('\n== ' + t); }
process.on('uncaughtException', (e) => { console.log('FAIL  stopped by an exception: ' + ((e && e.stack) || e)); console.log('\n' + pass + ' passed, ' + (fail + 1) + ' failed (stopped early)'); process.exit(1); });

const CO_A = 'DEMO CONTRACTOR', CO_ADMIN = 'DEMO TELCO', JUAN = 'juan@demo-contractor.example';
const tab = (n) => world.ss.getSheetByName(n);
const strip = (o) => { const x = JSON.parse(JSON.stringify(o)); delete x.updated; delete x.sv; return x; };
const code = fs.readFileSync(env.NEW_GS, 'utf8');
const copyWith = (id, name) => { const f = path.join(os.tmpdir(), 'gesaa-sheet-' + name + '-' + process.pid + '.gs'); fs.writeFileSync(f, code.replace(/^var SHEET_ID = '[^']*';/m, "var SHEET_ID = '" + id + "';")); return f; };

section('the code');
check('SHEET_ID is the owner\'s sheet', (/^var SHEET_ID = '([^']*)';/m.exec(code) || [])[1] === OWNER_SHEET);
const actives = code.split('\n').filter((l) => /getActiveSpreadsheet\(\)/.test(l));
check('getActiveSpreadsheet() only in book_ (a blank SHEET_ID)', actives.length === 1 && /if \(!id\) return SpreadsheetApp\.getActiveSpreadsheet\(\);/.test(actives[0]), actives);
check('no other way to the attached sheet (getActive(), getActiveSheet())', !/SpreadsheetApp\.getActive\(\)|getActiveSheet\(\)/.test(code));
check('every other part reads the sheet through book_()', (code.match(/\bbook_\(\)/g) || []).length >= 38);
check('the script\'s version: 2.43.11', /^var SCRIPT_VER = '2\.43\.11';/m.test(code));
check('no @OnlyCurrentDoc (openById needs the whole spreadsheets permission)', !/@OnlyCurrentDoc/.test(code));

section('setup and the reads: the same as v2.43.10');
const base = env.load(BASE_GS);
const gs = env.load(env.NEW_GS);
base.setup();
tab('Companies').getRange(1, 1, 3, 2).setValues([['Company', 'Authorization'], [CO_A, 'USER'], [CO_ADMIN, 'ADMIN']]);
const READ = gs.settings_()['Read key'], ADMIN = gs.settings_()['Admin key'];
const tabs = world.ss.getSheets().map((s) => s.name);
gs.setup();
check('setup on a v2.43.10 sheet adds nothing', eq(world.ss.getSheets().map((s) => s.name), tabs));
check('the keys are not changed', gs.settings_()['Read key'] === READ && gs.settings_()['Admin key'] === ADMIN);
check('setList (Admin key) kept', env.post(gs, { action: 'setList', key: ADMIN, list: 'PCT1:demoListPayloadAAAA', id: 'demo-list-1', rev: 1 }).ok === true);
const READS = [{ key: READ }, { key: READ, company: CO_A, v: '2.45.60', email: JUAN, pv: '1' }, { key: READ, akey: ADMIN, company: '', v: '2.45.60', pv: '1' }, { key: READ, company: CO_A, v: '2.45.60', ls: '1' }];
check('the reads (the version left out)', READS.every((p) => eq(strip(env.get(gs, p)), strip(env.get(base, p)))));
check('the answer says 2.43.11', env.get(gs, READS[1]).sv === '2.43.11');
const inv = env.post(gs, { action: 'makeInvite', key: ADMIN, cos: [CO_A], days: 7, by: 'admin', byName: 'Admin' });
check('an invite written to the sheet\'s Invites tab', inv.ok === true && tab('Invites').getLastRow() >= 2, inv);
check('the short link reads it back (who made it, from the sheet)', !!inv.code && (() => { const x = env.get(gs, { inv: inv.code, ix: '1' }); return x.ok === true && x.by === 'Admin'; })(), inv);

section('SHEET_ID: opened by its ID, else the attached sheet');
{
  const f = copyWith('NOT-SHARED-WITH-THIS-ACCOUNT-0000000000', 'unshared'), g = env.load(f);
  env.sheetIds.delete('NOT-SHARED-WITH-THIS-ACCOUNT-0000000000'); // (a sheet this account cannot open)
  let msg = ''; try { g.doGet({ parameter: { key: READ } }); } catch (e) { msg = String(e && e.message || e); }
  check('an ID the script cannot open: it says so, naming SHEET_ID (so the sheet is opened by its ID, not the attached one)', /cannot open the sheet NOT-SHARED-WITH-THIS-ACCOUNT-0000000000 \(SHEET_ID\)/.test(msg), msg);
  fs.unlinkSync(f);
}
{
  const f = copyWith('', 'blank'), g = env.load(f);
  check('SHEET_ID blank: the attached sheet, as v2.43.10', READS.every((p) => eq(strip(env.get(g, p)), strip(env.get(base, p)))));
  fs.unlinkSync(f);
}
env.resetWorld();
base.setup();
check('after a new sheet (resetWorld) the script reads the new one', eq(strip(env.get(gs, { key: gs.settings_()['Read key'] })), strip(env.get(base, { key: base.settings_()['Read key'] }))));
check('all locks released', world.lockHeld === 0);

section('the v2.43.10 test, run on v2.43.11');
if (process.env.SHEET_TEST_QUICK === '1') console.log('(SHEET_TEST_QUICK=1: left out here; python3 tests/run_all.py runs it)');
else {
  const { spawnSync } = require('child_process');
  const out = spawnSync(process.execPath, [path.join(__dirname, 'sheet_stub_test_v24310.js')], { env: { ...process.env, GS_FILE: env.NEW_GS }, encoding: 'utf8', timeout: 900000 }).stdout || '';
  const fails = out.split('\n').filter((l) => l.startsWith('FAIL')).map((l) => l.slice(6).trim());
  const m = /^(\d+) passed, (\d+) failed/m.exec(out.split('\n').filter((l) => /^\d+ passed, /.test(l)).pop() || '');
  check('no check fails but the script\'s version (2.43.10)', !!m && +m[1] >= 100 && eq(fails, ['the script\'s version: 2.43.10']), { m: m && m[0], fails });
}
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
