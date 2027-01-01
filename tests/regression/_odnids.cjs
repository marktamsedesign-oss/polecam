/* Shared by the ODN tests on IDs and ODF ports (beta 7.83). Not a test itself (its name starts with "_"). Every name, number and place is made up (_odnnet.cjs). */
'use strict';
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs'), PRE = 'DMO1-OLT-07_';
/** The boxes' IDs on the records: { 'DP-A2': 'L901/L901_N01', … }. */
const ids = (page) => page.evaluate(() => { const V = window.__polecam; return Object.fromEntries(V.points.filter((p) => p.project === V.S.project && p.nap).map((p) => [p.poleId, p.nap2 ? `${p.napId}/${p.nap2Id}` : p.napId]).sort()); });
const WANT = { 'DP-A2': 'L901/L901_N01', 'DP-A3': 'L901_N02', 'DP-A5': 'L902/L902_N01', 'DP-A6': 'L902_N02', 'DP-A7': 'L902_N03', 'DP-B2': 'L906/L906_N01', 'DP-B3': 'L906_N02', 'DP-D1': 'L901_N03', 'DP-D2': 'L901_N04' };
const withPre = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.split('/').map((x) => PRE + x).join('/')]));
/** The made-up network as a project, its NAPs numbered along the route; o.pre 1: the OLT ID in front; more: put on its records by pole ID { 'DP-A3': { … } }. */
const project = (P, o, more) => { const L = W.toApp(P); Object.assign(L.meta, { odn: { ver: 2, nap: 16, ord: 1, ...o }, siteFields: [['Project Name', P], ['PLA ID', ''], ['OLT ID', 'DMO1-OLT-07'], ['OLT Name', 'DEMO OLT'], ['Site Name', '']] }); for (const r of L.recs) if ((more || {})[r.poleId]) Object.assign(r, more[r.poleId]); return { [P]: { recs: L.recs, meta: L.meta } }; };
/** The LCP of an ODF port fed from another port, on the splicing's drawing, and named by it. (changed on purpose in Beta 8.1, the owner, 31 Dec 2026: "the same with the Access/Core"; "transfer the LCP ID on which port it is being use": ACCESS's screen; an LCP is on the port picked for it with its own fiber, or, where
    another LCP is on it, the two fibers are typed onto each other's port, one after the other; both keep their IDs until they are named by their ports, a button) keep: not named. */
async function put(page, fr, P, from, port, keep) {
  await fr.click('[data-view="sld"]'); await fr.waitForSelector('.osh svg'); await fr.evaluate((r) => window.AskPage.panel().open(r), `pt:${W.toApp(P).id('odf')}`); await fr.waitForSelector('#tmType'); const f = await fr.evaluate(([a, b]) => { const B = window.AskPage.state.B, u = (p) => (B.onP[p] || {}).u; return { a: u(a), b: u(b), on: B.lcps.some((l) => l.feed.ok && l.feed.port === b) }; }, [from, port]);
  if (f.on) for (const [u, p] of [[f.a, port], [f.b, from]]) { await fr.fill('#tmType', `F${u} → P${p}`); await fr.click('#tmTypeGo'); await page.waitForTimeout(250); const y = await fr.$('[data-askyes]'); if (y) { await y.click(); await page.waitForTimeout(250); } }
  else { await fr.evaluate((n) => { document.querySelector(`#elp [data-act="efb"][data-f="${n}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })); }, from); await fr.waitForSelector('[data-lcpmv]'); await fr.selectOption('[data-lcpmv]', await fr.evaluate((n) => [...document.querySelectorAll('[data-lcpmv] option')].map((o) => o.value).find((v) => v.startsWith('s|') && v.endsWith(`|${n}`)), port)); }
  await page.waitForTimeout(300); if (!keep && await fr.$('.tmnote [data-act="elno"]')) { await fr.click('.tmnote [data-act="elno"]'); await page.waitForTimeout(250); }
}
/** The splicing page closed, what it changed on the records. */
const closed = async (page, fr) => { await Q.saved(page, fr); await page.evaluate(() => window.__spliceHost.close()); await page.waitForTimeout(1800); };
/** Boxes put on a pole in its form, as a person does, their IDs left to the app: 'NAP 1x16', or 'LCP 1x4' and a second one. */
const boxes = (page, pole, t1, t2) => K.edit(page, pole, ([a, b]) => { const $ = (i) => document.getElementById(i), pick = (e, v) => { e.value = v; if (e.value !== v) throw new Error(`no ${v} in the list`); e.dispatchEvent(new Event('change', { bubbles: true })); };
  if (!$('atNap').checked) $('atNap').click(); pick($('napTypeSel'), a); $('napId').value = ''; if (b) { if (!$('nap2Add').hidden) $('nap2Add').click(); pick($('nap2TypeSel'), b); $('nap2Id').value = ''; } }, [t1, t2 || '']);
/** The network as the app reads it: { l: { pole: 'L901 F2' }, notes: […] }. */
const tree = (page) => page.evaluate(() => { const V = window.__polecam, T = V.odn.tree(), nm = (id) => (V.points.find((p) => p.id === id) || {}).poleId || id; return { l: Object.fromEntries(T.lcps.map((l) => [nm(l.pole), `${l.id} F${l.f}`])), notes: T.notes.map((n) => n.t) }; });
module.exports = { R, N, W, Q, PRE, WANT, ids, withPre, project, put, closed, boxes, K, tree };
