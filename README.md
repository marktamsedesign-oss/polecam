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
python3 -m http.server 8000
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

1. Change `VERSION` in `sw.js`, `version` at the end of `tutorial.js`, and `APP_VER` (on beta, `APP_BETA` too) in `src/app/060-map-tiles.js`, and join the parts. The numbers must be the same, or phones never take the new version.
2. Write the release under **What changed** below. The release that was there moves to [docs/changelog/](docs/changelog/).
3. A push to `beta` builds the beta APK and the website's `/beta/` copy, for the testers. A push to `main` builds the users' APK and the website.

The website's users get the new version the next time they open the app with a signal. APK users get it when they install the new APK. Projects stay.

## Where things are

| Place | What is in it |
|---|---|
| `index.html` | Every screen, and the styles |
| `app.js` | The app: camera, GPS, map, records, exports. **Made from `src/app/`**, never edited by hand |
| `src/app/` | The 61 parts of `app.js` (listed in [docs/STRUCTURE.md](docs/STRUCTURE.md), section 13) |
| `core.js` | Coordinates (UTM 51N), EXIF, ZIP, KML, DXF, CSV; what a file from outside may bring in |
| `dxftpl.js`, `dxfpdf.js`, `dxf-worker.js` | The plan on the company template, its PDF, and the worker that makes them |
| `reports.js`, `forms.js` | Excel and PDF writers; the Deficiency List form |
| `glyphs.js`, `ocr-worker.js` | The reader of painted pole IDs |
| `tutorial.js` | The Tutorial's topics and steps |
| `sw.js` | The offline copy of the app: one whole version at a time |
| `manifest.json`, `org.json`, `icons/`, `brand/`, `sample/`, `maps/` | Installing it as an app; the organisation's list; pictures and logos; the sample project; the areas of the map packs |
| `vendor/cef/` | The CEF plan's page |
| `vendor/splice/` | The splicing details of Core and Access: the drawing engine and its page |
| `vendor/odn/` | ODN (FTTH): the network, Auto design, splicing, loss budget, KMZ, and the reader of a power meter's photo (`meternet.js`, `ppocr/`) |
| `vendor/globe/` | The Globe: a table-top plan on a computer |
| `vendor/cmd/` | What several pages share: the command line, box select, text edit, zoom |
| `vendor/projfold/`, `vendor/cableid/`, `vendor/satclose/`, `vendor/synth/` | Project folders; cable IDs; satellite close-ups; a client's own plan template |
| `vendor/fonts/`, `vendor/icons/` | Fonts and landmark icons, made by `tools/` from open sources (licences beside them) |
| `vendor/leaflet/`, `pdf-lib/`, `protomaps/`, `qr/`, `tesseract/` | Other people's libraries, unchanged (licences beside them) |
| `tests/` | Every test; `tests/regression/` locks each fix the owner was shown. The Google Sheet script in use (v2.43.13) is in `tests/regression/v243/sheet/` |
| `tools/` | What only developers run: joining `app.js`, the DXF templates, fonts, icons, road packs, the readers' training |
| `docs/` | The guide, the structure, map packs, older releases |
| `.github/workflows/` | The APKs, the website, the tests and the data link check |

Map data © OpenStreetMap contributors (ODbL); offline packs from the Protomaps basemap build. Satellite imagery © Esri, online only. TomTom close-ups (beta 7.60 / 2.45.61, sheet script v2.43.12) are off until the sheet turns them on, and their use is counted in the sheet's **Map use** tab.

## What changed

