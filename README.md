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

1. Change `VERSION` in `sw.js` and `APP_VER` (on beta, `APP_BETA` too) in `src/app/060-map-tiles.js`, and join the parts. The numbers must be the same, or phones never take the new version.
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

- **A Temporary folder for imports, a label's arrow where you want it, tests at both ODFs with a loss budget, one letter per cable end, the closure opens as the closure (beta 7.86 / 2.45.88):** the owner (30 Dec), after 7.85, with twelve photos.
  - **Temporary** ("i want a temporary folder for this kind of opening of kmz or on every import … if the app closes or restarted, it will be not saved on the layer. It will only be saved if it will transfer to my places or via a make permanent option"; a computer): a KMZ opened with the app, **Import** and a dropped file go in the folder **Temporary**, last in the Layers; closed or started again, it is gone, with its photos. **Keep** (or right-click → **Make permanent (My Places)**), or a drag to another place of the Layers, saves it. **Import** in a folder's own right-click menu goes in that folder, and the Import box can name a saved place. What you had is as it was; what is drawn never goes in Temporary; a backup of the Globe leaves it out; a new version of the app does not load by itself while something is in it.
  - **Auto design, the shortest way** (photo 1: "it should always take the shortest path and attachment needed to get to nearby NAPS as branching … propose also poles on span greater than 75m for 2 existing poles/attachments"; ODN): a branch goes the shortest way between its boxes, not by a place where a Dummy NAP was; a span of more than 75 m (measured, without the allowance the plan's lengths have) between two existing poles gets a new pole; no cable goes past a pole on its way.
  - **An LCP stays with its first NAP** (photos 5 to 7: "LCP must not be separated with its first NAP along the way nor it should have its own box aside from closure"; ODN): no box of an LCP alone. On 150 made-up towns of each kind: 9 alone before on roads with gaps, 0 now, with at most 1% more LCPs. A design that is there changes only with **Auto design → All again**.
  - **A lit link is never on a cut fiber** (photo 2: "also highlighted cut fibers from reused fiber that should not connected physically to selected LCP"; ODN): a piece of a fiber that is cut before the 1:4 is not lit on the splicing, the map or the Drawing.
  - **The highlight only when a NAP is clicked** (photo 4: "highlight will only be trigger when i click a nAP on the map, drawing or on the splicings"; ODN, Access and Core): a tap on a pole, its number or a label near a NAP lights nothing. A NAP, a Dummy NAP, an LCP, a closure and an ODF tapped themselves on the map and the Drawing still light their own link; **Highlight its link** stays in the menu.
  - **A closure opens as the closure** (photos 8 and 9: "my intention is to see the splicing inside CL-0001 … shows a nAP box ports model instead of the same model as CL-0002"; ODN): the round base, its cables and their splices, where an LCP and a NAP stand on its pole too; no NAP is lit by it.
  - **One letter per cable end** (photos 10 and 11: "the letter label is not align"; Access, Core and the ODN): A, B, C the same on the single line, the ports, the two lists and the fibers' headings.
  - **OTDR and power meter at either ODF, and a loss budget** ("allow also to add a OPM and OTDR Test on either ODF ports of both ends … copy the input from one end to the another with note where it came from. add also budget loss for access and core"; Access and Core): on the page of an ODF or a Dummy NAP. The values are the same test form's as on the ODN, with no splitters: 0.35 dB a km at 1310 nm (0.29 at 1490, 0.25 at 1550), 0.15 a splice, 0.25 a connector (one at each ODF, two for a patch cord), 0.6 termination; each can be changed for the project in **Loss values**. The termination plan says **READ AT** beside a copied reading; an Excel file has the budgets and the tests.
  - **A label's arrow** (photo 3: "allow the user to point the labels arrow where it should be based on user preference. allow also the user to hide the labels arrow (this is applicable to all labels on the plan and CEF)"): on the Drawing (ODN, Access and Core) and the CEF plan: the handle at its tip, **Point arrow**, **Show arrow**, **Arrow auto**; in the DXF, the PDF and the sheets too. It travels with the project.
  - **The stamp** (photo 12): no "(pin adjusted)" on the photo's stamp (the record keeps it), and **Same stamp on the plan's photos** is on; a project with a Plan style of its own keeps its choice.
  - **Five gaps in the new settings** (the owner's prompt of 30 Dec; all with the online sheet script v2.43.13, which stays as it is; with an older script the app works as before):
    - **An invite** sends your details only to your own company's online sheet. A link that belongs to another one: nothing is sent, nothing changes, and the app says so.
    - **Setup** closes after 5 minutes away also on a phone that was asleep: it asks the PIN again.
    - **The sheet's Admin key** of an older version that is still unlocked on a phone: Admin says so, with **Lock it with the PIN** and **Remove it from this phone**. A phone that is no admin's any more, or that was signed out, forgets the keys it kept.
    - **Setup opens on the phone you use for it** also when the online sheet doesn't answer or has lost its copy: that phone keeps the list's key locked with the PIN (never readable, and in no link). Put the sheet's new address in Setup and send: the phone confirms its email once there.
    - **A rule typed without a signal** (or with a sheet that doesn't answer) is saved by itself when it is back, while Admin is open; leaving Admin with something not saved asks, by name: **Stay**, **Leave without saving**, **Try again**. The permissions and the map packs too. Back pressed again right after that question leaves, and says what was not saved.
  - **Auto design and Link like a planner:** a pole you tapped out comes back with a second tap, also where a new pole now stands in its place.
  - **Tests changed on purpose in 7.86** (the owner's words above): `setup-key-forgotten` (a phone used for Setup now keeps the key locked with the PIN; it still keeps no readable key); the stamp: `tests/geotag-plan-stamp.spec.cjs` and `tests/plan-export.spec.cjs`, and the switch named in `tests/drawing-fixes.spec.cjs`, `tests/splice-s40.spec.cjs` and `_splice-app.cjs`; Auto design: `odn-auto-design-fewest-lcps` (at most 9.5% over the fewest, was 8%), `odn-dummy-nap-only-far-from-a-nap-box` and `odn-turn-at-a-crossing-always-held` (their made-up towns' counts), `odn-link-like-planner` (an 80 m span gets a pole); the letters: `tests/splice-s35.spec.cjs`; a label's arrow: `tests/drawing-tools.spec.cjs` (a cable label's tip leaves its cable when it is dragged off it); Temporary: `kmz-opened-with-the-app-goes-to-map-layers` (the folder is in its list), `tests/globe.spec.cjs` and `_globe.cjs` (they choose a saved place in the Import box). New ones: the files under "Beta 7.86 / 2.45.88" in `tests/regression/REQUIRED.txt`.
