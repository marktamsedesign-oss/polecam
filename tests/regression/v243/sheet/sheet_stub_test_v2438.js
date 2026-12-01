#!/usr/bin/env node
/*
 * sheet_stub_test_v2438.js — offline test of PoleCam-online-sheet_v2.43.8.gs (no network, synthetic data only; Google's tokeninfo is a
 * stand-in here, never called).
 * v2.43.8 (beta 7.24, team setup): v2.43.7 plus Sign in with Google (gsignin from the sign-in page, gcheck from the phone), the Coordinator
 * and Field partner links, the company's first user as its Coordinator, the main coordinator in CompanyKeys (replaced in the sheet or from
 * Administration), and a coordinator setting the features of their company's users (User permissions, within the company's row "*").
 *   - setup (on a v2.43.7 sheet): only the Settings row "Google sign-in Client ID" (blank) is added; no tab, no column.
 *   - Every read and every team answer of an app of team version 2 as v2.43.7 (the time and the script's version left out); gs=1: the Client
 *     ID (when set), nothing else.
 *   - gsignin: refused without a Client ID, with a bad nonce, a malformed token, a token Google refuses, made for another Client ID, by
 *     another issuer, expired, an email not verified, the nonce of another sign-in; done: nonce → email kept 10 minutes, once.
 *   - gcheck: the Read key or a company key; 'wait' until signed in; then once: the email, a team token (company key, Team on) that works, and
 *     for an Admin users email that row and an admin token that works (as adminVerify gives); 10 minutes later: nothing.
 *   - The first user (team version 3) becomes the Coordinator, approved, named in CompanyKeys → Coordinator; the next one does not; an older
 *     app (team version 2) as before; the emailed code (teamVerify, version 3) does the same.
 *   - The links: a Coordinator link (the joiner chooses: Coordinator approved at once, or Field Partner), a Field partner link (Field Partner
 *     whatever is chosen), a coordinator's own Field partner link (in their team at once; a non-coordinator may not make one), a closed
 *     invite (no role), a plain invite (as before); the role in the short link's answer and redeemInvite's; teamRole with a Coordinator link.
 *   - The super admin replaces a coordinator: typed in CompanyKeys → Coordinator (applied once at the company's next team request: the new
 *     one approved, the old one a Field Partner in the new one's team, the field partners moved), and teamCoordReplace from Administration.
 *   - The coordinator's features: the company's users (perms in the team answer), teamPermSet (Set by, only the coordinator, not their own
 *     row, not another company's user, not an admin user, not a row the admin set), the company's row "*" (teamCap: No is never given, a Yes
 *     given before counts as No), the admin's setPerms takes a row over and × gives it back, the phone's read follows.
 *   - The v2.43.7 tests, run on v2.43.8: no check fails that passes on v2.43.7 (the version and the new Settings row aside).
 *
 *   node sheet_stub_test_v2438.js        (GS_FILE: test another copy)
 *
 * Uses the stand-ins of ../e2e/sheet_env.js (world.urlFetch: Google's tokeninfo here). Prints PASS / FAIL per check; exits 1 when any fails.
 */
'use strict';
const path = require('path');
process.env.GS_FILE = process.env.GS_FILE || path.join(__dirname, 'PoleCam-online-sheet_v2.43.8.gs');
const env = require('../e2e/sheet_env.js');
const { world } = env;
const BASE_GS = path.join(__dirname, 'PoleCam-online-sheet_v2.43.7.gs'); // (the script before this one)

let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (info !== undefined ? '\n      got: ' + (typeof info === 'string' ? info : JSON.stringify(info).slice(0, 500)) : '')); }
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function section(t) { console.log('\n== ' + t); }
process.on('uncaughtException', (e) => { console.log('FAIL  stopped by an exception: ' + ((e && e.stack) || e)); console.log('\n' + pass + ' passed, ' + (fail + 1) + ' failed (stopped early)'); process.exit(1); });

