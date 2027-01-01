PaddleOCR's English letter reader (en_PP-OCRv4_rec), Copyright (c) PaddlePaddle Authors, https://github.com/PaddlePaddle/PaddleOCR
Licensed under the Apache License, Version 2.0: LICENSE-paddleocr.txt.
Changed for this app (beta 7.81): its steps written out as en-rec.json and its numbers in 8 bits in en-rec.bin (tools/meter-reader/ppexport.py, from the ONNX file of the npm package paddle-ocr-onnx-models 0.2.0). Its answers are otherwise its own.
Used by modules/odn/meternet.js as the second reader of a number on a power meter that the app's own reader is not sure of.
