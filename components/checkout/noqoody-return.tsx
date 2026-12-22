"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Loader2 } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { useCart } from "@/components/cart/cart-provider"
import { Button } from "@/components/ui/button"
import { completeCart } from "@/lib/cart"
import { stashOrderConfirmation, toStoredOrderConfirmation } from "@/lib/checkout"
import { confirmNoqoodyReturn } from "@/lib/noqoody"

type ReturnState = "working" | "cancelled" | "failed" | "expired" | "invalid"

export function NoqoodyReturn() {
  const { t } = useLanguage()
  const router = useRouter()
  const params = useSearchParams()
  const { resetCart } = useCart()
  const started = useRef(false)
  const [state, setState] = useState<ReturnState>("working")

  useEffect(() => {
    if (started.current) return
    started.current = true

    const sessionId = params.get("sessionId") || ""
    const reference = params.get("reference") || ""
    const status = params.get("status") || ""
    const timestamp = params.get("timestamp") || ""
    const signature = params.get("signature") || ""

    if (!sessionId || !reference || !status || !timestamp || !signature) {
      setState("invalid")
      return
    }

    const placeOrder = async () => {
      try {
        const query = { sessionId, reference, status, timestamp, signature }
        let confirmed = await confirmNoqoodyReturn(query)
        for (let attempt = 0; attempt < 3 && status === "completed" && !confirmed.paid; attempt++) {
          await new Promise((resolve) => setTimeout(resolve, 1500))
          confirmed = await confirmNoqoodyReturn(query)
        }

        if (!confirmed.paid || !confirmed.cart_id) {
          setState(unpaidState(confirmed.status || status))
          return
        }

        let result = await completeCart(confirmed.cart_id)
        for (let attempt = 0; attempt < 4 && result.type !== "order"; attempt++) {
          await new Promise((resolve) => setTimeout(resolve, 1500))
          result = await completeCart(confirmed.cart_id)
        }

        if (result.type !== "order" || !result.order) {
          setState("invalid")
          return
        }

        const stored = toStoredOrderConfirmation(result.order)
        stashOrderConfirmation(stored)
        void fetch("/api/orders/confirmation-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(stored),
        }).catch((err) => console.error("[noqoody] confirmation email:", err))
        resetCart()
        router.replace(`/checkout/confirmation/${result.order.id}`)
      } catch (err) {
        console.error("[noqoody] return:", err)
        setState("invalid")
      }
    }

    void placeOrder()
  }, [params, resetCart, router])

  const copy =
    state === "cancelled"
      ? t("checkout.noqoody.return.cancelled")
      : state === "failed"
        ? t("checkout.noqoody.return.failed")
        : state === "expired"
          ? t("checkout.noqoody.return.expired")
          : state === "invalid"
            ? t("checkout.noqoody.return.invalid")
            : t("checkout.noqoody.return.working")

  return (
    <div className="mx-auto max-w-lg text-center">
      {state === "working" ? (
        <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-[var(--antique-gold)]" />
      ) : null}
      <h1 className="mb-3 text-2xl font-semibold text-[var(--antique-gold)]">
        {t("checkout.noqoody.return.title")}
      </h1>
      <p className="mb-8 text-sm text-[var(--antique-gold)]/80">{copy}</p>
      {state !== "working" && (
        <Button asChild className="bg-[var(--antique-gold)] text-[var(--matte-black)]">
          <Link href="/checkout">{t("checkout.noqoody.return.back")}</Link>
        </Button>
      )}
    </div>
  )
}

function unpaidState(status: string): ReturnState {
  if (status === "cancelled") return "cancelled"
  if (status === "expired") return "expired"
  if (status === "failed") return "failed"
  return "invalid"
}
