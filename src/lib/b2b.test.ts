import { describe, expect, it } from 'vitest'
import { getBulkPricingTiers, getUnitPriceForQty, estimateShippingFee } from './b2b'
import { parseProductCsv } from './csvCatalog'

describe('B2B tiered pricing & shipping estimator', () => {
  it('computes 0%, 8%, and 15% bulk tiers accurately', () => {
    const tiers = getBulkPricingTiers(1000)
    expect(tiers).toHaveLength(3)
    expect(tiers[0].unitPrice).toBe(1000)
    expect(tiers[1].unitPrice).toBe(920)
    expect(tiers[2].unitPrice).toBe(850)
    expect(getUnitPriceForQty(1000, 1)).toBe(1000)
    expect(getUnitPriceForQty(1000, 15)).toBe(920)
    expect(getUnitPriceForQty(1000, 60)).toBe(850)
  })

  it('applies free shipping threshold for Addis Express and free pickup station', () => {
    expect(estimateShippingFee('addis-express', 1000).fee).toBe(150)
    expect(estimateShippingFee('addis-express', 2500).isFree).toBe(true)
    expect(estimateShippingFee('pickup', 100).fee).toBe(0)
    expect(estimateShippingFee('international', 10000).fee).toBe(2800)
  })
})

describe('CSV bulk catalog parser', () => {
  it('parses valid rows and flags invalid rows with clear errors', () => {
    const csv = [
      'name,price,stock,category,description,image_url',
      '"USB-C Hub",1500,20,"Electronics","7-in-1 adapter","/images/hub.jpg"',
      '"",500,5,"Tools","Missing title",""',
      '"Bad Price",-10,3,"Tools","Negative",""',
    ].join('\n')
    const rows = parseProductCsv(csv)
    expect(rows).toHaveLength(3)
    expect(rows[0].valid).toBe(true)
    expect(rows[0].price).toBe(1500)
    expect(rows[1].valid).toBe(false)
    expect(rows[1].error).toBe('Missing name')
    expect(rows[2].valid).toBe(false)
    expect(rows[2].error).toBe('Invalid price')
  })
})
