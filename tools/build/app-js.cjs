#!/usr/bin/env node
/* Joins src/app/_open.txt, src/app/NNN-name.js (in name order) and src/app/_close.txt into app.js. Nothing is changed or shortened.
   node tools/build/app-js.cjs             writes app.js
   node tools/build/app-js.cjs --check     fails when app.js is not what the parts make
   node tools/build/app-js.cjs --where N   the part and line that line N of app.js comes from (for an error in the app log) */
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..', '..'), dir = path.join(root, 'src', 'app');
const out = path.join(root, fs.existsSync(path.join(root, 'app', 'index.html')) ? 'app' : '.', 'app.js');
const files = ['_open.txt', ...fs.readdirSync(dir).filter((f) => /^\d{3}-[a-z0-9-]+\.js$/.test(f)).sort(), '_close.txt'];
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8'), text = files.map(read).join('');
const [what, line] = process.argv.slice(2);
if (what === '--where') {
  let n = +line;
  for (const f of files) { const k = read(f).split('\n').length - 1; if (n <= k || f === '_close.txt') { console.log(`src/app/${f}:${n}`); break; } n -= k; }
} else if (what === '--check') {
  const same = fs.existsSync(out) && fs.readFileSync(out, 'utf8') === text;
  console.log(same ? 'app.js is what src/app/ makes' : 'app.js is NOT what src/app/ makes: change the part, then run node tools/build/app-js.cjs'); process.exitCode = same ? 0 : 1;
} else { fs.writeFileSync(out, text); console.log(`app.js written from ${files.length - 2} parts`); }
