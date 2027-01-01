/* (stage 11, small) The owner (the CEF editor's Site tab, Site name and Site ID greyed): "the CEF plan shows the site details (name and ID) for
   the CEF project details.. CEF details can be the same as the project but can also be different so allow user to edit this details and adjust
   the drawing details export to pdf or plan. Soon this CEF will be the homing details required for the splicing details."
   (beta 7.21, CEF site details) The owner: "under CEF, can this part of CEF plan information regarding sites be reduce to site details only?
   remove the serial number of the project since it is not related to the site... allow it do be edit also on the CEF site details if needed
   including the Project name w/ initial value from the project details."
   Run: node --test tests/cef-site.spec.cjs (or python3 tests/run_all.py --only cef-site).
   A made-up As-Plan project (Project details: Project Name DEMO RELOC, Serial Number OWO-0000-002, Site name DEMO_SITE, PLA ID DEMO-0002) with
   a site pin and its CEF plan (the editor's made-up sample site, not marked sample):
   - Site details: Project name, Site name and Site ID are the project's and can be changed (no longer greyed); Serial / reference blank; the
     coordinates stay the pin's (greyed); no Same as the project while they are the project's; a plan never edited keeps no site.own. Its
     sheets print the site details only: the project's serial number on no cover or title strip (the app's own title strips and cover, the DXF
     on the generic CEF template, where the title block's lines close up as the app's own do, the PDF); (beta 7.40, CEF site label) only as a
     line of its own in the site label over the tower, on the isometric and the top view.
   - Typed: the plan's own (site.own), Same as the project shows with the project's values; every output prints the plan's: the DXF on the
     generic CEF template and on a client's (their title blocks and cover), the older kind of DXF, the PDF (pdftotext), the KML, the README and
     the files' names, the Drawing export's CEF files (its folder); none prints the project's. The app reads them from one place
     (__polecam.cef.site, cefSiteOf in app.js).
   - Opened again: kept; the project's site name changed: the plan keeps its own, the hint names the project's new one. Same as the project: the
     project's again (no site.own). Only the ID typed: the name follows the project, the ID stays; the project's ID typed back: no longer own.
   - (beta 7.21) The project name typed: the plan's own (site.own.link) on the cover and every title strip, the PDF and the DXF; Same as the
     project puts the project's back (Undo the plan's again); not typed, it follows the project when the project's is renamed; the project's
     typed back: no longer own. The serial / reference typed: on the cover and in every title strip (the app's sheets, the DXF on the template,
     the older DXF, the PDF), the title block's six lines as before; cleared: gone again. A CEF-Plan project's plan (no site pin): its project
     name its own too.
   - (beta 7.40, CEF site label) the site label over the tower: Project details' site name, PLA ID and serial number by default (the CEF's site ID, the same
     as the PLA ID, once), kept with the plan (site.prj); the Site label row of Site details; on the isometric and the top view of the app's sheets, the DXF
     on the template, the older DXF and the PDF, never on the cover or in a title strip; a line off (site.tl): gone everywhere; every line off: no label;
     back on in its usual place; one line up; larger and smaller; a text typed kept as lines change, Use project details takes the lines back; saved. A
     value the project does not have: no line for it; the CEF's own site ID typed: a line of its own. Test 2 turns the project's lines off, so that the
     plan's own details alone show.
   Uses an isolated browser profile and a local HTTP server on a free port; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { chromium } = require('playwright');
const T = require('../app/dxftpl.js');

const root = path.resolve(__dirname, '..', 'app');
const SEED = fs.readFileSync(path.join(__dirname, 'fixtures', 'cef-seed-made-up.dxf'), 'utf8');
const PDFTOTEXT = !spawnSync('pdftotext', ['-v']).error;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'gesaa-cefsite-'));
let server, browser, base;
before(async () => {
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(await fsp.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); fs.rmSync(TMP, { recursive: true, force: true }); });

const NAME = 'DEMO CEF SITE TEST', T0 = '2026-11-01T08:00:00.000Z', PROJ = 'DEMO RELOC', SERIAL = 'OWO-0000-002';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const RECS = [['s1', 'CC-9001', 7.10465, 125.6010], ['s2', 'CC-9002', 7.10470, 125.6050]].map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Existing', lat, lon, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric' } }))
  .concat([{ id: 'site1', project: NAME, element: 'Site', poleId: 'SITE-0001', status: 'Proposed', lat: 7.10490, lon: 125.6030, created: '2026-11-01T08:09:00.000Z', updated: T0, takenAt: T0, by: USER.name }]);
/** The app with the made-up project (o.cefPlan: a CEF-Plan project, no site pin and no poles; o.sf: its Project details' fields). */
async function open(o = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  const SF = o.sf || [['Project Name', PROJ], ['Serial Number', SERIAL], ['PLA ID', 'DEMO-0002'], ['Site name', 'DEMO_SITE']];      /* ((beta 7.40) o.sf: Project details of its own) */
  await page.evaluate(async ({ RECS, NAME, USER, SF, purpose }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      meta: { [NAME]: { mode: 'survey', purpose, contractor: 'DEMO CONTRACTOR', links: [], cables24: true, siteFields: SF } } }));
  }, { RECS: o.cefPlan ? [] : RECS, NAME, USER, SF, purpose: o.cefPlan ? 'CEF-plan' : 'As-plan' });
  await page.goto(base + 'index.html');
  await page.waitForFunction((n) => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length >= n, o.cefPlan ? 0 : 1, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  return { ctx, page, errors };
}
/** The CEF plan of the site pin (o.cefPlan: the CEF-Plan project's plan) opened in its editor (start: with the made-up sample site, not marked
    sample), on its Site tab. */
