/* (beta 7.24, houses and reference) The owner (beta 7.22): "is it possible that using the road packs on the app, we can also draw boxes for the houses?
   optional (this is for the FTTH build). also add a way wherein portions of kmz reference (pin, polygon, lines be selectable as needed to be part if the
   plan)." Run: node --test tests/houses-reference.spec.cjs (or python3 tests/run_all.py --only houses-reference.spec). SHOTS_DIR=folder keeps screenshots.
   The app (a computer, 1280 x 900; a small phone, 360 x 740), OpenStreetMap (Overpass) answered by made-up lists (roads and, when asked, houses), a made-up
   road pack (tests/fixtures/mkosm.py, tools/osm-pack/make_road_packs.py) imported as a user imports one; nothing reaches the internet.
   - Houses on the plan (Plan style › Plan file): off by default: the plan's job has no houses, OpenStreetMap is not asked for any, the plan as before.
     On: the roads kept with the plan stay; their houses are got for the kept place's own area (once), kept with them, drawn on the plan (layer PLAN
     HOUSE), the preview and the export the same. Get the roads again gets the roads and the houses again in one question (said with the houses).
   - A road pack with houses on the phone, offline: the roads and the houses from it, kept; OpenStreetMap not asked.
   - The reference KMZ (a phone): the map's KMZ button › On the plan…: none picked at first (the plan as before); a pin picked one by one, a folder at
     once (its box does not open or close it), Find, All, None; kept with the project (a reload keeps them; another project has none); the picked items
     on the map; the export draws them with their names (layer PLAN REFERENCE); a reference replaced: none picked.
   - (beta 7.24, H4; the owner: "on the kmz, allow to selection of polygon, pins and others as the user requires. mostly it only capture polygon. allow
     icon pin, polygon or lines") KMZs made up as Google Earth writes them (StyleMap / styleUrl, an icon image inside the KMZ, MultiGeometry, gx:Track, an
     area with a hole) and as a GIS tool writes them (each layer a KML of its own linked from doc.kml, inline styles, "lon, lat" with spaces, a standalone
     LinearRing, gx:CascadingStyle): every pin, line and area found; the picker's Pins / Lines / Areas filters with their counts (All pins, a folder's
     lines); the export draws a pin with the KMZ's icon (REF_ICON_1.png beside the DXF) or a map pin in its colour, the line and the area with its hole.
   - (beta 7.26, grid and reference items) the owner (on beta 7.25): "Allow the Placement of the ff to be editable and just like any other elements of the
     drawing. 1. Grid Name 2. kmz reference added to the plan. for example a polygon or area is added, allow the user to change color, change polygon width
     increase or decrease and same with text edit under darwing." On the Drawing (a computer): the picked area selected alone by a tap on its outline, named,
     coloured and made thicker (Width) with Automatic Off (drawn at once, no plan made), its name's text edited; the sheet's name (the plan's own, drawn on the
     Drawing) selected and moved; Undo; the export with them; a pin hidden on its own.
   No page errors, no page sideways. Uses an isolated browser profile and a local HTTP server on a free port; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { chromium } = require('playwright');
const zlib = require('node:zlib');
const CORE = require(path.join(__dirname, '..', 'app', 'core.js'));

const root = path.resolve(__dirname, '..', 'app'), SHOTS = process.env.SHOTS_DIR || '';
const SEED_SQ = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-square.dxf'), 'utf8');
const A = 'DEMO PLAN A', H = 'DEMO PLAN H', B = 'DEMO PLAN B', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, D = 0.00036; // project A: 12 poles about 40 m apart, 5 east then 7 north (an L)
const PA = []; for (let i = 0; i < 12; i++) PA.push([`a${i + 1}`, `CC-${9101 + i}`, LA0 + (i > 4 ? (i - 4) * D : 0), LO0 + Math.min(i, 4) * D]);
const PH = []; for (let i = 0; i < 6; i++) PH.push([`h${i + 1}`, `CC-${9201 + i}`, 7.10004, 125.6006 + i * 0.0003]); // project H: along the made-up road pack's street
const PB = []; for (let i = 0; i < 4; i++) PB.push([`b${i + 1}`, `CC-${9301 + i}`, 7.1230, 125.6200 + i * D]);
const rec = (proj) => ([id, poleId, lat, lon], i) => ({ id, project: proj, element: 'Pole', poleId, poleType: 'Concrete', status: i % 5 === 2 ? 'Existing' : 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:${String(i).padStart(2, '0')}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' } });
const RECS = PA.map(rec(A)).concat(PH.map(rec(H)), PB.map(rec(B)));
const linksOf = (P) => P.slice(1).map((p, i) => [P[i][0], p[0], 'F12']);
// OpenStreetMap as Overpass answers it, made up: A's street 9 m south of its first poles, an avenue 9 m east of its others, a chapel; houses south of the
// street and east of the avenue (set A: 12) or fewer, moved (set B: 4)
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const house = (id, la, lo) => ({ type: 'way', id, tags: { building: 'house' }, geometry: [[la, lo], [la, lo + 0.0001], [la + 0.00008, lo + 0.0001], [la + 0.00008, lo], [la, lo]].map(([lat, lon]) => ({ lat, lon })) });
const ROADS_A = [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 4 * D + 0.00008]]), way(2, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00008, LO0 + 4 * D + 0.00008], [LA0 + 7 * D + 0.0006, LO0 + 4 * D + 0.00008]]),
  way(3, 'DEMO RD', 'residential', [[7.1230 - 0.00008, 125.6194], [7.1230 - 0.00008, 125.6200 + 5 * D]]), { type: 'node', id: 9, lat: LA0 + 0.0002, lon: LO0 + 2 * D, tags: { name: 'MADE-UP CHAPEL', amenity: 'place_of_worship' } }];
const ROADS_B = [way(11, 'MADE-UP STREET', 'residential', [[LA0 - 0.00014, LO0 - 0.0006], [LA0 - 0.00014, LO0 + 4 * D + 0.00014]]), way(12, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00014, LO0 + 4 * D + 0.00014], [LA0 + 7 * D + 0.0006, LO0 + 4 * D + 0.00014]])];
const HOUSES_A = [...[0, 1, 2, 3, 4, 5].map((k) => house(100 + k, LA0 - 0.00030, LO0 + k * 0.00025)), ...[1, 2, 3, 4, 5, 6].map((k) => house(110 + k, LA0 + k * 0.00036, LO0 + 4 * D + 0.0002))], HOUSES_B = [0, 1, 2, 3].map((k) => house(200 + k, LA0 - 0.00034, LO0 + k * 0.0003));
// the reference KMZ (a KML), made up: folders HLD (a route, a serving area), FDT (two pins), HOMES (six pins), and a pin in no folder, far away
const ll = (la, lo) => `${lo},${la},0`;
const pm = (n, g) => `<Placemark><name>${n}</name>${g}</Placemark>`, pt = (la, lo) => `<Point><coordinates>${ll(la, lo)}</coordinates></Point>`;
const KML = (title) => `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${title}</name>
<Folder><name>HLD</name>${pm('DEMO HLD ROUTE', `<LineString><coordinates>${ll(LA0 + 0.0003, LO0 - 0.002)} ${ll(LA0 + 0.0003, LO0 + 0.004)}</coordinates></LineString>`)}${pm('DEMO SERVING AREA', `<Polygon><outerBoundaryIs><LinearRing><coordinates>${[[LA0 - 0.0005, LO0 - 0.0005], [LA0 - 0.0005, LO0 + 4 * D + 0.0005], [LA0 + 0.0028, LO0 + 4 * D + 0.0005], [LA0 + 0.0028, LO0 - 0.0005], [LA0 - 0.0005, LO0 - 0.0005]].map(([a, b]) => ll(a, b)).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon>`)}</Folder>
<Folder><name>FDT</name>${pm('DEMO FDT-01', pt(LA0 + 0.0002, LO0 + 2 * D))}${pm('DEMO FDT-02', pt(LA0 + 0.0015, LO0 + 4 * D - 0.0002))}</Folder>
<Folder><name>HOMES</name>${[0, 1, 2, 3, 4, 5].map((k) => pm(`DEMO HOME ${k + 1}`, pt(LA0 + 0.0001, LO0 + k * 0.0002))).join('')}</Folder>
${pm('DEMO LOOSE PIN', pt(LA0 + 0.05, LO0))}</Document></kml>`;

/** (H4) a small PNG (w x h, px(x, y) → [r, g, b, a]), as an icon inside a KMZ */
function png(w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(px(x, y), y * (w * 4 + 1) + 1 + x * 4);
  const chunk = (t, d) => { const L = Buffer.alloc(4); L.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(CORE.crc32(td)); return Buffer.concat([L, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const FDT_PNG = png(32, 32, (x, y) => { const e = x < 3 || y < 3 || x > 28 || y > 28; return e ? [40, 40, 40, 255] : y > 12 && y < 19 ? [255, 255, 255, 255] : [240, 140, 0, 255]; }); // (an orange cabinet, made up)
const POLE_PNG = png(24, 24, (x, y) => { const r = Math.hypot(x - 11.5, y - 11.5); return r < 10 ? (r > 7 ? [20, 20, 20, 255] : [255, 255, 255, 255]) : [0, 0, 0, 0]; }); // (a ring, transparent round it)
const kc = (la, lo) => `${lo},${la},0`;
/** (H4) a KMZ as Google Earth Pro saves one: shared styles and StyleMaps, an icon image in files/, folders, MultiGeometry, gx:Track, a hole */
const KMZ_GE = () => Buffer.from(CORE.makeZip([{ name: 'doc.kml', data: `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2" xmlns:kml="http://www.opengis.net/kml/2.2" xmlns:atom="http://www.w3.org/2005/Atom">
<Document><name>DEMO DESIGN.kmz</name>
<Style id="s_fdt"><IconStyle><scale>1.1</scale><Icon><href>files/fdt.png</href></Icon></IconStyle></Style>
<Style id="s_fdt_hl"><IconStyle><scale>1.3</scale><Icon><href>files/fdt.png</href></Icon></IconStyle></Style>
<StyleMap id="m_fdt"><Pair><key>normal</key><styleUrl>#s_fdt</styleUrl></Pair><Pair><key>highlight</key><styleUrl>#s_fdt_hl</styleUrl></Pair></StyleMap>
<Style id="s_home"><IconStyle><color>ff00a000</color><Icon><href>http://maps.google.com/mapfiles/kml/paddle/grn-circle.png</href></Icon></IconStyle></Style>
<StyleMap id="m_home"><Pair><key>normal</key><styleUrl>#s_home</styleUrl></Pair><Pair><key>highlight</key><styleUrl>#s_home</styleUrl></Pair></StyleMap>
<Style id="s_route"><LineStyle><color>ff0000ff</color><width>3</width></LineStyle></Style>
<Style id="s_area"><LineStyle><color>ffff0000</color></LineStyle><PolyStyle><color>40ff0000</color></PolyStyle></Style>
<Folder><name>FDT</name><open>1</open>
<Placemark><name>DEMO FDT-01</name><LookAt><longitude>125.60</longitude><latitude>7.10</latitude></LookAt><styleUrl>#m_fdt</styleUrl><Point><gx:drawOrder>1</gx:drawOrder><coordinates>${kc(LA0 + 0.00022, LO0 + 2 * D)}</coordinates></Point></Placemark>
</Folder>
<Folder><name>HOMES</name>
${[0, 1, 2].map((k) => `<Placemark><name>DEMO HOME ${k + 1}</name><styleUrl>#m_home</styleUrl><Point><coordinates>
			${kc(LA0 + 0.00012, LO0 + 0.0002 + k * 0.0004)}
		</coordinates></Point></Placemark>`).join('\n')}
</Folder>
<Folder><name>ROUTE</name>
<Placemark><name>DEMO FEEDER</name><styleUrl>#s_route</styleUrl><LineString><tessellate>1</tessellate><coordinates>
	${kc(LA0 + 0.00030, LO0 - 0.0008)} ${kc(LA0 + 0.00030, LO0 + 0.0013)} ${kc(LA0 + 0.0009, LO0 + 4 * D + 0.0003)} 
</coordinates></LineString></Placemark>
<Placemark><name>DEMO DROP</name><MultiGeometry><LineString><coordinates>${kc(LA0 + 0.0012, LO0 + 4 * D)} ${kc(LA0 + 0.0012, LO0 + 4 * D + 0.0004)}</coordinates></LineString><Point><coordinates>${kc(LA0 + 0.0012, LO0 + 4 * D + 0.0004)}</coordinates></Point></MultiGeometry></Placemark>
<Placemark><name>DEMO WALK</name><gx:Track><when>2026-11-30T08:00:00Z</when><when>2026-11-30T08:01:00Z</when><when>2026-11-30T08:02:00Z</when><gx:coord>${LO0 - 0.0003} ${LA0 - 0.0004} 0</gx:coord><gx:coord>${LO0 + 0.0008} ${LA0 - 0.0004} 0</gx:coord><gx:coord>${LO0 + 0.0016} ${LA0 - 0.0005} 0</gx:coord></gx:Track></Placemark>
</Folder>
<Folder><name>AREAS</name>
<Placemark><name>DEMO SERVING AREA</name><styleUrl>#s_area</styleUrl><Polygon><tessellate>1</tessellate><outerBoundaryIs><LinearRing><coordinates>${[[LA0 - 0.0007, LO0 - 0.0006], [LA0 - 0.0007, LO0 + 4 * D + 0.0006], [LA0 + 0.0026, LO0 + 4 * D + 0.0006], [LA0 + 0.0026, LO0 - 0.0006], [LA0 - 0.0007, LO0 - 0.0006]].map(([a, b]) => kc(a, b)).join(' ')}</coordinates></LinearRing></outerBoundaryIs><innerBoundaryIs><LinearRing><coordinates>${[[LA0 + 0.0014, LO0 + 0.0001], [LA0 + 0.0014, LO0 + 0.0006], [LA0 + 0.0019, LO0 + 0.0006], [LA0 + 0.0019, LO0 + 0.0001], [LA0 + 0.0014, LO0 + 0.0001]].map(([a, b]) => kc(a, b)).join(' ')}</coordinates></LinearRing></innerBoundaryIs></Polygon></Placemark>
</Folder>
</Document></kml>` }, { name: 'files/fdt.png', data: FDT_PNG }]));
/** (H4) a KMZ as a GIS tool writes one: doc.kml links each layer's KML (layers/…), inline styles, "lon, lat" with spaces, an icon in icons/, a standalone
    LinearRing, a gx:CascadingStyle (as Google My Maps writes them) */
const KMZ_GIS = () => Buffer.from(CORE.makeZip([{ name: 'doc.kml', data: `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2" xmlns:kml="http://www.opengis.net/kml/2.2"><Document><name>DEMO GIS</name>
<gx:CascadingStyle kml:id="__managed_style_1"><Style><LineStyle><color>ff7f00ff</color><width>2</width></LineStyle><PolyStyle><color>3f7f00ff</color></PolyStyle></Style></gx:CascadingStyle>
<NetworkLink><name>Poles</name><Link><href>layers/poles.kml</href></Link></NetworkLink><NetworkLink><name>Cable</name><Link><href>layers/cable.kml</href></Link></NetworkLink>
<Folder><name>Boundary</name><Placemark><name>DEMO BOUNDARY</name><styleUrl>#__managed_style_1</styleUrl><Polygon><outerBoundaryIs><LinearRing><coordinates>${[[LA0 - 0.0006, LO0 - 0.0005], [LA0 - 0.0006, LO0 + 0.0020], [LA0 + 0.0024, LO0 + 0.0020], [LA0 + 0.0024, LO0 - 0.0005], [LA0 - 0.0006, LO0 - 0.0005]].map(([a, b]) => kc(a, b)).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Folder>
</Document></kml>` }, { name: 'layers/poles.kml', data: `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>poles</name><Folder><name>poles</name>
${[0, 1, 2].map((k) => `<Placemark><name>DEMO POLE ${k + 1}</name><Style><IconStyle><color>ff0000ff</color><scale>0.8</scale><Icon><href>../icons/pole.png</href></Icon></IconStyle></Style><ExtendedData><SchemaData schemaUrl="#poles"><SimpleData name="id">${k + 1}</SimpleData></SchemaData></ExtendedData><Point><coordinates>${LO0 + 0.0001 + k * 0.0004}, ${LA0 + 0.0001}, 0</coordinates></Point></Placemark>`).join('')}
</Folder></Document></kml>` }, { name: 'layers/cable.kml', data: `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>cable</name><Folder><name>cable</name>
<Placemark><name>DEMO CABLE</name><Style><LineStyle><color>ff00ffff</color><width>2</width></LineStyle></Style><LineString><coordinates>${LO0 - 0.0004}, ${LA0 + 0.0002}, 0 ${LO0 + 0.0014}, ${LA0 + 0.0002}, 0</coordinates></LineString></Placemark>
<Placemark><name>DEMO PIT OUTLINE</name><LinearRing><coordinates>${[[LA0 + 0.0003, LO0 + 0.0009], [LA0 + 0.0003, LO0 + 0.0010], [LA0 + 0.0004, LO0 + 0.0010], [LA0 + 0.0003, LO0 + 0.0009]].map(([a, b]) => kc(a, b)).join(' ')}</coordinates></LinearRing></Placemark>
</Folder></Document></kml>` }, { name: 'icons/pole.png', data: POLE_PNG }]));

let server, browser, base, PACK;
before(async () => {
  // the made-up road pack (with its houses), as the owner makes them
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'houses-spec-')), src = path.join(tmp, 'osm'), out = path.join(tmp, 'packs');
  for (const [cmd, args] of [['python3', ['-I', path.join(__dirname, 'fixtures', 'mkosm.py'), src]], ['python3', ['-I', path.join(root, '..', 'tools', 'osm-pack', 'make_road_packs.py'), src, '--out', out, '--date', '2026-11-30']]]) { const r = spawnSync(cmd, args, { encoding: 'utf8' }); assert.equal(r.status, 0, `${r.stdout}${r.stderr}`); }
  PACK = path.join(out, 'G-eSAA roads - Demo Region - 2026-11-30.roadpack');
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      if (rel === '/org.json') { res.writeHead(404).end(); return; }
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(await fsp.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

/** A new phone (o.phone: 360 x 740, else a computer, 1280 x 900) with projects A, H and B, a made-up photo for every pole, the made-up template.
 *  Overpass answered as net.mode says ('A', 'B'): the roads asked with the houses when the query asks for them; a query for the houses alone, the houses;
 *  each query kept in net.q ({ roads: asked for roads, houses: asked for houses, bb }). The builder on the page for the exports: each export's job kept. */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.phone ? { width: 360, height: 740 } : { width: 1280, height: 900 }, isMobile: !!o.phone, hasTouch: !!o.phone, deviceScaleFactor: 1, acceptDownloads: true, serviceWorkers: 'block' });
  const net = { mode: 'A', q: [] };
  await ctx.route('**/*', async (r) => {
    const u = r.request().url(); if (u.startsWith(base)) return r.continue();
    if (u.startsWith('https://overpass-api.de/')) {
      const q = decodeURIComponent(String(r.request().postData() || '').replace(/^data=/, '').replace(/\+/g, ' ')), roads = /way\["highway"\]/.test(q), houses = /way\["building"\]/.test(q), m = /way\["(?:highway|building)"\]\(([^)]*)\)/.exec(q);
      net.q.push({ roads, houses, bb: m ? m[1] : '' });
      const els = [...(roads ? (net.mode === 'B' ? ROADS_B : ROADS_A) : []), ...(houses ? (net.mode === 'B' ? HOUSES_B : HOUSES_A) : [])];
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ version: 0.6, elements: els }) });
    }
    return r.abort();
  });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, A, H, B, USER, LA, LH, LB }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const meta = (l) => ({ mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: l, linksAt: '2026-11-01T08:00:00.000Z', cables24: true });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [A, H, B], project: A, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: false, drawMapKind: 'off', drawLegendOpen: false,
      exp: { dxfMode: 'tpl', dxfPdf: true, dxfCef: false, planOut: 'files', dxfLabels: 'std' }, meta: { [A]: meta(LA), [H]: meta(LH), [B]: meta(LB) } }));
  }, { RECS, A, H, B, USER, LA: linksOf(PA), LH: linksOf(PH), LB: linksOf(PB) });
  await boot(page);
  return { ctx, page, errors, net };
}
/** index.html opened (again): the builder watched, the toasts kept, offline as window.__offline says, the made-up photos and template on the phone */
async function boot(page) {
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async () => {
    window.__toasts = []; const t = document.getElementById('toast'); new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true });
    if (!window.GeDxfTpl) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'dxftpl.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const Tp = window.GeDxfTpl, real = Tp.build; Tp.__w = true; window.__exp = [];
    Tp.build = function (seed, job) { const out = real.call(this, seed, job); const ents = out.text.split(/\r?\n/), on = (nm) => { let n = 0; for (let i = 0; i + 1 < ents.length; i++) if (ents[i].trim() === '8' && ents[i + 1] === nm) n++; return n; };
      window.__exp.push({ job: { keys: Object.keys(job), houses: job.houses ? job.houses.length : null, refs: job.refs ? job.refs.map((x) => `${x.kind}:${x.name}`) : null, roads: job.roads.map((r) => r.name) }, rep: { houses: out.report.houses || null, refs: out.report.refs || null }, onH: on('PLAN HOUSE'), onR: on('PLAN REFERENCE'), pins: (job.refs || []).filter((x) => x.kind === 'pin').map((x) => ({ n: x.name, col: x.col || null, icon: x.icon || null })), imgs: [...out.text.matchAll(/REF_ICON_\d+\.png/g)].map((m) => m[0]), blocks: [...new Set([...out.text.matchAll(/G-ESAA REF PIN [0-9A-F]{6}/g)].map((m) => m[0]))].sort(), names: new Tp.Doc(out.text).sec('ENTITIES').recs.filter((r) => r[0][1] === 'TEXT' && (r.find((q, i) => i > 0 && q[0] === 8) || [])[1] === 'PLAN REFERENCE').map((r) => r.find((q, i) => i > 0 && q[0] === 1)[1]) }); return out; };
    try { const g = Object.getOwnPropertyDescriptor(Navigator.prototype, 'onLine').get; Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get() { return window.__offline ? false : g.call(this); } }); } catch (e) { /* as it is */ }
  });
  await page.evaluate(async (ids) => { for (const [id, k] of ids) { const c = document.createElement('canvas'); c.width = k % 4 === 3 ? 800 : 600; c.height = k % 4 === 3 ? 600 : 800; const g = c.getContext('2d'); g.fillStyle = '#d8e4ee'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#7a8796'; g.fillRect(c.width / 2 - 15, 60, 30, c.height - 100);
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)); await window.__polecam.cef.keep(id, b); } }, PA.concat(PH, PB).map((p, k) => [p[0], k]));
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-square.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
  }, SEED_SQ);
}
const shot = async (page, name, el) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await page.evaluate(() => { const b = document.getElementById('drawWhatBox'); if (b && !b.hidden) document.getElementById('mxClose').click(); }); await page.waitForTimeout(300); await (el ? page.locator(el).screenshot({ path: path.join(SHOTS, `${name}.png`) }) : page.screenshot({ path: path.join(SHOTS, `${name}.png`) })); };
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
const kept = (page, n) => page.evaluate((nm) => window.__polecam.planKept(nm), n || null);
const toasts = (page) => page.evaluate(() => window.__toasts.slice());
async function until(page, fn, arg, s) { for (let i = 0; i < (s || 30) * 5; i++) { if (await page.evaluate(fn, arg)) return; await page.waitForTimeout(200); } throw new Error(`not so after ${s || 30} s: ${fn}`); }
async function drawing(page, at) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo, m]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, m, r.width / 2, r.height / 2); }, at || [LA0 + 0.0004, LO0 + 2 * D, 0.35]);
}
async function shown(page, n, waitS) {
  let s = null; for (let i = 0; i < (waitS || 60) * 4; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy && s.made > (n == null ? -1 : n)) break; s = null; }
  if (!s) throw new Error(`no plan shown: ${JSON.stringify(await pl(page))}`);
  await page.waitForTimeout(400); return { ...(await pl(page)), hash: await page.evaluate(() => window.__polecam.drwPlanHash()) };
}
const made = async (page) => { const s = await pl(page); return s ? s.made : 0; };
async function answer(page, label) {
  await until(page, () => !document.getElementById('askBox').hidden, null, 10);
  const q = await page.evaluate(() => ({ title: document.getElementById('askTitle').textContent, text: document.getElementById('askText').textContent }));
  await page.evaluate((l) => [...document.querySelectorAll('#askBox .row button')].find((b) => b.textContent === l).click(), label); await page.waitForTimeout(200);
  return q;
}
async function exportPlan(page) {
  await closeAll(page); await page.evaluate(() => { window.__exp = []; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 240; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden }));
    if (st.ask) { await page.evaluate(() => { const B2 = [...document.querySelectorAll('#askBox .row button')]; (B2.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B2.pop()).click(); }); continue; }
    if (st.res) break;
  }
  const e = await page.evaluate(() => window.__exp.slice()); assert.equal(e.length, 1, 'one plan made'); await closeAll(page); return e[0];
}
/** Plan style › Plan file › Houses on the plan, on or off (as the switch is turned) */
const housesSet = (page, on) => page.evaluate((v) => { const el = document.getElementById('dxfHouses'); if (el.checked !== v) { el.checked = v; el.dispatchEvent(new Event('change', { bubbles: true })); } return window.__polecam.S.exp.dxfHouses; }, on);
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

