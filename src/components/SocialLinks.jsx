import { SOCIALS } from '../content'
import { ICON_PATHS } from './iconPaths'
import './SocialLinks.css'

function Icon({ id }) {
  if (id === 'mail') {
    // Outline envelope: the one icon that is not a brand glyph.
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="social__icon social__icon--stroke">
        <rect x="2.75" y="4.75" width="18.5" height="14.5" />
        <path d="m3 6 9 7 9-7" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="social__icon">
      <path d={ICON_PATHS[id]} />
    </svg>
  )
}

export default function SocialLinks({ label }) {
  return (
    <ul className="social" aria-label={label}>
      {SOCIALS.map((item) => {
        const external = !item.href.startsWith('mailto:')
        return (
          <li key={item.id}>
            <a
              className="social__link"
              href={item.href}
              aria-label={item.label}
              title={item.label}
              {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              <Icon id={item.id} />
            </a>
          </li>
        )
      })}
    </ul>
  )
}
