import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './useAuth'
import type { WishlistItem, Product } from '../types/database'

interface WishlistContextType {
  items: (WishlistItem & { product: Product })[]
  loading: boolean
  addToWishlist: (productId: string) => Promise<void>
  removeFromWishlist: (itemId: string) => Promise<void>
  isInWishlist: (productId: string) => boolean
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined)

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<(WishlistItem & { product: Product })[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  useEffect(() => {
    if (user) {
      fetchWishlist()
    } else {
      setItems([])
      setLoading(false)
    }
  }, [user])

  const fetchWishlist = async () => {
    if (!user) return
    setLoading(true)
    const { data, error } = await supabase
      .from('wishlists')
      .select('*, product:products(*)')
      .eq('user_id', user.id)

    if (!error && data) {
      setItems(data as (WishlistItem & { product: Product })[])
    }
    setLoading(false)
  }

  const addToWishlist = async (productId: string) => {
    if (!user) return
    const { error } = await supabase
      .from('wishlists')
      .insert({ user_id: user.id, product_id: productId })

    if (!error) {
      await fetchWishlist()
    }
  }

  const removeFromWishlist = async (itemId: string) => {
    const { error } = await supabase.from('wishlists').delete().eq('id', itemId)
    if (!error) {
      setItems(prev => prev.filter(item => item.id !== itemId))
    }
  }

  const isInWishlist = (productId: string) => {
    return items.some(item => item.product_id === productId)
  }

  return (
    <WishlistContext.Provider value={{ items, loading, addToWishlist, removeFromWishlist, isInWishlist }}>
      {children}
    </WishlistContext.Provider>
  )
}

const defaultWishlistContext: WishlistContextType = {
  items: [],
  loading: false,
  addToWishlist: async () => {},
  removeFromWishlist: async () => {},
  isInWishlist: () => false
}

export function useWishlist() {
  const context = useContext(WishlistContext)
  return context ?? defaultWishlistContext
}

