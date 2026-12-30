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
   what the Globe drew are put away, Find stays). S.pane.gcap: the Capture view. (beta 7.67) The owner (22 Dec): "the default is Globe not capture.
   if Globe is set then these buttons … must be available always": a computer opens in the Globe view, and its tools stay in the top bar.
   (beta 7.53, large plans) The owner (11 Dec, with a photo of the map covered by the names of thousands of pins): "import error limit to 30mb. can you
   remove this limit? i am dealing with a large number of data"; "do not show all of the labels. if the user zoom then show other labels as
   necessary"; "make necessary adjustment that a large amount of kmz be able to load/handled by the app without an error for all devices"; "add a drag
   and drop on layers to re arrange … i want do draw folder to another folder … a multiple folder or pins or elements". So: a file is read piece by
   piece with no limit on its size or its items; the items are drawn on one canvas, only those in view, a name only where it covers no other; the
   Layers list has only the rows in view on the page; the layers are kept in parts, only the changed ones written; the KMZ is made piece by piece
   and packed; rows are picked (Ctrl / Shift + click) and dragged to another place or into a folder.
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
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
  cut: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8.2 8.4 20 17M8.2 15.6 20 7"/></svg>',
  paste: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3.5h6V5M9 11h6M9 15h4"/></svg>',
};
const SW_FOLDER = '<svg viewBox="0 0 24 24" fill="#f2b705" stroke="#b58900" stroke-width="1.4" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
const swatch = (it) => (it.type === 'folder' ? SW_FOLDER : it.type === 'pin' ? (icUrl(it) ? `<img class="gg-own" src="${esc(icUrl(it))}" alt="">` : pinSvg(it.icon, it.color, 20)) : it.type === 'line' ? `<svg viewBox="0 0 24 24"><path d="m3 18 6-9 5 5 7-9" fill="none" stroke="${hexOk(it.color)}" stroke-width="${Math.min(5, Math.max(2, it.width * 0.7))}" stroke-linejoin="round" stroke-linecap="round" opacity="${+it.op}"/></svg>` : `<svg viewBox="0 0 24 24"><path d="M12 3.5 21 10l-3.4 10.5H6.4L3 10Z" fill="${hexOk(it.fill)}" fill-opacity="${+it.fop}" stroke="${hexOk(it.color)}" stroke-width="2" stroke-linejoin="round"/></svg>`);

/* ================= the layers: folders, pins, paths, polygons ================= */
const TYPE = { folder: 'Folder', pin: 'Pin', line: 'Path', poly: 'Polygon' };
const LAST0 = () => ({ pin: { icon: 'pin', color: '#e03131', size: 1, op: 1, label: true, lcol: null }, line: { color: '#e8590c', width: 4, op: 1, label: false, lcol: null }, poly: { color: '#2f9e44', width: 2, fill: '#2f9e44', fop: 0.3, label: false, lcol: null } });
const G = { items: [], seq: 0, sel: null, multi: new Set(), edit: null, on: false, tab: 'desc', hOn: false, drawn: { pins: 0, names: 0, vecs: 0, thin: 0, wait: 0 }, last: LAST0(), n: { folder: 0, pin: 0, line: 0, poly: 0 }, loaded: false, ix: null, ord: false, precise: false };
/* (beta 7.53) The list is looked up through an index (id → item, a folder → its items), made again only after an item was removed or put elsewhere:
   a plan of hundreds of thousands of items is not gone through at every question. */
const IX = () => G.ix || (G.ix = C.listIndex(G.items));
const gi = (id) => IX().by.get(id);
const kids = (pid) => IX().kids.get(pid || null) || [];
const gVis = (it) => { if (G.off) return false; for (let x = it; x; x = x.parent ? gi(x.parent) : null) if (x.vis === false) return false; return true; };
/* (beta 7.66, B13; MarkT: "Tick will show all ticked layers and unticked will hide all of it but after the user ticked the layer again it will retain
   previous ticked layers") The tick on the Layers heading (#ggLayAll): unticked, nothing of the Layers is drawn (G.off, kept with the Globe's state and in
   its backup); each layer keeps its own tick (no item's vis changes). Ticked again, or a layer ticked or shown: the same ones as before. */
function layOff(off) {
  const v = !!off; if (G.off === v) return false; G.off = v; saveDue = true; clearTimeout(saveT); saveT = setTimeout(gSaveNow, 350); // (only the Globe's state is written)
  log('globe.layers.all', { off: v, n: G.items.length }); return true;
}
const gUnder = (it, top) => { for (let x = it; x; x = x.parent ? gi(x.parent) : null) if (x.id === top.id) return true; return false; };
const gAdd = (o) => { const it = { id: `g${++G.seq}`, vis: true, desc: '', data: [], parent: null, ...o }; G.items.push(it);
  if (G.ix) { G.ix.by.set(it.id, it); const p = it.parent || null, a = G.ix.kids.get(p); if (a) a.push(it); else G.ix.kids.set(p, [it]); }
  if (G.ord) dOrd = true; mark(it); return it; };
/** A folder shown open: something was put in it. */
const openF = (id) => { const f = id && gi(id); if (f && f.type === 'folder' && f.open === false) { f.open = true; mark(f); } };
/** A tick set (the core's setVis): what changed is kept on the device. */
const visSet = (id, on) => { const ch = []; C.setVis(G.items, id, on, IX(), ch); for (const x of ch) mark(x); return ch.length; };
/** Several rows picked in the Layers (Ctrl or Shift + click), the one selected among them. */
const multiOn = () => G.multi.size > 1 && G.multi.has(G.sel);
const gPath = (it) => { const out = []; for (let x = it.parent ? gi(it.parent) : null; x; x = x.parent ? gi(x.parent) : null) out.unshift(x.name); return out.join(' › '); };
const gMeta = (it) => (it.tmp ? `${kids(it.id).length} · not saved` : it.type === 'line' ? C.fmtLen(C.lenLL(it.pts)) : it.type === 'poly' ? C.fmtArea(C.areaLL(it.pts, it.holes)) : it.type === 'folder' ? String(kids(it.id).length) : '');
const gAt = (it) => (it.type === 'pin' ? [it.lat, it.lon] : it.type === 'line' ? it.pts[Math.floor(it.pts.length / 2)] : [it.pts.reduce((s, p) => s + p[0], 0) / it.pts.length, it.pts.reduce((s, p) => s + p[1], 0) / it.pts.length]);
/** Where a new item goes: the folder selected in the Layers pane (or the folder of the item selected), else the first folder. */
function gTarget() { const s = G.sel && gi(G.sel); if (s && !inTmp(s)) return s.type === 'folder' ? s.id : s.parent; const f = kids(null).find((x) => x.type === 'folder' && !x.tmp); return f ? f.id : null; } // ((beta 7.86) never the Temporary folder: what is drawn is kept)
/* ---- (beta 7.86) the Temporary folder. The owner (30 Dec 2026): "opening a kmz and import automatically works but i want a temporary folder for this kind of opening of kmz or on every import that this temporary folder will only be available for the
   current session and if the app closes or restarted, it will be not saved on the layer. It will only be saved if it will transfer to my places or via a make permanent option so that it will be available on every opening." ----
   tmp: the folder itself, at the top of the list's end, made by the first import and never written on the device, nor what is in it (gSaveNow), nor in a backup of the Globe. Kept: Make permanent (into the folder My Places, my: 1, made when it is first needed), or a drag, or Cut and
   Paste, to any other place of the Layers. What is kept already cannot be put in it: it would be lost. */
const TMP_NAME = 'Temporary', MY_NAME = 'My Places';
const tmpF = () => kids(null).find((x) => x.tmp) || null;
const inTmp = (it) => { for (let x = it, g = 0; x && g < 500; x = x.parent ? gi(x.parent) : null, g++) if (x.tmp) return true; return false; };
const tmpIds = () => { const f = tmpF(); return new Set(f ? C.under(G.items, f.id, IX()).map((x) => x.id) : []); };
const tmpMake = () => tmpF() || gAdd({ type: 'folder', name: TMP_NAME, parent: null, open: true, tmp: true });
/** What is kept: all but the Temporary folder and what is in it. */
const keptL = () => { const t = tmpIds(); return t.size ? G.items.filter((x) => !t.has(x.id)) : G.items; };
function myPlaces() { const R = kids(null).filter((x) => x.type === 'folder' && !x.tmp); return R.find((x) => x.my) || R.find((x) => x.name.trim().toLowerCase() === MY_NAME.toLowerCase()) || gAdd({ type: 'folder', name: MY_NAME, parent: null, open: true, my: true }); }
/** Rows that were in the Temporary folder and are not any more: written on the device, with all in them. */
const keepNow = (L) => { let n = 0; for (const t of L) if (!inTmp(t)) for (const x of C.under(G.items, t.id, IX())) { mark(x); n++; } if (n && G.ord) dOrd = true; return n; };
/** Make permanent: these rows of the Temporary folder (the folder itself: all in it) into My Places. */
function tmpKeep(ids) {
  const f = tmpF(); if (!f) return false; const L = C.topsOf(G.items, ids, IX()).flatMap((x) => (x.tmp ? kids(x.id).slice() : inTmp(x) ? [x] : [])); if (!L.length) return false;
  const my = myPlaces(), r = C.moveItems(G.items, L.map((x) => x.id), my.id, 'into'); if (!r) return false; G.items = r.items; G.ix = null; G.ord = true; dOrd = true; const n = keepNow(r.moved); openF(my.id); if (!kids(f.id).length) tmpDrop();
  G.sel = r.moved[0].id; G.multi = new Set(r.moved.length > 1 ? r.moved.map((x) => x.id) : []); gDraw(); layRender(); laySee(G.sel); say(`Kept in “${my.name}”: ${clipWhat(r.moved, n)}. There at every opening.`, 4200, `Globe: ${n} items made permanent`); log('globe.keep', { n }); return true;
}
/** The Temporary folder empty: it goes. */
function tmpDrop() { const f = tmpF(); if (!f || kids(f.id).length) return; G.items = G.items.filter((x) => x.id !== f.id); G.ix = null; if (G.sel === f.id) G.sel = null; G.multi.delete(f.id); }
/** One item as the Globe keeps it, from what a file or the device's store gave (null: not an item).
    (beta 7.55) A description keeps its first 16,000 characters here too: 7.54 read that many from a file (a description written as a table is long),
    but this still cut it at 4,000 as it was put in the Layers.
    Every text is cut to a length, every number kept in its range, every colour #rrggbb, every place on the Earth. */
const DESC_MAX = 16000, DESC_KEEP = 2 * DESC_MAX; // ((beta 7.57, Globe photos) 16,000 is what is read of a file's description and what can be typed; a kept one may be longer, by the Globe's own keys of its pictures (each longer than the path it stands for), and is never cut for them)
function gClean(o) {
  if (!o || !Object.prototype.hasOwnProperty.call(TYPE, o.type)) return null;
  const it = { id: String(o.id || ''), type: o.type, name: String(o.name == null ? '' : o.name).slice(0, 200) || TYPE[o.type], parent: o.parent == null ? null : String(o.parent), vis: o.vis !== false, desc: String(o.desc == null ? '' : o.desc).slice(0, DESC_KEEP),
    data: Array.isArray(o.data) ? o.data.slice(0, 200).map((r) => ({ k: String((r && r.k) == null ? '' : r.k).slice(0, 200), v: String((r && r.v) == null ? '' : r.v).slice(0, 2000) })) : [] };
  if (o.type === 'folder') { it.open = o.open !== false; if (o.my === true) it.my = true; return it; }
  it.lcol = hexOr(o.lcol, null); it.label = o.type === 'pin' ? o.label !== false : o.label === true;
  if (o.type === 'pin') { const lat = +o.lat, lon = +o.lon; if (!okLL(lat, lon)) return null; Object.assign(it, { lat, lon, icon: iconOf(o.icon).id, color: hexOr(o.color, '#e03131'), size: numIn(o.size, 1, 0.6, 2.4), op: numIn(o.op, 1, 0.1, 1) }); if (/^[0-9a-f]{32}$/.test(String(o.ic || ''))) it.ic = String(o.ic); return it; } // ((beta 7.57, Globe icons) ic: its own icon, a kept picture)
  const pts = Array.isArray(o.pts) ? o.pts.map((q) => [+(q && q[0]), +(q && q[1])]).filter((q) => okLL(q[0], q[1])) : [];
  if (o.type === 'line') return pts.length < 2 ? null : Object.assign(it, { pts, color: hexOr(o.color, '#e8590c'), width: numIn(o.width, 4, 1, 14), op: numIn(o.op, 1, 0.1, 1) });
  if (pts.length < 3) return null; Object.assign(it, { pts, color: hexOr(o.color, '#2f9e44'), width: numIn(o.width, 2, 1, 14), fill: hexOr(o.fill, '#2f9e44'), fop: numIn(o.fop, 0.3, 0, 1) });
  const holes = Array.isArray(o.holes) ? o.holes.map((h) => (Array.isArray(h) ? h.map((q) => [+(q && q[0]), +(q && q[1])]).filter((q) => okLL(q[0], q[1])) : [])).filter((h) => h.length >= 3) : []; // ((beta 7.57, Globe holes) a polygon's holes, each a ring of 3 places or more)
  if (holes.length) it.holes = holes; return it;
}

/* ---- kept on the device: their own database (IndexedDB "polecam-globe"), saved a moment after each change ----
   (beta 7.53) A large plan is kept in parts of 1,000 items (the records c0, c1, … by the number in each item's id), beside a small record of the rest
   (layers2: the counters, the looks used last, whether the list has an order of its own; order: that order, once rows were put elsewhere by hand).
   Only the parts that changed are written; a plan of up to 20,000 items is still written whole at each change, as before. The record of before
   (layers: the whole list in one) is read once, when there is no layers2 yet, and left as it is. */
const DB = 'polecam-globe', DBV = 2, ST = 'kv', SP = 'img', KEY = 'layers', KEY2 = 'layers2', KORD = 'order', LS_ED = 'gesaa.globe.ed', CH = 1000, SAVE_ALL = 20000;
const idNo = (it) => +it.id.slice(1), chOf = (it) => Math.floor(idNo(it) / CH), chAll = () => IDBKeyRange.bound('c', 'c￿');
let dbH = null;
/* (beta 7.57, Globe photos) Version 2 of the database: a second store, "img", for the pictures taken out of a KMZ (below). The layers' store
   ("kv") and all that version 1 kept in it stay as they are: the upgrade only adds the store that is missing. */
function dbOpen() { return new Promise((res, rej) => { let rq; try { rq = indexedDB.open(DB + (window.GESAA_TEST ? '-test' : ''), DBV); } catch (e) { rej(e); return; } rq.onupgradeneeded = () => { const d = rq.result; for (const n of [ST, SP]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n); }; rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error || new Error('db')); rq.onblocked = () => rej(new Error('blocked')); }); }
const dbUse = () => (dbH ? Promise.resolve(dbH) : dbOpen().then((db) => { dbH = db; db.onclose = () => { if (dbH === db) dbH = null; }; db.onversionchange = () => { try { db.close(); } catch (e) { /* closed already */ } if (dbH === db) dbH = null; }; return db; }));
/** One reading or one writing of the store (the layers'; store: SP for the pictures'): f(store) asks for what it wants; the answer comes once all of it is done. */
const dbDo = (mode, f, store) => dbUse().then((db) => new Promise((res, rej) => { let out; const tx = db.transaction(store || ST, mode); tx.oncomplete = () => res(out); tx.onerror = () => rej(tx.error || new Error('db')); tx.onabort = () => rej(tx.error || new Error('abort')); out = f(tx.objectStore(store || ST)); }));
const dbTry = (mode, f, store) => dbDo(mode, f, store).catch(() => { dbH = null; return dbDo(mode, f, store); }); // (a connection the browser closed: once more, on a new one)
/* ---- the pictures kept with the plan (beta 7.57, Globe photos): the store "img" ----
   The owner, 14 Dec: a pin of a KMZ whose description holds photos showed "[picture] [picture] Existing…". The photos a KMZ carries beside
   its KML (files/x.jpg) are now taken out of it as it is imported and kept here, one record a picture, under the hash of its bytes (the
   same photo is kept once, however many pins show it or however often it comes): { b: the picture (a Blob of the kind its first bytes
   say), t: that kind, n: the name it had in its KMZ, s: its size, c: its CRC-32 (the KMZ written later needs it) }. A description then
   names it by the Globe's own key (C.picKey). Nothing is ever fetched: a picture is either here, or it is the word [picture]. */
const PIC = { max: C.PIC_MAX, hold: 0 }; // (max: the limit of one picture, in bytes: the tests set a small one; hold: pictures are being kept (an import, a restore): none is deleted meanwhile)
const picGet = (h) => dbTry('readonly', (st) => { const r = {}; st.get(h).onsuccess = (e) => { r.v = e.target.result; }; return r; }, SP).then((r) => (r.v && r.v.b ? r.v : null), () => null);
const picHas = (h) => dbTry('readonly', (st) => { const r = {}; st.count(h).onsuccess = (e) => { r.n = e.target.result; }; return r; }, SP).then((r) => r.n > 0);
const picPut = (h, rec) => dbTry('readwrite', (st) => { st.put(rec, h); }, SP);
const picKeys = () => dbTry('readonly', (st) => { const r = {}; st.getAllKeys().onsuccess = (e) => { r.v = e.target.result; }; return r; }, SP).then((r) => r.v || []);
const picDel = (hs) => dbTry('readwrite', (st) => { for (const h of hs) st.delete(h); }, SP);
/* (beta 7.57, Globe photos: clean-up) A kept picture is deleted once no item names it any more: after a delete, after the editor closes on a
   description that no longer shows it, after a copy that held it is let go, and at start for what was left behind (an import cut short, a
   tab closed before it saved). Only once the list that no longer names it is kept (if the list could not be kept, the pictures stay), never
   while pictures are being kept (an import, a restore), and what was copied (Copy, not yet pasted) still counts as using its pictures. At
   start, a picture kept in the last 10 minutes is left (another tab of the app may be importing it), and nothing is deleted when the kept
   plan could not be read whole. */
