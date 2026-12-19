# Daily Shorts run

A scheduled session runs this every morning. It makes the day's Shorts, drafts them in vidIQ and waits for one yes from Johnathan. Johnathan set this up on Nov 18, 2026: one yes a day, 2 Shorts a day through Sun Nov 22, 3 a day from Mon Nov 23, 1 a day from Tue Dec 15 (Johnathan, Dec 14).

The rules in `CLAUDE.md` still hold: original host only, no leaked footage or isolated cutscenes, every fact checked the same day against two sources, and nothing publishes until Johnathan says yes in the Claude app to drafts he has seen.

## 0. Set up (about a minute)

- If this repo is not on disk, call `add_repo` for `jfab3820/gta-stuff-guy` with push access, run the clone command it returns, then `register_repo_root`.
- Check `python3 -c "import numpy, scipy, PIL"`, `ffmpeg -version` and that `/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf` exists. The environment's setup script installs them; if one is missing, run `pip install numpy scipy pillow` or fetch the font from `https://raw.githubusercontent.com/google/fonts/main/ofl/poppins/`.
- `vidiq_balance`. The voice no longer uses credits (Kokoro, Dec 6); credits only pay for the outliers research below (5). Under 5 credits, skip that step and pick from `topics.md`.
- If the vidIQ tools are missing from this session, still pick and fact-check the topics and write the specs, then stop. Tell Johnathan the scheduled task needs the vidIQ connector added in the claude.ai routines settings, and do not try another way to upload.

## 0b. School: one craft lesson (about 5 minutes, Johnathan, Dec 10)

Before picking topics, follow `school/README.md` track 1:
- Take the next question in the rotation.
- Research it with 1 or 2 WebSearches.
- Apply one change to today's Shorts if it fits the rules.
- Log 3 lines in `school/LOG.md`.

After the drafts are sent, do one step of the 3D track (track 2) if the run has time:
- Spend about 30 minutes.
- Save a homework render in `school/3d/` and log it.
- If the 3D work hits a problem, the drafts still go out first.

## Weekly: Sunday numbers read (10 credits, see `CONTENT_PLAN.md`)

Do this on Sunday runs when credits allow:
- Run `vidiq_user_videos` and `vidiq_channel_analytics` for GTA Stuff Guy.
- Log the top and bottom 3 Shorts by views in `school/LOG.md` as "our own numbers".
- Cut the worst topic type or theme from the next week's picks.
- Tell Johnathan in one short message, with the credits left.

Never spend credits that aren't in the plan without his yes.

## Weekly: one A Cause for Common Sense Short (Johnathan, Dec 6)

