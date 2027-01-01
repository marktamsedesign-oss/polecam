/* Regression test (found 2026-12-16, the owner's request for Beta 7.59; fixed in Beta 7.59 / 2.45.60). Do not delete or weaken; if behaviour must
   change, update this test on purpose and say so in the README ("What changed").
   What the user saw: the splicing details printed only the company's name (or [COMPANY LOGO]) in the lower left cell of their title block, in the
     PDF and the DXF, where the plan drawings and the CEF plan sheets print the Company logo of Settings › Exports and files; the DXF (R12) could
     not hold a picture. The owner: "can you add a Vendor or Contractor Logo to splicing details on the PDF and dxf lower left? make this logo be
     viewed, upload and replace on the settings?"; "Same Company logo"; "Picture file next to DXF".
   Found: 2026-12-16. Fixed in: Beta 7.59 / 2.45.60.
   Every name, ID and place is made up (tests/splice-fixture.cjs); the logo is a small PNG made here (a blue and an orange block).
   Run: node --test tests/regression/splice-company-logo-in-title-block.spec.cjs (GESAA_PY: a Python with ezdxf for the DXF's audit) */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const X = require('./_splice-app.cjs');
const H = X.H;

let env;
before(async () => { env = await X.start(); });
after(async () => { if (env) await env.stop(); });

const LOGO = H.LOGO_PNG.toString('base64'), NAME = 'DEMO CONTRACTOR', OTHER = 'OTHER DEMO BUILDERS';
const work = () => X.kept({ A: { to: ['d7site01', 'd7site02'], count: 3 }, set: { ek: 2 } });

