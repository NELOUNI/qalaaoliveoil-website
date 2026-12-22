import { loadStripe, type Stripe } from "@stripe/stripe-js"

const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ""

let stripePromise: Promise<Stripe | null> | null = null

/**
 * Lazily loads Stripe.js using the publishable key. Returns null when the key
 * is not configured so the UI can show a graceful "payment not configured"
 * state instead of crashing.
 */
export function getStripe(): Promise<Stripe | null> | null {
  if (!PUBLISHABLE_KEY) return null
  if (!stripePromise) {
    stripePromise = loadStripe(PUBLISHABLE_KEY)
  }
  return stripePromise
}

export const isStripeConfigured = Boolean(PUBLISHABLE_KEY)

// Payment form uses neutral, high-trust styling (not brand gold accents).
// Gold on labels/Link banners reduced trust in user testing — keep checkout calm.
export const stripeAppearance = {
  theme: "stripe" as const,
  variables: {
    colorPrimary: "#1a1a1a",
    colorBackground: "#ffffff",
    colorText: "#1a1a1a",
    colorDanger: "#b3261e",
    fontFamily:
      '"Poppins", "Instrument Sans", ui-sans-serif, system-ui, -apple-system, sans-serif',
    borderRadius: "8px",
    spacingUnit: "4px",
  },
  rules: {
    ".Input": {
      border: "1px solid rgba(26,26,26,0.2)",
      boxShadow: "none",
      fontFamily:
        '"Poppins", "Instrument Sans", ui-sans-serif, system-ui, sans-serif',
    },
    ".Input:focus": {
      border: "1px solid #1a1a1a",
      boxShadow: "0 0 0 1px #1a1a1a",
    },
    ".Label": {
      fontWeight: "500",
      fontFamily:
        '"Poppins", "Instrument Sans", ui-sans-serif, system-ui, sans-serif',
    },
    ".Tab": {
      fontFamily:
        '"Poppins", "Instrument Sans", ui-sans-serif, system-ui, sans-serif',
    },
  },
}
