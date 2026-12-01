# Phase 3 acceptance record

Base: rebuild/production at 89231aa. Decision: PARTIAL, development staging only. Production baseline d4a7879. The owner-private staging build has its own origin and IndexedDB database. Its source snapshot is 43f74db249b80994456d22a6f6143fd02f8c59e6 on the staging service.

## Data durability

Project mutations enqueue a binary IndexedDB draft, separately from explicit saves and previous revisions. The 300 ms debounce coalesces edits. After "Draf tersimpan" the write transaction has committed. On reopening, select Proyek → Draf otomatis → Pulihkan draf. Per-session keys preserve separate concurrent editions. Use Hapus draf terpilih to reclaim space. The editable project model is saved; unapplied form input and work inside an unfinished asynchronous import can be lost. Browser storage eviction or clearing still requires an external backup.

Before offline encoding, the app commits the project and a session marker atomically. On reopening, a Web Lock check distinguishes an active tab from an abandoned export, removes its partial OPFS file and identifies the recovery draft. Restore the draft and run export from frame zero. Automatic interrupted-session detection requires Web Locks. A completed output waiting for its download grace period can leave a temporary file if the tab is killed during that window.

Chromium DevTools Page.crash killed the renderer during a real 1080p export. A fresh page in the same browser context detected the interruption, recovered the title, assets and export settings, and downloaded two successive 1080p exports. A separate injected QuotaExceededError preserved the previous committed draft; a backup could still be downloaded and the committed draft reopened after tab closure. Backup import and re-export also passed the existing browser regression. Whole-device power loss, physical disk exhaustion, and clearing site data are outside this evidence.

## Execution and media inspection

Executed node scripts/build.mjs, node --test tests/*.test.mjs, and CHROMIUM_PATH=/usr/bin/chromium npx playwright test tests/*.spec.mjs --workers=1. Five unit-test files and eleven browser scenarios passed. An earlier external-storyboard test timed out in the rig editor; file-based JSON import and an explicit 14-joint assertion made the final run reproducible.

Executed python scripts/inspect-media.py for both evidence/1080p.mp4 and evidence/episode.webm, and decoded evidence/imported-120s.mp4 in full with ffmpeg -xerror. The MP4 has 900 H.264 frames at 1080 × 1920, 30 fps, 30.000 s video and a 30.016 s container with AAC. The WebM has 720 VP8 frames at 360 × 640, 24 fps and 30.020 s duration with Opus. Four correlation samples from each decoded audio track matched the source at 0 ms offset on an 8 kHz grid. This measures soundtrack timing, not phoneme identification.

| Desktop Chromium workload | Result |
|---|---|
| 30 s café MP4, 1080p30 | See evidence/1080p.json for download elapsed time. Repeated full exports completed after crash recovery. |
| 60 s, four actors, 65 environment records sharing artwork, 360p24 | 8.03 s export, sampled JS heap peak 8.69 MB. |
| 120 s imported storyboard, three external 14-part rigs, eight distinct 2048 × 1536 raster backgrounds, 360p24 | 2,880 decoded frames. 7.94 s from export click through local inspection. Whole-browser summed Linux proportional set size sampled every 500 ms: baseline 612.08 MB, sampled peak 766.45 MB, 15 complete samples. |

The 120-second project was imported through the UI from a generated JSON file, assigned a WAV upload, edited in the rig editor, saved, reloaded, previewed and exported. The WAV fixture is 30 seconds; the latter portion is silent. Backgrounds are synthetic, visually distinct and compressible. PSS covers the browser processes reported by CDP, including apportioned shared mappings, but excludes unreported device memory. Sampling can miss short peaks. The import decode budget and the per-scene export warning do not establish compatibility with all Android memory limits. Physical Android: NOT RUN.

Visual inspection covered ten decoded café frames and six consecutive sampled poses across the station scene change (frames 352–372). The imported rigs kept the torso and limbs connected. The left actor moves from a seated pose into standing. The courier's position resets at the authored location change, and the café medium framing shows part of the second actor. Frame strips and raw videos are in evidence/. These fixtures cannot establish continuity for arbitrary layouts.

## Audit against the twelve-part master

| Part | Implemented / exercised | Remaining acceptance gaps |
|---|---|---|
| 01. Mission | Storyboard, original art, external WAV, deterministic rendering, verified downloads | Release quality for owner artwork and a real episode remains unverified. |
| 02. Architecture/platform | Static build, single timestamp renderer, scene cache, local binary storage, schema migration, offline reload | Physical Android, memory on low-end hardware, installed PWA behavior and browser diversity. |
| 03. Workspace/projects | Project lifecycle, named saved projects, duplicate, backup/import, previous revision and autosaved drafts | Broad undo/redo, full mobile/accessibility audit and all navigation refinements. |
| 04. Characters | Limited sprites, layered rigs, visual pivots/order, reusable vector examples, external rig workflow | Full rotation limits, mirroring, configurable pose presets and exhaustive hostile hierarchy/transform checks. |
| 05. Acting | Independent limbs, IK feet, gestures, gaze and listening tilt; eased swing, cross-scene pose blend | Ground truth for arbitrary limb proportions, expression-intensity controls, richer acting and transitions. |
| 06. Dialogue | WAV decode, separate clip slots or full recording, scene speaker assignment, trim, offsets, mixing, deterministic envelope, manual/imported mouth cues | Intentional multi-speaker overlap, finer alignment editing and Indonesian forced alignment evaluation. |
| 07. Story/director | File storyboard import, create/copy/split/reorder, shots, blocking, camera easing | Complete manual camera tracks, lighting and transitions, explicit gap policy and full optional comic preset. |
| 08. Layers/timeline/subtitles | Foreground/background layers, parallax camera offsets, joint parenting, time tracks, numeric editing and subtitle pagination | Dedicated reusable prop library, some per-track editing, subtitle style controls and per-scene quality settings. |
| 09. Offline export | H.264/AAC and VP8/Opus verified; OPFS compressed output, backpressure, cancellation, restart | Additional device/codec combinations and memory behavior without OPFS. |
| 10. Mobile and demo | Six-scene café demo, timestamped preview benchmark, larger external-art fixture | Real Android FPS/thermal behavior, adaptive quality and natural acting verification with production assets. |
| 11. Acceptance | Unit, browser, storage failure, crash, export, audio marker, frame and stress evidence | Broader malformed import corpus, objective visual baselines and perceptual acceptance of arbitrary rigs. |
| 12. Delivery | Reproducible build, branch, staged build, media, CI workflows, inspection script and rollback notes | Release remains gated by the unresolved items above. |

Rollback: keep production on the original Pages revision. Staging can independently redeploy its previous staging snapshot. Do not migrate staging browser storage onto the production origin; use a validated portable backup for transfers.

