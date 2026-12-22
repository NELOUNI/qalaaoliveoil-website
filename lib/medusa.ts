import Medusa from "@medusajs/js-sdk"

const REMOTE_BACKEND =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  "https://tunevoo-store-production.up.railway.app"

/**
 * In the browser, call the same-origin `/store` proxy so a missing `www`
 * entry in Medusa STORE_CORS cannot empty the catalog or break the cart.
 * On the server, talk to Railway directly.
 */
function getBaseUrl() {
  if (typeof window !== "undefined") {
    return window.location.origin
  }
  return REMOTE_BACKEND
}

export const medusa = new Medusa({
  baseUrl: getBaseUrl(),
  publishableKey: process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
})
