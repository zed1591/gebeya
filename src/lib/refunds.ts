import { supabase } from './supabase'
import type { RefundRequest } from '../types/database'

/** Customer requests a refund for an eligible (shipped/delivered) order. */
export async function requestRefund(
  orderId: string,
  reason: string,
  amount?: number
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.rpc('create_refund_request', {
    p_order_id: orderId,
    p_reason: reason,
    p_amount: amount ?? null,
  })
  if (error) {
    if (/not_eligible/.test(error.message)) return { ok: false, error: 'This order is not eligible for a refund yet.' }
    if (/not_found/.test(error.message)) return { ok: false, error: 'Order not found.' }
    return { ok: false, error: error.message }
  }
  return { ok: true }
}

export async function listUserRefunds(userId: string): Promise<RefundRequest[]> {
  const { data } = await supabase
    .from('refund_requests')
    .select('*, order:orders(id, total, status, created_at)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  return (data ?? []) as RefundRequest[]
}

export async function listAllRefunds(): Promise<RefundRequest[]> {
  const { data } = await supabase
    .from('refund_requests')
    .select('*, order:orders(id, total, status, created_at)')
    .order('created_at', { ascending: false })
  return (data ?? []) as RefundRequest[]
}

export async function processRefund(
  refundId: string,
  status: 'approved' | 'rejected' | 'refunded',
  adminNote?: string
): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await supabase.rpc('process_refund', {
    p_refund_id: refundId,
    p_status: status,
    p_admin_note: adminNote ?? null,
  })
  if (error) return { ok: false, error: error.message }
  return { ok: data === 'ok', error: data === 'ok' ? undefined : String(data) }
}
