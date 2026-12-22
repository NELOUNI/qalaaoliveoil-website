import { Suspense } from "react"
import type { Metadata } from "next"
import { Loader2 } from "lucide-react"
import { NoqoodyReturn } from "@/components/checkout/noqoody-return"

export const metadata: Metadata = {
  title: "Payment | Qalaa",
  robots: { index: false, follow: false },
}

export default function NoqoodyReturnPage() {
  return (
    <div className="min-h-screen bg-[var(--matte-black)]">
      <div className="container mx-auto max-w-lg px-4 py-16">
        <Suspense
          fallback={
            <div className="flex justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--antique-gold)]" />
            </div>
          }
        >
          <NoqoodyReturn />
        </Suspense>
      </div>
    </div>
  )
}
