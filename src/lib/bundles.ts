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
  try {
    const { data } = await supabase
      .from('bundles')
      .select('*')
      .eq('active', true)
      .order('created_at', { ascending: false })
    if (data && data.length > 0) {
      return data as Bundle[]
    }
  } catch (err) {
    console.warn('Error fetching bundles from database, checking fallback:', err)
  }

  // Fallback: If no bundles exist yet in the database, curate bundles from real products
  try {
    const { data: prods } = await supabase
      .from('products')
      .select('id, name, price')
      .gt('stock', 0)
      .limit(20)

    if (prods && prods.length >= 2) {
      const coffeeItems = prods.filter(p => /coffee|yirgacheffe|sidama|jebena|limmu|jimma/i.test(p.name)).map(p => p.id)
      const spiceItems = prods.filter(p => /berbere|spice|mitmita|honey|cardamom|shiro|teff/i.test(p.name)).map(p => p.id)

      const fallbackBundles: Bundle[] = []
      if (coffeeItems.length >= 2) {
        fallbackBundles.push({
          id: 'bundle-coffee-tradition',
          name: 'Traditional Coffee Ceremony Set',
          description: 'Specialty Ethiopian coffee paired with authentic brewing essentials at an exclusive discount.',
          product_ids: coffeeItems.slice(0, 3),
          discount_type: 'percent',
          discount_value: 15,
          active: true,
          created_at: new Date().toISOString()
        })
      }
      if (spiceItems.length >= 2) {
        fallbackBundles.push({
          id: 'bundle-spice-heritage',
          name: 'Highland Culinary & Spices Pack',
          description: 'Essential Ethiopian seasonings, sun-ripened Berbere, and organic highland white honey.',
          product_ids: spiceItems.slice(0, 3),
          discount_type: 'percent',
          discount_value: 12,
          active: true,
          created_at: new Date().toISOString()
        })
      }
      if (fallbackBundles.length === 0 && prods.length >= 2) {
        fallbackBundles.push({
          id: 'bundle-curated-favorites',
          name: 'MudayHub Curated Artisan Bundle',
          description: 'Handpicked authentic Ethiopian essentials bundled together with special promotional savings.',
          product_ids: prods.slice(0, 3).map(p => p.id),
          discount_type: 'percent',
          discount_value: 10,
          active: true,
          created_at: new Date().toISOString()
        })
      }
      return fallbackBundles
    }
  } catch {
    // ignore
  }

  return []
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