/** This phone's Company logo, kept as Settings › Company logo keeps it (for the user's company) */
const logoPut = (page) => page.evaluate(async (data) => {
  const S = window.__polecam.S, co = (S.user && S.user.company) || '';
  await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~logo', co, at: '2026-12-16T01:00:00.000Z', type: 'image/png', data, px: 60, py: 24 }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
  S.logoInfo = { co, at: '2026-12-16T01:00:00.000Z', px: 60, py: 24 }; window.__polecam.persist();
}, LOGO);
/** What the page's exports hand the app (its deliver), kept: [{ name, kind, b64 }] */
const catchFiles = (page) => page.evaluate(() => { window.__got = []; window.__spliceHost.deliver = (n, d, k) => { const u = typeof d === 'string' ? new TextEncoder().encode(d) : new Uint8Array(d); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); window.__got.push({ name: n, kind: k, b64: btoa(s) }); return Promise.resolve(); }; });
async function exported(page, fr, kind) {
  await page.evaluate(() => { window.__got = []; }); await fr.evaluate((k) => window.AskPage.exportAs(k), kind);
  for (let i = 0; i < 40 && !(await page.evaluate(() => window.__got.length)); i++) await page.waitForTimeout(100);
  const f = await page.evaluate(() => window.__got[0]); assert.ok(f, kind + ': delivered'); return Object.assign(f, { buf: Buffer.from(f.b64, 'base64') });
}
/** a stored ZIP's files: Map name → Buffer */
function unzip(buf) {
  const out = new Map(); let i = 0;
  while (i + 30 <= buf.length && buf.readUInt32LE(i) === 0x04034b50) { const n = buf.readUInt32LE(i + 18), ln = buf.readUInt16LE(i + 26), lx = buf.readUInt16LE(i + 28), nm = buf.toString('utf8', i + 30, i + 30 + ln), d = i + 30 + ln + lx; out.set(nm, Buffer.from(buf.subarray(d, d + n))); i = d + n; }
  return out;
}
/** a PDF's pages, its pictures and how many pages draw one */
const pdfLook = (s) => ({ pages: (s.match(/\/Type \/Page \//g) || []).length, images: (s.match(/\/Subtype \/Image\b[^>]*\/Filter \/DCTDecode/g) || []).length, drawn: (s.match(/\/Im1 Do Q/g) || []).length, withRes: (s.match(/\/XObject << \/Im1 \d+ 0 R >>/g) || []).length, jpeg: /\/DCTDecode \/Length \d+ >>\nstream\n\xff\xd8/.test(s) });
const named = (s, who) => X.pdfWords(s).filter((w) => w === who).length;
/** the DXF's IMAGEs, their file and the name in its title blocks */
const dxfLook = (d) => ({ ver: (/\$ACADVER\r\n {2}1\r\n(\w+)/.exec(d) || [])[1], images: (d.match(/\r\n {2}0\r\nIMAGE\r\n/g) || []).length, files: (d.match(/\r\n {2}0\r\nIMAGEDEF\r\n[\s\S]*?\r\n {2}1\r\n([^\r\n]+)\r\n/g) || []).map((m) => m.split('\r\n').slice(-2)[0]), name: (d.match(/\r\n {2}1\r\nDEMO CONTRACTOR\r\n/g) || []).length });

test('with the Company logo: the splicing PDF, the FTP\'s PDF and the One PDF print it in every title block; the DXF comes in a ZIP with COMPANY_LOGO.png, its IMAGE linked to it (ezdxf reads it clean); the A3 sheets and the Title block show it; the export says to keep the file next to the DXF', async () => {
  const { ctx, page, errors } = await X.openApp(env, { splice2: work() });
  await logoPut(page);
  /* the One PDF (the app's own drawing of the splicing sheets) */
  const one = await X.onePdf(page), o1 = pdfLook(one.bytes);
  assert.equal(one.pipe, true); assert.ok(o1.pages >= 2, 'its sheets'); assert.deepEqual([o1.images, o1.drawn, o1.withRes, o1.jpeg], [1, o1.pages, o1.pages, true], 'the One PDF: the logo on every sheet');
  assert.equal(named(one.bytes, NAME), 0, 'the name not printed in its place');
  /* the page */
  const fr = await X.openSplicing(page); assert.ok(fr, 'the splicing page');
  assert.deepEqual(await fr.evaluate(() => { const L = window.AskPage.state.logo; return L && [L.type, L.ext, L.px, L.py]; }), ['image/png', 'png', 60, 24], 'the page has the logo');
  await catchFiles(page);
  const pdf = await exported(page, fr, 'pdf'), p = pdfLook(pdf.buf.toString('latin1'));
  assert.match(pdf.name, /\.pdf$/); assert.deepEqual([p.images, p.drawn, p.withRes, p.jpeg], [1, p.pages, p.pages, true], 'the PDF: the logo on every sheet (' + p.pages + ')');
  assert.equal(named(pdf.buf.toString('latin1'), NAME), 0, 'the name not printed');
  const ftp = await exported(page, fr, 'ftppdf'), f = pdfLook(ftp.buf.toString('latin1'));
  assert.ok(f.pages >= 1); assert.deepEqual([f.images, f.drawn], [1, f.pages], 'the FTP\'s PDF: the logo on every sheet');
  /* the DXF: a ZIP of the DXF and the logo's picture file, as it is */
  const dx = await exported(page, fr, 'dxf'), z = unzip(dx.buf), dn = [...z.keys()].find((n) => /\.dxf$/.test(n));
  assert.equal(dx.kind, 'zip'); assert.match(dx.name, /_splicing_details\.zip$/); assert.deepEqual([...z.keys()].sort(), [dn, 'COMPANY_LOGO.png'].sort());
  assert.ok(z.get('COMPANY_LOGO.png').equals(H.LOGO_PNG), 'the picture file as Settings keeps it');
  const d = z.get(dn).toString('latin1'), L = dxfLook(d);
  assert.deepEqual([L.ver, L.images, L.files, L.name], ['AC1015', p.pages, ['COMPANY_LOGO.png'], 0], 'AutoCAD 2000: an IMAGE on each sheet, linked to the file by its bare name');
  const a = H.dxfAudit(d); if (a != null) assert.match(a, new RegExp('^0 0 AC1015 ' + Array(p.pages).fill('COMPANY_LOGO\\.png').join('\\|') + '$', 'm'), 'ezdxf: ' + a);
  const both = unzip((await exported(page, fr, 'zip')).buf); assert.deepEqual([...both.keys()].map((n) => n.replace(/^.*\./, '')).sort(), ['dxf', 'pdf', 'png'], 'Both: the PDF, the DXF and the picture file');
  /* the export dialog says it; the A3 sheets show the logo (its picture given by setAttribute); the Title block's logo box says what prints */
  await fr.click('#exportBtn'); await page.waitForTimeout(300);
  assert.match(await fr.evaluate(() => document.querySelector('[data-ex="dxf"]').textContent), /DXF \(AutoCAD 2000\)A ZIP: the DXF and COMPANY_LOGO\.png, its logo\. Keep the two in one folder/);
  await fr.click('[data-ex="sheets"]'); await page.waitForTimeout(300);
  const im = await fr.evaluate(() => { const i = document.querySelector('#shView image[data-im]'); if (!i) return null; const r = i.getBoundingClientRect(); return { href: (i.getAttribute('href') || '').slice(0, 30), w: r.width, h: r.height }; });
  assert.ok(im && im.href === 'data:image/png;base64,' + LOGO.slice(0, 8) && im.w > 0 && im.h > 0, 'the A3 sheets: the logo shown ' + JSON.stringify(im));
  await fr.evaluate(() => window.UItb.openTitle()); await page.waitForTimeout(200);
  const tl = await fr.evaluate(() => ({ note: document.getElementById('tfLogoNote').textContent, shown: !document.getElementById('tfLogo').hidden, src: (document.getElementById('tfLogo').getAttribute('src') || '').slice(0, 22) }));
  assert.match(tl.note, /Company logo of Settings › Exports and files prints in this box/); assert.deepEqual([tl.shown, tl.src], [true, 'data:image/png;base64,']);
  assert.deepEqual(errors, []); await ctx.close();
});

test('no logo: the company\'s name prints in each title block as before, the DXF is a plain .dxf (AutoCAD 2000, no picture, ezdxf reads it clean)', async () => {
  const { ctx, page, errors } = await X.openApp(env, { splice2: work() });
  const fr = await X.openSplicing(page); assert.ok(fr); assert.equal(await fr.evaluate(() => window.AskPage.state.logo), null);
  await catchFiles(page);
  const pdf = (await exported(page, fr, 'pdf')).buf.toString('latin1'), p = pdfLook(pdf);
  assert.deepEqual([p.images, p.drawn], [0, 0]); assert.equal(named(pdf, NAME), p.pages, 'the name on every sheet');
  const dx = await exported(page, fr, 'dxf'), L = dxfLook(dx.buf.toString('latin1'));
  assert.equal(dx.kind, 'dxf'); assert.match(dx.name, /\.dxf$/); assert.deepEqual([L.ver, L.images, L.files, L.name], ['AC1015', 0, [], p.pages]);
  const a = H.dxfAudit(dx.buf.toString('latin1')); if (a != null) assert.match(a, /^0 0 AC1015 *$/m, 'ezdxf: ' + a);
  await fr.evaluate(() => window.UItb.openTitle()); await page.waitForTimeout(200);
  assert.match(await fr.evaluate(() => document.getElementById('tfLogoNote').textContent), /No company logo: this name prints in the box/);
  assert.deepEqual(errors, []); await ctx.close();
});

/* (changed on purpose in beta 7.85 / 2.45.87. The owner, 29 Dec 2026: "it is always the rule that whoever exported the files, that contractor logo will be use": until 7.84 another company's project with no logo printed that company's name) */
test('another company\'s project (it names that company, logoUse none): this phone exports it, so its Company logo is on its splicing details, not the other company\'s name', async () => {
  const { ctx, page, errors } = await X.openApp(env, { splice2: work(), edit: (b) => { b.meta = Object.assign({}, b.meta, { contractor: OTHER, logoUse: { none: true } }); } });
  await logoPut(page);
  const one = await X.onePdf(page), l1 = pdfLook(one.bytes); assert.ok(l1.images >= 1 && l1.drawn >= 1, 'the One PDF: its logo'); assert.equal(named(one.bytes, OTHER), 0, 'the other company is not named on it');
  const fr = await X.openSplicing(page); assert.ok(fr); assert.ok(await fr.evaluate(() => !!window.AskPage.state.logo), 'given to the page');
  await catchFiles(page);
  const pdf = (await exported(page, fr, 'pdf')).buf.toString('latin1'), p = pdfLook(pdf);
  assert.equal(p.drawn, p.pages, 'on every sheet'); assert.equal(named(pdf, OTHER), 0);
  assert.deepEqual(errors, []); await ctx.close();
});

test('the page on its own (no app): it says to open it from G-eSAA, and its engine still exports the PDF and the plain DXF with no logo', async () => {
  const ctx = await env.browser.newContext({ serviceWorkers: 'block' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(env.base + 'modules/splice/splice.html'); await page.waitForTimeout(800);
  assert.equal(await page.evaluate(() => !document.getElementById('nohost').hidden), true, 'the note');
  const r = await page.evaluate(() => { const S = window.Splice, sh = S.build(S.samples.access1.model, ['sld', 'detailed']).sheets, f = S.dxfFiles(sh, 'SAMPLE'), p = S.toPDF(sh);
    return { files: f.map((x) => x.name), ver: /\$ACADVER\r\n {2}1\r\nAC1015/.test(f[0].data), pdf: p.length > 1000 && String.fromCharCode(p[0], p[1], p[2], p[3]) === '%PDF', ims: sh.reduce((n, s) => n + s.prims.filter((q) => q.k === 'im').length, 0) }; });
  assert.deepEqual(r, { files: ['SAMPLE.dxf'], ver: true, pdf: true, ims: 0 });
  assert.deepEqual(errors, []); await ctx.close();
});
