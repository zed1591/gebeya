import { describe, it, expect, vi, beforeEach } from 'vitest'

const { invokeMock } = vi.hoisted(() => ({
  invokeMock: vi.fn(),
}))

vi.mock('./supabase', () => ({
  supabase: {
    functions: {
      invoke: invokeMock,
    },
  },
}))

import { sendOrderSmsConfirmation } from './sms'

describe('sms confirmation client', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.unstubAllEnvs()
  })

  it('does not call direct client SMS URLs when edge SMS is disabled', async () => {
    vi.stubEnv('VITE_SMS_EDGE_ENABLED', 'false')
    const fetchSpy = vi.spyOn(globalThis, 'fetch')

    const res = await sendOrderSmsConfirmation({
      phone: '0911223344',
      orderId: 'ord-12345678',
      total: 850,
      customerName: 'Abebe Bikila',
    })

    expect(res.ok).toBe(true)
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(invokeMock).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })

  it('delegates SMS delivery to the send-sms Supabase Edge Function when enabled', async () => {
    vi.stubEnv('VITE_SMS_EDGE_ENABLED', 'true')
    invokeMock.mockResolvedValue({
      data: { ok: true, messageId: 'sms-99' },
      error: null,
    })

    const res = await sendOrderSmsConfirmation({
      phone: '0712345678',
      orderId: 'ord-87654321',
      total: 2500,
      customerName: 'Sara Tesfaye',
      deliveryLandmark: 'Edna Mall',
    })

    expect(invokeMock).toHaveBeenCalledWith('send-sms', {
      body: {
        orderId: 'ord-87654321',
        phone: '251712345678',
        deliveryLandmark: 'Edna Mall',
      },
    })
    expect(res).toEqual({
      ok: true,
      mode: 'edge',
      messageId: 'sms-99',
    })
  })
})
