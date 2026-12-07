import { withAuth, type NextRequestWithAuth } from "next-auth/middleware"
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server"

const authMiddleware = withAuth(
  function authProxy(req) {
    if (req.nextUrl.pathname.startsWith("/admin") && req.nextauth.token?.role !== "ADMIN") {
      return NextResponse.rewrite(new URL("/login", req.url))
    }
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
)

function parseMediaQuality(acceptHeader: string, targetType: string): number {
  const parts = acceptHeader.toLowerCase().split(",")
  let maxQ = 0

  for (const rawPart of parts) {
    const [mediaType, ...params] = rawPart.trim().split(";")
    if (mediaType.trim() !== targetType) continue

    let q = 1
    for (const param of params) {
      const [key, val] = param.trim().split("=")
      if (key === "q" && val !== undefined) {
        const parsed = Number.parseFloat(val)
        if (!Number.isNaN(parsed)) q = parsed
      }
    }
    if (q > maxQ) maxQ = q
  }

  return maxQ
}

function wantsMarkdown(acceptHeader: string | null): boolean {
  if (!acceptHeader) return false
  const markdownQ = parseMediaQuality(acceptHeader, "text/markdown")
  if (markdownQ <= 0) return false
  const htmlQ = parseMediaQuality(acceptHeader, "text/html")
  return markdownQ >= htmlQ
}

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  const { pathname } = req.nextUrl

  if (pathname.startsWith("/admin") || pathname.startsWith("/dashboard")) {
    return authMiddleware(req as NextRequestWithAuth, event)
  }

  if ((req.method === "GET" || req.method === "HEAD") && wantsMarkdown(req.headers.get("accept"))) {
    const markdownUrl = new URL("/api/markdown", req.url)
    markdownUrl.searchParams.set("path", pathname)
    return NextResponse.rewrite(markdownUrl)
  }

  const response = NextResponse.next()
  response.headers.set("Vary", "Accept")
  return response
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|images|uploads|\\.well-known|favicon\\.ico|robots\\.txt|sitemap\\.xml|llms\\.txt|.*\\..*).*)",
  ],
}