const PIC_CAND = new Set(), PIC_YOUNG = 10 * 60000; let picSwT = 0;
/** The pictures an item shows: the keys in its description (and its own icon: ic). */
function picsOf(it, out) { out = out || new Set(); if (!it) return out; const d = it.desc; if (d && d.length > 14 && d.indexOf('gimg:') >= 0) for (const src of C.imgSrcs(d)) { const h = C.picOf(src); if (h) out.add(h); } if (it.ic) out.add(it.ic); return out; }
/** Every picture something still uses: the items of the plan, and what was copied. */
function picUsed() { const u = new Set(); for (const it of G.items) picsOf(it, u); if (CLIP.list) for (const it of CLIP.list) picsOf(it, u); return u; }
/** Pictures that may no longer be used (hs): looked at a moment later, once the list is kept. */
function picForget(hs) { for (const h of hs) PIC_CAND.add(h); if (PIC_CAND.size && !picSwT) picSwT = setTimeout(() => { picSwT = 0; picSweep(false); }, 400); }
async function picSweep(all) {
  if (!G.loaded || (all && !G.whole)) return 0;
  const busy = () => !!(IMPR || PIC.hold); if (busy()) { if (!picSwT) picSwT = setTimeout(() => { picSwT = 0; picSweep(all); }, 1500); return 0; } // (pictures are being kept: later)
  const cand = all ? null : [...PIC_CAND]; if (cand) { PIC_CAND.clear(); if (!cand.length) return 0; }
  await gSaveNow(); if (!saveOk) return 0; // (the list that no longer names them could not be kept: they stay)
  let gone = [];
  if (all) { const keys = await picKeys().catch(() => []), now = Date.now(); for (const h of keys) { if (picUsed().has(h)) continue; const r = await picGet(h); if (!r || !(now - (+r.at || 0) < PIC_YOUNG)) gone.push(h); } }
  else gone = cand;
  if (busy()) { for (const h of gone) PIC_CAND.add(h); if (!picSwT) picSwT = setTimeout(() => { picSwT = 0; picSweep(false); }, 1500); return 0; }
  const used = picUsed(); gone = gone.filter((h) => !used.has(h)); if (!gone.length) return 0; // (asked again here, at once before they go: nothing can have named them meanwhile)
  try { await picDel(gone); } catch (e) { return 0; }
  log('globe.picsGone', { n: gone.length, all: !!all }); return gone.length;
}
const sizeText = (b) => (b >= 1048576 ? `${+(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024)).toLocaleString('en')} KB`);
let saveT = 0, saveOk = true, saveDue = false, saving = Promise.resolve(), dAll = false, dOrd = false; const dCh = new Set();
/** What changed, to be written a moment later: one item (its part of the list), or with nothing given the whole list. */
function mark(it) { if (it) dCh.add(chOf(it)); else dAll = true; saveDue = true; if (!saveT) saveT = setTimeout(gSaveNow, 350); }
function gSave(it) { mark(it); clearTimeout(saveT); saveT = setTimeout(gSaveNow, 350); }
function gSaveNow() {
  clearTimeout(saveT); saveT = 0; if (!saveDue || !G.loaded) return saving; saveDue = false; // (never before the kept layers were read: an empty list would replace them)
  const all = dAll, nos = new Set(dCh), ord = dOrd || all; dAll = false; dOrd = false; dCh.clear();
  const write = (st) => { // (the list as it is at this moment: each part is copied as it is handed over)
    const parts = new Map(), K = keptL(); if (all) st.delete(chAll()); // ((beta 7.86) the Temporary folder is never written)
    for (const it of K) { const no = chOf(it); if (!all && !nos.has(no)) continue; const a = parts.get(no); if (a) a.push(it); else parts.set(no, [it]); }
    for (const [no, a] of parts) st.put(a, `c${no}`);
    if (!all) for (const no of nos) if (!parts.has(no)) st.delete(`c${no}`);
    if (ord) { if (G.ord) { const o = new Uint32Array(K.length); for (let i = 0; i < o.length; i++) o[i] = idNo(K[i]); st.put(o, KORD); } else st.delete(KORD); }
    st.put({ v: 2, seq: G.seq, n: G.n, last: G.last, ord: !!G.ord, count: K.length, ...(G.off ? { off: true } : {}) }, KEY2);
  };
  saving = saving.then(() => dbTry('readwrite', write)).then(() => { saveOk = true; }, () => { dAll = true; dOrd = true; if (saveOk) say('The Globe’s layers could not be kept on this computer (the browser refused to store them). Export a KMZ to keep them.', 6500, 'Globe: the layers could not be kept'); saveOk = false; });
  return saving;
}
async function gLoad() {
  let raw = null, o = null, order = null, v2 = false; G.whole = true; // ((beta 7.57) whole: the kept plan was read whole, or there was none: only then are pictures no item names deleted at start)
  try {
    const m = await dbTry('readonly', (st) => { const r = {}; st.get(KEY2).onsuccess = (e) => { r.meta = e.target.result; }; st.get(KORD).onsuccess = (e) => { r.order = e.target.result; }; return r; });
    if (m.meta && m.meta.v === 2) {
      v2 = true; o = m.meta; order = m.meta.ord && m.order && m.order.length ? m.order : null;
      raw = await dbTry('readonly', (st) => { const all = []; st.openCursor(chAll()).onsuccess = (e) => { const c = e.target.result; if (!c) return; if (Array.isArray(c.value)) for (const x of c.value) all.push(x); c.continue(); }; return all; });
    } else { const r = await dbTry('readonly', (st) => { const q = {}; st.get(KEY).onsuccess = (e) => { q.v = e.target.result; }; return q; }); o = r.v; raw = o && o.v === 1 && Array.isArray(o.items) ? o.items : null; }
  } catch (e) { raw = null; dAll = true; dOrd = true; G.whole = false; } // (what was kept could not be read: the next change writes the list whole)
  try {
    if (raw && o) {
      const items = [], by = new Map(); for (const x of raw) { const k = gClean(x); if (k) { items.push(k); by.set(k.id, k); } }
      if (by.size === items.length && !items.some((x) => !/^g\d{1,9}$/.test(x.id))) {
        for (const it of items) { const f = it.parent && by.get(it.parent); if (it.parent && (!f || f.type !== 'folder')) it.parent = null; }
        for (const it of items) { const seen = new Set([it.id]); for (let x = it; x.parent; x = by.get(x.parent)) { if (seen.has(x.parent)) { x.parent = null; break; } seen.add(x.parent); } } // (a folder is never inside itself)
        if (order) { const pos = new Map(); for (let i = 0; i < order.length; i++) pos.set(order[i], i); const at = (x) => { const p = pos.get(idNo(x)); return p == null ? order.length + idNo(x) : p; }; items.sort((a, b) => at(a) - at(b)); G.ord = true; }
        else if (v2) items.sort((a, b) => idNo(a) - idNo(b)); // (the parts come in the order of their names: c0, c1, c10, c100, c11…)
        else { for (let i = 1; i < items.length; i++) if (idNo(items[i]) < idNo(items[i - 1])) { G.ord = true; break; } }
        const c = { folder: 0, pin: 0, line: 0, poly: 0 }; let mx = numIn(o.seq, 0, 0, 1e9); for (const x of items) { c[x.type]++; if (idNo(x) > mx) mx = idNo(x); }
        G.items = items; G.ix = null; G.seq = mx; G.off = o.off === true;
        const n = o.n || {}; G.n = { folder: numIn(n.folder, c.folder, 0, 1e9), pin: numIn(n.pin, c.pin, 0, 1e9), line: numIn(n.line, c.line, 0, 1e9), poly: numIn(n.poly, c.poly, 0, 1e9) };
        const last = LAST0(), ol = o.last || {}; for (const t of ['pin', 'line', 'poly']) { const k = gClean({ ...last[t], ...(ol[t] || {}), type: t, lat: 0, lon: 0, pts: [[0, 0], [0, 1], [1, 1]] }); if (k) for (const f of Object.keys(last[t])) last[t][f] = k[f]; } G.last = last;
        if (!v2 && items.length) { dAll = true; dOrd = true; saveDue = true; } // (kept in the way of before: written in parts at once)
      } else G.whole = false;
    }
  } catch (e) { G.whole = false; /* what was kept could not be read: an empty list */ }
  if (G.whole && !(raw && o) && o != null) G.whole = false; // (something was kept but not in a form read here)
  G.loaded = true; if (saveDue) gSave();
}
/* ================= on the map =================
   (beta 7.53) One canvas for all of the Globe's items (the owner, 11 Dec: "make necessary adjustment that a large amount of kmz be able to
   load/handled by the app without an error"): only what is in view is drawn, again at each move of the map. A pin is a small picture, made once for
   its icon, colour and size. Where very many pins stand in view, one is drawn for each few pixels of the map (the others would be under it anyway).
   Names (his photo of 11 Dec, a map covered by names: "do not show all of the labels. if the user zoom then show other labels as necessary"): a name
   is written only where it covers no other name, the selected item's first, then in the order of the Layers; zooming in makes room for more.
   A click is found by where it fell: the pin on top, then a path, then a polygon. Only two things are markers of their own: the pin being edited
   (dragged to move it) and the "+" at a path's two ends. */
let gLayer = null, dLayer = null, fLayer = null;
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
/** The name's colour, when one was chosen (with a rim it can be read on: dark round a light colour, white round a dark one). */
const lblCss = (it) => { if (!it.lcol) return ''; const c = hexOk(it.lcol), h = lum(c) > 0.6 ? '#132033' : '#fff'; return `color:${c};text-shadow:0 0 3px ${h},0 0 3px ${h},0 0 2px ${h}`; };
const desk = () => !!(ready && A.desk()); // (the Globe is a computer's: on a phone or a tablet nothing of it is on the map)
const capView = () => !!(A && (A.pane() || {}).gcap); // ((beta 7.52, two views) the Capture view: the screen as before, the Globe put away)
const shown = () => desk() && !capView(); // the Globe's layers and tools: on a computer, in the Globe view
const CV = { el: null, g: null, min: null, pad: 0.12, w: 0, h: 0, zoom: 0, center: null, sc: 1, ox: 0, oy: 0, P: { n: 0, it: [], x: new Float64Array(0), y: new Float64Array(0) }, V: [], S: { n: 0, it: [], x: new Float32Array(0), y: new Float32Array(0), px: new Float32Array(0), ay: new Float32Array(0), z: new Int32Array(0) }, HV: [], idx: new Int32Array(0), spr: new Map(), tw: new Map(), raf: 0, ms: 0, font: '', dom: '' };
// a place as a point of the world map at zoom 0 (256 px wide: Leaflet's own Web Mercator); at zoom z it is 2^z times that
const wX = (lon) => 256 * (lon / 360 + 0.5);
const wY = (lat) => { const s = Math.sin(Math.max(-85.0511287798, Math.min(85.0511287798, lat)) * Math.PI / 180); return 256 * (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)); };
const xyKeep = new WeakMap(); // a path's or a polygon's places as world points, worked out once for its list of places: [x0, y0, x1, y1 (its box), x, y, x, y…]
function xyOf(pts) {
  let a = xyKeep.get(pts); if (a) return a; a = new Float64Array(pts.length * 2 + 4); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < pts.length; i++) { const x = wX(pts[i][1]), y = wY(pts[i][0]); a[i * 2 + 4] = x; a[i * 2 + 5] = y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  a[0] = x0; a[1] = y0; a[2] = x1; a[3] = y1; xyKeep.set(pts, a); return a;
}
const ICON_BY = new Map(ICONS.map((x) => [x.id, x]));
/** A pin's picture (its shadow with it), made once for an icon, a colour and a size, at the screen's own pixels (k of them to one of the page's: it is
    then put on the canvas as it is, which is the quickest); null until it is ready (the map is then drawn again). */
