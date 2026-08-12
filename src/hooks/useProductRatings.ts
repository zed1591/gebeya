import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export interface RatingInfo {
  avg: number
  count: number
}

export function useProductRatings(productIds: string[]) {
  const [ratings, setRatings] = useState<Map<string, RatingInfo> | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    if (!productIds.length) {
      setRatings(null)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)

    const fetchRatings = async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select('product_id, rating')
        .in('product_id', productIds)

      if (cancelled) return

      if (error) {
        setError(error)
        setRatings(null)
        setLoading(false)
        return
      }

      const totals = new Map<string, { sum: number; count: number }>()
      for (const row of (data as { product_id: string; rating: number }[]) || []) {
        if (!row.product_id) continue
        const cur = totals.get(row.product_id) || { sum: 0, count: 0 }
        cur.sum += row.rating
        cur.count += 1
        totals.set(row.product_id, cur)
      }

      const result = new Map<string, RatingInfo>()
      totals.forEach((v, k) => {
        result.set(k, { avg: v.sum / v.count, count: v.count })
      })
      setRatings(result)
      setLoading(false)
    }

    fetchRatings()
    return () => {
      cancelled = true
    }
  }, [productIds])

  return { ratings, loading, error }
}
