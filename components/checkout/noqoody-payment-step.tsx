"use client"

import { useState } from "react"
import { Loader2, Lock } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import type { Cart } from "@/lib/cart"
import { formatPrice } from "@/lib/region"

interface NoqoodyPaymentStepProps {
  cart: Cart
  sessionData: Record<string, unknown> | null
  loadingSession?: boolean
  onBack: () => void
}

export function NoqoodyPaymentStep({
  cart,
  sessionData,
  loadingSession,
  onBack,
}: NoqoodyPaymentStepProps) {
  const { t } = useLanguage()
  const [redirecting, setRedirecting] = useState(false)
  const checkoutUrl =
    typeof sessionData?.checkout_url === "string" ? sessionData.checkout_url : ""
  const sandbox = sessionData?.sandbox === true

  const pay = () => {
    if (!checkoutUrl || redirecting) return
    setRedirecting(true)
    window.location.assign(checkoutUrl)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[var(--antique-gold)]">
          {t("checkout.payment.title")}
        </h2>
        <p className="mt-2 text-sm text-[var(--antique-gold)]/70">
          {t("checkout.payment.noqoody.secure")}
        </p>
      </div>

      {sandbox && (
        <p className="rounded-lg border border-[var(--antique-gold)]/30 bg-[var(--antique-gold)]/10 px-4 py-3 text-sm text-[var(--antique-gold)]">
          {t("checkout.payment.noqoody.sandbox")}
        </p>
      )}

      {loadingSession ? (
        <div className="flex items-center gap-2 text-sm text-[var(--antique-gold)]/70">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t("checkout.payment.loading")}
        </div>
      ) : !checkoutUrl ? (
        <p className="text-sm text-[#b3261e]">{t("checkout.payment.noqoody.missing-link")}</p>
      ) : (
        <Button
          type="button"
          onClick={pay}
          disabled={redirecting}
          className="h-12 w-full bg-[var(--antique-gold)] text-[var(--matte-black)] hover:bg-[var(--antique-gold)]/90"
        >
          {redirecting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t("checkout.payment.noqoody.redirecting")}
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" />
              {t("checkout.payment.noqoody.pay")} · {formatPrice(cart.total ?? 0, cart.currency_code)}
            </>
          )}
        </Button>
      )}

      <Button
        type="button"
        variant="ghost"
        onClick={onBack}
        disabled={redirecting}
        className="text-[var(--antique-gold)]/80 hover:text-[var(--antique-gold)]"
      >
        {t("checkout.back")}
      </Button>
    </div>
  )
}
