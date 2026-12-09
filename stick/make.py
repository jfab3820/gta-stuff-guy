#!/usr/bin/env python3
"""Stick-figure Shorts for A Cause for Common Sense. Free to run: Kokoro voice, procedural music,
the preinstalled Chromium for rendering. No vidIQ credits.

  python3 stick/make.py stick/reels/NAME                    full build -> out/NAME.mp4
  python3 stick/make.py stick/reels/NAME --stills 1.5,6,12  frames only -> work/stick/NAME/stills/
  python3 stick/make.py stick/reels/NAME --voice            voice and timing only (prints line times)

A reel folder holds script.json (the lines, one sentence each) and shots.js (the animation).
Each line is voiced on its own with Kokoro, so line and word times come from the clips themselves:
no speech-recognition model is needed. Word times inside a line are spread by word length and
snapped to the pauses Kokoro leaves at commas. shots.js reads them through kit.js (at(), seq()).
The renderer is Artem Novitckii's MIT stick-figure engine (stick/LICENSE-engine.txt), adapted here.
"""
import glob
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)
from kokoro_voice import PAD_IN, PAD_OUT, model_files, trim  # noqa: E402
import audio_kit  # noqa: E402

LEAD = 0.15     # silence before the first line
GAP = 0.10      # default air between lines (a line can set "gap")
WORKERS = 4


def load_reel(reel_dir):
    spec = json.load(open(os.path.join(reel_dir, "script.json")))
    name = spec.get("name") or os.path.basename(os.path.normpath(reel_dir))
    return spec, name


def line_voice(spec, ln):
    """(voice, speed) for a line: its speaker's entry in spec["voices"], else the reel default."""
    v = spec.get("voices", {}).get(ln.get("who", ""), {})
    return v.get("voice", spec.get("voice", "am_michael")), v.get("speed", spec.get("speed", 1.08))


def voice_lines(spec):
    from kokoro_onnx import Kokoro
    kokoro = None
    os.makedirs(os.path.join(ROOT, "work", "kokoro"), exist_ok=True)
    clips = []
    for ln in spec["lines"]:
        voice, speed = line_voice(spec, ln)
        say = ln.get("say", ln["text"])
        key = hashlib.sha1(("%s|%s|%s" % (voice, speed, say)).encode()).hexdigest()[:16]
        path = os.path.join(ROOT, "work", "kokoro", key + ".wav")
        if not os.path.exists(path):
            if kokoro is None:
                kokoro = Kokoro(*model_files())
            samples, sr = kokoro.create(say, voice=voice, speed=speed, lang="en-us")
            sf.write(path, trim(samples, sr), sr, subtype="PCM_16")
        x, sr = sf.read(path)
        clips.append((x if x.ndim == 1 else x.mean(1), sr))
    return clips


def weight(tok):
    core = re.sub(r"[^A-Za-z0-9]", "", tok)
    digits = sum(c.isdigit() for c in core)
    return 1.2 + (len(core) - digits) + 5 * digits


def pauses(x, sr, a, b):
    """Silent runs of 0.11 s or more strictly inside [a, b] seconds, as (start, end)."""
    hop = int(0.01 * sr)
    rms = np.sqrt(np.convolve(x ** 2, np.ones(hop) / hop, mode="same"))[::hop]
    quiet = rms < max(0.012, 0.06 * rms.max())
    out, run = [], None
    for i, q in enumerate(quiet):
        t = i * hop / sr
        if q and run is None:
            run = t
        elif not q and run is not None:
            if t - run >= 0.11 and run > a + 0.15 and t < b - 0.15:
                out.append((run, t))
            run = None
    return out


def word_times(text, x, sr, t0, line_idx):
    toks = text.split()
    a, b = PAD_IN, len(x) / sr - PAD_OUT
    breaks = [i for i, tok in enumerate(toks[:-1]) if re.search(r"[,;:.?!—]$", tok)]
    ps = pauses(x, sr, a, b)
    segs = []  # (first token, last token, start, end)
    if breaks and len(ps) == len(breaks):
        lo, start = 0, a
        for brk, (p0, p1) in zip(breaks, ps):
            segs.append((lo, brk, start, p0))
            lo, start = brk + 1, p1
        segs.append((lo, len(toks) - 1, start, b))
    else:
        segs.append((0, len(toks) - 1, a, b))
    words = []
    for lo, hi, s, e in segs:
        ws = [weight(t) for t in toks[lo:hi + 1]]
        tot, acc = sum(ws), 0.0
        for k, tok in enumerate(toks[lo:hi + 1]):
            ws0 = s + (e - s) * acc / tot
            acc += ws[k]
            words.append({"w": tok, "s": round(t0 + ws0, 3), "e": round(t0 + s + (e - s) * acc / tot, 3), "line": line_idx})
    return words


def assemble(spec, clips):
    sr = clips[0][1]
    t, parts, lines, words = LEAD, [np.zeros(int(LEAD * sr))], [], []
    for i, ((x, _), ln) in enumerate(zip(clips, spec["lines"])):
        lines.append({"s": round(t + PAD_IN, 3), "e": round(t + len(x) / sr - PAD_OUT, 3), "text": ln["text"],
                      "who": ln.get("who", "")})
        words += word_times(ln["text"], x, sr, t, i)
        gap = ln.get("gap", GAP) if i < len(clips) - 1 else 0
        parts += [x, np.zeros(int(gap * sr))]
        t += len(x) / sr + gap
    vo = np.concatenate(parts)
    return vo, sr, lines, words


