/* Regression test. What the user saw (Found: 2026-12-15 (second interface review)): six kinds of join link (the plain #j= link that never ends, the
   sheet-kept #i= invite, the company-key ci= invite that never ends, and older tails); "Invite a coworker" showed only in some setups and a user
   of a list without company keys got "No invite made"; an invite could only be stopped in the sheet's Invites tab, nobody in the app could see
   who joined, and the joining phone was not told which company it was joining, or who invited it, before it asked for details.
   Fixed in: Beta 7.59 / 2.45.60 (with the online sheet script v2.43.10): one kind of invite, the one the sheet keeps (its short #i= link and QR
   code, no co=, cos=, iv=, ke= or ci= in it), for one company, working 1, 7 or 30 days (7 chosen), at most 50 people. Every user invites to
   their own company (Invite a coworker); an admin to any company of the list, Admin staff or Any vendor (Admin settings › People and invites ›
   Invite people), and only the Admin staff invite carries the admin key. The QR screen says until when it works and how many joined, with
   Stop this invite; People and invites lists the open invites (Stop) and who joined lately; a user sees their own open invites. The joining
   phone shows "You're joining <company>" and "Invited by <name>" before any form ("This isn't my company" saves nothing); a stopped invite
   says so. Links people already have (#j=, ci=…) still join; with an older script (v2.43.9) the invites are made as in 7.57 and People and
   invites says to update the script.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, email and place is made up.
   Run: node --test tests/regression/invite-one-kind.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const crypto = require('node:crypto');
const R = require('./_app.cjs');
const H = require('../tpl-admin.cjs');

const SH = H.sheet(path.join(__dirname, 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.10.gs'));
const SITE = 'https://example.test/g/', DEP = 'DEMO-TEMPLATES-SHEET-0001';
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const ROSA = { name: 'Rosa Demo', mobile: '09170000005', email: 'rosa@demo-contractor.example' };
let env, ADMIN = null, juanLink = '', stoppedLink = '';
before(async () => { env = await R.start(); ADMIN = await H.makeAdmin(env.browser, env.base, SH); });
after(async () => { if (env) await env.stop(); });

const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const hidden = (page, id) => page.evaluate((x) => { const e = document.getElementById(x); return !e || !e.getClientRects().length || !!e.closest('[hidden]'); }, id);
const toastSeen = (page, re) => page.evaluate((s) => (window.__toasts || []).some((t) => new RegExp(s).test(t)), re.source);
/** A phone of the made-up list (state: what it keeps), its website address set, its first read of the sheet done. */
async function phone(state, o) {
  const p = await H.open(env.browser, env.base, { state: { sampleDone: true, saveCheck: false, ...state }, sheet: SH });
  if (o && o.route) await o.route(p.ctx);
  await p.page.evaluate((s) => { window.POLECAM_SITE = s; }, SITE);
  if (state.team) { await p.page.evaluate(() => window.__polecam.cloudSync(true)).catch(() => {}); await H.until(p.page, () => !!(window.__polecam.S.cloud && window.__polecam.S.cloud.sv), null, 20); }
  return p;
}
/** A new phone opens a link (as the camera or a tap does). */
async function openLink(page, link) {
  if (!page.__toastsAtStart) { page.__toastsAtStart = true; await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { window.__toasts = []; const t = document.getElementById('toast'); if (t) new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); })); } // (the toasts from the start)
  await page.goto(`${env.base}index.html?l=${Date.now()}${link.slice(link.indexOf('#'))}`);
  await page.waitForFunction(() => !!window.__polecam, null, { timeout: 60000 }); await page.waitForTimeout(1500);
}
/** Waits for fn, answering "Use this company list?" as a person joining does (its primary button). */
async function joinUntil(page, fn, s) {
  for (let i = 0; i < (s || 30) * 5; i++) {
    if (await page.evaluate(fn)) return;
    await page.evaluate(() => { if (!document.getElementById('askBox').hidden && document.getElementById('askTitle').textContent === 'Use this company list?') document.querySelector('#askBox .row button.primary').click(); });
    await page.waitForTimeout(200);
  }
  throw new Error(`not so after ${s || 30} s: ${fn}`);
}
const ask = (page) => page.evaluate(() => ({ title: document.getElementById('askTitle').textContent, text: document.getElementById('askText').textContent, btns: [...document.querySelectorAll('#askBox .row button')].map((b) => b.textContent.trim()) }));
const qr = (page) => page.evaluate(() => ({ title: document.getElementById('qrTitle').textContent, text: document.getElementById('qrText').textContent, link: window.__polecam.lastQr, info: document.getElementById('qrInvInfo').hidden ? '' : document.getElementById('qrInvInfo').textContent,
  btn: document.getElementById('qrLinkBtn').hidden ? '' : document.getElementById('qrLinkBtn').textContent, stop: !document.getElementById('qrStop').hidden }));
