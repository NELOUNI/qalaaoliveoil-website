"use client"

import { Lock, ShieldCheck } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { resolveLineItemImage } from "@/lib/product-images"
import { ProductImage } from "@/components/product-image"
import { formatPrice } from "@/lib/region"
import type { Cart } from "@/lib/cart"
import Link from "next/link"

interface OrderSummaryProps {
  cart: Cart
}

export function OrderSummary({ cart }: OrderSummaryProps) {
  const { t } = useLanguage()
  const currency = cart.currency_code
  const items = cart.items ?? []

  return (
    <aside className="rounded-xl border border-[var(--antique-gold)]/20 bg-[var(--matte-black)]/60 p-6 lg:sticky lg:top-24">
      <h2 className="mb-4 text-lg font-semibold text-[var(--antique-gold)]">
        {t("checkout.order-summary")}
      </h2>

      <ul className="mb-4 max-h-64 space-y-3 overflow-y-auto">
        {items.map((item) => (
          <li key={item.id} className="flex gap-3">
            <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-md border border-[var(--antique-gold)]/10 bg-white">
              <ProductImage
                src={resolveLineItemImage(item)}
                handle={item.product?.handle}
                alt={item.product_title || item.title || ""}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[var(--antique-gold)]">
                {item.product_title || item.title}
              </p>
              <p className="text-xs text-[var(--antique-gold)]/60">
                {t("checkout.qty-short")}: {item.quantity}
              </p>
            </div>
            <span className="text-sm font-semibold text-[var(--antique-gold)] font-numeric">
              {formatPrice(item.total ?? item.unit_price, currency)}
            </span>
          </li>
        ))}
      </ul>

      <div className="space-y-2 border-t border-[var(--antique-gold)]/15 pt-4 text-sm">
        <div className="flex justify-between text-[var(--antique-gold)]/70">
          <span>{t("cart.subtotal")}</span>
          <span className="font-numeric">{formatPrice(cart.item_total ?? cart.subtotal, currency)}</span>
        </div>
        <div className="flex justify-between text-[var(--antique-gold)]/70">
          <span>{t("cart.shipping")}</span>
          <span className="font-numeric">
            {cart.shipping_total != null && cart.shipping_total > 0
              ? formatPrice(cart.shipping_total, currency)
              : cart.shipping_methods?.length
                ? formatPrice(cart.shipping_total, currency)
                : "—"}
          </span>
        </div>
        {(cart.tax_total ?? 0) > 0 && (
          <div className="flex justify-between text-[var(--antique-gold)]/70">
            <span>{t("cart.taxes")}</span>
            <span className="font-numeric">{formatPrice(cart.tax_total, currency)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-[var(--antique-gold)]/15 pt-3 text-base font-semibold text-[var(--antique-gold)]">
          <span>{t("cart.total")}</span>
          <span className="font-numeric">{formatPrice(cart.total, currency)}</span>
        </div>
      </div>

      <div className="mt-6 space-y-2 rounded-lg border border-[var(--antique-gold)]/10 bg-[var(--antique-gold)]/5 p-4">
        <p className="flex items-center gap-2 text-xs text-[var(--antique-gold)]/80">
          <Lock className="h-3.5 w-3.5" />
          {t("trust.encrypted")}
        </p>
        <p className="flex items-center gap-2 text-xs text-[var(--antique-gold)]/80">
          <ShieldCheck className="h-3.5 w-3.5" />
          {t("trust.secure-payment")}
        </p>
      </div>

      <p className="mt-4 text-center text-xs text-[var(--antique-gold)]/50">
        <Link href="/privacy" className="underline hover:text-[var(--antique-gold)]">
          {t("footer.privacy-policy")}
        </Link>
        {" · "}
        <Link href="/terms" className="underline hover:text-[var(--antique-gold)]">
          {t("footer.terms")}
        </Link>
      </p>
    </aside>
  )
}
