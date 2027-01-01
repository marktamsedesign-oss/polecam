/* (stage 37, item 138) Edit text on the splicing details and on the CEF plan, as the As-Plan's: the owner, "can you allow text edit same as the asplan ?
   … includes highlighter and a shadow color shading". On made-up data only (tests/splice-fixture.cjs; the CEF editor's own made-up plan).
   Run: node --test tests/text-edit.spec.cjs (TXT_SHOTS=<folder>: its screenshots there too)
   - The splicing details (a computer): a double-click on a label in Edit opens Edit text (the modules/cmd/txtedit.js dialog) on its words; every
     control changes the drawing, its PDF and its DXF (align, wrap, line spacing, font, bold, italic, underline, size, colour, highlight, shadow);
     one Undo step; Esc changes nothing; a line from a record says so, its ID typed anew goes to its record (as Edit details); All like it (every
     closure's name) and This one over it (its own "off" kept when the bar's Larger is used on it next); the list of changes names them; kept
     when the app is opened again; the detailed drawing's port rows.
   - The splicing details (a phone): a double-tap, and the bar's Edit text (the pencil), open it; the phone's Back closes it.
   - The CEF plan (a computer): a double-click on a name opens Edit text (two clicks apart do not), Esc changes nothing; the bar's pencil; every control in the plan (its
     lines wrapped, in line, highlighted, clear of the other names), in the sheets, the PDF (its font, colour, shadow, highlight) and the DXF
     (2000 and R12: its style, colour, underline, shadow, highlight); Undo and Redo; All like it (every base pad's name) and This one over it; a
     text of a sheet (no wrap, spacing or alignment; this one only); kept with the plan and drawn the same when opened again.
   - The CEF plan (a phone): a double-tap on a name and the pencil open it; the phone's Back (CEF.back) closes it first; highlight, shadow, bold.
   No page errors. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const vm = require('node:vm');
const fs = require('node:fs');
const zlib = require('node:zlib');
const F = require('./splice-fixture.cjs');

const root = path.resolve(__dirname, '..', 'app');
const USER = { name: 'DEMO SURVEYOR', mobile: '09170000000', email: 'tester@example.invalid', company: 'DEMO CONTRACTOR' };
const SHOTS = process.env.TXT_SHOTS || '';
/* the CEF editor's made-up plan, made by its engine in Node (as tests/box-select.spec.cjs), and a stand-in for the app round its page */
const CE = vm.createContext({ console, Math: Object.create(Math), JSON }); CE.self = CE; CE.window = CE;
{ let seed = 11; CE.Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
for (const f of ['20_isokit.js', '30_core.js']) vm.runInContext(fs.readFileSync(path.join(root, 'modules', 'cef', f), 'utf8'), CE, { filename: f });
const SITE = JSON.parse(vm.runInContext('JSON.stringify((() => { const S = sampleSite(); S.sample = false; Object.assign(S.site, { name: \'DEMO SITE\', id: \'DEMO-0003\', link: \'DEMO PROJECT\' }); return S; })())', CE));
let SK_NOW = SITE;
const CEF_HOST = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CEF test host</title><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style>
<script>window.SAVED = []; window.__cefHost = { init: async () => ({ app: { by: 'Juan Dela Cruz', checkedBy: 'Maria Santos', org: 'DEMO CONTRACTOR', link: 'DEMO PROJECT', guide: false, focPct: 10 }, sketch: JSON.stringify(window.SKETCH), photos: {}, logos: {} }),
  save: (s) => { window.SAVED.push(s); }, pref: () => {}, setSign: () => {}, jobDone: () => {}, photoDims: () => null };</script></head>
<body><iframe id="f"></iframe><script>fetch('/__cefsk.json').then((r) => r.json()).then((o) => { window.SKETCH = o; document.getElementById('f').src = '/modules/cef/cef.html'; });</script></body></html>`;

let server, browser, base;
before(async () => {
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      if (rel === '/org.json') { res.writeHead(404).end(); return; }
      if (rel === '/__cefhost.html') { res.setHeader('Content-Type', 'text/html'); res.end(CEF_HOST); return; }
      if (rel === '/__cefsk.json') { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(SK_NOW)); return; }
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.dxf': 'text/plain' };
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(await fsp.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

const wait = (page, ms) => page.waitForTimeout(ms);
const S = (fr, fn, arg) => fr.evaluate(fn, arg);
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };

/** The app with the made-up project (o.phone: 390 x 844, touch), the splicing page open on it. */
async function openSplice(o) {
  o = o || {};
  const ctx = await browser.newContext(o.phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' }
    : { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = F.build();
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta } }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER });
  await page.goto(base + 'index.html');
  const fr = await frameOf(page);
  return { ctx, page, fr, errors };
}
async function frameOf(page) {
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 800); await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  let fr = null; for (let i = 0; i < 120 && !fr; i++) { await wait(page, 250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
  assert.ok(fr, 'the page\'s frame');
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.A && window.AskPage.state.model, null, { timeout: 30000 }); await wait(page, 400);
  return fr;
}
/** A part's middle on the screen (the page's coordinates). */
async function scrOf(page, fr, key) {
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const p = await S(fr, (k) => { const b = window.UIstage.boxOf(k); if (!b) return null; const sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = (b[0] + b[2]) / 2; t.y = 297 - (b[1] + b[3]) / 2; const r = t.matrixTransform(m); return { x: r.x, y: r.y }; }, key);
  assert.ok(p, key + ' drawn'); return { x: fb.x + p.x, y: fb.y + p.y };
}
const zoomTo = (fr, key, k) => S(fr, ([kk, z]) => { window.UIstage.fit(); const b = window.UIstage.boxOf(kk), sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = (b[0] + b[2]) / 2; t.y = 297 - (b[1] + b[3]) / 2; const r = t.matrixTransform(m); window.UIstage.zoomAt(z, r.x, r.y); }, [key, k || 2.2]);
/** The dialog as it is: open, its title, its words, its sub line, its values */
const dlg = (fr) => S(fr, () => { const c = window.GeTxt && window.GeTxt.now(document); return c ? { open: true, title: c.el.querySelector('h3').textContent, sub: c.el.querySelector('.gtsub').textContent, text: c.el.querySelector('textarea').value, v: c.state.v, scope: c.state.scope, scopeShown: !c.el.querySelector('.fscope').hidden } : { open: false }; });
const btn = (fr, f, v) => fr.click(`#geTxt [data-f="${f}"]${v != null ? `[data-v="${v}"]` : ''}`);
/** a part's lines as drawn: its words and their look */
const drawn = (fr, key, view) => S(fr, ([k, v]) => window.UIcore.out(v).prims.filter((p) => p.k === 'tx' && (p.part === k || p.grp === k)).map((p) => ({ s: p.s, al: p.al, h: +p.h.toFixed(3), bold: !!p.bold, fnt: p.fnt || '', it: !!p.it, ul: !!p.ul, sh: p.shc ? p.shc.rgb : '', col: p.col ? p.col.rgb : '' })), [key, view || 'sld']);
/** The exports as the page makes them (the sheets' PDF and DXF) */
const outs = (fr) => S(fr, () => { const SP = window.Splice, sh = window.UIcore.sheetsAll(), pdf = SP.toPDF(sh); let s = ''; for (let i = 0; i < pdf.length; i++) s += String.fromCharCode(pdf[i]); return { pdf: s, dxf: SP.toDXF(sh), svg: document.getElementById('sv').innerHTML }; });

test('the splicing details (a computer): Edit text on a label, every control in the drawing, its PDF and DXF; Undo; Esc; a record\'s ID line; All like it and This one; the list of changes; kept', async () => {
  const { ctx, page, fr, errors } = await openSplice();
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); }); await zoomTo(fr, 'lbl:d7tp20'); await wait(page, 200);
  const L0 = await drawn(fr, 'lbl:d7tp20:r');
  // a double-click opens it on its words, as drawn; the bar's Edit text is the same dialog
  let p = await scrOf(page, fr, 'lbl:d7tp20:r'); await page.mouse.dblclick(p.x, p.y); await wait(page, 550);
  let d = await dlg(fr);
  assert.equal(d.open, true, 'open on a double-click'); assert.match(d.title, /^Edit text · Closure CL-0720/); assert.deepEqual(d.text.split('\n'), L0.map((x) => x.s));
  assert.match(d.sub, /Line 1 \(its pole\) comes from its record too/, 'the record\'s line said: ' + d.sub); assert.equal(d.scopeShown, true);
  assert.deepEqual([d.v.align, d.v.wrap, d.v.spacing, d.v.font, d.v.bold, d.v.italic, d.v.underline, d.v.size, d.v.color, d.v.hl, d.v.sh], ['', 0, 1, '', false, false, false, 1, 0, '', ''], 'as drawn');
  await shot(page, 'splice-desktop-dialog');
  // Esc: nothing
  await fr.press('#geTxt textarea', 'Escape'); await wait(page, 250);
  assert.deepEqual([(await dlg(fr)).open, await S(fr, () => window.AskPage.state.undo.length)], [false, 0], 'Esc: nothing changed');
  // every control
  await S(fr, () => { window.AskPage.state.sel = ['lbl:d7tp20:r']; window.UI.render(); }); await wait(page, 150);
  await fr.click('.drwtb [data-a="text"]'); await wait(page, 500); assert.equal((await dlg(fr)).open, true, 'the bar\'s Edit text opens it');
  await btn(fr, 'align', 'l'); await btn(fr, 'wrap'); await fr.fill('#gtWrap', '25'); await fr.press('#gtWrap', 'Tab');
  await btn(fr, 'spc+'); await btn(fr, 'spc+'); await fr.selectOption('#gtFont', 'times'); await btn(fr, 'bold'); await btn(fr, 'italic'); await btn(fr, 'underline'); await btn(fr, 'h+');
  await btn(fr, 'color'); await btn(fr, 'pal', 1); await btn(fr, 'hl'); await btn(fr, 'hlpick', '#FFFF00'); await btn(fr, 'sh'); await btn(fr, 'shpick', '#9E9E9E');
  d = await dlg(fr);
  assert.deepEqual([d.v.align, d.v.wrap, d.v.spacing, d.v.font, d.v.bold, d.v.italic, d.v.underline, d.v.size, d.v.color, d.v.hl, d.v.sh], ['l', 25, 1.5, 'times', true, true, true, 1.25, 1, '#FFFF00', '#9E9E9E']);
  const look = await S(fr, () => { const t = document.querySelector('#geTxt textarea'), cs = getComputedStyle(t); return [cs.fontStyle, cs.fontWeight, cs.textAlign, /underline/.test(cs.textDecorationLine), cs.textShadow !== 'none', cs.backgroundColor]; });
  assert.deepEqual(look, ['italic', '700', 'left', true, true, 'rgb(255, 255, 0)'], 'the box shows it');
  await shot(page, 'splice-desktop-dialog-set');
  const n0 = await S(fr, () => window.AskPage.state.undo.length);
  await fr.press('#geTxt textarea', 'Control+Enter'); await wait(page, 600);
  const s = await S(fr, () => window.UIcore.out().place.s);
  const e = await S(fr, () => window.AskPage.state.E.sld['lbl:d7tp20:r']);
  assert.deepEqual([e.al, +(e.wr * s).toFixed(1), e.sp, e.fnt, e.b, e.it, e.u, e.ts, e.col, e.hl, e.sh, e.text], ['l', 25, 1.5, 'times', true, true, true, 1.25, { rgb: '#e03131', aci: 1 }, '#FFFF00', '#9E9E9E', undefined], 'kept as its edit');
  assert.equal(await S(fr, () => window.AskPage.state.undo.length), n0 + 1, 'one Undo step');
  const L1 = await drawn(fr, 'lbl:d7tp20:r');
  assert.ok(L1.length > L0.length, 'wrapped: more lines (' + L1.map((x) => x.s).join(' / ') + ')');
  assert.ok(L1.every((x) => x.al === 'l' && x.fnt === 'times' && x.it && x.ul && x.bold && x.sh === '#9E9E9E' && x.col === '#e03131'), 'each line: left, Times, bold, italic, underlined, its shadow, red');
  assert.ok(Math.abs(L1[0].h / L0[0].h - 1.25) < 0.01, 'size ×1.25');
  const lx = await S(fr, () => window.UIcore.out().prims.filter((q) => q.k === 'tx' && q.part === 'lbl:d7tp20:r').map((q) => q.p));
  assert.ok(lx.every((q) => Math.abs(q[0] - lx[0][0]) < 0.01), 'left edges in line');
  const gapR = (lx[0][1] - lx[1][1]) / L1[0].h, gap0 = await S(fr, () => 1.5); assert.ok(gapR > 1.4 * gap0 * 0.99, 'line spacing wider: ' + gapR.toFixed(2));
  assert.ok(await S(fr, () => window.UIcore.out().prims.some((q) => q.part === 'lbl:d7tp20:r' && q.k === 'fl' && q.col.rgb === '#FFFF00')), 'its highlight');
  let o = await outs(fr);
  if (SHOTS) fs.writeFileSync(path.join(SHOTS, 'splice-drawing.pdf'), Buffer.from(o.pdf, 'latin1'));
  assert.match(o.svg, /font-style="italic"[^>]*font-family="'Times New Roman'/, 'the drawing: italic Times'); assert.match(o.svg, /fill="#9E9E9E"/, 'the drawing: its shadow');
  assert.match(o.pdf, /\/BaseFont \/Times-BoldItalic/, 'the PDF: Times bold italic'); assert.match(o.pdf, /0\.62 0\.62 0\.62 rg/, 'the PDF: the shadow\'s grey');
  assert.match(o.dxf, /\r\n  2\r\nTIMES_BOLDITALIC\r\n[\s\S]*timesbi\.ttf/, 'the DXF: its style'); assert.match(o.dxf, /\r\n  1\r\n%%uPOLE:/, 'the DXF: underlined');
  assert.match(o.dxf, /\r\n 62\r\n253\r\n[\s\S]{0,200}%%uPOLE:/, 'the DXF: the shadow, a copy in grey (253)');
  assert.match(o.dxf, /SPL_HILITE\r\n 62\r\n2\r\n/, 'the DXF: the highlight, a SOLID');
  await zoomTo(fr, 'lbl:d7tp20'); await wait(page, 200); await shot(page, 'splice-desktop-label-edited');
  // the list of changes names it
  await S(fr, () => window.UItb.openChanges()); await wait(page, 200);
  assert.match(await S(fr, () => document.getElementById('ovl').innerText), /colour and highlight[\s\S]*colour · highlight · aligned left, wrap 25 mm, line spacing 1\.5×, Times New Roman, bold, italic, underline, size 1\.25×, shadow/i);
  await S(fr, () => window.UI.closeOverlay());
  // Undo: as before
  await S(fr, () => window.UIcore.undo()); await wait(page, 400);
  assert.equal(await S(fr, () => window.AskPage.state.E.sld['lbl:d7tp20:r']), undefined, 'Undo'); assert.deepEqual(await drawn(fr, 'lbl:d7tp20:r'), L0);
  o = await outs(fr); assert.ok(!/Times-/.test(o.pdf) && !/TIMES_/.test(o.dxf) && !/%%u/.test(o.dxf), 'Undo: the exports as before');
  await S(fr, () => window.UIcore.redo()); await wait(page, 400);

  // a record's ID line: a new ID goes to its record (as Edit details), not kept as words
  await zoomTo(fr, 'lbl:d7tp20'); await wait(page, 200);
  p = await scrOf(page, fr, 'lbl:d7tp20:n'); await page.mouse.dblclick(p.x, p.y); await wait(page, 550);
  d = await dlg(fr); assert.deepEqual(d.text.split('\n'), ['PROPOSED CLOSURE', 'CL-0720']); assert.match(d.sub, /Line 2 is its closure ID, from its record: a new ID typed there goes to its record/);
  await fr.fill('#geTxt textarea', 'PROPOSED CLOSURE\ncl-0799'); await wait(page, 300); await fr.click('#gtYes'); await wait(page, 900);
  assert.equal((await dlg(fr)).open, false, 'Save closes it');
  assert.equal(await page.evaluate(() => window.__polecam.points.find((q) => q.id === 'd7tp20').closureId), 'CL-0799', 'its ID on its record (setEnclosure)');
  assert.deepEqual([await S(fr, () => (window.AskPage.state.E.sld['lbl:d7tp20:n'] || {}).text), (await drawn(fr, 'lbl:d7tp20:n')).map((x) => x.s)], [undefined, ['PROPOSED CLOSURE', 'CL-0799']], 'drawn from its record, not as typed words');
  await S(fr, () => window.UIcore.undo()); await wait(page, 900);
  assert.equal(await page.evaluate(() => window.__polecam.points.find((q) => q.id === 'd7tp20').closureId), 'CL-0720', 'Undo: its record back');

  // All like it: every closure's name; then This one over it
  const names = await S(fr, () => [...window.UIcore.out().boxes.keys()].filter((k) => /^lbl:[^:]+:n$/.test(k) && window.UIcore.ptType(k.split(':')[1]) === 'closure'));
  assert.ok(names.length >= 2, 'closures: ' + names.join(', '));
  p = await scrOf(page, fr, 'lbl:d7tp20:n'); await page.mouse.dblclick(p.x, p.y); await wait(page, 550);
  await btn(fr, 'italic'); await btn(fr, 'sh'); await btn(fr, 'shpick', '#74C0FC'); await btn(fr, 'scope', 'kind'); d = await dlg(fr); assert.equal(d.scope, 'kind');
  assert.match(await S(fr, () => document.querySelector('#geTxt [data-f="scope"][data-v="kind"]').title), /every closure's name/);
  await fr.click('#gtYes'); await wait(page, 600);
  assert.deepEqual(await S(fr, () => window.AskPage.state.E.sld['@fmt']), { 'lbl:closure:n': { it: true, sh: '#74C0FC' } }, 'kept for the kind');
  for (const k of names) { const L = await drawn(fr, k); assert.ok(L.length && L.every((x) => x.it && x.sh === '#74C0FC'), k + ': italic, shadowed'); }
  assert.ok((await drawn(fr, 'lbl:d7tp20:r')).every((x) => x.sh === '#9E9E9E'), 'its details as they were');
  const other = names.find((k) => k !== 'lbl:d7tp20:n');
  await S(fr, (k) => window.UIedit.inText(k), other); await wait(page, 550);
  d = await dlg(fr); assert.deepEqual([d.v.italic, d.v.sh, d.scope], [true, '#74C0FC', 'one'], 'All like it\'s format shown');
  await btn(fr, 'italic'); await fr.click('#gtYes'); await wait(page, 500);
  assert.equal(await S(fr, (k) => window.AskPage.state.E.sld[k].it, other), false, 'This one: its own over the kind\'s');
  assert.ok((await drawn(fr, other)).every((x) => !x.it && x.sh === '#74C0FC'), 'this one upright, still shadowed');
  assert.ok((await drawn(fr, 'lbl:d7tp20:n')).every((x) => x.it), 'the others still italic');
  // its shadow off for it alone, kept when the bar's Larger is used on it next
  await S(fr, (k) => window.UIedit.inText(k), other); await wait(page, 550);
  await btn(fr, 'sh'); await btn(fr, 'shpick', ''); await fr.click('#gtYes'); await wait(page, 500);
  await S(fr, (k) => { window.AskPage.state.sel = [k]; window.UI.render(); }, other); await wait(page, 150);
  await fr.click('.drwtb [data-a="s+"]'); await wait(page, 500);
  assert.deepEqual(await S(fr, (k) => { const e = window.AskPage.state.E.sld[k]; return [e.it, e.sh, e.s]; }, other), [false, false, 1.25], 'its own "off"s kept after Larger');
  assert.ok((await drawn(fr, other)).every((x) => !x.it && !x.sh), 'this one: upright, no shadow');
  assert.ok((await drawn(fr, 'lbl:d7tp20:n')).every((x) => x.it && x.sh === '#74C0FC'), 'the others: italic, shadowed');
  await S(fr, () => window.UItb.openChanges()); await wait(page, 200);
  assert.match(await S(fr, () => document.getElementById('ovl').innerText), /text format[\s\S]*All like it[\s\S]*every closure's name/i, 'listed');
  await S(fr, () => window.UI.closeOverlay());

  // kept when the app is opened again
  await S(fr, () => window.AskPage.flush()); await wait(page, 300);
  await page.reload(); const fr2 = await frameOf(page); await wait(page, 300);
  assert.deepEqual(await S(fr2, () => window.AskPage.state.E.sld['@fmt']), { 'lbl:closure:n': { it: true, sh: '#74C0FC' } }, 'kept');
  const K = await drawn(fr2, 'lbl:d7tp20:r'); assert.ok(K.every((x) => x.fnt === 'times' && x.it && x.sh === '#9E9E9E'), 'drawn as saved');
  o = await outs(fr2); assert.match(o.pdf, /Times-BoldItalic/); assert.match(o.dxf, /%%u/);

  // the detailed drawing: a port row
  await S(fr2, () => { window.UI.setMode('edit'); window.UI.setView('det'); }); await wait(page, 300);
  const pk = await S(fr2, () => [...window.UIcore.out('det').boxes.keys()].find((k) => /^port:d7site01:/.test(k)));
  assert.ok(pk, 'a port row');
  await zoomTo(fr2, pk, 3); await wait(page, 200);
  p = await scrOf(page, fr2, pk); await page.mouse.dblclick(p.x, p.y); await wait(page, 550);
  d = await dlg(fr2); assert.equal(d.open, true, 'its port row opens it'); assert.match(d.title, /Port P\d+/);
  await btn(fr2, 'bold'); await btn(fr2, 'hl'); await btn(fr2, 'hlpick', '#C8F7C5'); await btn(fr2, 'scope', 'kind'); await fr2.click('#gtYes'); await wait(page, 600);
  assert.deepEqual(await S(fr2, () => window.AskPage.state.E.det['@fmt']), { 'port:site': { b: true, hl: '#C8F7C5' } });
  const rows = await S(fr2, () => window.UIcore.out('det').prims.filter((q) => q.k === 'tx' && /^port:/.test(q.part || '')).map((q) => q.bold));
  assert.ok(rows.length > 1 && rows.every(Boolean), 'every ODF\'s port rows bold');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the splicing details (a phone): a double-tap and the bar\'s pencil open Edit text; the phone\'s Back closes it', async () => {
  const { ctx, page, fr, errors } = await openSplice({ phone: true });
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); }); await zoomTo(fr, 'lbl:d7pp20', 2.6); await wait(page, 300);
  const p = await scrOf(page, fr, 'lbl:d7pp20:r');
  await page.touchscreen.tap(p.x, p.y); await wait(page, 120); await page.touchscreen.tap(p.x, p.y); await wait(page, 600);
  let d = await dlg(fr); assert.equal(d.open, true, 'a double-tap opens it'); assert.match(d.title, /Edit text · /);
  const fits = await S(fr, () => { const r = document.querySelector('#geTxt .gtp').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.width > 300; });
  assert.ok(fits, 'on the phone\'s width');
  await shot(page, 'splice-phone-dialog');
  assert.equal(await S(fr, () => window.AskPage.back()), true, 'Back: closed'); assert.equal((await dlg(fr)).open, false);
  await S(fr, () => { window.AskPage.state.sel = ['lbl:d7pp20:r']; window.UI.render(); }); await wait(page, 200);
  await fr.tap('.drwtb [data-a="text"]'); await wait(page, 600);
  d = await dlg(fr); assert.equal(d.open, true, 'the pencil opens it');
  await fr.tap('#geTxt [data-f="sh"]'); await fr.tap('#geTxt [data-f="shpick"][data-v="#FFA8A8"]'); await fr.tap('#geTxt [data-f="hl"]'); await fr.tap('#geTxt [data-f="hlpick"][data-v="#CDE8FF"]'); await fr.tap('#geTxt [data-f="bold"]');
  await shot(page, 'splice-phone-dialog-set');
  await fr.tap('#gtYes'); await wait(page, 600);
  assert.deepEqual(await S(fr, () => { const e = window.AskPage.state.E.sld['lbl:d7pp20:r']; return [e.sh, e.hl, e.b]; }), ['#FFA8A8', '#CDE8FF', true]);
  if (SHOTS) { /* (its label in the middle of what shows above the panel; the toasts gone) */
    await S(fr, () => { const U = window.UIstage, ST = window.AskPage.state; U.fit(); U.showPart('lbl:d7pp20', 230); const r = document.getElementById('stage').getBoundingClientRect(), v = ST.vb[ST.view], k = r.width / v.w;
      ST.vb[ST.view] = Object.assign({}, v, { y: v.y + (r.top + r.height / 2 - 290) / k }); U.zoomAt(1); });
    await wait(page, 4500); await shot(page, 'splice-phone-label-edited'); }
  assert.deepEqual(errors, []);
  await ctx.close();
});