const invRow = (code) => { const t = SH.tab('Invites'), V = t.getRange(1, 1, t.getLastRow(), t.getLastColumn()).getDisplayValues(); const h = V[0], r = V.find((x) => x[0] === code); return r ? Object.fromEntries(h.map((k, i) => [k, r[i]])) : null; };
const codeOf = (link) => (/#i=[A-Za-z0-9_-]+\.([A-Z0-9]{8,24})\./.exec(link) || [])[1];
const NO_TAILS = /[#&?](co|cos|iv|ke|ci|j|jq|join)=/;
const D = '(?:\\w{3} \\d{1,2}, \\d{4}|\\d{1,2} \\w{3} \\d{4})'; // (a date as the phone writes it: Dec 23, 2026 or 23 Dec 2026)
async function settings(page) { await H.closeAll(page); await page.evaluate(() => document.getElementById('settingsBtn').click()); await page.waitForTimeout(600); }
async function peoplePage(page) {
  await settings(page); await page.click('#goAdmin'); await page.waitForTimeout(400); await page.fill('#admPin', H.PIN); await page.click('#admUnlock');
  await H.until(page, () => !document.getElementById('admHome').hidden, null, 20); await page.click('#admGoPeople'); await page.waitForTimeout(1500);
}

test('a field user: Invite a coworker makes a #i= invite for their own company only, 7 days chosen, no other tail in the link', async () => {
  const { ctx, page, errors } = await phone({ user: JUAN, team: ADMIN.team });
  try {
    await settings(page); await page.click('#inviteBtn');
    await H.until(page, () => !document.getElementById('invBox').hidden, null, 10);
    const s = await page.evaluate(() => ({ title: document.getElementById('invTitle').textContent, own: document.getElementById('invOwn').textContent, who: !document.getElementById('invWhoBox').hidden,
      days: [...document.querySelectorAll('#invDays .chip')].map((b) => [b.textContent, b.getAttribute('aria-pressed')]), ends: document.getElementById('invEnds').textContent, qr: !document.getElementById('qrShow').hidden }));
    assert.equal(s.title, 'Invite a coworker');
    assert.equal(s.own, 'New users join DEMO CONTRACTOR, your company.');
    assert.equal(s.who, false, 'no company choice');
    assert.deepEqual(s.days, [['1 day', 'false'], ['7 days', 'true'], ['30 days', 'false']], '7 days chosen');
    assert.match(s.ends, new RegExp(`^Ends ${D}\\. You can stop it sooner\\. Everyone who joins is listed under People and invites\\.$`));
    assert.equal(s.qr, false, 'no QR code before Make the invite');
    await page.click('#invMake'); await H.until(page, () => !document.getElementById('qrShow').hidden && !document.getElementById('qrInvInfo').hidden, null, 20);
    const q = await qr(page);
    assert.equal(q.title, 'Invite to DEMO CONTRACTOR'); assert.equal(q.text, 'Scan to join DEMO CONTRACTOR.');
    assert.match(q.link, new RegExp(`^${SITE.replace(/\./g, '\\.')}#i=${DEP}\\.[A-Z0-9]{8,24}\\.[A-Za-z0-9_-]{12,24}$`), 'the short invite link');
    assert.doesNotMatch(q.link, NO_TAILS, 'no co=, cos=, iv=, ke= or ci=');
    assert.match(q.info, new RegExp(`^Works until ${D} · 0 joined so far$`)); assert.equal(q.btn, 'Share link'); assert.equal(q.stop, true, 'Stop this invite');
    const row = invRow(codeOf(q.link));
    assert.ok(row, 'kept by the sheet'); assert.equal(row['Companies (comma-separated)'], 'DEMO CONTRACTOR');
    assert.equal(row['Made by name'], 'Juan Demo'); assert.equal(row['Valid until'], day(7), 'works 7 days'); assert.equal(row['Made by'], 'juan@demo-contractor.example · user');
    juanLink = q.link;
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the joining phone: "You\'re joining" and "Invited by" before any form; This isn\'t my company saves nothing; Continue, Save: joined', async () => {
  assert.ok(juanLink, 'the invite of the first test');
  const { ctx, page, errors } = await phone({});
  try {
    await openLink(page, juanLink); await H.until(page, () => !document.getElementById('askBox').hidden, null, 20);
    let a = await ask(page);
    assert.equal(a.title, 'Welcome to G-eSAA');
    assert.match(a.text, new RegExp(`^You’re joining DEMO CONTRACTOR\nInvited by Juan Demo · works until ${D}$`));
    assert.deepEqual(a.btns, ['This isn’t my company', 'Continue']);
    await H.answer(page, 'This isn’t my company'); await H.until(page, () => !document.getElementById('askBox').hidden, null, 10);
    a = await ask(page); assert.equal(a.text, 'Ask the person who invited you for the right invite.'); await H.answer(page, 'OK');
    assert.deepEqual(await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('polecam.settings') || '{}'); return [!!s.team, !!s.inviteCode, !!s.inviteCo, (s.inviteCos || []).length]; }), [false, false, false, 0], 'nothing saved');
    await openLink(page, juanLink); await H.until(page, () => !document.getElementById('askBox').hidden, null, 20);
    await H.answer(page, 'Continue');
    await joinUntil(page, () => !document.getElementById('profile').hidden && document.getElementById('askBox').hidden && /Joined DEMO CONTRACTOR/.test(document.getElementById('pfJoined').textContent), 20);
    assert.equal(await page.evaluate(() => document.getElementById('pfStep').textContent), 'Step 2 of 2 · Your details');
    await page.fill('#pfName', ROSA.name); await page.fill('#pfMobile', ROSA.mobile); await page.fill('#pfEmail', ROSA.email); await page.click('#pfSave');
    await H.until(page, () => { const s = window.__polecam.S; return !!(s.user && s.user.company === 'DEMO CONTRACTOR' && !s.inviteCode); }, null, 20);
    const log = SH.tab('Invite log'), L = log.getRange(1, 1, log.getLastRow(), log.getLastColumn()).getDisplayValues();
    assert.ok(L.some((r) => r.includes(codeOf(juanLink)) && r.includes('DEMO CONTRACTOR') && r.includes(ROSA.name)), 'the Invite log row');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
  // the user who made it: Your open invites, 1 joined
  const j = await phone({ user: JUAN, team: ADMIN.team });
  try {
    await settings(j.page); await H.until(j.page, () => !document.getElementById('myInvites').hidden, null, 20);
    const t = await j.page.evaluate(() => document.getElementById('myInvites').textContent);
    assert.match(t, /^Your open invites/); assert.match(t, new RegExp(`DEMO CONTRACTOR · by you · 1 joined · ends ${D}Stop`));
    assert.deepEqual(j.errors, []);
  } finally { await j.ctx.close(); }
});

test('an admin: Invite people offers each company, Admin staff and Any vendor; only Admin staff carries the admin key; the lists; Stop', async () => {
  const { ctx, page, errors } = await phone(ADMIN);
  try {
    await peoplePage(page);
    assert.deepEqual([await hidden(page, 'invPeople'), await hidden(page, 'admInvOld'), await hidden(page, 'admInvLists'), await hidden(page, 'inviteVendor'), await hidden(page, 'inviteAdminStaff')], [false, true, false, true, true]);
    await H.until(page, () => /DEMO CONTRACTOR · by Juan Demo · 1 joined · ends /.test(document.getElementById('admInvList').textContent), null, 20);
    assert.match(await page.evaluate(() => document.getElementById('admJoinList').textContent), /Rosa Demo · DEMO CONTRACTOR · invited by Juan Demo/);
    const make = async (chip, d) => {
      await page.click('#invPeople'); await H.until(page, () => !document.getElementById('invBox').hidden, null, 10);
      assert.equal(await page.evaluate(() => document.getElementById('invTitle').textContent), 'Invite people');
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#invCos .chip')].map((b) => b.textContent)), ['DEMO CONTRACTOR', 'Admin staff', 'Any vendor'], 'each company, Admin staff, Any vendor');
      assert.equal(await page.evaluate(() => document.getElementById('invMake').disabled), true, 'a choice first');
      await page.click(`#invCos .chip:text-is("${chip}")`); if (d) await page.click(`#invDays [data-d="${d}"]`);
      await page.click('#invMake'); await H.until(page, () => !document.getElementById('qrShow').hidden && !document.getElementById('qrInvInfo').hidden, null, 20);
      return qr(page);
    };
    const one = await make('DEMO CONTRACTOR', 1);
    assert.equal(one.title, 'Invite to DEMO CONTRACTOR'); assert.doesNotMatch(one.link, NO_TAILS, 'a company invite: no admin key, no tail');
    assert.equal(invRow(codeOf(one.link))['Valid until'], day(1), 'works 1 day');
    // Stop this invite: the QR code and link no longer work
    await page.click('#qrStop'); await H.until(page, () => /^Stopped\./.test(document.getElementById('qrState').textContent), null, 20);
    assert.equal(await page.evaluate(() => document.getElementById('qrState').textContent), 'Stopped. The QR code and link no longer work.');
    assert.ok(await toastSeen(page, /^Invite stopped$/), 'the toast');
    assert.equal(invRow(codeOf(one.link))['Active (Yes / No)'], 'No', 'Active: No in the Invites tab');
    stoppedLink = one.link;
    await page.click('#qrClose'); await page.waitForTimeout(400);
    const any = await make('Any vendor');
    assert.doesNotMatch(any.link, NO_TAILS, 'Any vendor: no admin key'); assert.match(invRow(codeOf(any.link))['Companies (comma-separated)'], /^\* \(any vendor\)$/, 'the sheet keeps it as any vendor');
    await page.click('#qrClose'); await page.waitForTimeout(400);
    const staff = await make('Admin staff');
    assert.match(staff.link, /&ke=[A-Za-z0-9_-]{20,}$/, 'the Admin staff invite carries the encrypted admin key');
    assert.doesNotMatch(staff.link.replace(/&ke=[A-Za-z0-9_-]+$/, ''), NO_TAILS, 'and nothing else');
    assert.equal(invRow(codeOf(staff.link))['Companies (comma-separated)'], 'DEMO TELCO', 'for the admin company');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
  // a stopped invite says so before anything else
  const n = await phone({});
  try {
    await openLink(n.page, stoppedLink); await H.until(n.page, () => (window.__toasts || []).some((t) => /stopped/.test(t)), null, 20);
    assert.ok(await toastSeen(n.page, /^This invite was stopped\. Ask for a new one\.$/));
    assert.equal(await n.page.evaluate(() => !!window.__polecam.S.team), false, 'nothing joined');
    assert.deepEqual(n.errors, []);
  } finally { await n.ctx.close(); }
});

test('with an older sheet script (v2.43.9): the invites of 7.57, and People and invites says to update the script', async () => {
  const gs9 = SH.env.load(path.join(__dirname, 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.9.gs'));
  const route = (ctx) => ctx.route(`${SH.url}**`, async (r) => { const post = r.request().method() === 'POST', q = Object.fromEntries(new URL(r.request().url()).searchParams);
    const out = post ? gs9.doPost({ postData: { contents: r.request().postData() || '' } }) : gs9.doGet({ parameter: q }); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: out.getContent() }); });
  const { ctx, page, errors } = await phone(ADMIN, { route });
  try {
    assert.equal(await page.evaluate(() => window.__polecam.S.cloud.sv), '2.43.9');
    await peoplePage(page);
    assert.equal(await page.evaluate(() => document.getElementById('admInvOld').textContent), 'Update the online sheet\'s script to v2.43.10 to see who joined and to stop invites here.');
    assert.deepEqual([await hidden(page, 'admInvOld'), await hidden(page, 'invPeople'), await hidden(page, 'admInvLists'), await hidden(page, 'inviteVendor'), await hidden(page, 'inviteAdminStaff')], [false, true, true, false, false]);
    await settings(page); await page.click('#inviteBtn'); await H.until(page, () => !document.getElementById('qrShow').hidden && /DEMO/.test(document.getElementById('qrTitle').textContent), null, 20);
    const q = await qr(page);
    assert.equal(await page.evaluate(() => document.getElementById('invBox').hidden), true, 'no Invite screen');
    assert.equal(q.title, 'Invite to DEMO TELCO'); assert.match(q.link, /#j=.+&co=DEMO%20TELCO/, 'the join link of 7.57'); assert.equal(q.stop, false); assert.equal(q.info, '');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('links people already have still join: the #j= link, and a ci= company-key invite', async () => {
  const fp = crypto.createHash('sha256').update(String(ADMIN.team.key), 'utf8').digest('base64url').slice(0, 12);
  const jLink = `${SITE}#j=${DEP}.${SH.keys().read}.${fp}`;
  const a = await phone({});
  try {
    await openLink(a.page, jLink); await joinUntil(a.page, () => !!window.__polecam.S.team, 20);
    assert.equal(await a.page.evaluate(() => window.__polecam.S.team.id), ADMIN.team.id, '#j=: the list joined');
    assert.equal(await a.page.evaluate(() => document.getElementById('askTitle').textContent === 'Welcome to G-eSAA' && !document.getElementById('askBox').hidden), false, 'no welcome screen for an old link');
    assert.deepEqual(a.errors, []);
  } finally { await a.ctx.close(); }
  // the sheet gets company keys (the last test: the sheet stays so): a ci= invite made the 7.57 way still joins with its key
  SH.gs.makeCompanyKeys();
  const ck = SH.tab('CompanyKeys'), K = ck.getRange(1, 1, ck.getLastRow(), 2).getDisplayValues().find((r) => r[0] === 'DEMO CONTRACTOR');
  assert.ok(K && K[1], 'DEMO CONTRACTOR has a key');
  const b = await phone({});
  try {
    const ci = await b.page.evaluate((k) => window.__polecam.invites.hideKey(k), K[1]);
    await openLink(b.page, `${jLink}&ci=${ci}`); await joinUntil(b.page, () => !!window.__polecam.S.team && !document.getElementById('profile').hidden && document.getElementById('askBox').hidden, 20);
    await b.page.fill('#pfName', 'Lito Demo'); await b.page.fill('#pfMobile', '09170000006'); await b.page.fill('#pfEmail', 'lito@demo-contractor.example'); await b.page.click('#pfSave');
    await H.until(b.page, () => window.__polecam.S.keyCompany === 'DEMO CONTRACTOR', null, 30);
    assert.equal(await b.page.evaluate(() => window.__polecam.S.team.id), ADMIN.team.id, 'ci=: the list joined, the company key taken');
    assert.deepEqual(b.errors, []);
  } finally { await b.ctx.close(); }
});
