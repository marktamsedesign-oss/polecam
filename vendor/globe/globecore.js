/* G-eSAA Globe (beta 7.51): the parts with no screen. The owner (7 Dec): "a new button on the app with a icon image of globe/earth … to create a table
   top high level plan in kmz format that will then pass on to the contract for survey": folders, pins, paths, polygons, each with a name, a look and
   extended data; a search box for a site or a lat/long; a path that follows the roads of the road packs on the device. Here: the geometry, the lat/long
   reader (as the owner's QGIS plugin Quick Find 1.12.0 reads one), the match ranking (the same plugin's), the road router (the behaviour of his Route
   Drawer 1.11.0, on the app's road data), the KML written and read, the KMZ (a zip) written and read, a CSV of places read, a folder's tick and shared
   look. Run by the page (window.GeGlobeCore) and by the tests (tests/globe.test.cjs: require). No coordinates or search text go to any log from here. */
(function (root, make) { const api = make(); if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GeGlobeCore = api; })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
/* ---- geometry: a flat sheet round a place (metres east and north of it), good for the few kilometres of a leg or an item ---- */
const MLAT = 110574, mLon = (lat) => 111320 * Math.cos(lat * Math.PI / 180);
/** The flat sheet round (lat0, lon0): en(lat, lon) → [E, N] in metres; ll([E, N]) → [lat, lon]. */
function sheet(lat0, lon0) { const k = mLon(lat0) || 1e-9; return { lat0, lon0, en: (lat, lon) => [(lon - lon0) * k, (lat - lat0) * MLAT], ll: (p) => [lat0 + p[1] / MLAT, lon0 + p[0] / k] }; }
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lineLen = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]); return s; };
const polyArea = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
/** [[lat, lon], …] on the flat sheet round its first point */
const enOf = (pts) => { if (!pts || !pts.length) return []; const S = sheet(pts[0][0], pts[0][1]); return pts.map((p) => S.en(p[0], p[1])); };
const lenLL = (pts) => lineLen(enOf(pts));
const areaLL = (pts) => polyArea(enOf(pts));
const fmtLen = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2)} km`);
const fmtArea = (a) => (a < 10000 ? `${Math.round(a).toLocaleString('en')} m²` : a < 1e6 ? `${(a / 10000).toFixed(2)} ha` : `${(a / 1e6).toFixed(2)} km²`);
const fmtLL = (lat, lon) => `${(+lat).toFixed(6)}, ${(+lon).toFixed(6)}`;

/* ---- a typed or pasted lat/long (ported from Quick Find 1.12.0, coords.py: parse_lat_lon) ---- */
const LL_NUM = '[-+]?\\d+(?:\\.\\d+)?';
const LL_URLS = [new RegExp(`!3d(${LL_NUM})!4d(${LL_NUM})`), new RegExp(`@(${LL_NUM}),(${LL_NUM})`), new RegExp(`[?&](?:q|query|ll)=(${LL_NUM}),\\s*(${LL_NUM})`)];
function llValue(nums) { // degrees from 1 to 3 numbers (d, d m, d m s)
  if (nums.length < 1 || nums.length > 3) return null;
  const p = nums.map(Number);
  for (let i = 1; i < p.length; i++) if (p[i] < 0 || p[i] >= 60) return null;
  if (p.length > 1 && nums[0].includes('.')) return null; // decimal degrees cannot have minutes after them
  let d = Math.abs(p[0]); for (let i = 1; i < p.length; i++) d += p[i] / Math.pow(60, i);
  return nums[0].startsWith('-') ? -d : d;
}
const llValid = (lat, lon) => lat != null && lon != null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
/** { lat, lon } in decimal degrees, or null when the text is not a coordinate (an ID, a name, or two plain numbers such as "12 15"). */
function parseLatLon(text0) {
  const text = String(text0 == null ? '' : text0).trim(); if (!text) return null;
  for (const re of LL_URLS) { const m = re.exec(text); if (m) { const lat = +m[1], lon = +m[2]; return llValid(lat, lon) ? { lat, lon } : null; } }
  const hasDeg = /[°º˚]/.test(text);
  const plain = text.toUpperCase().replace(/[°º˚'′’‘"″”“]/g, ' ').replace(/−/g, '-');
  if (/[^-+0-9.,;\sNSEW]/.test(plain)) return null; // other letters: an ID or a name
  const numsOf = (s) => s.match(new RegExp(LL_NUM, 'g')) || [];
  if (/[NSEW]/.test(plain)) { // with hemisphere letters: "7 07 09.4 N 125 37 41.2 E" or "N 7.1 E 125.6"
    const tokens = plain.match(new RegExp(`${LL_NUM}|[NSEW]`, 'g')) || [], groups = [], isL = (t) => /^[NSEW]$/.test(t);
    if (isL(tokens[0])) { for (const t of tokens) { if (isL(t)) groups.push([t, []]); else groups[groups.length - 1][1].push(t); } }
    else { let nums = []; for (const t of tokens) { if (isL(t)) { groups.push([t, nums]); nums = []; } else nums.push(t); } if (nums.length) return null; }
    if (groups.length !== 2) return null;
    const v = {};
    for (const [h, nums] of groups) { const val = llValue(nums); if (val == null) return null; v[h === 'N' || h === 'S' ? 'lat' : 'lon'] = h === 'S' || h === 'W' ? -Math.abs(val) : Math.abs(val); }
    if (!('lat' in v) || !('lon' in v)) return null;
    return llValid(v.lat, v.lon) ? { lat: v.lat, lon: v.lon } : null;
  }
  const halves = plain.trim().split(/\s*[,;]\s*/); let first, second, separated;
  if (halves.length === 2) { first = numsOf(halves[0]); second = numsOf(halves[1]); separated = true; }
  else { const n = numsOf(plain); if (![2, 4, 6].includes(n.length) || halves.length !== 1) return null; first = n.slice(0, n.length / 2); second = n.slice(n.length / 2); separated = false; }
  if (!(separated || hasDeg || [...first, ...second].some((n) => n.includes('.')))) return null; // "12 15": a search value
  const a = llValue(first), b = llValue(second); if (a == null || b == null) return null;
  const [lat, lon] = Math.abs(a) > 90 && Math.abs(b) <= 90 ? [b, a] : [a, b]; // swapped when the first can only be a longitude
  return llValid(lat, lon) ? { lat, lon } : null;
}

/* ---- how well a value matches what was typed (Quick Find 1.12.0, search.py: rank_text): 0 exact, 1 whole word, 2 partial, null none ---- */
const RANK_EXACT = 0, RANK_WORD = 1, RANK_PART = 2;
function rankText(q0, v0) {
  const q = String(q0).trim().toLowerCase(), v = String(v0).trim().toLowerCase();
  if (!q || !v.includes(q)) return null;
  if (v === q) return RANK_EXACT;
  const wc = (c) => !!c && /[\p{L}\p{N}]/u.test(c); // a letter or a digit (an underscore is not one)
  for (let i = v.indexOf(q); i >= 0; i = v.indexOf(q, i + 1)) if (!wc(v[i - 1]) && !wc(v[i + q.length])) return RANK_WORD;
  return RANK_PART;
}
/** The entries that match q, best first; partial ones only when nothing better exists. entries: [{ keys: [text…], … }] */
function rankAll(q, entries) {
  const out = [];
  entries.forEach((e, order) => { let best = null; for (const k of e.keys) { const r = rankText(q, k); if (r != null && (best == null || r < best)) best = r; } if (best != null) out.push({ e, rank: best, order }); });
  out.sort((a, b) => a.rank - b.rank || a.order - b.order);
  return out.length && out[0].rank < RANK_PART ? out.filter((m) => m.rank < RANK_PART) : out;
}

/* ---- a route along the roads (the behaviour of Route Drawer 1.11.0, road_router.py, on roads as [{ pts: [[E, N], …], cls }]) ---- */
const RT_MAX_ROADS = 50000, RT_MIN_MARGIN = 2000, RT_SNAP_N = 3, RT_SNAP_SLACK = 150, RT_REACH = 400, RT_JOIN = 1.5;
function rtNearOn(rd, q) { // the nearest point of one road to q: { i (its segment), t, P, d }
  let best = null;
  for (let i = 1; i < rd.pts.length; i++) {
    const a = rd.pts[i - 1], b = rd.pts[i], vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy; if (L2 < 1e-9) continue;
    const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / L2)), P = [a[0] + vx * t, a[1] + vy * t], d = dist(P, q);
    if (!best || d < best.d - 1e-9) best = { i, t, P, d };
  }
  return best;
}
/** The roads a tap may join: the nearest, and up to two more within 150 m of it (an isolated scrap of road next to the tap does not block the route). */
function rtCandidates(roads, q) {
  const found = []; roads.forEach((rd, r) => { const n = rtNearOn(rd, q); if (n) found.push({ r, ...n }); });
  if (!found.length) return [];
  found.sort((a, b) => a.d - b.d);
  return found.slice(0, 8).filter((f) => f.d <= found[0].d + RT_SNAP_SLACK).slice(0, RT_SNAP_N);
}
function rtHeapPush(H, d, k) { let i = H.length; H.push([d, k]); while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }
function rtHeapPop(H) {
  const top = H[0], last = H.pop();
  if (H.length) { H[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } }
  return top;
}
/** The roads' ends that stop on another road with no point of that road there (a road pack whose roads were thinned): where each joins it.
    Only an end within join metres of the other road, and not already on one of its points: [{ r, i, t, P }] (cuts of the road joined). */
function rtEndJoins(roads, join) {
  if (!(join > 0)) return [];
  const cell = 40, grid = new Map(), key = (x, y) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`, out = [];
  roads.forEach((rd, r) => { for (let i = 1; i < rd.pts.length; i++) { const a = rd.pts[i - 1], b = rd.pts[i], n = Math.max(1, Math.ceil(dist(a, b) / cell)), seen = new Set();
    for (let k = 0; k <= n; k++) { const kk = key(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); if (seen.has(kk)) continue; seen.add(kk); let g = grid.get(kk); if (!g) grid.set(kk, g = []); g.push([r, i]); } } });
  roads.forEach((rd, r) => { for (const e of [rd.pts[0], rd.pts[rd.pts.length - 1]]) {
    const cx = Math.floor(e[0] / cell), cy = Math.floor(e[1] / cell); let best = null;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const [r2, i] of grid.get(`${cx + dx},${cy + dy}`) || []) {
      if (r2 === r) continue; const a = roads[r2].pts[i - 1], b = roads[r2].pts[i], vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy; if (L2 < 1e-9) continue;
      const t = Math.max(0, Math.min(1, ((e[0] - a[0]) * vx + (e[1] - a[1]) * vy) / L2)), P = [a[0] + vx * t, a[1] + vy * t], d = dist(P, e);
      if (d <= join && (!best || d < best.d)) best = { r: r2, i, t, P, d, e };
    }
    if (!best) continue; const A = roads[best.r].pts[best.i - 1], B = roads[best.r].pts[best.i], atA = dist(best.P, A) <= 0.005, atB = dist(best.P, B) <= 0.005;
    if (!atA && !atB) out.push(best); // (inside one of its segments: that segment is cut there)
    else if (best.d > 0.005) out.push({ ...best, at: atA ? A : B }); // (beside one of its points: joined to that point; on it: they join as they are)
  } });
  return out;
}
/** From a to b ([E, N]) along the roads: { pts, len, gap, fa, fb (which candidate road each tap joined: 0 the nearest), nodes, roads, joined } or { error }.
    error: 'noroad' (no road within reach of a tap), 'nojoin' (the roads do not join the taps), 'toomany' (more than 50,000 roads round the leg).
    o.join: an end of a road within this many metres of another road joins it (1.5; 0: only where their points match, to 1 cm). */
