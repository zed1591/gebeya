import { supabase } from './supabase'

export interface Bundle {
  id: string
  name: string
  description?: string
  image_url?: string
  product_ids: string[]
  discount_type: 'percent' | 'fixed'
  discount_value: number
  active: boolean
  created_at: string
}

export async function listActiveBundles(): Promise<Bundle[]> {
  const { data } = await supabase
    .from('bundles')
    .select('*')
    .eq('active', true)
    .order('created_at', { ascending: false })
  return (data ?? []) as Bundle[]
}

export async function listAllBundles(): Promise<Bundle[]> {
  const { data } = await supabase
    .from('bundles')
    .select('*')
    .order('created_at', { ascending: false })
  return (data ?? []) as Bundle[]
}

export async function upsertBundle(b: Partial<Bundle> & { name: string; product_ids: string[] }): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from('bundles').upsert(b, { onConflict: 'id' })
  return { ok: !error, error: error?.message }
}

export async function deleteBundle(id: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from('bundles').delete().eq('id', id)
  return { ok: !error, error: error?.message }
}

/** Fetch the products referenced by a bundle, with their current prices. */
export async function getBundleProducts(productIds: string[]): Promise<any[]> {
  if (productIds.length === 0) return []
  const { data } = await supabase.from('products').select('*').in('id', productIds)
  return (data ?? []) as any[]
}

/** Compute the discounted total for a bundle given its products. */
export function bundleTotal(bundle: Bundle, products: any[]): { subtotal: number; total: number; savings: number } {
  const subtotal = products.reduce((s, p) => s + (p.price || 0), 0)
  let total = subtotal
  if (bundle.discount_type === 'percent') {
    total = subtotal * (1 - Math.min(100, bundle.discount_value) / 100)
  } else {
    total = Math.max(0, subtotal - bundle.discount_value)
  }
  return { subtotal, total: Math.round(total), savings: Math.round(subtotal - total) }
}
