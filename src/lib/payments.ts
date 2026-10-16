export type PaymentMethod = 'telebirr' | 'cbebirr' | 'mpesa' | 'cod'
export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'refunded' | 'cancelled'

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  telebirr: 'Telebirr',
  cbebirr: 'CBE Birr',
  mpesa: 'M-PESA',
  cod: 'Cash on Delivery',
}
