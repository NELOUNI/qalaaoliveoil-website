"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ArrowLeft, Loader2 } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { useCart } from "@/components/cart/cart-provider"
import { CheckoutSteps } from "@/components/checkout/checkout-steps"
import { OrderSummary } from "@/components/checkout/order-summary"
import { AddressStep } from "@/components/checkout/address-step"
import { ShippingStep } from "@/components/checkout/shipping-step"
import { PaymentStep } from "@/components/checkout/payment-step"
import { SadadPaymentStep } from "@/components/checkout/sadad-payment-step"
import { NoqoodyPaymentStep } from "@/components/checkout/noqoody-payment-step"
import {
  addressFromCart,
  defaultAddressValues,
  stashOrderConfirmation,
  toMedusaAddress,
  toStoredOrderConfirmation,
  type AddressFormValues,
  type CheckoutStep,
  type StoredOrderConfirmation,
} from "@/lib/checkout"
import {
  completeCart,
  findNoqoodyProviderId,
  findSadadProviderId,
  findStripeProviderId,
  getNoqoodySessionData,
  getSadadSessionData,
  getStripeClientSecret,
  initiatePaymentSession,
  listPaymentProviders,
  listShippingOptions,
  retrieveCart,
  setShippingMethod,
  updateCart,
  type ShippingOption,
} from "@/lib/cart"
import {
  resolveCheckoutPaymentProvider,
  type CheckoutPaymentProvider,
} from "@/lib/payment-provider"
import { readCountryCookie } from "@/lib/geo"
import { medusa } from "@/lib/medusa"
import { resolveStoreRegion } from "@/lib/region"
import type { HttpTypes } from "@medusajs/types"
import { Button } from "@/components/ui/button"

