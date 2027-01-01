/* Shared by the Globe's regression tests (tests/regression/globe-*.spec.cjs). Not a test file.
   The app served from the repository on a free port, a browser, a page the size of a computer's (the Globe is a computer's: nothing of it
   shows on a phone or a tablet) with two made-up projects, and what a made-up KMZ with photos is built from. Everything here is made up:
   the names (DEMO …), the places, the pictures (drawn by the page itself, or written here byte by byte). */
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const zlib = require('node:zlib');
const { chromium } = require('playwright');
const GC = require(path.join(__dirname, '..', '..', 'app', 'modules', 'globe', 'globecore.js'));

const root = path.resolve(__dirname, '..', '..', 'app');
const A = 'DEMO PLAN A', B = 'DEMO PLAN B', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const mk = (id, project, element, poleId, lat, lon) => ({ id, project, element, poleId, ...(element === 'Pole' ? { poleType: 'Concrete' } : {}), status: 'Existing', lat, lon, accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: USER.name });
const RECS = [0, 1, 2].map((i) => mk(`a${i + 1}`, A, 'Pole', `CC-${9101 + i}`, 7.10004, 125.6006 + i * 0.0003)).concat([mk('s1', A, 'Site', 'MIN164', 7.1012, 125.6031), mk('s2', B, 'Site', 'TOWER MIN164', 7.1052, 125.6101)]);
/** The two sizes the Globe is tried at: a computer's usual window, and the smallest window in which the Globe still shows (the computer
    layout begins at 1,180 px wide, with a mouse: app.js, deskMQ). */
const DESK = { width: 1366, height: 768 }, SMALL = { width: 1180, height: 600 };

let server = null, browser = null, base = '';
async function start() {
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname), file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      if (rel === '/org.json') { res.writeHead(404).end(); return; }
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream'); res.end(await fsp.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
  return base;
}
async function stop() { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); browser = server = null; }

const until = async (page, fn, arg, secs) => { try { await page.waitForFunction(fn, arg, { timeout: (secs || 15) * 1000, polling: 100 }); } catch (e) { throw new Error(`waited ${secs || 15} s for: ${String(fn).slice(0, 160)}`); } };
/** The app started on the page (again, after a reload): the Globe's layers read, the toasts gathered in window.__toasts. */
async function boot(page) {
  await page.goto(base + 'index.html');
  await until(page, () => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0 && !!window.GeGlobe && !!window.GeGlobe.loaded, null, 60);
  await page.evaluate(() => window.GeGlobe.loaded); await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast'); new MutationObserver(() => { const s = t.textContent; if (s && window.__toasts[window.__toasts.length - 1] !== s) window.__toasts.push(s); }).observe(t, { childList: true, characterData: true, subtree: true }); });
}
/** A new browser profile with the two made-up projects. o.viewport (DESK); o.phone: a phone's screen; o.before(page): run on a page of the
    site before the app starts (to put something in its databases first). Returns { ctx, page, errors, out }: out gathers every address
    outside the site that the page asked for (each is refused): a test says which must never be in it. */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.phone ? { width: 360, height: 740 } : o.viewport || DESK, ...(o.phone ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: 1, acceptDownloads: true, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  const out = []; await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); out.push(u); return r.abort(); });
  const page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, A, B, USER }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2);
      r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); };
      r.onerror = () => rej(r.error); });
    const meta = () => ({ mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR' });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [A, B], project: A, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, meta: { [A]: meta(), [B]: meta() } }));
  }, { RECS, A, B, USER });
  if (o.before) await o.before(page);
  await boot(page);
  return { ctx, page, errors, out };
}
const G = (page) => page.evaluate(() => window.__polecam.globe.G.items.map((x) => ({ ...x })));
const toasts = (page) => page.evaluate(() => window.__toasts.splice(0));
const vis = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none'; }, sel);
const rowSel = (name) => `#ggRows .gg-lrow:has(.nm:text-is("${name}"))`;
const rowMenu = async (page, name) => { await page.click(`${rowSel(name)} .nm`, { button: 'right' }); await page.waitForTimeout(80); };
const pick = async (page, label) => { await page.click(`#ggCtx button:has-text("${label}")`); await page.waitForTimeout(120); };
/** A file given to the Globe's Import: the box is then open with what the file holds (Import not pressed yet). */
async function give(page, name, data, mimeType) {
  await page.setInputFiles('#ggFile', { name, mimeType: mimeType || 'application/octet-stream', buffer: Buffer.from(data) });
  await until(page, () => !document.getElementById('ggImp').hidden && (!document.getElementById('ggImpYes').hidden || document.getElementById('ggImpNo').textContent === 'Close'), null, 30);
}
/** Import pressed, and the import done (the box closed, the pictures kept, the layers written to the computer). */
async function importNow(page, into) { /* ((beta 7.86) into the list itself, which is saved, as these tests need; an import goes in the Temporary folder unless the user says so: globe-temporary-folder.spec.cjs) */ await page.selectOption('#ggImpInto', into || ''); await page.click('#ggImpYes'); await until(page, () => document.getElementById('ggImp').hidden && !window.GeGlobe.busy(), null, 60); await page.waitForTimeout(250); await page.evaluate(() => window.__polecam.globe.saveNow()); }
const view = (page, lat, lon, z) => page.evaluate(([la, lo, zz]) => { window.__polecam.map.setView([la, lo], zz, { animate: false }); }, [lat, lon, z]);
/** An item of the Globe (by its name) clicked on the map, where it is drawn; then a moment for its balloon. A balloon that is open is
    closed first by its own × (it could lie over the item). */
