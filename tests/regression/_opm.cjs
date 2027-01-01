/* Shared by the tests of the power meter test (beta 7.80, gaps 35 to 38): the made-up network DEMO METER (_odnnet.cjs) with the tests given on its poles' records, and a NAP's test opened by itself.
   open(env, { dev, user, opm: { 'DP-A3': the test of its box 1 }, meta, photos, at: the pole whose test is opened }): { page, ctx, errors, fr }. L901_N02 is on DP-A3, L901_N03 on DP-D1. */
'use strict';
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs');
const P = 'DEMO METER', copy = (x) => JSON.parse(JSON.stringify(x));
const frame = async (page) => { let fr = null; for (let i = 0; i < 100 && !fr; i++) { fr = page.frames().find((f) => /modules\/odn\/splice\.html/.test(f.url())) || null; if (!fr) await page.waitForTimeout(100); } assert.ok(fr, 'the splicing page'); await fr.waitForSelector('#olMap', { timeout: 15000 }); await page.waitForTimeout(350); return fr; };
/** A NAP's power meter test, opened by itself as the map does. */
async function test(page, pole) { await page.evaluate((k) => { const p = window.__polecam.points.find((x) => x.poleId === k); window.__polecam.splice.open('', { test: `${p.id}:1` }); }, pole); return frame(page); }
async function open(env, o) {
  const L = W.toApp(P); for (const [k, h] of Object.entries(o.opm || {})) L.recs.find((r) => r.poleId === k).opm = { 1: copy(h) };
  const e = await env.open({ dev: o.dev || R.PHONE, user: o.user || R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta: { ...L.meta, ...(o.meta || {}) } } }, photos: o.photos, settings: o.settings || null }); await N.synced(e.page); return { ...e, fr: o.at === '' ? null : await test(e.page, o.at || 'DP-A3') };
}
const shut = async (page, fr) => { await fr.click('.dlg .x'); await page.waitForSelector('#spliceSheet', { state: 'hidden' }); await page.waitForTimeout(400); };
/** The test as the record keeps it (null: none). */
const rec = (page, pole) => page.evaluate((k) => { const h = (window.__polecam.points.find((x) => x.poleId === k).opm || {})[1]; return h ? JSON.parse(JSON.stringify(h)) : null; }, pole);
const type = async (page, fr, f, v) => { await fr.fill(`[data-opm="${f}"]`, String(v)); await fr.press(`[data-opm="${f}"]`, 'Enter'); await Q.saved(page, fr); };
const loss = (fr, p) => fr.$eval(`.olp[data-port="${p}"] .la`, (e) => e.textContent.replace('−', '-')), text = (fr, s) => fr.$eval(s, (e) => (e.hidden ? '' : e.textContent.replace(/\s+/g, ' ').trim()));
/** What stands under a port: words, and its buttons in [ ]. */
const under = (fr, p) => fr.evaluate((q) => { const e = document.querySelector(`.olu[data-under="${q}"]`); return e.hidden ? '' : [...e.querySelectorAll('.oln > *')].map((x) => (x.tagName === 'BUTTON' ? `[${x.textContent}]` : x.textContent)).join(' '); }, p);
const tap = async (page, fr, sel) => { await fr.click(sel); await Q.saved(page, fr); };
/** Every message shown from now on: said() gives them. */
const listen = async (fr) => { await fr.evaluate(() => { window.__t = []; new MutationObserver(() => { const e = document.getElementById('toast'); if (!e.hidden) window.__t.push(e.textContent); }).observe(document.getElementById('toast'), { childList: true, subtree: true, characterData: true, attributes: true }); }); return () => fr.evaluate(() => [...new Set(window.__t)].join(' | ')); };
/** The answer given in place of the photo reader (its own test: link-odn-meter-photo-read-and-its-unit): a: { v, u, ms } or null (not read). */
const reads = (page, a) => page.evaluate((q) => { window.__spliceHost.opmRead = () => new Promise((r) => setTimeout(() => r(q && q.v != null ? { v: q.v, u: q.u, sure: true } : null), (q && q.ms) || 0)); }, a);
/** A made-up picture taken for a trial: key '3' (trial 1 of port 3) or '3.1'. */
async function snap(page, fr, key) { const b = Buffer.from(await page.evaluate(() => { const v = document.createElement('canvas'); v.width = 600; v.height = 800; const g = v.getContext('2d'); g.fillStyle = '#234'; g.fillRect(0, 0, 600, 800); return v.toDataURL('image/jpeg', 0.8).split(',')[1]; }), 'base64'); const [fc] = await Promise.all([page.waitForEvent('filechooser'), fr.click(`.oph[data-p="${key}"]`)]); await fc.setFiles({ name: 'meter.jpg', mimeType: 'image/jpeg', buffer: b }); await fr.waitForSelector(`.oph.has[data-p="${key}"]`); }
module.exports = { R, N, W, Q, P, open, test, frame, shut, rec, type, loss, text, under, tap, listen, reads, snap };