export function CheckoutFlow() {
  const { t, language } = useLanguage()
  const router = useRouter()
  const { cart, setCart, resetCart, isLoading } = useCart()

  const [step, setStep] = useState<CheckoutStep>("address")
  const [busy, setBusy] = useState(false)
  const [countries, setCountries] = useState<HttpTypes.StoreRegionCountry[]>([])
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([])
  const [loadingShipping, setLoadingShipping] = useState(false)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [sadadSession, setSadadSession] = useState<Record<string, unknown> | null>(
    null
  )
  const [noqoodySession, setNoqoodySession] = useState<Record<string, unknown> | null>(
    null
  )
  const [paymentProvider, setPaymentProvider] =
    useState<CheckoutPaymentProvider>("stripe")
  const [loadingPayment, setLoadingPayment] = useState(false)

  useEffect(() => {
    medusa.store.region
      .list()
      .then((res) => {
        const regions = res.regions ?? []
        const cartRegion = cart?.region_id
          ? regions.find((r) => r.id === cart.region_id)
          : null
        const region =
          cartRegion ?? resolveStoreRegion(regions, readCountryCookie())
        setCountries(region?.countries ?? [])
      })
      .catch(console.error)
  }, [cart?.region_id])

  useEffect(() => {
    if (!isLoading && cart && (cart.items?.length ?? 0) === 0) {
      // empty cart — handled in render
    }
  }, [cart, isLoading])

  const loadShippingOptions = useCallback(async (cartId: string) => {
    setLoadingShipping(true)
    try {
      const opts = await listShippingOptions(cartId)
      setShippingOptions(opts)
    } catch (err) {
      console.error("[checkout] shipping options:", err)
      setShippingOptions([])
    } finally {
      setLoadingShipping(false)
    }
  }, [])

  const preparePayment = useCallback(async (currentCart: typeof cart) => {
    if (!currentCart?.id || !currentCart.region_id) return
    setLoadingPayment(true)
    setClientSecret(null)
    setSadadSession(null)
    setNoqoodySession(null)

    const providerChoice = resolveCheckoutPaymentProvider(currentCart)
    setPaymentProvider(providerChoice)

    try {
      const providers = await listPaymentProviders(currentCart.region_id)
      const providerId =
        providerChoice === "sadad"
          ? findSadadProviderId(providers)
          : providerChoice === "noqoody"
            ? findNoqoodyProviderId(providers)
            : findStripeProviderId(providers)

      if (!providerId) {
        toast.error(t("checkout.payment.unavailable"))
        return
      }

      if (providerChoice === "noqoody") {
        const phone = currentCart.shipping_address?.phone?.trim() ?? ""
        const email = currentCart.email?.trim() ?? ""
        const name = [
          currentCart.shipping_address?.first_name,
          currentCart.shipping_address?.last_name,
        ]
          .filter(Boolean)
          .join(" ")
          .trim()
        if (!email || !name || phone.replace(/\D/g, "").length < 8) {
          toast.error(t("checkout.payment.noqoody.phone-required"))
          return
        }
        await initiatePaymentSession(currentCart, providerId, {
          cart_id: currentCart.id,
          email,
          customer_name: name,
          customer_mobile: phone,
          language: language === "ar" ? "ar" : "en",
          return_origin: window.location.origin,
        })
      } else {
        await initiatePaymentSession(currentCart, providerId)
      }

      const refreshed = await retrieveCart()
      if (refreshed) {
        setCart(refreshed)
        if (providerChoice === "sadad") {
          setSadadSession(getSadadSessionData(refreshed))
        } else if (providerChoice === "noqoody") {
          setNoqoodySession(getNoqoodySessionData(refreshed))
        } else {
          setClientSecret(getStripeClientSecret(refreshed))
        }
      }
    } catch (err) {
      console.error("[checkout] payment session:", err)
      const message = err instanceof Error ? err.message : ""
      if (/mobile|phone/i.test(message)) {
        toast.error(t("checkout.payment.noqoody.phone-required"))
      } else {
        toast.error(t("cart.toast.error"))
      }
    } finally {
      setLoadingPayment(false)
    }
  }, [language, setCart, t])

  const handleAddressSubmit = async (values: AddressFormValues) => {
    setBusy(true)
    try {
      const updated = await updateCart({
        email: values.email,
        shipping_address: toMedusaAddress(values, "shipping"),
        billing_address: toMedusaAddress(values, "billing"),
      })
      setCart(updated)
      await loadShippingOptions(updated.id)
      setStep("delivery")
    } catch (err) {
      console.error("[checkout] address:", err)
      toast.error(t("cart.toast.error"))
    } finally {
      setBusy(false)
    }
  }

  const handleShippingSelect = async (optionId: string) => {
    setBusy(true)
    try {
      const updated = await setShippingMethod(optionId)
      setCart(updated)
      setStep("payment")
      await preparePayment(updated)
    } catch (err) {
      console.error("[checkout] shipping:", err)
      toast.error(t("cart.toast.error"))
    } finally {
      setBusy(false)
    }
  }

  const sendConfirmationEmail = async (order: StoredOrderConfirmation) => {
    try {
      await fetch("/api/orders/confirmation-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(order),
      })
    } catch (err) {
      console.error("[checkout] confirmation email:", err)
    }
  }

  const handlePaymentSuccess = async () => {
    if (!cart?.id) return
    setBusy(true)
    try {
      // Stripe may still be syncing with Medusa — retry briefly before giving up.
      let result = await completeCart(cart.id)
      for (let attempt = 0; attempt < 4 && result.type !== "order"; attempt++) {
        await new Promise((r) => setTimeout(r, 1500))
        result = await completeCart(cart.id)
      }
      if (result.type === "order" && result.order) {
        const order = result.order
        toast.success(t("confirmation.subtitle"))
        const stored: StoredOrderConfirmation = toStoredOrderConfirmation(order)
        stashOrderConfirmation(stored)
        void sendConfirmationEmail(stored)
        resetCart()
        router.push(`/checkout/confirmation/${order.id}`)
        return
      }
      console.error("[checkout] completeCart returned:", result.type, result)
      toast.error(t("checkout.payment.complete-failed"), { duration: 8000 })
    } catch (err) {
      console.error("[checkout] complete:", err)
      toast.error(t("checkout.payment.complete-failed"), { duration: 8000 })
    } finally {
      setBusy(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--antique-gold)]" />
      </div>
    )
  }

  if (!cart || (cart.items?.length ?? 0) === 0) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <p className="mb-4 text-lg text-[var(--antique-gold)]">{t("checkout.empty")}</p>
        <Button asChild className="bg-[var(--antique-gold)] text-[var(--matte-black)]">
          <Link href="/products">{t("checkout.empty.cta")}</Link>
        </Button>
      </div>
    )
  }

  const addressDefaults = {
    ...defaultAddressValues,
    ...addressFromCart(cart),
    country_code:
      addressFromCart(cart).country_code ||
      countries[0]?.iso_2 ||
      "",
  }

  const selectedShippingId = cart.shipping_methods?.[0]?.shipping_option_id

  return (
    <div>
      <Link
        href="/products"
        className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--antique-gold)]/70 transition-colors hover:text-[var(--antique-gold)]"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("checkout.back-to-shop")}
      </Link>

      <h1 className="mb-2 text-center text-3xl font-bold text-[var(--antique-gold)]">
        {t("checkout.title")}
      </h1>

      <CheckoutSteps current={step} />

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="rounded-xl border border-[var(--antique-gold)]/15 bg-[var(--matte-black)]/40 p-6 sm:p-8">
          {step === "address" && (
            <AddressStep
              defaultValues={addressDefaults}
              countries={countries}
              onSubmit={handleAddressSubmit}
              busy={busy}
              phoneRequired={resolveCheckoutPaymentProvider(cart) === "noqoody"}
            />
          )}
          {step === "delivery" && (
            <ShippingStep
              options={shippingOptions}
              loading={loadingShipping}
              selectedId={selectedShippingId}
              currency={cart.currency_code}
              onSelect={handleShippingSelect}
              onBack={() => setStep("address")}
              busy={busy}
            />
          )}
          {step === "payment" &&
            (paymentProvider === "sadad" ? (
              <SadadPaymentStep
                cart={cart}
                sessionData={sadadSession}
                loadingSession={loadingPayment}
                onBack={() => setStep("delivery")}
                onSuccess={handlePaymentSuccess}
              />
            ) : paymentProvider === "noqoody" ? (
              <NoqoodyPaymentStep
                cart={cart}
                sessionData={noqoodySession}
                loadingSession={loadingPayment}
                onBack={() => setStep("delivery")}
              />
            ) : (
              <PaymentStep
                cart={cart}
                clientSecret={clientSecret}
                loadingSecret={loadingPayment}
                onBack={() => setStep("delivery")}
                onSuccess={handlePaymentSuccess}
              />
            ))}
        </div>

        <OrderSummary cart={cart} />
      </div>

      {busy && step === "payment" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="rounded-lg bg-[var(--matte-black)] px-8 py-6 text-center shadow-xl">
            <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-[var(--antique-gold)]" />
            <p className="text-[var(--antique-gold)]">{t("checkout.placing-order")}</p>
          </div>
        </div>
      )}
    </div>
  )
}
