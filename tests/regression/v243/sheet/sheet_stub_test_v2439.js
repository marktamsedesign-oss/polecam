#!/usr/bin/env node
/*
 * sheet_stub_test_v2439.js — offline test of PoleCam-online-sheet_v2.43.9.gs (no network, synthetic data only).
 * v2.43.9 (beta 7.27, team roles): v2.43.8 plus teamPromote: an approved coordinator makes a field partner of their team a coordinator
 * (the owner: "Allow the coordinator to be the only one to change its teammates role from field to coordinator").
 *   - setup (on a v2.43.8 sheet): nothing added (no tab, no Settings row, no column).
 *   - Every read and team answer as v2.43.8 (the time and the script's version left out), for apps of team version 2 and 3.
 *   - teamPromote: refused without a confirmed email, by someone who is not an approved coordinator, for oneself, for someone who only asked
 *     to join, for someone of another coordinator's team or not in a team, for another company's user; done: the teammate a Coordinator,
 *     approved, out of the team (left), their own team from then on (they accept members); the main coordinator (CompanyKeys) unchanged;
 *     a v2.43.8 sheet refuses the request (key), so the app can say the sheet needs v2.43.9 with nothing half done.
 *   - The v2.43.8 tests, run on v2.43.9: no check fails that passes on v2.43.8 (the version aside).
 *
 *   node sheet_stub_test_v2439.js        (GS_FILE: test another copy)
 *
 * Uses the stand-ins of ../e2e/sheet_env.js. Prints PASS / FAIL per check; exits 1 when any check fails.
 */
'use strict';
const path = require('path');
process.env.GS_FILE = process.env.GS_FILE || path.join(__dirname, 'PoleCam-online-sheet_v2.43.9.gs');
const env = require('../e2e/sheet_env.js');
const { world } = env;
const BASE_GS = path.join(__dirname, 'PoleCam-online-sheet_v2.43.8.gs'); // (the script before this one)

let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (info !== undefined ? '\n      got: ' + (typeof info === 'string' ? info : JSON.stringify(info).slice(0, 500)) : '')); }
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function section(t) { console.log('\n== ' + t); }
process.on('uncaughtException', (e) => { console.log('FAIL  stopped by an exception: ' + ((e && e.stack) || e)); console.log('\n' + pass + ' passed, ' + (fail + 1) + ' failed (stopped early)'); process.exit(1); });

/* ------------------------------------------------------------------ data (synthetic) */
const CO_A = 'DEMO CONTRACTOR', CO_B = 'SAMPLE BUILDERS', CO_ADMIN = 'DEMO TELCO';
const KEY_A = 'DMCA-7KQ4-MX2P', KEY_B = 'SMPB-9TRW-4HJK', KEY_ADMIN = 'TLCO-3XYZ-8PQR';
const JUAN = 'juan@demo-contractor.example', PEDRO = 'pedro@demo-contractor.example', MARIA = 'maria@demo-contractor.example', NENA = 'nena@demo-contractor.example';
const ROSA = 'rosa@demo-contractor.example', ANA = 'ana@sample-builders.example';
const tab = (n) => world.ss.getSheetByName(n);
const header = (n) => { const sh = tab(n); return sh ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : null; };
function rowsOf(n) { const sh = tab(n); if (!sh || sh.getLastRow() < 2) return []; const h = header(n); return sh.getRange(2, 1, sh.getLastRow() - 1, h.length).getValues().map((r) => { const o = {}; h.forEach((k, i) => { o[k] = r[i]; }); return o; }); }
const teamRow = (co, e) => rowsOf('Team').find((r) => r.Company === co && String(r.Email).toLowerCase() === e) || null;
const linkRow = (c, m) => rowsOf('TeamLinks').find((r) => r['Coordinator email'] === c && r['Member email'] === m) || null;
const keyRow = (co) => rowsOf('CompanyKeys').find((r) => r.Company === co) || null;
const settingRows = () => tab('Settings').rowsAsText().map((r) => r[0]);
const strip = (o) => { const x = JSON.parse(JSON.stringify(o)); delete x.updated; delete x.sv; return x; };

/* ================================================================== run */
const base = env.load(BASE_GS);
const gs = env.load(env.NEW_GS);
const post = (g, b) => env.post(g, b), get = (g, p) => env.get(g, p);
const tokA = (e) => gs.teamToken_(gs.normCo_(CO_A), e);
/** An email confirmed with the emailed code (team version 3), as G-eSAA does: the code read from the email the stand-in kept. */
function confirm(key, e, extra) {
  const n0 = world.mail.length; post(gs, { action: 'teamCode', ckey: key, email: e, tv: 3 });
  const code = ((world.mail[n0] || {}).subject || '').replace(/\D/g, '');
  return post(gs, { action: 'teamVerify', ckey: key, email: e, code, tv: 3, ...(extra || {}) });
}

