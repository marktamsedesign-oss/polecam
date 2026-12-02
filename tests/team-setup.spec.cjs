/* (beta 7.24, team setup; stage 18: the emailed code again) The owner: "can you make team mailbox setup more simple?": "the app can generate a
   link for field partner different from the coordinator so that a link from coordinator can select either coordinator or field partner while
   link for field partner only automatically select field partner. First company user will be the company Coordinator. Allow the Globe as supper
   admin, replacing the coordinator as necessary via the googlesheet", and "allow coordinator to act as the admin of their team, giving them
   access/permission to features as deem needed". Beta 7.24's Sign in with Google is taken out again (the owner: "revert back to use code.. the
   googlesheet owner does not allow console.cloud.google.com option. it is more ok"): the email is confirmed with the emailed code, as before.
   Run: node --test tests/team-setup.spec.cjs (or python3 tests/run_all.py --only team-setup).
   The online sheet is the real sheet script (tests/regression/v243/sheet/PoleCam-online-sheet_v2.43.8.gs) on the in-memory spreadsheet of
   regression/v243/e2e/sheet_env.js, answering the requests to its web-app address (routed here); its emails are kept by the stand-in
   (world.mail), where the test reads the code. Every name, email and key is made up.
   - The admin phone: Team coordinators → the companies: a Coordinator link and a Field partner link of DEMO CONTRACTOR (invites of the sheet
     with their role); no Google sign-in field in Administration.
   - Juan opens the Coordinator link on a new phone: Your details ask Coordinator or Field partner; Save (the company key from the sheet);
     Settings → Team: Send me a code (one email, the code in it), Confirm: the company's first user and a Coordinator link: its Coordinator,
     approved, named in CompanyKeys → Coordinator.
   - Pedro opens the Field partner link: Your details say field partner (no choice); his code: a Field Partner, asking to join Juan's team.
   - Juan's team page (a coordinator): Pedro asks to join his team: Accept; his company's users with a chip per feature; Plan drawing for
     Pedro: written to the sheet (Set by Juan); Pedro's phone follows at its next sync. The admin's "Coordinators may give" without Plan drawing:
     Pedro's Yes counts as No at his next sync. His own Field partner link.
   - The admin replaces the coordinator (Administration → Replace): Pedro is the coordinator, Juan a field partner in his team.
   - A Client ID typed in the sheet's Settings (v2.43.8's row) changes nothing: the emailed code; the app never asks the sheet for Google's
     sign-in (no gs=1 read, no gcheck).
   No page errors, nothing sideways. Uses isolated browser contexts and a local HTTP server on a free port. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
process.env.GS_FILE = path.join(__dirname, 'regression', 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.8.gs');
const env = require('./regression/v243/e2e/sheet_env.js');
const DEP = 'DEMO-TEAM-SETUP-SHEET-0001', SHEET = `https://script.google.com/macros/s/${DEP}/exec`;
const ADMIN = { name: 'Ana Reyes', mobile: '09170000009', email: 'ana@demo-telco.example' };
const JUAN = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example' };
const PEDRO = { name: 'Pedro Santos', mobile: '09170000002', email: 'pedro@demo-contractor.example' };
const CO_A = 'DEMO CONTRACTOR', KEY_A = 'DMCA-7KQ4-MX2P', CO_T = 'DEMO TELCO', KEY_T = 'TLCO-3XYZ-8PQR';
const SHOTS = process.env.SHOTS || '';

/* the online sheet: the real script on its stand-in */
const gs = env.load(env.NEW_GS);
const tab = (n) => env.world.ss.getSheetByName(n);
const header = (n) => tab(n).getRange(1, 1, 1, tab(n).getLastColumn()).getValues()[0];
const rowsOf = (n) => { const sh = tab(n); if (!sh || sh.getLastRow() < 2) return []; const h = header(n); return sh.getRange(2, 1, sh.getLastRow() - 1, h.length).getValues().map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
const teamRow = (e) => rowsOf('Team').find((r) => String(r.Email).toLowerCase() === e) || null;
const permRow = (e) => rowsOf('User permissions').find((r) => String(r.Email).toLowerCase() === e) || null;
const setting = (k) => { const st = tab('Settings'), r = st.getRange(1, 1, st.getLastRow(), 2).getValues().find((x) => x[0] === k); return r ? r[1] : undefined; };
const setSetting = (k, v) => { const st = tab('Settings'), L = st.getRange(1, 1, st.getLastRow(), 2).getValues(), i = L.findIndex((x) => x[0] === k); assert.ok(i > 0, k); st.getRange(i + 1, 2).setValue(v); };
let server, browser, base, admin = null, team1 = null, coordLink = '', fpLink = '', juan = null, pedro = null;
const sheetLog = [];
before(async () => {
  gs.setup();
  tab('Companies').getRange(1, 1, 3, 2).setValues([['Company', 'Authorization'], [CO_T, 'ADMIN'], [CO_A, 'USER']]);
  tab('CompanyKeys').getRange(2, 1, 2, 4).setValues([[CO_A, KEY_A, 'No', 'Yes'], [CO_T, KEY_T, 'Yes', '']]);
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      if (rel === '/org.json') { res.writeHead(404).end(); return; } // (the tests make their own company list, as run_all.py's server)
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(await fsp.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { for (const p of [admin, juan, pedro]) if (p) await p.ctx.close().catch(() => {}); if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

/** A phone (390 x 844, touch). o.state: what the app keeps (null: a new phone); o.hash: a link opened. The online sheet answered by its
 *  stand-in; every other host refused. The website's address (for the links) is a made-up https one. */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { window.POLECAM_SITE = 'https://demo-site.example/polecam/'; });
  await ctx.route('**/*', async (r) => {
    const u = r.request().url(); if (u.startsWith(base)) return r.continue();
    if (u.startsWith(SHEET)) {
      const q = Object.fromEntries(new URL(u).searchParams), post = r.request().method() === 'POST', b = post ? r.request().postData() || '' : '';
      const out = post ? gs.doPost({ postData: { contents: b } }) : gs.doGet({ parameter: q });
      sheetLog.push(post ? { post: (() => { try { return JSON.parse(b).action; } catch (e) { return '?'; } })() } : { get: q.email || '', gs: q.gs || '' }); // (gs: what beta 7.24 sent to get the Google sign-in Client ID)
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: out.getContent() });
    }
    return r.abort();
  });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (o.state) { await page.goto(base + 'manifest.json'); await page.evaluate((st) => localStorage.setItem('polecam.settings', JSON.stringify(st)), o.state); }
  await page.goto(base + 'index.html' + (o.hash || ''));
  await page.waitForFunction(() => !!window.__polecam && !!window.__polecam.team && !!document.getElementById('exportBtn'), null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast'); new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  return { ctx, page, errors };
}
async function until(page, fn, arg, s) { for (let i = 0; i < (s || 30) * 5; i++) { if (await page.evaluate(fn, arg)) return; await page.waitForTimeout(200); } throw new Error(`not so after ${s || 30} s: ${fn}`); }
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(400); } };
async function answer(page, label) {
  await until(page, () => !document.getElementById('askBox').hidden, null, 15);
  await page.evaluate((l) => { const b = [...document.querySelectorAll('#askBox .row button')].find((x) => x.textContent.trim() === l) || document.querySelector('#askBox .row button.primary'); b.click(); }, label); await page.waitForTimeout(300);
}
const toasts = (page) => page.evaluate(() => window.__toasts.slice());
const team = (page) => page.evaluate(() => window.__polecam.team());
/** A screenshot for the owner (SHOTS: the folder), the passing toasts left out. */
async function shot(page, name) { if (!SHOTS) return; await page.evaluate(() => { const t = document.getElementById('toast'); if (t) t.style.visibility = 'hidden'; }).catch(() => {}); await page.screenshot({ path: path.join(SHOTS, name) }); await page.evaluate(() => { const t = document.getElementById('toast'); if (t) t.style.visibility = ''; }).catch(() => {}); }
const sideways = (page) => page.evaluate(() => document.scrollingElement.scrollWidth > innerWidth + 1);
async function openAdmin(pg) {
  await closeAll(pg); await pg.evaluate(() => document.getElementById('settingsBtn').click()); await pg.waitForTimeout(400);
  await pg.evaluate(() => document.getElementById('goAdmin').click()); await pg.waitForTimeout(400);
  await pg.fill('#admPin', '1234'); await pg.click('#admUnlock'); await until(pg, () => !document.getElementById('admMain').hidden, null, 20); await pg.waitForTimeout(600);
}
/** Administration's folded section holding the element with this id: opened, scrolled to. */
const section = async (pg, id) => pg.evaluate((x) => { const e = document.getElementById(x), b = e && (e.classList.contains('group') ? e : e.closest('.group')); if (b && b.classList.contains('shut')) b.querySelector(':scope > h3').click(); if (b) b.scrollIntoView({ block: 'start' }); }, id);
/** Settings → Team opened (read from the sheet). */
async function openTeam(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('settingsBtn').click()); await page.waitForTimeout(400);
  await until(page, () => !document.getElementById('goTeam').hidden, null, 20);
  await page.evaluate(() => document.getElementById('goTeam').click()); await page.waitForTimeout(1200);
}
/** Settings → Team (open): Send me a code, the code from the email the sheet sent (its stand-in), Confirm. o.shot: a screenshot with the code typed. */
async function codeConfirm(p, email, shot1) {
  const n0 = env.world.mail.length;
  await p.page.click('#tmSend');
  await until(p.page, () => !document.getElementById('tmVerifyRow').hidden, null, 20);
  const mails = env.world.mail.slice(n0);
  assert.equal(mails.length, 1, 'one email'); assert.equal(mails[0].to, email);
  const code = (/G-eSAA code (\d{6})/.exec(mails[0].subject) || [])[1]; assert.ok(code, mails[0].subject);
  await p.page.fill('#tmCode', code);
  if (shot1) await shot(p.page, shot1);
  await p.page.click('#tmVerify');
  await until(p.page, () => { const t = window.__polecam.team(); return !!(t.me && t.me.tok && t.snap && t.snap.me); }, null, 30);
  return code;
}

