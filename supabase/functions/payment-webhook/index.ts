// ArifPay callback. A high entropy callback token authenticates the sender;
// callback fields are then checked against the pending server-side payment.
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.108.2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const ARIFPAY_WEBHOOK_SECRET = Deno.env.get('ARIFPAY_WEBHOOK_SECRET')

async function equalSecret(left: string, right: string): Promise<boolean> {
  const encoder = new TextEncoder()
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(left)),
    crypto.subtle.digest('SHA-256', encoder.encode(right)),
  ])
  const aa = new Uint8Array(a)
  const bb = new Uint8Array(b)
  return aa.length === bb.length && aa.every((value, index) => value === bb[index])
}

serve(async req => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 })
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !ARIFPAY_WEBHOOK_SECRET) {
    console.error('[payment-webhook] Payment callback is not configured')
    return new Response('Server configuration error', { status: 500 })
  }

  try {
    const bearer = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() || ''
    const headerToken = req.headers.get('x-webhook-token')?.trim() || bearer
    const queryToken = new URL(req.url).searchParams.get('token') || ''
    const suppliedToken = headerToken || queryToken
    if (!suppliedToken || !await equalSecret(suppliedToken, ARIFPAY_WEBHOOK_SECRET)) {
      return new Response('Unauthorized', { status: 401 })
    }

    const payload = await req.json()
    const txn = payload?.transaction || payload?.data?.transaction || {}
    const nonce = typeof payload?.nonce === 'string' ? payload.nonce : ''
    const transactionId = typeof txn?.transactionId === 'string' ? txn.transactionId : ''
    const status = payload?.transactionStatus || txn?.transactionStatus || payload?.status
    const callbackAmount = Number(payload?.totalAmount ?? payload?.amount ?? txn?.amount)
    if (!nonce || !transactionId || !Number.isFinite(callbackAmount) || !['SUCCESS', 'FAILED', 'CANCELED', 'CANCELLED', 'EXPIRED'].includes(status)) {
      return new Response('Invalid callback payload', { status: 400 })
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('id,order_id,amount,status,provider_reference')
      .eq('provider_reference', nonce)
      .maybeSingle()
    if (paymentError) throw paymentError
    if (!payment) return new Response('Payment not found', { status: 404 })
    if (Number(payment.amount) !== callbackAmount) return new Response('Payment amount mismatch', { status: 409 })
    if (payment.status !== 'pending' && payment.status !== 'processing') return new Response('Callback already processed', { status: 200 })

    const isSuccess = status === 'SUCCESS'
    const rpc = isSuccess ? 'complete_payment' : 'fail_payment'
    const { error: updateError } = await supabase.rpc(rpc, {
      p_order_id: payment.order_id,
      p_provider_ref: transactionId,
    })
    if (updateError) throw updateError

    const { error: trackingError } = await supabase.from('order_tracking').insert({
      order_id: payment.order_id,
      status: isSuccess ? 'confirmed' : 'pending',
      note: isSuccess ? 'Payment confirmed by ArifPay.' : 'ArifPay reported that payment did not complete.',
    })
    if (trackingError) console.error('[payment-webhook] Payment status saved but tracking update failed')

    return Response.json({ ok: true, received: true })
  } catch (error) {
    console.error('[payment-webhook] Callback processing failed', error instanceof Error ? error.message : 'Unknown error')
    return new Response('Callback processing failed', { status: 500 })
  }
})
