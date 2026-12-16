#!/usr/bin/env node
/*
 * sheet_stub_test_v24310.js — offline test of PoleCam-online-sheet_v2.43.10.gs (no network, synthetic data only).
 * v2.43.10 (beta 7.59 / 2.45.60, admin, invites, lists): v2.43.9 plus invites that end and can be stopped in the app, and the Lists tab.
 *   - setup (on a v2.43.9 sheet): the tab Lists (in row 1 its twelve list names, then a "Deficiency: <category>" column per category of
 *     the built-in checklist; its columns plain text) and the Invites column "Made by name" are added, nothing else; a Lists tab that is there is left as it is; setup again adds nothing.
 *   - Every read as v2.43.9 for an app that does not ask for the lists (the time and the script's version left out); the short link's
 *     answer as v2.43.9 unless the app asks with ix=1.
 *   - Invites: 1 to 30 days (7 unless asked; a company key's invite of an older app: 14 as before); "Made by name"; a user's invite with
 *     the Read key on a sheet without company keys (own company only, not an admin company); the Admin key's invite on such a sheet
 *     (no company keys needed); the short link (ix=1): who made it (name, never the email), when it ends, how many joined, and why it no
 *     longer works (stopped, ended on a date, used by 50); redeemInvite without company keys: the Read key (never a company key) and the
 *     Invite log; with company keys: as v2.43.9.
 *   - listInvites: the Admin key: open invites and those ended less than 30 days ago, and who joined in the last 30 days (no email, no
 *     mobile); a user: only their own invites (by their email and the key that made them), no log. stopInvite: the Admin key any, a user
 *     their own; refused for someone else's.
 *   - Lists: ls=1: the lists of the tab (names read without case or spaces, singular or plural; blanks and repeats dropped; 100 choices of
 *     60 characters at most; 10 inspection types, 20 extra pole prefixes; the deficiency checklist: a "Deficiency: <category>" column per
 *     category, 20 categories of 60 defects of 120 characters), only when they changed (lh); the admin phone also the column names that
 *     are no list's (a "Deficiency:" column without a category too) and the sheet's address; putLists (Admin key) writes only into empty
 *     columns, adds a missing column (a deficiency category too), keeps what is typed.
 *   - Every cell written from a phone's request in Invites, Invite log and Lists: text, a ' before =, +, -, @ or a tab.
 *   - The earlier tests (v2.43.9 back to v2.43), run on v2.43.9 and on v2.43.10: no check fails on v2.43.10 that passes on v2.43.9, but
 *     the setup checks that count tabs or Invites columns (the new tab Lists, the new column) and the version.
 *
 *   node sheet_stub_test_v24310.js        (GS_FILE: test another copy)
 *
 * Uses the stand-ins of ../e2e/sheet_env.js. Prints PASS / FAIL per check; exits 1 when any check fails.
 */
'use strict';
const path = require('path');
process.env.GS_FILE = process.env.GS_FILE || path.join(__dirname, 'PoleCam-online-sheet_v2.43.10.gs');
const env = require('../e2e/sheet_env.js');
const { world } = env;
const BASE_GS = path.join(__dirname, 'PoleCam-online-sheet_v2.43.9.gs'); // (the script before this one)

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
const JUAN = 'juan@demo-contractor.example', PEDRO = 'pedro@demo-contractor.example', ANA = 'ana@demo-telco.example', ROSA = 'rosa@sample-builders.example';
const tab = (n) => world.ss.getSheetByName(n);
const header = (n) => { const sh = tab(n); return sh ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : null; };
function rowsOf(n) { const sh = tab(n); if (!sh || sh.getLastRow() < 2) return []; const h = header(n); return sh.getRange(2, 1, sh.getLastRow() - 1, h.length).getValues().map((r) => { const o = {}; h.forEach((k, i) => { o[k] = r[i]; }); return o; }); }
const invRow = (code) => rowsOf('Invites').find((r) => r.Code === code) || null;
const settingRows = () => tab('Settings').rowsAsText().map((r) => r[0]);
const strip = (o) => { const x = JSON.parse(JSON.stringify(o)); delete x.updated; delete x.sv; return x; };
const day = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
const noEmail = (o) => !/@demo-|@sample-/.test(JSON.stringify(o));
const LIST_HEAD = ['Pole owner', 'Clamp size', 'Pole height', 'Pole class', 'ODF size', 'Connector', 'Closure', 'Pole details', 'Arm type', 'Guying', 'Inspection types', 'Extra pole prefixes',
  'Deficiency: Pole', 'Deficiency: Cable / strand', 'Deficiency: MLoop', 'Deficiency: NAP', 'Deficiency: Closure', 'Deficiency: ODF', 'Deficiency: ODC', 'Deficiency: Rack', 'Deficiency: Other'];

