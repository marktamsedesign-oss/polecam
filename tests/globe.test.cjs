/* (beta 7.51, the Globe) the owner (7 Dec): "a new button on the app with a icon image of globe/earth … to create a table top high level plan in kmz
   format that will then pass on to the contract for survey", with a search box (a site or a lat/long, as his QGIS plugin Quick Find 1.12.0) and a path
   that follows the roads of the road packs (the behaviour of his Route Drawer 1.11.0). The parts with no screen: modules/globe/globecore.js.
   Run: node --test tests/globe.test.cjs (or python3 tests/run_all.py --only globe). The screen: tests/globe.spec.cjs.
   - the lat/long reader: every case of the brief (decimal, swapped, degrees minutes seconds, N/S/E/W, Google Maps links; "12 15" and an ID are not one);
   - the match ranking: exact, whole word, partial only when nothing better;
   - the route: a long leg, the second nearest road when the nearest joins nothing, a long way round kept and told, no road, no join, too many roads,
     footpaths not followed, a road's end that stops on another road with no point there (a thinned road pack) joins it, the app's own roads
     (lat/long, OSM_ROAD_PATH left out), the box of roads a leg needs;
   - the KML written and read back the same; one folder only; one element only (the owner, 11 Dec: "allow export on each element when right clicked");
     a Google Earth file; a CSV of places; a KMZ stored and packed;
   - the Layers list: a folder's tick goes to everything under it ("deselecting a folder should deselect all under it"); a folder's shared look
     ("allow folder selection to be edited (right clicked) and share the same style+icon");
   - (beta 7.53) large plans (11 Dec: "import error limit to 30mb. can you remove this limit? i am dealing with a large number of data"): a KML and a
     CSV read piece by piece are the same as read at once, at every cut; no limit of items; the KMZ written in pieces, packed, read back piece by
     piece, a reading stopped; a zip64 KMZ; rows put elsewhere ("add a drag and drop on layers … i want do draw folder to another folder … a
     multiple folder or pins or elements"): into a folder, before or after a row, several at once, a folder never into itself.
   - (beta 7.55) Copy and Paste (13 Dec: "under Globe, Can you add Copy, Cut and paste function if a layer or a map element is right clicked?"): the
     copy of what was picked (a folder with all in it, nothing twice), made into new items with ids of their own, pasted again; the list left as it is.
   - (beta 7.57) the photos of a KMZ (the owner, 14 Dec: the pins' photos are in files/ of the KMZ and the Globe showed none): a picture told by its
     first bytes, never by its name; its hash; the src of a description's pictures read and written; a path inside the zip (case, %xx, ./, ../, never
     out of it); what the items ask of the zip: kept, missing, over the limit, not a picture; a file read up to a limit only; Export KMZ writes the
     kept photos back (the keys as files/<name>, a name of its own for each, the photo put in the zip as it is kept); a polygon's holes; a pin's own
     icon; what the Import cuts, marked to be said (a description, extended data) and the pictures that are no file of the zip, counted;
     (C7) the Globe's backup: its files' names, its head made and read back.
   The town of the route tests is made up (tests/fixtures/globe-town.cjs). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const P = require(path.join(__dirname, '..', 'app', 'modules', 'globe', 'globecore.js'));
const TOWN = require('./fixtures/globe-town.cjs');

const near = (got, lat, lon) => got && Math.abs(got.lat - lat) < 1e-4 && Math.abs(got.lon - lon) < 1e-4;

test('lat/long reader: every case of the brief', () => {
  assert.ok(near(P.parseLatLon('7.119291, 125.6281'), 7.119291, 125.6281));
  assert.ok(near(P.parseLatLon('7.119291 125.6281'), 7.119291, 125.6281));
  assert.ok(near(P.parseLatLon('125.6281, 7.119291'), 7.119291, 125.6281), 'swapped when the first can only be a longitude');
  assert.ok(near(P.parseLatLon('7°07\'09.4"N 125°37\'41.2"E'), 7.119278, 125.628111));
  assert.ok(near(P.parseLatLon('7 07 09.4 N, 125 37 41.2 E'), 7.119278, 125.628111));
  assert.ok(near(P.parseLatLon('N 7.119291 E 125.6281'), 7.119291, 125.6281));
  assert.ok(near(P.parseLatLon('https://www.google.com/maps/@7.119291,125.6281,17z'), 7.119291, 125.6281));
  assert.ok(near(P.parseLatLon('https://www.google.com/maps/place/x/data=!3d7.119291!4d125.6281'), 7.119291, 125.6281));
  assert.ok(near(P.parseLatLon('https://maps.google.com/?q=7.119291,125.6281'), 7.119291, 125.6281));
  assert.equal(P.parseLatLon('12 15'), null, 'two plain numbers: a search value');
  assert.equal(P.parseLatLon('MIN164'), null, 'a letter: an ID or a name');
  assert.equal(P.parseLatLon('P-012'), null);
  assert.equal(P.parseLatLon('91.5, 181.2'), null, 'out of range');
  assert.equal(P.parseLatLon('95.0, 20.0') && P.parseLatLon('95.0, 20.0').lat, 20, 'first over 90: it is the longitude');
  assert.equal(P.parseLatLon('7 60 00 N, 125 37 41.2 E'), null, 'minutes of 60');
  assert.equal(P.parseLatLon('7 07 60 N, 125 37 41.2 E'), null, 'seconds of 60');
  assert.equal(P.parseLatLon(''), null);
  assert.ok(near(P.parseLatLon('-7.5, -125.25'), -7.5, -125.25));
  assert.ok(near(P.parseLatLon('7 07 09.4 S, 125 37 41.2 W'), -7.119278, -125.628111));
  assert.equal(P.fmtLL(7.1192912, 125.6281), '7.119291, 125.628100');
});

test('match ranking: exact, whole word, partial only when nothing better', () => {
  assert.equal(P.rankText('MIN164', 'MIN164'), 0);
  assert.equal(P.rankText('min164', 'MIN_R3R3_ANL6_MIN164'), 1);
  assert.equal(P.rankText('MIN164', 'MIN1640'), 2);
  assert.equal(P.rankText('MIN164', 'DVO077'), null);
  const E = [{ keys: ['MIN1640'] }, { keys: ['MIN_R3R3_ANL6_MIN164'] }, { keys: ['MIN164'] }, { keys: ['P-001'] }];
  assert.deepEqual(P.rankAll('MIN164', E).map((m) => m.e.keys[0]), ['MIN164', 'MIN_R3R3_ANL6_MIN164']);
  assert.deepEqual(P.rankAll('MIN16', E).map((m) => m.e.keys[0]), ['MIN1640', 'MIN_R3R3_ANL6_MIN164', 'MIN164']);
  assert.equal(P.rankAll('12 15', E).length, 0);
});

const T = TOWN.makeTown();
test('the made-up town: its roads join', () => {
  assert.ok(T.roads.length > 40);
  const r = P.rtRoute(T.roads, [-880, -740], [2000, 600]);
  assert.ok(!r.error, 'west corner of the town to the east barangay');
  assert.ok(r.len > r.gap);
});
test('routing: a long leg (more than 3 km) follows the roads', () => {
  const r = P.rtRoute(T.roads, [-1950, 10], [1900, 10]);
  assert.ok(!r.error); assert.ok(r.gap > 3000); assert.ok(r.len < r.gap * 1.2, `${r.len} for ${r.gap}`);
});
test('routing: the snap fallback (an isolated scrap of road next to the tap)', () => {
  const r = P.rtRoute(T.roads, [-1260, 150], [-300, 20]);
  assert.ok(!r.error); assert.equal(r.fa, 1, 'the second nearest road was joined'); assert.equal(r.fb, 0);
});
test('routing: a long way round is kept and told (the river, one bridge; the footbridge is not followed)', () => {
  const a = [735, -600], b = [1112, -640], r = P.rtRoute(T.roads, a, b);
  assert.ok(!r.error); assert.ok(P.rtLongWay(r.len, r.gap), `${Math.round(r.len)} m for ${Math.round(r.gap)} m`);
  assert.ok(r.len > 1200);
});
test('routing: no road near a tap, no pack, too many roads', () => {
  assert.equal(P.rtRoute(T.roads, [0, 0], [2600, -1500]).error, 'noroad');
  assert.equal(TOWN.inPack([-2300, 0]), false); assert.equal(TOWN.inPack([-1900, 0]), true);
  assert.equal(P.rtRoute(T.roads, [-800, 0], [800, 0], { maxRoads: 10 }).error, 'toomany');
  assert.equal(P.rtRoute([{ pts: [[0, 0], [100, 0]], cls: 'street' }, { pts: [[0, 50], [100, 50]], cls: 'street' }], [10, 0], [90, 50]).error, undefined, 'both roads are candidates of both taps: joined on the road they share');
  assert.equal(P.rtRoute([{ pts: [[0, 0], [100, 0]], cls: 'street' }, { pts: [[0, 900], [100, 900]], cls: 'street' }], [10, 0], [90, 900]).error, 'nojoin');
});

test('KML and KMZ', () => {
  const items = [
    { id: 'f1', type: 'folder', name: 'Plan & <sites>', parent: null, open: true, vis: true },
    { id: 'p1', type: 'pin', name: 'OLT', parent: 'f1', lat: 7.12, lon: 125.63, icon: 'tower', color: '#1c7ed6', size: 1.2, op: 0.5, label: true, vis: true, data: [{ k: 'Cable', v: '96F' }, { k: '', v: 'dropped' }] },
    { id: 'l1', type: 'line', name: 'Feeder', parent: 'f1', pts: [[7.12, 125.63], [7.121, 125.631]], color: '#ff0000', width: 4, op: 1, vis: false, data: [] },
    { id: 'a1', type: 'poly', name: 'Area', parent: null, pts: [[7.12, 125.63], [7.121, 125.631], [7.12, 125.632]], color: '#00ff00', width: 2, fill: '#00ff00', fop: 0.25, vis: true, data: [] },
  ];
  const kml = P.buildGlobeKml(items, { name: 'Demo' });
  assert.match(kml, /<Folder>\s*<name>Plan &amp; &lt;sites&gt;<\/name>/);
  assert.match(kml, /<Data name="Cable"><value>96F<\/value><\/Data>/);
  assert.doesNotMatch(kml, /dropped/);
  assert.match(kml, /<LineStyle><color>ff0000ff<\/color><width>4<\/width>/);
  assert.match(kml, /<PolyStyle><color>4000ff00<\/color>/);
  assert.match(kml, /<Icon><href>files\/tower_1c7ed6\.png<\/href><\/Icon>/);
  assert.match(kml, /<Point><coordinates>125\.6300000,7\.1200000,0<\/coordinates>/);
  assert.equal((kml.match(/<Placemark>/g) || []).length, 3);
  assert.equal(P.kmlColor('#1c7ed6', 1), 'ffd67e1c');
  const zip = P.makeZip([{ name: 'doc.kml', data: kml }, { name: 'files/x.bin', data: new Uint8Array([1, 2, 3]) }]);
  assert.equal(zip[0], 0x50); assert.equal(zip[1], 0x4b);
});

/* ---- reading files in (second demo): KML, KMZ, CSV ---- */
const zlib = require('node:zlib');
const ITEMS2 = [
  { id: 'g1', type: 'folder', name: 'Plan', parent: null, open: true, vis: true, desc: 'For the contractor' },
  { id: 'g2', type: 'folder', name: 'Sites', parent: 'g1', open: false, vis: true },
  { id: 'g3', type: 'pin', name: 'OLT <1>', parent: 'g2', lat: 7.12, lon: 125.63, icon: 'tower', color: '#1c7ed6', size: 1.2, op: 0.5, label: true, lcol: '#e03131', vis: true, desc: 'Line 1\nLine 2 & more', data: [{ k: 'Cable', v: '96F' }] },
  { id: 'g4', type: 'pin', name: 'Hidden', parent: 'g2', lat: 7.121, lon: 125.631, icon: 'star', color: '#ae3ec9', size: 1, op: 1, label: false, vis: false, data: [] },
  { id: 'g5', type: 'line', name: 'Feeder', parent: 'g1', pts: [[7.12, 125.63], [7.121, 125.631], [7.122, 125.631]], color: '#ff0000', width: 4, op: 1, vis: true, data: [{ k: 'Length', v: '1.2 km' }] },
  { id: 'g6', type: 'poly', name: 'Area', parent: null, pts: [[7.12, 125.63], [7.121, 125.631], [7.12, 125.632]], color: '#00ff00', width: 2, fill: '#0000ff', fop: 0.25, vis: true, data: [] },
];
const ICON_IDS = ['pin', 'dot', 'star', 'tower'];

