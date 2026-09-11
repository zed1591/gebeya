import { supabase } from './supabase'

export type PayoutStatus = 'pending' | 'processing' | 'completed' | 'failed'

/** Available balance = earned earnings minus already-requested payouts. */
export async function getVendorBalance(vendorId: string): Promise<number> {
  try {
    const { data, error } = await supabase.rpc('get_vendor_balance', { p_vendor_id: vendorId })
    if (error) return 0
    return Number(data ?? 0)
  } catch {
    return 0
  }
}

export async function requestPayout(vendorId: string, amount: number, method = 'bank'): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await supabase.rpc('request_vendor_payout', {
    p_vendor_id: vendorId,
    p_amount: amount,
    p_method: method,
  })
  if (error) return { ok: false, error: error.message }
  return { ok: data === 'ok', error: data === 'ok' ? undefined : String(data) }
}

export async function listPayouts(vendorId: string): Promise<any[]> {
  const { data } = await supabase
    .from('vendor_payouts')
    .select('*')
    .eq('vendor_id', vendorId)
    .order('created_at', { ascending: false })
  return data ?? []
}

export async function processPayout(payoutId: string, status: PayoutStatus, reference?: string): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await supabase.rpc('process_vendor_payout', {
    p_payout_id: payoutId,
    p_status: status,
    p_reference: reference ?? null,
  })
  if (error) return { ok: false, error: error.message }
  return { ok: data === 'ok', error: data === 'ok' ? undefined : String(data) }
}

export async function listVendorLedger(vendorId: string): Promise<any[]> {
  const { data } = await supabase
    .from('vendor_ledger')
    .select('*, order:orders(id, total, created_at, status)')
    .eq('vendor_id', vendorId)
    .order('created_at', { ascending: false })
  return data ?? []
}

export async function saveBankDetails(vendorId: string, details: {
  bank_name?: string
  account_name?: string
  account_number?: string
  mobile_money_provider?: string
  mobile_money_number?: string
}): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from('vendor_bank_details')
    .upsert({ vendor_id: vendorId, ...details }, { onConflict: 'vendor_id' })
  return { ok: !error, error: error?.message }
}

export async function getBankDetails(vendorId: string): Promise<any | null> {
  const { data } = await supabase
    .from('vendor_bank_details')
    .select('*')
    .eq('vendor_id', vendorId)
    .single()
  return data ?? null
}
