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
/** A polygon's area in m²; (beta 7.57, Globe holes) holes: its holes ([[lat, lon], …] each), taken off it, on the same sheet. */
const areaLL = (pts, holes) => { if (!holes || !holes.length || !pts || !pts.length) return polyArea(enOf(pts)); const S = sheet(pts[0][0], pts[0][1]), en = (r) => r.map((p) => S.en(p[0], p[1])); let a = polyArea(en(pts)); for (const h of holes) a -= polyArea(en(h)); return Math.max(0, a); };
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
/** items: the Globe's list (folders, pins, lines, polygons; parent: its folder's id). icons: false leaves the pin images out (Google Earth's own pin, tinted).
    (beta 7.57, Globe photos) o.pics(hash): the file of the KMZ a kept picture is written to ('files/DEMO-1.jpg'; null: not kept): a
    description's pictures are written with that path in place of the Globe's own key, which means nothing outside this computer; and a pin
    with its own icon (ic: the hash of a kept picture) has that file as its icon. */
function buildGlobeKml(items, o) { let s = ''; for (const p of kmlPieces(items, o)) s += p; return s; }
/** The same KML in pieces, one after the other ((beta 7.53) a plan of many thousands of items is written to its file piece by piece, never held as one text). */
function* kmlPieces(items, o) {
  o = o || {}; const ix = listIndex(items), kids = (pid) => ix.kids.get(pid || null) || [], ind = (d) => '  '.repeat(d); let out = [], cut = false;
  const coords = (pts) => pts.map((p) => `${(+p[1]).toFixed(7)},${(+p[0]).toFixed(7)},0`).join(' ');
  const data = (it, d) => { const rows = (it.data || []).filter((r) => String(r.k || '').trim()); if (!rows.length) return; out.push(`${ind(d)}<ExtendedData>`); for (const r of rows) out.push(`${ind(d + 1)}<Data name="${xmlEsc(String(r.k).trim())}"><value>${xmlEsc(r.v)}</value></Data>`); out.push(`${ind(d)}</ExtendedData>`); };
  const desc = (t) => (o.pics && t.length > 14 && t.indexOf('gimg:') >= 0 ? imgMap(t, (src) => { const h = picOf(src), f = h && o.pics(h); return f ? picSrc(f) : null; }) : t);
  const head = (it, d) => { out.push(`${ind(d)}<name>${xmlEsc(it.name)}</name>`); if (it.vis === false) out.push(`${ind(d)}<visibility>0</visibility>`); if (it.type === 'folder') out.push(`${ind(d)}<open>${it.open === false ? 0 : 1}</open>`); if (String(it.desc || '').trim()) out.push(`${ind(d)}<description>${xmlEsc(desc(String(it.desc)))}</description>`); };
  const lcol = (it) => (it.lcol ? `<color>${kmlColor(it.lcol, 1)}</color>` : ''); // (the name's colour: left to Google Earth's own when none was chosen)
  function* emit(it, d) {
    if (it.type === 'folder') { out.push(`${ind(d)}<Folder>`); head(it, d + 1); for (const k of kids(it.id)) yield* emit(k, d + 1); out.push(`${ind(d)}</Folder>`); return; }
    out.push(`${ind(d)}<Placemark>`); head(it, d + 1);
    out.push(`${ind(d + 1)}<Style>`);
    if (it.type === 'pin') {
      const own = it.ic && o.pics ? o.pics(it.ic) : null, img = o.icons !== false || !!own, hot = own ? [0.5, 0.5] : o.hot ? o.hot(it.icon) : [0.5, 0.5]; // ((beta 7.57, Globe icons) own: the file its own icon is written to)
      out.push(`${ind(d + 2)}<IconStyle><color>${img ? kmlColor('#ffffff', it.op) : kmlColor(it.color, it.op)}</color><scale>${(+it.size || 1).toFixed(2)}</scale>${img ? `<Icon><href>${xmlEsc(own ? picSrc(own) : kmlIconFile(it))}</href></Icon><hotSpot x="${hot[0]}" y="${hot[1]}" xunits="fraction" yunits="fraction"/>` : ''}</IconStyle>`);
      out.push(`${ind(d + 2)}<LabelStyle>${lcol(it)}<scale>${it.label === false ? 0 : 0.9}</scale></LabelStyle>`);
    } else {
      out.push(`${ind(d + 2)}<LineStyle><color>${kmlColor(it.color, it.type === 'poly' ? 1 : it.op)}</color><width>${+it.width || 2}</width></LineStyle>`);
      if (it.type === 'poly') out.push(`${ind(d + 2)}<PolyStyle><color>${kmlColor(it.fill, it.fop)}</color><fill>1</fill><outline>1</outline></PolyStyle>`);
      if (it.lcol) out.push(`${ind(d + 2)}<LabelStyle>${lcol(it)}</LabelStyle>`);
    }
    out.push(`${ind(d + 1)}</Style>`); data(it, d + 1);
    if (it.type === 'pin') out.push(`${ind(d + 1)}<Point><coordinates>${(+it.lon).toFixed(7)},${(+it.lat).toFixed(7)},0</coordinates></Point>`);
    else if (it.type === 'line') out.push(`${ind(d + 1)}<LineString><tessellate>1</tessellate><coordinates>${coords(it.pts)}</coordinates></LineString>`);
    else out.push(`${ind(d + 1)}<Polygon><tessellate>1</tessellate><outerBoundaryIs><LinearRing><coordinates>${coords([...it.pts, it.pts[0]])}</coordinates></LinearRing></outerBoundaryIs>${(it.holes || []).map((h) => `<innerBoundaryIs><LinearRing><coordinates>${coords([...h, h[0]])}</coordinates></LinearRing></innerBoundaryIs>`).join('')}</Polygon>`); // ((beta 7.57, Globe holes) and each hole)
    out.push(`${ind(d)}</Placemark>`);
    if (out.length >= 4000) { yield `${out.join('\n')}\n`; out = []; cut = true; }
  }
  yield `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2">\n  <Document>\n    <name>${xmlEsc(o.name || 'Table-top plan')}</name>\n    <open>1</open>\n`;
  const root = o.root != null ? ix.by.get(o.root) : null; // one folder only: the folder and what is in it
  if (root) yield* emit(root, 2); else for (const it of kids(null)) yield* emit(it, 2);
  yield `${out.length ? `${out.join('\n')}\n` : cut ? '' : '\n'}  </Document>\n</kml>\n`;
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
const crcAdd = (c, u8) => { for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return c; }; // (begin with 0xffffffff; at the end: (c ^ 0xffffffff) >>> 0)
/** (beta 7.53) A zip made piece by piece, its files packed (deflate) where the browser can: a large plan's KMZ is a fraction of its KML, and is never
    held as one block. files: [{ name, data: Uint8Array | string }, or { name, pieces: texts or bytes to go through with for…of }], in turn; pack: false
    on a file (or in o) stores it as it is (a PNG is packed already). (beta 7.57, Globe photos) Or { name, blob, crc }: a file kept on the
    computer (a photo) with its CRC known: put in as it is, stored, and not read into memory here (with no crc given it is read once for it).
    Returns { parts: [Uint8Array or Blob…] (the zip in order: new Blob(parts)), size }. A zip of the plain kind holds 4 GB and 65,535 files:
    more throws 'toobig' (the plan is then exported folder by folder). */
async function zipPack(files, o) {
  const parts = [], cen = []; let off = 0;
  const u16 = (v) => [v & 255, (v >>> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  const can = (!o || o.pack !== false) && typeof CompressionStream !== 'undefined';
  if (files.length > 0xffff) throw new Error('toobig');
  for (const f of files) {
    if (f.blob) {
      const name = utf8(f.name), usize = f.blob.size, crc = f.crc != null ? f.crc >>> 0 : crc32(new Uint8Array(await f.blob.arrayBuffer())); if (usize > 0xfffffffe || off > 0xfffffffe) throw new Error('toobig');
      const head = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(usize), ...u32(usize), ...u16(name.length), ...u16(0)]);
      parts.push(head, name, f.blob);
      cen.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(usize), ...u32(usize), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), name);
      off += head.length + name.length + usize; continue;
    }
    const name = utf8(f.name), src = f.pieces || [f.data], pack = can && f.pack !== false, body = []; let crc = 0xffffffff, usize = 0, csize = 0, wr = null, got = null;
    if (pack) { const cs = new CompressionStream('deflate-raw'), rd = cs.readable.getReader(); wr = cs.writable.getWriter();
      got = (async () => { for (;;) { const { done, value } = await rd.read(); if (done) break; body.push(value); csize += value.length; } })(); got.catch(() => {}); }
    for (const p of src) { const b = typeof p === 'string' ? utf8(p) : p; if (!b || !b.length) continue; crc = crcAdd(crc, b); usize += b.length; if (pack) await wr.write(b); else { body.push(b); csize += b.length; } }
    if (pack) { await wr.close(); await got; }
    crc = (crc ^ 0xffffffff) >>> 0; if (usize > 0xfffffffe || csize > 0xfffffffe || off > 0xfffffffe) throw new Error('toobig'); // (4 GB: a zip of the plain kind holds no more)
    const m = pack ? 8 : 0, head = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(m), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(csize), ...u32(usize), ...u16(name.length), ...u16(0)]);
    parts.push(head, name); for (const b of body) parts.push(b);
    cen.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(m), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(csize), ...u32(usize), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), name);
    off += head.length + name.length + csize;
  }
  const cenLen = cen.reduce((s, p) => s + p.length, 0);
  for (const c of cen) parts.push(c);
  parts.push(new Uint8Array([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cenLen), ...u32(off), ...u16(0)]));
  return { parts, size: off + cenLen + 22 };
}