async function cef(page, start, o = {}) {
  assert.equal(await page.evaluate((p) => window.__polecam.cef.open(null, p ? {} : { pin: 'site1' }), !!o.cefPlan), true);
  let fr = null;
  for (let i = 0; i < 80; i++) { await page.waitForTimeout(300); fr = page.frames().find((f) => /modules\/cef\/cef\.html/.test(f.url())); if (fr && await fr.evaluate(() => !!(window.CEF && CEF.ready && CEF.ready())).catch(() => false)) break; fr = null; }
  assert.ok(fr, 'the editor is ready');
  if (start) await fr.evaluate(() => { const s = sampleSite(); s.sample = false; CEF.test.start(s); CEF.flush(); });
  await fr.evaluate(() => { openTab = 'site'; tab = tabSync = 'site'; sel = null; refresh(true); });
  await page.waitForTimeout(300);
  return fr;
}
/** (beta 7.40, CEF site label) A line of Site details' Site label tapped on or off (k: name, pla, ser, id). */
const tlTap = async (fr, k) => { await fr.click(`#f_site_tl_${k}`); await fr.waitForTimeout(250); };
const close = async (page) => { await page.evaluate(() => window.__cefHost.close()); await page.waitForTimeout(600); };
/** Types in a field of the Site tab as a user does (each key an input event, then the change when it is left). */
async function type(fr, k, v) {
  const sel = `#f_${k.replace(/\W/g, '_')}`;
  await fr.fill(sel, v); await fr.evaluate((s) => document.querySelector(s).dispatchEvent(new Event('change', { bubbles: true })), sel); await fr.waitForTimeout(250);
}
const form = (fr) => fr.evaluate(() => { const g = (k) => document.getElementById('f_' + k.replace(/\W/g, '_')), b = document.querySelector('[data-a="site-same"]');
  return { name: g('site.name').value, id: g('site.id').value, nameOff: g('site.name').disabled, idOff: g('site.id').disabled, latOff: g('site.lat').disabled, lonOff: g('site.lon').disabled, lat: g('site.lat').value, lon: g('site.lon').value,
    link: g('site.link') ? g('site.link').value : null, linkOff: g('site.link') ? g('site.link').disabled : null, serial: g('site.serial') ? g('site.serial').value : null, serialOff: g('site.serial') ? g('site.serial').disabled : null,
    same: !!b, sameHint: b ? b.parentElement.querySelector('.sitesame').textContent : '', hints: [...document.querySelectorAll('.hint')].map((h) => h.textContent).join(' | '), who: document.getElementById('who').textContent }; });
const stored = (page) => page.evaluate(() => { const p = window.__polecam.cef.plans()[0]; return { id: p.id, site: p.sk.site }; });
const siteOf = (page, id) => page.evaluate(({ id }) => window.__polecam.cef.site(null, id), { id });
const setTpl = (page, t) => page.evaluate((t) => { window.__gesaaCefTplTest = t; }, t);
/** The editor's files (planFiles), as text (the DXF, the README, the KML) or base64 (the PDF). */
const files = (fr) => fr.evaluate(async () => {
  const F = await planFiles(), out = {};
  for (const f of F.files) { if (typeof f.data === 'string') out[f.name] = f.data; else { let bin = ''; const u = f.data; for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); out[f.name] = 'b64:' + btoa(bin); } }
  return { tpl: F.tpl, files: out };
});
const pick = (F, re) => F.files[Object.keys(F.files).find((n) => re.test(n))];
const b64 = (s) => Buffer.from(String(s).replace(/^b64:/, ''), 'base64');
function pdfText(bytes) { const f = path.join(TMP, `cef-${Date.now()}-${Math.random().toString(36).slice(2)}.pdf`); fs.writeFileSync(f, bytes); return String(execFileSync('pdftotext', ['-layout', f, '-'])).replace(/\s+/g, ' '); }
/** The PDF's pages, each its text (pdftotext; null without it). */
function pdfPages(bytes) {
  if (!PDFTOTEXT) return null; const f = path.join(TMP, `cef-${Date.now()}-${Math.random().toString(36).slice(2)}.pdf`); fs.writeFileSync(f, bytes);
  const n = +String(execFileSync('pdfinfo', [f])).match(/Pages:\s+(\d+)/)[1];
  return Array.from({ length: n }, (_, i) => String(execFileSync('pdftotext', ['-f', String(i + 1), '-l', String(i + 1), f, '-'])).replace(/\s+/g, ' '));
}
/** Every text of a DXF (its group code 1 and 3 values: texts, attributes, MTEXT, in every space and block), either kind of DXF. */
function dxfTexts(text) { const L = String(text).split(/\r?\n/), out = []; for (let i = 0; i + 1 < L.length; i += 2) if (/^\s*[13]$/.test(L[i])) out.push(L[i + 1]); return out.join('\n'); }
/** (beta 7.21) The editor's own sheets (the app's frame, as its Sheets view and the older DXF have them): each page's centred texts, and the
    strip of the title block; the strip's lines (its 42 mm box, 24 to 66 mm up the sheet), top to bottom; the cover's main lines. */
const sheetsNow = (fr) => fr.evaluate(() => { const sh = appSheets(appSketch(ROOT)); return { strip: { x0: FR.sx0, x1: FR.sx1 }, pages: sh.map((s) => ({ name: s.name, t: s.prims.filter((p) => p.k === 'tx' && p.al === 'c').map((p) => ({ s: p.s, x: p.p[0], y: p.p[1], h: p.h })) })) }; });
const stripOf = (pg, S) => pg.t.filter((t) => Math.abs(t.x - (S.x0 + S.x1) / 2) < 1 && t.y > 24 && t.y < 66).sort((a, b) => b.y - a.y).map((t) => t.s);
/** (beta 7.21) The title block's lines of each sheet of a DXF made on the generic CEF template (its project box: the texts centred on the strip,
    366 mm across, 24 to 66 mm up the sheet), top to bottom: { s, c (the line's middle) }; an empty line is left out. */
