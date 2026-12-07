import { prisma } from '@/lib/prisma'
import { BRAND_INFO, PUBLIC_STATIC_ROUTES, SITE_URL, absoluteUrl } from '@/lib/site'

export const MCP_TOOLS = [
  {
    name: 'list_products',
    description:
      'List all published HAUS OF INDIA smart LED televisions with series, available screen sizes, offer prices, MRP, and stock status.',
    inputSchema: {
      type: 'object',
      properties: {
        series: {
          type: 'string',
          description: 'Optional series filter (e.g., W-CLASS or A-CLASS).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_product',
    description:
      'Retrieve full details, features, technical specifications, and variants for a specific HAUS OF INDIA television by product ID.',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'The product ID from list_products.',
        },
      },
      required: ['id'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_store_info',
    description:
      'Retrieve HAUS OF INDIA brand information, customer support contact details, address, warranty coverage, shipping, and return policies.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
] as const

export const MCP_RESOURCES = [
  {
    uri: 'hausofindia://catalog',
    name: 'HAUS OF INDIA Product Catalog',
    description: 'Markdown summary of all published WebOS TV and Android TV models and pricing.',
    mimeType: 'text/markdown',
  },
  {
    uri: 'hausofindia://llms-txt',
    name: 'HAUS OF INDIA llms.txt',
    description: 'Structured site overview and navigation index for AI agents.',
    mimeType: 'text/plain',
  },
] as const

export interface CatalogVariant {
  id: string
  name: string
  sku: string | null
  mrp: number
  discountPct: number
  price: number
  stockStatus: string
  stockQuantity: number
  isOnSale: boolean
  images: string | null
  specs: string | null
  features: string | null
}

export interface CatalogProduct {
  id: string
  title: string
  series: string
  description: string
  features: string
  specs: string | null
  imageUrl: string | null
  published: boolean
  updatedAt: Date
  variants: CatalogVariant[]
}

export async function getPublishedCatalog(): Promise<CatalogProduct[]> {
  try {
    return await prisma.product.findMany({
      where: { published: true },
      include: { variants: true },
      orderBy: { createdAt: 'asc' },
    })
  } catch (error) {
    console.error('[Agent Content] Database fetch error:', error)
    return []
  }
}

export async function getPublishedProductById(id: string): Promise<CatalogProduct | null> {
  try {
    const product = await prisma.product.findUnique({
      where: { id },
      include: { variants: true },
    })
    if (!product || !product.published) return null
    return product
  } catch (error) {
    console.error('[Agent Content] Product fetch error:', error)
    return null
  }
}

export function parseStringList(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item).trim()).filter(Boolean)
    }
  } catch {
    // Fallback to comma-separated text
  }
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function parseSpecsMap(raw: string | null | undefined): Record<string, string> {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const result: Record<string, string> = {}
      for (const [key, val] of Object.entries(parsed)) {
        if (val !== null && val !== undefined && String(val).trim()) {
          result[key] = String(val).trim()
        }
      }
      return result
    }
  } catch {
    // Ignore malformed specs JSON
  }
  return {}
}

function getProductImageUrl(product: CatalogProduct): string {
  if (product.imageUrl) {
    return product.imageUrl.startsWith('http')
      ? product.imageUrl
      : absoluteUrl(product.imageUrl)
  }
  for (const variant of product.variants) {
    const imgs = parseStringList(variant.images)
    if (imgs.length > 0) {
      return imgs[0].startsWith('http') ? imgs[0] : absoluteUrl(imgs[0])
    }
  }
  return absoluteUrl('/images/hoi_hero_banner.png')
}

function mapAvailability(stockStatus: string): string {
  const normalized = (stockStatus || '').toLowerCase()
  if (normalized.includes('out')) return 'https://schema.org/OutOfStock'
  if (normalized.includes('low')) return 'https://schema.org/LimitedAvailability'
  return 'https://schema.org/InStock'
}

