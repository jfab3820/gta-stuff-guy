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

## 3D layer (Dec 9 look test)

Johnathan asked for a quality jump, so the hosts now also exist as 3D "vinyl toy" characters.
`web/k3d.js` builds them with three.js r170 (MIT, `web/three.bundle.js`, `LICENSE-three.txt`)
and renders in the container's software WebGL at about 0.4 s a frame, so a 30 s Short renders in
about 4 minutes. A 3D shot renders into an offscreen canvas and is drawn onto the 2D frame with
`K3.draw(ctx)`, so captions, pop text, sfx and music cues work as before.

- `K3.studio()`: the desk set. Background (slats, shelves, neon sign, string lights) renders at
  1/4 size and is blurred for depth of field; the desk, props and both hosts render sharp on top.
- `K3.host(o)`: a rigged host. `pose({ open, blink, gaze, nod, yaw, roll, brows, smile, arms })`
  every frame; arms are `{ raise, fwd, bend, wristZ }` (shoulder swings forward, elbow bends forward).
- `K3.space()`: starfield, Mars (fractal-noise texture, atmosphere glow), the orbiter, re-entry fire
  (`update({ t, heat, breakAt, flow })`) and a dotted course (`course(from, to, k, t, cam)`).
- Aim the camera (`K3.aim`) before rendering a shot, never after.
- `reels/cs01_3d_look/` is the first four lines of cs01 rebuilt in 3D (not for upload).

## Blender layer (Dec 10, school track 2)

`stick/blender/host.py` builds the hosts in real Blender (`pip install bpy`), and `stick/blender/still.py OUT.png [samples]` renders a portrait still. It takes about 40 s at 720x1280. The lessons and their status are in `school/README.md`.
