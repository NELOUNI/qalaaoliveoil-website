import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { COUNTRY_COOKIE, COUNTRY_HEADER, detectCountryFromHeaders } from "@/lib/geo"

const wholesalePortalEnabled = process.env.NEXT_PUBLIC_ENABLE_WHOLESALE_PORTAL === "true"
const isProduction = process.env.NODE_ENV === "production"

const wholesaleMockPaths = ["/auth/login", "/auth/sign-up", "/auth/sign-up-success", "/auth/error", "/protected"]

function detectCountry(request: NextRequest): string | null {
  const fromHeaders = detectCountryFromHeaders((name) => request.headers.get(name))
  if (fromHeaders) return fromHeaders

  const geo = (request as NextRequest & { geo?: { country?: string } }).geo?.country
  if (geo && geo.length === 2 && geo.toLowerCase() !== "xx") {
    return geo.toLowerCase()
  }

  const devCountry = process.env.QALAA_DEV_COUNTRY?.trim().toLowerCase()
  if (devCountry && devCountry.length === 2) return devCountry

  return null
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (isProduction && !wholesalePortalEnabled && wholesaleMockPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  const detected = detectCountry(request)
  const requestHeaders = new Headers(request.headers)
  if (detected) requestHeaders.set(COUNTRY_HEADER, detected)

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  })

  if (!detected) return response

  const current = request.cookies.get(COUNTRY_COOKIE)?.value?.toLowerCase()
  if (current !== detected) {
    response.cookies.set(COUNTRY_COOKIE, detected, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    })
  }

  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
}