export function buildHomeJsonLd(products: CatalogProduct[]) {
  const orgId = `${SITE_URL}/#organization`
  const localBusinessId = `${SITE_URL}/#localbusiness`
  const websiteId = `${SITE_URL}/#website`
  const webpageId = `${SITE_URL}/#webpage`
  const catalogId = `${SITE_URL}/#catalog`

  const productItems = products.map((product, index) => {
    const prices = product.variants.map((v) => Math.round(v.price)).filter((n) => n > 0)
    const lowPrice = prices.length > 0 ? Math.min(...prices) : undefined
    const highPrice = prices.length > 0 ? Math.max(...prices) : undefined
    const anyInStock = product.variants.some((v) => !v.stockStatus.toLowerCase().includes('out'))

    return {
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Product',
        name: product.title,
        description: product.description,
        url: absoluteUrl(`/product/${product.id}`),
        image: getProductImageUrl(product),
        category: 'Smart LED Television',
        brand: {
          '@type': 'Brand',
          name: BRAND_INFO.name,
        },
        ...(lowPrice !== undefined
          ? {
              offers: {
                '@type': 'AggregateOffer',
                priceCurrency: 'INR',
                lowPrice,
                highPrice: highPrice ?? lowPrice,
                offerCount: product.variants.length,
                availability: anyInStock
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
                url: absoluteUrl(`/product/${product.id}`),
              },
            }
          : {}),
      },
    }
  })

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: BRAND_INFO.name,
        alternateName: BRAND_INFO.alternateName,
        url: SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: absoluteUrl(BRAND_INFO.logoPath),
        },
        description: BRAND_INFO.description,
        foundingDate: BRAND_INFO.foundingYear,
        email: BRAND_INFO.email,
        telephone: BRAND_INFO.phonePrimaryE164,
        address: {
          '@type': 'PostalAddress',
          streetAddress: BRAND_INFO.address.street,
          addressLocality: BRAND_INFO.address.city,
          addressRegion: BRAND_INFO.address.state,
          addressCountry: BRAND_INFO.address.countryCode,
        },
        contactPoint: [
          {
            '@type': 'ContactPoint',
            telephone: BRAND_INFO.phonePrimaryE164,
            email: BRAND_INFO.email,
            contactType: 'customer service',
            areaServed: 'IN',
            availableLanguage: ['English', 'Hindi'],
          },
          {
            '@type': 'ContactPoint',
            telephone: BRAND_INFO.phoneSecondaryE164,
            email: BRAND_INFO.email,
            contactType: 'sales',
            areaServed: 'IN',
            availableLanguage: ['English', 'Hindi'],
          },
        ],
        sameAs: BRAND_INFO.sameAs,
      },
      {
        '@type': ['LocalBusiness', 'ElectronicsStore'],
        '@id': localBusinessId,
        name: BRAND_INFO.name,
        url: SITE_URL,
        image: absoluteUrl(BRAND_INFO.logoPath),
        description: BRAND_INFO.description,
        email: BRAND_INFO.email,
        telephone: BRAND_INFO.phonePrimaryE164,
        priceRange: '₹15,199 - ₹49,999',
        currenciesAccepted: 'INR',
        address: {
          '@type': 'PostalAddress',
          streetAddress: BRAND_INFO.address.street,
          addressLocality: BRAND_INFO.address.city,
          addressRegion: BRAND_INFO.address.state,
          addressCountry: BRAND_INFO.address.countryCode,
        },
        parentOrganization: { '@id': orgId },
        sameAs: BRAND_INFO.sameAs,
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: SITE_URL,
        name: BRAND_INFO.name,
        description: BRAND_INFO.description,
        inLanguage: 'en-IN',
        publisher: { '@id': orgId },
      },
      {
        '@type': 'WebPage',
        '@id': webpageId,
        url: SITE_URL,
        name: 'HAUS OF INDIA | Premium Smart LED TVs (WebOS TV & Android TV)',
        description: BRAND_INFO.description,
        inLanguage: 'en-IN',
        isPartOf: { '@id': websiteId },
        about: { '@id': orgId },
        mainEntity: { '@id': catalogId },
      },
      {
        '@type': 'ItemList',
        '@id': catalogId,
        name: 'HAUS OF INDIA Smart LED TV Lineup',
        numberOfItems: productItems.length,
        itemListElement: productItems,
      },
    ],
  }
}

