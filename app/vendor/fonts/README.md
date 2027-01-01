# The fonts of the plan PDF and the Drawing

G-eSAA prints a plan's texts the way the plan template's text styles define them: in the plan PDF and on the Drawing, with the same fonts.
The fonts are open fonts, bundled here so they work with no signal. `gefonts.js` is the one font map both read; `fontdata.js` holds the
fonts' measures and the Hershey stroke fonts (made by `tools/fonts/build.py`: do not edit it by hand).

## The TrueType fonts (`f1/`)

Each file is one of the open fonts below, **changed in two ways**: cut down to the Western characters the plan PDF can print (Windows-1252:
English, Spanish, French, German and the like; no hinting, kerning or ligature tables), and **renamed** (GeSAA Sans, GeSAA Serif …), because
their licences do not let a changed font keep its first name. Nothing else was changed: the outlines and the widths are the fonts' own.
A font's own name table still says where it comes from, its copyright and its licence.

| Files | Name here | Cut from | Prints | Licence | Its text | Bytes |
|---|---|---|---|---|---|---|
| `GeSans-Regular.ttf`, `GeSans-Bold.ttf`, `GeSans-Italic.ttf`, `GeSans-BoldItalic.ttf` | GeSAA Sans | Liberation Sans 2.1.5 | Arial, Helvetica | SIL Open Font License 1.1 | [OFL-Liberation.txt](licences/OFL-Liberation.txt) | 71,932 |
| `GeSerif-Regular.ttf`, `GeSerif-Bold.ttf`, `GeSerif-Italic.ttf`, `GeSerif-BoldItalic.ttf` | GeSAA Serif | Liberation Serif 2.1.5 | Times New Roman | SIL Open Font License 1.1 | [OFL-Liberation.txt](licences/OFL-Liberation.txt) | 75,928 |
| `GeMono-Regular.ttf`, `GeMono-Bold.ttf`, `GeMono-Italic.ttf`, `GeMono-BoldItalic.ttf` | GeSAA Mono | Liberation Mono 2.1.5 | Courier New | SIL Open Font License 1.1 | [OFL-Liberation.txt](licences/OFL-Liberation.txt) | 70,208 |
| `GeSansC-Regular.ttf`, `GeSansC-Bold.ttf`, `GeSansC-Italic.ttf`, `GeSansC-BoldItalic.ttf` | GeSAA Sans C | Carlito 1.104 | Calibri | SIL Open Font License 1.1 | [OFL-Carlito.txt](licences/OFL-Carlito.txt) | 103,604 |
| `GeSerifC-Regular.ttf`, `GeSerifC-Bold.ttf`, `GeSerifC-Italic.ttf`, `GeSerifC-BoldItalic.ttf` | GeSAA Serif C | Caladea 1.001 | Cambria | SIL Open Font License 1.1 | [OFL-Caladea.txt](licences/OFL-Caladea.txt) | 91,836 |
| `GeSansV-Regular.ttf`, `GeSansV-Bold.ttf` | GeSAA Sans V | DejaVu Sans 2.37 | Verdana, Tahoma (narrowed to 0.88) | Bitstream Vera licence; the DejaVu changes are in the public domain; Arev glyphs: the Arev licence | [DejaVu-Bitstream-Vera.txt](licences/DejaVu-Bitstream-Vera.txt) | 65,424 |

22 files, 478,932 bytes. With `fontdata.js` and `gefonts.js` (109,407 bytes) the fonts add 588,339 bytes to the app. A font file is
fetched only when a template uses it (the Drawing, the PDF); all of them are in the offline copy (`SHELL` in `sw.js`).

- **Liberation Sans, Serif and Mono** have the widths of Arial, Times New Roman and Courier New; **Carlito** those of Calibri; **Caladea**
  those of Cambria. **DejaVu Sans** stands in for Verdana and (narrowed) Tahoma: its widths are near theirs, not the same.
- **DejaVu Sans has no italic here** (the machine the fonts were cut on has none): its upright font is slanted by the app.
- **Liberation Sans Narrow is not bundled**: it is not one of the Liberation 2 fonts under the Open Font License (its licence differs).
  Arial Narrow is printed as Liberation Sans narrowed to 0.82 of its width, and the app says so ("Fonts not bundled: … printed as
  Liberation Sans narrowed").
- Any other font a template uses is printed with the nearest of these, and the app says so once for the template: in Administration's
  template check and as a small note on the Drawing.

The fonts were read from the Debian packages `fonts-liberation` 2.1.5, `fonts-crosextra-carlito` 20230309, `fonts-crosextra-caladea`
20200211 and `fonts-dejavu-core` 2.37. Their copyright notices and licences, as those packages and the fonts' own name tables state them,
are in `licences/`, and go wherever the fonts go.

## The stroke fonts (SHX)

A text in an AutoCAD SHX font is drawn as strokes at its line weight, with the **Hershey fonts** (in `fontdata.js`; their sources,
`tools/fonts/hershey/*.jhf`, are in James Hurt's format):

| SHX font | Hershey font | Source file |
|---|---|---|
| simplex, romans, txt, isocp, monotxt (every letter as wide) | simplex roman | `futural.jhf` |
| romand | duplex roman | `futuram.jhf` |
| romanc, complex | complex roman | `timesr.jhf` |
| romant | triplex roman | `timesrb.jhf` |
| italic, italicc | complex italic | `timesi.jhf` |
| italict | triplex italic | `timesib.jhf` |
| scripts | simplex script | `scripts.jhf` |
| scriptc | complex script | `scriptc.jhf` |
| gothice | gothic English | `gothiceng.jhf` |

What was changed: the data are kept as they are (ASCII 32 to 126). The simplex's letters are spaced at the widths of AutoCAD's simplex and
romans, and the app adds strokes of its own for the signs and letters the data do not have (the degree, diameter and plus-minus signs, the
accents, the euro, the bullet, the dashes). Any other SHX font, and a big font, is drawn with the simplex, and the app says so.

**Acknowledgements** (the Hershey fonts' licence asks that they go with the font data; the whole text is in
[licences/Hershey.txt](licences/Hershey.txt)):

- The Hershey Fonts were originally created by Dr. A. V. Hershey while working at the U. S. National Bureau of Standards.
- The format of the Font data in this distribution was originally created by James Hurt, Cognition, Inc., 900 Technology Park Drive,
  Billerica, MA 01821 (mit-eddie!ci-dandelion!hurt).

## Making them again

`python3 tools/fonts/build.py` (needs fontTools and the four Debian packages above) writes `f1/*.ttf` and `fontdata.js`. When a font
changes, give the folder a new name (`f1` to `f2`: `DIR` in the script, and the files in `SHELL` in `sw.js`), so no phone keeps an old file.
Tests: `node --test tests/plan-fonts.test.cjs tests/plan-fonts.spec.cjs`.
