#!/usr/bin/env node
/* Used once: cuts app.js into src/app/NNN-name.js. Each part starts at the first line, after the part before it, that begins with
   the words given (two spaces first). It stops, and writes nothing, when one is not found or when the parts do not give app.js back.
   node tools/build/split-app-js.cjs [folder that holds app.js, from the repository's top: '.' or 'app'] */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..', '..'), src = path.join(root, process.argv[2] || (fs.existsSync(path.join(root, 'app', 'app.js')) ? 'app' : '.'), 'app.js'), dir = path.join(root, 'src', 'app');
const PARTS = [
  ["010-start-one-window-log", "/* ((2.45.45, offline) A whole newer v"],
  ["020-settings-store", "/* ================= settings ================= */"],
  ["030-phone-database", "/* ================= IndexedDB ======="],
  ["040-screen-helpers", "/* ================= UI helpers ======"],
  ["050-sheets-photo-viewer", "/* ================= on-screen keyboar"],
  ["060-map-tiles", "/* ================= map tiles (cached"],
  ["070-map-packs", "/* ================= offline map packs"],
  ["080-main-map", "/* ================= main map ========"],
  ["090-pull-off-cross-over", "/* ================= beta 6.9: Pull-of"],
  ["100-drawing-preview", "/* v2.42.24: the Drawing screen's line"],
  ["110-drawing-paint-plan", "/* (beta 7.29, grid moved) The owner ("],
  ["120-drawing-select-move", "/* (beta 7.11, Drawing tools) The owne"],
  ["130-drawing-toolbar", "/** (beta 7.21, editing aids) What an"],
  ["140-drawing-commands-changes", "/** Why a record is not copied ('' : i"],
  ["150-drawing-canvas", "/** A tap on the plan (not in Edit rou"],
  ["160-plan-style", "const setPl = (part, k, v) => { const"],
  ["170-reference-kmz", "/* ================= reference KMZ: HL"],
  ["180-cables-on-the-route", "/* ================= route and spans ("],
  ["190-cables-drawing-joining", "/* ================= v2.42.21: draw th"],
  ["200-route-edit", "/* ================= Grab the cable: a"],
  ["210-street-view", "/* ================= beta 6.7: Street"],
  ["220-existing-cable", "/* ================= (stage 11, existi"],
  ["230-gps-camera", "/* ================= GPS ============="],
  ["240-id-reader", "/* ================= live ID reader =="],
  ["250-image-processing", "/* ================= image processing"],
  ["260-record-editor", "/* ================= point editor ===="],
  ["270-record-draft-marks", "/* ================= v2.21: an unsaved"],
  ["280-record-boq-details", "function renderAttach() {"],
  ["290-cleanup-fat-visits", "/* ================= pin visits: defec"],
  ["300-survey-record", "/* ================= v2.42.17: the rec"],
  ["310-records-list", "/* ================= list ============"],
  ["320-projects-list", "/* ================= projects ========"],
  ["330-project-folders", "/* ================= (beta 7.57) proje"],
  ["340-deleted-and-received-projects", "/* ================= (beta 7.59) Recen"],
  ["350-export-screen", "/* ================= export =========="],
  ["360-export-checks", "/* ================= Poles on no cable"],
  ["370-plan-template", "/* ================= v2.30: the plan d"],
  ["380-template-admin", "/* ================= (stage 11, templa"],
  ["390-roads-vicinity-plan-job", "$('tplMake').addEventListener('click',"],
  ["400-boq-as-built-figures", "/** v2.37: the vicinity picture in gre"],
  ["410-open-files-restore", "$('doPhotos').addEventListener('click'"],
  ["420-acceptance-exports", "/* ================= acceptance export"],
  ["430-settings-screen", "/* ================= settings ================= */"],
  ["440-users-company-list", "/* ================= you + company lis"],
  ["450-invites-approvals-qr", "const invPost = (body) => cloudRequest"],
  ["460-permissions", "/* ================= (beta 7.16, Permi"],
  ["470-site-details-network", "const CAT_PURPOSES = { survey: ['As-pl"],
  ["480-odn-map", "/** (beta 7.76, data link 21) The netw"],
  ["490-sites-as-built", "$('odnInfoX').addEventListener('click'"],
  ["500-sharing", "$('addTaskTiles').addEventListener('cl"],
  ["510-admin-screens", "/** Save or send a file: the APK's sha"],
  ["520-offline-map-screens", "/* ================= offline map scree"],
  ["530-log-screen-start", "/* ================= app log screen =="],
  ["540-team", "/* ================= v2.43: Team (Coor"],
  ["550-team-mailbox", "/* ================= v2.43 beta 2: pro"],
  ["560-fixes-per-pole", "/* ================= v2.43 beta 3: fix"],
  ["570-computer-screen", "/* ================= v2.42.27: a pole"],
  ["580-cef-plan", "/* ================= v2.44 beta 4.0: C"],
  ["590-splicing", "/* ================= beta 4.6: Splicin"],
  ["600-plan-links-one-pdf", "/** (beta 7.79, the owner: \"add a opm"],
  ["610-globe-start-end", "/* ================= beta 7.51: Globe,"],
];
const text = fs.readFileSync(src, 'utf8'), L = text.split('\n'), cut = []; let from = 0;
for (const [name, words] of PARTS) { const i = L.findIndex((x, k) => k >= from && x.startsWith('  ' + words)); if (i < 0) throw new Error(`${name}: no line begins with "${words}" after line ${from}`); cut.push(i); from = i + 1; }
const end = L.lastIndexOf('})();'), out = { '_open.txt': L.slice(0, cut[0]).join('\n') + '\n', '_close.txt': L.slice(end).join('\n') };
PARTS.forEach(([name], k) => { out[`${name}.js`] = L.slice(cut[k], k + 1 < cut.length ? cut[k + 1] : end).join('\n') + '\n'; });
for (const [f, t] of Object.entries(out)) if (f.endsWith('.js')) new vm.Script(t, { filename: f }); // each part reads as JavaScript by itself: no cut inside a function or a comment
const names = ['_open.txt', ...PARTS.map(([n]) => `${n}.js`), '_close.txt'];
if (names.map((n) => out[n]).join('') !== text) throw new Error('the parts do not give app.js back');
if (fs.existsSync(dir)) throw new Error('src/app/ is already there');
fs.mkdirSync(dir, { recursive: true }); for (const n of names) fs.writeFileSync(path.join(dir, n), out[n]);
const sizes = PARTS.map(([n]) => [out[`${n}.js`].split('\n').length - 1, n]).sort((a, b) => b[0] - a[0]);
console.log(`${PARTS.length} parts, the same app.js byte for byte. Largest: ${sizes.slice(0, 3).map(([k, n]) => `${n} ${k}`).join(', ')} lines.`);
