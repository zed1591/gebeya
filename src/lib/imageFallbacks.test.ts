import { describe, expect, it } from 'vitest'
import {
  BRANDED_SVG_FALLBACK,
  ELECTRONICS_IMAGE,
  ETHIOPIAN_COFFEE_IMAGE,
  ETHIOPIAN_DECOR_IMAGE,
  ETHIOPIAN_LEATHER_BAG_IMAGE,
  ETHIOPIAN_MUSIC_IMAGE,
  ETHIOPIAN_SPICES_IMAGE,
  INDUSTRIAL_TOOLS_IMAGE,
  getCategoryEmoji,
  getFallbackForHint,
  resolveMarketplaceImageUrl,
} from './imageFallbacks'
import { getProductImages, isProductImageUrl } from './productImages'

describe('image fallbacks & product image helpers', () => {
  it('replaces trademarked luxury bag URLs with unbranded leather bag image', () => {
    expect(
      resolveMarketplaceImageUrl('https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600')
    ).toBe(ETHIOPIAN_LEATHER_BAG_IMAGE)
    expect(
      resolveMarketplaceImageUrl('https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600')
    ).toBe(ETHIOPIAN_LEATHER_BAG_IMAGE)
  })

  it('replaces broken 404 or off-topic category URLs with verified images', () => {
    expect(
      resolveMarketplaceImageUrl('https://images.unsplash.com/photo-1596040033229-a9821ebd055f?w=400', 'Spices & Food')
    ).toBe(ETHIOPIAN_SPICES_IMAGE)
    expect(
      resolveMarketplaceImageUrl('https://images.unsplash.com/photo-1559056199-641a0ac8dc55?w=400', 'Coffee')
    ).toBe(ETHIOPIAN_COFFEE_IMAGE)
    expect(
      resolveMarketplaceImageUrl('https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=600', 'Berbere')
    ).toBe(ETHIOPIAN_SPICES_IMAGE)
    expect(
      resolveMarketplaceImageUrl('https://images.unsplash.com/photo-1511920170033-f8396924c348?w=600', 'Musical Instruments Washint Bamboo Flute')
    ).toBe(ETHIOPIAN_MUSIC_IMAGE)
    expect(
      resolveMarketplaceImageUrl('https://images.unsplash.com/photo-1511920170033-f8396924c348?w=600', 'Home Decor Embroidered Cushion')
    ).toBe(ETHIOPIAN_DECOR_IMAGE)
  })

  it('falls back by context hint and uses neutral branded SVG for unknown/general categories', () => {
    expect(resolveMarketplaceImageUrl('', 'Coffee')).toBe(ETHIOPIAN_COFFEE_IMAGE)
    expect(getFallbackForHint('Leather Goods')).toBe(ETHIOPIAN_LEATHER_BAG_IMAGE)
    expect(getFallbackForHint('Electronics & Gadgets')).toBe(ELECTRONICS_IMAGE)
    expect(getFallbackForHint('Manufacturing Tools')).toBe(INDUSTRIAL_TOOLS_IMAGE)
    expect(getFallbackForHint('Miscellaneous Goods')).toBe(BRANDED_SVG_FALLBACK)
    expect(getCategoryEmoji('Electronics')).toBe('💻')
    expect(getCategoryEmoji('Custom Category')).toBe('🛍️')
  })

  it('accepts local /images/* paths and deduplicates replaced product gallery URLs', () => {
    expect(isProductImageUrl('/images/ethiopian-leather-bag.jpg')).toBe(true)
    expect(isProductImageUrl('/images/../secret')).toBe(false)
    expect(
      getProductImages({
        image_url: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600',
        image_urls: ['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600'],
      })
    ).toEqual([ETHIOPIAN_LEATHER_BAG_IMAGE])
  })
})
