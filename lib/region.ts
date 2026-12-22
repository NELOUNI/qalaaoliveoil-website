import { medusa } from "./medusa"
import { COUNTRY_COOKIE, COUNTRY_HEADER, pickRegionByCountry, readCountryCookie } from "./geo"
import type { HttpTypes } from "@medusajs/types"

export type Region = HttpTypes.StoreRegion

// Fallback when geo detection is unavailable (local dev, unknown country).
const DEFAULT_CURRENCY = (process.env.NEXT_PUBLIC_DEFAULT_CURRENCY || "usd").toLowerCase()
const PREFERRED_REGION_ID = process.env.NEXT_PUBLIC_MEDUSA_REGION_ID || ""

let regionsPromise: Promise<Region[]> | null = null
const regionByCountry = new Map<string, Region | null>()

async function loadRegions(): Promise<Region[]> {
  if (!regionsPromise) {
    regionsPromise = medusa.store.region
      .list()
      .then((res) => res.regions ?? [])
      .catch((err) => {
        console.error("[region] Failed to load regions:", err)
        regionsPromise = null
        return []
      })
  }
  return regionsPromise
}

async function getDetectedCountryCode(): Promise<string | null> {
  if (typeof window !== "undefined") {
    return readCountryCookie()
  }

  try {
    const { cookies, headers } = await import("next/headers")
    const fromMiddleware = headers().get(COUNTRY_HEADER)?.trim().toLowerCase()
    if (fromMiddleware && fromMiddleware.length === 2) return fromMiddleware
    const value = cookies().get(COUNTRY_COOKIE)?.value?.trim().toLowerCase()
    return value && value.length === 2 ? value : null
  } catch {
    return null
  }
}

/**
 * Resolves the storefront region from geo country, env override, then currency fallback.
 */
export function resolveStoreRegion(
  regions: Region[],
  countryCode?: string | null,
): Region | null {
  if (regions.length === 0) return null

  if (PREFERRED_REGION_ID) {
    const byId = regions.find((r) => r.id === PREFERRED_REGION_ID)
    if (byId) return byId
  }

  const geoRegion = pickRegionByCountry(regions, countryCode)
  if (geoRegion) return geoRegion

  const byCurrency = regions.find(
    (r) => r.currency_code?.toLowerCase() === DEFAULT_CURRENCY,
  )
  return byCurrency ?? regions[0]
}

/**
 * Returns the active storefront region (cached per detected country). Prices and
 * carts are scoped to this region so currency and tax behaviour stay consistent.
 */
export async function getRegion(): Promise<Region | null> {
  const country = await getDetectedCountryCode()
  const cacheKey = country || "_"
  if (regionByCountry.has(cacheKey)) {
    return regionByCountry.get(cacheKey) ?? null
  }

  const regions = await loadRegions()
  const region = resolveStoreRegion(regions, country)
  regionByCountry.set(cacheKey, region)
  return region
}

export async function getRegionId(): Promise<string | undefined> {
  return (await getRegion())?.id
}

export async function listRegions(): Promise<Region[]> {
  return loadRegions()
}

/**
 * Formats an amount (in major currency units, as Medusa v2 returns them) using
 * the given currency. We deliberately use the `en` locale so digits render as
 * Western numerals even in Arabic/RTL mode, matching the rest of the site.
 */
export function formatPrice(
  amount: number | null | undefined,
  currencyCode: string | null | undefined,
): string {
  const value = typeof amount === "number" && Number.isFinite(amount) ? amount : 0
  const currency = (currencyCode || DEFAULT_CURRENCY).toUpperCase()
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)
  } catch {
    return `${value.toFixed(2)} ${currency}`
  }
}
