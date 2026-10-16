import { supabase } from './supabase'

export type EthiopianMobilePaymentMethod = 'telebirr' | 'cbebirr' | 'mpesa'

export interface ArifpayMobilePaymentRequest {
  orderId: string
  phone: string
  email?: string
  amount: number
  paymentMethod?: EthiopianMobilePaymentMethod
}

export interface MobilePaymentResult {
  ok: boolean
  status: 'completed' | 'pending' | 'failed'
  paymentMethod: EthiopianMobilePaymentMethod
  transactionId?: string
  sessionId?: string
  message: string
  instructions?: string
  error?: string
}

export const ETHIOPIAN_PROVIDERS_CONFIG: Record<EthiopianMobilePaymentMethod, { name: string; shortCode: string; defaultNote: string }> = {
  telebirr: { name: 'Telebirr', shortCode: '5515', defaultNote: 'Approve the payment request in your Telebirr app or USSD prompt.' },
  cbebirr: { name: 'CBE Birr', shortCode: '847', defaultNote: 'Approve the payment request in the CBE Birr app or USSD prompt.' },
  mpesa: { name: 'M-PESA', shortCode: '8060', defaultNote: 'Approve the payment request in the M-PESA app or USSD prompt.' },
}

export function formatEthiopianPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.startsWith('251')) return cleaned
  if (cleaned.startsWith('0')) return `251${cleaned.slice(1)}`
  if (cleaned.startsWith('9') || cleaned.startsWith('7')) return `251${cleaned}`
  return cleaned
}

export async function processMobileMoneyPayment(req: ArifpayMobilePaymentRequest): Promise<MobilePaymentResult> {
  const method = req.paymentMethod || 'telebirr'
  const config = ETHIOPIAN_PROVIDERS_CONFIG[method]
  const { data, error } = await supabase.functions.invoke('process-payment', {
    body: { orderId: req.orderId, phone: req.phone, paymentMethod: method },
  })

  if (error || !data?.ok) {
    return {
      ok: false,
      status: 'failed',
      paymentMethod: method,
      message: data?.error || error?.message || 'Payment could not be started.',
      error: data?.error || error?.message,
    }
  }

  return {
    ok: true,
    status: 'pending',
    paymentMethod: method,
    transactionId: data.transactionId,
    sessionId: data.sessionId,
    message: data.message || 'Payment request sent. Your order will confirm after the provider verifies payment.',
    instructions: config.defaultNote,
  }
}

export async function processArifpayTelebirrPayment(req: ArifpayMobilePaymentRequest): Promise<MobilePaymentResult> {
  return processMobileMoneyPayment({ ...req, paymentMethod: 'telebirr' })
}