/* ------------------------------------------------------------------ data (synthetic) */
const CO_A = 'DEMO CONTRACTOR', CO_B = 'SAMPLE BUILDERS', CO_C = 'DEMO CABLING', CO_ADMIN = 'DEMO TELCO';
const KEY_A = 'DMCA-7KQ4-MX2P', KEY_B = 'SMPB-9TRW-4HJK', KEY_C = 'DMCB-5QWE-2RTY', KEY_ADMIN = 'TLCO-3XYZ-8PQR';
const JUAN = 'juan@demo-contractor.example', PEDRO = 'pedro@demo-contractor.example', MARIA = 'maria@demo-contractor.example', ROSA = 'rosa@demo-contractor.example';
const LITO = 'lito@demo-contractor.example', NENA = 'nena@demo-contractor.example', ANA = 'ana@sample-builders.example', BEN = 'ben@sample-builders.example';
const CARLO = 'carlo@demo-cabling.example', INSPECTOR = 'inspector@demo-telco.example', NEWCO = 'boss@demo-contractor.example';
const CID = '123456789012-democlientidmadeup0000000000.apps.googleusercontent.com';
const tab = (n) => world.ss.getSheetByName(n);
const header = (n) => { const sh = tab(n); return sh ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : null; };
function rowsOf(n) { const sh = tab(n); if (!sh || sh.getLastRow() < 2) return []; const h = header(n); return sh.getRange(2, 1, sh.getLastRow() - 1, h.length).getValues().map((r) => { const o = {}; h.forEach((k, i) => { o[k] = r[i]; }); return o; }); }
const teamRow = (co, e) => rowsOf('Team').find((r) => r.Company === co && String(r.Email).toLowerCase() === e) || null;
const linkRow = (c, m) => rowsOf('TeamLinks').find((r) => r['Coordinator email'] === c && r['Member email'] === m) || null;
const permRow = (e) => rowsOf('User permissions').find((r) => String(r.Email).toLowerCase() === e) || null;
const keyRow = (co) => rowsOf('CompanyKeys').find((r) => r.Company === co) || null;
function setting(k, v) { const st = tab('Settings'), L = st.getRange(1, 1, st.getLastRow(), 2).getValues(), i = L.findIndex((r) => r[0] === k); if (i >= 0) st.getRange(i + 1, 2).setValue(v); else st.appendRow([k, v, '']); }
const settingRows = () => tab('Settings').rowsAsText().map((r) => r[0]);
const strip = (o) => { const x = JSON.parse(JSON.stringify(o)); delete x.updated; delete x.sv; return x; };
/** A cell of the CompanyKeys tab, by the company and the header (as the admin types it). */
function keyCell(co, head, v) { const sh = tab('CompanyKeys'), h = header('CompanyKeys'), c = h.findIndex((x) => String(x).startsWith(head)), L = sh.getRange(1, 1, sh.getLastRow(), 1).getValues(), r = L.findIndex((x) => x[0] === co); if (r < 0 || c < 0) throw new Error('no cell ' + co + ' ' + head); sh.getRange(r + 1, c + 1).setValue(v); }
function permCell(e, head, v) { const sh = tab('User permissions'), h = header('User permissions'), c = h.indexOf(head), L = sh.getRange(1, 1, sh.getLastRow(), h.length).getValues(), r = L.findIndex((x, i) => i && String(x[h.indexOf('Email')]).toLowerCase() === e); if (r < 0 || c < 0) throw new Error('no cell ' + e + ' ' + head); sh.getRange(r + 1, c + 1).setValue(v); }

/* ------------------------------------------------------------------ Google's tokeninfo, a stand-in (never the real one) */
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** A made-up ID token: header.claims.signature; the stand-in reads the claims, and refuses a signature "bad" (as Google refuses a forged one). */
const idToken = (claims, sig) => `${b64u({ alg: 'RS256', kid: 'demo', typ: 'JWT' })}.${b64u(claims)}.${sig || 'ZGVtby1zaWduYXR1cmUtbWFkZS11cA'}`;
const claims = (email, nonce, o) => ({ iss: 'https://accounts.google.com', azp: CID, aud: CID, sub: '10' + Buffer.from(email).toString('hex').slice(0, 16), email, email_verified: true, nonce, name: email.split('@')[0].replace(/^./, (c) => c.toUpperCase()) + ' Demo', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600, ...(o || {}) });
const fetched = [];
world.urlFetch = (u, o) => {
  fetched.push(u);
  const resp = (code, text) => ({ getResponseCode: () => code, getContentText: () => text, getHeaders: () => ({}) });
  const m = /^https:\/\/oauth2\.googleapis\.com\/tokeninfo\?id_token=([^&]+)$/.exec(u);
  if (!m || !(o && o.muteHttpExceptions)) return resp(404, 'Not Found');
  const [, p, sig] = decodeURIComponent(m[1]).split('.');
  if (sig === 'bad') return resp(400, JSON.stringify({ error: 'invalid_token', error_description: 'Invalid Value' }));
  const c = JSON.parse(Buffer.from(p, 'base64').toString('utf8')), out = {};
  Object.keys(c).forEach((k) => { out[k] = String(c[k]); }); // (tokeninfo answers every claim as text: "true", "1767225600")
  return resp(200, JSON.stringify(out));
};
let nN = 0; const nonce = () => `DemoNonce${String(++nN).padStart(4, '0')}abcdefghijklmnopqrstu`;

/* ================================================================== run */
const base = env.load(BASE_GS);
const gs = env.load(env.NEW_GS);
const post = (g, b) => env.post(g, b), get = (g, p) => env.get(g, p);

section('setup (a v2.43.7 sheet, then v2.43.8)');
base.setup();
tab('Companies').getRange(1, 1, 5, 2).setValues([['Company', 'Authorization'], [CO_A, 'USER'], [CO_B, 'USER'], [CO_C, 'USER'], [CO_ADMIN, 'ADMIN']]);
tab('CompanyKeys').getRange(2, 1, 4, 4).setValues([[CO_A, KEY_A, 'No', 'Yes'], [CO_B, KEY_B, 'No', 'Yes'], [CO_C, KEY_C, 'No', ''], [CO_ADMIN, KEY_ADMIN, 'Yes', '']]);
tab('Admin users').getRange(2, 1, 1, 5).setValues([[INSPECTOR, 'Ines Inspector', 'G-0001', '09170000099', 'PAT/FAT inspector']]);
tab('Tasks').getRange(2, 1, 1, 9).setValues([['T-A0000001', 'Demo Survey Poblacion', 'Survey', 'SITE-001', CO_A, 'Field Engineer 1', CO_A, 'Active', '']]);
const READ = gs.settings_()['Read key'], ADMIN = gs.settings_()['Admin key'];
const sheetsBefore = world.ss.getNumSheets(), rowsBefore = settingRows(), heads = ['CompanyKeys', 'Invites', 'User permissions', 'Team', 'TeamLinks'].map(header);
gs.setup();
check('v2.43.8 setup: the Settings row "Google sign-in Client ID" added, blank (nothing else in Settings)', eq(settingRows(), rowsBefore.concat(['Google sign-in Client ID'])) && gs.settings_()['Google sign-in Client ID'] === '', settingRows().slice(-3));
check('no tab, no column added', world.ss.getNumSheets() === sheetsBefore && eq(['CompanyKeys', 'Invites', 'User permissions', 'Team', 'TeamLinks'].map(header), heads));
gs.setup();
check('setup again: no second row', settingRows().filter((k) => k === 'Google sign-in Client ID').length === 1);
check('the keys are not changed by setup', gs.settings_()['Read key'] === READ && gs.settings_()['Admin key'] === ADMIN);

