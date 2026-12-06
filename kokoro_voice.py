#!/usr/bin/env python3
"""Free voice for a batch with Kokoro, in place of vidIQ voiceover (no credits).

  python3 kokoro_voice.py batches/DATE.json [voice] [speed]     defaults: am_michael 1.08
  python3 batch.py build batches/DATE.json batches/DATE.kokoro.json [--stills]

Kokoro-82M is an open voice model under Apache 2.0, so the audio can be used on a monetized
channel. The model files (about 350 MB) download once into models/, which is not committed.
Each line becomes work/kokoro/<hash>.wav, and batches/DATE.kokoro.json lists them in the same
shape as a vidIQ voice result, so batch.py times scenes to them exactly as before.
"""
import hashlib
import json
import os
import sys
import urllib.request

import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.join(ROOT, "models")
OUT = os.path.join(ROOT, "work", "kokoro")
RELEASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
FILES = ["kokoro-v1.0.onnx", "voices-v1.0.bin"]
PAD_IN, PAD_OUT = 0.03, 0.18  # seconds of air kept before and after each line


def model_files():
    os.makedirs(MODELS, exist_ok=True)
    paths = []
    for name in FILES:
        path = os.path.join(MODELS, name)
        if not os.path.exists(path):
            print("downloading", name)
            urllib.request.urlretrieve(RELEASE + name, path + ".part")
            os.replace(path + ".part", path)
        paths.append(path)
    return paths


def batch_lines(batch_path):
    batch = json.load(open(batch_path))
    lines = []
    for s in batch["shorts"]:
        if "spec" in s:
            spec = json.load(open(os.path.join(ROOT, s["spec"])))
            lines += [ln["text"] for ln in spec["voice"]["lines"]]
    return lines


def trim(samples, sr):
    loud = np.where(np.abs(samples) > 0.01)[0]
    if len(loud) == 0:
        return samples
    start = max(0, loud[0] - int(PAD_IN * sr))
    end = loud[-1] + int(0.05 * sr)
    return np.concatenate([samples[start:end], np.zeros(int(PAD_OUT * sr), dtype=samples.dtype)])


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    batch_path = sys.argv[1]
    voice = sys.argv[2] if len(sys.argv) > 2 else "am_michael"
    speed = float(sys.argv[3]) if len(sys.argv) > 3 else 1.08
    from kokoro_onnx import Kokoro
    kokoro = Kokoro(*model_files())
    os.makedirs(OUT, exist_ok=True)
    result = []
    for text in batch_lines(batch_path):
        key = hashlib.sha1(("%s|%s|%s" % (voice, speed, text)).encode()).hexdigest()[:16]
        path = os.path.join(OUT, key + ".wav")
        if not os.path.exists(path):
            samples, sr = kokoro.create(text, voice=voice, speed=speed, lang="en-us")
            sf.write(path, trim(samples, sr), sr, subtype="PCM_16")
        # file:// URL, so batch.py's fetch() caches it like a vidIQ audio URL (the hash keeps it fresh)
        result.append({"text": text, "audioUrl": "file://" + path})
    out = os.path.splitext(batch_path)[0] + ".kokoro.json"
    json.dump({"voice": voice, "speed": speed, "model": "Kokoro-82M v1.0 (Apache 2.0)", "lines": result},
              open(out, "w"), indent=1)
    print("%d lines in %s voice -> %s" % (len(result), voice, out))


if __name__ == "__main__":
    main()
