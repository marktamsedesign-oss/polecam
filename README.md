# G-eSAA

**G-eSAA: Geo electronic Survey, Audit & Acceptance** (first called *PoleCam Survey*). One field app for the survey, audit and acceptance of outside plant (poles, fiber cables, sites). It takes geotagged photos of the poles, checks each pin against GPS, and makes the reports and drawings from them: the plan (DXF and PDF), the CEF plan, the splicing details, the BOQ, the KMZ, the Excel and PDF forms.

- It works with no signal: the app and the projects stay on the device.
- It is one set of files, used three ways: a website (GitHub Pages), an offline web app (service worker) and an Android APK (Capacitor).
- Three network types: **Core**, **Access** and **ODN** (FTTH).
- Its old name *polecam* stays in the storage, the links, the data files and the Android app ID, so every phone keeps its projects.

| You want to | Read |
|---|---|
| Use the app, or set up the company list, the online sheet and the APK's keys | [docs/GUIDE.md](docs/GUIDE.md), and the Tutorial in the app |
| Find a file, or know where new code goes | [docs/STRUCTURE.md](docs/STRUCTURE.md) |
| Work on it with Claude | [CLAUDE.md](CLAUDE.md) and `.claude/rules/` |
| Make offline map packs | [docs/MAP-PACKS.md](docs/MAP-PACKS.md) |
| Know what changed in an older release | [docs/changelog/](docs/changelog/) |

## Run it

It is plain HTML and JavaScript: nothing to install or build.

```bash
python3 -m http.server 8000 -d app
```

Open `http://localhost:8000` in Chrome. The camera and GPS need `https` or `localhost`.

## Change it

`app.js` is made from the parts in `src/app/`. Change the part, then join them:

```bash
node tools/build/app-js.cjs
```

Commit the part and `app.js` together. Every other file is edited as it is.

## Test it

```bash
python3 tests/run_all.py
```

This runs every test and prints *n of n* for each file. The setup, the quick tests and what each file checks: [tests/README.md](tests/README.md).

## Release it

1. Change `VERSION` in `app/sw.js`, `version` at the end of `app/tutorial.js`, and `APP_VER` (on beta, `APP_BETA` too) in `src/app/060-map-tiles.js`, and join the parts. The numbers must be the same, or phones never take the new version.
2. Write the release under **What changed** below. The release that was there moves to [docs/changelog/](docs/changelog/).
3. A push to `beta` builds the beta APK and the website's `/beta/` copy, for the testers. A push to `main` builds the users' APK and the website.

The website's users get the new version the next time they open the app with a signal. APK users get it when they install the new APK. Projects stay.

## Where things are

| Place | What is in it |
|---|---|
| `app/` | **Everything users receive**, and nothing else: what is below down to `app/vendor/` |
| `app/index.html` | Every screen, and the styles |
| `app/app.js` | The app: camera, GPS, map, records, exports. **Made from `src/app/`**, never edited by hand |
| `src/app/` | The 61 parts of `app.js` (listed in [docs/STRUCTURE.md](docs/STRUCTURE.md), section 13) |
| `app/core.js` | Coordinates (UTM 51N), EXIF, ZIP, KML, DXF, CSV; what a file from outside may bring in |
| `app/dxftpl.js`, `dxfpdf.js`, `dxf-worker.js` | The plan on the company template, its PDF, and the worker that makes them |
| `app/reports.js`, `forms.js` | Excel and PDF writers; the Deficiency List form |
| `app/glyphs.js`, `ocr-worker.js` | The reader of painted pole IDs |
| `app/tutorial.js` | The Tutorial's topics and steps |
| `app/sw.js` | The offline copy of the app: one whole version at a time |
| `app/manifest.json`, `org.json`, `icons/`, `brand/`, `sample/`, `maps/` | Installing it as an app; the organisation's list; pictures and logos; the sample project; the areas of the map packs |
| `app/vendor/cef/` | The CEF plan's page |
| `app/vendor/splice/` | The splicing details of Core and Access: the drawing engine and its page |
| `app/vendor/odn/` | ODN (FTTH): the network, Auto design, splicing, loss budget, KMZ, and the reader of a power meter's photo (`meternet.js`, `ppocr/`) |
| `app/vendor/globe/` | The Globe: a table-top plan on a computer |
| `app/vendor/cmd/` | What several pages share: the command line, box select, text edit, zoom |
| `app/vendor/projfold/`, `app/vendor/cableid/`, `app/vendor/satclose/`, `app/vendor/synth/` | Project folders; cable IDs; satellite close-ups; a client's own plan template |
| `app/vendor/fonts/`, `app/vendor/icons/` | Fonts and landmark icons, made by `tools/` from open sources (licences beside them) |
| `app/vendor/leaflet/`, `pdf-lib/`, `protomaps/`, `qr/`, `tesseract/` | Other people's libraries, unchanged (licences beside them) |
| `tests/` | Every test; `tests/regression/` locks each fix the owner was shown. The Google Sheet script in use (v2.43.13) is in `tests/regression/v243/sheet/` |
| `tools/` | What only developers run: joining `app.js`, the DXF templates, fonts, icons, road packs, the readers' training |
| `docs/` | The guide, the structure, map packs, older releases |
| `.github/workflows/` | The APKs, the website, the tests and the data link check |