- **Nine points of the beta, and the files put in order (beta 8.0 / 2.46.0):** the owner (31 Dec), after 7.86, with six photos and the structure guide.
  - **Auto design, an LCP is not put at the end of a road** (photo 1: "dont put as much as possible the LCP at the end of the road since the branches will come after"; ODN): the 1:4 stands with a NAP on a street that goes on; at a dead end only where nothing else keeps the limits. On 1,200 made-up towns the LCPs at a dead end went from 355 to 76 of 4,299 (Version 1) and from 201 to 57 of 3,867 (Version 2), with as many LCPs as before. A design that is there changes only with **Auto design → All again**.
  - **Double-click an ODF port for its tests** (photo 2: "to trigger from to add OPM and OTDR results with picture for OPM or Picture/PDF on a OTDR … not limited to the Port being use by the project"; Access, Core and ODN): a double-click, or a double-tap on a phone, on any port of an ODF opens that port: the OTDR length with pictures or PDFs (20 MB each at most), the power meter's reading with pictures. A port the project doesn't use is listed under **Other ports tested**. The Excel file has them; the pictures and PDFs go with the project.
  - **Loss budget: all info** (photo 3: "add more to view all info including its calcualtion same with the ODN"; Access and Core): **All info: how it is worked out** shows each line: the cable by its length, the splices, the connectors, the termination, each with its number and value, and they add up to the budget.
  - **The letters A, B, C on the drawing** (photo 4: "allow the user to see the same label A or B and C on the single line/detailed splicing"; Access, Core and ODN): with a closure's panel open, its letters stand on its cable ends on the single line and the detailed splicing. They are a reference on the screen: no file has them.
  - **A closure at its pole on the plan** (photo 5: "the closure CL-0001 located on pole DP-065 is not properly/cleanly placed on that pole"; ODN): the closure keeps its pole's place in the road and the boxes stand after it; its label, the ODF's and the arrows of the cables' names keep clear of each other and end on what they name. On 60 made-up layouts a closure stood 10.6 m from its pole on average, now 2.9 m. The plans of Access and Core are as they were.
  - **An ODF port on another fiber** (ODN, as on Access: "some ODF has 2 main feeder terminated to it"): open the ODF on the splicing: pick a port and a fiber of any feeder, several at once, or type **P25-48 → F1-24**. What was there changes place with it. An LCP's ID goes with its port, on the records, the map, the plan and the KMZ too. **In order, by the rules** puts them back.
  - **The stamp on a photo can be read** (photo 6: "blurred even though i zoom it"; every network type): a photo zoomed in on in the Drawing is drawn as large as it stands on the screen, its stamp with it. The exported plan's stamped photos are larger (1280 pixels, were 800), so a plan's ZIP is larger too.
  - **Link along the roads: new poles in long spans** ("add new poles in spans over 75 m? Yes, it should be and let the user adjust that pole if needed"; Access, Core and ODN): each new span over 75 m between two poles gets a new pole. In every proposal a new pole can be **dragged** to its place before **Accept**, and tapped to leave it out. The BOQ counts them on every network type (*Size not set* until you set it).
  - **The version at the top left again** ("bring back the version and new version capture on the upper left button"): on a phone too, one small button with the version. A newer version is marked there (**New version**, on a phone **NEW**) until you take it: one tap gets it. In the Android app it looks at the website's number by itself and opens the page with the new APK. On a phone the kind of project (AS-PLAN) stands above its name, which has more room than before.
  - **Undo of a design pressed right after Accept** (found by the tests; ODN): on a slow device the app could be writing the NAP and LCP IDs at that moment, and the design before did not come back whole. The two wait for each other now.
  - **The files in order** (the structure guide, moves 1 to 3; nothing you see changes): `docs/STRUCTURE.md` says where everything goes; `app.js` is made from the 61 parts in `src/app/`; the README, the guide, the older releases and Claude's rules are files of their own. Moves 4 to 7 come later, one stage at a time.
  - **Tests changed on purpose in 8.0** (the owner's words above): `odn-double-click-panel` (an ODF port can be put on another fiber; it was refused), `ui-project-name-has-room` and `v243/t243a` (the version, with the BETA tag, is in a phone's top bar again; more of the project's name must show than before). `tests/offline.spec.cjs` checks the new mark too.
