import { supabase } from './supabase'

export type PaymentMethod = 'telebirr' | 'cbebirr' | 'mpesa' | 'cod' | 'card'
export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'refunded' | 'cancelled'

export interface PaymentInit {
  orderId: string
  method: PaymentMethod
  amount: number
  customerPhone?: string
  customerEmail?: string
  vendorName?: string
}

export interface PaymentResult {
  ok: boolean
  status: PaymentStatus
  providerReference?: string
  instructions?: string
  error?: string
}

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  telebirr: 'Telebirr',
  cbebirr: 'CBE Birr',
  mpesa: 'M-PESA',
  cod: 'Cash on Delivery',
  card: 'Card',
}

const PROVIDER_DETAILS: Record<Exclude<PaymentMethod, 'cod' | 'card'>, { shortCode: string; note: string }> = {
  telebirr: { shortCode: '5515', note: 'Open your Telebirr app, dial *127#, or call 5515 to complete payment.' },
  cbebirr: { shortCode: '847', note: 'Open the CBE Birr app and pay using short code 847.' },
  mpesa: { shortCode: '8060', note: 'Dial *8060# or use the M-PESA app to complete payment.' },
}

/** Sandbox vs live mode. Live requires provider credentials via the process-payment edge function. */
export function paymentMode(): 'sandbox' | 'live' {
  return import.meta.env.VITE_PAYMENT_MODE === 'live' ? 'live' : 'sandbox'
}

export function getPaymentInstructions(method: PaymentMethod, reference: string): string {
  if (method === 'cod') return 'Please have cash ready upon delivery.'
  if (method === 'card') return 'Your card payment is being processed.'
  const p = PROVIDER_DETAILS[method]
  return `${p.note} Payment reference: ${reference}.`
}

export function generateProviderReference(method: PaymentMethod): string {
  const code = method === 'telebirr' ? 'TEL' : method === 'cbebirr' ? 'CBE' : 'MPE'
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase()
  return `${code}-${Date.now().toString().slice(-8)}-${rand}`
}

/**
 * Create a pending payment record for an order.
 * Also appends a tracking note so customers/admins see the payment event.
 */
export async function createPaymentRecord(init: PaymentInit): Promise<PaymentResult> {
  const reference = generateProviderReference(init.method)

  const { error } = await supabase.rpc('record_payment', {
    p_order_id: init.orderId,
    p_method: init.method,
    p_amount: init.amount,
    p_status: init.method === 'cod' ? 'completed' : 'pending',
    p_provider_ref: init.method === 'cod' ? 'cod' : reference,
    p_metadata: { customer_phone: init.customerPhone ?? null, vendor_name: init.vendorName ?? null },
  })

  if (error) {
    return { ok: false, status: 'pending', error: error.message }
  }

  await supabase.from('order_tracking').insert({
    order_id: init.orderId,
    status: init.method === 'cod' ? 'confirmed' : 'pending',
    note: init.method === 'cod'
      ? 'Payment method: Cash on Delivery'
      : `Payment initiated via ${PAYMENT_LABELS[init.method]}. Reference: ${reference}`,
  })

  return {
    ok: true,
    status: init.method === 'cod' ? 'completed' : 'pending',
    providerReference: reference,
    instructions: getPaymentInstructions(init.method, reference),
  }
}

/** Mark a pending payment as completed (used by sandbox mode + webhook callbacks). */
export async function completePaymentForOrder(orderId: string, providerRef?: string): Promise<PaymentResult> {
  const { error } = await supabase.rpc('complete_payment', {
    p_order_id: orderId,
    p_provider_ref: providerRef ?? null,
  })

  if (error) return { ok: false, status: 'pending', error: error.message }

  await supabase.from('order_tracking').insert({
    order_id: orderId,
    status: 'confirmed',
    note: 'Payment completed successfully.',
  })

  return { ok: true, status: 'completed', providerReference: providerRef }
}

export async function failPaymentForOrder(orderId: string, providerRef?: string): Promise<PaymentResult> {
  const { error } = await supabase.rpc('fail_payment', {
    p_order_id: orderId,
    p_provider_ref: providerRef ?? null,
  })

  if (error) return { ok: false, status: 'pending', error: error.message }

  return { ok: true, status: 'failed', providerReference: providerRef }
}

/**
 * Top-level payment flow used by checkout.
 *
 * - COD is completed immediately.
 * - Sandbox mode simulates a provider: creates a pending payment, returns
 *   instructions + reference, and completes it when the customer confirms.
 * - Live mode delegates to the `process-payment` edge function, which must be
 *   wired with real merchant credentials.
 */
export async function payForOrder(init: PaymentInit): Promise<PaymentResult> {
  if (init.method === 'cod') {
    return createPaymentRecord(init)
  }
  if (paymentMode() === 'live') {
    return initiateLivePayment(init)
  }
  return createPaymentRecord(init)
}

/** Confirm payment after the customer reports paying (sandbox) or webhook (live). */
export async function confirmPayment(orderId: string, method: PaymentMethod): Promise<PaymentResult> {
  const result = await completePaymentForOrder(orderId, generateProviderReference(method))
  return result
}

async function initiateLivePayment(init: PaymentInit): Promise<PaymentResult> {
  try {
    const res = await fetch(import.meta.env.VITE_EMAIL_API_URL?.replace('/send-email', '/process-payment') ?? '/api/process-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(init),
    })
    const data = await res.json()
    return { ok: data.ok !== false, status: data.status ?? 'pending', providerReference: data.reference, error: data.error }
  } catch (err) {
    return { ok: false, status: 'pending', error: err instanceof Error ? err.message : 'Payment provider unreachable' }
  }
}
