const MEDUSA_BACKEND =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL?.replace(/\/$/, "") || ""
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

export type SadadSessionData = {
  session_id?: string
  ref_number?: string
  mock?: boolean
  sandbox?: boolean
}

export const SADAD_EMBEDDED_SCRIPT =
  process.env.NEXT_PUBLIC_SADAD_SCRIPT_URL ||
  "https://sadadpay.net/embedded/card/card-process.min.js"

/** Server-side confirmation after Sadad widget success (or mock pay button). */
export async function confirmSadadPayment(
  cartId: string,
  invoiceId?: string
): Promise<{ success: boolean; invoice_id: string }> {
  const response = await fetch(`${MEDUSA_BACKEND}/store/carts/${cartId}/sadad/confirm`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(PUBLISHABLE_KEY ? { "x-publishable-api-key": PUBLISHABLE_KEY } : {}),
    },
    body: JSON.stringify(invoiceId ? { invoice_id: invoiceId } : {}),
  })

  const payload = (await response.json().catch(() => ({}))) as {
    message?: string
    invoice_id?: string
    success?: boolean
  }

  if (!response.ok) {
    throw new Error(payload.message || "Sadad payment confirmation failed")
  }

  return {
    success: Boolean(payload.success),
    invoice_id: payload.invoice_id || invoiceId || "",
  }
}
