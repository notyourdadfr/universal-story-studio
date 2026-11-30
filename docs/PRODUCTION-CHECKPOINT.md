# Production branch checkpoint

Run `npm ci`, `node scripts/build.mjs`, and serve dist over HTTPS or localhost. The build copies the static frontend and the checked-in Mediabunny 1.66.5 browser bundle (MPL-2.0, vendor/LICENSE). Node is only needed by maintainers. The app uses IndexedDB, Canvas 2D, Web Audio and WebCodecs. The encoder runs without shared memory or special isolation headers. Device codec availability determines output.

## Operator guide

Open Cerita → Buka demo café. Video previews the six scenes. Drag the playhead or play the recording. Timeline edits the selected scene's speaker, words, duration and shot. In Aset upload a named transparent image and a background. Editor sendi adds transparent layers to a character. Select a parent when adding each layer, then tap the reference image to position the joint and switch mode to move its pivot. Move a layer to the front to draw it last. Proyek saves the active edition in this browser. Backup JSON includes media for transfer. Open JSON lanjutan, paste a backup and import it before saving the imported copy.

Use one voice recording spanning the episode or assign clips through Adegan → Audio per adegan. A scene identifies the speaker. Choose a start offset, file trim and gain. Music and effects use separate clip slots. Adding the first clip to a project with a full recording requires replacing that recording. The clip mixer currently supports episodes up to five minutes. Ekspor offline evaluates each frame and encodes to MP4 or WebM. Rekam video is the legacy wall-clock capture path.

## Editable formats

The current project and storyboard import is a JSON object with version 1, title, characters, environments and scenes arrays. Assets use string IDs, names and embedded image data URLs for transport. On-device originals may be Blobs. Each scene contains a unique id, finite start/end in seconds, environmentId, cast IDs, optional speakerId in cast, text, shot, subtitles and an actions object keyed by cast ID. The end boundary belongs to the following scene. The sample module illustrates blocking overrides in normalized stage coordinates. A project gets its storage ID and timestamps on save.

A layered character adds rig.parts in back-to-front order. Each part has a unique id, embedded src, local x/y joint position in reference-image pixels, optional parent joint ID, rotation angle in radians and pivotX/pivotY in source pixels. Animatable role IDs include head, leftArm, rightArm, leftLeg and rightLeg. A plain uploaded image uses limited sprite motion. The sample rigs and café illustration are original SVG assets. The English dialogue in sample/dialogue.wav uses FFmpeg Flite synthetic voices. Amplitude envelopes sample 50 windows per second. Scene speaker assignment gates the mouth. For sample vector faces import a JSON array of scene-relative cues, for example `[{"start":0.1,"end":0.25,"shape":"O"}]`. Cues are sorted, non-overlapping, and bounded by scene duration. Supported shapes are closed, neutral, A, E, I, O, U, MBP, FV and other. Gaps close the mouth. No forced alignment model is included.

## Verification and release

From the repository root execute:

```sh
npm ci
node scripts/build.mjs
node --test tests/*.test.mjs
npx playwright install chromium
npx playwright test tests/*.spec.mjs --workers=1
ffprobe -v error -count_frames -show_streams -show_format evidence/episode.webm
ffmpeg -v error -i evidence/episode.webm -f null -
```

For a system Chromium set CHROMIUM_PATH to its executable. FFmpeg/FFprobe and Python 3 are required by browser tests. Evidence includes a real browser download, contact sheet, preview and stream metadata. Desktop Linux with mobile viewport emulation is the only mobile evidence here.

Release remains partial. Pending gates include physical Android performance and memory, 1080p30 H.264/AAC, large-project and interruption recovery, full articulation with lower limbs and hands, eye targets, seamless shot continuity, layered environments, prop attachments, adaptive preview, Android installation, complete timeline controls and robust schema migration. Extend the browser tests to cover clip reassignment, overlapping speakers, retiming mixed clips, rig pivot edits, cancellation and storage failure. The current exporter holds compressed output in memory and limits the active export to 40 images. Recheck imported rigs and extreme image dimensions before releasing public import tooling.

Keep production pinned to main at the audited baseline d4a7879 until release gates pass. For isolated testing serve dist from this branch on a separate origin. For a future approved deployment archive the current Pages source SHA, publish the tested static build, and roll back by redeploying that archived SHA if smoke tests fail. Browser storage is origin-specific.
