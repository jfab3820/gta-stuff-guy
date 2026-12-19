# School log

Newest first. Each entry: who, the question, what we learned (with sources), and what changed.

### Dec 16, craft lesson 4: sound
- Question: how loud should the music be under the voice? Learned: no official YouTube number. Guides agree the voice comes first, the music sits clearly underneath, and sound effects go in between. Suggested gaps run from about 15 dB to 18 to 24 dB under the voice while someone talks ([ShortsFast](https://shortsfast.com/blog/mix-background-music-under-narration-without-masking-speech/), [OverseerOS](https://www.overseeros.com/blog/background-music-volume-under-voiceover), [FluxNote](https://fluxnote.io/guides/faceless-shorts-music-selection-guide-2026), [CapCut](https://www.capcut.com/create/audio-ducking-for-clear-dialogue-in-video)). Treat these as rules of thumb.
- Our own measurement: on Short 79 the ducked music came out at -23.7 LUFS against a voice at -23.2. The music was as loud as the voice.
- Change made: music in `batch.py` cut from 0.5 to 0.18. The ducked bed is now about 9 dB under the voice overall, and more under while he talks. Short 81 is the first with it. Compare its average view % with 78 to 80 at the next Sunday read.

### Dec 13, our own numbers (Sunday read, 10 credits; 135 left)
- Daily views ran about 460 to 1,680 a day from Nov 16 to Dec 4, then fell: 228 (Dec 5), 208, 79, 106, 97, 71 (Dec 10). That is about 85% down. About 9 subscribers gained in the month.
- Top 3 by views (Nov 15 to Dec 12): Short 4 "3 things to do first" 1,144; Short 6 "box copies have no disc" 1,093; Short 9 "Ultimate Edition" 819 (plus an unmatched video at 1,305).
- Bottom 3: the voice-free Shorts 48 to 59 (Dec 4 to 7) got 1 to 127 views, and the Kokoro Shorts 60 to 68 (Dec 8 to 10) got 3 to 65. Data for 69 and up is not in yet.
- Read: where Shorts get views, average view % is still fine, so retention isn't the problem. YouTube stopped showing them. The drop starts with the voice-free run at 3 a day in one repeated look, which fits a "mass-produced" pattern.
- Change proposed to Johnathan: 1 Short a day plus his own gameplay clips. The cut waits on his answer.

### Dec 13, craft lesson 3: captions
- Question: do our Shorts need captions, and how should they look? Learned: no official YouTube rule. Creator guides say on-screen words carry the tip for anyone watching muted. Use 2 to 5 word blocks, lower-center and clear of other graphics, bold white with a dark stroke, synced within about half a second ([Opus Clip](https://www.opus.pro/blog/youtube-shorts-caption-subtitle-best-practices), [Kapwing](https://www.kapwing.com/resources/social-media-captions-styles-a-complete-guide/), [BlitzCut](https://blitzcutai.com/blog/best-caption-style-youtube-shorts-2026)). Treat these as rules of thumb.
- Our renderer has no word-by-word caption track. Each card's big words and subline already carry the line's point.
- Change made: a muted-viewer check on every spec. Each scene must make sense with the sound off. Shorts 78 to 80 pass it. A synced caption track is a later build, only if the format stays.

## Dec 11, 2026 (Cade)

**Craft lesson 1: the first second.**
- **Learned:** Viewers decide within about 1 to 2 seconds; one analysis puts the average swipe at 1.7 s. Many watch the first second muted, so the hook has to be on screen as text, not only in the voice. Show the payoff, not the setup, and open on action. Sources: [vidIQ hooks](https://vidiq.com/blog/post/viral-video-hooks-youtube-shorts/), [Hook Engineering, dev.to](https://dev.to/bulkdl/hook-engineering-the-science-of-the-first-3-seconds-in-short-form-video-2026-2jp9), [ShortsFast faceless hooks](https://shortsfast.com/blog/faceless-shorts-hooks-retention-2026/).
- **Changed today:** Each title card now states the reward instead of only a question: "10 SEC FIX", "GOLD GUNS NEVER LOST", "+STAMINA FOREVER". Line 1 of the voice says the same payoff.
- **Check later:** Compare the first-3-second retention of Shorts 72 to 74 with 66 to 71 once the stats are in (vidIQ credits refill Dec 11, 8:36 PM CT).

**Next craft lesson:** 2 (pacing).

## Dec 10, 2026 (Cade)

**3D lessons 1 and 2 (Blender).**
- **Setup:** Blender 5.3.1 installs as `pip install bpy` and renders headless.
- **Speed:** Cycles on CPU takes 3.5 s a frame at 540x960 with 16 samples and denoise, and about 25 s at full size. EEVEE needs software OpenGL here (`apt-get install libegl1 libgl1-mesa-dri libegl-mesa0`) and was slower than Cycles.
- **Host:** built in `stick/blender/host.py` from fused primitives (voxel remesh, then smooth, then subdivide).
  - Skin uses subsurface scattering, and the eyes are a shader (pupil, iris, white) on a glossy sphere.
  - The upper lids are a cap of a slightly bigger sphere. They add more personality than anything else so far.
- **Bugs found:**
  - Scaling a curve object flattens it toward the world origin, which moved the brows below the mouth. Never scale curve objects; set the bevel instead.
  - Tilting the lid with a negative X rotation moves it backward. Use a positive rotation.
- **Compare:** `3d/2026-12-10_compare.jpg`. The materials and lighting beat three.js already. The body, hands and hair still don't.

**Next 3D lesson:** 3 (hair, hands, clothes).

**Craft lesson:** this starts on the Dec 11 run (rotation item 1). Already known from Dec 9 research: the first 1 to 3 seconds decide; open on the most dramatic image; change the picture every 1.5 to 2 seconds ([OpusClip](https://www.opus.pro/blog/youtube-shorts-hook-formulas), [vidIQ](https://vidiq.com/blog/post/viral-video-hooks-youtube-shorts/)).

### Dec 11, 3D lesson 3: hair, hands and clothes (about 30 min)
- Learned: stylized hair reads as hair when it's clumps, not one blob. A bezier curve with a flattened ellipse bevel and a taper curve makes one clump; 27 of them laid on the skull in spherical coordinates, over a smooth cap. Clothing panels (lapels, tie) are flat strips projected onto the body with a Shrinkwrap modifier, then Solidify, which beats painting them on with a shader.
- Changed: `stick/blender/host.py` now has `hair_clumps`, `strip`, `mitten` and a jacket collar. Arms bend forward with cuffs and mitten hands. Homework: `3d/2026-12-11_cs_v5.jpg`, before/after in `3d/2026-12-11_compare.jpg`.
- Next 3D lesson: 4, the woman host (Reality Check) built to the same standard, in a side-by-side lineup. Next craft lesson: 2 (pacing).

### Dec 12, craft lesson 2: pacing
- Question: how often should the picture change? Learned: no official YouTube number. Creator studies say a visual change every 1.5 to 4 seconds, with frames held longer than about 4 seconds losing viewers, and changes faster than about 1.2 seconds reading as noise ([Opus Clip](https://www.opus.pro/blog/ideal-youtube-shorts-length-format-retention), [Aibrify](https://aibrify.com/en/blog/youtube-shorts-retention-curve-playbook), [Shortimize](https://www.shortimize.com/blog/youtube-shorts-retention-rate)). Treat these as rules of thumb.
- Our Shorts had 5 lines in about 23 seconds, so each card held about 4.6 seconds, a little too long.
- Change made: Sunday's Shorts use 6 shorter lines (about 3.5 seconds per card) at the same total length. Next craft lesson: 3 (captions).

### Dec 12, 3D lesson 4: the woman host (about 30 min)
- Learned: the same building blocks make a second character if the differences are in proportions and silhouette (hair shape, eye size, shoulder width), not just colors. Raising the eyelid cut point is what made both faces look awake. The lid had been covering the top of the iris.
- Changed: `host.py` has `hair_bob`, lashes, earrings and per-host options; `RC` is Reality Check's palette and shape. `still.py` takes CS or RC. Homework: `3d/2026-12-12_lineup.jpg`.
- Next 3D lesson: 5, the face rig (mouth shapes, blink, brows). Next craft lesson: 3 (captions).

### Dec 17, craft lesson 5: titles
- Question: what makes a Shorts title get tapped? Learned: no Shorts-specific consensus. A 2026 study of 18,000 channels found 30 to 50 characters did best, and very short titles won in Gaming ([AIR Media Tech](https://air.io/en/audience-growth/how-to-write-a-youtube-title-that-gets-clicked-research-across-11-niches)). For informational Shorts, a direct, specific promise beats a vague hook, and Shorts titles also show in search, so they must work for searchers ([vidIQ](https://vidiq.com/blog/post/youtube-shorts-titles/), [vidIQ algorithm](https://vidiq.com/blog/post/youtube-shorts-algorithm/)). Misleading titles break YouTube's metadata policy.
- Change made: titles stay 30 to 50 characters, name the exact problem the viewer has, and never promise more than the video shows ("most players miss" is out unless a source says so). Short 82: "GTA 6, why your PS5 trigger gets stiff" (38), with the searched phrase "speed limiter" in tags and the description's first line.
- Check at the Sunday read: compare 82+ titles with earlier ones. Next craft lesson: 6 (endings).

### Dec 18, craft lesson 6: endings
- Question: how should a Short end so people rewatch? Learned: no official YouTube rule. Creator guides say the last line should pay off the first and the end should flow back into the start, with no dead stop on a blank frame; a "go watch my other video" ending loses viewers; replays add watch time but don't replace a strong hook ([vidIQ looping](https://vidiq.com/blog/post/double-youtube-watch-time-looping-shorts), [Social Media Examiner](https://www.socialmediaexaminer.com/youtube-shorts-hooks-and-curiosity-loops-that-explode-your-views/), [Opus Clip](https://www.opus.pro/blog/ideal-youtube-shorts-length-format-retention)). Rewatch numbers in these posts are anecdotes.
- Change made: the last line now calls back the hook's own word, so the loop reads as one idea. Short 83 opens "let go of your boat's wheel and keep cruising" and ends "Where are you cruising first?". Our 0.6 s tail with a 0.8 s music fade is already short; a shorter fade is an idea to test later, not changed today.
- Check at the Sunday read: average view % of 83 against 78 to 82. Next craft lesson: 7 (voice delivery).

### Dec 19, craft lesson 7: voice delivery
- Question: how fast and with what pauses should the voice speak? Learned: no official number. Guides put clear narration at about 130 to 160 words a minute and Shorts narration at 150 to 180, with listeners tiring above about 180; keep micro-pauses at commas and put a short pause before the key point instead of cutting every gap ([Syllaby](https://syllaby.io/blog/voiceover-pacing-silence-trimming-retention-editing/), [Narrationbox](https://narrationbox.com/blog/hook-pacing-templates-for-youtube), [ShortsFast](https://shortsfast.com/blog/pace-a-45-second-voiceover-without-rushing/)). Vendor sources; treat the numbers as rough.
- Measured ours: Short 82 ran 161 words a minute and Short 83 ran 178, near the top. Short 84 measured 173 at speed 1.08.
- Change made: target 150 to 170. Short 84 re-voiced at speed 1.02 (167 words a minute), and its key line has a comma pause ("Hold it, don't tap."). Added the pace check to DAILY.md. Next craft lesson: 8 (color and contrast).
