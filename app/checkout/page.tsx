import { CheckoutFlow } from "@/components/checkout/checkout-flow"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Checkout | Qalaa",
  description: "Secure checkout for Qalaa olive oil.",
  robots: { index: false, follow: false },
}

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-[var(--matte-black)]">
      <div className="container mx-auto max-w-6xl px-4 py-8 sm:py-12">
        <CheckoutFlow />
      </div>
    </div>
  )
}
