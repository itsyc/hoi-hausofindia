import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { buildProductJsonLd } from '@/lib/agent-content'
import ProductViewer from './ProductViewer'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const product = await prisma.product.findUnique({
    where: { id },
    select: { id: true, title: true, description: true, series: true },
  })

  if (!product) {
    return {
      title: 'Product Not Found | HAUS OF INDIA',
    }
  }

  return {
    title: `${product.title} (${product.series}) | HAUS OF INDIA`,
    description: product.description,
    alternates: {
      canonical: `/product/${product.id}`,
    },
  }
}

export default async function ProductPage({ 
  params,
  searchParams
}: { 
  params: Promise<{ id: string }>
  searchParams: Promise<{ variantId?: string; variant?: string }>
}) {
  const { id } = await params
  const { variantId, variant } = await searchParams
  const initialVariantId = variantId || variant

  const [product, allProducts] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: { variants: true }
    }),
    prisma.product.findMany({
      where: { published: true },
      include: { variants: true }
    })
  ])

  if (!product) {
    notFound()
  }

  const productJsonLd = buildProductJsonLd(product)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <ProductViewer 
        product={product} 
        initialVariantId={initialVariantId} 
        allProducts={allProducts} 
      />
    </>
  )
}
