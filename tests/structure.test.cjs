/* The app's files are where the structure says (docs/STRUCTURE.md). Needs no browser: node --test tests/structure.test.cjs
   1. every file in sw.js's SHELL list exists;                 2. every script and style of every page exists and is in SHELL;
   3. every path written in the app's own code exists;         4. every .js, .css and .html of the app is in SHELL;
   5. vendor/ gets no new folder of our own code;              6. the app's top folder gets no new file;
   7. app.js is what the parts in src/app/ make, no part too long (once src/app/ exists). */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const REPO = path.resolve(__dirname, '..'), APP = fs.existsSync(path.join(REPO, 'app', 'index.html')) ? path.join(REPO, 'app') : REPO;
const rd = (f) => fs.readFileSync(path.join(APP, f), 'utf8'), has = (f) => fs.existsSync(path.join(APP, f));
const git = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '.'], { cwd: APP, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter((f) => f && has(f));
const files = git.filter((f) => APP !== REPO || !/^(tests|tools|src|docs|\.github|\.claude)\//.test(f));
const SHELL = [...new Set(Function(`"use strict"; return (${/const SHELL = (\[[\s\S]*?\]);/.exec(rd('sw.js'))[1]});`)())].map((u) => (u === './' ? 'index.html' : u));

/* The lists below only get SHORTER. To add a file, put it in its folder in modules/, not here. */
const NOT_OFFLINE = ['sw.js', 'vendor/odn/meter.js', 'modules/odn/meter.js']; // (meter.js: the first meter reader; only its test uses it now)
const VENDOR_OURS = ['cableid', 'cef', 'cmd', 'fonts', 'globe', 'icons', 'odn', 'projfold', 'satclose', 'splice', 'synth']; // our own code still in vendor/: empty this list as each one moves
const VENDOR_THIRD = ['leaflet', 'pdf-lib', 'protomaps', 'qr', 'tesseract'];
const TOP = ['app.js', 'core.js', 'dxf-worker.js', 'dxfpdf.js', 'dxftpl.js', 'forms.js', 'glyphs.js', 'index.html', 'manifest.json', 'ocr-worker.js', 'org.json', 'reports.js', 'sw.js', 'tutorial.js'];
const PART_MAX = 1200; // lines

test('1. every file of SHELL is there', () => assert.deepEqual(SHELL.filter((f) => !has(f)), []));

test('2. every script and style of every page is there and in SHELL', () => {
  const bad = [];
  for (const page of files.filter((f) => f.endsWith('.html'))) for (const m of rd(page).matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"#?:]+)"/g)) {
    const f = path.posix.join(path.posix.dirname(page), m[1]); if (!has(f)) bad.push(`${page}: ${m[1]} is not there`); else if (!SHELL.includes(f)) bad.push(`${page}: ${f} is not in SHELL`);
  }
  assert.deepEqual(bad, []);
});

test('3. every path written in our own code is there', () => {
  const bad = [];
  for (const f of files.filter((x) => /\.js$/.test(x) && !/\.min\.js$|leaflet\/|protomaps\/|tesseract\//.test(x))) for (const m of rd(f).matchAll(/['"`]((?:vendor|modules|css|brand|sample)\/[\w./-]*)(\$\{)?/g)) if (!m[2] && !has(m[1])) bad.push(`${f}: ${m[1]}`);
  assert.deepEqual(bad, []);
});

test('4. every script, style and page of the app is in SHELL', () => assert.deepEqual(files.filter((f) => /\.(js|css|html)$/.test(f) && !SHELL.includes(f) && !NOT_OFFLINE.includes(f)), []));

test('5. vendor/ gets no new folder of our own', () => assert.deepEqual([...new Set(files.filter((f) => f.startsWith('vendor/')).map((f) => f.split('/')[1]))].filter((d) => !VENDOR_THIRD.includes(d) && !VENDOR_OURS.includes(d)), []));

test('6. no new file at the top of the app', () => assert.deepEqual(files.filter((f) => !f.includes('/') && /\.(js|json|html|css)$/.test(f) && !TOP.includes(f)), []));

test('7. app.js is what src/app/ makes, no part too long', { skip: !fs.existsSync(path.join(REPO, 'src', 'app')) && 'src/app/ is not made yet' }, () => {
  const dir = path.join(REPO, 'src', 'app'), parts = fs.readdirSync(dir).filter((f) => /^\d{3}-[a-z0-9-]+\.js$/.test(f)).sort(), at = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
  assert.ok(['_open.txt', ...parts, '_close.txt'].map(at).join('') === rd('app.js'), 'app.js is not what src/app/ makes: change the part, then node tools/build/app-js.cjs');
  assert.deepEqual(parts.filter((f) => at(f).split('\n').length - 1 > PART_MAX), []);
});
