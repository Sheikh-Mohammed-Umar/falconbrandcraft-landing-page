# 3D falcon: plan and status tracker

Last updated: 2026-12-05. **If a session is lost, start here.**

Goal: replace the intro video with a real Three.js falcon (modelled and animated in
Blender) that reacts to the page:

1. On load it flies in from the **upper right**, on a **diagonal toward the lower left**,
   and **holds about 1 second in the centre**.
2. It then swoops to the **right side of the hero** and hovers there.
3. Scrolling to the next section moves it, **driven by scroll position**, to the **top of
   the screen in a small size**. Scrolling back up returns it to the hero.

Interpretation used (confirm with the studio): the flight ends its dive in the *centre*
of the screen (that is where it waits), rather than leaving through the bottom-left corner.
To make it exit bottom-left instead, change `introPose` in `src/falcon/choreography.js`.

## Status

Legend: [x] done and verified, [~] done with a known limit, [ ] not started.

| # | Step | Status | Notes |
|---|---|---|---|
| 1 | Falcon model: the studio's own peregrine (`scripts/blender/source/peregrine_falcon.blend`) rigged, baked and exported | [~] | `prepare_user_falcon.py` levels it, adds a 6-bone skeleton, skins it with **distance-based weights (not hand-painted)**, bakes Flap/Hover/Glide and exports `public/models/falcon.glb` (1.3 MB, 15k tris, 2048 px JPEG texture). Source file has no rig or animation of its own. |
| 2 | Three.js engine (`src/falcon/engine.js`) | [x] | Lazy-loaded, pixel-unit camera, clip blending, skinned-mesh measuring, visibility pause, resize, dispose. |
| 3 | Intro flight (dive, 1 s hold, swoop) | [x] | `introPose` in `choreography.js`; timings in `config.js` (4.6 s total, wall-clock, Skip button). |
| 4 | Scroll-driven hover -> dock | [x] | `scrollPose`; smoothed follow, wing speed boosts with scroll velocity. |
| 5 | Remove video, rewire page | [x] | `Intro.jsx/.css` and `public/intro.mp4` deleted; `FalconStage.jsx` + `App.jsx` phases: loading -> flying -> settling -> done. |
| 6 | Fallbacks | [x] | Reduced motion, restored scroll position, WebGL/model failure or 7 s timeout -> static hero photo. |
| 7 | Verification | [~] | Lint + build pass. Visual checks in headless Chromium (software WebGL) at 1440x900, 1280x800, 390x844, plus Blender renders of the rig. **No real GPU, Safari, Firefox or phone tested.** |
| 8 | Real-device QA and performance | [ ] | FPS/battery on a mid-range Android and iPhone; Safari/Firefox. If heavy: `--tex-size 1024`, lower `maxPixelRatio`. |
| 9 | Rig polish | [ ] | Optional: hand-paint shoulder/wrist weights, add an elbow bone, subtle feather/head motion. Check the shoulder roots at full flap if anything looks stretched. |
| 10 | Mobile hero polish | [ ] | On narrow screens the hovering falcon sits over the top of the sky band and can overlap the CTA row. |
| 11 | Timing / size sign-off with the studio | [ ] | Intro length, hover size, dock size and position (`config.js`, `buildAnchors`). |
| 12 | Per-section scroll moves | [ ] | Optional: e.g. a swoop at Work/Contact. Add keyframes after `scrollPose`. |
| 13 | Bundle size | [ ] | Three.js chunk is ~160 KB gzip (lazy). Optional: trim imports. |
| 14 | Model licence | [ ] | Confirm the falcon model/texture licence allows web distribution. |
| 15 | Dev-only black silhouette in debug screenshots | [x] | Cause: React StrictMode created two renderers on one canvas in dev. Fixed in `FalconStage.jsx` (no second renderer for a cancelled run). |

## How it works

- `scripts/blender/prepare_user_falcon.py` takes the studio's `.blend` (one static textured
  mesh), levels the body, centres/scales it, converts the material to Principled BSDF, builds
  the skeleton (`Body`, `Shoulder_L/R`, `Wrist_L/R`, `Tail`), skins it, keys **one baked
  timeline** (Flap, Hover, Glide back to back, every frame keyed, loops close) and exports
  `public/models/falcon.glb` + `src/falcon/clips.json`.
- `src/falcon/engine.js` loads the GLB, slices the timeline into three loopable clips with
  `AnimationUtils.subclip`, and blends them by weight. The camera is set so **1 world unit at
  z = 0 is 1 CSS pixel**, so anchors come straight from the DOM.
- `src/falcon/choreography.js` is pure maths: `buildAnchors` (centre, hover, dock, start),
  `introPose(t)`, `scrollPose(p)`.
- `src/components/FalconStage.jsx` measures the hero (`.hero__stage`, `.hero__band`), mounts
  the fixed click-through canvas and reports phases to `App.jsx` through `html[data-intro]`.
- All tunables (timings, angles, sizes, scroll range) are in `src/falcon/config.js`.

## Commands

```
npm install
npm run dev          # dev server; window.__falcon.debug.renderAt({ intro: 2.4 }) renders a frame
npm run build && npm run lint

# Rebuild the falcon GLB from the source .blend (Blender 3.6+; tested on 4.0.2)
blender -b scripts/blender/source/peregrine_falcon.blend \
  --python scripts/blender/prepare_user_falcon.py -- \
  --out public/models/falcon.glb --meta src/falcon/clips.json \
  [--blend scripts/blender/falcon_rigged.blend] [--tex-size 2048] [--jpeg-quality 85]
```

`window.__falcon.debug` exists only in dev builds.
`scripts/blender/build_placeholder_falcon.py` is the old procedural stand-in (kept for
reference; its output lives in `scripts/blender/placeholder/`, not in `public/`).

## Changing the falcon

Edit `scripts/blender/source/peregrine_falcon.blend` (or point the command at a new file)
and re-run the command above. The script expects:

- one mesh object named `falcon` (see `SOURCE_OBJECT`), a single material with an image
  texture, facing **-Y** (glTF +Z), wings along X, wings raised in the source pose;
- no armature (it builds its own). Camera, lights and Empties are ignored/removed.

If the pose or proportions change, retune the CONSTANTS block at the top of the script
(`SHOULDER`, `WRIST`, `TAIL_BASE`, `WING_START`, `HAND_START`, `BIND_ELEVATION`) and check
the result by rendering a few frames (bind pose, bottom of the beat, glide) in Blender.
Frame ranges are listed in `src/falcon/clips.json` (`Flap` 1-25, `Hover` 31-73,
`Glide` 81-153 at 24 fps; every clip's last frame equals its first).

## Resume prompt (paste into a new session)

"Continue the FALCON Brandcraft 3D falcon work (React + Vite + Three.js, model from Blender).
Read FALCON_3D_PLAN.md and PROJECT_STATUS.md, then continue at the first `[ ]` row in the
status table. Tunables are in src/falcon/config.js; the Blender pipeline is
scripts/blender/prepare_user_falcon.py."
