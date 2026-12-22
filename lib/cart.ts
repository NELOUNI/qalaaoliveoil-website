import { medusa } from "./medusa"
import { getRegionId } from "./region"
import type { HttpTypes } from "@medusajs/types"

export type Cart = HttpTypes.StoreCart
export type LineItem = HttpTypes.StoreCartLineItem
export type ShippingOption = HttpTypes.StoreCartShippingOption

const CART_COOKIE = "qalaa_cart_id"
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30 // 30 days

// Extra fields so the cart carries everything the UI needs (line item product
// info, addresses, shipping methods and the computed money totals).
const CART_FIELDS =
  "*items,*items.variant,*items.product,*items.product.images,*items.thumbnail,*shipping_methods,*shipping_address,*billing_address,*promotions,*region,*payment_collection,*payment_collection.payment_sessions"

/* ----------------------------- cookie helpers ---------------------------- */

export function getCartId(): string | null {
  if (typeof document === "undefined") return null
  const match = document.cookie.match(new RegExp(`(?:^|; )${CART_COOKIE}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

function setCartId(id: string) {
  if (typeof document === "undefined") return
  document.cookie = `${CART_COOKIE}=${encodeURIComponent(id)}; path=/; max-age=${COOKIE_MAX_AGE}; samesite=lax`
}

export function clearCartId() {
  if (typeof document === "undefined") return
  document.cookie = `${CART_COOKIE}=; path=/; max-age=0; samesite=lax`
}

/* ------------------------------ cart lifecycle --------------------------- */

/** Returns the existing cart for the stored cookie id, or null. */
export async function retrieveCart(): Promise<Cart | null> {
  const id = getCartId()
  if (!id) return null
  try {
    const { cart } = await medusa.store.cart.retrieve(id, { fields: CART_FIELDS })
    // A completed cart should no longer be used for shopping.
    if (!cart || (cart as { completed_at?: string }).completed_at) {
      clearCartId()
      return null
    }
    return (await ensureCartRegion(cart)) ?? null
  } catch {
    // Stale / invalid cart id — drop it and start fresh next time.
    clearCartId()
    return null
  }
}

/** Drops the cookie when the stored cart belongs to a different region than geo/env. */
async function ensureCartRegion(cart: Cart): Promise<Cart | null> {
  const region_id = await getRegionId()
  if (!region_id || !cart.region_id || cart.region_id === region_id) {
    return cart
  }
  clearCartId()
  return null
}

/** Returns the active cart, creating one scoped to the current region if needed. */
export async function getOrCreateCart(): Promise<Cart> {
  const existing = await retrieveCart()
  if (existing) {
    const valid = await ensureCartRegion(existing)
    if (valid) return valid
  }

  const region_id = await getRegionId()
  const { cart } = await medusa.store.cart.create(
    region_id ? { region_id } : {},
    { fields: CART_FIELDS },
  )
  setCartId(cart.id)
  return cart
}

/* ------------------------------- line items ------------------------------ */

export async function addItem(variantId: string, quantity = 1): Promise<Cart> {
  const cart = await getOrCreateCart()
  const { cart: updated } = await medusa.store.cart.createLineItem(
    cart.id,
    { variant_id: variantId, quantity },
    { fields: CART_FIELDS },
  )
  return updated
}

export async function updateItem(lineId: string, quantity: number): Promise<Cart> {
  const id = getCartId()
  if (!id) throw new Error("No active cart")
  if (quantity <= 0) return removeItem(lineId)
  const { cart } = await medusa.store.cart.updateLineItem(
    id,
    lineId,
    { quantity },
    { fields: CART_FIELDS },
  )
  return cart
}

export async function removeItem(lineId: string): Promise<Cart> {
  const id = getCartId()
  if (!id) throw new Error("No active cart")
  await medusa.store.cart.deleteLineItem(id, lineId)
  // deleteLineItem returns the parent shell; re-retrieve for fresh totals.
  return (await retrieveCart()) as Cart
}

/* ----------------------------- checkout steps ---------------------------- */

export async function updateCart(body: HttpTypes.StoreUpdateCart): Promise<Cart> {
  const id = getCartId()
  if (!id) throw new Error("No active cart")
  const { cart } = await medusa.store.cart.update(id, body, { fields: CART_FIELDS })
  return cart
}

export async function listShippingOptions(cartId: string): Promise<ShippingOption[]> {
  const { shipping_options } = await medusa.store.fulfillment.listCartOptions({
    cart_id: cartId,
  })
  return shipping_options ?? []
}

export async function setShippingMethod(optionId: string): Promise<Cart> {
  const id = getCartId()
  if (!id) throw new Error("No active cart")
  const { cart } = await medusa.store.cart.addShippingMethod(
    id,
    { option_id: optionId },
    { fields: CART_FIELDS },
  )
  return cart
}

export async function listPaymentProviders(regionId: string) {
  const { payment_providers } = await medusa.store.payment.listPaymentProviders({
    region_id: regionId,
  })
  return payment_providers ?? []
}

/** Creates (or returns) the payment collection + a session for `providerId`. */
export async function initiatePaymentSession(
  cart: Cart,
  providerId: string,
  data?: Record<string, unknown>,
) {
  return medusa.store.payment.initiatePaymentSession(cart, {
    provider_id: providerId,
    ...(data ? { data } : {}),
  } as Parameters<typeof medusa.store.payment.initiatePaymentSession>[1])
}

export async function completeCart(cartId: string) {
  return medusa.store.cart.complete(cartId, { fields: "*items,*shipping_address" })
}

/* -------------------------------- helpers -------------------------------- */

export function getCartItemCount(cart: Cart | null): number {
  if (!cart?.items) return 0
  return cart.items.reduce((sum, item) => sum + (item.quantity ?? 0), 0)
}

/** Extracts the Stripe PaymentIntent client secret from the cart's payment sessions. */
export function getStripeClientSecret(cart: Cart | null): string | null {
  const sessions = cart?.payment_collection?.payment_sessions
  if (!sessions?.length) return null
  const stripeSession = sessions.find((s) => s.provider_id?.includes("stripe"))
  const data = stripeSession?.data as { client_secret?: string } | undefined
  return data?.client_secret ?? null
}

/** Finds the Stripe payment provider id for the cart's region (e.g. pp_stripe_stripe). */
export function findStripeProviderId(
  providers: { id: string }[],
): string | null {
  const stripe = providers.find((p) => p.id.includes("stripe"))
  return stripe?.id ?? null
}

/** Finds the Sadad payment provider id for the cart's region (e.g. pp_sadad_sadad). */
export function findSadadProviderId(
  providers: { id: string }[],
): string | null {
  const sadad = providers.find((p) => p.id.includes("sadad"))
  return sadad?.id ?? null
}

/** Reads Sadad embedded session data from the cart payment collection. */
export function getSadadSessionData(
  cart: Cart | null
): Record<string, unknown> | null {
  const sessions = cart?.payment_collection?.payment_sessions
  if (!sessions?.length) return null
  const sadadSession = sessions.find((s) => s.provider_id?.includes("sadad"))
  return (sadadSession?.data as Record<string, unknown> | undefined) ?? null
}

/** Finds the Noqoody payment provider id (pp_noqoody_noqoody). */
export function findNoqoodyProviderId(
  providers: { id: string }[],
): string | null {
  const noqoody = providers.find((p) => p.id.includes("noqoody"))
  return noqoody?.id ?? null
}

/** Reads the Noqoody checkout session from the cart payment collection. */
export function getNoqoodySessionData(
  cart: Cart | null,
): Record<string, unknown> | null {
  const sessions = cart?.payment_collection?.payment_sessions
  if (!sessions?.length) return null
  const noqoodySession = sessions.find((s) => s.provider_id?.includes("noqoody"))
  return (noqoodySession?.data as Record<string, unknown> | undefined) ?? null
}