function sprite(icon, color, px, k) {
  const key = `${icon}|${color}|${px}|${k}`; let s = CV.spr.get(key);
  if (!s) {
    if (CV.spr.size > 1500) CV.spr.clear();
    s = { c: null }; CV.spr.set(key, s); const im = new Image();
    im.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = Math.ceil((px + 6) * k); const q = c.getContext('2d'); q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = 1.5 * k; q.shadowOffsetY = k; q.drawImage(im, 3 * k, 3 * k, px * k, px * k); s.c = c; cvSoon(); } catch (e) { s.bad = true; } };
    im.onerror = () => { s.bad = true; }; im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(pinSvg(icon, color, px * 2))}`;
  }
  return s.c ? s : null;
}
/* ---- a pin's own icon (beta 7.57, Globe icons) ----
   The owner, 14 Dec: a KMZ's own icon images became the Globe's red pin. A pin whose icon is a picture of its KMZ (kept as the photos are:
   the same limit, the same check of its first bytes) is drawn with it now: read once from what is kept, made into a canvas of the page's
   own (96 px at most), and from that the pin's picture on the map and a small PNG for the Layers and the editor. Never fetched; a picture
   that is not kept, or that this browser cannot show, gives the Globe's own pin in the pin's colour, as before. */
const ICN = new Map(); let icT = 0; const IC_OWN = { ax: 0.5, b: false }; // (an icon of a file stands on its middle, as Google Earth puts one with no hotSpot)
function icOf(h) {
  let s = ICN.get(h); if (s) return s;
  if (ICN.size > 800) for (const [k, v] of ICN) { if (ICN.size <= 600) break; if (v.c || v.bad) ICN.delete(k); } // (a plan of very many icons: the ones read longest ago are let go, and read again when needed)
  s = { c: null, url: '', bad: false }; ICN.set(h, s);
  const fail = () => { s.bad = true; icSoon(); };
  picGet(h).then((r) => { if (!r || !r.b) { fail(); return; } const u = URL.createObjectURL(r.b), im = new Image();
    im.onload = () => { try { const w = im.naturalWidth, hh = im.naturalHeight, k = Math.min(1, 96 / Math.max(w, hh, 1)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(hh * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); s.c = c; s.url = c.toDataURL('image/png'); } catch (e) { s.bad = true; } URL.revokeObjectURL(u); icSoon(); };
    im.onerror = () => { URL.revokeObjectURL(u); fail(); }; im.src = u; }, fail);
  return s;
}
/** An icon read (or found missing): the map, the Layers and the editor shown again with it, once for many. */
function icSoon() { if (icT) return; icT = setTimeout(() => { icT = 0; CV.dom = ''; gDraw(); layRender(); const e = G.edit && gi(G.edit); if (e && e.ic) { $('ggEdSw').innerHTML = swatch(e); if (G.tab === 'icon') edRender(); } }, 60); }
/** A pin's own icon, ready to show: true; not kept or not a picture this browser shows: false (the Globe's pin); still being read: null. */
const icOk = (it) => { if (!it.ic) return false; const s = icOf(it.ic); return s.bad ? false : s.c ? true : null; };
const icUrl = (it) => (icOk(it) ? ICN.get(it.ic).url : '');
/** The pin's own icon on the map, at a size and the screen's pixels (k), its shadow with it; null until it is read. */
function icSprite(h, px, k) {
  const key = `ic|${h}|${px}|${k}`; let s = CV.spr.get(key); if (s) return s;
  const I = icOf(h); if (!I.c) return null; if (CV.spr.size > 1500) CV.spr.clear();
  const c = document.createElement('canvas'); c.width = c.height = Math.ceil((px + 6) * k); const q = c.getContext('2d'), f = Math.min(px / I.c.width, px / I.c.height), w = I.c.width * f, hh = I.c.height * f;
  q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = 1.5 * k; q.shadowOffsetY = k; q.drawImage(I.c, (3 + (px - w) / 2) * k, (3 + (px - hh) / 2) * k, w * k, hh * k);
  s = { c }; CV.spr.set(key, s); return s;
}
/** What is ticked on, in the order of the Layers: the pins (each one's place as a world point), and the paths and polygons. */
function gFlat() {
  const P = [], V = []; if (shown() && !G.off) { const walk = (pid) => { for (const it of kids(pid)) { if (it.vis === false) continue; if (it.type === 'folder') walk(it.id); else if (it.type === 'pin') P.push(it); else V.push(it); } }; walk(null); }
  const n = P.length, x = new Float64Array(n), y = new Float64Array(n); for (let i = 0; i < n; i++) { x[i] = wX(P[i].lon); y[i] = wY(P[i].lat); }
  CV.P = { n, it: P, x, y }; CV.V = V;
}
/** Zoomed far into a long path or a wide polygon: only its part on the canvas is given to the canvas (as Leaflet does for its own lines). */
function pathFar(g, pts, poly) {
  const m = CV.min, B = L.bounds(L.point(m.x - 40, m.y - 40), L.point(m.x + CV.w + 40, m.y + CV.h + 40)), Q = pts.map((q) => map.latLngToLayerPoint(q));
  if (poly) { L.PolyUtil.clipPolygon(Q, B, true).forEach((p, i) => { if (i) g.lineTo(p.x - m.x, p.y - m.y); else g.moveTo(p.x - m.x, p.y - m.y); }); return; }
  for (let i = 0, on = false; i + 1 < Q.length; i++) { const s = L.LineUtil.clipSegment(Q[i], Q[i + 1], B, false, true); if (!s) { on = false; continue; } if (!on) g.moveTo(s[0].x - m.x, s[0].y - m.y); g.lineTo(s[1].x - m.x, s[1].y - m.y); on = s[1].x === Q[i + 1].x && s[1].y === Q[i + 1].y; }
}
function cvRender() {
  if (!ready || !CV.el || (map._animatingZoom && CV.min)) return; // (as Leaflet's own canvas: not in the middle of a zoom)
  const t0 = performance.now(), size = map.getSize(), pad = CV.pad, min = map.containerPointToLayerPoint(size.multiplyBy(-pad)).round(), w = Math.round(size.x * (1 + 2 * pad)), h = Math.round(size.y * (1 + 2 * pad));
  const dpr = Math.min(2, window.devicePixelRatio || 1), el = CV.el, g = CV.g, org = map.getPixelOrigin(), z = map.getZoom(), sc = Math.pow(2, z), ox = org.x + min.x, oy = org.y + min.y; // (a world point × sc − ox, oy: its place on the canvas)
  Object.assign(CV, { min, w, h, zoom: z, center: map.getCenter(), sc, ox, oy });
  L.DomUtil.setPosition(el, min);
  const on = shown() && w > 0 && h > 0, cw = on ? Math.round(w * dpr) : 0, ch = on ? Math.round(h * dpr) : 0; // (a phone, a tablet, the Capture view: a canvas of no size, it holds no memory)
  if (el.width !== cw || el.height !== ch) { el.width = cw; el.height = ch; el.style.width = `${on ? w : 0}px`; el.style.height = `${on ? h : 0}px`; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, el.width, el.height); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const S = CV.S, dr = G.drawn = { pins: 0, names: 0, vecs: 0, thin: 0, wait: 0 }; S.n = 0; S.it.length = 0; CV.HV = [];
  if (!on) { domSync(); return; }
  const x0 = ox / sc, y0 = oy / sc, x1 = (ox + w) / sc, y1 = (oy + h) / sc, selId = G.sel, edId = G.edit, vnames = []; // (the canvas in world points)
  // the paths and the polygons, under the pins
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const it of CV.V) {
    const a = xyOf(it.pts), m = (it.width + 12) / sc; if (a[2] < x0 - m || a[0] > x1 + m || a[3] < y0 - m || a[1] > y1 + m) continue;
    const poly = it.type === 'poly'; g.beginPath();
    const ring = (pts, b) => { if ((b[2] - b[0]) * sc > 60000 || (b[3] - b[1]) * sc > 60000) pathFar(g, pts, poly);
      else { const e = b.length - 2; let lx = 0, ly = 0, n = 0; // (a point less than a pixel from the one before it is left out)
        for (let i = 4; i <= e; i += 2) { const x = b[i] * sc - ox, y = b[i + 1] * sc - oy; if (n && i < e && Math.abs(x - lx) < 0.8 && Math.abs(y - ly) < 0.8) continue; if (n) g.lineTo(x, y); else g.moveTo(x, y); lx = x; ly = y; n++; } }
      if (poly) g.closePath(); };
    ring(it.pts, a); if (poly && it.holes) for (const h of it.holes) ring(h, xyOf(h)); // ((beta 7.57, Globe holes) each hole a ring of its own: filled even-odd, it is left empty)
    if (it.id === selId) { g.globalAlpha = 0.6; g.strokeStyle = '#ffd43b'; g.lineWidth = it.width + 9; g.stroke(); }
    if (poly) { if (it.fop > 0) { g.globalAlpha = it.fop; g.fillStyle = it.fill; g.fill('evenodd'); } g.globalAlpha = 1; } else g.globalAlpha = it.op;
    g.strokeStyle = it.color; g.lineWidth = it.width; g.stroke(); g.globalAlpha = 1;
    CV.HV.push(it); dr.vecs++; if (it.label === true) vnames.push(it);
  }
  // the pins in view; where very many: one for each few pixels of the map (the same ones as the map moves: the squares are the world's, not the screen's)
  const P = CV.P, N = P.n, mg = 80 / sc; let cnt = 0; if (CV.idx.length < N) CV.idx = new Int32Array(N + 1024); const idx = CV.idx;
  for (let i = 0; i < N; i++) { const x = P.x[i], y = P.y[i]; if (x >= x0 - mg && x <= x1 + mg && y >= y0 - mg && y <= y1 + mg) idx[cnt++] = i; }
  const cell = cnt > 60000 ? 16 : cnt > 20000 ? 12 : cnt > 6000 ? 8 : 0; let kept = cnt;
  if (cell) { const cx0 = Math.floor((x0 - mg) * sc / cell), cy0 = Math.floor((y0 - mg) * sc / cell), cols = Math.floor((x1 + mg) * sc / cell) - cx0 + 1, occ = new Uint8Array(cols * (Math.floor((y1 + mg) * sc / cell) - cy0 + 1)); kept = 0;
    for (let k = 0; k < cnt; k++) { const i = idx[k], c = (Math.floor(P.y[i] * sc / cell) - cy0) * cols + Math.floor(P.x[i] * sc / cell) - cx0; if (occ[c] && P.it[i].id !== selId) continue; occ[c] = 1; idx[kept++] = i; } }
  dr.thin = cnt - kept;
  if (S.x.length < kept) { const c = kept + 1024; S.x = new Float32Array(c); S.y = new Float32Array(c); S.px = new Float32Array(c); S.ay = new Float32Array(c); S.z = new Int32Array(c); }
  let n = 0, selK = -1; // each pin's box, in the order of the Layers (the pin being edited is a marker of its own)
  for (let k = 0; k < kept; k++) { const i = idx[k], it = P.it[i]; if (it.id === edId) continue; const I = it.ic && icOk(it) !== false ? IC_OWN : ICON_BY.get(it.icon) || ICONS[0], px = Math.round(30 * it.size), ax = P.x[i] * sc - ox, ay = P.y[i] * sc - oy;
    S.x[n] = Math.round(ax - px * (I.ax || 0.5)); S.y[n] = Math.round(ay - (I.b ? px * 0.955 : px / 2)); S.px[n] = px; S.ay[n] = ay; S.z[n] = n; S.it.push(it); if (it.id === selId) selK = n; n++; }
  S.n = n; const Z = S.z.subarray(0, n); Z.sort((p, q) => S.ay[p] - S.ay[q] || p - q); // drawn from the top of the map down: a pin stands in front of the one behind it
  let alpha = 1; g.setTransform(1, 0, 0, 1, 0, 0); // (each picture as it is, at a whole pixel of the screen)
  for (let k = 0; k < n; k++) { const j = Z[k], it = S.it[j], own = it.ic ? icOk(it) : false, sp = own ? icSprite(it.ic, S.px[j], dpr) : own === null ? null : sprite(it.icon, it.color, S.px[j], dpr); if (!sp) { dr.wait++; continue; } if (it.op !== alpha) g.globalAlpha = alpha = it.op; g.drawImage(sp.c, Math.round((S.x[j] - 3) * dpr), Math.round((S.y[j] - 3) * dpr)); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; dr.pins = n;
  if (selK >= 0) { const x = S.x[selK] - 4, y = S.y[selK] - 4, s = S.px[selK] + 8, r = 6; g.setLineDash([5, 4]); g.strokeStyle = '#f59f00'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + s, y, x + s, y + s, r); g.arcTo(x + s, y + s, x, y + s, r); g.arcTo(x, y + s, x, y, r); g.arcTo(x, y, x + s, y, r); g.closePath(); g.stroke(); g.setLineDash([]); }
  // the names: only where one covers no other (squares of 8 px taken by the names written so far)
  if (!CV.font) CV.font = `700 12px ${getComputedStyle(document.body).fontFamily || 'sans-serif'}`;
  g.font = CV.font; g.textBaseline = 'top'; g.lineJoin = 'round'; g.lineWidth = 3;
  const cl = 8, lc = Math.ceil(w / cl) + 1, lr = Math.ceil(h / cl) + 1, occ = new Uint8Array(lc * lr); let nn = 0;
  const room = (x, y, wd, take) => { const e = take ? 7 : 0, v = take ? 3 : 0; // (a name takes a little more than its own box: the next one stands clear of it)
    const c0 = Math.max(0, Math.floor((x - e) / cl)), c1 = Math.min(lc - 1, Math.floor((x + wd + e) / cl)), r0 = Math.max(0, Math.floor((y - v) / cl)), r1 = Math.min(lr - 1, Math.floor((y + 13 + v) / cl)); if (c1 < c0 || r1 < r0) return false;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { if (take) occ[r * lc + c] = 1; else if (occ[r * lc + c]) return false; } return true; };
  const wide = (s) => { let v = CV.tw.get(s); if (v == null) { if (CV.tw.size > 60000) CV.tw.clear(); v = g.measureText(s).width; CV.tw.set(s, v); } return v; };
  const write = (it, x, y, mid) => { // x, y: the name's left top (mid: its middle)
    const s = it.name; if (!s || (!mid && !room(x, y, 6))) return; // (its first letters would cover another name: not measured at all)
    const wd = wide(s); if (mid) { x -= wd / 2; y -= 7; } if (!room(x, y, wd)) return; room(x, y, wd, true);
    const c = it.lcol ? hexOk(it.lcol) : '#132033'; g.strokeStyle = it.lcol && lum(c) > 0.6 ? '#132033' : '#fff'; g.globalAlpha = 0.92; g.strokeText(s, x, y); g.globalAlpha = 1; g.fillStyle = c; g.fillText(s, x, y); nn++; };
  const pinName = (j) => { const it = S.it[j]; if (it.label !== false) write(it, S.x[j] + S.px[j] + 2, S.y[j] + Math.round(S.px[j] / 2 - 9) + 2, false); };
  const vecName = (it) => { const q = gAt(it); write(it, wX(q[1]) * sc - ox, wY(q[0]) * sc - oy, true); };
  if (selK >= 0) pinName(selK); for (const it of vnames) if (it.id === selId) vecName(it);
  for (const it of vnames) if (it.id !== selId && nn < 3000) vecName(it);
  for (let j = 0; j < n && nn < 3000; j++) if (j !== selK) pinName(j);
  dr.names = nn; CV.ms = performance.now() - t0; domSync();
}
function cvSoon() { if (CV.raf) return; CV.raf = requestAnimationFrame(() => { CV.raf = 0; cvRender(); }); }
/** While the map zooms: the canvas as it is, stretched to where its items now are (what Leaflet does with its own canvas). */
function cvTransform(center, zoom) {
  if (!CV.min || !map._getNewPixelOrigin) return; const scale = map.getZoomScale(zoom, CV.zoom), half = map.getSize().multiplyBy(0.5 + CV.pad);
  L.DomUtil.setTransform(CV.el, half.multiplyBy(-scale).add(map.project(CV.center, zoom)).subtract(map._getNewPixelOrigin(center, zoom)), scale);
}
/** The item on top at a place in the map's box: a pin (the one in front first), then a path or a polygon (the one drawn last first). */
function hitAt(cp) {
  if (!ready || !CV.min || !shown()) return null; const lp = map.containerPointToLayerPoint(cp), x = lp.x - CV.min.x, y = lp.y - CV.min.y, S = CV.S;
  for (let k = S.n - 1; k >= 0; k--) { const j = S.z[k], px = S.px[j]; if (x >= S.x[j] - 2 && x <= S.x[j] + px + 2 && y >= S.y[j] - 2 && y <= S.y[j] + px + 2) return S.it[j]; }
  const sc = CV.sc, X = (x + CV.ox) / sc, Y = (y + CV.oy) / sc;
  for (let k = CV.HV.length - 1; k >= 0; k--) {
    const it = CV.HV[k], a = xyOf(it.pts), tol = Math.max(8, it.width / 2 + 4) / sc; if (X < a[0] - tol || X > a[2] + tol || Y < a[1] - tol || Y > a[3] + tol) continue;
    const poly = it.type === 'poly'; let inside = false;
    for (const r of poly && it.holes ? [a, ...it.holes.map(xyOf)] : [a]) { const e = r.length; // ((beta 7.57, Globe holes) a click in a hole is not on the polygon; on a hole's edge it is)
      for (let i = 4, j = poly ? e - 2 : -1; i < e; j = i, i += 2) { if (j < 0) continue; const ax = r[j], ay = r[j + 1], bx = r[i], by = r[i + 1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((X - ax) * dx + (Y - ay) * dy) / l2)) : 0, qx = ax + t * dx - X, qy = ay + t * dy - Y;
        if (qx * qx + qy * qy <= tol * tol) return it; // (on the line, or near it)
        if (poly && (ay > Y) !== (by > Y) && X < ((bx - ax) * (Y - ay)) / (by - ay) + ax) inside = !inside; } }
    if (inside) return it;
  }
  return null;
}
/** The two things that are markers of their own: the pin being edited (dragged to move it), and the "+" at a path's two ends (the selected path's;
    with the Path tool on before its first click, those of the paths in view). Made again only when one of them changed. */
function domSync() {
  const on = shown(), ed = on && G.edit ? gi(G.edit) : null, pin = ed && ed.type === 'pin' && gVis(ed) ? ed : null, ends = [];
  if (on && G.hOn) { for (const it of CV.HV) if (it.type === 'line' && ends.length < 150) ends.push(it); } else if (on && G.on && !D) { const s = G.sel && gi(G.sel); if (s && s.type === 'line' && gVis(s)) ends.push(s); }
  let sig = pin ? `e${pin.id}|${pin.icon}|${pin.color}|${pin.size}|${pin.op}|${pin.label}|${pin.lcol}|${pin.lat},${pin.lon}|${pin.id === G.sel}|${pin.name}|${pin.ic || ''}${icUrl(pin) ? '+' : ''};` : '';
  for (const it of ends) sig += `l${it.id}|${it.pts.length}|${it.pts[0]}|${it.pts[it.pts.length - 1]}|${it.name};`;
  if (sig === CV.dom) return; CV.dom = sig; gLayer.clearLayers();
  if (pin) { const it = pin, own = icUrl(it), I = own ? IC_OWN : iconOf(it.icon), px = Math.round(30 * it.size);
    const l = L.marker([it.lat, it.lon], { pane: 'ggTopPane', draggable: true, keyboard: false, icon: L.divIcon({ className: 'gg-i', iconSize: [px, px], iconAnchor: [px * (I.ax || 0.5), I.b ? px * 0.955 : px / 2], popupAnchor: [0, 0],
      html: `<div class="gg-pin${it.id === G.sel ? ' sel' : ''}" style="opacity:${+it.op}">${own ? `<img class="gg-own" src="${esc(own)}" alt="" style="width:${px}px;height:${px}px">` : pinSvg(it.icon, it.color, px)}</div>${it.label !== false ? `<span class="gg-pl" style="left:${px + 2}px;top:${Math.round(px / 2 - 9)}px;${lblCss(it)}">${esc(it.name)}</span>` : ''}` }) });
    l.on('dragend', () => { const ll = l.getLatLng(); it.lat = ll.lat; it.lon = ll.lng; edRender(); gSave(it); gDrawSoon(); });
    l.on('click', (e) => { L.DomEvent.stopPropagation(e); if (D) drawTap(e.latlng, e.originalEvent); else gPick(it.id); });
    l.on('contextmenu', (e) => { if (D) return; L.DomEvent.stopPropagation(e); if (e.originalEvent) { e.originalEvent.preventDefault(); itemMenu(it, e.originalEvent.clientX, e.originalEvent.clientY); } });
    l.addTo(gLayer); }
  // a path's two ends: click one to go on drawing from that end
  for (const it of ends) for (const end of ['start', 'end']) { const q = end === 'start' ? it.pts[0] : it.pts[it.pts.length - 1];
    L.marker(q, { pane: 'ggTopPane', keyboard: false, zIndexOffset: 800, title: `Continue ${it.name} from this end`, icon: L.divIcon({ className: 'gg-keep', iconSize: [20, 20], iconAnchor: [10, 10], html: '<div class="gg-end">+</div>' }) })
      .on('click', (e) => { L.DomEvent.stopPropagation(e); if (D && D.tool === 'line' && !D.start) contStart(it.id, end); else if (D) drawTap(e.latlng, e.originalEvent); else contFrom(it.id, end); }).addTo(gLayer); }
}
function gDraw() { if (!ready) return; gFlat(); cvRender(); }
let gDrawT = 0; // (while a field is typed in or a slider dragged: once a frame at most)
function gDrawSoon() { if (gDrawT) return; gDrawT = requestAnimationFrame(() => { gDrawT = 0; gDraw(); }); }
/** The canvas follows the map; a click, a right-click and the pointer over the map are asked what stands there. The app's own pins and lines, a
    balloon and the map's buttons keep their clicks; so do the app's own work on the map (a route, an existing cable, fixing a place) and a Globe tool. */
function cvWire() {
  const mc = map.getContainer(), pane = map.createPane('ggPane'); pane.style.zIndex = 450; pane.style.pointerEvents = 'none';
  for (const [n, z] of [['ggVecPane', 460], ['ggTopPane', 640]]) map.createPane(n).style.zIndex = z;
  CV.el = L.DomUtil.create('canvas', 'gg-canvas leaflet-zoom-animated', pane); CV.g = CV.el.getContext('2d');
  map.on('moveend zoomend viewreset resize', cvSoon);
  map.on('zoomanim', (e) => cvTransform(e.center, e.zoom)); map.on('zoom', () => cvTransform(map.getCenter(), map.getZoom()));
  map.on('move', () => { if (CV.ms < 14 && !map._animatingZoom) cvSoon(); }); // (a plan quick to draw follows the map as it is dragged; a heavy one is drawn when the map stops)
  let down = null, mv = 0, last = null;
  const quiet = () => !shown() || !!D || ['routing', 'xcdraw', 'fixing', 'xfix'].some((c) => document.body.classList.contains(c));
  const ours = (t) => !!(t && t.closest && (t === mc || t.closest('.leaflet-map-pane')) && !t.closest('.leaflet-marker-icon, .leaflet-interactive, .leaflet-popup, .leaflet-tooltip, .leaflet-control'));
  const cpOf = (e) => { const r = mc.getBoundingClientRect(); return L.point(e.clientX - r.left - mc.clientLeft, e.clientY - r.top - mc.clientTop); };
  mc.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; mc.classList.remove('gg-hot'); }, true);
  mc.addEventListener('click', (e) => {
    if (quiet() || !ours(e.target) || (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5)) return; // (the end of a drag of the map is no click)
    const cp = cpOf(e), it = hitAt(cp); if (!it) return;
    e.stopPropagation(); gPick(it.id, it.type === 'pin' ? null : map.containerPointToLatLng(cp));
  }, true);
  mc.addEventListener('contextmenu', (e) => { if (quiet() || !ours(e.target)) return; const it = hitAt(cpOf(e)); if (!it) return; e.preventDefault(); e.stopPropagation(); G.sel = it.id; G.multi.clear(); gDraw(); layRender(); itemMenu(it, e.clientX, e.clientY); }, true);
  mc.addEventListener('mousemove', (e) => { last = e; if (mv) return; mv = requestAnimationFrame(() => { mv = 0; mc.classList.toggle('gg-hot', !(last.buttons & 1) && !quiet() && ours(last.target) && !!hitAt(cpOf(last))); }); });
  mc.addEventListener('mouseleave', () => mc.classList.remove('gg-hot'));
}
/* ---- the balloon (beta 7.54) ----
   The owner, 12 Dec, with a recording of a path of his KMZ clicked: "the app does open the table baloon but it also moves the map location
   away from the clicked item and worst the extended data is not readable and cannot be scrolldown". So:
   - the map never moves for a balloon (autoPan off): the balloon is put where it fits, above the item, else beside it (ballPlace);
   - it is never taller than the map: the name stays at its top, Edit and Zoom to it at its bottom, and what is between scrolls;
   - a description written as HTML (a KMZ made for Google Earth: a table, links) is shown as that, through C.safeTree only: none of
     the file's HTML is put on the page as it is, and a link opens in a new tab; a plain one keeps its lines, and its links open too;
   - the extended data are a table of two columns that wrap (a field with no value is not listed); under a description they are one
     closed line, "Extended data", as Google Earth shows the description alone. */
const el0 = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
function linkEl(u, t) { const a = el0('a', '', t); a.setAttribute('href', u); a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
function linksInto(e, text) { for (const p of C.linkParts(text)) e.appendChild(p.u ? linkEl(p.u, p.t) : document.createTextNode(p.t)); return e; }
function treeInto(e, tree, inLink, P) {
  for (const n of tree) {
    if (typeof n === 'string') { if (inLink) e.appendChild(document.createTextNode(n)); else linksInto(e, n); continue; } // (an address written as words opens too)
    if (n.t === 'img') { // ((beta 7.57, Globe photos) a picture the Globe keeps: its place is held by the word, and picsLoad puts the picture there. Never an element made from the file's own tag
      const hold = document.createTextNode(n.a && n.a.alt ? `[${n.a.alt}]` : '[picture]'); e.appendChild(hold); if (P && n.a && n.a.pic) P.want.push({ hold, a: n.a }); continue; }
    const link = !!(n.a && n.a.href), k = link ? linkEl(n.a.href, null) : document.createElement(n.t);
    if (n.a && n.a.colspan) k.colSpan = n.a.colspan; if (n.a && n.a.rowspan) k.rowSpan = n.a.rowspan;
    if (n.k) treeInto(k, n.k, inLink || link, P); e.appendChild(k);
  }
  return e;
}
function descEl(desc, P) {
  const s = String(desc || '').trim(); if (!s) return null; const d = el0('div', 'd');
  if (C.isHtml(s)) {
    let doc = null; try { doc = new DOMParser().parseFromString(s, 'text/html'); } catch (e) { doc = null; } // (a document of its own: nothing in it runs or loads)
    if (doc && doc.body) { treeInto(d, C.safeTree(doc.body).tree, false, P); if (!d.textContent.trim()) return null; if (C.htmlBlocks(s)) d.classList.add('html'); return d; } // (HTML with no words: no description)
  }
  return linksInto(d, s);
}
/* ---- the pictures of a balloon (beta 7.57, Globe photos) ----
   The owner, 14 Dec: a pin of his KMZ has its photos in the KMZ, and the balloon showed the word [picture] for each. A picture is shown
   now, and only one kind of it: one the Globe keeps, taken from inside the KMZ when it was imported (C.safeTree lets its key through and
   nothing else). The element is made here, from the kept picture itself, by an address of this page's own that is made for this balloon
   and given back when the balloon closes; nothing is asked of anywhere. It is as wide as the file says, never wider than the balloon; a
   click shows it larger. A picture that is not kept (a plan brought without its pictures), or that the browser cannot show, stays the
   word [picture]. P, a balloon's pictures: { want: [{ hold, a }], urls, pop, dead, w: the widest of them }. */
const picBag = () => ({ want: [], urls: [], pop: null, dead: false, w: 0 });
/** How wide a balloon must be for its pictures (the widest, the edge of what scrolls and its bar beside it), no wider than it may be.
    The balloon cannot find this by itself: a picture that gives way to the balloon's width asks for no width of its own. */
const picsWide = (P, max) => (P.w > 0 ? Math.min(max, P.w + 26) : 0);
/** The pictures read from what is kept, each put in the place of its word once it has shown it is a picture. Resolves when all are in,
    or after ms (the balloon opens then, and a late one comes in as it is read: the balloon is sized and placed again). */
function picsLoad(P, ms) {
  let left = P.want.length; if (!left) return Promise.resolve();
  return new Promise((res) => {
    const done = () => { if (--left <= 0) res(); }; setTimeout(res, ms);
    for (const w of P.want) picGet(w.a.pic).then((r) => {
      if (!r || !r.b || P.dead) { done(); return; }
      const u = URL.createObjectURL(r.b), im = new Image(); P.urls.push(u);
      im.className = 'gg-pic'; im.alt = w.a.alt || 'Photo'; im.draggable = false; if (w.a.w) im.style.width = `${w.a.w}px`;
      im.onload = () => { if (P.dead) return; const b = el0('button', 'gg-picb'); b.type = 'button'; b.title = 'View larger'; b.dataset.ggpic = w.a.pic; b.appendChild(im); w.hold.replaceWith(b);
        P.w = Math.max(P.w, w.a.w || im.naturalWidth || 0);
        if (P.pop && P.pop.isOpen()) { const o = P.pop.options; o.minWidth = Math.max(o.minWidth, picsWide(P, o.maxWidth)); if (P.pop._updateLayout) P.pop._updateLayout(); ballPlace(P.pop); } // (a late one: the balloon sized and placed again)
        done(); };
      im.onerror = done; // (kept, but not a picture this browser shows: the word stays)
      im.src = u;
    }, done);
  });
}
function picsFree(P) { P.dead = true; for (const u of P.urls) URL.revokeObjectURL(u); P.urls.length = 0; }
/** A picture shown larger, over the screen: a click anywhere, or Esc, closes it. Its address is its own, given back as it closes. */
let VIEW = null;
function viewShut() { const V = $('ggView'); if (!V || V.hidden) return false; V.hidden = true; const im = V.querySelector('img'); im.removeAttribute('src'); if (VIEW) URL.revokeObjectURL(VIEW); VIEW = null; return true; }
async function viewOpen(h, alt) {
  const r = await picGet(h); if (!r || !r.b || !shown()) return; viewShut();
  const V = $('ggView'), im = V.querySelector('img'); VIEW = URL.createObjectURL(r.b); im.alt = alt || 'Photo'; im.src = VIEW; V.hidden = false; V.querySelector('button').focus();
}
const VAL_CUT = 400; // a longer value shows its start, and "more"
function valInto(td, v) {
  const s = String(v == null ? '' : v); if (s.length <= VAL_CUT) return linksInto(td, s);
  const sp = linksInto(el0('span'), `${s.slice(0, VAL_CUT)}…`), b = el0('button', 'gg-more', 'more'); b.type = 'button'; let all = false;
  b.addEventListener('click', () => { all = !all; sp.textContent = ''; linksInto(sp, all ? s : `${s.slice(0, VAL_CUT)}…`); b.textContent = all ? 'less' : 'more'; });
  td.appendChild(sp); td.appendChild(b); return td;
}
function ballEl(it, P) {
  const rows = (it.data || []).filter((r) => String(r.k || '').trim()), full = rows.filter((r) => String(r.v == null ? '' : r.v).trim()), none = rows.length - full.length;
  const k = it.type === 'pin' ? C.fmtLL(it.lat, it.lon) : it.type === 'line' ? `Length ${C.fmtLen(C.lenLL(it.pts))}` : `Area ${C.fmtArea(C.areaLL(it.pts, it.holes))} · round it ${C.fmtLen(C.lenLL([...it.pts, it.pts[0]]))}`;
  const e = el0('div', 'gg-ball');
  e.innerHTML = `<div class="hd"><b class="n">${esc(it.name)}</b><div class="k">${TYPE[it.type]}${gPath(it) ? ` · ${esc(gPath(it))}` : ''} · ${k}</div></div><div class="bd"></div><div class="row"><button type="button" class="gg-b primary" data-ggball="edit" data-id="${it.id}">Edit</button><button type="button" class="gg-b" data-ggball="zoom" data-id="${it.id}">Zoom to it</button></div>`;
  const bd = e.querySelector('.bd'), d = descEl(it.desc, P); if (d) bd.appendChild(d);
  if (rows.length) {
    const x = el0(d ? 'details' : 'div', 'x'); if (d) x.appendChild(el0('summary', '', `Extended data · ${full.length} field${full.length === 1 ? '' : 's'}`));
    if (full.length) { const tb = el0('table'); for (const r of full) { const tr = el0('tr'); tr.appendChild(el0('td', '', String(r.k).trim())); tr.appendChild(valInto(el0('td'), r.v)); tb.appendChild(tr); } x.appendChild(tb); }
    if (none) x.appendChild(el0('div', 'nt', `${none} field${none === 1 ? '' : 's'} with no value ${none === 1 ? 'is' : 'are'} not listed here (Edit shows ${none === 1 ? 'it' : 'them'}).`));
    bd.appendChild(x);
  }
  if (!bd.firstChild) bd.remove();
  return e;
}
/** The part of the map a balloon may take, in the map's own pixels: the map without what floats over its edges (the location line,
    Legend and the Globe's tools at the top, the round buttons on the right, the Globe button at the bottom). A balloon under one of
    those could not be read or closed. In a window too small for that: the whole map. */
function ballRoom() {
  const R = map.getContainer().getBoundingClientRect(), m = 8; let t = 0, r = 0, b = 0;
  const seen = (e) => { if (!e || e.hidden) return null; const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && q.right > R.left && q.left < R.right && q.bottom > R.top && q.top < R.bottom && getComputedStyle(e).visibility !== 'hidden' ? q : null; };
  for (const sel of ['#gpsPill', '#legendBtn', '#ggBar']) { const q = seen(document.querySelector(sel)); if (q && q.top - R.top < 140) t = Math.max(t, q.bottom - R.top); }
  let q = seen(document.querySelector('.mapbtns')); if (q && R.right - q.right < 90) r = R.right - q.left;
  q = seen($('ggBtn')); if (q && R.bottom - q.top < 90) b = R.bottom - q.top;
  let x0 = m, y0 = t + m, x1 = R.width - r - m, y1 = R.height - b - m;
  if (y1 - y0 < 200) { y0 = m; y1 = R.height - m; } if (x1 - x0 < 280) { x0 = m; x1 = R.width - m; }
  return { R, x0, y0, x1, y1 };
}
/** The balloon put where it fits, the map left where it is: above the item with its tip on it; with no room there, beside the item
    (right, else left), so that the item stays seen; in a map too small for that, inside the map all the same. */
let BALL = null, BALLN = 0;
/** A balloon closed, and one that was still waiting for its pictures not opened. */
function ballShut() { BALLN++; map.closePopup(); }
function ballPlace(pop) {
  const e = pop && pop.isOpen && pop.isOpen() && pop.getElement && pop.getElement(); if (!e || !pop._ggBase) return;
  const put = (o, side) => { pop.options.offset = L.point(o); e.classList.toggle('gg-side', side); if (pop._updatePosition) pop._updatePosition(); else pop.update(); };
  const { R, x0, y0, x1, y1 } = ballRoom(), ball = e.querySelector('.gg-ball'); if (ball) ball.style.maxHeight = `${Math.max(150, Math.min(560, y1 - y0 - 26))}px`; // (never taller than the room there is)
  put(pop._ggBase, false);
  const r = e.getBoundingClientRect(), w = r.width, h = r.height;
  const left = r.left - R.left, top = r.top - R.top, p = map.latLngToContainerPoint(pop.getLatLng()), fit = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  let nl = left, nt = top;
  if (top < y0 || top + h > y1) { // no room above the item: beside it
    const gap = 18; nl = p.x + gap + w <= x1 ? p.x + gap : p.x - gap - w >= x0 ? p.x - gap - w : x1 - p.x > p.x - x0 ? x1 - w : x0; nt = fit(p.y - h / 2, y0, y1 - h);
  } else nl = fit(left, x0, x1 - w);
  if (Math.abs(nl - left) < 1 && Math.abs(nt - top) < 1) return;
  put([pop._ggBase[0] + Math.round(nl - left), pop._ggBase[1] + Math.round(nt - top)], true);
}
function gPick(id, at) {
  const it = gi(id); if (!it) return; G.sel = id; G.multi.clear(); gDraw(); layRender();
  const P = picBag(), e = ballEl(it, P), big = !!e.querySelector('.bd'), n = ++BALLN;
  const open = () => {
    if (n !== BALLN || !gi(id) || !shown()) { picsFree(P); return; } // (another item was clicked meanwhile, or this one is gone)
    const rm = ballRoom(), rw = rm.x1 - rm.x0 - 34, base = it.type === 'pin' ? [0, -Math.round(22 * it.size)] : [0, -4], maxW = Math.max(190, Math.min(440, rw));
    const pop = L.popup({ className: 'gg-pop', autoPan: false, maxWidth: maxW, minWidth: Math.max(big ? Math.max(180, Math.min(250, rw)) : 50, picsWide(P, maxW)), offset: base }).setLatLng(at || gAt(it)).setContent(e);
    pop.on('remove', () => { picsFree(P); if (BALL === pop) BALL = null; }); // (closed: the addresses made for its pictures are given back)
    P.pop = pop; pop._ggBase = base; pop.openOn(map); BALL = pop; ballPlace(pop);
    const x = e.querySelector('details.x'); if (x) x.addEventListener('toggle', () => ballPlace(pop)); // (opened, it is taller: still inside the map)
  };
  // (beta 7.57, Globe photos) with pictures: they are read first (they are on the computer: a moment), so that the balloon opens at its size
  if (P.want.length) picsLoad(P, 350).then(open); else open();
}
// Leaflet drops a move asked for while a zoom is still animating (Enter pressed twice, quickly): keep the last one and make it then.
let jumpTo = null;
function jump(ll, z) {
  if (map._animatingZoom) { if (!jumpTo) map.once('zoomend', () => { const j = jumpTo; jumpTo = null; if (j) jump(j[0], j[1]); }); jumpTo = [ll, z]; return; }
  jumpTo = null; map.setView(ll, Math.min(z, map.getMaxZoom() || 21), { animate: false });
}
function gZoom(it) { if (it.type === 'pin') jump([it.lat, it.lon], Math.max(map.getZoom(), 17)); else map.fitBounds(L.latLngBounds(it.pts).pad(0.25), { maxZoom: 18, animate: false }); }
async function gDelete(id) {
  const it = gi(id); if (!it) return; const U = C.under(G.items, id, IX()), all = new Set(U.map((x) => x.id));
  const yes = await A.ask(`Delete “${it.name}”?`, it.type === 'folder' && all.size > 1 ? `The folder and the ${(all.size - 1).toLocaleString('en')} item${all.size === 2 ? '' : 's'} in it are removed from the Layers.` : 'It is removed from the Layers.', [{ label: 'Cancel', value: false }, { label: 'Delete', value: true, primary: true }]);
  if (!yes || !gi(id)) return;
  const was = new Set(); for (const x of U) { mark(x); picsOf(x, was); } if (G.ord) dOrd = true;
  G.items = G.items.filter((x) => !all.has(x.id)); G.ix = null; if (all.has(G.sel)) G.sel = null; for (const k of [...G.multi]) if (all.has(k)) G.multi.delete(k); if (all.has(G.edit)) edClose(); tmpDrop(); ballShut(); gDraw(); layRender(); log('globe.delete', { type: it.type, n: all.size });
  if (was.size) picForget(was); // ((beta 7.57) its pictures, once no other item shows them)
}

/* ================= the Layers pane =================
   (beta 7.53) A long list (more than 400 rows open) has only the rows in view on the page, and a few round them: the others are made as the list is
   scrolled. Several rows are picked with Ctrl (Cmd) + click, or Shift + click for all from the selected one to the one clicked; a row, or the rows
   picked, are put elsewhere by dragging: between two rows, or onto a folder (the owner, 11 Dec: "add a drag and drop on layers to re arrange … i want
   do draw folder to another folder … a multiple folder or pins or elements will be allow to be drag and drop to arrange"). */
const LV = { rows: [], some: new Set(), virt: false, from: -1, to: -1, raf: 0, H: 26 };
function rowHtml(r) {
  const it = r.it, f = it.type === 'folder', op = it.open !== false, vs = f ? (it.vis === false ? 'off' : LV.some.has(it.id) ? 'some' : 'on') : it.vis !== false ? 'on' : 'off', m = LV.multi && G.multi.has(it.id);
  return `<div class="gg-lrow${f ? ' fold' : ''}${it.tmp ? ' tmp' : ''}${it.id === G.sel ? ' sel' : m ? ' msel' : ''}${r.off ? ' off' : ''}${r.cut ? ' cut' : ''}" data-id="${it.id}" style="padding-left:${3 + r.d * 12}px">${f ? `<button type="button" class="tw" data-a="tw" aria-expanded="${op}" aria-label="${op ? 'Close' : 'Open'} the folder ${esc(it.name)}">${op ? '▾' : '▸'}</button>` : '<i class="tw"></i>'}<input type="checkbox" data-a="vis" id="ggv_${it.id}" ${vs !== 'off' ? 'checked' : ''}${vs === 'some' ? ' data-some="1"' : ''} aria-label="Show ${esc(it.name)} on the map${f ? ' (and everything in it)' : ''}"><span class="sw">${swatch(it)}</span><button type="button" class="nm" data-a="go"${m ? ' aria-current="true"' : ''} title="${f ? 'Right-click: new folder, pin, path, polygon, copy, cut, paste, import, export, edit. Drag: put it elsewhere' : 'Click: the map goes there. Right-click: edit, copy, cut, paste, export, delete. Drag: put it elsewhere'}">${esc(it.name)}</button><span class="mt">${gMeta(it)}</span>${LV.tmp && (it.tmp || it.parent === LV.tmp) ? `<button type="button" class="kp" data-a="keep" aria-label="Make permanent: ${esc(it.tmp ? 'all in it' : it.name)}" title="Make permanent: into My Places, there at every opening">Keep</button>` : ''}<button type="button" class="ib" data-a="edit" aria-label="Edit ${esc(it.name)}" title="Edit">${I_ED}</button><button type="button" class="ib" data-a="del" aria-label="Delete ${esc(it.name)}" title="Delete">${I_DEL}</button></div>`;
}
const rowsDone = () => { $('ggRows').querySelectorAll('input[data-some]').forEach((b) => { b.indeterminate = true; }); if (DND.on) dndMark(); }; // (a folder with something in it unticked)
function layRender() {
  if (!ready) return; let n = 0; for (const x of G.items) if (x.type !== 'folder') n++;
  { let on = 0; if (!G.off) { const walk = (pid) => { for (const it of kids(pid)) { if (it.vis === false) continue; if (it.type === 'folder') walk(it.id); else on++; } }; walk(null); } // ((B13) how many are shown)
    $('ggLay').classList.toggle('none', !G.items.length); // ((beta 7.67) an empty Layers takes only a few lines, the Projects the rest; a height the user dragged stays)
    $('ggLayN').textContent = !n ? '0' : G.off ? 'all hidden' : on === n ? String(n) : `${on} of ${n} shown`;
    const a = $('ggLayAll'); if (a) { a.checked = !G.off; a.disabled = !n; a.title = G.off ? 'Show the ticked layers again' : 'Hide all the layers for now (each keeps its tick)'; } $('ggRows').classList.toggle('alloff', !!G.off); }
  const R = [], box = $('ggRows'); LV.tmp = (tmpF() || {}).id || null; LV.some = C.someOff(G.items, IX()); LV.multi = multiOn(); findG = null;
  const roots = () => { const L = kids(null), t = L.filter((x) => x.tmp); return t.length ? L.filter((x) => !x.tmp).concat(t) : L; }; // ((beta 7.86) the Temporary folder last)
  const walk = (pid, d, off, cut) => { for (const it of pid ? kids(pid) : roots()) { const o2 = off || it.vis === false, c2 = cut || CLIP.set.has(it.id); R.push({ it, d, off: o2, cut: c2 }); if (it.type === 'folder' && it.open !== false) walk(it.id, d + 1, o2, c2); } };
  walk(null, 0, false, false); LV.rows = R; LV.virt = R.length > 400; box.classList.toggle('virt', LV.virt); LV.from = LV.to = -1;
  if (LV.virt) layWindow(); else { box.innerHTML = R.map(rowHtml).join('') || '<p class="gg-hint">Empty. Right-click here for a new folder, pin, path or polygon, or use Import.</p>'; rowsDone(); }
  if (G.loaded && G.items.length <= SAVE_ALL && !G.precise) gSave(); // (a plan of the usual size: written whole, as before; a large one: what was marked as changed)
}
/** A long list: the rows in view and a few round them, between two empty blocks as tall as the rows above and below. */
function layWindow() {
  if (!LV.virt) return; const R = LV.rows, box = $('ggRows'), sc = $('ggLayBody'), H = LV.H, top = sc.getBoundingClientRect().top - box.getBoundingClientRect().top;
  const from = Math.max(0, Math.floor(top / H) - 30), to = Math.min(R.length, Math.ceil((top + sc.clientHeight) / H) + 30); if (from === LV.from && to === LV.to) return; LV.from = from; LV.to = to;
  let s = ''; for (let i = from; i < to; i++) s += rowHtml(R[i]);
  box.innerHTML = `<div class="gap" style="height:${from * H}px"></div>${s}<div class="gap" style="height:${(R.length - to) * H}px"></div>`; rowsDone();
}
/** Ctrl (Cmd) + click: one more row picked, or one less. Shift + click: all the rows from the selected one to this one. */
function pickMany(it, range) {
  const R = LV.rows, i0 = range && G.sel ? R.findIndex((r) => r.it.id === G.sel) : -1, i1 = range ? R.findIndex((r) => r.it.id === it.id) : -1;
  if (i0 >= 0 && i1 >= 0) { G.multi = new Set(); for (let i = Math.min(i0, i1); i <= Math.max(i0, i1); i++) G.multi.add(R[i].it.id); }
  else { if (!multiOn()) G.multi = new Set(G.sel && gi(G.sel) ? [G.sel] : []);
    if (G.multi.has(it.id) && G.multi.size > 1) { G.multi.delete(it.id); if (G.sel === it.id) G.sel = [...G.multi].pop(); } else { G.multi.add(it.id); G.sel = it.id; } }
  ballShut(); gDraw(); layRender();
}
/* ---- rows dragged to another place ---- */
const DND = { id: null, pid: null, on: false, x: 0, y: 0, lx: 0, ly: 0, ids: null, tgt: null, where: null, ok: false, v: 0, t: 0, just: false };
const dndCan = (ids, T, where) => { if (!where) return false; if (!T) return where === 'end'; if (where === 'into' && T.type !== 'folder') return false; const pick = new Set(ids); for (let p = T, g = 0; p && g < 500; p = p.parent ? gi(p.parent) : null, g++) if (pick.has(p.id)) return false; return !(T && inTmp(T) && !(T.tmp && where !== 'into') && ids.some((id) => { const x = gi(id); return x && !inTmp(x); })) && !ids.some((id) => (gi(id) || {}).tmp); }; // ((beta 7.86) what is kept does not go in the Temporary folder, which stays where it is)
function dndMark() { // where the rows would go: a line between two rows, or the folder lit
  const box = $('ggRows'), ln = $('ggDropLine'); box.querySelectorAll('.dropin, .drag').forEach((r) => r.classList.remove('dropin', 'drag')); ln.hidden = true; if (!DND.on) return;
  const pick = new Set(DND.ids); box.querySelectorAll('.gg-lrow').forEach((r) => { if (pick.has(r.dataset.id)) r.classList.add('drag'); }); if (!DND.ok) return;
  const rows = box.querySelectorAll('.gg-lrow'), row = DND.where === 'end' ? rows[rows.length - 1] : [...rows].find((r) => r.dataset.id === DND.tgt); if (!row) return;
  if (DND.where === 'into') { row.classList.add('dropin'); return; }
  const r = row.getBoundingClientRect(), ind = DND.where === 'end' ? 3 : parseFloat(row.style.paddingLeft) || 3;
  ln.hidden = false; ln.style.left = `${r.left + ind}px`; ln.style.width = `${Math.max(20, r.width - ind)}px`; ln.style.top = `${(DND.where === 'before' ? r.top : r.bottom) - 1}px`;
}
function dndAt(x, y) {
  DND.lx = x; DND.ly = y; const sc = $('ggLayBody'), sr = sc.getBoundingClientRect(), gh = $('ggDragGhost'); gh.style.left = `${x + 14}px`; gh.style.top = `${y + 12}px`;
  const inX = x >= sr.left && x <= sr.right; DND.v = !inX ? 0 : y < sr.top + 22 ? -1 : y > sr.bottom - 22 ? 1 : 0;
  let tgt = null, where = null; const el = document.elementFromPoint(x, y), row = el && el.closest ? el.closest('#ggRows .gg-lrow') : null, it = row && gi(row.dataset.id);
  if (it) { const r = row.getBoundingClientRect(), f = (y - r.top) / Math.max(1, r.height); tgt = it.id; where = it.type !== 'folder' ? (f < 0.5 ? 'before' : 'after') : f < 0.28 ? 'before' : f > 0.72 && !(it.open !== false && kids(it.id).length) ? 'after' : 'into'; }
  else if (inX && y >= sr.top && y <= sr.bottom && el && el.closest && el.closest('#ggLayBody')) where = 'end'; // (the empty part under the rows: the end of the list, in no folder)
  DND.tgt = tgt; DND.where = where; DND.ok = dndCan(DND.ids, tgt ? gi(tgt) : null, where); gh.classList.toggle('no', !DND.ok); dndMark();
}
function dndEnd() { clearInterval(DND.t); DND.t = 0; const box = $('ggRows'); try { if (DND.pid != null && box.hasPointerCapture(DND.pid)) box.releasePointerCapture(DND.pid); } catch (e) { /* not held */ }
  DND.id = null; DND.pid = null; DND.on = false; DND.ids = null; DND.ok = false; document.body.classList.remove('gg-dnd'); $('ggDragGhost').hidden = true; dndMark(); }
/** The rows put elsewhere: into a folder (at its end), before or after a row (in that row's folder), or at the end of the list. */
function layMove(ids, tgt, where) {
  const was = new Set(ids.filter((id) => { const x = gi(id); return x && inTmp(x); })), r = C.moveItems(G.items, ids, where === 'end' ? null : tgt, where === 'end' ? undefined : where); if (!r) return false;
  G.items = r.items; G.ix = null; G.ord = true; dOrd = true; for (const x of r.moved) mark(x); if (where === 'into') openF(tgt);
  { const L = r.moved.filter((x) => was.has(x.id) && !inTmp(x)); if (L.length) { const k = keepNow(L); tmpDrop(); say(`Kept: ${clipWhat(L, k)}. There at every opening.`, 3600, `Globe: ${k} items made permanent`); } } // ((beta 7.86) out of the Temporary folder: saved)
  gDraw(); layRender(); log('globe.move', { n: r.moved.length, where }); return true;
}
function dndWire() {
  const box = $('ggRows');
  for (const id of ['ggDropLine', 'ggDragGhost']) { const d = document.createElement('div'); d.id = id; d.hidden = true; document.body.appendChild(d); }
  box.addEventListener('pointerdown', (e) => { // (a mouse or a pen: a finger scrolls the list)
    if (e.button !== 0 || e.pointerType === 'touch' || !shown() || DND.id) return; const row = e.target.closest('.gg-lrow'); if (!row || e.target.closest('input, .tw, .ib')) return;
    DND.id = row.dataset.id; DND.pid = e.pointerId; DND.x = e.clientX; DND.y = e.clientY; DND.on = false;
  });
  window.addEventListener('pointermove', (e) => {
    if (!DND.id || e.pointerId !== DND.pid) return;
    if (!DND.on) {
      if (Math.hypot(e.clientX - DND.x, e.clientY - DND.y) < 6) return; const it = gi(DND.id); if (!it) { dndEnd(); return; }
      if (!(multiOn() && G.multi.has(it.id))) { G.sel = it.id; G.multi = new Set([it.id]); layRender(); } // (a row that was not among the picked: it alone)
      DND.ids = multiOn() ? [...G.multi] : [it.id]; DND.on = true; menuClose(); document.body.classList.add('gg-dnd'); try { box.setPointerCapture(e.pointerId); } catch (x) { /* no capture */ }
      const gh = $('ggDragGhost'); gh.textContent = DND.ids.length > 1 ? `${DND.ids.length.toLocaleString('en')} items` : it.name; gh.hidden = false;
      DND.t = setInterval(() => { if (DND.on && DND.v) { $('ggLayBody').scrollTop += DND.v * 18; dndAt(DND.lx, DND.ly); } }, 40); // (near the top or the bottom edge: the list scrolls)
    }
    e.preventDefault(); dndAt(e.clientX, e.clientY);
  });
  const up = (e) => { if (!DND.id || e.pointerId !== DND.pid) return; const on = DND.on, ok = on && e.type === 'pointerup' && DND.ok, ids = DND.ids, tgt = DND.tgt, where = DND.where; dndEnd();
    if (on) { DND.just = true; setTimeout(() => { DND.just = false; }, 60); } // (the click that ends a drag is not a click on the row)
    if (ok ? !layMove(ids, tgt, where) : on && e.type === 'pointerup' && tgt && !ids.includes(tgt)) say('It cannot go there: a folder cannot be put into itself.', 3200); };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  $('ggLayBody').addEventListener('scroll', () => { if (LV.virt && !LV.raf) LV.raf = requestAnimationFrame(() => { LV.raf = 0; layWindow(); }); }, { passive: true });
}
function layWire() {
  $('ggRows').addEventListener('click', (e) => {
    if (DND.just) { DND.just = false; return; }
    const row = e.target.closest('.gg-lrow'), a = e.target.closest('[data-a]'); if (!row) return; const it = gi(row.dataset.id); if (!it) return; const act = a ? a.dataset.a : '';
    if ((act === 'go' || !act) && (e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); pickMany(it, e.shiftKey && !e.ctrlKey && !e.metaKey); return; }
    if (act === 'tw') { it.open = it.open === false; mark(it); layRender(); }
    else if (act === 'go') { G.multi.clear(); if (it.type === 'folder') { G.sel = it.id; gDraw(); layRender(); } else { layOff(false); if (!gVis(it)) visSet(it.id, true); gZoom(it); gPick(it.id); } }
    else if (act === 'keep') tmpKeep([it.id]);
    else if (act === 'edit') edOpen(it.id);
    else if (act === 'del') gDelete(it.id);
  });
  // a tick: a folder's goes to everything under it, on or off (11 Dec: "deselecting a folder should deselect all under it")
  $('ggRows').addEventListener('change', (e) => { if (e.target.dataset.a !== 'vis') return; const it = gi(e.target.closest('.gg-lrow').dataset.id); if (it) { if (e.target.checked) layOff(false); visSet(it.id, e.target.checked); gDraw(); layRender(); } }); // ((B13) a layer ticked while all are hidden: the heading's tick on again)
  { const a = $('ggLayAll'); if (a) a.addEventListener('change', () => { layOff(!a.checked); gDraw(); layRender(); }); }
  $('ggLayAdd').addEventListener('click', () => addFolder());
  $('ggLayImport').addEventListener('click', () => impPick());
  $('ggLayTog').addEventListener('click', () => { const st = A.pane(); st.gclosed = !st.gclosed; A.persist(); paneApply(); });
  $('ggLay').addEventListener('contextmenu', (e) => { // (a row: its own menu; the pane's title or an empty part: the menu for the whole list)
    if (!shown()) return; e.preventDefault();
    const row = e.target.closest('.gg-lrow'), it = row && gi(row.dataset.id);
    if (it && multiOn() && G.multi.has(it.id)) pickedMenu(it, e.clientX, e.clientY); // (one of several picked rows: Copy and Cut take them all)
    else if (it) { G.sel = it.id; G.multi.clear(); gDraw(); layRender(); itemMenu(it, e.clientX, e.clientY); } else folderMenu(null, e.clientX, e.clientY);
  });
  $('ggRows').addEventListener('keydown', (e) => { // (the menu key, or Shift+F10, on a row: the same menu)
    if (e.key !== 'ContextMenu' && !(e.shiftKey && e.key === 'F10')) return; const row = e.target.closest('.gg-lrow'), it = row && gi(row.dataset.id); if (!it) return;
    e.preventDefault(); const r = row.getBoundingClientRect(); if (multiOn() && G.multi.has(it.id)) pickedMenu(it, r.left + 44, r.bottom - 4); else itemMenu(it, r.left + 44, r.bottom - 4);
  });
  // the line between Layers and Projects: drag it (or the arrow keys); a double-click puts the usual height back (11 Dec: "allow to adjust the
  // layer+project pane size by the user"; the pane's width: its right edge, as before)
  const g = $('ggSplit'); let drag = null;
  const lim = (h) => Math.round(Math.max(70, Math.min(h, $('projPane').clientHeight - $('ggFind').offsetHeight - 150)));
  const put = (h) => { A.pane().gh = lim(h); paneApply(); };
  g.addEventListener('pointerdown', (e) => { if (!shown() || A.pane().gclosed) return; drag = { y: e.clientY, h: $('ggLay').offsetHeight }; try { g.setPointerCapture(e.pointerId); } catch (x) { /* no capture */ } g.classList.add('drag'); document.body.classList.add('gg-rowdrag'); e.preventDefault(); });
  g.addEventListener('pointermove', (e) => { if (drag) put(drag.h + (e.clientY - drag.y) * (A.layLow() ? -1 : 1)); });
  const end = () => { if (!drag) return; drag = null; g.classList.remove('drag'); document.body.classList.remove('gg-rowdrag'); A.persist(); log('globe.pane', { h: A.pane().gh }); };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  g.addEventListener('dblclick', () => { delete A.pane().gh; A.persist(); paneApply(); });
  g.addEventListener('keydown', (e) => { if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; e.preventDefault(); if (A.pane().gclosed) return; put($('ggLay').offsetHeight + ((e.key === 'ArrowDown') !== A.layLow() ? 16 : -16)); A.persist(); });
  { // a file dropped on the pane: the same as Import
    const P = $('projPane'), files = (e) => !!(e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files')); let n = 0;
    P.addEventListener('dragenter', (e) => { if (!files(e) || !shown()) return; n++; P.classList.add('gg-drop'); });
    P.addEventListener('dragleave', (e) => { if (!files(e)) return; n = Math.max(0, n - 1); if (!n) P.classList.remove('gg-drop'); });
    P.addEventListener('dragover', (e) => { if (files(e) && shown()) e.preventDefault(); });
    P.addEventListener('drop', (e) => { if (!files(e) || !shown()) return; e.preventDefault(); n = 0; P.classList.remove('gg-drop'); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f && A.idle()) impRead(f); });
  }
  dndWire();
}
/** The Layers pane as the user left it: its height (the line dragged) and closed or open. */
function paneApply() {
  const st = A.pane(), P = $('projPane'), Lp = $('ggLay'), closed = !!st.gclosed;
  Lp.classList.toggle('closed', closed); $('ggLayTog').setAttribute('aria-expanded', String(!closed)); $('ggLayTog').title = closed ? 'Open the Layers' : 'Close the Layers';
  if (st.gh && !closed) P.style.setProperty('--ggh', `${Math.round(st.gh)}px`); else P.style.removeProperty('--ggh');
}
function addFolder(pid) { const t = pid !== undefined ? pid : gTarget(), f = gAdd({ type: 'folder', name: `Folder ${++G.n.folder}`, parent: t, open: true }); openF(t); G.sel = f.id; G.multi.clear(); layOpen(); layRender(); edOpen(f.id, true); log('globe.add', { type: 'folder' }); }
function layOpen() { const st = A.pane(); let ch = false; if (st.gclosed) { st.gclosed = false; ch = true; } A.openPane('lay'); /* ((beta 7.77) its own side button) */ if (ch) { A.persist(); } paneApply(); }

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
function newIn(fid, kind) { if (!shown()) return; if (fid && gi(fid)) { openF(fid); G.sel = fid; } if (kind === 'folder') { addFolder(fid); return; } if (!globeSet(true)) return; toolStart(kind, fid); layRender(); }
function folderMenu(f, x, y) {
  if (f && f.tmp) { menuOpen(x, y, 'Temporary: gone when the app closes', [{ t: 'Make all permanent', ico: MI.folder, do: () => tmpKeep([f.id]) }, '-', { t: 'Import KMZ, KML or CSV…', ico: MI.imp, do: () => impPick(f.id) }, { t: 'Export this folder as KMZ', ico: MI.exp, do: () => kmzOpen(f.id) }, '-', { t: 'Delete all in it', ico: I_DEL, danger: true, do: () => gDelete(f.id) }]); return; } // ((beta 7.86)
  const fid = f ? f.id : null;
  menuOpen(x, y, f ? f.name : 'Layers', [
    ...keepRow(f ? [f.id] : []), { t: 'New folder', ico: MI.folder, do: () => newIn(fid, 'folder') }, { t: 'New pin', ico: MI.pin, do: () => newIn(fid, 'pin') }, { t: 'New path', ico: MI.line, do: () => newIn(fid, 'line') }, { t: 'New polygon', ico: MI.poly, do: () => newIn(fid, 'poly') },
    ...(f ? ['-', ...clipRows([f.id], f)] : clipHas() ? ['-', { t: 'Paste', ico: MI.paste, do: () => clipPaste(null) }] : []), // (the whole Layers: Paste, at the end of the list)
    '-', { t: 'Import KMZ, KML or CSV…', ico: MI.imp, do: () => impPick(fid) }, { t: f ? 'Export this folder as KMZ' : 'Export KMZ', ico: MI.exp, do: () => kmzOpen(fid) },
    ...(f ? [] : ['-', { t: 'Back up the Globe', ico: MI.exp, do: () => { bakSave().catch(() => say('The backup could not be made.', 5200)); } }, { t: 'Restore the Globe from a backup…', ico: MI.imp, do: () => impPick(null, true) }]), // ((beta 7.57, C7) the Globe's own backup)
    ...(f ? ['-', { t: 'Edit: name, icon and style of all in it', ico: I_ED, do: () => edOpen(f.id, true) }, { t: 'Delete', ico: I_DEL, danger: true, do: () => gDelete(f.id) }] : []),
  ]);
}
function itemMenu(it, x, y) {
  if (it.type === 'folder') { folderMenu(it, x, y); return; }
  menuOpen(x, y, it.name, [
    ...keepRow([it.id]), { t: 'Edit', ico: I_ED, do: () => edOpen(it.id) }, { t: 'Show on the map', ico: MI.zoom, do: () => { layOff(false); if (!gVis(it)) visSet(it.id, true); gZoom(it); gPick(it.id); } },
    ...(it.type === 'line' ? ['-', { t: 'Continue from its start', ico: MI.line, do: () => contFrom(it.id, 'start') }, { t: 'Continue from its end', ico: MI.line, do: () => contFrom(it.id, 'end') }] : []),
    '-', ...clipRows([it.id], it),
    '-', { t: `Export this ${TYPE[it.type].toLowerCase()} as KMZ`, ico: MI.exp, do: () => kmzOpen(it.id) }, // (11 Dec: "allow export on each element when right clicked")
    '-', { t: 'Delete', ico: I_DEL, danger: true, do: () => gDelete(it.id) },
  ]);
}
/** (beta 7.86) Make permanent, for rows of the Temporary folder. */
const keepRow = (ids) => (ids.some((id) => { const x = gi(id); return x && inTmp(x); }) ? [{ t: 'Make permanent (My Places)', ico: MI.folder, do: () => tmpKeep(ids) }, '-'] : []);
/** Several rows picked in the Layers, one of them right-clicked: what goes for all of them. */
function pickedMenu(it, x, y) { const ids = [...G.multi]; menuOpen(x, y, `${ids.length.toLocaleString('en')} rows picked`, [...keepRow(ids), ...clipRows(ids, it)]); }

/* ---- Copy, Cut and Paste (beta 7.55; the owner, 13 Dec: "under Globe, Can you add Copy, Cut and paste function if a layer or a map element is right
   clicked?") ----
   Three rows in the menu of a right-click: on a row of the Layers, on a folder, on an element on the map, on one of several picked rows (then for all
   of them). Copy keeps a copy of what was picked as it is at that moment (a folder with all that is in it); Paste makes new items of it, again and
   again, with the same names, at the same places. Cut marks the rows (shown faint); Paste then puts those very items there, once (Esc lets go).
   Paste puts them where the menu was opened: on a folder, into it (at its end); on an item, after it, in its folder; on the empty part of the Layers
   (there only Paste is offered), at the end of the list, in no folder. What was copied or cut is held only while the app is open: it is not kept on
   the device, it is not the computer's own clipboard, and nothing of it is written in the app log but how many. */
const CLIP = { list: null, ids: null, cut: false, set: new Set() };
const nIt = (n) => `${n.toLocaleString('en')} item${n === 1 ? '' : 's'}`;
const clipHas = () => (CLIP.cut ? CLIP.ids.some((id) => gi(id)) : !!(CLIP.list && CLIP.list.length));
function clipClear() { if (CLIP.list) { const was = new Set(); for (const x of CLIP.list) picsOf(x, was); if (was.size) picForget(was); } CLIP.list = null; CLIP.ids = null; CLIP.cut = false; CLIP.set = new Set(); }
/** In words: "1 pin", "1 folder and the 12 items in it", "3 items (15 with what is in the folders)". */
const clipWhat = (tops, all) => (tops.length === 1 ? `1 ${TYPE[tops[0].type].toLowerCase()}${all > 1 ? ` and the ${nIt(all - 1)} in it` : ''}` : `${nIt(tops.length)}${all > tops.length ? ` (${all.toLocaleString('en')} with what is in the folders)` : ''}`);
const clipRows = (ids, T) => [{ t: 'Copy', ico: MI.copy, do: () => clipTake(ids, false) }, { t: 'Cut', ico: MI.cut, do: () => clipTake(ids, true) }, ...(clipHas() ? [{ t: 'Paste', ico: MI.paste, do: () => clipPaste(T) }] : [])];
function clipTake(ids, cut) {
  if (!shown()) return false; const tops = C.topsOf(G.items, ids, IX()).flatMap((x) => (x.tmp ? kids(x.id).slice() : [x])); if (!tops.length) return false;
  let all = 0; clipClear();
  if (cut) { for (const t of tops) all += C.under(G.items, t.id, IX()).length; CLIP.cut = true; CLIP.ids = tops.map((x) => x.id); CLIP.set = new Set(CLIP.ids); }
  else { CLIP.list = C.copyItems(G.items, tops.map((x) => x.id), IX()); all = CLIP.list.length; }
  layRender(); say(`${cut ? 'Cut' : 'Copied'}: ${clipWhat(tops, all)}. Right-click where ${cut ? (tops.length === 1 ? 'it goes' : 'they go') : 'the copy goes'}, then Paste.`, 4200);
  log('globe.copy', { n: all, cut: !!cut }); return true;
}
/** A row of the Layers brought into view (its folders are open). */
function laySee(id) {
  const i = LV.rows.findIndex((r) => r.it.id === id), sc = $('ggLayBody'), box = $('ggRows'); if (i < 0) return;
  if (LV.virt) { const top = sc.getBoundingClientRect().top - box.getBoundingClientRect().top, y = i * LV.H; if (y < top || y + LV.H > top + sc.clientHeight) { sc.scrollTop += y - top - (sc.clientHeight - LV.H) / 2; layWindow(); } return; }
  const row = box.querySelector(`.gg-lrow[data-id="${id}"]`); if (!row) return; const r = row.getBoundingClientRect(), s = sc.getBoundingClientRect();
  if (r.top < s.top) sc.scrollTop -= s.top - r.top + 4; else if (r.bottom > s.bottom) sc.scrollTop += r.bottom - s.bottom + 4;
}
/** Paste where the menu was opened. T: a folder: into it, at its end; an item: after it, in its folder; none: the end of the list, in no folder. */
function clipPaste(T) {
  if (!shown() || !clipHas()) return false;
  const where = !T ? 'end' : T.type === 'folder' ? 'into' : 'after', cut = CLIP.cut; let tops, all = 0;
  if (cut) {
    const ids = CLIP.ids.filter((id) => gi(id));
    if (T && inTmp(T) && ids.some((id) => !inTmp(gi(id)))) { say('The Temporary folder is not saved: what is kept already cannot go in it.', 4200); return false; } const was = new Set(ids.filter((id) => inTmp(gi(id))));
    if (T && ids.includes(T.id)) { clipClear(); layRender(); say('Nothing was moved: it was pasted where it was cut.', 3000); return false; }
    const r = C.moveItems(G.items, ids, T ? T.id : null, T ? where : undefined);
    if (!r) { say('It cannot go there: a folder cannot be put into itself.', 3200); return false; } // (still cut: Paste somewhere else)
    G.items = r.items; G.ix = null; G.ord = true; dOrd = true; for (const x of r.moved) mark(x); if (keepNow(r.moved.filter((x) => was.has(x.id)))) tmpDrop();
    tops = r.moved; for (const t of tops) all += C.under(G.items, t.id, IX()).length; clipClear(); log('globe.move', { n: tops.length, where, by: 'paste' });
  } else {
    const r = C.pasteItems(CLIP.list, () => `g${++G.seq}`), par = !T ? null : where === 'into' ? T.id : T.parent || null;
    for (const k of r.tops) k.parent = par; for (const k of r.made) { G.items.push(k); mark(k); } G.ix = null; if (G.ord) dOrd = true;
    if (where === 'after') { const m = C.moveItems(G.items, r.tops.map((x) => x.id), T.id, 'after'); if (m) { G.items = m.items; G.ix = null; G.ord = true; dOrd = true; } }
    { const c = { folder: 0, pin: 0, line: 0, poly: 0 }; for (const x of G.items) c[x.type]++; for (const t of Object.keys(c)) G.n[t] = Math.max(G.n[t], c[t]); }
    tops = r.tops; all = r.made.length; log('globe.paste', { n: all, where });
  }
  if (!tops.length) return false;
  let f = null; for (let p = tops[0].parent ? gi(tops[0].parent) : null, g = 0; p && g < 500; p = p.parent ? gi(p.parent) : null, g++) { if (!f) f = p; openF(p.id); } // (its folders shown open: the pasted rows are seen)
  G.sel = tops[0].id; G.multi = new Set(tops.length > 1 ? tops.map((x) => x.id) : []); ballShut(); gDraw(); layRender(); laySee(G.sel);
  say(`${cut ? 'Moved' : 'Pasted'}: ${clipWhat(tops, all)}${f ? `, into “${f.name}”` : ''}.`, 3600, `Globe: ${all} items ${cut ? 'cut and pasted' : 'pasted'}`); return true;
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
  const it = gi(id); if (!it || !shown()) return; if (D) drawCancel(true); menuClose(); ballShut();
  edPics(); G.edit = id; G.sel = id; PIC.ed = picsOf(it); const E = $('ggEd'); if (E.hidden) { E.hidden = false; edPlace(); }
  $('ggEdName').value = it.name; edRender(); gDraw(); layRender();
  if (nameFocus) setTimeout(() => { const n = $('ggEdName'); if (n && G.edit === id) { n.focus(); n.select(); } }, 30);
}
/** (beta 7.57) The editor leaves an item: the pictures its description showed when it was opened and no longer shows may go (picForget). */
function edPics() { const it = G.edit && gi(G.edit), was = PIC.ed; PIC.ed = null; if (!was || !was.size) return; const now = picsOf(it); const gone = [...was].filter((h) => !now.has(h)); if (gone.length) picForget(gone); }
function edClose() { edPics(); const was = G.edit; G.edit = null; const E = $('ggEd'); if (E) E.hidden = true; if (was) gDraw(); }
const pct = (v) => Math.round((1 - v) * 100);
function edRender() {
  const it = gi(G.edit); if (!it || !ready) return; const tabs = tabsOf(it); if (!tabs.includes(G.tab)) G.tab = 'desc';
  const fold = it.type === 'folder', S = fold ? C.sharedOf(G.items, it.id, IX()) : null;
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
    H.push(`<label class="gg-field" for="ggEdDesc">Description<textarea id="ggEdDesc" data-f="desc" maxlength="${DESC_MAX}" placeholder="Notes for whoever opens the KMZ">${esc(it.desc || '')}</textarea></label>`);
    if (!fold) H.push(`<div class="gg-field">Extended data<div class="gg-xd">${(it.data || []).map((r, i) => `<div class="r"><input type="text" id="ggEdk${i}" data-dk="${i}" value="${esc(r.k)}" placeholder="Field" aria-label="Field ${i + 1}"><input type="text" id="ggEdv${i}" data-dv="${i}" value="${esc(r.v)}" placeholder="Value" aria-label="Value ${i + 1}"><button type="button" class="del" data-a="delrow" data-v="${i}" aria-label="Remove this field">✕</button></div>`).join('')}<button type="button" class="gg-b" data-a="addrow">+ Add a field</button></div></div>`);
    H.push(`<label class="gg-field" for="ggEdParent">In folder<select id="ggEdParent" data-f="parent"><option value="">(the top of the list)</option>${folders.map((f) => `<option value="${f.id}"${f.id === it.parent ? ' selected' : ''}>${esc(gPath(f) ? `${gPath(f)} › ${f.name}` : f.name)}</option>`).join('')}</select></label>`);
    if (it.type === 'pin') H.push(`<div class="gg-field">Place<span class="ro" id="ggEdPlace">${C.fmtLL(it.lat, it.lon)}</span><small>Drag the pin on the map to move it.</small></div>`);
    else if (it.type === 'line') H.push(`<div class="gg-field">Length<span class="ro">${C.fmtLen(C.lenLL(it.pts))} · ${it.pts.length} points</span></div>`);
    else if (it.type === 'poly') H.push(`<div class="gg-field">Area<span class="ro">${C.fmtArea(C.areaLL(it.pts, it.holes))}${it.holes ? ` (its ${it.holes.length === 1 ? 'hole' : `${it.holes.length} holes`} left out)` : ''} · round it ${C.fmtLen(C.lenLL([...it.pts, it.pts[0]]))}</span></div>`);
    else H.push(`<div class="gg-field">In this folder<span class="ro">${n(S.pin.n, 'pin')}, ${n(S.line.n, 'path')}, ${n(S.poly.n, 'polygon')}</span><small>Icon and Style &amp; colour give all of them one look.</small></div>`);
  } else if (G.tab === 'icon') {
    if (fold && !S.pin.n) H.push('<p class="gg-note">No pin in this folder yet. A pin put in it later keeps its own icon until one is picked here.</p>');
    else { const o = fold ? S.pin : it, g = fold ? 'pin' : '';
      if (fold) H.push(`<p class="gg-note">One icon for the ${n(S.pin.n, 'pin')} in this folder (and in the folders inside it).</p>`);
      const own = !fold && it.ic; // ((beta 7.57, Globe icons) the pin's own icon, from its file: shown first; one of the Globe's picked takes its place)
      if (own) H.push(`<p class="gg-note">This pin has its own icon, from the file it came from. Pick one of the Globe's icons to use that instead.</p>`);
      H.push(`<div class="gg-field">Icon<div class="gg-icons">${own ? `<button type="button" data-a="icon" data-g="" data-v="" aria-pressed="true" aria-label="Its own icon" title="Its own icon (from its file)">${icUrl(it) ? `<img class="gg-own" src="${esc(icUrl(it))}" alt="" style="width:26px;height:26px">` : pinSvg(it.icon, it.color, 26)}</button>` : ''}${ICONS.map((I) => `<button type="button" data-a="icon" data-g="${g}" data-v="${I.id}" aria-pressed="${!own && I.id === o.icon}" aria-label="${I.n}" title="${I.n}">${pinSvg(I.id, o.color || '#1c7ed6', 26)}</button>`).join('')}</div></div>`, rng(g, 'size', 'Size', 0.6, 2.4, 0.1, val(o, 'size', 1), outv(o, 'size', `${(+val(o, 'size', 1)).toFixed(1)} ×`))); }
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
function edLook(it, g, key, v) { if (it.type === 'folder') { if (g && C.SHARE_KEYS[g] && C.SHARE_KEYS[g].includes(key)) { const ch = []; C.shareLook(G.items, it.id, { [g]: { [key]: v } }, IX(), ch); for (const x of ch) mark(x);
      if (key === 'icon' && g === 'pin') { const was = new Set(); for (const x of C.under(G.items, it.id, IX())) if (x.type === 'pin' && x.ic) { was.add(x.ic); delete x.ic; mark(x); } if (was.size) picForget(was); } } } // ((beta 7.57, Globe icons) one icon for all: their own icons give way)
  else { it[key] = v; if (key === 'icon' && it.ic) delete it.ic; edLast(it); mark(it); } }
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
    else if (f === 'parent') { it.parent = t.value || null; G.ix = null; openF(it.parent); }
    else if (f === 'size') { edLook(it, g, 'size', +t.value); out(`gge_${g}size_o`, `${(+t.value).toFixed(1)} ×`); }
    else if (f === 'tr') { edLook(it, g, 'op', 1 - t.value / 100); out(`gge_${g}tr_o`, `${t.value} %`); }
    else if (f === 'ftr') { edLook(it, g, 'fop', 1 - t.value / 100); out(`gge_${g}ftr_o`, `${t.value} %`); }
    else if (f === 'width') { edLook(it, g, 'width', +t.value); out(`gge_${g}width_o`, `${+t.value} px`); }
    else if (f === 'label') edLook(it, g, 'label', t.checked);
    else if (f === 'color' || f === 'fill' || f === 'lcol') edLook(it, g, f, hexOk(t.value));
    mark(it); $('ggEdSw').innerHTML = swatch(it); gDrawSoon(); layRender();
  });
  E.addEventListener('change', (e) => { const f = e.target.dataset.f; if (f === 'color' || f === 'fill' || f === 'lcol') edRender(); });
  E.addEventListener('click', (e) => {
    const tb = e.target.closest('[data-tab]'); if (tb) { G.tab = tb.dataset.tab; edRender(); return; }
    const a = e.target.closest('[data-a]'), it = gi(G.edit); if (!a || !it) return; const k = a.dataset.a, v = a.dataset.v, g = a.dataset.g || '';
    if (k === 'icon') { if (!v) return; edLook(it, g, 'icon', iconOf(v).id); } else if (k === 'color' || k === 'fill') edLook(it, g, k, hexOk(v)); else if (k === 'lcol') edLook(it, g, 'lcol', v ? hexOk(v) : null);
    else if (k === 'addrow') { it.data.push({ k: '', v: '' }); mark(it); edRender(); const n = $(`ggEdk${it.data.length - 1}`); if (n) n.focus(); return; }
    else if (k === 'delrow') it.data.splice(+v, 1);
    else return;
    mark(it); edRender(); gDraw(); layRender();
  });
  $('ggEdDone').addEventListener('click', edClose); $('ggEdX').addEventListener('click', edClose);
  $('ggEdDel').addEventListener('click', () => gDelete(G.edit));
  $('ggEdZoom').addEventListener('click', () => { const it = gi(G.edit); if (it && it.type !== 'folder') gZoom(it); });
}

