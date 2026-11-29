import portrait from '../assets/founder.webp'
import { FOUNDER } from '../content'
import './Founder.css'

export default function Founder() {
  return (
    <section id="about" className="section section--flush-end theme-ink" aria-labelledby="about-title">
      <div className="container founder__grid">
        <div className="founder__copy">
          <h2 id="about-title">{FOUNDER.title}</h2>

          <figure className="founder__quote">
            <blockquote>
              <p>{FOUNDER.quote}</p>
            </blockquote>
            <figcaption>
              <strong>{FOUNDER.name}</strong>
              <span>{FOUNDER.role}</span>
            </figcaption>
          </figure>

          <dl className="proof">
            {FOUNDER.proof.map((item) => (
              <div key={item.name} className="proof__item">
                <dt>{item.name}</dt>
                <dd>{item.text}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="founder__stage">
          <div className="founder__band" aria-hidden="true" />
          <img src={portrait} width="760" height="1524" alt={FOUNDER.portraitAlt} loading="lazy" decoding="async" />
        </div>
      </div>
    </section>
  )
}
