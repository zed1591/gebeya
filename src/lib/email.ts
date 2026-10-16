import type { Order, OrderItem, Vendor, User } from '../types/database'
import { supabase } from './supabase'

interface EmailRecipient {
  name?: string
  email: string
}

export interface EmailPayload {
  to: EmailRecipient
  subject: string
  html: string
  text?: string
}

export interface SendEmailResult {
  ok: boolean
  provider: string
  error?: string
}

/**
 * Send a transactional email.
 *
 * Provider resolution order:
 *  1. VITE_EMAIL_API_URL  -> supabase edge function (supabase/functions/send-email)
 *     backed by Resend/SMTP with server-side credentials.
 *  2. Otherwise -> demo mode (logs to console + records an in-app notification).
 */
export async function sendEmail(payload: EmailPayload): Promise<SendEmailResult> {
  const apiUrl = import.meta.env.VITE_EMAIL_API_URL?.trim()

  if (apiUrl) {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) {
        return { ok: false, provider: 'edge', error: 'Please sign in before sending email.' }
      }
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ to: payload.to.email, subject: payload.subject, html: payload.html, text: payload.text }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        console.error('[email] edge function error:', body)
        return { ok: false, provider: 'edge', error: 'Email delivery failed' }
      }
      return { ok: true, provider: 'edge' }
    } catch (err) {
      console.error('[email] edge function unreachable:', err)
      return { ok: false, provider: 'edge', error: 'Email service unreachable' }
    }
  }

  console.info('[email:demo]', JSON.stringify({
    to: payload.to.email,
    subject: payload.subject,
    html: payload.html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500),
  }, null, 2))

  return { ok: true, provider: 'demo' }
}

/** Insert an in-app notification for a user (best-effort). */
export async function sendNotification(
  userId: string,
  title: string,
  body?: string,
  type = 'general'
): Promise<void> {
  try {
    await supabase.from('notifications').insert({ user_id: userId, type, title, body })
  } catch {
    // Notifications are best-effort; never block the primary flow.
  }
}

// ────────────────────────────────────────────────────────────────────
// Templates
// ────────────────────────────────────────────────────────────────────

export function orderConfirmationEmail(opts: {
  user: Pick<User, 'full_name' | 'email'>
  order: Order
  items: OrderItem[]
  total: number
}): EmailPayload {
  const { user, order, items, total } = opts
  const paymentConfirmed = order.payment_status === 'completed' || order.payment_status === 'cod'
  const rows = items
    .map(i => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #eee;">${escapeHtml(i.product?.name || 'Product')}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${i.quantity}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${formatMoney(i.price * i.quantity)}</td>
      </tr>`).join('')

  return {
    to: { name: user.full_name, email: user.email },
    subject: `Order ${order.id.slice(0, 8).toUpperCase()} ${paymentConfirmed ? 'confirmed' : 'received; payment pending'} – MudayHub`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;">
        <h2 style="color:#d97706;">${paymentConfirmed ? 'Order confirmation' : 'Order received'}</h2>
        <p>Hi ${escapeHtml(user.full_name)},</p>
        <p>Thanks for shopping at MudayHub. Your order <strong>#${order.id.slice(0, 8)}</strong> has been placed${paymentConfirmed ? '.' : '; it will be confirmed after payment is verified.'}</p>
        <table style="width:100%;border-collapse:collapse;">
          <thead><tr><th style="text-align:left;">Item</th><th>Qty</th><th>Amount</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <p style="margin-top:16px;"><strong>Total:</strong> ${formatMoney(total)}</p>
        <p>Ship to: ${escapeHtml(order.shipping_address)}, ${escapeHtml(order.city)}</p>
        <p>Payment: ${String(order.payment_method || 'cod').toUpperCase()} · Status: ${order.payment_status ?? 'pending'}</p>
        <p style="margin-top:24px;color:#666;font-size:12px;">Track it anytime under "Order tracking" in your account.</p>
      </div>`,
  }
}

export function orderStatusEmail(opts: {
  user: Pick<User, 'full_name' | 'email'>
  orderId: string
  status: string
  note?: string
}): EmailPayload {
  return {
    to: { name: opts.user.full_name, email: opts.user.email },
    subject: `Order ${opts.orderId.slice(0, 8).toUpperCase()} is now ${opts.status}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;">
        <h2 style="color:#166534;">Order update</h2>
        <p>Hi ${escapeHtml(opts.user.full_name)},</p>
        <p>Your order <strong>#${opts.orderId.slice(0, 8)}</strong> status changed to <strong>${escapeHtml(opts.status)}</strong>.</p>
        ${opts.note ? `<p>${escapeHtml(opts.note)}</p>` : ''}
      </div>`,
  }
}

export function vendorApprovalEmail(opts: { vendor: Vendor; approved: boolean; reason?: string }): EmailPayload {
  const { vendor, approved } = opts
  return {
    to: { email: vendor.email || 'vendor@mudayhub.com', name: vendor.shop_name },
    subject: approved ? 'Your shop is approved!' : 'Your shop application was not approved',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;">
        <h2 style="color:#d97706;">${approved ? 'Welcome to MudayHub!' : 'Application update'}</h2>
        <p>Hi ${escapeHtml(vendor.shop_name)},</p>
        ${
          approved
            ? `<p>Your shop has been approved. You can now manage products and orders from your vendor dashboard.</p>`
            : `<p>Unfortunately your shop application was not approved${opts.reason ? `: ${escapeHtml(opts.reason)}` : '.'}</p>`
        }
      </div>`,
  }
}

export function payoutEmail(opts: {
  vendor: Pick<Vendor, 'shop_name' | 'email'>
  amount: number
  status: string
  reference?: string
}): EmailPayload {
  return {
    to: { email: opts.vendor.email || 'vendor@mudayhub.com', name: opts.vendor.shop_name },
    subject: `Payout ${opts.status} – ${formatMoney(opts.amount)}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;">
        <h2 style="color:#d97706;">Payout ${escapeHtml(opts.status)}</h2>
        <p>Hi ${escapeHtml(opts.vendor.shop_name)},</p>
        <p>Your payout of <strong>${formatMoney(opts.amount)}</strong> is now <strong>${escapeHtml(opts.status)}</strong>.</p>
        ${opts.reference ? `<p>Reference: ${escapeHtml(opts.reference)}</p>` : ''}
      </div>`,
  }
}

// ────────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────────

function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB', maximumFractionDigits: 0 }).format(amount)
}