section('every read as v2.43.7 (no gs=1); gs=1: the Client ID when one is set');
const READS = [{ key: READ }, { ckey: KEY_A, company: CO_A, v: '2.45.24', email: JUAN, pv: '1' }, { key: READ, akey: ADMIN, company: '', v: '2.45.24', pv: '1' }, { ckey: KEY_ADMIN, company: CO_ADMIN, v: '2.43.1' }];
check('the reads answer as v2.43.7 (the time and the version left out)', READS.every((p) => eq(strip(get(gs, p)), strip(get(base, p)))));
var r0;
check('gs=1 without a Client ID: no gcid', get(gs, { ...READS[1], gs: '1' }).gcid === undefined);
setting('Google sign-in Client ID', 'not a client id');
check('a Client ID that is not one: no gcid', get(gs, { ...READS[1], gs: '1' }).gcid === undefined);
r0 = post(gs, { action: 'setGsi', key: ADMIN, cid: CID });
check('setGsi (Admin key): Settings → Google sign-in Client ID set', r0.ok === true && r0.gcid === CID && gs.settings_()['Google sign-in Client ID'] === CID, r0);
check('setGsi without the Admin key: refused', post(gs, { action: 'setGsi', key: READ, cid: '' }).error === 'key' && gs.settings_()['Google sign-in Client ID'] === CID);
check('setGsi with something else than a Client ID: refused', post(gs, { action: 'setGsi', key: ADMIN, cid: 'https://evil.example/' }).error === 'client id');
check('gs=1: the Client ID (the phones of the list, and the admin phone)', get(gs, { ...READS[1], gs: '1' }).gcid === CID && get(gs, { ...READS[2], gs: '1' }).gcid === CID);
check('without gs=1: still as v2.43.7 (no gcid)', READS.every((p) => eq(strip(get(gs, p)), strip(get(base, p)))));

section('gsignin: the sign-in page sends Google\'s ID token and the phone\'s nonce');
const gsi = (n, tok) => post(gs, { action: 'gsignin', nonce: n, idToken: tok });
let n1 = nonce(); fetched.length = 0;
setting('Google sign-in Client ID', '');
check('no Client ID: refused (off), Google not asked', gsi(n1, idToken(claims(JUAN, n1))).error === 'off' && !fetched.length);
setting('Google sign-in Client ID', CID);
check('a nonce too short or with odd characters: refused', gsi('short', idToken(claims(JUAN, 'short'))).error === 'nonce' && gsi('x'.repeat(30) + '<>', idToken(claims(JUAN, n1))).error === 'nonce' && !fetched.length);
check('not an ID token: refused, Google not asked', gsi(n1, 'not-a-token').error === 'token' && gsi(n1, 'a.b').error === 'token' && !fetched.length);
check('a token Google refuses (a forged signature): refused', gsi(n1, idToken(claims(JUAN, n1), 'bad')).error === 'token' && /^https:\/\/oauth2\.googleapis\.com\/tokeninfo\?id_token=/.test(fetched[0] || ''), fetched);
check('made for another app (aud): refused', gsi(n1, idToken(claims(JUAN, n1, { aud: '999-other.apps.googleusercontent.com' }))).error === 'aud');
check('another issuer: refused', gsi(n1, idToken(claims(JUAN, n1, { iss: 'https://evil.example' }))).error === 'token');
check('expired: refused', gsi(n1, idToken(claims(JUAN, n1, { exp: Math.floor(Date.now() / 1000) - 5 }))).error === 'expired');
check('an email Google has not verified: refused', gsi(n1, idToken(claims(JUAN, n1, { email_verified: false }))).error === 'unverified');
check('the token of another sign-in (its nonce differs): refused', gsi(n1, idToken(claims(JUAN, nonce()))).error === 'nonce');
check('none of these was kept', !Object.keys(world.cache).some((k) => /^gsn:/.test(k)));
let r = gsi(n1, idToken(claims('Juan@Demo-Contractor.example', n1)));
check('a good token: ok, the email (lower case)', r.ok === true && r.email === JUAN, r);
check('the same nonce again: refused (used)', gsi(n1, idToken(claims(PEDRO, n1))).error === 'used');

