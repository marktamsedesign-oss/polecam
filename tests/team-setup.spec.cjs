/* (beta 7.24, team setup; stage 18: the emailed code again) The owner: "can you make team mailbox setup more simple?": "the app can generate a
   link for field partner different from the coordinator so that a link from coordinator can select either coordinator or field partner while
   link for field partner only automatically select field partner. First company user will be the company Coordinator. Allow the Globe as supper
   admin, replacing the coordinator as necessary via the googlesheet", and "allow coordinator to act as the admin of their team, giving them
   access/permission to features as deem needed". Beta 7.24's Sign in with Google is taken out again (the owner: "revert back to use code.. the
   googlesheet owner does not allow console.cloud.google.com option. it is more ok"): the email is confirmed with the emailed code, as before.
   Run: node --test tests/team-setup.spec.cjs (or python3 tests/run_all.py --only team-setup).
   The online sheet is the real sheet script (tests/regression/v243/sheet/PoleCam-online-sheet_v2.43.9.gs; v2.43.8 for an older sheet) on the in-memory spreadsheet of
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
   - (beta 7.26, team and QR) With the admin's switch off (as the owner had it), Juan opens Pedro's features from the icon in his row (My
     field partners) and leaves him KMZ export only: Pedro's phone (Settings → Team → Refresh) follows: 🔒, "ask your coordinator"; Juan, with
     no row, keeps every feature; the admin's cap greys Plan drawing; the switch on: the same row. The QR screen of a link copies it and shows it
     bigger. Settings → the Scan QR icon on a new phone: a Field partner link's QR code read from a picture joins as the link does; a text: Copy.
   - (beta 7.27, team roles) Pedro, a field partner in Juan's team: My role shown, not changed (a tap says his coordinator sets it); Your
     features (each feature, who set it). The owner's two phones: KMZ export only, then Juan turns on Drawing editing (Pedro opens Team:
     read again, the Drawing's Edit works) and Plan drawing (the refresh icon at the top of Team).
   - The admin replaces the coordinator (Administration → Replace): Pedro is the coordinator, Juan a field partner in his team.
   - Make coordinator (Pedro, the coordinator, for Juan): with a v2.43.8 sheet said, nothing changed; with v2.43.9 asked, then Juan a
     coordinator with his own team (the main coordinator unchanged), his phone following at its next read.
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

const root = path.resolve(__dirname, '..', 'app');
process.env.GS_FILE = path.join(__dirname, 'regression', 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.9.gs'); // ((beta 7.27, team roles) v2.43.9: Make coordinator)
const env = require('./regression/v243/e2e/sheet_env.js');
const DEP = 'DEMO-TEAM-SETUP-SHEET-0001', SHEET = `https://script.google.com/macros/s/${DEP}/exec`;
const ADMIN = { name: 'Ana Reyes', mobile: '09170000009', email: 'ana@demo-telco.example' };
const JUAN = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example' };
const PEDRO = { name: 'Pedro Santos', mobile: '09170000002', email: 'pedro@demo-contractor.example' };
const CO_A = 'DEMO CONTRACTOR', KEY_A = 'DMCA-7KQ4-MX2P', CO_T = 'DEMO TELCO', KEY_T = 'TLCO-3XYZ-8PQR';
const SHOTS = process.env.SHOTS || '';

/* the online sheet: the real script on its stand-in */
const gs = env.load(env.NEW_GS);
const gs8 = env.load(path.join(__dirname, 'regression', 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.8.gs')); // (the owner's sheet before v2.43.9: the same spreadsheet)
let sheetGs = gs; // (which script answers the phones)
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
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript(() => { window.POLECAM_SITE = 'https://demo-site.example/polecam/'; });
  await ctx.route('**/*', async (r) => {
    const u = r.request().url(); if (u.startsWith(base)) return r.continue();
    if (u.startsWith(SHEET)) {
      const q = Object.fromEntries(new URL(u).searchParams), post = r.request().method() === 'POST', b = post ? r.request().postData() || '' : '';
      const out = post ? sheetGs.doPost({ postData: { contents: b } }) : sheetGs.doGet({ parameter: q });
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
async function answer(page, label, s) {
  await until(page, () => !document.getElementById('askBox').hidden, null, s || 15);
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
  await pg.evaluate(() => { if (!document.getElementById('admHome').hidden) document.getElementById('admAll').click(); }); // (beta 7.59) Admin settings opens on its home: All settings on one page, as before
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
  await page.click('#pfCreateBox summary'); await page.fill('#pfName', ADMIN.name); await page.fill('#pfMobile', ADMIN.mobile); await page.fill('#pfEmail', ADMIN.email); // (B1, join first: a new phone opens on step 1; the organisation's box opened first shows the details)
  await page.click('#pfCreate'); await page.waitForTimeout(400);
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
  // (beta 7.26) Copy the link, Bigger QR code
  assert.equal(await page.evaluate(() => document.getElementById('qrMore').hidden), false);
  await page.click('#qrCopyBtn'); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), coordLink, 'the link copied');
  const w0 = await page.evaluate(() => document.querySelector('#qrImg svg').getBoundingClientRect().width);
  await page.click('#qrBigBtn'); await page.waitForTimeout(200);
  const big = await page.evaluate(() => ({ big: document.getElementById('qrShow').classList.contains('big'), pressed: document.getElementById('qrBigBtn').getAttribute('aria-pressed'), w: document.querySelector('#qrImg svg').getBoundingClientRect().width, sideways: document.scrollingElement.scrollWidth > innerWidth + 1 }));
  assert.equal(big.big, true); assert.equal(big.pressed, 'true'); assert.ok(big.w > w0 + 20 && !big.sideways, JSON.stringify({ w0, ...big }));
  await shot(page, 'team-and-qr-3-link-qr-code.png');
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

test('Juan, the coordinator, with the admin\'s switch off: Pedro\'s features from the icon in his row apply on Pedro\'s phone; the admin\'s cap; the switch on', async () => {
  assert.ok(juan && pedro);
  assert.notEqual(setting('User permissions'), 'Yes', 'the admin\'s switch off (blank), as the owner had it');
  const { page, errors } = juan;
  await openTeam(page);
  // Pedro (the Field partner link) asks to join the team of the company's coordinator: Juan accepts
  await until(page, () => !!document.querySelector('#tmMemList [data-accept="pedro@demo-contractor.example"]'), null, 20);
  await page.click(`#tmMemList [data-accept="${PEDRO.email}"]`);
  await until(page, () => { const t = window.__polecam.team(); return !!(t.snap && t.snap.members.some((m) => m.email === 'pedro@demo-contractor.example' && m.status === 'in')); }, null, 20);
  // (beta 7.26) his row: the features icon beside Remove; My team's features holds the company's other users (none: hidden)
  await until(page, () => !!document.querySelector('#tmMemList [data-feat="pedro@demo-contractor.example"]'), null, 20);
  const row = await page.evaluate(() => { const b = document.querySelector('#tmMemList [data-feat]'), r = b.closest('.tmrow'), rm = r.querySelector('[data-remove]');
    return { label: b.getAttribute('aria-label'), exp: b.getAttribute('aria-expanded'), beside: b.nextElementSibling.dataset.promote === 'pedro@demo-contractor.example' && b.nextElementSibling.nextElementSibling === rm, // ((beta 7.27) Make coordinator between them)
      box: document.getElementById('tmPermBox').hidden, panel: !!document.querySelector('#tmMemList .tmfeatbox') }; });
  assert.deepEqual(row, { label: `Features of ${PEDRO.name}`, exp: 'false', beside: true, box: true, panel: false });
  await page.click(`#tmMemList [data-feat="${PEDRO.email}"]`);
  await until(page, () => !!document.querySelector('#tmMemList .tmfeatbox [data-tpf]'), null, 10);
  const panel = () => page.evaluate(() => { const c = document.querySelector('#tmMemList .tmfeatbox'); return c ? { on: [...c.querySelectorAll('[data-tpf]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.tpf), off: [...c.querySelectorAll('[data-tpf]:disabled')].map((b) => b.dataset.tpf), n: c.querySelectorAll('[data-tpf]').length, info: c.querySelector('.hint').textContent, exp: document.querySelector('#tmMemList [data-feat]').getAttribute('aria-expanded') } : null; });
  const p0 = await panel();
  assert.deepEqual({ on: p0.on, off: p0.off, n: p0.n, exp: p0.exp }, { on: ['kmz', 'plan', 'exp', 'cef', 'edit', 'admin'], off: [], n: 6, exp: 'true' }, 'the switch off: nobody set anything, he has every feature (as his phone does)');
  assert.match(p0.info, /^Each phone of your team follows what you set here at its next sync/);
  let p = await pedro.page.evaluate(() => window.__polecam.perm());
  assert.equal(p.state.on, false); assert.equal(p.ok.plan, true, 'before: every feature (nothing set, the switch off)');
  // the owner's case: KMZ export only (each other chip turned off)
  for (const k of ['plan', 'exp', 'cef', 'edit', 'admin']) {
    await page.click(`#tmMemList .tmfeatbox [data-tpf="${k}"]`);
    await until(page, (x) => { const c = document.querySelector(`#tmMemList .tmfeatbox [data-tpf="${x}"]`); return c && c.getAttribute('aria-pressed') === 'false'; }, k, 20);
  }
  const P = permRow(PEDRO.email);
  assert.deepEqual([P['KMZ export'], P['Plan drawing'], P['Other exports'], P['CEF plan'], P['Drawing editing'], P['Team admin']], ['Yes', 'No', 'No', 'No', 'No', 'No']);
  assert.equal(P['Set by'], JUAN.email); assert.equal(P.Company, CO_A);
  await page.evaluate(() => document.getElementById('tmMemList').scrollIntoView({ block: 'start' })); await page.waitForTimeout(200);
  await shot(page, 'team-and-qr-1-field-partner-features.png');
  assert.equal(await sideways(page), false);
  for (const [w, h] of [[360, 740], [1280, 900]]) { // a small phone and a laptop: the icon beside Remove, the chips inside the row, nothing sideways
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300);
    const lay = await page.evaluate(() => { const b = document.querySelector('#tmMemList [data-feat]'), rm = document.querySelector('#tmMemList [data-remove]'), box = document.querySelector('#tmMemList .tmfeatbox'), L = document.getElementById('tmMemList').getBoundingClientRect(), r = (e) => e.getBoundingClientRect();
      return { iconIn: r(b).right <= L.right + 1 && r(b).left >= L.left - 1, near: Math.abs(r(b).top - r(rm).top) < 60, chipsIn: [...box.querySelectorAll('.chip')].every((c) => r(c).right <= L.right + 1), sideways: document.scrollingElement.scrollWidth > innerWidth + 1 }; });
    assert.deepEqual(lay, { iconIn: true, near: true, chipsIn: true, sideways: false }, `${w} px`);
  }
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300);
  // Pedro's phone: Refresh in Settings → Team reads his features too (the owner: "the other features still able to access by the field partners")
  await openTeam(pedro.page); await pedro.page.click('#tmRefresh'); await pedro.page.waitForTimeout(1500);
  p = await pedro.page.evaluate(() => window.__polecam.perm());
  assert.equal(p.state.why, 'team', 'the switch off: he follows his coordinator'); assert.deepEqual(Object.entries(p.ok).filter(([, v]) => v).map(([k]) => k).sort(), ['kmz', 'survey', 'tpl'].sort(), JSON.stringify(p.ok));
  await closeAll(pedro.page); await pedro.page.evaluate(() => document.getElementById('settingsBtn').click()); await pedro.page.waitForTimeout(400);
  assert.match(await pedro.page.textContent('#permMe'), /^Your features: Survey, KMZ export\. 🔒 Plan drawing, Other exports, CEF plan, Drawing editing, Team admin: ask your coordinator\.$/);
  const t0 = (await toasts(pedro.page)).length;
  await pedro.page.click('#inviteBtn', { force: true }); await pedro.page.waitForTimeout(300);
  assert.ok((await toasts(pedro.page)).slice(t0).includes('Ask your coordinator to allow Team admin'), 'a locked feature: ask your coordinator');
  await closeAll(pedro.page);
  // (beta 7.27, team roles) Pedro, a field partner in Juan's team: My role shown, not changed; Your features under it
  await openTeam(pedro.page);
  const role = await pedro.page.evaluate(() => ({ dis: [...document.querySelectorAll('#tmRole .chip')].map((b) => b.getAttribute('aria-disabled') === 'true'), on: [...document.querySelectorAll('#tmRole .chip[aria-pressed=true]')].map((b) => b.dataset.v), info: document.getElementById('tmRoleInfo').textContent, feat: !document.getElementById('tmMyFeat').hidden, top: !!document.getElementById('tmRefreshTop') }));
  assert.deepEqual(role.dis, [true, true, true], 'no role tap'); assert.deepEqual(role.on, ['Field Partner']); assert.ok(role.feat && role.top);
  assert.match(role.info, /^Your coordinator sets your role: you are a field partner in Juan Dela Cruz’s team\./);
  const nRole = sheetLog.filter((x) => x.post === 'teamRole').length, t1 = (await toasts(pedro.page)).length;
  await pedro.page.click('#tmRole [data-v="Coordinator"]', { force: true }); await pedro.page.waitForTimeout(400);
  assert.ok((await toasts(pedro.page)).slice(t1).includes('Your coordinator sets your role.')); assert.equal(sheetLog.filter((x) => x.post === 'teamRole').length, nRole, 'nothing sent');
  const myFeat = () => pedro.page.evaluate(() => ({ info: document.getElementById('tmMyFeatInfo').textContent, rows: [...document.querySelectorAll('#tmMyFeatList .myfeat b')].map((b) => b.textContent) }));
  let mf = await myFeat();
  assert.equal(mf.info, 'Set by your coordinator. A change reaches this phone at its next sync (Sync, opening the app, or Refresh here).');
  assert.deepEqual(mf.rows, ['✓ Survey', '✓ KMZ export', '🔒 Plan drawing', '🔒 Other exports', '🔒 CEF plan', '🔒 Drawing editing', '🔒 Team admin']);
  // the owner's two phones: a survey on Pedro's phone (made-up), then Drawing editing and Plan drawing turned on by Juan
  {
    const SEED = require('fs').readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-square.dxf'), 'utf8');
    const A = 'DEMO PLAN A', LA0 = 7.10465, LO0 = 125.6010, D = 0.00036, PA = []; for (let i = 0; i < 6; i++) PA.push([`a${i + 1}`, `CC-${9101 + i}`, LA0, LO0 + i * D]);
    const RECS = PA.map(([id, poleId, lat, lon], i) => ({ id, project: A, element: 'Pole', poleId, poleType: 'Concrete', status: i % 3 ? 'Proposed' : 'Existing', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: `2026-11-01T08:0${i}:00.000Z`, by: 'Pedro Santos · DEMO CONTRACTOR', photos: [] }));
    const LINKS = PA.slice(1).map((q, i) => [PA[i][0], q[0], 'F12']);
    await pedro.page.evaluate(async ({ RECS, A, LINKS, SEED }) => {
      await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction(['points', 'packs'], 'readwrite'); RECS.forEach((x) => tx.objectStore('points').put(x)); tx.objectStore('packs').put({ k: '~dxfseed', text: SEED }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
      const S = JSON.parse(localStorage.getItem('polecam.settings'));
      Object.assign(S, { projects: [...new Set([...(S.projects || []), A])], project: A, sampleDone: true, saveCheck: false, zone: 51, drawHintOff: true, drwGuideOff: true, drawMapKind: 'off', dxfSeed: { name: 'plan-seed-made-up-square.dxf', size: SEED.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }, meta: { ...(S.meta || {}), [A]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, linksAt: '2026-11-01T08:00:00.000Z', cables24: true } } });
      localStorage.setItem('polecam.settings', JSON.stringify(S));
    }, { RECS, A, LINKS, SEED });
    await pedro.page.reload(); await pedro.page.waitForFunction(() => !!window.__polecam && !!window.__polecam.team, null, { timeout: 60000 }); await pedro.page.waitForTimeout(2500);
    await pedro.page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast'); new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  }
  const drawEdit = async () => { // the Drawing opened, Edit tapped: the mode it is in
    await closeAll(pedro.page); await pedro.page.evaluate(() => document.getElementById('drawBtn').click()); await pedro.page.waitForTimeout(1200);
    await pedro.page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
    await until(pedro.page, () => { const m = window.__polecam.drwMode(); return m && m.on; }, null, 40);
    await pedro.page.click('#drawModeEdit', { force: true }); await pedro.page.waitForTimeout(400);
    const m = await pedro.page.evaluate(() => window.__polecam.drwMode().mode); await closeAll(pedro.page); return m;
  };
  assert.equal(await drawEdit(), 'view', 'Drawing editing off: the Drawing stays in View');
  const tap = async (k) => {
    await openTeam(page); if (!(await page.evaluate(() => !!document.querySelector('#tmMemList .tmfeatbox')))) await page.click(`#tmMemList [data-feat="${PEDRO.email}"]`);
    await page.click(`#tmMemList .tmfeatbox [data-tpf="${k}"]`);
    await until(page, (x) => { const c = document.querySelector(`#tmMemList .tmfeatbox [data-tpf="${x}"]`); return c && c.getAttribute('aria-pressed') === 'true'; }, k, 20);
  };
  await tap('edit');
  assert.equal(permRow(PEDRO.email)['Drawing editing'], 'Yes');
  // Pedro opens Settings → Team a few minutes later (his phone read the sheet 2 minutes ago): read again, the Drawing's Edit works
  await pedro.page.evaluate(() => { const S = window.__polecam.S; S.cloud = { ...S.cloud, at: new Date(Date.now() - 2 * 60000).toISOString() }; window.__polecam.persist(); });
  await openTeam(pedro.page); await pedro.page.waitForTimeout(800);
  assert.equal((await pedro.page.evaluate(() => window.__polecam.perm())).ok.edit, true, 'Drawing editing reached his phone');
  assert.equal(await drawEdit(), 'edit', 'the Drawing\'s Edit works');
  await tap('plan');
  await openTeam(pedro.page); await pedro.page.click('#tmRefresh'); await pedro.page.waitForTimeout(1500); // ((beta 7.80, interface fix 19, changed on purpose) one refresh, the button at the foot of Team; until 7.79 an icon at the top too)
  const pp = await pedro.page.evaluate(() => window.__polecam.perm());
  assert.equal(pp.ok.plan, true, 'Plan drawing, with the refresh icon'); assert.equal(pp.ok.edit, true);
  mf = await myFeat();
  assert.deepEqual(mf.rows, ['✓ Survey', '✓ KMZ export', '✓ Plan drawing', '🔒 Other exports', '🔒 CEF plan', '✓ Drawing editing', '🔒 Team admin']);
  await pedro.page.evaluate(() => document.getElementById('tmRoleBox').scrollIntoView({ block: 'start' })); await pedro.page.waitForTimeout(200);
  await shot(pedro.page, 'team-roles-1-field-partner-role-and-features.png');
  assert.equal(await sideways(pedro.page), false);
  await closeAll(pedro.page);
  // (back to KMZ export only, as the rest of this test expects)
  for (const k of ['plan', 'edit']) {
    await openTeam(page); if (!(await page.evaluate(() => !!document.querySelector('#tmMemList .tmfeatbox')))) await page.click(`#tmMemList [data-feat="${PEDRO.email}"]`);
    await page.click(`#tmMemList .tmfeatbox [data-tpf="${k}"]`);
    await until(page, (x) => { const c = document.querySelector(`#tmMemList .tmfeatbox [data-tpf="${x}"]`); return c && c.getAttribute('aria-pressed') === 'false'; }, k, 20);
  }
  await openTeam(pedro.page); await pedro.page.click('#tmRefresh'); await pedro.page.waitForTimeout(1500); await closeAll(pedro.page);
  const jp = await page.evaluate(() => window.__polecam.perm());
  assert.equal(jp.state.why === 'team', false, 'Juan (no row set for him) keeps every feature'); assert.equal(jp.ok.plan, true);
  // the admin: Juan's company may not be given Plan drawing; Juan gives it back to Pedro: refused there, then within the cap
  const ap = admin.page;
  await openAdmin(ap); await section(ap, 'admTeamBox'); await ap.click('#admTeamLoad');
  await until(ap, () => /coordinator: Juan Dela Cruz · 2 in the Team tab/.test((document.querySelector('#admTeamCos small') || {}).textContent || ''), null, 20); // (read again: Juan the coordinator, Pedro joined)
  await ap.click(`#admTeamCos [data-co="${CO_A}"] [data-cap="plan"]`);
  await until(ap, () => { const b = document.querySelector('#admTeamCos [data-cap="plan"]'); return b && b.getAttribute('aria-pressed') === 'false'; }, null, 20);
  assert.ok(rowsOf('User permissions').some((x) => x.Email === '*' && x.Company === CO_A && x['Plan drawing'] === 'No'), 'the company\'s row "*" in the sheet');
  await page.click('#tmRefresh'); await page.waitForTimeout(1200);
  const p1 = await panel();
  assert.deepEqual(p1.off, ['plan'], 'Plan drawing: the admin does not allow the company (greyed)'); assert.match(p1.info, /Your admin does not allow your company: Plan drawing\./);
  await page.click(`#tmMemList .tmfeatbox [data-tpf="exp"]`);
  await until(page, () => { const c = document.querySelector('#tmMemList .tmfeatbox [data-tpf="exp"]'); return c && c.getAttribute('aria-pressed') === 'true'; }, null, 20);
  await pedro.page.evaluate(() => window.__polecam.cloudSync(true)); await pedro.page.waitForTimeout(600);
  p = await pedro.page.evaluate(() => window.__polecam.perm());
  assert.equal(p.ok.exp, true, 'Other exports given back'); assert.equal(p.ok.plan, false);
  // the admin's switch on: the same row (the sheet's Yes / No as before)
  setSetting('User permissions', 'Yes');
  await pedro.page.evaluate(() => window.__polecam.cloudSync(true)); await pedro.page.waitForTimeout(600);
  p = await pedro.page.evaluate(() => window.__polecam.perm());
  assert.equal(p.state.why, 'sheet'); assert.equal(p.ok.exp, true); assert.equal(p.ok.plan, false); assert.equal(p.ok.cef, false);
  await page.click('#tmRefresh'); await page.waitForTimeout(1200);
  assert.match((await panel()).info, /^Each phone follows what you set here at its next sync/);
  // his own Field partner link: who joins with it is in his team at once; its QR code, the link copied, bigger
  await page.click('#tmInviteFp');
  await until(page, () => !document.getElementById('qrShow').hidden && /Field partner link/.test(document.getElementById('qrTitle').textContent) && /in your team at once/.test(document.getElementById('qrText').textContent), null, 20);
  assert.ok(rowsOf('Invites').some((x) => x['Role (Coordinator / Field partner)'] === `Field partner (team of ${JUAN.email})` && /· key:/.test(x['Made by'])), 'the sheet\'s invite: Field partner (team of Juan)');
  assert.equal(await page.evaluate(() => document.getElementById('qrMore').hidden), false, 'Copy the link, Bigger QR code');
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

test('(beta 7.27) Make coordinator: Pedro, the coordinator, makes Juan (a field partner in his team) a coordinator; a v2.43.8 sheet: said, nothing changed', async () => {
  assert.ok(pedro && juan);
  const { page, errors } = pedro;
  await openTeam(page);
  await until(page, () => !!document.querySelector('#tmMemList [data-promote="juan@demo-contractor.example"]'), null, 20);
  const row = await page.evaluate(() => { const b = document.querySelector('#tmMemList [data-promote]'), r = b.closest('.tmrow'); return { text: b.textContent, btns: [...r.querySelectorAll('button')].map((x) => x.getAttribute('aria-label') || x.textContent) }; });
  assert.deepEqual(row, { text: 'Make coordinator', btns: [`Features of ${JUAN.name}`, 'Make coordinator', 'Remove'] });
  await page.evaluate(() => document.getElementById('tmCo').scrollIntoView({ block: 'start' })); await page.waitForTimeout(200);
  await shot(page, 'team-roles-2-make-coordinator.png');
  assert.equal(await sideways(page), false);
  const nP = () => sheetLog.filter((x) => x.post === 'teamPromote').length;
  // the owner's sheet still on v2.43.8: said before anything is sent
  sheetGs = gs8;
  try {
    await page.evaluate(() => window.__polecam.cloudSync(true)); await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => window.__polecam.S.cloud.sv), '2.43.8');
    const n0 = nP();
    await page.click(`#tmMemList [data-promote="${JUAN.email}"]`);
    await until(page, () => !document.getElementById('askBox').hidden, null, 10);
    assert.equal(await page.textContent('#askTitle'), 'The online sheet needs an update'); assert.match(await page.textContent('#askText'), /runs script v2\.43\.8\. Making a teammate a coordinator needs v2\.43\.9/);
    await answer(page, 'OK');
    assert.equal(nP(), n0, 'nothing sent'); assert.equal(teamRow(JUAN.email).Role, 'Field Partner');
    // its version not known yet (an older read): sent, refused by the sheet (key), said; nothing changed
    await page.evaluate(() => { const S = window.__polecam.S; S.cloud = { ...S.cloud, sv: '' }; });
    await page.click(`#tmMemList [data-promote="${JUAN.email}"]`); await answer(page, 'Make coordinator');
    await until(page, () => !document.getElementById('tmErr').hidden, null, 15);
    assert.match(await page.textContent('#tmErr'), /making a teammate a coordinator needs its v2\.43\.9 \(ask your admin to install it\)/);
    assert.equal(nP(), n0 + 1); assert.equal(teamRow(JUAN.email).Role, 'Field Partner', 'nothing half done');
  } finally { sheetGs = gs; }
  // v2.43.9: asked, then done
  await page.evaluate(() => window.__polecam.cloudSync(true)); await page.waitForTimeout(600);
  await page.click(`#tmMemList [data-promote="${JUAN.email}"]`);
  await until(page, () => !document.getElementById('askBox').hidden, null, 10);
  assert.equal(await page.textContent('#askTitle'), `Make ${JUAN.name} a coordinator?`);
  assert.match(await page.textContent('#askText'), /becomes a coordinator of DEMO CONTRACTOR at once, with their own team, and leaves yours/);
  await answer(page, 'Make coordinator');
  await until(page, () => !document.querySelector('#tmMemList [data-promote="juan@demo-contractor.example"]'), null, 20);
  assert.equal(teamRow(JUAN.email).Role, 'Coordinator'); assert.equal(teamRow(JUAN.email)['Approved (Yes / No)'], 'Yes');
  assert.ok(rowsOf('TeamLinks').some((x) => x['Coordinator email'] === PEDRO.email && x['Member email'] === JUAN.email && x.Status === 'left'), 'Juan left Pedro\'s team');
  assert.equal(rowsOf('CompanyKeys').find((x) => x.Company === CO_A)['Coordinator (email)'], PEDRO.email, 'the main coordinator unchanged');
  // Juan's phone: a coordinator (his role chips free again, no Your features)
  await openTeam(juan.page); await juan.page.click('#tmRefresh'); await juan.page.waitForTimeout(1500);
  const j = await juan.page.evaluate(() => ({ role: window.__polecam.team().snap.me.role, dis: [...document.querySelectorAll('#tmRole .chip')].some((b) => b.disabled || b.getAttribute('aria-disabled') === 'true'), co: !document.getElementById('tmCo').hidden, feat: document.getElementById('tmMyFeat').hidden }));
  assert.deepEqual(j, { role: 'Coordinator', dis: false, co: true, feat: true });
  await closeAll(juan.page); await closeAll(page);
  assert.deepEqual(errors, []); assert.deepEqual(juan.errors, []);
});

test('Settings → the Scan QR icon (anyone, a new phone): a Field partner link\'s QR code read from a picture joins as the link does; other text: Copy', async () => {
  assert.ok(fpLink);
  const rosa = await open({ state: null });
  try {
    const { page, errors } = rosa;
    // the QR code of the Field partner link, as a picture (made with the app's own QR maker)
    const png = Buffer.from(await page.evaluate((t) => { const q = window.qrcode(0, 'L'); q.addData(t); q.make(); const n = q.getModuleCount(), c = 8, m = 4, cv = document.createElement('canvas'); cv.width = cv.height = (n + 2 * m) * c; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#000';
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + m) * c, (r + m) * c, c, c); return cv.toDataURL('image/png').split(',')[1]; }, fpLink), 'base64');
    await page.evaluate(() => { const p = document.getElementById('profile'); if (p && !p.hidden) window.history.back(); }); await page.waitForTimeout(400);
    await page.evaluate(() => document.getElementById('settingsBtn').click()); await page.waitForTimeout(500);
    const ic = await page.evaluate(() => { const b = document.getElementById('setScanQr'), r = b.getBoundingClientRect(), h = b.closest('header').getBoundingClientRect(); return { label: b.getAttribute('aria-label'), right: Math.round(h.right - r.right), top: r.top >= h.top && r.bottom <= h.bottom + 1, shown: !!(b.offsetWidth && b.offsetHeight) }; });
    assert.equal(ic.label, 'Scan a QR code'); assert.ok(ic.shown && ic.top && ic.right <= 16, JSON.stringify(ic));
    await shot(page, 'team-and-qr-2-settings-scan-icon.png');
    await page.click('#setScanQr'); await until(page, () => !document.getElementById('qrScan').hidden, null, 10);
    await page.setInputFiles('#qrPickInput', { name: 'field-partner-link.png', mimeType: 'image/png', buffer: png });
    await answer(page, 'Join', 45); // (the company list the link names: taken) ((beta 7.28) up to 45 s: the picture's QR code read with jsQR, slow on a busy machine; the full regression's run timed out at 15 s)
    await until(page, () => !document.getElementById('profile').hidden && !document.getElementById('pfRoleBox').hidden && (window.__polecam.S.joinRole || {}).role === 'fp', null, 30);
    assert.match(await page.textContent('#pfRoleInfo'), /field partner link: you join as a field partner\./);
    assert.ok(await page.evaluate(() => window.__polecam.LOG.all().some((x) => x.e === 'qr.any' && x.d.kind === 'team')));
    // any other text: shown, with Copy
    await closeAll(page);
    const txt = await page.evaluate(() => { const q = window.qrcode(0, 'L'); q.addData('DEMO-TEXT 12345'); q.make(); const n = q.getModuleCount(), c = 8, m = 4, cv = document.createElement('canvas'); cv.width = cv.height = (n + 2 * m) * c; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + m) * c, (r + m) * c, c, c); return cv.toDataURL('image/png').split(',')[1]; });
    await page.evaluate(() => document.getElementById('settingsBtn').click()); await page.waitForTimeout(400);
    await page.click('#setScanQr'); await until(page, () => !document.getElementById('qrScan').hidden, null, 10);
    await page.setInputFiles('#qrPickInput', { name: 'text.png', mimeType: 'image/png', buffer: Buffer.from(txt, 'base64') });
    await until(page, () => !document.getElementById('askBox').hidden, null, 15);
    assert.deepEqual(await page.evaluate(() => ({ t: document.getElementById('askTitle').textContent, x: document.getElementById('askText').textContent, b: [...document.querySelectorAll('#askBox .row button')].map((b) => b.textContent) })), { t: 'QR code', x: 'DEMO-TEXT 12345', b: ['Close', 'Copy'] });
    await answer(page, 'Copy');
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'DEMO-TEXT 12345');
    // an inspector's approval QR code with no completed task on this phone: said (it is recorded on a completed task)
    const ap = await page.evaluate(() => { const q = window.qrcode(0, 'L'); q.addData('G-eSAA approval:ZGVtbw.ZGVtbw'); q.make(); const n = q.getModuleCount(), c = 8, m = 4, cv = document.createElement('canvas'); cv.width = cv.height = (n + 2 * m) * c; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + m) * c, (r + m) * c, c, c); return cv.toDataURL('image/png').split(',')[1]; });
    await closeAll(page); await page.evaluate(() => document.getElementById('settingsBtn').click()); await page.waitForTimeout(400);
    await page.click('#setScanQr'); await until(page, () => !document.getElementById('qrScan').hidden, null, 10);
    await page.setInputFiles('#qrPickInput', { name: 'approval.png', mimeType: 'image/png', buffer: Buffer.from(ap, 'base64') });
    await until(page, () => !document.getElementById('askBox').hidden, null, 15);
    assert.match(await page.textContent('#askText'), /recorded on a completed task: complete the task first/);
    await answer(page, 'OK');
    assert.ok(await page.evaluate(() => window.__polecam.LOG.all().some((x) => x.e === 'qr.any' && x.d.kind === 'approval')));
    assert.deepEqual(errors, []);
  } finally { await rosa.ctx.close(); }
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