Map data © OpenStreetMap contributors (ODbL); offline packs from the Protomaps basemap build. Satellite imagery © Esri, online only. TomTom close-ups (beta 7.60 / 2.45.61, sheet script v2.43.12) are off until the sheet turns them on, and their use is counted in the sheet's **Map use** tab.

## What changed

- **The whole splicing in one piece, the ODF as a closure, closures by cost, broken fibers (beta 8.2 / 2.46.2):** the owner (1 Jan 2027), after trying 8.1, with five photos and a video.
  - **Whole splicing** ("a page ( not part of pdf export) for single line diagram and detailed splicing that shows the whole splicings without slices"; Access, Core and ODN): **Whole** on the splicing (on a phone under **More**) shows the single line or the detailed splicing in one piece, from the ODF to the last box, with a line wherever the sheets say "see sheet". Drag it, pinch or scroll to zoom. **Save file** gives a PDF of two large pages for anyone without the app; the plan's ZIP has it too, once the splicing was started. The A3 sheets and their PDF stay as they are.
  - **Cable Entry** (photos 3 and 4; all three types): the picture of the cables at a closure, a NAP box or a Dummy NAP is headed **Cable Entry**, and an ODF has one now. The ODN's ODF has its ports in the rows of Access and Core. Words that said things twice are gone.
  - **Splices inside an ODF** ("allow splicing to a different cable acting as a closure all inside the ODF"; all three types): tap two cables in the ODF's Cable Entry and splice their fibers as in a closure. They are on no port, are drawn in the ODF's box, and count in the BOQ.
  - **Ports in their own order** (photo 1: "allow the user to see ODF ports arranged by its ports order"; all three types, a Dummy NAP as an ODF too): a port taken off stays in its place on the drawing.
  - **Letters directly above their cable** (photo 2; all three types): the line from the letter is gone.
  - **Nothing moves on a tap** (video 1: "clicking ODF ports move the screen on the right which is i do not like"; all three types, every element with ports): what you tap stays under your finger, and the drawing stays where it is.
  - **Typed changes** ("Do every order, but this time have a helper"; all three types): every order of the line is done, in one step of Undo. Keys above the line write **F**, **to**, **P**, **off** and the comma; **to**, **>** and **->** are the arrow.
  - **A fiber tagged broken, a reserved port seen in the closures** (all three types): tap a fiber in a closure, then **Tag as broken**. A port marked **Reserve** or **Broken** at the ODF is now said on its fiber in every closure it passes, in the panel and under the closure on the detailed drawing. On an ODN, a light on a broken fiber is listed, and **Move its light** puts it on a free one.
  - **Auto design, the fewest closures by cost** ("can the app decide when to put a closure in a more economical way?"; ODN only): a sub-feeder starts at the ODF, or at a closure before its corner, where running it beside the feeder costs less than a closure of its own. Your prices: a closure 35,000, 72C 768 and 12C 320 a metre, 450 for an attachment a year. An attachment is counted for 5 years: that number is ours, change it on the card with the prices. Another cable size is priced on the line between those two. The card says what the design costs and what it saves. The feeder stays the main trunk, whole; a shorter feeder or none is offered with its price, never done by itself. A Dummy NAP is not in the sum (no price given). A design that is there changes only with **Auto design → All again**.
  - **Tests changed on purpose in 8.2** (the owner's words above): `splice-letters-on-the-drawing`, `splice-letters-the-same-everywhere`, `splice-s36` (letters above the cable with no line; an ODF's cables have theirs again); `odn-double-click-panel`, `link-odn-odf-ports-by-hand-on-every-page`, `odf-port-double-click-otdr-and-power-meter` (the ODF's ports in Access's design, Cable Entry, no scrolling to the port's box); `splice-s35`, `splice-s37`, `splice-s38`, `splice-s39`, `splice-edit` (counts on the buttons, less text); `splice-toolbar-fits-phone`, `odn-splicing-edit-tools-as-access` (the button **Whole**); `_splice-app.cjs` can open a phone.