section('gcheck: the phone asks with its nonce');
const gck = (b) => post(gs, { action: 'gcheck', ...b });
check('without a key: refused', gck({ nonce: n1 }).error === 'key' && gck({ nonce: n1, key: 'wrong', ckey: 'XXXX-XXXX-XXXX' }).error === 'key');
check('a nonce never signed in: wait', gck({ nonce: nonce(), ckey: KEY_A, tv: 3 }).error === 'wait');
check('a bad nonce: refused', gck({ nonce: 'short', ckey: KEY_A }).error === 'nonce');
r = gck({ nonce: n1, ckey: KEY_A, email: JUAN, tv: 3, name: 'Juan Dela Cruz' });
check('signed in: the email, a team token (company key, Team on)', r.ok === true && r.email === JUAN && r.tok === gs.teamToken_(gs.normCo_(CO_A), JUAN), r);
check('the first user of the company: its Coordinator (version 3), approved', r.me && r.me.role === 'Coordinator' && r.me.ask === '' && teamRow(CO_A, JUAN) && teamRow(CO_A, JUAN).Role === 'Coordinator' && teamRow(CO_A, JUAN)['Approved (Yes / No)'] === 'Yes' && teamRow(CO_A, JUAN).Name === 'Juan Dela Cruz', { me: r.me, row: teamRow(CO_A, JUAN) });
check('named in CompanyKeys → Coordinator (the column added, the cell his email)', header('CompanyKeys').includes('Coordinator (email)') && keyRow(CO_A)['Coordinator (email)'] === JUAN && keyRow(CO_B)['Coordinator (email)'] === '', header('CompanyKeys'));
check('once: the same nonce again waits', gck({ nonce: n1, ckey: KEY_A, tv: 3 }).error === 'wait');
r = post(gs, { action: 'team', ckey: KEY_A, email: JUAN, tok: gs.teamToken_(gs.normCo_(CO_A), JUAN), tv: 3 });
check('the token works: the team answer, confirmed, Coordinator, the main coordinator', r.ok && r.verified === true && r.me.role === 'Coordinator' && r.main === JUAN && !!r.perms, r);
r = post(gs, { action: 'team', ckey: KEY_A, email: JUAN, tok: gs.teamToken_(gs.normCo_(CO_A), JUAN), tv: 2 });
check('an app of team version 2: the team answer as v2.43.7 (no main, no perms)', r.ok && r.main === undefined && r.perms === undefined && eq(Object.keys(r), Object.keys(post(base, { action: 'team', ckey: KEY_A, email: JUAN, tok: gs.teamToken_(gs.normCo_(CO_A), JUAN), tv: 2 }))));
const signIn = (email, b, o) => { const n = nonce(); const s1 = gsi(n, idToken(claims(email, n, o))); if (!s1.ok) throw new Error('sign-in ' + email + ': ' + JSON.stringify(s1)); return gck({ nonce: n, ...b }); };
r = signIn(PEDRO, { ckey: KEY_A, email: PEDRO, tv: 3, name: 'Pedro Santos' });
check('the next user (no link): confirmed, no role set (he picks it)', r.ok && r.email === PEDRO && !!r.tok && r.me === undefined && !teamRow(CO_A, PEDRO), r);
r = signIn(PEDRO, { key: READ, email: PEDRO, tv: 3 });
check('with the Read key only (no company key): the email, no team token', r.ok && r.email === PEDRO && r.tok === undefined && r.admin === undefined, r);
r = signIn(CARLO, { ckey: KEY_C, email: CARLO, tv: 3 });
check('a company with Team off: the email, no team token, nothing written', r.ok && r.email === CARLO && r.tok === undefined && !rowsOf('Team').some((x) => x.Company === CO_C), r);
r = signIn(INSPECTOR, { key: READ, email: INSPECTOR, tv: 3 });
check('an Admin users email: its row and an admin token', r.ok && r.admin && r.admin.user && r.admin.user.e === INSPECTOR && r.admin.user.j === 'PAT/FAT inspector' && !!r.admin.token, r);
const am = get(gs, { ckey: KEY_ADMIN, company: CO_ADMIN, v: '2.45.24', aem: INSPECTOR, atok: r.admin.token }).adminMe;
check('the admin token works at the next read (adminMe: the row)', am && am.e === INSPECTOR && !am.bad, am);
{ const n = nonce(); gsi(n, idToken(claims(MARIA, n))); env.advance(601);
  check('10 minutes later: nothing kept (wait)', gck({ nonce: n, ckey: KEY_A, tv: 3 }).error === 'wait'); }
check('all locks released', world.lockHeld === 0);

section('the first user: an older app (team version 2) and the emailed code');
r = signIn(BEN, { ckey: KEY_B, email: BEN, tv: 2 });
check('team version 2 (an older app): confirmed, nothing written (as before)', r.ok && !!r.tok && r.me === undefined && !teamRow(CO_B, BEN), r);
r = post(gs, { action: 'teamRole', ckey: KEY_B, email: BEN, tok: r.tok, tv: 2, role: 'Coordinator', name: 'Ben' });
check('team version 2 picks Coordinator in a company without one: asked, as before', r.ok && r.me.ask === 'asked' && teamRow(CO_B, BEN)['Approved (Yes / No)'] === '', r);
world.mail.length = 0;
r = post(gs, { action: 'teamCode', ckey: KEY_B, email: ANA, tv: 3 });
const code = ((world.mail[0] || {}).subject || '').replace(/\D/g, '');
r = post(gs, { action: 'teamVerify', ckey: KEY_B, email: ANA, code, tv: 3, name: 'Ana Reyes' });
check('the emailed code (version 3) in a company with no approved coordinator: Ana is its Coordinator, named in CompanyKeys', r.ok && !!r.tok && r.me && r.me.role === 'Coordinator' && keyRow(CO_B)['Coordinator (email)'] === ANA && teamRow(CO_B, ANA)['Approved (Yes / No)'] === 'Yes', r);
check('Ben (asked before) stays asked', teamRow(CO_B, BEN)['Approved (Yes / No)'] === '');
check('all locks released', world.lockHeld === 0);