test('Houses on the plan: off by default (none asked, none drawn); on: got for the kept roads\' place, kept with them, drawn on PLAN HOUSE; Get the roads again gets both', async () => {
  const { ctx, page, errors, net } = await open();
  // off (the default): the switch in Plan style › Plan file, off; the first preview gets the roads only
  assert.deepEqual(await page.evaluate(() => ({ on: document.getElementById('dxfHouses').checked, find: document.querySelector('label[for=dxfHouses]').dataset.find, exp: window.__polecam.S.exp.dxfHouses })), { on: false, find: 'Houses on the plan', exp: false });
  await drawing(page); await shown(page);
  const k0 = await kept(page, A); assert.equal(k0.roads.length, 1); assert.equal(k0.roads[0].houses, undefined, 'no houses kept');
  assert.ok(net.q.length >= 1 && net.q.every((x) => !x.houses), 'OpenStreetMap not asked for houses');
  const e0 = await exportPlan(page);
  assert.equal(e0.job.houses, null); assert.ok(!e0.job.keys.includes('houses') && !e0.job.keys.includes('refs'), 'the job as before: no houses, no reference'); assert.equal(e0.onH, 0); assert.equal(e0.rep.houses, null);
  // on: the kept roads stay; their houses got for the kept place's own area, once, kept with them
  assert.equal(await housesSet(page, true), true);
  const q0 = net.q.length; await drawing(page); let n = await made(page); await page.click('#drawRegen'); await shown(page, n);
  await until(page, () => window.__polecam.planKept().then((k) => k.roads && k.roads[0].houses === 12));
  const k1 = await kept(page, A); assert.deepEqual([k1.roads[0].at, k1.roads[0].names, k1.roads[0].hsrc], [k0.roads[0].at, k0.roads[0].names, 'osm'], 'the roads as kept, the houses with them');
  const bbA = k0.roads[0].bb.map((v) => v.toFixed(6)).join(',');
  assert.deepEqual(net.q.slice(q0).filter((x) => x.houses), [{ roads: false, houses: true, bb: bbA }], 'the houses alone, for the kept place\'s area, once');
  n = await made(page); await page.click('#drawRegen'); const s1 = await shown(page, n);
  assert.equal(net.q.slice(q0).filter((x) => x.houses).length, 1, 'kept: not asked again');
  await shot(page, 'houses-plan');
  // the export: the houses on PLAN HOUSE, the plan the preview
  const e1 = await exportPlan(page);
  assert.equal(e1.job.houses, 12); assert.equal(e1.onH, 12); assert.deepEqual(e1.rep.houses, { drawn: 12, layer: 'PLAN HOUSE' });
  assert.ok(e1.job.keys.includes('houses') && !e1.job.keys.includes('refs'));
  // Get the roads again: the roads and the houses again, one question, one download
  await drawing(page); await shown(page); net.mode = 'B'; const q1 = net.q.length, t0 = (await toasts(page)).length;
  await page.click('#drawRoads'); const q = await answer(page, 'Get the roads again');
  assert.match(q.text, /\nKept now: 3 roads and 1 named place and 12 houses from OpenStreetMap, since /);
  await until(page, (k) => window.__toasts.slice(k).some((t) => /^Roads got again/.test(t)), t0, 60);
  assert.equal((await toasts(page)).slice(t0).find((t) => /^Roads got again/.test(t)), 'Roads got again: 2 roads and 4 houses from OpenStreetMap (before: 3 roads and 1 named place and 12 houses).');
  assert.deepEqual(net.q.slice(q1), [{ roads: true, houses: true, bb: bbA }]);
  const k2 = await kept(page, A); assert.deepEqual([k2.roads[0].houses, k2.roads[0].names], [4, ['MADE-UP STREET', 'SAMPLE AVE']]);
  const s2 = await shown(page, s1.made); assert.notEqual(s2.hash, s1.hash, 'the preview made again with them');
  // off again: the plan without houses (they stay kept)
  await housesSet(page, false); const e2 = await exportPlan(page); assert.equal(e2.job.houses, null); assert.equal(e2.onH, 0); assert.equal((await kept(page, A)).roads[0].houses, 4);
  assert.equal(await sideways(page), false); assert.deepEqual(errors, []);
  await ctx.close();
});

