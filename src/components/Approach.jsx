import { APPROACH } from '../content'
import './Approach.css'

export default function Approach() {
  return (
    <section id="approach" className="section theme-paper" aria-labelledby="approach-title">
      <div className="container">
        <h2 id="approach-title">{APPROACH.title}</h2>

        <ul className="principles">
          {APPROACH.principles.map((p, i) => (
            <li key={p.name} className={i === APPROACH.principles.length - 1 ? 'principle principle--key' : 'principle'}>
              <h3>{p.name}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ul>

        <div className="process">
          <h3 className="process__title">{APPROACH.processTitle}</h3>
          <ol className="steps">
            {APPROACH.steps.map((s, i) => (
              <li key={s.name} className="step">
                <span className="step__node" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <p className="step__name">{s.name}</p>
                  <p className="step__text">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