/* ================================================================== run */
const base = env.load(BASE_GS);
const gs = env.load(env.NEW_GS);
const post = (g, b) => env.post(g, b), get = (g, p) => env.get(g, p);

section('setup: a Lists tab that is there is left as it is; a Role column first: Made by name after it');
base.setup();
{
  const ls = world.ss.insertSheet('Lists'); ls.getRange(1, 1, 2, 2).setValues([['Pole owners', 'Brand'], ['Coop A', 'X']]);
  const iv = tab('Invites'); iv.getRange(1, 9).setValue('Role (Coordinator / Field partner)');
  const before = JSON.stringify(ls.data), n = world.ss.getNumSheets();
  gs.setup();
  check('the Lists tab as it was (no row, no column, no format)', JSON.stringify(ls.data) === before && ls.formats.length === 0 && world.ss.getNumSheets() === n);
  check('Invites: Made by name after the Role column', eq(header('Invites').slice(7), ['Made by', 'Role (Coordinator / Field partner)', 'Made by name']), header('Invites'));
}
env.resetWorld();

section('setup (a v2.43.9 sheet, then v2.43.10)');
base.setup();
tab('Companies').getRange(1, 1, 4, 2).setValues([['Company', 'Authorization'], [CO_A, 'USER'], [CO_B, 'USER'], [CO_ADMIN, 'ADMIN']]);
const READ = gs.settings_()['Read key'], ADMIN = gs.settings_()['Admin key'];
post(base, { action: 'setList', key: ADMIN, list: 'PCT1:demoListPayloadAAAA', id: 'demo-list-1', rev: 1 }); // (a company list kept: the short links need it)
const tabsBefore = world.ss.getSheets().map((s) => s.name), rowsBefore = settingRows();
const heads = ['CompanyKeys', 'User permissions', 'Team', 'TeamLinks', 'Coops', 'Companies'].map(header), invHead = header('Invites');
gs.setup();
check('v2.43.10 setup: the tab Lists added (the twelve list names and the nine deficiency categories in row 1), nothing else', eq(world.ss.getSheets().map((s) => s.name), tabsBefore.concat(['Lists'])) && eq(header('Lists'), LIST_HEAD), { tabs: world.ss.getSheets().map((s) => s.name), h: header('Lists') });
check('the Lists tab: its columns plain text (3-5 stays 3-5), all 21', tab('Lists').formats.some((f) => f.f === '@' && f.c === 1 && f.nc >= 21));
check('the Invites column "Made by name" added after Made by, nothing else', eq(header('Invites'), invHead.concat(['Made by name'])), header('Invites'));
check('no Settings row, no other column', eq(settingRows(), rowsBefore) && eq(['CompanyKeys', 'User permissions', 'Team', 'TeamLinks', 'Coops', 'Companies'].map(header), heads));
gs.setup();
check('setup again: nothing more', world.ss.getNumSheets() === tabsBefore.length + 1 && eq(header('Invites'), invHead.concat(['Made by name'])) && eq(settingRows(), rowsBefore) && eq(header('Lists'), LIST_HEAD));
check('the keys are not changed by setup', gs.settings_()['Read key'] === READ && gs.settings_()['Admin key'] === ADMIN);

section('every read as v2.43.9 (an app that does not ask for the lists)');
const READS = [{ key: READ }, { key: READ, company: CO_A, v: '2.45.59', email: JUAN, pv: '1' }, { key: READ, akey: ADMIN, company: '', v: '2.45.59', pv: '1' }, { key: READ, company: CO_A, v: '2.43.0', gs: '1' }];
check('the reads (the version left out)', READS.every((p) => eq(strip(get(gs, p)), strip(get(base, p)))));
check('the script\'s version: 2.43.10', get(gs, READS[1]).sv === '2.43.10');
check('no lists without ls=1', READS.every((p) => { const g = get(gs, p); return g.lists === undefined && g.listsH === undefined && g.listsSame === undefined && g.listsBad === undefined && g.sheetLink === undefined; }));

