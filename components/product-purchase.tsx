"use client"

import { useEffect, useState } from "react"
import { AddToCartButton } from "@/components/cart/add-to-cart-button"
import { medusa } from "@/lib/medusa"
import { getRegionId } from "@/lib/region"

const SKU_ALIASES: Record<string, string[]> = {
  "qalaa-linfa-250ml": ["QALAA-LINFA-OVAL-250ML"],
  "Qalaa500-Linfa": ["QALAA-LINFA-OVAL-500ML"],
  "Qalaa500-Quadra": ["QALAA-QUADRA-SQUARE-500ML"],
}

function skuMatches(variantSku: string | null | undefined, sku: string) {
  if (!variantSku) return false
  const wanted = new Set(
    [sku, ...(SKU_ALIASES[sku] ?? [])].map((value) => value.toLowerCase()),
  )
  return wanted.has(variantSku.toLowerCase())
}

/**
 * Shows Add to cart once this SKU exists as a variant on the QALAA sales channel.
 */
export function ProductPurchase({ sku, label }: { sku: string; label: string }) {
  const [variantId, setVariantId] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const regionId = await getRegionId()
        const { products } = await medusa.store.product.list({
          limit: 100,
          ...(regionId ? { region_id: regionId } : {}),
          fields: "id,*variants",
        })
        const match = (products ?? [])
          .flatMap((product) => product.variants ?? [])
          .find((variant) => skuMatches(variant.sku, sku))
        if (!cancelled) setVariantId(match?.id ?? null)
      } catch (err) {
        console.error("[qalaa] variant lookup:", err)
        if (!cancelled) setVariantId(null)
      } finally {
        if (!cancelled) setReady(true)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [sku])

  if (!ready || !variantId) return null

  return (
    <AddToCartButton
      variantId={variantId}
      purchasable={Boolean(variantId)}
      inStock
      label={label}
    />
  )
}
