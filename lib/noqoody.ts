const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

export type NoqoodyConfirmResult = {
  paid: boolean
  status: string
  cart_id: string
}

export type NoqoodyReturnQuery = {
  sessionId: string
  reference: string
  status: string
  timestamp: string
  signature: string
}

/**
 * Asks Medusa to verify the signed Noqoody redirect and read the session.
 * The browser calls the same-origin /store proxy, so the API key stays off the page
 * and Railway CORS does not have to allow this origin.
 */
export async function confirmNoqoodyReturn(
  query: NoqoodyReturnQuery,
): Promise<NoqoodyConfirmResult> {
  const response = await fetch("/store/noqoody/confirm", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(PUBLISHABLE_KEY ? { "x-publishable-api-key": PUBLISHABLE_KEY } : {}),
    },
    body: JSON.stringify(query),
  })

  const payload = (await response.json().catch(() => ({}))) as Partial<NoqoodyConfirmResult> & {
    message?: string
  }

  if (!response.ok) {
    throw new Error(payload.message || "Noqoody payment confirmation failed")
  }

  return {
    paid: Boolean(payload.paid),
    status: payload.status || query.status,
    cart_id: payload.cart_id || "",
  }
}