section('a sheet without company keys: Invite a coworker with the Read key');
const mkRead = (b) => post(gs, { action: 'makeInvite', rkey: READ, company: CO_A, by: JUAN, byName: 'Juan Dela Cruz', ...(b || {}) });
let r = mkRead({ days: 7 });
const juanInv = r.code;
check('Juan\'s invite for his company: ok, its code, until in 7 days, the short link (inv)', r.ok === true && /^[A-Z0-9]{14}$/.test(r.code) && r.until === day(7) && r.inv === 1 && eq(Object.keys(r).sort(), ['code', 'inv', 'ok', 'until']), r);
let row = invRow(juanInv);
check('its row: his company, Active Yes, 0 of 50, Made by his email and " · user", Made by name his name', row && row['Companies (comma-separated)'] === CO_A && row['Active (Yes / No)'] === 'Yes' && row.Uses === '0' && row['Max uses'] === '50' && row['Made by'] === JUAN + ' · user' && row['Made by name'] === 'Juan Dela Cruz' && row['Valid until'] === day(7), row);
check('no days: 7 days', mkRead({ days: undefined }).until === day(7));
check('45 days asked: 30 days at most', mkRead({ days: 45 }).until === day(30));
check('1 day', mkRead({ days: 1 }).until === day(1));
check('a wrong Read key: refused (key)', post(gs, { action: 'makeInvite', rkey: 'wrong-read-key-0000', company: CO_A, by: JUAN }).error === 'key');
check('an admin company (DEMO TELCO): refused (company)', mkRead({ company: CO_ADMIN }).error === 'company');
check('a company not in the Companies tab: refused (company)', mkRead({ company: 'NOT A COMPANY' }).error === 'company');
check('no company: refused (company)', mkRead({ company: '' }).error === 'company');
check('a v2.43.9 sheet refuses the Read key\'s invite (key): the app says the sheet needs v2.43.10', post(base, { action: 'makeInvite', rkey: READ, company: CO_A, by: JUAN }).error === 'key');

section('the short link (inv): as v2.43.9, and with ix=1 who made it, when it ends, how many joined');
const info0 = get(gs, { inv: juanInv });
check('without ix: the same answer as v2.43.9', eq(info0, get(base, { inv: juanInv })) && info0.by === undefined && info0.joined === undefined, info0);
let info = get(gs, { inv: juanInv, ix: '1' });
check('ix=1: by his name, until, 0 joined of 50, his company', info.ok && info.by === 'Juan Dela Cruz' && info.until === day(7) && info.joined === 0 && info.max === 50 && eq(info.cos, [CO_A]) && info.strict === false, info);
check('never the email in the answer', noEmail(info));

section('redeemInvite without company keys: the Read key, the Invite log');
r = post(gs, { action: 'redeemInvite', code: juanInv, company: CO_A, name: 'Pedro Santos', mobile: '09170000002', email: PEDRO });
check('ok: his company as written, the Read key (rkey), no company key (key)', r.ok === true && r.you === CO_A && r.rkey === READ && r.key === undefined, r);
check('the invite counted: 1 use', invRow(juanInv).Uses === '1');
const log1 = rowsOf('Invite log').slice(-1)[0];
check('the Invite log: the code, the company, the name, the mobile, the email', log1 && log1.Code === juanInv && log1.Company === CO_A && log1.Name === 'Pedro Santos' && log1.Mobile === '09170000002' && log1.Email === PEDRO, log1);
check('ix=1: 1 joined', get(gs, { inv: juanInv, ix: '1' }).joined === 1);
check('another company than the invite\'s: refused (company), not counted', post(gs, { action: 'redeemInvite', code: juanInv, company: CO_B, name: 'X' }).error === 'company' && invRow(juanInv).Uses === '1');
check('a v2.43.9 sheet refuses it (company): no key to hand out', post(base, { action: 'redeemInvite', code: mkRead().code, company: CO_A, name: 'X' }).error === 'company');

section('the Admin key on a sheet without company keys');
const mkAdm = (b) => post(gs, { action: 'makeInvite', key: ADMIN, by: ANA, byName: 'Ana Admin', days: 7, ...(b || {}) });
r = mkAdm({ cos: [CO_B] });
const anaInv = r.code;
check('an invite for SAMPLE BUILDERS: ok (no company key needed)', r.ok === true && r.until === day(7) && r.inv === 1, r);
check('v2.43.9 refused it (no company key)', /no company key/.test(post(base, { action: 'makeInvite', key: ADMIN, by: ANA, cos: [CO_B], days: 7 }).error || ''));
check('its row: Made by her email, Made by name hers', invRow(anaInv)['Made by'] === ANA && invRow(anaInv)['Made by name'] === 'Ana Admin');
check('no days: 7 days; 60 asked: 30', mkAdm({ cos: [CO_B], days: undefined }).until === day(7) && mkAdm({ cos: [CO_B], days: 60 }).until === day(30));
r = post(gs, { action: 'redeemInvite', code: anaInv, company: CO_B, name: 'Rosa Reyes', mobile: '09170000005', email: ROSA });
check('Rosa joins SAMPLE BUILDERS with it: the Read key', r.ok && r.you === CO_B && r.rkey === READ && !r.key, r);
const anyInv = mkAdm({ cos: ['*'] }).code;
check('any vendor: a vendor joins; an admin company does not', post(gs, { action: 'redeemInvite', code: anyInv, company: CO_A, name: 'Lito Lim' }).ok === true && post(gs, { action: 'redeemInvite', code: anyInv, company: CO_ADMIN, name: 'Y' }).error === 'company');

