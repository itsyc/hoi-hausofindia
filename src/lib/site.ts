const rawEnvUrl = process.env.NEXT_PUBLIC_BASE_URL?.trim() || process.env.NEXTAUTH_URL?.trim() || ''

const isLocalUrl = (url: string) =>
  url.includes('localhost') || url.includes('127.0.0.1')

export const SITE_URL = (
  rawEnvUrl && !isLocalUrl(rawEnvUrl)
    ? rawEnvUrl.replace(/^http:\/\//i, 'https://')
    : process.env.NODE_ENV === 'development' && rawEnvUrl
      ? rawEnvUrl
      : 'https://hausofindia.com'
).replace(/\/+$/, '')

const envSameAs = (process.env.NEXT_PUBLIC_SAME_AS_URLS || '')
  .split(',')
  .map((url) => url.trim())
  .filter((url) => /^https?:\/\//i.test(url))

export const BRAND_INFO = {
  name: 'HAUS OF INDIA',
  alternateName: 'HOI',
  tagline: 'Premium Smart LED TVs (WebOS TV & Android TV)',
  description:
    'Indian smart LED television brand backed by 35 years of electronics engineering expertise (since 1989), offering 4K Ultra HD WebOS TV and Android TV series built for Indian conditions.',
  foundingYear: '1989',
  email: 'support@hausofindia.com',
  phonePrimary: '+91 7339941812',
  phonePrimaryE164: '+91-7339941812',
  phonePrimaryHref: 'tel:+917339941812',
  phoneSecondary: '+91 9929247772',
  phoneSecondaryE164: '+91-9929247772',
  phoneSecondaryHref: 'tel:+919929247772',
  whatsappUrl: 'https://wa.me/917339941812',
  logoPath: '/images/logo.png',
  iconPath: '/images/logo_icon.png',
  address: {
    street: 'Commercial Space Operations, Kota City Mall',
    city: 'Kota',
    state: 'Rajasthan',
    country: 'India',
    countryCode: 'IN',
    full: 'Commercial Space Operations, Kota City Mall, Kota, Rajasthan, India',
  },
  sameAs: Array.from(new Set([...envSameAs, 'https://wa.me/917339941812'])),
} as const

export interface StaticRouteEntry {
  path: string
  title: string
  description: string
  changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly'
  priority: number
  category: 'core' | 'support' | 'legal'
}

export const PUBLIC_STATIC_ROUTES: StaticRouteEntry[] = [
  {
    path: '/',
    title: 'HAUS OF INDIA | Premium Smart LED TVs (WebOS TV & Android TV)',
    description:
      'Shop HAUS OF INDIA 4K Ultra HD WebOS TV and Android TV smart televisions built for Indian homes with Dolby Audio and 2-year warranty support.',
    changeFrequency: 'daily',
    priority: 1.0,
    category: 'core',
  },
  {
    path: '/shop',
    title: 'Shop Smart LED TVs | HAUS OF INDIA',
    description:
      'Browse all HAUS OF INDIA WebOS TV and Android TV models across 32", 43", 50", and 55" screen sizes.',
    changeFrequency: 'daily',
    priority: 0.9,
    category: 'core',
  },
  {
    path: '/about-us',
    title: 'About Us - Our Story | HAUS OF INDIA',
    description:
      'Our 35-year journey from a small electronics repair shop in Rawatbhata (since 1989) to manufacturing HAUS OF INDIA televisions.',
    changeFrequency: 'monthly',
    priority: 0.8,
    category: 'core',
  },
  {
    path: '/contact',
    title: 'Contact Us | HAUS OF INDIA',
    description:
      'Get in touch with HAUS OF INDIA customer and technical support via email, phone, WhatsApp, or visit us in Kota, Rajasthan.',
    changeFrequency: 'monthly',
    priority: 0.8,
    category: 'support',
  },
  {
    path: '/track-order',
    title: 'Track Order | HAUS OF INDIA',
    description:
      'Track your HAUS OF INDIA smart TV order status and live courier shipment details.',
    changeFrequency: 'monthly',
    priority: 0.6,
    category: 'support',
  },
  {
    path: '/warranty-policy',
    title: 'Warranty Policy | HAUS OF INDIA',
    description:
      '1-Year Comprehensive Warranty plus 2nd-year labour-free extended warranty for HAUS OF INDIA televisions.',
    changeFrequency: 'monthly',
    priority: 0.6,
    category: 'legal',
  },
  {
    path: '/shipping-policy',
    title: 'Shipping Policy | HAUS OF INDIA',
    description:
      'Shipping Policy for HAUS OF INDIA including dispatch timelines, courier partners, and delivery windows.',
    changeFrequency: 'monthly',
    priority: 0.6,
    category: 'legal',
  },
  {
    path: '/return-and-refund-policy',
    title: 'Return and Refund Policy | HAUS OF INDIA',
    description:
      '15-day return window, refund processing timeline, and exchange guidelines for HAUS OF INDIA.',
    changeFrequency: 'monthly',
    priority: 0.6,
    category: 'legal',
  },
  {
    path: '/privacy-policy',
    title: 'Privacy Policy | HAUS OF INDIA',
    description:
      'Privacy Policy of HAUS OF INDIA explaining how personal and payment data is collected and protected.',
    changeFrequency: 'yearly',
    priority: 0.5,
    category: 'legal',
  },
  {
    path: '/terms-of-service',
    title: 'Terms of Service | HAUS OF INDIA',
    description:
      'Terms of Service governing use of the HAUS OF INDIA website and e-commerce platform.',
    changeFrequency: 'yearly',
    priority: 0.5,
    category: 'legal',
  },
  {
    path: '/terms-and-conditions',
    title: 'Terms and Conditions | HAUS OF INDIA',
    description:
      'Terms and Conditions for purchasing HAUS OF INDIA televisions and using site services.',
    changeFrequency: 'yearly',
    priority: 0.5,
    category: 'legal',
  },
  {
    path: '/product-disclaimer',
    title: 'Product Disclaimer | HAUS OF INDIA',
    description:
      'Product Disclaimer covering illustrative imagery, specifications, and minor manufacturing variations.',
    changeFrequency: 'yearly',
    priority: 0.5,
    category: 'legal',
  },
]

export function absoluteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return normalized === '/' ? SITE_URL : `${SITE_URL}${normalized}`
}
