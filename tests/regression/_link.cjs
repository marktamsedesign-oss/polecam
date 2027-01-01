/* Shared by the data link tests (tests/regression/link-*.cjs, beta 7.76; the links: DATA-LINKS.txt). Not a test itself (its name starts with "_"). Every name, number and place is made up.
   What is read is what the user sees or gets (a page's words, a file's words), so a test compares the places with each other. */
'use strict';
const assert = require('node:assert/strict'), R = require('./_app.cjs'), N = require('./_odn.cjs'), Q = require('./_odnpage.cjs');
/** A box's name on its pole in each place: { 'DP-A2 LCP': 'L901', 'DP-A2 NAP': 'L901_N01', … }. */
const KEY = (pole, lcp) => `${pole} ${lcp ? 'LCP' : 'NAP'}`, sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
/** The demo network's names (_odnnet.cjs), as the app numbers them. */
const DEMO = sorted({ 'DP-A2 LCP': 'L901', 'DP-A5 LCP': 'L902', 'DP-B2 LCP': 'L906', 'DP-A2 NAP': 'L901_N01', 'DP-A3 NAP': 'L901_N02', 'DP-D1 NAP': 'L901_N03', 'DP-D2 NAP': 'L901_N04', 'DP-A5 NAP': 'L902_N01', 'DP-A6 NAP': 'L902_N02', 'DP-A7 NAP': 'L902_N03', 'DP-B2 NAP': 'L906_N01', 'DP-B3 NAP': 'L906_N02' });
/** On the records of the open project. */
const onRecords = async (page) => sorted(Object.fromEntries(await page.evaluate(() => { const V = window.__polecam, o = []; V.points.filter((p) => p.project === V.S.project && p.nap).forEach((p) => { const b = p.boq || {}; o.push([`${p.poleId} ${/lcp/i.test(b.napType) ? 'LCP' : 'NAP'}`, p.napId || '']); if (p.nap2) o.push([`${p.poleId} ${/lcp/i.test(b.nap2Type) ? 'LCP' : 'NAP'}`, p.nap2Id || '']); }); return o; })));
/** On the ODN network page: its words, and the names on its rows. */
async function networkPage(page) {
  await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(500); const words = await page.evaluate(() => document.getElementById('odnNetB').innerText), o = {}, L = words.split('\n').map((x) => x.trim()).filter(Boolean);
  L.forEach((t, i) => { let m = /^(.+?) · (?:\d+ × )?1:\d+ · at (DP-[A-Z0-9]+)/.exec(t); if (m) o[KEY(m[2])] = m[1]; else if ((m = /^F\d+ · ODF (?:F|port )\d+(?: \(F\d+\))? · at (DP-[A-Z0-9]+)/.exec(t))) o[KEY(m[1], 1)] = L[i - 1]; });
  const notes = await page.evaluate(() => [...document.querySelectorAll('.odnnote span')].map((x) => x.textContent)); await R.closeAll(page); return { words, names: sorted(o), notes };
}
/** On the plan, as the plan is made: each pole's boxes. */
const onPlan = async (page) => sorted(Object.fromEntries(await page.evaluate(async () => { const J = await window.__polecam.planJobNow(), o = []; J.pts.filter((p) => p.nap).forEach((p) => { o.push([`${p.poleId} ${/lcp/i.test(p.napType) ? 'LCP' : 'NAP'}`, p.napId]); if (p.nap2) o.push([`${p.poleId} ${/lcp/i.test(p.nap2Type) ? 'LCP' : 'NAP'}`, p.nap2Id]); }); return o; })));
/** In the KMZ: the network's own folders. */
async function inKmz(page) {
  const kml = await page.evaluate(() => window.__polecam.xc.kmz()), o = {}, v = (p, k) => (new RegExp(`<Data name="${k}"><value>([^<]*)</value>`).exec(p) || [])[1];
  kml.split('<Placemark>').slice(1).map((p) => p.split('</Placemark>')[0]).forEach((p) => { const pole = v(p, 'on_pole'), nap = v(p, 'nap'), lcp = v(p, 'fed_by'); if (!pole || !nap) return; o[KEY(pole)] = nap; if (/<styleUrl>#odn_lcp</.test(p)) o[KEY(pole, 1)] = lcp; }); return { kml, names: sorted(o) };
}
/** On the ODN splicing page (fr) as it is open: the names on its Fibers screen, each LCP's ODF port, the two drawings' words, the fiber table's rows, what is to fix. */
async function onSplicing(fr) {
  await fr.click('[data-view="fib"]'); await fr.click('[data-by="lcp"]'); await fr.waitForSelector('.olcp');
  const s = await fr.evaluate(() => { const ST = window.AskPage.state, t = (e) => e.textContent.replace(/\s+/g, ' ').trim(), o = {}, words = (k) => ST.sheets[k].flatMap((h) => h.prims).filter((q) => q.k === 'tx' && q.part !== 'title').map((q) => q.s);
    document.querySelectorAll('[data-act="out"][data-lcp][data-out]').forEach((b) => { const x = ST.B.lcp[b.dataset.lcp].outs[+b.dataset.out], to = !x.cap && ST.B.nap[x.to]; if (!to) return; const say = t(b.querySelector('small')), pole = /\bDP-[A-Z0-9]+/.exec(say); if (pole && pole[0] !== to.at) throw new Error(`${say}: ${to.at}`); o[`${to.at} NAP`] = t(b.querySelector('b')); });
    return { names: o, page: document.body.innerText, ftp: ST.R.ftp.map((r) => ({ port: r.port, fiber: r.fiber, far: r.far })), fix: ST.B.issues.map((x) => x.t) }; });
  const ports = {}; s.ftp.forEach((r) => { const m = /^(.*) \(1:4\) · (DP-[A-Z0-9]+)/.exec(r.far); if (m) { ports[m[2]] = r.port; s.names[KEY(m[2], 1)] = m[1]; } });
  const draw = {}; for (const k of ['sld', 'det']) { await fr.click(`[data-view="${k}"]`); await fr.waitForSelector('.osh svg'); draw[k] = await fr.evaluate((v) => window.AskPage.state.sheets[v].flatMap((h) => h.prims).filter((q) => q.k === 'tx' && q.part !== 'title').map((q) => q.s), k); }
  await fr.click('[data-view="fib"]'); return { ...s, names: sorted(s.names), ports, draw };
}
/** A file of the splicing page's Export menu (k: pdf, dxf, zip, ftp, ftppdf): { name, buf }. */
async function exported(page, fr, k) {
  await page.evaluate(() => { window.__got = []; const H = window.__spliceHost; if (!H.__was) { H.__was = H.deliver; H.deliver = (n, d) => { const u = typeof d === 'string' ? new TextEncoder().encode(d) : new Uint8Array(d); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); window.__got.push({ name: n, b64: btoa(s) }); return Promise.resolve(); }; } });
  await fr.click('#exportBtn'); await fr.click(`[data-ex="${k}"]`); for (let i = 0; i < 100 && !(await page.evaluate(() => window.__got.length)); i++) await page.waitForTimeout(100); const f = await page.evaluate(() => window.__got[0]); assert.ok(f, `the ${k} file`); return { name: f.name, buf: Buffer.from(f.b64, 'base64') };
}
/** The loss form (Excel): the names on its summary, by pole; its sheets' names; every word in it. */
async function lossForm(page, fr) {
  await fr.click('#exportBtn'); const [d] = await Promise.all([page.waitForEvent('download'), (async () => { await fr.click('[data-ex="opm"]'); for (let i = 0; i < 100; i++) { await page.waitForTimeout(150); if (await page.evaluate(() => { const b = document.getElementById('sendBox'); return !!b && !b.hidden; })) { await page.evaluate(() => document.getElementById('sendSave').click()); break; } } })()]), Z = Object.fromEntries(R.zipFiles(require('node:fs').readFileSync(await d.path()))), un = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'), o = {}; const str = Object.keys(Z).filter((n) => /sharedStrings|worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => parseInt(/\d+/.exec(a) || 0, 10) - parseInt(/\d+/.exec(b) || 0, 10)).map((n) => (Z[n].toString('utf8').match(/<t[^>]*>[^<]*<\/t>/g) || []).map((t) => un(t.replace(/<[^>]+>/g, ''))));
  (str[0] || []).forEach((t, i, A) => { if (/^DP-[A-Z0-9]+$/.test(t)) o[KEY(t)] = A[i - 1]; }); return { names: sorted(o), sheets: (Z['xl/workbook.xml'].toString('utf8').match(/<sheet [^>]*name="[^"]*"/g) || []).map((x) => un(/name="([^"]*)"/.exec(x)[1])), words: str.flat() };
}
/** The id of the open project's record with that pole ID. */
const idOf = (page, poleId) => page.evaluate((k) => { const V = window.__polecam, p = V.points.find((x) => x.project === V.S.project && x.poleId === k); if (!p) throw new Error(`no ${k}`); return p.id; }, poleId);
/** A pole's record changed in its form, as a person does: f runs in the open form (with arg), then Save. */
async function edit(page, poleId, f, arg) {
  await R.closeAll(page); await page.evaluate((i) => window.__polecam.openEditorFor(i), await idOf(page, poleId)); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(400);
  await page.evaluate(f, arg); await page.waitForTimeout(150);
  await page.evaluate(() => { const L = [...document.querySelectorAll('#editor button')].filter((b) => b.textContent.trim() === 'No loop'), row = L.length && L[0].parentElement; if (row && /Required in an As-Built/.test(row.parentElement.textContent) && !row.querySelector('[aria-pressed="true"]')) L[0].click(); }); // (an As-Built asks each pole's loop)
  await page.click('#edSave'); await page.waitForTimeout(700); if (await page.evaluate(() => !document.getElementById('editor').hidden)) throw new Error(`not saved: ${await page.evaluate(() => (window.__said || []).slice(-1)[0])}`); const q = await page.evaluate(() => (document.getElementById('askBox').hidden ? null : document.getElementById('askBox').innerText)); if (q) throw new Error(`asked: ${q}`); await R.closeAll(page); await N.synced(page);
}
/** The LCP and NAP taken off a pole in its form. */
const takeBoxes = (page, poleId) => edit(page, poleId, () => { const c = document.getElementById('atNap'); if (!c.checked) throw new Error('no box on it'); c.click(); });
/** Only the NAPs' names of a list (the loss form lists NAPs). */
const naps = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => / NAP$/.test(k)));
/** The BOQ's rows as { 'NAP|1:16': 9, … } ; opt: the rows as they are. */
const boq = async (page) => Object.fromEntries((await page.evaluate(() => window.__polecam.boqRows())).map((r) => [`${r[0]}|${r[1]}`, r[3]]));
/** Export › BOQ, as a person does, its questions answered with their last button: { head, rows, notes, asks (the questions) } of its BOQ sheet, as they go into the Excel file. */
async function boqFile(page) {
  await R.closeAll(page); await page.evaluate(() => { const X = window.PoleReports; if (!X.__was) { X.__was = X.buildXlsxParts; X.buildXlsxParts = function (L) { window.__xl = L.map((h) => ({ name: h.name, rows: h.rows.map((r) => Array.from(r, (c) => (c && typeof c === 'object' ? c.v : c == null ? '' : c))) })); return X.__was.apply(this, arguments); }; } window.__xl = null; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(500);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doBoq').click(); }); const asks = [];
  for (let i = 0; i < 300; i++) { await page.waitForTimeout(150); const q = await page.evaluate(() => { const a = document.getElementById('askBox'); if (!a.hidden) { const t = a.innerText, B = [...a.querySelectorAll('.row button')]; B[B.length - 1].click(); return t; } return window.__xl && !document.getElementById('resultBox').hidden ? 1 : 0; }); if (q === 1) break; if (q) asks.push(q); }
  const L = await page.evaluate(() => window.__xl); assert.ok(L, 'the BOQ file'); const T = L.find((h) => h.name === 'BOQ').rows, h = T.findIndex((r) => r[0] === 'Item'), rest = T.slice(h + 1), n = rest.findIndex((r) => !r.length); await page.evaluate(() => { document.getElementById('resultBox').hidden = true; }); await R.closeAll(page);
  return { head: T[h], rows: n < 0 ? rest : rest.slice(0, n), notes: n < 0 ? [] : rest.slice(n).map((r) => r[0]).filter(Boolean), asks };
}
/** The export screen's checks before an export, as shown: [{ t: the words, b: its button }]. */
async function exportChecks(page) { await R.closeAll(page); await page.evaluate(() => document.getElementById('exportBtn').click()); await page.waitForTimeout(600); const L = await page.evaluate(() => (document.getElementById('xChecks').hidden ? [] : [...document.querySelectorAll('#xChecks .xchk')].map((e) => ({ t: e.querySelector('span').textContent, b: (e.querySelector('button') || {}).textContent || '', ok: e.classList.contains('ok') })))); await R.closeAll(page); return L; }
module.exports = { exportChecks, boqFile, idOf, edit, takeBoxes, DEMO, KEY, sorted, onRecords, networkPage, onPlan, inKmz, onSplicing, exported, lossForm, naps, boq };