/* ================= Globe on and off; its tools ================= */
const MODES = ['routing', 'fixing', 'visiting', 'xcdraw', 'xfix', 'edopen', 'xcbar'];
/** Is the app in the middle of something of its own (a sheet, a box, a route being edited, a record open)? Then the Globe's tools wait. */
const appBusy = () => !A.idle() || MODES.some((c) => document.body.classList.contains(c));
const BUSY_SAY = 'Close what is open first (a record, the route, a list), then Globe.';
/** (beta 7.67, the owner: "if Globe is set then these buttons … must be available always … use this project button on top to be a toolbar holding
    the globe set of buttons") The tools are in the top bar, between the app's name and the project, all the time the Globe view shows; there is no
    Close any more. In the Capture view, on a phone and on a tablet there are none. */
function toolsShow(on) {
  if (G.on === !!on) return; G.on = !!on; document.body.classList.toggle('gg-on', G.on); $('ggBtn').setAttribute('aria-pressed', String(G.on)); $('ggBar').hidden = !G.on;
  if (G.on) log('globe.on', { items: G.items.length });
}
/** The Globe's tools about to be used (the big Globe button, New pin, a path gone on with): the Layers open. False where there is no Globe, or
    while the app is in the middle of something of its own (said). */
function globeSet(on) {
  if (!shown()) return false; if (on && appBusy()) { say(BUSY_SAY, 3600); return false; }
  if (on) layOpen(); else if (D) drawCancel(true);
  gDraw(); return true;
}
function barWire() {
  $('ggBtn').addEventListener('click', () => { if (desk() && capView()) viewSet(false); else globeSet(true); }); // (small, under the location button: back to the Globe view; in the middle: the Layers, opened when they are closed)
  // (beta 7.52, two views) the small camera under the location button brings the Capture view: it does not open the camera (the big Capture there does).
  // Only a click of the user's: the app's own steps that press Capture for the user (the checklist's Capture) open the camera as before.
  document.addEventListener('click', (e) => { if (!e.isTrusted || !shown()) return; const b = e.target && e.target.closest ? e.target.closest('#captureBtn') : null; if (!b || !b.closest('.mapbtns')) return; e.preventDefault(); e.stopPropagation(); viewSet(true); }, true);
  $('ggBar').addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g;
    if (appBusy()) { say(BUSY_SAY, 3600); return; } // (always in the top bar: beside an open list, a route or a record they wait)
    if (g === 'folder') addFolder(); else if (g === 'kmz') kmzOpen(); else if (g === 'imp') impPick(); else if (D && D.tool === g) drawCancel(true); else toolStart(g); });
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
  if (!shown()) return; if (D) drawCancel(true); edClose(); ballShut(); menuClose();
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
  if (D.tool === 'pin') { const it = gAdd({ type: 'pin', name: `Pin ${++G.n.pin}`, parent: dInto(), lat: p[0], lon: p[1], ...G.last.pin, data: [] }); openF(it.parent); toolEnd(); log('globe.add', { type: 'pin' }); edOpen(it.id, true); return Promise.resolve(); }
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
    const more = pts.slice(1); it.pts = D.cont.end === 'end' ? [...it.pts, ...more] : [...more.reverse(), ...it.pts]; mark(it);
    toolEnd(); G.sel = it.id; gDraw(); layRender(); say(`${it.name}: ${gMeta(it)} now.`, 2600, 'Globe: a path made longer'); log('globe.continue', { pts: more.length }); return;
  }
  if (D.tool === 'line' && pts.length < 2) { say('Click at least two places.', 2400); return; }
  if (D.tool === 'poly' && pts.length < 3) { say('A polygon needs at least three corners.', 2400); return; }
  const t = dInto(), it = D.tool === 'line' ? gAdd({ type: 'line', name: `Path ${++G.n.line}`, parent: t, pts, ...G.last.line, data: [] }) : gAdd({ type: 'poly', name: `Polygon ${++G.n.poly}`, parent: t, pts, ...G.last.poly, data: [] });
  openF(t); log('globe.add', { type: it.type, pts: pts.length, road: D.legs.filter((l) => l.kind === 'road').length, straight: D.legs.filter((l) => l.kind === 'straight').length, free: D.legs.filter((l) => l.kind === 'free').length });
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
  const pts = dPts(), col = '#1c7ed6', o = (x) => ({ interactive: false, pane: 'ggVecPane', ...x });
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
  map.on('resize', () => ballPlace(BALL)); // (the window sized: the balloon still inside the map)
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
  mc.addEventListener('click', (e) => { const pb = e.target.closest && e.target.closest('[data-ggpic]'); if (pb) { const im = pb.querySelector('img'); viewOpen(pb.dataset.ggpic, im && im.alt); return; } // (a picture of the balloon: larger)
    const b = e.target.closest && e.target.closest('[data-ggball]'); if (!b) return; const it = gi(b.dataset.id); if (!it) return; if (b.dataset.ggball === 'edit') { ballShut(); edOpen(it.id); } else { gZoom(it); ballPlace(BALL); } });
}

