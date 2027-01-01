/* (B1, the owner's interface review: "Join your company first") A new field user filled the whole profile before finding out the invite QR
   code or link was needed. First use is now two steps: Step 1 of 2 "Join your company" (Scan the invite QR code, Paste the invite link, and
   the new organisation's box), then Step 2 of 2 "Your details" (✓ Joined <company>, or ✓ Invite received). Labels in sentence case; on Save the
   errors are under each field, the first scrolled to; the regions and territories warn under their chips and Save still goes on.
   Run: node --test tests/ui-join-order.spec.cjs (or python3 tests/run_all.py --only ui-join-order).
   - A new phone: step 1 only (the two buttons, the organisation's box; no name field, no Save).
   - '#pfCreateBox summary' then the details, then '#pfCreate': the one who sets up the organisation makes the company list, as before.
   - Another new phone pastes that list's invite for one company: step 2, "✓ Joined" the company, the company not offered as a choice.
   - Save with an empty name: the error under the name, scrolled to and focused, #pfErr says to fix the fields marked in red.
   - No region ticked: the warnings under the chips; Save still goes on (the user is saved).
   - The profile opened later (Settings → You): the one form, no step.
   - A phone opening the invite link itself starts at step 2.
   - A message of the invite, sheet and admin paths still lands in #pfErr (the admin company chosen on a phone without its admin key).
   Every name, number and company is made up. Uses isolated browser contexts and a local HTTP server on a free port; the online sheet is a
   stand-in that answers its companies. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', 'app');
const SHEET = 'https://script.google.com/macros/s/DEMO-JOIN-ORDER-0001/exec';
const ADMIN = { name: 'Ana Reyes', mobile: '09170000009', email: 'ana@demo-telco.example' };
const JUAN = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example' };
const CO_T = 'DEMO TELCO', CO_A = 'DEMO CONTRACTOR';
let server, browser, base, invite = '', listLink = '';
before(async () => {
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
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

/** A new phone (390 x 844, touch), or o.state: what it keeps; o.hash: a link opened. The online sheet: a stand-in with two companies (a
 *  write answered ok, with nothing sent). The website's address (for the links) is a made-up https one. */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { window.POLECAM_SITE = 'https://demo-site.example/polecam/'; });
  await ctx.route('**/*', (r) => {
    const u = r.request().url(); if (u.startsWith(base)) return r.continue();
    if (u.startsWith(SHEET)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify(r.request().method() === 'POST' ? { ok: true } : { ok: true, name: 'Demo sheet', companies: [CO_T, CO_A], admins: [CO_T], tasks: [], packs: [], scope: 'all', strict: false }) });
    return r.abort();
  });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (o.state) { await page.goto(base + 'manifest.json'); await page.evaluate((st) => localStorage.setItem('polecam.settings', JSON.stringify(st)), o.state); }
  await page.goto(base + 'index.html' + (o.hash || ''));
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn'), null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast'); new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  return { ctx, page, errors };
}
async function until(page, fn, arg, s) { for (let i = 0; i < (s || 30) * 5; i++) { if (await page.evaluate(fn, arg)) return; await page.waitForTimeout(200); } throw new Error(`not so after ${s || 30} s: ${fn}`); }
async function answer(page, label) {
  await until(page, () => !document.getElementById('askBox').hidden, null, 15);
  await page.evaluate((l) => { const b = [...document.querySelectorAll('#askBox .row button')].find((x) => x.textContent.trim() === l) || document.querySelector('#askBox .row button.primary'); b.click(); }, label); await page.waitForTimeout(300);
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(400); } };
/** What the profile shows: the step line, the joined line, which parts are on the screen, the labels and the errors. */
const view = (page) => page.evaluate(() => {
  const on = (id) => { const e = document.getElementById(id); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const txt = (id) => (on(id) ? document.getElementById(id).textContent.trim() : '');
  return { open: !document.getElementById('profile').hidden, step: txt('pfStep'), joined: txt('pfJoined'), name: on('pfName'), mobile: on('pfMobile'), email: on('pfEmail'), save: on('pfSave'),
    scan: txt('pfScan'), paste: txt('pfPaste'), line: txt('pfJoinText'), create: on('pfCreateBox'), company: on('pfCompany'), keyBox: on('pfKeyBox'),
    labels: [...document.querySelectorAll('#profile label.field, #profile .field > .lbl')].filter((l) => l.getClientRects().length).map((l) => (l.matches('label') ? l.firstChild.textContent || l.firstElementChild.textContent : l.textContent).trim()),
    errs: Object.fromEntries(['pfNameErr', 'pfMobileErr', 'pfEmailErr', 'pfRegionsWarn', 'pfTerrsWarn'].map((id) => [id, txt(id)])), pfErr: txt('pfErr') };
});

test('a new phone: step 1 only (the two buttons, the new organisation\'s box); that box then the details make the company list', async () => {
  const { ctx, page, errors } = await open();
  try {
    await until(page, () => !document.getElementById('profile').hidden, null, 20);
    const v = await view(page);
    assert.equal(v.step, 'Step 1 of 2 · Join your company');
    assert.equal(v.scan, 'Scan the invite QR code'); assert.equal(v.paste, 'Paste the invite link');
    assert.equal(v.line, 'Opening the invite link on this phone joins you with nothing to scan.');
    assert.equal(v.create, true, 'the new organisation\'s box under them');
    assert.equal(v.name, false, 'no name field on step 1'); assert.equal(v.mobile, false); assert.equal(v.email, false); assert.equal(v.save, false, 'no Save on step 1');
    // the one who sets up the organisation: its box first, then the details (sentence case), then Create
    await page.click('#pfCreateBox summary');
    await until(page, () => document.getElementById('pfName').getClientRects().length > 0, null, 5);
    const v2 = await view(page);
    assert.equal(v2.step, '', 'no step: the one form, as before');
    for (const l of ['Full name', 'Mobile number', 'Email', 'Company ID no. (optional)', 'Your regions', 'Your territories']) assert.ok(v2.labels.includes(l), `${l} in sentence case: ${v2.labels}`);
    await page.click('#pfCreate'); await page.waitForTimeout(300);
    assert.equal((await view(page)).errs.pfNameErr, 'Enter your full name, e.g. Juan Dela Cruz.', 'Create with no name: the error under the name');
    await page.fill('#pfName', ADMIN.name); await page.fill('#pfMobile', ADMIN.mobile); await page.fill('#pfEmail', ADMIN.email);
    assert.equal((await view(page)).errs.pfNameErr, '', 'typing clears it');
    await page.click('#pfCreate'); await page.waitForTimeout(400);
    await page.fill('#admPin', '1234'); await page.fill('#admPin2', '1234'); await page.click('#admUnlock'); await page.waitForTimeout(700);
    await page.fill('#admName', 'DEMO TELCO list');
    await page.evaluate((url) => { document.getElementById('admUrl').value = url; document.getElementById('admReadKey').value = 'READ-KEY-DEMO'; document.getElementById('admCoRefresh').click(); }, SHEET);
    await until(page, () => document.querySelectorAll('#admCos span').length >= 2, null, 20);
    await page.selectOption('#admOwner', CO_T);
    await page.evaluate(() => document.getElementById('admSave').click());
    await until(page, () => !document.getElementById('askBox').hidden || !document.getElementById('qrShow').hidden, null, 20);
    for (let i = 0; i < 4; i++) {
      if (await page.evaluate(() => !document.getElementById('qrShow').hidden)) { listLink = listLink || await page.evaluate(() => window.__polecam.lastQrLink || window.__polecam.lastQr); await page.click('#qrClose'); await page.waitForTimeout(300); }
      else if (await page.evaluate(() => !document.getElementById('askBox').hidden)) await answer(page, 'OK');
      else break;
    }
    await until(page, () => !document.getElementById('profile').hidden && document.getElementById('pfCompany').options.length > 1, null, 20);
    await page.selectOption('#pfCompany', CO_A); await page.click('#pfSave');
    await until(page, () => { const S = window.__polecam.S; return !!(S.team && S.team.rev === 1 && S.user && S.user.company === 'DEMO CONTRACTOR'); }, null, 20);
    // an invite for one company (Settings → Share the company list → that company)
    await closeAll(page); await page.click('#settingsBtn'); await page.waitForTimeout(400);
    await page.evaluate(() => document.getElementById('teamShare').click());
    await until(page, () => !document.getElementById('pickMBox').hidden, null, 10);
    await page.evaluate((co) => { const c = [...document.querySelectorAll('#pickMList input')].find((x) => x.value === co); c.checked = true; document.getElementById('pickMYes').click(); }, CO_A);
    await until(page, () => !document.getElementById('qrShow').hidden, null, 10);
    invite = await page.evaluate(() => window.__polecam.lastQrLink || window.__polecam.lastQr);
    assert.match(invite, /#.*&co=DEMO%20CONTRACTOR/, 'an invite naming the company');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the invite pasted on step 1: step 2 says ✓ Joined; an empty name\'s error under it; no region: a warning, Save goes on; later the one form', async () => {
  assert.ok(invite, 'the invite was made');
  const { ctx, page, errors } = await open();
  try {
    await until(page, () => !document.getElementById('profile').hidden && document.getElementById('pfPaste').getClientRects().length > 0, null, 20);
    await page.evaluate(() => { try { navigator.clipboard.readText = () => Promise.reject(new Error('no')); } catch (e) { /* none */ } });
    await page.click('#pfPaste'); await until(page, () => !document.getElementById('promptBox').hidden, null, 10);
    await page.fill('#promptInput', invite); await page.click('#promptYes'); await page.waitForTimeout(900);
    for (let i = 0; i < 3 && await page.evaluate(() => !document.getElementById('askBox').hidden); i++) await answer(page, 'Use this list');
    await until(page, () => document.getElementById('pfName').getClientRects().length > 0, null, 20);
    const v = await view(page);
    assert.equal(v.step, 'Step 2 of 2 · Your details'); assert.equal(v.joined, `✓ Joined ${CO_A}`);
    assert.equal(v.company, false, 'the company is not a choice: the line above names it'); assert.equal(v.save, true);
    assert.equal(v.errs.pfRegionsWarn, 'Tick at least one region, or no project is listed for you.'); assert.equal(v.errs.pfTerrsWarn, 'Tick at least one territory.');
    // Save with the name empty: under the name, the first field with an error scrolled to and focused
    await page.fill('#pfMobile', JUAN.mobile); await page.fill('#pfEmail', 'not-an-email');
    await page.evaluate(() => { document.querySelector('#profile .body').scrollTop = 99999; });
    await page.click('#pfSave'); await page.waitForTimeout(500);
    const e1 = await view(page);
    assert.equal(e1.errs.pfNameErr, 'Enter your full name, e.g. Juan Dela Cruz.'); assert.equal(e1.errs.pfEmailErr, 'Enter your email, e.g. name@company.com.'); assert.equal(e1.errs.pfMobileErr, '');
    assert.equal(e1.pfErr, 'Fix the fields marked in red.');
    const seen = await page.evaluate(() => { const r = document.getElementById('pfName').getBoundingClientRect(), b = document.querySelector('#profile .body').getBoundingClientRect(); return { inView: r.top >= b.top - 1 && r.bottom <= b.bottom + 1, focus: document.activeElement && document.activeElement.id, red: document.getElementById('pfName').closest('.field').classList.contains('invalid') }; });
    assert.deepEqual(seen, { inView: true, focus: 'pfName', red: true }, 'the name field scrolled to, focused and marked');
    assert.equal(await page.evaluate(() => window.__polecam.S.user), null, 'nothing saved');
    await page.fill('#pfMobile', ''); await page.click('#pfSave'); await page.waitForTimeout(300);
    assert.equal((await view(page)).errs.pfMobileErr, 'Enter your mobile number, e.g. 0917 123 4567.');
    // fixed; no region or territory ticked: Save goes on
    await page.fill('#pfName', JUAN.name); await page.fill('#pfMobile', JUAN.mobile); await page.fill('#pfEmail', JUAN.email);
    await page.click('#pfSave');
    await until(page, () => { const S = window.__polecam.S; return !!(S.user && S.user.company === 'DEMO CONTRACTOR') && document.getElementById('profile').hidden; }, null, 20);
    assert.ok((await page.evaluate(() => window.__toasts.join(' | '))).includes('No region or territory ticked'), 'the toast says it too');
    // later, from Settings: the one form, with no step
    await closeAll(page); await page.click('#settingsBtn'); await page.waitForTimeout(400); await page.click('#editMe'); await page.waitForTimeout(500);
    const v3 = await view(page);
    assert.equal(v3.open, true); assert.equal(v3.step, '', 'no step'); assert.equal(v3.joined, ''); assert.equal(v3.name, true); assert.equal(v3.save, true);
    assert.equal(await page.evaluate(() => document.getElementById('profile').classList.contains('pf-s1')), false);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the invite link opened on a new phone starts at step 2; the admin company\'s message still lands in #pfErr', async () => {
  assert.ok(listLink, 'the list\'s join link was shown');
  const a = await open({ hash: invite.slice(invite.indexOf('#')) });
  try {
    for (let i = 0; i < 3 && await a.page.evaluate(() => !document.getElementById('askBox').hidden); i++) await answer(a.page, 'Use this list');
    await until(a.page, () => !document.getElementById('profile').hidden && document.getElementById('pfName').getClientRects().length > 0, null, 20);
    const v = await view(a.page);
    assert.equal(v.step, 'Step 2 of 2 · Your details'); assert.equal(v.joined, `✓ Joined ${CO_A}`); assert.equal(v.scan, '', 'no step 1');
    assert.deepEqual(a.errors, []);
  } finally { await a.ctx.close(); }
  // the list's own join link (no company named): step 2, the company chosen; the admin company: the online sheet's answer in #pfErr
  const b = await open({ hash: listLink.slice(listLink.indexOf('#')) });
  try {
    for (let i = 0; i < 3 && await b.page.evaluate(() => !document.getElementById('askBox').hidden); i++) await answer(b.page, 'Use this list');
    await until(b.page, () => !document.getElementById('profile').hidden && document.getElementById('pfCompany').getClientRects().length > 0 && document.getElementById('pfCompany').options.length > 1, null, 20);
    const v = await view(b.page);
    assert.equal(v.step, 'Step 2 of 2 · Your details'); assert.equal(v.joined, '✓ Invite received'); assert.equal(v.company, true, 'a real choice: the company list');
    await b.page.fill('#pfName', ADMIN.name + ' Two'); await b.page.fill('#pfMobile', '09170000010'); await b.page.fill('#pfEmail', 'two@demo-telco.example');
    await b.page.selectOption('#pfCompany', CO_T); await b.page.click('#pfSave');
    await until(b.page, () => !document.getElementById('pfErr').hidden && /admin key/.test(document.getElementById('pfErr').textContent), null, 20);
    const e = await view(b.page);
    assert.match(e.pfErr, /^This phone does not have the admin key of “DEMO TELCO list”/, 'the admin company\'s answer, in #pfErr as before');
    assert.deepEqual(e.errs, { pfNameErr: '', pfMobileErr: '', pfEmailErr: '', pfRegionsWarn: 'Tick at least one region, or no project is listed for you.', pfTerrsWarn: 'Tick at least one territory.' }, 'no field error');
    assert.deepEqual(b.errors, []);
  } finally { await b.ctx.close(); }
});
