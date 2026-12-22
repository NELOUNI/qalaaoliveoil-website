"use client"

import { Check } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import type { CheckoutStep } from "@/lib/checkout"
import { cn } from "@/lib/utils"

const STEPS: CheckoutStep[] = ["address", "delivery", "payment"]

const STEP_LABELS: Record<CheckoutStep, string> = {
  address: "checkout.step.contact",
  delivery: "checkout.step.delivery",
  payment: "checkout.step.payment",
}

interface CheckoutStepsProps {
  current: CheckoutStep
}

export function CheckoutSteps({ current }: CheckoutStepsProps) {
  const { t } = useLanguage()
  const currentIndex = STEPS.indexOf(current)

  return (
    <nav aria-label={t("checkout.title")} className="mb-8">
      <ol className="flex items-center justify-center gap-2 sm:gap-4">
        {STEPS.map((step, index) => {
          const done = index < currentIndex
          const active = index === currentIndex
          return (
            <li key={step} className="flex items-center gap-2 sm:gap-4">
              <div className="flex flex-col items-center gap-1.5 sm:flex-row">
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full border text-sm font-semibold transition-colors font-numeric",
                    done && "border-[var(--antique-gold)] bg-[var(--antique-gold)] text-[var(--matte-black)]",
                    active && !done && "border-[var(--antique-gold)] text-[var(--antique-gold)]",
                    !done && !active && "border-[var(--antique-gold)]/25 text-[var(--antique-gold)]/40",
                  )}
                >
                  {done ? <Check className="h-4 w-4" /> : index + 1}
                </span>
                <span
                  className={cn(
                    "hidden text-xs font-medium sm:block sm:text-sm",
                    active ? "text-[var(--antique-gold)]" : "text-[var(--antique-gold)]/50",
                  )}
                >
                  {t(STEP_LABELS[step])}
                </span>
              </div>
              {index < STEPS.length - 1 && (
                <div
                  className={cn(
                    "h-px w-6 sm:w-12",
                    index < currentIndex ? "bg-[var(--antique-gold)]" : "bg-[var(--antique-gold)]/20",
                  )}
                />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
