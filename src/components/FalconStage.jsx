import { useEffect, useRef } from 'react'
import { FALCON } from '../falcon/config'
import './FalconStage.css'

// Raw DOM measurements for the engine. Vertical values are document
// coordinates, so they describe the layout at scroll position 0.
function measureLayout() {
  const W = window.innerWidth
  const H = window.innerHeight
  const sy = window.scrollY
  const hero = document.getElementById('top')
  const stageEl = hero?.querySelector('.hero__stage')
  const bandEl = hero?.querySelector('.hero__band')
  const containerEl = document.querySelector('.container')

  const s = stageEl?.getBoundingClientRect()
  const b = bandEl?.getBoundingClientRect()
  const stage = s
    ? { left: s.left, width: s.width, top: s.top + sy, height: s.height }
    : { left: W * 0.5, width: W * 0.5, top: 0, height: H * 0.7 }
  const band = b ? { left: b.left, width: b.width } : { left: W * 0.7, width: W * 0.2 }
  const gutter = containerEl ? parseFloat(getComputedStyle(containerEl).paddingLeft) || 24 : 24
  const heroHeight = hero ? hero.offsetHeight : H

  return { W, H, stage, band, gutter, scrollRange: heroHeight * FALCON.scroll.rangeOfHero }
}

/**
 * Fixed, full-viewport canvas that carries the 3D falcon. Three.js and the
 * model are loaded lazily; if either fails the static hero image is shown.
 */
export default function FalconStage({ phase, reducedMotion, onReady, onSettle, onDone, onFail }) {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)
  const latest = useRef({})

  useEffect(() => {
    latest.current = { phase, onReady, onSettle, onDone, onFail }
  })

  useEffect(() => {
    const root = document.documentElement
    let cancelled = false
    let failed = false
    let engine = null

    const fail = () => {
      if (cancelled || failed) return
      failed = true
      root.dataset.falcon = 'fallback'
      latest.current.onFail?.()
    }
    const timeout = window.setTimeout(fail, FALCON.loadTimeoutMs)

    import('../falcon/engine.js')
      .then(({ createFalconEngine }) => {
        // A cancelled run (React StrictMode mounts twice in dev) must not create a
        // second renderer on the same canvas: they would fight over GL state.
        if (cancelled) return null
        return createFalconEngine({
          canvas: canvasRef.current,
          getLayout: measureLayout,
          reducedMotion,
          onSettle: () => latest.current.onSettle?.(),
          onDone: () => latest.current.onDone?.(),
        })
      })
      .then((created) => {
        if (!created) return
        window.clearTimeout(timeout)
        if (cancelled || failed) {
          created.destroy()
          return
        }
        engine = created
        engineRef.current = created
        root.dataset.falcon = 'webgl'
        if (import.meta.env.DEV) window.__falcon = created
        latest.current.onReady?.()
        if (latest.current.phase === 'loading') created.startIntro()
      })
      .catch(fail)

    return () => {
      cancelled = true
      window.clearTimeout(timeout)
      engine?.destroy()
      engineRef.current = null
    }
  }, [reducedMotion])

  const showSkip = phase === 'flying' || phase === 'settling'

  return (
    <>
      <canvas ref={canvasRef} className="falcon-canvas" aria-hidden="true" />
      {showSkip && (
        <button type="button" className="falcon-skip" onClick={() => engineRef.current?.skipIntro()}>
          Skip intro
        </button>
      )}
    </>
  )
}