/* ---- reading a file in: a zip's files, a small XML reader (enough for KML), KML → the Globe's items, CSV → pins ---- */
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
/* (beta 7.53) Read without a size limit (the owner, 11 Dec: "import error limit to 30mb. can you remove this limit? i am dealing with a large number of
   data"): a file given as a File / Blob is read in parts (its list from its end, then each KML as a stream through the browser's own unpacker), so
   neither the file nor the KML inside it is ever held whole. src: the zip's bytes (Uint8Array) or a File / Blob. */
const srcSize = (src) => (src instanceof Uint8Array ? src.length : src.size);
const srcGet = async (src, a, b) => (src instanceof Uint8Array ? src.subarray(Math.max(0, a), b) : new Uint8Array(await src.slice(Math.max(0, a), b).arrayBuffer()));
/** The files a zip lists, read from its end (zip64 too: a zip of 4 GB and more, or of more than 65,535 files): [{ name, method, csize, usize, lho, enc }] */
async function zipDir(src) {
  const size = srcSize(src), tail = await srcGet(src, size - (22 + 65535 + 20), size), tv = new DataView(tail.buffer, tail.byteOffset, tail.byteLength); let e = -1;
  for (let i = tail.length - 22; i >= 0; i--) if (tv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('notzip');
  const u64 = (dv, p) => dv.getUint32(p, true) + dv.getUint32(p + 4, true) * 4294967296;
  let n = tv.getUint16(e + 10, true), cl = tv.getUint32(e + 12, true), co = tv.getUint32(e + 16, true);
  if ((n === 0xffff || cl === 0xffffffff || co === 0xffffffff) && e >= 20 && tv.getUint32(e - 20, true) === 0x07064b50) { // zip64: its own end record says how many and where
    const zo = u64(tv, e - 12), z = await srcGet(src, zo, zo + 56), zv = new DataView(z.buffer, z.byteOffset, z.byteLength);
    if (z.length >= 56 && zv.getUint32(0, true) === 0x06064b50) { n = u64(zv, 32); cl = u64(zv, 40); co = u64(zv, 48); }
  }
  if (co + cl > size) throw new Error('notzip');
  const u8 = await srcGet(src, co, co + cl), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), out = []; let p = 0;
  for (let k = 0; k < n && p + 46 <= u8.length; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), ml = dv.getUint16(p + 32, true);
    const en = { name: new TextDecoder('utf-8').decode(u8.subarray(p + 46, p + 46 + nl)), method: dv.getUint16(p + 10, true), csize: dv.getUint32(p + 20, true), usize: dv.getUint32(p + 24, true), lho: dv.getUint32(p + 42, true), enc: !!(dv.getUint16(p + 8, true) & 1) };
    for (let x = p + 46 + nl, xe = Math.min(x + xl, u8.length); x + 4 <= xe;) { // zip64: the sizes and the place that did not fit in 32 bits, in this order
      const id = dv.getUint16(x, true), sz = dv.getUint16(x + 2, true);
      if (id === 1) { let q = x + 4; if (en.usize === 0xffffffff && q + 8 <= xe) { en.usize = u64(dv, q); q += 8; } if (en.csize === 0xffffffff && q + 8 <= xe) { en.csize = u64(dv, q); q += 8; } if (en.lho === 0xffffffff && q + 8 <= xe) en.lho = u64(dv, q); }
      x += 4 + sz;
    }
    out.push(en); p += 46 + nl + xl + ml;
  }
  return out;
}
/** One file of a zip as a stream of its unpacked bytes (stored, or deflate through the browser's own unpacker). */
async function zipStream(src, en) {
  if (en.enc) throw new Error('password');
  const h = await srcGet(src, en.lho, en.lho + 30), hv = new DataView(h.buffer, h.byteOffset, h.byteLength);
  if (h.length < 30 || hv.getUint32(0, true) !== 0x04034b50) throw new Error('notzip');
  const off = en.lho + 30 + hv.getUint16(26, true) + hv.getUint16(28, true), raw = src instanceof Uint8Array ? new Blob([src.subarray(off, off + en.csize)]) : src.slice(off, off + en.csize);
  if (en.method === 0) return raw.stream();
  if (en.method !== 8) throw new Error('packing');
  if (typeof DecompressionStream === 'undefined') throw new Error('nounpack');
  return raw.stream().pipeThrough(new DecompressionStream('deflate-raw'));
}
/** One file of a zip, unpacked, whole (small files; a KML is read with kmzEach, piece by piece). (beta 7.57) max: no more than so many bytes
    of it: a file that turns out larger is not read to its end and gives null (a picture over the limit, whatever the zip's list said). */
async function zipRead(src, en, max) {
  const rd = (await zipStream(src, en)).getReader(), parts = []; let n = 0, over = false;
  try { for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (max != null && n > max) { over = true; break; } parts.push(value); } }
  finally { if (over) try { const c = rd.cancel(); if (c && c.catch) c.catch(() => {}); } catch (e) { /* ended already */ } }
  if (over) return null;
  const out = new Uint8Array(n); let o = 0; for (const q of parts) { out.set(q, o); o += q.length; }
  return out;
}
const kmlsOf = (list) => { const L = list.filter((e) => /\.kml$/i.test(e.name) && !/(^|\/)(__MACOSX\/|\._)/.test(e.name)); if (!L.length) throw new Error('nokml');
  return L.sort((a, b) => (/(^|\/)doc\.kml$/i.test(b.name) - /(^|\/)doc\.kml$/i.test(a.name)) || a.name.localeCompare(b.name)); };
/** The KMLs inside a KMZ, doc.kml first (as the app's Reference KMZ reads them), each as one text: [{ name, text }] (a small KMZ; a large one: kmzEach) */
async function kmzKmls(src) {
  const out = []; for (const e of kmlsOf(await zipDir(src))) out.push({ name: e.name, text: new TextDecoder('utf-8').decode(await zipRead(src, e)).replace(/^﻿/, '') });
  return out;
}
/** A stream of bytes given to a reader as text, piece by piece: sink.push(text) for each piece. o.enc: the text's encoding (utf-8); o.fatal: a byte that
    is not of that encoding stops the reading (a TypeError); o.stop(): asked at each piece, true stops it (Error 'stopped'); o.tick(bytes): told at each
    piece (it may make the reading wait, so the page can draw). */
async function textPump(stream, sink, o) {
  o = o || {}; const rd = stream.getReader(), td = new TextDecoder(o.enc || 'utf-8', { fatal: !!o.fatal });
  try {
    for (;;) { const { done, value } = await rd.read(); if (done) break; if (o.stop && o.stop()) throw new Error('stopped');
      const t = td.decode(value, { stream: true }); if (t) sink.push(t); if (o.tick) await o.tick(value.length); }
    const t = td.decode(); if (t) sink.push(t);
  } finally { try { const c = rd.cancel(); if (c && c.catch) c.catch(() => {}); } catch (e) { /* ended already */ } }
}
/** A KMZ's KMLs read piece by piece, doc.kml first: for each, open(name, i) gives its reader { push(text) } (its end is the caller's to call). Returns how
    many KMLs there were. o: as textPump's; o.dir: the zip's list (zipDir), if read already. */
