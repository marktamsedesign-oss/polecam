---
paths:
  - "app/dxftpl.js"
  - "app/dxfpdf.js"
  - "app/dxf-worker.js"
  - "app/modules/fonts/**"
  - "src/app/100-*.js"
  - "src/app/110-*.js"
  - "src/app/120-*.js"
  - "src/app/130-*.js"
  - "src/app/140-*.js"
  - "src/app/150-*.js"
  - "src/app/160-*.js"
---

# The plan and the Drawing

## The template's fonts (7.57)

The owner (14 Dec): "The template is the reference: the on-screen Drawing and the exported plan PDF must show text the way the template DXF's text styles define it." Keep these when changing `dxfpdf.js`, the Drawing or Text format:

- **One font map:** `app/modules/fonts/gefonts.js` (`GeFonts.look`), with the measures in `app/modules/fonts/fontdata.js`. The plan PDF (`dxfpdf.js`), the Drawing (`txt()` in `drwPlanPaint`) and Text format all ask it; never a second table, and never stretch a text to a width again. An SHX text is Hershey strokes (`GeFonts.hText`), with the same words as invisible text in the PDF.
- `GeFonts` loads before `dxfpdf.js` (`loadScript` in `app.js`, `importScripts` in `dxf-worker.js`); `dxfpdf.js` loaded alone (a test, a tool) reads the two scripts itself.
- **A font file added or changed:** a new folder (`f1` → `f2` in `fontdata.js`), every file in `SHELL`, its licence in `app/modules/fonts/README.md` and `app/modules/fonts/licences/`. Never bundle a font whose licence was not read. Liberation Sans Narrow is not bundled.
- **The Drawing:** `txt()` in `drwPlanPaint` draws with `GeFonts.css(face)` once the face is loaded (`GeFonts.has`), at its own width; an SHX text as `GeFonts.hText` strokes. Test hooks: `__polecam.drwFonts()`, `__polecam.drwFontNote(on)`.
- **A font problem never stops an export:** it falls back and is named in `pdf.report.fontFail`. A font the app does not carry is said once per template (`S.fontSaid`): a note on the Drawing, a line in Administration's template check; only the fonts the texts use.
- **Tests:** `node --test tests/plan-fonts.test.cjs tests/plan-fonts.spec.cjs tests/regression/*font*`.

## Drawing ids (7.57)

- A cable label's id is `cab:RUN n|a|b` or `cab:LINE i|a|b`, never its words (C9); a street name's is `road:<NAME>@E,N`, the middle of its sheet, never a sheet number (C3). When an id's form changes, the builder renames old ids (`keysNow`, `idsRename`, the step-12 pre-pass) and says so in `report.idsMoved`; the app renames its stores once (`drwIdsMove` in `drwPhGo`). Keep both, and a test with ids of before.
- **Tests:** `tests/regression/street-name-sheet.*`, `tests/regression/cable-label-type.*`, `tests/regression/every-kind-turn-prints.test.cjs` (it follows `report.idsMoved`).

## Photos on the Drawing, and the splicing's sheets (7.70)

README "What changed", beta 7.70 / 2.45.71 (the owner's five pictures, 23 Dec). Keep these:

- **Zoomed in on, a photo is made as large as it stands on the screen** (beta 8.0, the owner, 31 Dec 2026: "the stamp on the photo is blurred even though i zoom it"): `drwSharp`, `drwBigs` in part 110, 1024 then 2048 pixels, its stamp written at that size; 3 kept on a phone, 6 on a computer, none once the Drawing is closed. The exported plan's stamped photos have 1280 pixels. Test: `plan-photo-stamp-sharp-when-zoomed.spec.cjs`.
- **A photo on the Drawing** opens by a double-click or double-tap (`drwDblPhoto`, `drwPhUnder`; two quick taps count as one only within 16 px) and from the card's `#drawCardPh` (a phone in Edit: the card's row stays one row; where the buttons do not fit, `drwCardSync` sets `.tight` and each shows its `data-s`: a new button there needs one). One viewer for all (`#photoView`): zoom by pinch, wheel, `#pvZoom`, keys (`PVZ`, `pvZoom`, `pvFitNow`); a swipe turns the page only while the photo is whole.
- **A NAP's symbol** (`napShape` in `dxftpl.js`): a polyline's curved side stays on its own circle, whichever way it curves; `symOk` / `symExt` in `app/modules/splice/splice.js` keep any symbol in its box. An empty block of the template: the splicing's own symbol.
- **The detailed splicing in rows** (`[E75]` in `splice.js`): only with `model.detRows`, from the project's `set.rows`: given to a splicing not begun yet (`pipe.js` `open`), or by **Arrange** and Start again. The owner: "Nothing you already have moves by itself": without it the drawing is, to the last line, what 7.69 drew. The rows of a kept drawing: `E.det['@fold']` beside `'@pin'` (an older app ignores both and draws one row). Its smallest words print at about 1.4 mm or more.
- **PDF: n sheets** counts every sheet the One PDF has, the CONNECTIONS table's own too.
- **The splicing page on a phone** opens with the panel at its peek (`--peek`), notes of one line (`notesFold`), and a label of one line. A new note there folds likewise.
- **Tests:** `tests/regression/` `drawing-photo-opens-and-zooms`, `splice-phone-drawing-first`, `splice-arrange-lays-in-rows` (`.spec.cjs`), `nap-symbol-lines-stay-in-its-box`, `splice-detailed-in-rows` (`.test.cjs`); a made-up 10 km loop in `tests/splice-loop-fixture.cjs`.

## The As-Built's plan is the As-Plan's (7.70)

README "What changed", beta 7.70 / 2.45.71 (the owner, 23 Dec: "why is the asplan and asbuilt differ?"). Keep these:

- **An As-Built just started draws what its As-Plan draws**, to the last item: `asbDrw` makes the As-Plan's Drawing pack (`drwPack`) on the new record ids and `asbDrwPut` puts it in (`drwTake`), the places kept and the roads too. A new project field of the Drawing goes in `drwPack` as always, and then comes along. `ASB_OWN` lists what stays the As-Built's own (its details, its date, its picks of a KMZ, which `asbRefMake` carries).
- **What an As-Plan's plan adds by itself** (loops, groundings: rules that run on an As-Plan only) is written on the As-Built's records as answers (`asbAuto`, `asbAns`; a loop on some of the cables: the record's `loopF`). A new automatic rule for As-Plans needs its answer there. `fromPlan.gnd`: an As-Built whose plan grounds only the marked poles.
- **The new ids keep the As-Plan's id order** (`asbBuild`): a pair of poles is kept as "a|b" in that order.
- **An As-Built made before 7.70** is never changed by itself (`asbOld`, `asbAskDrw` once, `asbTakeDrw`: one Undo step, `whole`). It keeps the answers it already has.
- **The CEF pages** say what the project is (`planKind`): AS-PLAN or AS-BUILT.
- **Test:** `tests/regression/asbuilt-plan-same-as-asplan.spec.cjs`.
