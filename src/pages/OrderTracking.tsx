import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Bike } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../hooks/useLanguage'
import { requestRefund } from '../lib/refunds'
import { cancelUnpaidOrder } from '../lib/checkout'
import { processMobileMoneyPayment, type EthiopianMobilePaymentMethod } from '../lib/arifpay'
import { useCart } from '../hooks/useCart'
import { sanitizeText } from '../lib/utils'
import ImageWithFallback from '../components/ImageWithFallback'
import SEO from '../components/SEO'
import type { Order, OrderTracking } from '../types/database'

export default function OrderTrackingPage() {
  const { user } = useAuth()
  const { addToCart } = useCart()
  const { t } = useLanguage()
  const [orders, setOrders] = useState<(Order & { order_items: { quantity: number; product: { name: string; image_url: string; id: string } }[] })[]>([])
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [trackingHistory, setTrackingHistory] = useState<OrderTracking[]>([])
  const [loading, setLoading] = useState(true)
  const { showToast } = useToast()
  const [refundOpen, setRefundOpen] = useState(false)
  const [refundReason, setRefundReason] = useState('')
  const [submittingRefund, setSubmittingRefund] = useState(false)
  const [retryingPayment, setRetryingPayment] = useState(false)
  const [cancellingOrder, setCancellingOrder] = useState(false)
  const [guestRef, setGuestRef] = useState('')
  const [guestContact, setGuestContact] = useState('')
  const [guestLookupLoading, setGuestLookupLoading] = useState(false)
  const [guestResult, setGuestResult] = useState<{
    id: string
    status: string
    payment_status: string
    payment_method: string
    total: number
    created_at: string
    events: { id: string; status: string; note?: string; created_at: string }[]
  } | null>(null)
  const [guestError, setGuestError] = useState('')

  const handleGuestLookup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!guestRef.trim() || !guestContact.trim()) return
    setGuestLookupLoading(true)
    setGuestError('')
    setGuestResult(null)
    try {
      const { data, error } = await supabase.rpc('track_order_public', {
        p_order_ref: guestRef.trim(),
        p_contact: guestContact.trim(),
      })
      if (error) {
        setGuestError('Public order lookup is being activated. Please sign in to track your order right now.')
        return
      }
      if (!data) {
        setGuestError('No matching order found. Check your order reference and phone number.')
        return
      }
      setGuestResult(data as typeof guestResult)
    } finally {
      setGuestLookupLoading(false)
    }
  }

  const handleBuyAgain = async (item: { quantity: number; variant_label?: string | null; product?: { id?: string } | null }) => {
    if (!item.product?.id) {
      showToast('error', 'This product is no longer available.')
      return
    }
    const added = await addToCart(item.product.id, item.quantity, item.variant_label ? { label: item.variant_label } : undefined)
    showToast(added ? 'success' : 'error', added ? 'Added to your cart.' : 'Could not add this product to your cart.')
  }

  const handleRequestRefund = async () => {
    if (!selectedOrder || !refundReason.trim()) {
      showToast('error', t('refundReasonRequired'))
      return
    }
    setSubmittingRefund(true)
    try {
      const res = await requestRefund(selectedOrder.id, sanitizeText(refundReason.trim()))
      if (!res.ok) { showToast('error', res.error || 'Could not submit refund request.'); return }
      showToast('success', t('refundRequestSubmitted'))
      setRefundOpen(false)
      setRefundReason('')
    } finally {
      setSubmittingRefund(false)
    }
  }

  useEffect(() => {
    const fetchOrders = async () => {
      if (!user) return

        const { data } = await supabase
          .from('orders')
          .select('*, order_items(quantity, variant_label, unit_price, product:products(name, image_url, id))')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

      if (data) {
        setOrders(data as (Order & { order_items: { quantity: number; product: { name: string; image_url: string; id: string } }[] })[])
        if (data.length > 0) {
          setSelectedOrderId(data[0].id)
          fetchTracking(data[0].id)
        }
      }
      setLoading(false)
    }
    fetchOrders()
  }, [user])

  const fetchTracking = async (orderId: string) => {
    const { data } = await supabase
      .from('order_tracking')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: true })

    if (data) setTrackingHistory(data)
  }

  const handleSelectOrder = (orderId: string) => {
    setSelectedOrderId(orderId)
    fetchTracking(orderId)
  }

  const selectedOrder = orders.find(o => o.id === selectedOrderId)
  const canRetrySelectedOrderPayment = Boolean(
    selectedOrder &&
    selectedOrder.status !== 'cancelled' &&
    (selectedOrder.payment_status === 'pending' || selectedOrder.payment_status === 'failed') &&
    ['telebirr', 'cbebirr', 'mpesa'].includes(String(selectedOrder.payment_method)),
  )

  const handleRetryOrderPayment = async () => {
    if (!selectedOrder || !canRetrySelectedOrderPayment || !selectedOrder.phone) return
    setRetryingPayment(true)
    try {
      const res = await processMobileMoneyPayment({
        orderId: selectedOrder.id,
        phone: selectedOrder.phone,
        amount: selectedOrder.total,
        paymentMethod: selectedOrder.payment_method as EthiopianMobilePaymentMethod,
      })
      showToast(res.ok ? 'success' : 'error', res.ok ? res.message : (res.error || res.message))
    } finally {
      setRetryingPayment(false)
    }
  }

  const handleCancelUnpaidOrder = async () => {
    if (!selectedOrder) return
    setCancellingOrder(true)
    try {
      const res = await cancelUnpaidOrder(selectedOrder.id)
      if (!res.ok) {
        showToast('error', res.error || 'Could not cancel this order.')
        return
      }
      setOrders(prev => prev.map(o => (o.id === selectedOrder.id ? { ...o, status: 'cancelled', payment_status: 'failed' } : o)))
      await fetchTracking(selectedOrder.id)
      showToast('success', 'Order cancelled and inventory restored.')
    } finally {
      setCancellingOrder(false)
    }
  }

  if (!user) {
    return (
      <div className="container" style={{ paddingBlock: '3.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.5rem', maxWidth: '860px' }}>
        <SEO title="Order Tracking | MudayHub" canonical="/order-tracking" />
        <div className="tracking-card">
          <h1 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 0.35rem' }}>Track Without Signing In</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
            Enter your Order ID (or first 8 characters) and the phone number used at checkout.
          </p>
          <form onSubmit={handleGuestLookup} className="b2b-rfq-form">
            <label>
              <span>Order Reference</span>
              <input required value={guestRef} onChange={e => setGuestRef(e.target.value)} placeholder="e.g. A1B2C3D4" />
            </label>
            <label>
              <span>Checkout Phone Number</span>
              <input required value={guestContact} onChange={e => setGuestContact(e.target.value)} placeholder="+251 9..." />
            </label>
            {guestError && (
              <div style={{ fontSize: '0.84rem', color: 'var(--error-600)' }}>{guestError}</div>
            )}
            <button type="submit" className="btn-primary" disabled={guestLookupLoading} style={{ width: '100%', justifyContent: 'center', borderRadius: '999px', padding: '0.75rem 1.25rem' }}>
              {guestLookupLoading ? 'Searching...' : 'Track Order'}
            </button>
          </form>

          {guestResult && (
            <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontWeight: 700 }}>
                <span>Order #{guestResult.id.slice(0, 8).toUpperCase()}</span>
                <span style={{ color: 'var(--success-600)', textTransform: 'capitalize' }}>{guestResult.status}</span>
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                Payment: {guestResult.payment_status} · Total: {Number(guestResult.total).toLocaleString()} ETB
              </div>
              {guestResult.events?.length > 0 && (
                <div style={{ display: 'grid', gap: '0.45rem' }}>
                  {guestResult.events.map(ev => (
                    <div key={ev.id} style={{ fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <strong style={{ textTransform: 'capitalize' }}>{ev.status}</strong>
                      <span style={{ color: 'var(--text-muted)' }}>{new Date(ev.created_at).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="tracking-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, margin: '0 0 0.5rem' }}>{t('signIn')}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
            View full order history, download invoices, reorder in one click, and request refunds.
          </p>
          <Link to="/auth?redirect=/order-tracking">
            <button type="button" style={{ width: '100%', padding: '0.75rem 1.25rem', borderRadius: '999px', border: '1px solid var(--border-light)', background: 'var(--surface-secondary)', color: 'var(--text-main)', fontWeight: 600, fontSize: '0.92rem', cursor: 'pointer' }}>{t('signInSecurely')}</button>
          </Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="container" style={{ paddingBlock: '4rem' }}>
        <div className="skeleton" style={{ height: '400px', borderRadius: '8px' }} />
      </div>
    )
  }

  if (orders.length === 0) {
    return (
      <div className="container" style={{ paddingBlock: '4rem', textAlign: 'center' }}>
        <SEO title="Order Tracking | MudayHub" noindex={true} />
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>{t('noOrdersFoundTracking')}</h1>
         <p style={{ color: 'var(--gray-600)', marginBottom: '1.5rem' }}>{t('noActiveOrders')}</p>
         <Link to="/products"><button className="btn-accent" style={{ padding: '0.5rem 1.5rem' }}>{t('continueShoppingTracking')}</button></Link>
      </div>
    )
  }

  const getProgressPercentage = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending': return 10;
      case 'confirmed': return 30;
      case 'processing': return 50;
      case 'shipped': return 75;
      case 'delivered': return 100;
      default: return 0;
    }
  }

  return (
    <div style={{ padding: '2rem 0', background: 'white', minHeight: '100vh' }}>
      <SEO title="Order Tracking | MudayHub" noindex={true} />
      <div className="container" style={{ maxWidth: '1000px' }}>
        
         <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginBottom: '1rem' }}>
           <Link to="/account" style={{ color: 'var(--brand-primary-700)' }}>{t('yourAccountTracking')}</Link>
           <span style={{ margin: '0 0.5rem' }}>›</span>
           <Link to="/account" style={{ color: 'var(--brand-primary-700)' }}>{t('yourOrdersTracking')}</Link>
           <span style={{ margin: '0 0.5rem' }}>›</span>
           <span style={{ color: 'var(--gray-900)' }}>{t('trackPackage')}</span>
         </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 300px) 1fr', gap: '2rem' }}>
          
          {/* Sidebar Orders List */}
          <div style={{ borderRight: '1px solid var(--gray-200)', paddingRight: '1.5rem' }}>
             <h2 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem' }}>{t('yourOrdersTracking')}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {orders.map(order => (
                <div 
                  key={order.id} 
                  onClick={() => handleSelectOrder(order.id)}
                  style={{ 
                    padding: '0.75rem', 
                    borderRadius: '4px', 
                    cursor: 'pointer', 
                    background: selectedOrderId === order.id ? 'var(--gray-100)' : 'transparent',
                    borderLeft: selectedOrderId === order.id ? '3px solid var(--brand-primary-700)' : '3px solid transparent'
                  }}
                >
                   <div style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--gray-900)', marginBottom: '0.25rem', textTransform: 'capitalize' }}>
                     {order.status === 'delivered' ? t('delivered') : t('arrivingSoon')}
                   </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--gray-600)' }}>
                    Order #{order.id.slice(0, 8).toUpperCase()}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Main Tracking View */}
          {selectedOrder && (
            <div>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <h1 style={{ fontSize: '1.75rem', fontWeight: 400, color: 'var(--gray-900)', textTransform: 'capitalize' }}>
                    {selectedOrder.status === 'delivered' ? t('delivered') : `Order status: ${selectedOrder.status.replace(/_/g, ' ')}`}
                  </h1>
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    {canRetrySelectedOrderPayment && (
                      <>
                        <button
                          type="button"
                          className="btn-accent"
                          disabled={retryingPayment}
                          onClick={handleRetryOrderPayment}
                        >
                          {retryingPayment ? 'Sending prompt…' : 'Retry Payment'}
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={cancellingOrder}
                          onClick={handleCancelUnpaidOrder}
                          style={{ color: 'var(--error-600)', borderColor: 'var(--error-500)' }}
                        >
                          {cancellingOrder ? 'Cancelling…' : 'Cancel Unpaid Order'}
                        </button>
                      </>
                    )}
                    <Link to={`/invoice/${selectedOrder.id}`} className="btn-secondary" style={{ textDecoration: 'none' }}>{t('viewInvoice')}</Link>
                    {['shipped', 'delivered'].includes(selectedOrder.status) && (
                      <button className="btn-secondary" onClick={() => setRefundOpen(true)}>{t('requestRefundLabel')}</button>
                    )}
                  </div>
               </div>

              {/* Progress Bar */}
              <div style={{ marginBottom: '3rem' }}>
                <div style={{ position: 'relative', height: '6px', background: 'var(--gray-200)', borderRadius: '3px', marginBottom: '1rem' }}>
                   <div style={{ position: 'absolute', top: 0, left: 0, height: '100%', background: 'var(--success-600)', borderRadius: '3px', width: `${getProgressPercentage(selectedOrder.status)}%`, transition: 'width 0.5s ease-out' }} />
                </div>
                 <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', fontWeight: 700, color: 'var(--gray-900)' }}>
                   <span>{t('ordered')}</span>
                   <span>{t('shipped')}</span>
                   <span>{t('outForDelivery')}</span>
                   <span>{t('delivered')}</span>
                 </div>
              </div>

              {/* Live Courier & Delivery Address Card */}
              <div style={{
                background: 'var(--bg-muted, #f4f4f5)',
                border: '1.5px solid var(--border-light, #e4e4e7)',
                borderRadius: '12px',
                padding: '1.25rem 1.5rem',
                marginBottom: '2rem',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '1.25rem'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main, #0A0A0A)', fontWeight: 700, marginBottom: '0.5rem' }}>
                    <Bike size={20} color="var(--brand-primary-700)" />
                    <span>Delivery partner</span>
                  </div>
                  <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                    Courier contact and delivery timing will appear here after a delivery partner is assigned.
                  </p>
                </div>

                <div style={{ borderLeft: '1px solid var(--border-light, #e4e4e7)', paddingLeft: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main, #0A0A0A)', fontWeight: 700, marginBottom: '0.5rem' }}>
                    <MapPin size={20} color="var(--brand-primary-700)" />
                    <span>Delivery Destination</span>
                  </div>
                  <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.875rem', fontWeight: 600 }}>
                    {selectedOrder.shipping_address || 'Addis Ababa'}
                  </p>
                  <p style={{ margin: '0', fontSize: '0.8125rem', color: 'var(--gray-600)' }}>
                    City: {selectedOrder.city || 'Addis Ababa'} • Phone: {selectedOrder.phone || 'On file'}
                  </p>
                </div>
              </div>

              {/* Tracking Details */}
              <div style={{ border: '1px solid var(--gray-300)', borderRadius: '8px', padding: '1.5rem', marginBottom: '2rem' }}>
                 <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1.5rem' }}>{t('trackingDetails')}</h3>
                
                 {trackingHistory.length === 0 ? (
                    <p style={{ color: 'var(--gray-600)' }}>{t('noTrackingInfo')}</p>
                 ) : (
                   <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                     {[...trackingHistory].reverse().map((event, idx) => (
                       <div key={event.id} style={{ display: 'flex', gap: '1rem' }}>
                         <div style={{ width: '120px', flexShrink: 0, fontSize: '0.875rem', color: idx === 0 ? 'var(--gray-900)' : 'var(--gray-600)', fontWeight: idx === 0 ? 700 : 400 }}>
                           {new Date(event.created_at).toLocaleDateString('en-ET', { weekday: 'short', month: 'short', day: 'numeric' })} <br/>
                           <span style={{ color: 'var(--gray-500)', fontSize: '0.8125rem' }}>
                             {new Date(event.created_at).toLocaleTimeString('en-ET', { hour: '2-digit', minute: '2-digit' })}
                           </span>
                         </div>
                         
                         <div style={{ position: 'relative', paddingLeft: '1.5rem', borderLeft: idx !== trackingHistory.length - 1 ? '2px solid var(--gray-200)' : '2px solid transparent', flex: 1 }}>
                           <div style={{ position: 'absolute', left: '-7px', top: '4px', width: '12px', height: '12px', borderRadius: '50%', background: idx === 0 ? 'var(--success-600)' : 'var(--gray-400)' }} />
                           <div style={{ fontSize: '0.9375rem', fontWeight: idx === 0 ? 700 : 500, color: idx === 0 ? 'var(--success-700)' : 'var(--gray-900)', textTransform: 'capitalize', marginBottom: '0.25rem' }}>
                             {event.status}
                           </div>
                           <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                              {event.note || t('packageProcessed')}
                           </div>
                         </div>
                       </div>
                     ))}
                   </div>
                 )}
              </div>

              {/* Order Items Summary */}
              <div>
                 <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem' }}>{t('shipmentDetails')}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {selectedOrder.order_items.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--gray-200)' }}>
                      <Link to={`/product/${item.product?.id}`} style={{ width: '80px', height: '80px', background: 'var(--surface-tertiary)', borderRadius: '4px', flexShrink: 0 }}>
                         <ImageWithFallback src={item.product?.image_url} alt={item.product?.name || 'Product'} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                       </Link>
                       <div>
                         <Link to={`/product/${item.product?.id}`} style={{ color: 'var(--brand-primary-700)', fontWeight: 600, fontSize: '0.9375rem', marginBottom: '0.25rem', display: 'inline-block' }}>
                           {item.product?.name}
                         </Link>
                         {item.variant_label && (
                           <div style={{ color: 'var(--gray-500)', fontSize: '0.8125rem' }}>{item.variant_label}</div>
                         )}
                         <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                            <button onClick={() => void handleBuyAgain(item)} className="btn-accent" style={{ padding: '0.25rem 0.75rem', fontSize: '0.8125rem' }}>{t('buyItAgain')}</button>
                            {['shipped', 'delivered'].includes(selectedOrder.status) && (
                              <button onClick={() => setRefundOpen(true)} style={{ padding: '0.25rem 0.75rem', background: 'white', border: '1px solid var(--gray-400)', borderRadius: '100px', fontSize: '0.8125rem', fontWeight: 500 }}>{t('requestRefundLabel')}</button>
                            )}
                         </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

        </div>
      </div>

      {refundOpen && selectedOrder && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }} onClick={() => setRefundOpen(false)}>
          <div style={{ background: 'white', borderRadius: 'var(--radius-lg)', padding: '2rem', maxWidth: '440px', width: '100%' }} onClick={e => e.stopPropagation()}>
             <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>{t('requestRefund')}</h2>
             <p style={{ color: 'var(--gray-600)', fontSize: '0.875rem', marginBottom: '1rem' }}>
               {t('tellUsRefundReason', { id: selectedOrder.id.slice(0, 8) })}
             </p>
            <textarea
              value={refundReason}
              onChange={e => setRefundReason(e.target.value)}
              placeholder="Reason for refund…"
              style={{ width: '100%', minHeight: '110px', padding: '0.75rem', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-md)', outline: 'none', fontSize: '0.9375rem' }}
            />
             <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem', justifyContent: 'flex-end' }}>
               <button className="btn-secondary" onClick={() => setRefundOpen(false)}>{t('cancel')}</button>
               <button className="btn-primary" disabled={submittingRefund} onClick={handleRequestRefund}>
                 {submittingRefund ? t('submitting') : t('submitRequest')}
               </button>
             </div>
          </div>
        </div>
      )}
    </div>
  )
}
