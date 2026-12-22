"use client"

import Link from "next/link"
import { Minus, Plus, Trash2, ShoppingBag, Lock, Loader2 } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { useCart } from "@/components/cart/cart-provider"
import { resolveLineItemImage } from "@/lib/product-images"
import { ProductImage } from "@/components/product-image"
import { formatPrice } from "@/lib/region"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetClose,
} from "@/components/ui/sheet"

export function CartDrawer() {
  const { t, language } = useLanguage()
  const {
    cart,
    itemCount,
    isDrawerOpen,
    closeDrawer,
    openDrawer,
    updateItem,
    removeItem,
    isMutating,
  } = useCart()

  const currency = cart?.currency_code
  const items = cart?.items ?? []
  const isEmpty = items.length === 0

  return (
    <Sheet open={isDrawerOpen} onOpenChange={(o) => (o ? openDrawer() : closeDrawer())}>
      <SheetContent
        side={language === "ar" ? "left" : "right"}
        className="p-0"
        aria-describedby={undefined}
      >
        {/* Header */}
        <div className="flex items-center gap-2 border-b border-[var(--antique-gold)]/15 px-5 py-4">
          <ShoppingBag className="h-5 w-5 text-[var(--antique-gold)]" />
          <h2 className="text-lg font-semibold text-[var(--antique-gold)]">
            {t("cart.title")}
          </h2>
          {itemCount > 0 && (
            <span className="rounded-full bg-[var(--antique-gold)]/10 px-2 py-0.5 text-xs font-medium text-[var(--antique-gold)] font-numeric">
              {itemCount}
            </span>
          )}
        </div>

        {isEmpty ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="rounded-full bg-[var(--antique-gold)]/5 p-5">
              <ShoppingBag className="h-9 w-9 text-[var(--antique-gold)]/40" />
            </div>
            <p className="text-base font-medium text-[var(--antique-gold)]">
              {t("cart.empty")}
            </p>
            <p className="text-sm text-[var(--antique-gold)]/60">{t("cart.empty.hint")}</p>
            <SheetClose asChild>
              <Button asChild className="mt-2 bg-[var(--antique-gold)] text-[var(--matte-black)] hover:bg-[var(--antique-gold)]/90">
                <Link href="/products">{t("cart.empty.cta")}</Link>
              </Button>
            </SheetClose>
          </div>
        ) : (
          <>
            {/* Line items */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <ul className="divide-y divide-[var(--antique-gold)]/10">
                {items.map((item) => (
                  <li key={item.id} className="flex gap-3 py-4">
                    <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-md border border-[var(--antique-gold)]/10 bg-white">
                      <ProductImage
                        src={resolveLineItemImage(item)}
                        handle={item.product?.handle}
                        alt={item.product_title || item.title || ""}
                        className="h-full w-full object-contain"
                      />
                    </div>

                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium leading-snug text-[var(--antique-gold)]">
                            {item.product_title || item.title}
                          </p>
                          {item.variant_title && (
                            <p className="text-xs text-[var(--antique-gold)]/60">
                              {item.variant_title}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          disabled={isMutating}
                          aria-label={t("cart.remove")}
                          className="text-[var(--antique-gold)]/50 transition-colors hover:text-[#b3261e] disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-auto flex items-center justify-between pt-2">
                        <div className="flex items-center rounded-md border border-[var(--antique-gold)]/20">
                          <button
                            type="button"
                            onClick={() => updateItem(item.id, (item.quantity ?? 1) - 1)}
                            disabled={isMutating}
                            aria-label={t("cart.quantity")}
                            className="flex h-8 w-8 items-center justify-center text-[var(--antique-gold)] transition-colors hover:bg-[var(--antique-gold)]/10 disabled:opacity-50"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center text-sm font-medium text-[var(--antique-gold)] font-numeric">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateItem(item.id, (item.quantity ?? 1) + 1)}
                            disabled={isMutating}
                            aria-label={t("cart.quantity")}
                            className="flex h-8 w-8 items-center justify-center text-[var(--antique-gold)] transition-colors hover:bg-[var(--antique-gold)]/10 disabled:opacity-50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-[var(--antique-gold)] font-numeric">
                          {formatPrice(item.total ?? item.unit_price, currency)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Footer */}
            <div className="border-t border-[var(--antique-gold)]/15 px-5 py-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--antique-gold)]/70">{t("cart.subtotal")}</span>
                <span className="font-semibold text-[var(--antique-gold)] font-numeric">
                  {formatPrice(cart?.item_total ?? cart?.subtotal, currency)}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--antique-gold)]/55">
                {t("cart.shipping")} · {t("cart.calculated-at-checkout")}
              </p>

              <SheetClose asChild>
                <Button
                  asChild
                  size="lg"
                  className="mt-4 w-full bg-[var(--antique-gold)] text-[var(--matte-black)] hover:bg-[var(--antique-gold)]/90"
                >
                  <Link href="/checkout">{t("cart.checkout")}</Link>
                </Button>
              </SheetClose>

              <SheetClose asChild>
                <Button asChild variant="ghost" className="mt-2 w-full text-[var(--antique-gold)] hover:bg-[var(--antique-gold)]/10">
                  <Link href="/products">{t("cart.continue-shopping")}</Link>
                </Button>
              </SheetClose>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[var(--antique-gold)]/55">
                <Lock className="h-3 w-3" />
                {t("cart.secure")}
              </p>
            </div>
          </>
        )}

        {isMutating && (
          <div className="pointer-events-none absolute inset-0 flex items-start justify-center pt-24">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--antique-gold)]/60" />
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
