# The Google Sheet script

`PoleCam-online-sheet.gs` is the script in use on the company's online sheet (v2.43.13): the one to paste into the sheet's Apps Script. How: [docs/GUIDE.md](../docs/GUIDE.md), "Updating the script".

- A new version is a new numbered file in `tests/regression/v243/sheet/` with its tests, and the same file copied here. `tests/sheet-script.test.cjs` fails when this one is not the newest numbered one.
- The numbered files stay where they are: the tests run the older versions too. `…-TEST.gs` is for a test sheet.
- It holds the sheet's ID: never print that line, in a test's output either.
