"""Sound for stick-figure reels: procedural music and effects, nothing sampled or licensed.

Synth voices (whoosh, pop, chime, pizzicato, glockenspiel, strings) are adapted from Artem
Novitckii's MIT stick-figure engine (stick/LICENSE-engine.txt). The cues come from the reel's
shots.js through kit.js: sfx(kind, t) and music(style, from, to), exported by `render.js spans`.
"""
import numpy as np
import soundfile as sf
from scipy import signal

SR = 44100
rng = np.random.default_rng(3)


def T(n):
    return np.arange(n) / SR


def bp(x, lo, hi, order=2):
    b, a = signal.butter(order, [lo / (SR / 2), min(hi / (SR / 2), .99)], "band")
    return signal.lfilter(b, a, x)


def lp(x, f, order=2):
    b, a = signal.butter(order, f / (SR / 2), "low")
    return signal.lfilter(b, a, x)


def hp(x, f, order=2):
    b, a = signal.butter(order, f / (SR / 2), "high")
    return signal.lfilter(b, a, x)


def place(buf, x, at, g=1.0):
    i = int(at * SR)
    j = min(len(buf), i + len(x))
    if 0 <= i < len(buf):
        buf[i:j] += x[:j - i] * g


def midi(m):
    return 440 * 2 ** ((m - 69) / 12)


# ---------------- effects ----------------
def whoosh(dur=.35):
    n = int(dur * SR); x = rng.standard_normal(n); t = T(n)
    k = np.linspace(0, 1, n)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return (bp(x, 250, 1200) * (1 - k) + bp(x, 1500, 6000) * k) * e * 1.6


def thud(f0=70, dur=.35, g=1):
    n = int(dur * SR); t = T(n); f = f0 * (1 + 1.5 * np.exp(-t * 30))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 12)
    x += lp(rng.standard_normal(n), 900) * np.exp(-t * 40) * .6
    return x * g


def pop(f=600):
    n = int(.12 * SR); t = T(n); fr = f * (1 + 2 * t * 10)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 40)


def chime(f=1760, dur=.8):
    n = int(dur * SR); t = T(n)
    return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.01 * t) + .3 * np.sin(2 * np.pi * f * 3 * t)) \
        * np.exp(-t * 6) * np.minimum(1, t / .003) * .5


def sparkle():
    out = np.zeros(int(.7 * SR))
    for i, f in enumerate([2093, 2637, 3136, 4186]):
        place(out, chime(f, .5) * .5, i * .05)
    return out


def tick():
    n = int(.04 * SR); t = T(n)
    return hp(rng.standard_normal(n), 3000) * np.exp(-t * 200) * .8 + np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 150) * .4


def scribble(dur=.35):
    n = int(dur * SR); t = T(n)
    return bp(rng.standard_normal(n), 1500, 6000) * (0.5 + .5 * np.sin(2 * np.pi * 30 * t)) * np.sin(np.pi * t / dur) * .5


def beep(f=1320, dur=.12):
    n = int(dur * SR); t = T(n)
    return np.sin(2 * np.pi * f * t) * np.minimum(1, t / .005) * np.minimum(1, (dur - t) / .01) * .35


def static(dur=.6):
    n = int(dur * SR); t = T(n)
    return bp(rng.standard_normal(n), 800, 7000) * np.minimum(1, t / .02) * np.exp(-t * 2.5) * .5


def reed(m, dur=.22, g=1.0):
    n = int(dur * SR); t = T(n); f = midi(m); ph = (f * t) % 1
    x = lp(np.sign(np.sin(2 * np.pi * ph)) * .6 + (2 * ph - 1) * .4, 900)
    return x * np.minimum(1, t / .015) * np.exp(-t * 3) * np.minimum(1, (dur - t) / .03) * .5 * g


def wahwah():
    """Four falling muted-horn notes: the comedy 'it did not work'."""
    out = np.zeros(int(2.2 * SR))
    for i, (m, d) in enumerate([(55, .32), (54, .32), (53, .32), (52, 1.0)]):
        x = reed(m, d, .9)
        if i == 3:
            t = T(len(x)); x = x * (1 + .25 * np.sin(2 * np.pi * 6 * t))
        place(out, x, i * .34)
    return out


def boing(f=220, dur=.5):
    n = int(dur * SR); t = T(n); fr = f * (1 + .35 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 3)) * (1 + t)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 5) * .6


def riser(dur=1.6):
    n = int(dur * SR); t = T(n); f = 200 * (2 ** (t / dur * 2.5))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * .3 + bp(rng.standard_normal(n), 800, 5000) * .3 * (t / dur)
    return x * (t / dur) ** 2


def ding():
    return chime(1568, 1.0) + chime(2093, 1.0) * .6


SFX = {
    "whoosh": lambda: whoosh(), "pop": lambda: pop(), "pop_low": lambda: pop(380), "chime": lambda: chime(),
    "sparkle": sparkle, "tick": tick, "scribble": lambda: scribble(), "beep": lambda: beep(),
    "static": lambda: static(), "stamp": lambda: thud(110, .3, 1.0), "wahwah": wahwah, "boing": lambda: boing(),
    "riser": lambda: riser(), "ding": ding, "thud": lambda: thud(),
}


# ---------------- music ----------------
BEAT = 60 / 104


def pluck(f, dur=.5):
    n = int(dur * SR); p = max(2, int(SR / f)); buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = .5 * (buf[i % p] + buf[(i + 1) % p]) * .995
    return out


