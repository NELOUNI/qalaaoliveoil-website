import type { HttpTypes } from "@medusajs/types"

export type CheckoutStep = "address" | "delivery" | "payment"

export type AddressFormValues = {
  email: string
  first_name: string
  last_name: string
  company: string
  address_1: string
  address_2: string
  city: string
  postal_code: string
  province: string
  country_code: string
  phone: string
  billing_same: boolean
  billing_first_name: string
  billing_last_name: string
  billing_company: string
  billing_address_1: string
  billing_address_2: string
  billing_city: string
  billing_postal_code: string
  billing_province: string
  billing_country_code: string
  billing_phone: string
}

export const defaultAddressValues: AddressFormValues = {
  email: "",
  first_name: "",
  last_name: "",
  company: "",
  address_1: "",
  address_2: "",
  city: "",
  postal_code: "",
  province: "",
  country_code: "",
  phone: "",
  billing_same: true,
  billing_first_name: "",
  billing_last_name: "",
  billing_company: "",
  billing_address_1: "",
  billing_address_2: "",
  billing_city: "",
  billing_postal_code: "",
  billing_province: "",
  billing_country_code: "",
  billing_phone: "",
}

/** Qatar and the UAE do not use postal codes. Other shop countries still do. */
const COUNTRIES_WITHOUT_POSTAL_CODE = new Set(["ae", "qa"])

export function postalCodeRequired(countryCode?: string | null): boolean {
  const code = (countryCode || "").trim().toLowerCase()
  if (!code) return true
  return !COUNTRIES_WITHOUT_POSTAL_CODE.has(code)
}

export function addressFromCart(cart: HttpTypes.StoreCart | null): Partial<AddressFormValues> {
  const s = cart?.shipping_address
  const b = cart?.billing_address
  const billingSame =
    !b ||
    (s?.address_1 === b.address_1 &&
      s?.postal_code === b.postal_code &&
      s?.country_code === b.country_code)

  return {
    email: cart?.email || "",
    first_name: s?.first_name || "",
    last_name: s?.last_name || "",
    company: s?.company || "",
    address_1: s?.address_1 || "",
    address_2: s?.address_2 || "",
    city: s?.city || "",
    postal_code: s?.postal_code || "",
    province: s?.province || "",
    country_code: s?.country_code || cart?.region?.countries?.[0]?.iso_2 || "",
    phone: s?.phone || "",
    billing_same: billingSame,
    billing_first_name: b?.first_name || "",
    billing_last_name: b?.last_name || "",
    billing_company: b?.company || "",
    billing_address_1: b?.address_1 || "",
    billing_address_2: b?.address_2 || "",
    billing_city: b?.city || "",
    billing_postal_code: b?.postal_code || "",
    billing_province: b?.province || "",
    billing_country_code: b?.country_code || "",
    billing_phone: b?.phone || "",
  }
}

export function toMedusaAddress(
  values: AddressFormValues,
  kind: "shipping" | "billing",
): HttpTypes.StoreUpdateCart["shipping_address"] {
  if (kind === "shipping") {
    return {
      first_name: values.first_name,
      last_name: values.last_name,
      company: values.company || undefined,
      address_1: values.address_1,
      address_2: values.address_2 || undefined,
      city: values.city,
      postal_code: values.postal_code,
      province: values.province || undefined,
      country_code: values.country_code,
      phone: values.phone || undefined,
    }
  }
  if (values.billing_same) {
    return {
      first_name: values.first_name,
      last_name: values.last_name,
      company: values.company || undefined,
      address_1: values.address_1,
      address_2: values.address_2 || undefined,
      city: values.city,
      postal_code: values.postal_code,
      province: values.province || undefined,
      country_code: values.country_code,
      phone: values.phone || undefined,
    }
  }
  return {
    first_name: values.billing_first_name,
    last_name: values.billing_last_name,
    company: values.billing_company || undefined,
    address_1: values.billing_address_1,
    address_2: values.billing_address_2 || undefined,
    city: values.billing_city,
    postal_code: values.billing_postal_code,
    province: values.billing_province || undefined,
    country_code: values.billing_country_code,
    phone: values.billing_phone || undefined,
  }
}

export type StoredOrderConfirmation = {
  id: string
  display_id?: number
  email?: string
  currency_code?: string
  total?: number
  subtotal?: number
  shipping_total?: number
  tax_total?: number
  items?: Array<{
    title?: string
    quantity?: number
    unit_price?: number
    thumbnail?: string | null
  }>
  shipping_address?: HttpTypes.StoreCartAddress
}

export function toStoredOrderConfirmation(order: {
  id: string
  display_id?: number
  email?: string | null
  currency_code?: string
  total?: number
  subtotal?: number
  shipping_total?: number
  tax_total?: number
  items?: Array<{
    product_title?: string | null
    title?: string | null
    quantity?: number
    unit_price?: number
    thumbnail?: string | null
  }> | null
  shipping_address?: HttpTypes.StoreCartAddress | null
}): StoredOrderConfirmation {
  return {
    id: order.id,
    display_id: order.display_id,
    email: order.email ?? undefined,
    currency_code: order.currency_code,
    total: order.total,
    subtotal: order.subtotal,
    shipping_total: order.shipping_total,
    tax_total: order.tax_total,
    items: order.items?.map((item) => {
      const title = item.product_title || item.title || ""
      return {
        title: title || undefined,
        quantity: item.quantity,
        unit_price: item.unit_price,
        thumbnail: item.thumbnail,
      }
    }),
    shipping_address: order.shipping_address ?? undefined,
  }
}

const ORDER_STORAGE_KEY = "qalaa_last_order"

export function stashOrderConfirmation(order: StoredOrderConfirmation) {
  if (typeof sessionStorage === "undefined") return
  sessionStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(order))
}

export function readOrderConfirmation(id: string): StoredOrderConfirmation | null {
  if (typeof sessionStorage === "undefined") return null
  try {
    const raw = sessionStorage.getItem(ORDER_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredOrderConfirmation
    return parsed.id === id ? parsed : null
  } catch {
    return null
  }
}

export function clearOrderConfirmation() {
  if (typeof sessionStorage === "undefined") return
  sessionStorage.removeItem(ORDER_STORAGE_KEY)
}
