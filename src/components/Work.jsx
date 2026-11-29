import { WORK } from '../content'
import './Work.css'

export default function Work() {
  return (
    <section id="work" className="section theme-ink" aria-labelledby="work-title">
      <div className="container">
        <div className="work__head">
          <h2 id="work-title">{WORK.title}</h2>
          <p className="lead">{WORK.intro}</p>
        </div>
        <ul className="work__grid">
          {WORK.items.map((item) => (
            <li key={item.id} className={item.wide ? 'work__item work__item--wide' : 'work__item'}>
              <figure>
                <img src={item.src} width="1280" height="720" alt={item.alt} loading="lazy" decoding="async" />
                <figcaption>
                  <span className="work__title">{item.title}</span>
                  <span className="work__kind">{item.kind}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
