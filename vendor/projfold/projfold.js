/* G-eSAA project folders (beta 7.57): the parts with no screen. The owner (13 Dec): "Let users organize projects in folders (new, rename, delete).
   Folders can hold folders. Users can move one or several projects or folders into a folder by dragging … Add Cut and Paste." Here: the list of
   folders made safe, which folder a project is in, the rows of the list (folders first, then their projects, a search that opens the folders on
   the way), a move of one or several, a folder deleted (what it holds moves up), the counts, what was cut and where it is pasted, and the
   folders of a project as its backup carries them. Run by the page (window.GeProjFold) and by the tests (tests/project-folders.test.cjs: require).

   The data, on the phone only: folders = [{ id, name, parent, open }] (parent: '' or a folder's id; the order of the array is the order shown),
   and meta[project].folder = a folder's id (none, '' or an id that is no longer there: the top of the list). A project's name and its records
   are never touched. A row's key: 'f:' + a folder's id, 'p:' + a project's name. */
(function (root, make) { const api = make(); if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GeProjFold = api; })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const NAME_MAX = 60, PATH_MAX = 40, AUTO_MAX = 100; // (beta 7.66) a folder the app makes is named by the project's details: 100 at most
const fkey = (id) => `f:${id}`, pkey = (name) => `p:${name}`;
const kindOf = (key) => String(key).slice(0, 1), valOf = (key) => String(key).slice(2);
/** A folder's name as it is kept: one line, no spaces at its ends, 60 characters at most. */
function cleanName(s, max) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max || NAME_MAX).trim(); }
/** (beta 7.66) A folder the app made (auto: 'terr', a territory's; 'proj', a project's, by its key), not one the user made. */
const isAuto = (f) => !!f && (f.auto === 'terr' || f.auto === 'proj');
const index = (list) => new Map((list || []).map((f) => [f.id, f]));

/** The list made safe: every folder with an id of its own and a name, in a folder that is there, and none inside itself. Returns
    { list, changed } (changed: something was put right; the list given is not touched). */
function clean(list) {
  const src = Array.isArray(list) ? list : [], out = [], seen = new Set();
  for (const f of src) {
    if (!f || typeof f !== 'object') continue;
    const id = String(f.id == null ? '' : f.id); if (!id || seen.has(id)) continue; seen.add(id);
    const au = f.auto === 'terr' || f.auto === 'proj';
    out.push({ id, name: cleanName(f.name, au ? AUTO_MAX : NAME_MAX) || 'Folder', parent: String(f.parent == null ? '' : f.parent), open: f.open !== false, ...(au ? { auto: f.auto, key: String(f.key == null ? '' : f.key) } : {}) });
  }
  const by = index(out);
  for (const f of out) if (f.parent && (f.parent === f.id || !by.has(f.parent))) f.parent = '';
  for (const f of out) { // a folder inside itself, through others: it goes to the top
    const walk = new Set([f.id]); let p = f.parent;
    while (p) { if (walk.has(p)) { f.parent = ''; break; } walk.add(p); p = by.get(p).parent; }
  }
  return { list: out, changed: !Array.isArray(list) || JSON.stringify(out) !== JSON.stringify(list) };
}
/** The folder a project is in: its id, or '' (the top of the list: no folder, or one that is no longer there). */
function folderOf(list, meta, name) { const id = meta && meta[name] && meta[name].folder; return id && (list || []).some((f) => f.id === id) ? String(id) : ''; }
/** The folders directly in a folder ('' = the top), in their order. */
function kids(list, parent) { return (list || []).filter((f) => f.parent === (parent || '')); }
/** A folder's way from the top: its folders, the outermost first, itself last ([] for '' or an id not there). */
function path(list, id) { const by = index(list), out = []; let f = by.get(id), n = 0; while (f && n++ < 500) { out.unshift(f); f = f.parent ? by.get(f.parent) : null; } return out; }
function pathText(list, id, sep) { return path(list, id).map((f) => f.name).join(sep || ' › '); }
/** A folder and every folder in it, at any depth: a Set of ids. */
function under(list, id) { const S = new Set(), go = (x) => { if (S.has(x)) return; S.add(x); for (const f of list || []) if (f.parent === x) go(f.id); }; if (index(list).has(id)) go(id); return S; }
/** Is this name taken by another folder at the same place (capitals or not)? */
function nameTaken(list, parent, name, exceptId) { const n = cleanName(name).toLowerCase(); return kids(list, parent).some((f) => f.id !== exceptId && f.name.toLowerCase() === n); }
let seq = 0;
const newId = () => `pf${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 7)}`;
/** A new folder, in a folder or at the top ('' or an id not there). Returns { ok, id } or { ok: false, error: 'name' | 'taken' }. */
function add(list, name, parent, id) {
  const n = cleanName(name), par = index(list).has(parent) ? parent : ''; if (!n) return { ok: false, error: 'name' };
  if (nameTaken(list, par, n)) return { ok: false, error: 'taken' };
  const nid = id && !index(list).has(String(id)) ? String(id) : newId(); list.push({ id: nid, name: n, parent: par, open: true });
  return { ok: true, id: nid };
}
function rename(list, id, name) {
  const f = index(list).get(id), n = cleanName(name, isAuto(f) ? AUTO_MAX : NAME_MAX); if (!f) return { ok: false, error: 'gone' }; if (!n) return { ok: false, error: 'name' };
  if (nameTaken(list, f.parent, n, id)) return { ok: false, error: 'taken' };
  f.name = n; return { ok: true };
}
function setOpen(list, id, open) { const f = index(list).get(id); if (!f || f.open === !!open) return false; f.open = !!open; return true; }
/** What a folder holds directly: { folders, projects } (how many), among the projects given. */
function holds(list, meta, names, id) { return { folders: kids(list, id).length, projects: (names || []).filter((n) => folderOf(list, meta, n) === id).length }; }
/** A folder deleted: nothing in it is deleted. Its folders take its place, in their order, and its projects go to the folder it was in (or
    the top). Returns { ok, folders, projects, parent }. */
