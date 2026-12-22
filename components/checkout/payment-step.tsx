"use client"

import { useState } from "react"
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js"
import { Loader2, Lock } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { getStripe, stripeAppearance, isStripeConfigured } from "@/lib/stripe"
import type { Cart } from "@/lib/cart"
import { formatPrice } from "@/lib/region"

interface PaymentStepProps {
  cart: Cart
  clientSecret: string | null
  loadingSecret?: boolean
  onBack: () => void
  onSuccess: () => Promise<void>
}

function PayForm({ cart, onBack, onSuccess }: Omit<PaymentStepProps, "clientSecret" | "loadingSecret">) {
  const { t } = useLanguage()
  const stripe = useStripe()
  const elements = useElements()
  const [busy, setBusy] = useState(false)
  const [paid, setPaid] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handlePay = async () => {
    if (!stripe || !elements || paid) return
    setBusy(true)
    setError(null)
    try {
      const { error: submitError } = await elements.submit()
      if (submitError) {
        setError(submitError.message || t("cart.toast.error"))
        return
      }

      const returnUrl = `${window.location.origin}/checkout/confirmation/pending`
      const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: { return_url: returnUrl },
        redirect: "if_required",
      })

      if (confirmError) {
        // Payment may have succeeded on the first click — try completing the order anyway.
        if (confirmError.code === "payment_intent_unexpected_state") {
          setPaid(true)
          await onSuccess()
          return
        }
        setError(confirmError.message || t("cart.toast.error"))
        return
      }

      if (paymentIntent?.status === "succeeded" || paymentIntent?.status === "processing") {
        setPaid(true)
        await onSuccess()
      }
    } catch (err) {
      console.error("[checkout] payment failed:", err)
      setError(t("cart.toast.error"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[var(--antique-gold)]/15 bg-white p-5">
        <PaymentElement
          options={{
            layout: "tabs",
            // Card only — hides Stripe Link upsell for a simpler, more on-brand form.
            paymentMethodOrder: ["card"],
            business: { name: "Qalaa Olive Oil" },
          }}
        />
      </div>

      {error && (
        <p className="rounded-md border border-[#b3261e]/30 bg-[#b3261e]/5 px-4 py-3 text-sm text-[#b3261e]">
          {error}
        </p>
      )}

      <p className="flex items-center gap-2 text-xs text-[var(--antique-gold)]/70">
        <Lock className="h-3.5 w-3.5" />
        {t("checkout.payment.secure")}
      </p>

      <div className="flex items-center justify-between rounded-lg border border-[var(--antique-gold)]/15 px-4 py-3">
        <span className="text-sm text-[var(--antique-gold)]/80">{t("cart.total")}</span>
        <span className="text-lg font-bold text-[var(--antique-gold)] font-numeric">
          {formatPrice(cart.total, cart.currency_code)}
        </span>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={busy}
          className="border-[var(--antique-gold)]/30 text-[var(--antique-gold)] hover:bg-[var(--antique-gold)]/10"
        >
          {t("checkout.back")}
        </Button>
        <Button
          type="button"
          size="lg"
          disabled={!stripe || !elements || busy || paid}
          onClick={() => void handlePay()}
          className="bg-[var(--antique-gold)] text-[var(--matte-black)] hover:bg-[var(--antique-gold)]/90"
        >
          {busy ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {t("checkout.processing")}
            </>
          ) : (
            t("checkout.pay-now")
          )}
        </Button>
      </div>
    </div>
  )
}

export function PaymentStep({
  cart,
  clientSecret,
  loadingSecret,
  onBack,
  onSuccess,
}: PaymentStepProps) {
  const { t } = useLanguage()
  const stripePromise = getStripe()

  if (!isStripeConfigured) {
    return (
      <div className="rounded-lg border border-[var(--antique-gold)]/20 bg-[var(--antique-gold)]/5 p-6 text-center">
        <p className="text-sm text-[var(--antique-gold)]/80">{t("checkout.payment.unavailable")}</p>
        {process.env.NODE_ENV === "development" && (
          <p className="mt-2 text-xs text-[var(--antique-gold)]/55">
            Dev hint: set <code className="text-[var(--antique-gold)]">NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY</code> in{" "}
            <code className="text-[var(--antique-gold)]">.env.local</code> and restart the dev server.
          </p>
        )}
        <Button asChild variant="link" className="mt-2 text-[var(--antique-gold)]">
          <a href="/contact">{t("footer.contact")}</a>
        </Button>
      </div>
    )
  }

  if (loadingSecret || !clientSecret) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-[var(--antique-gold)]/70">
        <Loader2 className="h-6 w-6 animate-spin" />
        <p className="text-sm">{t("checkout.payment.loading")}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-[var(--antique-gold)]">
        {t("checkout.payment.title")}
      </h3>
      <Elements
        stripe={stripePromise}
        options={{
          clientSecret,
          appearance: stripeAppearance,
        }}
      >
        <PayForm cart={cart} onBack={onBack} onSuccess={onSuccess} />
      </Elements>
    </div>
  )
}