/* ---------- the CEF plan ---------- */
/** The CEF editor in its stand-in for the app (vp: { width, height, touch }), on the top view. */
async function cefOpen(vp) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, serviceWorkers: 'block', hasTouch: !!vp.touch, isMobile: !!vp.touch }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '__cefhost.html');
  const fr = await cefFrame(page, errors);
  return { ctx, page, fr, errors };
}
async function cefFrame(page, errors) {
  let fr = null; for (let i = 0; i < 100 && !fr; i++) { await wait(page, 100); fr = page.frames().find((f) => /modules\/cef\/cef\.html/.test(f.url())); }
  await fr.waitForFunction(() => window.CEF && CEF.ready && CEF.ready(), null, { timeout: 30000 }).catch((x) => { throw new Error(`the CEF editor not ready: ${errors.join(' | ')} ${x.message}`); });
  await fr.evaluate(() => { setView('top'); }); await wait(page, 300);
  return fr;
}
/** a name's middle on the screen (the page's coordinates), on the top view or the isometric */
async function labScr(page, fr, key, view) {
  const fb = await (await page.$('iframe')).boundingBox();
  const p = await S(fr, ([k, v]) => { const b = (v === 'iso' ? isoLabs : topLabs).find((q) => q.key === k); if (!b) return null; const c = b.poly.reduce((a, q) => [a[0] + q[0] / b.poly.length, a[1] + q[1] / b.poly.length], [0, 0]), q = new DOMPoint(c[0], -c[1]).matrixTransform(SVG[v || 'top'].getScreenCTM()); return { x: q.x, y: q.y }; }, [key, view || 'top']);
  assert.ok(p, key + ' drawn'); return { x: fb.x + p.x, y: fb.y + p.y };
}
const ckey = (fr, t) => S(fr, (tt) => { const e = ROOT.els.find((q) => q.t === tt && topLabs.some((b) => b.key === q.id)); return e ? e.id : null; }, t);
/** a name's texts on the top view as the engine draws them (fx: with a format of the user's) */
const cefTx = (fr, key) => S(fr, (k) => { const r = buildTop(S, { th: 0.5, labels: true }), b = r.labs.find((q) => q.key === k); if (!b) return null;
  return { box: b.poly, tx: r.prims.filter((p) => p.k === 'tx' && inPoly(p.p, b.poly)).map((p) => ({ s: p.s, p: p.p, al: p.al, b: !!p.b, fx: !!p.fx, fnt: p.fnt || '', it: !!p.it, ul: !!p.ul, col: p.col || '', shc: p.shc || '' })), hl: (r.prims.find((p) => p.hl && JSON.stringify(p.pts) === JSON.stringify(b.poly)) || {}).hl || '', others: r.labs.filter((q) => q.key !== k).some((q) => polysHit(q.poly, b.poly)) }; }, key);
