// All page copy and data lives here. Copy comes from the supplied FALCON Brand
// Profile PDF, except the descriptions for Vector illustration, Packaging & print,
// Social media and Book cover & magazine, which are drafted (the PDF only names
// them). See PROJECT_STATUS.md.

import furaya from './assets/work/furaya.webp'
import shayan from './assets/work/shayan.webp'
import smallBags from './assets/work/small-bags.webp'
import packagingSet from './assets/work/packaging-set.webp'
import portraits from './assets/work/portraits.webp'

export const SITE = {
  name: 'FALCON Brandcraft',
  domain: 'falconbrandcraft.com',
  url: 'https://falconbrandcraft.com',
  urlLabel: 'falconbrandcraft.com',
  email: 'admin@falconbrandcraft.com',
  contactHref: 'mailto:admin@falconbrandcraft.com',
  motto: 'Fast. Fearless. Focused.',
  statement: 'Independent creative studio shaping distinctive brands with clarity, craft and purpose.',
}

// Social channels shown in the Contact section.
// TODO: confirm the exact profile URLs and the WhatsApp number with the studio.
// The handles below are assumed from the domain name; WhatsApp needs the number
// in international format with digits only (for example '919876543210').
const WHATSAPP_NUMBER = ''

export const SOCIALS = [
  { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/company/falconbrandcraft' },
  { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/falconbrandcraft' },
  { id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/falconbrandcraft' },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    href: WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}` : 'https://wa.me/',
  },
  { id: 'mail', label: 'Email', href: SITE.contactHref },
]

export const NAV = [
  { label: 'Services', href: '#services' },
  { label: 'Work', href: '#work' },
  { label: 'Approach', href: '#approach' },
  { label: 'About', href: '#about' },
]

export const HERO = {
  lineOne: 'We don’t just design.',
  lineTwo: 'We build brands.',
  primaryCta: 'Start a project',
  secondaryCta: 'See selected work',
}

export const SERVICES = {
  title: 'A creative partner for ambitious brands.',
  intro:
    'We translate ambition into coherent brand experiences, combining strategic thinking, expressive design and practical systems built to work across markets and mediums.',
  items: [
    {
      name: 'Brand identity',
      text: 'Logo development, typography, colour architecture and a visual language, with guidelines for confident, consistent use.',
    },
    {
      name: 'Vector illustration',
      text: 'Character portraits and custom artwork, drawn as scalable vectors.',
    },
    {
      name: 'Packaging & print',
      text: 'Boxes, bags, labels and printed pieces, from first concept to final file.',
    },
    {
      name: 'Social media',
      text: 'Posts, banners and thumbnails that keep a brand recognisable on every channel.',
    },
    {
      name: 'Book cover & magazine',
      text: 'Covers and layouts for books and magazines.',
    },
    {
      name: 'Digital & UI/UX',
      text: 'Responsive visual systems for social channels, presentations, websites and interfaces, balancing brand expression with intuitive, accessible experiences.',
    },
  ],
}

export const WORK = {
  title: 'Selected work',
  intro: 'Identity, packaging and illustration for brands across India, KSA and UAE.',
  items: [
    {
      id: 'furaya',
      title: 'Furaya',
      kind: 'Brand identity for a luxury attar',
      src: furaya,
      wide: true,
      alt: 'Furaya identity: Arabic and Latin logotype, perfume bottles, a paper bag and the navy and gold colour palette.',
    },
    {
      id: 'shayan',
      title: 'Shayan',
      kind: 'Brand identity',
      src: shayan,
      alt: 'Shayan identity: Arabic and Latin lettering, a green gift box and an explanation of the logo mark.',
    },
    {
      id: 'small-bags',
      title: 'Customizable small bags',
      kind: 'Packaging & print',
      src: smallBags,
      alt: 'Printed box packaging and die-cut layouts for a children’s small bag range, beside a girl holding the bag.',
    },
    {
      id: 'packaging-set',
      title: 'Product packaging',
      kind: 'Hatronyx, Lotus Breeze and Color Nest',
      src: packagingSet,
      alt: 'Packaging for a solid-state drive, a fragrance box and a tin of paint.',
    },
    {
      id: 'portraits',
      title: 'Vector portraits',
      kind: 'Vector illustration',
      src: portraits,
      wide: true,
      alt: 'Two stylised vector portraits of men on a blue and black split background.',
    },
  ],
}

export const APPROACH = {
  title: 'Purpose before decoration.',
  principles: [
    { name: 'Clarity', text: 'Make the essential unmistakable.' },
    { name: 'Consistency', text: 'Build systems that stay coherent.' },
    { name: 'Originality', text: 'Create distinction without noise.' },
    { name: 'Purpose', text: 'Design every choice to do a job.' },
  ],
  processTitle: 'A clear path from question to craft.',
  steps: [
    { name: 'Discover', text: 'Context, goals, audience' },
    { name: 'Define', text: 'Strategy and direction' },
    { name: 'Design', text: 'Concepts and systems' },
    { name: 'Refine', text: 'Feedback and detail' },
    { name: 'Deliver', text: 'Assets and guidance' },
  ],
}

export const FOUNDER = {
  title: 'Built around the work. And the people behind it.',
  quote:
    'Having worked with clients across India, KSA and UAE, I founded FALCON Brandcraft with a vision to transform ideas into powerful brand identities and impactful visual experiences. Today, our ambition is global.',
  name: 'Abdul Wahid',
  role: 'Founder & Creative Director',
  portraitAlt: 'Abdul Wahid, founder and creative director of FALCON Brandcraft.',
  proof: [
    { name: '8+ years', text: 'Hands-on experience across identity, print and digital.' },
    { name: 'Tailored', text: 'Solutions shaped to your context, never off the shelf.' },
    { name: 'Detail', text: 'Careful thinking from first concept to final file.' },
    { name: 'Direct', text: 'Clear communication with the designer doing the work.' },
    { name: 'Reliable', text: 'A structured process and considered delivery.' },
  ],
}

export const CONTACT = {
  title: 'Let’s create something meaningful.',
  text: 'Have a brand to build, refine or reimagine? Let’s start a thoughtful conversation.',
  cta: 'Start a conversation',
  socialsLead: 'Or find us on',
}