section('listInvites: a user\'s own invites (the Read key and their email)');
const listR = (e) => post(gs, { action: 'listInvites', rkey: READ, email: e });
r = listR(JUAN);
check('Juan: his invites only, newest first, no log', r.ok && r.invites.length >= 5 && r.invites.every((x) => x.mine === true && x.by === 'Juan Dela Cruz' && eq(x.cos, [CO_A])) && r.joined === undefined && r.invites[r.invites.length - 1].code === juanInv, r);
const jx = r.invites.find((x) => x.code === juanInv);
check('each: open, until, 1 joined of 50', jx && jx.state === 'open' && jx.until === day(7) && jx.joined === 1 && jx.max === 50, jx);
check('never an email in the answer', noEmail(r));
check('Pedro (another user, the same Read key): none of Juan\'s', listR(PEDRO).ok && listR(PEDRO).invites.length === 0);
check('no email: refused (key)', post(gs, { action: 'listInvites', rkey: READ }).error === 'key');
check('a wrong key: refused (key)', post(gs, { action: 'listInvites', rkey: 'nope', email: JUAN }).error === 'key');
check('a v2.43.9 sheet: refused (key)', post(base, { action: 'listInvites', rkey: READ, email: JUAN }).error === 'key');

section('stopInvite');
const juanInv2 = mkRead().code;
check('Pedro cannot stop Juan\'s invite (mine)', post(gs, { action: 'stopInvite', rkey: READ, email: PEDRO, code: juanInv2 }).error === 'mine' && invRow(juanInv2)['Active (Yes / No)'] === 'Yes');
r = post(gs, { action: 'stopInvite', rkey: READ, email: JUAN, code: juanInv2 });
check('Juan stops his own: Active No', r.ok === true && r.state === 'stopped' && invRow(juanInv2)['Active (Yes / No)'] === 'No', r);
check('the short link then: stopped (closed), with who made it (ix=1)', eq(get(gs, { inv: juanInv2 }), { ok: false, error: 'closed' }) && get(gs, { inv: juanInv2, ix: '1' }).by === 'Juan Dela Cruz');
check('it no longer joins anyone (closed)', post(gs, { action: 'redeemInvite', code: juanInv2, company: CO_A, name: 'Z' }).error === 'closed');
check('listed as stopped', listR(JUAN).invites.find((x) => x.code === juanInv2).state === 'stopped');
check('the Admin key stops any (Ana\'s or Juan\'s)', post(gs, { action: 'stopInvite', key: ADMIN, code: mkRead().code }).ok === true);
check('an unknown code: invite', post(gs, { action: 'stopInvite', key: ADMIN, code: 'ABCDEFGHJK2345' }).error === 'invite');
check('all locks released', world.lockHeld === 0);

section('ended and used up: the short link says when and how many (ix=1)');
{
  const ended = mkRead().code, used = mkRead().code, sh = tab('Invites');
  const at = (c) => rowsOf('Invites').findIndex((x) => x.Code === c) + 2;
  sh.getRange(at(ended), 4).setValue(day(-3));
  sh.getRange(at(used), 6).setValue('50');
  check('ended: expired, its end date', eq(get(gs, { inv: ended, ix: '1' }), { ok: false, error: 'expired', until: day(-3), by: 'Juan Dela Cruz' }), get(gs, { inv: ended, ix: '1' }));
  check('used by 50: used, max 50', eq(get(gs, { inv: used, ix: '1' }), { ok: false, error: 'used', max: 50, by: 'Juan Dela Cruz' }), get(gs, { inv: used, ix: '1' }));
  check('without ix: as v2.43.9', eq(get(gs, { inv: ended }), get(base, { inv: ended })) && eq(get(gs, { inv: used }), get(base, { inv: used })));
  const L = listR(JUAN).invites;
  check('listed: ended, used', L.find((x) => x.code === ended).state === 'ended' && L.find((x) => x.code === used).state === 'used');
  const old = mkRead().code; sh.getRange(at(old), 4).setValue(day(-40));
  check('ended 40 days ago: not listed any more', !listR(JUAN).invites.some((x) => x.code === old));
}

