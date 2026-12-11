/* G-eSAA Globe (beta 7.51): the table-top plan on a computer. The owner (7 Dec): "a new button on the app with a icon image of globe/earth (themed
   blue), this will only be shown by default to replace camera capture at the center tab of the app for desktop or non mobile devices, for this button
   aims not to draw a plan but to create a table top high level plan in kmz format that will then pass on to the contract for survey"; "its function
   is to create a folder, pin (w/ variety of choices and colors) and polygon, line/path/polyline. these elements can: set a name, changes
   transparency, Changes color, changes width/height, able to store extended data and show if clicked"; "a Layer pane that is collapsible/expand+scroll
   if too many … layer first then the projects"; "search bar … above the layer pane" (a site, an ID or a lat/long, as his Quick Find 1.12.0); a path
   that follows the roads of the road packs on the device (the behaviour of his Route Drawer 1.11.0). After the demos (9 and 11 Dec): a right-click
   menu on a folder and on every element (New…, Import, Export, Edit, Delete; "allow export on each element when right clicked"); the layers kept on
   the device; one small tool bar; right-click undoes, Enter finishes, a path goes on from the end clicked; colours for names, pins, paths, polygons;
   CSV and KMZ / KML read in; the editor as a small window with tabs; "allow to adjust the layer+project pane size by the user"; "deselecting a folder
   should deselect all under it"; "allow folder selection to be edited (right clicked) and share the same style+icon"; "ensure ASDW or arrow keys is
   usable" (the app's own map keys stay as they are: the Globe's menus and windows take only their own keys).
   (beta 7.52, two views) The owner (11 Dec, on 7.51): "Clicking Capture icon goes back to previous View and the Globe icon will go here.. meaning the
   user can swap view same as this was before … in Globe, the record on the left lower tab should be hidden and if it is in capture then go to
   photo2 view" (his photo 2: the screen before 7.51). So a computer has two views, and the small round button under the location button swaps them:
   the Globe view (Globe in the middle of the bottom bar, the small camera under the location button, the Layers in the pane) and the Capture view
   (the screen as it was: Capture in the middle, the capture list above the bottom bar, the small Globe under the location button; the Layers and
   what the Globe drew are put away, Find stays). The view used last is kept (S.pane.gcap); the first time: the Globe view.
   The parts with no screen are in globecore.js (window.GeGlobeCore; tests/globe.test.cjs). This file is the screen: app.js calls GeGlobe.init(api) as
   it starts, GeGlobe.layout(onAComputer) when the screen changes, and asks GeGlobe.busy() before it loads a new version by itself.
   The layers are kept in their own database on the device (IndexedDB "polecam-globe"), apart from the projects.
   The app log gets counts and kinds only: never a coordinate, a name or what was typed in Find. */
(function () {
'use strict';
const C = window.GeGlobeCore;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let A = null, map = null, L = null, ready = false; // the app's own parts, given by app.js (init)
const isMac = /Mac|iPhone|iPad/.test((typeof navigator !== 'undefined' && (navigator.platform || navigator.userAgent)) || '');
const say = (text, ms, logAs) => { if (A) A.toast(text, ms || 4200, logAs == null ? text : logAs); };
const log = (k, o) => { try { if (A && A.log) A.log(k, o || {}); } catch (e) { /* the log is never in the way */ } };
const typing = (t) => !!(A && A.typingIn(t));

/* ================= the pictures ================= */
const COLS = ['#e03131', '#e8590c', '#f2b705', '#2f9e44', '#0c8599', '#1c7ed6', '#5c7cfa', '#ae3ec9', '#e6007e', '#495057', '#ffffff', '#000000'];
const STK = (p, c) => `<path d="${p}" fill="none" stroke="#fff" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
const ICONS = [ // b: it stands on its place (anchored at its foot); else it sits on its middle. ax: where its foot is across it (0 to 1)
  { id: 'pin', n: 'Pin', b: 1, d: (c) => `<path d="M16 30.5S6.5 20.6 6.5 13a9.5 9.5 0 0 1 19 0c0 7.6-9.5 17.5-9.5 17.5Z" fill="${c}" stroke="#fff" stroke-width="1.6"/><circle cx="16" cy="13" r="3.6" fill="#fff"/>` },
  { id: 'dot', n: 'Dot', d: (c) => `<circle cx="16" cy="16" r="9.5" fill="${c}" stroke="#fff" stroke-width="2"/>` },
  { id: 'square', n: 'Square', d: (c) => `<rect x="6.5" y="6.5" width="19" height="19" rx="2.5" fill="${c}" stroke="#fff" stroke-width="2"/>` },
  { id: 'diamond', n: 'Diamond', d: (c) => `<path d="M16 3.5 28.5 16 16 28.5 3.5 16Z" fill="${c}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>` },
  { id: 'triangle', n: 'Triangle', d: (c) => `<path d="M16 4.5 29 27H3Z" fill="${c}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>` },
  { id: 'star', n: 'Star', d: (c) => `<path d="M16 2.8l3.9 8.3 9.1 1.2-6.7 6.3 1.7 9-8-4.4-8 4.4 1.7-9L3 12.3l9.1-1.2Z" fill="${c}" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>` },
  { id: 'flag', n: 'Flag', b: 1, ax: 0.3125, d: (c) => `<path d="M10 30.5V3.5" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M10 4.5h18l-4.8 6 4.8 6H10Z" fill="${c}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 30.5V3.5" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>` },
  { id: 'tower', n: 'Tower', b: 1, d: (c) => STK('M16 3 8.5 30M16 3l7.5 27M11.3 20h9.4M13.2 13h5.6M10 26l10.7-6M22 26l-10.7-6', c) },
  { id: 'building', n: 'Building', b: 1, d: (c) => `<path d="M5.5 30V11.5L16 4.5l10.5 7V30Z" fill="${c}" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="M11 15h3v3h-3zM18 15h3v3h-3zM11 21h3v3h-3zM18 21h3v3h-3z" fill="#fff"/>` },
  { id: 'cabinet', n: 'Cabinet', b: 1, d: (c) => `<path d="M10.5 27v3.5M21.5 27v3.5" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M10.5 27v3.5M21.5 27v3.5" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/><rect x="7" y="5" width="18" height="22" rx="2" fill="${c}" stroke="#fff" stroke-width="1.8"/><path d="M16 6.5v19M13 15v3M19 15v3" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>` },
  { id: 'pole', n: 'Pole', b: 1, d: (c) => STK('M16 30.5V4M8.5 9.5h15M10.5 9.5v-3M21.5 9.5v-3M11.5 15h9', c) },
  { id: 'home', n: 'House', d: (c) => `<path d="M4 16.5 16 5l12 11.5h-3.5V27h-17V16.5Z" fill="${c}" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><rect x="13.5" y="19" width="5" height="8" fill="#fff"/>` },
];
const iconOf = (id) => ICONS.find((x) => x.id === id) || ICONS[0];
const hexOk = (c) => (/^#[0-9a-f]{6}$/i.test(String(c)) ? String(c).toLowerCase() : '#1c7ed6'); // (a colour is only ever #rrggbb)
const hexOr = (c, d) => (/^#[0-9a-f]{6}$/i.test(String(c)) ? String(c).toLowerCase() : d);
const numIn = (v, d, lo, hi) => { v = +v; return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const okLL = (lat, lon) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
const pinSvg = (icon, color, px) => `<svg xmlns="http://www.w3.org/2000/svg" width="${+px}" height="${+px}" viewBox="0 0 32 32">${iconOf(icon).d(hexOk(color))}</svg>`;
const I_ED = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4"/></svg>';
const I_DEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>';
const I_X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.3"/></svg>';
const I_CHEV = '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const MI = {
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 10.5v5M9.5 13h5"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 21s-6.5-5.8-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 15.2 12 21 12 21Z"/><circle cx="12" cy="9.8" r="2.3"/></svg>',
  line: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m5 18 4.5-9 5 5L19 6"/><circle cx="5" cy="18" r="1.8" fill="currentColor"/><circle cx="19" cy="6" r="1.8" fill="currentColor"/></svg>',
  poly: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 4 20 10 17 19H7L4 10Z" fill="currentColor" fill-opacity=".18"/></svg>',
  imp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 15V3M7 8l5-5 5 5M4 17v3h16v-3"/></svg>',
  exp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12M7 10l5 5 5-5M4 17v3h16v-3"/></svg>',
  zoom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
};
const SW_FOLDER = '<svg viewBox="0 0 24 24" fill="#f2b705" stroke="#b58900" stroke-width="1.4" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
const swatch = (it) => (it.type === 'folder' ? SW_FOLDER : it.type === 'pin' ? pinSvg(it.icon, it.color, 20) : it.type === 'line' ? `<svg viewBox="0 0 24 24"><path d="m3 18 6-9 5 5 7-9" fill="none" stroke="${hexOk(it.color)}" stroke-width="${Math.min(5, Math.max(2, it.width * 0.7))}" stroke-linejoin="round" stroke-linecap="round" opacity="${+it.op}"/></svg>` : `<svg viewBox="0 0 24 24"><path d="M12 3.5 21 10l-3.4 10.5H6.4L3 10Z" fill="${hexOk(it.fill)}" fill-opacity="${+it.fop}" stroke="${hexOk(it.color)}" stroke-width="2" stroke-linejoin="round"/></svg>`);

/* ================= the layers: folders, pins, paths, polygons ================= */
const TYPE = { folder: 'Folder', pin: 'Pin', line: 'Path', poly: 'Polygon' };
const LAST0 = () => ({ pin: { icon: 'pin', color: '#e03131', size: 1, op: 1, label: true, lcol: null }, line: { color: '#e8590c', width: 4, op: 1, label: false, lcol: null }, poly: { color: '#2f9e44', width: 2, fill: '#2f9e44', fop: 0.3, label: false, lcol: null } });
const G = { items: [], seq: 0, sel: null, edit: null, on: false, tab: 'desc', hOn: false, lay: new Map(), last: LAST0(), n: { folder: 0, pin: 0, line: 0, poly: 0 }, loaded: false };
const gi = (id) => G.items.find((x) => x.id === id);
const kids = (pid) => G.items.filter((x) => (x.parent || null) === (pid || null));
const gVis = (it) => { for (let x = it; x; x = x.parent ? gi(x.parent) : null) if (x.vis === false) return false; return true; };
const gUnder = (it, top) => { for (let x = it; x; x = x.parent ? gi(x.parent) : null) if (x.id === top.id) return true; return false; };
const gAdd = (o) => { const it = { id: `g${++G.seq}`, vis: true, desc: '', data: [], parent: null, ...o }; G.items.push(it); return it; };
const gPath = (it) => { const out = []; for (let x = it.parent ? gi(it.parent) : null; x; x = x.parent ? gi(x.parent) : null) out.unshift(x.name); return out.join(' › '); };
const gMeta = (it) => (it.type === 'line' ? C.fmtLen(C.lenLL(it.pts)) : it.type === 'poly' ? C.fmtArea(C.areaLL(it.pts)) : it.type === 'folder' ? String(kids(it.id).length) : '');
const gAt = (it) => (it.type === 'pin' ? [it.lat, it.lon] : it.type === 'line' ? it.pts[Math.floor(it.pts.length / 2)] : [it.pts.reduce((s, p) => s + p[0], 0) / it.pts.length, it.pts.reduce((s, p) => s + p[1], 0) / it.pts.length]);
/** Where a new item goes: the folder selected in the Layers pane (or the folder of the item selected), else the first folder. */
function gTarget() { const s = G.sel && gi(G.sel); if (s) return s.type === 'folder' ? s.id : s.parent; const f = kids(null).find((x) => x.type === 'folder'); return f ? f.id : null; }
/** One item as the Globe keeps it, from what a file or the device's store gave (null: not an item).
    Every text is cut to a length, every number kept in its range, every colour #rrggbb, every place on the Earth. */
function gClean(o) {
  if (!o || !Object.prototype.hasOwnProperty.call(TYPE, o.type)) return null;
  const it = { id: String(o.id || ''), type: o.type, name: String(o.name == null ? '' : o.name).slice(0, 200) || TYPE[o.type], parent: o.parent == null ? null : String(o.parent), vis: o.vis !== false, desc: String(o.desc == null ? '' : o.desc).slice(0, 4000),
    data: Array.isArray(o.data) ? o.data.slice(0, 200).map((r) => ({ k: String((r && r.k) == null ? '' : r.k).slice(0, 200), v: String((r && r.v) == null ? '' : r.v).slice(0, 2000) })) : [] };
  if (o.type === 'folder') { it.open = o.open !== false; return it; }
  it.lcol = hexOr(o.lcol, null); it.label = o.type === 'pin' ? o.label !== false : o.label === true;
  if (o.type === 'pin') { const lat = +o.lat, lon = +o.lon; if (!okLL(lat, lon)) return null; return Object.assign(it, { lat, lon, icon: iconOf(o.icon).id, color: hexOr(o.color, '#e03131'), size: numIn(o.size, 1, 0.6, 2.4), op: numIn(o.op, 1, 0.1, 1) }); }
  const pts = Array.isArray(o.pts) ? o.pts.map((q) => [+(q && q[0]), +(q && q[1])]).filter((q) => okLL(q[0], q[1])) : [];
  if (o.type === 'line') return pts.length < 2 ? null : Object.assign(it, { pts, color: hexOr(o.color, '#e8590c'), width: numIn(o.width, 4, 1, 14), op: numIn(o.op, 1, 0.1, 1) });
  return pts.length < 3 ? null : Object.assign(it, { pts, color: hexOr(o.color, '#2f9e44'), width: numIn(o.width, 2, 1, 14), fill: hexOr(o.fill, '#2f9e44'), fop: numIn(o.fop, 0.3, 0, 1) });
}

/* ---- kept on the device: their own database (IndexedDB "polecam-globe"), saved a moment after each change ---- */
const DB = 'polecam-globe', ST = 'kv', KEY = 'layers', LS_ED = 'gesaa.globe.ed';
function dbOpen() { return new Promise((res, rej) => { let rq; try { rq = indexedDB.open(DB, 1); } catch (e) { rej(e); return; } rq.onupgradeneeded = () => { rq.result.createObjectStore(ST); }; rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error || new Error('db')); rq.onblocked = () => rej(new Error('blocked')); }); }
async function dbGet(k) { const db = await dbOpen(); try { return await new Promise((res, rej) => { const rq = db.transaction(ST).objectStore(ST).get(k); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); }); } finally { db.close(); } }
async function dbPut(k, v) { const db = await dbOpen(); try { await new Promise((res, rej) => { const tx = db.transaction(ST, 'readwrite'); tx.objectStore(ST).put(v, k); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('abort')); }); } finally { db.close(); } }
let saveT = 0, saveOk = true, saveDue = false, saving = Promise.resolve();
function gSaveNow() {
  clearTimeout(saveT); if (!saveDue || !G.loaded) return saving; saveDue = false; // (never before the kept layers were read: an empty list would replace them)
  const snap = JSON.parse(JSON.stringify({ v: 1, seq: G.seq, n: G.n, last: G.last, items: G.items }));
  saving = saving.then(() => dbPut(KEY, snap)).then(() => { saveOk = true; }, () => { if (saveOk) say('The Globe’s layers could not be kept on this computer (the browser refused to store them). Export a KMZ to keep them.', 6500, 'Globe: the layers could not be kept'); saveOk = false; });
  return saving;
}
function gSave() { saveDue = true; clearTimeout(saveT); saveT = setTimeout(gSaveNow, 350); }
async function gLoad() {
  let o = null; try { o = await dbGet(KEY); } catch (e) { o = null; }
  try {
    if (o && o.v === 1 && Array.isArray(o.items)) {
      const items = o.items.map(gClean).filter(Boolean), by = new Map(items.map((x) => [x.id, x]));
      if (by.size === items.length && !items.some((x) => !/^g\d{1,9}$/.test(x.id))) {
        for (const it of items) { const f = it.parent && by.get(it.parent); if (it.parent && (!f || f.type !== 'folder')) it.parent = null; }
        for (const it of items) { const seen = new Set([it.id]); for (let x = it; x.parent; x = by.get(x.parent)) { if (seen.has(x.parent)) { x.parent = null; break; } seen.add(x.parent); } } // (a folder is never inside itself)
        G.items = items; G.seq = Math.max(0, ...items.map((x) => +x.id.slice(1)), numIn(o.seq, 0, 0, 1e9));
        const n = o.n || {}, c = (t) => items.filter((x) => x.type === t).length; G.n = { folder: numIn(n.folder, c('folder'), 0, 1e9), pin: numIn(n.pin, c('pin'), 0, 1e9), line: numIn(n.line, c('line'), 0, 1e9), poly: numIn(n.poly, c('poly'), 0, 1e9) };
        const last = LAST0(), ol = o.last || {}; for (const t of ['pin', 'line', 'poly']) { const k = gClean({ ...last[t], ...(ol[t] || {}), type: t, lat: 0, lon: 0, pts: [[0, 0], [0, 1], [1, 1]] }); if (k) for (const f of Object.keys(last[t])) last[t][f] = k[f]; } G.last = last;
      }
    }
  } catch (e) { /* what was kept could not be read: an empty list */ }
  G.loaded = true;
}

