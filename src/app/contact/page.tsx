import type { Metadata } from 'next'
import Link from 'next/link'
import { BRAND_INFO, SITE_URL, absoluteUrl } from '@/lib/site'
import styles from '../policy.module.css'

export const metadata: Metadata = {
  title: 'Contact Us | HAUS OF INDIA',
  description:
    'Contact HAUS OF INDIA customer and technical support via email, telephone, WhatsApp, or visit our operations hub in Kota, Rajasthan.',
  alternates: {
    canonical: '/contact',
  },
}

export default function ContactPage() {
  const contactJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact HAUS OF INDIA',
    url: absoluteUrl('/contact'),
    mainEntity: {
      '@type': 'Organization',
      name: BRAND_INFO.name,
      url: SITE_URL,
      email: BRAND_INFO.email,
      telephone: BRAND_INFO.phonePrimaryE164,
      address: {
        '@type': 'PostalAddress',
        streetAddress: BRAND_INFO.address.street,
        addressLocality: BRAND_INFO.address.city,
        addressRegion: BRAND_INFO.address.state,
        addressCountry: BRAND_INFO.address.countryCode,
      },
      sameAs: BRAND_INFO.sameAs,
    },
  }

  return (
    <div className={styles.policyContainer}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(contactJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <div className={styles.policyCard}>
        <Link href="/" className={styles.backBtn}>
          ← Back to Home
        </Link>

        <h1 className={styles.policyTitle}>Contact Us</h1>
        <p className={styles.policySubtitle}>
          Direct Technical &amp; Customer Support from HAUS OF INDIA
        </p>

        <div className={styles.policyContent}>
          <div className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>Reach Our Support Team</h2>
            <p className={styles.sectionBody}>
              Whether you need pre-purchase guidance on screen sizes and smart TV platforms, EMI details, order updates, or warranty assistance, our team is ready to help.
            </p>
            <div className={styles.contactBox} style={{ marginTop: '16px' }}>
              <p style={{ margin: 0 }}>
                📧 Email:{' '}
                <a href={`mailto:${BRAND_INFO.email}`} style={{ color: 'inherit', textDecoration: 'underline' }}>
                  {BRAND_INFO.email}
                </a>
              </p>
              <p style={{ margin: '8px 0 0' }}>
                📞 Phone:{' '}
                <a href={BRAND_INFO.phonePrimaryHref} style={{ color: 'inherit', textDecoration: 'underline' }}>
                  {BRAND_INFO.phonePrimary}
                </a>{' '}
                /{' '}
                <a href={BRAND_INFO.phoneSecondaryHref} style={{ color: 'inherit', textDecoration: 'underline' }}>
                  {BRAND_INFO.phoneSecondary}
                </a>
              </p>
              <p style={{ margin: '8px 0 0' }}>
                💬 WhatsApp:{' '}
                <a
                  href={BRAND_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'inherit', textDecoration: 'underline' }}
                >
                  Chat on WhatsApp ({BRAND_INFO.phonePrimary})
                </a>
              </p>
              <p style={{ margin: '8px 0 0' }}>
                📍 Address: {BRAND_INFO.address.full}
              </p>
            </div>
          </div>

          <div className={styles.sectionBlock}>
            <h2 className={styles.sectionTitle}>Helpful Support Links</h2>
            <ul className={styles.bulletList}>
              <li>
                <Link href="/track-order" style={{ color: 'inherit', textDecoration: 'underline' }}>
                  Track Your Order
                </Link>{' '}
                — Check live dispatch and courier shipment updates.
              </li>
              <li>
                <Link href="/warranty-policy" style={{ color: 'inherit', textDecoration: 'underline' }}>
                  Warranty Policy
                </Link>{' '}
                — Learn about our 1-Year Comprehensive + 2nd-Year Labour-Free coverage.
              </li>
              <li>
                <Link href="/shipping-policy" style={{ color: 'inherit', textDecoration: 'underline' }}>
                  Shipping Policy
                </Link>{' '}
                — Dispatch timelines and delivery coverage across India.
              </li>
              <li>
                <Link href="/return-and-refund-policy" style={{ color: 'inherit', textDecoration: 'underline' }}>
                  Return &amp; Refund Policy
                </Link>{' '}
                — 15-day return window and refund process.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
