/* REGRESSION TEST. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   What the user saw (the app scan of 2026-12-14, item C6): a large reference KMZ (Projects › KMZ) was cut short with no word: pins over 20,000,
   lines or areas over 5,000 and icons over 60 were left out, and long names were cut, while the message said only what was loaded.
   Fixed in Beta 7.57 / 2.45.58: what was left out or cut is counted, every KML of a KMZ together, and said when it is loaded
   ("left out: … pins over 20,000, … lines over 5,000, … icons (drawn as plain pins) · … names cut short"); the log has the counts only.
   Run: node --test tests/regression/kmz-reference-cut-short-silently.spec.cjs   (made-up names and places) */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const zlib = require('node:zlib');
const R = require('./_app.cjs');

let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const NAME = 'DEMO SITE BIG REFERENCE';
const pm = (name, geom) => `<Placemark><name>${name}</name>${geom}</Placemark>`;
const pt = (i) => `<Point><coordinates>${(125.6 + (i % 200) * 0.0001).toFixed(4)},${(7.1 + Math.floor(i / 200) * 0.0001).toFixed(4)},0</coordinates></Point>`;
const ln = (i) => `<LineString><coordinates>${(125.6 + i * 0.00001).toFixed(5)},7.09,0 ${(125.6 + i * 0.00001).toFixed(5)},7.0905,0</coordinates></LineString>`;
const kml = (body) => `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO</name>${body}</Document></kml>`;
/** A one-pixel PNG of a colour (a made-up icon). */
function png(r, g, b) {
  const crc = (buf) => zlib.crc32(buf) >>> 0, chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.from([0, r, g, b]))), chunk('IEND', Buffer.alloc(0))]);
}
async function load(page, file) {
  const n0 = (await R.said(page)).length;
  await R.closeAll(page); await page.evaluate(() => { document.getElementById('refInput').value = ''; }); await page.setInputFiles('#refInput', file);
  let line = ''; for (let i = 0; i < 400 && !line; i++) { await page.waitForTimeout(150); line = (await R.said(page)).slice(n0).find((x) => /^Reference loaded/.test(x)) || ''; }
  await R.settled(page); return line;
}

test('a KML over the limits: the pins, lines and long names left out or cut are said when it is loaded', { timeout: 300000 }, async () => {
  const P = Array.from({ length: 20003 }, (_, i) => pm(i === 5 ? `DEMO POLE ${'X'.repeat(90)}` : `P${i}`, pt(i))).join('');
  const L = Array.from({ length: 5002 }, (_, i) => pm(i === 7 ? `DEMO CABLE ${'Y'.repeat(85)}` : `L${i}`, ln(i))).join('');
  const f = env.tmp('DEMO_BIG.kml'); fs.writeFileSync(f, kml(P + L));
  const A = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [NAME]: { recs: R.poles(NAME, 2) } } });
  try {
    const line = await load(A.page, f);
    assert.match(line, /20000 pins/, `what was loaded: ${line}`);
    assert.match(line, /left out: 3 pins over 20,000, 2 lines over 5,000/, `what was left out is said: ${line}`);
    assert.match(line, /2 names cut short/, `the names cut are said: ${line}`);
    const r = (await A.page.evaluate(() => window.__polecam.team.mbx.refs()))[NAME];
    assert.equal(r.n.pins, 20000); assert.equal(r.n.lines, 5000);
    assert.deepEqual(A.errors, []);
  } finally { await A.ctx.close(); }
});

test('a KMZ with 62 icons: the 2 over 60 are said (drawn as plain pins); a small one says nothing more than before', { timeout: 300000 }, async () => {
  const files = new Map(), body = [];
  for (let i = 0; i < 62; i++) { files.set(`files/ic${i}.png`, png((i * 37) % 256, (i * 91) % 256, (i * 53) % 256)); body.push(`<Style id="s${i}"><IconStyle><Icon><href>files/ic${i}.png</href></Icon></IconStyle></Style>`, pm(`DEMO NAP ${i}`, `<styleUrl>#s${i}</styleUrl>${pt(i)}`)); }
  files.set('doc.kml', Buffer.from(kml(body.join(''))));
  const f = env.tmp('DEMO_ICONS.kmz'); fs.writeFileSync(f, R.zipOf(new Map([['doc.kml', files.get('doc.kml')], ...[...files].filter(([k]) => k !== 'doc.kml')])));
  const s = env.tmp('DEMO_SMALL.kml'); fs.writeFileSync(s, kml(pm('DEMO P1', pt(1)) + pm('DEMO L1', ln(1))));
  const A = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [NAME]: { recs: R.poles(NAME, 2) } } });
  try {
    const line = await load(A.page, f);
    assert.match(line, /62 pins/, line); assert.match(line, /left out: 2 icons \(drawn as plain pins\)/, `the icons over 60 are said: ${line}`);
    const small = await load(A.page, s);
    assert.match(small, /^Reference loaded: 1 line \([\d.]+ km\) · 1 pin$/, `nothing more for a small one: ${small}`);
    assert.deepEqual(A.errors, []);
  } finally { await A.ctx.close(); }
});