section('setup (a v2.43.8 sheet, then v2.43.9)');
base.setup();
tab('Companies').getRange(1, 1, 4, 2).setValues([['Company', 'Authorization'], [CO_A, 'USER'], [CO_B, 'USER'], [CO_ADMIN, 'ADMIN']]);
tab('CompanyKeys').getRange(2, 1, 3, 4).setValues([[CO_A, KEY_A, 'No', 'Yes'], [CO_B, KEY_B, 'No', 'Yes'], [CO_ADMIN, KEY_ADMIN, 'Yes', '']]);
const READ = gs.settings_()['Read key'], ADMIN = gs.settings_()['Admin key'];
const sheetsBefore = world.ss.getNumSheets(), rowsBefore = settingRows(), heads = ['CompanyKeys', 'Invites', 'User permissions', 'Team', 'TeamLinks'].map(header);
gs.setup();
check('v2.43.9 setup: nothing added (no tab, no Settings row, no column)', world.ss.getNumSheets() === sheetsBefore && eq(settingRows(), rowsBefore) && eq(['CompanyKeys', 'Invites', 'User permissions', 'Team', 'TeamLinks'].map(header), heads));

section('a team: Juan the coordinator; Pedro and Maria in his team; Nena asking; Rosa on her own; Ana of another company');
let r = confirm(KEY_A, JUAN, { name: 'Juan Dela Cruz' });
check('Juan: the company\'s first user, its coordinator', r.ok && r.me && r.me.role === 'Coordinator' && keyRow(CO_A)['Coordinator (email)'] === JUAN, r);
for (const [e, n] of [[PEDRO, 'Pedro Santos'], [MARIA, 'Maria Garcia'], [NENA, 'Nena Cruz']]) { confirm(KEY_A, e, { name: n }); post(gs, { action: 'teamJoin', ckey: KEY_A, email: e, tok: tokA(e), coordinator: JUAN, name: n }); }
for (const e of [PEDRO, MARIA]) post(gs, { action: 'teamAnswer', ckey: KEY_A, email: JUAN, tok: tokA(JUAN), member: e, accept: true });
confirm(KEY_A, ROSA, { name: 'Rosa Reyes' }); post(gs, { action: 'teamRole', ckey: KEY_A, email: ROSA, tok: tokA(ROSA), tv: 3, role: 'On my own', name: 'Rosa Reyes' });
confirm(KEY_B, ANA, { name: 'Ana Reyes' });
check('(Pedro and Maria in, Nena asked, Rosa on her own)', linkRow(JUAN, PEDRO).Status === 'in' && linkRow(JUAN, MARIA).Status === 'in' && linkRow(JUAN, NENA).Status === 'asked' && teamRow(CO_A, ROSA).Role === 'On my own');

section('every read and team answer as v2.43.8');
const READS = [{ key: READ }, { ckey: KEY_A, company: CO_A, v: '2.45.24', email: PEDRO, pv: '1' }, { key: READ, akey: ADMIN, company: '', v: '2.45.24', pv: '1' }];
check('the reads (the version left out)', READS.every((p) => eq(strip(get(gs, p)), strip(get(base, p)))));
check('the script\'s version: 2.43.9', get(gs, READS[1]).sv === '2.43.9');
const TEAMS = [[JUAN, 3], [JUAN, 2], [PEDRO, 3], [NENA, 3], [ROSA, 2]].map(([e, tv]) => ({ action: 'team', ckey: KEY_A, email: e, tok: tokA(e), tv }));
check('the team answers (team versions 2 and 3)', TEAMS.every((b) => eq(post(gs, b), post(base, b))));
check('teamCoords (the admin phone, versions 2 and 3)', eq(post(gs, { action: 'teamCoords', key: ADMIN }), post(base, { action: 'teamCoords', key: ADMIN })) && eq(post(gs, { action: 'teamCoords', key: ADMIN, tv: 3 }), post(base, { action: 'teamCoords', key: ADMIN, tv: 3 })));