function remove(list, meta, id) {
  const f = index(list).get(id); if (!f) return { ok: false, error: 'gone' };
  const mine = kids(list, id), next = []; let projects = 0;
  for (const g of list) { if (g === f) { for (const k of mine) { k.parent = f.parent; next.push(k); } } else if (!mine.includes(g)) next.push(g); }
  list.splice(0, list.length, ...next);
  for (const n of Object.keys(meta || {})) { const m = meta[n]; if (m && m.folder === id) { projects++; if (f.parent) m.folder = f.parent; else delete m.folder; } }
  return { ok: true, folders: mine.length, projects, parent: f.parent };
}
/** Of the rows picked, the ones to move: a project or a folder inside a picked folder goes with that folder, so it is left out. */
function tops(list, meta, keys) {
  const by = index(list), F = new Set(), out = [], seen = new Set();
  for (const k of keys || []) if (kindOf(k) === 'f' && by.has(valOf(k))) F.add(valOf(k));
  const inPicked = (id) => { let p = id, n = 0; while (p && n++ < 500) { if (F.has(p)) return true; p = (by.get(p) || {}).parent; } return false; };
  for (const k of keys || []) {
    if (seen.has(k)) continue; seen.add(k);
    if (kindOf(k) === 'f') { const f = by.get(valOf(k)); if (f && !inPicked(f.parent)) out.push(k); }
    else if (kindOf(k) === 'p' && valOf(k) && !inPicked(folderOf(list, meta, valOf(k)))) out.push(k);
  }
  return out;
}
/** Can these rows go into this folder ('' = the top)? Never a folder into itself or into a folder inside it. */
function canMove(list, keys, parent) {
  const by = index(list), par = parent || ''; if (par && !by.has(par)) return false;
  for (const k of keys || []) if (kindOf(k) === 'f' && under(list, valOf(k)).has(par)) return false;
  return true;
}
/** One or several rows moved: into a folder ('' = the top), the folders among them put before one of its folders (to.before: its id) or
    after the last. The projects keep the list's own order. Returns { ok, folders, projects } or { ok: false, error: 'self' | 'parent' | 'none' }. */
