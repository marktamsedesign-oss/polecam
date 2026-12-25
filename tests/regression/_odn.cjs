/* Shared by the ODN regression tests (beta 7.72, tests/regression/odn-*.cjs and network-type-*.cjs). Not a test itself (its name starts with "_").
   Made-up projects only: every name, number and place is made up. */
'use strict';
const R = require('./_app.cjs');
const T0 = R.T0, LA0 = 7.1050, LO0 = 125.6000, RR = 6371008.8, rad = Math.PI / 180;
const dLat = (m) => m / (RR * rad), dLon = (m) => m / (RR * rad * Math.cos(LA0 * rad));
/** A made-up record at x m east and y m north of the made-up middle. */
const at = (x, y) => ({ lat: +(LA0 + dLat(y)).toFixed(8), lon: +(LO0 + dLon(x)).toFixed(8) });
const base = (P, id, x, y) => ({ id, project: P, ...at(x, y), accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: R.JUAN.name });
const pole = (P, id, poleId, x, y, o) => ({ ...base(P, id, x, y), element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', ...(o || {}), boq: { owner: 'Electric', clamp: '8-10', ...((o || {}).boq || {}) } });
const site = (P, id, poleId, kind, x, y, o) => ({ ...base(P, id, x, y), element: 'Site', siteKind: kind || 'Tower', poleId, status: 'Existing', boq: {}, ...(o || {}) });
/** A made-up line of poles 100 m apart from a tower site along one new cable of km; to: a second tower site at its end. (The ids have the project's
    name in them: a record is kept by its id, so two projects can't have the same.) */
function lineProject(P, cab, km, meta, to) {
  const n = Math.round(km * 10), k = P.toLowerCase().replace(/\W/g, ''), ids = [`${k}s1`], recs = [site(P, `${k}s1`, 'DEMO SITE', 'Tower', 0, 0)];
  for (let j = 1; j <= n; j++) { ids.push(`${k}p${j}`); recs.push(pole(P, `${k}p${j}`, `DP-${String(j).padStart(3, '0')}`, j * 100, 0)); }
  if (to) { ids.push(`${k}s2`); recs.push(site(P, `${k}s2`, to, 'Tower', (n + 1) * 100, 0)); }
  const f = { n: 1, fid: 'df1', cab, side: 'auto', ex: false, path: ids, fromSt: '', toSt: '', o: R.JUAN.name, t: T0 };
  return { recs, meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: ids.slice(1).map((id, i) => [ids[i], id, cab]), fibers: [f], ...(meta || {}) } };
}
/** New project, as a person makes it: Survey, its type, the network type (net), ODN's NAP size (nap), an As-Plan to start from (from). see(page): before Create. */
async function newProject(page, o) {
  await R.closeAll(page); await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])');
  await page.click('#newProjBtn'); await page.waitForSelector('#newProj:not([hidden])'); await page.waitForTimeout(300);
  await page.fill('#npName', o.name); await page.click(`#npCatCards [data-cat="${o.cat || 'survey'}"]`); await page.waitForTimeout(200);
  if (!o.cat) await page.click(`#npPurposeChips .chip[data-p="${o.purpose || 'As-plan'}"]`); await page.waitForTimeout(200);
  if (o.from) { await page.selectOption('#npFromPlan', o.from); await page.waitForTimeout(200); }
  if (o.net) await page.click(`#npNetChips [data-v="${o.net}"]`);
  if (o.nap) await page.click(`#npOdnNap [data-v="${+o.nap === 16 ? '16x1' : o.nap}"]`); // (beta 7.77: 16x1, 16x2 or 8: a NAP box has 16 ports, with 1 × 1:16, 2 × 1:8 or 1 × 1:8)
  const seen = o.see ? await o.see(page) : null;
  await page.click('#npCreate');
  for (let i = 0; i < 100; i++) { await page.waitForTimeout(150); if (await page.evaluate((n) => window.__polecam.S.projects.includes(n) && document.getElementById('busy').hidden && document.getElementById('newProj').hidden, o.name)) break; }
  await page.waitForTimeout(500); return seen;
}
/** The chips of a choice: their words, a * after the one chosen, a ! after one that can't be chosen. */
const chips = (page, id) => page.evaluate((x) => [...document.querySelectorAll(`#${x} button`)].map((b) => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '') + (b.disabled ? '!' : '')), id);
const shown = (page, id) => page.evaluate((x) => { const e = document.getElementById(x); return !!e && !e.hidden && e.offsetParent !== null; }, id);
/** Plan style opened (from the menu), as a person does. */
async function openStyle(page) { await R.closeAll(page); await page.evaluate(() => document.getElementById('drawSetBtn').click()); await page.waitForSelector('#drwStyle:not([hidden])'); await page.waitForTimeout(500); }
/** Plan style › Find a setting: what is found for the words typed. */
async function findSetting(page, q) { await page.fill('#plFindQ', q); await page.waitForTimeout(250); return page.evaluate(() => [...document.querySelectorAll('#plFindRes .plfr:not([data-app]) b')].map((b) => b.textContent)); }
/** Projects › the open project's details, opened. */
async function openDetails(page) { await R.closeAll(page); await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])'); await page.evaluate(() => { const e = document.getElementById('netRow'); for (let d = e.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; }); await page.waitForTimeout(300); }
const V = require('./_nav.cjs');
/** The made-up template with the plan's blocks, for env.open's seed. */
const B = require('../seed-blocks.cjs'), SEED = [B.withText(B.withBlocks(B.withBlocks(require('./_plan.cjs').SEED_BL, 'proposed NAP', B.NAP_BLOCKS), 'existing NAP', ['existing LCP', 'existing Double NAP']), 'proposed LCP', 'NAP', 'L4'), 'plan-seed-made-up-blocks.dxf'];
/** The Drawing opened with its plan made; again(page): after a change, once its plan is made anew. */
async function drawing(page) { await R.closeAll(page); await page.evaluate(() => { const S = window.__polecam.S; S.exp = { ...(S.exp || {}), dxfMode: 'tpl' }; S.drwGuideOff = true; window.__polecam.persist(); }); await V.drawing(page); await V.planShown(page); }
const items = (page) => page.evaluate(() => window.__polecam.drwMv().items.map((m) => m.id));
/** A record picked on the Drawing, as the app's own links pick it; its card's words. */
async function pick(page, id) { await page.evaluate((i) => window.__polecam.drwShow(i), id); await page.waitForTimeout(350); return V.card(page); }
/** Until the app has written what the network gives (it does so a moment after a change). */
async function synced(page) { await page.waitForTimeout(300); await page.evaluate(() => window.__polecam.odn.sync()); await page.waitForTimeout(200); }
module.exports = { synced, SEED, drawing, items, pick, planShown: V.planShown, T0, at, pole, site, lineProject, newProject, chips, shown, openStyle, findSetting, openDetails };
