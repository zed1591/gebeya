// Edge function: receive payment webhook notifications from ArifPay / gateways
//
// Deploy:
//   supabase functions deploy payment-webhook
//
// Secrets:
//   SUPABASE_SERVICE_ROLE_KEY=ey...

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.108.2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 })
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error('[payment-webhook] Missing Supabase admin credentials')
    return new Response('Server configuration error', { status: 500 })
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  })

  try {
    const payload = await req.json()
    console.log('[payment-webhook] Notification received:', JSON.stringify(payload))

    // ArifPay webhook payload structure
    const txn = payload.data?.transaction || payload.transaction || payload
    const transactionId = txn?.transactionId || txn?.id
    const status = txn?.transactionStatus || payload.status
    const nonce = payload.data?.checkoutSession?.nonce || payload.nonce

    if (!transactionId) {
      return new Response(JSON.stringify({ ok: false, error: 'No transaction ID found' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (status === 'SUCCESS' || status === 'completed') {
      // Find matching payment record by provider_reference or checkout session
      const { data: payments } = await supabase
        .from('payments')
        .select('id, order_id, status')
        .or(`provider_reference.eq.${transactionId},provider_reference.ilike.%${transactionId}%`)
        .limit(1)

      const payment = payments?.[0]
      if (payment && payment.status !== 'completed') {
        await supabase.rpc('complete_payment', {
          p_order_id: payment.order_id,
          p_provider_reference: String(transactionId),
        })

        await supabase.from('order_tracking').insert({
          order_id: payment.order_id,
          status: 'confirmed',
          note: `Payment verified via ArifPay webhook. Reference: ${transactionId}`,
        })
      }
    }

    return new Response(JSON.stringify({ ok: true, received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('[payment-webhook] Error processing webhook:', err)
    return new Response(JSON.stringify({ ok: false, error: 'Internal processing error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
})
