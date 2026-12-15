/**
 * SMS Notification Service for Ethiopian Phone Numbers.
 * Delegates SMS delivery to the `send-sms` Supabase Edge Function so gateway
 * credentials remain strictly server-side (never in VITE_* client variables).
 */

import { formatEthiopianPhone } from './arifpay'
import { supabase } from './supabase'

export interface OrderSmsPayload {
  phone: string
  orderId: string
  total: number
  customerName: string
  deliveryLandmark?: string
}

export interface SmsResult {
  ok: boolean
  messageId?: string
  mode?: 'edge' | 'disabled' | 'demo'
  error?: string
}

export async function sendOrderSmsConfirmation(payload: OrderSmsPayload): Promise<SmsResult> {
  const formattedPhone = formatEthiopianPhone(payload.phone)
  const smsEdgeEnabled = import.meta.env.VITE_SMS_EDGE_ENABLED === 'true'

  if (smsEdgeEnabled) {
    try {
      const { data, error } = await supabase.functions.invoke('send-sms', {
        body: {
          orderId: payload.orderId,
          phone: formattedPhone,
          deliveryLandmark: payload.deliveryLandmark,
        },
      })
      if (!error && data?.ok) {
        return {
          ok: true,
          mode: data.mode === 'disabled' ? 'disabled' : 'edge',
          messageId: data.messageId,
        }
      }
      return {
        ok: false,
        mode: 'edge',
        error: data?.error || error?.message || 'SMS confirmation failed',
      }
    } catch (err) {
      return {
        ok: false,
        mode: 'edge',
        error: err instanceof Error ? err.message : 'SMS service unreachable',
      }
    }
  }

  if (import.meta.env.DEV) {
    const orderRef = payload.orderId.slice(0, 8).toUpperCase()
    console.info(
      `[SMS:demo] Order #${orderRef} -> +${formattedPhone} (${payload.total.toLocaleString()} ETB)`,
    )
    return { ok: true, mode: 'demo', messageId: `SIM-SMS-${Date.now()}` }
  }

  return { ok: true, mode: 'disabled' }
}
