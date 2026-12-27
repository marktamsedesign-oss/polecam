/* The app with a made-up town and its roads, for the tests of beta 7.82 (Auto design along the roads, closures, new poles). Not a test itself (its name starts with "_"). */
'use strict';
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odntown.cjs'), Q = require('./_odnpage.cjs');
const NAPS = ['s1_1', 's1_3', 's1_5', 's1_7', 's2_2', 's2_5', 's3_2', 's3_4', 's3_6'];
/** Three streets; the main street's end and its corner with the third street have no poles. o.ver: the ODN version. */
const town = () => { const I = W.nap(W.town({ nx: 3, ny: 2 }), NAPS); I.records = I.records.filter((r) => !['m11', 'm12', 's3_1'].includes(r.id)); return I; };
async function open(env, P, o) {
  o = o || {}; const I = o.I || town(), L = W.toApp(I, P); L.meta.odn.ord = 1; L.meta.odn.ver = o.ver || 2; if (o.with) o.with(L);
  const V = await env.open({ dev: o.dev || R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta }, ...(o.more || {}) } }); V.page.setDefaultTimeout(15000); await V.page.route('**/api/interpreter', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(W.osm(I)) })); await N.synced(V.page); return { ...V, id: L.id };
}
const propose = async (page) => { await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.click('[data-odl="auto"]'); await page.waitForFunction(() => window.__polecam.odn.design() && !document.getElementById('odlCard').hidden, null, { timeout: 20000 }); await page.waitForTimeout(300); };
const accept = async (page) => { await page.click('#odlOk'); await page.waitForSelector('#cloBar [data-clo="odlundo"]', { timeout: 15000 }); await page.waitForTimeout(300); };
const design = async (page, hide) => { await propose(page); await accept(page); if (hide) { await page.click('#cloBar [data-clo="odlhide"]'); await page.waitForTimeout(500); } await page.evaluate(() => { const b = document.querySelector('#cloBar:not([hidden]) [data-clo="ok"]'); if (b) b.click(); }); await page.waitForTimeout(200); };
/** All that is kept, but when and by whom. */
const kept = (page) => page.evaluate(() => { const p = window.__polecam, m = p.S.meta[p.S.project]; return { r: p.points.filter((x) => x.project === p.S.project).map((x) => { const { updated, updatedBy, ...y } = x; return y; }).sort((a, b) => (a.id < b.id ? -1 : 1)), l: m.links, f: m.fibers, lock: (m.odn || {}).lock || null }; });
/** The network as the app reads it: names, IDs, what is on what. */
const net = (page) => page.evaluate(() => { const T = window.__polecam.odn.tree(), at = new Map(window.__polecam.points.map((p) => [String(p.id), p.poleId])), C = new Map(T.cables.map((c) => [c.fid, c.name])); return { cables: T.cables.map((c) => [c.name, c.up ? C.get(c.up) : '', at.get(String(c.ids[0])), at.get(String(c.ids[c.ids.length - 1]))].join(' | ')).sort(), lcps: T.lcps.map((l) => [l.id, C.get(l.fid), at.get(String(l.pole)), l.f].join(' | ')).sort(), naps: T.naps.map((z) => [z.id, at.get(String(z.pole))].join(' | ')).sort(), notes: T.notes.map((n) => n.t) }; });
const clos = (page) => page.evaluate(() => window.__polecam.points.filter((p) => p.project === window.__polecam.S.project && p.closure).map((p) => [p.poleId, p.closureId || '']).sort());
const goTo = async (page, poleId, z) => { await page.evaluate(([k, q]) => { const V = window.__polecam, p = V.points.find((x) => x.poleId === k); V.map.setView([+p.lat, +p.lon], q, { animate: false }); }, [poleId, z || 19]); await page.waitForTimeout(600); };
const frame = async (page) => { for (let i = 0; i < 100; i++) { const f = page.frames().find((x) => /vendor\/odn\/splice\.html/.test(x.url())); if (f && await f.evaluate(() => !!(window.AskPage && window.AskPage.state && window.AskPage.state.ready)).catch(() => false)) return f; await page.waitForTimeout(100); } throw new Error('no splicing page'); };
module.exports = { R, N, W, Q, NAPS, town, open, propose, accept, design, kept, net, clos, goTo, frame };
