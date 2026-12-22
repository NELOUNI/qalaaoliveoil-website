"use client"

import { Toaster as SonnerToaster } from "sonner"

export function Toaster() {
  return (
    <SonnerToaster
      position="top-center"
      toastOptions={{
        classNames: {
          toast:
            "!bg-[var(--soft-sand)] !text-[var(--antique-gold)] !border !border-[var(--antique-gold)]/20 !rounded-lg !shadow-lg",
          title: "!font-medium",
          description: "!text-[var(--antique-gold)]/80",
          actionButton: "!bg-[var(--antique-gold)] !text-[var(--matte-black)]",
          success: "!text-[var(--antique-gold)]",
          error: "!text-[#b3261e]",
        },
      }}
    />
  )
}
