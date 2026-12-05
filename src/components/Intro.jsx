import { useEffect } from 'react'
import './Intro.css'

// A short hold keeps the first paint stable before the reveal animation starts.
const INTRO_HOLD_MS = 350
// Slightly longer than the CSS reveal, in case transitionend never fires.
const REVEAL_MS = 1300

// Full-screen intro overlay. The overlay is wiped away from the bottom to the
// top, revealing the site underneath without playing a video.
export default function Intro({ phase, onReveal, onDone }) {
  useEffect(() => {
    if (phase !== 'playing') return undefined
    const id = window.setTimeout(onReveal, INTRO_HOLD_MS)
    return () => window.clearTimeout(id)
  }, [phase, onReveal])

  useEffect(() => {
    if (phase !== 'revealing') return undefined
    const id = window.setTimeout(onDone, REVEAL_MS)
    return () => window.clearTimeout(id)
  }, [phase, onDone])

  if (phase === 'done') return null

  return (
    <div
      className={`intro${phase === 'revealing' ? ' intro--revealing' : ''}`}
      role="region"
      aria-label="FALCON Brandcraft intro"
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget) onDone()
      }}
    >
      <div className="intro__edge" aria-hidden="true" />
    </div>
  )
}
