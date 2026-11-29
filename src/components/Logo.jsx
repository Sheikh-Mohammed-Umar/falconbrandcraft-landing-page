import {
  LOGO_W,
  LOGO_H,
  markShadow,
  markWhite,
  wordmark,
  subtitle,
  dashes,
} from './logoPaths'

// Vector logo traced from the brand profile (see scripts/extract_brand_assets.py).
// Three arrangements:
//   mark        falcon mark only
//   horizontal  mark + FALCON wordmark side by side (header)
//   lockup      full stacked logo with BrandCraft line (footer)
const MARK_VIEW = '68 0 380 322'
const WORD_H = 138.6 // wordmark height in source units
const WORD_W = 517.7
const WORD_X = 7.8
const WORD_Y = 353.2

const FILL = { paper: { fill: 'var(--paper)' }, slate: { fill: 'var(--slate)' }, sky: { fill: 'var(--sky)' } }

function Mark() {
  return (
    <>
      <path d={markShadow} style={FILL.slate} />
      <path d={markWhite} style={FILL.paper} />
    </>
  )
}

export default function Logo({ variant = 'horizontal', className, title = 'FALCON Brandcraft', decorative = false }) {
  // Decorative uses are hidden from assistive tech; meaningful ones get a label.
  const a11y = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': title }

  if (variant === 'mark') {
    return (
      <svg className={className} viewBox={MARK_VIEW} {...a11y}>
        <Mark />
      </svg>
    )
  }

  if (variant === 'lockup') {
    return (
      <svg className={className} viewBox={`0 0 ${LOGO_W} ${LOGO_H}`} {...a11y}>
        <Mark />
        <path d={wordmark} style={FILL.paper} fillRule="evenodd" />
        <path d={subtitle} style={FILL.paper} fillRule="evenodd" />
        {dashes.map((d) => (
          <rect key={d.x} x={d.x} y={d.y} width={d.w} height={d.h} style={FILL.sky} />
        ))}
      </svg>
    )
  }

  // horizontal
  const markW = 380
  const gap = 64
  const scale = 241 / WORD_H
  const wordOffsetY = (322 - WORD_H * scale) / 2
  const totalW = markW + gap + WORD_W * scale
  return (
    <svg className={className} viewBox={`0 0 ${totalW.toFixed(0)} 322`} {...a11y}>
      <g transform="translate(-68 0)">
        <Mark />
      </g>
      <g transform={`translate(${markW + gap} ${wordOffsetY.toFixed(1)}) scale(${scale.toFixed(4)}) translate(${-WORD_X} ${-WORD_Y})`}>
        <path d={wordmark} style={FILL.paper} fillRule="evenodd" />
      </g>
    </svg>
  )
}