section('listInvites with the Admin key: every invite, who joined lately');
tab('Invite log').appendRow([new Date(Date.now() - 40 * 86400000).toISOString(), anaInv, CO_B, 'Old Joiner', '0917', 'old@sample-builders.example']);
r = post(gs, { action: 'listInvites', key: ADMIN, email: ANA });
check('every invite (Juan\'s and Ana\'s), "mine" only for hers', r.ok && r.invites.some((x) => x.code === juanInv && !x.mine && x.by === 'Juan Dela Cruz') && r.invites.some((x) => x.code === anaInv && x.mine && x.by === 'Ana Admin') && r.invites.some((x) => x.code === anyInv && x.any === true), r.invites.slice(0, 3));
check('who joined lately: newest first, name, company, the inviter\'s name; not the 40-day-old row', eq(r.joined.map((x) => [x.name, x.company, x.by]), [['Lito Lim', CO_A, 'Ana Admin'], ['Rosa Reyes', CO_B, 'Ana Admin'], ['Pedro Santos', CO_A, 'Juan Dela Cruz']]), r.joined);
check('never an email or a mobile in the answer', noEmail(r) && !/0917/.test(JSON.stringify(r)));
check('at most 50 joined', (() => { for (let i = 0; i < 60; i++) tab('Invite log').appendRow([new Date().toISOString(), anaInv, CO_B, 'Demo User ' + i, '', '']); const x = post(gs, { action: 'listInvites', key: ADMIN }); return x.joined.length === 50 && x.joined[0].name === 'Demo User 59'; })());
check('a v2.43.9 sheet: refused (action)', post(base, { action: 'listInvites', key: ADMIN }).error === 'action');

section('a sheet with company keys: as v2.43.9, with the days and the name');
tab('CompanyKeys').getRange(2, 1, 3, 4).setValues([[CO_A, KEY_A, 'No', 'Yes'], [CO_B, KEY_B, 'No', 'Yes'], [CO_ADMIN, KEY_ADMIN, 'Yes', '']]);
r = post(gs, { action: 'makeInvite', ckey: KEY_A, by: JUAN });
check('an older app\'s coworker invite (company key, no days): 14 days, as before', r.ok && r.until === day(14) && eq(Object.keys(r).sort(), Object.keys(post(base, { action: 'makeInvite', ckey: KEY_A, by: JUAN })).sort()), r);
r = post(gs, { action: 'makeInvite', ckey: KEY_A, by: JUAN, byName: 'Juan Dela Cruz', days: 7 });
const keyInv = r.code;
check('beta 7.59\'s (days 7, his name): 7 days, Made by name, the key\'s print', r.ok && r.until === day(7) && invRow(keyInv)['Made by name'] === 'Juan Dela Cruz' && /^juan@demo-contractor\.example · key:[A-Za-z0-9_-]{8}$/.test(invRow(keyInv)['Made by']), invRow(keyInv));
check('the Read key\'s invite: refused here (company key)', mkRead().error === 'company key');
check('redeemInvite: the company key, as v2.43.9', (() => { const x = post(gs, { action: 'redeemInvite', code: keyInv, company: CO_A, name: 'Nena Cruz' }); return x.ok && x.key === KEY_A && x.you === CO_A && x.rkey === undefined; })());
const listK = (k, e) => post(gs, { action: 'listInvites', ckey: k, email: e });
check('listInvites with his company key: his key\'s invites only (not the Read key\'s, not the admin\'s)', (() => { const x = listK(KEY_A, JUAN), mineK = rowsOf('Invites').filter((i) => /^juan@demo-contractor\.example · key:/.test(i['Made by'])).length; return x.ok && x.invites.length === mineK && mineK >= 2 && x.invites.every((i) => i.mine) && x.invites[0].code === keyInv && !x.invites.some((i) => i.code === juanInv || i.code === anaInv); })(), listK(KEY_A, JUAN));
check('another company\'s key with his email: none', listK(KEY_B, JUAN).invites.length === 0);
check('stopInvite with another company\'s key: refused (mine)', post(gs, { action: 'stopInvite', ckey: KEY_B, email: JUAN, code: keyInv }).error === 'mine');
check('the Read key no longer lists (company keys): refused (key)', listR(JUAN).error === 'key');
check('stopInvite with his key: stopped', post(gs, { action: 'stopInvite', ckey: KEY_A, email: JUAN, code: keyInv }).ok === true && get(gs, { inv: keyInv }).error === 'closed');
check('the Admin key: a company without a key refused, as v2.43.9', /no company key for NEW VENDOR/.test(post(gs, { action: 'makeInvite', key: ADMIN, cos: ['NEW VENDOR'], days: 7 }).error || ''));
{
  const k2 = post(gs, { action: 'makeInvite', ckey: KEY_A, by: JUAN, days: 7 }).code;
  tab('CompanyKeys').getRange(2, 2).setValue('DMCA-NEWK-EY22');
  check('its company key replaced: the invite closed, as v2.43.9; listed as stopped', get(gs, { inv: k2 }).error === 'closed' && post(gs, { action: 'listInvites', key: ADMIN }).invites.find((x) => x.code === k2).state === 'stopped');
  tab('CompanyKeys').getRange(2, 2).setValue(KEY_A);
}

