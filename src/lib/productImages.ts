import type { Product } from '../types/database'
import { resolveMarketplaceImageUrl } from './imageFallbacks'

export const MAX_PRODUCT_IMAGES = 8

/**
 * Produces a safe, ordered gallery while supporting products created before
 * `image_urls` was introduced.
 */
export function getProductImages(product: Pick<Product, 'image_url' | 'image_urls'>): string[] {
  const candidates = [...(product.image_urls || []), product.image_url || '']
  const seen = new Set<string>()

  return candidates.reduce<string[]>((images, value) => {
    const rawUrl = value.trim()
    if (!isProductImageUrl(rawUrl)) return images
    const imageUrl = resolveMarketplaceImageUrl(rawUrl)
    if (seen.has(imageUrl)) return images
    seen.add(imageUrl)
    images.push(imageUrl)
    return images
  }, []).slice(0, MAX_PRODUCT_IMAGES)
}

export function isProductImageUrl(value: string): boolean {
  if (/^\/images\/[a-zA-Z0-9._-]+$/.test(value)) {
    return true
  }
  try {
    const url = new URL(value)
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password
  } catch {
    return false
  }
}
