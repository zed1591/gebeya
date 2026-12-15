// Server-side SMS confirmation dispatcher. Keeps SMS gateway credentials
// strictly on the server (never in VITE_* client variables).
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.108.2'

const SMS_API_URL = Deno.env.get('SMS_API_URL')?.trim()
const SMS_API_KEY = Deno.env.get('SMS_API_KEY')?.trim()
const SMS_SENDER = Deno.env.get('SMS_SENDER')?.trim() || 'MUDAYHUB'
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

const ALLOWED_ORIGINS = new Set(
  (Deno.env.get('ALLOWED_ORIGINS') || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean),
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

function normalizeEthiopianPhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, '')
  const normalized = digits.startsWith('251')
    ? digits
    : digits.startsWith('0')
      ? `251${digits.slice(1)}`
      : `251${digits}`
  return /^251[79]\d{8}$/.test(normalized) ? normalized : null
}

serve(async req => {
  const origin = req.headers.get('origin')
  const headers = { ...corsHeaders(origin), 'Content-Type': 'application/json' }

  if (req.method === 'OPTIONS') {
    return origin && ALLOWED_ORIGINS.has(origin)
      ? new Response('ok', { headers })
      : new Response(null, { status: 403 })
  }
  if (req.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed' }, 405, headers)
  }
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
    return json({ ok: false, error: 'Server configuration error' }, 503, headers)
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

    const body = await req.json().catch(() => ({}))
    const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : ''
    const deliveryLandmark = typeof body.deliveryLandmark === 'string'
      ? body.deliveryLandmark.replace(/[\r\n]+/g, ' ').trim().slice(0, 80)
      : ''

    if (!orderId) {
      return json({ ok: false, error: 'orderId is required' }, 400, headers)
    }

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
    const { data: order, error: orderError } = await admin
      .from('orders')
      .select('id, user_id, total, phone, payment_status')
      .eq('id', orderId)
      .maybeSingle()

    if (orderError) throw orderError
    if (!order || order.user_id !== user.id) {
      return json({ ok: false, error: 'Order not found' }, 404, headers)
    }

    const formattedPhone = normalizeEthiopianPhone(String(body.phone || order.phone || ''))
    if (!formattedPhone) {
      return json({ ok: false, error: 'Valid Ethiopian mobile number required' }, 400, headers)
    }

    if (!SMS_API_URL || !SMS_API_KEY) {
      return json({ ok: true, mode: 'disabled' }, 200, headers)
    }

    const gatewayUrl = new URL(SMS_API_URL)
    if (gatewayUrl.protocol !== 'https:') {
      throw new Error('SMS_API_URL must use HTTPS')
    }

    const orderRef = order.id.slice(0, 8).toUpperCase()
    const totalFormatted = Number(order.total || 0).toLocaleString('en-US')
    const message = `MudayHub Order #${orderRef} Confirmed! Total: ${totalFormatted} ETB. Our courier will contact +${formattedPhone} before delivery${deliveryLandmark ? ` near ${deliveryLandmark}` : ''}. Thank you!`

    const res = await fetch(gatewayUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SMS_API_KEY}`,
      },
      body: JSON.stringify({
        to: formattedPhone,
        message,
        sender: SMS_SENDER,
      }),
      signal: AbortSignal.timeout(10_000),
    })

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      return json({ ok: false, error: 'SMS provider rejected request' }, 502, headers)
    }

    return json({ ok: true, messageId: data.id || data.message_id || `sms_${Date.now()}` }, 200, headers)
  } catch (err) {
    console.error('[send-sms] Failed:', err instanceof Error ? err.message : 'Unknown error')
    return json({ ok: false, error: 'Unable to send SMS confirmation' }, 500, headers)
  }
})
