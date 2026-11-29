import { useEffect, useRef } from 'react'
import './Intro.css'

// Longest we will hold the visitor on the intro (the clip is ~8s), in case the
// video stalls on a slow connection.
const MAX_WAIT_MS = 12000
// Slightly longer than the CSS reveal, in case transitionend never fires.
const REVEAL_MS = 1300
// Video speed
const PLAYBACK_RATE = 2.5 // 1 = normal, 2 = twice as fast

// Full-screen intro video. When it ends (or is skipped, or fails) the overlay
// is wiped away from the bottom to the top, revealing the site underneath.
export default function Intro({ phase, onReveal, onDone }) {
  const videoRef = useRef(null)

  // Safety net: never trap the visitor on the intro.
  useEffect(() => {
    if (phase !== 'playing') return undefined
    const id = window.setTimeout(onReveal, MAX_WAIT_MS)
    return () => window.clearTimeout(id)
  }, [phase, onReveal])

  useEffect(() => {
    if (phase !== 'revealing') return undefined
    const id = window.setTimeout(onDone, REVEAL_MS)
    return () => window.clearTimeout(id)
  }, [phase, onDone])

  // Autoplay can be refused (data saver, low power mode): skip straight to the site.
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.playbackRate = PLAYBACK_RATE
    const attempt = video.play()
    if (attempt && typeof attempt.catch === 'function') attempt.catch(onReveal)
  }, [onReveal])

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
      <video
        ref={videoRef}
        className="intro__video"
        src="/intro.mp4"
        muted
        autoPlay
        playsInline
        preload="auto"
        aria-hidden="true"
        onEnded={onReveal}
        onError={onReveal}
      />
      <button type="button" className="intro__skip" onClick={onReveal}>
        Skip intro
      </button>
      <div className="intro__edge" aria-hidden="true" />
    </div>
  )
}