test('the admin phone: the list, a Coordinator link and a Field partner link of a company (no Google sign-in field)', async () => {
  admin = await open({ state: null });
  const { page, errors } = admin;
  await page.fill('#pfName', ADMIN.name); await page.fill('#pfMobile', ADMIN.mobile); await page.fill('#pfEmail', ADMIN.email);
  await page.click('#pfCreateBox summary'); await page.click('#pfCreate'); await page.waitForTimeout(400);
  await page.fill('#admPin', '1234'); await page.fill('#admPin2', '1234'); await page.click('#admUnlock'); await page.waitForTimeout(700);
  await page.fill('#admName', 'DEMO TELCO list');
  await page.evaluate(({ url, rk, ak }) => { document.getElementById('admUrl').value = url; document.getElementById('admReadKey').value = rk; document.getElementById('admWriteKey').value = ak; document.getElementById('admCoRefresh').click(); },
    { url: SHEET, rk: gs.settings_()['Read key'], ak: gs.settings_()['Admin key'] });
  await until(page, () => document.querySelectorAll('#admCos span').length >= 2, null, 20);
  await page.selectOption('#admOwner', CO_T);
  await page.evaluate(() => document.getElementById('admSave').click());
  await answer(page, 'OK');
  await page.selectOption('#pfCompany', CO_T); await page.click('#pfSave'); await page.waitForTimeout(1200);
  await until(page, () => { const S = window.__polecam.S; return !!(S.team && S.team.rev === 1 && S.user && S.user.company === 'DEMO TELCO'); }, null, 20);
  team1 = await page.evaluate(() => JSON.parse(JSON.stringify(window.__polecam.S.team)));
  // Administration: the online sheet's fields as before 7.24 (no Google sign-in Client ID)
  await openAdmin(page);
  assert.equal(await page.evaluate(() => !!document.getElementById('admGsi') || !!document.getElementById('admGsiSave')), false, 'no Client ID field');
  // Team coordinators → the companies: DEMO CONTRACTOR (Team on, no coordinator yet); the admin company is not offered
  await section(page, 'admTeamBox'); await page.click('#admTeamLoad'); await until(page, () => !document.getElementById('admTeamCos').hidden, null, 20);
  const cards = await page.evaluate(() => [...document.querySelectorAll('#admTeamCos [data-co]')].map((c) => ({ co: c.dataset.co, line: c.querySelector('small').textContent, btns: [...c.querySelectorAll('.row button')].map((b) => b.textContent), chips: c.querySelectorAll('[data-cap]').length })));
  assert.deepEqual(cards.map((c) => c.co), [CO_A], 'only the vendor company');
  assert.match(cards[0].line, /^Team on · no coordinator yet/); assert.deepEqual(cards[0].btns, ['Coordinator link', 'Field partner link', 'Name the coordinator']); assert.equal(cards[0].chips, 6);
  await page.click(`#admTeamCos [data-co="${CO_A}"] [data-lk="coord"]`);
  await until(page, () => !document.getElementById('qrShow').hidden && /Coordinator link/.test(document.getElementById('qrTitle').textContent) && !!window.__polecam.lastQrLink, null, 20);
  coordLink = await page.evaluate(() => window.__polecam.lastQrLink);
  const qr = await page.evaluate(() => ({ title: document.getElementById('qrTitle').textContent, text: document.getElementById('qrText').textContent }));
  assert.equal(qr.title, `Coordinator link · ${CO_A}`); assert.match(qr.text, /chooses Coordinator \(approved at once\) or Field partner/);
  assert.match(coordLink, /^https:\/\/demo-site\.example\/polecam\/#i=DEMO-TEAM-SETUP-SHEET-0001\.[A-Z0-9]{14}\./, coordLink);
  await shot(page, 'team-setup-1a-coordinator-link.png');
  await closeAll(page); await openAdmin(page); await section(page, 'admTeamBox'); await page.click('#admTeamLoad'); await until(page, () => !document.getElementById('admTeamCos').hidden, null, 20);
  await page.click(`#admTeamCos [data-co="${CO_A}"] [data-lk="fp"]`);
  await until(page, (c) => !document.getElementById('qrShow').hidden && /Field partner link/.test(document.getElementById('qrTitle').textContent) && !!window.__polecam.lastQrLink && window.__polecam.lastQrLink !== c, coordLink, 20); // (the screen opens at the tap: the link once the sheet made it)
  fpLink = await page.evaluate(() => window.__polecam.lastQrLink);
  await shot(page, 'team-setup-1b-field-partner-link.png');
  const inv = rowsOf('Invites');
  assert.deepEqual(inv.map((r) => r['Role (Coordinator / Field partner)']), ['Coordinator', 'Field partner'], 'the sheet\'s invites with their role');
  assert.ok(inv.every((r) => r['Companies (comma-separated)'] === CO_A && r['Made by'] === ADMIN.email));
  assert.deepEqual(errors, []);
  await closeAll(page);
});

test('Juan opens the Coordinator link: chooses Coordinator; confirms his email with the emailed code: the company\'s first user is its Coordinator', async () => {
  assert.ok(coordLink, 'the admin made the link');
  juan = await open({ state: null, hash: coordLink.slice(coordLink.indexOf('#')) });
  const { page, errors } = juan;
  await answer(page, 'Join'); // (the company list the link names: taken)
  await until(page, () => !document.getElementById('profile').hidden && !document.getElementById('pfRoleBox').hidden, null, 30);
  const pf = await page.evaluate(() => ({ chips: [...document.querySelectorAll('#pfRole .chip')].map((b) => `${b.dataset.v}:${b.getAttribute('aria-pressed')}`), shown: !document.getElementById('pfRole').hidden, info: document.getElementById('pfRoleInfo').textContent }));
  assert.deepEqual(pf.chips, ['Coordinator:true', 'Field Partner:false'], 'Coordinator by default, Field partner the other choice'); assert.ok(pf.shown); assert.match(pf.info, /coordinator link: choose your role/);
  await page.click('#pfRole [data-v="Field Partner"]'); await page.click('#pfRole [data-v="Coordinator"]');
  assert.equal((await team(page)).join.pick, 'Coordinator');
  await page.fill('#pfName', JUAN.name); await page.fill('#pfMobile', JUAN.mobile); await page.fill('#pfEmail', JUAN.email);
  await shot(page, 'team-setup-1c-join-as.png');
  await page.click('#pfSave');
  await until(page, () => { const S = window.__polecam.S; return !!(S.user && S.companyKey && S.keyCompany === 'DEMO CONTRACTOR'); }, null, 30);
  await page.evaluate(() => window.__polecam.cloudSync(true)); await page.waitForTimeout(600);
  assert.equal((await team(page)).join.code.length >= 8, true, 'the link\'s role kept until the email is confirmed');
  await openTeam(page);
  const ui = await page.evaluate(() => ({ google: !!document.getElementById('tmGoogle') || !!document.getElementById('tmGsiRow'), code: !document.getElementById('tmCodeRow').hidden, send: document.getElementById('tmSend').textContent, info: document.getElementById('tmMailInfo').textContent, sub: document.getElementById('teamSub').textContent }));
  assert.equal(ui.google, false, 'no Sign in with Google'); assert.equal(ui.code, true); assert.equal(ui.send, 'Send me a code');
  assert.match(ui.info, /confirmed once with a code\. You join as a coordinator \(your coordinator link\)\./); assert.match(ui.sub, /Confirm your email to join as a coordinator/);
  await codeConfirm(juan, JUAN.email, 'team-setup-2-code.png');
  const t1 = await team(page);
  assert.equal(t1.me.e, JUAN.email); assert.equal(t1.join, null, 'the link\'s role used once');
  await until(page, () => { const t = window.__polecam.team(); return !!(t.snap && t.snap.me && t.snap.me.role === 'Coordinator'); }, null, 20);
  const J = teamRow(JUAN.email);
  assert.equal(J.Role, 'Coordinator'); assert.equal(J['Approved (Yes / No)'], 'Yes'); assert.equal(J.Name, JUAN.name);
  assert.equal(rowsOf('CompanyKeys').find((x) => x.Company === CO_A)['Coordinator (email)'], JUAN.email, 'named in CompanyKeys → Coordinator');
  const v = await page.evaluate(() => ({ state: document.getElementById('tmMailState').textContent, info: document.getElementById('tmMailInfo').textContent, role: [...document.querySelectorAll('#tmRole .chip[aria-pressed=true]')].map((b) => b.dataset.v), co: !document.getElementById('tmCo').hidden }));
  assert.equal(v.state, `Confirmed: ${JUAN.email}`); assert.equal(v.info, 'Projects for you are sent to this email.'); assert.deepEqual(v.role, ['Coordinator']); assert.equal(v.co, true);
  await until(page, () => window.__toasts.some((t) => /Email confirmed\./.test(t)) && window.__toasts.some((t) => /You are a coordinator of your company/.test(t)), null, 10); // (said: confirmed, then the role)
  assert.equal(await sideways(page), false);
  await shot(page, 'team-setup-3-team-confirmed.png');
  assert.deepEqual(errors, []);
});

test('Pedro opens the Field partner link: no choice; his emailed code: a field partner, asking to join Juan\'s team', async () => {
  assert.ok(fpLink && juan, 'the link and Juan');
  pedro = await open({ state: null, hash: fpLink.slice(fpLink.indexOf('#')) });
  const { page, errors } = pedro;
  await answer(page, 'Join');
  await until(page, () => !document.getElementById('profile').hidden && !document.getElementById('pfRoleBox').hidden && (window.__polecam.S.joinRole || {}).role === 'fp', null, 30);
  const pf = await page.evaluate(() => ({ chips: !document.getElementById('pfRole').hidden, info: document.getElementById('pfRoleInfo').textContent }));
  assert.equal(pf.chips, false, 'no choice'); assert.match(pf.info, /field partner link: you join as a field partner\./);
  await page.fill('#pfName', PEDRO.name); await page.fill('#pfMobile', PEDRO.mobile); await page.fill('#pfEmail', PEDRO.email);
  await page.click('#pfSave');
  await until(page, () => { const S = window.__polecam.S; return !!(S.user && S.companyKey); }, null, 30);
  await page.evaluate(() => window.__polecam.cloudSync(true)); await page.waitForTimeout(600);
  await openTeam(page);
  await codeConfirm(pedro, PEDRO.email);
  const t = await team(page);
  assert.equal(t.me.e, PEDRO.email); assert.equal(t.join, null);
  assert.equal(t.snap.me.role, 'Field Partner'); assert.equal(teamRow(PEDRO.email).Role, 'Field Partner');
  assert.equal(rowsOf('CompanyKeys').find((x) => x.Company === CO_A)['Coordinator (email)'], JUAN.email, 'Juan stays the coordinator');
  assert.deepEqual(errors, []);
});

test('Juan, the coordinator: his company\'s users and their features; within what the admin allows; Pedro\'s phone follows', async () => {
  assert.ok(juan && pedro);
  setSetting('User permissions', 'Yes');
  const { page, errors } = juan;
  await openTeam(page);
  // Pedro (the Field partner link) asks to join the team of the company's coordinator: Juan accepts
  await until(page, () => !!document.querySelector('#tmMemList [data-accept="pedro@demo-contractor.example"]'), null, 20);
  await page.click(`#tmMemList [data-accept="${PEDRO.email}"]`);
  await until(page, () => { const t = window.__polecam.team(); return !!(t.snap && t.snap.members.some((m) => m.email === 'pedro@demo-contractor.example' && m.status === 'in')); }, null, 20);
  await until(page, () => !document.getElementById('tmPermBox').hidden && !!document.querySelector(`#tmPermList [data-e="pedro@demo-contractor.example"]`), null, 20);
  const card = (e) => page.evaluate((x) => { const c = document.querySelector(`#tmPermList [data-e="${x}"]`); return c ? { line: c.querySelector('small').textContent, on: [...c.querySelectorAll('[data-tpf]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.tpf), off: [...c.querySelectorAll('[data-tpf]:disabled')].map((b) => b.dataset.tpf), n: c.querySelectorAll('[data-tpf]').length } : null; }, e);
  const c0 = await card(PEDRO.email);
  assert.deepEqual({ on: c0.on, off: c0.off, n: c0.n }, { on: ['kmz'], off: [], n: 6 }, JSON.stringify(c0));
  assert.match(c0.line, /^Field Partner/);
  assert.equal(await page.evaluate(() => !!document.querySelector('#tmPermList [data-e="juan@demo-contractor.example"]')), false, 'not his own row');
  assert.match(await page.textContent('#tmPermInfo'), /^Each phone follows what you set here at its next sync\. Survey is always allowed\.$/);
  await page.click(`#tmPermList [data-e="${PEDRO.email}"] [data-tpf="plan"]`);
  await until(page, () => { const c = document.querySelector('#tmPermList [data-e="pedro@demo-contractor.example"] [data-tpf="plan"]'); return c && c.getAttribute('aria-pressed') === 'true'; }, null, 20);
  const P = permRow(PEDRO.email);
  assert.equal(P['Plan drawing'], 'Yes'); assert.equal(P['KMZ export'], 'Yes'); assert.equal(P['Other exports'], 'No'); assert.equal(P['Set by'], JUAN.email); assert.equal(P.Company, CO_A);
  if (SHOTS) { await page.evaluate(() => document.getElementById('tmPermBox').scrollIntoView({ block: 'start' })); await page.waitForTimeout(200); await shot(page, 'team-setup-4-coordinator-features.png'); }
  assert.equal(await sideways(page), false);
  // Pedro's phone at its next sync
  await pedro.page.evaluate(() => window.__polecam.cloudSync(true)); await pedro.page.waitForTimeout(600);
  let p = await pedro.page.evaluate(() => window.__polecam.perm());
  assert.equal(p.state.why, 'sheet'); assert.equal(p.ok.plan, true, 'Plan drawing allowed by his coordinator'); assert.equal(p.ok.exp, false);
  // the admin: Juan's company may not be given Plan drawing
  const ap = admin.page;
  await openAdmin(ap); await section(ap, 'admTeamBox'); await ap.click('#admTeamLoad');
  await until(ap, () => /coordinator: Juan Dela Cruz · 2 in the Team tab/.test((document.querySelector('#admTeamCos small') || {}).textContent || ''), null, 20); // (read again: Juan the coordinator, Pedro joined)
  await ap.click(`#admTeamCos [data-co="${CO_A}"] [data-cap="plan"]`);
  await until(ap, () => { const b = document.querySelector('#admTeamCos [data-cap="plan"]'); return b && b.getAttribute('aria-pressed') === 'false'; }, null, 20);
  assert.ok(rowsOf('User permissions').some((x) => x.Email === '*' && x.Company === CO_A && x['Plan drawing'] === 'No'), 'the company\'s row "*" in the sheet');
  if (SHOTS) { await ap.evaluate(() => document.getElementById('admTeamCos').scrollIntoView({ block: 'start' })); await ap.waitForTimeout(200); await shot(ap, 'team-setup-5-admin-companies.png'); }
  await pedro.page.evaluate(() => window.__polecam.cloudSync(true)); await pedro.page.waitForTimeout(600);
  p = await pedro.page.evaluate(() => window.__polecam.perm());
  assert.equal(p.ok.plan, false, 'the coordinator\'s Yes counts as No once the admin does not allow it');
  await page.click('#tmRefresh'); await page.waitForTimeout(1200);
  const c1 = await card(PEDRO.email);
  assert.deepEqual(c1.on, ['kmz', 'plan'], 'shown as he set it'); assert.deepEqual(c1.off, [], 'his Plan drawing may still be taken away');
  assert.match(await page.textContent('#tmPermInfo'), /Your admin does not allow your company: Plan drawing\./);
  // his own Field partner link: who joins with it is in his team at once
  await page.click('#tmInviteFp');
  await until(page, () => !document.getElementById('qrShow').hidden && /Field partner link/.test(document.getElementById('qrTitle').textContent) && /in your team at once/.test(document.getElementById('qrText').textContent), null, 20);
  assert.ok(rowsOf('Invites').some((x) => x['Role (Coordinator / Field partner)'] === `Field partner (team of ${JUAN.email})` && /· key:/.test(x['Made by'])), 'the sheet\'s invite: Field partner (team of Juan)');
  await shot(page, 'team-setup-4b-coordinator-field-partner-link.png');
  await closeAll(page);
  assert.deepEqual(errors, []); assert.deepEqual(pedro.errors, []); assert.deepEqual(admin.errors, []);
});

test('the admin replaces the coordinator (Administration → Replace): Pedro is the coordinator, Juan a field partner in his team', async () => {
  const ap = admin.page;
  await closeAll(ap); await openAdmin(ap); await section(ap, 'admTeamBox'); await ap.click('#admTeamLoad'); await until(ap, () => /coordinator: Juan Dela Cruz/.test((document.querySelector('#admTeamCos small') || {}).textContent || ''), null, 20);
  await ap.click(`#admTeamCos [data-co="${CO_A}"] [data-rep]`);
  await until(ap, () => !document.getElementById('pickBox').hidden, null, 10);
  const opts = await ap.evaluate(() => [...document.querySelectorAll('#pickSel option')].map((o) => o.value));
  assert.deepEqual(opts, [PEDRO.email, '__type'], 'the company\'s other people, or someone else');
  await ap.selectOption('#pickSel', PEDRO.email); await ap.click('#pickYes');
  await until(ap, () => /coordinator: Pedro Santos/.test((document.querySelector('#admTeamCos small') || {}).textContent || ''), null, 20);
  assert.equal(teamRow(PEDRO.email).Role, 'Coordinator'); assert.equal(teamRow(PEDRO.email)['Approved (Yes / No)'], 'Yes');
  assert.equal(teamRow(JUAN.email).Role, 'Field Partner');
  assert.ok(rowsOf('TeamLinks').some((x) => x['Coordinator email'] === PEDRO.email && x['Member email'] === JUAN.email && x.Status === 'in'), 'Juan in Pedro\'s team');
  assert.equal(rowsOf('CompanyKeys').find((x) => x.Company === CO_A)['Coordinator (email)'], PEDRO.email);
  if (SHOTS) { await ap.evaluate(() => document.getElementById('admTeamCos').scrollIntoView({ block: 'start' })); await ap.waitForTimeout(200); await shot(ap, 'team-setup-6-coordinator-replaced.png'); }
  await openTeam(juan.page);
  await until(juan.page, () => { const t = window.__polecam.team(); return !!(t.snap && t.snap.me && t.snap.me.role === 'Field Partner'); }, null, 20);
  assert.equal(await juan.page.evaluate(() => document.getElementById('tmPermBox').hidden), true, 'no longer a coordinator: no features to set');
  assert.deepEqual(admin.errors, []); assert.deepEqual(juan.errors, []);
});

test('a Client ID typed in the sheet\'s Settings changes nothing: the emailed code; the app never asks the sheet for Google\'s sign-in', async () => {
  setSetting('Google sign-in Client ID', '123456789012-demotypedbyhand000000000000.apps.googleusercontent.com'); // (v2.43.8's row: no longer used)
  const { page, errors } = pedro;
  await page.evaluate(() => { const S = window.__polecam.S; S.teamMe = null; window.__polecam.persist(); });
  await page.evaluate(() => window.__polecam.cloudSync(true)); await page.waitForTimeout(600);
  assert.equal(await page.evaluate(() => 'gcid' in (window.__polecam.S.cloud || {})), false, 'no Client ID kept');
  await openTeam(page);
  const ui = await page.evaluate(() => ({ code: !document.getElementById('tmCodeRow').hidden, send: document.getElementById('tmSend').textContent }));
  assert.deepEqual(ui, { code: true, send: 'Send me a code' });
  assert.ok(sheetLog.length > 20, 'the sheet was asked');
  assert.deepEqual(sheetLog.filter((x) => x.gs || /^(gcheck|gsignin|setGsi)$/.test(x.post || '')), [], 'no read with gs=1, no gcheck / gsignin / setGsi');
  assert.deepEqual(errors, []);
});
