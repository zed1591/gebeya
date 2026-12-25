import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { formatPrice } from '../lib/utils'
import SEO from '../components/SEO'
import type { Order, OrderItem } from '../types/database'

export default function Invoice() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const [order, setOrder] = useState<Order | null>(null)
  const [items, setItems] = useState<OrderItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    const load = async () => {
      const { data: o } = await supabase.from('orders').select('*').eq('id', id).single()
      const { data: oi } = await supabase.from('order_items').select('*, product:products(name, image_url), variant_label, unit_price').eq('order_id', id)
      setOrder(o as Order | null)
      setItems((oi as OrderItem[]) ?? [])
      setLoading(false)
    }
    load()
  }, [id])

  useEffect(() => {
    if (loading || !order) return
    const params = new URLSearchParams(window.location.search)
    if (params.get('print') !== '1') return
    const t = setTimeout(() => window.print(), 400)
    return () => clearTimeout(t)
  }, [loading, order])

  if (loading) return <div className="container" style={{ paddingBlock: '3rem', textAlign: 'center' }}>Loading invoice…</div>
  if (!order) return (
    <div className="container" style={{ paddingBlock: '3rem', textAlign: 'center' }}>
      <SEO title="Invoice Not Found | MudayHub" noindex={true} />
      <h1>Invoice not found</h1>
      <Link to="/account" className="btn-primary">Back to account</Link>
    </div>
  )

  const subtotal = order.subtotal ?? items.reduce((s, i) => s + (i.price || 0) * (i.quantity || 0), 0)
  const discount = order.discount ?? 0
  const delivery = Math.max(0, (order.total || 0) - subtotal + discount)

  return (
    <div className="container" style={{ paddingBlock: '2rem', maxWidth: '820px' }}>
      <SEO title={`Invoice #${order.id.slice(0, 8).toUpperCase()} | MudayHub`} noindex={true} />
      <style>{`
        @media print {
          .invoice-no-print { display: none !important; }
          body { background: white; }
        }
      `}</style>
      <div className="invoice-no-print" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <Link to="/account" className="btn-secondary">← Back</Link>
        <button onClick={() => window.print()} className="btn-primary">Print / Save as PDF</button>
      </div>

      <div style={{ background: 'white', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-lg)', padding: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid var(--gray-100)', paddingBottom: '1.5rem', marginBottom: '1.5rem' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', margin: 0, color: 'var(--brand-primary)' }}>MudayHub</h1>
            <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem', margin: '0.25rem 0 0' }}>Official Invoice</p>
          </div>
          <div style={{ textAlign: 'right', fontSize: '0.875rem', color: 'var(--gray-700)' }}>
            <div><strong>Order:</strong> #{order.id.slice(0, 8)}</div>
            <div><strong>Date:</strong> {new Date(order.created_at).toLocaleDateString()}</div>
            <div><strong>Status:</strong> {order.status}</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
          <div>
            <h3 style={{ marginBottom: '0.5rem' }}>Bill to</h3>
            <p style={{ margin: 0, color: 'var(--gray-700)' }}>{user?.email || 'Customer'}</p>
            <p style={{ margin: '0.25rem 0 0', color: 'var(--gray-700)' }}>{order.shipping_address}</p>
            <p style={{ margin: '0.25rem 0 0', color: 'var(--gray-700)' }}>{order.city}</p>
            <p style={{ margin: '0.25rem 0 0', color: 'var(--gray-700)' }}>{order.phone}</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Payment</h3>
            <p style={{ margin: 0, textTransform: 'capitalize', color: 'var(--gray-700)' }}>{order.payment_method || 'COD'}</p>
            <p style={{ margin: '0.25rem 0 0', textTransform: 'capitalize', color: 'var(--gray-700)' }}>{order.payment_status || 'pending'}</p>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ background: 'var(--gray-50)', textAlign: 'left' }}>
              <th style={thStyle}>Item</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Qty</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Price</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Total</th>
            </tr>
          </thead>
          <tbody>
                  {items.map(it => (
              <tr key={it.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                <td style={tdStyle}>{it.product?.name || 'Product'}{it.variant_label ? ` (${it.variant_label})` : ''}</td>
                <td style={{ ...tdStyle, textAlign: 'right' }}>{it.quantity}</td>
                  <td style={{ ...tdStyle, textAlign: 'right' }}>{formatPrice((it.unit_price ?? it.price) || 0)}</td>
                <td style={{ ...tdStyle, textAlign: 'right' }}>{formatPrice(((it.unit_price ?? it.price) || 0) * (it.quantity || 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
          <div style={{ width: '280px', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0' }}>
              <span>Subtotal</span><span>{formatPrice(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', color: 'var(--success-600)' }}>
                <span>Discount{order.coupon_code ? ` (${order.coupon_code})` : ''}</span><span>-{formatPrice(discount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0' }}>
              <span>Delivery</span><span>{formatPrice(delivery)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderTop: '2px solid var(--gray-200)', marginTop: '0.25rem', fontWeight: 700, fontSize: '1rem' }}>
              <span>Total</span><span>{formatPrice(order.total || 0)}</span>
            </div>
          </div>
        </div>

        <p style={{ textAlign: 'center', color: 'var(--gray-400)', fontSize: '0.75rem', marginTop: '2rem' }}>
          Thank you for shopping with MudayHub — The Digital Market at Your Doorstep.
        </p>
      </div>
    </div>
  )
}

const thStyle: React.CSSProperties = { padding: '0.75rem 0.5rem', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--gray-500)' }
const tdStyle: React.CSSProperties = { padding: '0.75rem 0.5rem', color: 'var(--gray-800)' }
