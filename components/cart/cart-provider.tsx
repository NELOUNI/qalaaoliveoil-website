"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { toast } from "sonner"
import { useLanguage } from "@/components/language-provider"
import {
  addItem as apiAddItem,
  clearCartId,
  getCartItemCount,
  removeItem as apiRemoveItem,
  retrieveCart,
  updateItem as apiUpdateItem,
  type Cart,
} from "@/lib/cart"

interface CartContextValue {
  cart: Cart | null
  itemCount: number
  isLoading: boolean
  isMutating: boolean
  isDrawerOpen: boolean
  openDrawer: () => void
  closeDrawer: () => void
  addItem: (variantId: string, quantity?: number, label?: string) => Promise<void>
  updateItem: (lineId: string, quantity: number) => Promise<void>
  removeItem: (lineId: string) => Promise<void>
  refresh: () => Promise<void>
  setCart: (cart: Cart | null) => void
  resetCart: () => void
}

const CartContext = createContext<CartContextValue | undefined>(undefined)

export function CartProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage()
  const [cart, setCart] = useState<Cart | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isMutating, setIsMutating] = useState(false)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  const refresh = useCallback(async () => {
    const fresh = await retrieveCart()
    setCart(fresh)
  }, [])

  useEffect(() => {
    let active = true
    retrieveCart()
      .then((c) => active && setCart(c))
      .catch(() => active && setCart(null))
      .finally(() => active && setIsLoading(false))
    return () => {
      active = false
    }
  }, [])

  const openDrawer = useCallback(() => setIsDrawerOpen(true), [])
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), [])

  const addItem = useCallback(
    async (variantId: string, quantity = 1, label?: string) => {
      setIsMutating(true)
      try {
        const updated = await apiAddItem(variantId, quantity)
        setCart(updated)
        setIsDrawerOpen(true)
        toast.success(label ? `${label} ${t("cart.toast.added")}` : t("cart.toast.added"))
      } catch (err) {
        console.error("[cart] addItem failed:", err)
        toast.error(t("cart.toast.error"))
      } finally {
        setIsMutating(false)
      }
    },
    [t],
  )

  const updateItem = useCallback(
    async (lineId: string, quantity: number) => {
      setIsMutating(true)
      try {
        const updated = await apiUpdateItem(lineId, quantity)
        setCart(updated)
      } catch (err) {
        console.error("[cart] updateItem failed:", err)
        toast.error(t("cart.toast.error"))
      } finally {
        setIsMutating(false)
      }
    },
    [t],
  )

  const removeItem = useCallback(
    async (lineId: string) => {
      setIsMutating(true)
      try {
        const updated = await apiRemoveItem(lineId)
        setCart(updated)
        toast.success(t("cart.toast.removed"))
      } catch (err) {
        console.error("[cart] removeItem failed:", err)
        toast.error(t("cart.toast.error"))
      } finally {
        setIsMutating(false)
      }
    },
    [t],
  )

  const resetCart = useCallback(() => {
    clearCartId()
    setCart(null)
  }, [])

  const value: CartContextValue = {
    cart,
    itemCount: getCartItemCount(cart),
    isLoading,
    isMutating,
    isDrawerOpen,
    openDrawer,
    closeDrawer,
    addItem,
    updateItem,
    removeItem,
    refresh,
    setCart,
    resetCart,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (ctx === undefined) {
    throw new Error("useCart must be used within a CartProvider")
  }
  return ctx
}
