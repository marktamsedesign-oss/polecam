/* Regression test (found in the whole run of beta 7.78: a witness test that failed once in a while, on beta 7.77 too). What a user could see: Scan the approver's QR, From a picture picked at once, before the
   phone's camera had answered (its question still open, or a device with no camera): the scan closed, nothing was said, and nothing was approved.
   Found: 2026-12-25. Fixed in: Beta 7.78 / 2.45.80.
   The rule: a picture's code counts, whenever the camera answers; the scan closed by the user before that gives nothing.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and key is made up (_odnnet.cjs).
   Run: node --test tests/regression/qr-picture-picked-before-the-camera-answers.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), { subtle } = require('node:crypto').webcrypto;
const R = require('./_app.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const P = 'DEMO QR', read = { 1: { t: { 1: [-19, -19.1] }, by: 'A. DEMO', byd: '2026-12-01' } }, proj = () => { const L = W.toApp(P); L.recs.find((x) => x.poleId === 'DP-A3').opm = JSON.parse(JSON.stringify(read)); return { [P]: { recs: L.recs, meta: L.meta } }; };
const wit = (page) => page.evaluate(() => (window.__polecam.points.find((x) => x.poleId === 'DP-A3').opm[1] || {}).wit || '');

test('the picture picked while the camera has not answered: approved; the scan closed by hand: nothing', { timeout: 200000 }, async () => {
  const kp = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), pub = Buffer.from(await subtle.exportKey('raw', kp.publicKey)).toString('base64url'), priv = await subtle.exportKey('jwk', kp.privateKey), team = { t: 'polecam-team', id: 'demo-list', name: 'DEMO LIST', rev: 1, admins: [], key: pub, co: ['DEMO CONTRACTOR'] };
  const A = await env.open({ dev: R.COMPUTER, user: { ...R.MARIA, idno: 'D-02' }, project: P, projects: proj(), settings: { team, adminKey: { pub, priv } } }), B = await env.open({ dev: R.PHONE, user: { ...R.JUAN, idno: 'D-01' }, project: P, projects: proj(), settings: { team } }); try {
    await A.page.evaluate(() => document.getElementById('apprShowBtn').click()); await A.page.waitForSelector('#qrShow:not([hidden]) #qrImg svg'); await A.page.waitForTimeout(300);
    const png = await A.page.evaluate(async () => { const s = document.querySelector('#qrImg svg').cloneNode(true), o = document.createElement('canvas'), im = new Image(); s.setAttribute('width', 900); s.setAttribute('height', 900); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); await im.decode(); o.width = o.height = 980; const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 980, 980); g.drawImage(im, 40, 40, 900, 900); return o.toDataURL('image/png').split(',')[1]; });
    /* a camera that answers only when told to */
    await B.page.evaluate(() => { window.__late = []; navigator.mediaDevices.getUserMedia = () => new Promise((res, rej) => { window.__late.push(() => rej(new Error('made-up: no camera'))); }); }); const answer = () => B.page.evaluate(() => { window.__late.splice(0).forEach((f) => f()); });
    const fr = await Q.openSplicing(B.page); await fr.click('[data-by="loss"]'); await fr.click('.olrow[data-nap$="a3:1"]'); if (!(await fr.$eval('#olTest', (e) => e.open))) await fr.click('#olTest summary'); const scan = async () => { await fr.click('.dlg [data-act="lwit"]'); /* (beta 7.80, changed on purpose: the owner's photo of each trial) readings without their photo are said to the approver before the scan */ const q = await R.asked(B.page); assert.match(q.x, /Photo missing/); await R.press(B.page, 'Scan the QR'); await B.page.waitForSelector('#qrScan:not([hidden])'); };
    await scan(); await B.page.click('#qrScanClose'); await B.page.waitForFunction(() => document.getElementById('qrScan').hidden); await answer(); await B.page.waitForTimeout(600); assert.equal(await wit(B.page), '', 'closed: nothing');
    await scan(); await B.page.setInputFiles('#qrPickInput', { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }); await B.page.waitForFunction(() => document.getElementById('qrScan').hidden); await answer(); await fr.waitForFunction(() => document.querySelector('[data-opm="wit"]').value !== '', null, { timeout: 8000 }); await Q.saved(B.page, fr); assert.equal(await wit(B.page), 'Maria Demo'); assert.deepEqual([...A.errors, ...B.errors], []);
  } finally { await A.ctx.close(); await B.ctx.close(); }
});
