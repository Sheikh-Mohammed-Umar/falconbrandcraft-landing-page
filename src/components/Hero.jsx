import falcon from '../assets/falcon.webp'
import { HERO, SITE } from '../content'
import './Hero.css'

export default function Hero() {
  return (
    <section id="top" className="hero theme-ink" aria-labelledby="hero-title">
      <div className="container hero__content">
        <h1 id="hero-title" className="hero__title">
          <span className="hero__line hero__line--soft">{HERO.lineOne}</span>
          <span className="hero__line">{HERO.lineTwo}</span>
        </h1>
        <p className="lead hero__lead">{SITE.statement}</p>
        <div className="hero__actions">
          <a className="btn btn--sky" href="#contact">
            {HERO.primaryCta}
          </a>
          <a className="text-link" href="#work">
            {HERO.secondaryCta}
          </a>
        </div>
        <p className="hero__motto">
          <span className="hero__rule" aria-hidden="true" />
          {SITE.motto}
        </p>
      </div>

      <div className="hero__stage" aria-hidden="true">
        <div className="hero__band" />
        <div className="hero__falcon">
          <img src={falcon} width="1100" height="969" alt="" fetchPriority="high" decoding="async" />
        </div>
      </div>
    </section>
  )
}
