# School

Johnathan, Dec 10: "you guys should do some research on how you create your stuff every time too to like learn new things you guys should be going to school." He also said the 3D look isn't ready yet, and that we aren't putting in enough time and effort. This folder is how we fix that. It applies to Cade and Atlas.

## Track 1: a craft lesson on every daily run

Each morning run (DAILY.md step 0b) does one short lesson before picking topics:

1. Take the next question from the rotation below.
2. Research it: 1 or 2 WebSearches, plus our own numbers when vidIQ allows.
3. Apply one concrete change to today's Shorts if it fits the rules. If not, say why.
4. Log 3 lines in `LOG.md`: the question, what we learned (with sources), and what we changed.

Keep it to about 5 minutes, and don't repeat a question until the rotation comes back around.

Rotation:
1. The first second: what stops the scroll
2. Pacing: how often the picture should change
3. Captions: size, position, word grouping, emphasis
4. Sound: music level, sound effects, silence
5. Titles: what makes a Shorts title get tapped
6. Endings: loops, rewatches, the last line
7. Voice delivery: speed, emphasis, pauses (Kokoro settings)
8. Color and contrast on a phone screen
9. Our own numbers: which of our Shorts held viewers and why
10. Calls to action: what actually gets follows

## Track 2: 3D (Blender) for A Cause for Common Sense

Nothing ships on A Cause for Common Sense until Johnathan watches a test and says it's ready. We work through these lessons in order. Each one ends with a homework render in `3d/`, and its notes go in `LOG.md`.

Blender runs right here in the cloud as a Python module, so we don't need an MCP:

```
pip install bpy              # Blender 5.3, about 430 MB
python3 stick/blender/still.py OUT.png 48
```

An MCP that drives Blender on Johnathan's own PC only helps if his PC has a strong graphics card, because that would make renders faster. We don't need it yet.

| # | Lesson | Done when | Status |
| --- | --- | --- | --- |
| 1 | Render setup and speed | We know the time per frame for each setup | Done Dec 10. Cycles on CPU: 3.5 s a frame at 540x960 (16 samples, denoise), so a 30 s Short at 24 fps takes about 45 min. Full 1080x1920 is about 25 s a frame. EEVEE on software graphics is slower here (about 10 s a frame at half size). Plan: Cycles at half size, then upscale. |
| 2 | Host build v1 | The man host reads as a likable character in a still | Done Dec 11 with lesson 3. v1 to v4 on Dec 10: fused shapes (voxel remesh), skin with subsurface scattering, glossy eyes with lids, glasses. |
| 3 | Hair, hands and clothes | Hair has stylized clumps, mitten hands, lapels and collar as real geometry | Done Dec 11 (v5). Hair: a smooth cap under 27 tapered, flattened curve clumps. Arms bent forward with white cuffs and mitten hands. Lapels, tie and jacket collar are real panels shrinkwrapped onto the body. Carry-overs: sleepy-looking lids (lesson 5), a soft double chin, and a hard hairline on the sides. |
| 4 | The woman host | Reality Check built to the same standard, in a side-by-side lineup | Done Dec 12. One `build_host` with options: a chin-length bob (39 clumps that curl in at the jaw), lashes, open eyes, a narrower build, a teal blazer and earrings. Common Sense's lids were raised too, so he no longer looks sleepy. Lineup: `3d/2026-12-12_lineup.jpg`. Note: rendering both in one scene ran out of memory, so stills render one host at a time (`still.py OUT.png 48 RC`). |
| 5 | Face rig | Shape keys for Rhubarb's 9 mouth shapes (A to H, X), blink, brows, smile | |
| 6 | Lip sync | One Kokoro line drives the mouth in time (Kokoro gives the phonemes; time them to the audio) | |
| 7 | Body rig | Armature with spine, neck, head and arms; idle motion and 3 gestures (no Mixamo, it needs an Adobe login) | |
| 8 | Set and lighting | The desk set, plus HDRI lighting (Poly Haven is blocked here; needs an environment change Johnathan approves) | |
| 9 | Camera | Hook in the first second, a cut every 1.5 to 2 s, a moving camera | |
| 10 | Pipeline | The 15 s cs01 test rendered in Blender, with captions and sound from the current kit, in under an hour | |
| 11 | Review | Johnathan watches it and says ready or not | |

Research behind this plan (Dec 10):
- [Skillshare: viral 3D short-form in Blender](https://www.skillshare.com/en/classes/master-viral-3d-short-form-content-in-blender/2062676702): characters, motion, assets, three-light setups, EEVEE vs Cycles
- [Auto lip sync in Blender 5](https://dev.to/codeideal/auto-lip-sync-inside-blender-5-2026-for-3d-2d-287g) and [Rhubarb Lip Sync NG](https://github.com/Premik/blender_rhubarb_lipsync_ng): 9 mouth shapes as shape keys
- [Blender Studio: facial rigging](https://studio.blender.org/training/facial-rigging/local-controls/)
- [Blue Carrot: characters for explainer videos](https://bluecarrot.io/production-services/process-character-development/): give the character a job first, keep it simple and relatable