/* ================= on the map ================= */
let gLayer = null, dLayer = null, fLayer = null;
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
/** The name's colour, when one was chosen (with a rim it can be read on: dark round a light colour, white round a dark one). */
const lblCss = (it) => { if (!it.lcol) return ''; const c = hexOk(it.lcol), h = lum(c) > 0.6 ? '#132033' : '#fff'; return `color:${c};text-shadow:0 0 3px ${h},0 0 3px ${h},0 0 2px ${h}`; };
const desk = () => !!(ready && A.desk()); // (the Globe is a computer's: on a phone or a tablet nothing of it is on the map)
const capView = () => !!(A && (A.pane() || {}).gcap); // ((beta 7.52, two views) the Capture view: the screen as before, the Globe put away)
const shown = () => desk() && !capView(); // the Globe's layers and tools: on a computer, in the Globe view
function gDraw() {
  if (!ready) return; gLayer.clearLayers(); G.lay.clear(); if (!shown()) return;
  const nameAt = (it) => L.marker(gAt(it), { interactive: false, keyboard: false, icon: L.divIcon({ className: '', iconSize: [0, 0], html: `<span class="gg-pl mid" style="${lblCss(it)}">${esc(it.name)}</span>` }) }).addTo(gLayer);
  // a path's two ends: click one to go on drawing from that end
  const ends = (it) => { for (const end of ['start', 'end']) { const q = end === 'start' ? it.pts[0] : it.pts[it.pts.length - 1];
    L.marker(q, { keyboard: false, zIndexOffset: 800, title: `Continue ${it.name} from this end`, icon: L.divIcon({ className: 'gg-keep', iconSize: [20, 20], iconAnchor: [10, 10], html: '<div class="gg-end">+</div>' }) })
      .on('click', (e) => { L.DomEvent.stopPropagation(e); if (D && D.tool === 'line' && !D.start) contStart(it.id, end); else if (D) drawTap(e.latlng, e.originalEvent); else contFrom(it.id, end); }).addTo(gLayer); } };
  const walk = (pid) => kids(pid).forEach((it) => {
    if (it.type === 'folder') { walk(it.id); return; }
    if (!gVis(it)) return;
    const sel = it.id === G.sel, click = (e) => { L.DomEvent.stopPropagation(e); if (D) { drawTap(e.latlng, e.originalEvent); return; } gPick(it.id, it.type === 'pin' ? null : e.latlng); };
    const menu = (e) => { if (D) return; L.DomEvent.stopPropagation(e); if (e.originalEvent) { e.originalEvent.preventDefault(); G.sel = it.id; gDraw(); layRender(); itemMenu(it, e.originalEvent.clientX, e.originalEvent.clientY); } };
    let l;
    if (it.type === 'pin') {
      const I = iconOf(it.icon), px = Math.round(30 * it.size);
      l = L.marker([it.lat, it.lon], { draggable: G.edit === it.id, keyboard: false, icon: L.divIcon({ className: 'gg-i', iconSize: [px, px], iconAnchor: [px * (I.ax || 0.5), I.b ? px * 0.955 : px / 2], popupAnchor: [0, 0],
        html: `<div class="gg-pin${sel ? ' sel' : ''}" style="opacity:${+it.op}">${pinSvg(it.icon, it.color, px)}</div>${it.label !== false ? `<span class="gg-pl" style="left:${px + 2}px;top:${Math.round(px / 2 - 9)}px;${lblCss(it)}">${esc(it.name)}</span>` : ''}` }) });
      l.on('dragend', () => { const ll = l.getLatLng(); it.lat = ll.lat; it.lon = ll.lng; edRender(); gSave(); });
    } else if (it.type === 'line') {
      if (sel) L.polyline(it.pts, { color: '#ffd43b', weight: it.width + 9, opacity: 0.6, interactive: false }).addTo(gLayer);
      L.polyline(it.pts, { color: it.color, weight: it.width, opacity: it.op, lineJoin: 'round', interactive: false }).addTo(gLayer);
      l = L.polyline(it.pts, { opacity: 0, weight: Math.max(16, it.width + 8), className: 'gg-i' }); // (a wider line to click on)
      if (it.label === true) nameAt(it);
      if (G.hOn || (sel && G.on && !D)) ends(it);
    } else {
      if (sel) L.polygon(it.pts, { color: '#ffd43b', weight: it.width + 9, opacity: 0.6, fill: false, interactive: false }).addTo(gLayer);
      l = L.polygon(it.pts, { color: it.color, weight: it.width, opacity: 1, fillColor: it.fill, fillOpacity: it.fop, className: 'gg-i' });
      if (it.label === true) nameAt(it);
    }
    l.on('click', click).on('contextmenu', menu).addTo(gLayer); G.lay.set(it.id, l);
  });
  walk(null);
}
let gDrawT = 0; // (while a field is typed in or a slider dragged: once a frame at most)
function gDrawSoon() { if (gDrawT) return; gDrawT = requestAnimationFrame(() => { gDrawT = 0; gDraw(); }); }
function ballHtml(it) {
  const rows = (it.data || []).filter((r) => String(r.k || '').trim());
  const k = it.type === 'pin' ? C.fmtLL(it.lat, it.lon) : it.type === 'line' ? `Length ${C.fmtLen(C.lenLL(it.pts))}` : `Area ${C.fmtArea(C.areaLL(it.pts))} · round it ${C.fmtLen(C.lenLL([...it.pts, it.pts[0]]))}`;
  return `<div class="gg-ball"><b class="n">${esc(it.name)}</b><div class="k">${TYPE[it.type]}${gPath(it) ? ` · ${esc(gPath(it))}` : ''} · ${k}</div>${String(it.desc || '').trim() ? `<div class="d">${esc(it.desc)}</div>` : ''}${rows.length ? `<table>${rows.map((r) => `<tr><td>${esc(r.k)}</td><td>${esc(r.v)}</td></tr>`).join('')}</table>` : ''}<div class="row"><button type="button" class="gg-b primary" data-ggball="edit" data-id="${it.id}">Edit</button><button type="button" class="gg-b" data-ggball="zoom" data-id="${it.id}">Zoom to it</button></div></div>`;
}
function gPick(id, at) { const it = gi(id); if (!it) return; G.sel = id; gDraw(); layRender(); L.popup({ maxWidth: 300, offset: it.type === 'pin' ? [0, -Math.round(22 * it.size)] : [0, -4] }).setLatLng(at || gAt(it)).setContent(ballHtml(it)).openOn(map); }
// Leaflet drops a move asked for while a zoom is still animating (Enter pressed twice, quickly): keep the last one and make it then.
let jumpTo = null;
function jump(ll, z) {
  if (map._animatingZoom) { if (!jumpTo) map.once('zoomend', () => { const j = jumpTo; jumpTo = null; if (j) jump(j[0], j[1]); }); jumpTo = [ll, z]; return; }
  jumpTo = null; map.setView(ll, Math.min(z, map.getMaxZoom() || 21), { animate: false });
}
function gZoom(it) { if (it.type === 'pin') jump([it.lat, it.lon], Math.max(map.getZoom(), 17)); else map.fitBounds(L.latLngBounds(it.pts).pad(0.25), { maxZoom: 18, animate: false }); }
async function gDelete(id) {
  const it = gi(id); if (!it) return; const all = C.under(G.items, id).map((x) => x.id);
  const yes = await A.ask(`Delete “${it.name}”?`, it.type === 'folder' && all.length > 1 ? `The folder and the ${all.length - 1} item${all.length === 2 ? '' : 's'} in it are removed from the Layers.` : 'It is removed from the Layers.', [{ label: 'Cancel', value: false }, { label: 'Delete', value: true, primary: true }]);
  if (!yes || !gi(id)) return;
  G.items = G.items.filter((x) => !all.includes(x.id)); if (all.includes(G.sel)) G.sel = null; if (all.includes(G.edit)) edClose(); map.closePopup(); gDraw(); layRender(); log('globe.delete', { type: it.type, n: all.length });
}