function move(list, meta, keys, to) {
  const by = index(list), par = (to && to.parent) || ''; if (par && !by.has(par)) return { ok: false, error: 'parent' };
  const T = tops(list, meta, keys); if (!T.length) return { ok: false, error: 'none' };
  if (!canMove(list, T, par)) return { ok: false, error: 'self' };
  const ids = new Set(T.filter((k) => kindOf(k) === 'f').map(valOf)), moved = list.filter((f) => ids.has(f.id));
  let before = to && to.before != null && by.has(String(to.before)) && by.get(String(to.before)).parent === par ? String(to.before) : null;
  if (before && ids.has(before)) { const sib = kids(list, par), i = sib.findIndex((f) => f.id === before), nx = sib.slice(i + 1).find((f) => !ids.has(f.id)); before = nx ? nx.id : null; } // (put before one of themselves: before the next that stays)
  if (moved.length) {
    const rest = list.filter((f) => !ids.has(f.id)); for (const f of moved) f.parent = par;
    let at = before ? rest.findIndex((f) => f.id === before) : -1;
    if (at < 0) { at = rest.length; for (let i = rest.length - 1; i >= 0; i--) if (rest[i].parent === par) { at = i + 1; break; } } // (after the last folder there)
    rest.splice(at, 0, ...moved); list.splice(0, list.length, ...rest);
  }
  let projects = 0;
  for (const k of T) if (kindOf(k) === 'p') { const n = valOf(k); if (meta) { const m = meta[n] || (meta[n] = {}); if (par) m.folder = par; else delete m.folder; } projects++; }
  return { ok: true, folders: moved.length, projects, parent: par };
}
/** Where a row let go over another row goes. over: that row's key ('' = the empty part under the list); zone: 'before', 'into' or 'after' (a
    folder's top, middle or bottom; a project has no middle). Returns { parent, before } for move(). */
function dropTo(list, meta, over, zone) {
  const by = index(list);
  if (kindOf(over) === 'f' && by.has(valOf(over))) {
    const f = by.get(valOf(over)); if (zone === 'into') return { parent: f.id, before: null };
    if (zone === 'before') return { parent: f.parent, before: f.id };
    const sib = kids(list, f.parent), nx = sib[sib.indexOf(f) + 1]; return { parent: f.parent, before: nx ? nx.id : null };
  }
  if (kindOf(over) === 'p' && valOf(over)) return { parent: folderOf(list, meta, valOf(over)), before: null }; // (between two projects: the folder they are in)
  return { parent: '', before: null };
}
/** How many projects each folder holds, the ones in its folders too: { by: Map(id → n), own: Map(id → n directly in it), top: n at the top }. */
function counts(list, meta, names) {
  const own = new Map((list || []).map((f) => [f.id, 0])), by = new Map(); let top = 0;
  for (const n of names || []) { const id = folderOf(list, meta, n); if (id) own.set(id, own.get(id) + 1); else top++; }
  const sum = (id, walk) => { if (by.has(id)) return by.get(id); if (walk.has(id)) return 0; walk.add(id); let t = own.get(id) || 0; for (const f of list || []) if (f.parent === id) t += sum(f.id, walk); by.set(id, t); return t; };
  for (const f of list || []) sum(f.id, new Set());
  return { by, own, top };
}
/** The rows of the list, top to bottom: in each folder its folders first (in their order), then its projects (opts.sort). A closed folder
    shows nothing of what it holds.
    opts.keep(name): the project passes the filters that are on (else it is not listed; its folder still is).
    opts.search: a search is on: opts.hit(name) says a project matches, opts.hitFolder(folder) that a folder's name does. Only the projects
      found are listed, each inside its folders, opened for the search (their own open or closed is not changed); a folder whose name
      matches is listed with all it holds.
    opts.reveal: project names whose folders are shown open this once.
    opts.folderSort(folder, folder): (beta 7.67) the order of the folders of one place, for this list only (the kept order is not changed).
    Returns [{ kind: 'f', key, id, name, depth, open, kept, n, shown, parent }, { kind: 'p', key, name, depth, folder }]
    (n: the projects in the folder and its folders; shown: those of them that pass the filters and the search). */