/** the PDF of the sheets (its streams inflated) and the DXF of both kinds, as the Export tab makes them */
async function cefOuts(fr) {
  const o = await S(fr, async () => { const sh = buildSheets(ROOT, { details: false, photos: false }), pdf = await toPDF(sh, {}, ROOT); let s = ''; for (let i = 0; i < pdf.length; i += 8192) s += String.fromCharCode.apply(null, pdf.subarray(i, i + 8192)); return { pdf: btoa(s), dxf: sheetsDXF(buildSheets(ROOT, { details: false, photos: false }), { dims: {} }), r12: sheetsDXF(buildSheets(ROOT, { details: false, photos: false }), { old: true }), sheets: buildSheets(ROOT, { details: false, photos: false }).map((q) => ({ name: q.name, fx: q.prims.filter((p) => p.fx).map((p) => ({ s: p.s, fnt: p.fnt || '', b: !!p.b, it: !!p.it, ul: !!p.ul, col: p.col || '', shc: p.shc || '' })) })) }; });
  const pb = Buffer.from(o.pdf, 'base64'), pl = pb.toString('latin1'), parts = [pl];
  for (const m of pl.matchAll(/stream\r?\n/g)) { const i = m.index + m[0].length, j = pl.indexOf('endstream', i); try { parts.push(zlib.inflateSync(pb.subarray(i, j)).toString('latin1')); } catch (e) { /* not deflated */ } }
  return { pdf: parts.join('\n'), pdfBytes: pb, dxf: o.dxf, r12: o.r12, sheets: o.sheets };
}
const cefUndo = (fr) => S(fr, () => { undo(); }), cefRedo = (fr) => S(fr, () => { redo(); });
const cbtn = (fr, f, v) => fr.click(`#geTxt [data-f="${f}"]${v != null ? `[data-v="${v}"]` : ''}`);