export function buildProductJsonLd(product: CatalogProduct) {
  const productUrl = absoluteUrl(`/product/${product.id}`)
  const offers = product.variants.map((variant) => ({
    '@type': 'Offer',
    name: variant.name,
    sku: variant.sku || variant.id,
    priceCurrency: 'INR',
    price: Math.round(variant.price),
    availability: mapAvailability(variant.stockStatus),
    url: `${productUrl}?variantId=${encodeURIComponent(variant.id)}`,
    seller: {
      '@type': 'Organization',
      name: BRAND_INFO.name,
      url: SITE_URL,
    },
  }))

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: product.title,
        description: product.description,
        image: getProductImageUrl(product),
        url: productUrl,
        category: 'Smart LED Television',
        brand: {
          '@type': 'Brand',
          name: BRAND_INFO.name,
        },
        offers,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: SITE_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Shop',
            item: absoluteUrl('/shop'),
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: product.title,
            item: productUrl,
          },
        ],
      },
    ],
  }
}

export function buildLlmsTxt(products: CatalogProduct[]): string {
  const lines: string[] = [
    `# ${BRAND_INFO.name}`,
    '',
    `> ${BRAND_INFO.description}`,
    '',
    `- Website: ${SITE_URL}`,
    `- Email: ${BRAND_INFO.email}`,
    `- Phone: ${BRAND_INFO.phonePrimary} / ${BRAND_INFO.phoneSecondary}`,
    `- WhatsApp: ${BRAND_INFO.whatsappUrl}`,
    `- Location: ${BRAND_INFO.address.full}`,
    `- Founded: ${BRAND_INFO.foundingYear}`,
    '',
    '## Product Lineup',
    '',
  ]

  if (products.length === 0) {
    lines.push(`- [Shop All Smart TVs](${absoluteUrl('/shop')}): Browse WebOS TV and Android TV models.`)
  } else {
    for (const product of products) {
      const prices = product.variants.map((v) => Math.round(v.price)).filter((n) => n > 0)
      const minPrice = prices.length > 0 ? `starting at ₹${Math.min(...prices).toLocaleString('en-IN')}` : ''
      const variantSummary = product.variants.map((v) => `${v.name} (₹${Math.round(v.price).toLocaleString('en-IN')})`).join(', ')
      lines.push(
        `- [${product.title}](${absoluteUrl(`/product/${product.id}`)}) (${product.series}${minPrice ? `, ${minPrice}` : ''}): ${product.description}${variantSummary ? ` Variants: ${variantSummary}.` : ''}`
      )
    }
  }

  lines.push('', '## Key Pages', '')
  for (const route of PUBLIC_STATIC_ROUTES.filter((r) => r.category !== 'legal')) {
    lines.push(`- [${route.title.replace(' | HAUS OF INDIA', '')}](${absoluteUrl(route.path)}): ${route.description}`)
  }

  lines.push('', '## Policies & Legal', '')
  for (const route of PUBLIC_STATIC_ROUTES.filter((r) => r.category === 'legal')) {
    lines.push(`- [${route.title.replace(' | HAUS OF INDIA', '')}](${absoluteUrl(route.path)}): ${route.description}`)
  }

  lines.push(
    '',
    '## Machine-Readable Endpoints',
    '',
    `- [MCP Server Card](${absoluteUrl('/.well-known/mcp/server-card.json')}): SEP-1649 Model Context Protocol discovery document`,
    `- [MCP Streamable HTTP Endpoint](${absoluteUrl('/api/mcp')}): JSON-RPC 2.0 read-only catalog and store information tools`,
    `- [XML Sitemap](${absoluteUrl('/sitemap.xml')}): Full list of indexable store and product URLs`,
    `- [Robots Policy](${absoluteUrl('/robots.txt')}): Crawl directives and Content-Signal preferences`,
    `- Markdown Negotiation: Send \`Accept: text/markdown\` to any public page URL to receive a clean Markdown representation.`,
    ''
  )

  return lines.join('\n')
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`
}

export function buildPageMarkdown(pathname: string, products: CatalogProduct[]): string | null {
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')

  if (cleanPath === '/') {
    const lines: string[] = [
      `# ${BRAND_INFO.name} — ${BRAND_INFO.tagline}`,
      '',
      BRAND_INFO.description,
      '',
      '## Key Highlights',
      '- 4K Ultra HD Display, Dolby Audio, and Voice Remote across flagship smart TV lineups',
      '- Official **WebOS TV** (W-Class: 43", 55") and certified **Android TV** (A-Class: 32", 43", 50", 55")',
      '- Built for Indian homes with thermal resilience and surge protection',
      '- 1-Year Comprehensive Warranty + 2nd Year Labour-Free Extended Warranty',
      '- 35+ years of practical electronics engineering heritage (since 1989)',
      '',
      '## Smart TV Lineup',
      '',
    ]

    for (const product of products) {
      lines.push(`### [${product.title}](${absoluteUrl(`/product/${product.id}`)}) (${product.series})`)
      lines.push(product.description)
      const features = parseStringList(product.features)
      if (features.length > 0) {
        lines.push(`Features: ${features.join(' • ')}`)
      }
      if (product.variants.length > 0) {
        lines.push('')
        lines.push('| Variant | Offer Price | MRP | Discount | Availability | URL |')
        lines.push('| --- | --- | --- | --- | --- | --- |')
        for (const v of product.variants) {
          lines.push(
            `| ${v.name} | ${formatInr(v.price)} | ${formatInr(v.mrp)} | ${Math.round(v.discountPct)}% off | ${v.stockStatus} | ${absoluteUrl(`/product/${product.id}?variantId=${v.id}`)} |`
          )
        }
      }
      lines.push('')
    }

    lines.push(
      '## Contact & Support',
      `- Email: [${BRAND_INFO.email}](mailto:${BRAND_INFO.email})`,
      `- Phone: [${BRAND_INFO.phonePrimary}](${BRAND_INFO.phonePrimaryHref}) / [${BRAND_INFO.phoneSecondary}](${BRAND_INFO.phoneSecondaryHref})`,
      `- WhatsApp: ${BRAND_INFO.whatsappUrl}`,
      `- Address: ${BRAND_INFO.address.full}`,
      '',
      '## Navigation & Policies',
      `- [Shop All TVs](${absoluteUrl('/shop')})`,
      `- [Our Story / About Us](${absoluteUrl('/about-us')})`,
      `- [Contact Us](${absoluteUrl('/contact')})`,
      `- [Track Order](${absoluteUrl('/track-order')})`,
      `- [Warranty Policy](${absoluteUrl('/warranty-policy')})`,
      `- [Shipping Policy](${absoluteUrl('/shipping-policy')})`,
      `- [Return & Refund Policy](${absoluteUrl('/return-and-refund-policy')})`,
      `- [Privacy Policy](${absoluteUrl('/privacy-policy')})`,
      `- [Terms of Service](${absoluteUrl('/terms-of-service')})`,
      `- [Terms and Conditions](${absoluteUrl('/terms-and-conditions')})`,
      `- [Product Disclaimer](${absoluteUrl('/product-disclaimer')})`,
      ''
    )
    return lines.join('\n')
  }

  if (cleanPath === '/shop') {
    const lines: string[] = [
      `# Shop Smart LED TVs — ${BRAND_INFO.name}`,
      '',
      `Canonical URL: ${absoluteUrl('/shop')}`,
      '',
    ]
    for (const product of products) {
      lines.push(`## [${product.title}](${absoluteUrl(`/product/${product.id}`)}) (${product.series})`)
      lines.push(product.description)
      lines.push('')
      if (product.variants.length > 0) {
        lines.push('| Variant | SKU | Price | MRP | Availability |')
        lines.push('| --- | --- | --- | --- | --- |')
        for (const v of product.variants) {
          lines.push(
            `| ${v.name} | ${v.sku || v.id} | ${formatInr(v.price)} | ${formatInr(v.mrp)} | ${v.stockStatus} |`
          )
        }
        lines.push('')
      }
    }
    return lines.join('\n')
  }

  if (cleanPath.startsWith('/product/')) {
    const productId = cleanPath.slice('/product/'.length).split('/')[0]
    const product = products.find((p) => p.id === productId)
    if (!product) return null

    const features = parseStringList(product.features)
    const specs = parseSpecsMap(product.specs)
    const lines: string[] = [
      `# ${product.title}`,
      '',
      `- Series: ${product.series}`,
      `- Brand: ${BRAND_INFO.name}`,
      `- Canonical URL: ${absoluteUrl(`/product/${product.id}`)}`,
      '',
      product.description,
      '',
    ]

    if (features.length > 0) {
      lines.push('## Key Features', '')
      for (const feat of features) {
        lines.push(`- ${feat}`)
      }
      lines.push('')
    }

    if (product.variants.length > 0) {
      lines.push('## Available Variants & Pricing', '')
      lines.push('| Variant | SKU | Offer Price | MRP | Discount | Status |')
      lines.push('| --- | --- | --- | --- | --- | --- |')
      for (const v of product.variants) {
        lines.push(
          `| ${v.name} | ${v.sku || v.id} | ${formatInr(v.price)} | ${formatInr(v.mrp)} | ${Math.round(v.discountPct)}% | ${v.stockStatus} |`
        )
      }
      lines.push('')
    }

    const specEntries = Object.entries(specs)
    if (specEntries.length > 0) {
      lines.push('## Technical Specifications', '')
      lines.push('| Specification | Details |')
      lines.push('| --- | --- |')
      for (const [k, v] of specEntries) {
        lines.push(`| ${k} | ${v} |`)
      }
      lines.push('')
    }

    return lines.join('\n')
  }

  const staticMarkdownMap: Record<string, string> = {
    '/about-us': [
      `# About ${BRAND_INFO.name} — 35 Years of Practical Electronics Expertise`,
      '',
      'In 1989, our journey began in a small electronics repair shop in Rawatbhata. For 35 years, we diagnosed, repaired, and understood every component that makes electronics work.',
      '',
      'This hands-on experience gave us unique insight into what makes technology reliable, durable, and performant. That practical knowledge became the foundation for HAUS OF INDIA — a television brand built on decades of real-world electronics expertise.',
      '',
      '## Contact Details',
      `- Email: ${BRAND_INFO.email}`,
      `- Phone: ${BRAND_INFO.phonePrimary} / ${BRAND_INFO.phoneSecondary}`,
      `- Address: ${BRAND_INFO.address.full}`,
      '',
    ].join('\n'),
    '/contact': [
      `# Contact ${BRAND_INFO.name}`,
      '',
      'Our technical and customer support team is ready to assist with product inquiries, EMI options, order tracking, and warranty claims.',
      '',
      `- Email: [${BRAND_INFO.email}](mailto:${BRAND_INFO.email})`,
      `- Phone: [${BRAND_INFO.phonePrimary}](${BRAND_INFO.phonePrimaryHref}) / [${BRAND_INFO.phoneSecondary}](${BRAND_INFO.phoneSecondaryHref})`,
      `- WhatsApp Support: ${BRAND_INFO.whatsappUrl}`,
      `- Office & Operations: ${BRAND_INFO.address.full}`,
      '',
      `Track an existing order at ${absoluteUrl('/track-order')}.`,
      '',
    ].join('\n'),
    '/track-order': [
      `# Track Your Order — ${BRAND_INFO.name}`,
      '',
      `Visit ${absoluteUrl('/track-order')} and enter your Order Number or registered Mobile Number to check real-time shipment status, courier partner, and AWB tracking details.`,
      '',
      `Need help? Contact ${BRAND_INFO.email} or call ${BRAND_INFO.phonePrimary}.`,
      '',
    ].join('\n'),
    '/warranty-policy': [
      `# Warranty Policy — ${BRAND_INFO.name}`,
      '',
      '## Coverage & Duration',
      '- **1-Year Comprehensive Warranty**: Covers manufacturing defects, panel issues, and hardware malfunctions under normal usage conditions.',
      '- **Additional 2nd Year Labour-Free Warranty**: All labour and service charges are waived off; customers only pay for replacement parts if required.',
      '',
      '## Exclusions',
      '- Damage caused by misuse, accidents, or unauthorized repairs.',
      '- Normal wear and tear, cosmetic damage, or consumable parts (batteries, cables).',
      '- Issues arising from software, viruses, or third-party applications.',
      '',
      `For warranty claims, contact ${BRAND_INFO.email} or ${BRAND_INFO.phonePrimary} / ${BRAND_INFO.phoneSecondary}.`,
      '',
    ].join('\n'),
    '/shipping-policy': [
      `# Shipping Policy — ${BRAND_INFO.name}`,
      '',
      '- **Order Processing**: Orders are processed within 1-2 business days after payment confirmation.',
      '- **Delivery Time**: Standard delivery usually takes 3-7 business days depending on your location across India.',
      '- **Tracking**: Customers receive tracking details upon dispatch and can check live status at /track-order.',
      '',
    ].join('\n'),
    '/return-and-refund-policy': [
      `# Return & Refund Policy — ${BRAND_INFO.name}`,
      '',
      '- **Returns**: Eligible products can be returned within **15 days** of delivery in unused, undamaged condition with original packaging.',
      '- **Refunds**: Issued to the original payment method within 5-7 business days after inspection and approval.',
      `- **Support**: Contact ${BRAND_INFO.email} or ${BRAND_INFO.phonePrimary} / ${BRAND_INFO.phoneSecondary}.`,
      '',
    ].join('\n'),
    '/privacy-policy': [
      `# Privacy Policy — ${BRAND_INFO.name}`,
      '',
      'We collect personal details (name, email, phone, shipping address, order information) solely to process and deliver orders, provide customer support, and improve our services. Payments are processed securely through trusted payment gateways.',
      '',
      `Privacy inquiries: ${BRAND_INFO.email} | ${BRAND_INFO.phonePrimary}`,
      '',
    ].join('\n'),
    '/terms-of-service': [
      `# Terms of Service — ${BRAND_INFO.name}`,
      '',
      'By accessing or using the HAUS OF INDIA website, you agree to comply with these Terms of Service. Users must be at least 18 years old to make purchases. Governed by the laws of India, with jurisdiction in Kota, Rajasthan.',
      '',
    ].join('\n'),
    '/terms-and-conditions': [
      `# Terms and Conditions — ${BRAND_INFO.name}`,
      '',
      'By purchasing from HAUS OF INDIA, you agree to our pricing, order confirmation, shipping, warranty, and return terms. All trademarks, images, and content belong to HAUS OF INDIA.',
      '',
    ].join('\n'),
    '/product-disclaimer': [
      `# Product Disclaimer — ${BRAND_INFO.name}`,
      '',
      'Product images shown on our website are for illustrative purposes only. Actual products may vary slightly in color, design, or appearance due to manufacturing updates, lighting, or display calibration, without affecting functionality, performance, or warranty.',
      '',
    ].join('\n'),
  }

  return staticMarkdownMap[cleanPath] || null
}