/* ================= the Layers pane ================= */
function layRender() {
  if (!ready) return; const H = []; $('ggLayN').textContent = G.items.filter((x) => x.type !== 'folder').length;
  const walk = (pid, d) => kids(pid).forEach((it) => { const f = it.type === 'folder', op = it.open !== false, vs = f ? C.visState(G.items, it.id) : it.vis !== false ? 'on' : 'off';
    H.push(`<div class="gg-lrow${f ? ' fold' : ''}${it.id === G.sel ? ' sel' : ''}${gVis(it) ? '' : ' off'}" data-id="${it.id}" style="padding-left:${3 + d * 12}px">${f ? `<button type="button" class="tw" data-a="tw" aria-expanded="${op}" aria-label="${op ? 'Close' : 'Open'} the folder ${esc(it.name)}">${op ? '▾' : '▸'}</button>` : '<i class="tw"></i>'}<input type="checkbox" data-a="vis" id="ggv_${it.id}" ${vs !== 'off' ? 'checked' : ''}${vs === 'some' ? ' data-some="1"' : ''} aria-label="Show ${esc(it.name)} on the map${f ? ' (and everything in it)' : ''}"><span class="sw">${swatch(it)}</span><button type="button" class="nm" data-a="go" title="${f ? 'Right-click: new folder, pin, path, polygon, import, export, edit' : 'Click: the map goes there. Right-click: edit, export, delete'}">${esc(it.name)}</button><span class="mt">${gMeta(it)}</span><button type="button" class="ib" data-a="edit" aria-label="Edit ${esc(it.name)}" title="Edit">${I_ED}</button><button type="button" class="ib" data-a="del" aria-label="Delete ${esc(it.name)}" title="Delete">${I_DEL}</button></div>`);
    if (f && op) walk(it.id, d + 1); });
  walk(null, 0);
  $('ggRows').innerHTML = H.join('') || '<p class="gg-hint">Empty. Right-click here for a new folder, pin, path or polygon, or use Import.</p>';
  $('ggRows').querySelectorAll('input[data-some]').forEach((b) => { b.indeterminate = true; }); // (a folder with something in it unticked)
  if (G.loaded) gSave();
}
function layWire() {
  $('ggRows').addEventListener('click', (e) => {
    const row = e.target.closest('.gg-lrow'), a = e.target.closest('[data-a]'); if (!row || !a) return; const it = gi(row.dataset.id); if (!it) return;
    if (a.dataset.a === 'tw') { it.open = it.open === false; layRender(); }
    else if (a.dataset.a === 'go') { if (it.type === 'folder') { G.sel = it.id; gDraw(); layRender(); } else { if (!gVis(it)) { C.setVis(G.items, it.id, true); } gZoom(it); gPick(it.id); } }
    else if (a.dataset.a === 'edit') edOpen(it.id);
    else if (a.dataset.a === 'del') gDelete(it.id);
  });
  // a tick: a folder's goes to everything under it, on or off (11 Dec: "deselecting a folder should deselect all under it")
  $('ggRows').addEventListener('change', (e) => { if (e.target.dataset.a !== 'vis') return; const it = gi(e.target.closest('.gg-lrow').dataset.id); if (it) { C.setVis(G.items, it.id, e.target.checked); gDraw(); layRender(); } });
  $('ggLayAdd').addEventListener('click', () => addFolder());
  $('ggLayImport').addEventListener('click', () => impPick());
  $('ggLayTog').addEventListener('click', () => { const st = A.pane(); st.gclosed = !st.gclosed; A.persist(); paneApply(); });
  $('ggLay').addEventListener('contextmenu', (e) => { // (a row: its own menu; the pane's title or an empty part: the menu for the whole list)
    if (!shown()) return; e.preventDefault();
    const row = e.target.closest('.gg-lrow'), it = row && gi(row.dataset.id);
    if (it) { G.sel = it.id; gDraw(); layRender(); itemMenu(it, e.clientX, e.clientY); } else folderMenu(null, e.clientX, e.clientY);
  });
  $('ggRows').addEventListener('keydown', (e) => { // (the menu key, or Shift+F10, on a row: the same menu)
    if (e.key !== 'ContextMenu' && !(e.shiftKey && e.key === 'F10')) return; const row = e.target.closest('.gg-lrow'), it = row && gi(row.dataset.id); if (!it) return;
    e.preventDefault(); const r = row.getBoundingClientRect(); itemMenu(it, r.left + 44, r.bottom - 4);
  });
  // the line between Layers and Projects: drag it (or the arrow keys); a double-click puts the usual height back (11 Dec: "allow to adjust the
  // layer+project pane size by the user"; the pane's width: its right edge, as before)
  const g = $('ggSplit'); let drag = null;
  const lim = (h) => Math.round(Math.max(70, Math.min(h, $('projPane').clientHeight - $('ggFind').offsetHeight - 150)));
  const put = (h) => { A.pane().gh = lim(h); paneApply(); };
  g.addEventListener('pointerdown', (e) => { if (!shown() || A.pane().gclosed) return; drag = { y: e.clientY, h: $('ggLay').offsetHeight }; try { g.setPointerCapture(e.pointerId); } catch (x) { /* no capture */ } g.classList.add('drag'); document.body.classList.add('gg-rowdrag'); e.preventDefault(); });
  g.addEventListener('pointermove', (e) => { if (drag) put(drag.h + e.clientY - drag.y); });
  const end = () => { if (!drag) return; drag = null; g.classList.remove('drag'); document.body.classList.remove('gg-rowdrag'); A.persist(); log('globe.pane', { h: A.pane().gh }); };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  g.addEventListener('dblclick', () => { delete A.pane().gh; A.persist(); paneApply(); });
  g.addEventListener('keydown', (e) => { if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; e.preventDefault(); if (A.pane().gclosed) return; put($('ggLay').offsetHeight + (e.key === 'ArrowDown' ? 16 : -16)); A.persist(); });
  { // a file dropped on the pane: the same as Import
    const P = $('projPane'), files = (e) => !!(e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files')); let n = 0;
    P.addEventListener('dragenter', (e) => { if (!files(e) || !shown()) return; n++; P.classList.add('gg-drop'); });
    P.addEventListener('dragleave', (e) => { if (!files(e)) return; n = Math.max(0, n - 1); if (!n) P.classList.remove('gg-drop'); });
    P.addEventListener('dragover', (e) => { if (files(e) && shown()) e.preventDefault(); });
    P.addEventListener('drop', (e) => { if (!files(e) || !shown()) return; e.preventDefault(); n = 0; P.classList.remove('gg-drop'); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f && A.idle()) impRead(f); });
  }
}
/** The Layers pane as the user left it: its height (the line dragged) and closed or open. */
function paneApply() {
  const st = A.pane(), P = $('projPane'), Lp = $('ggLay'), closed = !!st.gclosed;
  Lp.classList.toggle('closed', closed); $('ggLayTog').setAttribute('aria-expanded', String(!closed)); $('ggLayTog').title = closed ? 'Open the Layers' : 'Close the Layers';
  if (st.gh && !closed) P.style.setProperty('--ggh', `${Math.round(st.gh)}px`); else P.style.removeProperty('--ggh');
}
function addFolder(pid) { const t = pid !== undefined ? pid : gTarget(), f = gAdd({ type: 'folder', name: `Folder ${++G.n.folder}`, parent: t, open: true }); if (t && gi(t)) gi(t).open = true; G.sel = f.id; layOpen(); layRender(); edOpen(f.id, true); log('globe.add', { type: 'folder' }); }
function layOpen() { const st = A.pane(); let ch = false; if (st.gclosed) { st.gclosed = false; ch = true; } if (!st.open) { A.openPane(); } if (ch) { A.persist(); } paneApply(); }

/* ---- the menu of a right-click: on a folder, on an element, on the empty part of the Layers pane ---- */
let ctxDo = [];
function menuOpen(x, y, title, rows) {
  const M = $('ggCtx'); ctxDo = [];
  M.innerHTML = (title ? `<div class="h">${esc(title)}</div>` : '') + rows.map((r) => (r === '-' ? '<hr>' : `<button type="button" role="menuitem" data-i="${ctxDo.push(r.do) - 1}"${r.danger ? ' class="danger"' : ''}>${r.ico || '<svg viewBox="0 0 24 24"></svg>'}<span>${esc(r.t)}</span></button>`)).join('');
  M.hidden = false; const w = M.offsetWidth, h = M.offsetHeight;
  M.style.left = `${Math.max(6, Math.min(x, window.innerWidth - w - 6))}px`; M.style.top = `${Math.max(6, Math.min(y, window.innerHeight - h - 6))}px`;
  const b = M.querySelector('button'); if (b) b.focus({ preventScroll: true });
}
function menuClose() { const M = $('ggCtx'); if (!M || M.hidden) return; M.hidden = true; ctxDo = []; }
function menuWire() {
  const M = $('ggCtx');
  M.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (!b) return; const f = ctxDo[+b.dataset.i]; menuClose(); if (f) f(); });
  M.addEventListener('contextmenu', (e) => e.preventDefault());
  // (its own arrows: the map's W A S D and arrow keys are not taken while the menu has them)
  M.addEventListener('keydown', (e) => { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault(); const B = [...M.querySelectorAll('button')], i = B.indexOf(document.activeElement); if (B.length) B[(i + (e.key === 'ArrowDown' ? 1 : -1) + B.length) % B.length].focus(); });
  document.addEventListener('pointerdown', (e) => { if (!M.hidden && !(e.target.closest && e.target.closest('#ggCtx'))) menuClose(); }, true);
  window.addEventListener('blur', menuClose); window.addEventListener('resize', menuClose);
}
/** A new folder in this folder, or a tool whose new item goes into it (null: the top of the list). */
function newIn(fid, kind) { if (!shown()) return; if (fid && gi(fid)) { gi(fid).open = true; G.sel = fid; } if (kind === 'folder') { addFolder(fid); return; } if (!globeSet(true)) return; toolStart(kind, fid); layRender(); }
function folderMenu(f, x, y) {
  const fid = f ? f.id : null;
  menuOpen(x, y, f ? f.name : 'Layers', [
    { t: 'New folder', ico: MI.folder, do: () => newIn(fid, 'folder') }, { t: 'New pin', ico: MI.pin, do: () => newIn(fid, 'pin') }, { t: 'New path', ico: MI.line, do: () => newIn(fid, 'line') }, { t: 'New polygon', ico: MI.poly, do: () => newIn(fid, 'poly') },
    '-', { t: 'Import KMZ, KML or CSV…', ico: MI.imp, do: () => impPick(fid) }, { t: f ? 'Export this folder as KMZ' : 'Export KMZ', ico: MI.exp, do: () => kmzOpen(fid) },
    ...(f ? ['-', { t: 'Edit: name, icon and style of all in it', ico: I_ED, do: () => edOpen(f.id, true) }, { t: 'Delete', ico: I_DEL, danger: true, do: () => gDelete(f.id) }] : []),
  ]);
}
function itemMenu(it, x, y) {
  if (it.type === 'folder') { folderMenu(it, x, y); return; }
  menuOpen(x, y, it.name, [
    { t: 'Edit', ico: I_ED, do: () => edOpen(it.id) }, { t: 'Show on the map', ico: MI.zoom, do: () => { if (!gVis(it)) C.setVis(G.items, it.id, true); gZoom(it); gPick(it.id); } },
    ...(it.type === 'line' ? ['-', { t: 'Continue from its start', ico: MI.line, do: () => contFrom(it.id, 'start') }, { t: 'Continue from its end', ico: MI.line, do: () => contFrom(it.id, 'end') }] : []),
    '-', { t: `Export this ${TYPE[it.type].toLowerCase()} as KMZ`, ico: MI.exp, do: () => kmzOpen(it.id) }, // (11 Dec: "allow export on each element when right clicked")
    '-', { t: 'Delete', ico: I_DEL, danger: true, do: () => gDelete(it.id) },
  ]);
}

/* ---- the editor: a small window over the map, with tabs. Drag it by its title, size it by its corner. ----
   An element: Description (and its extended data), Icon (a pin), Style & colour. A folder (11 Dec: "allow folder selection to be edited (right
   clicked) and share the same style+icon"): its name and description, and one icon and one style for every pin, path and polygon under it. */
const TABS = { desc: 'Description', icon: 'Icon', style: 'Style & colour' };
const tabsOf = (it) => (it.type === 'line' || it.type === 'poly' ? ['desc', 'style'] : ['desc', 'icon', 'style']);
let edT = 0;
const mapBox = () => { const r = map.getContainer().getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; };
function edClamp() { const E = $('ggEd'), M = mapBox(); if (E.hidden || !M.w) return;
  E.style.left = `${Math.max(M.l + 6, Math.min(E.offsetLeft, M.l + M.w - E.offsetWidth - 6))}px`; E.style.top = `${Math.max(M.t + 6, Math.min(E.offsetTop, M.t + M.h - E.offsetHeight - 6))}px`; }
