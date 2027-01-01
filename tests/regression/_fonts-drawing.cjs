/* (beta 7.57, the template's fonts) What the browser tests of the Drawing's fonts share (tests/plan-fonts.spec.cjs and tests/regression/drawing-template-fonts.spec.cjs):
   the app on a local HTTP server in an isolated browser profile, a made-up As-Plan project of seven poles on the made-up template with made-up text styles of
   every kind of font (tests/plan-fonts-fixture.cjs), each pole's details in one of them (FONT_OF: Text format's font, kept as the Drawing keeps it); every
   text the Drawing's canvas fills recorded (fills). Not a test file. Every name, number and place is made up. */
'use strict';
const { before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const FX = require('../plan-fonts-fixture.cjs');

const root = path.resolve(__dirname, '..', '..', 'app');
const SEED = FX.withStyles(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8')); // (the made-up template with the plan's blocks and the made-up text styles)
const SHOTS = process.env.SHOTS_DIR || null; // (screenshots for a person to look at: SHOTS_DIR=folder)

let server, browser, base;
/** The local server and the browser, started before the file's tests and closed after them: call once at the top of a test file. */
function useApp() {
  before(async () => {
    server = http.createServer(async (req, res) => {
      try {
        const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
        if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
        const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.ttf': 'font/ttf' };
        res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
        res.end(await fsp.readFile(file));
      } catch { res.writeHead(404).end(); }
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}/`;
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
  });
  after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });
}

const NAME = 'DEMO FONTS TEST', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 7; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0, LO0 + i * DD]);
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' } }));
const LINKS = POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12']);
/** each pole's details in one of the made-up styles (Text format's font: the style's name, as report.fonts names a template's font) */
const FONT_OF = { s1: 'DEMO ARIAL', s2: 'DEMO TIMES', s3: 'DEMO COURIER', s4: 'DEMO NARROW', s5: 'DEMO MISSING', s6: 'DEMO ROMANS', s7: 'DEMO TXT' };
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 6 * DD + 0.0006]])] };

/** The app with the made-up project and template; every text the Drawing's canvas fills recorded (its words, font, matrix, width at that font). */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.phone ? { width: 390, height: 844 } : { width: 1280, height: 900 }, isMobile: !!o.phone, hasTouch: !!o.phone, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OVERPASS) }); return r.abort(); });
  await ctx.addInitScript(() => { // (each text filled on the Drawing's canvas: its words, its font, its matrix, its width in that font)
    const f = CanvasRenderingContext2D.prototype.fillText; window.__ft = [];
    CanvasRenderingContext2D.prototype.fillText = function (s, x, y, ...a) { try { if (this.canvas && this.canvas.id === 'drawCanvas' && window.__ftOn) { const m = this.getTransform(); window.__ft.push({ s: String(s), font: this.font, w: this.measureText(String(s)).width, m: [m.a, m.b, m.c, m.d, m.e, m.f] }); } } catch (e) { /* recorded or not, drawn */ } return f.call(this, s, x, y, ...a); };
  });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS, FONT_OF, T0 }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const mvStyle = Object.fromEntries(Object.entries(FONT_OF).map(([id, font]) => [`lbl:${id}`, { font }]));
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std' },
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, cables24: true, parts: 1, mvStyle } } }));
  }, { RECS, NAME, USER, LINKS, FONT_OF, T0 });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-fonts.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
  }, SEED);
  await hookExport(page);
  return { ctx, page, errors };
}
/** Each export's DXF and report kept (window.__exp): the builder on the page, as the export runs it */
async function hookExport(page) {
  await page.evaluate(async () => { // (each export's DXF and report: the builder on the page, as the export runs it)
    if (!window.GeDxfTpl) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'dxftpl.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const T = window.GeDxfTpl, real = T.build; T.__w = true; window.__exp = []; // (__w: the export builds on the page, wrapped)
    T.build = function (seed, job) { const out = real.call(this, seed, job); window.__exp.push({ text: out.text, report: JSON.parse(JSON.stringify({ grid: out.report.grid, movable: out.report.movable })) }); return out; };
  });
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
const fontsOf = (page) => page.evaluate(() => window.__polecam.drwFonts());
async function drawing(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo, k]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, k, r.width * 0.5, r.height * 0.5); }, [LA0 - 0.00005, LO0 + 3 * DD, 0.24]);
}
async function shown(page) {
  let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy) { await page.waitForTimeout(300); return pl(page); } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
/** The Drawing drawn again now, every text it fills recorded: [{ s, font, w (its width at 64 px), m (the canvas' matrix) }] */
const fills = (page) => page.evaluate(() => { window.__ft = []; window.__ftOn = true; window.__polecam.drwRedraw(); window.__ftOn = false; return window.__ft.filter((x) => /\b64px\b/.test(x.font)); }); // (the plan's texts: drawn at 64 px and scaled; the Drawing's own words (the sheets' names over the grid) at their size)
async function exportDxf(page) {
  await closeAll(page); await page.evaluate(() => { window.__exp = []; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 320; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res) break;
  }
  const e = await page.evaluate(() => window.__exp); assert.equal(e.length, 1, 'one plan made'); return e[0];
}
/** a face's number (GeFonts': 4 x family + 0 regular, 1 bold, 2 italic, 3 bold italic) of a text of the display list */
const faceOf = (t) => 4 * (t.ff || 0) + t.f;
/** The PDF the page makes of a DXF (dxfpdf.js toPdf, its fonts fetched as the app fetches them), read (tests/plan-fonts-fixture.cjs readPdf) */
async function pdfOf(page, text) {
  const b64 = await page.evaluate(async (t) => { const pdf = await window.GeDxfPdf.toPdf(t, {}); let s = ''; for (let i = 0; i < pdf.length; i += 0x8000) s += String.fromCharCode(...pdf.subarray(i, i + 0x8000)); return btoa(s); }, text);
  return FX.readPdf(Buffer.from(b64, 'base64'));
}
/** The Drawing's texts once the fonts its texts are in have come (drawn again until none is in the device's nearest, about 10 s at most) */
async function fontsNow(page) {
  let F = await fontsOf(page); for (let i = 0; i < 40 && !(F.drawn && F.drawn.own > 0 && F.drawn.near === 0); i++) { await page.waitForTimeout(250); await page.evaluate(() => window.__polecam.drwRedraw()); F = await fontsOf(page); }
  return F;
}
/** (beta 7.57, the template's fonts) The page opened again (the app started again: what it keeps kept), ready as open leaves it. */
async function reopen(page) {
  await page.reload(); await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200); await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); }); await page.addStyleTag({ content: '#toast{display:none!important}' });
  await hookExport(page);
}
/** The Drawing's small note of the fonts not bundled: { shown, text, said (templates said) }; on: shown under automation too (the app's hook) */
const fontNote = (page, on) => page.evaluate((o) => window.__polecam.drwFontNote(o), on == null ? null : !!on);
/** Waits (5 s at most) until the note is shown: what it says */
async function fontNoteShown(page) { let N = await fontNote(page); for (let i = 0; i < 40 && !N.shown; i++) { await page.waitForTimeout(125); N = await fontNote(page); } return N; }
/** A line "Fonts not bundled: a, printed as X; b, printed as Y" as its parts, sorted (the fonts are named in the order the texts meet them) */
const noteParts = (line) => String(line || '').replace(/^Fonts not bundled: /, '').split('; ').sort();
module.exports = { useApp, open, reopen, closeAll, pl, fontsOf, fontsNow, drawing, shown, fills, exportDxf, pdfOf, faceOf, fontNote, fontNoteShown, noteParts, FONT_OF, NAME, SHOTS, SEED, app: () => ({ browser, base }) };
