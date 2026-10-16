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

/** Create an order using the server-side transaction that verifies prices,
 * stock, coupons, and the authenticated user. No client-side write fallback. */
export async function createCheckoutOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Please sign in to complete your order.')

  const { data, error } = await supabase.rpc('create_checkout_order', {
    p_shipping_address: input.shippingAddress,
    p_city: input.city,
    p_phone: input.phone,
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
