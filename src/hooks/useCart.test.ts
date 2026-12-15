import { describe, it, expect, beforeEach } from 'vitest'
import { readGuestCartEntries, writeGuestCartEntries } from './useCart'

describe('guest cart storage helpers', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
        removeItem: (key: string) => store.delete(key),
      },
    })
  })

  it('persists valid guest cart entries and filters invalid records', () => {
    writeGuestCartEntries([
      { productId: 'prod-1', quantity: 2, variantLabel: 'Size: M', unitPrice: 950 },
      { productId: 'prod-2', quantity: 1 },
    ])

    expect(readGuestCartEntries()).toEqual([
      { productId: 'prod-1', quantity: 2, variantLabel: 'Size: M', unitPrice: 950 },
      { productId: 'prod-2', quantity: 1 },
    ])

    globalThis.localStorage.setItem(
      'gebeya_guest_cart_v1',
      JSON.stringify([
        { productId: 'prod-1', quantity: 3 },
        { productId: 'bad', quantity: 0 },
        { productId: 123, quantity: 2 },
      ]),
    )

    expect(readGuestCartEntries()).toEqual([{ productId: 'prod-1', quantity: 3 }])

    writeGuestCartEntries([])
    expect(readGuestCartEntries()).toEqual([])
  })
})
