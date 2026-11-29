import Logo from './Logo'
import { SITE } from '../content'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="site-footer theme-ink">
      <div className="container site-footer__top">
        <Logo variant="lockup" className="site-footer__logo" />
        <p className="site-footer__statement">{SITE.statement}</p>
        <a className="text-link" href={SITE.url}>
          {SITE.urlLabel}
        </a>
      </div>
      <div className="container site-footer__legal">
        <p>© {new Date().getFullYear()} {SITE.name}</p>
        <p>{SITE.motto}</p>
      </div>
    </footer>
  )
}
