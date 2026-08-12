import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Package, ShoppingCart, DollarSign, TrendingUp, Eye, X, Check, Store, Users, RefreshCw, Edit } from 'lucide-react'
import { supabase } from '../lib/supabase'
import ImageWithFallback from '../components/ImageWithFallback'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { formatPrice } from '../lib/utils'
import type { Product, Category, Order, Vendor } from '../types/database'

type TabType = 'overview' | 'orders' | 'categories' | 'vendors' | 'users' | 'discounts'

export default function Admin() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ products: 0, orders: 0, revenue: 0, pendingOrders: 0, vendors: 0, pendingVendors: 0, users: 0 })
  const [products, setProducts] = useState<Product[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [profiles, setProfiles] = useState<any[]>([])
  const [adminUsers, setAdminUsers] = useState<any[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [editingDiscount, setEditingDiscount] = useState<string | null>(null)
  const [discountValues, setDiscountValues] = useState<Record<string, number>>({})
  const [rejectionReason, setRejectionReason] = useState('')
  const [rejectingVendorId, setRejectingVendorId] = useState<string | null>(null)

  useEffect(() => {
    checkAdmin()
  }, [user])

  const checkAdmin = async () => {
    if (!user) return
    const { data } = await supabase
      .from('admin_users')
      .select('*')
      .eq('user_id', user.id)
      .single()
    setIsAdmin(!!data)
    if (data) {
      fetchData()
    } else {
      setLoading(false)
    }
  }

  const fetchData = async () => {
    const [productsRes, ordersRes, categoriesRes, vendorsRes, profilesRes, adminRes] = await Promise.all([
      supabase.from('products').select('*, category:categories(*), vendor:vendors(*)'),
      supabase.from('orders').select('*, user:profiles(full_name, email)'),
      supabase.from('categories').select('*'),
      supabase.from('vendors').select('*'),
      supabase.from('profiles').select('*'),
      supabase.from('admin_users').select('*')
    ])

    if (productsRes.data) {
      setProducts(productsRes.data)
      setStats(prev => ({ ...prev, products: productsRes.data!.length }))
    }
    if (ordersRes.data) {
      setOrders(ordersRes.data as Order[])
      setStats(prev => ({
        ...prev,
        orders: ordersRes.data!.length,
        revenue: ordersRes.data!.reduce((sum, o) => sum + (o.total || 0), 0),
        pendingOrders: ordersRes.data!.filter(o => o.status === 'pending').length
      }))
    }
    if (categoriesRes.data) setCategories(categoriesRes.data)
    if (vendorsRes.data) {
      setVendors(vendorsRes.data)
      setStats(prev => ({
        ...prev,
        vendors: vendorsRes.data!.length,
        pendingVendors: vendorsRes.data!.filter(v => !v.is_approved).length
      }))
    }
    if (profilesRes.data) {
      setProfiles(profilesRes.data)
      setStats(prev => ({ ...prev, users: profilesRes.data!.length }))
    }
    if (adminRes.data) {
      setAdminUsers(adminRes.data)
    }
    setLoading(false)
  }

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    await supabase
      .from('orders')
      .update({ status })
      .eq('id', orderId)

    await supabase
      .from('order_tracking')
      .insert({ order_id: orderId, status, note: `Order ${status}` })

    showToast('success', `Order status updated to ${status}`)
    fetchData()
  }

  if (!user || !isAdmin) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <h1 style={{ marginBottom: '1rem' }}>Access Denied</h1>
        <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
          You must be an admin to access this page.
        </p>
        <Link to="/">
          <button style={{
            padding: '0.75rem 2rem',
            background: 'var(--primary-600)',
            color: 'white',
            borderRadius: '8px',
            fontWeight: 500
          }}>
            Go Home
          </button>
        </Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="container" style={{ padding: '2rem 0' }}>
        <div style={{ animation: 'pulse 1.5s infinite' }}>
          <div style={{ height: '40px', width: '200px', background: 'var(--gray-200)', marginBottom: '2rem', borderRadius: '4px' }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} style={{ height: '150px', background: 'var(--gray-200)', borderRadius: '8px' }} />
            ))}
          </div>
        </div>
      </div>
    )
  }

  const statCards = [
    { label: 'Total Products', value: stats.products, icon: Package, color: 'var(--primary-600)' },
    { label: 'Total Orders', value: stats.orders, icon: ShoppingCart, color: 'var(--secondary-600)' },
    { label: 'Total Revenue', value: formatPrice(stats.revenue), icon: DollarSign, color: 'var(--success-500)' },
    { label: 'Vendors', value: stats.vendors, icon: Store, color: 'var(--info-500)' },
    { label: 'Pending Orders', value: stats.pendingOrders, icon: TrendingUp, color: 'var(--warning-500)' },
    { label: 'Pending Vendors', value: stats.pendingVendors, icon: Users, color: 'var(--error-500)' }
  ]

  const handleApproveVendor = async (vendorId: string, approve: boolean) => {
    if (!approve && !rejectionReason.trim()) {
      showToast('error', 'Please enter a rejection reason before rejecting.')
      return
    }

    const updateData: any = { is_approved: approve }
    if (approve) {
      updateData.status = 'approved'
      updateData.rejected_at = null
      updateData.rejection_reason = null
    } else {
      updateData.status = 'rejected'
      updateData.rejected_at = new Date().toISOString()
      updateData.rejection_reason = rejectionReason.trim()
    }

    await supabase
      .from('vendors')
      .update(updateData)
      .eq('id', vendorId)

    showToast('success', `Vendor ${approve ? 'approved' : 'rejected'}`)
    setRejectionReason('')
    fetchData()
  }

  const handleUpdateDiscount = async (productId: string) => {
    const newPrice = discountValues[productId]
    if (newPrice === undefined || newPrice < 0) return

    await supabase
      .from('products')
      .update({ compare_at_price: newPrice })
      .eq('id', productId)

    showToast('success', 'Discount updated')
    setEditingDiscount(null)
    fetchData()
  }

  const handleRemoveDiscount = async (productId: string) => {
    await supabase
      .from('products')
      .update({ compare_at_price: 0 })
      .eq('id', productId)

    showToast('success', 'Discount removed')
    fetchData()
  }

  const handleToggleAdmin = async (userId: string, currentRole: string | undefined) => {
    if (currentRole) {
      await supabase.from('admin_users').delete().eq('user_id', userId)
      showToast('success', 'Admin access removed')
    } else {
      await supabase.from('admin_users').insert({ user_id: userId, role: 'admin' })
      showToast('success', 'User promoted to admin')
    }
    fetchData()
  }

  return (
    <div style={{ padding: '2rem 0', background: 'var(--gray-100)', minHeight: '100vh' }}>
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>Admin Dashboard</h1>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              onClick={fetchData}
              style={{
                padding: '0.5rem',
                borderRadius: '6px',
                background: 'white',
                color: 'var(--gray-600)',
                display: 'flex',
                alignItems: 'center'
              }}
              title="Refresh data"
            >
              <RefreshCw size={18} />
            </button>
            {(['overview', 'orders', 'categories', 'vendors', 'users', 'discounts'] as TabType[]).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  background: activeTab === tab ? 'var(--primary-600)' : 'white',
                  color: activeTab === tab ? 'white' : 'var(--gray-600)',
                  fontWeight: 500,
                  textTransform: 'capitalize',
                  transition: 'all 0.2s'
                }}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1.5rem',
              marginBottom: '2rem'
            }}>
              {statCards.map(stat => (
                <div key={stat.label} style={{
                  background: 'white',
                  padding: '1.5rem',
                  borderRadius: '12px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                    <div style={{
                      width: '48px',
                      height: '48px',
                      background: `${stat.color}20`,
                      borderRadius: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <stat.icon size={24} color={stat.color} />
                    </div>
                    <div>
                      <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>{stat.label}</p>
                      <p style={{ fontWeight: 700, fontSize: '1.5rem' }}>{stat.value}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Recent Orders */}
            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '1.5rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
            }}>
              <h2 style={{ fontWeight: 600, marginBottom: '1rem' }}>Recent Orders</h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--gray-100)' }}>
                      <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Order ID</th>
                      <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Customer</th>
                      <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Total</th>
                      <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 5).map(order => (
                      <tr key={order.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                        <td style={{ padding: '0.75rem' }}>#{order.id.slice(0, 8)}</td>
                        <td style={{ padding: '0.75rem' }}>{(order as any).user?.full_name || 'N/A'}</td>
                        <td style={{ padding: '0.75rem' }}>{formatPrice(order.total)}</td>
                        <td style={{ padding: '0.75rem' }}>
                          <span style={{
                            padding: '0.25rem 0.5rem',
                            borderRadius: '4px',
                            fontSize: '0.75rem',
                            fontWeight: 500,
                            textTransform: 'capitalize',
                            background: order.status === 'delivered' ? 'var(--success-500)20' : 'var(--warning-500)20',
                            color: order.status === 'delivered' ? 'var(--success-500)' : 'var(--warning-500)'
                          }}>
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
          }}>
            <h2 style={{ fontWeight: 600, marginBottom: '1.5rem' }}>Orders ({orders.length})</h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--gray-100)' }}>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Order ID</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Customer</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>City</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Total</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Payment</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Status</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(order => (
                    <tr key={order.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                      <td style={{ padding: '0.75rem', fontWeight: 500 }}>#{order.id.slice(0, 8)}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <div>
                          <p style={{ fontWeight: 500 }}>{(order as any).user?.full_name}</p>
                          <p style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{(order as any).user?.email}</p>
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem' }}>{order.city}</td>
                      <td style={{ padding: '0.75rem', fontWeight: 600 }}>{formatPrice(order.total)}</td>
                      <td style={{ padding: '0.75rem', textTransform: 'uppercase', fontSize: '0.75rem' }}>
                        {order.payment_method || 'COD'}
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <select
                          value={order.status}
                          onChange={e => handleUpdateOrderStatus(order.id, e.target.value)}
                          style={{
                            padding: '0.5rem',
                            borderRadius: '6px',
                            border: '1px solid var(--gray-200)',
                            fontSize: '0.875rem',
                            textTransform: 'capitalize',
                            background: order.status === 'delivered' ? 'var(--success-500)20' : 'white'
                          }}
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <Link to={`/order-confirmation/${order.id}`}>
                          <button style={{
                            padding: '0.5rem',
                            background: 'var(--gray-100)',
                            borderRadius: '6px',
                            color: 'var(--gray-600)'
                          }}>
                            <Eye size={16} />
                          </button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Categories Tab */}
        {activeTab === 'categories' && (
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
          }}>
            <h2 style={{ fontWeight: 600, marginBottom: '1.5rem' }}>Categories ({categories.length})</h2>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
              gap: '1rem'
            }}>
              {categories.map(cat => (
                <div key={cat.id} style={{
                  border: '1px solid var(--gray-200)',
                  borderRadius: '12px',
                  overflow: 'hidden'
                }}>
                  <div style={{ height: '150px', overflow: 'hidden' }}>
                      <ImageWithFallback
                        src={cat.image_url}
                        alt={cat.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                  </div>
                  <div style={{ padding: '1rem' }}>
                    <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{cat.name}</h3>
                    <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>
                      {products.filter(p => p.category_id === cat.id).length} products
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Vendors Tab */}
        {activeTab === 'vendors' && (
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
          }}>
            <h2 style={{ fontWeight: 600, marginBottom: '1.5rem' }}>
              Vendors ({vendors.length}) · {stats.pendingVendors} pending approval
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--gray-100)' }}>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Shop</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Location</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Products</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Sales</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Status</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vendors.map(vendor => (
                    <tr key={vendor.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                      <td style={{ padding: '0.75rem' }}>
                        <div>
                          <p style={{ fontWeight: 500 }}>{vendor.shop_name}</p>
                          <p style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{vendor.email}</p>
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem' }}>{vendor.city}</td>
                      <td style={{ padding: '0.75rem' }}>
                        {products.filter(p => p.vendor_id === vendor.id).length}
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        {vendor.total_sales.toLocaleString()} ETB
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <span style={{
                          padding: '0.25rem 0.75rem',
                          borderRadius: '20px',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                          background: vendor.status === 'approved' ? 'var(--success-500)20' : vendor.status === 'rejected' ? 'var(--error-500)20' : 'var(--warning-500)20',
                          color: vendor.status === 'approved' ? 'var(--success-600)' : vendor.status === 'rejected' ? 'var(--error-600)' : 'var(--warning-600)'
                        }}>
                          {vendor.status === 'approved' ? 'Approved' : vendor.status === 'rejected' ? 'Rejected' : 'Pending'}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        {!vendor.is_approved && rejectingVendorId !== vendor.id && (
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                              onClick={() => handleApproveVendor(vendor.id, true)}
                              style={{
                                padding: '0.5rem',
                                background: 'var(--success-100)',
                                borderRadius: '6px',
                                color: 'var(--success-600)',
                                cursor: 'pointer'
                              }}
                              title="Approve"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              onClick={() => setRejectingVendorId(vendor.id)}
                              style={{
                                padding: '0.5rem',
                                background: 'var(--error-100)',
                                borderRadius: '6px',
                                color: 'var(--error-600)',
                                cursor: 'pointer'
                              }}
                              title="Reject"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        )}
                        {rejectingVendorId === vendor.id && (
                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <input
                              type="text"
                              value={rejectionReason}
                              onChange={e => setRejectionReason(e.target.value)}
                              placeholder="Rejection reason..."
                              style={{
                                padding: '0.5rem',
                                border: '1px solid var(--gray-300)',
                                borderRadius: '4px',
                                fontSize: '0.875rem',
                                width: '180px'
                              }}
                            />
                            <button
                              onClick={() => handleApproveVendor(vendor.id, false)}
                              style={{
                                padding: '0.5rem',
                                background: 'var(--error-600)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '0.75rem'
                              }}
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => { setRejectingVendorId(null); setRejectionReason('') }}
                              style={{
                                padding: '0.5rem',
                                background: 'var(--gray-200)',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '0.75rem'
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Discounts Tab */}
        {(activeTab as string) === 'discounts' && (
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
          }}>
            <h2 style={{ fontWeight: 600, marginBottom: '1.5rem' }}>
              Discount Management ({products.filter(p => p.compare_at_price && p.compare_at_price > p.price).length} active discounts)
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--gray-100)' }}>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Product</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Category</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Current Price</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Original Price</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Discount</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products
                    .filter(p => p.compare_at_price && p.compare_at_price > p.price)
                    .map(product => {
                      const discountPercent = Math.round((1 - product.price / product.compare_at_price!) * 100)
                      return (
                        <tr key={product.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                          <td style={{ padding: '0.75rem', fontWeight: 500 }}>{product.name}</td>
                          <td style={{ padding: '0.75rem', color: 'var(--gray-600)' }}>{product.category?.name || 'N/A'}</td>
                          <td style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--error-600)' }}>{formatPrice(product.price)}</td>
                          <td style={{ padding: '0.75rem', color: 'var(--gray-500)' }}>
                            {editingDiscount === product.id ? (
                              <input
                                type="number"
                                defaultValue={product.compare_at_price || 0}
                                onChange={e => setDiscountValues({ ...discountValues, [product.id]: parseFloat(e.target.value) || 0 })}
                                style={{ width: '100px', padding: '0.25rem', border: '1px solid var(--gray-300)', borderRadius: '4px' }}
                              />
                            ) : (
                              formatPrice(product.compare_at_price || 0)
                            )}
                          </td>
                          <td style={{ padding: '0.75rem' }}>
                            <span style={{
                              padding: '0.25rem 0.75rem',
                              borderRadius: '20px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              background: 'var(--error-500)20',
                              color: 'var(--error-600)'
                            }}>
                              -{discountPercent}%
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem', display: 'flex', gap: '0.5rem' }}>
                            {editingDiscount === product.id ? (
                              <>
                                <button
                                  onClick={() => handleUpdateDiscount(product.id)}
                                  style={{
                                    padding: '0.5rem',
                                    background: 'var(--success-100)',
                                    borderRadius: '6px',
                                    color: 'var(--success-600)',
                                    cursor: 'pointer',
                                    border: 'none'
                                  }}
                                  title="Save"
                                >
                                  <Check size={16} />
                                </button>
                                <button
                                  onClick={() => setEditingDiscount(null)}
                                  style={{
                                    padding: '0.5rem',
                                    background: 'var(--gray-100)',
                                    borderRadius: '6px',
                                    color: 'var(--gray-600)',
                                    cursor: 'pointer',
                                    border: 'none'
                                  }}
                                  title="Cancel"
                                >
                                  <X size={16} />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  onClick={() => setEditingDiscount(product.id)}
                                  style={{
                                    padding: '0.5rem',
                                    background: 'var(--gray-100)',
                                    borderRadius: '6px',
                                    color: 'var(--gray-600)',
                                    cursor: 'pointer',
                                    border: 'none'
                                  }}
                                  title="Edit discount"
                                >
                                  <Edit size={16} />
                                </button>
                                <button
                                  onClick={() => handleRemoveDiscount(product.id)}
                                  style={{
                                    padding: '0.5rem',
                                    background: 'var(--error-100)',
                                    borderRadius: '6px',
                                    color: 'var(--error-600)',
                                    cursor: 'pointer',
                                    border: 'none'
                                  }}
                                  title="Remove discount"
                                >
                                  <X size={16} />
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  {products.filter(p => p.compare_at_price && p.compare_at_price > p.price).length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--gray-500)' }}>
                        No active discounts. Add a compare_at_price to products to create discounts.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
          }}>
            <h2 style={{ fontWeight: 600, marginBottom: '1.5rem' }}>
              Users ({profiles.length})
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--gray-100)' }}>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Name</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Email</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Phone</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>City</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Joined</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Admin</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {profiles.map(profile => {
                    const isUserAdmin = adminUsers.some((au: any) => au.user_id === profile.id)
                    return (
                      <tr key={profile.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                        <td style={{ padding: '0.75rem', fontWeight: 500 }}>{profile.full_name || 'N/A'}</td>
                        <td style={{ padding: '0.75rem', color: 'var(--gray-600)' }}>{profile.email || 'N/A'}</td>
                        <td style={{ padding: '0.75rem' }}>{profile.phone || 'N/A'}</td>
                        <td style={{ padding: '0.75rem' }}>{profile.city || 'N/A'}</td>
                        <td style={{ padding: '0.75rem', color: 'var(--gray-500)' }}>
                          {profile.created_at ? new Date(profile.created_at).toLocaleDateString() : 'N/A'}
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          {isUserAdmin ? (
                            <span style={{
                              padding: '0.25rem 0.75rem',
                              borderRadius: '20px',
                              fontSize: '0.75rem',
                              fontWeight: 500,
                              background: 'var(--success-500)20',
                              color: 'var(--success-600)'
                            }}>
                              Admin
                            </span>
                          ) : (
                            <span style={{
                              padding: '0.25rem 0.75rem',
                              borderRadius: '20px',
                              fontSize: '0.75rem',
                              fontWeight: 500,
                              background: 'var(--gray-200)',
                              color: 'var(--gray-600)'
                            }}>
                              User
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          {profile.id !== user?.id && (
                            <button
                              onClick={() => handleToggleAdmin(profile.id, isUserAdmin ? 'admin' : undefined)}
                              style={{
                                padding: '0.5rem 1rem',
                                borderRadius: '6px',
                                background: isUserAdmin ? 'var(--error-100)' : 'var(--success-100)',
                                color: isUserAdmin ? 'var(--error-600)' : 'var(--success-600)',
                                fontWeight: 500,
                                fontSize: '0.875rem',
                                cursor: 'pointer',
                                border: 'none'
                              }}
                            >
                              {isUserAdmin ? 'Remove Admin' : 'Make Admin'}
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
    </div>
  )
}