One Short a week for A Cause for Common Sense, in the stick-figure explainer style. Always a man and a woman on screen (Johnathan, Dec 9): Common Sense (he, Kokoro am_michael) explains, Reality Check (she, Kokoro af_heart) reacts, jokes and asks the sharp question. Same gate: Johnathan says yes in the Claude app to the draft he has seen. On its day GTA Stuff Guy posts 2 (vidIQ's free plan allows 3 uploads a day). The renderer is in `stick/` (see `stick/README.md`); the first sample is `stick/reels/cs01_mars_units`. Until Johnathan approves the look, skip this step on daily runs. Dec 10: he said the 3D look isn't ready yet; the plan to get there is `school/README.md` track 2 (Blender). After that: fact-check the story against two sources, write `script.json` and `shots.js`, run `python3 stick/make.py stick/reels/NAME`, review stills, then upload `out/NAME.mp4` and draft it for channel UCSaDrg4MJ81wmRueNemmx2Q (connected in vidIQ, can publish). YouTube's AI disclosure stays off and the fictional-characters line stays in the description (Johnathan, Nov 15).

## Gameplay look (G, built Dec 15)

When Johnathan sends his own gameplay clips (the format change in `CONTENT_PLAN.md`):
- Upload each clip to vidIQ with `vidiq_video_upload` and note its uploadId, date, length and what happens in it in `clips.md`. The vidIQ library is where clips are kept. Don't commit raw clips to the repo, it's already 300 MB.
- On build days, call `vidiq_video_upload` with the uploadId for a fresh `videoUrl` and download it to `work/clips/NAME.mp4`.
- In the spec, add `"clip": "work/clips/NAME.mp4"` and, if needed, `"clip_start": seconds` to the motion spec. The clip plays in the lower half (a landscape clip is cropped to 1080x760 over a blurred copy; a vertical one fills the frame). The cards sit in a dark band on top. The clip's own audio is dropped because in-game radio music draws copyright claims.
- Gameplay only: never a cutscene, never anyone else's footage. The voice and cards are our commentary.
- Pick a topic his clip actually shows. Location secrets in `topics.md` under "needs gameplay" open up with this look.

## 1. Pick topics

**Niche (Johnathan, Nov 21):** money, secrets, missable things, warnings and how-to-unlock tips, the things players look up while they play. Our own data agrees: Shorts about the viewer's own game, console or purchase did 500 to 1,300 views; news did under 100. No more news Shorts.

- **Research first (5 credits):** run `vidiq_outliers` with keyword "GTA 6 secrets, hidden money, missable things, tips", contentType short, publishedWithin thisWeek, sort viewCount, limit 25. Pick from what is breaking out and not yet in `LOG.md`. Never use or re-upload their footage; we make our own version.
- **Without gameplay footage,** prefer topics that work as text and voice: warnings ("don't do X in Chapter 1"), step-by-step button tips, best early money methods, settings, missables. Location secrets (where to find X) need Johnathan's own clips; put those in `topics.md` under "needs gameplay".

- Count: 1 a day from Tue Dec 15 (Johnathan, Dec 14). The Sunday numbers read on Dec 13 showed views down about 85% since Dec 5, and new Shorts getting 1 to 127 views. 3 a day in one look likely reads as mass-produced.
- If a drafted Short is already banked for tomorrow, don't make a new one. Re-check its facts today, fix or cut anything that no longer holds, re-render if needed, and ask Johnathan for his yes. Spend the saved time on the format change in `CONTENT_PLAN.md`.
- Take the top `ready` or `verify` rows from `topics.md`. Skip anything posted already (see `LOG.md`).
- Check every claim today with WebSearch: two independent sources, one official where possible (Rockstar Newswire, PlayStation Blog, Xbox Wire, YouTube Blog). The container cannot open most pages, so read them through search results. If a claim does not hold up, cut it or pick another topic.
- Write the sources into the topic's row in `topics.md`.

## 1b. Atlas's Short (one a day, see `ATLAS.md`)

- `git -C /home/user/levelup-command-center fetch -q origin atlas/mission-control-v3-foundation`, then `git -C /home/user/levelup-command-center show origin/atlas/mission-control-v3-foundation:ai-ops/gta-stuff/atlas-daily/DATE.json`. If there is no file, there's no Atlas Short today. Say so in one line and carry on.
- `vidiq_video_upload` with its `vidiq_upload_id` gives a fresh `videoUrl`. Download it to `work/atlas_DATE.mp4` (storage.googleapis.com is reachable).
- Re-check its claims with WebSearch today, two sources each.
- Add it to the batch file as `{"id": "atlasNN_slug", "external": "work/atlas_DATE.mp4", "by": "Atlas", "slot": ..., "title", "description", "tags"}`, taken from his file. `batch.py build` fixes its loudness (adding the channel music if it is silent) and checks it.
- Look at its contact sheet for logos, game characters, footage or text errors. If it fails, leave it out of the batch, write the reason with the date in `atlas-feedback.md`, and tell Johnathan.
- Atlas's slot is 4:30 PM through Sun Nov 22, then 9:30 PM.

## 2. Write the specs

- One spec per Short in `specs/`, named `shortNN_slug.json`. Copy the nearest existing spec as the pattern.
- Put the voice text in `"voice": {"lines": [{"text": ...}]}`, one line per scene, and leave out scene `"dur"`: `batch.py` times scenes to the voice. A scene can take `"lines": 2`.
- About 20 to 30 seconds, 4 to 6 lines, under 330 characters of voice per Short.
- Line 1 is the hook and scene 1 is `"instant": true`. The last line asks a question and says follow.
- **Vary the look** across the day so the channel does not read as mass-produced (YouTube's inauthentic content policy):
  - **A, host talk:** `"host"` on, puppet at the bottom (`short03_launch_stream.json`).
  - **B, hook clip:** scene 1 plays `host_motion_hf01.mp4`, then cards with the host hidden (`"host": "none"`).
  - **C, no host:** big list rows or a countdown, `"bg": "drive"`, no `"host"`.
  - No two Shorts in a row share a look.
  - **D, motion graphics:** `"renderer": "motion"` renders with `motion.js` (the HeyGen-style look: kinetic text, badges, cards, wipes). Pattern: `specs/short07_launch_answers.json`.
  - **Host looks paused (data, Nov 30):** Shorts with the host on screen got 0 to 19 views (Nov 25 "3 things" 0, Nov 26 fishing 2, Nov 27 Zombix 19) while motion Shorts from the same days got 99 to 244. Use look D (motion) for every Short until Johnathan's own gameplay clips arrive; vary themes and layouts instead. Revisit if a host Short ever beats the motion median.
  - **Variety (Johnathan, Nov 22: "all of them looking the same"):** give every Short in a day a different `"theme"` (neon, sunset, ocean, ember, money). Match the topic: money for money tips, ember for warnings, ocean for settings and how-tos, sunset for secrets. Never repeat yesterday's last theme first thing today.
- Write `batches/YYYY-MM-DD.json`: date, and for each Short its id, spec, slot, title (under 60 characters, starts with "GTA 6"), description (2 lines ending `#gta6 #gtavi #shorts`) and 8 to 12 tags.
- Slots, Central time: 4:30 PM for 1 a day; 12:30 and 7:30 PM for 2 a day; 12:30, 4:30 and 7:30 PM for 3 a day.

## 3. Make them

**Voice: Kokoro (Johnathan approved Dec 6).** Free, open model (Apache 2.0), runs in the container, no credits:
```bash
pip install -q kokoro-onnx soundfile               # once per session
python3 kokoro_voice.py batches/DATE.json           # voice am_michael, speed 1.08; models download once into models/
python3 batch.py build batches/DATE.json batches/DATE.kokoro.json --stills   # look at the stills
python3 batch.py build batches/DATE.json batches/DATE.kokoro.json            # final videos + report
```
- Pace (craft lesson 7, Dec 19): aim for 150 to 170 words a minute. After the voice step, add up the line lengths; if it's over 170, re-run with a lower speed (`python3 kokoro_voice.py batches/DATE.json am_michael 1.02`).
- Kokoro spells out words it doesn't know letter by letter (WAiNK came out "W A I N K"). Keep app and brand names on screen and say a plain word in the voice line ("the scanner app on your phone"). To check a line: `python3 -c "from kokoro_onnx import Kokoro; k=Kokoro('models/kokoro-v1.0.onnx','models/voices-v1.0.bin'); print(k.tokenizer.phonemize('LINE','en-us'))"`.
- vidIQ voice (Liam) is the old way and costs 28 credits a batch; use it only if Johnathan asks.
- **Fallback, no voice (Dec 3):** if Kokoro fails, build with `none` in place of the voice file (`python3 batch.py build batches/DATE.json none`). Each scene then holds for a reading time and the Short is text and music only, so the on-screen text must tell the whole tip.
- Look at every still, then every contact sheet (`work/<id>_sheet.png`). Fix any text that overflows, overlaps the host or misspells, then rebuild. `batches/DATE.report.json` must show no problems.
- Commit the specs, batch files and `out/*.mp4`, then push to main.

## 4. Draft

For each Short:
- `vidiq_video_upload` with its `raw_url` from the report.
- `vidiq_social_post_draft_create`: YouTube, platformAccountId `UCcGy6FUTnkkP3CxdwHZsfEA`, title, description as `text`, tags, categoryId 20, privacyStatus `public`, publishAt from the report.

Then end the turn with one message to Johnathan:
- Did / Next / You.
- Each Short: title, slot, length, and the file (send the mp4s with SendUserFile).
- Anything cut or uncertain from the fact check.
- The reply he can paste, in a copy box: `Yes, post all` (or `Yes except 2`).

## 5. When he says yes

- If a slot is less than 20 minutes away or past, move it to the next open slot today with `vidiq_social_post_draft_update`.
- Publish each approved draft with its latest revision, then check `vidiq_social_post_status`.
- Add a row per Short to `LOG.md`, mark the topics `posted` in `topics.md`, commit and push.
- Final message: Did / Next / You, with the YouTube links.

If he says hold or changes something, do that and nothing more. No reply means nothing posts.
