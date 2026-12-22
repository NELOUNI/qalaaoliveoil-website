"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Script from "next/script"
import { Loader2, Lock } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import type { Cart } from "@/lib/cart"
import { formatPrice } from "@/lib/region"
import { isSadadMockSession } from "@/lib/payment-provider"
import { confirmSadadPayment, SADAD_EMBEDDED_SCRIPT } from "@/lib/sadad"

type SadadGlobal = {
  Configure: (
    sessionId: string,
    options: Record<string, string>,
    sandbox: boolean
  ) => void
}

declare global {
  interface Window {
    Sadad?: SadadGlobal
    SadadOnSuccess?: (result: { invoice_id?: string }) => void
    SadadOnError?: (error: unknown) => void
  }
}

interface SadadPaymentStepProps {
  cart: Cart
  sessionData: Record<string, unknown> | null
  loadingSession?: boolean
  onBack: () => void
  onSuccess: () => Promise<void>
}

export function SadadPaymentStep({
  cart,
  sessionData,
  loadingSession,
  onBack,
  onSuccess,
}: SadadPaymentStepProps) {
  const { t, language } = useLanguage()
  const [busy, setBusy] = useState(false)
  const [paid, setPaid] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [scriptReady, setScriptReady] = useState(false)
  const configuredRef = useRef(false)

  const sessionId = String(sessionData?.session_id ?? "")
  const isMock = isSadadMockSession(sessionData)
  const isSandbox = Boolean(sessionData?.sandbox ?? true)

  const finalizePayment = useCallback(
    async (invoiceId?: string) => {
      if (!cart.id || paid) return
      setBusy(true)
      setError(null)
      try {
        await confirmSadadPayment(cart.id, invoiceId)
        setPaid(true)
        await onSuccess()
      } catch (err) {
        console.error("[checkout] sadad confirm:", err)
        setError(t("cart.toast.error"))
      } finally {
        setBusy(false)
      }
    },
    [cart.id, onSuccess, paid, t]
  )

  useEffect(() => {
    if (isMock || !scriptReady || !sessionId || configuredRef.current) {
      return
    }

    if (!window.Sadad) return

    window.SadadOnSuccess = (result) => {
      void finalizePayment(result.invoice_id)
    }
    window.SadadOnError = (err) => {
      console.error("[checkout] sadad widget error:", err)
      setError(t("cart.toast.error"))
      setBusy(false)
    }

    window.Sadad.Configure(
      sessionId,
      {
        lang: language === "ar" ? "ar" : "en",
        backgroundColor: "#f9f9f9",
        fontFamily: "'Poppins', sans-serif",
        fontSize: "13px",
        fontColor: "#707070",
        buttonBackgroudColor: "#1a1a1a",
        buttonFontColor: "#ffffff",
        textBoxFontColor: "#707070",
        textBoxBackgroundColor: "#ffffff",
        textBoxBorderColor: "#b8a066",
      },
      isSandbox
    )

    configuredRef.current = true
  }, [finalizePayment, isMock, isSandbox, language, scriptReady, sessionId, t])

  if (loadingSession || !sessionData || !sessionId) {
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

      {isMock && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-[var(--antique-gold)]">
          {t("checkout.payment.sadad.mock-banner")}
        </div>
      )}

      <div className="rounded-lg border border-[var(--antique-gold)]/15 bg-white p-5">
        {isMock ? (
          <div className="space-y-3 text-sm text-[var(--antique-gold)]/80">
            <p>{t("checkout.payment.sadad.mock-description")}</p>
            <p className="font-mono text-xs text-[var(--antique-gold)]/60">
              session: {sessionId}
            </p>
          </div>
        ) : (
          <>
            <Script
              src={SADAD_EMBEDDED_SCRIPT}
              strategy="afterInteractive"
              onReady={() => setScriptReady(true)}
              onError={() => setError(t("checkout.payment.sadad.script-error"))}
            />
            <div id="sadad-card-element" className="min-h-[220px]" />
            {!scriptReady && (
              <div className="flex items-center gap-2 py-8 text-sm text-[var(--antique-gold)]/70">
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("checkout.payment.sadad.loading-widget")}
              </div>
            )}
          </>
        )}
      </div>

      {error && (
        <p className="rounded-md border border-[#b3261e]/30 bg-[#b3261e]/5 px-4 py-3 text-sm text-[#b3261e]">
          {error}
        </p>
      )}

      <p className="flex items-center gap-2 text-xs text-[var(--antique-gold)]/70">
        <Lock className="h-3.5 w-3.5" />
        {t("checkout.payment.sadad.secure")}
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
        {isMock && (
          <Button
            type="button"
            size="lg"
            disabled={busy || paid}
            onClick={() => void finalizePayment()}
            className="bg-[var(--antique-gold)] text-[var(--matte-black)] hover:bg-[var(--antique-gold)]/90"
          >
            {busy ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t("checkout.processing")}
              </>
            ) : (
              t("checkout.payment.sadad.mock-pay")
            )}
          </Button>
        )}
      </div>
    </div>
  )
}
