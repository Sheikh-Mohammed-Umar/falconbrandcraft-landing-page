import { useCallback, useLayoutEffect, useState } from 'react'
import Intro from './components/Intro'
import Header from './components/Header'
import Hero from './components/Hero'
import Services from './components/Services'
import Work from './components/Work'
import Approach from './components/Approach'
import Founder from './components/Founder'
import Contact from './components/Contact'
import Footer from './components/Footer'

// Static one-page site: no routing, no data fetching. The only state is the
// intro video's phase: playing -> revealing (bottom-to-top wipe) -> done.
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function App() {
  const [phase, setPhase] = useState(() => (prefersReducedMotion() ? 'done' : 'playing'))
  const reveal = useCallback(() => setPhase((p) => (p === 'playing' ? 'revealing' : p)), [])
  const finish = useCallback(() => setPhase('done'), [])

  // Before first paint, so the hero's entrance animation is held until the reveal.
  useLayoutEffect(() => {
    document.documentElement.dataset.intro = phase
  }, [phase])

  return (
    <>
      <Intro phase={phase} onReveal={reveal} onDone={finish} />
      <div className="site" inert={phase === 'playing'}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Hero />
        <Services />
        <Work />
        <Approach />
        <Founder />
        <Contact />
      </main>
      <Footer />
      </div>
    </>
  )
}
