/* The trained numbers into the app: node pack.cjs [net.json]. The engine and the rules stay as they are in modules/odn/meternet.js; only NET, NET.w and NET.f change. */
'use strict';
const fs = require('fs'), path = require('path'), F = path.join(__dirname, '..', '..', 'app', 'modules/odn/meternet.js'), { w, f, ...rest } = JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname, 'net.json'), 'utf8'));
let s = fs.readFileSync(F, 'utf8'); for (const [re, t] of [[/^ {2}var NET = .*$/m, `  var NET = ${JSON.stringify(rest)};`], [/^ {2}NET\.w = '.*$/m, `  NET.w = '${w}';`], [/^ {2}NET\.f = '.*$/m, `  NET.f = '${f}';`]]) { if (!re.test(s)) throw new Error(`not found: ${re}`); s = s.replace(re, () => t); }
fs.writeFileSync(F, s); console.log('modules/odn/meternet.js', Math.round(s.length / 1024), 'KB. Now change VERSION in sw.js and run the two tests README.md names.');