function rows(list, meta, names, opts) {
  const o = opts || {}, L = list || [], by = index(L), keep = o.keep || (() => true), search = !!o.search, hit = o.hit || (() => true), hitFolder = o.hitFolder || (() => false);
  const sort = o.sort || ((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));
  const inF = new Map([['', []]]); for (const f of L) inF.set(f.id, []);
  for (const n of names || []) inF.get(folderOf(L, meta, n)).push(n);
  const sub = new Map([['', []]]); for (const f of L) sub.set(f.id, []);
  for (const f of L) (sub.get(by.has(f.parent) ? f.parent : '') || sub.get('')).push(f);
  if (o.folderSort) for (const K of sub.values()) K.sort(o.folderSort); // (what it calls equal keeps its order)
  const reveal = new Set(); for (const n of [].concat(o.reveal || [])) for (const f of path(L, folderOf(L, meta, n))) reveal.add(f.id);
  const all = new Map(), vis = new Map(), nameHit = new Map(), listed = new Map();
  const visible = (n, named) => keep(n) && (!search || named || hit(n));
  const fill = (id, named, walk) => { // counts below a folder; named: a folder above it matches the search by its name
    if (walk.has(id)) return [0, 0]; walk.add(id);
    const me = named || (search && id !== '' && !!hitFolder(by.get(id))); if (id !== '') nameHit.set(id, me);
    let a = inF.get(id).length, v = inF.get(id).filter((n) => visible(n, me)).length, any = me;
    for (const f of sub.get(id)) { const [fa, fv] = fill(f.id, me, walk); a += fa; v += fv; if (listed.get(f.id)) any = true; }
    all.set(id, a); vis.set(id, v); listed.set(id, !search || any || v > 0); return [a, v];
  };
  fill('', false, new Set());
  const out = [];
  const put = (id, depth) => {
    for (const f of sub.get(id)) {
      if (!listed.get(f.id)) continue;
      const open = search || reveal.has(f.id) ? true : f.open !== false;
      out.push({ kind: 'f', key: fkey(f.id), id: f.id, name: f.name, depth, open, kept: f.open !== false, n: all.get(f.id), shown: vis.get(f.id), parent: f.parent });
      if (open) put(f.id, depth + 1);
    }
    const named = id !== '' && nameHit.get(id);
    for (const n of inF.get(id).filter((x) => visible(x, named)).sort(sort)) out.push({ kind: 'p', key: pkey(n), name: n, depth, folder: id });
  };
  put('', 0);
  return out;
}
/** Every folder as a list to choose from, top to bottom, each with its depth: for "Move to folder…". no: true where these rows cannot go
    (a folder into itself or into one of its own). */
function targets(list, keys) {
  const out = [], put = (id, depth) => { for (const f of kids(list, id)) { out.push({ id: f.id, name: f.name, depth, no: !canMove(list, keys || [], f.id) }); put(f.id, depth + 1); } };
  put('', 0); return out;
}
/** Cut: the rows that will move when they are pasted (only kept while the app is open). Paste: they go into a folder ('' = the top), the
    folders after the ones there; a row deleted meanwhile is left out. alive(name): is this project still on the phone? */
function cut(list, meta, keys) { return { keys: tops(list, meta, keys), at: Date.now() }; }
function paste(list, meta, clip, parent, alive) {
  const by = index(list), keys = ((clip && clip.keys) || []).filter((k) => (kindOf(k) === 'f' ? by.has(valOf(k)) : !alive || alive(valOf(k))));
  if (!keys.length) return { ok: false, error: 'none' };
  return move(list, meta, keys, { parent: parent || '', before: null });
}
/** The folders of a project as its backup carries them: the folder it is in and the ones that one is in, the outermost first
    ([{ id, name, parent }]), or null at the top. */
function pathOut(list, meta, name) { const p = path(list, folderOf(list, meta, name)); return p.length ? p.map((f) => ({ id: f.id, name: f.name, parent: f.parent, ...(isAuto(f) ? { auto: f.auto, key: f.key } : {}) })) : null; } // ((beta 7.66) an app-made folder says so: an older phone reads it as a plain folder
/** A project back from a backup: the folders its backup carried (m.pfPath) are made again where they are no longer there, and the project is
    in the innermost. Returns true when the list or the project's details changed. m.pfPath is taken out. */