test('KML written by the Globe is read back the same (folders, looks, description, extended data)', () => {
  const kml = P.buildGlobeKml(ITEMS2, { name: 'Round trip' }), r = P.kmlRead(kml, { icons: ICON_IDS });
  assert.equal(r.name, 'Round trip'); assert.equal(r.skipped, 0);
  assert.deepEqual(r.items.map((x) => `${x.type}:${x.name}`), ['folder:Plan', 'folder:Sites', 'pin:OLT <1>', 'pin:Hidden', 'line:Feeder', 'poly:Area']);
  const by = (n) => r.items.find((x) => x.name === n), plan = by('Plan'), sites = by('Sites'), olt = by('OLT <1>'), hid = by('Hidden'), fd = by('Feeder'), ar = by('Area');
  assert.equal(plan.parent, null); assert.equal(sites.parent, plan.id); assert.equal(olt.parent, sites.id); assert.equal(fd.parent, plan.id); assert.equal(ar.parent, null);
  assert.equal(plan.desc, 'For the contractor'); assert.equal(sites.open, false); assert.equal(plan.open, true);
  assert.equal(olt.icon, 'tower'); assert.equal(olt.color, '#1c7ed6'); assert.ok(Math.abs(olt.size - 1.2) < 1e-9); assert.ok(Math.abs(olt.op - 0.5) < 0.01); assert.equal(olt.lcol, '#e03131'); assert.equal(olt.label, true);
  assert.equal(olt.desc, 'Line 1\nLine 2 & more'); assert.deepEqual(olt.data, [{ k: 'Cable', v: '96F' }]); assert.ok(Math.abs(olt.lat - 7.12) < 1e-7 && Math.abs(olt.lon - 125.63) < 1e-7);
  assert.equal(hid.vis, false); assert.equal(hid.label, false); assert.equal(hid.icon, 'star'); assert.equal(hid.lcol, undefined);
  assert.equal(fd.color, '#ff0000'); assert.equal(fd.width, 4); assert.equal(fd.pts.length, 3);
  assert.equal(ar.color, '#00ff00'); assert.equal(ar.fill, '#0000ff'); assert.ok(Math.abs(ar.fop - 0.25) < 0.01); assert.equal(ar.pts.length, 3);
});

test('KML: one folder only', () => {
  const kml = P.buildGlobeKml(ITEMS2, { name: 'Sites', root: 'g2' }), r = P.kmlRead(kml, { icons: ICON_IDS });
  assert.deepEqual(r.items.map((x) => `${x.type}:${x.name}`), ['folder:Sites', 'pin:OLT <1>', 'pin:Hidden']);
});