function tplStrips(dxf) {
  const d = new T.Doc(dxf), S = T.structure(d), get = (r, c) => { const p = r.find((x, i) => i > 0 && x[0] === c); return p ? p[1] : undefined; }, num = (r, c, v) => { const x = parseFloat(get(r, c)); return Number.isFinite(x) ? x : v; };
  return S.layouts.filter((q) => q.name !== 'Model').sort((a, b) => +get(a.rec, 71) - +get(b.rec, 71)).map((q) => {
    const bn = get(S.br.get(q.brh), 2), ents = bn === '*Paper_Space' ? S.E.filter((e) => String(get(e, 67) || '0').trim() === '1') : S.blocks.get(bn).ents;
    const L = ents.map((e) => { const t = e[0][1], h = num(e, 40, 0), s = (t === 'MTEXT' ? e.filter((p, i) => i > 0 && p[0] === 3).map((p) => p[1]).join('') : '') + String(get(e, 1) || '');
      if (t === 'MTEXT' && +get(e, 71) === 8) return { s, x: num(e, 10, 0), c: num(e, 20, 0) + h / 2 }; if (t === 'TEXT' && +get(e, 72) === 1) return { s, x: num(e, 11, 0), c: num(e, 21, 0) + h / 2 }; return null; })
      .filter((t) => t && t.s.trim() && Math.abs(t.x - 366) < 0.5 && t.c > 24 && t.c < 66).sort((a, b) => b.c - a.c);
    return { name: q.name, lines: L.map((t) => t.s), c: L.map((t) => t.c) };
  });
}
const even = (c) => c.slice(1).every((v, i) => Math.abs(c[i] - v - (c[0] - c[1])) < 1e-3);

