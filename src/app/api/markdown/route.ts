import { NextRequest, NextResponse } from 'next/server'
import { buildPageMarkdown, getPublishedCatalog } from '@/lib/agent-content'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const rawPath = req.nextUrl.searchParams.get('path') || '/'
  const targetPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`

  const products = await getPublishedCatalog()
  const markdown = buildPageMarkdown(targetPath, products)

  if (!markdown) {
    return new NextResponse(`# 404 Not Found\n\nNo Markdown representation is available for \`${targetPath}\`.\n`, {
      status: 404,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        Vary: 'Accept',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Vary: 'Accept',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=60',
    },
  })
}