async function kmzEach(src, open, o) {
  const list = kmlsOf((o && o.dir) || await zipDir(src)); let i = 0; // ((beta 7.57) o.dir: the zip's list, when the caller has read it already)
  for (const e of list) await textPump(await zipStream(src, e), open(e.name, i++), o);
  return list.length;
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
/** (beta 7.53) The same reading piece by piece, with no tree kept (a KML of hundreds of MB is never held whole): S = { buf: '' } keeps what a piece left
    unfinished (a tag, a comment, a CDATA block or an entity cut by the end of the piece); last: nothing more follows.
    h.open(tag, attributes, closedAtOnce), h.close(tag), h.text(text): tags with their prefix dropped, as xmlParse. */
function xmlFeed(S, piece, last, h) {
  if (S.need && !last) { // inside a long CDATA block or comment: nothing of it can be read before its end comes
    const probe = S.tail + piece; if (probe.indexOf(S.need) < 0 && S.buf.length + piece.length < S.lim) { S.buf += piece; S.tail = probe.slice(-2); return; }
  }
  S.need = null;
  const b = S.buf ? S.buf + piece : piece, re = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<![^>]*>|<\/\s*([^\s>]+)\s*>|<([^\s>\/!?]+)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*(\/?)>|([^<]+)|</g;
  let m, done = 0;
  while ((m = re.exec(b))) {
    const i = m.index, end = re.lastIndex;
    if (m[1] != null) h.text(m[1]);
    else if (m[2] != null) h.close(m[2].replace(/^.*:/, ''));
    else if (m[3] != null) { const at = {}, ar = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g; let a; while ((a = ar.exec(m[4] || ''))) at[a[1].replace(/^.*:/, '')] = xmlUn(a[2] != null ? a[2] : a[3]); h.open(m[3].replace(/^.*:/, ''), at, !!m[5]); }
    else if (m[6] != null) {
      let t = m[6];
      if (!last && end === b.length) { const k = t.lastIndexOf('&'); if (k >= 0 && t.indexOf(';', k) < 0 && t.length - k < 12) { t = t.slice(0, k); if (t) h.text(xmlUn(t)); done = i + k; break; } } // (an entity cut by the end of the piece waits for its rest)
      h.text(xmlUn(t));
    } else if (!last) { // a '<' alone, or what reads as a declaration: a tag, a comment or a CDATA block cut by the end of the piece waits for its rest (not for ever)
      const cd = b.startsWith('<![CDATA[', i), cm = !cd && b.startsWith('<!--', i) && !m[0].endsWith('-->');
      const lim = cd ? 67108864 : cm ? 16777216 : 1048576;
      if ((m[0] === '<' || cd || cm) && b.length - i < lim) { if (cd || cm) { S.need = cd ? ']]>' : '-->'; S.lim = lim; S.tail = b.slice(-2); } done = i; break; }
    }
    done = end;
  }
  S.buf = done < b.length ? b.slice(done) : '';
}
/** A text of its own: not a part of the piece it was read from (which could then never be let go, however little of it is kept). */
const keep = (s) => (s.length < 13 ? s : (` ${s}`).slice(1));
/** KML's aabbggrr → { hex: '#rrggbb', op: 0 to 1 } */
function kmlColorRead(s) { const m = /^\s*#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})\s*$/i.exec(s || ''); return m ? { hex: `#${m[4]}${m[3]}${m[2]}`.toLowerCase(), op: parseInt(m[1], 16) / 255 } : null; }
const KML_GE = [['ylw', '#f2b705'], ['yellow', '#f2b705'], ['red', '#e03131'], ['blu', '#1c7ed6'], ['grn', '#2f9e44'], ['green', '#2f9e44'], ['purple', '#ae3ec9'], ['pink', '#e6007e'], ['orange', '#e8590c'], ['wht', '#ffffff'], ['white', '#ffffff']]; // Google Earth's own pushpins, by the name of their image
/** KML text → { name (the document's), items (folders, pins, lines, polygons; ids k1…, parent: its folder's id or null), skipped, more }.
    o.icons: the icon ids the Globe knows (a KMZ the Globe wrote gets its icons back); o.max: no more items than this (none: all of them); o.pre: put
    before each id; o.descMax: a description's first so many characters. */
function kmlRead(text, o) { const r = kmlReader(o); r.push(String(text == null ? '' : text)); return r.end(); }
/** (beta 7.53) The same, piece by piece: { push(text) (returns how many items so far), count(), end() (the result, as kmlRead's) }. Only the placemark being read
    is held as a small tree; a folder is an item as soon as it opens, its name put in when it is read; the looks are worked out at the end (a shared
    style may stand after the placemarks that use it). */
function kmlReader(o) {
  o = o || {}; const max = o.max == null ? Infinity : o.max, known = o.icons || [], pre = o.pre || '', dmax = o.descMax || Infinity;
  const items = [], st = { skipped: 0, more: false }, pend = [], S0 = { buf: '' }; let seq = 0, tops = 0, rootDoc = null, res = null;
  const kid = (n, t) => n.kids.find((k) => k.tag === t), all = (n, t) => n.kids.filter((k) => k.tag === t), tx = (n, t) => { const k = kid(n, t); return k ? k.text.trim() : ''; };
  const num = (s, d, lo, hi) => { const v = parseFloat(s); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
  const styles = new Map(), maps = new Map(); // the styles kept apart from the items: Style id; StyleMap id → its "normal" one
  const styleOf = (n) => { const S = {}, put = (k, v) => { if (v !== '') S[k] = keep(v); };
    for (const k of n.kids) {
      if (k.tag === 'IconStyle') { put('ic', tx(k, 'color')); put('is', tx(k, 'scale')); const I = kid(k, 'Icon'); put('ih', I ? tx(I, 'href') : ''); }
      else if (k.tag === 'LabelStyle') { put('lc', tx(k, 'color')); put('ls', tx(k, 'scale')); }
      else if (k.tag === 'LineStyle') { put('nc', tx(k, 'color')); put('nw', tx(k, 'width')); }
      else if (k.tag === 'PolyStyle') { put('pc', tx(k, 'color')); put('pf', tx(k, 'fill')); }
    } return S; };
  const scan = (k) => { // a Style or a StyleMap with an id, wherever it stands
    if (k.tag === 'Style' && k.at.id) styles.set(keep(k.at.id), styleOf(k));
    else if (k.tag === 'StyleMap' && k.at.id) { const pr = all(k, 'Pair').find((q) => tx(q, 'key') === 'normal') || kid(k, 'Pair'); if (pr) maps.set(keep(k.at.id), { url: keep(tx(pr, 'styleUrl')), st: kid(pr, 'Style') ? styleOf(kid(pr, 'Style')) : null }); }
    for (const c of k.kids) scan(c); };
  const byUrl = (u, depth) => { const id = String(u || '').trim().replace(/^.*#/, ''); if (!id || depth > 4) return {}; if (styles.has(id)) return styles.get(id); const mp = maps.get(id); return mp ? { ...byUrl(mp.url, depth + 1), ...(mp.st || {}) } : {}; };
  const coords = (s) => { const out = []; for (const t of String(s || '').trim().split(/\s+/)) { const q = t.split(','), lon = parseFloat(q[0]), lat = parseFloat(q[1]); if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) out.push([lat, lon]); } return out; };
  const dataOf = (pm) => { const rows = [], X = kid(pm, 'ExtendedData'); if (!X) return rows;
    for (const d of all(X, 'Data')) rows.push({ k: String(d.at.name || tx(d, 'displayName') || '').trim(), v: tx(d, 'value') });
    for (const sd of all(X, 'SchemaData')) for (const d of all(sd, 'SimpleData')) rows.push({ k: String(d.at.name || '').trim(), v: d.text.trim() });
    return rows.filter((r) => r.k); }; // (the first 200 are kept; (beta 7.57, Globe import) more is marked cutR, to be said)
  const lbl = (S, o3) => { const c = kmlColorRead(S.lc); if (c) o3.lcol = c.hex; return o3; };
  const pinLook = (S) => { const c = kmlColorRead(S.ic), own = /(?:^|\/)([a-z]+)_([0-9a-f]{6})\.png$/i.exec(S.ih || ''); let icon = 'pin', color = '#e03131';
    if (own && known.includes(own[1].toLowerCase())) { icon = own[1].toLowerCase(); color = `#${own[2].toLowerCase()}`; }
    else { const ge = KML_GE.find((g) => String(S.ih || '').toLowerCase().includes(g[0])); if (c && c.hex !== '#ffffff') color = c.hex; else if (ge) color = ge[1]; }
    const o4 = lbl(S, { icon, color, size: num(S.is, 1, 0.6, 2.4), op: c ? Math.max(0.1, c.op) : 1, label: !(S.ls != null && parseFloat(S.ls) === 0) });
    // ((beta 7.57, Globe icons) the owner, 14 Dec: a KMZ's own icon images became a red pin. One that is a file of the KMZ itself is kept by its
    // path (ih: the import keeps the picture and the pin is drawn with it); one on the internet is never fetched (icw: counted and said),
    // Google Earth's own pushpins and shapes excepted: they are known, and drawn as the Globe's pin in their colour, as before)
    if (!(own && known.includes(own[1].toLowerCase())) && S.ih) { if (relPath(S.ih, '')) o4.ih = keep(String(S.ih).slice(0, 1024)); else if (/^https?:/i.test(S.ih) && !/^https?:\/\/([^/]*\.)?(google\.com|gstatic\.com|googleusercontent\.com)(\/|$)/i.test(S.ih)) o4.icw = 1; }
    return o4; };
  const lineLook = (S) => { const c = kmlColorRead(S.nc); return lbl(S, { color: c ? c.hex : '#e8590c', op: c ? Math.max(0.1, c.op) : 1, width: Math.round(num(S.nw, 3, 1, 14)) }); };
  const polyLook = (S) => { const c = kmlColorRead(S.nc), f = kmlColorRead(S.pc); return lbl(S, { color: c ? c.hex : '#2f9e44', width: Math.round(num(S.nw, 2, 1, 14)), fill: f ? f.hex : c ? c.hex : '#2f9e44', fop: S.pf === '0' ? 0 : f ? f.op : 0.3 }); };
  const add = (o2) => { if (items.length >= max) { st.more = true; return null; } const it = { id: `${pre}k${++seq}`, vis: true, desc: '', data: [], ...o2 }; items.push(it); return it; };
  const geoms = (n, out) => { for (const k of n.kids) { if (k.tag === 'MultiGeometry') geoms(k, out); else if (k.tag === 'Point' || k.tag === 'LineString' || k.tag === 'LinearRing' || k.tag === 'Polygon') out.push(k); else if (k.tag === 'Track' || k.tag === 'MultiTrack' || k.tag === 'Model') st.skipped++; } return out; };
  const placemark = (n, parent) => {
    const name = tx(n, 'name'), vis = tx(n, 'visibility') !== '0', D0 = kid(n, 'description'), dt = D0 ? D0.text.trim() : '', desc = D0 ? keep(dt.slice(0, dmax)) : '';
    const G0 = geoms(n, []), D1 = dataOf(n), data = D1.slice(0, 200); if (!G0.length) { st.skipped++; return; }
    const cut = { ...(dt.length > dmax ? { cutD: 1 } : {}), ...(D1.length > 200 ? { cutR: 1 } : {}) }; // ((beta 7.57, Globe import) what was cut here, for the Import box to say: cutD its description, cutR its extended data)
    const url = keep(tx(n, 'styleUrl')), I0 = kid(n, 'Style'), inl = I0 ? styleOf(I0) : null;
    G0.forEach((g, i) => { const base = { name: keep((name || 'Untitled') + (G0.length > 1 ? ` (${i + 1})` : '')), parent, vis, desc, data: data.map((r) => ({ k: keep(r.k), v: keep(r.v) })), ...cut }; let it;
      if (g.tag === 'Point') { const c = coords(tx(g, 'coordinates'))[0]; if (!c) { st.skipped++; return; } it = add({ type: 'pin', ...base, lat: c[0], lon: c[1] }); }
      else if (g.tag === 'Polygon') { // ((beta 7.57, Globe holes) the owner, 14 Dec: only the outer boundary was read; its holes (innerBoundaryIs, each a ring) are read too)
        const ring = (lr) => { const c = lr ? coords(tx(lr, 'coordinates')) : []; if (c.length > 1 && c[0][0] === c[c.length - 1][0] && c[0][1] === c[c.length - 1][1]) c.pop(); return c; };
        const ob = kid(g, 'outerBoundaryIs'), c = ring(ob && kid(ob, 'LinearRing')); if (c.length < 3) { st.skipped++; return; }
        const holes = []; for (const ib of all(g, 'innerBoundaryIs')) for (const lr of all(ib, 'LinearRing')) { const h = ring(lr); if (h.length >= 3) holes.push(h); }
        it = add({ type: 'poly', ...base, pts: c, ...(holes.length ? { holes } : {}) }); }
      else { const c = coords(tx(g, 'coordinates')); if (c.length < 2) { st.skipped++; return; } it = add({ type: 'line', ...base, pts: c }); }
      if (it) pend.push(it, url, inl); });
  };
  // what is open: 'top' (the file, or its kml element: the features directly in it), 'cont' (a Document or a Folder), 'node' (kept as a small tree:
  // a placemark, a style, a folder's name, description, visibility or open), 'skip' (not read)
  const LEFT = ['NetworkLink', 'GroundOverlay', 'ScreenOverlay', 'PhotoOverlay', 'Tour'], FLD = ['name', 'visibility', 'open', 'description'], stack = [{ k: 'top', tag: '' }];
  const node = (tag, at) => ({ tag, at, kids: [], text: '' });
  const demote = () => { // a second feature at the top: the Document before it was not the whole file, so it is a folder as the others
    const d = rootDoc, f = { id: `${pre}k0`, vis: d.vis !== '0', desc: keep((d.desc || '').slice(0, dmax)), data: [], type: 'folder', name: keep(d.name || 'Document'), parent: null, open: d.open === '1', ...((d.desc || '').length > dmax ? { cutD: 1 } : {}) };
    for (let i = d.from; i < d.to; i++) if (items[i].parent == null) items[i].parent = f.id;
    items.splice(d.from, 0, f); d.item = f;
  };
  const shut = (F) => {
    if (F.k === 'node') {
      if (F.pm) { scan(F.n); placemark(F.n, F.parent); }
      else if (F.sty) scan(F.n);
      else if (F.fld) { const f = F.fld, t = F.n.text.trim(), key = F.tag === 'name' ? 'name' : F.tag === 'visibility' ? 'vis' : F.tag === 'open' ? 'open' : 'desc'; if (f[key] == null) f[key] = keep(t); }
    } else if (F.k === 'cont') {
      const f = F.f; if (f === rootDoc) { f.to = items.length; return; }
      const it = f.item; it.name = keep(f.name || (F.tag === 'Document' ? 'Document' : 'Folder')); it.open = f.open === '1'; it.vis = f.vis !== '0'; it.desc = keep((f.desc || '').slice(0, dmax)); if ((f.desc || '').length > dmax) it.cutD = 1;
    }
  };
  const H = {
    open(tag, at, closed) {
      const P = stack[stack.length - 1], feat = P.k === 'top' || P.k === 'cont', par = P.k === 'cont' ? P.fid : null; let F;
      const top = () => { if (P.k === 'top' && ++tops === 2 && rootDoc && !rootDoc.item) demote(); };
      if (P.k === 'skip') F = { k: 'skip', tag };
      else if (P.k === 'node') { const n = node(tag, at); P.n.kids.push(n); F = { k: 'node', tag, n }; }
      else if (tag === 'kml' && stack.length === 1) F = { k: 'top', tag };
      else if (feat && (tag === 'Document' || tag === 'Folder')) {
        top();
        if (P.k === 'top' && tops === 1 && tag === 'Document') { rootDoc = { name: null, vis: null, open: null, desc: null, from: items.length, to: items.length, item: null }; F = { k: 'cont', tag, fid: null, f: rootDoc }; }
        else { const f = add({ type: 'folder', name: '', parent: par, open: false, vis: true, desc: '' }); F = f ? { k: 'cont', tag, fid: f.id, f: { name: null, vis: null, open: null, desc: null, item: f } } : { k: 'skip', tag }; }
      }
      else if (feat && tag === 'Placemark') { top(); F = { k: 'node', tag, n: node(tag, at), pm: true, parent: par }; }
      else if (tag === 'Style' || tag === 'StyleMap') F = { k: 'node', tag, n: node(tag, at), sty: true };
      else if (P.k === 'cont' && FLD.includes(tag)) F = { k: 'node', tag, n: node(tag, at), fld: P.f };
      else { if (P.k === 'cont' && LEFT.includes(tag)) st.skipped++; F = { k: 'skip', tag }; }
      if (closed || stack.length >= 200) shut(F); else stack.push(F);
    },
    close(tag) { for (let i = stack.length - 1; i > 0; i--) if (stack[i].tag === tag) { while (stack.length > i) shut(stack.pop()); break; } },
    text(t) { const P = stack[stack.length - 1]; if (P.k === 'node') P.n.text += t; },
  };
  return {
    push(text) { if (!res) xmlFeed(S0, text, false, H); return items.length; },
    count() { return items.length; },
    end() {
      if (res) return res; xmlFeed(S0, '', true, H); while (stack.length > 1) shut(stack.pop());
      const same = new Map(), lookOf = (t, S) => (t === 'pin' ? pinLook(S) : t === 'poly' ? polyLook(S) : lineLook(S)); // (a look shared by thousands is worked out once)
      for (let i = 0; i < pend.length; i += 3) { const it = pend[i], url = pend[i + 1], inl = pend[i + 2]; let look;
        if (inl) look = lookOf(it.type, { ...byUrl(url, 0), ...inl });
        else { const key = `${it.type}|${url}`; look = same.get(key); if (!look) same.set(key, look = lookOf(it.type, byUrl(url, 0))); }
        Object.assign(it, look); }
      pend.length = 0;
      return (res = { name: rootDoc && !rootDoc.item ? keep(rootDoc.name || '') : '', items, skipped: st.skipped, more: st.more });
    },
  };
}
/** (beta 7.53) CSV text read piece by piece: S = { sep: null, hold: '', row: [], cell: '', q: false } keeps what a piece left unfinished; onRow(cells)
    for each row that is not empty. What stands between the cells (a comma, semicolon or tab) is told from the first line. */
function csvFeed(S, piece, last, onRow) {
  let t = S.hold ? S.hold + piece : piece; S.hold = '';
  if (S.sep == null) {
    if (!last && t.indexOf('\n') < 0 && t.length < 1048576) { S.hold = t; return; } // (the first line is not whole yet)
    t = t.replace(/^﻿/, ''); const first = t.split(/\r?\n/, 1)[0] || '';
    const counts = { ',': (first.match(/,/g) || []).length, ';': (first.match(/;/g) || []).length, '\t': (first.match(/\t/g) || []).length };
    S.sep = Object.keys(counts).reduce((a, b) => (counts[b] > counts[a] ? b : a), ',');
  }
  const sep = S.sep, n = t.length, out = (r) => { if (r.some((c) => c.trim() !== '')) onRow(r); }; let row = S.row, cell = S.cell, q = S.q;
  for (let i = 0; i < n; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (i + 1 >= n && !last) { S.hold = '"'; break; } if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; } // (a quote at a piece's end waits: the next piece says whether it is doubled)
    if (ch === '"') q = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r') { if (i + 1 >= n && !last) { S.hold = '\r'; break; } if (t[i + 1] === '\n') i++; } row.push(cell); out(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (last && (cell !== '' || row.length)) { row.push(cell); out(row); row = []; cell = ''; }
  S.row = row; S.cell = cell; S.q = q;
}
const csvState = () => ({ sep: null, hold: '', row: [], cell: '', q: false });
/** CSV text → its rows (as the app's parseCsv: quotes, and a comma, semicolon or tab between the cells, told from the first line). */
function csvParse(text) { const rows = []; csvFeed(csvState(), String(text || ''), true, (r) => rows.push(r)); return rows; }
const CSV_LAT = ['lat', 'latitude', 'y', 'latdd', 'latitudedd', 'ylat', 'latdeg'], CSV_LON = ['lon', 'long', 'lng', 'longitude', 'x', 'londd', 'longdd', 'longitudedd', 'xlong', 'xlon', 'londeg'];
const CSV_LL = ['latlong', 'latlon', 'latlng', 'coordinates', 'coordinate', 'coords', 'latitudelongitude', 'location', 'gps'], CSV_NAME = ['name', 'sitename', 'site', 'siteid', 'id', 'label', 'title', 'code'];
/** CSV text → { pins: [{ name, lat, lon, data }], skipped, more, cols: { name, lat, lon, ll } (the columns used), head } or { error: 'empty' | 'nocols' }.
    The first row names the columns (lat and long, or one column holding both); the other columns become each pin's extended data.
    o.max: no more pins than this (none: all of them). */
function csvPins(text, o) { const r = csvReader(o); r.push(String(text || '')); return r.end(); }
/** (beta 7.53) The same, piece by piece: { push(text) (returns how many pins so far), count(), end() (the result, as csvPins') } */
function csvReader(o) {
  const max = (o && o.max) || Infinity, S = csvState(), pins = [], isNum = (c) => /^\s*[-+]?\d+(\.\d+)?\s*$/.test(String(c));
  let r0 = null, err = null, res = null, skipped = 0, more = false, head = true, iLat = -1, iLon = -1, iLL = -1, iName = -1, names = [];
  const used = (i) => i === iLat || i === iLon || i === iLL;
  const first = (row) => { r0 = row;
    const H = r0.map((h) => String(h).toLowerCase().replace(/[^a-z0-9]/g, ''));
    const find = (list, pres) => { for (const n of list) { const i = H.indexOf(n); if (i >= 0) return i; } return pres ? H.findIndex((h) => pres.some((q) => h.startsWith(q))) : -1; };
    iLat = find(CSV_LAT, ['lat']); iLon = find(CSV_LON, ['lon', 'lng']); iLL = iLat < 0 || iLon < 0 ? find(CSV_LL) : -1;
    if (iLL < 0 && (iLat < 0 || iLon < 0)) { // no row of names: two number columns side by side are taken as lat, long
      let k = -1; for (let i = 0; i + 1 < r0.length; i++) if (isNum(r0[i]) && isNum(r0[i + 1]) && /\./.test(r0[i] + r0[i + 1])) { k = i; break; }
      if (k < 0) { err = { error: 'nocols', pins: [], skipped: 0, first: r0.map((c) => String(c).trim()).filter(Boolean).slice(0, 8) }; return; }
      head = false; iLat = k; iLon = k + 1;
    }
    iName = head ? find(CSV_NAME) : -1; if (iName < 0 || used(iName)) iName = r0.findIndex((c, i) => !used(i) && (head || !isNum(c)));
    names = r0.map((h, i) => (head && String(h).trim()) || `Column ${i + 1}`);
  };
  const take = (row) => { let p = null;
    if (iLL >= 0) p = parseLatLon(row[iLL] || '');
    else { const a = String(row[iLat] || '').trim(), b = String(row[iLon] || '').trim();
      if (isNum(a) && isNum(b)) { let lat = +a, lon = +b; if (Math.abs(lat) > 90 && Math.abs(lon) <= 90) [lat, lon] = [lon, lat]; if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat !== 0 || lon !== 0)) p = { lat, lon }; }
      else if (a && b) p = parseLatLon(`${a}, ${b}`); }
    if (!p) { skipped++; return; }
    if (pins.length >= max) { more = true; return; }
    const data = []; row.forEach((c, i) => { if (!used(i) && i !== iName && String(c).trim() !== '') data.push({ k: names[i] || `Column ${i + 1}`, v: String(c).trim() }); });
    pins.push({ name: (iName >= 0 && String(row[iName] || '').trim()) || `Pin ${pins.length + 1}`, lat: p.lat, lon: p.lon, data });
  };
  const onRow = (row) => { if (err || more) return; if (!r0) { first(row); if (err || head) return; } take(row); };
  return {
    push(text) { if (!res) csvFeed(S, text, false, onRow); return pins.length; },
    count() { return pins.length; },
    end() {
      if (res) return res; csvFeed(S, '', true, onRow);
      if (!r0) return (res = { error: 'empty', pins: [], skipped: 0 }); if (err) return (res = err);
      const col = (i) => (i >= 0 ? names[i] : null);
      return (res = { pins, skipped, more, head, cols: { name: col(iName), lat: col(iLat), lon: col(iLon), ll: col(iLL) } });
    },
  };
}

/* ---- the Layers list: an item's folders, a tick that goes down a folder, a folder's shared look ---- */
/** (beta 7.53) The list looked up once, for a plan of many thousands of items: by: id → item; kids: a folder's id (null: the top) → its items, in the
    list's order. The helpers below take it as their last argument; without it they make their own. */
function listIndex(items) { const by = new Map(), kids = new Map(); for (const it of items) { by.set(it.id, it); const p = it.parent || null; let a = kids.get(p); if (!a) kids.set(p, a = []); a.push(it); } return { by, kids }; }
const kidsOf = (items, pid, ix) => (ix ? ix.kids.get(pid || null) || [] : items.filter((x) => (x.parent || null) === (pid || null)));
/** id and everything under it, the folder first */
function under(items, id, ix) {
  ix = ix || listIndex(items); const out = [], top = ix.by.get(id), seen = new Set(); if (!top) return out;
  for (const st = [top]; st.length;) { const it = st.pop(); if (seen.has(it.id)) continue; seen.add(it.id); out.push(it); const k = ix.kids.get(it.id); if (k) for (let i = k.length - 1; i >= 0; i--) st.push(k[i]); }
  return out;
}
const upOf = (ix, it) => (it && it.parent ? ix.by.get(it.parent) || null : null);
/** A tick set (the owner, 11 Dec: "deselecting a folder should deselect all under it"): a folder's tick goes to everything under it, on or off; an item
    ticked on shows, so the folders it is in are ticked too (their other items stay as they are). Returns how many items changed (changed: a list that
    gets them). */
function setVis(items, id, on, ix, changed) {
  ix = ix || listIndex(items); const it = ix.by.get(id); if (!it) return 0; let n = 0; const put = (x) => { if ((x.vis !== false) !== !!on) { x.vis = !!on; n++; if (changed) changed.push(x); } };
  for (const x of under(items, id, ix)) put(x);
  if (on) for (let p = upOf(ix, it), g = 0; p && g < 500; p = upOf(ix, p), g++) put(p);
  return n;
}
/** A folder's tick as shown: 'on' (it and all under it), 'off', or 'some' (on, with something under it off) */
function visState(items, id, ix) { ix = ix || listIndex(items); const it = ix.by.get(id); if (!it || it.vis === false) return 'off'; return under(items, id, ix).some((x) => x.vis === false) ? 'some' : 'on'; }
/** (beta 7.53) The same for every folder at once: the ids of the folders with something under them ticked off (a folder not in it, itself ticked: 'on') */
function someOff(items, ix) {
  ix = ix || listIndex(items); const some = new Set();
  for (const x of items) if (x.vis === false) for (let p = upOf(ix, x), g = 0; p && g < 500 && !some.has(p.id); p = upOf(ix, p), g++) some.add(p.id);
  return some;
}
const SHARE_KEYS = { pin: ['icon', 'color', 'size', 'op', 'label', 'lcol'], line: ['color', 'width', 'op', 'label', 'lcol'], poly: ['color', 'width', 'fill', 'fop', 'label', 'lcol'] };
/** A folder's shared look (the owner, 11 Dec: "allow folder selection to be edited (right clicked) and share the same style+icon", as Google Earth's
    "share style"): look { pin: { icon, color, size, op, label, lcol }, line: { color, width, op, … }, poly: { color, width, fill, fop, … } }, each part
    and each key optional, put on every pin, path and polygon under the folder (the folders inside it too). Returns how many items changed (changed: a
    list that gets them). */
function shareLook(items, fid, look, ix, changed) {
  let n = 0;
  for (const it of under(items, fid, ix)) { const L = look && look[it.type], K = SHARE_KEYS[it.type]; if (!L || !K) continue; let ch = false;
    for (const k of K) if (Object.prototype.hasOwnProperty.call(L, k) && L[k] !== undefined && it[k] !== L[k]) { it[k] = L[k]; ch = true; }
    if (ch) { n++; if (changed) changed.push(it); } }
  return n;
}
/** What the items under a folder share already, for its editor: { pin: { n, icon, color, … }, line: {…}, poly: {…} }; a key they do not share: undefined */
function sharedOf(items, fid, ix) {
  const out = {}, U = under(items, fid, ix);
  for (const t of Object.keys(SHARE_KEYS)) { const L = U.filter((x) => x.type === t), o = { n: L.length };
    for (const k of SHARE_KEYS[t]) { if (!L.length) continue; const v = L[0][k]; if (L.every((x) => x[k] === v)) o[k] = v; }
    out[t] = o; }
  return out;
}
/** (beta 7.53) Items put elsewhere in the Layers by hand (the owner, 11 Dec: "add a drag and drop on layers to re arrange … i want do draw folder to
    another folder … a multiple folder or pins or elements will be allow to be drag and drop"). ids: what was picked (what is in a picked folder goes
    with its folder, as it is); target: the item they are dropped on (none: the end of the list, in no folder); where: 'into' (a folder: at its end),
    'before' or 'after' (beside the target, in its folder). Returns { items: the list in its new order, moved: the items whose place changed (their
    parent is set) }, or null when it cannot be: a folder into itself or into what is in it, onto one of the picked, into what is not a folder. */
function moveItems(items, ids, target, where) {
  const ix = listIndex(items), T = target == null ? null : ix.by.get(target), pick = new Set(ids);
  if ((target != null && !T) || (T && where === 'into' && T.type !== 'folder') || (T && !['into', 'before', 'after'].includes(where))) return null;
  for (let p = T, g = 0; p && g < 500; p = upOf(ix, p), g++) if (pick.has(p.id)) return null;
  const inPick = (it) => { for (let p = upOf(ix, it), g = 0; p && g < 500; p = upOf(ix, p), g++) if (pick.has(p.id)) return true; return false; };
  const tops = items.filter((x) => pick.has(x.id) && !inPick(x)); if (!tops.length) return null;
  const par = !T ? null : where === 'into' ? T.id : T.parent || null, mv = new Set(tops.map((x) => x.id)), rest = items.filter((x) => !mv.has(x.id));
  for (const x of tops) x.parent = par;
  if (!T || where === 'into') return { items: rest.concat(tops), moved: tops };
  const at = rest.indexOf(T) + (where === 'after' ? 1 : 0);
  return { items: rest.slice(0, at).concat(tops, rest.slice(at)), moved: tops };
}
/** (beta 7.55) Of the picked items, the ones not inside another picked one (a picked folder takes what is in it along), in the list's order. */
function topsOf(items, ids, ix) {
  ix = ix || listIndex(items); const pick = new Set(ids);
  const inPick = (it) => { for (let p = upOf(ix, it), g = 0; p && g < 500; p = upOf(ix, p), g++) if (pick.has(p.id)) return true; return false; };
  return items.filter((x) => pick.has(x.id) && !inPick(x));
}
/** (beta 7.55) Copy and Paste in the Layers (the owner, 13 Dec: "under Globe, Can you add Copy, Cut and paste function if a layer or a map element is
    right clicked?"). copyItems: what was picked, each a copy of its own as it is now: a picked folder with all that is in it, and what is in a picked
    folder not taken a second time. The picked ones come with no folder (parent: null), in the list's order, each folder followed by what is in it; the
    ids are the ones they had. */
function copyItems(items, ids, ix) {
  ix = ix || listIndex(items); const out = [];
  for (const t of topsOf(items, ids, ix)) for (const x of under(items, t.id, ix)) { const c = JSON.parse(JSON.stringify(x)); if (x === t) c.parent = null; out.push(c); }
  return out;
}
/** (beta 7.55) What copyItems gave, made into new items: mkId() gives each its id, and what was in a folder is in the new folder. Returns { made: all
    of them, a folder before what is in it; tops: the ones to be put somewhere (their parent is null) }. The copy is left as it is: it can be pasted
    again. An item whose folder is not in the copy counts as a top one. */
function pasteItems(copy, mkId) {
  const made = (copy || []).map((x) => JSON.parse(JSON.stringify(x))), ids = new Map(), tops = [];
  for (const c of made) { const id = mkId(); ids.set(c.id, id); c.id = id; }
  for (const c of made) { if (c.parent != null && ids.has(c.parent)) c.parent = ids.get(c.parent); else { c.parent = null; tops.push(c); } }
  return { made, tops };
}
/* ---- a balloon's words (beta 7.54): a description written as HTML, as Google Earth shows it, made safe; links found in plain text ----
   The owner, 12 Dec: "my kmz has an extended data that if clicked it will show a table and with some click link to open (example a gdrive
   and so on.) ... the extended data is not readable". A KMZ's description is someone else's HTML: none of it is ever put on the page as
   it is. safeTree reads the parsed nodes and gives a plain list of the few tags that only show words (a table, a list, bold, a link);
   the screen builds its own elements from that list. Scripts, styles, frames, forms and pictures are left out, and so is every
   attribute but a link's address (http, https, mailto, tel) and a cell's span. */
/** True if a text is written as HTML: it holds a tag (<b>, </td>, <br/>) or an entity (&amp;, &#8599;). */
const isHtml = (s) => /<\/?[a-zA-Z][^<>]*>|&(#\d{1,7}|#x[0-9a-fA-F]{1,6}|[a-zA-Z][a-zA-Z0-9]{1,30});/.test(String(s == null ? '' : s));
/** True if that HTML sets its own lines (a paragraph, a table, a line break): its line ends are then not lines. */
const htmlBlocks = (s) => /<\/?(p|br|div|table|tr|td|th|ul|ol|li|dl|h[1-6]|hr|pre|blockquote)\b/i.test(String(s == null ? '' : s));
/** A link that may be opened: a whole http, https, mailto or tel address. Anything else (javascript:, data:, file:, a relative one): ''. */
function safeUrl(u) {
  const s = String(u == null ? '' : u).replace(/[\u0000-\u001f\u007f]+/g, '').trim();
  if (!s || s.length > 2048 || !/^(https?:\/\/[^\s/?#]|mailto:\S|tel:\S)/i.test(s)) return '';
  return s.replace(/\s/g, '%20');
}
/** A plain text cut where it holds links: pieces { t } and { t, u }, in order. The full stop or the bracket after a link is not the link's. */
function linkParts(text) {
  const s = String(text == null ? '' : text), out = [], re = /\bhttps?:\/\/[^\s<>"'`]+/gi; let at = 0, m;
  while ((m = re.exec(s))) {
    let u = m[0];
    for (;;) { const c = u[u.length - 1]; if ('.,;:!?'.includes(c) || (c === ')' && !u.includes('(')) || (c === ']' && !u.includes('[')) || (c === '}' && !u.includes('{'))) u = u.slice(0, -1); else break; }
    const ok = safeUrl(u); re.lastIndex = m.index + Math.max(1, u.length); if (!ok) continue;
    if (m.index > at) out.push({ t: s.slice(at, m.index) });
    out.push({ t: u, u: ok }); at = m.index + u.length;
  }
  if (at < s.length || !out.length) out.push({ t: s.slice(at) });
  return out;
}
const H_KEEP = new Set(['a', 'b', 'strong', 'i', 'em', 'u', 's', 'small', 'sub', 'sup', 'br', 'wbr', 'hr', 'p', 'div', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'blockquote', 'pre', 'code']);
const H_AS = { font: 'span', big: 'span', mark: 'span', abbr: 'span', label: 'span', q: 'span', center: 'div', section: 'div', article: 'div', header: 'div', footer: 'div', strike: 's', del: 's', ins: 'u', tt: 'code', cite: 'i' };
const H_DROP = new Set(['script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'link', 'meta', 'base', 'head', 'title', 'form', 'input', 'button', 'select', 'option', 'optgroup',
  'textarea', 'svg', 'math', 'template', 'noscript', 'audio', 'video', 'source', 'track', 'canvas', 'map', 'area', 'colgroup', 'col', 'datalist', 'dialog', 'slot', 'portal', 'xml', 'noembed', 'noframes',
  'plaintext', 'xmp', 'listing']);
const H_VOID = new Set(['br', 'wbr', 'hr']);
/* (beta 7.57, Globe photos) The owner, 14 Dec: clicking a pin of a KMZ whose description holds photos showed "[picture] [picture]
   Existing…" instead of the photos. A picture the Globe itself took out of the KMZ and keeps is named in a description by the Globe's
   own key: "gimg:" and 32 hex digits (the first half of the SHA-256 of its bytes). That key, whole and exactly so, is the only src
   that is ever a picture; nothing a file can write there makes the page ask anything of anywhere else. */
const PIC_RE = /^gimg:([0-9a-f]{32})$/, PIC_W = 440; // (PIC_W: the widest a balloon is)
const picKey = (hash) => `gimg:${hash}`;
/** The hash in a src that is the Globe's own key for a kept picture; '' for anything else. */
const picOf = (src) => { const m = PIC_RE.exec(String(src == null ? '' : src).trim()); return m ? m[1] : ''; };
/* ---- a KMZ's own pictures, taken out of it (beta 7.57, Globe photos) ----
   A KMZ made for Google Earth keeps its photos beside the KML (files/x.jpg) and a description points at them by that path:
   <img src="files/x.jpg" width="320"/>. Only such a file of the KMZ itself is ever kept: found by its path in the zip, no larger than
   the limit, named as a picture (jpg, jpeg, png, gif, webp) and a picture by its first bytes too (a name alone proves nothing; an SVG
   is a text that can hold scripts and is never one). It is kept once, under a hash of its bytes, however many pins show it. */
const PIC_MAX = 8 * 1048576; // (8 MB: a photo or an icon larger than this is left out, and counted)
const PIC_NAME = /\.(jpe?g|png|gif|webp)$/i, PIC_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' };
/** What a file is by its first bytes: 'image/jpeg', 'image/png', 'image/gif', 'image/webp', or '' (not a picture the Globe keeps). */
function picType(u8) {
  if (!u8 || u8.length < 12) return '';
  if (u8[0] === 0xff && u8[1] === 0xd8 && u8[2] === 0xff) return 'image/jpeg';
  if (u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47 && u8[4] === 0x0d && u8[5] === 0x0a && u8[6] === 0x1a && u8[7] === 0x0a) return 'image/png';
  if (u8[0] === 0x47 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x38 && (u8[4] === 0x37 || u8[4] === 0x39) && u8[5] === 0x61) return 'image/gif';
  if (u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46 && u8[8] === 0x57 && u8[9] === 0x45 && u8[10] === 0x42 && u8[11] === 0x50) return 'image/webp';
  return '';
}
const SHA_K = (() => { const k = new Uint32Array(64); let n = 0; for (let c = 2; n < 64; c++) { let pr = true; for (let d = 2; d * d <= c; d++) if (c % d === 0) { pr = false; break; } if (pr) k[n++] = Math.floor((Math.cbrt(c) % 1) * 4294967296); } return k; })();
/** The SHA-256 of bytes, as 64 hex digits, worked out here (where the browser has none of its own: a page not served over https). */
function sha256(u8) {
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]), w = new Uint32Array(64), n = u8.length;
  const block = (b, o) => {
    for (let i = 0; i < 16; i++) w[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + w[i - 7] + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0; }
    let a = H[0], b2 = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + SHA_K[i] + w[i]) | 0;
      const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b2) ^ (a & c) ^ (b2 & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b2; b2 = a; a = (t1 + t2) | 0;
    }
    H[0] += a; H[1] += b2; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  };
  let o = 0; for (; o + 64 <= n; o += 64) block(u8, o);
  const r = n - o, t = new Uint8Array(r + 9 > 64 ? 128 : 64), dv = new DataView(t.buffer); t.set(u8.subarray(o)); t[r] = 0x80; // (the rest, a 1 bit, zeros, how many bits there were)
  dv.setUint32(t.length - 8, Math.floor((n * 8) / 4294967296)); dv.setUint32(t.length - 4, (n * 8) >>> 0);
  for (let q = 0; q < t.length; q += 64) block(t, q);
  let hex = ''; for (let i = 0; i < 8; i++) hex += H[i].toString(16).padStart(8, '0'); return hex;
}
/** A kept picture's hash: the first 32 hex digits of the SHA-256 of its bytes (the browser's own SHA-256 where it has one, else sha256 above:
    the same value). The same bytes give the same hash, so a photo that many pins show, or that comes again in another KMZ, is kept once. */
async function picHash(u8) {
  try { const sub = typeof crypto !== 'undefined' && crypto.subtle; if (sub) { const d = new Uint8Array(await sub.digest('SHA-256', u8)); let h = ''; for (let i = 0; i < 16; i++) h += d[i].toString(16).padStart(2, '0'); return h; } } catch (e) { /* worked out here */ }
  return sha256(u8).slice(0, 32);
}
const IMG_TAG = /<img\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi, IMG_AT = /([^\s"'=<>/]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))|[^\s"'=<>/]+|"[^"]*"|'[^']*'/g; // (a tag's attributes, one after the other: name=value, a name alone, a stray quoted text)
/** A description written as HTML, with the src of each of its <img> changed: f(src, as the file wrote it) gives the new one, or null to leave
    it. Only the src is touched: all the rest of the text stays as it was written. */
function imgMap(desc, f) {
  const s = String(desc == null ? '' : desc); if (s.length < 10 || s.search(/<img\b/i) < 0) return s;
  return s.replace(IMG_TAG, (tag, at) => {
    IMG_AT.lastIndex = 0; let m; while ((m = IMG_AT.exec(at)) && !(m[1] && m[1].toLowerCase() === 'src')) { /* the first src (a browser reads the first too) */ } if (!m) return tag;
    const was = xmlUn(m[2] != null ? m[2] : m[3] != null ? m[3] : m[4]), nu = f(was); if (nu == null || nu === was) return tag;
    return `<img${at.slice(0, m.index)}src="${xmlEsc(nu)}"${at.slice(m.index + m[0].length)}>`;
  });
}
/** The src of each <img> of a description, in order. */
function imgSrcs(desc) { const out = []; imgMap(desc, (x) => { out.push(x); return null; }); return out; }
/** A src that is a file of the KMZ itself (files/x.jpg, ./files/x.jpg, files\x.jpg, ../pics/x%20y.jpg): its path in the zip, seen from the
    folder of the KML that asks (base: '' or 'layers/'), its %xx read. '' for anything that is not one: an address with a scheme (http:,
    data:, javascript:, gimg:, C:), one of another computer (//host) or from a disk's top (/x), a path that climbs out of the zip. */
function relPath(src, base) {
  let s = String(src == null ? '' : src).replace(/[\u0000-\u001f\u007f]+/g, '').trim().replace(/\\/g, '/'); if (!s || s.length > 1024 || s[0] === '/' || /^[a-z][a-z0-9+.-]*:/i.test(s)) return '';
  s = s.replace(/[?#].*$/, ''); try { s = decodeURIComponent(s); } catch (e) { /* as it is written */ }
  const out = String(base || '').split('/').filter(Boolean);
  for (const q of s.split('/')) { if (!q || q === '.') continue; if (q === '..') { if (!out.length) return ''; out.pop(); } else out.push(q); }
  return out.join('/');
}
/** The src written for a file of the KMZ ('files/DEMO SITE 7.jpg' → 'files/DEMO%20SITE%207.jpg'): what would end or change an address is
    written as %xx, the rest as it is; relPath reads it back. */
const picSrc = (path) => String(path).replace(/[%#? ]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`);
/** Names for the pictures written into a KMZ, each its own: the name its file had (what a zip's path cannot hold taken out; with no name:
    picture.jpg, by its kind), and for a second picture of the same name (whatever the case of its letters) name_2.jpg, then _3… taken:
    the names already in that folder of the zip (lower case), added to. */
function picNamer(taken) {
  const used = taken || new Set();
  return (name, type) => {
    let n = String(name == null ? '' : name).replace(/^.*[\\/]/, '').replace(/[\u0000-\u001f\u007f<>:"|?*\\/]+/g, '_').trim().slice(0, 120); const ext0 = PIC_EXT[type] || 'jpg';
    if (!n || /^\.+$/.test(n)) n = `picture.${ext0}`; if (!/\.[A-Za-z0-9]{1,5}$/.test(n)) n += `.${ext0}`;
    const dot = n.lastIndexOf('.'), stem = n.slice(0, dot), ext = n.slice(dot); let out = n;
    for (let k = 2; used.has(out.toLowerCase()); k++) out = `${stem}_${k}${ext}`;
    used.add(out.toLowerCase()); return out;
  };
}
/** A zip's files looked up by a path: as it is written first, then whatever the case of its letters (Files/X.JPG for files/x.jpg). */
function zipIndex(list) {
  const exact = new Map(), low = new Map();
  for (const e of list || []) { const n = String(e.name).replace(/\\/g, '/').replace(/^(\.?\/)+/, ''); if (!n || n.endsWith('/')) continue; if (!exact.has(n)) exact.set(n, e); const l = n.toLowerCase(); if (!low.has(l)) low.set(l, e); }
  return { find: (path) => (path ? exact.get(path) || low.get(String(path).toLowerCase()) || null : null) };
}
/** What the items read from a KMZ ask of the KMZ itself: the photos of their descriptions (each <img> whose src is a path inside the zip).
    items: as kmlReader gave them; list: the zip's files (zipDir); o.baseOf(item): the folder in the zip of the KML it came from ('' or
    'layers/'); o.max: the limit of one picture in bytes (PIC_MAX). Returns { want: the zip's files to keep, each once (its list entry),
    uses: how many times they are asked for, miss: the paths asked for that the zip does not hold, big: the files over the limit (by the
    zip's own list), odd: the files not named as a picture, find(src, base): the zip's file a src means (null: none), photos: how many of
    want are photos of the descriptions, ic: the same for the pins' own icons (ih: the path the reader kept) { n, uses, miss, big, odd, web:
    how many pins have an icon on the internet (never fetched) }, web and out: (beta 7.57) how many pictures are no path in the zip at all:
    on the internet (http, https: never fetched, shown as a link) and any other (data:, file:, a disk's path, a key the file wrote: [picture]) }.
    A zip with no list (a KML alone): every path is a miss. Nothing is read here. */
function picPlan(items, list, o) {
  o = o || {}; const ix = zipIndex(list), max = o.max > 0 ? o.max : PIC_MAX, want = new Map(), ph = new Set(), miss = new Set(), big = new Set(), odd = new Set(); let uses = 0;
  const I = { want: new Set(), uses: 0, miss: new Set(), big: new Set(), odd: new Set(), web: 0 }; // ((beta 7.57, Globe icons) the pins' own icons, counted apart)
  const web = new Set(), out = new Set(); // ((beta 7.57, Globe import) the pictures that are no file of the zip, counted to be said: web, on the internet (never fetched: a link); out, any other (data:, file:, a disk's path, a path out of the zip, a key the file wrote: [picture]))
  const find = (src, base) => { const a = relPath(src, base); if (!a) return null; return ix.find(a) || (base ? ix.find(relPath(src, '')) : null); }; // (seen from its KML's folder, else from the zip's top)
  const ask = (src, base, ic) => { const path = relPath(src, base); if (!path) { const s = ic ? '' : String(src == null ? '' : src).trim(); if (s) (/^https?:/i.test(s) ? web : out).add(s); return; } const en = find(src, base);
    if (!en) (ic ? I.miss : miss).add(path); else if (!PIC_NAME.test(en.name)) (ic ? I.odd : odd).add(en.name); else if (en.usize > max) (ic ? I.big : big).add(en.name); else { want.set(en.name, en); if (ic) { I.want.add(en.name); I.uses++; } else { ph.add(en.name); uses++; } } };
  for (const it of items || []) { const d = it.desc; if (it.icw) I.web++; const base = (it.ih || (d && d.length >= 10)) && o.baseOf ? o.baseOf(it) : '';
    if (it.ih) ask(it.ih, base, true);
    if (!d || d.length < 10 || d.search(/<img\b/i) < 0) continue; for (const src of imgSrcs(d)) ask(src, base, false); }
  return { want: [...want.values()], photos: ph.size, uses, miss: [...miss], big: [...big], odd: [...odd], web: web.size, out: out.size, find, ic: { n: I.want.size, uses: I.uses, miss: [...I.miss], big: [...I.big], odd: [...I.odd], web: I.web } };
}
/** The nodes under a parsed HTML node, as a plain list that is safe to show: a text is a string, a tag is { t, a, k } (t: one of the
    tags that only show words; a: href, colspan, rowspan; k: what it holds). A tag not known is left out and what it holds is kept; a
    script, a style, a frame, a form or a drawing goes with all it holds. A picture: (beta 7.57) one the Globe keeps (its src is the
    Globe's own key) is { t: 'img', a: { pic: its hash, w: its width if the file gave one, no wider than o.maxW (440), alt } }: the
    screen makes the picture itself, from what it keeps; any other becomes a link to it (http, https) or the word [picture], as before
    (data:, javascript:, blob:, file:, a path: never a picture). o.max: at most so many nodes (4,000), then cut: true. Needs no screen:
    a node is read by nodeType, localName, childNodes, nodeValue and getAttribute only. */
function safeTree(root, o) {
  o = o || {}; let left = o.max || 4000, cut = false;
  const add = (out, x) => { if (typeof x === 'string') { if (!x) return; if (typeof out[out.length - 1] === 'string') out[out.length - 1] += x; else out.push(x); } else out.push(x); };
  const attr = (n, k) => { try { const v = n.getAttribute ? n.getAttribute(k) : null; return v == null ? '' : String(v); } catch (e) { return ''; } };
  const kids = (n, d) => { const out = [], K = (n && n.childNodes) || []; for (let i = 0; i < K.length; i++) one(K[i], d, out); return out; };
  function one(n, d, out) {
    if (!n) return; if (left <= 0 || d > 60) { cut = true; return; }
    if (n.nodeType === 3) { left--; add(out, String(n.nodeValue == null ? '' : n.nodeValue)); return; }
    if (n.nodeType !== 1) return;
    if (n.namespaceURI && n.namespaceURI !== 'http://www.w3.org/1999/xhtml') return; // (a drawing, a formula: not words)
    let t = String(n.localName || n.nodeName || '').toLowerCase(); if (H_DROP.has(t)) return;
    left--;
    if (t === 'img') { const src = attr(n, 'src'), pic = picOf(src), u = !pic && /^https?:/i.test(src.trim()) ? safeUrl(src) : '', alt = attr(n, 'alt').trim().slice(0, 80);
      if (pic) { const a = { pic }, w = /^\s*\d{1,5}\s*(px)?\s*$/i.test(attr(n, 'width')) ? parseInt(attr(n, 'width'), 10) : 0; if (w > 0) a.w = Math.max(16, Math.min(w, o.maxW > 0 ? +o.maxW : PIC_W)); if (alt) a.alt = alt; out.push({ t: 'img', a }); } // (the Globe's own key: the one picture there is)
      else if (u) out.push({ t: 'a', a: { href: u }, k: [alt || 'Picture'] }); else add(out, alt ? `[${alt}]` : '[picture]'); return; }
    t = H_AS[t] || t;
    if (!H_KEEP.has(t)) { for (const k of kids(n, d + 1)) add(out, k); return; }
    if (H_VOID.has(t)) { out.push({ t }); return; }
    const a = {};
    if (t === 'a') { const u = safeUrl(attr(n, 'href')); if (u) a.href = u; else t = 'span'; }
    if (t === 'td' || t === 'th') for (const k of ['colspan', 'rowspan']) { const v = parseInt(attr(n, k), 10); if (v > 1 && v <= 100) a[k] = v; }
    out.push({ t, a, k: kids(n, d + 1) });
  }
  return { tree: kids(root, 0), cut };
}
/* ---- the Globe's backup (beta 7.57, C7): what its files are called in a ZIP, and its head (globe/globe.json) made and read ----
   The same files make the Globe's own backup and, on a computer, go into the project's backup: globe/globe.json (the head: what it is, when it
   was made, how many items, the CRC-32 of each part, the counters, the looks used last, the pictures), globe/items/0.json, 1.json… (the items
   as they are, in the order of the Layers, 1,000 a part), globe/img/<hash>.<jpg|png|gif|webp> (each picture kept with the plan, once). */
const BAK_HEAD = 'globe/globe.json', BAK_PART = 1000, bakPart = (i) => `globe/items/${i}.json`, bakPic = (h, t) => `globe/img/${h}${PIC_EXT[t] ? `.${PIC_EXT[t]}` : ''}`;
/** The head of a backup from what the screen gives: { made (ISO), n, sums (each part's CRC-32), seq, cnt, last, pics: [{ h, f, t, n, s, c }] }. */
function bakHead(o) { return { app: 'G-eSAA', kind: 'globe', v: 1, made: o.made, n: o.n, sums: o.sums, seq: o.seq, cnt: o.cnt, last: o.last, pics: o.pics, ...(o.off ? { off: true } : {}) }; } // ((beta 7.66, B13) off: every layer hidden for now
/** A backup's head as read (JSON.parse of globe/globe.json): checked, or null when it is not one this app reads (another kind, a later
    version). The pictures: each a hash of 32 hex once, its file under globe/img/; the rest of what it says is checked where it is used. */
function bakRead(h) {
  if (!h || typeof h !== 'object' || h.kind !== 'globe' || h.v !== 1 || !Array.isArray(h.sums) || !Array.isArray(h.pics)) return null;
  const int = (v) => (Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0), pics = [], seen = new Set();
  for (const p of h.pics) { const hh = p && String(p.h); if (!p || !/^[0-9a-f]{32}$/.test(hh) || seen.has(hh) || typeof p.f !== 'string' || !p.f.startsWith('globe/img/') || p.f.length > 300) continue; seen.add(hh); pics.push({ h: hh, f: p.f, n: String(p.n == null ? '' : p.n).slice(0, 200) }); }
  return { n: int(h.n), sums: h.sums.map((x) => int(x) >>> 0), seq: int(h.seq), cnt: h.cnt && typeof h.cnt === 'object' ? h.cnt : {}, last: h.last && typeof h.last === 'object' ? h.last : {}, pics,
    made: typeof h.made === 'string' && h.made.length < 40 && !Number.isNaN(Date.parse(h.made)) ? h.made : '', ...(h.off === true ? { off: true } : {}) };
}
const fileSafe = (t) => String(t).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'plan';

return { sheet, dist, lineLen, polyArea, enOf, lenLL, areaLL, fmtLen, fmtArea, fmtLL, parseLatLon, rankText, rankAll, RANK_EXACT, RANK_WORD, RANK_PART,
  rtRoute, rtRouteLL, rtBox, boxIn, rtLongWay, rtCandidates, rtEndJoins, RT_MAX_ROADS, RT_MIN_MARGIN, RT_REACH, RT_JOIN,
  xmlEsc, kmlColor, kmlIconFile, buildGlobeKml, kmlPieces, crc32, crcAdd, makeZip, zipPack, zipList, zipDir, zipStream, zipRead, kmzKmls, kmzEach, textPump, xmlParse, xmlFeed,
  kmlColorRead, kmlRead, kmlReader, csvParse, csvPins, csvReader,
  listIndex, kidsOf, under, setVis, visState, someOff, shareLook, sharedOf, moveItems, topsOf, copyItems, pasteItems, SHARE_KEYS, fileSafe,
  isHtml, htmlBlocks, safeUrl, linkParts, safeTree, picKey, picOf, PIC_MAX, PIC_EXT, picType, sha256, picHash, imgMap, imgSrcs, relPath, zipIndex, picPlan, picSrc, picNamer,
  BAK_HEAD, BAK_PART, bakPart, bakPic, bakHead, bakRead };
});