# Stick-figure Shorts (A Cause for Common Sense)

Free to run: Kokoro voice, procedural music and effects, and the Chromium already in the cloud
container. No vidIQ credits until upload.

```
python3 stick/make.py stick/reels/NAME --voice          # voice + line times only
python3 stick/make.py stick/reels/NAME --stills 1,6,12  # frames -> work/stick/NAME/stills/
python3 stick/make.py stick/reels/NAME                  # full build -> out/NAME.mp4
```

A full 35-second build takes a few minutes (4 render workers).

## A reel

`stick/reels/NAME/` holds two files:

- `script.json`: `voice`, `speed`, and `lines`. One sentence per line. `text` is the caption,
  `say` (optional) is what Kokoro reads when they differ (numbers, years), `gap` is the air after
  the line. Keep the fact sources in `facts` and the check date in `checked`.
- `shots.js`: the animation. `seq([...])` makes one shot per entry; each starts just before its
  `line` (or a `word` in it). Inside a shot, `at(line, 'word')` is that word's time, so keyframes
  stay synced when the voice changes. `sfx(kind, t)` and `music(style, from, to)` set the sound.

## Pieces

- `web/`: the engine (Artem Novitckii's MIT stick-figure engine, `LICENSE-engine.txt`), plus
  `kit.js` with the two hosts, sets (studio, office, space), props and text helpers.
- Hosts: always a man and a woman (Johnathan, Dec 9). Common Sense (`CS`, he: navy, glasses, red
  tie, short dark hair, Kokoro `am_michael`) and Reality Check (`RC`, she: teal, brown ponytail,
  yellow scrunchie, Kokoro `af_heart`). Fictional, original designs. Write the script as dialogue:
  give each line a `who`, and `drawHost(ctx, 'CS'|'RC', t, ...)` moves that host's mouth with the
  voice. `camOn(who, t)` frames one host, `twoShot(t)` both. Captions take the speaker's color.
- `audio_kit.py`: music styles `playful` (minor/major), `tense`, `button`; effects `pop`,
  `stamp`, `whoosh`, `static`, `wahwah`, `ding`, `boing`, `riser`, `tick`, `scribble` and more.
  Whooshes are added at every whip cut.
- Captions: lowercase, 1 to 2 words, at y 1345. Keep faces out of y 1250 to 1420 and keep
  everything inside x 100 to 980, y 220 to 1500.
