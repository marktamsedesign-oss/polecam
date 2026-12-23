/* REGRESSION TEST. Found: 2026-12-23 (the owner: "even using on the computer or laptop, the app still says phone.. is there a way to detect phone from none phone
   so that the app is correct in terms of this?"). Fixed in: Beta 7.68 / 2.45.69.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Run: node --test tests/regression/device-words.spec.cjs
   What it guards: GESAA_DEV.kind is read from the device, never from the size of the window (a small window on a laptop is a computer; an iPad and an Android
   tablet are tablets; an Android phone set to "Desktop site" is a phone); on a computer or tablet no text of the pages, Storage, the tutorial or a message
   says "this phone" or "your phone"; on a phone they do, as before; "phone" stays for phone numbers and other phones. Every name is made up.
   Browser test (Playwright), local server on a free port. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

const W = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Safari/605.1.15';
const AND = (m, x) => `Mozilla/5.0 (${m}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 ${x}Safari/537.36`, touch = { isMobile: true, hasTouch: true };
const DEV = {
  'a Windows laptop, a small window': ['computer', { viewport: { width: 760, height: 640 }, userAgent: W }],
  'a Mac': ['computer', { viewport: { width: 1440, height: 900 }, userAgent: MAC }],
  'an iPad (it says Mac)': ['tablet', { viewport: { width: 820, height: 1180 }, screen: { width: 820, height: 1180 }, ...touch, userAgent: MAC }],
  'an iPhone': ['phone', { viewport: { width: 390, height: 844 }, ...touch, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1' }],
  'an Android phone': ['phone', { viewport: { width: 412, height: 915 }, ...touch, userAgent: AND('Linux; Android 16; Demo 1', 'Mobile ') }],
  'an Android phone, Desktop site': ['phone', { viewport: { width: 980, height: 2000 }, screen: { width: 412, height: 915 }, ...touch, userAgent: AND('X11; Linux x86_64', '') }],
  'an Android tablet': ['tablet', { viewport: { width: 800, height: 1280 }, ...touch, userAgent: AND('Linux; Android 16; Demo T', '') }],
};
const OWN = /\b(this|your) phone\b(?!s| number|['’]s camera| camera)/gi;
/** The page's own texts and the tutorial's that name the device you hold as a phone. */
const texts = (page) => page.evaluate(() => { const L = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let e; while ((e = w.nextNode())) if (!/^(SCRIPT|STYLE)$/.test(e.parentNode.nodeName)) L.push(e.data); document.querySelectorAll('[title],[aria-label],[placeholder]').forEach((x) => ['title', 'aria-label', 'placeholder'].forEach((a) => L.push(x.getAttribute(a) || ''))); return { page: L.join('\n'), tut: JSON.stringify(window.GESAA_TUTORIAL.topics) }; });

test('the device, not the window: computer, tablet or phone; the page and the tutorial say it', async () => {
  await Promise.all(Object.entries(DEV).map(async ([name, [kind, o]]) => {
    const ctx = await env.browser.newContext({ serviceWorkers: 'block', ...o }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await ctx.route('**/*', (r) => (r.request().url().startsWith(env.base) ? r.continue() : r.abort())); await page.goto(`${env.base}index.html`); await page.waitForFunction(() => window.__gesaaUp, null, { timeout: 60000 });
    assert.equal(await page.evaluate(() => window.GESAA_DEV.kind), kind, name); const t = await texts(page);
    for (const [k, x] of Object.entries(t)) { const m = x.match(OWN) || []; if (kind === 'phone') assert.ok(m.length > 3, `${name}, ${k}: as before`); else assert.deepEqual(m, [], `${name}, ${k}`); }
    if (kind !== 'phone') assert.ok(new RegExp(`\\bthis ${kind}\\b`, 'i').test(t.page) && new RegExp(`\\b(this|your) ${kind}\\b`, 'i').test(t.tut), `${name}: "this ${kind}"`);
    assert.deepEqual(errors, [], name); await ctx.close();
  }));
});

test('Storage says the device; a phone number is still a phone number', async () => {
  for (const [dev, kind] of [[R.COMPUTER, 'computer'], [R.PHONE, 'phone']]) {
    const { ctx, page, errors } = await env.open({ dev, projects: { 'DEMO WORDS': { recs: R.poles('DEMO WORDS', 2, { tag: 'words' }) } } });
    await page.evaluate(() => document.getElementById('settingsBtn').click()); await page.waitForTimeout(400); await page.evaluate(() => document.getElementById('goStorage').click()); await page.waitForTimeout(900);
    const t = await page.evaluate(() => document.body.innerText); assert.ok(new RegExp(`this ${kind} currently lets G-eSAA use`).test(t), `${kind}: ${(t.match(/.{0,40}currently lets.{0,40}/) || [''])[0]}`); if (kind !== 'phone') assert.deepEqual(t.match(OWN) || [], []);
    assert.deepEqual(errors, []); await ctx.close();
  }
  const page = await env.browser.newPage(); await page.goto(`${env.base}index.html`); await page.waitForFunction(() => window.GESAA_DEV);
  assert.deepEqual(await page.evaluate(() => ['Your phone number', 'Send to all phones', 'on this phone', 'another phone', 'THIS PHONE'].map((s) => window.GESAA_DEV.say(s))), ['Your phone number', 'Send to all phones', 'on this computer', 'another device', 'THIS COMPUTER']); await page.close();
});