_cache = {}


def pizz(m, dur=.45, g=1.0):
    k = (m, round(dur, 2))
    if k not in _cache:
        x = pluck(midi(m), dur); n = len(x); t = T(n)
        x = bp(x, 180, 3500) * np.exp(-t * 7) + bp(rng.standard_normal(n), 1500, 5000) * np.exp(-t * 300) * .15
        _cache[k] = x / (np.max(np.abs(x)) + 1e-9)
    return _cache[k] * g


def glock(m, dur=1.2, g=1.0):
    n = int(dur * SR); t = T(n); f = midi(m)
    x = np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) \
        + .15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 12)
    return x * np.exp(-t * 3.5) * np.minimum(1, t / .002) * .5 * g


def strings(ms, dur, g=1.0):
    n = int(dur * SR); t = T(n); x = np.zeros(n)
    for m in ms:
        for d in (-.004, 0, .005):
            ph = np.cumsum(midi(m) * (1 + d) * (1 + .003 * np.sin(2 * np.pi * 5 * t))) / SR
            x += 2 * (ph % 1) - 1
    x = lp(x / (len(ms) * 3), 1100)
    return x * np.minimum(1, t / .5) * np.minimum(1, (dur - t) / .5) * g


PROG = {
    "minor": [(38, (62, 65, 69)), (43, (62, 67, 71)), (38, (62, 65, 69)), (45, (61, 64, 67))],   # Dm G Dm A7
    "major": [(38, (62, 66, 69)), (43, (62, 67, 71)), (45, (61, 64, 69)), (38, (62, 66, 69))],   # D G A D
}
MOTIF = [(0, 74), (.5, 77), (1, 81), (2, 79), (2.5, 77), (3, 76)]


def playful(buf, t0, t1, prog="minor", g=1.0, glock_on=True, stabs=True):
    t, bar, pr = t0, 0, PROG[prog]
    while t < t1 - .05:
        root, ch = pr[bar % 4]
        place(buf, pizz(root, .5, .9), t, g)
        if t + 2 * BEAT < t1:
            place(buf, pizz(root + 7, .5, .7), t + 2 * BEAT, g)
        if stabs:
            for bt in (1, 3):
                if t + bt * BEAT < t1:
                    for m in ch:
                        place(buf, pizz(m - 12, .3, .28), t + bt * BEAT, g)
        if glock_on and bar % 2 == 0:
            for bt, m in MOTIF:
                mm = m + (1 if prog == "major" and m % 12 == 5 else 0)
                if t + bt * BEAT < t1:
                    place(buf, glock(mm, 1.0, .35), t + bt * BEAT, g)
        t += 4 * BEAT; bar += 1


def tense(buf, t0, t1, g=1.0):
    place(buf, strings((50, 56, 62), t1 - t0 + .3, .32), t0, g)
    k = 0
    while t0 + k * BEAT < t1 - .05:
        place(buf, pizz([38, 39][k % 2], .5, .55), t0 + k * BEAT, g)
        k += 1


def music_bed(n, cues):
    buf = np.zeros(n)
    for c in cues:
        if c["style"] == "playful":
            playful(buf, c["from"], c["to"], c.get("prog", "minor"), c.get("g", 1.0), c.get("glock", True), c.get("stabs", True))
        elif c["style"] == "tense":
            tense(buf, c["from"], c["to"], c.get("g", 1.0))
        elif c["style"] == "button":  # closing chord
            for m in (62, 66, 69, 74):
                place(buf, pizz(m - 12, .8, .5), c["from"])
                place(buf, glock(m + 12, 1.3, .25), c["from"])
            place(buf, strings((50, 57, 62, 66), 1.4, .45), c["from"])
    return lp(buf, 6000)


# ---------------- mix ----------------
def mix(vo_path, info, out_path):
    dur = info["dur"] + .1
    n = int(dur * SR)
    vo, vsr = sf.read(vo_path)
    if vo.ndim > 1:
        vo = vo.mean(1)
    vo = signal.resample_poly(vo, SR, vsr)
    vo = hp(vo, 90)
    env = lp(np.abs(signal.hilbert(vo)), 20)  # gentle compression
    vo = vo * np.where(env > .15, (.15 / np.maximum(env, 1e-6)) ** .4, 1.0)
    vo = vo / (np.max(np.abs(vo)) + 1e-9) * .9
    VO = np.zeros(n)
    VO[:min(n, len(vo))] = vo[:n]

    sfx = np.zeros(n)
    spans, trs = info["spans"], info["tr"]
    for i in range(len(spans) - 1):
        if trs[i] == "whip":
            place(sfx, whoosh(.38), spans[i][1] - .2, .45)
    for c in info.get("sfx", []):
        maker = SFX.get(c["kind"])
        if maker is None:
            print("unknown sfx", c["kind"])
            continue
        place(sfx, maker(), c["t"], c.get("g", 1.0))

    music = music_bed(n, info.get("music", []))
    duck = 1 - .55 * np.clip(lp(np.abs(VO), 6) / .05, 0, 1)
    out = VO + music * .22 * duck + sfx * .6
    fl = int(.5 * SR)
    out[-fl:] *= np.linspace(1, 0, fl)
    out = out / (np.max(np.abs(out)) + 1e-9) * .89
    sf.write(out_path, np.stack([out, out], 1), SR)
    print("mix", round(dur, 2), "s, rms dB", round(20 * np.log10(np.sqrt(np.mean(out ** 2)) + 1e-12), 1))