section('the Coordinator and Field partner links');
post(gs, { action: 'setList', key: ADMIN, list: 'PCT1:demoListPayloadAAAA', id: 'demo-list-1', rev: 1 }); // (a company list kept: the short links need it)
const mk = (b) => post(gs, { action: 'makeInvite', key: ADMIN, days: 14, by: 'ana@demo-telco.example', ...b });
const invRows = () => rowsOf('Invites');
r = mk({ cos: [CO_A] });
check('a plain invite (no role): as before (no role column, no role in the answer)', r.ok && r.role === undefined && !header('Invites').some((h) => /^Role/.test(h)) && get(gs, { inv: r.code }).role === undefined, r);
const plain = r.code;
const coordLink = mk({ cos: [CO_A], role: 'coord' });
check('a Coordinator link: its row says Coordinator (the column "Role (Coordinator / Field partner)" added)', coordLink.ok && coordLink.role === 'coord' && header('Invites').includes('Role (Coordinator / Field partner)') && invRows().find((x) => x.Code === coordLink.code)['Role (Coordinator / Field partner)'] === 'Coordinator', { r: coordLink, h: header('Invites') });
const fpLink = mk({ cos: [CO_A], role: 'fp' });
check('a Field partner link: Field partner', fpLink.ok && fpLink.role === 'fp' && invRows().find((x) => x.Code === fpLink.code)['Role (Coordinator / Field partner)'] === 'Field partner');
check('a role for several companies or any vendor: not kept (a plain invite)', mk({ cos: [CO_A, CO_B], role: 'coord' }).role === undefined && mk({ cos: ['*'], role: 'fp' }).role === undefined);
check('the plain invite still has no role', get(gs, { inv: plain }).role === undefined && invRows().find((x) => x.Code === plain)['Role (Coordinator / Field partner)'] === '');
check('the short link\'s answer says the role', get(gs, { inv: coordLink.code }).role === 'coord' && get(gs, { inv: fpLink.code }).role === 'fp');
r = post(gs, { action: 'redeemInvite', code: coordLink.code, company: CO_A, name: 'Maria Garcia', mobile: '09170000003', email: MARIA });
check('redeemInvite: the company key and the role', r.ok && r.key === KEY_A && r.role === 'coord', r);
r = signIn(MARIA, { ckey: KEY_A, email: MARIA, tv: 3, inv: coordLink.code, role: 'Coordinator', name: 'Maria Garcia' });
check('the Coordinator link, Coordinator chosen: approved at once (Juan stays the main coordinator)', r.ok && r.me && r.me.role === 'Coordinator' && teamRow(CO_A, MARIA)['Approved (Yes / No)'] === 'Yes' && keyRow(CO_A)['Coordinator (email)'] === JUAN, r);
r = signIn(NENA, { ckey: KEY_A, email: NENA, tv: 3, inv: coordLink.code, role: 'Field Partner', name: 'Nena Cruz' });
check('the Coordinator link, Field partner chosen: Field Partner, asking to join the main coordinator\'s team', r.ok && r.me && r.me.role === 'Field Partner' && teamRow(CO_A, NENA).Role === 'Field Partner' && linkRow(JUAN, NENA) && linkRow(JUAN, NENA).Status === 'asked', r);
r = signIn(ROSA, { ckey: KEY_A, email: ROSA, tv: 3, inv: fpLink.code, role: 'Coordinator', name: 'Rosa Reyes' });
check('the Field partner link: Field Partner whatever is chosen, asking to join the main coordinator\'s team (Juan accepts)', r.ok && r.me && r.me.role === 'Field Partner' && teamRow(CO_A, ROSA).Role === 'Field Partner' && linkRow(JUAN, ROSA) && linkRow(JUAN, ROSA).Status === 'asked' && rowsOf('TeamLinks').filter((x) => x['Member email'] === ROSA).length === 1, { r, links: rowsOf('TeamLinks') });
r = signIn(ANA, { ckey: KEY_B, email: ANA, tv: 3, inv: coordLink.code, role: 'Coordinator' });
check('a link of another company: no role from it', r.ok && r.me && r.me.role === 'Coordinator' && !teamRow(CO_B, MARIA), r);
const juanTok = gs.teamToken_(gs.normCo_(CO_A), JUAN), pedroTok = gs.teamToken_(gs.normCo_(CO_A), PEDRO);
r = post(gs, { action: 'makeInvite', ckey: KEY_A, by: JUAN, role: 'fp', email: JUAN, tok: juanTok });
check('a coordinator\'s own Field partner link: "Field partner (team of …)"', r.ok && r.role === 'fp' && invRows().find((x) => x.Code === r.code)['Role (Coordinator / Field partner)'] === `Field partner (team of ${JUAN})`, r);
const juanLink = r.code;
const info = get(gs, { inv: juanLink });
check('its short link names the coordinator', info.role === 'fp' && info.tc === JUAN && info.tcName === 'Juan Dela Cruz', info);
check('someone who is not a coordinator cannot make one (a plain coworker invite still can)', post(gs, { action: 'makeInvite', ckey: KEY_A, by: PEDRO, role: 'fp', email: PEDRO, tok: pedroTok }).error === 'role' && post(gs, { action: 'makeInvite', ckey: KEY_A, by: PEDRO, role: 'fp', email: JUAN, tok: 'x' }).error === 'role' && post(gs, { action: 'makeInvite', ckey: KEY_A, by: PEDRO }).ok === true);
r = signIn(LITO, { ckey: KEY_A, email: LITO, tv: 3, inv: juanLink, name: 'Lito Lim' });
check('who joins with it: Field Partner, in Juan\'s team at once', r.ok && r.me && r.me.role === 'Field Partner' && linkRow(JUAN, LITO) && linkRow(JUAN, LITO).Status === 'in', { r, l: linkRow(JUAN, LITO) });
r = post(gs, { action: 'team', ckey: KEY_A, email: LITO, tok: r.tok, tv: 3 });
check('Lito\'s team answer: in Juan\'s team (approved)', r.ok && r.myTeams.some((t) => t.coordinator === JUAN && t.status === 'in' && t.approved), r.myTeams);
const shut = mk({ cos: [CO_A], role: 'coord' });
{ const sh = tab('Invites'), L = sh.getRange(1, 1, sh.getLastRow(), 1).getValues(), i = L.findIndex((x) => x[0] === shut.code); sh.getRange(i + 1, 5).setValue('No'); }
r = signIn('tess@demo-contractor.example', { ckey: KEY_A, email: 'tess@demo-contractor.example', tv: 3, inv: shut.code, role: 'Coordinator' });
check('a Coordinator link set to Active No: no role from it (not a coordinator)', r.ok && r.me === undefined && !teamRow(CO_A, 'tess@demo-contractor.example'), r);
r = post(gs, { action: 'teamRole', ckey: KEY_A, email: PEDRO, tok: pedroTok, tv: 3, role: 'Coordinator', name: 'Pedro Santos' });
check('teamRole Coordinator without a link, the company has coordinators: asked', r.ok && r.me.ask === 'asked' && teamRow(CO_A, PEDRO)['Approved (Yes / No)'] === '', r);
r = post(gs, { action: 'teamRole', ckey: KEY_A, email: PEDRO, tok: pedroTok, tv: 3, role: 'Coordinator', inv: coordLink.code });
check('teamRole Coordinator with a Coordinator link: approved', r.ok && r.me.role === 'Coordinator' && r.me.ask === '' && teamRow(CO_A, PEDRO)['Approved (Yes / No)'] === 'Yes', r);
post(gs, { action: 'teamRole', ckey: KEY_A, email: PEDRO, tok: pedroTok, tv: 3, role: 'On my own' });
check('(Pedro back to On my own)', teamRow(CO_A, PEDRO).Role === 'On my own');
check('all locks released', world.lockHeld === 0);

