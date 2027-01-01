/* Shared by the ODN splicing page's tests (beta 7.72). Not a test itself (its name starts with "_"). Every name, number and place is made up. */
'use strict';
const assert = require('node:assert/strict'), N = require('./_odn.cjs');
/** The splicing page of the project open: its frame. */
async function openSplicing(page, focus, o) {
  await N.synced(page); await page.evaluate(([f, q]) => window.__polecam.splice.open(f, q), [focus, o]); await page.waitForSelector('#spliceSheet:not([hidden])'); let fr = null;
  for (let i = 0; i < 80 && !fr; i++) { fr = page.frames().find((f) => /modules\/odn\/splice\.html/.test(f.url())) || null; if (!fr) await page.waitForTimeout(100); } assert.ok(fr, 'the ODN splicing page'); await fr.waitForFunction(() => window.AskPage && window.AskPage.state.ready, null, { timeout: 15000 }); return fr;
}
/** What is saved in the project: { A, rules, lcp, lock }. */
const kept = (page, P) => page.evaluate((p) => { const m = window.__polecam.S.meta[p], o = m.odn || {}, s = m.splice2; return JSON.parse(JSON.stringify({ A: (s && s.A) || null, rules: o.rules || null, lcp: o.lcp || null, lock: o.lock || null })); }, P);
const saved = async (page, fr) => { await fr.evaluate(() => window.AskPage.saved()); await page.waitForTimeout(250); };
/** What an output's row says: 'L901_N02 | DP-A3 · 1:16 · F1 of SUB-FEEDER 1'. */
const row = (fr, lcp, n) => fr.evaluate(([k, o]) => { const b = document.querySelector(`[data-act="out"][data-lcp="${k}"][data-out="${o}"]`); return `${b.querySelector('b').textContent} | ${b.querySelector('small').textContent}`; }, [lcp, n]);
module.exports = { openSplicing, kept, saved, row };
