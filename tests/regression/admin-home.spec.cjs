/* Regression test. What the user saw (Found: 2026-12-15 (second interface review)): Settings › Company list showed up to nine buttons in a row under
   a long help paragraph, and a field user saw buttons that were not for them; Administration was one long page of about fourteen folded groups with
   one "Save and share the list" at the very bottom: an admin who wanted to add one dropdown choice or check who joined scrolled past logos,
   templates and keys, and could not tell whether a change was still unsent.
   Fixed in: Beta 7.59 / 2.45.60. Settings shows one "Your company" card (Invite a coworker, Sync now, More: Update list, Switch list); an admin
   gets one "Admin settings" button (#goAdmin); after the admin PIN, Admin home (#admHome) with six rows (People and invites, Dropdown lists,
   Company look, Field rules, Approve a request, Setup), each opening a page made of the same groups (every id kept); "Send to all phones"
   (#admSave) sits in a bar at the foot that says "<N> change(s) not sent yet" or "Every phone has version <rev>."; leaving Admin home with
   changes not sent asks (Keep editing, Discard, Send); "All settings on one page" (#admAll) shows every group, folded as before, and (the
   owner, 16 Dec) leaving it with changes not sent asks the same.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, email and place is made up.
   Run: node --test tests/regression/admin-home.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const R = require('./_app.cjs');
const H = require('../tpl-admin.cjs');

const SH = H.sheet(path.join(__dirname, 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.10.gs'));
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
let env, ADMIN = null;
before(async () => { env = await R.start(); ADMIN = await H.makeAdmin(env.browser, env.base, SH); });
after(async () => { if (env) await env.stop(); });

const phone = (state) => H.open(env.browser, env.base, { state: { sampleDone: true, saveCheck: false, ...state }, sheet: SH });
const vis = (page, id) => page.evaluate((x) => { const e = document.getElementById(x); return !!e && e.getClientRects().length > 0 && !e.closest('[hidden]') && !e.closest('.pgoff'); }, id);
const shown = async (page, ids) => { const out = {}; for (const id of ids) out[id] = await vis(page, id); return out; };
const bar = (page) => page.evaluate(() => ({ text: document.getElementById('admBarText').textContent, primary: document.getElementById('admSave').classList.contains('primary'), save: document.getElementById('admSave').textContent.trim() }));
const title = (page) => page.evaluate(() => document.getElementById('adminTitle').textContent);
async function settings(page) { await H.closeAll(page); await page.evaluate(() => document.getElementById('settingsBtn').click()); await page.waitForTimeout(500); }
/** Settings → Admin settings → the admin PIN: Admin home. */
async function adminHome(page) {
  await settings(page); await page.click('#goAdmin'); await page.waitForTimeout(400);
  assert.equal(await vis(page, 'admPin'), true, 'the admin PIN is asked first');
  assert.equal(await vis(page, 'admHome'), false, 'nothing of Admin home before the PIN');
  await page.fill('#admPin', H.PIN); await page.click('#admUnlock');
  await H.until(page, () => !document.getElementById('admMain').hidden && !document.getElementById('admHome').hidden, null, 20); await page.waitForTimeout(1200);
}
const back = (page) => page.evaluate(() => document.querySelector('#admin header [data-close]').click()).then(() => page.waitForTimeout(400));
const OLD_ROW = ['inviteVendor', 'inviteAdminStaff', 'creditsBtn', 'teamShare', 'teamManage', 'teamCreate', 'teamUpdate', 'teamSwitch'];