/* ================= Export KMZ: everything, one folder, or one element =================
   (beta 7.53) The KMZ is made piece by piece and packed (a large plan's KMZ is a fraction of its KML); a large plan's KML is not put in the box. */
let KMZ_ROOT = null; // the folder or the element being exported (null: everything)
const KMZ_SHOW = 5000; // (more items than this: the KML is not shown as text, the KMZ is saved)
const gSub = (rootId) => (rootId && gi(rootId) ? C.under(G.items, rootId, IX()) : G.items);
const kmzName = () => { const r = KMZ_ROOT && gi(KMZ_ROOT), p = A.project && A.project(); return r ? r.name : `Table-top plan${p ? ` · ${p}` : ''}`; };
let KMZ_PX = null; // (beta 7.57, Globe photos) the pictures of what is being exported, each with the file it is written to: { names, files, miss }
const kmlOpt = (icons) => ({ name: kmzName(), icons, root: KMZ_ROOT && gi(KMZ_ROOT) ? KMZ_ROOT : null, hot: (id) => { const I = iconOf(id); return [I.ax || 0.5, I.b ? 0.045 : 0.5]; }, pics: KMZ_PX ? (h) => KMZ_PX.names.get(h) || null : null });
const kmlNow = (icons) => C.buildGlobeKml(G.items, kmlOpt(icons));
/** (beta 7.57, Globe photos) The pictures the items show, for their KMZ: each kept one goes into files/ under the name its file had when it
    was imported (a second picture of the same name: name_2.jpg), once, however many items show it, and is not read into memory here.
    taken: the names files/ already has (the pins' own icons). Returns { names: hash → its path in the KMZ, files: for C.zipPack, miss: how
    many pictures the items name that are not kept on this computer (they stay as they are written, and show as [picture]) }. */
