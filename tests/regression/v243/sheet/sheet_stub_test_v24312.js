#!/usr/bin/env node
/*
 * sheet_stub_test_v24312.js — offline test of PoleCam-online-sheet_v2.43.12.gs (no network, synthetic data only).
 * v2.43.12 (17 Dec 2026, for G-eSAA 2.45.61 / beta 7.60): TomTom satellite close-ups. The owner (17 Dec): "esri will be the main satellite service
 *   and tomtom will takeover if the tiles on a specific zoom is not available on the esri and is available on the tomtom."
 *   - setup adds, blank and once, the Settings rows TomTom satellite, TomTom key, TomTom from zoom, Esri ends at zoom (if Esri's tile map can't be
 *     read), the two caps a day per phone and the two a month (all phones), and the tab Map use; run again it adds nothing;
 *   - a read of the new app (tt=1): the TomTom settings (blank: off, 15, 19, 300, 150, 180000, 180000), this month's totals; the key only when
 *     TomTom satellite is Yes (and a key is there); an older app (no tt=1): no tt at all; the key in no other answer (an invite, the companies
 *     probe, a credit, a refused read);
 *   - mapuse (Read key or company key, an email): the counts added to the row of that date and email; the same batch again: not added twice;
 *     another phone: its own row; a month total of this UTC month only; a refused key: nothing written;
 *   - every read and write as v2.43.11 (setup, setList, an invite): the version aside.
 *
 *   node sheet_stub_test_v24312.js
 *
 * Uses the stand-ins of ../e2e/sheet_env.js. Prints PASS / FAIL per check; exits 1 when any check fails. The key here is made up (TEST-KEY-0000).
 */
'use strict';
const fs = require('fs'), path = require('path');
process.env.GS_FILE = process.env.GS_FILE || path.join(__dirname, 'PoleCam-online-sheet_v2.43.12.gs');
const env = require('../e2e/sheet_env.js');
const { world } = env;
const BASE_GS = path.join(__dirname, 'PoleCam-online-sheet_v2.43.11.gs'); // (the script before this one)
const KEY = 'TEST-KEY-0000';

let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (info !== undefined ? '\n      got: ' + (typeof info === 'string' ? info : JSON.stringify(info).slice(0, 500)) : '')); }
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function section(t) { console.log('\n== ' + t); }
process.on('uncaughtException', (e) => { console.log('FAIL  stopped by an exception: ' + ((e && e.stack) || e)); console.log('\n' + pass + ' passed, ' + (fail + 1) + ' failed (stopped early)'); process.exit(1); });

const CO_A = 'DEMO CONTRACTOR', CO_ADMIN = 'DEMO TELCO', JUAN = 'juan@demo-contractor.example', MARIA = 'maria@demo-contractor.example';
const tab = (n) => world.ss.getSheetByName(n);
const code = fs.readFileSync(env.NEW_GS, 'utf8');
const ROWS = ['TomTom satellite', 'TomTom key', 'TomTom from zoom', 'Esri ends at zoom (if Esri\'s tile map can\'t be read)', 'TomTom satellite tiles a day per phone',
  'TomTom roads tiles a day per phone', 'TomTom satellite tiles a month (all phones)', 'TomTom roads tiles a month (all phones)'];

