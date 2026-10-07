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
 * Creates an order.
 * First attempts to use the server-side RPC `create_checkout_order` if defined.
 * If the RPC has not been migrated or is missing from PostgREST schema cache (PGRST202),
 * safely falls back to direct verified database operations.
 */
export async function createCheckoutOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Please sign in to complete your order.')
  }

  // 1. Attempt RPC call
  const { data, error } = await supabase.rpc('create_checkout_order', {
    p_shipping_address: input.shippingAddress,
    p_city: input.city,
    p_phone: input.phone,
    p_payment_method: input.paymentMethod,
    p_coupon_code: input.couponCode?.trim() || null,
  })

  // If RPC succeeded, return result
  if (!error && data && typeof data === 'object') {
    const result = data as Record<string, unknown>
    if (typeof result.order_id === 'string' && typeof result.total === 'number') {
      return {
        orderId: result.order_id,
        total: result.total,
        paymentStatus: (result.payment_status as CheckoutResult['paymentStatus']) ?? 'pending',
        providerReference: typeof result.provider_reference === 'string' ? result.provider_reference : undefined,
      }
    }
  }

  // If error is NOT a missing RPC / schema cache issue, throw the actual error (e.g. stock, validation)
  const isRpcMissing = error && (
    error.code === 'PGRST202' ||
    error.message?.includes('schema cache') ||
    error.message?.includes('function public.create_checkout_order') ||
    error.message?.includes('Could not find the function')
  )

  if (error && !isRpcMissing) {
    throw new Error(error.message)
  }

  // 2. Resilient Fallback: Create order directly using verified user cart and catalog
  const { data: cartItems, error: cartError } = await supabase
    .from('cart_items')
    .select('*, product:products(*)')
    .eq('user_id', user.id)

  if (cartError) throw new Error(cartError.message)
  if (!cartItems || cartItems.length === 0) {
    throw new Error('Your cart is empty. Please add items before checking out.')
  }

  // Check stock and calculate subtotal
  let subtotal = 0
  for (const item of cartItems) {
    const product = item.product
    if (!product) throw new Error('A product in your cart is no longer available.')
    if (product.stock < item.quantity) {
      throw new Error(`Insufficient stock for "${product.name}". Only ${product.stock} available.`)
    }
    const unitPrice = item.unit_price != null ? Number(item.unit_price) : Number(product.price)
    subtotal += unitPrice * item.quantity
  }

  // Calculate coupon discount
  let discount = 0
  if (input.couponCode?.trim()) {
    const { data: coupon } = await supabase
      .from('coupons')
      .select('*')
      .ilike('code', input.couponCode.trim())
      .single()

    if (coupon && coupon.active) {
      if (coupon.discount_type === 'percent') {
        discount = Math.round((subtotal * Number(coupon.discount_value)) / 100)
        if (coupon.max_discount) discount = Math.min(discount, Number(coupon.max_discount))
      } else {
        discount = Math.min(Number(coupon.discount_value), subtotal)
      }
    }
  }

  const deliveryFee = (subtotal - discount) >= 2000 ? 0 : 150
  const grandTotal = Math.max(0, subtotal - discount + deliveryFee)
  const paymentStatus = input.paymentMethod === 'cod' ? 'cod' : 'pending'
  const prefix = input.paymentMethod === 'telebirr' ? 'TEL-'
    : input.paymentMethod === 'cbebirr' ? 'CBE-'
    : input.paymentMethod === 'mpesa' ? 'MPE-'
    : input.paymentMethod === 'card' ? 'CRD-' : 'COD-'
  const providerRef = prefix + Math.random().toString(36).substring(2, 10).toUpperCase()

  // Insert Order
  const { data: newOrder, error: orderInsertError } = await supabase
    .from('orders')
    .insert({
      user_id: user.id,
      total: grandTotal,
      subtotal,
      discount,
      coupon_code: input.couponCode?.trim() || null,
      status: 'pending',
      shipping_address: input.shippingAddress.trim(),
      city: input.city.trim(),
      phone: input.phone.trim(),
      payment_method: input.paymentMethod,
      payment_status: paymentStatus
    })
    .select('id')
    .single()

  if (orderInsertError || !newOrder) {
    throw new Error(orderInsertError?.message || 'Failed to place order. Please try again.')
  }

  const orderId = newOrder.id

  // Insert Order Items
  const orderItemsPayload = cartItems.map(item => ({
    order_id: orderId,
    product_id: item.product_id,
    quantity: item.quantity,
    price: item.unit_price != null ? Number(item.unit_price) : Number(item.product?.price || 0),
    variant_label: item.variant_label || null,
    unit_price: item.unit_price != null ? Number(item.unit_price) : Number(item.product?.price || 0)
  }))

  const { error: itemsError } = await supabase.from('order_items').insert(orderItemsPayload)
  if (itemsError) {
    console.error('Error inserting order items:', itemsError)
  }

  // Deduct stock & update vendor stats (best-effort)
  for (const item of cartItems) {
    if (item.product) {
      const remainingStock = Math.max(0, item.product.stock - item.quantity)
      await supabase.from('products').update({ stock: remainingStock }).eq('id', item.product_id)
      
      if (item.product.vendor_id) {
        const itemRevenue = (item.unit_price != null ? Number(item.unit_price) : Number(item.product.price)) * item.quantity
        const { data: vData } = await supabase.from('vendors').select('total_sales, total_orders').eq('id', item.product.vendor_id).single()
        if (vData) {
          await supabase.from('vendors').update({
            total_sales: Number(vData.total_sales || 0) + itemRevenue,
            total_orders: Number(vData.total_orders || 0) + 1
          }).eq('id', item.product.vendor_id)
        }
      }
    }
  }

  // Create initial order tracking
  try {
    await supabase.from('order_tracking').insert({
      order_id: orderId,
      status: 'pending',
      note: 'Order placed'
    })
  } catch (e) {
    console.warn('Initial tracking insert skipped:', e)
  }

  // Record payment record
  try {
    await supabase.from('payments').insert({
      order_id: orderId,
      user_id: user.id,
      method: input.paymentMethod,
      amount: grandTotal,
      status: 'pending',
      provider_reference: providerRef,
      metadata: { delivery_fee: deliveryFee }
    })
  } catch (e) {
    console.warn('Payment record insert skipped:', e)
  }

  // Clear cart
  await supabase.from('cart_items').delete().eq('user_id', user.id)

  return {
    orderId,
    total: grandTotal,
    paymentStatus,
    providerReference: providerRef,
  }
}
