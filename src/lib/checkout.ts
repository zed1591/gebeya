import { supabase } from './supabase'
import type { PaymentMethod, PaymentStatus } from './payments'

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

/**
 * Creates an order entirely inside a database transaction. Prices, discount,
 * stock and payment amount are derived from the signed-in user's cart, never
 * from values supplied by the browser.
 */
export async function createCheckoutOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const { data, error } = await supabase.rpc('create_checkout_order', {
    p_shipping_address: input.shippingAddress,
    p_city: input.city,
    p_phone: input.phone,
    p_payment_method: input.paymentMethod,
    p_coupon_code: input.couponCode?.trim() || null,
  })

  if (error) throw new Error(error.message)
  if (!data || typeof data !== 'object') {
    throw new Error('The order service returned an invalid response.')
  }

  const result = data as Record<string, unknown>
  if (typeof result.order_id !== 'string' || typeof result.total !== 'number') {
    throw new Error('The order service returned an incomplete response.')
  }

  return {
    orderId: result.order_id,
    total: result.total,
    paymentStatus: (result.payment_status as CheckoutResult['paymentStatus']) ?? 'pending',
    providerReference: typeof result.provider_reference === 'string' ? result.provider_reference : undefined,
  }
}
