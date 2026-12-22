"use client"

import { useEffect, useState } from "react"
import { productImageFallback } from "@/lib/product-images"

type ProductImageProps = {
  src: string
  alt: string
  className?: string
  handle?: string | null
  fallback?: string
}

/** Renders a product image and swaps to a local fallback if the remote URL fails. */
export function ProductImage({
  src,
  alt,
  className,
  handle,
  fallback,
}: ProductImageProps) {
  const resolvedFallback =
    fallback || productImageFallback(handle) || "/Qalaa_LOGO_1-Gold.svg"
  const [currentSrc, setCurrentSrc] = useState(src)

  useEffect(() => {
    setCurrentSrc(src)
  }, [src])

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      onError={() => {
        if (currentSrc !== resolvedFallback) {
          setCurrentSrc(resolvedFallback)
        }
      }}
    />
  )
}
