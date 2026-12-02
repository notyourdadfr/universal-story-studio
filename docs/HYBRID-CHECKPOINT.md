# Hybrid integration checkpoint

## Current continuation

The 3D editor now keeps an IndexedDB draft with binary audio using the existing transactional journal. JSON backup includes audio, imported projects are validated and audio is decoded before replacing the active project. Storage failures are surfaced. A durable export marker allows recovery after a renderer crash and safe restart from the beginning, using Web Locks where supported. Changing export resolution is saved in the draft. Export disables editing while it runs.

Chromium tests passed for audio through reload and backup, malformed imports, a simulated IndexedDB failure, cancellation and retry, and a renderer crash during export. These tests cover one browser origin and the prototype workflow. They do not establish complete project management, or portability across all devices. Backups can contain up to 100 MiB of JSON. Drafts are a single 3D active project, independent of the 2D project selector.

A native 1080 × 1920 WebM export completed in 3.7 minutes on headless Chrome 156 with SwiftShader. It contains VP8 video, Opus audio, 900 frames at 30 FPS and 30.020 seconds container duration. All frames decoded. Maximum timestamp error was 0.000334 seconds. Six audio markers measured 0.75 ms offset. The scene and audio are technical fixtures, not the requested narrative acceptance episode. H.264/AAC 3D and a narrative production workflow remain unverified. The 1080p output was produced before the latest recovery code, which shares the same renderer and encoder.

Profile evidence in evidence/hybrid/profile.json measures six warmed render-plus-canvas-copy calls, not isolated GPU timing. On SwiftShader 360p took 18.3–46.0 ms and 1080p took 143.5–188.5 ms. With antialiasing disabled in an isolated experiment, 1080p took 119.1–161.1 ms. This option has not been applied to normal export. Scene preparation took 7.7 ms in that run. Shadows are already disabled. Geometry setup, capture, video encoding, audio encoding, muxing and memory are not yet independently profiled. Hardware GPU behavior is NOT RUN.

Decoded strip evidence/hybrid/sequence.jpg shows the two characters and one repetitive camera composition. This is insufficient to claim expressive interaction or production visual quality. The renderer still needs a shared 2D/3D adapter, unified project model, complete scene and character controls, and production acceptance projects. Physical Android remains NOT RUN.

### Operating the prototype

Open hybrid.html from the staging package, add characters and choose environmental colors. Apply an action and camera to the 30-second scene, upload audio, choose a resolution, and export. Autosave restores the active draft on reload. Use Unduh proyek dan audio to create a portable backup, and Pulihkan proyek to import it. If an export is interrupted, reopen the page and start it again. A restart begins at frame zero. Quota or storage errors are displayed in the status area.

Build with npm ci and node scripts/build.mjs. CI publishes a downloadable staging-static artifact. Deploy dist to a separate HTTPS staging origin. Existing production is d4a7879. With owner approval, deployment can publish a tested build and rollback by redeploying d4a7879. Browser storage is origin-specific, so transfer projects with a backup.

The older checkpoint below records the earlier state and is retained for history.

Branch starts at 3162731. Production remains at d4a7879. The original attachment is preserved in reference/studio-fondasi.html. Its procedural environment uses a fixed random seed, while its original animation and camera interpolation depend on wall-clock time. It uses a single visible character in live mode, localStorage for its settings, remote Three.js r128, and real-time MediaRecorder.

The experimental isolated 3D page uses the original character and environment construction code with a bundled, pinned Three.js 0.128.0 (MIT, see vendor/THREE-LICENSE). It evaluates poses from explicit scene-local timestamps and copies the WebGL canvas to the 2D composition canvas for the existing offline encoder. Two procedural characters, basic actions, six camera presets, basic prompt generation and external audio upload are exposed. 2D remains the existing entry point and has not been migrated.

This is an integration checkpoint, not a complete hybrid studio. The 3D project is separate from 2D storage and schema. Its JSON download does not include audio, and it has no autosave or durable project library. Do not use it for irreplaceable work. The 3D editor currently supports one 30-second scene and one action applied to the first character. Character sheets, environment sheets, object editing, multiple scenes, facial expressions, mouth animation, camera interpolation and complete creator controls are pending. The 2D renderer has not yet been wrapped in the adapter contract. Project import validation and recovery require hardening. Shared audio, subtitles, persistence, project management and backup are not integrated. The sample uses the existing fixture audio for technical validation and is not a finished narrative episode.

Local verification on desktop Chromium with software WebGL:
- node --test tests/*.test.mjs passed (five test files).
- CHROMIUM_PATH=/usr/bin/chromium npx playwright test tests/*.spec.mjs --workers=1 passed, 13 tests in 2.2 minutes.
- 1080 × 1920, 30 fps 3D export did not finish within the browser test's 180-second download timeout. The test was then changed to 360 × 640 to assess the rest of the pipeline.
- 360 × 640 export produced a 30.020-second VP8/Opus WebM with 900 decoded frames. Six audio marker offsets measured 0.75 ms using scripts/inspect-media.py. This does not verify H.264/AAC 3D output or the 1080p requirement.
- evidence/hybrid/preview.png shows the actual browser render and evidence/hybrid/episode-3d.webm is the downloaded output.
- Physical Android, GPU memory cleanup, cancellation under load, interrupted export recovery, 3D portable audio backup and complete visual sequence review are NOT RUN.

Reproduce with npm ci, node scripts/build.mjs, and CHROMIUM_PATH=/usr/bin/chromium npx playwright test tests/hybrid.spec.mjs --workers=1. Inspect the output with python scripts/inspect-media.py evidence/hybrid/episode-3d.webm fixtures/radio/siaran.wav 3.2 8.3 13.2 18.2 23.4 27.4.

Remaining deliverables include the complete shared adapter and data architecture, creator dashboard, 3D production workflow, deterministic migration and audio-enabled backups, both 1080p H.264/AAC acceptance videos, full behavioral and visual verification, accessible staging, and a release assessment. Keep this branch isolated from production.
