import Logo from './Logo'
import SocialLinks from './SocialLinks'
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
            <a
              className="btn btn--ink"
              href={SITE.contactHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              {CONTACT.cta}
            </a>
            <a className="text-link contact__url" href={SITE.url}>
              {SITE.urlLabel}
            </a>
          </div>
          <p className="contact__social-lead">{CONTACT.socialsLead}</p>
          <SocialLinks label="FALCON Brandcraft on social media and email" />
        </div>
      </div>
    </section>
  )
}