section('the code');
check('the script\'s version: 2.43.12', /^var SCRIPT_VER = '2\.43\.12';/m.test(code));
check('no key in the script', !/TEST-KEY|[A-Za-z0-9]{32}/.test(code.replace(/var SHEET_ID = '[^']*';/, '')));
check('it says: never add a card, never buy a Prepaid Package', /never add a card/i.test(code) && /Prepaid Package/.test(code));

section('setup: the rows once, blank; the Map use tab');
const base = env.load(BASE_GS), gs = env.load(env.NEW_GS);
base.setup();
tab('Companies').getRange(1, 1, 3, 2).setValues([['Company', 'Authorization'], [CO_A, 'USER'], [CO_ADMIN, 'ADMIN']]);
const READ = gs.settings_()['Read key'], ADMIN = gs.settings_()['Admin key'];
check('a v2.43.11 sheet has none of the rows', ROWS.every((r) => gs.settings_()[r] === undefined));
gs.setup();
const st = gs.settings_();
check('setup adds every row', ROWS.every((r) => st[r] !== undefined), ROWS.filter((r) => st[r] === undefined));
check('each blank', ROWS.every((r) => st[r] === ''), ROWS.map((r) => st[r]));
check('the Map use tab, its headers', !!tab('Map use') && eq(tab('Map use').getRange(1, 1, 1, 6).getValues()[0], ['Date (UTC)', 'Email', 'Satellite tiles', 'Roads tiles', 'Other', 'Updated']));
const nSet = tab('Settings').getLastRow(); gs.setup();
check('setup again adds nothing', tab('Settings').getLastRow() === nSet);
check('the keys are not changed', gs.settings_()['Read key'] === READ && gs.settings_()['Admin key'] === ADMIN);
const setS = (k, v) => { const sh = tab('Settings'), L = sh.getRange(1, 1, sh.getLastRow(), 1).getValues(), i = L.findIndex((x) => x[0] === k); sh.getRange(i + 1, 2).setValue(v); };

section('a read: TomTom settings for the new app only; the key only when on');
const read = (more) => env.get(gs, { key: READ, v: '2.45.61', company: CO_A, email: JUAN, ...(more || {}) });
let r = read({ tt: '1' });
check('the new app (tt=1) gets the settings: off, the defaults', r.ok && eq(r.tt && { on: r.tt.on, fromZoom: r.tt.fromZoom, esriEnd: r.tt.esriEnd, satDay: r.tt.satDay, vecDay: r.tt.vecDay, satMonth: r.tt.satMonth, vecMonth: r.tt.vecMonth },
  { on: false, fromZoom: 15, esriEnd: 19, satDay: 300, vecDay: 150, satMonth: 180000, vecMonth: 180000 }), r.tt);
check('off: no key', r.tt && !('key' in r.tt));
setS('TomTom key', KEY);
check('a key but TomTom satellite blank: still off, no key', (r = read({ tt: '1' })).tt.on === false && !('key' in r.tt));
setS('TomTom satellite', 'Yes');
r = read({ tt: '1' });
check('Yes and a key: on, the key', r.tt.on === true && r.tt.key === KEY);
check('an older app (no tt=1): no tt', !('tt' in read()) && !JSON.stringify(read()).includes(KEY));
check('an older app (v 2.45.60, no tt): no key anywhere', !JSON.stringify(read({ v: '2.45.60' })).includes(KEY));
setS('TomTom satellite', 'Yes'); setS('TomTom key', '');
check('Yes but no key: off', (r = read({ tt: '1' })).tt.on === false && !('key' in r.tt));
setS('TomTom key', KEY);
setS('TomTom from zoom', '17'); setS('Esri ends at zoom (if Esri\'s tile map can\'t be read)', '18'); setS('TomTom satellite tiles a day per phone', '50'); setS('TomTom roads tiles a month (all phones)', 'lots');
r = read({ tt: '1' });
check('the admin\'s values (a value that is no number: the default)', r.tt.fromZoom === 17 && r.tt.esriEnd === 18 && r.tt.satDay === 50 && r.tt.vecMonth === 180000, r.tt);
setS('TomTom roads tiles a month (all phones)', '');
check('a refused read: no key', !JSON.stringify(env.get(gs, { key: 'wrong', v: '2.45.61', tt: '1' })).includes(KEY));
check('the companies probe: no key', !JSON.stringify(env.get(gs, { probe: '1', v: '2.45.61', tt: '1' })).includes(KEY));
check('setList answer: no key', !JSON.stringify(env.post(gs, { action: 'setList', key: ADMIN, list: 'PCT1:demoListPayloadAAAA', id: 'demo-list-1', rev: 1 })).includes(KEY));
r = read({ tt: '1' });
check('the company list in the read carries no key', !String(r.list || '').includes(KEY));

section('mapuse: the counts a day, once per batch; the month total');
const today = new Date().toISOString().slice(0, 10), month = today.slice(0, 7);
const lastMonth = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 2, 15)).toISOString().slice(0, 10);
let a = env.post(gs, { action: 'mapuse', key: READ, email: JUAN, company: CO_A, id: 'mu-batch-0001', rows: [{ date: today, sat: 12, vec: 4, oth: 1 }, { date: lastMonth, sat: 99, vec: 0, oth: 0 }] });
check('taken: this month\'s totals', a.ok && a.id === 'mu-batch-0001' && a.month === month && a.monthSat === 12 && a.monthVec === 4, a);
check('a row each date and email', tab('Map use').getLastRow() === 3);
a = env.post(gs, { action: 'mapuse', key: READ, email: JUAN, company: CO_A, id: 'mu-batch-0001', rows: [{ date: today, sat: 12, vec: 4, oth: 1 }] });
check('the same batch again: not added twice', a.ok && a.monthSat === 12 && tab('Map use').getLastRow() === 3, a);
a = env.post(gs, { action: 'mapuse', key: READ, email: JUAN, company: CO_A, id: 'mu-batch-0002', rows: [{ date: today, sat: 3, vec: 1, oth: 0 }] });
check('a new batch: added to that row', a.ok && a.monthSat === 15 && a.monthVec === 5 && tab('Map use').getLastRow() === 3, a);
a = env.post(gs, { action: 'mapuse', key: READ, email: MARIA, company: CO_A, id: 'mu-batch-0003', rows: [{ date: today, sat: 5, vec: 0, oth: 0 }] });
check('another phone: its own row; the total of all phones', a.ok && a.monthSat === 20 && tab('Map use').getLastRow() === 4, a);
check('the read sends the month totals', (r = read({ tt: '1' })).tt.monthSat === 20 && r.tt.monthVec === 5 && r.tt.month === month, r.tt);
const n0 = tab('Map use').getLastRow();
check('a wrong key: refused, nothing written', env.post(gs, { action: 'mapuse', key: 'wrong', email: JUAN, id: 'mu-batch-0004', rows: [{ date: today, sat: 1 }] }).error === 'key' && tab('Map use').getLastRow() === n0);
check('no email: refused', env.post(gs, { action: 'mapuse', key: READ, id: 'mu-batch-0005', rows: [{ date: today, sat: 1 }] }).error === 'email');
check('no batch id: refused', env.post(gs, { action: 'mapuse', key: READ, email: JUAN, rows: [{ date: today, sat: 1 }] }).error === 'id');
check('the email and date written as text', tab('Map use').getRange(2, 1, 1, 2).getValues()[0][1] === JUAN);
check('no key in the Map use tab', !JSON.stringify(tab('Map use').getRange(1, 1, tab('Map use').getLastRow(), 6).getValues()).includes(KEY));

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
