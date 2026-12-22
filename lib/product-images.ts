const MEDUSA_BACKEND =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL?.replace(/\/$/, "") || ""

/** Rewrites localhost file URLs saved before backend_url was configured. */
export function normalizeMedusaFileUrl(url?: string | null): string {
  if (!url) return ""
  if (!MEDUSA_BACKEND) return url
  return url
    .replace(/^https?:\/\/localhost:9000/, MEDUSA_BACKEND)
    .replace(/^https?:\/\/127\.0\.0\.1:9000/, MEDUSA_BACKEND)
}

/** Committed brand assets — reliable until Medusa uses persistent storage (S3/R2). */
const IMAGE_FALLBACKS: Record<string, string> = {}

export function productImageFallback(handle?: string | null): string {
  if (!handle) return ""
  return IMAGE_FALLBACKS[handle.toLowerCase()] ?? ""
}

/**
 * Railway/local Medusa /static/ files are ephemeral and often 404 after redeploy.
 * Prefer local fallbacks for known products until media is on durable storage.
 */
export function isUnreliableMedusaStaticUrl(url?: string | null): boolean {
  if (!url) return true
  if (/^https?:\/\/(localhost|127\.0\.0\.1):9000\//.test(url)) return true
  if (MEDUSA_BACKEND && url.startsWith(`${MEDUSA_BACKEND}/static/`)) return true
  return false
}

function collectNormalizedUrls(
  ...sources: Array<string | null | undefined>
): string[] {
  const seen = new Set<string>()
  const urls: string[] = []
  for (const source of sources) {
    const normalized = normalizeMedusaFileUrl(source)
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized)
      urls.push(normalized)
    }
  }
  return urls
}

/** Primary image URL for a product — local fallbacks win over broken Medusa static URLs. */
export function resolveProductImageUrl(
  handle?: string | null,
  ...sources: Array<string | null | undefined>
): string {
  const fallback = productImageFallback(handle)
  const normalized = collectNormalizedUrls(...sources)
  const reliable = normalized.filter((url) => !isUnreliableMedusaStaticUrl(url))

  if (reliable.length > 0) return reliable[0]
  if (fallback) return fallback
  if (normalized.length > 0) return normalized[0]
  return "/placeholder.svg"
}

/** Gallery list — drops unreliable Medusa static URLs, falls back to local assets. */
export function resolveProductImages(
  handle?: string | null,
  thumbnail?: string | null,
  images?: Array<{ url?: string | null }> | null
): { image_url: string; images: string[] } {
  const imageSources = (images ?? []).map((img) => img.url)
  const normalized = collectNormalizedUrls(thumbnail, ...imageSources)
  const reliable = normalized.filter((url) => !isUnreliableMedusaStaticUrl(url))
  const fallback = productImageFallback(handle)

  if (reliable.length > 0) {
    return { image_url: reliable[0], images: reliable }
  }
  if (fallback) {
    return { image_url: fallback, images: [fallback] }
  }
  const image_url = normalized[0] || "/placeholder.svg"
  return { image_url, images: normalized.length > 0 ? normalized : [image_url] }
}

type LineItemLike = {
  thumbnail?: string | null
  product?: {
    thumbnail?: string | null
    handle?: string | null
    images?: Array<{ url?: string | null }> | null
  } | null
  variant?: {
    thumbnail?: string | null
  } | null
}

export function resolveLineItemImage(item: LineItemLike): string {
  const product = item.product
  return resolveProductImageUrl(
    product?.handle,
    item.thumbnail,
    item.variant?.thumbnail,
    product?.thumbnail,
    product?.images?.[0]?.url
  )
}
