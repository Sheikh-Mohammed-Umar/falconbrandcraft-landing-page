import { SERVICES } from '../content'
import './Services.css'

export default function Services() {
  return (
    <section id="services" className="section theme-paper" aria-labelledby="services-title">
      <div className="container services__grid">
        <div className="services__intro">
          <h2 id="services-title">{SERVICES.title}</h2>
          <p className="lead">{SERVICES.intro}</p>
        </div>
        <ul className="services__list">
          {SERVICES.items.map((item) => (
            <li key={item.name} className="service">
              <h3>{item.name}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