function adopt(list, m) {
  if (!m || typeof m !== 'object' || !('pfPath' in m)) return false;
  const P = Array.isArray(m.pfPath) ? m.pfPath.slice(0, PATH_MAX) : []; delete m.pfPath;
  let par = '';
  for (const x of P) {
    const id = x && x.id != null ? String(x.id) : ''; if (!id) break;
    const had = index(list).get(id);
    if (had) { par = had.id; continue; } // (still there, as this phone has it now: its name and its place stay)
    const au = x.auto === 'terr' || x.auto === 'proj', name = cleanName(x.name, au ? AUTO_MAX : NAME_MAX) || 'Folder';
    if (au) { const same = list.find((f) => f.auto === x.auto && f.key === String(x.key || '') && (x.auto === 'proj' || !f.parent)); if (same) { par = same.id; continue; } list.push({ id, name, parent: par, open: true, auto: x.auto, key: String(x.key || '') }); par = id; continue; } // ((beta 7.66) the app's folder of that territory or project: the one here
    if (nameTaken(list, par, name)) { const same = kids(list, par).find((f) => f.name.toLowerCase() === name.toLowerCase()); par = same.id; continue; } // (a folder of that name is there: the project goes in it)
    list.push({ id, name, parent: par, open: true }); par = id;
  }
  if (par) m.folder = par; else if (m.folder && !index(list).has(String(m.folder))) delete m.folder;
  return true;
}
/* (beta 7.66, B5) The app's folders: Territory › project folder › its tasks, as 7.57 folders with a mark ({ auto: 'terr' | 'proj', key }), so every
   7.57 action works on them (Cut, Paste, Move to folder, rename, drag, search, a backup's pfPath). A territory folder's key: 'T1' … 'T8' ('' = no
   territory); a project folder's key: keyOf below. Folders the user made, and what is in them, are never touched. */
const terrRank = (k) => (k ? Number(String(k).replace(/\D/g, '')) || 50 : 99);
/** The app's folders in their order (each among the folders of the same place, after the ones the user made): the territories T1 … T8, then
    "No territory"; the project folders by name. The list given is put in that order. */
function autoOrder(list) {
  const idx = new Map(list.map((f, i) => [f, i])), k = (f) => (f.auto === 'terr' ? [1, terrRank(f.key), ''] : f.auto === 'proj' ? [1, 0, f.name.toLowerCase()] : [0, idx.get(f), '']);
  const s = list.slice().sort((a, b) => { const x = k(a), y = k(b); return x[0] - y[0] || x[1] - y[1] || x[2].localeCompare(y[2], undefined, { numeric: true }) || idx.get(a) - idx.get(b); });
  list.splice(0, list.length, ...s);
}
/** The id of an app's folder, made from its key (the same on every phone: a task received, restored or filed again lands in a folder of the same
    id); another folder already of that id: a new one. */
function autoId(list, kind, key) {
  let h = 0x811c9dc5; const t = `${kind}:${key}`; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  const id = `${kind === 'terr' ? 'pft' : 'pfa'}${h.toString(36)}`; return index(list).has(id) ? newId() : id;
}
/** A territory's folder at the top of the list (made when it is not there). */
function terrFolder(list, terr) {
  const t = String(terr || ''); let f = list.find((x) => x.auto === 'terr' && x.key === t && !x.parent);
  if (!f) { f = { id: autoId(list, 'terr', t), name: t ? `Territory ${t}` : 'No territory', parent: '', open: true, auto: 'terr', key: t }; list.push(f); }
  return f;
}
/** The projects named filed into their territory and project folders: info(name) → { terr, key, name } (the project folder's key and name).
    A project in a folder the user made stays there. only(name): file only these (the rest are left where they are: a task moved by hand stays).
    Returns { changed, projects, folders } (the projects filed, the project folders they are in). */
function autoFile(list, meta, names, info, only) {
  let changed = false, filed = 0; const used = new Set();
  for (const n of names || []) {
    if (only && !only(n)) continue;
    const cur = folderOf(list, meta, n), cf = cur ? list.find((f) => f.id === cur) : null;
    if (cf && !isAuto(cf)) continue; // (in a folder the user made: it stays)
    const i = (info && info(n)) || {}, key = String(i.key || `n:${n}`);
    let pf = list.find((f) => f.auto === 'proj' && f.key === key);
    if (!pf) { const before = list.length, tf = terrFolder(list, i.terr); pf = { id: autoId(list, 'proj', key), name: cleanName(i.name || n, AUTO_MAX) || 'Project', parent: tf.id, open: true, auto: 'proj', key }; list.push(pf); changed = changed || list.length > before; }
    used.add(pf.id); filed++;
    const m = meta[n] || (meta[n] = {}); if (m.folder !== pf.id) { m.folder = pf.id; changed = true; }
  }
  if (changed) autoOrder(list);
  return { changed, projects: filed, folders: used.size };
}
/** The app's folders that hold nothing (no project of names, no folder) taken away: never an empty task folder. Returns how many went. */
function autoPrune(list, meta, names) {
  let gone = 0, again = true;
  while (again) { again = false; for (const f of list.slice()) if (isAuto(f)) { const h = holds(list, meta, names, f.id); if (!h.folders && !h.projects) { list.splice(list.indexOf(f), 1); gone++; again = true; } } }
  return gone;
}
/** "Put them back": the app's folders taken away; their projects go to the top of the list and the folders the user made in them too. Nothing
    else changes. Returns how many folders went. */