function edPlace() { // where it was left the last time, else at the right of the map
  const E = $('ggEd'), M = mapBox(); let r = null; try { r = JSON.parse(localStorage.getItem(LS_ED) || 'null'); } catch (e) { r = null; }
  if (r && [r.l, r.t, r.w, r.h].every(Number.isFinite)) { E.style.width = `${numIn(r.w, 330, 270, 900)}px`; E.style.height = `${numIn(r.h, 430, 230, 900)}px`; E.style.left = `${r.l}px`; E.style.top = `${r.t}px`; }
  else { E.style.left = `${Math.max(M.l + 6, M.l + M.w - E.offsetWidth - 76)}px`; E.style.top = `${M.t + 104}px`; } // (under the tool bar)
  edClamp();
}
function edKeep() { const E = $('ggEd'); if (E.hidden) return; try { localStorage.setItem(LS_ED, JSON.stringify({ l: E.offsetLeft, t: E.offsetTop, w: E.offsetWidth, h: E.offsetHeight })); } catch (e) { /* not kept */ } }
function edOpen(id, nameFocus) {
  const it = gi(id); if (!it || !shown()) return; if (D) drawCancel(true); menuClose(); map.closePopup();
  G.edit = id; G.sel = id; const E = $('ggEd'); if (E.hidden) { E.hidden = false; edPlace(); }
  $('ggEdName').value = it.name; edRender(); gDraw(); layRender();
  if (nameFocus) setTimeout(() => { const n = $('ggEdName'); if (n && G.edit === id) { n.focus(); n.select(); } }, 30);
}
function edClose() { const was = G.edit; G.edit = null; const E = $('ggEd'); if (E) E.hidden = true; if (was) gDraw(); }
const pct = (v) => Math.round((1 - v) * 100);
function edRender() {
  const it = gi(G.edit); if (!it || !ready) return; const tabs = tabsOf(it); if (!tabs.includes(G.tab)) G.tab = 'desc';
  const fold = it.type === 'folder', S = fold ? C.sharedOf(G.items, it.id) : null;
  $('ggEdTitle').textContent = TYPE[it.type]; $('ggEdSw').innerHTML = swatch(it); $('ggEdZoom').hidden = fold;
  const T = $('ggEdTabs'); T.innerHTML = tabs.map((t) => `<button type="button" role="tab" id="ggEdTab_${t}" data-tab="${t}" aria-selected="${t === G.tab}">${TABS[t]}</button>`).join('');
  // g: which kind the field is for, in a folder's shared look (pin, line, poly); '' in an element's own editor
  const pal = (g, f, cur, auto) => `<div class="gg-pal" role="group">${auto ? `<button type="button" class="auto" data-a="${f}" data-g="${g}" data-v="" aria-pressed="${cur === null}" title="Dark on this map; Google Earth's own colour in the KMZ">Auto</button>` : ''}${COLS.map((c) => `<button type="button" data-a="${f}" data-g="${g}" data-v="${c}" style="--c:${c}" aria-pressed="${c === String(cur || '').toLowerCase()}" aria-label="Colour ${c}" title="${c}"></button>`).join('')}<label class="own" title="Your own colour"><input type="color" id="gge_${g}${f}_own" data-f="${f}" data-g="${g}" value="${hexOr(cur, '#132033')}" aria-label="Your own colour"></label></div>`;
  const rng = (g, f, lab, min, max, step, val, out) => `<label class="gg-field" for="gge_${g}${f}">${lab}<span class="rng"><input type="range" id="gge_${g}${f}" data-f="${f}" data-g="${g}" min="${min}" max="${max}" step="${step}" value="${val}"><output id="gge_${g}${f}_o" for="gge_${g}${f}">${out}</output></span></label>`;
  const mixed = 'mixed', H = [];
  // what an element has, or what all of a folder's share (a key they do not share: nothing is marked, a slider says "mixed")
  const val = (o, k, d) => (o[k] === undefined ? d : o[k]), outv = (o, k, s) => (o[k] === undefined ? mixed : s);
  const nameLook = (g, o, pin) => [`<div class="gg-sub">${g ? `${pin ? 'Pin' : g === 'line' ? 'Path' : 'Polygon'} names` : 'Name'}</div>`, `<label class="gg-check" for="gge_${g}label"><input type="checkbox" id="gge_${g}label" data-f="label" data-g="${g}" ${(pin ? val(o, 'label', true) !== false : val(o, 'label', false) === true) ? 'checked' : ''}>Show the name on the map</label>`, `<div class="gg-field">Name colour${pal(g, 'lcol', o.lcol === undefined ? undefined : o.lcol, true)}</div>`];
  const pinStyle = (g, o) => [`<div class="gg-field">Icon colour${pal(g, 'color', o.color)}</div>`, rng(g, 'tr', 'Transparency', 0, 90, 5, pct(val(o, 'op', 1)), outv(o, 'op', `${pct(val(o, 'op', 1))} %`)), ...nameLook(g, o, true)];
  const lineStyle = (g, o) => [`<div class="gg-field">Line colour${pal(g, 'color', o.color)}</div>`, rng(g, 'width', 'Width', 1, 14, 1, val(o, 'width', 4), outv(o, 'width', `${val(o, 'width', 4)} px`)), rng(g, 'tr', 'Transparency', 0, 90, 5, pct(val(o, 'op', 1)), outv(o, 'op', `${pct(val(o, 'op', 1))} %`)), ...nameLook(g, o, false)];
  const polyStyle = (g, o) => [`<div class="gg-field">Line colour${pal(g, 'color', o.color)}</div>`, rng(g, 'width', 'Line width', 1, 14, 1, val(o, 'width', 2), outv(o, 'width', `${val(o, 'width', 2)} px`)), `<div class="gg-field">Fill colour${pal(g, 'fill', o.fill)}</div>`, rng(g, 'ftr', 'Fill transparency', 0, 100, 5, pct(val(o, 'fop', 0.3)), outv(o, 'fop', `${pct(val(o, 'fop', 0.3))} %`)), ...nameLook(g, o, false)];
  const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
  if (G.tab === 'desc') {
    const folders = G.items.filter((x) => x.type === 'folder' && !gUnder(x, it));
    H.push(`<label class="gg-field" for="ggEdDesc">Description<textarea id="ggEdDesc" data-f="desc" maxlength="4000" placeholder="Notes for whoever opens the KMZ">${esc(it.desc || '')}</textarea></label>`);
    if (!fold) H.push(`<div class="gg-field">Extended data<div class="gg-xd">${(it.data || []).map((r, i) => `<div class="r"><input type="text" id="ggEdk${i}" data-dk="${i}" value="${esc(r.k)}" placeholder="Field" aria-label="Field ${i + 1}"><input type="text" id="ggEdv${i}" data-dv="${i}" value="${esc(r.v)}" placeholder="Value" aria-label="Value ${i + 1}"><button type="button" class="del" data-a="delrow" data-v="${i}" aria-label="Remove this field">✕</button></div>`).join('')}<button type="button" class="gg-b" data-a="addrow">+ Add a field</button></div></div>`);
    H.push(`<label class="gg-field" for="ggEdParent">In folder<select id="ggEdParent" data-f="parent"><option value="">(the top of the list)</option>${folders.map((f) => `<option value="${f.id}"${f.id === it.parent ? ' selected' : ''}>${esc(gPath(f) ? `${gPath(f)} › ${f.name}` : f.name)}</option>`).join('')}</select></label>`);
    if (it.type === 'pin') H.push(`<div class="gg-field">Place<span class="ro" id="ggEdPlace">${C.fmtLL(it.lat, it.lon)}</span><small>Drag the pin on the map to move it.</small></div>`);
    else if (it.type === 'line') H.push(`<div class="gg-field">Length<span class="ro">${C.fmtLen(C.lenLL(it.pts))} · ${it.pts.length} points</span></div>`);
    else if (it.type === 'poly') H.push(`<div class="gg-field">Area<span class="ro">${C.fmtArea(C.areaLL(it.pts))} · round it ${C.fmtLen(C.lenLL([...it.pts, it.pts[0]]))}</span></div>`);
    else H.push(`<div class="gg-field">In this folder<span class="ro">${n(S.pin.n, 'pin')}, ${n(S.line.n, 'path')}, ${n(S.poly.n, 'polygon')}</span><small>Icon and Style &amp; colour give all of them one look.</small></div>`);
  } else if (G.tab === 'icon') {
    if (fold && !S.pin.n) H.push('<p class="gg-note">No pin in this folder yet. A pin put in it later keeps its own icon until one is picked here.</p>');
    else { const o = fold ? S.pin : it, g = fold ? 'pin' : '';
      if (fold) H.push(`<p class="gg-note">One icon for the ${n(S.pin.n, 'pin')} in this folder (and in the folders inside it).</p>`);
      H.push(`<div class="gg-field">Icon<div class="gg-icons">${ICONS.map((I) => `<button type="button" data-a="icon" data-g="${g}" data-v="${I.id}" aria-pressed="${I.id === o.icon}" aria-label="${I.n}" title="${I.n}">${pinSvg(I.id, o.color || '#1c7ed6', 26)}</button>`).join('')}</div></div>`, rng(g, 'size', 'Size', 0.6, 2.4, 0.1, val(o, 'size', 1), outv(o, 'size', `${(+val(o, 'size', 1)).toFixed(1)} ×`))); }
  } else if (fold) {
    if (!S.pin.n && !S.line.n && !S.poly.n) H.push('<p class="gg-note">Nothing in this folder yet. What is put in it later keeps its own look until one is picked here.</p>');
    else H.push('<p class="gg-note">One look for all that is in this folder (and in the folders inside it). What you do not touch stays as each has it.</p>');
    if (S.pin.n) H.push(`<div class="gg-sub">${n(S.pin.n, 'pin')}</div>`, ...pinStyle('pin', S.pin));
    if (S.line.n) H.push(`<div class="gg-sub">${n(S.line.n, 'path')}</div>`, ...lineStyle('line', S.line));
    if (S.poly.n) H.push(`<div class="gg-sub">${n(S.poly.n, 'polygon')}</div>`, ...polyStyle('poly', S.poly));
  } else if (it.type === 'pin') H.push(...pinStyle('', it));
  else if (it.type === 'line') H.push(...lineStyle('', it));
  else H.push(...polyStyle('', it));
  $('ggEdBody').innerHTML = H.join('');
}
const edLast = (it) => { if (it.type !== 'folder') G.last[it.type] = { ...G.last[it.type], ...Object.fromEntries(Object.keys(G.last[it.type]).map((k) => [k, it[k] === undefined ? G.last[it.type][k] : it[k]])) }; };
/** One change of the look, on an element or (g: pin, line, poly) on all of that kind under a folder. */
function edLook(it, g, key, v) { if (it.type === 'folder') { if (g && C.SHARE_KEYS[g] && C.SHARE_KEYS[g].includes(key)) C.shareLook(G.items, it.id, { [g]: { [key]: v } }); } else { it[key] = v; edLast(it); } }
function edWire() {
  const E = $('ggEd'), Hd = $('ggEdHead'); let d = null;
  Hd.addEventListener('pointerdown', (e) => { if (e.button !== 0 || (e.target.closest && e.target.closest('button'))) return; d = { x: e.clientX - E.offsetLeft, y: e.clientY - E.offsetTop }; try { Hd.setPointerCapture(e.pointerId); } catch (x) { /* no capture */ } e.preventDefault(); });
  Hd.addEventListener('pointermove', (e) => { if (!d) return; const M = mapBox();
    E.style.left = `${Math.max(M.l + 60 - E.offsetWidth, Math.min(e.clientX - d.x, M.l + M.w - 60))}px`; E.style.top = `${Math.max(M.t, Math.min(e.clientY - d.y, M.t + M.h - 40))}px`; });
  const up = () => { if (d) { d = null; edKeep(); } }; Hd.addEventListener('pointerup', up); Hd.addEventListener('pointercancel', up);
  if (window.ResizeObserver) new ResizeObserver(() => { clearTimeout(edT); edT = setTimeout(edKeep, 300); }).observe(E);
  E.addEventListener('input', (e) => {
    const it = gi(G.edit), t = e.target; if (!it) return; const f = t.dataset.f, g = t.dataset.g || '', out = (id, s) => { const o = $(id); if (o) o.textContent = s; };
    if (t.dataset.dk != null) it.data[+t.dataset.dk].k = t.value; else if (t.dataset.dv != null) it.data[+t.dataset.dv].v = t.value;
    else if (f === 'name') it.name = t.value || TYPE[it.type];
    else if (f === 'desc') it.desc = t.value;
    else if (f === 'parent') { it.parent = t.value || null; if (it.parent && gi(it.parent)) gi(it.parent).open = true; }
    else if (f === 'size') { edLook(it, g, 'size', +t.value); out(`gge_${g}size_o`, `${(+t.value).toFixed(1)} ×`); }
    else if (f === 'tr') { edLook(it, g, 'op', 1 - t.value / 100); out(`gge_${g}tr_o`, `${t.value} %`); }
    else if (f === 'ftr') { edLook(it, g, 'fop', 1 - t.value / 100); out(`gge_${g}ftr_o`, `${t.value} %`); }
    else if (f === 'width') { edLook(it, g, 'width', +t.value); out(`gge_${g}width_o`, `${+t.value} px`); }
    else if (f === 'label') edLook(it, g, 'label', t.checked);
    else if (f === 'color' || f === 'fill' || f === 'lcol') edLook(it, g, f, hexOk(t.value));
    $('ggEdSw').innerHTML = swatch(it); gDrawSoon(); layRender();
  });
  E.addEventListener('change', (e) => { const f = e.target.dataset.f; if (f === 'color' || f === 'fill' || f === 'lcol') edRender(); });
  E.addEventListener('click', (e) => {
    const tb = e.target.closest('[data-tab]'); if (tb) { G.tab = tb.dataset.tab; edRender(); return; }
    const a = e.target.closest('[data-a]'), it = gi(G.edit); if (!a || !it) return; const k = a.dataset.a, v = a.dataset.v, g = a.dataset.g || '';
    if (k === 'icon') edLook(it, g, 'icon', iconOf(v).id); else if (k === 'color' || k === 'fill') edLook(it, g, k, hexOk(v)); else if (k === 'lcol') edLook(it, g, 'lcol', v ? hexOk(v) : null);
    else if (k === 'addrow') { it.data.push({ k: '', v: '' }); edRender(); const n = $(`ggEdk${it.data.length - 1}`); if (n) n.focus(); return; }
    else if (k === 'delrow') it.data.splice(+v, 1);
    else return;
    edRender(); gDraw(); layRender();
  });
  $('ggEdDone').addEventListener('click', edClose); $('ggEdX').addEventListener('click', edClose);
  $('ggEdDel').addEventListener('click', () => gDelete(G.edit));
  $('ggEdZoom').addEventListener('click', () => { const it = gi(G.edit); if (it && it.type !== 'folder') gZoom(it); });
}

