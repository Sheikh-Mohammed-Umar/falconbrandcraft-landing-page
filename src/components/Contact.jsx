import Logo from './Logo'
import { CONTACT, SITE } from '../content'
import './Contact.css'

export default function Contact() {
  return (
    <section id="contact" className="contact section theme-sky" aria-labelledby="contact-title">
      <Logo variant="mark" className="contact__mark" decorative />
      <div className="container">
        <div className="contact__copy">
          <h2 id="contact-title">{CONTACT.title}</h2>
          <p className="lead">{CONTACT.text}</p>
          <div className="contact__actions">
            <a className="btn btn--ink" href={SITE.contactHref}>
              {CONTACT.cta}
            </a>
            <a className="text-link contact__url" href={SITE.url}>
              {SITE.urlLabel}
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
