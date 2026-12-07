import { NextResponse } from 'next/server'
import { buildLlmsTxt, getPublishedCatalog } from '@/lib/agent-content'

export const dynamic = 'force-dynamic'

export async function GET() {
  const products = await getPublishedCatalog()
  const content = buildLlmsTxt(products)

  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}