async function kmzPics(items, taken) {
  const hs = new Set(), ic = new Set(); for (const it of items) { if (it.ic) { hs.add(it.ic); ic.add(it.ic); } const d = it.desc; if (!d || d.length < 15 || d.indexOf('gimg:') < 0) continue; for (const src of C.imgSrcs(d)) { const h = C.picOf(src); if (h) hs.add(h); } }
  const names = new Map(), files = [], name = C.picNamer(taken); let miss = 0, icons = 0;
  for (const h of hs) { let r = null; try { r = await picGet(h); } catch (e) { r = null; } if (!r || !r.b) { miss++; continue; } const f = `files/${name(r.n, r.t)}`; names.set(h, f); files.push({ name: f, blob: r.b, crc: r.c }); if (ic.has(h)) icons++; }
  return { names, files, miss, icons, photos: files.length - icons }; // ((beta 7.57, Globe icons) icons: how many of the files are pins' own icons)
}
const iconFiles = (items) => { const out = new Set(); for (const it of items) if (it.type === 'pin') out.add(C.kmlIconFile(it).replace(/^files\//, '').toLowerCase()); return out; };
async function kmzOpen(rootId) {
  if (!shown()) return; if (D) drawCancel(true); menuClose(); const r = rootId && gi(rootId); KMZ_ROOT = r ? r.id : null;
  const S0 = gSub(KMZ_ROOT), c = { folder: 0, pin: 0, line: 0, poly: 0 }, n = (k, w) => `${k.toLocaleString('en')} ${w}${k === 1 ? '' : 's'}`; for (const x of S0) c[x.type]++;
  if (!(c.pin + c.line + c.poly)) { say(r ? 'Nothing to export in this folder yet.' : 'Nothing to export yet: add a pin, a path or a polygon first.', 3200); return; }
  const px = await kmzPics(S0, iconFiles(S0)); if (KMZ_ROOT !== (r ? r.id : null)) return; KMZ_PX = px; // (asked again for something else meanwhile: that one is shown)
  $('ggKmzT').textContent = r ? `Export KMZ · ${r.name}` : 'Export KMZ';
  const big = S0.length > KMZ_SHOW;
  $('ggKmzSum').textContent = (r && r.type !== 'folder' ? `This ${TYPE[r.type].toLowerCase()} only, with its look, description and extended data.` : `${n(c.folder, 'folder')}, ${n(c.pin, 'pin')}, ${n(c.line, 'path')}, ${n(c.poly, 'polygon')}${r ? ' (this folder only)' : ''}. Hidden items go in too, unticked.`)
    + (px.photos ? ` ${n(px.photos, 'photo')} of the descriptions ${px.photos === 1 ? 'goes' : 'go'} into the KMZ (files/).` : '') + (px.icons ? ` ${n(px.icons, 'icon')} of the pins' own ${px.icons === 1 ? 'goes' : 'go'} into the KMZ (files/).` : '') + (px.miss ? ` ${n(px.miss, 'picture')} ${px.miss === 1 ? 'is' : 'are'} not kept on this computer: left out.` : '') + (big ? ' A large plan: its KML is not shown here, save the KMZ.' : '');
  $('ggKmzText').value = big ? '' : kmlNow(true); $('ggKmzTextF').hidden = big; $('ggKmzCopy').hidden = big; $('ggKmzSay').textContent = ''; $('ggKmz').hidden = false; $('ggKmzSave').focus();
}
function svgPng(svg, px) { return new Promise((res) => { const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(im, 0, 0, px, px); c.toBlob((b) => { if (!b) { res(null); return; } b.arrayBuffer().then((ab) => res(new Uint8Array(ab))).catch(() => res(null)); }, 'image/png'); } catch (e) { res(null); } }; im.onerror = () => res(null); im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; }); }
/** The KMZ as its parts in order ({ parts, size, pics, miss }: new Blob(parts)): doc.kml packed, then the pins' pictures, then ((beta 7.57,
    Globe photos) the photos of the descriptions, in files/ under their names, as they were kept: a part of the zip is then the kept photo itself). */
async function kmzParts() {
  const files = [], seen = new Set(), sub = gSub(KMZ_ROOT); let ok = true;
  const px = KMZ_PX = await kmzPics(sub, iconFiles(sub));
  for (const it of sub) { if (it.type !== 'pin' || (it.ic && px.names.has(it.ic))) continue; const name = C.kmlIconFile(it); if (seen.has(name)) continue; seen.add(name); const png = await svgPng(pinSvg(it.icon, it.color, 64), 64); if (!png) { ok = false; break; } files.push({ name, data: png, pack: false }); } // ((beta 7.57) a pin with its own icon kept: that one, not the Globe's)
  const z = await C.zipPack([{ name: 'doc.kml', pieces: C.kmlPieces(G.items, kmlOpt(ok)) }, ...(ok ? files : []), ...px.files]); z.pics = px.photos; z.icons = px.icons; z.miss = px.miss; return z;
}
function kmzWire() {
  $('ggKmzSave').addEventListener('click', async () => {
    const S0 = $('ggKmzSay'), r = KMZ_ROOT && gi(KMZ_ROOT), base = r ? C.fileSafe(r.name) : C.fileSafe(`G-eSAA table-top plan ${new Date().toISOString().slice(0, 10)}`), big = gSub(KMZ_ROOT).length > KMZ_SHOW; S0.textContent = 'Making the KMZ…';
    let zip; try { zip = await kmzParts(); } catch (e) { S0.textContent = e && e.message === 'toobig' ? 'This plan is too large for one KMZ (a KMZ holds up to 4 GB and 65,535 files, photos included). Export it folder by folder: right-click a folder, Export this folder as KMZ.' : big ? 'The KMZ could not be made here.' : 'The KMZ could not be made here. Copy the KML instead.'; return; }
    const kb = Math.max(1, Math.round(zip.size / 1024));
    try { A.saveBlob(new Blob(zip.parts, { type: 'application/vnd.google-earth.kmz' }), `${base}.kmz`); S0.textContent = `${base}.kmz saved (${kb >= 10240 ? `${(kb / 1024).toFixed(1)} MB` : `${kb.toLocaleString('en')} KB`}${zip.pics ? `, with ${zip.pics.toLocaleString('en')} photo${zip.pics === 1 ? '' : 's'}` : ''}${zip.icons ? `${zip.pics ? ' and' : ', with'} ${zip.icons.toLocaleString('en')} icon${zip.icons === 1 ? '' : 's'} of the pins' own` : ''}). Open it in Google Earth.`; log('globe.export', { kb, n: gSub(KMZ_ROOT).length, one: r ? r.type : '', pics: zip.pics || 0, icons: zip.icons || 0, picsGone: zip.miss || 0 }); }
    catch (e) { S0.textContent = big ? 'This browser did not save the file.' : 'This browser did not save the file. Copy the KML instead.'; }
  });
  $('ggKmzCopy').addEventListener('click', () => { const t = $('ggKmzText'); const done = () => { $('ggKmzSay').textContent = 'The KML is copied.'; }; try { navigator.clipboard.writeText(t.value).then(done).catch(() => { t.focus(); t.select(); $('ggKmzSay').textContent = `Copying is not allowed here: the text is selected, press ${isMac ? 'Cmd' : 'Ctrl'}+C.`; }); } catch (e) { t.focus(); t.select(); $('ggKmzSay').textContent = `The text is selected: press ${isMac ? 'Cmd' : 'Ctrl'}+C.`; } });
  $('ggKmzClose').addEventListener('click', () => { $('ggKmz').hidden = true; });
}

/* ================= Import: a KMZ or KML (folders, pins, paths, polygons, their looks and data), or a CSV of places (one pin a row) =================
   (beta 7.53) No limit on the file's size or on how many items it holds (the owner, 11 Dec: "import error limit to 30mb. can you remove this limit? i
   am dealing with a large number of data"): the file is read piece by piece, never held whole, with a count that goes up and a Cancel. */
let IMP = null, impInto, IMPR = null, impBak = false; // what a file gave, shown in the box until Import or Cancel; the folder the menu asked for; a file being read: { stop }; ((beta 7.57, C7) a backup was asked for (Restore))
function impPick(into, bak) { if (!shown()) return; menuClose(); impInto = into; impBak = !!bak; const f = $('ggFile'); f.value = ''; f.click(); }
const IMP_ERR = { notzip: 'This file is not a KMZ (a KMZ is a zip with a KML inside).', nokml: 'There is no KML inside this KMZ.', password: 'This KMZ is locked with a password.', packing: 'This KMZ is packed in a way the app cannot open.', nounpack: 'This browser cannot open a packed KMZ. Save it as KML in Google Earth, or use a current Chrome, Edge, Firefox or Safari.' };
const streamOf = (b) => (b.stream ? b.stream() : new Response(b).body);
async function impRead(file, into) {
  const name = String(file.name || 'file').slice(0, 120), base = name.replace(/\.[^.]+$/, '') || 'Import', ext = (/\.([^.]+)$/.exec(name) || ['', ''])[1].toLowerCase();
  if (IMPR) IMPR.stop = true; const R = IMPR = { stop: false }; if (D) drawCancel(true); IMP = null;
  const S0 = $('ggImpSum'), fail = (t) => { if (IMPR === R) { IMPR = null; impShow({ file: name, error: t }); } };
  $('ggImpT').textContent = `Import · ${name}`; $('ggImpMore').textContent = ''; $('ggImpIntoF').hidden = true; $('ggImpYes').hidden = true; $('ggImpNo').textContent = 'Cancel'; S0.textContent = 'Reading the file…'; $('ggImp').hidden = false; $('ggImpNo').focus();
  const mb = (b) => (b < 10485760 ? (b / 1048576).toFixed(1) : Math.round(b / 1048576).toLocaleString('en')); let read = 0, count = () => 0, shownAt = 0;
  // at each piece: the count on the box, and a moment for the page (the box is drawn, Cancel can be clicked)
  const o = { stop: () => R.stop, tick: async (n) => { read += n; const now = performance.now(); if (now - shownAt < 150) return; shownAt = now; S0.textContent = `Reading… ${count().toLocaleString('en')} items so far · ${mb(read)} MB read`; await new Promise((r) => setTimeout(r)); } };
  const known = ICONS.map((x) => x.id);
  try {
    let head; try { head = new Uint8Array(await file.slice(0, 200).arrayBuffer()); } catch (e) { fail('The file could not be read.'); return; }
    if (impBak && !(head.length > 3 && head[0] === 0x50 && head[1] === 0x4b)) { impBak = false; fail(BAK_NOT); return; } // ((beta 7.57, C7) Restore was asked for: a file that is no ZIP is no backup)
    if ((head.length > 3 && head[0] === 0x50 && head[1] === 0x4b) || ext === 'kmz') {
      const items = [], dirs = []; let skipped = 0, title = '', cur = null, ci = -1, cn = '';
      const shut = () => { if (!cur) return; const r = cur.end(); cur = null; skipped += r.skipped; if (!ci) title = r.name; // (a second KML in the KMZ: a folder with that file's name)
        if (ci && r.items.length) { const fid = `f${ci}_top`; items.push({ id: fid, type: 'folder', name: cn.replace(/^.*\//, '').replace(/\.kml$/i, ''), parent: null, open: false, vis: true }); for (const x of r.items) if (x.parent == null) x.parent = fid; }
        for (const x of r.items) items.push(x); };
      count = () => items.length + (cur ? cur.count() : 0);
      const dir = await C.zipDir(file);
      if (impBak || dir.some((e) => e.name === C.BAK_HEAD)) { IMPR = null; $('ggImp').hidden = true; impBak = false; await bakRestore(file, 'globe', dir); return; } // ((beta 7.57, C7) a backup of the Globe (its own, or a project's made on a computer): restored)
      await C.kmzEach(file, (kn, i) => { shut(); ci = i; cn = kn; dirs[i] = kn.replace(/[^/]*$/, ''); cur = C.kmlReader({ icons: known, pre: `f${i}_`, descMax: DESC_MAX }); return cur; }, { ...o, dir }); shut();
      if (IMPR !== R) return; IMPR = null;
      // (beta 7.57, Globe photos) what the items ask of the KMZ itself (the photos of their descriptions): looked up in its list now, read when Import is pressed
      const baseOf = (x) => dirs[+(/^f(\d+)_/.exec(x.id) || [0, 0])[1]] || '';
      impShow({ file: name, kind: 'KMZ', title: title || base, items, skipped, into, src: file, baseOf, pics: C.picPlan(items, dir, { max: PIC.max, baseOf }) });
    } else if (ext === 'kml' || /^\s*<(\?xml|kml)/i.test(new TextDecoder().decode(head))) {
      const run = async (enc, fatal) => { const rd = C.kmlReader({ icons: known, descMax: DESC_MAX }); count = () => rd.count(); read = 0; await C.textPump(streamOf(file), rd, { ...o, enc, fatal }); return rd.end(); };
      let r; try { r = await run('utf-8', true); } catch (e) { if (!(e instanceof TypeError)) throw e; r = await run('windows-1252', false); } // (not UTF-8: read as the Windows text it then mostly is)
      if (IMPR !== R) return; IMPR = null; impShow({ file: name, kind: 'KML', title: r.name || base, items: r.items, skipped: r.skipped, into, pics: C.picPlan(r.items, null, {}) }); // (a KML alone carries no pictures: the ones it asks for are counted and said)
    } else {
      const run = async (enc, fatal) => { const rd = C.csvReader(); count = () => rd.count(); read = 0; await C.textPump(streamOf(file), rd, { ...o, enc, fatal }); return rd.end(); };
      let r; try { r = await run('utf-8', true); } catch (e) { if (!(e instanceof TypeError)) throw e; r = await run('windows-1252', false); }
      if (IMPR !== R) return;
      if (r.error === 'empty') { fail('This file is empty.'); return; }
      if (r.error) { fail(`No latitude and longitude columns were found. The first row must name them, for example: name, lat, long. This file's first row: ${r.first && r.first.length ? r.first.join(', ') : '(nothing)'}.`); return; }
      const items = new Array(r.pins.length); for (let i = 0; i < items.length; i++) { const q = r.pins[i]; items[i] = { id: `c${i}`, type: 'pin', parent: null, name: q.name, lat: q.lat, lon: q.lon, ...G.last.pin, data: q.data }; }
      IMPR = null; impShow({ file: name, kind: 'CSV', title: base, items, skipped: r.skipped, cols: r.cols, head: r.head, into });
    }
  } catch (e) {
    if (IMPR !== R) return; // (another file was picked meanwhile, or Cancel)
    if (R.stop || (e && e.message === 'stopped')) { IMPR = null; $('ggImp').hidden = true; return; }
    fail(IMP_ERR[e && e.message] || 'The file could not be read: it is not a KMZ, a KML or a CSV the Globe understands.');
  }
}
/** (beta 7.85) A KMZ or KML opened with the app itself: read and imported at once, its place on the map shown. True: it is in Map Layers. (A backup of the Globe asks, as its Restore does; a file that cannot be read says why.) */
async function openFile(file) {
  if (!ready || !desk()) return false; stepWas = null; if (capView()) viewSet(false); try { await GG.loaded; } catch (e) { /* an empty plan */ }
  impBak = false; const n0 = G.items.length; await impRead(file, null); if (!IMP || IMP.error || !IMP.items) return false; await impDo(); return G.items.length > n0;
}
/** (beta 7.57, Globe import) What the Import cuts of a file's items (C14: never without a word): names over 200 characters, descriptions
    over DESC_MAX (cutD: the reader cut it), more than 200 fields of extended data (cutR: the reader kept the first 200), a field's name over
    200 or its value over 2,000 characters (gClean cuts them). Returns { name, desc, rows, field }, each { n: how many, L: the first 3 names }. */
function impCuts(o) {
  const c = { name: { n: 0, L: [] }, desc: { n: 0, L: [] }, rows: { n: 0, L: [] }, field: { n: 0, L: [] } }, put = (k, nm) => { const x = c[k]; x.n++; if (x.L.length < 3) x.L.push(nm); };
  if (String(o.title || '').length > 200) put('name', String(o.title));
  for (const x of o.items || []) {
    const nm = String(x.name == null ? '' : x.name), d = Array.isArray(x.data) ? x.data : null;
    if (nm.length > 200) put('name', nm);
    if (x.cutD || String(x.desc == null ? '' : x.desc).length > DESC_KEEP) put('desc', nm);
    if (x.cutR || (d && d.length > 200)) put('rows', nm);
    if (d) for (let i = 0, m = Math.min(d.length, 200); i < m; i++) { const r = d[i] || {}; if (String(r.k == null ? '' : r.k).length > 200 || String(r.v == null ? '' : r.v).length > 2000) { put('field', nm); break; } }
  }
  return c;
}
function impShow(o) {
  if (D) drawCancel(true); IMP = o; const S0 = $('ggImpSum'), M = $('ggImpMore'), n = (k, w) => `${k.toLocaleString('en')} ${w}${k === 1 ? '' : 's'}`;
  $('ggImpT').textContent = `Import · ${o.file}`; M.textContent = '';
  const c = { folder: 0, pin: 0, line: 0, poly: 0 }; for (const x of o.items || []) if (c[x.type] != null) c[x.type]++; const made = c.pin + c.line + c.poly, any = !o.error && made > 0;
  const add = (t) => { const d = document.createElement('div'); d.textContent = t; M.appendChild(d); };
  if (o.error) S0.textContent = o.error;
  else if (!any) S0.textContent = o.kind === 'CSV' ? 'No row of this file has a latitude and a longitude.' : 'No pins, paths or polygons were found in this file.';
  else {
    S0.textContent = `${[c.pin && n(c.pin, 'pin'), c.line && n(c.line, 'path'), c.poly && n(c.poly, 'polygon')].filter(Boolean).join(', ')}${c.folder ? `, in ${n(c.folder, 'folder')}` : ''}.`;
    if (o.kind === 'CSV') add(o.head ? `Name: the column “${o.cols.name || '(none)'}”. Place: ${o.cols.ll ? `“${o.cols.ll}”` : `“${o.cols.lat}” and “${o.cols.lon}”`}. The other columns become each pin's extended data.` : 'No row of column names: the two number columns are taken as latitude, longitude.');
    if (made > 20000) add('A large plan: zoomed out, the map shows a part of the pins and the names there is room for. Zoom in and the others show.');
    if (made > 500000) add('A very large plan: if this computer runs short of memory, import it in parts (in Google Earth, save one folder at a time).');
  }
  const P = !o.error && any ? o.pics : null;
  if (P) { // (beta 7.57, Globe photos) what is kept of the file's pictures, and what is left out: counted and named, never dropped without a word
    const pn = (k) => n(k, 'picture'), nm = (L) => `${L.slice(0, 3).map((x) => String(x).replace(/^.*\//, '').slice(0, 60)).join(', ')}${L.length > 3 ? ', …' : ''}`;
    if (P.photos) add(`${pn(P.photos)} of this file ${P.photos === 1 ? 'is' : 'are'} kept with the plan (the photos the descriptions show).`);
    if (P.big.length) add(`${pn(P.big.length)} left out: larger than ${sizeText(PIC.max)} (${nm(P.big)}).`);
    if (P.odd.length) add(`${n(P.odd.length, 'file')} left out: not a JPEG, PNG, GIF or WebP picture (${nm(P.odd)}).`);
    if (P.miss.length) add(o.kind === 'KML' ? `${pn(P.miss.length)} not shown: a KML alone holds no pictures (they are in the KMZ it came from). ${P.miss.length === 1 ? 'It shows' : 'Each shows'} as [picture].` : `${pn(P.miss.length)} not in this file (${nm(P.miss)}): ${P.miss.length === 1 ? 'it shows' : 'each shows'} as [picture].`);
    const each = (k) => (k === 1 ? 'it shows' : 'each shows'); // ((beta 7.57, Globe import) the pictures that are no file of the zip: said too)
    if (P.web) add(`${pn(P.web)} on the internet: not loaded (nothing is fetched); ${each(P.web)} as a link.`);
    if (P.out) add(`${P.out === 1 ? '1 picture that is not a file' : `${pn(P.out)} that are not files`} of ${o.kind === 'KMZ' ? 'this' : 'a'} KMZ (written into its text, or on a computer\u2019s disk): ${each(P.out)} as [picture].`);
    const I = P.ic, ni = (k) => n(k, 'icon'), pin = ' The Globe\u2019s own pin is drawn instead.'; // ((beta 7.57, Globe icons) the pins' own icons: kept, or why not)
    if (I && I.n) add(`${ni(I.n)} of this file ${I.n === 1 ? 'is' : 'are'} kept with the plan (the pins\u2019 own).`);
    if (I && I.big.length) add(`${ni(I.big.length)} left out: larger than ${sizeText(PIC.max)} (${nm(I.big)}).${pin}`);
    if (I && I.odd.length) add(`${ni(I.odd.length)} left out: not a JPEG, PNG, GIF or WebP picture (${nm(I.odd)}).${pin}`);
    if (I && I.miss.length) add(o.kind === 'KML' ? `${ni(I.miss.length)} not shown: a KML alone holds no pictures (they are in the KMZ it came from).${pin}` : `${ni(I.miss.length)} not in this file (${nm(I.miss)}).${pin}`);
    if (I && I.web) add(`${n(I.web, 'pin')} with an icon on the internet: not loaded (nothing is fetched).${pin}`);
  }
  if (any) { // ((beta 7.57, Globe import) what is cut of the items, counted and named (the first 3), before Import is pressed)
    const cu = o.cut = impCuts(o), nmI = (x) => `${x.L.map((t) => { t = t.replace(/\s+/g, ' ').trim(); return t.length > 60 ? `${t.slice(0, 57).trimEnd()}\u2026` : t; }).join(', ')}${x.n > x.L.length ? ', \u2026' : ''}`;
    if (cu.name.n) add(`${n(cu.name.n, 'name')} cut to 200 characters (${nmI(cu.name)}).`);
    if (cu.desc.n) add(`${n(cu.desc.n, 'description')} cut at ${DESC_MAX.toLocaleString('en')} characters (${nmI(cu.desc)}).`);
    if (cu.rows.n) add(`${n(cu.rows.n, 'item')} with more than 200 fields of extended data: the first 200 kept (${nmI(cu.rows)}).`);
    if (cu.field.n) add(`${n(cu.field.n, 'item')} with a field name over 200 or a value over 2,000 characters: cut there (${nmI(cu.field)}).`);
  }
  if (!o.error && o.skipped) add(o.kind === 'CSV' ? `${n(o.skipped, 'row')} left out: no latitude and longitude.` : `${n(o.skipped, 'item')} left out: kinds the Globe does not draw (photos, overlays, tracks, links).`);
  const sel = $('ggImpInto'); sel.textContent = '';
  const opt = (v, t) => { const e = document.createElement('option'); e.value = v; e.textContent = t; sel.appendChild(e); }; opt('~tmp', `${TMP_NAME} (this session only, not saved)`); opt('~my', `${MY_NAME} (saved)`); opt('', '(the top of the list, saved)'); const t0 = tmpIds(), my0 = kids(null).find((x) => x.my); for (const f of G.items) if (f.type === 'folder' && !t0.has(f.id) && f !== my0) opt(f.id, gPath(f) ? `${gPath(f)} › ${f.name}` : f.name);
  sel.value = o.into && gi(o.into) && !inTmp(gi(o.into)) ? o.into : '~tmp'; // ((beta 7.86) every import: the Temporary folder, unless a folder was asked for by its menu)
  $('ggImpIntoF').hidden = !any; $('ggImpYes').hidden = !any; $('ggImpNo').textContent = any ? 'Cancel' : 'Close'; $('ggImp').hidden = false; (any ? $('ggImpYes') : $('ggImpNo')).focus();
}
/** (beta 7.57, Globe photos) The pictures a KMZ's items ask for, taken out of it one after the other and kept (each once, under its hash): read
    whole only up to the limit, a picture by its first bytes, never held together. Returns { got: the zip's file → its hash, fresh: the hashes
    kept by this import (not there before), big, odd, bad: how many were left out (over the limit once unpacked; not a picture by its first
    bytes; not readable, or not kept by the browser) }, or null when it was stopped (Cancel): what it had kept is then taken away again. */
async function picsKeep(o, R) {
  const P = o.pics, S0 = $('ggImpSum'), got = new Map(), fresh = new Set(), out = { got, fresh, big: 0, odd: 0, bad: 0 }; let i = 0, shownAt = 0, full = false;
  PIC.hold++; try { // ((beta 7.57) no picture is deleted while these are kept)
  for (const en of P.want) {
    if (IMPR !== R || R.stop) break; i++;
    const now = performance.now(); if (now - shownAt > 150) { shownAt = now; S0.textContent = `Keeping the pictures… ${i.toLocaleString('en')} of ${P.want.length.toLocaleString('en')}`; await new Promise((r) => setTimeout(r)); }
    if (full) { out.bad++; continue; }
    let u8 = null; try { u8 = await C.zipRead(o.src, en, PIC.max); } catch (e) { out.bad++; continue; }
    if (!u8) { out.big++; continue; } const t = C.picType(u8); if (!t) { out.odd++; continue; }
    const h = await C.picHash(u8);
    try { if (!(await picHas(h))) { await picPut(h, { b: new Blob([u8], { type: t }), t, n: String(en.name).replace(/^.*[\\/]/, '').slice(0, 200), s: u8.length, c: C.crc32(u8), at: Date.now() }); fresh.add(h); } }
    catch (e) { full = true; out.bad++; continue; } // (the browser keeps no more: the rest are left out, and said)
    got.set(en.name, h);
  }
  if (IMPR !== R || R.stop) { if (fresh.size) picDel([...fresh]).catch(() => {}); return null; }
  return out;
  } finally { PIC.hold--; }
}
async function impDo() {
  const o = IMP; IMP = null; if (!o || o.error || !o.items) { $('ggImp').hidden = true; return; }
  const iv = $('ggImpInto').value, tmp = iv === '~tmp', into = tmp ? tmpMake().id : iv === '~my' ? myPlaces().id : iv && gi(iv) ? iv : null, ids = new Map(); let made = 0, a0 = 90, a1 = -90, b0 = 180, b1 = -180, K = null;
  if (o.pics && o.pics.want.length && o.src) { // the file's pictures first: an item is put in the Layers once the pictures it shows are kept
    const R = IMPR = { stop: false }; $('ggImpYes').hidden = true; $('ggImpIntoF').hidden = true; $('ggImpMore').textContent = ''; $('ggImpNo').textContent = 'Cancel';
    try { K = await picsKeep(o, R); } catch (e) { K = { got: new Map(), fresh: new Set(), big: 0, odd: 0, bad: o.pics.want.length }; }
    if (!K) { if (IMPR === R) IMPR = null; $('ggImp').hidden = true; tmpDrop(); return; } // (Cancel: nothing is imported)
    IMPR = null;
  }
  $('ggImp').hidden = true;
  // a picture's src: the Globe's key for the file it means, once that file is kept; left as it is written otherwise ([picture]). A src that a
  // file itself wrote in the form of the Globe's key is no key: it could name a picture that never came from this file.
  const OWN = /^\s*gimg:/i, fix = (raw) => (src) => { if (OWN.test(src)) return `x-${src.trim()}`; if (!K) return null; const en = o.pics.find(src, o.baseOf ? o.baseOf(raw) : ''), h = en && K.got.get(en.name); return h ? C.picKey(h) : null; };
  const used = new Set(); let long = 0, icons = 0;
  const top = gAdd({ type: 'folder', name: String(o.title || 'Import').slice(0, 200), parent: into, open: true }), see = (lat, lon) => { if (lat < a0) a0 = lat; if (lat > a1) a1 = lat; if (lon < b0) b0 = lon; if (lon > b1) b1 = lon; };
  for (const raw of o.items) { const k = gClean(raw); if (!k) continue; k.parent = raw.parent != null && ids.has(raw.parent) ? ids.get(raw.parent) : top.id; k.id = `g${++G.seq}`;
    if (k.desc.length > 9 && k.desc.search(/<img\b/i) >= 0) { const d = C.imgMap(k.desc, fix(raw)); if (d.length <= DESC_KEEP) k.desc = d; else { k.desc = C.imgMap(k.desc, (src) => (OWN.test(src) ? '' : null)); long++; } // (a description too long to name its pictures by their keys: it stays whole, they stay [picture])
      if (K) for (const src of C.imgSrcs(k.desc)) { const h = C.picOf(src); if (h) used.add(h); } }
    if (raw.ih && K && k.type === 'pin') { const en = o.pics.find(raw.ih, o.baseOf ? o.baseOf(raw) : ''), h = en && K.got.get(en.name); if (h) { k.ic = h; used.add(h); icons++; } } // ((beta 7.57, Globe icons) its own icon, kept)
    G.items.push(k); mark(k); ids.set(raw.id, k.id);
    if (k.type !== 'folder') made++; if (k.type === 'pin') see(k.lat, k.lon); else if (k.pts) for (const q of k.pts) see(q[0], q[1]); }
  G.ix = null; if (G.ord) dOrd = true;
  { const c = { folder: 0, pin: 0, line: 0, poly: 0 }; for (const x of G.items) c[x.type]++; for (const t of Object.keys(c)) G.n[t] = Math.max(G.n[t], c[t]); }
  openF(into); G.sel = top.id; G.multi.clear(); layOpen(); gDraw(); layRender();
  if (a1 >= a0) map.fitBounds(L.latLngBounds([[a0, b0], [a1, b1]]).pad(0.15), { maxZoom: 17, animate: false });
  if (K) { const idle = [...K.fresh].filter((h) => !used.has(h)); if (idle.length) picDel(idle).catch(() => {}); for (const [h, s] of ICN) if (s.bad) ICN.delete(h); } // (kept for a description that then could not name it: not left behind) (an icon not found before may be here now)
  const n = (k, w) => `${k.toLocaleString('en')} ${w}${k === 1 ? '' : 's'}`, left = K ? [K.big && `${n(K.big, 'picture')} larger than ${sizeText(PIC.max)}`, K.odd && `${n(K.odd, 'file')} not a picture by ${K.odd === 1 ? 'its' : 'their'} first bytes`, K.bad && `${n(K.bad, 'picture')} that could not be read or kept`, long && `the pictures of ${n(long, 'description')} too long for them`].filter(Boolean) : [];
  const cu = o.cut || impCuts(o), its = (k) => `${n(k, 'item')}${k === 1 ? "'s" : "'"}`; // ((beta 7.57, Globe import) what was cut, and the pictures not in the file: said at the end too)
  const cut = [cu.name.n && n(cu.name.n, 'name'), cu.desc.n && n(cu.desc.n, 'description'), cu.rows.n && `${its(cu.rows.n)} extended data`, cu.field.n && `${its(cu.field.n)} fields`].filter(Boolean);
  const away = o.pics ? o.pics.miss.length + (o.pics.web || 0) + (o.pics.out || 0) : 0;
  say(`${made.toLocaleString('en')} item${made === 1 ? '' : 's'} imported into “${top.name}”${used.size ? `, with ${n(used.size, 'picture')}` : ''}.${tmp ? ' It is in Temporary: gone when the app closes. Keep makes it permanent.' : ''}${left.length ? ` Left out: ${left.join('; ')}.` : ''}${cut.length ? ` Cut: ${cut.join(', ')}.` : ''}${away ? ` Not shown: ${n(away, 'picture')} not in the file.` : ''}`, left.length || cut.length || away ? 8000 : tmp ? 6000 : 3600, `Globe: ${made} items imported`);
  log('globe.import', { kind: o.kind, n: made, tmp: tmp ? 1 : 0, skipped: o.skipped || 0, cutName: cu.name.n, cutDesc: cu.desc.n, cutRows: cu.rows.n, cutField: cu.field.n, ...(o.pics ? { pics: used.size, picsNotIn: o.pics.miss.length, picsWeb: o.pics.web || 0, picsOut: o.pics.out || 0, picsBig: o.pics.big.length + (K ? K.big : 0), picsOdd: o.pics.odd.length + (K ? K.odd : 0), picsBad: K ? K.bad : 0, icons, icMiss: o.pics.ic ? o.pics.ic.miss.length : 0, icBig: o.pics.ic ? o.pics.ic.big.length : 0, icOdd: o.pics.ic ? o.pics.ic.odd.length : 0, icWeb: o.pics.ic ? o.pics.ic.web : 0 } : {}) });
}
function impWire() {
  $('ggFile').addEventListener('change', () => { const f = $('ggFile').files && $('ggFile').files[0]; if (f) impRead(f, impInto); });
  $('ggImpYes').addEventListener('click', () => { impDo().catch(() => { IMPR = null; $('ggImp').hidden = true; say('The import did not finish: the file could not be read to its end.', 5200); }); });
  $('ggImpNo').addEventListener('click', () => { IMP = null; if (IMPR) { IMPR.stop = true; IMPR = null; } $('ggImp').hidden = true; });
  $('ggView').addEventListener('click', viewShut); // (a picture shown larger: a click anywhere closes it)
}

/* ================= the Globe's backup and restore (beta 7.57, C7) =================
   The scan of 14 Dec (C7): the plan lived in this browser only, in no backup. Now there is one: the Layers, a right-click on their empty part,
   Back up the Globe: one ZIP with the items as they are (folders, order, looks, ids) and the pictures kept with the plan (the photos and the
   pins' own icons of part A), each once. On a computer, the project's own backup (Export › Back up the project) carries the same files
   (globe/…), so the app's backup holds the Globe too. Restore: Restore the Globe from a backup… (or Import with that file), or Restore a
   backup… of a project, on a computer. Onto an empty Globe it is put back as it was; onto a plan it asks: Keep both (the backup's plan in a
   folder of its own, at the end of the Layers), Replace (the plan now goes; its pictures too, once no item uses them), or Cancel. A backup the
   same as the plan asks nothing. Written piece by piece (a picture is put in as it is kept, never read again for it) and read piece by piece:
   no limit but the ZIP's own (4 GB, 65,535 files), said when it is met. A picture comes back only under its own hash (its bytes are checked).
   A phone or a tablet: nothing of it (their backups are as before). The log: counts only. */
const BAK_NOT = 'This file is not a backup of the Globe. A backup is the ZIP that “Back up the Globe” makes, or a project’s backup made on a computer.';
const BAK_BIG = 'The Globe’s plan is too large for one backup (a ZIP holds up to 4 GB and 65,535 files, photos included). Export it as KMZ, folder by folder, to keep it.';
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const u8Of = (t) => new TextEncoder().encode(t);
const nPic = (k) => `${k.toLocaleString('en')} picture${k === 1 ? '' : 's'}`;
/** A part of the plan as it is written into a backup: 1,000 items from the i-th on, each as gClean gives it (the same item, the same text,
    however it was made: a folder made here has its fields in another order than one read back). */
const bakText = (i, K) => JSON.stringify(K.slice(i, i + C.BAK_PART).map(gClean)); // (K: keptL(): the Temporary folder is in no backup)
/** The plan as it is written into a backup: its parts, in the order of the Layers, each as bytes with its CRC-32. */
function bakParts() { const out = [], K = keptL(); for (let i = 0; i < K.length; i += C.BAK_PART) { const u8 = u8Of(bakText(i, K)); out.push({ u8, crc: C.crc32(u8) }); } return out; }
/** The plan is the same as a backup's (the CRC-32 of each of its parts). */
function bakSame(sums) { const K = keptL(); if (sums.length !== Math.ceil(K.length / C.BAK_PART)) return false; for (let i = 0; i < sums.length; i++) if (C.crc32(u8Of(bakText(i * C.BAK_PART, K))) !== sums[i]) return false; return true; }
/** The Globe's files for a backup: { files (for zipPack), n, pics, lost: pictures the plan names that this computer no longer has }; null
    on a phone or a tablet, before the plan was read, or when the Layers are empty. */
async function bakFiles() {
  if (!ready || !desk()) return null; try { await GG.loaded; } catch (e) { return null; } if (!G.loaded || !keptL().length) return null;
  gSaveNow(); const parts = bakParts(), hs = new Set(), K0 = keptL(); for (const it of K0) picsOf(it, hs);
  const files = [], pics = []; let lost = 0;
  for (const h of [...hs].sort()) { const r = await picGet(h); if (!r) { lost++; continue; } const f = C.bakPic(h, r.t); pics.push({ h, f, t: r.t, n: r.n || '', s: r.b.size, c: r.c }); files.push({ name: f, blob: r.b, crc: r.c }); }
  const head = C.bakHead({ made: new Date().toISOString(), n: K0.length, sums: parts.map((p) => p.crc), seq: G.seq, cnt: G.n, last: G.last, pics, off: !!G.off });
  return { files: [{ name: C.BAK_HEAD, data: JSON.stringify(head) }, ...parts.map((p, i) => ({ name: C.bakPart(i), data: p.u8 })), ...files], n: K0.length, pics: pics.length, lost };
}
/** Back up the Globe: a ZIP of its own, saved where the browser saves. */
async function bakSave() {
  menuClose(); const b = await bakFiles(); if (!b) { say('The Globe has nothing to back up: its Layers are empty.', 4200); return; }
  let z; try { z = await C.zipPack(b.files); } catch (e) { if (e && e.message === 'toobig') { say(BAK_BIG, 9000, 'Globe: the backup is too large'); log('globe.backup', { n: b.n, pics: b.pics, big: 1 }); return; } throw e; }
  A.saveBlob(new Blob(z.parts, { type: 'application/zip' }), `Globe_BACKUP_${ymd(new Date())}.zip`);
  say(`Globe backup saved: ${nIt(b.n)}${b.pics ? `, ${nPic(b.pics)}` : ''} (${sizeText(z.size)}).${b.lost ? ` ${nPic(b.lost)} the plan names ${b.lost === 1 ? 'is' : 'are'} no longer on this computer: ${b.lost === 1 ? 'it shows' : 'they show'} as [picture].` : ''}`, b.lost ? 8000 : 4200, 'Globe: backup saved');
  log('globe.backup', { n: b.n, pics: b.pics, lost: b.lost, mb: +(z.size / 1048576).toFixed(1) });
}
/** (C7) The project's backup made on a computer: its files and the Globe's in one ZIP (the project's stored as the app stores them). null: no
    Globe to add (a phone, an empty plan), or it could not be added (said): the app then makes its backup as before. */
async function backupWith(files) {
  let b = null; try { b = await bakFiles(); } catch (e) { b = null; } if (!b) return null;
  try { const z = await C.zipPack([...files.map((f) => ({ ...f, pack: false })), ...b.files]); log('globe.backup', { n: b.n, pics: b.pics, lost: b.lost, project: 1 }); return new Blob(z.parts, { type: 'application/zip' }); }
  catch (e) { say(e && e.message === 'toobig' ? `The project’s backup was made without the Globe’s plan. ${BAK_BIG}` : 'The project’s backup was made without the Globe’s plan: it could not be added.', 9000, 'Globe: not in the backup'); return null; }
}
/** (C7) What a file holds of the Globe, on a computer: 'only' (a backup of the Globe), 'with' (a project's backup that holds it too), '' (none). */
async function restoreKind(f) {
  if (!ready || !desk() || !f) return '';
  try { const dir = await C.zipDir(f); if (!dir.some((e) => e.name === C.BAK_HEAD)) return ''; return dir.some((e) => e.name === 'points.json' || e.name === 'polecam/points.json') ? 'with' : 'only'; } catch (e) { return ''; }
}
/** The items of a backup, checked as the kept plan is when it is read: each made whole by gClean, an id of the Globe's once (bad: how many
    were not), a folder for each parent, no folder inside itself. */
function bakList(raw) {
  const items = [], by = new Map(); let bad = 0, max = 0;
  for (const x of raw) { const k = gClean(x); if (!k || !/^g\d{1,9}$/.test(k.id) || by.has(k.id)) { bad++; continue; } items.push(k); by.set(k.id, k); if (idNo(k) > max) max = idNo(k); }
  for (const it of items) { const f = it.parent && by.get(it.parent); if (it.parent && (!f || f.type !== 'folder')) it.parent = null; }
  for (const it of items) { const seen = new Set([it.id]); for (let x = it; x.parent; x = by.get(x.parent)) { if (seen.has(x.parent)) { x.parent = null; break; } seen.add(x.parent); } }
  return { items, bad, max };
}
/** The looks used last, from a backup: each checked as an item's would be. */
const lastOf = (ol) => { const last = LAST0(); ol = ol && typeof ol === 'object' ? ol : {}; for (const t of ['pin', 'line', 'poly']) { const k = gClean({ ...last[t], ...(ol[t] && typeof ol[t] === 'object' ? ol[t] : {}), type: t, lat: 0, lon: 0, pts: [[0, 0], [0, 1], [1, 1]] }); if (k) for (const f of Object.keys(last[t])) last[t][f] = k[f]; } return last; };
const kinds = (L) => { const c = { folder: 0, pin: 0, line: 0, poly: 0 }; for (const x of L) c[x.type]++; return c; };
/** Restore the Globe from a backup. file: a File; from: 'globe' (its own Restore, or Import) or 'project' (Restore a backup… of a project);
    dir0: the ZIP's list when it was read already. Returns true once restored (or the same already). */
async function bakRestore(file, from, dir0) {
  if (!ready || !desk() || !file) return false; try { await GG.loaded; } catch (e) { /* (not read: below) */ } if (!G.loaded) return false;
  const own = from !== 'project'; let H = null, ix = null;
  try {
    const dir = dir0 || await C.zipDir(file); ix = new Map(); for (const e of dir) if (!ix.has(e.name)) ix.set(e.name, e);
    const en = ix.get(C.BAK_HEAD); if (!en) { if (own) say(BAK_NOT, 6500, 'Globe: not a backup'); return false; }
    const u8 = await C.zipRead(file, en, 16 * 1048576); H = u8 ? C.bakRead(JSON.parse(new TextDecoder().decode(u8))) : null;
  } catch (e) { H = null; }
  if (!H) { say('The Globe’s backup in this file could not be read (or a later version of the app made it): nothing was changed.', 7000, 'Globe: the backup could not be read'); log('globe.restore', { bad: 1, from }); return false; }
  const have = G.items.length;
  if (have && have === H.n && bakSame(H.sums)) { if (own) say('The Globe’s plan is the same as in this backup: nothing to restore.', 4200); log('globe.restore', { n: H.n, same: 1, from }); return true; }
  const when = H.made ? ` (made ${new Date(H.made).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })})` : '';
  const what = `${nIt(H.n)}${H.pics.length ? ` and ${nPic(H.pics.length)} (photos and icons)` : ''}`;
  const pick = await A.ask(own ? 'Restore the Globe?' : 'This backup holds the Globe too', have
    ? `The backup${when} holds a Globe plan of ${what}. The Globe has a plan of ${nIt(have)} now.\n\nKeep both: the backup’s plan is put in a folder of its own, at the end of the Layers. Replace: the plan of now is taken away and the backup’s is put in its place.`
    : `The backup${when} holds a Globe plan of ${what}. The Globe is empty: the plan is put back as it was.`,
    have ? [{ label: 'Cancel', value: '' }, { label: 'Keep both', value: 'both', primary: true }, { label: 'Replace', value: 'replace' }] : [{ label: 'Cancel', value: '' }, { label: 'Restore', value: 'replace', primary: true }]);
  if (!pick) { log('globe.restore', { n: H.n, cancel: 1, from }); return false; }
  // read, with a count and Cancel: the items first (each part checked by its CRC-32), then the pictures they name
  if (IMPR) IMPR.stop = true; const R = IMPR = { stop: false }; IMP = null; if (D) drawCancel(true); menuClose();
  const S0 = $('ggImpSum'); $('ggImpT').textContent = 'Restore the Globe'; $('ggImpMore').textContent = ''; $('ggImpIntoF').hidden = true; $('ggImpYes').hidden = true; $('ggImpNo').textContent = 'Cancel'; S0.textContent = 'Reading the backup…'; $('ggImp').hidden = false;
  let shownAt = 0; const tick = async (t) => { const now = performance.now(); if (now - shownAt < 150) return; shownAt = now; S0.textContent = t; await new Promise((r) => setTimeout(r)); };
  const fresh = new Set(), live = () => !R.stop && IMPR === R; let raw = [], Lst = null, got = 0, miss = 0, odd = 0, full = false, bad = false;
  PIC.hold++; try { // (no picture is deleted while these are put back)
    for (let i = 0; i < H.sums.length && live(); i++) {
      const en = ix.get(C.bakPart(i)); if (!en) throw new Error('bad');
      const u8 = await C.zipRead(file, en); if (!u8 || C.crc32(u8) !== H.sums[i]) throw new Error('bad'); const a = JSON.parse(new TextDecoder().decode(u8)); if (!Array.isArray(a)) throw new Error('bad');
      for (const x of a) raw.push(x); await tick(`Reading the backup… ${raw.length.toLocaleString('en')} of ${H.n.toLocaleString('en')} items`);
    }
    if (live()) {
      Lst = bakList(raw); raw = null; const want = new Set(); for (const it of Lst.items) picsOf(it, want); const listed = new Set(); let i = 0;
      for (const p of H.pics) {
        if (!live()) break; i++; listed.add(p.h); if (!want.has(p.h)) continue; await tick(`Putting the pictures back… ${i.toLocaleString('en')} of ${H.pics.length.toLocaleString('en')}`);
        if (await picHas(p.h)) { got++; continue; } const en = ix.get(p.f); if (!en || full) { miss++; continue; }
        let u8 = null; try { u8 = await C.zipRead(file, en, PIC.max); } catch (e) { u8 = null; }
        const t = u8 && C.picType(u8); if (!t || (await C.picHash(u8)) !== p.h) { odd++; continue; } // (a picture only ever under the hash of its own bytes)
        try { await picPut(p.h, { b: new Blob([u8], { type: t }), t, n: p.n, s: u8.length, c: C.crc32(u8), at: Date.now() }); fresh.add(p.h); got++; } catch (e) { full = true; miss++; } // (the browser keeps no more: said)
      }
      for (const h of want) if (!listed.has(h) && live() && !(await picHas(h))) miss++; // (named by an item, not in the backup: it was not on the computer that made it)
    }
  } catch (e) { bad = true; } finally { PIC.hold--; }
  const ok = live() && !bad && Lst; if (IMPR === R) IMPR = null; $('ggImp').hidden = true;
  if (!ok) { if (fresh.size) picDel([...fresh]).catch(() => {}); if (bad) say('The Globe’s backup in this file could not be read to its end: nothing was changed.', 7000, 'Globe: the backup could not be read'); log('globe.restore', { n: H.n, ...(bad ? { bad: 1 } : { cancel: 1 }), from }); return false; }
  const how = have ? pick : 'replace', L0 = Lst.items, c = kinds(L0); let top = null;
  if (how === 'replace') {
    if (G.edit) edClose(); clipClear(); const t0 = tmpF(), TL = t0 ? C.copyItems(G.items, [t0.id], IX()) : null; const old = new Set(); for (const it of G.items) picsOf(it, old);
    G.items = L0; G.ix = null; G.seq = Math.max(H.seq, Lst.max); G.sel = null; G.multi.clear(); G.ord = true; G.last = lastOf(H.last); G.off = !!H.off; // ((B13) the heading's tick as backed up)
    const n = H.cnt || {}; G.n = { folder: Math.max(c.folder, numIn(n.folder, 0, 0, 1e9)), pin: Math.max(c.pin, numIn(n.pin, 0, 0, 1e9)), line: Math.max(c.line, numIn(n.line, 0, 0, 1e9)), poly: Math.max(c.poly, numIn(n.poly, 0, 0, 1e9)) };
    if (TL) { for (const k of C.pasteItems(TL, () => `g${++G.seq}`).made) { if (k.parent == null) k.tmp = true; G.items.push(k); } G.ix = null; } // ((beta 7.86) what is in the Temporary folder stays for this session)
    mark(); const now = new Set(); for (const it of G.items) picsOf(it, now); for (const h of now) old.delete(h); if (old.size) picForget([...old]); // (the pictures of the plan that went: deleted once the new list is kept, if nothing names them)
  } else {
    top = gAdd({ type: 'folder', name: `Globe backup${H.made ? ` of ${ymd(new Date(H.made))}` : ''}`, parent: null, open: true });
    for (const k of C.pasteItems(L0, () => `g${++G.seq}`).made) { if (k.parent == null) k.parent = top.id; G.items.push(k); mark(k); }
    G.ix = null; if (G.ord) dOrd = true; const all = kinds(G.items); for (const t of Object.keys(all)) G.n[t] = Math.max(G.n[t], all[t]); G.sel = top.id; G.multi.clear();
  }
  ballShut(); gDraw(); layRender(); findCompute();
  const left = [Lst.bad && `${nIt(Lst.bad)} that could not be read`, miss && `${nPic(miss)} not in the backup or not kept by the browser (shown as [picture])`, odd && `${nPic(odd)} that did not match ${odd === 1 ? 'its' : 'their'} own (left out)`].filter(Boolean);
  say(`The Globe’s plan was restored${top ? ` into the folder “${top.name}”` : ''}: ${nIt(L0.length)}${got ? `, ${nPic(got)}` : ''}.${left.length ? ` Left out: ${left.join('; ')}.` : ''}`, left.length ? 8000 : 4200, 'Globe: restored');
  log('globe.restore', { n: L0.length, pics: got, miss, odd, bad: Lst.bad, how, from });
  return true;
}

/* ================= Find: a site, an ID, a lat/long (above the Layers; Ctrl+F or Cmd+F) =================
   A lat/long: the map goes there and a temporary pin is dropped (not a record, not saved). Text: the site pins and record IDs of the open project,
   the site pins of the other projects on this computer (picking one of those asks before switching project), and the Globe's own items; exact
   matches first, then whole words, partial only when nothing better. Opening a record's form is the user's choice. Nothing typed here is logged. */
const F = { q: '', res: [], i: -1, coord: null, ring: null, pin: null, list: false };
let findG = null; // (beta 7.53) the Globe's items as Find's entries: made again only after the list changed (what is shown of one is worked out when it is shown)
function findEntries() {
  let E = []; try { E = (A.sites() || []).slice(); } catch (e) { E = []; }
  if (shown()) {
    if (!findG) { findG = []; for (const x of G.items) if (x.type !== 'folder') findG.push({ kind: 'globe', keys: [x.name], name: x.name, gid: x.id, get sub() { return `Globe ${TYPE[x.type].toLowerCase()}${gPath(x) ? ` · ${gPath(x)}` : ''}`; }, get ll() { return gAt(x); } }); }
    for (const e of findG) E.push(e);
  }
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
  F.ring = L.marker(e.ll, { pane: 'ggTopPane', interactive: false, keyboard: false, zIndexOffset: 900, icon: L.divIcon({ className: '', iconSize: [54, 54], iconAnchor: [27, 27], html: '<div class="gg-ring"></div>' }) }).addTo(fLayer);
  const Cd = $('ggCard'); Cd.className = ''; Cd.hidden = false;
  const act = e.kind === 'osite' ? `<button type="button" class="gg-b primary" data-fc="switch">Switch to ${esc(e.proj)}…</button>` : e.kind === 'globe' ? '<button type="button" class="gg-b primary" data-fc="gedit">Edit it</button>' : '<button type="button" class="gg-b primary" data-fc="form">Open its form</button>';
  Cd.innerHTML = `<div class="t"><b>◎ ${esc(e.name)}</b><button type="button" class="x" data-fc="x" aria-label="Stop marking it">✕</button></div><div class="s">${esc(e.sub)} · match ${F.i + 1} of ${F.res.length}</div><div class="row">${act}${F.res.length > 1 ? '<button type="button" class="gg-b" data-fc="next">Next match ›</button>' : ''}</div>`;
  if (e.kind === 'globe' && gi(e.gid)) { layOff(false); if (!gVis(gi(e.gid))) visSet(e.gid, true); G.sel = e.gid; G.multi.clear(); gDraw(); layRender(); }
  else if (e.kind !== 'globe' && e.kind !== 'osite' && A.showWork) A.showWork(); // (a site of the project you work on, unticked in Projects: on the map again)
  findListRender(); log('globe.find', { kind: e.kind, n: F.res.length, rank: m.rank });
}
function findCoord() {
  const c = F.coord; if (!c) return; findUnmark(); jump([c.lat, c.lon], Math.max(map.getZoom(), 18));
  F.pin = L.marker([c.lat, c.lon], { pane: 'ggTopPane', interactive: false, keyboard: false, zIndexOffset: 950, icon: L.divIcon({ className: 'gg-tpin', iconSize: [34, 44], iconAnchor: [17, 43], html: '<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 43S3 27.5 3 16.5a14 14 0 0 1 28 0C31 27.5 17 43 17 43Z" fill="#e6007e" stroke="#fff" stroke-width="2"/><path d="M17 9v15M9.5 16.5h15" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>' }) }).addTo(fLayer);
  const Cd = $('ggCard'); Cd.className = 'll'; Cd.hidden = false;
  Cd.innerHTML = `<div class="t"><b id="ggCardLL">${C.fmtLL(c.lat, c.lon)}</b><button type="button" class="x" data-fc="x" aria-label="Remove the temporary pin">✕</button></div><div class="s">A temporary pin: not a record, not saved, not on the plan.</div><div class="row"><button type="button" class="gg-b primary" data-fc="copy">Copy</button><button type="button" class="gg-b" data-fc="sv">Street View ↗</button><button type="button" class="gg-b" data-fc="toglobe">Add to Globe</button><button type="button" class="gg-b" data-fc="addpin">Add Pin here</button></div>`;
  F.list = false; findListRender(); log('globe.find', { kind: 'latlong' });
}
function findGo() { if (F.coord) findCoord(); else if (F.res.length) { F.list = false; findShow(F.i + 1); } else if (F.q) { F.list = true; findListRender(); } }
function findBack() { F.list = false; findListRender(); $('ggQ').blur(); map.getContainer().focus({ preventScroll: true }); }
function findFocus() { if (!A.pane().open) A.openPane(); $('ggFindClr').hidden = !$('ggQ').value; const q = $('ggQ'); q.focus(); q.select(); if (F.q) { F.list = true; findListRender(); } }
function findWire() {
  const q = $('ggQ'); q.title = `${isMac ? 'Cmd' : 'Ctrl'}+F: here and back. Enter: the next match. Esc: the map.`;
  let typed = 0; const now = () => { clearTimeout(typed); typed = 0; findCompute(); findUnmark(); F.list = !!F.q; findListRender(); };
  q.addEventListener('input', () => { clearTimeout(typed); if (G.items.length > 30000) typed = setTimeout(now, 220); else now(); }); // (a very large plan: looked through once the typing stops a moment)
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (typed) now(); findGo(); } });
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
    else if (k === 'toglobe' && c) { viewSet(false); const it = gAdd({ type: 'pin', name: C.fmtLL(c.lat, c.lon), parent: gTarget(), lat: c.lat, lon: c.lon, ...G.last.pin, data: [] }); openF(it.parent); findUnmark(); $('ggQ').value = ''; findCompute(); findListRender(); log('globe.add', { type: 'pin', from: 'find' }); if (globeSet(true)) edOpen(it.id, true); else { gDraw(); layRender(); } }
  });
}

/* ================= the keys =================
   Ctrl+F / Cmd+F: Find, and back to the map (not while a sheet, a box or the Drawing is open, nor while typing in another field: the browser's own
   find then). Esc: the menu, the list of matches, a drawing, the editor, rows that were cut. While drawing: Enter finishes, Backspace / Delete / Ctrl+Z undo.
   The map's own keys (W A S D and the arrows move it, + and - zoom) are the app's and stay as they are: nothing here takes them. */
function keysWire() {
  // (beta 7.57, Globe photos) Esc with a picture shown larger: that only, before anything else of the app hears the key (the app's own Esc closes a balloon: the one under the picture stays)
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && viewShut()) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('keydown', (e) => {
    if (!desk()) return;
    const k = String(e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey, q = $('ggQ');
    if (mod && !e.altKey && !e.shiftKey && k === 'f') {
      if (!A.idle()) return;                                  // a sheet, a box or the Drawing is open: the browser's own find
      if (typing(e.target) && e.target !== q) return;         // typing in another field
      e.preventDefault(); if (document.activeElement === q) findBack(); else findFocus(); return;
    }
    if (e.key === 'Escape') {
      if (DND.id) { dndEnd(); return; }
      if (!$('ggCtx').hidden) { menuClose(); return; }
      if (!$('ggImp').hidden) { $('ggImpNo').click(); return; }
      if (!$('ggKmz').hidden) { $('ggKmz').hidden = true; return; }
      if (!A.idle()) return;
      if (document.activeElement === q || F.list) { e.preventDefault(); findBack(); return; }
      if (D) { drawCancel(false); return; }
      if (G.edit) { edClose(); return; }
      if (CLIP.cut) { clipClear(); layRender(); say('The cut was let go: nothing moves.', 2200); }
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
/** (beta 7.67) The Globe's tools, in the top bar (index.html has their place, #ggBar, between the app's name and the project). */
const BAR = `${TOOL('folder', MI.folder, 'Folder')}
${TOOL('pin', MI.pin, 'Pin', ' aria-pressed="false"')}
${TOOL('line', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m5 18 4.5-9 5 5L19 6"/><circle cx="5" cy="18" r="1.8" fill="currentColor"/><circle cx="9.5" cy="9" r="1.8" fill="currentColor"/><circle cx="14.5" cy="14" r="1.8" fill="currentColor"/><circle cx="19" cy="6" r="1.8" fill="currentColor"/></svg>', 'Path', ' aria-pressed="false"')}
${TOOL('poly', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 4 20 10 17 19H7L4 10Z" fill="currentColor" fill-opacity=".18"/><circle cx="12" cy="4" r="1.6" fill="currentColor"/><circle cx="20" cy="10" r="1.6" fill="currentColor"/><circle cx="17" cy="19" r="1.6" fill="currentColor"/><circle cx="7" cy="19" r="1.6" fill="currentColor"/><circle cx="4" cy="10" r="1.6" fill="currentColor"/></svg>', 'Polygon', ' aria-pressed="false"')}
<span class="sep"></span>
${TOOL('imp', MI.imp, 'Import', ' title="Import a KMZ, KML or CSV file"')}
${TOOL('kmz', MI.exp, 'Export KMZ', ' title="Save the whole table-top plan as a KMZ"')}`;
const HTML = `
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
<div id="ggView" hidden role="dialog" aria-modal="true" aria-label="Photo"><button type="button" aria-label="Close">×</button><img alt=""></div>
<input type="file" id="ggFile" hidden accept=".kmz,.kml,.csv,.txt,application/vnd.google-earth.kmz,application/vnd.google-earth.kml+xml,text/csv">
<div class="overlay" id="ggKmz" hidden><div class="panel" role="dialog" aria-modal="true" aria-labelledby="ggKmzT"><h3 id="ggKmzT">Export KMZ</h3><p id="ggKmzSum"></p><div class="gg-row"><button type="button" class="btn small primary" id="ggKmzSave">Save the KMZ</button><button type="button" class="btn small" id="ggKmzCopy">Copy the KML</button><span style="flex:1"></span><button type="button" class="btn small" id="ggKmzClose">Close</button></div><span id="ggKmzSay" role="status"></span><label class="gg-field" id="ggKmzTextF" for="ggKmzText">doc.kml, the file inside the KMZ<textarea id="ggKmzText" readonly spellcheck="false"></textarea></label></div></div>`;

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
  if (!on || cv) { if (D) drawCancel(true); edClose(); menuClose(); viewShut(); if (!on) findUnmark(); }
  toolsShow(on && !cv);
  if (on) paneApply();
  gDraw();
}
/** (beta 7.52, two views) The Capture view (cap true) or the Globe view, kept for the next start. What the Globe was drawing is put away as its
    tools are when Globe is switched off; its layers stay as they are and come back with the Globe view. */
function viewSet(cap) {
  if (!desk()) return false; cap = !!cap; const st = A.pane(); if (!!st.gcap === cap) return true;
  const m = F.res[F.i]; if (cap && m && m.e && m.e.kind === 'globe') findUnmark(); // (a Globe pin found: put away with the Globe)
  if (cap) st.gcap = 1; else delete st.gcap; A.persist(); layout(true); if (A.viewChanged) A.viewChanged(cap);
  findCompute(); findListRender(); layRender(); log('globe.view', { v: cap ? 'capture' : 'globe' });
  return true;
}
/** The tutorial is about to ring a control (its selector): the view that shows it, on a computer. */
let stepWas = null; // ((beta 7.67) the view before the tutorial's first step that changed it: it comes back as the tour ends)
function stepsEnd() { const w = stepWas; stepWas = null; if (w !== null && desk() && A.idle()) viewSet(w); }
function forStep(hl) { if (!desk() || !hl) return; const was = capView(); forStepSet(hl); if (stepWas === null && capView() !== was) stepWas = was; }
function forStepSet(hl) { if (/#(captureBtn|mapSummary|sumRecords|sumStep)\b/.test(hl)) viewSet(true); else if (/#(gg(Btn|Lay|LayImport|Split|Rows|Bar)|ppSel)\b/.test(hl)) viewSet(false); }
const GG = { init, layout, openFile, forStep, stepsEnd, backupWith, restoreKind, restoreOffer: (f) => bakRestore(f, 'project'), tmpN: () => (ready && G.loaded ? tmpIds().size : 0), busy: () => !!(ready && (D || G.edit || IMPR || DND.on || !$('ggCtx').hidden || !$('ggView').hidden)) };
function init(api) {
  if (ready || !api || !api.map || !api.L || !C || !$('ggBtn') || !$('ggLay') || !$('ggQ')) return false;
  A = api; map = api.map; L = api.L;
  const box = document.createElement('div'); box.innerHTML = HTML; const app = $('app') || document.body; while (box.firstChild) app.appendChild(box.firstChild);
  $('ggBar').innerHTML = BAR;
  cvWire(); gLayer = L.layerGroup().addTo(map); dLayer = L.layerGroup().addTo(map); fLayer = L.layerGroup().addTo(map);
  ready = true;
  layWire(); menuWire(); edWire(); barWire(); drawWire(); kmzWire(); impWire(); findWire(); keysWire();
  window.addEventListener('pagehide', gSaveNow); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') gSaveNow(); });
  window.addEventListener('resize', () => { if (!$('ggEd').hidden) edClamp(); });
  layout(A.desk()); layRender(); findCompute(); findListRender(); drawUpd();
  GG.loaded = gLoad().then(() => { gDraw(); layRender(); findCompute(); setTimeout(() => { picSweep(true).catch(() => {}); }, 2500); }); // ((beta 7.57) what no item names any more, left behind: deleted
  GG._t = { G, F, get D() { return D; }, tap: (lat, lon, shift) => drawTap({ lat, lng: lon }, { shiftKey: !!shift }), finish: drawFinish, undo: drawUndo, tool: toolStart, set: globeSet, view: viewSet, findGo, read: impRead, saveNow: gSaveNow, kml: (root) => { KMZ_ROOT = root || null; KMZ_PX = null; return kmlNow(true); }, kmz: async (root) => { KMZ_ROOT = root || null; const z = await kmzParts(); return new Uint8Array(await new Blob(z.parts).arrayBuffer()); },
    bak: bakSave, bakFiles, restore: bakRestore, CV, LV, DND, CLIP, PIC, picKeys, picGet, picDel, show: gPick, copy: clipTake, paste: (id) => clipPaste(id ? gi(id) : null), hit: (x, y) => { const it = hitAt(L.point(x, y)); return it ? it.id : null; }, move: layMove, pick: pickMany, drawNow: gDraw, loadAgain: gLoad,
    at: (id) => { const it = gi(id); if (!it) return null; const q = gAt(it), p = map.latLngToContainerPoint(q); return it.type === 'pin' ? { x: p.x, y: p.y - (iconOf(it.icon).b ? Math.round(30 * it.size) * 0.45 : 0) } : { x: p.x, y: p.y }; } };
  return true;
}
window.GeGlobe = GG;
})();