section('the super admin replaces a coordinator');
const nenaTok = gs.teamToken_(gs.normCo_(CO_A), NENA);
post(gs, { action: 'teamJoin', ckey: KEY_A, email: NENA, tok: nenaTok, coordinator: JUAN, name: 'Nena Cruz' });
post(gs, { action: 'teamAnswer', ckey: KEY_A, email: JUAN, tok: juanTok, member: NENA, accept: true });
check('(Juan\'s team: Lito and Nena in)', linkRow(JUAN, LITO).Status === 'in' && linkRow(JUAN, NENA).Status === 'in');
keyCell(CO_A, 'Coordinator', NEWCO); // the admin types the new coordinator's email in the sheet
check('typed in the sheet: nothing changes until the company\'s next team request', !teamRow(CO_A, NEWCO) && teamRow(CO_A, JUAN).Role === 'Coordinator');
r = post(gs, { action: 'team', ckey: KEY_A, email: LITO, tok: gs.teamToken_(gs.normCo_(CO_A), LITO), tv: 3 });
check('applied at the next team request: the new one Coordinator, approved (a row for them)', r.ok && teamRow(CO_A, NEWCO) && teamRow(CO_A, NEWCO).Role === 'Coordinator' && teamRow(CO_A, NEWCO)['Approved (Yes / No)'] === 'Yes' && r.main === NEWCO, teamRow(CO_A, NEWCO));
check('the one before: a Field Partner in the new one\'s team', teamRow(CO_A, JUAN).Role === 'Field Partner' && teamRow(CO_A, JUAN)['Approved (Yes / No)'] === '' && linkRow(NEWCO, JUAN) && linkRow(NEWCO, JUAN).Status === 'in');
check('his field partners moved to the new one (as they were)', linkRow(NEWCO, LITO) && linkRow(NEWCO, LITO).Status === 'in' && linkRow(NEWCO, NENA).Status === 'in' && !linkRow(JUAN, LITO) && !linkRow(JUAN, NENA), rowsOf('TeamLinks'));
check('Lito sees the new one\'s team', r.myTeams.some((t) => t.coordinator === NEWCO && t.status === 'in' && t.approved), r.myTeams);
const tl = rowsOf('TeamLinks').length, tr = rowsOf('Team').length;
post(gs, { action: 'team', ckey: KEY_A, email: LITO, tok: gs.teamToken_(gs.normCo_(CO_A), LITO), tv: 3 });
check('applied once (the next request changes nothing)', rowsOf('TeamLinks').length === tl && rowsOf('Team').length === tr && teamRow(CO_A, JUAN).Role === 'Field Partner');
r = post(gs, { action: 'teamCoords', key: ADMIN, tv: 3 });
const ca = (r.cos || []).find((c) => c.company === CO_A);
check('teamCoords (version 3): each company (not the admin one) with its Team switch, main coordinator, people, what its coordinators may give', r.ok && ca && ca.teamOn === true && ca.coord === NEWCO && ca.users.some((u) => u.email === LITO && u.role === 'Field Partner') && eq(ca.cap, {}) && (r.cos || []).some((c) => c.company === CO_C && c.teamOn === false) && !(r.cos || []).some((c) => c.company === CO_ADMIN), r.cos);
check('teamCoords (version 2): as before (no cos)', post(gs, { action: 'teamCoords', key: ADMIN }).cos === undefined);
r = post(gs, { action: 'teamCoordReplace', key: ADMIN, company: CO_A, from: NEWCO, to: JUAN });
check('teamCoordReplace (Administration): Juan back; the cell his email; the field partners with him again', r.ok && r.to === JUAN && r.from === NEWCO && keyRow(CO_A)['Coordinator (email)'] === JUAN && teamRow(CO_A, JUAN).Role === 'Coordinator' && teamRow(CO_A, JUAN)['Approved (Yes / No)'] === 'Yes' && teamRow(CO_A, NEWCO).Role === 'Field Partner' && linkRow(JUAN, LITO).Status === 'in' && linkRow(JUAN, NENA).Status === 'in', r);
check('the replaced one in Juan\'s team; Juan no longer a member of a team he leads', linkRow(JUAN, NEWCO).Status === 'in' && linkRow(NEWCO, JUAN).Status === 'removed');
r = post(gs, { action: 'team', ckey: KEY_A, email: LITO, tok: gs.teamToken_(gs.normCo_(CO_A), LITO), tv: 3 });
check('not applied again from the cell (the Administration change is the one applied)', teamRow(CO_A, JUAN).Role === 'Coordinator' && r.main === JUAN);
check('teamCoordReplace: refused without the Admin key, for an unknown company, without an email', post(gs, { action: 'teamCoordReplace', key: READ, company: CO_A, to: JUAN }).error === 'key' && post(gs, { action: 'teamCoordReplace', key: ADMIN, company: 'NOBODY', to: JUAN }).error === 'company' && post(gs, { action: 'teamCoordReplace', key: ADMIN, company: CO_A, to: 'x' }).error === 'email');
check('all locks released', world.lockHeld === 0);

