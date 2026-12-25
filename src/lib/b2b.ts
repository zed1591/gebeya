import { supabase } from './supabase'

export interface BulkTier {
  minQty: number
  maxQty: number | null
  discountPct: number
  unitPrice: number
  label: string
}

/** Calculates Alibaba-style wholesale tiered unit prices for a listing. */
export function getBulkPricingTiers(basePrice: number): BulkTier[] {
  const safeBase = Math.max(0, Number(basePrice) || 0)
  return [
    { minQty: 1, maxQty: 9, discountPct: 0, unitPrice: safeBase, label: '1 – 9 units' },
    { minQty: 10, maxQty: 49, discountPct: 8, unitPrice: Math.round(safeBase * 0.92), label: '10 – 49 units' },
    { minQty: 50, maxQty: null, discountPct: 15, unitPrice: Math.round(safeBase * 0.85), label: '50+ units' },
  ]
}

export function getUnitPriceForQty(basePrice: number, qty: number): number {
  const tiers = getBulkPricingTiers(basePrice)
  const matched = [...tiers].reverse().find(t => qty >= t.minQty)
  return matched ? matched.unitPrice : basePrice
}

export interface RfqPayload {
  productId: string
  productName: string
  vendorId?: string | null
  buyerName: string
  buyerContact: string
  quantity: number
  targetUnitPrice?: number | null
  notes?: string
  userId?: string | null
}

const LOCAL_RFQ_KEY = 'mudayhub_rfq_drafts'

/** Submits a Request for Quote (RFQ) to Supabase with graceful local persistence if migration isn't applied yet. */
export async function submitRfqRequest(payload: RfqPayload): Promise<{ ok: boolean; savedRemotely: boolean; error?: string }> {
  if (!payload.buyerName.trim() || !payload.buyerContact.trim() || payload.quantity < 1) {
    return { ok: false, savedRemotely: false, error: 'Please complete your name, contact info, and quantity.' }
  }

  const row = {
    product_id: payload.productId,
    product_name: payload.productName,
    vendor_id: payload.vendorId || null,
    user_id: payload.userId || null,
    buyer_name: payload.buyerName.trim(),
    buyer_contact: payload.buyerContact.trim(),
    quantity: Math.floor(payload.quantity),
    target_unit_price: payload.targetUnitPrice || null,
    notes: payload.notes?.trim() || null,
    status: 'pending',
  }

  try {
    const { error } = await supabase.from('rfq_requests').insert(row)
    if (!error) return { ok: true, savedRemotely: true }
  } catch {
    // Fallback below if table is not created yet
  }

  try {
    const existing = JSON.parse(localStorage.getItem(LOCAL_RFQ_KEY) || '[]')
    existing.unshift({ ...row, id: `local-${Date.now()}`, created_at: new Date().toISOString() })
    localStorage.setItem(LOCAL_RFQ_KEY, JSON.stringify(existing.slice(0, 20)))
  } catch {}

  return { ok: true, savedRemotely: false }
}

export interface ShippingZone {
  id: string
  label: string
  eta: string
  baseFeeEtb: number
  freeThresholdEtb: number | null
}

export const SHIPPING_ZONES: ShippingZone[] = [
  { id: 'addis-express', label: 'Addis Ababa (Express)', eta: '1 – 2 business days', baseFeeEtb: 150, freeThresholdEtb: 2000 },
  { id: 'pickup', label: 'Pickup Station', eta: 'Same / Next day', baseFeeEtb: 0, freeThresholdEtb: 0 },
  { id: 'regional', label: 'Regional Cities (ET)', eta: '3 – 5 business days', baseFeeEtb: 320, freeThresholdEtb: 5000 },
  { id: 'east-africa', label: 'East Africa Shipping', eta: '5 – 9 business days', baseFeeEtb: 1200, freeThresholdEtb: null },
  { id: 'international', label: 'International Courier', eta: '7 – 14 business days', baseFeeEtb: 2800, freeThresholdEtb: null },
]

export function estimateShippingFee(zoneId: string, subtotalEtb: number): { zone: ShippingZone; fee: number; isFree: boolean } {
  const zone = SHIPPING_ZONES.find(z => z.id === zoneId) || SHIPPING_ZONES[0]
  if (zone.freeThresholdEtb !== null && subtotalEtb >= zone.freeThresholdEtb) {
    return { zone, fee: 0, isFree: true }
  }
  return { zone, fee: zone.baseFeeEtb, isFree: zone.baseFeeEtb === 0 }
}