async function clickItem(page, name) {
  if (await page.evaluate(() => !!document.querySelector('.leaflet-popup.gg-pop .leaflet-popup-close-button'))) { await page.click('.leaflet-popup.gg-pop .leaflet-popup-close-button'); await page.waitForTimeout(350); }
  const q = await page.evaluate((n) => { const g = window.__polecam.globe, it = g.G.items.find((x) => x.name === n), a = it && g.at(it.id), r = window.__polecam.map.getContainer().getBoundingClientRect(); return a ? { x: r.left + a.x, y: r.top + a.y } : null; }, name);
  assert.ok(q, `on the map: ${name}`); await page.mouse.click(q.x, q.y); await page.waitForTimeout(700);
}
/** The balloon as it shows: its name, its words, its pictures (each: where it comes from, whether it loaded, its size on the screen), and
    whether it is whole inside the map. null: no balloon. */
const ball = (page) => page.evaluate(() => { const p = document.querySelector('.leaflet-popup.gg-pop'); if (!p) return null; const e = p.querySelector('.gg-ball'), d = e.querySelector('.d'), bd = e.querySelector('.bd'), a = p.getBoundingClientRect(), m = document.getElementById('map').getBoundingClientRect();
  return { name: e.querySelector('.n').textContent, text: d ? d.textContent : '', links: d ? [...d.querySelectorAll('a')].map((x) => [x.getAttribute('href'), x.textContent]) : [],
    pics: [...e.querySelectorAll('img')].map((im) => { const r = im.getBoundingClientRect(); return { src: im.src.split(':')[0], url: im.src, ok: im.complete && im.naturalWidth > 0, nw: im.naturalWidth, w: Math.round(r.width), h: Math.round(r.height), alt: im.alt, attrs: [...im.attributes].map((k) => k.name).sort().join(' '), fits: !!bd && r.left >= bd.getBoundingClientRect().left - 1 && r.right <= bd.getBoundingClientRect().left + bd.clientWidth + 1 }; }),
    tags: d ? [...new Set([...d.querySelectorAll('*')].map((x) => x.localName))].sort().join(' ') : '', w: Math.round(a.width), h: Math.round(a.height), inMap: a.left >= m.left - 1 && a.top >= m.top - 1 && a.right <= m.right + 1 && a.bottom <= m.bottom + 1 }; });