test('KML from Google Earth: shared styles, a style map, CDATA, schema data, several shapes in one placemark, what is left out', () => {
  const kml = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"><Document><name>GE file</name>
  <Style id="s_n"><IconStyle><scale>1.3</scale><Icon><href>http://maps.google.com/mapfiles/kml/pushpin/ylw-pushpin.png</href></Icon></IconStyle><LabelStyle><color>ff00ffff</color></LabelStyle></Style>
  <Style id="s_h"><IconStyle><scale>1.5</scale></IconStyle></Style>
  <StyleMap id="m1"><Pair><key>normal</key><styleUrl>#s_n</styleUrl></Pair><Pair><key>highlight</key><styleUrl>#s_h</styleUrl></Pair></StyleMap>
  <Style id="ln"><LineStyle><color>7f0000ff</color><width>3.6</width></LineStyle><PolyStyle><color>4000ff00</color></PolyStyle></Style>
  <Folder><name>A &amp; B</name><visibility>0</visibility>
    <Placemark><name>Site 1</name><description><![CDATA[<b>Bold</b> text]]></description><styleUrl>#m1</styleUrl>
      <ExtendedData><Data name="Owner"><value>Telco</value></Data><SchemaData schemaUrl="#x"><SimpleData name="Height">30</SimpleData></SchemaData></ExtendedData>
      <Point><coordinates>125.628,7.119,0</coordinates></Point></Placemark>
    <Placemark><name>Route</name><styleUrl>#ln</styleUrl><LineString><coordinates>
      125.628,7.119,0 125.629,7.120,0
      125.630,7.121,0 999,999,0
    </coordinates></LineString></Placemark>
    <Placemark><name>Multi</name><styleUrl>#ln</styleUrl><MultiGeometry><Point><coordinates>125.63,7.12</coordinates></Point><Polygon><outerBoundaryIs><LinearRing><coordinates>125.62,7.11 125.63,7.11 125.63,7.12 125.62,7.11</coordinates></LinearRing></outerBoundaryIs></Polygon></MultiGeometry></Placemark>
    <Placemark><name>Nothing</name></Placemark>
    <NetworkLink><name>Link</name></NetworkLink>
    <Placemark><name>Track</name><gx:Track><gx:coord>125 7 0</gx:coord></gx:Track></Placemark>
  </Folder></Document></kml>`;
  const r = P.kmlRead(kml, { icons: ICON_IDS }), by = (n) => r.items.find((x) => x.name === n);
  assert.equal(r.name, 'GE file');
  assert.deepEqual(r.items.map((x) => `${x.type}:${x.name}`), ['folder:A & B', 'pin:Site 1', 'line:Route', 'pin:Multi (1)', 'poly:Multi (2)']);
  assert.equal(by('A & B').vis, false);
  const s1 = by('Site 1'); assert.equal(s1.desc, '<b>Bold</b> text'); assert.equal(s1.color, '#f2b705'); assert.ok(Math.abs(s1.size - 1.3) < 1e-9); assert.equal(s1.lcol, '#ffff00');
  assert.deepEqual(s1.data, [{ k: 'Owner', v: 'Telco' }, { k: 'Height', v: '30' }]);
  const rt = by('Route'); assert.equal(rt.pts.length, 3); assert.equal(rt.color, '#ff0000'); assert.equal(rt.width, 4); assert.ok(Math.abs(rt.op - 0.5) < 0.01);
  const pg = by('Multi (2)'); assert.equal(pg.pts.length, 3); assert.equal(pg.fill, '#00ff00'); assert.ok(Math.abs(pg.fop - 0.25) < 0.01);
  assert.equal(r.skipped, 4); // Nothing, the link, the track (the track itself and its placemark with no shape the Globe draws)
  assert.equal(P.kmlRead('not xml at all').items.length, 0);
  assert.equal(P.kmlRead('<kml><Document><Placemark><name>x</name><Point><coordinates>1,2</coordinates></Point>').items.length, 1); // a file cut short is read as far as it goes
  assert.equal(P.kmlRead(kml, { max: 2 }).more, true);
});

test('CSV: the columns are found by their names; the other columns become extended data', () => {
  const a = P.csvPins('Site ID,Latitude,Longitude,Type,Remarks\nMIN164,7.119291,125.6281,Tower,"Near the road, east"\nMIN165,,,ODC,\nMIN166,125.6302,7.1215,ODC,swapped\n');
  assert.deepEqual(a.cols, { name: 'Site ID', lat: 'Latitude', lon: 'Longitude', ll: null });
  assert.equal(a.pins.length, 2); assert.equal(a.skipped, 1);
  assert.equal(a.pins[0].name, 'MIN164'); assert.ok(near(a.pins[0], 7.119291, 125.6281));
  assert.deepEqual(a.pins[0].data, [{ k: 'Type', v: 'Tower' }, { k: 'Remarks', v: 'Near the road, east' }]);
  assert.ok(near(a.pins[1], 7.1215, 125.6302));
  const b = P.csvPins('name;lat_wgs84;lng\nA;7.1;125.6\n'); assert.equal(b.pins.length, 1); assert.equal(b.cols.lat, 'lat_wgs84');
  const c = P.csvPins('Label\tCoordinates\nGate\t7°07\'09.4"N 125°37\'41.2"E\nBad\t12 15\n'); assert.equal(c.pins.length, 1); assert.equal(c.skipped, 1); assert.equal(c.cols.ll, 'Coordinates'); assert.ok(near(c.pins[0], 7.119278, 125.628111));
  const d = P.csvPins('P-1,7.1195,125.6291\nP-2,7.1196,125.6292\n'); assert.equal(d.head, false); assert.equal(d.pins.length, 2); assert.equal(d.pins[1].name, 'P-2');
  assert.equal(P.csvPins('a,b,c\n1,2,3\n').error, 'nocols'); assert.equal(P.csvPins('').error, 'empty');
  assert.equal(P.csvPins('name,lat,lon\nZero,0,0\n').pins.length, 0);
  assert.equal(P.csvPins('name,lat,lon\n' + Array.from({ length: 30 }, (_, i) => `p${i},7.1,125.6`).join('\n'), { max: 10 }).more, true);
});

test('KMZ: read back, stored and packed (deflate)', async () => {
  const kml = P.buildGlobeKml(ITEMS2, { name: 'In a KMZ' });
  const stored = P.makeZip([{ name: 'doc.kml', data: kml }, { name: 'files/x.png', data: new Uint8Array([1, 2, 3]) }]);
  assert.deepEqual(P.zipList(stored).map((e) => e.name), ['doc.kml', 'files/x.png']);
  const k1 = await P.kmzKmls(stored); assert.equal(k1.length, 1); assert.equal(P.kmlRead(k1[0].text).name, 'In a KMZ');
  // a packed zip, made here by hand: two KMLs, doc.kml not first in the file
  const u16 = (v) => [v & 255, (v >>> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  const files = [{ name: 'layers/b.kml', text: '<kml><Document><name>B</name></Document></kml>' }, { name: 'doc.kml', text: '﻿' + kml }], parts = [], cen = []; let off = 0;
  for (const f of files) { const name = Buffer.from(f.name), raw = Buffer.from(f.text), z = zlib.deflateRawSync(raw), crc = P.crc32(raw);
    const head = Buffer.from([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(8), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(z.length), ...u32(raw.length), ...u16(name.length), ...u16(0)]);
    parts.push(head, name, z);
    cen.push(Buffer.from([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(8), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(z.length), ...u32(raw.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), name);
    off += head.length + name.length + z.length; }
  const cenLen = cen.reduce((s, q) => s + q.length, 0);
  const packed = new Uint8Array(Buffer.concat([...parts, ...cen, Buffer.from([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(2), ...u16(2), ...u32(cenLen), ...u32(off), ...u16(0)])]));
  const k2 = await P.kmzKmls(packed); assert.deepEqual(k2.map((k) => k.name), ['doc.kml', 'layers/b.kml']);
  assert.equal(P.kmlRead(k2[0].text).items.length, 6); assert.equal(P.kmlRead(k2[1].text).name, 'B');
  await assert.rejects(() => P.kmzKmls(new Uint8Array([1, 2, 3, 4])), /notzip/);
  await assert.rejects(() => P.kmzKmls(P.makeZip([{ name: 'a.txt', data: 'x' }])), /nokml/);
});

/* ---- beta 7.51: the app's own roads, a thinned pack's junctions, one element, the Layers list ---- */
test('routing: a road\'s end that stops on another road with no point there joins it (within 1.5 m); farther, it does not', () => {
  const main = { pts: [[0, 0], [1000, 0]], cls: 'road' }, a = [500, 600], b = [990, 5];
  const stem = (gapM) => ({ pts: [[500, 600], [500, gapM]], cls: 'road' });
  for (const g of [0, 0.8, 1.4]) { const r = P.rtRoute([main, stem(g)], a, b); assert.ok(!r.error, `a stem ${g} m short of the road`); assert.equal(r.joined, 1); assert.ok(Math.abs(r.len - (600 + 490 + 5)) < 3, `${r.len}`); }
  assert.equal(P.rtRoute([main, stem(4)], a, b).error, 'nojoin', '4 m short: not the same junction');
  assert.equal(P.rtRoute([main, stem(0.8)], a, b, { join: 0 }).error, 'nojoin', 'join 0: only where their points match');
  // an end beside another road's own point is joined to that point; an end on it joins as it is (nothing added)
  const r2 = P.rtRoute([{ pts: [[0, 0], [500, 0], [1000, 0]], cls: 'road' }, { pts: [[500, 600], [500.6, 0.9]], cls: 'road' }], a, b); assert.ok(!r2.error); assert.equal(r2.joined, 1);
  const r3 = P.rtRoute([{ pts: [[0, 0], [500, 0], [1000, 0]], cls: 'road' }, { pts: [[500, 600], [500, 0]], cls: 'road' }], a, b); assert.ok(!r3.error); assert.equal(r3.joined, 0);
  assert.equal(P.rtEndJoins([main, stem(0.8)], 0).length, 0);
});

test('routing on the app\'s roads (lat/long, as a road pack gives them): footpaths and tracks are not followed; the ends are the taps', () => {
  const S = P.sheet(7.1, 125.6), ll = (x, y) => S.ll([x, y]);
  const roads = [
    { cls: 'OSM_ROAD_MAJOR', name: 'Highway', coords: [ll(0, 0), ll(400, 0), ll(800, 0)] },
    { cls: 'OSM_ROAD_MINOR', name: 'Side St', coords: [ll(400, 0), ll(400, 300), ll(800, 300)] },
    { cls: 'OSM_ROAD_PATH', name: 'Short cut', coords: [ll(0, 0), ll(800, 300)] },
  ];
  const a = ll(5, 8), b = ll(795, 305), r = P.rtRouteLL(roads, a, b);
  assert.ok(!r.error); assert.deepEqual(r.pts[0], a); assert.deepEqual(r.pts[r.pts.length - 1], b);
  assert.ok(r.len > 1050 && r.len < 1120, `along the highway and the side street, not the footpath: ${r.len}`);
  assert.ok(Math.abs(P.lenLL(r.pts) - r.len) < 2, 'the same length on the map');
  assert.equal(P.rtRouteLL([roads[2]], a, b).error, 'noroad', 'a footpath alone: no road');
  assert.equal(P.rtRouteLL([], a, b).error, 'noroad');
  assert.equal(P.rtRouteLL([{ cls: 'OSM_ROAD_MINOR', pts: [ll(0, 0), ll(800, 0)] }], a, ll(700, 10)).error, undefined, 'pts in place of coords');
});

test('the box of roads a leg needs: 0.6 × the gap round it, at least 2 km; a later leg inside it needs no new read', () => {
  const a = [7.1, 125.6], b = [7.1, 125.61], bb = P.rtBox(a, b), S = P.sheet(7.1, 125.605);
  const sw = S.en(bb[0], bb[1]), ne = S.en(bb[2], bb[3]);
  assert.ok(bb[0] < 7.1 && bb[2] > 7.1 && bb[1] < 125.6 && bb[3] > 125.61);
  assert.ok(Math.abs((ne[1] - sw[1]) - 4000) < 20, `north to south ${ne[1] - sw[1]}`); assert.ok(Math.abs((ne[0] - sw[0]) - (1105 + 4000)) < 40, `east to west ${ne[0] - sw[0]}`);
  const big = P.rtBox(a, b, 3000); assert.ok(P.boxIn(bb, big)); assert.ok(!P.boxIn(big, bb)); assert.ok(!P.boxIn(bb, null));
  assert.ok(P.boxIn(P.rtBox([7.101, 125.602], [7.102, 125.604]), big), 'a short leg next to the first');
  const far = P.rtBox([7.1, 125.6], [7.1, 125.7]), Sf = P.sheet(7.1, 125.65), w = Sf.en(far[0], far[1]), e = Sf.en(far[2], far[3]);
  assert.ok(Math.abs((e[1] - w[1]) - 2 * 0.6 * 11049) < 150, 'a long leg: 0.6 × the gap');
});

test('lengths and areas on the map', () => {
  assert.ok(Math.abs(P.lenLL([[7.1, 125.6], [7.1, 125.61]]) - 1104.7) < 2);
  assert.ok(Math.abs(P.areaLL([[7.1, 125.6], [7.1, 125.601], [7.101, 125.601], [7.101, 125.6]]) - 110.47 * 110.574) < 60);
  assert.equal(P.fmtLen(999.4), '999 m'); assert.equal(P.fmtLen(1234), '1.23 km'); assert.equal(P.fmtArea(25000), '2.50 ha');
  assert.equal(P.lenLL([]), 0);
});

test('KML: one element only (a pin, a path, a polygon), read back the same', () => {
  for (const [id, kind, name] of [['g3', 'pin', 'OLT <1>'], ['g5', 'line', 'Feeder'], ['g6', 'poly', 'Area']]) {
    const kml = P.buildGlobeKml(ITEMS2, { name, root: id }), r = P.kmlRead(kml, { icons: ICON_IDS });
    assert.deepEqual(r.items.map((x) => `${x.type}:${x.name}`), [`${kind}:${name}`]); assert.equal(r.items[0].parent, null); assert.equal(r.name, name);
  }
  const pin = P.kmlRead(P.buildGlobeKml(ITEMS2, { root: 'g3' }), { icons: ICON_IDS }).items[0];
  assert.equal(pin.icon, 'tower'); assert.deepEqual(pin.data, [{ k: 'Cable', v: '96F' }]); assert.equal(pin.desc, 'Line 1\nLine 2 & more');
  assert.equal((P.buildGlobeKml(ITEMS2, { root: 'no-such-id' }).match(/<Placemark>/g) || []).length, 4, 'an id that is gone: the whole plan');
  assert.equal(P.fileSafe('Plan: north/south * "A"'), 'Plan north south A'); assert.equal(P.fileSafe('  '), 'plan');
});

const LIST = () => [
  { id: 'a', type: 'folder', name: 'Plan', parent: null, vis: true },
  { id: 'b', type: 'folder', name: 'Sites', parent: 'a', vis: true },
  { id: 'p1', type: 'pin', name: 'OLT', parent: 'b', vis: true, icon: 'pin', color: '#111111', size: 1, op: 1, label: true },
  { id: 'p2', type: 'pin', name: 'ODC', parent: 'b', vis: true, icon: 'star', color: '#222222', size: 1, op: 1, label: true },
  { id: 'l1', type: 'line', name: 'Feeder', parent: 'a', vis: true, color: '#ff0000', width: 4, op: 1 },
  { id: 'g1', type: 'poly', name: 'Area', parent: 'a', vis: true, color: '#00ff00', width: 2, fill: '#00ff00', fop: 0.25 },
  { id: 'x', type: 'pin', name: 'Apart', parent: null, vis: true, icon: 'dot', color: '#333333', size: 1, op: 1, label: true },
];
test('the Layers list: a folder\'s tick goes to everything under it; an item ticked on ticks the folders it is in', () => {
  const L = LIST(), vis = () => L.filter((x) => x.vis !== false).map((x) => x.id).join(' ');
  assert.deepEqual(P.under(L, 'a').map((x) => x.id), ['a', 'b', 'p1', 'p2', 'l1', 'g1']); assert.deepEqual(P.kidsOf(L, null).map((x) => x.id), ['a', 'x']);
  assert.equal(P.setVis(L, 'a', false), 6); assert.equal(vis(), 'x'); assert.equal(P.visState(L, 'a'), 'off'); assert.equal(P.visState(L, 'b'), 'off');
  assert.equal(P.setVis(L, 'p2', true), 3, 'the pin and the two folders it is in'); assert.equal(vis(), 'a b p2 x');
  assert.equal(P.visState(L, 'a'), 'some'); assert.equal(P.visState(L, 'b'), 'some'); assert.equal(P.visState(L, 'p2'), 'on');
  assert.equal(P.setVis(L, 'b', true), 1); assert.equal(P.visState(L, 'b'), 'on'); assert.equal(P.visState(L, 'a'), 'some');
  assert.equal(P.setVis(L, 'a', true), 2); assert.equal(P.visState(L, 'a'), 'on'); assert.equal(vis(), 'a b p1 p2 l1 g1 x');
  assert.equal(P.setVis(L, 'b', false), 3); assert.equal(vis(), 'a l1 g1 x'); assert.equal(P.visState(L, 'a'), 'some');
  assert.equal(P.setVis(L, 'a', true), 3); assert.equal(P.setVis(L, 'a', true), 0, 'nothing left to change'); assert.equal(P.setVis(L, 'gone', false), 0);
  assert.equal(L.find((q) => q.id === 'x').vis, true, 'what is outside the folder stays as it was');
});

test('a folder\'s shared look: its pins get one icon and style, its paths and polygons theirs; what is outside it stays', () => {
  const L = LIST(), by = (id) => L.find((q) => q.id === id);
  let s = P.sharedOf(L, 'a');
  assert.equal(s.pin.n, 2); assert.equal(s.pin.icon, undefined, 'two icons: not shared'); assert.equal(s.pin.size, 1); assert.equal(s.line.n, 1); assert.equal(s.line.color, '#ff0000'); assert.equal(s.poly.n, 1);
  assert.equal(P.shareLook(L, 'a', { pin: { icon: 'tower', color: '#1c7ed6', size: 1.4, lcol: '#e03131' } }), 2);
  for (const id of ['p1', 'p2']) { assert.equal(by(id).icon, 'tower'); assert.equal(by(id).color, '#1c7ed6'); assert.equal(by(id).size, 1.4); assert.equal(by(id).lcol, '#e03131'); assert.equal(by(id).op, 1, 'a key not given stays'); }
  assert.equal(by('x').icon, 'dot'); assert.equal(by('l1').color, '#ff0000');
  s = P.sharedOf(L, 'a'); assert.equal(s.pin.icon, 'tower'); assert.equal(s.pin.color, '#1c7ed6');
  assert.equal(P.shareLook(L, 'a', { line: { color: '#0000ff', width: 6 }, poly: { fill: '#ffff00', fop: 0.5, icon: 'star' } }), 2);
  assert.equal(by('l1').width, 6); assert.equal(by('g1').fill, '#ffff00'); assert.equal(by('g1').icon, undefined, 'a polygon has no icon');
  assert.equal(P.shareLook(L, 'a', { line: { color: '#0000ff', width: 6 } }), 0, 'the same again: nothing changed');
  assert.equal(P.shareLook(L, 'b', { pin: { icon: 'flag' } }), 2); assert.equal(P.shareLook(L, 'x', { pin: { icon: 'flag' } }), 1, 'one pin: only that pin');
  assert.equal(P.shareLook(L, 'a', null), 0);
});

/* ---- beta 7.53: large plans (the owner, 11 Dec: "import error limit to 30mb. can you remove this limit? i am dealing with a large number of data";
   "make necessary adjustment that a large amount of kmz be able to load/handled by the app without an error"); rows put elsewhere ("add a drag and
   drop on layers … i want do draw folder to another folder … a multiple folder or pins or elements") ---- */
const GE_KML = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2">
<Document><name>Plan &amp; more</name><open>1</open>
<Style id="a"><IconStyle><color>ff0000ff</color><scale>1.3</scale><Icon><href>http://maps.google.com/mapfiles/kml/pushpin/ylw-pushpin.png</href></Icon></IconStyle><LabelStyle><scale>0</scale></LabelStyle></Style>
<StyleMap id="m"><Pair><key>normal</key><styleUrl>#a</styleUrl></Pair><Pair><key>highlight</key><styleUrl>#late</styleUrl></Pair></StyleMap>
<!-- a comment > with a sign -->
<Folder><name>F &lt;1&gt;</name><visibility>0</visibility><description><![CDATA[<b>bold</b> ]] > text]]></description>
  <Placemark><name>P1</name><styleUrl>#m</styleUrl><ExtendedData><Data name="k"><value>v &#38; w</value></Data><SchemaData><SimpleData name="s">t</SimpleData></SchemaData></ExtendedData><Point><coordinates>125.1,7.2,0</coordinates></Point></Placemark>
  <Folder><name>Inner</name><open>1</open>
    <Placemark><name>L1</name><styleUrl>#late</styleUrl><LineString><coordinates>125.1,7.2,0 125.2,7.3,0
 125.3,7.4,0</coordinates></LineString></Placemark>
    <Placemark><name>Multi</name><Style><LineStyle><color>ff00ff00</color><width>4</width></LineStyle><PolyStyle><color>7f0000ff</color></PolyStyle></Style><MultiGeometry><Point><coordinates>125,7</coordinates></Point><Polygon><outerBoundaryIs><LinearRing><coordinates>125,7 125.1,7 125.1,7.1 125,7</coordinates></LinearRing></outerBoundaryIs></Polygon></MultiGeometry></Placemark>
  </Folder>
  <NetworkLink><name>x</name></NetworkLink>
  <Placemark><name>nothing</name></Placemark>
</Folder>
<Style id="late"><LineStyle><color>ffff0000</color><width>6</width></LineStyle><LabelStyle><color>ff112233</color></LabelStyle></Style>
<Placemark><name>Top</name><description>plain &lt;text&gt;</description><Point><coordinates>125.5,7.5</coordinates></Point></Placemark>
</Document></kml>`;
const plain = (r) => JSON.parse(JSON.stringify(r));

test('a KML read piece by piece is the same as read at once: at every cut, in small pieces; a look defined after its use', () => {
  const whole = plain(P.kmlRead(GE_KML, { icons: ['pin'] }));
  assert.equal(whole.name, 'Plan & more'); assert.deepEqual(whole.items.map((x) => `${x.type}:${x.name}`), ['folder:F <1>', 'pin:P1', 'folder:Inner', 'line:L1', 'pin:Multi (1)', 'poly:Multi (2)', 'pin:Top']);
  assert.equal(whole.items[3].width, 6, 'the look written after the path that uses it'); assert.equal(whole.items[3].color, '#0000ff');
  assert.equal(whole.items[0].desc, '<b>bold</b> ]] > text'); assert.deepEqual(whole.items[1].data, [{ k: 'k', v: 'v & w' }, { k: 's', v: 't' }]);
  for (let i = 0; i <= GE_KML.length; i++) { const r = P.kmlReader({ icons: ['pin'] }); r.push(GE_KML.slice(0, i)); r.push(GE_KML.slice(i)); assert.deepEqual(plain(r.end()), whole, `cut at ${i}`); }
  for (const n of [1, 2, 3, 7, 50]) { const r = P.kmlReader({ icons: ['pin'] }); for (let i = 0; i < GE_KML.length; i += n) r.push(GE_KML.slice(i, i + n)); assert.deepEqual(plain(r.end()), whole, `pieces of ${n}`); }
  // counted as it is read (the progress shown), and stopped at a number when one is asked for
  const r = P.kmlReader(); r.push(GE_KML.slice(0, GE_KML.indexOf('<NetworkLink'))); assert.equal(r.count(), 6, 'what was read so far'); r.push(GE_KML.slice(GE_KML.indexOf('<NetworkLink'))); assert.equal(r.end().items.length, 7);
  const cut = P.kmlRead(GE_KML, { max: 2 }); assert.equal(cut.more, true); assert.equal(cut.items.length, 2, 'folders count too');
  // several features at the top of the file: the Document is one folder among them
  const two = P.kmlRead('<kml><Document><name>D</name><Placemark><name>a</name><Point><coordinates>1,2</coordinates></Point></Placemark></Document><Placemark><name>b</name><Point><coordinates>3,4</coordinates></Point></Placemark><Folder><name>F</name></Folder></kml>');
  assert.deepEqual(two.items.map((x) => [x.type, x.name, (two.items.find((y) => y.id === x.parent) || {}).name || null]), [['folder', 'D', null], ['pin', 'a', 'D'], ['pin', 'b', null], ['folder', 'F', null]]);
  for (const t of ['', 'not xml at all < b', '<kml><Document/></kml>']) assert.deepEqual(P.kmlRead(t).items, [], JSON.stringify(t));
});

test('a large plan: no limit of items; written in pieces, packed, and read back from the KMZ piece by piece; a reading stopped', async () => {
  const big = [{ id: 'g1', type: 'folder', name: 'Sites', parent: null, vis: true, open: false }];
  for (let i = 0; i < 30000; i++) big.push({ id: `g${i + 2}`, type: 'pin', name: `MU-${i}`, lat: 7 + (i % 300) / 1e3, lon: 125 + Math.floor(i / 300) / 1e3, icon: 'pin', color: '#e03131', size: 1, op: 1, vis: true, desc: i % 100 ? '' : `Made-up site ${i}`, data: [], parent: 'g1' });
  for (let i = 0; i < 200; i++) big.push({ id: `g${40000 + i}`, type: 'line', name: `Route ${i}`, pts: [[7 + i / 1e3, 125], [7 + i / 1e3, 125.2], [7.1 + i / 1e3, 125.3]], color: '#f08c00', width: 3, op: 1, vis: true, desc: '', data: [], parent: null });
  const text = P.buildGlobeKml(big, { name: 'Large' }), pieces = [...P.kmlPieces(big, { name: 'Large' })];
  assert.ok(pieces.length > 5, 'written in pieces'); assert.equal(pieces.join(''), text);
  const back = P.kmlRead(text); assert.equal(back.items.length, 30201, 'all of it: no limit'); assert.equal(back.more, false); assert.equal(back.skipped, 0);
  assert.equal(back.items[30000].name, 'MU-29999'); assert.equal(back.items[30200].pts.length, 3);
  // the KMZ: packed (where this computer can), each part's sum and size right; read back whole and piece by piece
  const z = await P.zipPack([{ name: 'doc.kml', pieces: P.kmlPieces(big, { name: 'Large' }) }, { name: 'files/a.png', data: new Uint8Array([1, 2, 3]), pack: false }]);
  const blob = new Blob(z.parts), u8 = new Uint8Array(await blob.arrayBuffer()); assert.equal(blob.size, z.size); assert.ok(z.size < text.length / 4, `packed: ${z.size} bytes for ${text.length}`);
  const dir = await P.zipDir(blob); assert.deepEqual(dir.map((e) => [e.name, e.method, e.usize]), [['doc.kml', 8, Buffer.byteLength(text)], ['files/a.png', 0, 3]]);
  assert.deepEqual(await P.zipDir(u8), dir, 'the same from bytes as from a file'); assert.deepEqual(P.zipList(u8).map((e) => e.name), ['doc.kml', 'files/a.png']);
  assert.equal(zlib.inflateRawSync(Buffer.from(u8.buffer, dir[0].lho + 30 + 7, dir[0].csize)).toString(), text, 'a zip any tool reads');
  assert.equal(new DataView(u8.buffer).getUint32(dir[0].lho + 14, true), P.crc32(Buffer.from(text)), 'the sum of the whole text, in the file\'s header');
  assert.deepEqual([...await P.zipRead(blob, dir[1])], [1, 2, 3]); assert.equal((await P.kmzKmls(blob))[0].text, text);
  const rd = P.kmlReader(); let ticks = 0, bytes = 0; assert.equal(await P.kmzEach(blob, () => rd, { tick: (n) => { ticks++; bytes += n; } }), 1);
  const r = rd.end(); assert.equal(r.items.length, 30201); assert.equal(r.name, 'Large'); assert.ok(ticks > 3, `in ${ticks} pieces`); assert.equal(bytes, Buffer.byteLength(text));
  await assert.rejects(P.kmzEach(blob, () => P.kmlReader(), { stop: () => true }), /stopped/);
  await assert.rejects(P.zipDir(new Blob([new Uint8Array(100)])), /notzip/); await assert.rejects(P.kmzEach(new Blob([P.makeZip([{ name: 'a.txt', data: 'x' }])]), () => P.kmlReader()), /nokml/);
  // not packed when asked so (a computer without the packer writes it this way)
  const st = await P.zipPack([{ name: 'doc.kml', pieces: P.kmlPieces(big.slice(0, 50), {}) }], { pack: false }); const sd = await P.zipDir(new Blob(st.parts)); assert.equal(sd[0].method, 0); assert.equal(P.kmlRead((await P.kmzKmls(new Blob(st.parts)))[0].text).items.length, 50);
});

test('a zip64 KMZ (what the zip tools write for a very large file) is read', async () => {
  const kml = P.buildGlobeKml(ITEMS2, { name: 'Zip64' }), raw = Buffer.from(kml), name = Buffer.from('doc.kml'), crc = P.crc32(raw);
  const u16 = (v) => [v & 255, (v >>> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255], u64 = (v) => [...u32(v >>> 0), ...u32(Math.floor(v / 4294967296))], F = 0xffffffff;
  const pad = Buffer.alloc(11, 0x20); // (something before the file, so its place is not 0)
  const local = Buffer.from([0x50, 0x4b, 3, 4, ...u16(45), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(F), ...u32(F), ...u16(name.length), ...u16(20), ...name, ...u16(1), ...u16(16), ...u64(raw.length), ...u64(raw.length)]);
  const cen = Buffer.from([0x50, 0x4b, 1, 2, ...u16(45), ...u16(45), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(F), ...u32(F), ...u16(name.length), ...u16(28), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(F), ...name, ...u16(1), ...u16(24), ...u64(raw.length), ...u64(raw.length), ...u64(pad.length)]);
  const co = pad.length + local.length + raw.length;
  const end64 = Buffer.from([0x50, 0x4b, 6, 6, ...u64(44), ...u16(45), ...u16(45), ...u32(0), ...u32(0), ...u64(1), ...u64(1), ...u64(cen.length), ...u64(co)]);
  const loc64 = Buffer.from([0x50, 0x4b, 6, 7, ...u32(0), ...u64(co + cen.length), ...u32(1)]);
  const end = Buffer.from([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(0xffff), ...u16(0xffff), ...u32(F), ...u32(F), ...u16(0)]);
  const file = new Uint8Array(Buffer.concat([pad, local, raw, cen, end64, loc64, end]));
  for (const src of [file, new Blob([file])]) {
    const dir = await P.zipDir(src); assert.deepEqual(dir.map((e) => [e.name, e.usize, e.csize, e.lho]), [['doc.kml', raw.length, raw.length, pad.length]]);
    const rd = P.kmlReader(); await P.kmzEach(src, () => rd); const r = rd.end(); assert.equal(r.name, 'Zip64'); assert.equal(r.items.length, 6);
  }
});

test('a CSV read piece by piece is the same as read at once, at every cut; no limit of rows', () => {
  const csv = 'Name;Lat;Long;Note\r\n"A ""x""";7.1;125.2;"two\nlines"\r\nB;7.5;125.3;\n\n;;;\nC;bad;125;z\r', whole = P.csvPins(csv);
  assert.deepEqual(whole.pins.map((p) => [p.name, p.lat, p.lon]), [['A "x"', 7.1, 125.2], ['B', 7.5, 125.3]]); assert.deepEqual(whole.pins[0].data, [{ k: 'Note', v: 'two\nlines' }]);
  for (let i = 0; i <= csv.length; i++) { const r = P.csvReader(); r.push(csv.slice(0, i)); r.push(csv.slice(i)); assert.deepEqual(r.end(), whole, `cut at ${i}`); }
  for (const t of ['', '7.1,125.2\n7.2,125.3', 'a,b\n1,2', 'lat,lon\n']) { const r = P.csvReader(); for (const c of t) r.push(c); assert.deepEqual(r.end(), P.csvPins(t), JSON.stringify(t)); }
  let big = 'name,lat,lon\n'; for (let i = 0; i < 12000; i++) big += `P${i},${(7 + i / 1e5).toFixed(5)},125.5\n`;
  const r = P.csvReader(); for (let i = 0; i < big.length; i += 4096) r.push(big.slice(i, i + 4096)); assert.equal(r.count(), 12000); const all = r.end(); assert.equal(all.pins.length, 12000, 'no limit'); assert.equal(all.more, false); assert.equal(all.pins[11999].name, 'P11999');
  assert.equal(P.csvPins(big, { max: 10 }).pins.length, 10); assert.equal(P.csvPins(big, { max: 10 }).more, true);
});

test('rows put elsewhere: into a folder, before or after a row, to the end; several at once keep their order; a folder never into itself', () => {
  const L = () => [{ id: 'f1', type: 'folder', parent: null }, { id: 'a', type: 'pin', parent: 'f1' }, { id: 'f2', type: 'folder', parent: 'f1' }, { id: 'b', type: 'pin', parent: 'f2' }, { id: 'c', type: 'pin', parent: null }, { id: 'f3', type: 'folder', parent: null }];
  const tree = (items) => { const ix = P.listIndex(items), walk = (pid) => (ix.kids.get(pid) || []).map((x) => (x.type === 'folder' ? `${x.id}[${walk(x.id)}]` : x.id)).join(' '); return walk(null); };
  assert.equal(tree(L()), 'f1[a f2[b]] c f3[]');
  const mv = (ids, tgt, where) => { const r = P.moveItems(L(), ids, tgt, where); return r && `${tree(r.items)} | ${r.moved.map((x) => x.id).join(',')}`; };
  assert.equal(mv(['f1'], 'f3', 'into'), 'c f3[f1[a f2[b]]] | f1', 'a folder into another, with all in it');
  assert.equal(mv(['c'], 'f2', 'into'), 'f1[a f2[b c]] f3[] | c'); assert.equal(mv(['c'], 'a', 'before'), 'f1[c a f2[b]] f3[] | c'); assert.equal(mv(['c'], 'f2', 'after'), 'f1[a f2[b] c] f3[] | c');
  assert.equal(mv(['f2'], 'c', 'before'), 'f1[a] f2[b] c f3[] | f2'); assert.equal(mv(['a', 'b'], null), 'f1[f2[]] c f3[] a b | a,b', 'to the end of the list, in no folder');
  assert.equal(mv(['c', 'b', 'a'], 'f3', 'into'), 'f1[f2[]] f3[a b c] | a,b,c', 'several: in the order of the list, whatever the order they were picked in');
  assert.equal(mv(['f1', 'a', 'b'], 'f3', 'into'), 'c f3[f1[a f2[b]]] | f1', 'what is inside a folder that moves goes with it, where it is');
  assert.equal(mv(['f3', 'c'], 'a', 'after'), 'f1[a c f3[] f2[b]] | c,f3');
  for (const [ids, tgt, where, why] of [[['f1'], 'f2', 'into', 'into a folder inside it'], [['f1'], 'b', 'before', 'beside an item inside it'], [['f1'], 'f1', 'into', 'into itself'], [['a'], 'a', 'after', 'beside itself'], [['a'], 'c', 'into', 'into a pin'], [['a'], 'gone', 'into', 'a row that is not there'], [['gone'], 'f3', 'into', 'nothing to move'], [['a'], 'c', 'sideways', 'no such place']])
    assert.equal(P.moveItems(L(), ids, tgt, where), null, why);
  // the list's index, and the folders with something unticked in them (their tick is shown half on)
  const items = L(); items[3].vis = false; const ix = P.listIndex(items);
  assert.equal(ix.by.get('b'), items[3]); assert.deepEqual(P.kidsOf(items, 'f1', ix).map((x) => x.id), ['a', 'f2']); assert.deepEqual(P.under(items, 'f1', ix).map((x) => x.id), P.under(items, 'f1').map((x) => x.id));
  assert.deepEqual([...P.someOff(items, ix)].sort(), ['f1', 'f2']); assert.equal(P.visState(items, 'f1', ix), 'some'); assert.equal(P.visState(items, 'f3', ix), 'on');
  const ch = []; assert.equal(P.setVis(items, 'f1', false, ix, ch), 3); assert.deepEqual(ch.map((x) => x.id).sort(), ['a', 'f1', 'f2'], 'what changed is told (only that is written again)');
});

// (beta 7.54) the balloon's words: a description written as HTML made safe, links found in plain text
test('Copy and Paste: a copy of what was picked as it is then (a folder with all in it, nothing twice), made into new items with ids of their own; the copy pasted again; the list left as it is', () => {
  const L = () => [{ id: 'g3', type: 'pin', name: 'b', parent: 'g2', lat: 7.1, lon: 125.6, desc: 'note', data: [{ k: 'Owner', v: 'DEMO' }] }, { id: 'g1', type: 'folder', name: 'F1', parent: null, open: true }, { id: 'g2', type: 'folder', name: 'F2', parent: 'g1', open: false },
    { id: 'g4', type: 'line', name: 'r', parent: 'g1', pts: [[7.1, 125.6], [7.2, 125.7]], color: '#e8590c', width: 4 }, { id: 'g5', type: 'pin', name: 'c', parent: null, lat: 7.3, lon: 125.8, vis: false }, { id: 'g6', type: 'folder', name: 'F3', parent: null }];
  const tree = (items) => { const ix = P.listIndex(items), walk = (pid) => (ix.kids.get(pid) || []).map((x) => (x.type === 'folder' ? `${x.id}[${walk(x.id)}]` : x.id)).join(' '); return walk(null); };
  const items = L(), was = JSON.stringify(items); assert.equal(tree(items), 'g1[g2[g3] g4] g5 g6[]');
  // the picked ones not inside another picked one, in the list's order (a folder's item may stand before its folder in the list)
  assert.deepEqual(P.topsOf(items, ['g5', 'g3', 'g1', 'g2']).map((x) => x.id), ['g1', 'g5']); assert.deepEqual(P.topsOf(items, ['g3', 'g4']).map((x) => x.id), ['g3', 'g4']); assert.deepEqual(P.topsOf(items, ['gone']), []);
  // the copy: the picked ones with no folder, a folder followed by what is in it, the ids they had; every one a copy of its own
  const cp = P.copyItems(items, ['g5', 'g3', 'g1']); assert.deepEqual(cp.map((x) => `${x.id}:${x.parent}`), ['g1:null', 'g2:g1', 'g3:g2', 'g4:g1', 'g5:null']);
  assert.equal(JSON.stringify(items), was, 'the list is left as it is'); assert.ok(cp.every((c) => !items.includes(c))); assert.notEqual(cp[2].data, items[0].data); assert.notEqual(cp[3].pts, items[3].pts); assert.deepEqual(cp[3].pts, items[3].pts);
  assert.deepEqual(P.copyItems(items, ['g3']).map((x) => `${x.id}:${x.parent}`), ['g3:null'], 'one item out of its folder'); assert.deepEqual(P.copyItems(items, []), []); assert.deepEqual(P.copyItems(items, ['gone']), []);
  // what is changed in the list after Copy is not in the copy
  items[0].name = 'changed'; items[0].data.push({ k: 'x', v: 'y' }); assert.equal(cp[2].name, 'b'); assert.equal(cp[2].data.length, 1);
  // pasted: new ids, a folder's items in the new folder, all the rest the same; the tops are the ones to be put somewhere
  let n = 6; const mk = () => `g${++n}`, r = P.pasteItems(cp, mk);
  assert.deepEqual(r.made.map((x) => `${x.id}:${x.parent}`), ['g7:null', 'g8:g7', 'g9:g8', 'g10:g7', 'g11:null']); assert.deepEqual(r.tops.map((x) => x.id), ['g7', 'g11']);
  const same = (a, b) => { const x = { ...a }, y = { ...b }; delete x.id; delete x.parent; delete y.id; delete y.parent; return JSON.stringify(x) === JSON.stringify(y); }; assert.ok(r.made.every((m, i) => same(m, cp[i])), 'name, place, look, description, data, shown or not, open or not');
  assert.equal(r.made[4].vis, false); assert.equal(r.made[1].open, false);
  // again: other ids, and the first paste is not touched; the copy still as it was
  const r2 = P.pasteItems(cp, mk); assert.deepEqual(r2.made.map((x) => x.id), ['g12', 'g13', 'g14', 'g15', 'g16']); r2.made[2].data[0].v = 'other'; assert.equal(r.made[2].data[0].v, 'DEMO'); assert.equal(cp[2].data[0].v, 'DEMO'); assert.deepEqual(cp.map((x) => x.id), ['g1', 'g2', 'g3', 'g4', 'g5']);
  // put in the list: into a folder (the copy of a folder may go into the folder it was made from), after an item
  const all = L().concat(r.made); for (const t of r.tops) t.parent = 'g6'; assert.equal(tree(all), 'g1[g2[g3] g4] g5 g6[g7[g8[g9] g10] g11]');
  const one = P.pasteItems(P.copyItems(L(), ['g1']), mk), l2 = L().concat(one.made); one.tops[0].parent = 'g1'; assert.equal(tree(l2), 'g1[g2[g3] g4 g17[g18[g19] g20]] g5 g6[]');
  const l3 = L(), p3 = P.pasteItems(P.copyItems(l3, ['g5']), mk), m = P.moveItems(l3.concat(p3.made), p3.tops.map((x) => x.id), 'g3', 'after'); assert.equal(tree(m.items), 'g1[g2[g3 g21] g4] g5 g6[]');
  // an item whose folder is not in what was given counts as a top one; nothing given, nothing made
  assert.deepEqual(P.pasteItems([{ id: 'a', type: 'pin', parent: 'nowhere' }], mk).tops.map((x) => x.parent), [null]); assert.deepEqual(P.pasteItems(null, mk), { made: [], tops: [] });
});
test('a text written as HTML is told from a plain one; a link that may be opened: http, https, mailto, tel, and nothing else', () => {
  for (const s of ['<b>x</b>', 'a<br/>b', '</td>', 'Tom &amp; Co', 'arrow &#8599;', '&#x2197;', '<div class="foc" style="width:400px">']) assert.equal(P.isHtml(s), true, s);
  for (const s of ['', null, 'plain words', 'a < b and c > d', '5<6', 'R&D', 'AT&T; yes', 'x & y']) assert.equal(P.isHtml(s), false, String(s));
  assert.equal(P.htmlBlocks('<p>a</p>'), true); assert.equal(P.htmlBlocks('a<br>b'), true); assert.equal(P.htmlBlocks('<table><tr><td>1'), true); assert.equal(P.htmlBlocks('Tom &amp; <b>Co</b>'), false);
  assert.equal(P.safeUrl('https://drive.example.com/drive/folders/1W_x-y?usp=sharing#a'), 'https://drive.example.com/drive/folders/1W_x-y?usp=sharing#a');
  assert.equal(P.safeUrl('  HTTP://A.example/b c  '), 'HTTP://A.example/b%20c'); assert.equal(P.safeUrl('mailto:a@b.example'), 'mailto:a@b.example'); assert.equal(P.safeUrl('tel:+639170000001'), 'tel:+639170000001');
  for (const u of ['', null, undefined, 'javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'jav\tascript:alert(1)', 'java\nscript:alert(1)', ' \u0001javascript:alert(1)', 'data:text/html,<script>1</script>', 'vbscript:x', 'file:///etc/passwd', 'blob:https://a.example/1',
    '//a.example/x', '/x', 'x.html', '#a', 'ftp://a.example', 'https://', 'http:///x', 'https:a.example', 'https://a.example/' + 'x'.repeat(2100)]) assert.equal(P.safeUrl(u), '', String(u).slice(0, 40));
});

test('links in a plain text: each one whole, the full stop or the bracket after it left out; no link, one piece', () => {
  assert.deepEqual(P.linkParts('no link here'), [{ t: 'no link here' }]); assert.deepEqual(P.linkParts(''), [{ t: '' }]); assert.deepEqual(P.linkParts(null), [{ t: '' }]);
  assert.deepEqual(P.linkParts('https://a.example/x'), [{ t: 'https://a.example/x', u: 'https://a.example/x' }]);
  assert.deepEqual(P.linkParts('See https://a.example/x_y?z=1. Then (http://b.example/c) and https://c.example/d(e), end'),
    [{ t: 'See ' }, { t: 'https://a.example/x_y?z=1', u: 'https://a.example/x_y?z=1' }, { t: '. Then (' }, { t: 'http://b.example/c', u: 'http://b.example/c' }, { t: ') and ' }, { t: 'https://c.example/d(e)', u: 'https://c.example/d(e)' }, { t: ', end' }]);
  assert.deepEqual(P.linkParts('{"link":"https://a.example/z","n":1}'), [{ t: '{"link":"' }, { t: 'https://a.example/z', u: 'https://a.example/z' }, { t: '","n":1}' }]);
  assert.deepEqual(P.linkParts('javascript:alert(1) https:// x'), [{ t: 'javascript:alert(1) https:// x' }]);
  const many = P.linkParts(Array.from({ length: 300 }, (_, i) => `https://a.example/${i}`).join(' ')); assert.equal(many.filter((p) => p.u).length, 300);
  assert.equal(P.linkParts('a https://a.example/x b').map((p) => p.t).join(''), 'a https://a.example/x b', 'the pieces are the text, whole');
});

test('a description\'s HTML made safe: only tags that show words, a link\'s address and a cell\'s span; scripts, styles, frames, forms, drawings and pictures out; (beta 7.57) but a picture the Globe keeps, by its own key', () => {
  // (nodes as a parser gives them: nodeType, localName, childNodes, nodeValue, getAttribute)
  const el = (t, a, ...k) => ({ nodeType: 1, localName: t, namespaceURI: 'http://www.w3.org/1999/xhtml', childNodes: k.map((x) => (typeof x === 'string' ? { nodeType: 3, nodeValue: x } : x)), getAttribute: (n) => (a && n in a ? a[n] : null) });
  const body = el('body', null,
    el('div', { class: 'foc', style: 'position:fixed;width:400px', onclick: 'x()' }, el('h3', null, 'ROUTE ', el('wbr'), 'ONE'), el('p', null, el('b', null, 'Note:'), ' text'),
      el('a', { href: 'https://drive.example.com/f', target: '_self', onclick: 'x()', style: 'color:red' }, 'Open ', el('span', { class: 'x' }, 'it')),
      el('a', { href: 'javascript:alert(1)' }, 'bad'), el('a', null, 'no address'),
      el('script', null, 'alert(1)'), el('style', null, '.a{}'), el('iframe', { src: 'https://x.example' }), el('form', null, el('input', { value: 'v' }), 'in a form'), el('object', null, 'obj'),
      { nodeType: 1, localName: 'svg', namespaceURI: 'http://www.w3.org/2000/svg', childNodes: [{ nodeType: 3, nodeValue: 'drawn' }], getAttribute: () => null },
      { nodeType: 8, nodeValue: 'a comment' },
      el('img', { src: 'https://p.example/a.jpg', alt: 'Site photo', onerror: 'x()' }), el('img', { src: 'files/a.jpg' }), el('img', { src: 'data:image/png;base64,AAAA', alt: 'inline' }),
      el('img', { src: `gimg:${'0123456789abcdef'.repeat(2)}`, width: '320', height: '9999', style: 'position:fixed', onerror: 'x()', onclick: 'x()', srcset: 'https://p.example/big.jpg 2x' }), el('img', { src: 'javascript:alert(1)' }),
      el('font', { color: 'red' }, 'red'), el('center', null, 'mid'), el('marquee', null, 'moving ', el('i', null, 'words')),
      el('table', { width: '372', style: 'table-layout:fixed' }, el('tbody', null, el('tr', { bgcolor: '#fff' }, el('th', { scope: 'row', colspan: '2', rowspan: '900', width: '132' }, 'K'), el('td', { colspan: '1', onclick: 'x()' }, 'V', el('br'), 'W'))))));
  const r = P.safeTree(body); assert.equal(r.cut, false); assert.equal(r.tree.length, 1);
  const div = r.tree[0]; assert.equal(div.t, 'div'); assert.deepEqual(div.a, {});
  const flat = []; (function walk(k) { for (const n of k) { if (typeof n === 'string') flat.push(n); else { flat.push(`<${n.t}${n.a && Object.keys(n.a).length ? ' ' + JSON.stringify(n.a) : ''}>`); if (n.k) walk(n.k); } } })(div.k);
  assert.deepEqual(flat, ['<h3>', 'ROUTE ', '<wbr>', 'ONE', '<p>', '<b>', 'Note:', ' text', '<a {"href":"https://drive.example.com/f"}>', 'Open ', '<span>', 'it', '<span>', 'bad', '<span>', 'no address',
    '<a {"href":"https://p.example/a.jpg"}>', 'Site photo', '[picture][inline]', '<img {"pic":"0123456789abcdef0123456789abcdef","w":320}>', '[picture]', '<span>', 'red', '<div>', 'mid', 'moving ', '<i>', 'words', '<table>', '<tbody>', '<tr>', '<th {"colspan":2}>', 'K', '<td>', 'V', '<br>', 'W']);
  const keys = new Set(); (function walk(k) { for (const n of k) if (typeof n !== 'string') { for (const a of Object.keys(n.a || {})) keys.add(a); for (const x of Object.keys(n)) keys.add(`.${x}`); if (n.k) walk(n.k); } })(r.tree);
  assert.deepEqual([...keys].sort(), ['.a', '.k', '.t', 'colspan', 'href', 'pic', 'w'], 'nothing else of the file is passed on');
  // a file that never ends its tags, or holds very many: cut, not hung
  let deep = el('b', null, 'x'); for (let i = 0; i < 500; i++) deep = el('div', null, deep); const d = P.safeTree(el('body', null, deep)); assert.equal(d.cut, true);
  const wide = P.safeTree(el('body', null, ...Array.from({ length: 9000 }, () => el('p', null, 'x')))); assert.equal(wide.cut, true); assert.ok(wide.tree.length <= 4000);
  assert.deepEqual(P.safeTree(null), { tree: [], cut: false }); assert.deepEqual(P.safeTree({}), { tree: [], cut: false });
});

test('(beta 7.57) a KMZ\'s photos: a picture is told by its first bytes; its hash; a file of the zip read up to a limit only', async () => {
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]), pngB = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
  const gif = new TextEncoder().encode('GIF89a\u0001\u0000\u0001\u0000\u0000\u0000\u0000'), webp = new Uint8Array([...new TextEncoder().encode('RIFF'), 36, 0, 0, 0, ...new TextEncoder().encode('WEBPVP8 ')]);
  assert.deepEqual([jpg, pngB, gif, webp, new TextEncoder().encode('GIF87a......')].map(P.picType), ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/gif']);
  // what is not one, whatever its name says: a drawing (SVG), a page, a text, a PDF, a zip, RIFF of another kind (a sound), a cut file, nothing
  for (const t of ['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', '<?xml version="1.0"?><svg/>', '<html><img src=x onerror=alert(1)>', 'DEMO notes', '%PDF-1.7', 'PK\u0003\u0004', 'RIFF$\u0000\u0000\u0000WAVEfmt ', 'GIF90a', '\u00ff\u00d8'])
    assert.equal(P.picType(Uint8Array.from(t, (c) => c.charCodeAt(0))), '', t.slice(0, 12));
  assert.equal(P.picType(new Uint8Array(0)), ''); assert.equal(P.picType(null), '');
  assert.equal(P.PIC_MAX, 8 * 1048576, 'the limit of one picture: 8 MB');
  // the hash: SHA-256 (the same as node's own, at every length round a block's end), its first 32 digits as the key
  const nc = require('node:crypto');
  for (const n of [0, 1, 3, 55, 56, 57, 63, 64, 65, 119, 120, 128, 1000, 70001]) { const b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = (i * 131 + 7) & 255; assert.equal(P.sha256(b), nc.createHash('sha256').update(b).digest('hex'), `sha256 of ${n} bytes`); }
  assert.equal(P.sha256(new TextEncoder().encode('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(await P.picHash(new TextEncoder().encode('abc')), 'ba7816bf8f01cfea414140de5dae2223'); assert.equal(P.picKey(await P.picHash(jpg)), `gimg:${nc.createHash('sha256').update(jpg).digest('hex').slice(0, 32)}`);
  assert.equal(P.picOf(P.picKey('0123456789abcdef0123456789abcdef')), '0123456789abcdef0123456789abcdef');
  // a file of the zip: whole when it is within the limit; not read to its end (null) when it is over it, packed or stored
  const big = new Uint8Array(50000); for (let i = 0; i < big.length; i++) big[i] = (i * 7) & 255;
  for (const pack of [false, true]) {
    const z = pack ? await new Response(new Blob((await P.zipPack([{ name: 'doc.kml', data: '<kml/>' }, { name: 'files/a.jpg', data: jpg }, { name: 'files/big.jpg', data: big }], {})).parts)).arrayBuffer().then((b) => new Uint8Array(b)) : P.makeZip([{ name: 'doc.kml', data: '<kml/>' }, { name: 'files/a.jpg', data: jpg }, { name: 'files/big.jpg', data: big }]);
    const dir = await P.zipDir(z), a = dir.find((e) => e.name === 'files/a.jpg'), b = dir.find((e) => e.name === 'files/big.jpg');
    assert.deepEqual([...await P.zipRead(z, a, 1000)], [...jpg]); assert.equal(await P.zipRead(z, b, 1000), null, `over the limit (${pack ? 'packed' : 'stored'})`);
    assert.equal((await P.zipRead(z, b, 50000)).length, 50000); assert.equal((await P.zipRead(z, b)).length, 50000, 'no limit asked: whole, as before');
    // the list read once is used again for the KML (the zip is not listed twice)
    const seen = []; await P.kmzEach(z, (n) => { seen.push(n); return { push() {}, end() {} }; }, { dir }); assert.deepEqual(seen, ['doc.kml']);
  }
});
test('(beta 7.57) a KMZ\'s photos: the src of a description\'s pictures read and written; a path inside the zip; what the items ask of the zip', () => {
  const d = '<img src="files/DEMO-1.jpg" width="320"/><br/><IMG WIDTH=320 SRC=\'files/DEMO 2.jpg\' alt="src=no"><img alt="none"><img src=files/x.png><img\n  class="a"\n  src = "files/y.gif"\n/>text <b>img src="not a tag"</b>';
  assert.deepEqual(P.imgSrcs(d), ['files/DEMO-1.jpg', 'files/DEMO 2.jpg', 'files/x.png', 'files/y.gif']);
  assert.deepEqual(P.imgSrcs('no picture here'), []); assert.deepEqual(P.imgSrcs(''), []); assert.deepEqual(P.imgSrcs(null), []);
  // written: only the src asked for changes, the rest of the description stays letter for letter; a src that is left stays as it was written
  assert.equal(P.imgMap(d, (s) => (s === 'files/DEMO-1.jpg' ? 'gimg:0123456789abcdef0123456789abcdef' : null)), d.replace('files/DEMO-1.jpg', 'gimg:0123456789abcdef0123456789abcdef'));
  assert.equal(P.imgMap(d, () => null), d);
  assert.equal(P.imgMap('<img src=files/x.png onerror=alert(1)>', () => 'a"b<c>&d'), '<img src="a&quot;b&lt;c&gt;&amp;d" onerror=alert(1)>', 'what is written is escaped (and safeTree still drops the rest when it is shown)');
  assert.equal(P.imgMap('<img alt="src=1" src="a.jpg" src="b.jpg">', (s) => s.toUpperCase()), '<img alt="src=1" src="A.JPG" src="b.jpg">', 'the first src is the one a browser reads');
  assert.equal(P.imgMap('<img src="a&amp;b.jpg">', (s) => { assert.equal(s, 'a&b.jpg'); return null; }), '<img src="a&amp;b.jpg">');
  // a path inside the zip
  const rp = P.relPath;
  assert.deepEqual([rp('files/x.jpg'), rp('./files/x.jpg'), rp('files\\x.jpg'), rp('files/DEMO%20BIG.jpg'), rp(' files/x.jpg?v=2#top '), rp('a/b/../c.png'), rp('x.jpg', 'layers/'), rp('../files/x.jpg', 'layers/'), rp('files/100%.jpg')],
    ['files/x.jpg', 'files/x.jpg', 'files/x.jpg', 'files/DEMO BIG.jpg', 'files/x.jpg', 'a/c.png', 'layers/x.jpg', 'files/x.jpg', 'files/100%.jpg']);
  for (const no of ['', null, 'http://p.example/x.jpg', 'https://p.example/x.jpg', 'HTTPS://p.example/x.jpg', 'data:image/png;base64,AAAA', 'javascript:alert(1)', 'java\nscript:alert(1)', 'blob:http://x/1', 'file:///C:/x.jpg', 'C:\\photos\\x.jpg', 'gimg:0123456789abcdef0123456789abcdef', '//p.example/x.jpg', '/etc/x.jpg', '\\\\server\\x.jpg', '../x.jpg', 'files/../../x.jpg', '%2e%2e/x.jpg'.replace(/%2e/g, '.'), 'x'.repeat(1025)])
    assert.equal(rp(no), '', String(no).slice(0, 30));
  assert.equal(rp('..%2Fx.jpg'), '', 'a climb written with %2F is still a climb');
  // the zip's files by a path: as written first, then whatever the case
  const list = [{ name: 'doc.kml', usize: 10 }, { name: 'files/DEMO-1.jpg', usize: 100 }, { name: 'Files/Demo-1.JPG', usize: 101 }, { name: 'files/DEMO 2.jpg', usize: 200 }, { name: 'files/big.jpg', usize: 9000 }, { name: 'files/notes.txt', usize: 5 }, { name: 'files/d.svg', usize: 5 }, { name: 'files/', usize: 0 }, { name: 'layers/more.kml', usize: 10 }, { name: 'layers/files/in.png', usize: 50 }, { name: 'top.webp', usize: 60 }];
  const ix = P.zipIndex(list); assert.equal(ix.find('files/DEMO-1.jpg').usize, 100); assert.equal(ix.find('Files/Demo-1.JPG').usize, 101); assert.equal(ix.find('FILES/demo-1.jpg').usize, 100); assert.equal(ix.find('files/nope.jpg'), null); assert.equal(ix.find(''), null); assert.equal(ix.find('files/'), null);
  // what the items ask of it
  const items = [{ id: 'f0_p1', type: 'pin', desc: '<img src="files/DEMO-1.jpg"/><img src="./FILES/demo%202.JPG"/><img src="files/nope.jpg"/><img src="files/big.jpg"/><img src="files/notes.txt"/><img src="files/d.svg"/><img src="http://p.example/a.jpg"/><img src="data:image/png;base64,AA"/>' },
    { id: 'f0_p2', type: 'pin', desc: '<img src="files/DEMO-1.jpg"/> again, and <img src="files/nope.jpg"/>' }, { id: 'f1_p1', type: 'pin', desc: '<img src="files/in.png"/><img src="top.webp"/><img src="../files/DEMO-1.jpg"/>' }, { id: 'f0_p3', type: 'pin', desc: 'no picture' }, { id: 'f0_f', type: 'folder' }];
  const pl = P.picPlan(items, list, { max: 8000, baseOf: (x) => (x.id.startsWith('f1_') ? 'layers/' : '') });
  assert.deepEqual(pl.want.map((e) => e.name), ['files/DEMO-1.jpg', 'files/DEMO 2.jpg', 'layers/files/in.png', 'top.webp']); assert.equal(pl.uses, 6);
  assert.deepEqual([pl.miss, pl.big, pl.odd], [['files/nope.jpg'], ['files/big.jpg'], ['files/notes.txt', 'files/d.svg']]);
  assert.equal(pl.find('files/DEMO-1.jpg', '').usize, 100); assert.equal(pl.find('top.webp', 'layers/').usize, 60, 'seen from its KML\'s folder, else from the zip\'s top'); assert.equal(pl.find('http://p.example/a.jpg', ''), null);
  assert.equal(P.picPlan(items, list, {}).big.length, 0, 'with no limit given: 8 MB');
  // a KML alone: no zip, every path is one it does not hold
  const alone = P.picPlan(items, null, {}); assert.deepEqual([alone.want, alone.miss.length, alone.big, alone.odd], [[], 8, [], []]);
});
test('(beta 7.57) Export KMZ writes the kept photos back: a description\'s keys written as the files of the KMZ, each photo under a name of its own, put in the zip as it is kept', async () => {
  // the src written for a file of the KMZ: what would end or change an address as %xx, read back by relPath to the same path
  assert.equal(P.picSrc('files/DEMO SITE 7.jpg'), 'files/DEMO%20SITE%207.jpg'); assert.equal(P.picSrc('files/100%#?.jpg'), 'files/100%25%23%3F.jpg');
  for (const f of ['files/DEMO SITE 7.jpg', 'files/100%#?.jpg', 'files/Ñiño & co.png', 'files/a+b=c.webp']) assert.equal(P.relPath(P.picSrc(f)), f, f);
  // a name of its own for each picture: the name its file had; the same name again (whatever the case) _2, _3; what a path cannot hold taken out
  const name = P.picNamer(new Set(['pin_e03131.png']));
  assert.deepEqual([name('DEMO-1.jpg', 'image/jpeg'), name('demo-1.JPG', 'image/jpeg'), name('DEMO-1.jpg', 'image/jpeg'), name('pin_e03131.png', 'image/png'), name('', 'image/png'), name(null, 'image/gif'), name('a/b\\c.jpg', 'image/jpeg'), name('x:y?.jpg', 'image/jpeg'), name('noext', 'image/webp'), name('..', 'image/jpeg')],
    ['DEMO-1.jpg', 'demo-1_2.JPG', 'DEMO-1_3.jpg', 'pin_e03131_2.png', 'picture.png', 'picture.gif', 'c.jpg', 'x_y_.jpg', 'noext.webp', 'picture.jpg']);
  // the KML: a kept picture's key becomes the file it is written to; one that is not kept stays as it was written; with no o.pics nothing changes
  const hA = '0123456789abcdef0123456789abcdef', hB = 'fedcba9876543210fedcba9876543210';
  const items = [{ id: 'g1', type: 'pin', name: 'DEMO P-1', parent: null, vis: true, desc: `<img src="gimg:${hA}" width="320"/><br/><img src="gimg:${hB}"/><img src="https://p.example/a.jpg"/>Existing`, data: [], lat: 7.1, lon: 125.6, icon: 'pin', color: '#e03131', size: 1, op: 1, label: true },
    { id: 'g2', type: 'pin', name: 'DEMO P-2', parent: null, vis: true, desc: 'no picture', data: [], lat: 7.2, lon: 125.6, icon: 'pin', color: '#e03131', size: 1, op: 1, label: true }];
  const kml = P.buildGlobeKml(items, { pics: (h) => (h === hA ? 'files/DEMO 1.jpg' : null) }), back = P.kmlRead(kml, {});
  assert.equal(back.items[0].desc, `<img src="files/DEMO%201.jpg" width="320"/><br/><img src="gimg:${hB}"/><img src="https://p.example/a.jpg"/>Existing`); assert.equal(back.items[1].desc, 'no picture');
  assert.ok(!kml.includes(hA), 'no key of a picture written into the KMZ is left in it');
  assert.equal(P.kmlRead(P.buildGlobeKml(items, {}), {}).items[0].desc, items[0].desc, 'with no o.pics: as it is (the KML shown as text for a copy)');
  // the zip: a kept photo (a Blob) put in as it is, stored, its CRC as kept (or worked out when none is given); read back byte for byte
  const jpg = new Uint8Array(3000); jpg.set([0xff, 0xd8, 0xff, 0xe0]); for (let i = 4; i < jpg.length; i++) jpg[i] = (i * 13) & 255;
  const pngB = new Uint8Array(500); pngB.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const z = await P.zipPack([{ name: 'doc.kml', pieces: P.kmlPieces(items, { pics: (h) => (h === hA ? 'files/DEMO 1.jpg' : null) }) }, { name: 'files/DEMO 1.jpg', blob: new Blob([jpg], { type: 'image/jpeg' }), crc: P.crc32(jpg) }, { name: 'files/b.png', blob: new Blob([pngB]) }]);
  assert.ok(z.parts.some((p) => p instanceof Blob), 'the photo is a part of the zip as it is kept, not read into memory');
  const u8 = new Uint8Array(await new Blob(z.parts).arrayBuffer()); assert.equal(u8.length, z.size);
  const dir = await P.zipDir(u8); assert.deepEqual(dir.map((e) => [e.name, e.method]), [['doc.kml', 8], ['files/DEMO 1.jpg', 0], ['files/b.png', 0]]);
  assert.deepEqual([...await P.zipRead(u8, dir[1])], [...jpg]); assert.deepEqual([...await P.zipRead(u8, dir[2])], [...pngB]);
  assert.deepEqual(P.zipList(u8).map((e) => e.name), ['doc.kml', 'files/DEMO 1.jpg', 'files/b.png'], 'and the zip is read by the app\'s other reader too');
  const read = P.kmlRead(new TextDecoder().decode(await P.zipRead(u8, dir[0])), {}); assert.equal(P.relPath(P.imgSrcs(read.items[0].desc)[0]), 'files/DEMO 1.jpg');
  // a plain zip holds 65,535 files: more is said (Export folder by folder), never a broken file
  await assert.rejects(P.zipPack(new Array(65536).fill(null).map((_, i) => ({ name: `f${i}`, data: 'x' }))), /toobig/);
});
test('(beta 7.57) a polygon\'s holes: every innerBoundaryIs ring read (a ring of fewer than 3 places is none), written back, read back the same; its area without them', () => {
  const ring = (r) => [...r, r[0]].map((p) => `${p[1]},${p[0]},0`).join(' ');
  const O = [[7.1, 125.6], [7.1, 125.603], [7.103, 125.603], [7.103, 125.6]], H1 = [[7.1005, 125.6005], [7.1005, 125.6013], [7.1013, 125.6013], [7.1013, 125.6005]], H2 = [[7.1018, 125.6018], [7.1018, 125.6024], [7.1024, 125.6024]];
  const kml = `<kml><Document><Placemark><name>DEMO LOT</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${ring(O)}</coordinates></LinearRing></outerBoundaryIs><innerBoundaryIs><LinearRing><coordinates>${ring(H1)}</coordinates></LinearRing><LinearRing><coordinates>${ring(H2)}</coordinates></LinearRing></innerBoundaryIs><innerBoundaryIs><LinearRing><coordinates>125.61,7.11,0 125.62,7.11,0</coordinates></LinearRing></innerBoundaryIs></Polygon></Placemark>
    <Placemark><name>DEMO PLAIN</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${ring(O)}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>`;
  const r = P.kmlRead(kml, {}), lot = r.items.find((x) => x.name === 'DEMO LOT'), plain = r.items.find((x) => x.name === 'DEMO PLAIN');
  assert.deepEqual(lot.pts, O); assert.deepEqual(lot.holes, [H1, H2], 'two rings in one innerBoundaryIs; a ring of 2 places is no hole'); assert.equal('holes' in plain, false, 'a polygon with no hole has none');
  const back = P.kmlRead(P.buildGlobeKml(r.items.map((x, i) => ({ ...x, id: `g${i + 1}`, parent: null, color: '#2f9e44', width: 2, fill: '#2f9e44', fop: 0.3 })), {}), {}).items;
  assert.deepEqual(back.find((x) => x.name === 'DEMO LOT').holes, [H1, H2]); assert.equal('holes' in back.find((x) => x.name === 'DEMO PLAIN'), false);
  const a = P.areaLL(O), aH = P.areaLL(O, [H1, H2]), h1 = P.areaLL(H1), h2 = P.areaLL(H2);
  assert.ok(Math.abs(aH - (a - h1 - h2)) / a < 0.002, `${aH} = ${a} − ${h1} − ${h2}`); assert.equal(P.areaLL(O, []), a); assert.equal(P.areaLL(O, undefined), a);
});
test('(beta 7.57) a pin\'s own icon: a picture of the file kept by its path; one on the internet counted (Google Earth\'s own excepted); what the items ask of the zip; written back', () => {
  const st = (id, href) => `<Style id="${id}"><IconStyle><Icon><href>${href}</href></Icon></IconStyle></Style>`;
  const kml = `<kml><Document>${st('a', 'files/own.png')}${st('b', 'http://maps.google.com/mapfiles/kml/pushpin/red-pushpin.png')}${st('c', 'https://icons.example/x.png')}${st('d', 'files/pin_1c7ed6.png')}${st('e', 'root://icons/palette-3.png')}
    <Placemark><name>A</name><styleUrl>#a</styleUrl><Point><coordinates>125.6,7.1,0</coordinates></Point></Placemark><Placemark><name>B</name><styleUrl>#b</styleUrl><Point><coordinates>125.6,7.1,0</coordinates></Point></Placemark>
    <Placemark><name>C</name><styleUrl>#c</styleUrl><Point><coordinates>125.6,7.1,0</coordinates></Point></Placemark><Placemark><name>D</name><styleUrl>#d</styleUrl><Point><coordinates>125.6,7.1,0</coordinates></Point></Placemark>
    <Placemark><name>E</name><styleUrl>#e</styleUrl><Point><coordinates>125.6,7.1,0</coordinates></Point></Placemark><Placemark><name>F</name><styleUrl>#a</styleUrl><Point><coordinates>125.6,7.1,0</coordinates></Point></Placemark></Document></kml>`;
  const r = P.kmlRead(kml, { icons: ['pin', 'tower'] }), by = (n) => r.items.find((x) => x.name === n);
  assert.equal(by('A').ih, 'files/own.png'); assert.equal(by('F').ih, 'files/own.png', 'a shared style: each pin');
  assert.equal(by('B').ih, undefined); assert.equal(by('B').icw, undefined); assert.equal(by('B').color, '#e03131', 'Google Earth\'s own pushpin: its colour, as before');
  assert.equal(by('C').icw, 1); assert.equal(by('C').ih, undefined); assert.equal(by('D').icon, 'pin'); assert.equal(by('D').color, '#1c7ed6'); assert.equal(by('D').ih, undefined, 'the Globe\'s own icon file: its icon and colour'); assert.equal(by('E').ih, undefined);
  const list = [{ name: 'doc.kml', usize: 10 }, { name: 'files/own.png', usize: 100 }, { name: 'files/photo.jpg', usize: 100 }];
  const items = [...r.items, { id: 'z', type: 'pin', desc: '<img src="files/photo.jpg"/><img src="files/own.png"/>' }, { id: 'y', type: 'pin', ih: 'files/none.png' }];
  const pl = P.picPlan(items, list, {});
  assert.deepEqual(pl.want.map((e) => e.name).sort(), ['files/own.png', 'files/photo.jpg']); assert.equal(pl.photos, 2, 'a picture that is both a photo and an icon is read once');
  assert.deepEqual([pl.ic.n, pl.ic.uses, pl.ic.miss, pl.ic.big, pl.ic.odd, pl.ic.web], [1, 2, ['files/none.png'], [], [], 1]);
  // written back: a pin with its own icon kept names that file, on its middle; one whose icon is not kept: the Globe's own, as before
  const h = '0123456789abcdef0123456789abcdef', pin = { id: 'g1', type: 'pin', name: 'DEMO OWN', parent: null, vis: true, desc: '', data: [], lat: 7.1, lon: 125.6, icon: 'tower', color: '#1c7ed6', size: 1, op: 1, label: true, ic: h };
  const k1 = P.buildGlobeKml([pin], { pics: (x) => (x === h ? 'files/DEMO own.png' : null), hot: () => [0.5, 0.045] }), k2 = P.buildGlobeKml([pin], { pics: () => null, hot: () => [0.5, 0.045] });
  assert.match(k1, /<Icon><href>files\/DEMO%20own\.png<\/href><\/Icon><hotSpot x="0\.5" y="0\.5"/); assert.match(k2, /<Icon><href>files\/tower_1c7ed6\.png<\/href><\/Icon><hotSpot x="0\.5" y="0\.045"/);
  assert.equal(P.kmlRead(k1, { icons: ['pin', 'tower'] }).items[0].ih, 'files/DEMO%20own.png'); assert.equal(P.relPath('files/DEMO%20own.png'), 'files/DEMO own.png');
});
test('(beta 7.57) what the Import cuts is marked to be said: a description over the limit, more than 200 fields of extended data (a placemark, a folder); the pictures that are no file of the zip, counted', () => {
  const rows = Array.from({ length: 205 }, (_, i) => `<Data name="F${i}"><value>${i}</value></Data>`).join('');
  const kml = `<kml><Document><name>DEMO</name><Folder><name>DEMO F</name><description>${'w'.repeat(30)}</description>
    <Placemark><name>DEMO A</name><description>${'d'.repeat(25)}</description><ExtendedData>${rows}</ExtendedData><Point><coordinates>125.6,7.1,0</coordinates></Point></Placemark>
    <Placemark><name>DEMO B</name><description>short</description><ExtendedData><Data name="k"><value>v</value></Data></ExtendedData><Point><coordinates>125.6,7.1,0</coordinates></Point></Placemark></Folder></Document></kml>`;
  const rd = P.kmlReader({ descMax: 20 }); rd.push(kml); const r = rd.end(), by = (n) => r.items.find((x) => x.name === n);
  assert.deepEqual([by('DEMO A').desc.length, by('DEMO A').cutD, by('DEMO A').data.length, by('DEMO A').cutR], [20, 1, 200, 1]);
  assert.deepEqual([by('DEMO B').cutD, by('DEMO B').cutR, by('DEMO F').desc.length, by('DEMO F').cutD], [undefined, undefined, 20, 1]);
  const items = [{ id: 'a', type: 'pin', desc: '<img src="https://p.example/a.jpg"/><img src="HTTP://p.example/a2.jpg"/><img src="https://p.example/a.jpg"/><img src="data:image/png;base64,AA"/><img src="file:///C:/x.jpg"/><img src="/abs.jpg"/><img src="../out.jpg"/><img src="files/in.jpg"/><img src="files/gone.jpg"/>' }];
  const pl = P.picPlan(items, [{ name: 'files/in.jpg', usize: 10 }], {});
  assert.deepEqual([pl.web, pl.out, pl.miss, pl.want.length], [2, 4, ['files/gone.jpg'], 1], 'the same address once');
  assert.deepEqual([P.picPlan(items, null, {}).web, P.picPlan(items, null, {}).out], [2, 4]);
});
test('(beta 7.57, C7) the Globe\'s backup: its files\' names; its head made and read back; what is not one (another kind, a later version) refused; a picture only by a hash of its own', () => {
  const h = '0123456789abcdef0123456789abcdef';
  assert.deepEqual([P.BAK_HEAD, P.BAK_PART, P.bakPart(0), P.bakPart(12), P.bakPic(h, 'image/jpeg'), P.bakPic(h, 'image/png'), P.bakPic(h, 'image/webp')], ['globe/globe.json', 1000, 'globe/items/0.json', 'globe/items/12.json', `globe/img/${h}.jpg`, `globe/img/${h}.png`, `globe/img/${h}.webp`]);
  const made = '2026-12-15T08:00:00.000Z', head = P.bakHead({ made, n: 3, sums: [123456789], seq: 9, cnt: { pin: 2, folder: 1 }, last: { pin: { icon: 'tower' } }, pics: [{ h, f: P.bakPic(h, 'image/png'), t: 'image/png', n: 'DEMO.png', s: 10, c: 5 }] });
  assert.deepEqual([head.kind, head.v, head.app], ['globe', 1, 'G-eSAA']);
  const r = P.bakRead(JSON.parse(JSON.stringify(head)));
  assert.deepEqual(r, { n: 3, sums: [123456789], seq: 9, cnt: { pin: 2, folder: 1 }, last: { pin: { icon: 'tower' } }, pics: [{ h, f: `globe/img/${h}.png`, n: 'DEMO.png' }], made });
  assert.equal(P.bakRead({ ...head, v: 2 }), null, 'a later version'); assert.equal(P.bakRead({ ...head, kind: 'project' }), null); assert.equal(P.bakRead(null), null); assert.equal(P.bakRead({ ...head, sums: 'x' }), null);
  const odd = P.bakRead({ ...head, made: 'not a date', pics: [{ h: 'gimg:x', f: 'globe/img/a.png' }, { h, f: '../x.png' }, { h, f: `globe/img/${h}.png` }, { h, f: `globe/img/${h}.png` }] });
  assert.deepEqual([odd.made, odd.pics.length], ['', 1], 'a picture: a hash of 32 hex, under globe/img/, once');
});