function autoUndo(list, meta) {
  const A = new Set(list.filter(isAuto).map((f) => f.id)); if (!A.size) return 0;
  for (const f of list) if (!A.has(f.id) && A.has(f.parent)) f.parent = '';
  for (const n of Object.keys(meta || {})) { const m = meta[n]; if (m && A.has(m.folder)) delete m.folder; }
  list.splice(0, list.length, ...list.filter((f) => !A.has(f.id)));
  return A.size;
}
/** A project folder moved into a territory's folder (Set territory…). Returns { ok, parent } or { ok: false }. */
function autoTerr(list, id, terr) {
  const f = list.find((x) => x.id === id); if (!f || f.auto !== 'proj') return { ok: false };
  const tf = terrFolder(list, terr); f.parent = tf.id; autoOrder(list); return { ok: true, parent: tf.id };
}
/** (beta 7.67) The order of the folders in the list, for rows() (opts.folderSort). At each place: the folders of the project just made first
    (topIds: a Set of ids), then the user's own folders in the order the user gave them, then the project folders the app made, then the territories.
    val(folder): what the project folders are ordered by, a date ('' = none: last) or, with text on, a name; dir 1 (smallest first) or -1; the
    territories by it too when terr is on (else T1 … T8, as they are kept). */
function folderSort(o) {
  const top = (o && o.topIds) || new Set(), val = (o && o.val) || null, dir = (o && o.dir) || 1, kind = (f) => (f.auto === 'proj' ? 1 : f.auto === 'terr' ? 2 : 0);
  return (a, b) => {
    const p = (top.has(a.id) ? 0 : 1) - (top.has(b.id) ? 0 : 1) || kind(a) - kind(b); if (p) return p;
    if (!val || !kind(a) || (kind(a) === 2 && !(o && o.terr))) return 0;
    const x = val(a) || '', y = val(b) || ''; if (!x || !y) return (x ? 0 : 1) - (y ? 0 : 1);
    return dir * (o.text ? String(x).localeCompare(String(y), undefined, { numeric: true }) : x < y ? -1 : x > y ? 1 : 0);
  };
}
/** (beta 7.67) Are these details (d: { proj, serial, pla, site }) those of a project that is already there? groups: [{ key, name, d, … }], one per
    project folder; key: keyOf(d) of the new one; name: the folder's name it would get. Letters and digits only are compared (DEMO-164 = demo 164).
    Returns [{ g, exact, same: ['Serial Number', 'PLA ID', 'Site name'] }], the surest first. exact: the same folder key (it goes in that folder).
    Else it looks like one when two of the three are the same; or one is and none of the others differs; or the Serial Number is and one other
    differs; or the folder's name is the same. The Project Name alone never is (many sites share one). */
const flat = (v) => up(v).toUpperCase().replace(/[^\p{L}\p{N}]+/gu, '');
function lookAlikes(d, groups, key, name) {
  const W = [['serial', 'Serial Number'], ['pla', 'PLA ID'], ['site', 'Site name']], out = [], nm = flat(name);
  for (const g of groups || []) {
    const same = [], diff = [];
    for (const [k, l] of W) { const a = flat(d && d[k]), b = flat(g.d && g.d[k]); if (a && b) (a === b ? same : diff).push(l); }
    const exact = !!key && (g.key === key || (g.keys || []).includes(key)), named = !!nm && nm === flat(g.name);
    const hit = same.length > 1 || (same.length === 1 && (!diff.length || (same[0] === 'Serial Number' && diff.length < 2)));
    if (exact || hit || named) out.push({ g, exact, same: same.length ? same : named ? ['name'] : [] });
  }
  return out.sort((a, b) => b.exact - a.exact || b.same.length - a.same.length);
}
/* (beta 7.66, project folders and the New project form) A project's folder is named by its details and each task keeps a unique inner name.
   TASK: each kind of task (meta: a survey's purpose, an acceptance project's stage) with its code (in the inner name) and its label (on its row). */
