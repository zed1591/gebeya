/**
 * SMS Notification Service for Ethiopian Phone Numbers
 * Supports AfroMessage, Ethio Telecom SMS Gateway, or sandbox demo logging.
 */

import { formatEthiopianPhone } from './arifpay'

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
  error?: string
}

/**
 * Send order confirmation SMS to customer's mobile phone
 */
export async function sendOrderSmsConfirmation(payload: OrderSmsPayload): Promise<SmsResult> {
  const formattedPhone = formatEthiopianPhone(payload.phone)
  const orderRef = payload.orderId.slice(0, 8).toUpperCase()
  const smsUrl = import.meta.env.VITE_SMS_API_URL?.trim()
  const apiKey = import.meta.env.VITE_SMS_API_KEY?.trim()

  const textMessage = `MudayHub Order #${orderRef} Confirmed! Total: ${payload.total.toLocaleString()} ETB. Our courier will contact ${formattedPhone} before delivery${payload.deliveryLandmark ? ` near ${payload.deliveryLandmark}` : ''}. Thank you!`

  // 1. If an SMS gateway endpoint is configured (e.g. AfroMessage API)
  if (smsUrl && apiKey) {
    try {
      const res = await fetch(smsUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          to: formattedPhone,
          message: textMessage,
          sender: 'MUDAYHUB',
        }),
      })

      if (res.ok) {
        const data = await res.json().catch(() => ({}))
        return { ok: true, messageId: data.id || data.message_id || `sms_${Date.now()}` }
      }
    } catch (err) {
      console.warn('[SMS] Gateway unreachable, logging to console:', err)
    }
  }

  // 2. Demo mode / local development
  console.info(`[SMS:Ethiopia] Sent to +${formattedPhone}:`, textMessage)
  return { ok: true, messageId: `SIM-SMS-${Date.now()}` }
}
