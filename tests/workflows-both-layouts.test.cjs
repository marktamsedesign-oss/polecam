/* The APK and website workflows with the app's files at the top of the repository (as now) and in app/ (after Move 4 of docs/STRUCTURE.md): their own steps, taken from the workflow files and run here with bash on a small made-up repository. (Stage 2 of the structure guide, 31 Dec 2026.)
   What must hold: the APK's folder has the same files in both, every file of sw.js's SHELL list among them, and neither sw.js nor maps; the version is read; the website is the same in both, also while main and beta differ; the two APK workflows have the same steps.
   Run: node --test tests/workflows-both-layouts.test.cjs */
'use strict';
const { test, after } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync, spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..'), wf = (f) => fs.readFileSync(path.join(ROOT, '.github/workflows', f), 'utf8'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'gesaa-wf-')); after(() => fs.rmSync(TMP, { recursive: true, force: true }));
/** A step's script, by its name. */
function step(f, name) { const L = wf(f).split('\n'), i = L.findIndex((l) => l.trim() === `- name: ${name}`); assert.ok(i >= 0, `${f}: no step "${name}"`); let j = i + 1; while (!/^\s+run:/.test(L[j])) j++; const one = L[j].replace(/^\s+run:\s*/, ''); if (one !== '|') return one; const pad = /^\s*/.exec(L[j + 1])[0].length, R = []; for (let k = j + 1; k < L.length && (L[k].trim() === '' || /^\s*/.exec(L[k])[0].length >= pad); k++) R.push(L[k].slice(pad)); return R.join('\n'); }
/** rsync, where the machine has none (GitHub's has): -a, --exclude <a name>, from one folder's inside to another. */
const BIN = path.join(TMP, 'bin'); fs.mkdirSync(BIN); if (spawnSync('rsync', ['--version']).error) fs.writeFileSync(path.join(BIN, 'rsync'), `#!${process.execPath}
const fs=require('fs'),p=require('path'),A=process.argv.slice(2),X=[],D=[];while(A.length){const a=A.shift();if(a==='--exclude')X.push(new RegExp('^'+A.shift().replace(/[.]/g,'\\\\.').replace(/[*]/g,'.*')+'$'));else if(a!=='-a')D.push(a);}
const go=(s,d)=>{fs.mkdirSync(d,{recursive:true});for(const e of fs.readdirSync(s,{withFileTypes:true})){if(X.some(r=>r.test(e.name)))continue;const a=p.join(s,e.name),b=p.join(d,e.name);if(e.isDirectory())go(a,b);else fs.copyFileSync(a,b);}};if(!D[0].endsWith('/'))throw new Error('from '+D[0]);go(D[0],D[1]);
`, { mode: 0o755 });
const sh = (dir, script, env) => execFileSync('bash', ['-e', '-o', 'pipefail', '-c', script], { cwd: dir, encoding: 'utf8', env: { ...process.env, PATH: `${BIN}:${process.env.PATH}`, ...(env || {}) } });
const SHELL = (() => { const m = /const SHELL = (\[[\s\S]*?\]);/.exec(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')); return [...new Set(Function(`"use strict"; return (${m[1]});`)().map((u) => (u === './' ? 'index.html' : u.replace(/^\.\//, ''))))]; })();
/** What Move 4 puts in app/ (docs/STRUCTURE.md); the rest of the repository stays where it is. */
const APP = 'app.js core.js glyphs.js reports.js forms.js tutorial.js dxftpl.js dxf-worker.js dxfpdf.js ocr-worker.js index.html sw.js manifest.json org.json icons brand sample maps vendor'.split(' ');
/** A small repository: a stub for each app file (it says its name), the real sw.js. */
function repo(name, moved, ver) {
  const dir = path.join(TMP, name), put = (f, t) => { const a = APP.includes(f.split('/')[0]), p = path.join(dir, a && moved ? 'app' : '', f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };
  for (const f of new Set(SHELL.concat(APP.filter((x) => x.includes('.')), ['icons/i.png', 'brand/b.svg', 'sample/s.kmz', 'vendor/x/y.js', 'maps/list.json', 'src/app/010-a.js', 'docs/STRUCTURE.md', 'tests/t.cjs', 'tools/t.cjs', 'README.md']))) put(f, `${ver} ${f}`);
  put('sw.js', fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').replace(/polecam-v[\d.]+[^']*/, `polecam-v${ver}`)); put('manifest.json', `{ "name": "G-eSAA", "short_name": "G-eSAA", "v": "${ver}" }`); return dir;
}
const list = (dir) => { const R = {}, go = (d, k) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name), q = k + e.name; if (e.isDirectory()) go(p, `${q}/`); else R[q] = fs.readFileSync(p, 'utf8'); } }; go(dir, ''); return R; };
for (const f of ['build-apk.yml', 'build-apk-beta.yml']) test(`${f}: the same APK files from both layouts, every file of SHELL in them, the version read`, () => {
  const R = [false, true].map((moved) => { const dir = repo(`${f}-${moved}`, moved, '9.8.7'), env = path.join(TMP, `${f}-${moved}.env`); fs.writeFileSync(env, ''); sh(dir, step(f, "Where the app's files are"), { GITHUB_ENV: env }); const e = Object.fromEntries(fs.readFileSync(env, 'utf8').trim().split('\n').map((l) => l.split('='))); assert.equal(e.APP, moved ? 'app' : '.');
    assert.match(sh(dir, step(f, 'Copy the app files into the APK'), e), /org\.json included/); assert.match(sh(dir, step(f, 'Check every app file is in the APK'), e), new RegExp(`All ${SHELL.length} files`));
    fs.mkdirSync(path.join(dir, 'build2')); const V = wf(f).match(/APPVER=\$\(.*\)/g); assert.equal(V.length, 3); assert.deepEqual(V.map((v, i) => sh(i < 2 ? path.join(dir, 'build2') : dir, `${v}; echo "$APPVER"`, e).trim()), ['9.8.7', '9.8.7', '9.8.7']); return list(path.join(dir, 'build/www')); });
  assert.deepEqual(R[1], R[0]); assert.ok(!R[0]['sw.js'] && !Object.keys(R[0]).some((x) => /^(maps|app|src|tests|docs)\//.test(x))); for (const x of SHELL.filter((q) => q !== 'sw.js')) assert.ok(R[0][x] != null, x);
  /* a file left out is still told */ const dir = path.join(TMP, `${f}-true`); fs.rmSync(path.join(dir, 'build/www/core.js')); assert.throws(() => sh(dir, step(f, 'Check every app file is in the APK'), { APP: 'app' }), /Command failed/);
});
test('deploy-site.yml: the same website from both layouts, also while main and beta differ; no beta: only the users’ website', () => {
  const out = {}; for (const m of [false, true]) for (const b of [false, true, null]) { const k = `${m}-${b}`, dir = repo(`site-${k}`, m, '1.0.0'); if (b !== null) fs.renameSync(repo(`beta-${k}`, b, '2.0.0'), path.join(dir, 'beta-src')); const t = sh(dir, step('deploy-site.yml', 'Assemble the website')); assert.match(t, b === null ? /no beta branch/ : /beta website: polecam-v2\.0\.0/); const L = list(path.join(dir, 'site')); out[k] = Object.fromEntries(Object.entries(L).filter(([x]) => APP.includes(x.replace(/^beta\//, '').split('/')[0]))); assert.ok(!Object.keys(L).some((x) => /(^|\/)(app|tests|beta-src|site)\//.test(x) && !/(^|\/)src\/app\//.test(x)), 'the addresses stay: no app/ in them'); }
  for (const b of ['false', 'true']) for (const m of ['false', 'true']) assert.deepEqual(out[`${m}-${b}`], out['false-false'], `main ${m}, beta ${b}`); assert.deepEqual(out['true-null'], out['false-null']); assert.match(out['false-false']['beta/manifest.json'], /"name": "G-eSAA Beta", "short_name": "G-eSAA Beta", "v": "2\.0\.0"/); assert.equal(out['false-false']['app.js'], '1.0.0 app.js'); assert.equal(out['true-true']['beta/app.js'], '2.0.0 app.js');
});
test('the two APK workflows: the same steps for the files; the map lists build no APK in either layout', () => {
  for (const n of ["Where the app's files are", 'Copy the app files into the APK', 'Check every app file is in the APK']) assert.equal(step('build-apk.yml', n), step('build-apk-beta.yml', n), n); for (const f of ['build-apk.yml', 'build-apk-beta.yml']) assert.match(wf(f), /paths-ignore: \[[^\]]*'maps\/\*\*', 'app\/maps\/\*\*'/);
});
