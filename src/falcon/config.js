// Every tunable for the 3D falcon lives here. Times are seconds, angles are
// degrees, sizes are CSS pixels (the Three.js camera is set up so that one
// world unit at z = 0 equals one CSS pixel).
//
// Yaw 0 = the falcon faces the viewer, negative yaw turns it to face screen
// left (towards the headline). Positive pitch = nose down.

export const FALCON = {
  model: '/models/falcon.glb',
  fov: 28,

  // Intro: top-right -> diagonal dive to the centre -> hold -> swoop to the hero.
  intro: {
    dive: 1.9,
    pause: 1.0, // "wait for a second in the centre"
    swoop: 1.7,
    revealAt: 0.45, // fraction of the swoop at which the page content fades in
    start: { x: 1.1, y: -0.16 }, // off-screen, as a fraction of viewport W/H
    startSpanFactor: 0.42, // size at the start, relative to the centre size
    skipSpeed: 5, // how fast "Skip intro" fast-forwards the flight
    dive_pose: { yaw: -48, pitch: 30, roll: -16 },
    pause_pose: { yaw: -20, pitch: -12, roll: 0 },
  },

  // Resting poses
  hover: { yaw: -52, pitch: 6, roll: -6 }, // right side of the hero
  dock: { yaw: -50, pitch: 8, roll: -8 }, // small, top of the screen

  // Scroll: the falcon moves from hover to dock while the page scrolls
  // through this share of the hero's height.
  scroll: {
    rangeOfHero: 0.85,
    bow: 0.07, // sideways swing of the flight path, as a fraction of viewport W
    smoothing: 9, // higher = snappier follow
    flapBoost: 0.012, // extra wing speed per px/s of scroll velocity
  },

  // Idle float while hovering / docked
  idle: { x: 0.012, y: 0.02, roll: 2.2 },

  // Rendering
  maxPixelRatio: 2,
  loadTimeoutMs: 7000,
}