test('Site details: the project name, site name and ID are the project\'s and can be changed; no serial / reference; the coordinates stay the pin\'s; a plan never edited keeps no site.own and prints the site details only', async () => {
  const { ctx, page, errors } = await open();
  try {
    const fr = await cef(page, true), f = await form(fr);
    assert.equal(f.name, 'DEMO_SITE'); assert.equal(f.id, 'DEMO-0002'); assert.equal(f.link, PROJ, 'the project name: the project\'s');
    assert.equal(f.serial, '', 'the serial / reference blank (not the project\'s serial number)');
    assert.equal(f.nameOff, false, 'Site name editable'); assert.equal(f.idOff, false, 'Site ID editable'); assert.equal(f.linkOff, false, 'Project name editable (beta 7.21)'); assert.equal(f.serialOff, false);
    assert.equal(f.latOff, true); assert.equal(f.lonOff, true, 'the coordinates locked to the pin');
    assert.equal(+f.lat, 7.1049); assert.equal(+f.lon, 125.603);
    assert.equal(f.same, false, 'no Same as the project while they are the project\'s');
    assert.match(f.hints, /The project name, site name and ID are the project's to start with: change them here for this CEF plan only\. These go on the cover and in the title block of every sheet; the serial \/ reference only when you type one\./);
    assert.match(f.hints, /The coordinates come from the site pin of the project\. To change them, change the pin\./);
    const st = await stored(page);
    assert.equal(st.site.name, 'DEMO_SITE'); assert.equal(st.site.id, 'DEMO-0002'); assert.equal(st.site.own, undefined, 'never edited: no site.own'); assert.equal(st.site.serial, undefined);
    assert.deepEqual(await siteOf(page, st.id), { name: 'DEMO_SITE', id: 'DEMO-0002', link: PROJ, serial: '', own: [] });
    // the site details only: the project's serial number on no cover and in no title strip ((beta 7.40, CEF site label) only as a line of its own in the site
    // label over the tower, on the isometric and the top view: LBL, their pages)
    const sh = await sheetsNow(fr), LBL = sh.pages.map((pg, i) => (/^(ISOMETRIC|TOP VIEW)$/.test(pg.name) ? i + 1 : 0)).filter(Boolean);
    for (const pg of sh.pages.slice(1)) assert.deepEqual(stripOf(pg, sh.strip).slice(0, 3).concat(stripOf(pg, sh.strip).slice(-1)), [PROJ, 'DEMO-0002 DEMO_SITE', 'CABLE ENTRANCE FACILITY', 'AS-PLAN'], `${pg.name}: the title strip, the site details only`);
    assert.deepEqual(sh.pages.map((pg) => [pg.name, pg.t.filter((t) => t.s.includes(SERIAL)).map((t) => t.s)]).filter((q) => q[1].length), [['ISOMETRIC', [SERIAL]], ['TOP VIEW', [SERIAL]]], 'the app\'s own sheets: the serial number in the site label only');
    assert.equal(sh.pages[0].t.find((t) => t.s === 'AS-PLAN').y, 70, 'the cover: AS-PLAN where it is without a serial');
    const F = await files(fr), dxf = pick(F, /_CEF_sheets\.dxf$/);
    assert.equal(F.tpl, 'G-eSAA generic CEF template'); { const L = dxfTexts(dxf).split('\n').filter((t) => t.includes(SERIAL)); assert.ok(L.length === 2 && L.every((t) => t === SERIAL), `the DXF on the template: the serial number in the two site labels only (${L.join(' | ')})`); }
    assert.ok(tplStrips(dxf).every((s) => !s.lines.some((t) => t.includes(SERIAL))), 'the DXF on the template: no serial number in a title block');
    const S5 = tplStrips(dxf).slice(1);
    assert.ok(S5.length >= 4);
    for (const s of S5) { assert.deepEqual([s.lines.length, s.lines[0], s.lines[1], s.lines[2], s.lines[4]], [5, PROJ, 'DEMO-0002 DEMO_SITE', 'CABLE ENTRANCE FACILITY', 'AS-PLAN'], `${s.name}: ${s.lines.join(' | ')}`);
      assert.ok(even(s.c) && Math.abs(s.c[0] - s.c[1] - 7.2) < 1e-3, `${s.name}: the five lines closed up, spread over the box as the app's own (${s.c.join(', ')})`); }
    if (PDFTOTEXT) { const P = pdfPages(b64(pick(F, /_CEF\.pdf$/))); assert.deepEqual(P.map((t, i) => (t.includes(PROJ) && t.includes('DEMO-0002') ? 0 : i + 1)).filter(Boolean), [], 'PDF pages without the site details');
      assert.deepEqual(P.map((t, i) => (t.includes(SERIAL) ? i + 1 : 0)).filter(Boolean), LBL, 'PDF pages with the project\'s serial number: the isometric and the top view (their site label)'); }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('typed in Site details: the plan\'s own site name and ID, printed by every output (the template\'s DXF, the older DXF, the PDF, the KML, the names); Same as the project shows', async () => {
  const { ctx, page, errors } = await open();
  try {
    const fr = await cef(page, true);
    await type(fr, 'site.name', 'DEMO CEF SITE'); await type(fr, 'site.id', 'DEMO-CEF-01');
    await tlTap(fr, 'pla'); await tlTap(fr, 'ser');      /* (beta 7.40, CEF site label) the site label's project lines (the project's PLA ID and serial number) off: the plan's own details only */
    const f = await form(fr);
    assert.equal(f.same, true, 'Same as the project shows');
    assert.equal(f.sameHint, 'From the project: Site name DEMO_SITE · Site ID DEMO-0002');
    assert.equal(f.who, 'DEMO CEF SITE · DEMO-CEF-01');
    await fr.evaluate(() => CEF.flush());
    const st = await stored(page);
    assert.deepEqual([st.site.name, st.site.id, st.site.own], ['DEMO CEF SITE', 'DEMO-CEF-01', { name: 1, id: 1 }], 'kept in the plan (saved)');
    assert.deepEqual([st.site.lat, st.site.lon], [7.1049, 125.603], 'the coordinates the pin\'s');
    assert.deepEqual(await siteOf(page, st.id), { name: 'DEMO CEF SITE', id: 'DEMO-CEF-01', link: PROJ, serial: '', own: ['name', 'id'] }, 'read from one place');
    const no = (t, what) => { assert.ok(!t.includes('DEMO_SITE'), `${what}: not the project's site name`); assert.ok(!t.includes('DEMO-0002'), `${what}: not the project's PLA ID`); };
    // the DXF on the generic CEF template (its title blocks and cover), the PDF, the KML, the README, the names
    let F = await files(fr);
    assert.equal(F.tpl, 'G-eSAA generic CEF template');
    assert.ok(Object.keys(F.files).filter((n) => /\.(pdf|dxf|kml|json)$/.test(n)).every((n) => n.startsWith('DEMO-CEF-01_')), `the files named by the plan's ID: ${Object.keys(F.files).join(', ')}`);
    { const t = dxfTexts(pick(F, /_CEF_sheets\.dxf$/)); assert.ok(t.includes('DEMO CEF SITE') && t.includes('DEMO-CEF-01'), 'the DXF on the template: the plan\'s name and ID'); no(t, 'the DXF on the template'); }
    { const k = pick(F, /\.kml$/); assert.ok(k, 'a KML'); assert.match(k, /<name>DEMO CEF SITE DEMO-CEF-01<\/name>/); no(k, 'the KML'); }
    assert.match(pick(F, /README\.txt$/), /Site: DEMO CEF SITE {2}ID: DEMO-CEF-01/);
    if (PDFTOTEXT) { const t = pdfText(b64(pick(F, /_CEF\.pdf$/))); assert.ok(t.includes('DEMO CEF SITE') && t.includes('DEMO-CEF-01'), 'the PDF'); no(t, 'the PDF'); }
    // on a client's CEF template
    await setTpl(page, { name: 'DEMO CLIENT A3', text: SEED, look: null });
    F = await files(fr); assert.equal(F.tpl, 'DEMO CLIENT A3');
    { const t = dxfTexts(pick(F, /_CEF_sheets\.dxf$/)); assert.ok(t.includes('DEMO CEF SITE') && t.includes('DEMO-CEF-01'), 'the DXF on the client\'s template'); no(t, 'the DXF on the client\'s template'); }
    if (PDFTOTEXT) { const t = pdfText(b64(pick(F, /_CEF\.pdf$/))); assert.ok(t.includes('DEMO CEF SITE') && t.includes('DEMO-CEF-01'), 'the PDF on the client\'s template'); no(t, 'the PDF on the client\'s template'); }
    await setTpl(page, null);
    // the older kind of DXF (no layout tabs, the app's own frame)
    await fr.evaluate(() => { APP.dxf = { old: true }; });
    F = await files(fr);
    { const d = pick(F, /_CEF_sheets\.dxf$/); assert.ok(!/\nCEF-VP-DRAWING\r?\n/.test(d), 'the older kind'); const t = dxfTexts(d); assert.ok(t.includes('DEMO CEF SITE') && t.includes('DEMO-CEF-01'), 'the older DXF'); no(t, 'the older DXF'); }
    await fr.evaluate(() => { APP.dxf = {}; });
    // the Drawing export's CEF plans (made out of sight)
    await close(page);
    const job = await page.evaluate(async () => { const F = await window.__polecam.cef.planFiles(); const f = F.find((x) => /_CEF_sheets\.dxf$/.test(x.name)); return { names: F.map((x) => x.name), dxf: f && f.data }; });
    assert.ok(job.names.length && job.names.every((n) => n.startsWith('CEF_PLAN_DEMO-CEF-01/')), job.names.join(', '));
    { const t = dxfTexts(job.dxf); assert.ok(t.includes('DEMO CEF SITE') && t.includes('DEMO-CEF-01'), 'the Drawing export\'s CEF DXF'); no(t, 'the Drawing export\'s CEF DXF'); }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('opened again: kept; the project renamed: the plan keeps its own; Same as the project; only the ID its own: the name follows the project', async () => {
  const { ctx, page, errors } = await open();
  try {
    let fr = await cef(page, true);
    await type(fr, 'site.name', 'DEMO CEF SITE'); await type(fr, 'site.id', 'DEMO-CEF-01');
    await close(page);
    await page.evaluate((N) => { const S = window.__polecam.S; S.meta[N] = { ...S.meta[N], siteFields: S.meta[N].siteFields.map(([k, v]) => [k, k === 'Site name' ? 'DEMO_SITE_NEW' : v]) }; window.__polecam.persist(); }, NAME);
    fr = await cef(page);
    let f = await form(fr);
    assert.deepEqual([f.name, f.id], ['DEMO CEF SITE', 'DEMO-CEF-01'], 'the plan keeps its own');
    assert.equal(f.sameHint, 'From the project: Site name DEMO_SITE_NEW · Site ID DEMO-0002');
    await fr.click('[data-a="site-same"]'); await fr.waitForTimeout(300);
    f = await form(fr);
    assert.deepEqual([f.name, f.id, f.same, f.who], ['DEMO_SITE_NEW', 'DEMO-0002', false, 'DEMO_SITE_NEW · DEMO-0002'], 'Same as the project: the project\'s again');
    await fr.evaluate(() => CEF.flush());
    let st = await stored(page); assert.equal(st.site.own, undefined, 'no site.own');
    await fr.evaluate(() => document.getElementById('bUndo').click()); await fr.waitForTimeout(300);
    assert.deepEqual([(await form(fr)).name, (await form(fr)).id], ['DEMO CEF SITE', 'DEMO-CEF-01'], 'Undo brings the plan\'s own back');
    await fr.click('[data-a="site-same"]'); await fr.waitForTimeout(300);
    // only the ID its own: the name follows the project
    await type(fr, 'site.id', 'DEMO-CEF-02');
    f = await form(fr); assert.equal(f.sameHint, 'From the project: Site ID DEMO-0002');
    await close(page);
    await page.evaluate((N) => { const S = window.__polecam.S; S.meta[N] = { ...S.meta[N], siteFields: S.meta[N].siteFields.map(([k, v]) => [k, k === 'Site name' ? 'DEMO_SITE_3' : v]) }; window.__polecam.persist(); }, NAME);
    st = await stored(page);
    assert.deepEqual(await siteOf(page, st.id), { name: 'DEMO_SITE_3', id: 'DEMO-CEF-02', link: PROJ, serial: '', own: ['id'] }, 'one place: the project\'s name (as the editor will take it), the plan\'s ID');
    fr = await cef(page);
    f = await form(fr); assert.deepEqual([f.name, f.id], ['DEMO_SITE_3', 'DEMO-CEF-02'], 'the name follows the project, the ID stays the plan\'s');
    // the project's ID typed back: no longer the plan's own
    await type(fr, 'site.id', 'DEMO-0002'); await fr.evaluate(() => CEF.flush());
    f = await form(fr); assert.equal(f.same, false);
    st = await stored(page); assert.equal(st.site.own, undefined);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('(beta 7.21) the project name: the project\'s to start with; typed, the plan\'s own on the cover, every title strip, the PDF and the DXF; Same as the project and Undo; the project renamed: an own one kept, one not typed follows', async () => {
  const { ctx, page, errors } = await open();
  try {
    let fr = await cef(page, true);
    await type(fr, 'site.link', 'DEMO CEF PROJECT');
    let f = await form(fr);
    assert.deepEqual([f.link, f.same, f.sameHint], ['DEMO CEF PROJECT', true, `From the project: Project name ${PROJ}`]);
    await fr.evaluate(() => CEF.flush());
    let st = await stored(page);
    assert.deepEqual([st.site.link, st.site.own], ['DEMO CEF PROJECT', { link: 1 }], 'the plan\'s own (saved)');
    assert.deepEqual(await siteOf(page, st.id), { name: 'DEMO_SITE', id: 'DEMO-0002', link: 'DEMO CEF PROJECT', serial: '', own: ['link'] }, 'read from one place');
    const sh = await sheetsNow(fr);
    assert.ok(sh.pages[0].t.some((t) => t.s === 'DEMO CEF PROJECT') && !sh.pages[0].t.some((t) => t.s === PROJ), 'the cover: the plan\'s project name');
    for (const pg of sh.pages.slice(1)) assert.equal(stripOf(pg, sh.strip)[0], 'DEMO CEF PROJECT', `${pg.name}: the title strip`);
    const F = await files(fr), dx = dxfTexts(pick(F, /_CEF_sheets\.dxf$/));
    assert.ok((dx.match(/DEMO CEF PROJECT/g) || []).length >= 5 && !dx.includes(PROJ), 'the DXF on the template: the cover and every title block, not the project\'s');
    if (PDFTOTEXT) { const P = pdfPages(b64(pick(F, /_CEF\.pdf$/))); assert.deepEqual(P.map((t, i) => (t.includes('DEMO CEF PROJECT') && !t.includes(PROJ) ? 0 : i + 1)).filter(Boolean), [], 'PDF pages without the plan\'s project name, or with the project\'s'); }
    // opened again: kept, though the project is renamed (the hint names the project's new one)
    await close(page);
    await page.evaluate((N) => { const S = window.__polecam.S; S.meta[N] = { ...S.meta[N], siteFields: S.meta[N].siteFields.map(([k, v]) => [k, k === 'Project Name' ? 'DEMO RELOC 2' : v]) }; window.__polecam.persist(); }, NAME);
    fr = await cef(page);
    f = await form(fr); assert.deepEqual([f.link, f.sameHint], ['DEMO CEF PROJECT', 'From the project: Project name DEMO RELOC 2']);
    await fr.click('[data-a="site-same"]'); await fr.waitForTimeout(300);
    f = await form(fr); assert.deepEqual([f.link, f.same], ['DEMO RELOC 2', false], 'Same as the project: the project\'s again');
    await fr.evaluate(() => CEF.flush()); st = await stored(page); assert.equal(st.site.own, undefined, 'no site.own');
    await fr.evaluate(() => document.getElementById('bUndo').click()); await fr.waitForTimeout(300);
    assert.equal((await form(fr)).link, 'DEMO CEF PROJECT', 'Undo brings the plan\'s own back');
    // the project's typed back: no longer own; not typed, it follows the project's when it is renamed
    await type(fr, 'site.link', 'DEMO RELOC 2'); await fr.evaluate(() => CEF.flush());
    f = await form(fr); assert.equal(f.same, false); st = await stored(page); assert.equal(st.site.own, undefined, 'the project\'s typed back: not own');
    await close(page);
    await page.evaluate((N) => { const S = window.__polecam.S; S.meta[N] = { ...S.meta[N], siteFields: S.meta[N].siteFields.map(([k, v]) => [k, k === 'Project Name' ? 'DEMO RELOC 3' : v]) }; window.__polecam.persist(); }, NAME);
    assert.equal((await siteOf(page, st.id)).link, 'DEMO RELOC 3', 'one place: the project\'s, as the editor will take it');
    fr = await cef(page);
    f = await form(fr); assert.deepEqual([f.link, f.same], ['DEMO RELOC 3', false], 'it follows the project');
    assert.ok((await sheetsNow(fr)).pages[0].t.some((t) => t.s === 'DEMO RELOC 3'));
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('(beta 7.21) the serial / reference: typed, on the cover and in every title strip (the app\'s sheets, the DXF on the template, the older DXF, the PDF); cleared, gone again', async () => {
  const { ctx, page, errors } = await open();
  try {
    const fr = await cef(page, true);
    await type(fr, 'site.serial', 'DEMO-REF-01');
    let f = await form(fr); assert.deepEqual([f.serial, f.same], ['DEMO-REF-01', false], 'its own: no Same as the project');
    await fr.evaluate(() => CEF.flush());
    let st = await stored(page); assert.deepEqual([st.site.serial, st.site.own], ['DEMO-REF-01', undefined]);
    assert.equal((await siteOf(page, st.id)).serial, 'DEMO-REF-01');
    let sh = await sheetsNow(fr);
    for (const pg of sh.pages.slice(1)) assert.deepEqual(stripOf(pg, sh.strip).slice(0, 4), [PROJ, 'DEMO-0002 DEMO_SITE', 'DEMO-REF-01', 'CABLE ENTRANCE FACILITY'], `${pg.name}: the title strip`);
    { const C = sh.pages[0].t.filter((t) => t.h >= 9).sort((a, b) => b.y - a.y).map((t) => t.s); assert.deepEqual(C.slice(-3), ['DEMO-0002 - DEMO_SITE', 'DEMO-REF-01', 'AS-PLAN'], `the cover: ${C.join(' | ')}`); }
    let F = await files(fr);
    for (const s of tplStrips(pick(F, /_CEF_sheets\.dxf$/)).slice(1)) { assert.deepEqual(s.lines.slice(0, 4), [PROJ, 'DEMO-0002 DEMO_SITE', 'DEMO-REF-01', 'CABLE ENTRANCE FACILITY'], s.name); assert.ok(s.lines.length === 6 && even(s.c) && Math.abs(s.c[0] - s.c[1] - 6) < 1e-3, `${s.name}: six lines as before`); }
    if (PDFTOTEXT) { const P = pdfPages(b64(pick(F, /_CEF\.pdf$/))); assert.deepEqual(P.map((t, i) => (t.includes('DEMO-REF-01') ? 0 : i + 1)).filter(Boolean), [], 'PDF pages without the serial / reference');
      assert.deepEqual(P.map((t, i) => (t.includes(SERIAL) ? i + 1 : 0)).filter(Boolean), [4, 5], 'the project\'s serial number: in the site label of the isometric and the top view only (beta 7.40)'); }
    await fr.evaluate(() => { APP.dxf = { old: true }; }); F = await files(fr); await fr.evaluate(() => { APP.dxf = {}; });
    assert.ok((dxfTexts(pick(F, /_CEF_sheets\.dxf$/)).match(/DEMO-REF-01/g) || []).length >= 5, 'the older DXF: the cover and every title strip');
    // cleared: gone again
    await type(fr, 'site.serial', '');
    sh = await sheetsNow(fr); assert.ok(!sh.pages.some((pg) => pg.t.some((t) => t.s.includes('DEMO-REF-01'))), 'the sheets: gone');
    F = await files(fr); assert.ok(!dxfTexts(pick(F, /_CEF_sheets\.dxf$/)).includes('DEMO-REF-01'));
    for (const s of tplStrips(pick(F, /_CEF_sheets\.dxf$/)).slice(1)) assert.ok(s.lines.length === 5 && even(s.c), `${s.name}: closed up again`);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('(beta 7.21) a CEF-Plan project\'s plan (no site pin): its project name the project\'s to start with, its own when typed; Same as the project puts the project\'s details back', async () => {
  const { ctx, page, errors } = await open({ cefPlan: true });
  try {
    const fr = await cef(page, true, { cefPlan: true });      /* (the sample site's own name and ID: a CEF-Plan project's plan keeps its own, as before) */
    let f = await form(fr);
    assert.deepEqual([f.link, f.linkOff, f.serial, f.name, f.id], [PROJ, false, '', 'SAMPLE SITE', 'MIN0000']);
    assert.equal(f.sameHint, 'From the project: Site name DEMO_SITE · Site ID DEMO-0002');
    assert.match(f.hints, /The project name is the project's to start with: change it here for this CEF plan only\. These go on the cover/);
    await type(fr, 'site.link', 'DEMO CEF PROJECT');
    f = await form(fr); assert.equal(f.sameHint, `From the project: Project name ${PROJ} · Site name DEMO_SITE · Site ID DEMO-0002`);
    await fr.evaluate(() => CEF.flush());
    let st = await stored(page); assert.deepEqual([st.site.link, st.site.own], ['DEMO CEF PROJECT', { link: 1 }], 'its own, with no site pin too');
    assert.equal((await sheetsNow(fr)).pages[0].t.filter((t) => t.s === 'DEMO CEF PROJECT').length, 1, 'the cover');
    await fr.click('[data-a="site-same"]'); await fr.waitForTimeout(300); await fr.evaluate(() => CEF.flush());
    f = await form(fr); st = await stored(page);
    assert.deepEqual([f.link, f.name, f.id, f.same, st.site.own], [PROJ, 'DEMO_SITE', 'DEMO-0002', false, undefined], 'the project\'s details again');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

/* (beta 7.40, CEF site label) the owner (8 Dec): "on the site details can you put on the site label the details from project details like, Serial Number, PLA ID and
   sitename ... Let the user adjust accordingly to its preferences". The label over the tower: its lines, what the plan keeps (site.tl, site.prj), its size, the
   Site label row of Site details (each line: its key, on or off, what it shows), the text the user typed (the row's "Your text"), and the label's lines where they
   stand on the isometric and the top view of the app's own sheets (top to bottom, with their height). */
const label = (fr) => fr.evaluate(() => { const sh = appSheets(appSketch(ROOT)), L = siteTitle(ROOT).split('\n').filter(Boolean), at = (n) => sh.find((s) => s.name === n).prims.filter((p) => p.k === 'tx' && L.includes(p.s)).sort((a, b) => b.p[1] - a.p[1]).map((p) => [p.s, +p.h.toFixed(3)]), b = document.querySelector('[data-a="tl-proj"]');
  return { lines: L, tl: ROOT.site.tl || null, prj: ROOT.site.prj || null, k: ((ROOT.lab || {}).tid || {}).k || 1, iso: at('ISOMETRIC'), top: at('TOP VIEW'), row: [...document.querySelectorAll('.tlr')].map((r) => [r.querySelector('.eye').id.replace('f_site_tl_', ''), r.querySelector('.eye').getAttribute('aria-pressed') === 'true', r.querySelector('.tlv').textContent]), own: b ? b.parentElement.textContent : '' }; });
test('(beta 7.40) the site label: the project\'s site name, PLA ID and serial number by default (the CEF\'s site ID once); each line on or off and in its order; its size; a text typed kept, Use project details; on the isometric and the top view of every output, never on the cover or in the title block', async () => {
  const { ctx, page, errors } = await open();
  try {
    const fr = await cef(page, true);
    let L = await label(fr);
    assert.deepEqual(L.prj, { name: 'DEMO_SITE', pla: 'DEMO-0002', ser: SERIAL }, 'Project details kept with the plan for its label');
    assert.deepEqual([L.lines, L.tl], [['DEMO_SITE', 'DEMO-0002', SERIAL], null], 'the site name, the PLA ID and the serial number; the site ID (the same as the PLA ID) once; nothing kept while it is as usual');
    assert.deepEqual(L.row, [['name', true, 'DEMO_SITE'], ['pla', true, 'DEMO-0002'], ['ser', true, SERIAL], ['id', true, '= PLA ID']], 'Site details: the Site label row');
    assert.deepEqual([L.iso.map((t) => t[0]), L.top.map((t) => t[0])], [L.lines, L.lines], 'the isometric and the top view: the label, in its order');
    let sh = await sheetsNow(fr);
    assert.ok(!sh.pages[0].t.some((t) => t.s.includes(SERIAL)) && sh.pages.every((pg) => !stripOf(pg, sh.strip).some((s) => s.includes(SERIAL))), 'the cover and the title strips: no serial number (beta 7.21)');
    /* every output: the DXF on the generic template, the older DXF, the PDF: the label's lines on the isometric and the top view */
    let F = await files(fr);
    { const t = dxfTexts(pick(F, /_CEF_sheets\.dxf$/)).split('\n'); assert.deepEqual(L.lines.map((v) => t.filter((x) => x === v).length), [2, 2, 2], 'the DXF on the template: each line on both views'); }
    await fr.evaluate(() => { APP.dxf = { old: true }; }); F = await files(fr); await fr.evaluate(() => { APP.dxf = {}; });
    { const t = dxfTexts(pick(F, /_CEF_sheets\.dxf$/)).split('\n'); assert.deepEqual(L.lines.map((v) => t.filter((x) => x === v).length), [2, 2, 2], 'the older DXF: each line on both views'); }
    if (PDFTOTEXT) { F = await files(fr); const P = pdfPages(b64(pick(F, /_CEF\.pdf$/))); for (const i of [3, 4]) for (const v of L.lines) assert.ok(P[i].includes(v), `PDF page ${i + 1}: ${v}`); }
    /* a line off: gone from the label and every output; every line off: no label; back on: each in its usual place */
    await tlTap(fr, 'ser'); L = await label(fr);
    assert.deepEqual([L.lines, L.tl, L.row], [['DEMO_SITE', 'DEMO-0002'], ['name', 'pla', 'id'], [['name', true, 'DEMO_SITE'], ['pla', true, 'DEMO-0002'], ['id', true, '= PLA ID'], ['ser', false, SERIAL]]], 'the serial number off (its row under the lines that show)');
    sh = await sheetsNow(fr); assert.ok(!sh.pages.some((pg) => pg.t.some((t) => t.s.includes(SERIAL))), 'the serial number on no sheet');
    F = await files(fr); assert.ok(!dxfTexts(pick(F, /_CEF_sheets\.dxf$/)).includes(SERIAL), 'nor in the DXF');
    await tlTap(fr, 'name'); assert.deepEqual((await label(fr)).lines, ['DEMO-0002'], 'the site name off too');
    await tlTap(fr, 'pla'); assert.deepEqual((await label(fr)).lines, ['DEMO-0002'], 'the PLA ID off: the site ID (the same) still shows');
    await tlTap(fr, 'id'); L = await label(fr); assert.deepEqual([L.lines, L.tl, L.iso, L.top], [[], [], [], []], 'every line off: no label');
    for (const k of ['ser', 'name', 'id', 'pla']) await tlTap(fr, k);
    L = await label(fr); assert.deepEqual([L.lines, L.tl], [['DEMO_SITE', 'DEMO-0002', SERIAL], ['name', 'pla', 'ser', 'id']], 'each back in its usual place');
    /* the order: the serial number one line up */
    await fr.click('[data-a="tl-mv"][data-k="ser"][data-d="-1"]'); await fr.waitForTimeout(250); L = await label(fr);
    assert.deepEqual([L.lines, L.tl, L.iso.map((t) => t[0])], [['DEMO_SITE', SERIAL, 'DEMO-0002'], ['name', 'ser', 'pla', 'id'], ['DEMO_SITE', SERIAL, 'DEMO-0002']], 'one line up, on the drawing too');
    /* the size: larger, then smaller than it was */
    const h0 = [L.iso[0][1], L.top[0][1]];
    await fr.click('[data-a="labk"][data-key="tid"][data-d="1"]'); await fr.waitForTimeout(250); L = await label(fr);
    assert.ok(L.k > 1 && L.iso[0][1] > h0[0] && L.top[0][1] > h0[1], `larger: ${L.k} (${h0} to ${L.iso[0][1]}, ${L.top[0][1]})`);
    for (let i = 0; i < 2; i++) { await fr.click('[data-a="labk"][data-key="tid"][data-d="-1"]'); await fr.waitForTimeout(250); }
    L = await label(fr); assert.ok(L.k < 1 && L.iso[0][1] < h0[0] && L.top[0][1] < h0[1], `smaller: ${L.k} (${L.iso[0][1]}, ${L.top[0][1]})`);
    /* a text the user typed for the label: kept as the details change; Use project details takes the lines back */
    await fr.evaluate(() => { sel = { k: 'lab', key: 'tid' }; refresh(true); }); await fr.waitForTimeout(250);
    await type(fr, 'lab.t', 'Demo typed label');
    await fr.evaluate(() => { sel = null; openTab = 'site'; tab = tabSync = 'site'; refresh(true); }); await fr.waitForTimeout(250);
    L = await label(fr); assert.deepEqual([L.lines, L.iso.map((t) => t[0])], [['DEMO TYPED LABEL'], ['DEMO TYPED LABEL']]); assert.match(L.own, /Your text: DEMO TYPED LABEL\s*Use project details/);
    await tlTap(fr, 'ser'); L = await label(fr); assert.deepEqual([L.lines, L.tl], [['DEMO TYPED LABEL'], ['name', 'pla', 'id']], 'a line turned off: the typed text stays');
    await fr.click('[data-a="tl-proj"]'); await fr.waitForTimeout(250); L = await label(fr);
    assert.deepEqual([L.lines, L.own], [['DEMO_SITE', 'DEMO-0002'], ''], 'Use project details: its lines again (the serial number still off)');
    /* saved with the plan */
    await fr.evaluate(() => CEF.flush()); const st = await stored(page);
    assert.deepEqual([st.site.tl, st.site.prj], [['name', 'pla', 'id'], { name: 'DEMO_SITE', pla: 'DEMO-0002', ser: SERIAL }]);
    assert.deepEqual(await siteOf(page, st.id), { name: 'DEMO_SITE', id: 'DEMO-0002', link: PROJ, serial: '', own: [] }, 'the site details as they were');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('(beta 7.40) the site label: a value the project does not have is left out; (stage 36, item 129) the CEF\'s own site ID typed: the project\'s PLA ID no longer on it; Same as the project: back', async () => {
  const { ctx, page, errors } = await open({ sf: [['Project Name', PROJ], ['Serial Number', ''], ['PLA ID', 'DEMO-0002'], ['Site name', 'DEMO_SITE']] });
  try {
    const fr = await cef(page, true);
    let L = await label(fr);
    assert.deepEqual([L.prj, L.lines], [{ name: 'DEMO_SITE', pla: 'DEMO-0002' }, ['DEMO_SITE', 'DEMO-0002']], 'no serial number: no line for it');
    assert.deepEqual(L.row[2], ['ser', true, 'none'], 'the row says it has none');
    await type(fr, 'site.id', 'DEMO-CEF-01'); L = await label(fr);
    /* (stage 36, item 129) the owner: "if there is an added details on SITE NAME / ID, that would be treated as site name of that tower or site": an ID of its
       own, so the project's PLA ID (the project's own site's) is not on this site's label; its row says so */
    assert.deepEqual(L.lines, ['DEMO_SITE', 'DEMO-CEF-01'], 'the CEF\'s own site ID typed: its own ID, not the project\'s PLA ID');
    assert.deepEqual(L.row.slice(0, 3), [['name', true, 'DEMO_SITE'], ['pla', true, 'not this site\'s'], ['ser', true, 'not this site\'s']], 'the rows say why');
    await fr.click('[data-a="site-same"]'); await fr.waitForTimeout(250); L = await label(fr);
    assert.deepEqual([L.lines, L.row[1]], [['DEMO_SITE', 'DEMO-0002'], ['pla', true, 'DEMO-0002']], 'Same as the project: the project\'s details again');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