section('text, never a formula: Invites, Invite log');
r = post(gs, { action: 'makeInvite', key: ADMIN, cos: [CO_A], by: '=IMPORTXML("x")', byName: '+63 Demo', days: 7 });
check('Made by and Made by name: a \' in front', invRow(r.code)['Made by'] === '\'=IMPORTXML("x")' && invRow(r.code)['Made by name'] === '\'+63 Demo', invRow(r.code));
check('the short link gives the name without the \'', get(gs, { inv: r.code, ix: '1' }).by === '+63 Demo');
post(gs, { action: 'redeemInvite', code: r.code, company: CO_A, name: '@SUM(A1)', mobile: '-1', email: '\tx@demo-contractor.example' });
const lg = rowsOf('Invite log').slice(-1)[0];
check('the Invite log: name, mobile, email with a \' in front', lg.Name === '\'@SUM(A1)' && lg.Mobile === '\'-1' && lg.Email === '\'\tx@demo-contractor.example', lg);
check('written as text (format @)', tab('Invite log').formats.slice(-1)[0].f === '@' && tab('Invites').formats.some((f) => f.f === '@' && f.c === header('Invites').indexOf('Made by name') + 1));

section('the Lists tab (ls=1)');
const rd = (b) => get(gs, { ckey: KEY_A, v: '2.45.60', ls: '1', ...(b || {}) });
r = rd();
check('an empty tab: no lists, and a hash', r.ok && eq(r.lists, {}) && /^[A-Za-z0-9_-]{16}$/.test(r.listsH) && r.listsBad === undefined && r.sheetLink === undefined, { lists: r.lists, h: r.listsH });
{
  const sh = tab('Lists'), many = Array.from({ length: 130 }, (_, i) => 'Clamp ' + (i + 1));
  sh.getRange(1, 1, 1, 6).setValues([['pole OWNERS', 'Clamp sizes', 'Pole classes', 'Guying', 'Brand', 'Pole detail']]);
  [['Electric', 'x'.repeat(80), 'Light', 'Head guy', 'Any', 'Transformer'], ['', '3-5', 'light', '', '', ''], ['PLDT', '5-7', '7A', 'Side guy', '', 'Streetlight'], ['Electric', '', '', '', '', ''], ['  Demo   Coop ', '', '', '', '', '']]
    .forEach((v, i) => sh.getRange(2 + i, 1, 1, 6).setValues([v]));
  many.forEach((v, i) => sh.getRange(7 + i, 2).setValue(v));
}
r = rd();
check('the lists by their names (any case, singular or plural)', eq(Object.keys(r.lists).sort(), ['clamp', 'cls', 'details', 'guy', 'owner']), Object.keys(r.lists));
check('blanks and repeats dropped, spaces tidied', eq(r.lists.owner, ['Electric', 'PLDT', 'Demo Coop']) && eq(r.lists.cls, ['Light', '7A']) && eq(r.lists.guy, ['Head guy', 'Side guy']) && eq(r.lists.details, ['Transformer', 'Streetlight']), r.lists);
check('at most 100 choices of 60 characters', r.lists.clamp.length === 100 && r.lists.clamp[0] === 'x'.repeat(60) && r.lists.clamp[1] === '3-5', r.lists.clamp.slice(0, 3));
check('a user\'s phone: no column names, no sheet address', r.listsBad === undefined && r.sheetLink === undefined);
check('the same lists again (lh): listsSame, no lists', (() => { const x = rd({ lh: r.listsH }); return x.listsSame === r.listsH && x.lists === undefined && x.listsH === undefined; })());
tab('Lists').getRange(3, 4).setValue('Down guy');
check('a choice added: the lists again, a new hash', (() => { const x = rd({ lh: r.listsH }); return x.listsSame === undefined && x.listsH !== r.listsH && eq(x.lists.guy, ['Head guy', 'Down guy', 'Side guy']); })());
const ra = get(gs, { key: READ, akey: ADMIN, company: '', v: '2.45.60', ls: '1' });
check('the admin phone: the column that is no list\'s name (Brand) and the sheet\'s address', eq(ra.listsBad, ['Brand']) && /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[^/]+\/edit$/.test(ra.sheetLink), { b: ra.listsBad, l: ra.sheetLink });
check('another company\'s key reads them too', eq(get(gs, { ckey: KEY_B, v: '2.45.60', ls: '1' }).lists, rd().lists));
check('a v2.43.9 sheet: no lists (the app says the script needs v2.43.10)', (() => { const x = get(base, { ckey: KEY_A, v: '2.45.60', ls: '1' }); return x.ok && x.lists === undefined && x.sv === '2.43.9'; })());

