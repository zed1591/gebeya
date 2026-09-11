import { supabase } from './supabase'
import type { Coupon } from '../types/database'

export interface CouponValidation {
  code: string
  discount_type: 'percent' | 'fixed'
  discount_value: number
  discount: number
}

// The coupons feature depends on migration 013 (the `coupons` table + the
// `validate_coupon` / `increment_coupon_usage` RPCs). If those haven't been
// applied to the Supabase project yet, PostgREST returns a raw
// "Could not find the table 'public.coupons' in the schema cache" error.
// Detect that case so the UI degrades gracefully instead of surfacing the
// internal message to customers.
function isMissingTable(error: unknown): boolean {
  const msg = String((error as any)?.message ?? error ?? '').toLowerCase()
  return (
    msg.includes('could not find the table') ||
    msg.includes('schema cache') ||
    (msg.includes('relation') && msg.includes('does not exist')) ||
    msg.includes('function') && msg.includes('does not exist')
  )
}

/** Validate a coupon code against the current order subtotal. */
export async function validateCoupon(code: string, subtotal: number): Promise<{ ok: boolean; data?: CouponValidation; error?: string }> {
  const { data, error } = await supabase.rpc('validate_coupon', {
    p_code: code,
    p_subtotal: subtotal,
  })
  if (error) {
    if (isMissingTable(error)) {
      return { ok: false, error: 'Coupons are temporarily unavailable.' }
    }
    return { ok: false, error: error.message }
  }
  if (!data) return { ok: false, error: 'Invalid or expired coupon code.' }
  return { ok: true, data: data as CouponValidation }
}

export async function incrementCouponUsage(code: string): Promise<void> {
  const { error } = await supabase.rpc('increment_coupon_usage', { p_code: code })
  if (error && !isMissingTable(error)) {
    console.warn('incrementCouponUsage failed:', error.message)
  }
}

export async function listCoupons(): Promise<Coupon[]> {
  const { data, error } = await supabase
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) {
    if (!isMissingTable(error)) console.warn('listCoupons failed:', error.message)
    return []
  }
  return (data ?? []) as Coupon[]
}

export async function upsertCoupon(coupon: Partial<Coupon> & { code: string }): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from('coupons')
    .upsert(coupon, { onConflict: 'code' })
  if (error && isMissingTable(error)) {
    return { ok: false, error: 'Coupons are not configured on the server yet.' }
  }
  return { ok: !error, error: error?.message }
}

export async function deleteCoupon(id: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from('coupons').delete().eq('id', id)
  if (error && isMissingTable(error)) {
    return { ok: false, error: 'Coupons are not configured on the server yet.' }
  }
  return { ok: !error, error: error?.message }
}

export function isCouponValid(coupon: Coupon): boolean {
  if (!coupon.active) return false
  const now = Date.now()
  if (coupon.starts_at && now < new Date(coupon.starts_at).getTime()) return false
  if (coupon.expires_at && now > new Date(coupon.expires_at).getTime()) return false
  if (coupon.usage_limit != null && coupon.times_used >= coupon.usage_limit) return false
  return true
}