/* ================= Globe on and off; its tools ================= */
const MODES = ['routing', 'fixing', 'visiting', 'xcdraw', 'xfix', 'edopen', 'xcbar'];
/** Is the app in the middle of something of its own (a sheet, a box, a route being edited, a record open)? Then the Globe's tools wait. */
const appBusy = () => !A.idle() || MODES.some((c) => document.body.classList.contains(c));
function globeSet(on) {
  if (on && !shown()) return false;
  if (on && !G.on && appBusy()) { say('Close what is open first (a record, the route, a list), then Globe.', 3600); return false; }
  const was = G.on; G.on = !!on; document.body.classList.toggle('gg-on', G.on); $('ggBtn').setAttribute('aria-pressed', String(G.on)); $('ggBar').hidden = !G.on;
  if (G.on) { layOpen(); if (!was) log('globe.on', { items: G.items.length }); } else if (D) drawCancel(true);
  gDraw(); return true;
}
function barWire() {
  $('ggBtn').addEventListener('click', () => { if (desk() && capView()) viewSet(false); else globeSet(!G.on); }); // (small, under the location button: back to the Globe view)
  // (beta 7.52, two views) the small camera under the location button brings the Capture view: it does not open the camera (the big Capture there does).
  // Only a click of the user's: the app's own steps that press Capture for the user (the checklist's Capture) open the camera as before.
  document.addEventListener('click', (e) => { if (!e.isTrusted || !shown()) return; const b = e.target && e.target.closest ? e.target.closest('#captureBtn') : null; if (!b || !b.closest('.mapbtns')) return; e.preventDefault(); e.stopPropagation(); viewSet(true); }, true);
  $('ggBar').addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g;
    if (g === 'close') globeSet(false); else if (g === 'folder') addFolder(); else if (g === 'kmz') kmzOpen(); else if (g === 'imp') impPick(); else if (D && D.tool === g) drawCancel(true); else toolStart(g); });
}

/* ================= drawing: a pin, a path (its legs along the roads of the road packs), a polygon =================
   Every place is [lat, lon]. A leg along the roads is worked out from the road packs on this computer only (no internet): the roads round the leg
   are read once and kept while the tool is on. One tap at a time: a tap made while a leg is being worked out waits for it. */
let D = null; // { tool, mode: 'roads' | 'straight', start, legs: [{ pts, kind }], note, cursor, cpx, stroke, skip, into, cont: { id, end }, q (the taps in turn), busy, roads: { bb, roads } }
const RT_MAX_GAP = 25000; // (metres: a longer leg is not followed in one step)
const dLast = () => (!D || !D.start ? null : D.legs.length ? D.legs[D.legs.length - 1].pts.slice(-1)[0] : D.start);
const same = (a, b) => Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7;
const dPts = () => { const out = D.start ? [D.start] : []; for (const l of D.legs) for (const p of l.pts) if (!same(out[out.length - 1], p)) out.push(p); return out; };
const dTotal = () => D.legs.reduce((s, l) => s + C.lenLL(l.pts), 0);
function toolStart(tool, into) {
  if (!shown()) return; if (D) drawCancel(true); edClose(); map.closePopup(); menuClose();
  D = { tool, mode: 'roads', start: null, legs: [], note: null, cursor: null, cpx: null, stroke: null, skip: false, into, cont: null, q: Promise.resolve(), busy: 0, roads: null, dz: map.doubleClickZoom.enabled() };
  map.doubleClickZoom.disable(); document.body.classList.add('gg-drawing'); map.getContainer().classList.add('gg-tool'); drawUpd();
}
const dInto = () => (D && D.into !== undefined && (D.into === null || gi(D.into)) ? D.into : gTarget());
/** Go on drawing a path that is already there, from the end that was clicked: its start or its end. */
function contStart(id, end) { const it = gi(id); if (!D || D.tool !== 'line' || !it || it.type !== 'line') return; const q = end === 'start' ? it.pts[0] : it.pts[it.pts.length - 1]; D.cont = { id, end }; D.start = [q[0], q[1]]; D.legs = []; D.note = null; G.sel = id; drawUpd(); layRender(); }
function contFrom(id, end) { if (!shown() || !gi(id)) return; if (!globeSet(true)) return; toolStart('line'); contStart(id, end); }
function toolEnd() { const dz = D && D.dz; D = null; document.body.classList.remove('gg-drawing'); const mc = map.getContainer(); mc.classList.remove('gg-tool', 'gg-free'); map.dragging.enable(); if (dz) map.doubleClickZoom.enable(); dLayer.clearLayers(); $('ggCur').hidden = true; drawUpd(); }
function drawCancel(quiet) { const had = D && (D.start || D.legs.length); const t = D && D.tool; toolEnd(); if (!quiet && had) say(`${TYPE[t]} cancelled: nothing was added.`, 2400); }
/** One step of the drawing after the ones before it (a leg may still be on its way): f runs only if this drawing is still the one on. */
function dQueue(f) { const mine = D; if (!mine) return Promise.resolve(); mine.q = mine.q.then(() => (D === mine ? f() : null)).catch(() => {}); return mine.q; }
function drawUndo() { return dQueue(() => {
  D.note = null;
  if (D.legs.length) D.legs.pop(); else if (D.start) { D.start = null; D.cont = null; } else { say('Nothing to undo.', 1500); return; }
  drawUpd();
}); }
/** One leg along the roads, with what the user is told when it cannot be, or is not what they might expect. */
async function roadLeg(a, p) {
  const mine = D, straight = (why, k) => { say(why, 5200, `Globe: a leg drawn straight (${k})`); log('globe.leg', { kind: 'straight', why: k }); return { pts: [a, p], kind: 'straight' }; };
  if (C.lenLL([a, p]) > RT_MAX_GAP) return straight(`This leg is longer than ${RT_MAX_GAP / 1000} km: too long to follow the roads in one step. Tap a place in between. Drawn straight for now.`, 'long');
  const need = C.rtBox(a, p);
  if (!mine.roads || !C.boxIn(need, mine.roads.bb)) { // (the roads round the leg, and a little more for the legs that follow)
    const bb = C.rtBox(a, p, 1500); let got = null; mine.busy++; drawStats();
    try { got = await A.roads(bb); } catch (e) { got = null; } finally { mine.busy--; }
    if (D !== mine) return null;
    mine.roads = { bb, roads: got && Array.isArray(got.roads) ? got.roads : null };
  }
  if (!mine.roads.roads) return straight('No road pack on this computer covers this place: this leg is drawn straight.', 'nopack');
  const r = C.rtRouteLL(mine.roads.roads, a, p);
  if (r.error === 'toomany') return straight(`This leg is too long to follow the roads in one step (more than ${C.RT_MAX_ROADS.toLocaleString('en')} roads round it): tap a place in between. Drawn straight for now.`, 'toomany');
  if (r.error === 'noroad') return straight('No road near this tap: this leg is drawn straight.', 'noroad');
  if (r.error) return straight('The roads do not join these two places: this leg is drawn straight.', 'nojoin');
  if (r.fa || r.fb) say('The nearest road joins no other road here: the next road was taken instead.', 5200);
  if (C.rtLongWay(r.len, r.gap)) mine.note = { i: mine.legs.length, len: r.len, gap: r.gap };
  log('globe.leg', { kind: 'road', roads: r.roads, joined: r.joined, long: C.rtLongWay(r.len, r.gap) });
  return { pts: r.pts, kind: 'road' };
}
function drawTap(latlng, ev) {
  if (!D) return Promise.resolve(); if (D.skip) { D.skip = false; return Promise.resolve(); }
  const p = [latlng.lat, latlng.lng], shift = !!(ev && ev.shiftKey);
  if (D.tool === 'pin') { const it = gAdd({ type: 'pin', name: `Pin ${++G.n.pin}`, parent: dInto(), lat: p[0], lon: p[1], ...G.last.pin, data: [] }); if (it.parent && gi(it.parent)) gi(it.parent).open = true; toolEnd(); log('globe.add', { type: 'pin' }); edOpen(it.id, true); return Promise.resolve(); }
  return dQueue(async () => {
    if (!D.start) { D.start = p; drawUpd(); return; }
    const a = dLast(); if (C.lenLL([a, p]) < 0.5) return;
    D.note = null;
    const st = D.tool === 'poly' || D.mode === 'straight' || shift, mine = D;
    const leg = st ? { pts: [a, p], kind: 'straight' } : await roadLeg(a, p);
    if (D !== mine || !leg) return;
    D.legs.push(leg); drawUpd();
  });
}
function drawFinish() { return dQueue(() => {
  const pts = dPts();
  if (D.cont) { // the path that was there grows at the end that was clicked
    const it = gi(D.cont.id); if (!it) { toolEnd(); return; } if (pts.length < 2) { say('Click where the path goes on.', 2400); return; }
    const more = pts.slice(1); it.pts = D.cont.end === 'end' ? [...it.pts, ...more] : [...more.reverse(), ...it.pts];
    toolEnd(); G.sel = it.id; gDraw(); layRender(); say(`${it.name}: ${gMeta(it)} now.`, 2600, 'Globe: a path made longer'); log('globe.continue', { pts: more.length }); return;
  }
  if (D.tool === 'line' && pts.length < 2) { say('Click at least two places.', 2400); return; }
  if (D.tool === 'poly' && pts.length < 3) { say('A polygon needs at least three corners.', 2400); return; }
  const t = dInto(), it = D.tool === 'line' ? gAdd({ type: 'line', name: `Path ${++G.n.line}`, parent: t, pts, ...G.last.line, data: [] }) : gAdd({ type: 'poly', name: `Polygon ${++G.n.poly}`, parent: t, pts, ...G.last.poly, data: [] });
  if (t && gi(t)) gi(t).open = true; log('globe.add', { type: it.type, pts: pts.length, road: D.legs.filter((l) => l.kind === 'road').length, straight: D.legs.filter((l) => l.kind === 'straight').length, free: D.legs.filter((l) => l.kind === 'free').length });
  toolEnd(); edOpen(it.id, true);
}); }
function drawUpd() {
  if (!ready) return;
  document.querySelectorAll('#ggBar [aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', String(!!D && D.tool === b.dataset.g)));
  const h = !!(D && D.tool === 'line' && !D.start); if (h !== G.hOn) { G.hOn = h; gDraw(); } // (the Path tool, before its first click: every path shows its two ends)
  const B = $('ggDraw'); if (!D) { B.hidden = true; return; } B.hidden = false;
  const pin = D.tool === 'pin', line = D.tool === 'line', n = dPts().length, c = D.cont && gi(D.cont.id);
  $('ggDbTitle').textContent = c ? `Continue ${c.name}` : TYPE[D.tool]; $('ggDbMode').hidden = !line; $('ggDbUndo').hidden = pin; $('ggDbFinish').hidden = pin;
  $('ggDbTitle').title = pin ? 'Click the map where the pin goes.' : line ? 'Click along the map. Hold, then drag: freehand. Click the + at an end of a path to continue it.' : 'Click the corners of the area. Hold, then drag: freehand.';
  $('ggDbMode').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === D.mode)));
  $('ggDbUndo').disabled = !D.start; $('ggDbFinish').disabled = line ? n < 2 : n < 3;
  const N = $('ggDbNote'); N.hidden = !D.note;
  if (D.note) N.innerHTML = `<span>Long way round: <b>${C.fmtLen(D.note.len)}</b> by road, <b>${C.fmtLen(D.note.gap)}</b> straight.</span><button type="button" data-note="straight">Straight</button><button type="button" class="primary" data-note="keep">Keep</button>`;
  drawDraw();
}
function drawStats() {
  if (!ready) return; const S0 = $('ggDbStats'), Cu = $('ggCur');
  if (!D || D.tool === 'pin') { S0.textContent = ''; Cu.hidden = true; return; }
  const last = dLast(), tot = dTotal(), cur = last && D.cursor && !D.stroke ? C.lenLL([last, D.cursor]) : 0;
  const area = D.tool === 'poly' && dPts().length > 2 ? ` · ${C.fmtArea(C.areaLL(dPts()))}` : '';
  S0.textContent = D.busy ? 'Reading the roads…' : last && (tot || area) ? `${D.cont ? '+' : ''}${C.fmtLen(tot)}${area}` : '';
  if (last && D.cursor && D.cpx) { const M = mapBox(); Cu.hidden = false; Cu.innerHTML = `Total <b>${C.fmtLen(tot)}</b>${cur ? `<br>To cursor +${C.fmtLen(cur)}` : ''}`; const x = M.l + D.cpx.x + 16, y = M.t + D.cpx.y + 16; Cu.style.left = `${x + 150 > M.l + M.w ? M.l + D.cpx.x - 150 : x}px`; Cu.style.top = `${y}px`; } else Cu.hidden = true;
}
function drawDraw() {
  dLayer.clearLayers(); if (!D) return;
  const pts = dPts(), col = '#1c7ed6', o = (x) => ({ interactive: false, ...x });
  if (D.tool === 'poly' && pts.length > 2) L.polygon(pts, o({ stroke: false, fillColor: col, fillOpacity: 0.15 })).addTo(dLayer);
  D.legs.forEach((l, i) => L.polyline(l.pts, o({ color: D.note && D.note.i === i ? '#f08c00' : col, weight: 4, dashArray: l.kind === 'straight' ? '2 8' : null, lineCap: 'round' })).addTo(dLayer));
  if (D.tool === 'poly' && pts.length > 2) L.polyline([pts[pts.length - 1], pts[0]], o({ color: col, weight: 2, dashArray: '4 6' })).addTo(dLayer);
  const last = dLast();
  if (last && D.cursor && !D.stroke) L.polyline([last, D.cursor], o({ color: '#132033', weight: 1.5, dashArray: '4 5' })).addTo(dLayer);
  if (D.stroke && D.stroke.length > 1) L.polyline(D.stroke, o({ color: col, weight: 4 })).addTo(dLayer);
  const taps = D.start ? [D.start, ...D.legs.map((l) => l.pts[l.pts.length - 1])] : [];
  taps.forEach((p, i) => L.circleMarker(p, o({ radius: i === 0 ? 6 : 5, color: col, weight: 2, fillColor: '#fff', fillOpacity: 1 })).addTo(dLayer));
  drawStats();
}
function drawWire() {
  map.on('click', (e) => { if (D) drawTap(e.latlng, e.originalEvent); });
  map.on('mousemove', (e) => { if (!D || D.tool === 'pin') return; D.cursor = [e.latlng.lat, e.latlng.lng]; D.cpx = e.containerPoint; if (!D.stroke) drawDraw(); });
  map.on('mouseout', () => { if (D) { D.cursor = null; drawDraw(); } });
  map.on('move', () => { if (D) drawStats(); });
  $('ggDbMode').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b && D) { D.mode = b.dataset.mode; drawUpd(); } });
  $('ggDbNote').addEventListener('click', (e) => { const b = e.target.closest('[data-note]'); if (!b || !D || !D.note) return; if (b.dataset.note === 'straight') { const l = D.legs[D.note.i]; if (l) D.legs[D.note.i] = { pts: [l.pts[0], l.pts[l.pts.length - 1]], kind: 'straight' }; } D.note = null; drawUpd(); });
  $('ggDbUndo').addEventListener('click', drawUndo); $('ggDbCancel').addEventListener('click', () => drawCancel(false)); $('ggDbFinish').addEventListener('click', drawFinish);
  // freehand: hold the button (0.4 s), then drag; one undo takes the whole stroke back. A right-click: undo.
  const mc = map.getContainer(); let press = null, lastPx = null;
  const at = (e) => { const r = mc.getBoundingClientRect(); return L.point(e.clientX - r.left, e.clientY - r.top); };
  const ll = (px) => { const q = map.containerPointToLatLng(px); return [q.lat, q.lng]; };
  mc.addEventListener('pointerdown', (e) => {
    if (!D || D.tool === 'pin' || e.button !== 0 || (e.target.closest && e.target.closest('.leaflet-popup'))) return; D.skip = false;
    const px = at(e); press = { px, t: setTimeout(() => { if (!press || !D) return; press.on = true; D.stroke = [ll(press.px)]; lastPx = press.px; map.dragging.disable(); mc.classList.add('gg-free'); }, 400) };
  }, true);
  mc.addEventListener('pointermove', (e) => {
    if (!press) return; const px = at(e);
    if (!press.on) { if (px.distanceTo(press.px) > 6) { clearTimeout(press.t); press = null; } return; }
    if (D && D.stroke && px.distanceTo(lastPx) >= 6) { D.stroke.push(ll(px)); lastPx = px; drawDraw(); }
  }, true);
  const up = () => {
    if (!press) return; clearTimeout(press.t); const on = press.on; press = null; if (!on || !D) return;
    map.dragging.enable(); mc.classList.remove('gg-free'); const s = D.stroke; D.stroke = null; D.skip = true; const mine = D; setTimeout(() => { if (D === mine) D.skip = false; }, 350);
    if (s && s.length > 2) dQueue(() => { D.note = null; if (!D.start) { D.start = s[0]; D.legs.push({ pts: s, kind: 'free' }); } else D.legs.push({ pts: [dLast(), ...s], kind: 'free' }); drawUpd(); });
    else drawUpd();
  };
  mc.addEventListener('pointerup', up, true); mc.addEventListener('pointercancel', up, true);
  mc.addEventListener('contextmenu', (e) => { if (!D) return; e.preventDefault(); drawUndo(); });
  // the balloon of a click: its two buttons
  mc.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-ggball]'); if (!b) return; const it = gi(b.dataset.id); if (!it) return; if (b.dataset.ggball === 'edit') { map.closePopup(); edOpen(it.id); } else gZoom(it); });
}

