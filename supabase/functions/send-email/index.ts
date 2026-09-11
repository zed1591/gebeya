// Edge function: send transactional emails via Resend.
//
// Deploy:
//   supabase functions deploy send-email
//
// Secrets:
//   supabase secrets set RESEND_API_KEY=re_xxx EMAIL_FROM="Gebeya <no-reply@yourdomain.com>"
//
// Request body: { to: string, subject: string, html: string, text?: string }
// Response:     { ok: boolean, id?: string, error?: string }

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.108.2'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const EMAIL_FROM = Deno.env.get('EMAIL_FROM') || 'Gebeya <no-reply@gebeya.app>'
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')
const ALLOWED_ORIGINS = new Set(
  (Deno.env.get('ALLOWED_ORIGINS') || 'http://localhost:3000,http://localhost:5173,https://gebeya.app')
    .split(',').map(origin => origin.trim()).filter(Boolean)
)

function corsHeaders(origin: string | null) {
  return {
    ...(origin && ALLOWED_ORIGINS.has(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  }
}

function renderTextFromHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

serve(async (req) => {
  const origin = req.headers.get('origin')
  const headers = { ...corsHeaders(origin), 'Content-Type': 'application/json' }
  if (req.method === 'OPTIONS') {
    return origin && ALLOWED_ORIGINS.has(origin)
      ? new Response('ok', { headers })
      : new Response(null, { status: 403 })
  }
  if (req.method !== 'POST') return new Response(JSON.stringify({ ok: false, error: 'Method not allowed' }), { status: 405, headers })

  try {
    const authorization = req.headers.get('Authorization')
    if (!authorization || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
      return new Response(JSON.stringify({ ok: false, error: 'Unauthorized' }), { status: 401, headers })
    }
    const auth = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data: { user }, error: authError } = await auth.auth.getUser()
    if (authError || !user?.email) {
      return new Response(JSON.stringify({ ok: false, error: 'Unauthorized' }), { status: 401, headers })
    }

    const { to, subject, html, text } = await req.json()

    if (typeof to !== 'string' || typeof subject !== 'string' || typeof html !== 'string' || !to || !subject || !html
      || to.length > 254 || subject.length > 200 || html.length > 100_000 || (text != null && (typeof text !== 'string' || text.length > 20_000))) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing to/subject/html' }), {
        status: 400,
        headers,
      })
    }

    // This endpoint is intentionally not a general-purpose mail relay.
    // Server-side jobs using the service role handle vendor/admin messages.
    if (to.trim().toLowerCase() !== user.email.toLowerCase()) {
      return new Response(JSON.stringify({ ok: false, error: 'Recipient is not authorized' }), { status: 403, headers })
    }

    if (!RESEND_API_KEY) {
      console.warn('RESEND_API_KEY is not set. Email not sent.')
      return new Response(JSON.stringify({ ok: false, error: 'RESEND_API_KEY not configured' }), {
        status: 500,
        headers,
      })
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [to],
        subject,
        html,
        text: text || renderTextFromHtml(html),
      }),
    })

    const data = await res.json()

    if (!res.ok) {
      return new Response(JSON.stringify({ ok: false, error: data.message || 'Resend error' }), {
        status: res.status,
        headers,
      })
    }

    return new Response(JSON.stringify({ ok: true, id: data.id }), {
      headers,
    })
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Unknown error' }), {
      status: 500,
      headers,
    })
  }
})
