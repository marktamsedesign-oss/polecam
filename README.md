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
| `app/index.html` | Every screen |
| `app/css/app.css` | The app's own styles |
| `app/app.js` | The app: camera, GPS, map, records, exports. **Made from `src/app/`**, never edited by hand |
| `src/app/` | The 61 parts of `app.js` (listed in [docs/STRUCTURE.md](docs/STRUCTURE.md), section 13) |
| `app/core.js` | Coordinates (UTM 51N), EXIF, ZIP, KML, DXF, CSV; what a file from outside may bring in |
| `app/dxftpl.js`, `dxfpdf.js`, `dxf-worker.js` | The plan on the company template, its PDF, and the worker that makes them |
| `app/reports.js`, `forms.js` | Excel and PDF writers; the Deficiency List form |
| `app/glyphs.js`, `ocr-worker.js` | The reader of painted pole IDs |
| `app/tutorial.js` | The Tutorial's topics and steps |
| `app/sw.js` | The offline copy of the app: one whole version at a time |
| `app/manifest.json`, `org.json`, `icons/`, `brand/`, `sample/`, `maps/` | Installing it as an app; the organisation's list; pictures and logos; the sample project; the areas of the map packs |
| `app/modules/cef/` | The CEF plan's page |
| `app/modules/splice/` | The splicing details of Core and Access: the drawing engine and its page |
| `app/modules/odn/` | ODN (FTTH): the network, Auto design, splicing, loss budget, KMZ, and the reader of a power meter's photo (`meternet.js`, `ppocr/`) |
| `app/modules/globe/` | The Globe: a table-top plan on a computer |
| `app/modules/cmd/` | What several pages share: the command line, box select, text edit, zoom |
| `app/modules/projfold/`, `app/modules/cableid/`, `app/modules/satclose/`, `app/modules/synth/` | Project folders; cable IDs; satellite close-ups; a client's own plan template |
| `app/modules/fonts/`, `app/modules/icons/` | Fonts and landmark icons, made by `tools/` from open sources (licences beside them) |
| `app/vendor/leaflet/`, `pdf-lib/`, `protomaps/`, `qr/`, `tesseract/` | Other people's libraries, unchanged (licences beside them) |
| `sheet/` | The Google Sheet script in use |
| `tests/` | Every test; `tests/regression/` locks each fix the owner was shown. The older numbered versions of the sheet script are in `tests/regression/v243/sheet/` |
| `tools/` | What only developers run: joining `app.js`, the DXF templates, fonts, icons, road packs, the readers' training |
| `docs/` | The guide, the structure, map packs, older releases |
| `.github/workflows/` | The APKs, the website, the tests and the data link check |

Map data © OpenStreetMap contributors (ODbL); offline packs from the Protomaps basemap build. Satellite imagery © Esri, online only. TomTom close-ups (beta 7.60 / 2.45.61, sheet script v2.43.12) are off until the sheet turns them on, and their use is counted in the sheet's **Map use** tab.

## What changed

- **A hidden project hides all of it, the link highlighter on Whole splicing, the map's credit off the camera button (beta 8.4 / 2.46.4):** the owner (1 Jan 2027), after trying 8.3, with three photos.
  - **An unticked project leaves nothing on the map** (photo 1: "disabling or hiding the project layers does hide the NAP Boxes. please fix."; a computer; Access, Core and ODN): the NAP boxes, LCPs, Dummy NAPs, closures and their IDs, the areas, the highlighted link and a proposed design are hidden with the pins and cables, and come back with the tick. Whatever is added to the map later is hidden too.
  - **The link highlighter on Whole splicing** (photo 2: "on the link highligther, can you allow it also on the Whole Splicing?"; Access, Core and ODN): tap a NAP, a port, a fiber or a splitter on the single line or the detailed drawing and its link is lit from end to end, with its name at the foot. It is the same link as on the sheets, the Map and the Drawing: lit on one, it is lit on all. ✕, Esc, the phone's Back or a tap on empty paper lets go of it. The saved file has no highlight. On a closure it is as on the sheets: on Access and Core its link is lit, on the ODN it is not.
  - **The map's credit no longer lies over the camera button** (photo 3: "fix this overlapping imagery esri, vantor, earthstar geographics on the camera button of mobile version."; phones and tablets): it is at the left of the button, on two or three small lines, clear of every button with the camera button in the middle, at the right or at the left. On a computer it stays at the bottom right.
  - **New tests:** `project-unticked-hides-all-of-it`, `link-highlight-on-whole-splicing` (data link 67), `map-credit-clear-of-the-camera-button`.
  - **Not tested:** a real phone and the real APK (the tests use a phone's screen size in a browser), and the online sheet.
