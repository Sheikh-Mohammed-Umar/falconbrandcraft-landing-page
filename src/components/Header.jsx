import Logo from './Logo'
import { NAV } from '../content'
import './Header.css'

export default function Header() {
  return (
    <header className="site-header">
      <div className="container site-header__bar">
        <a className="site-header__logo" href="#top" aria-label="FALCON Brandcraft, back to top">
          <Logo variant="horizontal" />
        </a>
        <nav className="site-header__nav" aria-label="Primary">
          <ul>
            {NAV.map((item) => (
              <li key={item.href}>
                <a href={item.href}>{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <a className="btn btn--sky site-header__cta" href="#contact">
          Start a project
        </a>
      </div>
    </header>
  )
}
