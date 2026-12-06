import { useCallback, useLayoutEffect, useState } from 'react'
import FalconStage from './components/FalconStage'
import Header from './components/Header'
import Hero from './components/Hero'
import Services from './components/Services'
import Work from './components/Work'
import Approach from './components/Approach'
import Founder from './components/Founder'
import Contact from './components/Contact'
import Footer from './components/Footer'

// Static one-page site: no routing, no data fetching. The only state is the
// intro phase, driven by the 3D falcon (src/falcon):
//   loading  -> model is loading, page is held back
//   flying   -> falcon flies in (diagonal dive, hold in the centre)
//   settling -> falcon swoops to the hero, page content fades in
//   done     -> intro over; the falcon now follows the scroll position
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Skip the intro for reduced motion, and when the browser restored a scrolled page.
const shouldSkipIntro = () =>
  prefersReducedMotion() || (typeof window !== 'undefined' && window.scrollY > 40)

export default function App() {
  const [reducedMotion] = useState(prefersReducedMotion)
  const [phase, setPhase] = useState(() => (shouldSkipIntro() ? 'done' : 'loading'))

  const ready = useCallback(() => setPhase((p) => (p === 'loading' ? 'flying' : p)), [])
  const settle = useCallback(() => setPhase((p) => (p === 'flying' ? 'settling' : p)), [])
  const finish = useCallback(() => setPhase('done'), [])

  // Before first paint, so the hero's entrance animation is held until the falcon arrives.
  useLayoutEffect(() => {
    document.documentElement.dataset.intro = phase
  }, [phase])

  return (
    <>
      <FalconStage
        phase={phase}
        reducedMotion={reducedMotion}
        onReady={ready}
        onSettle={settle}
        onDone={finish}
        onFail={finish}
      />
      <div className="site" inert={phase === 'loading' || phase === 'flying'}>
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