test('the CEF plan (a computer): a double-click on a name opens Edit text; every control in the plan, the sheets, the PDF and the DXF; Undo; Esc; All like it and This one; a text of a sheet; kept with the plan', async () => {
  SK_NOW = SITE; const { ctx, page, fr, errors } = await cefOpen({ width: 1366, height: 768 });
  const gen = await ckey(fr, 'rpole'); assert.ok(gen, 'the riser pole has its name on the top view');
  const before0 = await cefTx(fr, gen), lab0 = await S(fr, (k) => JSON.stringify(S.lab[k] || null), gen), h0 = await S(fr, () => hist.length);
  // a double-click: Edit text on its name; Esc: nothing changes
  let p = await labScr(page, fr, gen); await page.mouse.dblclick(p.x, p.y); await wait(page, 550);
  let d = await dlg(fr); assert.equal(d.open, true, 'a double-click opens it'); assert.match(d.title, /^Edit text · /); assert.match(d.sub, /written into the item/, 'it says its text is the item\'s name'); assert.equal(d.scopeShown, true, 'This one / All like it');
  assert.equal(d.text, before0.tx.map((q) => q.s).join(' '), 'its words as drawn');
  await shot(page, 'cef-desktop-dialog');
  await page.keyboard.press('Escape'); await wait(page, 200);
  assert.equal(!!(await dlg(fr)).open, false, 'Esc closes it'); assert.equal(await S(fr, (k) => JSON.stringify(S.lab[k] || null), gen), lab0, 'Esc: nothing changes'); assert.equal(await S(fr, () => hist.length), h0, 'no Undo step');
  // two clicks apart (each one a click of its own, as one picking the item and then its name) are not a double-click
  await S(fr, () => { sel = null; CMDSEL = []; refresh(true); }); await wait(page, 200);
  p = await labScr(page, fr, gen); await page.mouse.click(p.x, p.y); await wait(page, 150); p = await labScr(page, fr, gen); await page.mouse.click(p.x, p.y); await wait(page, 400);
  assert.equal(!!(await dlg(fr)).open, false, 'two clicks: not opened');
  await S(fr, (k) => { sel = { k: 'lab', key: k }; refresh(true); }, gen); await wait(page, 200);
  // the pencil in the bar over the drawing: every control
  assert.equal(await S(fr, (k) => sel && sel.k === 'lab' && sel.key === k, gen), true, 'the name is picked');
  await fr.click('#tbopt [data-a="txt-edit"]'); await wait(page, 550); assert.equal((await dlg(fr)).open, true, 'the pencil opens it');
  await cbtn(fr, 'align', 'l'); await cbtn(fr, 'wrap'); await fr.fill('#gtWrap', '14'); await cbtn(fr, 'spc+'); await fr.selectOption('#gtFont', 'times');
  await cbtn(fr, 'bold'); await cbtn(fr, 'italic'); await cbtn(fr, 'underline'); await cbtn(fr, 'h+');
  await cbtn(fr, 'color'); await cbtn(fr, 'pal', 1); await cbtn(fr, 'hl'); await cbtn(fr, 'hlpick', '#FFFF00'); await cbtn(fr, 'sh'); await cbtn(fr, 'shpick', '#9E9E9E');
  d = await dlg(fr); assert.deepEqual([d.v.align, d.v.wrap, d.v.spacing, d.v.font, d.v.bold, d.v.italic, d.v.underline, d.v.size, d.v.color, d.v.hl, d.v.sh], ['l', 14, 1.25, 'times', true, true, true, 1.2, 1, '#FFFF00', '#9E9E9E']);
  await shot(page, 'cef-desktop-dialog-set');
  await wait(page, 300); await fr.click('#gtYes'); await wait(page, 500);
  assert.equal(!!(await dlg(fr)).open, false, 'saved and closed');
  const rec = await S(fr, (k) => S.lab[k], gen);
  assert.deepEqual(rec, { al: 'l', wr: 14, sp: 1.25, fnt: 'times', b: true, it: true, u: true, k: 1.2, c: '#E03131', hl: '#FFFF00', sh: '#9E9E9E' }, 'kept in the plan, this name\'s own');
  assert.equal(await S(fr, () => hist.length), h0 + 1, 'one Undo step');
  // the drawing: its lines wrapped, left-aligned, in Times bold italic, underlined, red, with its highlight and its grey shadow; clear of the other names
  const T1 = await cefTx(fr, gen); assert.ok(T1.tx.length >= 3, `wrapped at 14 mm, a word a line: ${T1.tx.map((q) => q.s).join(' / ')}`);
  for (const q of T1.tx) assert.deepEqual([q.fx, q.fnt, q.b, q.it, q.ul, q.col, q.shc, q.al], [true, 'times', true, true, true, '#E03131', '#9E9E9E', 'l'], `${q.s}: its look`);
  assert.ok(T1.tx.every((q) => Math.abs(q.p[0] - T1.tx[0].p[0]) < 1e-6), 'the lines\' left edges in line'); assert.equal(T1.hl, '#FFFF00', 'its highlight: the label box'); assert.equal(T1.others, false, 'clear of the other names');
  const svg = await S(fr, () => [...SVG.top.querySelectorAll('text')].filter((t) => t.getAttribute('style')).map((t) => t.outerHTML).join('\n'));
  assert.ok(/<text class="T-\w+ tb tsh" transform="[^"]+ translate\([\d.]+ [\d.]+\)"[^>]*style="font-family:'Times New Roman'[^"]*;font-style:italic;text-decoration:underline;fill:#9E9E9E">/.test(svg), 'the screen: its shadow first, a copy a little down and to the right: ' + svg.slice(0, 600));
  assert.ok(/style="font-family:'Times New Roman'[^"]*;font-style:italic;text-decoration:underline;fill:#E03131">/.test(svg), 'the screen: the text in Times, italic, underlined, red');
  assert.equal(await S(fr, () => { const t = [...SVG.top.querySelectorAll('text')].find((q) => /#E03131/.test(q.getAttribute('style') || '')); return t && getComputedStyle(t).fontFamily; }).then((f) => /Times/.test(f || '')), true, 'the browser takes its font');
  await zoomCef(page, fr, gen); await shot(page, 'cef-desktop-label-edited');
  // the sheets, the PDF and the DXF
  let O = await cefOuts(fr);
  for (const nm of ['ISOMETRIC', 'TOP VIEW']) { const q = O.sheets.find((x) => x.name === nm); assert.ok(q && q.fx.length >= 2 && q.fx.every((x) => x.fnt === 'times' && x.b && x.it && x.ul && x.col === '#E03131' && x.shc === '#9E9E9E'), `${nm}: the name as drawn`); }
  assert.match(O.pdf, /\/BaseFont \/Times-BoldItalic/, 'the PDF: Times bold italic'); assert.match(O.pdf, /0\.87843\d* 0\.19215\d* 0\.19215\d* rg/, 'the PDF: red text'); assert.match(O.pdf, /0\.61960\d* 0\.61960\d* 0\.61960\d* rg/, 'the PDF: its grey shadow'); assert.match(O.pdf, /\b1 1 0 rg\b/, 'the PDF: its highlight');
  assert.ok(/\r\n *2\r\nCEF-TIMES-BOLDITALIC\r\n[\s\S]*?\r\n *3\r\ntimesbi\.ttf\r\n/.test(O.dxf), 'the DXF: its style, Times New Roman bold italic');
  assert.ok(/\r\n *62\r\n1\r\n420\r\n14692657\r\n[\s\S]{0,400}?\r\n *1\r\n%%u[A-Z]/.test(O.dxf), 'the DXF: the text red (62 1, true colour), underlined (%%u)');
  assert.ok(/\r\n *62\r\n8\r\n420\r\n10395294\r\n/.test(O.dxf), 'the DXF: the shadow, a copy in grey (62 8, true colour)');
  assert.ok(/\r\nSOLID\r\n[\s\S]{0,200}?\r\n *62\r\n2\r\n420\r\n16776960\r\n/.test(O.dxf), 'the DXF: the highlight');
  assert.ok(/\r\n *2\r\nCEF-TIMES-BOLDITALIC\r\n/.test(O.r12), 'the older DXF: the style'); assert.ok(/\r\n *62\r\n1\r\n[\s\S]{0,300}?\r\n *1\r\n%%u/.test(O.r12), 'the older DXF: red, underlined');
  if (SHOTS) { const f = path.join(SHOTS, 'cef-plan.pdf'); fs.writeFileSync(f, O.pdfBytes); }
  // Undo and Redo
  await cefUndo(fr); await wait(page, 300); assert.equal(await S(fr, (k) => JSON.stringify(S.lab[k] || null), gen), lab0, 'Undo: as before'); assert.deepEqual((await cefTx(fr, gen)).tx, before0.tx, 'Undo: drawn as before');
  await cefRedo(fr); await wait(page, 300); assert.deepEqual(await S(fr, (k) => S.lab[k], gen), rec, 'Redo');
  // All like it: every base pad's name; then This one on the other pad takes italic off for it alone
  const pads = await S(fr, () => ROOT.els.filter((q) => q.t === 'pad' && topLabs.some((b) => b.key === q.id)).map((q) => q.id)); assert.ok(pads.length >= 2, 'two base pads with names');
  await S(fr, (k) => { sel = { k: 'lab', key: k }; refresh(true); }, pads[0]); await wait(page, 200);
  await fr.click('#tbopt [data-a="txt-edit"]'); await wait(page, 550); d = await dlg(fr); assert.match(d.title, /Base pad|pad/i);
  await cbtn(fr, 'italic'); await cbtn(fr, 'sh'); await cbtn(fr, 'shpick', '#74C0FC'); await cbtn(fr, 'scope', 'kind'); await wait(page, 300); await fr.click('#gtYes'); await wait(page, 500);
  assert.deepEqual(await S(fr, () => [ROOT.labF, labKind(S, ROOT.els.find((q) => q.t === 'pad').id)]), [{ 'el:pad': { it: true, sh: '#74C0FC' } }, 'el:pad'], 'All like it: kept for every base pad\'s name');
  for (const k of pads) assert.ok((await cefTx(fr, k)).tx.every((q) => q.it && q.shc === '#74C0FC'), `${k}: italic, light blue shadow`);
  await S(fr, (k) => { sel = { k: 'lab', key: k }; refresh(true); }, pads[1]); await wait(page, 200); await fr.click('#tbopt [data-a="txt-edit"]'); await wait(page, 550);
  d = await dlg(fr); assert.equal(d.v.italic, true, 'the other pad: italic from All like it'); await cbtn(fr, 'italic'); await wait(page, 300); await fr.click('#gtYes'); await wait(page, 500);
  assert.equal(await S(fr, (k) => S.lab[k].it, pads[1]), false, 'This one: italic off for it alone'); assert.ok((await cefTx(fr, pads[1])).tx.every((q) => !q.it && q.shc === '#74C0FC'), 'the other pad: upright, its shadow kept');
  assert.ok((await cefTx(fr, pads[0])).tx.every((q) => q.it), 'the first pad: still italic');
  // a text of a sheet: one line, this one only: no wrap, spacing or alignment; its font and shadow on the sheet and in the DXF
  await S(fr, () => setView('sheets')); await wait(page, 900);
  const sp = await S(fr, () => { const sh = SHN.find((q) => q.name === 'TOP VIEW') || SHN[0], i = SHN.indexOf(sh), p = sh.prims.find((x) => x.k === 'tx' && x.tid && /TOP VIEW/.test(x.s)) || sh.prims.find((x) => x.k === 'tx' && x.tid); spPick({ k: 'stx', id: p.tid, i }); return p.tid; });
  await fr.click('#tbopt [data-a="txt-edit"]'); await wait(page, 550); d = await dlg(fr); assert.equal(d.open, true, 'a text of a sheet: Edit text');
  assert.deepEqual(await S(fr, () => ['[data-f="align"]', '[data-f="wrap"]', '[data-f="spc+"]', '[data-f="bold"]'].map((q) => document.querySelector('#geTxt ' + q).disabled)), [true, true, true, false], 'no wrap, line spacing or alignment for one line'); assert.equal(d.scopeShown, false, 'this one only');
  await fr.selectOption('#gtFont', 'courier'); await cbtn(fr, 'sh'); await cbtn(fr, 'shpick', '#FFA8A8'); await wait(page, 300); await fr.click('#gtYes'); await wait(page, 600);
  assert.deepEqual(await S(fr, (id) => ROOT.site.stx[id], sp), { fnt: 'courier', sh: '#FFA8A8' }, 'kept with the plan for this sheet');
  O = await cefOuts(fr); assert.ok(/\r\n *2\r\nCEF-COURIER(-BOLD)?\r\n[\s\S]*?\r\n *3\r\ncour(bd)?\.ttf\r\n/.test(O.dxf), 'the DXF: Courier New (bold where the sheet writes it bold)');
  // kept: the plan as saved, opened again
  SK_NOW = JSON.parse(await page.evaluate(() => window.SAVED[window.SAVED.length - 1]));
  assert.deepEqual([SK_NOW.lab[gen], SK_NOW.labF, SK_NOW.site.stx[sp]], [rec, { 'el:pad': { it: true, sh: '#74C0FC' } }, { fnt: 'courier', sh: '#FFA8A8' }], 'saved with the plan');
  await page.goto(base + '__cefhost.html'); const fr2 = await cefFrame(page, errors);
  assert.deepEqual((await cefTx(fr2, gen)).tx, T1.tx, 'opened again: drawn the same');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close(); SK_NOW = SITE;
});

test('the CEF plan (a phone): a double-tap on a name and the pencil open Edit text; the phone\'s Back closes it; its highlight, shadow and bold', async () => {
  SK_NOW = SITE; const { ctx, page, fr, errors } = await cefOpen({ width: 390, height: 844, touch: true });
  const k = await ckey(fr, 'gen'); await zoomCef(page, fr, k);
  let p = await labScr(page, fr, k); await page.touchscreen.tap(p.x, p.y); await wait(page, 120); await page.touchscreen.tap(p.x, p.y); await wait(page, 300);
  if (!(await dlg(fr)).open) { await page.touchscreen.tap(p.x, p.y); await wait(page, 120); await page.touchscreen.tap(p.x, p.y); await wait(page, 300); }      /* (a name over its item: the first tap picks the item) */
  let d = await dlg(fr); assert.equal(d.open, true, 'a double-tap opens it'); await wait(page, 300); await shot(page, 'cef-phone-dialog');
  assert.equal(await S(fr, () => CEF.back()), true, 'Back closes it'); assert.equal(!!(await dlg(fr)).open, false); assert.equal(await S(fr, () => CEF.back()), false, 'and then lets the app go back');
  await fr.tap('#tbopt [data-a="txt-edit"]'); await wait(page, 600); assert.equal((await dlg(fr)).open, true, 'the pencil opens it');
  await fr.tap('#geTxt [data-f="sh"]'); await fr.tap('#geTxt [data-f="shpick"][data-v="#FFA8A8"]'); await fr.tap('#geTxt [data-f="hl"]'); await fr.tap('#geTxt [data-f="hlpick"][data-v="#CDE8FF"]'); await fr.tap('#geTxt [data-f="bold"]');
  await shot(page, 'cef-phone-dialog-set'); await fr.tap('#gtYes'); await wait(page, 600);
  assert.deepEqual(await S(fr, (kk) => S.lab[kk], k), { b: true, hl: '#CDE8FF', sh: '#FFA8A8' }, 'kept');
  const T = await cefTx(fr, k); assert.ok(T.tx.every((q) => q.b && q.shc === '#FFA8A8') && T.hl === '#CDE8FF', 'drawn so');
  if (SHOTS) { await zoomCef(page, fr, k, 3); await shot(page, 'cef-phone-label-edited'); }
  assert.deepEqual(errors, [], 'no page errors'); await ctx.close();
});
/** the top view zoomed on a name */
async function zoomCef(page, fr, key, wmin) {
  await S(fr, ([k, wm]) => { const b = topLabs.find((q) => q.key === k); if (!b) return; const c = b.poly.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]), v = VB.top, w = Math.max(wm, (polyBox(b.poly)[2] - polyBox(b.poly)[0]) * 3); v.h *= w / v.w; v.w = w; v.x = c[0] - v.w / 2; v.y = -c[1] - v.h / 2; applyVB('top'); drawOverlay(); relabel(); }, [key, wmin || 6]); await wait(page, 500);
}