test('a road pack with houses on the phone (imported), offline: the roads and the houses from it, kept; OpenStreetMap not asked', async () => {
  const { ctx, page, errors, net } = await open();
  await page.setInputFiles('#packFileInput', PACK);
  await until(page, () => Object.values(window.__polecam.S.packs || {}).some((p) => p.done && p.kind === 'roads'), null, 30);
  await page.evaluate(() => { window.__offline = true; }); await housesSet(page, true);
  await closeAll(page); await page.evaluate((nm) => { window.__polecam.S.project = nm; window.__polecam.persist(); }, H); await boot(page); await page.evaluate(() => { window.__offline = true; });
  assert.equal(await page.evaluate(() => window.__polecam.S.project), H);
  await drawing(page, [7.10004, 125.6013, 0.3]); await shown(page);
  const k = await kept(page, H); assert.equal(k.roads.length, 1); assert.equal(k.roads[0].src, 'pack'); assert.equal(k.roads[0].hsrc, 'pack');
  assert.deepEqual(k.roads[0].names.slice().sort(), ['Demo Bridge Road', 'Made-up Street'], 'the roads of its area (the avenue is further)'); assert.ok(k.roads[0].houses >= 16, `the houses along the street (${k.roads[0].houses})`);
  assert.deepEqual(net.q, [], 'OpenStreetMap not asked');
  const e = await exportPlan(page); assert.equal(e.job.houses, k.roads[0].houses); assert.ok(e.onH > 10, `drawn on the plan's sheets (${e.onH})`);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the reference KMZ: its pins, lines and areas picked for the plan (one by one, a folder, Find, All, None), kept with the project, drawn with their names', async () => {
  const { ctx, page, errors, net } = await open({ phone: true });
  const load = (title) => page.setInputFiles('#refInput', { name: `${title}.kml`, mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(KML(title)) });
  await load('DEMO HLD'); await until(page, () => window.__toasts.some((t) => /^Reference loaded/.test(t)), null, 20);
  // none picked: the menu says so; the plan as before
  await closeAll(page); await page.click('#refBtn'); await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(() => ({ row: document.getElementById('rmPlanRow').hidden, btn: document.getElementById('rmPick').textContent, sum: document.getElementById('rmPickSum').textContent })), { row: false, btn: 'On the plan…', sum: 'none picked' });
  await page.click('#rmPick'); await until(page, () => !document.getElementById('refPick').hidden);
  const sub = () => page.evaluate(() => document.getElementById('rpSub').textContent), picks = async () => (await kept(page, A)).refPick || null;
  assert.equal(await sub(), 'DEMO HLD.kml: none of its 11 pins, lines and areas picked: the plan as before.');
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rpList details.rpf')].map((d) => `${d.querySelector('summary b').textContent} ${d.querySelector('summary small').textContent}`)), ['FDT 0 of 2', 'HLD 0 of 2', 'HOMES 0 of 6', '(not in a folder) 0 of 1'], 'the folders by name, the items in none last');
  // one by one: a folder opened, a pin picked
  await page.click('#rpList details[data-f="FDT"] summary b'); await page.click('#rpList input[data-k="p0"]');
  assert.deepEqual(await picks(), { ref: (await page.evaluate(() => { const r = window.__polecam.S.refs['DEMO PLAN A']; return `${r.name}|${r.at}`; })), k: ['p0'] });
  assert.match(await sub(), /: 1 of 11 picked for the plan \(1 pin\)\.$/);
  // a folder at once: its box picks it, and does not open or close it
  const open0 = await page.evaluate(() => document.querySelector('#rpList details[data-f="HLD"]').open);
  await page.click('#rpList details[data-f="HLD"] summary input'); await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.querySelector('#rpList details[data-f="HLD"]').open), open0, 'the folder not opened by its box');
  assert.deepEqual((await picks()).k, ['p0', 'f:HLD']); assert.match(await sub(), /: 3 of 11 picked for the plan \(1 pin, 1 line, 1 area\)\.$/);
  // Find: the matches of every folder
  await page.fill('#rpFind', 'fdt-02'); await page.waitForTimeout(200);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rpList .rpi .rpn')].map((x) => x.textContent)), ['DEMO FDT-02']);
  await page.click('#rpList input[data-k="p1"]'); assert.deepEqual((await picks()).k, ['f:FDT', 'f:HLD'], 'every pin of FDT: its folder');
  await page.fill('#rpFind', ''); await page.waitForTimeout(200);
  await shot(page, 'reference-picker');
  // All, None
  await page.click('#rpAll'); assert.equal((await picks()).all, true); assert.match(await sub(), /: 11 of 11 picked/);
  await page.click('#rpNone'); assert.equal(await picks(), null, 'none: nothing kept');
  // the picks for the plan: FDT-01 and the HLD folder (by unpicking from all: the rest as folders and items)
  await page.click('#rpAll'); await page.click('#rpList details[data-f="HOMES"] summary input'); await page.click('#rpList input[data-k="p1"]'); await page.click('#rpList details[data-f=""] summary input');
  assert.deepEqual((await picks()).k, ['p0', 'f:HLD']);
  assert.equal(await sideways(page), false, 'no page sideways (the picker on a small phone)');
  await page.click('#rpDone'); await page.waitForTimeout(400);
  await page.click('#refBtn'); await page.waitForTimeout(200); assert.equal(await page.evaluate(() => document.getElementById('rmPickSum').textContent), 'some picked'); await page.click('#rmClose');
  // the export: the picked items with their names on PLAN REFERENCE
  const e = await exportPlan(page);
  assert.deepEqual(e.job.refs, ['pin:DEMO FDT-01', 'line:DEMO HLD ROUTE', 'area:DEMO SERVING AREA']);
  assert.deepEqual(e.rep.refs, { pins: 1, lines: 1, areas: 1, outside: 0, names: 3, layer: 'PLAN REFERENCE' }); assert.ok(e.onR >= 6);
  assert.deepEqual(e.names.slice().sort(), ['DEMO FDT-01', 'DEMO HLD ROUTE', 'DEMO SERVING AREA']);
  if (SHOTS) { await page.setViewportSize({ width: 1280, height: 900 }); await drawing(page, [LA0 + 0.0005, LO0 + 2.2 * D, 0.3]); await shown(page); await shot(page, 'reference-plan'); await closeAll(page); await page.setViewportSize({ width: 360, height: 740 }); } // (the owner's picture: on a computer)
  // kept with the project: a reload keeps them; another project has none
  await boot(page); assert.deepEqual((await picks()).k, ['p0', 'f:HLD']);
  assert.equal((await kept(page, B)).refPick, undefined);
  // the reference replaced: its items are others: none picked
  await load('DEMO HLD 2'); await until(page, () => window.__toasts.filter((t) => /^Reference loaded/.test(t)).length >= 1, null, 20); await page.waitForTimeout(300);
  const e2 = await exportPlan(page); assert.equal(e2.job.refs, null, 'the new reference: none picked'); assert.equal(e2.onR, 0);
  assert.deepEqual(net.q.filter((x) => x.houses), [], 'no houses asked (off)');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('(H4) KMZs as Google Earth and a GIS tool write them: every pin, line and area found; the picker\'s Pins / Lines / Areas with their counts; a pin drawn with its icon', async () => {
  const { ctx, page, errors } = await open({ phone: true });
  const load = async (name, buf) => { const n0 = await page.evaluate(() => window.__toasts.filter((t) => /^Reference loaded/.test(t)).length); await page.setInputFiles('#refInput', { name, mimeType: 'application/vnd.google-earth.kmz', buffer: buf }); await until(page, (k) => window.__toasts.filter((t) => /^Reference loaded/.test(t)).length > k, n0, 20); await page.waitForTimeout(300); };
  // Google Earth's: 5 pins (one in a MultiGeometry), 3 lines (a path, a MultiGeometry's line, a gx:Track), an area with its hole; the FDT's icon read from the KMZ
  await load('DEMO DESIGN.kmz', KMZ_GE());
  const g1 = await page.evaluate(() => window.__polecam.refGeo());
  assert.deepEqual(g1.points.map((p) => [p.n, p.f, p.col, p.ic]), [['DEMO FDT-01', 'FDT', null, 'files/fdt.png'], ['DEMO HOME 1', 'HOMES', '#00a000', null], ['DEMO HOME 2', 'HOMES', '#00a000', null], ['DEMO HOME 3', 'HOMES', '#00a000', null], ['DEMO DROP', 'ROUTE', null, null]], 'the pins: the StyleMap\'s icon in the KMZ; a pushpin on the internet: its colour');
  assert.deepEqual(g1.lines.map((l) => [l.n, l.k, l.col]), [['DEMO FEEDER', 3, '#ff0000'], ['DEMO DROP', 2, null], ['DEMO WALK', 3, null]], 'the lines: a path, a MultiGeometry\'s line, a gx:Track');
  assert.deepEqual(g1.polys.map((a) => [a.n, a.k, a.holes, a.col]), [['DEMO SERVING AREA', 5, 1, '#0000ff']], 'the area with its hole');
  assert.deepEqual(g1.icons, { 'files/fdt.png': { w: 32, h: 32, type: 'image/png' } });
  assert.deepEqual(await page.evaluate(() => window.__polecam.S.refs['DEMO PLAN A'].n), { pins: 5, lines: 3, areas: 1, km: (await page.evaluate(() => window.__polecam.S.refs['DEMO PLAN A'].n.km)), plan: 0, sized: 0 });
  // the picker: All, Pins, Lines, Areas with their counts
  await closeAll(page); await page.click('#refBtn'); await page.waitForTimeout(300); await page.click('#rmPick'); await until(page, () => !document.getElementById('refPick').hidden);
  const chips = () => page.evaluate(() => [...document.querySelectorAll('#rpKinds button')].map((b) => `${b.textContent}${b.getAttribute('aria-checked') === 'true' ? '*' : ''}`));
  assert.deepEqual(await chips(), ['All 9*', 'Pins 5', 'Lines 3', 'Areas 1']);
  const folders = () => page.evaluate(() => [...document.querySelectorAll('#rpList details.rpf')].map((d) => `${d.querySelector('summary b').textContent} ${d.querySelector('summary small').textContent}`));
  // Pins: their folders only; All pins picks the five
  await page.click('#rpKinds button[data-k="pin"]');
  assert.deepEqual(await folders(), ['FDT 0 of 1', 'HOMES 0 of 3', 'ROUTE 0 of 1']); assert.equal(await page.evaluate(() => document.getElementById('rpAll').textContent), 'All pins');
  await page.click('#rpAll'); assert.deepEqual(await chips(), ['All 5/9', 'Pins 5/5*', 'Lines 3', 'Areas 1']);
  // Lines: the ROUTE folder's lines (not its pin, picked already), then the walk taken off; Areas: its folder
  await page.click('#rpKinds button[data-k="line"]'); assert.deepEqual(await folders(), ['ROUTE 0 of 3']);
  await page.click('#rpList details[data-f="ROUTE"] summary input'); assert.equal(await page.evaluate(() => document.querySelector('#rpList details[data-f="ROUTE"]').open), true, 'its only folder: open'); await page.click('#rpList input[data-k="l2"]');
  assert.deepEqual(await chips(), ['All 7/9', 'Pins 5/5', 'Lines 2/3*', 'Areas 1']);
  await shot(page, 'reference-picker-filters');
  await page.click('#rpKinds button[data-k="area"]'); await page.click('#rpList details[data-f="AREAS"] summary input');
  assert.deepEqual(await chips(), ['All 8/9', 'Pins 5/5', 'Lines 2/3', 'Areas 1/1*']);
  assert.match(await page.evaluate(() => document.getElementById('rpSub').textContent), /: 8 of 9 picked for the plan \(5 pins, 2 lines, 1 area\)\.$/);
  assert.equal(await sideways(page), false, 'no page sideways (the filters on a small phone)');
  await page.click('#rpDone'); await page.waitForTimeout(300);
  // the export: the FDT with its icon (REF_ICON_1.png), the homes and the drop's pin as map pins in their colours, the two lines, the area with its hole
  const e = await exportPlan(page);
  assert.deepEqual(e.job.refs, ['pin:DEMO FDT-01', 'pin:DEMO HOME 1', 'pin:DEMO HOME 2', 'pin:DEMO HOME 3', 'pin:DEMO DROP', 'line:DEMO FEEDER', 'line:DEMO DROP', 'area:DEMO SERVING AREA']);
  assert.deepEqual(e.pins, [{ n: 'DEMO FDT-01', col: null, icon: { file: 'REF_ICON_1.png', px: 32, py: 32 } }, { n: 'DEMO HOME 1', col: '#00a000', icon: null }, { n: 'DEMO HOME 2', col: '#00a000', icon: null }, { n: 'DEMO HOME 3', col: '#00a000', icon: null }, { n: 'DEMO DROP', col: null, icon: null }]);
  assert.equal(e.rep.refs.icons, 1); assert.equal(e.rep.refs.areas, 1); assert.equal(e.rep.refs.lines, 2); assert.ok(e.imgs.includes('REF_ICON_1.png'), 'the icon\'s picture referenced by the DXF');
  assert.ok(e.blocks.includes('G-ESAA REF PIN 00A000') && e.blocks.includes('G-ESAA REF PIN 7048E8'), `map pins in their colours (${e.blocks})`);
  if (SHOTS) { await page.setViewportSize({ width: 1280, height: 900 }); await drawing(page, [LA0 - 0.00018, LO0 + 0.00075, 0.26]); await shown(page); await page.waitForTimeout(500); await shot(page, 'reference-icon-pin-plan'); await closeAll(page); await page.setViewportSize({ width: 360, height: 740 }); }
  // a GIS tool's: its layers' KMLs read too (3 pins with their icon, 2 lines, the area of a gx:CascadingStyle); none picked (another reference)
  await load('DEMO GIS.kmz', KMZ_GIS());
  const g2 = await page.evaluate(() => window.__polecam.refGeo());
  assert.deepEqual(g2.points.map((p) => [p.n, p.f, p.col, p.ic]), [1, 2, 3].map((k) => [`DEMO POLE ${k}`, 'poles', '#ff0000', 'icons/pole.png']), 'the pins of layers/poles.kml, their icon ../icons/pole.png');
  assert.deepEqual(g2.lines.map((l) => [l.n, l.k, l.col]), [['DEMO CABLE', 2, '#ffff00'], ['DEMO PIT OUTLINE', 4, null]]);
  assert.deepEqual(g2.polys.map((a) => [a.n, a.col]), [['DEMO BOUNDARY', '#ff007f']]); assert.deepEqual(Object.keys(g2.icons), ['icons/pole.png']);
  await closeAll(page); await page.click('#refBtn'); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => document.getElementById('rmPickSum').textContent), 'none picked', 'a new reference: none picked'); await page.click('#rmClose');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('(beta 7.26) on the Drawing: the picked area coloured and thicker (Automatic Off: at once), its name edited, the sheet\'s name moved, a pin hidden; Undo; the export with them', async () => {
  const { editOn } = require('./drawing-edit.cjs');
  const { ctx, page, errors } = await open({});
  await page.setInputFiles('#refInput', { name: 'DEMO HLD.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(KML('DEMO HLD')) }); await until(page, () => window.__toasts.some((t) => /^Reference loaded/.test(t)), null, 20);
  await page.evaluate((n) => { const P = window.__polecam, r = P.S.refs[n]; P.S.meta[n] = { ...P.S.meta[n], refPick: { ref: `${r.name}|${r.at}`, k: ['p0', 'f:HLD'] } }; P.persist(); }, A); // (picked: DEMO FDT-01 and the HLD folder, as the picker keeps them)
  await drawing(page, [LA0 + 0.0002, LO0 + 2 * D, 0.3]); let P = await shown(page); await editOn(page);
  const mv = () => page.evaluate(() => window.__polecam.drwMv()), item = async (id) => (await mv()).items.find((m) => m.id === id), stK = () => page.evaluate((n) => { const m = JSON.parse(localStorage.getItem('polecam.settings')).meta[n]; return { st: m.mvStyle || {}, pin: m.mvPin || {}, tx: m.mvText || {}, hide: m.mvHide || {} }; }, A);
  const barName = () => page.evaluate(() => { const N = document.getElementById('drawTbN'); return N ? [N.querySelector('b').textContent, N.querySelector('small').textContent] : null; });
  const tb = (a, v) => page.evaluate(([a0, v0]) => { const g = document.querySelector(`#drawTb [data-a="${a0}"]`); const b = v0 != null ? g.querySelector(`button[data-v="${v0}"]`) : g; if (!b || b.hidden || b.closest('[hidden]')) throw new Error(`${a0}: not on the toolbar`); b.click(); }, [a, v == null ? null : String(v)]);
  /** (for the owner's pictures) the app on a phone's screen (390 x 844), looking at q (metres) at mpp metres a pixel, f(): then the computer's again */
  const onPhone = async (q, mpp, f) => { if (!SHOTS) return; await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
    await page.evaluate(([E, N, k]) => { window.__polecam.drwView({ cx: E, cy: N, sc: (window.devicePixelRatio || 1) / k }); window.__polecam.drwRedraw(); }, [q[0], q[1], mpp]); await page.waitForTimeout(300); await f();
    await page.setViewportSize({ width: 1280, height: 900 }); await page.waitForTimeout(600); }; // (then see() looks again, at 0.3 m a pixel)
  const see = async (id) => { const m = await item(id); await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y, sc: (window.devicePixelRatio || 1) / 0.3 }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(120); return item(id); }; // (the Drawing looking at it: clear of the bar)
  const sel = async (id, at) => { for (let k = 0; k < 6; k++) { await page.mouse.click(at[0], at[1]); await page.waitForTimeout(350); if (JSON.stringify((await mv()).sels) === JSON.stringify([id])) return; } throw new Error(`${id} not selected: ${JSON.stringify((await mv()).sels)}`); };
  const M0 = (await mv()).items, area = M0.find((m) => m.kind === 'refarea'), sheet = M0.find((m) => m.kind === 'gridname');
  assert.ok(area && M0.find((m) => m.kind === 'refline') && M0.find((m) => m.id === 'refpin:p0') && sheet, `the area, the line, the pin and the sheet's name: items (${M0.filter((m) => /^(ref|grid)/.test(m.kind)).map((m) => m.id)})`);
  assert.ok(M0.find((m) => m.id === `reftx:${area.id.split(':')[1]}`), 'the area\'s name: an item of its own');
  // the area: a tap on its outline (its bottom edge, under the street) selects it alone, named
  const Q = area.paths[0], e0 = [(Q[0][0] + Q[1][0]) / 2, (Q[0][1] + Q[1][1]) / 2], at = await page.evaluate(([E, N]) => window.__polecam.drwPx(E, N), e0); // (the middle of its first side: its south side)
  await sel(area.id, at); assert.deepEqual(await barName(), ['Reference area', 'DEMO SERVING AREA']);
  const T0 = await page.evaluate(() => window.__polecam.drwTb()), vis = (k) => T0.tools.some((t) => t.a === k && !t.hidden); assert.ok(vis('color') && vis('lw+') && vis('hide') && !vis('rot+') && !vis('s+'), 'its colour, its width, Hide');
  assert.equal(await page.evaluate(() => (document.querySelector('#drawTbMain .drwtbpair[data-k="lw"] > i') || {}).textContent || null), 'Width', 'its weight: Width');
  // Automatic Off: coloured and thicker at once
  await page.click('#drawIcons [data-a="auto"]'); await page.waitForTimeout(250); assert.equal((await pl(page)).auto, false);
  const b0 = (await pl(page)).builds, o0 = (await pl(page)).offLocal; await tb('color'); await page.waitForTimeout(100); await tb('pal', 3); await page.waitForTimeout(250); for (let k = 0; k < 4; k++) { await tb('lw+'); await page.waitForTimeout(250); }
  let K = await stK();
  assert.deepEqual(K.st[area.id], { color: 3, lw: 70 }, 'its colour and width kept (0.18 → 0.25, 0.35, 0.50, 0.70 mm)'); P = await pl(page); assert.ok(P.offLocal >= o0 + 5 && P.offMade === 0, `drawn at once (${P.offLocal - o0}, made ${P.offMade})`);
  await page.waitForTimeout(800); assert.equal((await pl(page)).builds, b0, 'no plan made for them');
  await page.click('#drawIcons [data-a="auto"]'); await page.waitForTimeout(250);
  // its name's text edited
  const nmId = `reftx:${area.id.split(':')[1]}`, nm = await see(nmId); await sel(nmId, [nm.x, nm.y]); assert.deepEqual(await barName(), ['Reference', 'DEMO SERVING AREA · its name']);
  await tb('text'); await page.waitForTimeout(500); await page.fill('#drawTxtArea', 'DEMO AREA 7 EDITED'); let n0 = (await pl(page)).n; await page.click('#drawTxtYes'); await page.waitForTimeout(300);
  K = await stK(); assert.deepEqual(K.tx[nmId], ['DEMO AREA 7 EDITED']);
  for (let k = 0; k < 120 && (await pl(page)).n <= n0; k++) await page.waitForTimeout(250); await page.waitForTimeout(500);
  { const t = await item(nmId), Qa = (await item(area.id)).paths[0], xE = Math.max(...Qa.map((q) => q[0])); // (its name beside its east side: the side and the name in the picture, the area selected by a tap on its side)
    await onPhone([t.box[0] + 3, t.box[1] + 2], 0.15, async () => { const at2 = await page.evaluate(([E, N]) => window.__polecam.drwPx(E, N), [xE, t.box[1] - 12]); await sel(area.id, at2); await shot(page, 'reference-area-selected'); }); }
  // the sheet's name: the plan's own on the Drawing, selected and moved
  const g0 = await see(sheet.id); { const a0 = (g0.deg || 0) * Math.PI / 180; await sel(sheet.id, [g0.x - Math.cos(a0) * g0.w * 0.42, g0.y + Math.sin(a0) * g0.w * 0.42]); } // (its first letter, at its left end: its box holds all of it, as drawn) assert.deepEqual(await barName(), ['Grid name', sheet.id.slice(5)]); assert.equal(sheet.name, `Grid name ${sheet.id.slice(5)}`);
  n0 = (await pl(page)).n; await page.mouse.move(g0.x, g0.y); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(g0.x - 140 * k / 12, g0.y + 60 * k / 12); await page.waitForTimeout(16); } await page.mouse.up(); await page.waitForTimeout(400);
  K = await stK(); assert.ok(K.pin[sheet.id] && Array.isArray(K.pin[sheet.id].at), `its place kept: ${JSON.stringify(K.pin)}`);
  for (let k = 0; k < 120 && (await pl(page)).n <= n0; k++) await page.waitForTimeout(250); await page.waitForTimeout(500);
  const g1 = await item(sheet.id); assert.ok(g1.x < g0.x - 100 && g1.y > g0.y + 40, `drawn where it was put: ${g0.x},${g0.y} → ${g1.x},${g1.y}`);
  { const g2 = await item(sheet.id); await onPhone([g2.box[0], g2.box[1]], 0.45, async () => { const g3 = await item(sheet.id); await sel(sheet.id, [g3.x - g3.w * 0.4, g3.y]); await shot(page, 'grid-name-selected'); }); }
  // Undo: back where the plan puts it; Redo
  await page.click('#drawUndo'); await page.waitForTimeout(300); assert.ok(!(await stK()).pin[sheet.id], 'Undo: its place let go'); await page.click('#drawRedo'); await page.waitForTimeout(300); assert.ok((await stK()).pin[sheet.id], 'Redo');
  // a pin hidden on its own; its name stays
  const pin = await see('refpin:p0'); await sel('refpin:p0', [pin.x, pin.y]); assert.deepEqual(await barName(), ['Reference pin', 'DEMO FDT-01']);
  n0 = (await pl(page)).n; await tb('color'); await page.waitForTimeout(100); await tb('pal', 1); await page.waitForTimeout(300); assert.deepEqual((await stK()).st['refpin:p0'], { color: 1 }, 'the pin coloured');
  for (let k = 0; k < 120 && (await pl(page)).n <= n0; k++) await page.waitForTimeout(250); await page.waitForTimeout(400);
  { const p2 = await item('refpin:p0'); await onPhone([p2.box[0] + 13, p2.box[1] - 3], 0.085, async () => { const p3 = await item('refpin:p0'); await sel('refpin:p0', [p3.x, p3.y]); await shot(page, 'reference-pin-coloured'); }); }
  { const p4 = await see('refpin:p0'); await sel('refpin:p0', [p4.x, p4.y]); } await tb('hide'); await page.waitForTimeout(300);
  assert.deepEqual(Object.keys((await stK()).hide), ['refpin:p0'], 'only the pin hidden');
  // the export: the plan made with them
  const e = await exportPlan(page); assert.ok(e.names.includes('DEMO AREA 7 EDITED') && !e.names.includes('DEMO SERVING AREA'), `its name edited on the plan: ${e.names}`);
  assert.equal(e.job.refs.length, 3); assert.deepEqual(e.rep.refs, { pins: 1, lines: 1, areas: 1, outside: 0, names: 3, layer: 'PLAN REFERENCE' });
  assert.deepEqual(errors, []);
  await ctx.close();
});