section('the Lists tab: inspection types, extra pole prefixes, the deficiency checklist');
{
  const sh = tab('Lists'), H = header('Lists'), col = (n) => H.indexOf(n) + 1, put = (n, L) => L.forEach((v, i) => sh.getRange(2 + i, col(n)).setValue(v));
  put('Inspection types', ['Physical', 'Grounding', 'physical', '', ...Array.from({ length: 12 }, (_, i) => 'Type ' + (i + 1) + ' ' + 'y'.repeat(70))]);
  put('Extra pole prefixes', ['PLDT PLDT pole', 'MER Meralco pole', ...Array.from({ length: 25 }, (_, i) => 'Q' + String.fromCharCode(65 + i) + ' Demo ' + i)]);
  put('Deficiency: Pole', ['Pole leaning', '', 'pole leaning', 'z'.repeat(150), ...Array.from({ length: 70 }, (_, i) => 'Defect ' + (i + 1))]);
  put('Deficiency: NAP', ['NAP cover open']);
}
r = rd();
check('inspection types: 10 of 60 characters at most, repeats dropped', r.lists.insp.length === 10 && eq(r.lists.insp.slice(0, 2), ['Physical', 'Grounding']) && r.lists.insp[2].length === 60, r.lists.insp);
check('extra pole prefixes: 20 at most, as typed (the app reads the prefix)', r.lists.prefix.length === 20 && eq(r.lists.prefix.slice(0, 2), ['PLDT PLDT pole', 'MER Meralco pole']), r.lists.prefix);
check('the deficiency checklist: the categories with defects (Pole, NAP), 60 defects of 120 characters at most', eq(Object.keys(r.lists.defects), ['Pole', 'NAP']) && r.lists.defects.Pole.length === 60
  && r.lists.defects.Pole[0] === 'Pole leaning' && r.lists.defects.Pole[1] === 'z'.repeat(120) && eq(r.lists.defects.NAP, ['NAP cover open']), r.lists.defects);
{
  const sh = tab('Lists'), w = header('Lists').length;
  sh.getRange(1, w + 1, 3, 5).setValues([['defects - Manhole', 'Deficiency:', 'Deficiency NAP', 'DEFICIENCY: nap', 'Deficiencies – Riser'], ['Cover broken', 'x', 'y', 'Second NAP column', 'Riser loose'], ['', '', '', '', '']]);
  for (let i = 0; i < 20; i++) sh.getRange(1, w + 6 + i, 2, 1).setValues([['Deficiency: Extra ' + (i + 1)], ['Item ' + (i + 1)]]);
}
r = get(gs, { key: READ, akey: ADMIN, company: '', v: '2.45.60', ls: '1' });
check('a new category in its own column (defects - Manhole, Deficiencies – Riser); the first column of a category counts (DEFICIENCY: nap)', eq(r.lists.defects.Manhole, ['Cover broken']) && eq(r.lists.defects.Riser, ['Riser loose']) && eq(r.lists.defects.NAP, ['NAP cover open']) && !('nap' in r.lists.defects), Object.keys(r.lists.defects));
check('at most 20 categories (the first 20 with defects)', Object.keys(r.lists.defects).length === 20 && eq(Object.keys(r.lists.defects).slice(0, 4), ['Pole', 'NAP', 'Manhole', 'Riser']) && r.lists.defects['Extra 16'] && !r.lists.defects['Extra 17'], Object.keys(r.lists.defects));
check('the admin phone: "Deficiency:" without a category and "Deficiency NAP" (no colon) are no list\'s names', eq(r.listsBad, ['Brand', 'Deficiency:', 'Deficiency NAP']), r.listsBad);
{ const sh = tab('Lists'), H = header('Lists'); for (let c = H.length; c > 21; c--) sh.getRange(1, c, Math.max(2, sh.getLastRow()), 1).setValues(Array.from({ length: Math.max(2, sh.getLastRow()) }, () => [''])); }

