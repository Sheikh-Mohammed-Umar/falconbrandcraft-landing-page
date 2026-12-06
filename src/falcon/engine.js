import {
  AnimationClip,
  AnimationMixer,
  AnimationUtils,
  Box3,
  DirectionalLight,
  Group,
  HemisphereLight,
  LoopRepeat,
  MathUtils,
  PerspectiveCamera,
  SRGBColorSpace,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import clipsMeta from './clips.json'
import { FALCON } from './config.js'
import {
  buildAnchors,
  introDuration,
  introPose,
  introRevealTime,
  scrollPose,
} from './choreography.js'

const damp = (rate, dt) => 1 - Math.exp(-rate * dt)
const clamp01 = (v) => Math.min(1, Math.max(0, v))

/**
 * Creates the falcon renderer on `canvas` (a fixed, full-viewport overlay).
 *
 * getLayout()  -> raw DOM measurements (see measureLayout in FalconStage.jsx)
 * Resolves once the model is loaded. Rejects if WebGL or the model is unavailable.
 */
export async function createFalconEngine({
  canvas,
  getLayout,
  reducedMotion = false,
  onSettle = () => {},
  onDone = () => {},
}) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = SRGBColorSpace

  const scene = new Scene()
  const camera = new PerspectiveCamera(FALCON.fov, 1, 1, 10000)

  // Light rig: soft sky fill, warm key, and a sky-blue rim so the dark bird
  // keeps its silhouette on the ink-coloured sections.
  scene.add(new HemisphereLight(0xe3edf5, 0x4b5259, 1.5))
  const key = new DirectionalLight(0xfff3e4, 2.6)
  key.position.set(-1, 1.3, 1.6)
  const rim = new DirectionalLight(0x3b9ed8, 3.4)
  rim.position.set(1.3, 0.5, -1)
  const fill = new DirectionalLight(0xd9bd9f, 0.7)
  fill.position.set(0.6, -1, 1)
  scene.add(key, rim, fill)

  // ---- Model -------------------------------------------------------------
  let gltf
  try {
    gltf = await new GLTFLoader().loadAsync(FALCON.model)
  } catch (error) {
    renderer.dispose()
    throw error
  }
  const model = gltf.scene
  model.traverse((o) => {
    if (o.isMesh) o.frustumCulled = false
  })
  const pivot = new Group()
  pivot.rotation.order = 'YXZ'
  pivot.add(model)
  scene.add(pivot)

  // One baked timeline -> three loopable clips (see scripts/blender/prepare_user_falcon.py).
  const mixer = new AnimationMixer(model)
  const timeline = new AnimationClip('Timeline', -1, gltf.animations.flatMap((a) => a.tracks))
  const actions = {}
  for (const [name, { start, frames }] of Object.entries(clipsMeta.clips)) {
    const clip = AnimationUtils.subclip(timeline, name, start, start + frames + 1, clipsMeta.fps)
    const action = mixer.clipAction(clip)
    action.setLoop(LoopRepeat, Infinity)
    action.play()
    action.setEffectiveWeight(0)
    actions[name] = action
  }

  // Measure the wingspan in model units with the wings in the glide pose.
  actions.Glide.setEffectiveWeight(1)
  mixer.update(0)
  model.updateMatrixWorld(true)
  // Skinned meshes bound their bounding box once: make sure it reflects this pose.
  model.traverse((o) => {
    if (o.isSkinnedMesh) {
      o.skeleton.update()
      o.computeBoundingBox()
    }
  })
  const spanUnits = new Box3().setFromObject(model).getSize(new Vector3()).x || 3

  // ---- State -------------------------------------------------------------
  const state = {
    layout: null,
    anchors: null,
    weights: { Flap: 0, Hover: 0, Glide: 1 },
    scrollP: 0,
    lastScrollP: 0,
    scrollVel: 0,
    introT: 0,
    introSpeed: 1,
    introActive: false,
    settled: false,
    idleT: 0,
    idleFade: 1,
    frozen: false,
    last: 0,
  }
  const total = introDuration()
  const revealT = introRevealTime()

  function measure() {
    state.layout = getLayout()
    state.anchors = buildAnchors(state.layout)
  }

  function resize() {
    const W = window.innerWidth
    const H = window.innerHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, FALCON.maxPixelRatio))
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    camera.position.set(0, 0, H / 2 / Math.tan(MathUtils.degToRad(FALCON.fov / 2)))
    camera.far = camera.position.z * 6
    camera.updateProjectionMatrix()
    measure()
  }

  function targetScroll() {
    return clamp01(window.scrollY / (state.anchors?.scrollRange || 1))
  }

  function applyPose(pose, dt, instant = false) {
    const { W, H } = state.anchors
    const idle = state.idleT
    const f = pose.float * state.idleFade * (reducedMotion ? 0 : 1)
    const x = pose.x + Math.sin(idle * 0.8 + 1) * pose.span * FALCON.idle.x * f
    const y = pose.y + Math.sin(idle * 1.35) * pose.span * FALCON.idle.y * f
    const roll = pose.roll + Math.sin(idle * 1.1) * FALCON.idle.roll * f

    pivot.position.set(x - W / 2, H / 2 - y, 0)
    pivot.scale.setScalar(pose.span / spanUnits)
    pivot.rotation.set(
      MathUtils.degToRad(pose.pitch),
      MathUtils.degToRad(pose.yaw),
      MathUtils.degToRad(roll),
    )

    // Wing clips: blend towards the pose's target weights.
    const target = reducedMotion
      ? { Flap: 0, Hover: 0, Glide: 1 }
      : { Flap: pose.flap, Hover: pose.hover, Glide: pose.glide }
    const k = instant ? 1 : damp(7, dt)
    for (const name of Object.keys(actions)) {
      state.weights[name] += (target[name] - state.weights[name]) * k
      actions[name].setEffectiveWeight(state.weights[name])
    }
    const boost = 1 + Math.min(2.2, Math.abs(state.scrollVel) * FALCON.scroll.flapBoost)
    const speed = reducedMotion ? 0 : pose.speed * boost
    actions.Flap.setEffectiveTimeScale(speed)
    actions.Hover.setEffectiveTimeScale(speed)
    actions.Glide.setEffectiveTimeScale(speed)
  }

  function currentPose(raw) {
    if (state.introActive) {
      // The intro runs on wall-clock time so it lasts the same on slow devices.
      state.introT += raw * state.introSpeed
      if (!state.settled && state.introT >= revealT) {
        state.settled = true
        onSettle()
      }
      if (state.introT >= total) {
        state.introActive = false
        state.introT = total
        onDone()
      } else {
        return introPose(state.introT, state.anchors)
      }
    }
    return scrollPose(state.scrollP, state.anchors)
  }

  function tick(timeMs) {
    const now = timeMs / 1000
    const raw = Math.min(0.5, Math.max(0, now - (state.last || now)))
    const dt = Math.min(0.05, raw) // smoothing and wing animation stay stable on slow frames
    state.last = now
    if (state.frozen) return

    const target = targetScroll()
    const follow = damp(FALCON.scroll.smoothing, dt)
    state.scrollP += (target - state.scrollP) * follow
    state.scrollVel = dt > 0 ? ((state.scrollP - state.lastScrollP) * state.anchors.scrollRange) / dt : 0
    state.lastScrollP = state.scrollP

    state.idleT += dt
    if (!state.introActive) state.idleFade = Math.min(1, state.idleFade + dt * 0.8)

    const pose = currentPose(raw)
    applyPose(pose, dt)
    mixer.update(dt)
    renderer.render(scene, camera)
  }

  function onVisibility() {
    if (document.hidden) renderer.setAnimationLoop(null)
    else {
      state.last = 0
      renderer.setAnimationLoop(tick)
    }
  }

  // ---- Public API ----------------------------------------------------------
  resize()
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(document.documentElement)
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', onVisibility)
  document.fonts?.ready.then(measure)

  state.scrollP = state.lastScrollP = targetScroll()
  applyPose(scrollPose(state.scrollP, state.anchors), 0, true)
  renderer.render(scene, camera)
  renderer.setAnimationLoop(tick)

  const api = {
    startIntro() {
      if (reducedMotion || state.introActive) return
      state.introActive = true
      state.introT = 0
      state.introSpeed = 1
      state.settled = false
      measure()
      applyPose(introPose(0, state.anchors), 0, true)
      state.weights = { Flap: 1, Hover: 0, Glide: 0 }
    },
    skipIntro() {
      if (state.introActive) state.introSpeed = FALCON.intro.skipSpeed
    },
    remeasure: measure,
    destroy() {
      renderer.setAnimationLoop(null)
      resizeObserver.disconnect()
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibility)
      scene.traverse((o) => {
        if (!o.isMesh) return
        o.geometry.dispose()
        ;(Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          m.map?.dispose()
          m.dispose()
        })
      })
      renderer.dispose()
    },
  }

  // Deterministic rendering for screenshots and visual checks (dev builds only).
  if (import.meta.env.DEV) {
    api.debug = {
      /** Render one frame: { intro: seconds } or { scroll: 0..1 }, plus { wing: seconds into the clips }. */
      renderAt({ intro = null, scroll = 0, wing = 0, clipMix = null } = {}) {
        state.frozen = true
        renderer.setAnimationLoop(null)
        state.introActive = false
        state.idleFade = 0
        const pose =
          intro !== null ? introPose(intro, state.anchors) : scrollPose(scroll, state.anchors)
        if (clipMix) Object.assign(pose, clipMix)
        applyPose(pose, 0, true)
        mixer.setTime(wing)
        renderer.render(scene, camera)
        return pose
      },
      spanUnits,
      total,
      revealT,
      pivot,
      camera,
    }
  }

  return api
}
