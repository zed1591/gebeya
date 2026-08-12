import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import ImageWithFallback from '../components/ImageWithFallback'
import type { Order, OrderTracking } from '../types/database'

export default function OrderTrackingPage() {
  const { user } = useAuth()
  const [orders, setOrders] = useState<(Order & { order_items: { quantity: number; product: { name: string; image_url: string; id: string } }[] })[]>([])
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [trackingHistory, setTrackingHistory] = useState<OrderTracking[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchOrders = async () => {
      if (!user) return

      const { data } = await supabase
        .from('orders')
        .select('*, order_items(quantity, product:products(name, image_url, id))')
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

  if (!user) {
    return (
      <div style={{ background: 'white', minHeight: '60vh', padding: '4rem 0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', border: '1px solid var(--gray-300)', padding: '3rem', borderRadius: '8px', maxWidth: '400px', width: '100%' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 400, marginBottom: '1.5rem' }}>Sign in</h1>
          <Link to="/auth"><button className="btn-accent" style={{ width: '100%' }}>Sign In securely</button></Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="container" style={{ padding: '4rem 0' }}>
        <div className="skeleton" style={{ height: '400px', borderRadius: '8px' }} />
      </div>
    )
  }

  if (orders.length === 0) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>No Orders Found</h1>
        <p style={{ color: 'var(--gray-600)', marginBottom: '1.5rem' }}>You don't have any active orders to track.</p>
        <Link to="/products"><button className="btn-accent" style={{ padding: '0.5rem 1.5rem' }}>Continue Shopping</button></Link>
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
      <div className="container" style={{ maxWidth: '1000px' }}>
        
        <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginBottom: '1rem' }}>
          <Link to="/account" style={{ color: 'var(--brand-primary-700)' }}>Your Account</Link>
          <span style={{ margin: '0 0.5rem' }}>›</span>
          <Link to="/account" style={{ color: 'var(--brand-primary-700)' }}>Your Orders</Link>
          <span style={{ margin: '0 0.5rem' }}>›</span>
          <span style={{ color: 'var(--gray-900)' }}>Track Package</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 300px) 1fr', gap: '2rem' }}>
          
          {/* Sidebar Orders List */}
          <div style={{ borderRight: '1px solid var(--gray-200)', paddingRight: '1.5rem' }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem' }}>Your Orders</h2>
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
                    {order.status === 'delivered' ? 'Delivered' : 'Arriving soon'}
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '1.75rem', fontWeight: 400, color: 'var(--gray-900)' }}>
                  {selectedOrder.status === 'delivered' ? 'Delivered' : 'Arriving tomorrow by 8 PM'}
                </h1>
              </div>

              {/* Progress Bar */}
              <div style={{ marginBottom: '3rem' }}>
                <div style={{ position: 'relative', height: '6px', background: 'var(--gray-200)', borderRadius: '3px', marginBottom: '1rem' }}>
                   <div style={{ position: 'absolute', top: 0, left: 0, height: '100%', background: 'var(--success-600)', borderRadius: '3px', width: `${getProgressPercentage(selectedOrder.status)}%`, transition: 'width 0.5s ease-out' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', fontWeight: 700, color: 'var(--gray-900)' }}>
                  <span>Ordered</span>
                  <span>Shipped</span>
                  <span>Out for delivery</span>
                  <span>Arriving tomorrow</span>
                </div>
              </div>

              {/* Tracking Details */}
              <div style={{ border: '1px solid var(--gray-300)', borderRadius: '8px', padding: '1.5rem', marginBottom: '2rem' }}>
                 <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1.5rem' }}>Tracking details</h3>
                
                 {trackingHistory.length === 0 ? (
                   <p style={{ color: 'var(--gray-600)' }}>No tracking information available yet. We'll email you when your package ships.</p>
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
                             {event.note || 'Package processed at facility'}
                           </div>
                         </div>
                       </div>
                     ))}
                   </div>
                 )}
              </div>

              {/* Order Items Summary */}
              <div>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem' }}>Shipment details</h3>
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
                        <div style={{ color: 'var(--gray-600)', fontSize: '0.875rem' }}>Sold by: Gebeya FBA</div>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                           <button className="btn-accent" style={{ padding: '0.25rem 0.75rem', fontSize: '0.8125rem' }}>Buy it again</button>
                           <button style={{ padding: '0.25rem 0.75rem', background: 'white', border: '1px solid var(--gray-400)', borderRadius: '100px', fontSize: '0.8125rem', fontWeight: 500 }}>Return item</button>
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
    </div>
  )
}
