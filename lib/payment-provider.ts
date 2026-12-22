import type { Cart } from "./cart"

export type CheckoutPaymentProvider = "stripe" | "sadad" | "noqoody"
export type PaymentProviderMode = "stripe" | "sadad" | "noqoody" | "auto"

const MODE = (process.env.NEXT_PUBLIC_PAYMENT_PROVIDER ||
  "auto") as PaymentProviderMode
const SADAD_ENABLED = process.env.NEXT_PUBLIC_SADAD_ENABLED === "true"
const NOQOODY_ENABLED = process.env.NEXT_PUBLIC_NOQOODY_ENABLED === "true"

export function getPaymentProviderMode(): PaymentProviderMode {
  if (MODE === "stripe" || MODE === "sadad" || MODE === "noqoody" || MODE === "auto") {
    return MODE
  }
  return "auto"
}

/**
 * Stripe stays the default. Noqoody is used when
 * NEXT_PUBLIC_PAYMENT_PROVIDER=noqoody, or when auto mode has
 * NEXT_PUBLIC_NOQOODY_ENABLED=true and the cart is QAR.
 */
export function resolveCheckoutPaymentProvider(
  cart: Pick<Cart, "currency_code"> | null | undefined
): CheckoutPaymentProvider {
  const mode = getPaymentProviderMode()
  if (mode === "stripe") return "stripe"
  if (mode === "sadad") return "sadad"
  if (mode === "noqoody") return "noqoody"

  const currency = cart?.currency_code?.toLowerCase()
  if (NOQOODY_ENABLED && currency === "qar") return "noqoody"
  if (SADAD_ENABLED && currency === "qar") return "sadad"

  return "stripe"
}

export function isSadadMockSession(
  data: Record<string, unknown> | null | undefined
): boolean {
  return Boolean(data?.mock)
}
