import { NextResponse } from 'next/server'
import { absoluteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

export async function GET() {
  const lines = [
    'User-agent: *',
    'Content-Signal: search=yes, ai-input=yes, ai-train=no',
    'Allow: /',
    'Allow: /api/mcp',
    'Allow: /.well-known/',
    'Disallow: /admin/',
    'Disallow: /dashboard/',
    'Disallow: /cart',
    'Disallow: /login',
    'Disallow: /api/',
    '',
    `Sitemap: ${absoluteUrl('/sitemap.xml')}`,
    '',
  ]

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
