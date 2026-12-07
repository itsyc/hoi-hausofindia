import { NextResponse } from 'next/server'
import { MCP_RESOURCES, MCP_TOOLS } from '@/lib/agent-content'
import { BRAND_INFO, SITE_URL, absoluteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'public, max-age=3600',
}

export async function GET() {
  const serverCard = {
    $schema: 'https://modelcontextprotocol.io/schemas/server-card/v1.json',
    version: '1.0',
    protocolVersion: '2025-06-18',
    serverInfo: {
      name: 'haus-of-india-storefront',
      title: `${BRAND_INFO.name} Storefront MCP Server`,
      version: '1.0.0',
      description: BRAND_INFO.description,
      iconUrl: absoluteUrl(BRAND_INFO.iconPath),
      documentationUrl: absoluteUrl('/llms.txt'),
    },
    transport: {
      type: 'streamable-http',
      endpoint: absoluteUrl('/api/mcp'),
    },
    capabilities: {
      tools: {
        listChanged: false,
      },
      resources: {
        subscribe: false,
        listChanged: false,
      },
    },
    tools: MCP_TOOLS,
    resources: MCP_RESOURCES,
    _meta: {
      'com.hausofindia/siteUrl': SITE_URL,
      'com.hausofindia/supportEmail': BRAND_INFO.email,
    },
  }

  return NextResponse.json(serverCard, {
    status: 200,
    headers: CORS_HEADERS,
  })
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  })
}
