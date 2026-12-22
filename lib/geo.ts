import type { Region } from "./region"

export const COUNTRY_COOKIE = "qalaa_country"
export const COUNTRY_HEADER = "x-qalaa-country"
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365
const INVALID_COUNTRY = new Set(["", "xx", "t1", "unknown"])

/**
 * Visitor country from CDN/platform headers.
 *
 * Prefer Cloudflare (`cf-ipcountry`): qalaaoliveoil.com sits behind Cloudflare,
 * so Vercel’s `x-vercel-ip-country` is often the CF edge (Paris → FR), not
 * the shopper (Riyadh → SA). That mis-detect used to default prices to EUR.
 */
export function detectCountryFromHeaders(
  getHeader: (name: string) => string | null | undefined,
): string | null {
  const candidates = [
    getHeader("cf-ipcountry"),
    getHeader("x-vercel-ip-country"),
    getHeader("x-country-code"),
  ]
  for (const raw of candidates) {
    const cc = raw?.trim().toLowerCase()
    if (cc && cc.length === 2 && !INVALID_COUNTRY.has(cc)) return cc
  }
  return null
}

/** Read the geo country cookie in the browser. */
export function readCountryCookie(): string | null {
  if (typeof document === "undefined") return null
  const match = document.cookie.match(new RegExp(`(?:^|; )${COUNTRY_COOKIE}=([^;]*)`))
  const value = match ? decodeURIComponent(match[1]).trim().toLowerCase() : null
  return value && value.length === 2 ? value : null
}

/**
 * Pick the Medusa region whose country list contains the detected ISO-2 code.
 * Returns null when the country is unknown or not mapped to any region.
 */
export function pickRegionByCountry(
  regions: Region[],
  countryCode: string | null | undefined,
): Region | null {
  if (!countryCode || regions.length === 0) return null
  const cc = countryCode.toLowerCase()
  return (
    regions.find((region) =>
      region.countries?.some((country) => country.iso_2?.toLowerCase() === cc),
    ) ?? null
  )
}

export function countryCookieHeader(countryCode: string): string {
  return `${COUNTRY_COOKIE}=${encodeURIComponent(countryCode.toLowerCase())}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax`
}