def mouth_levels(spec, clips, lines, frames):
    """Per speaker, a 0..1 voice level for each video frame (30 fps): drives the mouths."""
    amp = {}
    for (x, sr), ln, info in zip(clips, spec["lines"], lines):
        who = ln.get("who", "")
        if not who:
            continue
        a = amp.setdefault(who, np.zeros(frames))
        t0 = info["s"] - PAD_IN
        hop = sr / 30.0
        for k in range(int(len(x) / hop)):
            f = int(round(t0 * 30)) + k
            if 0 <= f < frames:
                seg = x[int(k * hop):int((k + 1) * hop)]
                a[f] = max(a[f], float(np.sqrt(np.mean(seg ** 2))))
    out = {}
    for who, a in amp.items():
        ref = np.percentile(a[a > 0], 90) if np.any(a > 0) else 1
        lv = np.clip((a / ref - .12) / .88, 0, 1)
        lv = np.convolve(lv, [.25, .5, .25], mode="same")
        out[who] = [round(float(v), 2) for v in lv]
    return out


def build_dir(name):
    d = os.path.join(ROOT, "work", "stick", name)
    os.makedirs(d, exist_ok=True)
    return d


def stage_web(reel_dir, bdir, lines, words, vo_end, amp):
    web = os.path.join(bdir, "web")
    if os.path.exists(web):
        shutil.rmtree(web)
    shutil.copytree(os.path.join(HERE, "web"), web)
    shutil.copy(os.path.join(reel_dir, "shots.js"), os.path.join(web, "shots.js"))
    with open(os.path.join(web, "words.js"), "w") as f:
        f.write("const WORDS=%s;\nconst LINES=%s;\nconst VO_END=%.3f;\nwindow.AMP=%s;\n"
                % (json.dumps(words), json.dumps(lines), vo_end, json.dumps(amp, separators=(",", ":"))))
    with open(os.path.join(web, "warp.js"), "w") as f:
        f.write("window.WARP=null;\n")


def node(bdir, *args):
    env = dict(os.environ)
    subprocess.run(["node", os.path.join(HERE, "render.js"), *args], cwd=bdir, check=True, env=env)


def render_video(bdir, n_shots, out_path, audio_path):
    seg = os.path.join(bdir, "seg")
    if os.path.exists(seg):
        shutil.rmtree(seg)
    groups = [list(range(n_shots))[k::WORKERS] for k in range(WORKERS)]
    procs = [subprocess.Popen(["node", os.path.join(HERE, "render.js"), "segments", ",".join(map(str, g))], cwd=bdir)
             for g in groups if g]
    if any(p.wait() for p in procs):
        raise SystemExit("segment render failed")
    files = sorted(glob.glob(os.path.join(seg, "shot_*.mp4")))
    if len(files) != n_shots:
        raise SystemExit("expected %d segments, got %d" % (n_shots, len(files)))
    with open(os.path.join(seg, "list.txt"), "w") as f:
        f.writelines("file '%s'\n" % os.path.basename(p) for p in files)
    silent = os.path.join(bdir, "silent.mp4")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", os.path.join(seg, "list.txt"),
                    "-c", "copy", silent], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", silent, "-i", audio_path,
                    "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "19",
                    "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k",
                    "-ar", "48000", "-shortest", "-movflags", "+faststart", out_path], check=True)


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    reel_dir = sys.argv[1]
    spec, name = load_reel(reel_dir)
    bdir = build_dir(name)
    clips = voice_lines(spec)
    vo, sr, lines, words = assemble(spec, clips)
    vo_end = lines[-1]["e"]
    sf.write(os.path.join(bdir, "vo.wav"), vo, sr, subtype="PCM_16")
    json.dump({"lines": lines, "words": words}, open(os.path.join(bdir, "timing.json"), "w"), indent=1)
    for i, ln in enumerate(lines):
        print("L%d %6.2f-%6.2f  %-3s %s" % (i, ln["s"], ln["e"], ln["who"], ln["text"]))
    print("voice ends at %.2f s" % vo_end)
    if "--voice" in sys.argv:
        return
    amp = mouth_levels(spec, clips, lines, int((vo_end + 3) * 30))
    stage_web(reel_dir, bdir, lines, words, vo_end, amp)
    node(bdir, "spans")
    info = json.load(open(os.path.join(bdir, "spans.json")))
    if "--stills" in sys.argv:
        times = sys.argv[sys.argv.index("--stills") + 1]
        stills = os.path.join(bdir, "stills")
        if os.path.exists(stills):
            shutil.rmtree(stills)
        node(bdir, "stills", times)
        print("stills in", stills)
        return
    mix = os.path.join(bdir, "mix.wav")
    audio_kit.mix(os.path.join(bdir, "vo.wav"), info, mix)
    os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
    out_path = os.path.join(ROOT, "out", name + ".mp4")
    render_video(bdir, len(info["spans"]), out_path, mix)
    print("wrote", out_path, "%.1f MB" % (os.path.getsize(out_path) / 1e6))


if __name__ == "__main__":
    main()
