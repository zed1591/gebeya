import { describe, it, expect, vi, beforeEach } from 'vitest'

const { rpcMock, getUserMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  getUserMock: vi.fn(),
}))

vi.mock('./supabase', () => ({
  supabase: {
    auth: { getUser: getUserMock },
    rpc: rpcMock,
  },
}))

import { normalizeCheckoutPhone, createCheckoutOrder, cancelUnpaidOrder } from './checkout'

describe('checkout helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('normalizes Ethiopian Ethio Telecom and Safaricom numbers for RPC validation', () => {
    expect(normalizeCheckoutPhone('0911 234 567')).toBe('0911234567')
    expect(normalizeCheckoutPhone('0712-345-678')).toBe('0712345678')
    expect(normalizeCheckoutPhone('251911234567')).toBe('+251911234567')
    expect(normalizeCheckoutPhone('712345678')).toBe('0712345678')
  })

  it('creates an order via create_checkout_order with normalized phone', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    rpcMock.mockResolvedValue({
      data: {
        order_id: 'ord-123',
        total: 1250,
        payment_status: 'pending',
        provider_reference: 'TEL-ABC123',
      },
      error: null,
    })

    const result = await createCheckoutOrder({
      shippingAddress: 'Bole Medhanialem, House 10',
      city: 'Addis Ababa',
      phone: '0712 34 56 78',
      paymentMethod: 'telebirr',
      couponCode: ' SAVE10 ',
    })

    expect(rpcMock).toHaveBeenCalledWith('create_checkout_order', {
      p_shipping_address: 'Bole Medhanialem, House 10',
      p_city: 'Addis Ababa',
      p_phone: '0712345678',
      p_payment_method: 'telebirr',
      p_coupon_code: 'SAVE10',
    })
    expect(result).toEqual({
      orderId: 'ord-123',
      total: 1250,
      paymentStatus: 'pending',
      providerReference: 'TEL-ABC123',
    })
  })

  it('cancels an unpaid order via cancel_unpaid_order RPC', async () => {
    rpcMock.mockResolvedValue({ data: 'ok', error: null })
    await expect(cancelUnpaidOrder('ord-123')).resolves.toEqual({ ok: true })
    expect(rpcMock).toHaveBeenCalledWith('cancel_unpaid_order', { p_order_id: 'ord-123' })

    rpcMock.mockResolvedValue({ data: 'order_cannot_be_cancelled', error: null })
    await expect(cancelUnpaidOrder('ord-123')).resolves.toEqual({
      ok: false,
      error: 'order_cannot_be_cancelled',
    })
  })
})