/* ================= Export KMZ: everything, one folder, or one element ================= */
let KMZ_ROOT = null; // the folder or the element being exported (null: everything)
const gSub = (rootId) => (rootId && gi(rootId) ? C.under(G.items, rootId) : G.items);
const kmzName = () => { const r = KMZ_ROOT && gi(KMZ_ROOT), p = A.project && A.project(); return r ? r.name : `Table-top plan${p ? ` · ${p}` : ''}`; };
const kmlNow = (icons) => C.buildGlobeKml(G.items, { name: kmzName(), icons, root: KMZ_ROOT && gi(KMZ_ROOT) ? KMZ_ROOT : null, hot: (id) => { const I = iconOf(id); return [I.ax || 0.5, I.b ? 0.045 : 0.5]; } });
function kmzOpen(rootId) {
  if (!shown()) return; if (D) drawCancel(true); menuClose(); const r = rootId && gi(rootId); KMZ_ROOT = r ? r.id : null;
  const S0 = gSub(KMZ_ROOT), c = (t) => S0.filter((x) => x.type === t).length, n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
  if (!S0.some((x) => x.type !== 'folder')) { say(r ? 'Nothing to export in this folder yet.' : 'Nothing to export yet: add a pin, a path or a polygon first.', 3200); return; }
  $('ggKmzT').textContent = r ? `Export KMZ · ${r.name}` : 'Export KMZ';
  $('ggKmzSum').textContent = r && r.type !== 'folder' ? `This ${TYPE[r.type].toLowerCase()} only, with its look, description and extended data.` : `${n(c('folder'), 'folder')}, ${n(c('pin'), 'pin')}, ${n(c('line'), 'path')}, ${n(c('poly'), 'polygon')}${r ? ' (this folder only)' : ''}. Hidden items go in too, unticked.`;
  $('ggKmzText').value = kmlNow(true); $('ggKmzSay').textContent = ''; $('ggKmz').hidden = false; $('ggKmzSave').focus();
}
function svgPng(svg, px) { return new Promise((res) => { const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(im, 0, 0, px, px); c.toBlob((b) => { if (!b) { res(null); return; } b.arrayBuffer().then((ab) => res(new Uint8Array(ab))).catch(() => res(null)); }, 'image/png'); } catch (e) { res(null); } }; im.onerror = () => res(null); im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; }); }
async function kmzBytes() {
  const files = [], seen = new Set(); let ok = true;
  for (const it of gSub(KMZ_ROOT)) { if (it.type !== 'pin') continue; const name = C.kmlIconFile(it); if (seen.has(name)) continue; seen.add(name); const png = await svgPng(pinSvg(it.icon, it.color, 64), 64); if (!png) { ok = false; break; } files.push({ name, data: png }); }
  return C.makeZip([{ name: 'doc.kml', data: kmlNow(ok) }, ...(ok ? files : [])]);
}
function kmzWire() {
  $('ggKmzSave').addEventListener('click', async () => {
    const S0 = $('ggKmzSay'), r = KMZ_ROOT && gi(KMZ_ROOT), base = r ? C.fileSafe(r.name) : C.fileSafe(`G-eSAA table-top plan ${new Date().toISOString().slice(0, 10)}`); S0.textContent = 'Making the KMZ…';
    let zip; try { zip = await kmzBytes(); } catch (e) { S0.textContent = 'The KMZ could not be made here. Copy the KML instead.'; return; }
    try { A.saveBlob(new Blob([zip], { type: 'application/vnd.google-earth.kmz' }), `${base}.kmz`); S0.textContent = `${base}.kmz saved (${Math.max(1, Math.round(zip.length / 1024))} KB). Open it in Google Earth.`; log('globe.export', { kb: Math.round(zip.length / 1024), n: gSub(KMZ_ROOT).length, one: r ? r.type : '' }); }
    catch (e) { S0.textContent = 'This browser did not save the file. Copy the KML instead.'; }
  });
  $('ggKmzCopy').addEventListener('click', () => { const t = $('ggKmzText'); const done = () => { $('ggKmzSay').textContent = 'The KML is copied.'; }; try { navigator.clipboard.writeText(t.value).then(done).catch(() => { t.focus(); t.select(); $('ggKmzSay').textContent = `Copying is not allowed here: the text is selected, press ${isMac ? 'Cmd' : 'Ctrl'}+C.`; }); } catch (e) { t.focus(); t.select(); $('ggKmzSay').textContent = `The text is selected: press ${isMac ? 'Cmd' : 'Ctrl'}+C.`; } });
  $('ggKmzClose').addEventListener('click', () => { $('ggKmz').hidden = true; });
}

