// Creates an ArifPay payment request. An order is never marked paid here;
// the asynchronous, secret-protected callback performs final reconciliation.
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.108.2'

const ARIFPAY_API_KEY = Deno.env.get('ARIFPAY_API_KEY')
const ARIFPAY_API_URL = Deno.env.get('ARIFPAY_API_URL')
const ARIFPAY_WEBHOOK_SECRET = Deno.env.get('ARIFPAY_WEBHOOK_SECRET')
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const PUBLIC_APP_URL = Deno.env.get('PUBLIC_APP_URL')

const ALLOWED_ORIGINS = new Set(
  (Deno.env.get('ALLOWED_ORIGINS') || '').split(',').map(origin => origin.trim()).filter(Boolean),
)

function corsHeaders(origin: string | null) {
  return {
    ...(origin && ALLOWED_ORIGINS.has(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  }
}

function json(body: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), { status, headers })
}

serve(async req => {
  const origin = req.headers.get('origin')
  const headers = { ...corsHeaders(origin), 'Content-Type': 'application/json' }

  if (req.method === 'OPTIONS') {
    return origin && ALLOWED_ORIGINS.has(origin) ? new Response('ok', { headers }) : new Response(null, { status: 403 })
  }
  if (req.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405, headers)
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY || !ARIFPAY_API_KEY || !ARIFPAY_API_URL || !ARIFPAY_WEBHOOK_SECRET || !PUBLIC_APP_URL) {
    return json({ ok: false, error: 'Payment provider is not configured' }, 503, headers)
  }

  try {
    const authorization = req.headers.get('Authorization')
    if (!authorization) return json({ ok: false, error: 'Unauthorized' }, 401, headers)

    const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data: { user }, error: authError } = await authClient.auth.getUser()
    if (authError || !user) return json({ ok: false, error: 'Unauthorized' }, 401, headers)

    const body = await req.json()
    const orderId = typeof body.orderId === 'string' ? body.orderId : ''
    const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
    const paymentMethod = body.paymentMethod
    if (!orderId || !phone || !['telebirr', 'cbebirr', 'mpesa'].includes(paymentMethod)) {
      return json({ ok: false, error: 'Invalid payment request' }, 400, headers)
    }
    const phoneDigits = phone.replace(/\D/g, '')
    const normalizedPhone = phoneDigits.startsWith('251') ? phoneDigits : phoneDigits.startsWith('0') ? `251${phoneDigits.slice(1)}` : `251${phoneDigits}`
    if (!/^251[79]\d{8}$/.test(normalizedPhone)) return json({ ok: false, error: 'Enter a valid Ethiopian mobile number' }, 400, headers)

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
    const [{ data: order, error: orderError }, { data: payment, error: paymentError }] = await Promise.all([
      admin.from('orders').select('id,user_id,total,status,payment_status,payment_method').eq('id', orderId).maybeSingle(),
      admin.from('payments').select('id,order_id,user_id,amount,status,method,metadata,provider_reference,updated_at').eq('order_id', orderId).maybeSingle(),
    ])
    if (orderError || paymentError) throw new Error('Could not validate the order payment')
    if (!order || order.user_id !== user.id) return json({ ok: false, error: 'Order not found' }, 404, headers)
    if (!payment || payment.user_id !== user.id || payment.order_id !== order.id) return json({ ok: false, error: 'Payment record not found' }, 404, headers)
    if (order.status === 'cancelled') return json({ ok: false, error: 'This order has been cancelled' }, 409, headers)
    const staleProcessing = payment.status === 'processing' &&
      payment.updated_at &&
      (Date.now() - new Date(payment.updated_at).getTime()) > 5 * 60 * 1000
    const retryablePaymentStatus = payment.status === 'pending' || payment.status === 'failed' || staleProcessing
    const retryableOrderStatus = order.payment_status === 'pending' || order.payment_status === 'failed'
    if (!retryablePaymentStatus || !retryableOrderStatus) {
      return json({ ok: false, error: 'This order is not awaiting payment' }, 409, headers)
    }
    if (payment.method !== paymentMethod || order.payment_method !== paymentMethod || Number(payment.amount) !== Number(order.total)) {
      return json({ ok: false, error: 'Payment details do not match the order' }, 409, headers)
    }

    const nonce = crypto.randomUUID()
    const callback = new URL(`${SUPABASE_URL}/functions/v1/payment-webhook`)
    callback.searchParams.set('token', ARIFPAY_WEBHOOK_SECRET)
    const appUrl = new URL(PUBLIC_APP_URL)
    if (appUrl.protocol !== 'https:' && appUrl.hostname !== 'localhost') throw new Error('PUBLIC_APP_URL must use HTTPS')
    if (appUrl.username || appUrl.password) throw new Error('PUBLIC_APP_URL must not contain credentials')
    const providerUrl = new URL(ARIFPAY_API_URL)
    if (providerUrl.protocol !== 'https:') throw new Error('ARIFPAY_API_URL must use HTTPS')
    const payload = {
      phone: normalizedPhone,
      email: user.email,
      totalAmount: Number(payment.amount),
      cancelUrl: new URL('/checkout?cancel=true', appUrl).toString(),
      successUrl: new URL(`/order-confirmation/${encodeURIComponent(orderId)}`, appUrl).toString(),
      errorUrl: new URL('/checkout?error=true', appUrl).toString(),
      notifyUrl: callback.toString(),
      nonce,
      lang: 'EN',
    }

    // Claim one attempt atomically before contacting the provider. Retries and
    // concurrent taps cannot create multiple charges for the same order.
    const metadata = { ...(payment.metadata || {}), provider: 'arifpay', provider_nonce: nonce, phone: normalizedPhone }
    const { data: claimedPayment, error: claimError } = await admin.from('payments')
      .update({ status: 'processing', provider_reference: nonce, metadata, updated_at: new Date().toISOString() })
      .eq('id', payment.id).eq('status', payment.status).select('id').maybeSingle()
    if (claimError) throw new Error('Could not claim this payment attempt')
    if (!claimedPayment) return json({ ok: false, error: 'This payment is already being processed' }, 409, headers)
    if (order.payment_status !== 'pending') {
      await admin.from('orders').update({ payment_status: 'pending' }).eq('id', order.id).eq('payment_status', 'failed')
    }

    const providerResponse = await fetch(ARIFPAY_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'x-arifpay-key': ARIFPAY_API_KEY },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20_000),
    })
    const result = await providerResponse.json().catch(() => null)
    if (!providerResponse.ok || !result || result.error === true) {
      console.error('[process-payment] Provider rejected the request', { status: providerResponse.status })
      // Only clear an attempt after a definitive provider response. A timeout,
      // malformed response, or server error may mean the provider accepted it.
      if (providerResponse.status < 500 && result) {
        await admin.from('payments').update({
          status: 'pending',
          provider_reference: payment.provider_reference,
          metadata: payment.metadata || {},
        }).eq('id', payment.id).eq('status', 'processing').eq('provider_reference', nonce)
      }
      return json({ ok: false, error: 'Payment request could not be started. Please try again.' }, 502, headers)
    }

    return json({
      ok: true,
      status: 'pending',
      transactionId: result.data?.transaction?.transactionId,
      sessionId: result.data?.sessionId || result.data?.transaction?.checkoutSession?.uuid,
      message: 'Payment request started. The order will update after the provider confirms payment.',
    }, 200, headers)
  } catch (error) {
    console.error('[process-payment] Request failed', error instanceof Error ? error.message : 'Unknown error')
    return json({ ok: false, error: 'Unable to start payment. Please try again.' }, 500, headers)
  }
})
