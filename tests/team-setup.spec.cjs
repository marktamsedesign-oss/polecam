/* (beta 7.24, team setup) The owner: "can you make team mailbox setup more simple?": "allow the app to verify the email without the code being
   sent", "the app can generate a link for field partner different from the coordinator so that a link from coordinator can select either
   coordinator or field partner while link for field partner only automatically select field partner. First company user will be the company
   Coordinator. Allow the Globe as supper admin, replacing the coordinator as necessary via the googlesheet", and "allow coordinator to act as
   the admin of their team, giving them access/permission to features as deem needed". Run: node --test tests/team-setup.spec.cjs (or python3
   tests/run_all.py --only team-setup).
   The online sheet is the real sheet script (tests/regression/v243/sheet/PoleCam-online-sheet_v2.43.8.gs) on the in-memory spreadsheet of
   regression/v243/e2e/sheet_env.js, answering the requests to its web-app address (routed here). Google is never called: Google Identity Services
   (accounts.google.com/gsi/client) is a stand-in script whose button signs in with a made-up ID token carrying the page's nonce, and the sheet's
   tokeninfo request is answered by a stand-in that reads it. Every name, email and key is made up.
   - The admin phone: Administration → Online Google Sheet → the Google sign-in Client ID saved in the sheet; Team coordinators → the companies:
     a Coordinator link and a Field partner link of DEMO CONTRACTOR (invites of the sheet with their role).
   - Juan opens the Coordinator link on a new phone: Your details ask Coordinator or Field partner; Save (the company key from the sheet);
     Settings → Team → Sign in with Google: the sign-in page opens in the browser (a new tab here) with the nonce, the sheet and the Client ID;
     Google's button (the stand-in) → the page says Done; the app, polling the sheet, is confirmed: the company's first user and a Coordinator
     link: its Coordinator, approved, named in CompanyKeys → Coordinator. No email sent.
   - Pedro opens the Field partner link: Your details say field partner (no choice); signed in with Google (the page's Google account is another
     email than his details: he is asked, and his email becomes Google's): a Field Partner.
   - Juan's team page (a coordinator): Pedro asks to join his team (the Field partner link): Accept; his company's users with a chip per feature; Plan drawing for Pedro: written to the sheet (Set by Juan);
     Pedro's phone follows at its next sync. The admin's "Coordinators may give" without Plan drawing: Juan's chip for others disabled, Pedro's
     Yes counts as No at his next sync.
   - The admin replaces the coordinator (Administration → Replace): Pedro is the coordinator, Juan a field partner in his team.
   - The emailed code stays where the sheet has no Client ID.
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
const CID = '123456789012-demoteamsetupclientid0000000.apps.googleusercontent.com';
const ADMIN = { name: 'Ana Reyes', mobile: '09170000009', email: 'ana@demo-telco.example' };
const JUAN = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example' };
const PEDRO = { name: 'Pedro Santos', mobile: '09170000002', email: 'pedro@demo-contractor.example' };
const PEDRO_G = 'pedro.santos@demo-contractor.example'; // (the Google account Pedro signs in with: another email than his details)
const CO_A = 'DEMO CONTRACTOR', KEY_A = 'DMCA-7KQ4-MX2P', CO_T = 'DEMO TELCO', KEY_T = 'TLCO-3XYZ-8PQR';
const SHOTS = process.env.SHOTS || '';

/* the online sheet: the real script on its stand-in; Google's tokeninfo: a stand-in reading the made-up token */
const gs = env.load(env.NEW_GS);
const tab = (n) => env.world.ss.getSheetByName(n);
const header = (n) => tab(n).getRange(1, 1, 1, tab(n).getLastColumn()).getValues()[0];
const rowsOf = (n) => { const sh = tab(n); if (!sh || sh.getLastRow() < 2) return []; const h = header(n); return sh.getRange(2, 1, sh.getLastRow() - 1, h.length).getValues().map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
const teamRow = (e) => rowsOf('Team').find((r) => String(r.Email).toLowerCase() === e) || null;
const permRow = (e) => rowsOf('User permissions').find((r) => String(r.Email).toLowerCase() === e) || null;
const setting = (k) => { const st = tab('Settings'), r = st.getRange(1, 1, st.getLastRow(), 2).getValues().find((x) => x[0] === k); return r ? r[1] : undefined; };
const setSetting = (k, v) => { const st = tab('Settings'), L = st.getRange(1, 1, st.getLastRow(), 2).getValues(), i = L.findIndex((x) => x[0] === k); assert.ok(i > 0, k); st.getRange(i + 1, 2).setValue(v); };
const tokenInfo = [];
env.world.urlFetch = (u, o) => {
  const resp = (code, text) => ({ getResponseCode: () => code, getContentText: () => text, getHeaders: () => ({}) });
  const m = /^https:\/\/oauth2\.googleapis\.com\/tokeninfo\?id_token=([^&]+)$/.exec(u);
  if (!m || !(o && o.muteHttpExceptions)) return resp(404, 'Not Found');
  const c = JSON.parse(Buffer.from(decodeURIComponent(m[1]).split('.')[1], 'base64').toString('utf8'));
  tokenInfo.push(c); return resp(200, JSON.stringify(Object.fromEntries(Object.entries(c).map(([k, v]) => [k, String(v)]))));
};
/* Google Identity Services, a stand-in: initialize keeps the options; the button signs in with a made-up ID token holding the page's nonce, for
   the account window.__gisEmail (else the login hint) */
const GIS = `(function () { var o0 = null, enc = function (x) { return btoa(JSON.stringify(x)).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, ''); };
  window.google = { accounts: { id: { initialize: function (o) { o0 = o; window.__gis = { client_id: o.client_id, nonce: o.nonce, hint: o.login_hint || '' }; }, prompt: function () {},
    renderButton: function (el) { var b = document.createElement('button'); b.id = 'gisBtn'; b.type = 'button'; b.textContent = 'Sign in with Google'; b.style.cssText = 'font:600 15px system-ui;padding:11px 22px;border-radius:999px;border:0;background:#1a73e8;color:#fff';
      b.onclick = function () { var now = Math.floor(Date.now() / 1000), email = window.__gisEmail || o0.login_hint;
        o0.callback({ credential: enc({ alg: 'RS256', kid: 'demo' }) + '.' + enc({ iss: 'https://accounts.google.com', aud: o0.client_id, azp: o0.client_id, sub: '1001', email: email, email_verified: true, nonce: o0.nonce, name: 'Demo User', iat: now, exp: now + 3600 }) + '.ZGVtby1zaWduYXR1cmU' }); };
      el.appendChild(b); } } } }; })();`;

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

/** A phone (390 x 844, touch). o.state: what the app keeps (null: a new phone); o.hash: a link opened. The online sheet and Google's sign-in
 *  script answered by their stand-ins; every other host refused. The website's address (for the links) is a made-up https one. */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { window.POLECAM_SITE = 'https://demo-site.example/polecam/'; });
  await ctx.route('**/*', async (r) => {
    const u = r.request().url(); if (u.startsWith(base)) return r.continue();
    if (u === 'https://accounts.google.com/gsi/client') return r.fulfill({ status: 200, contentType: 'application/javascript', body: GIS });
    if (u.startsWith(SHEET)) {
      const q = Object.fromEntries(new URL(u).searchParams), post = r.request().method() === 'POST', b = post ? r.request().postData() || '' : '';
      const out = post ? gs.doPost({ postData: { contents: b } }) : gs.doGet({ parameter: q });
      sheetLog.push(post ? { post: (() => { try { return JSON.parse(b).action; } catch (e) { return '?'; } })() } : { get: q.email || '', gs: q.gs || '' });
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
/** Sign in with Google from the app: the page opened in a new tab (the phone's browser), Google's button (the stand-in), Done; the app confirmed. */
async function googleSignIn(p, googleEmail, shot1, shot0) {
  const [sp] = await Promise.all([p.ctx.waitForEvent('page', { timeout: 20000 }), p.page.click('#tmGoogle')]);
  const errs = []; sp.on('pageerror', (e) => errs.push(e.message));
  await sp.waitForLoadState('domcontentloaded');
  await sp.waitForSelector('#gisBtn', { timeout: 20000 });
  const gis = await sp.evaluate(() => window.__gis), url = sp.url();
  if (googleEmail) await sp.evaluate((e) => { window.__gisEmail = e; }, googleEmail);
  if (shot0) await shot(sp, shot0);
  await sp.click('#gisBtn');
  await sp.waitForFunction(() => /^Done:/.test(document.getElementById('state').textContent), null, { timeout: 20000 });
  const done = await sp.evaluate(() => ({ state: document.getElementById('state').textContent, next: document.getElementById('next').textContent, warn: document.getElementById('warn').hidden, sideways: document.scrollingElement.scrollWidth > innerWidth + 1 }));
  if (shot1) await shot(sp, shot1);
  await sp.close().catch(() => {});
  await p.page.bringToFront();
  return { gis, url, done, errs };
}

test('the admin phone: the list, the Google sign-in Client ID in the sheet, a Coordinator link and a Field partner link of a company', async () => {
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
  // Administration → Online Google Sheet: the Client ID (a wrong one refused), saved in the sheet's Settings
  await openAdmin(page); await section(page, 'admGsi');
  assert.equal(await page.evaluate(() => document.getElementById('admGsi').value), '', 'no Client ID yet');
  await page.fill('#admGsi', 'not-a-client-id'); await page.click('#admGsiSave'); await page.waitForTimeout(300);
  assert.match(await page.textContent('#admGsiOut'), /not a Client ID/);
  assert.equal(setting('Google sign-in Client ID'), '', 'nothing written');
  await page.fill('#admGsi', CID); await page.click('#admGsiSave'); await page.waitForTimeout(600);
  assert.equal(setting('Google sign-in Client ID'), CID, 'Settings → Google sign-in Client ID written');
  assert.match(await page.textContent('#admGsiOut'), /^Saved/);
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

test('Juan opens the Coordinator link: chooses Coordinator; Sign in with Google in the browser: the company\'s first user is its Coordinator', async () => {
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
  const t0 = await team(page);
  assert.equal(t0.gsi, CID, 'the sheet\'s Client ID, from the sync (gs=1)'); assert.match(t0.page, /\/vendor\/signin\/signin\.html$/); assert.equal(t0.join.code.length >= 8, true);
  await openTeam(page);
  const ui = await page.evaluate(() => ({ g: !document.getElementById('tmGsiRow').hidden, code: !document.getElementById('tmCodeRow').hidden, info: document.getElementById('tmMailInfo').textContent }));
  assert.equal(ui.g, true, 'Sign in with Google offered'); assert.equal(ui.code, false, 'no code row (Email me a code instead is there)');
  assert.match(ui.info, /sign in with your Google account \(no code is emailed\).*You join as a coordinator/);
  const mails = env.world.mail.length;
  const r = await googleSignIn(juan, null, 'team-setup-3-google-page-done.png', 'team-setup-2-google-page.png');
  assert.equal(r.gis.client_id, CID, 'the page uses the sheet\'s Client ID'); assert.equal(r.gis.hint, JUAN.email, 'the email as the login hint');
  assert.match(r.gis.nonce, /^[A-Za-z0-9_-]{32}$/, 'a one-time nonce');
  assert.ok(r.url.startsWith(base + 'vendor/signin/signin.html'), r.url);
  assert.match(r.done.state, /^Done: juan@demo-contractor\.example is confirmed\.$/); assert.equal(r.done.warn, true); assert.equal(r.done.sideways, false); assert.deepEqual(r.errs, []);
  assert.equal(tokenInfo.length, 1, 'the sheet asked Google (the stand-in) once'); assert.equal(tokenInfo[0].nonce, r.gis.nonce);
  await until(page, () => { const t = window.__polecam.team(); return !!(t.me && t.me.tok); }, null, 30);
  const t1 = await team(page);
  assert.equal(t1.me.e, JUAN.email); assert.equal(t1.me.via, 'google'); assert.equal(t1.join, null, 'the link\'s role used once'); assert.equal(t1.wait, null);
  assert.equal(env.world.mail.length, mails, 'no email sent');
  await until(page, () => { const t = window.__polecam.team(); return !!(t.snap && t.snap.me && t.snap.me.role === 'Coordinator'); }, null, 20);
  const J = teamRow(JUAN.email);
  assert.equal(J.Role, 'Coordinator'); assert.equal(J['Approved (Yes / No)'], 'Yes'); assert.equal(J.Name, JUAN.name);
  assert.equal(rowsOf('CompanyKeys').find((x) => x.Company === CO_A)['Coordinator (email)'], JUAN.email, 'named in CompanyKeys → Coordinator');
  const v = await page.evaluate(() => ({ state: document.getElementById('tmMailState').textContent, info: document.getElementById('tmMailInfo').textContent, role: [...document.querySelectorAll('#tmRole .chip[aria-pressed=true]')].map((b) => b.dataset.v), co: !document.getElementById('tmCo').hidden }));
  assert.equal(v.state, `Confirmed: ${JUAN.email}`); assert.match(v.info, /Confirmed with Google/); assert.deepEqual(v.role, ['Coordinator']); assert.equal(v.co, true);
  assert.ok((await toasts(page)).some((t) => /Email confirmed with Google/.test(t)));
  assert.equal(await sideways(page), false);
  await shot(page, 'team-setup-4-team-confirmed.png');
  assert.deepEqual(errors, []);
});

test('Pedro opens the Field partner link: no choice; signed in with Google as another email (asked): a field partner', async () => {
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
  // the Google account is pedro.santos@…: the app asks, then uses it
  const [sp] = await Promise.all([pedro.ctx.waitForEvent('page', { timeout: 20000 }), page.click('#tmGoogle')]);
  await sp.waitForSelector('#gisBtn', { timeout: 20000 }); await sp.evaluate((e) => { window.__gisEmail = e; }, PEDRO_G); await sp.click('#gisBtn');
  await sp.waitForFunction(() => /^Done:/.test(document.getElementById('state').textContent), null, { timeout: 20000 });
  assert.match(await sp.textContent('#next'), /uses pedro\.santos@demo-contractor\.example \(the email in your details was pedro@demo-contractor\.example\)/);
  await sp.close(); await page.bringToFront();
  await until(page, () => !document.getElementById('askBox').hidden && /^Use pedro\.santos@/.test(document.getElementById('askTitle').textContent), null, 30);
  await answer(page, `Use ${PEDRO_G}`);
  await until(page, () => { const t = window.__polecam.team(); return !!(t.me && t.me.tok && t.snap && t.snap.me); }, null, 30);
  const t = await team(page);
  assert.equal(t.me.e, PEDRO_G); assert.equal(await page.evaluate(() => window.__polecam.S.user.email), PEDRO_G, 'his email is Google\'s now');
  assert.equal(t.snap.me.role, 'Field Partner'); assert.equal(teamRow(PEDRO_G).Role, 'Field Partner');
  assert.equal(rowsOf('CompanyKeys').find((x) => x.Company === CO_A)['Coordinator (email)'], JUAN.email, 'Juan stays the coordinator');
  assert.deepEqual(errors, []);
});

test('Juan, the coordinator: his company\'s users and their features; within what the admin allows; Pedro\'s phone follows', async () => {
  assert.ok(juan && pedro);
  setSetting('User permissions', 'Yes');
  const { page, errors } = juan;
  await openTeam(page);
  // Pedro (the Field partner link) asks to join the team of the company's coordinator: Juan accepts
  await until(page, () => !!document.querySelector('#tmMemList [data-accept="pedro.santos@demo-contractor.example"]'), null, 20);
  await page.click(`#tmMemList [data-accept="${PEDRO_G}"]`);
  await until(page, () => { const t = window.__polecam.team(); return !!(t.snap && t.snap.members.some((m) => m.email === 'pedro.santos@demo-contractor.example' && m.status === 'in')); }, null, 20);
  await until(page, () => !document.getElementById('tmPermBox').hidden && !!document.querySelector(`#tmPermList [data-e="pedro.santos@demo-contractor.example"]`), null, 20);
  const card = (e) => page.evaluate((x) => { const c = document.querySelector(`#tmPermList [data-e="${x}"]`); return c ? { line: c.querySelector('small').textContent, on: [...c.querySelectorAll('[data-tpf]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.tpf), off: [...c.querySelectorAll('[data-tpf]:disabled')].map((b) => b.dataset.tpf), n: c.querySelectorAll('[data-tpf]').length } : null; }, e);
  const c0 = await card(PEDRO_G);
  assert.deepEqual({ on: c0.on, off: c0.off, n: c0.n }, { on: ['kmz'], off: [], n: 6 }, JSON.stringify(c0));
  assert.match(c0.line, /^Field Partner/);
  assert.equal(await page.evaluate(() => !!document.querySelector('#tmPermList [data-e="juan@demo-contractor.example"]')), false, 'not his own row');
  assert.match(await page.textContent('#tmPermInfo'), /^Each phone follows what you set here at its next sync\. Survey is always allowed\.$/);
  await page.click(`#tmPermList [data-e="${PEDRO_G}"] [data-tpf="plan"]`);
  await until(page, () => { const c = document.querySelector('#tmPermList [data-e="pedro.santos@demo-contractor.example"] [data-tpf="plan"]'); return c && c.getAttribute('aria-pressed') === 'true'; }, null, 20);
  const P = permRow(PEDRO_G);
  assert.equal(P['Plan drawing'], 'Yes'); assert.equal(P['KMZ export'], 'Yes'); assert.equal(P['Other exports'], 'No'); assert.equal(P['Set by'], JUAN.email); assert.equal(P.Company, CO_A);
  if (SHOTS) { await page.evaluate(() => document.getElementById('tmPermBox').scrollIntoView({ block: 'start' })); await page.waitForTimeout(200); await shot(page, 'team-setup-5-coordinator-features.png'); }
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
  if (SHOTS) { await ap.evaluate(() => document.getElementById('admTeamCos').scrollIntoView({ block: 'start' })); await ap.waitForTimeout(200); await shot(ap, 'team-setup-6-admin-companies.png'); }
  await pedro.page.evaluate(() => window.__polecam.cloudSync(true)); await pedro.page.waitForTimeout(600);
  p = await pedro.page.evaluate(() => window.__polecam.perm());
  assert.equal(p.ok.plan, false, 'the coordinator\'s Yes counts as No once the admin does not allow it');
  await page.click('#tmRefresh'); await page.waitForTimeout(1200);
  const c1 = await card(PEDRO_G);
  assert.deepEqual(c1.on, ['kmz', 'plan'], 'shown as he set it'); assert.deepEqual(c1.off, [], 'his Plan drawing may still be taken away');
  assert.match(await page.textContent('#tmPermInfo'), /Your admin does not allow your company: Plan drawing\./);
  // his own Field partner link: who joins with it is in his team at once
  await page.click('#tmInviteFp');
  await until(page, () => !document.getElementById('qrShow').hidden && /Field partner link/.test(document.getElementById('qrTitle').textContent) && /in your team at once/.test(document.getElementById('qrText').textContent), null, 20);
  assert.ok(rowsOf('Invites').some((x) => x['Role (Coordinator / Field partner)'] === `Field partner (team of ${JUAN.email})` && /· key:/.test(x['Made by'])), 'the sheet\'s invite: Field partner (team of Juan)');
  await shot(page, 'team-setup-5b-coordinator-field-partner-link.png');
  await closeAll(page);
  assert.deepEqual(errors, []); assert.deepEqual(pedro.errors, []); assert.deepEqual(admin.errors, []);
});

test('the admin replaces the coordinator (Administration → Replace): Pedro is the coordinator, Juan a field partner in his team', async () => {
  const ap = admin.page;
  await closeAll(ap); await openAdmin(ap); await section(ap, 'admTeamBox'); await ap.click('#admTeamLoad'); await until(ap, () => /coordinator: Juan Dela Cruz/.test((document.querySelector('#admTeamCos small') || {}).textContent || ''), null, 20);
  await ap.click(`#admTeamCos [data-co="${CO_A}"] [data-rep]`);
  await until(ap, () => !document.getElementById('pickBox').hidden, null, 10);
  const opts = await ap.evaluate(() => [...document.querySelectorAll('#pickSel option')].map((o) => o.value));
  assert.deepEqual(opts, [PEDRO_G, '__type'], 'the company\'s other people, or someone else');
  await ap.selectOption('#pickSel', PEDRO_G); await ap.click('#pickYes');
  await until(ap, () => /coordinator: Pedro Santos/.test((document.querySelector('#admTeamCos small') || {}).textContent || ''), null, 20);
  assert.equal(teamRow(PEDRO_G).Role, 'Coordinator'); assert.equal(teamRow(PEDRO_G)['Approved (Yes / No)'], 'Yes');
  assert.equal(teamRow(JUAN.email).Role, 'Field Partner');
  assert.ok(rowsOf('TeamLinks').some((x) => x['Coordinator email'] === PEDRO_G && x['Member email'] === JUAN.email && x.Status === 'in'), 'Juan in Pedro\'s team');
  assert.equal(rowsOf('CompanyKeys').find((x) => x.Company === CO_A)['Coordinator (email)'], PEDRO_G);
  if (SHOTS) { await ap.evaluate(() => document.getElementById('admTeamCos').scrollIntoView({ block: 'start' })); await ap.waitForTimeout(200); await shot(ap, 'team-setup-7-coordinator-replaced.png'); }
  await openTeam(juan.page);
  await until(juan.page, () => { const t = window.__polecam.team(); return !!(t.snap && t.snap.me && t.snap.me.role === 'Field Partner'); }, null, 20);
  assert.equal(await juan.page.evaluate(() => document.getElementById('tmPermBox').hidden), true, 'no longer a coordinator: no features to set');
  assert.deepEqual(admin.errors, []); assert.deepEqual(juan.errors, []);
});

test('no Client ID in the sheet: the emailed code, as before', async () => {
  setSetting('Google sign-in Client ID', '');
  const { page, errors } = pedro;
  await page.evaluate(() => { const S = window.__polecam.S; S.teamMe = null; window.__polecam.persist(); });
  await page.evaluate(() => window.__polecam.cloudSync(true)); await page.waitForTimeout(600);
  assert.equal((await team(page)).gsi, '', 'no Client ID');
  await openTeam(page);
  const ui = await page.evaluate(() => ({ g: !document.getElementById('tmGsiRow').hidden, code: !document.getElementById('tmCodeRow').hidden, send: document.getElementById('tmSend').textContent }));
  assert.deepEqual(ui, { g: false, code: true, send: 'Send me a code' });
  assert.deepEqual(errors, []);
});
