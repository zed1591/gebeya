import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Check, Clock, MapPin, Phone } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import { useCurrency } from '../lib/currency'
import ImageWithFallback from '../components/ImageWithFallback'
import SEO from '../components/SEO'
import { cancelUnpaidOrder } from '../lib/checkout'
import { processMobileMoneyPayment, type EthiopianMobilePaymentMethod } from '../lib/arifpay'
import { useToast } from '../hooks/useToast'

import type { Order, OrderItem } from '../types/database'

export default function OrderConfirmation() {
  const { id } = useParams<{ id: string }>()
  const [order, setOrder] = useState<Order | null>(null)
  const [orderItems, setOrderItems] = useState<OrderItem[]>([])
  const [loading, setLoading] = useState(true)
  const [retryingPayment, setRetryingPayment] = useState(false)
  const [cancellingOrder, setCancellingOrder] = useState(false)
  const { t } = useLanguage()
  const { formatPrice } = useCurrency()
  const { showToast } = useToast()

  useEffect(() => {
    let cancelled = false
    let pollTimer: ReturnType<typeof setTimeout>
    let itemsLoaded = false
    const fetchOrder = async (attempt = 0) => {
      if (!id) return

      try {
        const { data: orderData } = await supabase.from('orders').select('*').eq('id', id).maybeSingle()
        if (cancelled) return
        if (orderData) {
          setOrder(orderData)
          if (!itemsLoaded) {
            const { data: itemsData } = await supabase.from('order_items').select('*, product:products(*)').eq('order_id', id)
            if (cancelled) return
            if (itemsData) setOrderItems(itemsData)
            itemsLoaded = true
          }
          if (orderData.payment_status === 'pending' && attempt < 12) {
            pollTimer = setTimeout(() => void fetchOrder(attempt + 1), 5000)
          }
        }
      } catch (error) {
        console.warn('Could not refresh order confirmation status', error instanceof Error ? error.message : 'Unknown error')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void fetchOrder()
    return () => {
      cancelled = true
      clearTimeout(pollTimer)
    }
  }, [id])

  if (loading) {
    return (
        <div className="container" style={{ paddingBlock: '4rem', textAlign: 'center' }}>
         <div className="pulse" style={{ height: '100px', background: 'var(--gray-200)', borderRadius: '50%', margin: '0 auto 2rem' }} />
        <div style={{ height: '24px', background: 'var(--gray-200)', width: '200px', margin: '0 auto', borderRadius: '4px' }} />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <SEO title="Order Not Found | MudayHub" noindex={true} />
        <h1>Order Not Found</h1>
        <Link to="/account">
          <button style={{
            padding: '0.75rem 1.5rem',
            background: 'var(--primary-600)',
            color: 'white',
            borderRadius: '8px',
            marginTop: '1.5rem'
          }}>
            {t('myOrders')}
          </button>
        </Link>
      </div>
    )
  }

  const paymentMethodLabel = {
    cod: 'Cash on Delivery',
    telebirr: 'Telebirr',
    cbebirr: 'CBE Birr',
    mpesa: 'M-PESA'
  }
  const paymentConfirmed = order.payment_status === 'completed' || order.payment_status === 'cod'
  const canRetryPayment =
    order.status !== 'cancelled' &&
    (order.payment_status === 'pending' || order.payment_status === 'failed') &&
    ['telebirr', 'cbebirr', 'mpesa'].includes(String(order.payment_method))

  const handleRetryPayment = async () => {
    if (!canRetryPayment || !order.phone) return
    setRetryingPayment(true)
    try {
      const res = await processMobileMoneyPayment({
        orderId: order.id,
        phone: order.phone,
        amount: order.total,
        paymentMethod: order.payment_method as EthiopianMobilePaymentMethod,
      })
      if (!res.ok) {
        showToast('error', res.error || res.message)
        return
      }
      showToast('success', res.message)
    } finally {
      setRetryingPayment(false)
    }
  }

  const handleCancelOrder = async () => {
    setCancellingOrder(true)
    try {
      const res = await cancelUnpaidOrder(order.id)
      if (!res.ok) {
        showToast('error', res.error || 'Could not cancel this order.')
        return
      }
      setOrder({ ...order, status: 'cancelled', payment_status: 'failed' })
      showToast('success', 'Order cancelled and inventory released.')
    } finally {
      setCancellingOrder(false)
    }
  }

  return (
    <div style={{ padding: '2rem 0', background: '#faf9f7', minHeight: '100vh' }}>
      <SEO title={`Order #${(order as any).order_number || order.id.slice(0, 8).toUpperCase()} Confirmation | MudayHub`} noindex={true} />
      <div className="container">
        <Link to="/account" style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          color: 'var(--gray-600)',
          marginBottom: '2rem',
          fontWeight: 500
        }}>
          <ArrowLeft size={20} />
          Back to Orders
        </Link>

        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '3rem',
          maxWidth: '600px',
          margin: '0 auto',
          textAlign: 'center',
          boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            background: 'var(--success-500)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem'
          }}>
            <Check size={40} color="white" />
          </div>

          <h1 style={{ marginBottom: '0.5rem', fontSize: '1.75rem', fontWeight: 700 }}>
            {paymentConfirmed ? 'Order Confirmed!' : 'Order received — payment pending'}
          </h1>
          <p style={{
            color: 'var(--gray-500)',
            marginBottom: '2rem',
            fontSize: '1.0625rem'
          }}>
            Order #{order.id.slice(0, 8).toUpperCase()}
          </p>

          {/* Order Timeline */}
          <div style={{
            textAlign: 'left',
            background: 'var(--gray-50)',
            borderRadius: '12px',
            padding: '1.5rem',
            marginBottom: '2rem'
          }}>
            <h3 style={{ fontWeight: 600, marginBottom: '1.5rem' }}>What happens next?</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: 'var(--success-500)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  flexShrink: 0
                }}>
                  1
                </div>
                <div style={{ textAlign: 'left' }}>
                  <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{paymentConfirmed ? 'Order Confirmed' : 'Awaiting payment'}</p>
                  <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>{paymentConfirmed ? 'Your order and payment are confirmed.' : 'We will confirm the order after the payment provider verifies your payment.'}</p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: 'var(--gray-300)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  flexShrink: 0
                }}>
                  2
                </div>
                <div style={{ textAlign: 'left' }}>
                  <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Processing</p>
                  <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>Your items are being prepared (1-2 days)</p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: 'var(--gray-300)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  flexShrink: 0
                }}>
                  3
                </div>
                <div style={{ textAlign: 'left' }}>
                  <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Shipped</p>
                  <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>Package on its way to you (2-3 days)</p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: 'var(--gray-300)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  flexShrink: 0
                }}>
                  4
                </div>
                <div style={{ textAlign: 'left' }}>
                  <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Delivered</p>
                  <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>Order arrives at your address</p>
                </div>
              </div>
            </div>
          </div>

          {/* Order Details */}
          <div style={{
            textAlign: 'left',
            background: 'var(--gray-50)',
            borderRadius: '12px',
            padding: '1.5rem',
            marginBottom: '2rem'
          }}>
            <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Order Details</h3>

            <div style={{
              display: 'flex',
              gap: '0.75rem',
              marginBottom: '1rem',
              fontSize: '0.9375rem'
            }}>
              <Clock size={18} style={{ color: 'var(--primary-600)', flexShrink: 0 }} />
              <div>
                <p style={{ fontWeight: 500, color: 'var(--gray-900)' }}>Order Date</p>
                <p style={{ color: 'var(--gray-500)' }}>
                  {new Date(order.created_at).toLocaleDateString('en-ET', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })}
                </p>
              </div>
            </div>

            <div style={{
              display: 'flex',
              gap: '0.75rem',
              marginBottom: '1rem',
              fontSize: '0.9375rem'
            }}>
              <MapPin size={18} style={{ color: 'var(--primary-600)', flexShrink: 0 }} />
              <div>
                <p style={{ fontWeight: 500, color: 'var(--gray-900)' }}>Delivery Address</p>
                <p style={{ color: 'var(--gray-500)' }}>
                  {order.shipping_address}, {order.city}
                </p>
              </div>
            </div>

            <div style={{
              display: 'flex',
              gap: '0.75rem',
              marginBottom: '1rem',
              fontSize: '0.9375rem'
            }}>
              <Phone size={18} style={{ color: 'var(--primary-600)', flexShrink: 0 }} />
              <div>
                <p style={{ fontWeight: 500, color: 'var(--gray-900)' }}>Contact Number</p>
                <p style={{ color: 'var(--gray-500)' }}>{order.phone}</p>
              </div>
            </div>

            <div style={{
              borderTop: '1px solid var(--gray-200)',
              paddingTop: '1rem'
            }}>
              <p style={{ fontWeight: 500, marginBottom: '0.5rem' }}>Payment Method</p>
              <p style={{ color: 'var(--gray-500)', fontSize: '0.9375rem' }}>
                {paymentMethodLabel[order.payment_method as keyof typeof paymentMethodLabel] || 'Pending'}
              </p>
            </div>
          </div>

          {/* Order Items */}
          <div style={{
            textAlign: 'left',
            background: 'white',
            borderRadius: '12px',
            padding: '1.5rem',
            border: '1px solid var(--gray-200)',
            marginBottom: '2rem'
          }}>
            <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Items Ordered</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {orderItems.map(item => (
                <div key={item.id} style={{
                  display: 'flex',
                  gap: '1rem',
                  paddingBottom: '1rem',
                  borderBottom: '1px solid var(--gray-100)'
                }}>
                  <ImageWithFallback
                    src={item.product?.image_url}
                    alt={item.product?.name || 'Product'}
                    style={{
                      width: '80px',
                      height: '80px',
                      borderRadius: '8px',
                      objectFit: 'cover'
                    }}
                  />
                   <div style={{ flex: 1 }}>
                     <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                       {item.product?.name}
                     </p>
                     {item.variant_label && (
                       <p style={{ color: 'var(--gray-500)', fontSize: '0.8125rem', marginBottom: '0.25rem' }}>{item.variant_label}</p>
                     )}
                     <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                       Qty: {item.quantity}
                     </p>
                     <p style={{ fontWeight: 600 }}>
                       {formatPrice((item.unit_price ?? item.price) * item.quantity)}
                     </p>
                   </div>
                </div>
              ))}
            </div>

            <div style={{ borderTop: '1px solid var(--gray-100)', paddingTop: '1rem', marginTop: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: '1.125rem' }}>
                <span>Total</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '1rem', flexDirection: 'column' }}>
            {canRetryPayment && (
              <>
                <button
                  type="button"
                  onClick={handleRetryPayment}
                  disabled={retryingPayment}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    background: 'var(--brand-primary)',
                    color: 'white',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: 'none',
                  }}
                >
                  {retryingPayment ? 'Sending payment prompt…' : 'Retry Mobile Money Payment'}
                </button>
                <button
                  type="button"
                  onClick={handleCancelOrder}
                  disabled={cancellingOrder}
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    background: 'white',
                    color: 'var(--error-600)',
                    borderRadius: '8px',
                    fontWeight: 600,
                    border: '1px solid var(--error-500)',
                    cursor: 'pointer',
                  }}
                >
                  {cancellingOrder ? 'Cancelling order…' : 'Cancel Unpaid Order'}
                </button>
              </>
            )}
            <Link to="/account">
              <button style={{
                width: '100%',
                padding: '1rem',
                background: 'var(--primary-600)',
                color: 'white',
                borderRadius: '8px',
                fontWeight: 600
              }}>
                Track Order
              </button>
            </Link>
            <Link to="/products">
              <button style={{
                width: '100%',
                padding: '1rem',
                background: 'white',
                color: 'var(--primary-600)',
                borderRadius: '8px',
                fontWeight: 600,
                border: '1px solid var(--primary-600)'
              }}>
                Continue Shopping
              </button>
            </Link>
          </div>
        </div>
       </div>
    </div>
  )
}
