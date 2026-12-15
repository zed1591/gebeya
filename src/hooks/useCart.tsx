import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './useAuth'
import type { CartItem, Product } from '../types/database'

export interface CartVariant {
  label?: string
  unitPrice?: number
}

interface GuestCartEntry {
  productId: string
  quantity: number
  variantLabel?: string
  unitPrice?: number
}

const GUEST_CART_STORAGE_KEY = 'gebeya_guest_cart_v1'

export function readGuestCartEntries(): GuestCartEntry[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (entry): entry is GuestCartEntry =>
        Boolean(entry) &&
        typeof entry.productId === 'string' &&
        Number.isInteger(entry.quantity) &&
        entry.quantity >= 1 &&
        entry.quantity <= 100,
    )
  } catch {
    return []
  }
}

export function writeGuestCartEntries(entries: GuestCartEntry[]): void {
  try {
    if (entries.length === 0) {
      localStorage.removeItem(GUEST_CART_STORAGE_KEY)
    } else {
      localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(entries))
    }
  } catch {
    // Ignore storage unavailability in private browsing modes.
  }
}

interface CartContextType {
  items: (CartItem & { product: Product })[]
  loading: boolean
  addToCart: (productId: string, quantity?: number, variant?: CartVariant) => Promise<boolean>
  removeFromCart: (itemId: string) => Promise<void>
  updateQuantity: (itemId: string, quantity: number) => Promise<void>
  clearCart: () => Promise<void>
  refreshCart: () => Promise<void>
  total: number
  itemCount: number
}

