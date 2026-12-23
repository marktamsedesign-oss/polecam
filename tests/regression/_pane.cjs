/* Shared by the regression tests of the Projects pane and the New project form (beta 7.67). Not a test itself (its name starts with "_").
   Made-up projects with their details (Territory, Project Name, Serial Number, PLA ID, Site name), so the app files them in its folders.
   Every name, email and place is made up. */
'use strict';
const R = require('./_app.cjs');

const DET = {
  A: ['DEMO FIBER BUILD 2026', 'SN-0001', 'DEMO101', 'ALPHA HILLS', 'T3'],
  B: ['DEMO FIBER BUILD 2026', 'SN-0002', 'DEMO102', 'BRAVO CREEK', 'T3'],
  C: ['DEMO RELOCATION', 'SN-0003', 'DEMO103', 'CHARLIE POINT', 'T5'],
};
const fname = (k) => DET[k].slice(0, 4).join('_');
const CODE = { 'As-plan': 'ASPLAN', 'As-built': 'ASBUILT' };
/** A project of the details k (A, B, C): { name, meta }. */
function proj(k, purpose, more) {
  const [p, s, l, n, t] = DET[k];
  return { name: `${fname(k)}_${CODE[purpose]}`, meta: { mode: 'survey', purpose, territory: t, serial: s, plaId: l, siteName: n, siteFields: [['Project Name', p], ['Serial Number', s], ['PLA ID', l], ['Site name', n]], ...(more || {}) } };
}
const NAME = { AP: `${fname('A')}_ASPLAN`, AB: `${fname('A')}_ASBUILT`, BP: `${fname('B')}_ASPLAN`, CP: `${fname('C')}_ASPLAN` };
/** The four made-up projects: A (As-Plan 3 poles, As-Built 2), B (As-Plan 2), C (As-Plan, no record). */
function projects() {
  const P = {}, put = (x, n, tag, day) => { P[x.name] = { meta: x.meta, recs: n ? R.poles(x.name, n, { tag }).map((r) => ({ ...r, created: `${day}T08:00:00.000Z`, updated: `${day}T09:00:00.000Z` })) : [] }; };
  put(proj('A', 'As-plan', { startDate: '2026-11-01' }), 3, 'pn1', '2026-11-02'); put(proj('A', 'As-built', { startDate: '2026-11-20' }), 2, 'pn2', '2026-11-21');
  put(proj('B', 'As-plan', { startDate: '2026-11-10' }), 2, 'pn3', '2026-11-11'); put(proj('C', 'As-plan', { startDate: '2026-12-01' }), 0);
  return P;
}
/** The rows of the list (box: 'ppRows' or 'taskList'), each set in by its depth: "[folder]" or the task's label. */
const tree = (page, box) => page.evaluate((id) => [...document.getElementById(id).querySelectorAll('[data-pf]')].map((r) => {
  const f = r.classList.contains('pf-fold'), t = f ? `[${r.querySelector('.pf-nm').textContent}]` : (r.querySelector('.pp-name, .tn, .pf-nm') || r).textContent;
  return '  '.repeat(Number(r.style.getPropertyValue('--d')) || 0) + t; }), box || 'ppRows');
const menu = (page) => page.evaluate(() => (document.getElementById('pfMenu').hidden ? null : [...document.querySelectorAll('#pfMenu button, #pfMenu hr')].map((b) => (b.tagName === 'HR' ? '-' : b.textContent))));
const pick = async (page, label) => { await page.click(`#pfMenu button:text-is("${label}")`); await page.waitForTimeout(250); };
/** The row of a folder (by its name) or of a task (by its project's name). */
const row = (page, key) => page.evaluateHandle((k) => [...document.querySelectorAll('#ppRows [data-pf]')].find((r) => (r.classList.contains('pf-fold') ? r.querySelector('.pf-nm').textContent === k : r.dataset.name === k)), key);
const rightClick = async (page, key) => { const h = await row(page, key); await h.asElement().scrollIntoViewIfNeeded(); await h.asElement().click({ button: 'right', position: { x: 150, y: 12 } }); await page.waitForTimeout(150); };
/** New project opened from the pane, its territory and details typed ([Project Name, Serial Number, PLA ID, Site name]), a survey of a type. */
async function form(page, terr, det, purpose) {
  await page.click('#ppNew'); await page.waitForSelector('#newProj:not([hidden])'); await page.waitForTimeout(250);
  if (terr) await page.click(`#npTerrChips .chip[data-t="${terr}"]`);
  for (const [i, v] of (det || []).entries()) await page.fill(`#npSiteFields input >> nth=${i}`, v);
  if (purpose) { await page.click('#npCatCards [data-cat="survey"]'); await page.click(`#npPurposeChips [data-p="${purpose}"]`); }
  await page.waitForTimeout(150);
}
const made = async (page) => { for (let i = 0; i < 60; i++) { await page.waitForTimeout(100); if (await page.evaluate(() => document.getElementById('newProj').hidden && document.getElementById('busy').hidden)) break; } await page.waitForTimeout(500); return page.evaluate(() => window.__polecam.S.project); };
const formOpen = (page) => page.evaluate(() => !document.getElementById('newProj').hidden);
/** Which project is in which folder (the folders' names, the outermost first). */
const where = (page) => page.evaluate(() => { const S = window.__polecam.S, F = new Map((S.projFolders || []).map((f) => [f.id, f])), up = (id) => { const o = []; let f = F.get(id); while (f) { o.unshift(f.name); f = F.get(f.parent); } return o.join(' > '); }; return Object.fromEntries([...S.projects].sort().map((n) => [n, up((S.meta[n] || {}).folder)])); });

module.exports = { ...R, DET, NAME, fname, proj, projects, tree, menu, pick, row, rightClick, form, made, formOpen, where };
