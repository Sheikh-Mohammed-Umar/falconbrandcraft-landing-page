import Header from './components/Header'
import Hero from './components/Hero'
import Services from './components/Services'
import Work from './components/Work'
import Approach from './components/Approach'
import Founder from './components/Founder'
import Contact from './components/Contact'
import Footer from './components/Footer'

// Static one-page site: no routing, no data fetching, no client state.
export default function App() {
  return (
    <>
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
    </>
  )
}