section('a coordinator sets the features of their company\'s users');
setting('User permissions', 'Yes');
const tm = (b) => post(gs, { action: 'team', ckey: KEY_A, email: JUAN, tok: juanTok, tv: 3, ...b });
r = tm();
const users = (r.perms && r.perms.users) || [];
check('Juan\'s team answer: on, his company\'s users (not another company\'s), none set yet', r.perms && r.perms.on === true && [PEDRO, LITO, NENA, ROSA, MARIA].every((e) => users.some((u) => u.e === e && eq(u.f, {}) && !u.locked)) && !users.some((u) => /sample-builders/.test(u.e)), r.perms);
const pset = (who, f, b) => post(gs, { action: 'teamPermSet', ckey: KEY_A, email: JUAN, tok: juanTok, tv: 3, who, f, ...(b || {}) });
r = pset(NENA, { plan: true, exp: true, kmz: true, cef: false, edit: false, admin: false });
check('teamPermSet: written in Nena\'s row (Yes / No), Set by Juan (the column added), Updated, Notes', r.ok && permRow(NENA) && permRow(NENA)['Plan drawing'] === 'Yes' && permRow(NENA)['Other exports'] === 'Yes' && permRow(NENA)['CEF plan'] === 'No' && permRow(NENA)['Set by'] === JUAN && permRow(NENA).Company === CO_A && /^\d{4}-/.test(permRow(NENA).Updated) && /coordinator/.test(permRow(NENA).Notes) && header('User permissions').slice(-1)[0] === 'Set by', permRow(NENA));
check('the answer: the users again, Nena\'s features', r.perms && r.perms.users.find((u) => u.e === NENA).f.plan === true && r.perms.users.find((u) => u.e === NENA).by === JUAN);
const read = (e) => get(gs, { ckey: KEY_A, company: CO_A, v: '2.45.24', email: e, pv: '1' }).perm;
check('Nena\'s phone at its next sync: her row', eq(read(NENA).row, { kmz: true, plan: true, exp: true, cef: false, edit: false, admin: false }), read(NENA));
check('not his own row', pset(JUAN, { plan: true }).error === 'self');
check('only an approved coordinator', post(gs, { action: 'teamPermSet', ckey: KEY_A, email: LITO, tok: gs.teamToken_(gs.normCo_(CO_A), LITO), tv: 3, who: NENA, f: { plan: false } }).error === 'role' && permRow(NENA)['Plan drawing'] === 'Yes');
check('a confirmed email only', post(gs, { action: 'teamPermSet', ckey: KEY_A, email: JUAN, tok: 'wrong', tv: 3, who: NENA, f: { plan: false } }).error === 'tok');
check('not another company\'s user, nor someone not of the company', pset(ANA, { plan: true }).error === 'link' && pset('stranger@demo-contractor.example', { plan: true }).error === 'link' && !permRow(ANA));
check('not an admin user', pset(INSPECTOR, { plan: true }).error === 'locked');
r = post(gs, { action: 'teamCap', key: ADMIN, company: CO_A, f: { plan: false, cef: true } });
check('teamCap (Administration): the company\'s row "*" (Plan drawing No, CEF plan Yes)', r.ok && eq(r.cap, { plan: false, cef: true }) && rowsOf('User permissions').some((x) => x.Email === '*' && x.Company === CO_A && x['Plan drawing'] === 'No' && x['CEF plan'] === 'Yes'), r);
check('teamCap: refused without the Admin key, for an unknown company', post(gs, { action: 'teamCap', key: READ, company: CO_A, f: {} }).error === 'key' && post(gs, { action: 'teamCap', key: ADMIN, company: 'NOBODY', f: {} }).error === 'company');
check('the coordinator\'s team answer: the cap', eq(tm().perms.cap, { plan: false, cef: true }));
r = pset(LITO, { plan: true });
check('a feature the company may not be given: refused (cap), nothing written', r.ok === false && r.error === 'cap' && eq(r.feats, ['Plan drawing']) && !permRow(LITO), r);
check('Nena\'s Plan drawing (given before the cap) counts as No at her next sync; the rest as set', eq(read(NENA).row, { kmz: true, plan: false, exp: true, cef: false, edit: false, admin: false }), read(NENA));
check('within the cap: done', pset(LITO, { cef: true, plan: false }).ok === true && permRow(LITO)['CEF plan'] === 'Yes' && eq(read(LITO).row, { plan: false, cef: true }));
check('the admin phone\'s list: who set each row', (() => { const L = get(gs, { key: READ, akey: ADMIN, company: '', v: '2.45.24', pv: '1' }).perms; const n = L.find((x) => x.e === NENA); return n && n.b === JUAN && !L.some((x) => x.e === '*'); })());
r = post(gs, { action: 'setPerms', key: ADMIN, users: [{ e: NENA, c: CO_A, f: { plan: true, exp: false } }], by: 'ana@demo-telco.example' });
check('the admin overrides (setPerms): Nena\'s row Set by admin, the admin\'s Plan drawing Yes is not capped', r.ok && permRow(NENA)['Set by'] === 'admin' && read(NENA).row.plan === true && read(NENA).row.exp === false, permRow(NENA));
check('then the coordinator cannot change it (locked; his team page says so)', pset(NENA, { exp: true }).error === 'locked' && tm().perms.users.find((u) => u.e === NENA).locked === true && permRow(NENA)['Other exports'] === 'No');
r = post(gs, { action: 'setPerms', key: ADMIN, users: [{ e: NENA, c: CO_A, f: { plan: true, exp: false } }], by: 'ana@demo-telco.example' });
check('(the admin saving the same again: nothing written)', r.ok && r.n === 0);
post(gs, { action: 'setPerms', key: ADMIN, gone: [NENA], by: 'ana@demo-telco.example' });
check('× in Administration (gone): back to what a user not listed has, Set by cleared: the coordinator may set it again', permRow(NENA)['Set by'] === '' && pset(NENA, { exp: true }).ok === true && permRow(NENA)['Set by'] === JUAN);
permCell(LITO, 'Set by', '');
check('a row with features typed by hand and Set by blank: the admin\'s (locked)', pset(LITO, { cef: false }).error === 'locked');
permCell(LITO, 'Set by', 'admin');
check('"admin" typed in Set by: locked too', pset(LITO, { cef: false }).error === 'locked');
permCell(LITO, 'Set by', MARIA);
check('another coordinator\'s row (Maria, of the same company): he may change it', pset(LITO, { cef: false }).ok === true && permRow(LITO)['Set by'] === JUAN);
check('a phone of an older app (no pv): the read as v2.43.7', eq(strip(get(gs, { ckey: KEY_A, company: CO_A, email: NENA })), strip(get(base, { ckey: KEY_A, company: CO_A, email: NENA }))));
check('all locks released', world.lockHeld === 0);