section('putLists (Admin key): only into empty columns');
r = post(gs, { action: 'putLists', key: ADMIN, lists: { owner: ['Other coop'], conn: ['APC', 'UPC', 'APC', '=1+1', ''], odf: ['12F', '24F'], nope: ['x'] } });
check('owner kept (typed in the sheet), conn and odf written', r.ok && eq(r.put.sort(), ['conn', 'odf']) && eq(r.kept, ['owner']), r);
check('their columns added with their names', header('Lists').includes('Connector') && header('Lists').includes('ODF size'), header('Lists'));
r = rd();
check('read back: repeats and blanks dropped, a formula as text', eq(r.lists.conn, ['APC', 'UPC', '=1+1']) && eq(r.lists.odf, ['12F', '24F']) && eq(r.lists.owner, ['Electric', 'PLDT', 'Demo Coop']), r.lists);
const ci = header('Lists').indexOf('Connector') + 1;
check('the cell: \'=1+1, the column text', tab('Lists').getRange(4, ci).getValue() === '\'=1+1' && tab('Lists').formats.some((f) => f.f === '@' && f.c === ci));
{
  const sh = tab('Lists'), H = header('Lists'), clear = (n) => { const c = H.indexOf(n) + 1; sh.getRange(2, c, Math.max(1, sh.getLastRow() - 1), 1).setValues(Array.from({ length: Math.max(1, sh.getLastRow() - 1) }, () => [''])); };
  ['Inspection types', 'Extra pole prefixes', 'Deficiency: Pole'].forEach(clear);
  r = post(gs, { action: 'putLists', key: ADMIN, lists: { insp: ['Physical', '=HYPERLINK("x")', ...Array.from({ length: 12 }, (_, i) => 'T' + i)], prefix: ['PLDT PLDT pole', '-X'], defects: { Pole: ['Pole leaning', '+cmd'], NAP: ['Other text'], 'Hand hole': ['Lid missing', 'w'.repeat(130)], '': ['x'] } } });
  check('putLists: inspection types, prefixes and the empty Pole category written; NAP kept as typed; a new category added as its column', r.ok && eq(r.put, ['insp', 'prefix', 'Deficiency: Pole', 'Deficiency: Hand hole']) && eq(r.kept, ['Deficiency: NAP']), r);
  const x = rd();
  check('read back: 10 inspection types, the formulas as text, the new category', x.lists.insp.length === 10 && x.lists.insp[1] === '=HYPERLINK("x")' && eq(x.lists.prefix, ['PLDT PLDT pole', '-X']) && eq(x.lists.defects.Pole, ['Pole leaning', '+cmd'])
    && eq(x.lists.defects.NAP, ['NAP cover open']) && eq(x.lists.defects['Hand hole'], ['Lid missing', 'w'.repeat(120)]), x.lists);
  const H2 = header('Lists'), at = (n, row) => tab('Lists').getRange(row, H2.indexOf(n) + 1).getValue();
  check('the cells: \'=HYPERLINK, \'-X, \'+cmd; the new column "Deficiency: Hand hole"', at('Inspection types', 3) === '\'=HYPERLINK("x")' && at('Extra pole prefixes', 3) === '\'-X' && at('Deficiency: Pole', 3) === '\'+cmd' && H2.includes('Deficiency: Hand hole'), H2);
}
check('without the Admin key: refused (key)', post(gs, { action: 'putLists', key: READ, lists: { arm: ['A'] } }).error === 'key' && post(gs, { action: 'putLists', rkey: READ, lists: { arm: ['A'] } }).error === 'key');
check('no tab: putLists makes it', (() => { world.ss.sheets = world.ss.sheets.filter((s) => s.name !== 'Lists'); const x = post(gs, { action: 'putLists', key: ADMIN, lists: { arm: ['Single arm'] } }); return x.ok && eq(x.put, ['arm']) && eq(header('Lists'), LIST_HEAD) && eq(rd().lists, { arm: ['Single arm'] }); })());
check('all locks released', world.lockHeld === 0);

section('the earlier tests, run on v2.43.9 and on v2.43.10');
{
  const { spawnSync } = require('child_process'), run = (f, gsf) => spawnSync(process.execPath, [path.join(__dirname, f)], { env: { ...process.env, GS_FILE: gsf }, encoding: 'utf8', timeout: 900000 }).stdout || '';
  const res = (out) => ({ fails: out.split('\n').filter((l) => l.startsWith('FAIL')).map((l) => l.slice(6).trim()), m: /^(\d+) passed, (\d+) failed/m.exec(out.split('\n').filter((l) => /^\d+ passed, /.test(l)).pop() || '') });
  // (expected on v2.43.10: the setup checks that count the tabs or the Invites columns (the tab Lists and the column Made by name are new),
  // the version, and a test's own run of the test before it, whose differences are these same checks: each file is compared here)
  const NEW = /^(v2\.43\.9 setup: nothing added \(no tab, no Settings row, no column\)|no tab, no column added|no tab added|one tab added, nothing else|setup again: no second setting row, no second tab|the script's version: 2\.43\.9)$|^sheet_stub_test_v24\d+\.js.*: on v2\.43\.\d+ no check fails/;
  const only = (L) => L.filter((x) => !NEW.test(x));
  for (const f of ['sheet_stub_test_v2439.js', 'sheet_stub_test_v2438.js', 'sheet_stub_test_v2437.js', 'sheet_stub_test_v2436.js', 'sheet_stub_test_v2435.js', 'sheet_stub_test_v2432.js', 'sheet_qa08_qa18_test.js', 'sheet_stub_test_v2431.js', 'sheet_stub_test.js']) {
    const A = res(run(f, BASE_GS)), B = res(run(f, env.NEW_GS));
    check(f + ': on v2.43.10 no check fails that passes on v2.43.9 (the new tab and column, the version aside)', !!A.m && !!B.m && +B.m[1] + +B.m[2] >= +A.m[1] + +A.m[2] - 0 && eq(only(B.fails), only(A.fails)), { A: A.m && A.m[0], B: B.m && B.m[0], fails: only(B.fails).filter((x) => !only(A.fails).includes(x)).slice(0, 6) });
  }
}
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