/** Whether an address the page made for a picture (blob:…) still gives the picture. */
const alive = (page, url) => page.evaluate((u) => fetch(u).then((r) => r.ok, () => false), url);
/** The pictures the Globe keeps: [{ h (its hash), t, n, s, c, size (of the picture itself) }], by name. */
const kept = (page) => page.evaluate(async () => { const g = window.__polecam.globe, out = []; for (const h of await g.picKeys()) { const r = await g.picGet(h); out.push({ h, t: r && r.t, n: r && r.n, s: r && r.s, c: r && r.c, size: r && r.b && r.b.size, type: r && r.b && r.b.type }); } return out.sort((a, b) => (String(a.n) < String(b.n) ? -1 : String(a.n) > String(b.n) ? 1 : 0)); });

/* ---- made-up pictures ---- */
const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** A PNG of w × h in one colour ([r, g, b]) with a darker frame, written here byte by byte. */
function png(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const edge = x < 2 || y < 2 || x >= w - 2 || y >= h - 2, o = y * (w * 3 + 1) + 1 + x * 3; for (let k = 0; k < 3; k++) raw[o + k] = edge ? rgb[k] >> 1 : rgb[k]; } }
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
/** A JPEG of w × h drawn by the page itself (a colour, a word on it; busy: many small squares, so that it is a large file). */
async function jpeg(page, w, h, color, word, busy) {
  const b64 = await page.evaluate(([w2, h2, col, wd, bz]) => { const c = document.createElement('canvas'); c.width = w2; c.height = h2; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, w2, h2);
    if (bz) { let s = 7; for (let y = 0; y < h2; y += 2) for (let x = 0; x < w2; x += 2) { s = (s * 1103515245 + 12345) & 0x7fffffff; g.fillStyle = `rgb(${s & 255},${(s >> 8) & 255},${(s >> 16) & 255})`; g.fillRect(x, y, 2, 2); } }
    g.fillStyle = '#fff'; g.font = `bold ${Math.max(9, Math.round(h2 / 4))}px sans-serif`; g.fillText(wd || '', 4, Math.round(h2 / 2)); return c.toDataURL('image/jpeg', 0.85).split(',')[1]; }, [w, h, color, word, !!busy]);
  return Buffer.from(b64, 'base64');
}
const xe = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** A KML of pins: [{ name, desc (HTML, put in a CDATA block as G-eSAA's own KMZ writes it), lat, lon, more (KML put in as it is) }], with styles (KML) before them. */
const kmlOf = (title, pins, styles) => `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${xe(title)}</name>${styles || ''}\n${pins.map((p) => `<Placemark><name>${xe(p.name)}</name>${p.desc != null ? `<description><![CDATA[${p.desc}]]></description>` : ''}${p.more || ''}<Point><coordinates>${p.lon},${p.lat},0</coordinates></Point></Placemark>`).join('\n')}\n</Document></kml>`;
/** A KMZ: doc.kml and its files ([{ name, data }]). */
const kmz = (kml, files) => Buffer.from(GC.makeZip([{ name: 'doc.kml', data: kml }, ...(files || []).map((f) => ({ name: f.name, data: new Uint8Array(f.data) }))]));
/** What a KMZ on the disk holds: its files' names, each one's bytes by its name, and its doc.kml read. */
async function readKmz(u8) { const dir = await GC.zipDir(u8), files = {}; for (const e of dir) files[e.name] = Buffer.from(await GC.zipRead(u8, e)); const kml = new TextDecoder().decode(files['doc.kml']); return { names: dir.map((e) => e.name), files, kml, read: GC.kmlRead(kml, { icons: ['pin', 'dot', 'square', 'diamond', 'triangle', 'star', 'flag', 'tower', 'building', 'cabinet', 'pole', 'home'] }) }; }

module.exports = { GC, assert, root, A, B, DESK, SMALL, start, stop, base: () => base, browser: () => browser, until, boot, open, G, toasts, vis, rowSel, rowMenu, pick, give, importNow, kept, view, clickItem, ball, alive, png, jpeg, xe, kmlOf, kmz, readKmz, crc };
