import { supabase } from './supabase'
import type { PaymentMethod, PaymentStatus } from './payments'

export function normalizeCheckoutPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (digits.startsWith('251') && digits.length === 12) return `+${digits}`
  if (digits.startsWith('0') && digits.length === 10) return digits
  if ((digits.startsWith('9') || digits.startsWith('7')) && digits.length === 9) return `0${digits}`
  return raw.trim().replace(/[\s\-().]/g, '')
}

export interface CheckoutInput {
  shippingAddress: string
  city: string
  phone: string
  paymentMethod: PaymentMethod
  couponCode?: string
}

export interface CheckoutResult {
  orderId: string
  total: number
  paymentStatus: PaymentStatus | 'cod'
  providerReference?: string
}

/** Create an order using the server-side transaction that verifies prices,
 * stock, coupons, and the authenticated user. No client-side write fallback. */
export async function createCheckoutOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Please sign in to complete your order.')

  const { data, error } = await supabase.rpc('create_checkout_order', {
    p_shipping_address: input.shippingAddress,
    p_city: input.city,
    p_phone: normalizeCheckoutPhone(input.phone),
    p_payment_method: input.paymentMethod,
    p_coupon_code: input.couponCode?.trim() || null,
  })

  if (error) throw new Error(error.message)
  if (!data || typeof data !== 'object') throw new Error('Order could not be created. Please try again.')
  const result = data as Record<string, unknown>
  if (typeof result.order_id !== 'string' || typeof result.total !== 'number') {
    throw new Error('The checkout service returned an invalid response.')
  }

  return {
    orderId: result.order_id,
    total: result.total,
    paymentStatus: (result.payment_status as CheckoutResult['paymentStatus']) ?? 'pending',
    providerReference: typeof result.provider_reference === 'string' ? result.provider_reference : undefined,
  }
}

/** Cancel a pending/failed unpaid order for the authenticated buyer and restore inventory. */
export async function cancelUnpaidOrder(orderId: string): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await supabase.rpc('cancel_unpaid_order', { p_order_id: orderId })
  if (error) {
    return { ok: false, error: error.message }
  }
  if (data !== 'ok') {
    return { ok: false, error: String(data || 'Could not cancel this order.') }
  }
  return { ok: true }
}