section('teamPromote: refused');
const promote = (by, who, b) => post(gs, { action: 'teamPromote', ckey: KEY_A, email: by, tok: tokA(by), tv: 3, who, ...(b || {}) });
const teamBefore = JSON.stringify(rowsOf('Team')), linksBefore = JSON.stringify(rowsOf('TeamLinks'));
check('without a confirmed email', post(gs, { action: 'teamPromote', ckey: KEY_A, email: JUAN, tok: 'wrong', tv: 3, who: PEDRO }).error === 'tok');
check('without the company key', post(gs, { action: 'teamPromote', ckey: 'XXXX-XXXX-XXXX', email: JUAN, tok: tokA(JUAN), who: PEDRO }).error === 'key');
check('by a field partner (not a coordinator)', promote(MARIA, PEDRO).error === 'role');
check('oneself', promote(JUAN, JUAN).error === 'self');
check('someone who only asked to join (Nena)', promote(JUAN, NENA).error === 'member');
check('someone not in his team (Rosa)', promote(JUAN, ROSA).error === 'member');
check('another company\'s user (Ana)', promote(JUAN, ANA).error === 'member');
check('not an email', promote(JUAN, 'x').error === 'link');
check('nothing written by these', JSON.stringify(rowsOf('Team')) === teamBefore && JSON.stringify(rowsOf('TeamLinks')) === linksBefore);
check('a v2.43.8 sheet refuses it (key): the app says the sheet needs v2.43.9, nothing half done', post(base, { action: 'teamPromote', ckey: KEY_A, email: JUAN, tok: tokA(JUAN), tv: 3, who: PEDRO }).error === 'key' && JSON.stringify(rowsOf('Team')) === teamBefore);

section('teamPromote: Juan makes Pedro a coordinator');
r = promote(JUAN, PEDRO);
check('done: Pedro a Coordinator, approved at once', r.ok === true && r.status === 'coordinator' && teamRow(CO_A, PEDRO).Role === 'Coordinator' && teamRow(CO_A, PEDRO)['Approved (Yes / No)'] === 'Yes', { r, row: teamRow(CO_A, PEDRO) });
check('he left Juan\'s team; Maria stays in it', linkRow(JUAN, PEDRO).Status === 'left' && linkRow(JUAN, MARIA).Status === 'in');
check('the main coordinator (CompanyKeys) unchanged: Juan', keyRow(CO_A)['Coordinator (email)'] === JUAN);
r = post(gs, { action: 'team', ckey: KEY_A, email: PEDRO, tok: tokA(PEDRO), tv: 3 });
check('Pedro\'s phone at its next sync: Coordinator (not asking), his own team (none yet), his company\'s users and features', r.ok && r.me.role === 'Coordinator' && r.me.ask === '' && eq(r.members, []) && !!r.perms && r.coordinators.some((c) => c.email === PEDRO), r);
post(gs, { action: 'teamJoin', ckey: KEY_A, email: NENA, tok: tokA(NENA), coordinator: PEDRO, name: 'Nena Cruz' });
r = post(gs, { action: 'teamAnswer', ckey: KEY_A, email: PEDRO, tok: tokA(PEDRO), member: NENA, accept: true });
check('his own team: Nena asks to join, Pedro accepts', r.ok && r.status === 'in' && linkRow(PEDRO, NENA).Status === 'in');
r = post(gs, { action: 'team', ckey: KEY_A, email: JUAN, tok: tokA(JUAN), tv: 3 });
check('Juan\'s team answer: Pedro no longer in his team (left), Maria in', r.ok && r.members.some((m) => m.email === PEDRO && m.status === 'left') && r.members.some((m) => m.email === MARIA && m.status === 'in'), r.members);
check('promoted again (no longer in the team): refused', promote(JUAN, PEDRO).error === 'member');
check('all locks released', world.lockHeld === 0);

section('the v2.43.8 tests, run on v2.43.9');
{
  const { spawnSync } = require('child_process'), run = (f, gsf) => spawnSync(process.execPath, [path.join(__dirname, f)], { env: { ...process.env, GS_FILE: gsf }, encoding: 'utf8', timeout: 900000 }).stdout || '';
  const res = (out) => ({ fails: out.split('\n').filter((l) => l.startsWith('FAIL')).map((l) => l.slice(6).trim()), m: /^(\d+) passed, (\d+) failed/m.exec(out.split('\n').filter((l) => /^\d+ passed, /.test(l)).pop() || '') });
  const A = res(run('sheet_stub_test_v2438.js', BASE_GS)), B = res(run('sheet_stub_test_v2438.js', env.NEW_GS));
  const only = (L) => L.filter((x) => !/its version 2\.43\.[678]/.test(x));
  check('sheet_stub_test_v2438.js: on v2.43.9 no check fails that passes on v2.43.8 (the version aside)', !!A.m && !!B.m && +B.m[1] >= 100 && eq(only(B.fails), only(A.fails)), { A: A.m && A.m[0], B: B.m && B.m[0], fails: B.fails.slice(0, 6) });
}
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