section('the v2.43.7 tests, run on v2.43.8');
{
  const { spawnSync } = require('child_process'), run = (f, gsf) => spawnSync(process.execPath, [path.join(__dirname, f)], { env: { ...process.env, GS_FILE: gsf }, encoding: 'utf8', timeout: 600000 }).stdout || '';
  const res = (out) => ({ fails: out.split('\n').filter((l) => l.startsWith('FAIL')).map((l) => l.slice(6).trim()), m: /^(\d+) passed, (\d+) failed/m.exec(out.split('\n').filter((l) => /^\d+ passed, /.test(l)).pop() || '') });
  const A = res(run('sheet_stub_test_v2437.js', BASE_GS)), B = res(run('sheet_stub_test_v2437.js', env.NEW_GS));
  // (expected: the script says 2.43.8; setup adds one Settings row, Google sign-in Client ID, which the v2.43.7 and v2.43.6 setup checks
  // count; v2.43.7's run of the v2.43.6 tests fails on those two only: they are compared one level down, below)
  const only = (L) => L.filter((x) => !/its version 2\.43\.[67]|^no tab nor Settings row added$|^sheet_stub_test_v2436\.js: on v2\.43\.7/.test(x));
  check('sheet_stub_test_v2437.js: on v2.43.8 no check fails that passes on v2.43.7 (the version and the new Settings row aside)', !!A.m && !!B.m && +B.m[1] >= 50 && eq(only(B.fails), only(A.fails)), { A: A.m && A.m[0], B: B.m && B.m[0], fails: B.fails.slice(0, 6) });
  const C = res(run('sheet_stub_test_v2436.js', BASE_GS)), D = res(run('sheet_stub_test_v2436.js', env.NEW_GS));
  const only6 = (L) => L.filter((x) => !/its version 2\.43\.[67]|^v2\.43\.6 setup adds Settings → CEF template, blank$/.test(x));
  check('sheet_stub_test_v2436.js (and the v2.43.5 tests it runs): on v2.43.8 no check fails that passes on v2.43.7 (the same two aside)', !!C.m && !!D.m && +D.m[1] >= 25 && eq(only6(D.fails), only6(C.fails)), { C: C.m && C.m[0], D: D.m && D.m[0], fails: D.fails.slice(0, 6) });
}
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
