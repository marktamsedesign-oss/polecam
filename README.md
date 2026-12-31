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

- **The ODF on the ODN as on Access and Core, pictures only for the OTDR, Stage 2 of the structure guide (beta 8.1 / 2.46.1):** the owner (31 Dec), after trying 8.0, with two photos.
  - **Terminations of the ODF** (photo 1: "can we make the fiber to port termination and deletion be the same with the Access/Core?"; ODN): the same screen, from the same file. Tap a fiber, then a port. A fiber put on a taken port: the one there comes off; nothing changes places by itself any more. **Unterminate**, **Reserve** and **Broken** on a port; **Same numbers**, **Next free ports**, **Custom** or **Not on the ports** for a whole cable; **Pick several** or **F1-24 → P25-48** for many. **As the app sets** puts all of them back.
  - **The ODF on the drawing shows the change** (photo 2: "port1 to fiber 2 and port2 to fiber1, but the ODF on the left side does not reflect the changes. both should shows aligned fiber and ports"; ODN): the ports stand in their own order with the fiber on each written over it, and the LCP's ID under it. A broken port is grey, a reserved one yellow, both in **PORT NOTES** and in the termination plan, in the words of Access. An ODF with no port changed is drawn as before.
  - **An LCP moved to another port or fiber** ("transfer the LCP ID on which port it is being use to accommodate the scenario that a some port of the ODF is damage or some Fibers is damage"; ODN): tap the port, **Move L901 to…**: another port with the same fiber, another fiber on the same port, or another port with its own fiber. The LCP keeps its ID; **Name it by its port** gives it the new port's number, one LCP or all; where another LCP has that number, the two exchange theirs and no port changes. A broken port with an LCP on it is listed as a thing to fix. The **ODN network** page says such a port (**ODF port 50 (F3) · port set on the splicing**); another fiber under **Change** keeps it, **Automatic** gives back the fiber and the port.
  - **OTDR, pictures only** ("remove pdf, otdr only accepts picture, put a photo log[o] instead of text and make a clean look for it"; Access, Core and ODN): one round camera button beside the name of each test. A PDF added with beta 8.0 can still be opened.
  - **The closures' list on the ODN network page** stays open while you read it; it folded by itself a moment later (found by the data link tests on GitHub; ODN).
  - **Stage 2 of the structure guide** (nothing you see changes): the workflows that build the APKs and the website accept the app's files at the top of the repository or in `app/`, for Stage 3. The new steps give the same 136 files as before.
  - **Tests changed on purpose in 8.1** (the owner's words above): the four that put an LCP on another port through the ODF's old panel now do it on the new one, and name it by its port as a step of its own (`link-odn-approval-ends-with-another-odf-port`, `link-odn-ids-with-the-olt-id-in-every-output`, `link-odn-lcp-number-never-given-twice`, `link-odn-spare-port-same-on-every-page`, `_odnids`); no letters A and B with an ODF open, as on Access (`splice-letters-on-the-drawing`, `splice-letters-the-same-everywhere`); `odn-odf-port-on-another-fiber`, `odn-double-click-panel` (both files), `odn-tap-lights-the-way-and-edits-the-odf`, `link-odn-odf-ports-by-hand-on-every-page` (the ODF's new screen; an LCP keeps its ID on another port, it took the port's number before) and `odf-port-double-click-otdr-and-power-meter` (no PDF; the ODF's new screen).
