"use client"

import { useState } from "react"
import { Loader2, Truck } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { formatPrice } from "@/lib/region"
import type { ShippingOption } from "@/lib/cart"
import { cn } from "@/lib/utils"

interface ShippingStepProps {
  options: ShippingOption[]
  loading?: boolean
  selectedId?: string
  currency?: string
  onSelect: (optionId: string) => Promise<void>
  onBack: () => void
  busy?: boolean
}

export function ShippingStep({
  options,
  loading,
  selectedId,
  currency,
  onSelect,
  onBack,
  busy,
}: ShippingStepProps) {
  const { t } = useLanguage()
  const [picked, setPicked] = useState(selectedId || "")

  const handleContinue = async () => {
    if (!picked) return
    await onSelect(picked)
  }

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-[var(--antique-gold)]">
        {t("checkout.delivery.title")}
      </h3>

      {loading ? (
        <div className="flex items-center gap-2 py-8 text-[var(--antique-gold)]/70">
          <Loader2 className="h-5 w-5 animate-spin" />
          {t("checkout.delivery.loading")}
        </div>
      ) : options.length === 0 ? (
        <div className="rounded-lg border border-[var(--antique-gold)]/20 bg-[var(--antique-gold)]/5 p-6 text-center">
          <Truck className="mx-auto mb-3 h-8 w-8 text-[var(--antique-gold)]/50" />
          <p className="text-sm text-[var(--antique-gold)]/80">{t("checkout.delivery.none")}</p>
          <Button asChild variant="link" className="mt-2 text-[var(--antique-gold)]">
            <a href="/contact">{t("footer.contact")}</a>
          </Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {options.map((opt) => {
            const amount = opt.amount ?? 0
            const active = picked === opt.id
            return (
              <li key={opt.id}>
                <button
                  type="button"
                  onClick={() => setPicked(opt.id)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg border p-4 text-left transition-colors",
                    active
                      ? "border-[var(--antique-gold)] bg-[var(--antique-gold)]/10"
                      : "border-[var(--antique-gold)]/20 hover:border-[var(--antique-gold)]/40",
                  )}
                >
                  <div>
                    <p className="font-medium text-[var(--antique-gold)]">{opt.name}</p>
                    {opt.price_type === "flat" && (
                      <p className="text-xs text-[var(--antique-gold)]/60">
                        {amount === 0 ? t("cart.free") : formatPrice(amount, currency)}
                      </p>
                    )}
                  </div>
                  <span className="font-semibold text-[var(--antique-gold)] font-numeric">
                    {amount === 0 ? t("cart.free") : formatPrice(amount, currency)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="border-[var(--antique-gold)]/30 text-[var(--antique-gold)] hover:bg-[var(--antique-gold)]/10"
        >
          {t("checkout.back")}
        </Button>
        <Button
          type="button"
          size="lg"
          disabled={!picked || busy || options.length === 0}
          onClick={() => void handleContinue()}
          className="bg-[var(--antique-gold)] text-[var(--matte-black)] hover:bg-[var(--antique-gold)]/90"
        >
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {t("checkout.continue-to-payment")}
        </Button>
      </div>
    </div>
  )
}