function rtRoute(roads0, a, b, o) {
  o = o || {}; const maxRoads = o.maxRoads || RT_MAX_ROADS, reach = o.reach == null ? RT_REACH : o.reach, join = o.join == null ? RT_JOIN : +o.join;
  const gap = dist(a, b), m = Math.max(0.6 * gap, RT_MIN_MARGIN); // (Route Drawer: the roads round the leg, 0.6 × the gap, at least about 2 km)
  const lo = [Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m], hi = [Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m];
  const roads = (roads0 || []).filter((rd) => {
    if (!rd || !Array.isArray(rd.pts) || rd.pts.length < 2 || rd.cls === 'path') return false; // (footpaths are not followed)
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of rd.pts) { if (p[0] < x0) x0 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[0] > x1) x1 = p[0]; if (p[1] > y1) y1 = p[1]; }
    return !(x1 < lo[0] || x0 > hi[0] || y1 < lo[1] || y0 > hi[1]);
  });
  if (roads.length > maxRoads) return { error: 'toomany', n: roads.length, gap };
  const ca = rtCandidates(roads, a), cb = rtCandidates(roads, b);
  if (!ca.length || !cb.length || ca[0].d > reach || cb[0].d > reach) return { error: 'noroad', gap };
  const K = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`, id = new Map(), xy = [], adj = []; // (roads join where their points match, to 1 cm)
  const node = (p) => { const k = K(p); let n = id.get(k); if (n == null) { n = xy.length; id.set(k, n); xy.push(p); adj.push([]); } return n; };
  const edge = (u, v, w0) => { if (u === v) return; const w = w0 == null ? dist(xy[u], xy[v]) : w0; adj[u].push([v, w]); adj[v].push([u, w]); };
  const ends = rtEndJoins(roads, join), cuts = [...ca, ...cb, ...ends.filter((c) => !c.at)], by = new Map();
  for (const c of cuts) { const k = `${c.r}:${c.i}`; let g = by.get(k); if (!g) by.set(k, g = []); g.push(c); }
  roads.forEach((rd, r) => { for (let i = 1; i < rd.pts.length; i++) {
    const A = node(rd.pts[i - 1]), B = node(rd.pts[i]), on = (by.get(`${r}:${i}`) || []).slice().sort((u, v) => u.t - v.t); // (a tap's road point, or a road's end on it, splits its segment)
    let prev = A; for (const c of on) { const k = node(c.P); edge(prev, k); prev = k; } edge(prev, B);
  } });
  for (const c of ends) edge(node(c.e), node(c.at || c.P)); // (the end joined to the road it stops on)
  const tree = (s) => { // Dijkstra from s, with a binary heap
    const dd = new Float64Array(xy.length).fill(Infinity), from = new Int32Array(xy.length).fill(-1), H = []; dd[s] = 0; rtHeapPush(H, 0, s);
    while (H.length) { const [d, u] = rtHeapPop(H); if (d > dd[u]) continue; for (const [v, w] of adj[u]) if (d + w < dd[v]) { dd[v] = d + w; from[v] = u; rtHeapPush(H, dd[v], v); } }
    return { dd, from };
  };
  const pairs = []; for (let i = 0; i < ca.length; i++) for (let j = 0; j < cb.length; j++) pairs.push([i, j]);
  pairs.sort((p, q) => (p[0] + p[1]) - (q[0] + q[1]) || p[0] - q[0]); // (the roads nearest the taps first; farther ones only if those do not join)
  const trees = new Map();
  for (const [i, j] of pairs) {
    const s = id.get(K(ca[i].P)), g = id.get(K(cb[j].P)); let T = trees.get(s); if (!T) { T = tree(s); trees.set(s, T); }
    if (!(T.dd[g] < Infinity)) continue;
    const way = []; for (let k = g; k >= 0; k = T.from[k]) way.unshift(xy[k]);
    const pts = []; for (const p of [a, ...way, b]) if (!pts.length || dist(pts[pts.length - 1], p) > 0.01) pts.push(p);
    return { pts, len: lineLen(pts), gap, fa: i, fb: j, da: ca[i].d, db: cb[j].d, nodes: xy.length, roads: roads.length, joined: ends.length };
  }
  return { error: 'nojoin', gap };
}
/** A road way much longer than the straight line (the existing cable's own rule: more than 2 × the gap + 60 m). The planned route keeps the roads and says so. */
const rtLongWay = (len, gap) => len > Math.max(2 * gap + 60, 1);
/** The box of roads a leg from a to b ([lat, lon]) needs: [south, west, north, east] (0.6 × the gap round it, at least 2 km; more: metres added, so the next legs find theirs read already). */
function rtBox(a, b, more) {
  const S = sheet((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), A = S.en(a[0], a[1]), B = S.en(b[0], b[1]), m = Math.max(0.6 * dist(A, B), RT_MIN_MARGIN) + (+more || 0);
  const sw = S.ll([Math.min(A[0], B[0]) - m, Math.min(A[1], B[1]) - m]), ne = S.ll([Math.max(A[0], B[0]) + m, Math.max(A[1], B[1]) + m]);
  return [sw[0], sw[1], ne[0], ne[1]];
}
const boxIn = (inner, outer) => !!outer && inner[0] >= outer[0] && inner[1] >= outer[1] && inner[2] <= outer[2] && inner[3] <= outer[3];
/** The same, on the app's roads ([{ coords: [[lat, lon], …], cls: 'OSM_ROAD_MAJOR' | 'OSM_ROAD_MINOR' | 'OSM_ROAD_PATH' }], as a road pack gives them),
    from a to b as [lat, lon]: the result's pts as [lat, lon]. Footpaths and tracks (OSM_ROAD_PATH) are not followed, as an existing cable's route. */
function rtRouteLL(roadsLL, a, b, o) {
  const S = sheet((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), roads = [];
  for (const r of roadsLL || []) { const c = r && (r.coords || r.pts); if (!Array.isArray(c) || c.length < 2) continue; roads.push({ cls: r.cls === 'OSM_ROAD_PATH' || r.cls === 'path' ? 'path' : 'road', pts: c.map((q) => S.en(q[0], q[1])) }); }
  const R = rtRoute(roads, S.en(a[0], a[1]), S.en(b[0], b[1]), o);
  if (R.pts) { R.pts = R.pts.map(S.ll); R.pts[0] = [a[0], a[1]]; R.pts[R.pts.length - 1] = [b[0], b[1]]; }
  return R;
}

/* ---- the KML of the Globe's layers ---- */
const xmlEsc = (s) => String(s == null ? '' : s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
/** '#rrggbb' and how solid (0 to 1) → KML's aabbggrr */
function kmlColor(hex, op) {
  const h = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '') || [0, 'ff', 'ff', 'ff'];
  const a = Math.max(0, Math.min(255, Math.round((op == null ? 1 : op) * 255))).toString(16).padStart(2, '0');
  return (a + h[3] + h[2] + h[1]).toLowerCase();
}
const kmlIconFile = (it) => `files/${it.icon}_${String(it.color).replace('#', '').toLowerCase()}.png`;
/** items: the Globe's list (folders, pins, lines, polygons; parent: its folder's id). icons: false leaves the pin images out (Google Earth's own pin, tinted). */
function buildGlobeKml(items, o) {
  o = o || {}; const out = [], kids = (pid) => items.filter((x) => (x.parent || null) === (pid || null)), ind = (d) => '  '.repeat(d);
  const coords = (pts) => pts.map((p) => `${(+p[1]).toFixed(7)},${(+p[0]).toFixed(7)},0`).join(' ');
  const data = (it, d) => { const rows = (it.data || []).filter((r) => String(r.k || '').trim()); if (!rows.length) return; out.push(`${ind(d)}<ExtendedData>`); for (const r of rows) out.push(`${ind(d + 1)}<Data name="${xmlEsc(String(r.k).trim())}"><value>${xmlEsc(r.v)}</value></Data>`); out.push(`${ind(d)}</ExtendedData>`); };
  const head = (it, d) => { out.push(`${ind(d)}<name>${xmlEsc(it.name)}</name>`); if (it.vis === false) out.push(`${ind(d)}<visibility>0</visibility>`); if (it.type === 'folder') out.push(`${ind(d)}<open>${it.open === false ? 0 : 1}</open>`); if (String(it.desc || '').trim()) out.push(`${ind(d)}<description>${xmlEsc(it.desc)}</description>`); };
  const lcol = (it) => (it.lcol ? `<color>${kmlColor(it.lcol, 1)}</color>` : ''); // (the name's colour: left to Google Earth's own when none was chosen)
  const emit = (it, d) => {
    if (it.type === 'folder') { out.push(`${ind(d)}<Folder>`); head(it, d + 1); walk(it.id, d + 1); out.push(`${ind(d)}</Folder>`); return; }
    out.push(`${ind(d)}<Placemark>`); head(it, d + 1);
    out.push(`${ind(d + 1)}<Style>`);
    if (it.type === 'pin') {
      const img = o.icons !== false, hot = o.hot ? o.hot(it.icon) : [0.5, 0.5];
      out.push(`${ind(d + 2)}<IconStyle><color>${img ? kmlColor('#ffffff', it.op) : kmlColor(it.color, it.op)}</color><scale>${(+it.size || 1).toFixed(2)}</scale>${img ? `<Icon><href>${xmlEsc(kmlIconFile(it))}</href></Icon><hotSpot x="${hot[0]}" y="${hot[1]}" xunits="fraction" yunits="fraction"/>` : ''}</IconStyle>`);
      out.push(`${ind(d + 2)}<LabelStyle>${lcol(it)}<scale>${it.label === false ? 0 : 0.9}</scale></LabelStyle>`);
    } else {
      out.push(`${ind(d + 2)}<LineStyle><color>${kmlColor(it.color, it.type === 'poly' ? 1 : it.op)}</color><width>${+it.width || 2}</width></LineStyle>`);
      if (it.type === 'poly') out.push(`${ind(d + 2)}<PolyStyle><color>${kmlColor(it.fill, it.fop)}</color><fill>1</fill><outline>1</outline></PolyStyle>`);
      if (it.lcol) out.push(`${ind(d + 2)}<LabelStyle>${lcol(it)}</LabelStyle>`);
    }
    out.push(`${ind(d + 1)}</Style>`); data(it, d + 1);
    if (it.type === 'pin') out.push(`${ind(d + 1)}<Point><coordinates>${(+it.lon).toFixed(7)},${(+it.lat).toFixed(7)},0</coordinates></Point>`);
    else if (it.type === 'line') out.push(`${ind(d + 1)}<LineString><tessellate>1</tessellate><coordinates>${coords(it.pts)}</coordinates></LineString>`);
    else out.push(`${ind(d + 1)}<Polygon><tessellate>1</tessellate><outerBoundaryIs><LinearRing><coordinates>${coords([...it.pts, it.pts[0]])}</coordinates></LinearRing></outerBoundaryIs></Polygon>`);
    out.push(`${ind(d)}</Placemark>`);
  };
  const walk = (pid, d) => { for (const it of kids(pid)) emit(it, d); };
  const root = o.root != null ? items.find((x) => x.id === o.root) : null; // one folder only: the folder and what is in it
  if (root) emit(root, 2); else walk(null, 2);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2">\n  <Document>\n    <name>${xmlEsc(o.name || 'Table-top plan')}</name>\n    <open>1</open>\n${out.join('\n')}\n  </Document>\n</kml>\n`;
}

