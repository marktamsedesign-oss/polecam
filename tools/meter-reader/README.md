# The reader of a power meter's photo: how it is made

`app/modules/odn/meternet.js` reads the number, the unit and the wavelength on a power meter's screen, on the device, with no signal. It holds two small networks made for this one thing (240 thousand numbers, 0.4 MB):

- **Det** looks at the whole picture and marks the middle of each word.
- **Rec** reads the letters of one word.

A number they are not sure of is read again by a second reader, PaddleOCR's English letter reader (`app/modules/odn/ppocr/`, Apache 2.0, 1.9 MB), and what most of the readings say is taken (`number`). The inner arithmetic is `kernel.wat` (WebAssembly SIMD, 749 bytes; in the file as text), plain JavaScript where a device has none.

Rules in the same file (`word`, `reading`) then say which word is the reading, at which wavelength and in which unit. The rules are plain code and are changed by hand; the networks are trained, never edited.

They were trained only on made-up screens drawn by `gen.py`: segment digits, dot matrix and printed ones; one wavelength or a row for each; REF, watts, clock, battery, Pass and Fail; every shade; turned, blurred, with glare and grain. No picture of a real meter, name or logo is in this repository. **Never commit a real photo**; keep them in `tests/private/`.

## Train it again

On a computer with Python 3 (PyTorch, OpenCV, NumPy, Pillow, fontTools, brotli) and Node. About four hours on four cores, in rounds (step 3 again and again, from what is there).

1. The open fonts the screens are drawn with (all OFL or Bitstream Vera): in a folder `fonts`, each unpacked in its own folder, from npm: `dseg`, and of `@fontsource`: `roboto`, `roboto-mono`, `roboto-condensed`, `open-sans`, `arimo`, `barlow-condensed`, `dejavu-sans`, `source-code-pro`, `inconsolata`, `share-tech-mono`, `orbitron`, `vt323`, `press-start-2p`, `pixelify-sans`. (`npm pack dseg`, then `tar xzf`.) `FONTS` names another folder.
2. The screens: `mkdir data`, then `python gen.py 0 600 data`, `python gen.py 1 600 data` … to 75 (several at a time; `SEED=5000` for other ones). The last two are kept for checking.
3. The training: `python train.py rec 60 2` and `python train.py det 45 2` (minutes, processor cores). To go on from what is there: `python train.py rec 60 2 rec.pt`.
4. Into the app: `python export.py`, then `node pack.cjs`. (The second reader: `python ppexport.py en_PP-OCRv4_rec.onnx pp`, then `pp.json` and `pp.bin` as `en-rec.json` and `en-rec.bin`. Only for another model.)
5. The tests: `node --test tests/regression/odn-meter-reading-not-the-wavelength.test.cjs tests/regression/link-odn-meter-photo-each-wavelength.spec.cjs tests/regression/link-odn-meter-photo-read-and-its-unit.spec.cjs`. Their screens are drawn by other code (`tests/regression/_meter.cjs`) than the ones trained on.

A meter it reads badly: draw screens like it in `gen.py` (its layout, its digits, its colours), then steps 2 to 5.
