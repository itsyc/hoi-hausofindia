import { NextRequest, NextResponse } from 'next/server'
import {
  MCP_RESOURCES,
  MCP_TOOLS,
  buildLlmsTxt,
  buildPageMarkdown,
  getPublishedCatalog,
  getPublishedProductById,
  parseSpecsMap,
  parseStringList,
} from '@/lib/agent-content'
import { BRAND_INFO, absoluteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id',
}

function jsonRpcSuccess(id: string | number | null | undefined, result: unknown) {
  return NextResponse.json(
    { jsonrpc: '2.0', id: id ?? null, result },
    { status: 200, headers: CORS_HEADERS }
  )
}

function jsonRpcError(
  id: string | number | null | undefined,
  code: number,
  message: string,
  status = 200
) {
  return NextResponse.json(
    { jsonrpc: '2.0', id: id ?? null, error: { code, message } },
    { status, headers: CORS_HEADERS }
  )
}

export async function GET() {
  return NextResponse.json(
    {
      name: 'haus-of-india-storefront',
      version: '1.0.0',
      protocolVersion: '2025-06-18',
      transport: 'streamable-http',
      serverCard: absoluteUrl('/.well-known/mcp/server-card.json'),
      capabilities: ['tools', 'resources'],
    },
    { status: 200, headers: CORS_HEADERS }
  )
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS })
}

export async function POST(req: NextRequest) {
  let payload: {
    jsonrpc?: string
    id?: string | number | null
    method?: string
    params?: Record<string, unknown>
  }

  try {
    payload = await req.json()
  } catch {
    return jsonRpcError(null, -32700, 'Parse error: invalid JSON body', 400)
  }

  const { id, method, params } = payload || {}
  if (!method || typeof method !== 'string') {
    return jsonRpcError(id, -32600, 'Invalid Request: missing method', 400)
  }

  if (method === 'initialize') {
    return jsonRpcSuccess(id, {
      protocolVersion: '2025-06-18',
      capabilities: {
        tools: { listChanged: false },
        resources: { subscribe: false, listChanged: false },
      },
      serverInfo: {
        name: 'haus-of-india-storefront',
        title: `${BRAND_INFO.name} Storefront MCP Server`,
        version: '1.0.0',
      },
    })
  }

  if (method === 'notifications/initialized') {
    return new NextResponse(null, { status: 202, headers: CORS_HEADERS })
  }

  if (method === 'ping') {
    return jsonRpcSuccess(id, {})
  }

  if (method === 'tools/list') {
    return jsonRpcSuccess(id, { tools: MCP_TOOLS })
  }

  if (method === 'resources/list') {
    return jsonRpcSuccess(id, { resources: MCP_RESOURCES })
  }

  if (method === 'resources/read') {
    const uri = typeof params?.uri === 'string' ? params.uri : ''
    const products = await getPublishedCatalog()

    if (uri === 'hausofindia://catalog') {
      const markdown = buildPageMarkdown('/shop', products) || ''
      return jsonRpcSuccess(id, {
        contents: [{ uri, mimeType: 'text/markdown', text: markdown }],
      })
    }

    if (uri === 'hausofindia://llms-txt') {
      return jsonRpcSuccess(id, {
        contents: [{ uri, mimeType: 'text/plain', text: buildLlmsTxt(products) }],
      })
    }

    return jsonRpcError(id, -32602, `Unknown resource URI: ${uri}`)
  }

  if (method === 'tools/call') {
    const toolName = typeof params?.name === 'string' ? params.name : ''
    const args = (params?.arguments && typeof params.arguments === 'object'
      ? params.arguments
      : {}) as Record<string, unknown>

    if (toolName === 'list_products') {
      const seriesFilter = typeof args.series === 'string' ? args.series.trim().toUpperCase() : ''
      const products = await getPublishedCatalog()
      const filtered = seriesFilter
        ? products.filter((p) => p.series.toUpperCase().includes(seriesFilter))
        : products

      const resultData = filtered.map((p) => ({
        id: p.id,
        title: p.title,
        series: p.series,
        description: p.description,
        url: absoluteUrl(`/product/${p.id}`),
        variants: p.variants.map((v) => ({
          id: v.id,
          name: v.name,
          sku: v.sku,
          mrpInr: Math.round(v.mrp),
          priceInr: Math.round(v.price),
          discountPct: v.discountPct,
          stockStatus: v.stockStatus,
        })),
      }))

      return jsonRpcSuccess(id, {
        content: [{ type: 'text', text: JSON.stringify(resultData, null, 2) }],
      })
    }

    if (toolName === 'get_product') {
      const productId = typeof args.id === 'string' ? args.id.trim() : ''
      if (!productId) {
        return jsonRpcError(id, -32602, 'Missing required argument: id')
      }
      const product = await getPublishedProductById(productId)
      if (!product) {
        return jsonRpcSuccess(id, {
          isError: true,
          content: [{ type: 'text', text: `Product not found: ${productId}` }],
        })
      }

      const resultData = {
        id: product.id,
        title: product.title,
        series: product.series,
        description: product.description,
        url: absoluteUrl(`/product/${product.id}`),
        features: parseStringList(product.features),
        specs: parseSpecsMap(product.specs),
        variants: product.variants.map((v) => ({
          id: v.id,
          name: v.name,
          sku: v.sku,
          mrpInr: Math.round(v.mrp),
          priceInr: Math.round(v.price),
          discountPct: v.discountPct,
          stockStatus: v.stockStatus,
          url: absoluteUrl(`/product/${product.id}?variantId=${v.id}`),
        })),
      }

      return jsonRpcSuccess(id, {
        content: [{ type: 'text', text: JSON.stringify(resultData, null, 2) }],
      })
    }

    if (toolName === 'get_store_info') {
      const info = {
        brand: BRAND_INFO.name,
        founded: BRAND_INFO.foundingYear,
        description: BRAND_INFO.description,
        contact: {
          email: BRAND_INFO.email,
          phones: [BRAND_INFO.phonePrimary, BRAND_INFO.phoneSecondary],
          whatsapp: BRAND_INFO.whatsappUrl,
          address: BRAND_INFO.address.full,
        },
        policies: {
          warranty: '1-Year Comprehensive Warranty + 2nd Year Labour-Free Extended Warranty',
          shipping: 'Processed in 1-2 business days; standard delivery 3-7 business days across India',
          returns: '15-day return window for unused products in original packaging',
        },
        links: {
          home: absoluteUrl('/'),
          shop: absoluteUrl('/shop'),
          about: absoluteUrl('/about-us'),
          contact: absoluteUrl('/contact'),
          trackOrder: absoluteUrl('/track-order'),
          warrantyPolicy: absoluteUrl('/warranty-policy'),
          shippingPolicy: absoluteUrl('/shipping-policy'),
          returnPolicy: absoluteUrl('/return-and-refund-policy'),
        },
      }
      return jsonRpcSuccess(id, {
        content: [{ type: 'text', text: JSON.stringify(info, null, 2) }],
      })
    }

    return jsonRpcError(id, -32601, `Unknown tool: ${toolName}`)
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`)
}
