"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { CheckCircle2, Loader2, Mail, MapPin } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatPrice } from "@/lib/region"
import { readOrderConfirmation, type StoredOrderConfirmation } from "@/lib/checkout"
import { medusa } from "@/lib/medusa"

export default function ConfirmationPage() {
  const { t } = useLanguage()
  const params = useParams()
  const orderId = params.id as string
  const [order, setOrder] = useState<StoredOrderConfirmation | null>(null)
  const [loading, setLoading] = useState(true)
  const [password, setPassword] = useState("")
  const [accountBusy, setAccountBusy] = useState(false)
  const [accountDone, setAccountDone] = useState(false)
  const [accountError, setAccountError] = useState<string | null>(null)

  useEffect(() => {
    const stored = readOrderConfirmation(orderId)
    if (stored) {
      setOrder(stored)
      setLoading(false)
      return
    }
    // Fallback: try retrieving from Medusa (works for some guest flows)
    medusa.store.order
      .retrieve(orderId)
      .then((res) => {
        if (res.order) {
          const o = res.order
          setOrder({
            id: o.id,
            display_id: o.display_id,
            email: o.email ?? undefined,
            currency_code: o.currency_code,
            total: o.total,
            subtotal: o.subtotal,
            shipping_total: o.shipping_total,
            tax_total: o.tax_total,
            items: o.items?.map((item) => ({
              title: item.product_title || item.title,
              quantity: item.quantity,
              unit_price: item.unit_price,
              thumbnail: item.thumbnail,
            })),
            shipping_address: o.shipping_address ?? undefined,
          })
        }
      })
      .catch(() => setOrder(null))
      .finally(() => setLoading(false))
  }, [orderId])

  const handleCreateAccount = async () => {
    if (!order?.email || password.length < 8) return
    setAccountBusy(true)
    setAccountError(null)
    try {
      await medusa.auth.register("customer", "emailpass", {
        email: order.email,
        password,
      })
      setAccountDone(true)
    } catch (err) {
      console.error("[confirmation] register:", err)
      setAccountError(t("cart.toast.error"))
    } finally {
      setAccountBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--antique-gold)]" />
        <span className="sr-only">{t("confirmation.processing")}</span>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <p className="mb-4 text-[var(--antique-gold)]">{t("confirmation.error")}</p>
        <Button asChild className="bg-[var(--antique-gold)] text-[var(--matte-black)]">
          <Link href="/products">{t("confirmation.continue-shopping")}</Link>
        </Button>
      </div>
    )
  }

  const addr = order.shipping_address

  return (
    <div className="min-h-screen bg-[var(--matte-black)]">
      <div className="container mx-auto max-w-2xl px-4 py-12 sm:py-16">
        <div className="mb-8 text-center">
          <CheckCircle2 className="mx-auto mb-4 h-16 w-16 text-[var(--antique-gold)]" />
          <h1 className="text-3xl font-bold text-[var(--antique-gold)]">{t("confirmation.title")}</h1>
          <p className="mt-2 text-[var(--antique-gold)]/70">{t("confirmation.subtitle")}</p>
          {order.display_id != null && (
            <p className="mt-4 text-sm text-[var(--antique-gold)]/80">
              {t("confirmation.order-number")}:{" "}
              <span className="font-semibold font-numeric">#{order.display_id}</span>
            </p>
          )}
          <p className="mt-2 flex items-center justify-center gap-2 text-sm text-[var(--antique-gold)]/60">
            <Mail className="h-4 w-4" />
            {t("confirmation.email-sent")}
          </p>
        </div>

        <div className="mb-8 rounded-xl border border-[var(--antique-gold)]/20 bg-[var(--matte-black)]/60 p-6">
          <h2 className="mb-4 text-lg font-semibold text-[var(--antique-gold)]">
            {t("confirmation.summary")}
          </h2>
          <ul className="mb-4 space-y-3">
            {(order.items ?? []).map((item, i) => (
              <li key={i} className="flex justify-between text-sm">
                <span className="text-[var(--antique-gold)]/90">
                  {item.title} × {item.quantity}
                </span>
                <span className="font-numeric text-[var(--antique-gold)]">
                  {formatPrice((item.unit_price ?? 0) * (item.quantity ?? 1), order.currency_code)}
                </span>
              </li>
            ))}
          </ul>
          <div className="border-t border-[var(--antique-gold)]/15 pt-3 text-right">
            <span className="text-lg font-bold text-[var(--antique-gold)] font-numeric">
              {formatPrice(order.total, order.currency_code)}
            </span>
          </div>
        </div>

        {addr && (
          <div className="mb-8 rounded-xl border border-[var(--antique-gold)]/20 p-6">
            <h3 className="mb-2 flex items-center gap-2 font-semibold text-[var(--antique-gold)]">
              <MapPin className="h-4 w-4" />
              {t("confirmation.shipping-to")}
            </h3>
            <p className="text-sm text-[var(--antique-gold)]/80">
              {addr.first_name} {addr.last_name}
              <br />
              {addr.address_1}
              {addr.address_2 && <>, {addr.address_2}</>}
              <br />
              {[addr.postal_code, addr.city].filter(Boolean).join(" ")}
              <br />
              {addr.country_code?.toUpperCase()}
            </p>
          </div>
        )}

        {!accountDone && order.email && (
          <div className="mb-8 rounded-xl border border-[var(--antique-gold)]/15 bg-[var(--antique-gold)]/5 p-6">
            <h3 className="font-semibold text-[var(--antique-gold)]">
              {t("confirmation.create-account.title")}
            </h3>
            <p className="mt-1 text-sm text-[var(--antique-gold)]/70">
              {t("confirmation.create-account.hint")}
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <Label className="text-[var(--antique-gold)]/80">{t("confirmation.contact")}</Label>
                <p className="text-sm text-[var(--antique-gold)]">{order.email}</p>
              </div>
              <div>
                <Label htmlFor="password" className="text-[var(--antique-gold)]/80">
                  {t("confirmation.password")}
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 border-[var(--antique-gold)]/25 bg-white"
                />
              </div>
              {accountError && <p className="text-xs text-[#b3261e]">{accountError}</p>}
              <Button
                onClick={() => void handleCreateAccount()}
                disabled={accountBusy || password.length < 8}
                className="bg-[var(--antique-gold)] text-[var(--matte-black)]"
              >
                {accountBusy ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                {t("confirmation.create-account.cta")}
              </Button>
            </div>
          </div>
        )}

        {accountDone && (
          <p className="mb-8 text-center text-sm text-[var(--antique-gold)]">
            {t("confirmation.account-created")}
          </p>
        )}

        <Button
          asChild
          size="lg"
          className="w-full bg-[var(--antique-gold)] text-[var(--matte-black)] hover:bg-[var(--antique-gold)]/90"
        >
          <Link href="/products">{t("confirmation.continue-shopping")}</Link>
        </Button>
      </div>
    </div>
  )
}
