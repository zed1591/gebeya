import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './useAuth'
import type { CartItem, Product } from '../types/database'

export interface CartVariant {
  label?: string
  unitPrice?: number
}

interface CartContextType {
  items: (CartItem & { product: Product })[]
  loading: boolean
  addToCart: (productId: string, quantity?: number, variant?: CartVariant) => Promise<void>
  removeFromCart: (itemId: string) => Promise<void>
  updateQuantity: (itemId: string, quantity: number) => Promise<void>
  clearCart: () => Promise<void>
  total: number
  itemCount: number
}

const CartContext = createContext<CartContextType | undefined>(undefined)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<(CartItem & { product: Product })[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  useEffect(() => {
    if (user) {
      fetchCart()
    } else {
      setItems([])
      setLoading(false)
    }
  }, [user])

  const fetchCart = async () => {
    if (!user) return
    setLoading(true)
    const { data, error } = await supabase
      .from('cart_items')
      .select('*, product:products(*)')
      .eq('user_id', user.id)

    if (!error && data) {
      setItems(data as (CartItem & { product: Product })[])
    }
    setLoading(false)
  }

  const addToCart = async (productId: string, quantity = 1, variant?: CartVariant) => {
    if (!user) return

    const label = variant?.label ?? ''
    const existingItem = items.find(item => item.product_id === productId && (item.variant_label ?? '') === label)
    if (existingItem) {
      await updateQuantity(existingItem.id, existingItem.quantity + quantity)
    } else {
      const insert: Record<string, any> = { user_id: user.id, product_id: productId, quantity }
      if (label) insert.variant_label = label
      if (variant?.unitPrice != null) insert.unit_price = variant.unitPrice
      const { error } = await supabase.from('cart_items').insert(insert)
      if (!error) {
        await fetchCart()
      }
    }
  }

  const removeFromCart = async (itemId: string) => {
    if (!user) return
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
    if (!user) return
    if (quantity <= 0) {
      await removeFromCart(itemId)
      return
    }
    const { error } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('id', itemId)
      .eq('user_id', user.id)

    if (!error) {
      setItems(prev => prev.map(item =>
        item.id === itemId ? { ...item, quantity } : item
      ))
    }
  }

  const clearCart = async () => {
    if (!user) return
    const { error } = await supabase.from('cart_items').delete().eq('user_id', user.id)
    if (!error) {
      setItems([])
    }
  }

  const total = items.reduce((sum, item) => {
    const price = item.unit_price != null ? item.unit_price : (item.product?.price as number) || 0
    return sum + price * item.quantity
  }, 0)
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <CartContext.Provider value={{ items, loading, addToCart, removeFromCart, updateQuantity, clearCart, total, itemCount }}>
      {children}
    </CartContext.Provider>
  )
}

const defaultCartContext: CartContextType = {
  items: [],
  loading: false,
  addToCart: async () => {},
  removeFromCart: async () => {},
  updateQuantity: async () => {},
  clearCart: async () => {},
  total: 0,
  itemCount: 0
}

export function useCart() {
  const context = useContext(CartContext)
  return context ?? defaultCartContext
}

