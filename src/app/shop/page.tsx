import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import ShopClient from './ShopClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Shop Smart LED TVs | HAUS OF INDIA',
  description:
    'Browse all HAUS OF INDIA WebOS TV and Android TV models across 32", 43", 50", and 55" sizes with live pricing and EMI options.',
  alternates: {
    canonical: '/shop',
  },
}

export default async function ShopPage() {
  let products: any[] = []
  try {
    products = await prisma.product.findMany({
      where: { published: true },
      include: { variants: true }
    })
  } catch (error) {
    console.error('Database fetch error on Shop page:', error)
  }

  return <ShopClient initialProducts={products} />
}
