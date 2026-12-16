import { describe, expect, it } from 'vitest'
import { getCategoryPath, toCategorySlug, translateCategoryName } from './i18n'
import { getSiteOrigin } from './appUrl'

describe('storefront route & i18n helpers', () => {
  it('builds consistent URL slugs across Home, Categories, and Footer', () => {
    expect(toCategorySlug('Traditional Clothing')).toBe('traditional-clothing')
    expect(toCategorySlug('Spices & Food')).toBe('spices-food')
    expect(getCategoryPath('Spices & Food')).toBe('/categories/spices-food')
    expect(getCategoryPath('')).toBe('/products')
  })

  it('translates category names across English, Amharic, and Oromo', () => {
    expect(translateCategoryName('Coffee', 'en')).toBe('Coffee')
    expect(translateCategoryName('Coffee', 'am')).toBe('የኢትዮጵያ ቡና')
    expect(translateCategoryName('Coffee', 'om')).toBe('Buna Itiyoophiyaa')
  })

  it('resolves site origin from environment or falls back cleanly', () => {
    const origin = getSiteOrigin()
    expect(origin.startsWith('http://') || origin.startsWith('https://')).toBe(true)
    expect(origin.endsWith('/')).toBe(false)
  })
})