/* ---- a KMZ is a zip: doc.kml first, then its files (stored, not packed: small) ---- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function utf8(s) { return new TextEncoder().encode(s); }
/** files: [{ name, data: Uint8Array | string }] → the zip's bytes */
function makeZip(files) {
  const parts = [], cen = []; let off = 0;
  const u16 = (v) => [v & 255, (v >>> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  for (const f of files) {
    const name = utf8(f.name), data = typeof f.data === 'string' ? utf8(f.data) : f.data, crc = crc32(data);
    const head = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)]);
    parts.push(head, name, data);
    cen.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), name);
    off += head.length + name.length + data.length;
  }
  const cenLen = cen.reduce((s, p) => s + p.length, 0);
  const end = new Uint8Array([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cenLen), ...u32(off), ...u16(0)]);
  const all = [...parts, ...cen, end], out = new Uint8Array(all.reduce((s, p) => s + p.length, 0)); let o = 0; for (const p of all) { out.set(p, o); o += p.length; }
  return out;
}

/* ---- reading a file in: a zip's files, a small XML reader (enough for KML), KML → the Globe's items, CSV → pins ---- */
const ZIP_MAX = 40 * 1024 * 1024;
/** The files a zip lists (its central directory): [{ name, method, csize, usize, lho, enc }] */
function zipList(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let e = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 22 - 65535); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('notzip');
  const n = dv.getUint16(e + 10, true), out = []; let p = dv.getUint32(e + 16, true);
  for (let k = 0; k < n && p + 46 <= u8.length; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    out.push({ name: new TextDecoder('utf-8').decode(u8.subarray(p + 46, p + 46 + nl)), method: dv.getUint16(p + 10, true), csize: dv.getUint32(p + 20, true), usize: dv.getUint32(p + 24, true), lho: dv.getUint32(p + 42, true), enc: !!(dv.getUint16(p + 8, true) & 1) });
    p += 46 + nl + xl + cl;
  }
  return out;
}
/** One file of a zip, unpacked (stored, or deflate through the browser's own unpacker). */
async function zipRead(u8, en) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (en.enc) throw new Error('password');
  if (en.lho + 30 > u8.length || dv.getUint32(en.lho, true) !== 0x04034b50) throw new Error('notzip');
  const off = en.lho + 30 + dv.getUint16(en.lho + 26, true) + dv.getUint16(en.lho + 28, true), raw = u8.subarray(off, off + en.csize);
  if (en.method === 0) return raw;
  if (en.method !== 8) throw new Error('packing');
  if (typeof DecompressionStream === 'undefined') throw new Error('nounpack');
  const rd = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > ZIP_MAX) { try { rd.cancel(); } catch (e) { /* stopped */ } throw new Error('toobig'); } parts.push(value); }
  const out = new Uint8Array(n); let o = 0; for (const q of parts) { out.set(q, o); o += q.length; }
  return out;
}
/** The KMLs inside a KMZ, doc.kml first (as the app's Reference KMZ reads them): [{ name, text }] */
async function kmzKmls(u8) {
  const list = zipList(u8).filter((e) => /\.kml$/i.test(e.name) && !/(^|\/)(__MACOSX\/|\._)/.test(e.name));
  if (!list.length) throw new Error('nokml');
  list.sort((a, b) => (/(^|\/)doc\.kml$/i.test(b.name) - /(^|\/)doc\.kml$/i.test(a.name)) || a.name.localeCompare(b.name));
  const out = []; for (const e of list.slice(0, 20)) out.push({ name: e.name, text: new TextDecoder('utf-8').decode(await zipRead(u8, e)).replace(/^﻿/, '') });
  return out;
}
const XML_ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const xmlUn = (s) => String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => { if (e[0] === '#') { const c = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : ''; } const v = XML_ENT[e.toLowerCase()]; return v != null ? v : m; });
/** XML text → a tree of { tag (its prefix dropped), at: { its attributes }, kids, text }. It does not stop at a mistake in the file: it reads on. */
function xmlParse(text) {
  const root = { tag: '', at: {}, kids: [], text: '' }, st = [root];
  const re = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<![^>]*>|<\/\s*([^\s>]+)\s*>|<([^\s>\/!?]+)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*(\/?)>|([^<]+)|</g;
  let m;
  while ((m = re.exec(text))) {
    const cur = st[st.length - 1];
    if (m[1] != null) cur.text += m[1];
    else if (m[2] != null) { const t = m[2].replace(/^.*:/, ''); for (let i = st.length - 1; i > 0; i--) if (st[i].tag === t) { st.length = i; break; } }
    else if (m[3] != null) {
      const n = { tag: m[3].replace(/^.*:/, ''), at: {}, kids: [], text: '' }, ar = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g; let a;
      while ((a = ar.exec(m[4] || ''))) n.at[a[1].replace(/^.*:/, '')] = xmlUn(a[2] != null ? a[2] : a[3]);
      cur.kids.push(n); if (!m[5] && st.length < 200) st.push(n);
    } else if (m[6] != null) cur.text += xmlUn(m[6]);
  }
  return root;
}
/** KML's aabbggrr → { hex: '#rrggbb', op: 0 to 1 } */
function kmlColorRead(s) { const m = /^\s*#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})\s*$/i.exec(s || ''); return m ? { hex: `#${m[4]}${m[3]}${m[2]}`.toLowerCase(), op: parseInt(m[1], 16) / 255 } : null; }
const KML_GE = [['ylw', '#f2b705'], ['yellow', '#f2b705'], ['red', '#e03131'], ['blu', '#1c7ed6'], ['grn', '#2f9e44'], ['green', '#2f9e44'], ['purple', '#ae3ec9'], ['pink', '#e6007e'], ['orange', '#e8590c'], ['wht', '#ffffff'], ['white', '#ffffff']]; // Google Earth's own pushpins, by the name of their image
/** KML text → { name (the document's), items (folders, pins, lines, polygons; ids k1…, parent: its folder's id or null), skipped, more }.
    o.icons: the icon ids the Globe knows (a KMZ the Globe wrote gets its icons back); o.max: no more items than this; o.pre: put before each id. */
function kmlRead(text, o) {
  o = o || {}; const max = o.max == null ? 5000 : o.max, known = o.icons || [], pre = o.pre || '';
  const root = xmlParse(text), items = [], st = { skipped: 0, more: false }; let seq = 0;
  const kid = (n, t) => n.kids.find((k) => k.tag === t), all = (n, t) => n.kids.filter((k) => k.tag === t), tx = (n, t) => { const k = kid(n, t); return k ? k.text.trim() : ''; };
  const num = (s, d, lo, hi) => { const v = parseFloat(s); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
  const styles = new Map(), maps = new Map(); // the styles kept apart from the items: Style id; StyleMap id → its "normal" one
  const styleOf = (n) => { const S = {}, put = (k, v) => { if (v !== '') S[k] = v; };
    for (const k of n.kids) {
      if (k.tag === 'IconStyle') { put('ic', tx(k, 'color')); put('is', tx(k, 'scale')); const I = kid(k, 'Icon'); put('ih', I ? tx(I, 'href') : ''); }
      else if (k.tag === 'LabelStyle') { put('lc', tx(k, 'color')); put('ls', tx(k, 'scale')); }
      else if (k.tag === 'LineStyle') { put('nc', tx(k, 'color')); put('nw', tx(k, 'width')); }
      else if (k.tag === 'PolyStyle') { put('pc', tx(k, 'color')); put('pf', tx(k, 'fill')); }
    } return S; };
  const scan = (n) => { for (const k of n.kids) {
    if (k.tag === 'Style' && k.at.id) styles.set(k.at.id, styleOf(k));
    else if (k.tag === 'StyleMap' && k.at.id) { const pr = all(k, 'Pair').find((q) => tx(q, 'key') === 'normal') || kid(k, 'Pair'); if (pr) maps.set(k.at.id, { url: tx(pr, 'styleUrl'), st: kid(pr, 'Style') ? styleOf(kid(pr, 'Style')) : null }); }
    if (k.kids.length) scan(k); } };
  const byUrl = (u, depth) => { const id = String(u || '').trim().replace(/^.*#/, ''); if (!id || depth > 4) return {}; if (styles.has(id)) return styles.get(id); const mp = maps.get(id); return mp ? { ...byUrl(mp.url, depth + 1), ...(mp.st || {}) } : {}; };
  const styleFor = (pm) => ({ ...byUrl(tx(pm, 'styleUrl'), 0), ...(kid(pm, 'Style') ? styleOf(kid(pm, 'Style')) : {}) });
  const coords = (s) => { const out = []; for (const t of String(s || '').trim().split(/\s+/)) { const q = t.split(','), lon = parseFloat(q[0]), lat = parseFloat(q[1]); if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) out.push([lat, lon]); } return out; };
  const dataOf = (pm) => { const rows = [], X = kid(pm, 'ExtendedData'); if (!X) return rows;
    for (const d of all(X, 'Data')) rows.push({ k: String(d.at.name || tx(d, 'displayName') || '').trim(), v: tx(d, 'value') });
    for (const sd of all(X, 'SchemaData')) for (const d of all(sd, 'SimpleData')) rows.push({ k: String(d.at.name || '').trim(), v: d.text.trim() });
    return rows.filter((r) => r.k).slice(0, 200); };
  const lbl = (S, o3) => { const c = kmlColorRead(S.lc); if (c) o3.lcol = c.hex; return o3; };
  const pinLook = (S) => { const c = kmlColorRead(S.ic), own = /(?:^|\/)([a-z]+)_([0-9a-f]{6})\.png$/i.exec(S.ih || ''); let icon = 'pin', color = '#e03131';
    if (own && known.includes(own[1].toLowerCase())) { icon = own[1].toLowerCase(); color = `#${own[2].toLowerCase()}`; }
    else { const ge = KML_GE.find((g) => String(S.ih || '').toLowerCase().includes(g[0])); if (c && c.hex !== '#ffffff') color = c.hex; else if (ge) color = ge[1]; }
    return lbl(S, { icon, color, size: num(S.is, 1, 0.6, 2.4), op: c ? Math.max(0.1, c.op) : 1, label: !(S.ls != null && parseFloat(S.ls) === 0) }); };
  const lineLook = (S) => { const c = kmlColorRead(S.nc); return lbl(S, { color: c ? c.hex : '#e8590c', op: c ? Math.max(0.1, c.op) : 1, width: Math.round(num(S.nw, 3, 1, 14)) }); };
  const polyLook = (S) => { const c = kmlColorRead(S.nc), f = kmlColorRead(S.pc); return lbl(S, { color: c ? c.hex : '#2f9e44', width: Math.round(num(S.nw, 2, 1, 14)), fill: f ? f.hex : c ? c.hex : '#2f9e44', fop: S.pf === '0' ? 0 : f ? f.op : 0.3 }); };
  const add = (o2) => { if (items.length >= max) { st.more = true; return null; } const it = { id: `${pre}k${++seq}`, vis: true, desc: '', data: [], ...o2 }; items.push(it); return it; };
  const geoms = (n, out) => { for (const k of n.kids) { if (k.tag === 'MultiGeometry') geoms(k, out); else if (k.tag === 'Point' || k.tag === 'LineString' || k.tag === 'LinearRing' || k.tag === 'Polygon') out.push(k); else if (k.tag === 'Track' || k.tag === 'MultiTrack' || k.tag === 'Model') st.skipped++; } return out; };
  const feature = (n, parent) => {
    if (n.tag !== 'Folder' && n.tag !== 'Document' && n.tag !== 'Placemark') { if (n.tag === 'NetworkLink' || n.tag === 'GroundOverlay' || n.tag === 'ScreenOverlay' || n.tag === 'PhotoOverlay' || n.tag === 'Tour') st.skipped++; return; }
    const name = tx(n, 'name'), vis = tx(n, 'visibility') !== '0', D0 = kid(n, 'description'), desc = D0 ? D0.text.trim() : '';
    if (n.tag !== 'Placemark') { const f = add({ type: 'folder', name: name || (n.tag === 'Document' ? 'Document' : 'Folder'), parent, open: tx(n, 'open') === '1', vis, desc }); if (f) for (const k of n.kids) feature(k, f.id); return; }
    const G0 = geoms(n, []), S = styleFor(n), data = dataOf(n); if (!G0.length) { st.skipped++; return; }
    G0.forEach((g, i) => { const base = { name: (name || 'Untitled') + (G0.length > 1 ? ` (${i + 1})` : ''), parent, vis, desc, data: data.map((r) => ({ ...r })) };
      if (g.tag === 'Point') { const c = coords(tx(g, 'coordinates'))[0]; if (!c) { st.skipped++; return; } add({ type: 'pin', ...base, lat: c[0], lon: c[1], ...pinLook(S) }); return; }
      if (g.tag === 'Polygon') { const ob = kid(g, 'outerBoundaryIs'), lr = ob && kid(ob, 'LinearRing'), c = lr ? coords(tx(lr, 'coordinates')) : []; if (c.length > 1 && c[0][0] === c[c.length - 1][0] && c[0][1] === c[c.length - 1][1]) c.pop(); if (c.length < 3) { st.skipped++; return; } add({ type: 'poly', ...base, pts: c, ...polyLook(S) }); return; }
      const c = coords(tx(g, 'coordinates')); if (c.length < 2) { st.skipped++; return; } add({ type: 'line', ...base, pts: c, ...lineLook(S) }); });
  };
  const top = kid(root, 'kml') || root; scan(top);
  const tops = top.kids.filter((k) => k.tag === 'Document' || k.tag === 'Folder' || k.tag === 'Placemark'); let name = '';
  if (tops.length === 1 && tops[0].tag === 'Document') { name = tx(tops[0], 'name'); for (const k of tops[0].kids) feature(k, null); } else for (const k of tops) feature(k, null);
  return { name, items, skipped: st.skipped, more: st.more };
}
/** CSV text → its rows (as the app's parseCsv: quotes, and a comma, semicolon or tab between the cells, told from the first line). */
function csvParse(text) {
  const t = String(text || '').replace(/^﻿/, ''), first = t.split(/\r?\n/, 1)[0] || '';
  const counts = { ',': (first.match(/,/g) || []).length, ';': (first.match(/;/g) || []).length, '\t': (first.match(/\t/g) || []).length };
  const sep = Object.keys(counts).reduce((a, b) => (counts[b] > counts[a] ? b : a), ',');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}
const CSV_LAT = ['lat', 'latitude', 'y', 'latdd', 'latitudedd', 'ylat', 'latdeg'], CSV_LON = ['lon', 'long', 'lng', 'longitude', 'x', 'londd', 'longdd', 'longitudedd', 'xlong', 'xlon', 'londeg'];
const CSV_LL = ['latlong', 'latlon', 'latlng', 'coordinates', 'coordinate', 'coords', 'latitudelongitude', 'location', 'gps'], CSV_NAME = ['name', 'sitename', 'site', 'siteid', 'id', 'label', 'title', 'code'];
/** CSV text → { pins: [{ name, lat, lon, data }], skipped, more, cols: { name, lat, lon, ll } (the columns used), head } or { error: 'empty' | 'nocols' }.
    The first row names the columns (lat and long, or one column holding both); the other columns become each pin's extended data. */
function csvPins(text, o) {
  const rows = csvParse(text), max = (o && o.max) || 5000; if (!rows.length) return { error: 'empty', pins: [], skipped: 0 };
  const H = rows[0].map((h) => String(h).toLowerCase().replace(/[^a-z0-9]/g, '')), isNum = (c) => /^\s*[-+]?\d+(\.\d+)?\s*$/.test(String(c));
  const find = (list, pres) => { for (const n of list) { const i = H.indexOf(n); if (i >= 0) return i; } return pres ? H.findIndex((h) => pres.some((q) => h.startsWith(q))) : -1; };
  let iLat = find(CSV_LAT, ['lat']), iLon = find(CSV_LON, ['lon', 'lng']), iLL = iLat < 0 || iLon < 0 ? find(CSV_LL) : -1, head = true;
  if (iLL < 0 && (iLat < 0 || iLon < 0)) { // no row of names: two number columns side by side are taken as lat, long
    const r0 = rows[0]; let k = -1; for (let i = 0; i + 1 < r0.length; i++) if (isNum(r0[i]) && isNum(r0[i + 1]) && /\./.test(r0[i] + r0[i + 1])) { k = i; break; }
    if (k < 0) return { error: 'nocols', pins: [], skipped: 0, first: rows[0].map((c) => String(c).trim()).filter(Boolean).slice(0, 8) };
    head = false; iLat = k; iLon = k + 1;
  }
  const used = (i) => i === iLat || i === iLon || i === iLL;
  let iName = head ? find(CSV_NAME) : -1; if (iName < 0 || used(iName)) iName = rows[0].findIndex((c, i) => !used(i) && (head || !isNum(c)));
  const names = rows[0].map((h, i) => (head && String(h).trim()) || `Column ${i + 1}`), pins = []; let skipped = 0, more = false;
  for (let r = head ? 1 : 0; r < rows.length; r++) {
    const row = rows[r]; let p = null;
    if (iLL >= 0) p = parseLatLon(row[iLL] || '');
    else { const a = String(row[iLat] || '').trim(), b = String(row[iLon] || '').trim();
      if (isNum(a) && isNum(b)) { let lat = +a, lon = +b; if (Math.abs(lat) > 90 && Math.abs(lon) <= 90) [lat, lon] = [lon, lat]; if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat !== 0 || lon !== 0)) p = { lat, lon }; }
      else if (a && b) p = parseLatLon(`${a}, ${b}`); }
    if (!p) { skipped++; continue; }
    if (pins.length >= max) { more = true; break; }
    const data = []; row.forEach((c, i) => { if (!used(i) && i !== iName && String(c).trim() !== '') data.push({ k: names[i] || `Column ${i + 1}`, v: String(c).trim() }); });
    pins.push({ name: (iName >= 0 && String(row[iName] || '').trim()) || `Pin ${pins.length + 1}`, lat: p.lat, lon: p.lon, data });
  }
  const col = (i) => (i >= 0 ? names[i] : null);
  return { pins, skipped, more, head, cols: { name: col(iName), lat: col(iLat), lon: col(iLon), ll: col(iLL) } };
}

/* ---- the Layers list: an item's folders, a tick that goes down a folder, a folder's shared look ---- */
const kidsOf = (items, pid) => items.filter((x) => (x.parent || null) === (pid || null));
/** id and everything under it, the folder first */
function under(items, id) { const out = [], go = (k) => { const it = items.find((x) => x.id === k); if (!it) return; out.push(it); for (const c of kidsOf(items, k)) go(c.id); }; go(id); return out; }
/** A tick set (the owner, 11 Dec: "deselecting a folder should deselect all under it"): a folder's tick goes to everything under it, on or off; an item
    ticked on shows, so the folders it is in are ticked too (their other items stay as they are). Returns how many items changed. */
function setVis(items, id, on) {
  const it = items.find((x) => x.id === id); if (!it) return 0; let n = 0; const put = (x) => { if ((x.vis !== false) !== !!on) { x.vis = !!on; n++; } };
  for (const x of under(items, id)) put(x);
  if (on) for (let p = it.parent ? items.find((x) => x.id === it.parent) : null; p; p = p.parent ? items.find((x) => x.id === p.parent) : null) put(p);
  return n;
}
/** A folder's tick as shown: 'on' (it and all under it), 'off', or 'some' (on, with something under it off) */
function visState(items, id) { const it = items.find((x) => x.id === id); if (!it || it.vis === false) return 'off'; return under(items, id).some((x) => x.vis === false) ? 'some' : 'on'; }
const SHARE_KEYS = { pin: ['icon', 'color', 'size', 'op', 'label', 'lcol'], line: ['color', 'width', 'op', 'label', 'lcol'], poly: ['color', 'width', 'fill', 'fop', 'label', 'lcol'] };
/** A folder's shared look (the owner, 11 Dec: "allow folder selection to be edited (right clicked) and share the same style+icon", as Google Earth's
    "share style"): look { pin: { icon, color, size, op, label, lcol }, line: { color, width, op, … }, poly: { color, width, fill, fop, … } }, each part
    and each key optional, put on every pin, path and polygon under the folder (the folders inside it too). Returns how many items changed. */
function shareLook(items, fid, look) {
  let n = 0;
  for (const it of under(items, fid)) { const L = look && look[it.type], K = SHARE_KEYS[it.type]; if (!L || !K) continue; let ch = false;
    for (const k of K) if (Object.prototype.hasOwnProperty.call(L, k) && L[k] !== undefined && it[k] !== L[k]) { it[k] = L[k]; ch = true; }
    if (ch) n++; }
  return n;
}
/** What the items under a folder share already, for its editor: { pin: { n, icon, color, … }, line: {…}, poly: {…} }; a key they do not share: undefined */
function sharedOf(items, fid) {
  const out = {};
  for (const t of Object.keys(SHARE_KEYS)) { const L = under(items, fid).filter((x) => x.type === t), o = { n: L.length };
    for (const k of SHARE_KEYS[t]) { if (!L.length) continue; const v = L[0][k]; if (L.every((x) => x[k] === v)) o[k] = v; }
    out[t] = o; }
  return out;
}
const fileSafe = (t) => String(t).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'plan';

return { sheet, dist, lineLen, polyArea, enOf, lenLL, areaLL, fmtLen, fmtArea, fmtLL, parseLatLon, rankText, rankAll, RANK_EXACT, RANK_WORD, RANK_PART,
  rtRoute, rtRouteLL, rtBox, boxIn, rtLongWay, rtCandidates, rtEndJoins, RT_MAX_ROADS, RT_MIN_MARGIN, RT_REACH, RT_JOIN,
  xmlEsc, kmlColor, kmlIconFile, buildGlobeKml, crc32, makeZip, zipList, zipRead, kmzKmls, xmlParse, kmlColorRead, kmlRead, csvParse, csvPins,
  kidsOf, under, setVis, visState, shareLook, sharedOf, SHARE_KEYS, fileSafe };
});