test('a field user: the Your company card (Invite a coworker, Sync now, More), no Admin settings and none of the old row of buttons', async () => {
  const { ctx, page, errors } = await phone({ user: JUAN, team: ADMIN.team });
  try {
    await settings(page);
    const card = await page.evaluate(() => ({ head: document.getElementById('coHead').textContent, name: document.getElementById('coName').textContent, sub: document.getElementById('coSub').textContent,
      btns: [...document.querySelectorAll('#coCard button')].filter((b) => b.getClientRects().length && !b.closest('[hidden]')).map((b) => b.textContent.trim()) }));
    assert.equal(card.head, 'Your company');
    assert.equal(card.name, 'DEMO CONTRACTOR');
    assert.match(card.sub, /^Company list version 1 · (synced (just now|\d+ min ago)|not synced yet)$/);
    assert.deepEqual(card.btns, ['Invite a coworker', 'Sync', 'More'], 'two buttons and More'); // ((beta 7.80, interface fix 23, changed on purpose) one word for reading the sheet: Sync; was Sync now)
    assert.deepEqual(await shown(page, ['inviteBtn', 'cloudSyncBtn', 'goAdmin', ...OLD_ROW]), { inviteBtn: true, cloudSyncBtn: true, goAdmin: false, ...Object.fromEntries(OLD_ROW.map((k) => [k, false])) });
    await page.click('#coMore'); await page.waitForTimeout(200);
    assert.equal(await vis(page, 'teamUpdate'), true, 'More: Use a new join link');
    assert.equal(await page.evaluate(() => document.getElementById('coMore').textContent.trim()), 'Less');
    assert.equal(await page.evaluate(() => document.scrollingElement.scrollWidth > innerWidth + 1), false, 'no sideways scroll');
    // Admin settings is never theirs: the list's policies instead, never Admin home
    await page.evaluate(() => document.getElementById('goAdmin').click()); await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => document.getElementById('admin').hidden), true, 'no Admin settings for a field user');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('an admin: Admin settings (the key) asks the PIN, then Admin home with six rows; each row opens its page with its settings', async () => {
  const { ctx, page, errors } = await phone(ADMIN);
  try {
    await settings(page);
    assert.deepEqual(await shown(page, ['coCard', 'goAdmin', 'teamManage', 'inviteVendor', 'inviteAdminStaff', 'creditsBtn', 'teamShare']),
      { coCard: true, goAdmin: true, teamManage: false, inviteVendor: false, inviteAdminStaff: false, creditsBtn: false, teamShare: false }, 'one way in: Admin settings');
    assert.equal(await page.evaluate(() => document.querySelector('#goAdmin .t b').textContent), 'Admin settings');
    assert.equal(await page.evaluate(() => document.querySelector('#goAdmin use').getAttribute('href')), '#i-key');
    await adminHome(page);
    assert.equal(await title(page), 'Admin settings');
    assert.equal(await page.evaluate(() => document.getElementById('admHomeSub').textContent), 'DEMO TELCO list · list version 1');
    const rows = await page.evaluate(() => [...document.querySelectorAll('#admHome .rowbtn')].map((b) => [b.querySelector('b').textContent, b.querySelector('.t > span').textContent]));
    assert.deepEqual(rows, [['People and invites', 'Who joined, open invites, Stop'], ['Dropdown lists', 'From the online sheet'], ['Company look', 'Logos, form text, plan templates'],
      ['Field rules', 'Spans, checklist, KMZ lock, permissions, credits'], ['Approve a request', 'Codes to reopen a completed task'], ['Setup', 'Sheet link, keys, PIN, new organisation']]);
    assert.match(await page.evaluate(() => document.getElementById('admGoSetup').textContent), /Rarely needed: once when setting up, or when something changes\./);
    assert.equal(await vis(page, 'admAll'), true, 'All settings on one page, at the foot');
    assert.equal(await page.evaluate(() => document.querySelectorAll('#admMain > .group:not(.pgoff)').length), 0, 'no setting on Admin home itself');
    assert.deepEqual(await bar(page), { text: 'Every phone has version 1.', primary: false, save: 'Send to all phones' });
    assert.equal(await page.evaluate(() => document.scrollingElement.scrollWidth > innerWidth + 1), false, 'no sideways scroll');
    const PAGES = [['admGoPeople', 'People and invites', ['admCos', 'admOwner', 'admTeamBox', 'invPeople', 'admInvLists']], // ((B2) Invite people with the sheet script v2.43.10) ['admGoLists', 'Dropdown lists', ['admBoqBox']],
      ['admGoLook', 'Company look', ['admLogoL', 'pfmCompany', 'admTplBox']], ['admGoRules', 'Field rules', ['setMaxSpan', 'admKmzPass', 'admPermBox', 'setDefCat']],
      ['admGoApprove', 'Approve a request', ['admReq', 'admReqGo']], ['admGoSetup', 'Setup', ['admName', 'admUrl', 'admReadKey', 'admWriteKey', 'admChangePin', 'admOrg', 'admPacks']]];
    const every = PAGES.flatMap(([, , ids]) => ids);
    for (const [row, name, ids] of PAGES) {
      await page.click(`#${row}`); await page.waitForTimeout(300);
      assert.equal(await title(page), name, `${name}: its title`);
      const s = await shown(page, every);
      for (const id of every) assert.equal(s[id], ids.includes(id), `${name}: #${id} ${ids.includes(id) ? 'shown' : 'not shown'}`);
      assert.equal(await page.evaluate(() => [...document.querySelectorAll('#admMain > .group:not(.pgoff)')].filter((g) => g.classList.contains('shut')).length), 0, `${name}: its groups open`);
      assert.equal((await bar(page)).text, 'Every phone has version 1.', `${name}: the bar`);
      await back(page);
      assert.equal(await vis(page, 'admHome'), true, `${name}: back to Admin home`);
      assert.equal(await title(page), 'Admin settings');
    }
    await back(page);
    assert.equal(await page.evaluate(() => document.getElementById('admin').hidden), true, 'nothing changed: back from Admin home closes Admin settings');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('one change: the bar counts it, leaving asks (Keep editing, Discard, Send); Send to all phones signs and sends a new version; then every phone has it', async () => {
  const { ctx, page, errors } = await phone(ADMIN);
  try {
    await adminHome(page);
    await page.click('#admGoRules'); await page.waitForTimeout(300);
    const span = Number(await page.inputValue('#setMaxSpan')) + 7; // (the maximum span: a field of Field standards)
    await page.fill('#setMaxSpan', String(span)); await page.waitForTimeout(300);
    assert.deepEqual(await bar(page), { text: '1 change not sent yet', primary: true, save: 'Send to all phones' });
    await back(page); assert.equal(await vis(page, 'admHome'), true, 'a page: back to Admin home, nothing asked');
    assert.equal((await bar(page)).text, '1 change not sent yet', 'Admin home says it too');
    // the phone's Back on Admin home: asked; Keep editing stays
    await page.goBack(); await H.until(page, () => !document.getElementById('askBox').hidden, null, 10);
    const q = await page.evaluate(() => ({ title: document.getElementById('askTitle').textContent, btns: [...document.querySelectorAll('#askBox .row button')].map((b) => b.textContent.trim()) }));
    assert.equal(q.title, 'Send your 1 change to all phones?');
    assert.deepEqual([...q.btns].sort(), ['Discard', 'Keep editing', 'Send']);
    await H.answer(page, 'Keep editing'); await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => !document.getElementById('admin').hidden && !document.getElementById('admHome').hidden), true, 'Keep editing: still on Admin home');
    assert.equal(await page.evaluate(() => window.__polecam.S.team.rev), 1, 'nothing sent yet');
    // the sheet's close: asked again; Send signs version 2 as Save did (its dialog: OK)
    await back(page); await H.until(page, () => !document.getElementById('askBox').hidden, null, 10);
    assert.equal(await page.evaluate(() => document.getElementById('askTitle').textContent), 'Send your 1 change to all phones?');
    await H.answer(page, 'Send');
    await H.until(page, () => window.__polecam.S.team.rev === 2, null, 30);
    assert.equal(await page.evaluate(() => window.__polecam.S.team.pol.maxSpan), span, 'the change is in version 2');
    await H.until(page, () => !document.getElementById('askBox').hidden && /^Version 2 saved/.test(document.getElementById('askTitle').textContent), null, 20);
    await H.answer(page, 'OK');
    // opened again: every phone has the new version; then a change discarded is not sent
    await adminHome(page);
    assert.deepEqual(await bar(page), { text: 'Every phone has version 2.', primary: false, save: 'Send to all phones' });
    assert.equal(await page.evaluate(() => document.getElementById('admHomeSub').textContent), 'DEMO TELCO list · list version 2');
    await page.click('#admGoRules'); await page.waitForTimeout(300);
    await page.fill('#setMaxSpan', '33'); await page.waitForTimeout(300);
    await back(page); await back(page); await H.until(page, () => !document.getElementById('askBox').hidden, null, 10);
    await H.answer(page, 'Discard'); await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => document.getElementById('admin').hidden), true, 'Discard: Admin settings closed');
    assert.deepEqual(await page.evaluate(() => [window.__polecam.S.team.rev, window.__polecam.S.team.pol.maxSpan]), [2, span], 'nothing sent');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('All settings on one page shows every group, folded as before; admOpenFor opens the page that holds a setting', async () => {
  const { ctx, page, errors } = await phone(ADMIN);
  try {
    await adminHome(page);
    await page.click('#admAll'); await page.waitForTimeout(300);
    assert.equal(await vis(page, 'admHome'), false);
    assert.equal(await title(page), 'Admin settings');
    const g = await page.evaluate(() => { const G = [...document.querySelectorAll('#admMain > .group')]; return { off: G.filter((x) => x.classList.contains('pgoff')).length,
      open: G.filter((x) => !x.hidden && x.querySelector(':scope > h3') && !x.classList.contains('shut')).map((x) => x.querySelector(':scope > h3').textContent.trim()),
      heads: G.filter((x) => !x.hidden && x.getClientRects().length).length }; });
    assert.equal(g.off, 0, 'every group on the page');
    assert.deepEqual(g.open, ['List name', 'Companies and vendors'], 'folded as before (List name and Companies and vendors open at first)');
    assert.ok(g.heads >= 14, `every group shown (${g.heads})`);
    for (const id of ['admName', 'admBoqBox', 'admReq', 'admPermBox', 'admTplBox', 'admTeamBox', 'admChangePin', 'inviteVendor']) assert.ok(await page.evaluate((x) => !!document.getElementById(x).closest('#admMain > .group:not(.pgoff)'), id), `#${id} on the page`);
    assert.equal((await bar(page)).text, 'Every phone has version 1.');
    // from Admin home, a jump to a setting opens its page
    await back(page); await adminHome(page);
    await page.evaluate(() => window.__polecam.admPages.openFor('admKmzPass')); await page.waitForTimeout(300);
    assert.equal(await title(page), 'Field rules');
    assert.equal(await page.evaluate(() => window.__polecam.admPages.page()), 'rules');
    assert.equal(await vis(page, 'admKmzPass'), true);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('All settings on one page with a change not sent: leaving asks the same (Keep editing stays on it, Discard closes, nothing sent); with no change it closes at once', async () => {
  const { ctx, page, errors } = await phone(ADMIN);
  try {
    await adminHome(page);
    await page.click('#admAll'); await page.waitForTimeout(300);
    const was = await page.evaluate(() => [window.__polecam.S.team.rev, window.__polecam.S.team.pol.maxSpan]);
    await page.evaluate(() => { const g = document.getElementById('setMaxSpan').closest('.group'); if (g.classList.contains('shut')) g.querySelector(':scope > h3').click(); }); // (its group unfolded)
    await page.fill('#setMaxSpan', String(Number(was[1] || 200) + 9)); await page.waitForTimeout(300);
    assert.equal((await bar(page)).text, '1 change not sent yet');
    // the phone's Back: asked; Keep editing stays on All settings on one page
    await page.goBack(); await H.until(page, () => !document.getElementById('askBox').hidden, null, 10);
    const q = await page.evaluate(() => ({ title: document.getElementById('askTitle').textContent, btns: [...document.querySelectorAll('#askBox .row button')].map((b) => b.textContent.trim()) }));
    assert.equal(q.title, 'Send your 1 change to all phones?');
    assert.deepEqual([...q.btns].sort(), ['Discard', 'Keep editing', 'Send']);
    await H.answer(page, 'Keep editing'); await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(() => [document.getElementById('admin').hidden, window.__polecam.admPages.page()]), [false, 'all'], 'Keep editing: still on All settings on one page');
    // the header's back arrow: asked again; Discard closes Admin settings, nothing sent
    await back(page); await H.until(page, () => !document.getElementById('askBox').hidden, null, 10);
    assert.equal(await page.evaluate(() => document.getElementById('askTitle').textContent), 'Send your 1 change to all phones?');
    await H.answer(page, 'Discard'); await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => document.getElementById('admin').hidden), true, 'Discard: Admin settings closed');
    assert.deepEqual(await page.evaluate(() => [window.__polecam.S.team.rev, window.__polecam.S.team.pol.maxSpan]), was, 'nothing sent');
    // opened again, nothing changed: the back arrow closes it, nothing asked
    await adminHome(page); await page.click('#admAll'); await page.waitForTimeout(300);
    await back(page);
    assert.deepEqual(await page.evaluate(() => [document.getElementById('askBox').hidden, document.getElementById('admin').hidden]), [true, true], 'no change: closed, nothing asked');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
