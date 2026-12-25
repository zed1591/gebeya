import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react'
import type { Product } from '../types/database'

const STORAGE_KEY = 'mudayhub_compare_items'
const MAX_COMPARE = 4

export interface CompareItem {
  id: string
  name: string
  price: number
  compare_at_price?: number | null
  stock: number
  image_url?: string | null
  categoryName?: string
  vendorName?: string
  ratingAvg?: number
  ratingCount?: number
}

interface CompareContextValue {
  items: CompareItem[]
  modalOpen: boolean
  setModalOpen: (open: boolean) => void
  toggleItem: (product: Product, rating?: { avg: number; count: number }) => 'added' | 'removed' | 'full'
  removeItem: (id: string) => void
  clearAll: () => void
  isCompared: (id: string) => boolean
}

const CompareContext = createContext<CompareContextValue | null>(null)

export function CompareProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CompareItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? (JSON.parse(raw) as CompareItem[]).slice(0, MAX_COMPARE) : []
    } catch {
      return []
    }
  })
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {}
  }, [items])

  const isCompared = useCallback((id: string) => items.some(i => i.id === id), [items])

  const toggleItem = useCallback((product: Product, rating?: { avg: number; count: number }): 'added' | 'removed' | 'full' => {
    if (items.some(i => i.id === product.id)) {
      setItems(prev => prev.filter(i => i.id !== product.id))
      return 'removed'
    }
    if (items.length >= MAX_COMPARE) {
      return 'full'
    }
    const next: CompareItem = {
      id: product.id,
      name: product.name,
      price: product.price,
      compare_at_price: product.compare_at_price,
      stock: product.stock,
      image_url: product.image_url,
      categoryName: product.category?.name,
      vendorName: product.vendor?.shop_name,
      ratingAvg: rating?.avg,
      ratingCount: rating?.count,
    }
    setItems(prev => [...prev, next])
    return 'added'
  }, [items])

  const removeItem = useCallback((id: string) => {
    setItems(prev => prev.filter(i => i.id !== id))
  }, [])

  const clearAll = useCallback(() => {
    setItems([])
    setModalOpen(false)
  }, [])

  return (
    <CompareContext.Provider value={{ items, modalOpen, setModalOpen, toggleItem, removeItem, clearAll, isCompared }}>
      {children}
    </CompareContext.Provider>
  )
}

export function useCompare() {
  const ctx = useContext(CompareContext)
  if (!ctx) throw new Error('useCompare must be used inside CompareProvider')
  return ctx
}