const TASK = { 'As-plan': ['ASPLAN', 'As-Plan'], 'As-built': ['ASBUILT', 'As-Built'], Audit: ['AUDIT', 'Audit'], 'CEF-plan': ['CEFPLAN', 'CEF-Plan'], PAT: ['PAT', 'PAT'], Cleanup: ['CLEANUP', 'Defects'], FAT: ['FAT', 'FAT'] };
const ORDER = ['As-plan', 'CEF-plan', 'As-built', 'Audit', 'PAT', 'Cleanup', 'FAT'];
const up = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
/** A task's kind from its project's details (meta): 'As-plan' … 'FAT' (a survey with no purpose: an As-Plan, as the app reads it). */
function taskKind(m) { if (m && m.mode === 'acceptance') return TASK[m.stage] ? m.stage : 'PAT'; const p = m && m.purpose; return TASK[p] ? p : 'As-plan'; }
/** The folder key of a project (the owner, 19 Dec 2026: its details first, then its sheet row, then its own name): 'd:' + Serial Number_PLA ID_
    Site name (upper case, spaces as one; only a Project Name: that), else 't:' + the sheet row (meta.taskId), else 'n:' + the project's name. d: { serial, pla, site }. */
function keyOf(d, taskId, name) {
  const x = [d && d.serial, d && d.pla, d && d.site].map((v) => up(v).toUpperCase()).filter(Boolean).join('_') || up(d && d.proj).toUpperCase(); // (only a Project Name: that)
  return x ? `d:${x}` : taskId ? `t:${String(taskId)}` : `n:${String(name || '')}`;
}
/** A project folder's name from the details: Project Name_Serial Number_PLA ID_Site name (the parts there, as the app joins them), at most max. */
function folderName(d, max) { return [d && d.proj, d && d.serial, d && d.pla, d && d.site].map(up).filter(Boolean).join('_').slice(0, max || 100).trim(); }
/** The unique inner name of a new task: folder + '_' + its code, with 2, 3… for the second, third of that kind in the folder (nOfKind: how many
    are there already); never a name taken (taken(name)); at most max letters (the folder's part cut). Returns { name, n }. */
function innerName(folder, kind, nOfKind, taken, max) {
  const code = (TASK[kind] || TASK['As-plan'])[0], M = max || 100, is = taken || (() => false);
  for (let n = Math.max(1, (nOfKind || 0) + 1); n < 10000; n++) {
    const suf = `_${code}${n > 1 ? n : ''}`, f = up(folder).slice(0, Math.max(1, M - suf.length)).replace(/[\s_]+$/, ''), nm = `${f}${suf}`;
    if (!is(nm)) return { name: nm, n };
  }
  return { name: `${up(folder).slice(0, M - 14)}_${code}${Date.now().toString(36)}`, n: 0 };
}
/** A task's inner name read back: { folder, kind, n } when name is folder + '_' + the code of kind (+ a number), else null (an older name). */
function innerOf(name, kind) {
  const code = (TASK[kind] || [])[0]; if (!code) return null;
  const m = new RegExp(`^(.+)_${code}(\\d*)$`).exec(String(name || '')); if (!m) return null;
  const n = m[2] ? Number(m[2]) : 1; return n >= 1 && (m[2] === '' || n >= 2) ? { folder: m[1], kind, n } : null;
}
/** A task's label on its row: "As-Built", "As-Built 2". */
function taskLabel(kind, n) { return `${(TASK[kind] || TASK['As-plan'])[1]}${n > 1 ? ` ${n}` : ''}`; }
return { folderSort, lookAlikes, NAME_MAX, AUTO_MAX, isAuto, autoId, autoOrder, terrFolder, autoFile, autoPrune, autoUndo, autoTerr, TASK, ORDER, taskKind, keyOf, folderName, innerName, innerOf, taskLabel, fkey, pkey, kindOf, valOf, cleanName, clean, folderOf, kids, path, pathText, under, nameTaken, add, rename, setOpen, holds, remove, tops, canMove, move, dropTo, counts, rows, targets, cut, paste, pathOut, adopt };
});
