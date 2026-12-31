# The joining script of `app.js`

`app.js` is made from the parts in `src/app/` (docs/STRUCTURE.md, Move 2). Change a part, never `app.js`.

| Command | What it does |
|---|---|
| `node tools/build/app-js.cjs` | Writes `app.js` from the parts, in name order. Nothing is changed or shortened. Commit the part and `app.js` together. |
| `node tools/build/app-js.cjs --check` | Fails when `app.js` is not what the parts make. `tests/structure.test.cjs` checks the same. |
| `node tools/build/app-js.cjs --where 20000` | The part and line that line 20000 of `app.js` comes from (for an error in the app log). |
| `node tools/build/split-app-js.cjs` | Used once, on 2.45.88, to cut `app.js` into the 61 parts. It stops when `src/app/` is there. |