const CartContext = createContext<CartContextType | undefined>(undefined)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<(CartItem & { product: Product })[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  const loadGuestCart = useCallback(async () => {
    setLoading(true)
    const entries = readGuestCartEntries()
    if (entries.length === 0) {
      setItems([])
      setLoading(false)
      return
    }
    const productIds = Array.from(new Set(entries.map(e => e.productId)))
    const { data: products } = await supabase
      .from('products')
      .select('*')
      .in('id', productIds)

    const productMap = new Map<string, Product>()
    for (const p of (products ?? []) as Product[]) {
      productMap.set(p.id, p)
    }

    const hydrated: (CartItem & { product: Product })[] = []
    for (const entry of entries) {
      const product = productMap.get(entry.productId)
      if (!product) continue
      const label = entry.variantLabel ?? ''
      hydrated.push({
        id: `guest:${entry.productId}:${label}`,
        user_id: 'guest',
        product_id: entry.productId,
        quantity: entry.quantity,
        variant_label: label || undefined,
        unit_price: entry.unitPrice ?? product.price,
        created_at: new Date().toISOString(),
        product,
      })
    }
    setItems(hydrated)
    setLoading(false)
  }, [])

  const fetchCart = useCallback(async () => {
    if (!user) {
      await loadGuestCart()
      return
    }
    setLoading(true)
    const { data, error } = await supabase
      .from('cart_items')
      .select('*, product:products(*)')
      .eq('user_id', user.id)

    if (!error && data) {
      setItems(data as (CartItem & { product: Product })[])
    }
    setLoading(false)
  }, [loadGuestCart, user])

  useEffect(() => {
    const syncAndLoad = async () => {
      if (!user) {
        await loadGuestCart()
        return
      }
      const guestEntries = readGuestCartEntries()
      if (guestEntries.length > 0) {
        const { data: existingRows } = await supabase
          .from('cart_items')
          .select('id, product_id, quantity, variant_label')
          .eq('user_id', user.id)

        for (const entry of guestEntries) {
          const label = entry.variantLabel ?? ''
          const match = (existingRows ?? []).find(
            row => row.product_id === entry.productId && (row.variant_label ?? '') === label,
          )
          if (match) {
            await supabase
              .from('cart_items')
              .update({ quantity: Math.min(100, match.quantity + entry.quantity) })
              .eq('id', match.id)
              .eq('user_id', user.id)
          } else {
            const insert: Record<string, unknown> = {
              user_id: user.id,
              product_id: entry.productId,
              quantity: entry.quantity,
            }
            if (label) insert.variant_label = label
            if (entry.unitPrice != null) insert.unit_price = entry.unitPrice
            await supabase.from('cart_items').insert(insert)
          }
        }
        writeGuestCartEntries([])
      }
      await fetchCart()
    }
    void syncAndLoad()
  }, [fetchCart, loadGuestCart, user])

  const addToCart = async (productId: string, quantity = 1, variant?: CartVariant): Promise<boolean> => {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) return false
    const label = variant?.label ?? ''

    if (!user) {
      const entries = readGuestCartEntries()
      const idx = entries.findIndex(e => e.productId === productId && (e.variantLabel ?? '') === label)
      if (idx >= 0) {
        entries[idx] = {
          ...entries[idx],
          quantity: Math.min(100, entries[idx].quantity + quantity),
          ...(variant?.unitPrice != null ? { unitPrice: variant.unitPrice } : {}),
        }
      } else {
        entries.push({
          productId,
          quantity,
          ...(label ? { variantLabel: label } : {}),
          ...(variant?.unitPrice != null ? { unitPrice: variant.unitPrice } : {}),
        })
      }
      writeGuestCartEntries(entries)
      await loadGuestCart()
      return true
    }

    const existingItem = items.find(item => item.product_id === productId && (item.variant_label ?? '') === label)
    if (existingItem) {
      const nextQty = Math.min(100, existingItem.quantity + quantity)
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: nextQty })
        .eq('id', existingItem.id)
        .eq('user_id', user.id)
      if (error) return false
      setItems(prev => prev.map(item => (item.id === existingItem.id ? { ...item, quantity: nextQty } : item)))
      return true
    }

    const insert: Record<string, unknown> = { user_id: user.id, product_id: productId, quantity }
    if (label) insert.variant_label = label
    if (variant?.unitPrice != null) insert.unit_price = variant.unitPrice
    const { error } = await supabase.from('cart_items').insert(insert)
    if (!error) {
      await fetchCart()
      return true
    }
    return false
  }

  const removeFromCart = async (itemId: string) => {
    if (!user) {
      const entries = readGuestCartEntries().filter(
        entry => `guest:${entry.productId}:${entry.variantLabel ?? ''}` !== itemId,
      )
      writeGuestCartEntries(entries)
      setItems(prev => prev.filter(item => item.id !== itemId))
      return
    }
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', itemId)
      .eq('user_id', user.id)
    if (!error) {
      setItems(prev => prev.filter(item => item.id !== itemId))
    }
  }

  const updateQuantity = async (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      await removeFromCart(itemId)
      return
    }
    const clamped = Math.min(100, quantity)
    if (!user) {
      const entries = readGuestCartEntries().map(entry =>
        `guest:${entry.productId}:${entry.variantLabel ?? ''}` === itemId
          ? { ...entry, quantity: clamped }
          : entry,
      )
      writeGuestCartEntries(entries)
      setItems(prev => prev.map(item => (item.id === itemId ? { ...item, quantity: clamped } : item)))
      return
    }
    const { error } = await supabase
      .from('cart_items')
      .update({ quantity: clamped })
      .eq('id', itemId)
      .eq('user_id', user.id)

    if (!error) {
      setItems(prev => prev.map(item => (item.id === itemId ? { ...item, quantity: clamped } : item)))
    }
  }

  const clearCart = async () => {
    if (!user) {
      writeGuestCartEntries([])
      setItems([])
      return
    }
    const { error } = await supabase.from('cart_items').delete().eq('user_id', user.id)
    if (!error) {
      setItems([])
    }
  }

  // Prefer live product price when no variant delta was applied so stale cart rows cannot drift.
  const total = items.reduce((sum, item) => {
    const hasVariant = Boolean(item.variant_label)
    const price = hasVariant && item.unit_price != null
      ? item.unit_price
      : (item.product?.price as number) || 0
    return sum + price * item.quantity
  }, 0)
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <CartContext.Provider
      value={{ items, loading, addToCart, removeFromCart, updateQuantity, clearCart, refreshCart: fetchCart, total, itemCount }}
    >
      {children}
    </CartContext.Provider>
  )
}

const defaultCartContext: CartContextType = {
  items: [],
  loading: false,
  addToCart: async () => false,
  removeFromCart: async () => {},
  updateQuantity: async () => {},
  clearCart: async () => {},
  refreshCart: async () => {},
  total: 0,
  itemCount: 0,
}

export function useCart() {
  const context = useContext(CartContext)
  return context ?? defaultCartContext
}
