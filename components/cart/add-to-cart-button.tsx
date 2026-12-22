"use client"

import { useState } from "react"
import { Minus, Plus, ShoppingBag, Loader2, Check } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { useCart } from "@/components/cart/cart-provider"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface AddToCartButtonProps {
  variantId: string | null
  purchasable: boolean
  inStock?: boolean
  label?: string
  variant?: "full" | "compact"
  className?: string
}

export function AddToCartButton({
  variantId,
  purchasable,
  inStock = true,
  label,
  variant = "full",
  className,
}: AddToCartButtonProps) {
  const { t } = useLanguage()
  const { addItem } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [justAdded, setJustAdded] = useState(false)
  const [busy, setBusy] = useState(false)

  const disabled = !purchasable || !variantId || !inStock

  const handleAdd = async () => {
    if (disabled || !variantId) return
    setBusy(true)
    try {
      await addItem(variantId, variant === "full" ? quantity : 1, label)
      setJustAdded(true)
      setTimeout(() => setJustAdded(false), 1500)
    } finally {
      setBusy(false)
    }
  }

  if (disabled) {
    return (
      <Button
        size={variant === "compact" ? "sm" : "lg"}
        disabled
        className={cn("w-full cursor-not-allowed bg-[var(--antique-gold)]/30 text-[var(--matte-black)]", className)}
      >
        {!inStock ? t("cart.out-of-stock") : t("cart.unavailable")}
      </Button>
    )
  }

  if (variant === "compact") {
    return (
      <Button
        size="sm"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          void handleAdd()
        }}
        disabled={busy}
        className={cn(
          "gap-1.5 bg-[var(--antique-gold)] px-3 text-[var(--matte-black)] hover:bg-[var(--antique-gold)]/90",
          className,
        )}
        aria-label={t("cart.add-to-cart")}
        title={t("cart.add-to-cart")}
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : justAdded ? (
          <Check className="h-4 w-4" />
        ) : (
          <>
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden text-xs font-semibold sm:inline">
              {t("cart.add-to-cart")}
            </span>
          </>
        )}
      </Button>
    )
  }

  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-stretch", className)}>
      <div className="flex items-center justify-between rounded-md border border-[var(--antique-gold)]/25 sm:w-36">
        <button
          type="button"
          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          aria-label={t("cart.quantity")}
          className="flex h-12 w-12 items-center justify-center text-[var(--antique-gold)] transition-colors hover:bg-[var(--antique-gold)]/10"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="min-w-8 text-center text-base font-semibold text-[var(--antique-gold)] font-numeric">
          {quantity}
        </span>
        <button
          type="button"
          onClick={() => setQuantity((q) => q + 1)}
          aria-label={t("cart.quantity")}
          className="flex h-12 w-12 items-center justify-center text-[var(--antique-gold)] transition-colors hover:bg-[var(--antique-gold)]/10"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <Button
        size="lg"
        onClick={() => void handleAdd()}
        disabled={busy}
        className="flex-1 gap-2 bg-[var(--antique-gold)] text-[var(--matte-black)] hover:bg-[var(--antique-gold)]/90"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {t("cart.adding")}
          </>
        ) : justAdded ? (
          <>
            <Check className="h-4 w-4" />
            {t("cart.toast.added")}
          </>
        ) : (
          <>
            <ShoppingBag className="h-4 w-4" />
            {t("cart.add-to-cart")}
          </>
        )}
      </Button>
    </div>
  )
}