/* ================= Import: a KMZ or KML (folders, pins, paths, polygons, their looks and data), or a CSV of places (one pin a row) ================= */
const IMP_MAX = 5000; // (the map redraws every item at each change)
let IMP = null, impInto; // what a file gave, shown in the box until Import or Cancel; the folder the menu asked for
function impPick(into) { if (!shown()) return; menuClose(); impInto = into; const f = $('ggFile'); f.value = ''; f.click(); }
const IMP_ERR = { notzip: 'This file is not a KMZ (a KMZ is a zip with a KML inside).', nokml: 'There is no KML inside this KMZ.', password: 'This KMZ is locked with a password.', packing: 'This KMZ is packed in a way the app cannot open.', nounpack: 'This browser cannot open a packed KMZ. Save it as KML in Google Earth, or use a current Chrome, Edge, Firefox or Safari.', toobig: 'The KML inside is larger than 40 MB.' };
function decodeText(buf) { try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, ''); } catch (e) { try { return new TextDecoder('windows-1252').decode(buf); } catch (x) { return new TextDecoder().decode(buf); } } }
async function impRead(file, into) {
  const name = String(file.name || 'file').slice(0, 120), base = name.replace(/\.[^.]+$/, '') || 'Import', ext = (/\.([^.]+)$/.exec(name) || ['', ''])[1].toLowerCase();
  const fail = (t) => impShow({ file: name, error: t });
  if (file.size > 30 * 1024 * 1024) { fail('This file is larger than 30 MB.'); return; }
  let buf; try { buf = new Uint8Array(await file.arrayBuffer()); } catch (e) { fail('The file could not be read.'); return; }
  const known = ICONS.map((x) => x.id), isZip = buf.length > 3 && buf[0] === 0x50 && buf[1] === 0x4b;
  try {
    if (isZip || ext === 'kmz') {
      const kmls = await C.kmzKmls(buf), items = []; let skipped = 0, more = false, title = '';
      kmls.forEach((k, i) => { const r = C.kmlRead(k.text, { icons: known, max: Math.max(0, IMP_MAX - items.length), pre: `f${i}_` }); skipped += r.skipped; more = more || r.more; if (!i) title = r.name;
        if (i && r.items.length) { const fid = `f${i}_top`; items.push({ id: fid, type: 'folder', name: k.name.replace(/^.*\//, '').replace(/\.kml$/i, ''), parent: null, open: false, vis: true }); r.items.forEach((x) => { if (x.parent == null) x.parent = fid; }); }
        items.push(...r.items); });
      impShow({ file: name, kind: 'KMZ', title: title || base, items, skipped, more, into });
    } else if (ext === 'kml' || /^\s*<(\?xml|kml)/i.test(new TextDecoder().decode(buf.subarray(0, 200)))) {
      const r = C.kmlRead(decodeText(buf), { icons: known, max: IMP_MAX });
      impShow({ file: name, kind: 'KML', title: r.name || base, items: r.items, skipped: r.skipped, more: r.more, into });
    } else {
      const r = C.csvPins(decodeText(buf), { max: IMP_MAX });
      if (r.error === 'empty') { fail('This file is empty.'); return; }
      if (r.error) { fail(`No latitude and longitude columns were found. The first row must name them, for example: name, lat, long. This file's first row: ${r.first && r.first.length ? r.first.join(', ') : '(nothing)'}.`); return; }
      const items = r.pins.map((q, i) => ({ id: `c${i}`, type: 'pin', parent: null, name: q.name, lat: q.lat, lon: q.lon, ...G.last.pin, data: q.data }));
      impShow({ file: name, kind: 'CSV', title: base, items, skipped: r.skipped, more: r.more, cols: r.cols, head: r.head, into });
    }
  } catch (e) { fail(IMP_ERR[e && e.message] || 'The file could not be read: it is not a KMZ, a KML or a CSV the Globe understands.'); }
}
function impShow(o) {
  if (D) drawCancel(true); IMP = o; const S0 = $('ggImpSum'), M = $('ggImpMore'), n = (k, w) => `${k.toLocaleString('en')} ${w}${k === 1 ? '' : 's'}`;
  $('ggImpT').textContent = `Import · ${o.file}`; M.textContent = '';
  const c = (t) => (o.items || []).filter((x) => x.type === t).length, any = !o.error && (c('pin') + c('line') + c('poly')) > 0;
  const add = (t) => { const d = document.createElement('div'); d.textContent = t; M.appendChild(d); };
  if (o.error) S0.textContent = o.error;
  else if (!any) S0.textContent = o.kind === 'CSV' ? 'No row of this file has a latitude and a longitude.' : 'No pins, paths or polygons were found in this file.';
  else {
    S0.textContent = `${[c('pin') && n(c('pin'), 'pin'), c('line') && n(c('line'), 'path'), c('poly') && n(c('poly'), 'polygon')].filter(Boolean).join(', ')}${c('folder') ? `, in ${n(c('folder'), 'folder')}` : ''}.`;
    if (o.kind === 'CSV') add(o.head ? `Name: the column “${o.cols.name || '(none)'}”. Place: ${o.cols.ll ? `“${o.cols.ll}”` : `“${o.cols.lat}” and “${o.cols.lon}”`}. The other columns become each pin's extended data.` : 'No row of column names: the two number columns are taken as latitude, longitude.');
  }
  if (!o.error && o.skipped) add(o.kind === 'CSV' ? `${n(o.skipped, 'row')} left out: no latitude and longitude.` : `${n(o.skipped, 'item')} left out: kinds the Globe does not draw (photos, overlays, tracks, links).`);
  if (!o.error && o.more) add(`Only the first ${IMP_MAX.toLocaleString('en')} are taken: the Globe's limit for one file.`);
  const F0 = G.items.filter((x) => x.type === 'folder'), sel = $('ggImpInto'); sel.textContent = '';
  const opt = (v, t) => { const e = document.createElement('option'); e.value = v; e.textContent = t; sel.appendChild(e); }; opt('', '(the top of the list)'); F0.forEach((f) => opt(f.id, gPath(f) ? `${gPath(f)} › ${f.name}` : f.name));
  sel.value = o.into && gi(o.into) ? o.into : '';
  $('ggImpIntoF').hidden = !any; $('ggImpYes').hidden = !any; $('ggImpNo').textContent = any ? 'Cancel' : 'Close'; $('ggImp').hidden = false; (any ? $('ggImpYes') : $('ggImpNo')).focus();
}
function impDo() {
  const o = IMP; IMP = null; $('ggImp').hidden = true; if (!o || o.error || !o.items) return;
  const into = $('ggImpInto').value && gi($('ggImpInto').value) ? $('ggImpInto').value : null, ids = new Map(), ll = [];
  const top = gAdd({ type: 'folder', name: String(o.title || 'Import').slice(0, 200), parent: into, open: true }); let made = 0;
  for (const raw of o.items) { const k = gClean(raw); if (!k) continue; const par = raw.parent != null && ids.has(raw.parent) ? ids.get(raw.parent) : top.id; delete k.id; const it = gAdd({ ...k, parent: par }); ids.set(raw.id, it.id); if (it.type !== 'folder') made++;
    if (it.type === 'pin') ll.push([it.lat, it.lon]); else if (it.pts) for (const q of it.pts) ll.push(q); }
  for (const t of ['folder', 'pin', 'line', 'poly']) G.n[t] = Math.max(G.n[t], G.items.filter((x) => x.type === t).length);
  if (into && gi(into)) gi(into).open = true; G.sel = top.id; globeSet(true); layOpen(); gDraw(); layRender();
  if (ll.length) map.fitBounds(L.latLngBounds(ll).pad(0.15), { maxZoom: 17, animate: false });
  say(`${made.toLocaleString('en')} item${made === 1 ? '' : 's'} imported into “${top.name}”.`, 3600, `Globe: ${made} items imported`); log('globe.import', { kind: o.kind, n: made, skipped: o.skipped || 0 });
}
function impWire() {
  $('ggFile').addEventListener('change', () => { const f = $('ggFile').files && $('ggFile').files[0]; if (f) impRead(f, impInto); });
  $('ggImpYes').addEventListener('click', impDo);
  $('ggImpNo').addEventListener('click', () => { IMP = null; $('ggImp').hidden = true; });
}

/* ================= Find: a site, an ID, a lat/long (above the Layers; Ctrl+F or Cmd+F) =================
   A lat/long: the map goes there and a temporary pin is dropped (not a record, not saved). Text: the site pins and record IDs of the open project,
   the site pins of the other projects on this computer (picking one of those asks before switching project), and the Globe's own items; exact
   matches first, then whole words, partial only when nothing better. Opening a record's form is the user's choice. Nothing typed here is logged. */
const F = { q: '', res: [], i: -1, coord: null, ring: null, pin: null, list: false };
function findEntries() {
  let E = []; try { E = (A.sites() || []).slice(); } catch (e) { E = []; }
  if (shown()) G.items.filter((x) => x.type !== 'folder').forEach((x) => E.push({ kind: 'globe', keys: [x.name], name: x.name, sub: `Globe ${TYPE[x.type].toLowerCase()}${gPath(x) ? ` · ${gPath(x)}` : ''}`, ll: gAt(x), gid: x.id }));
  return E;
}
function findCompute() { const q = $('ggQ').value.trim(); F.q = q; F.coord = C.parseLatLon(q); F.res = F.coord || !q ? [] : C.rankAll(q, findEntries()); F.i = -1; $('ggFindClr').hidden = !$('ggQ').value; }
const hl = (name, q) => { const i = name.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? esc(name) : `${esc(name.slice(0, i))}<mark>${esc(name.slice(i, i + q.length))}</mark>${esc(name.slice(i + q.length))}`; };
function findListRender() {
  const B = $('ggFindList'); $('ggFindListBtn').setAttribute('aria-expanded', String(F.list));
  $('ggFindN').textContent = F.coord ? 'lat, long' : F.q ? (F.res.length ? `${F.i >= 0 ? `${F.i + 1} of ` : ''}${F.res.length}` : '0') : '';
  if (!F.list || !F.q) { B.hidden = true; return; } B.hidden = false;
  if (F.coord) { B.innerHTML = `<div class="grp">A place</div><button type="button" class="r" data-go="ll"><b>${C.fmtLL(F.coord.lat, F.coord.lon)}</b><span>Go there and drop a temporary pin</span><i>Enter</i></button>`; return; }
  if (!F.res.length) { B.innerHTML = `<p>Nothing matches “${esc(F.q)}”. A lat/long needs a decimal point, a comma, a degree sign or N/S/E/W.</p>`; return; }
  const TAG = ['exact', 'word', 'part'], MAXR = 200; let H = '';
  F.res.slice(0, MAXR).forEach((m, i) => { H += `<button type="button" class="r${i === F.i ? ' cur' : ''}" data-go="${i}"><b>${hl(m.e.name, F.q)}</b><span>${esc(m.e.sub)}</span><i class="k${m.rank}">${TAG[m.rank]}</i></button>`; });
  B.innerHTML = `<div class="grp">${F.res.length} match${F.res.length === 1 ? '' : 'es'} · best first${F.res.length > MAXR ? ` · the first ${MAXR} listed` : ''}</div>${H}`;
}
function findUnmark() { fLayer.clearLayers(); F.ring = F.pin = null; $('ggCard').hidden = true; }
function findShow(i) {
  if (!F.res.length) return; F.i = ((i % F.res.length) + F.res.length) % F.res.length; const m = F.res[F.i], e = m.e;
  findUnmark(); jump(e.ll, Math.max(map.getZoom(), 18));
  F.ring = L.marker(e.ll, { interactive: false, keyboard: false, zIndexOffset: 900, icon: L.divIcon({ className: '', iconSize: [54, 54], iconAnchor: [27, 27], html: '<div class="gg-ring"></div>' }) }).addTo(fLayer);
  const Cd = $('ggCard'); Cd.className = ''; Cd.hidden = false;
  const act = e.kind === 'osite' ? `<button type="button" class="gg-b primary" data-fc="switch">Switch to ${esc(e.proj)}…</button>` : e.kind === 'globe' ? '<button type="button" class="gg-b primary" data-fc="gedit">Edit it</button>' : '<button type="button" class="gg-b primary" data-fc="form">Open its form</button>';
  Cd.innerHTML = `<div class="t"><b>◎ ${esc(e.name)}</b><button type="button" class="x" data-fc="x" aria-label="Stop marking it">✕</button></div><div class="s">${esc(e.sub)} · match ${F.i + 1} of ${F.res.length}</div><div class="row">${act}${F.res.length > 1 ? '<button type="button" class="gg-b" data-fc="next">Next match ›</button>' : ''}</div>`;
  if (e.kind === 'globe' && gi(e.gid)) { if (!gVis(gi(e.gid))) C.setVis(G.items, e.gid, true); G.sel = e.gid; gDraw(); layRender(); }
  findListRender(); log('globe.find', { kind: e.kind, n: F.res.length, rank: m.rank });
}
function findCoord() {
  const c = F.coord; if (!c) return; findUnmark(); jump([c.lat, c.lon], Math.max(map.getZoom(), 18));
  F.pin = L.marker([c.lat, c.lon], { interactive: false, keyboard: false, zIndexOffset: 950, icon: L.divIcon({ className: 'gg-tpin', iconSize: [34, 44], iconAnchor: [17, 43], html: '<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 43S3 27.5 3 16.5a14 14 0 0 1 28 0C31 27.5 17 43 17 43Z" fill="#e6007e" stroke="#fff" stroke-width="2"/><path d="M17 9v15M9.5 16.5h15" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>' }) }).addTo(fLayer);
  const Cd = $('ggCard'); Cd.className = 'll'; Cd.hidden = false;
  Cd.innerHTML = `<div class="t"><b id="ggCardLL">${C.fmtLL(c.lat, c.lon)}</b><button type="button" class="x" data-fc="x" aria-label="Remove the temporary pin">✕</button></div><div class="s">A temporary pin: not a record, not saved, not on the plan.</div><div class="row"><button type="button" class="gg-b primary" data-fc="copy">Copy</button><button type="button" class="gg-b" data-fc="sv">Street View ↗</button><button type="button" class="gg-b" data-fc="toglobe">Add to Globe</button><button type="button" class="gg-b" data-fc="addpin">Add Pin here</button></div>`;
  F.list = false; findListRender(); log('globe.find', { kind: 'latlong' });
}
function findGo() { if (F.coord) findCoord(); else if (F.res.length) { F.list = false; findShow(F.i + 1); } else if (F.q) { F.list = true; findListRender(); } }
function findBack() { F.list = false; findListRender(); $('ggQ').blur(); map.getContainer().focus({ preventScroll: true }); }
function findFocus() { if (!A.pane().open) A.openPane(); $('ggFindClr').hidden = !$('ggQ').value; const q = $('ggQ'); q.focus(); q.select(); if (F.q) { F.list = true; findListRender(); } }
function findWire() {
  const q = $('ggQ'); q.title = `${isMac ? 'Cmd' : 'Ctrl'}+F: here and back. Enter: the next match. Esc: the map.`;
  q.addEventListener('input', () => { findCompute(); findUnmark(); F.list = !!F.q; findListRender(); });
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); findGo(); } });
  q.addEventListener('focus', () => { if (F.q && F.i < 0 && !F.pin) { findCompute(); F.list = true; findListRender(); } });
  $('ggFindClr').addEventListener('click', () => { q.value = ''; findCompute(); findUnmark(); F.list = false; findListRender(); q.focus(); });
  $('ggFindListBtn').addEventListener('click', () => { if (!F.q) { q.focus(); return; } F.list = !F.list; findListRender(); });
  $('ggFindList').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (!b) return; F.list = false; if (b.dataset.go === 'll') findCoord(); else findShow(+b.dataset.go); });
  $('ggCard').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-fc]'); if (!b) return; const k = b.dataset.fc, m = F.res[F.i], c = F.coord;
    if (k === 'x') { findUnmark(); }
    else if (k === 'next') findShow(F.i + 1);
    else if (k === 'form' && m) { if (appBusy()) { say('Close what is open first, then open its form.', 3000); return; } A.openRec(m.e.id); }
    else if (k === 'gedit' && m) edOpen(m.e.gid);
    else if (k === 'switch' && m) {
      const yes = await A.ask('Switch project?', `Open ${m.e.proj} and work on it. ${A.project() || 'The project open now'} is kept as it is.`, [{ label: 'Cancel', value: false }, { label: 'Switch', value: true, primary: true }]);
      if (!yes) return; A.switchTo(m.e.proj); findCompute(); findUnmark(); findListRender();
    }
    else if (k === 'copy' && c) { const t = C.fmtLL(c.lat, c.lon), no = () => say('Copying is not allowed here: select the numbers on the card.', 3200); try { navigator.clipboard.writeText(t).then(() => say(`Copied: ${t}`, 2200, 'Globe: a place copied')).catch(no); } catch (x) { no(); } }
    else if (k === 'sv' && c) A.streetView(c.lat, c.lon);
    else if (k === 'addpin' && c) { if (appBusy()) { say('Close what is open first, then Add Pin here.', 3000); return; } A.addPinAt(c.lat, c.lon); }
    else if (k === 'toglobe' && c) { viewSet(false); const it = gAdd({ type: 'pin', name: C.fmtLL(c.lat, c.lon), parent: gTarget(), lat: c.lat, lon: c.lon, ...G.last.pin, data: [] }); if (it.parent && gi(it.parent)) gi(it.parent).open = true; findUnmark(); $('ggQ').value = ''; findCompute(); findListRender(); log('globe.add', { type: 'pin', from: 'find' }); if (globeSet(true)) edOpen(it.id, true); else { gDraw(); layRender(); } }
  });
}

