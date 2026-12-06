// Pure functions only (no DOM, no Three.js): they turn "where are we in the
// intro / scroll" into a pose. The engine applies the pose to the model.
//
// A pose is:
//   x, y        viewport position in CSS px (origin top-left)
//   span        wingspan in CSS px
//   yaw, pitch, roll   degrees
//   flap, hover, glide target weights of the three baked wing clips
//   speed       clip time scale
//   float       0..1 strength of the idle bobbing

import { FALCON } from './config.js'

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (t) => t * t * (3 - 2 * t)
const easeOutCubic = (t) => 1 - (1 - t) ** 3
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

/** Anchor poses for the current layout. `m` comes from measureLayout(). */
export function buildAnchors(m, cfg = FALCON) {
  const { W, H, stage, band, gutter } = m
  const narrow = W < 900

  const centerSpan = Math.min(W * (narrow ? 0.92 : 0.56), H * 0.9, 740)
  const hoverSpan = narrow
    ? Math.min(W * 0.9, 380)
    : Math.min(stage.width * 0.92, H * 0.74, 660)
  const dockSpan = Math.max(88, Math.min(W * 0.095, 140))

  const hover = {
    x: narrow ? W * 0.5 : band.left + band.width / 2,
    y: Math.min(stage.top + stage.height * 0.5, H * (narrow ? 0.7 : 0.56)),
    span: hoverSpan,
    ...cfg.hover,
  }
  const dock = {
    x: W - gutter - dockSpan * 0.5,
    y: dockSpan * 0.34 + 18,
    span: dockSpan,
    ...cfg.dock,
  }
  const center = { x: W / 2, y: H / 2, span: centerSpan }
  const start = {
    x: W * cfg.intro.start.x,
    y: H * cfg.intro.start.y,
    span: centerSpan * cfg.intro.startSpanFactor,
  }
  return { W, H, hover, dock, center, start, scrollRange: Math.max(1, m.scrollRange) }
}

export function introDuration(cfg = FALCON) {
  const { dive, pause, swoop } = cfg.intro
  return dive + pause + swoop
}

export function introRevealTime(cfg = FALCON) {
  const { dive, pause, swoop, revealAt } = cfg.intro
  return dive + pause + swoop * revealAt
}

/** Pose at time t (seconds) of the intro flight. */
export function introPose(t, a, cfg = FALCON) {
  const { dive, pause, swoop, dive_pose: dp, pause_pose: pp } = cfg.intro

  // 1. Diagonal dive: off-screen top-right -> centre, braking into the hold.
  if (t < dive) {
    const u = clamp01(t / dive)
    const e = easeOutCubic(u)
    const brake = smooth(clamp01((u - 0.62) / 0.38))
    return {
      x: lerp(a.start.x, a.center.x, e),
      y: lerp(a.start.y, a.center.y, e),
      span: lerp(a.start.span, a.center.span, e),
      yaw: lerp(dp.yaw, pp.yaw, e),
      pitch: lerp(dp.pitch, pp.pitch, e),
      roll: lerp(dp.roll, pp.roll, e),
      flap: 1 - brake,
      hover: 0,
      glide: brake,
      speed: lerp(1.3, 0.9, e),
      float: 0,
    }
  }

  // 2. The one-second hold in the centre: wings wide, small float.
  if (t < dive + pause) {
    return {
      x: a.center.x,
      y: a.center.y,
      span: a.center.span,
      yaw: pp.yaw,
      pitch: pp.pitch,
      roll: pp.roll,
      flap: 0,
      hover: 0.25,
      glide: 0.75,
      speed: 1,
      float: 1,
    }
  }

  // 3. Swoop to the right-hand hover position, turning to face the headline.
  const v = clamp01((t - dive - pause) / swoop)
  const e = easeInOutCubic(v)
  const arc = Math.sin(Math.PI * e)
  const power = smooth(clamp01(arc * 1.4))
  return {
    x: lerp(a.center.x, a.hover.x, e),
    y: lerp(a.center.y, a.hover.y, e) - arc * a.H * 0.07,
    span: lerp(a.center.span, a.hover.span, e),
    yaw: lerp(pp.yaw, a.hover.yaw, e),
    pitch: lerp(pp.pitch, a.hover.pitch, e) - arc * 10,
    roll: lerp(pp.roll, a.hover.roll, e) - arc * 16,
    flap: power,
    hover: (1 - power) * e,
    glide: (1 - power) * (1 - e),
    speed: lerp(0.9, 1, e),
    float: smooth(clamp01((v - 0.7) / 0.3)),
  }
}

/** Pose for scroll progress p (0 = top of the page, 1 = docked). */
export function scrollPose(p, a, cfg = FALCON) {
  const e = smooth(clamp01(p))
  const arc = Math.sin(Math.PI * e)
  const { hover, dock } = a
  return {
    x: lerp(hover.x, dock.x, e) - arc * a.W * cfg.scroll.bow,
    y: lerp(hover.y, dock.y, e),
    span: lerp(hover.span, dock.span, e),
    yaw: lerp(hover.yaw, dock.yaw, e) + arc * 8,
    pitch: lerp(hover.pitch, dock.pitch, e) - arc * 14,
    roll: lerp(hover.roll, dock.roll, e) - arc * 10,
    flap: arc,
    hover: 1 - arc,
    glide: 0,
    speed: 1,
    float: 1 - e * 0.5,
  }
}
