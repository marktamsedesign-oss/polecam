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

- **The lowest-cost design, a broken fiber tagged anywhere, Stages 3 to 5 of the structure guide (beta 8.3 / 2.46.3):** the owner (1 Jan 2027), after trying 8.2.
  - **Auto design proposes the lowest cost, and shows no cost** ("can you propose the lowest cost by design? and then do not show the cost or the calculation. we do not need that."; ODN only): the design that costs least in cables, closures and attachments is the one proposed. Asked whether the main feeder may be left out when that is cheaper, the owner chose **Lowest cost always**: the feeder is shorter, or left out with each sub-feeder from the ODF, and the card says so in words; a large network keeps its feeder. The cost, its parts, the prices, the switch and the offer of 8.2 are gone; a price typed in 8.2 counts no more. In 480 made-up towns the lowest-cost design cost 6% less and had 40% fewer closures than one with a closure at each turn-off, and was never dearer. An LCP standing in a NAP box beside the feeder was taken for a closure that is there already: put right. One limit stays: a sub-feeder is not led past a pole with a NAP or LCP box. A design that is there changes only with **Auto design → All again**.
  - **A broken fiber, tagged anywhere, with what really happened** ("allow it to be set anywhere, on the closure details, on the ODF details, by clicking the fiber … viewable on the other end of that cable connected to it. tag and remarks also to be properly tag what really happen."; Access, Core and ODN): tap a fiber at the ODF or in a closure, then **Tag as broken**, also one that is spliced, in use or on a port. **Broken fibers** in the details has a row for it: **What happened**, **Break at (m)** and from where, **Remarks**, the day and the place it was tagged. The same row is at both ends of the cable and can be changed or taken off at either; the detailed drawing says it at both ends, at an ODF among its port notes; the port it is on is marked. A fiber in use says what it carries: nothing is moved by itself, **Move the work off it** (on an ODN **Move its light**) does it. Several at once: **Pick several**, then **Tag as broken**.
  - **The structure guide, Stages 3, 4 and 5** (`docs/STRUCTURE.md`): everything users receive is in `app/`; our own code is in `app/modules/`, other people's libraries alone in `app/vendor/`; the styles are in `app/css/app.css`; the sheet script in use is `sheet/PoleCam-online-sheet.gs`. Nothing looks or works differently. **Close other G-eSAA tabs when you take this version:** the addresses of these files changed.
  - **Tests changed on purpose in 8.3** (the owner's words above): `odn-auto-design-closures-by-cost`, `odn-auto-design-cost-on-the-card` (the lowest cost by itself, none on the card); `odn-auto-design-again`, `odn-link-proposal-undo` (no feeder and no closure in a small town); `link-odn-closure-id-on-every-page`, `link-odn-corner-pull-off-in-the-app`, `link-odn-closure-in-the-middle-in-the-app`, `link-odn-dummy-nap-on-12c`, `link-odn-surveyed-pole-put-back-later`, `odn-auto-design-unused-poles-hidden`, `odn-cable-ids-kept-by-all-again`, `odn-closures-list-stays-open`, `odn-new-pole-with-your-photo-stays`, `views-side-by-side` (their town is designed with its closures, as a larger network's: `turns` in `_odnroads.cjs`; what they check is the same); `fiber-tagged-broken-in-the-panels` (a reserved fiber can be tagged too); `theme` (the page's colour read on its first frame, as the styles are a file of their own), `workflows-both-layouts` (the old layout with the folders' old names).