/* ================= the keys =================
   Ctrl+F / Cmd+F: Find, and back to the map (not while a sheet, a box or the Drawing is open, nor while typing in another field: the browser's own
   find then). Esc: the menu, the list of matches, a drawing, the editor. While drawing: Enter finishes, Backspace / Delete / Ctrl+Z undo.
   The map's own keys (W A S D and the arrows move it, + and - zoom) are the app's and stay as they are: nothing here takes them. */
function keysWire() {
  document.addEventListener('keydown', (e) => {
    if (!desk()) return;
    const k = String(e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey, q = $('ggQ');
    if (mod && !e.altKey && !e.shiftKey && k === 'f') {
      if (!A.idle()) return;                                  // a sheet, a box or the Drawing is open: the browser's own find
      if (typing(e.target) && e.target !== q) return;         // typing in another field
      e.preventDefault(); if (document.activeElement === q) findBack(); else findFocus(); return;
    }
    if (e.key === 'Escape') {
      if (!$('ggCtx').hidden) { menuClose(); return; }
      if (!$('ggImp').hidden) { $('ggImpNo').click(); return; }
      if (!$('ggKmz').hidden) { $('ggKmz').hidden = true; return; }
      if (!A.idle()) return;
      if (document.activeElement === q || F.list) { e.preventDefault(); findBack(); return; }
      if (D) { drawCancel(false); return; }
      if (G.edit) { edClose(); return; }
      return;
    }
    if (!A.idle() || typing(e.target)) return;
    if (D && !mod && (e.key === 'Backspace' || e.key === 'Delete')) { e.preventDefault(); drawUndo(); }
    else if (D && mod && k === 'z' && !e.shiftKey) { e.preventDefault(); drawUndo(); }
    else if (D && !mod && e.key === 'Enter' && !(e.target.closest && e.target.closest('button, a, [role=button]'))) { e.preventDefault(); drawFinish(); }
  });
}

/* ================= what is put on the page, and the start ================= */
const TOOL = (g, svg, label, extra) => `<button type="button" data-g="${g}"${extra || ''}>${svg}${label}</button>`;
const HTML = `
<div id="ggBar" hidden role="toolbar" aria-label="Globe: the table-top plan"><span class="gt">GLOBE</span>
${TOOL('folder', MI.folder, 'Folder')}
${TOOL('pin', MI.pin, 'Pin', ' aria-pressed="false"')}
${TOOL('line', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m5 18 4.5-9 5 5L19 6"/><circle cx="5" cy="18" r="1.8" fill="currentColor"/><circle cx="9.5" cy="9" r="1.8" fill="currentColor"/><circle cx="14.5" cy="14" r="1.8" fill="currentColor"/><circle cx="19" cy="6" r="1.8" fill="currentColor"/></svg>', 'Path', ' aria-pressed="false"')}
${TOOL('poly', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 4 20 10 17 19H7L4 10Z" fill="currentColor" fill-opacity=".18"/><circle cx="12" cy="4" r="1.6" fill="currentColor"/><circle cx="20" cy="10" r="1.6" fill="currentColor"/><circle cx="17" cy="19" r="1.6" fill="currentColor"/><circle cx="7" cy="19" r="1.6" fill="currentColor"/><circle cx="4" cy="10" r="1.6" fill="currentColor"/></svg>', 'Polygon', ' aria-pressed="false"')}
<span class="sep"></span>
${TOOL('imp', MI.imp, 'Import', ' title="Import a KMZ, KML or CSV file"')}
${TOOL('kmz', MI.exp, 'Export KMZ')}
${TOOL('close', I_X, 'Close', ' aria-label="Close the Globe tools"')}
</div>
<div id="ggCard" hidden role="group" aria-label="What the search found"></div>
<div id="ggDraw" hidden role="toolbar" aria-label="Drawing">
<b id="ggDbTitle">Path</b>
<span id="ggDbMode" role="group" aria-label="How a leg is drawn"><button type="button" data-mode="roads" aria-pressed="true" title="Each leg follows the roads of the road packs (Shift+click: one straight leg)">Roads</button><button type="button" data-mode="straight" aria-pressed="false" title="Straight legs">Straight</button></span>
<span id="ggDbStats"></span>
<button type="button" class="ic" id="ggDbUndo" title="Undo (right-click, Ctrl+Z or Backspace)" aria-label="Undo">↶</button>
<button type="button" class="ic" id="ggDbCancel" title="Cancel (Esc)" aria-label="Cancel">✕</button>
<button type="button" class="ic ok" id="ggDbFinish" title="Finish (Enter)" aria-label="Finish">✓</button>
<div id="ggDbNote" hidden></div>
</div>
<div id="ggCur" hidden></div>
<section id="ggEd" hidden role="dialog" aria-labelledby="ggEdTitle">
<header id="ggEdHead" title="Drag to move"><span class="sw" id="ggEdSw"></span><b id="ggEdTitle">Edit</b><button type="button" id="ggEdZoom" title="Show it on the map" aria-label="Show it on the map">${MI.zoom}</button><button type="button" id="ggEdX" title="Close (Esc)" aria-label="Close">${I_X}</button></header>
<div class="gg-edname"><label class="gg-field" for="ggEdName">Name<input type="text" id="ggEdName" data-f="name" maxlength="120" autocomplete="off"></label></div>
<div id="ggEdTabs" role="tablist" aria-label="What to edit"></div>
<div id="ggEdBody" role="tabpanel"></div>
<footer><button type="button" class="gg-b danger" id="ggEdDel">Delete</button><span style="flex:1"></span><button type="button" class="gg-b primary" id="ggEdDone">Done</button></footer>
</section>
<div id="ggCtx" hidden role="menu" aria-label="Layers menu"></div>
<div class="overlay" id="ggImp" hidden><div class="panel" role="dialog" aria-modal="true" aria-labelledby="ggImpT"><h3 id="ggImpT">Import</h3><p id="ggImpSum"></p><div id="ggImpMore"></div><label class="gg-field" id="ggImpIntoF" for="ggImpInto">Put it in<select id="ggImpInto"></select></label><div class="gg-row" style="justify-content:flex-end"><button type="button" class="btn small" id="ggImpNo">Cancel</button><button type="button" class="btn small primary" id="ggImpYes">Import</button></div></div></div>
<input type="file" id="ggFile" hidden accept=".kmz,.kml,.csv,.txt,application/vnd.google-earth.kmz,application/vnd.google-earth.kml+xml,text/csv">
<div class="overlay" id="ggKmz" hidden><div class="panel" role="dialog" aria-modal="true" aria-labelledby="ggKmzT"><h3 id="ggKmzT">Export KMZ</h3><p id="ggKmzSum"></p><div class="gg-row"><button type="button" class="btn small primary" id="ggKmzSave">Save the KMZ</button><button type="button" class="btn small" id="ggKmzCopy">Copy the KML</button><span style="flex:1"></span><button type="button" class="btn small" id="ggKmzClose">Close</button></div><span id="ggKmzSay" role="status"></span><label class="gg-field" for="ggKmzText">doc.kml, the file inside the KMZ<textarea id="ggKmzText" readonly spellcheck="false"></textarea></label></div></div>`;

/** (beta 7.52, two views) On a computer, two views. The Globe view: Globe in the middle of the bottom bar and the small camera under the location
    button. The Capture view (the screen as before): Capture in the middle, the small Globe under the location button. The two buttons trade places;
    the small one swaps the view. On a phone or a tablet both are in the bottom bar as index.html has them and nothing of the Globe shows.
    st: the pane's state, when app.js calls this before the Globe has started (so the screen opens in the view used last, with no jump). */
function layout(on, st) {
  const cap = $('captureBtn'), mb = document.querySelector('.mapbtns'), bar = $('bottombar'), gb = $('ggBtn'); if (!cap || !mb || !bar || !gb) return;
  const cv = !!(on && ((st || (A && A.pane()) || {}).gcap)), put = (el, to) => { if (el.parentNode === to) return; if (to === mb) mb.appendChild(el); else bar.insertBefore(el, el === cap && gb.parentNode === bar ? gb : $('exportBtn')); };
  put(gb, cv ? mb : bar); put(cap, on && !cv ? mb : bar); // (Drawing, Capture, Globe, Export: the bottom bar's own order)
  document.body.classList.toggle('gg-cap', cv);
  if (on && !cv) cap.title = 'Capture view: the camera in the middle, as before'; else if (/^Capture view/.test(cap.title)) cap.removeAttribute('title');
  gb.title = cv ? 'Globe view: the Globe in the middle, its Layers' : 'Globe: table-top plan (KMZ)';
  if (!ready) return;
  if (!on || cv) { if (D) drawCancel(true); edClose(); menuClose(); if (!on) findUnmark(); if (G.on) { G.on = false; document.body.classList.remove('gg-on'); gb.setAttribute('aria-pressed', 'false'); $('ggBar').hidden = true; } }
  if (on) paneApply();
  gDraw();
}
/** (beta 7.52, two views) The Capture view (cap true) or the Globe view, kept for the next start. What the Globe was drawing is put away as its
    tools are when Globe is switched off; its layers stay as they are and come back with the Globe view. */
function viewSet(cap) {
  if (!desk()) return false; cap = !!cap; const st = A.pane(); if (!!st.gcap === cap) return true;
  const m = F.res[F.i]; if (cap && m && m.e && m.e.kind === 'globe') findUnmark(); // (a Globe pin found: put away with the Globe)
  if (cap) st.gcap = 1; else delete st.gcap; A.persist(); layout(true);
  findCompute(); findListRender(); layRender(); log('globe.view', { v: cap ? 'capture' : 'globe' });
  return true;
}
/** The tutorial is about to ring a control (its selector): the view that shows it, on a computer. */
function forStep(hl) { if (!desk() || !hl) return; if (/#(captureBtn|mapSummary)\b/.test(hl)) viewSet(true); else if (/#gg(Btn|Lay|Split|Rows|Bar)\b/.test(hl)) viewSet(false); }
const GG = { init, layout, forStep, busy: () => !!(ready && (D || G.edit || !$('ggCtx').hidden)) };
function init(api) {
  if (ready || !api || !api.map || !api.L || !C || !$('ggBtn') || !$('ggLay') || !$('ggQ')) return false;
  A = api; map = api.map; L = api.L;
  const box = document.createElement('div'); box.innerHTML = HTML; const app = $('app') || document.body; while (box.firstChild) app.appendChild(box.firstChild);
  gLayer = L.layerGroup().addTo(map); dLayer = L.layerGroup().addTo(map); fLayer = L.layerGroup().addTo(map);
  ready = true;
  layWire(); menuWire(); edWire(); barWire(); drawWire(); kmzWire(); impWire(); findWire(); keysWire();
  window.addEventListener('pagehide', gSaveNow); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') gSaveNow(); });
  window.addEventListener('resize', () => { if (!$('ggEd').hidden) edClamp(); });
  layout(A.desk()); layRender(); findCompute(); findListRender(); drawUpd();
  GG.loaded = gLoad().then(() => { gDraw(); layRender(); findCompute(); });
  GG._t = { G, F, get D() { return D; }, tap: (lat, lon, shift) => drawTap({ lat, lng: lon }, { shiftKey: !!shift }), finish: drawFinish, undo: drawUndo, tool: toolStart, set: globeSet, view: viewSet, findGo, read: impRead, saveNow: gSaveNow, kml: (root) => { KMZ_ROOT = root || null; return kmlNow(true); }, kmz: async (root) => { KMZ_ROOT = root || null; return kmzBytes(); } };
  return true;
}
window.GeGlobe = GG;
})();
