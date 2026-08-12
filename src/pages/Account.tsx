import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Package, LogOut, Shield, ChevronRight, Search, User, Settings } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { formatPrice, formatDate } from '../lib/utils'
import ImageWithFallback from '../components/ImageWithFallback'
import type { Order, OrderTracking } from '../types/database'

type Tab = 'overview' | 'orders' | 'account'
type OrderFilter = 'all' | 'buy-again' | 'not-yet-shipped' | 'cancelled'

export default function Account() {
  const { user, signOut, isAdmin } = useAuth()
  const { showToast } = useToast()
  const [orders, setOrders] = useState<(Order & { order_items: { quantity: number; product: { name: string; image_url: string; id: string } }[], tracking?: OrderTracking[] })[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<Tab>('overview')
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [editingField, setEditingField] = useState<string | null>(null)
  const [editValues, setEditValues] = useState({ name: '', email: '', phone: '', password: '' })

  if (!user) {
    return null
  }

  useEffect(() => {
    if (!user) return
    const fetchOrders = async () => {
      const { data } = await supabase
        .from('orders')
        .select('*, order_items(quantity, product:products(name, image_url, id)), tracking:order_tracking(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      if (data) setOrders(data as (Order & { order_items: { quantity: number; product: { name: string; image_url: string; id: string } }[], tracking?: OrderTracking[] })[])
      setLoading(false)
    }
    fetchOrders()
  }, [user])

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = { pending: 'var(--warning-600)', confirmed: 'var(--brand-primary-600)', processing: 'var(--brand-primary-700)', shipped: 'var(--info-600)', delivered: 'var(--success-600)', cancelled: 'var(--error-600)' }
    return colors[status] || 'var(--gray-600)'
  }

  const getStatusBg = (status: string) => {
    const colors: Record<string, string> = { pending: 'var(--warning-500)20', confirmed: 'var(--primary-500)20', processing: 'var(--brand-primary-700)20', shipped: 'var(--info-500)20', delivered: 'var(--success-500)20', cancelled: 'var(--error-500)20' }
    return colors[status] || 'var(--gray-200)'
  }

  const handleSignOut = async () => {
    await signOut()
  }

  const getFilteredOrders = () => {
    let filtered = orders

    if (orderFilter === 'cancelled') {
      filtered = filtered.filter(o => o.status === 'cancelled')
    } else if (orderFilter === 'not-yet-shipped') {
      filtered = filtered.filter(o => !['delivered', 'cancelled'].includes(o.status))
    } else if (orderFilter === 'buy-again') {
      const deliveredProductIds = new Set(
        filtered
          .filter(o => o.status === 'delivered')
          .flatMap(o => o.order_items?.map(i => i.product?.id).filter((id): id is string => !!id) as string[])
      )
      filtered = filtered.filter(o => o.order_items?.some(i => {
        const pid = i.product?.id
        return pid && deliveredProductIds.has(pid)
      }))
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      filtered = filtered.filter(o =>
        o.id.toLowerCase().includes(q) ||
        o.order_items?.some(i => i.product?.name?.toLowerCase().includes(q))
      )
    }

    return filtered
  }

  const handleSearch = () => {
    setSearchQuery(searchQuery)
  }

  const startEdit = (field: string) => {
    setEditingField(field)
    setEditValues({
      name: user?.user_metadata?.full_name || '',
      email: user?.email || '',
      phone: '',
      password: ''
    })
  }

  const cancelEdit = () => {
    setEditingField(null)
  }

  const saveEdit = async (field: string) => {
    try {
      if (field === 'name') {
        await supabase.auth.updateUser({ data: { full_name: editValues.name } })
        showToast('success', 'Name updated')
      } else if (field === 'email') {
        await supabase.auth.updateUser({ email: editValues.email })
        showToast('success', 'Email updated. Please check your inbox to confirm.')
      } else if (field === 'phone') {
        await supabase.from('profiles').update({ phone: editValues.phone }).eq('id', user.id)
        showToast('success', 'Phone updated')
      } else if (field === 'password') {
        await supabase.auth.updateUser({ password: editValues.password })
        showToast('success', 'Password updated')
      }
      setEditingField(null)
    } catch (err) {
      showToast('error', 'Failed to update')
    }
  }

  const filteredOrders = getFilteredOrders()

  return (
    <div className="account-page">
      <div className="container">
        <div className="account-layout">
          {/* Sidebar */}
          <div className="account-sidebar">
            <div className="account-sidebar__header">
              <div className="account-avatar">
                <User size={24} color="white" />
              </div>
              <div className="account-sidebar__user">
                <div className="account-sidebar__name">{user.user_metadata?.full_name || 'Customer'}</div>
                <div className="account-sidebar__email">{user.email}</div>
              </div>
            </div>

            <nav className="account-nav">
              <button
                className={`account-nav__item ${activeTab === 'overview' ? 'account-nav__item--active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                <Settings size={18} />
                <span>Overview</span>
              </button>
              <button
                className={`account-nav__item ${activeTab === 'orders' ? 'account-nav__item--active' : ''}`}
                onClick={() => setActiveTab('orders')}
              >
                <Package size={18} />
                <span>Your Orders</span>
              </button>
              <button
                className={`account-nav__item ${activeTab === 'account' ? 'account-nav__item--active' : ''}`}
                onClick={() => setActiveTab('account')}
              >
                <Shield size={18} />
                <span>Account Settings</span>
              </button>
              <button className="account-nav__item account-nav__item--danger" onClick={handleSignOut}>
                <LogOut size={18} />
                <span>Sign Out</span>
              </button>
            </nav>
          </div>

          {/* Main Content */}
          <div className="account-content">
            {activeTab === 'overview' && (
              <div className="account-overview">
                <h1 className="account-title">Your Account</h1>
                <div className="account-welcome">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <h2>Welcome back, {user.user_metadata?.full_name || 'Customer'}!</h2>
                    {isAdmin && (
                      <span style={{
                        padding: '0.375rem 0.875rem',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        background: 'var(--brand-primary-50)',
                        color: 'var(--brand-primary-700)',
                        border: '1px solid var(--brand-primary-200)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                      }}>
                        Admin
                      </span>
                    )}
                  </div>
                  <p>Manage your orders, personal information, and preferences from here.</p>
                  {isAdmin && (
                    <div style={{ marginTop: '1.5rem' }}>
                      <Link to="/admin">
                        <button style={{
                          padding: '0.875rem 1.75rem',
                          background: 'var(--gray-900)',
                          color: 'white',
                          borderRadius: '8px',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}>
                          <Shield size={18} />
                          Open Admin Panel
                        </button>
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="account-orders">
                <div className="account-orders__header">
                  <h1 className="account-title">Your Orders</h1>
                  <div className="account-orders__search">
                    <div style={{ position: 'relative' }}>
                      <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-500)' }} />
                      <input
                        type="text"
                        placeholder="Search all orders"
                        className="account-search-input"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSearch()}
                      />
                    </div>
                    <button onClick={handleSearch} className="account-search-btn">Search</button>
                  </div>
                </div>

                <div className="account-tabs">
                  <button className={`account-tab ${orderFilter === 'all' ? 'account-tab--active' : ''}`} onClick={() => setOrderFilter('all')}>All Orders</button>
                  <button className={`account-tab ${orderFilter === 'buy-again' ? 'account-tab--active' : ''}`} onClick={() => setOrderFilter('buy-again')}>Buy Again</button>
                  <button className={`account-tab ${orderFilter === 'not-yet-shipped' ? 'account-tab--active' : ''}`} onClick={() => setOrderFilter('not-yet-shipped')}>Not Yet Shipped</button>
                  <button className={`account-tab ${orderFilter === 'cancelled' ? 'account-tab--danger' : ''}`} onClick={() => setOrderFilter('cancelled')}>Cancelled</button>
                </div>

                <p className="account-orders__count">{filteredOrders.length} orders placed in the past 3 months</p>

                {loading ? (
                  <div className="account-skeleton-list">
                    {[...Array(3)].map((_, i) => <div key={i} className="account-skeleton" />)}
                  </div>
                ) : filteredOrders.length === 0 ? (
                  <div className="account-empty">
                    <Package size={48} color="var(--gray-400)" />
                    <h3>No orders found.</h3>
                    <Link to="/products" className="account-empty__link">Start shopping</Link>
                  </div>
                ) : (
                  <div className="account-order-list">
                    {filteredOrders.map(order => (
                      <div key={order.id} className={`account-order-card ${order.status === 'cancelled' ? 'account-order-card--cancelled' : ''}`}>
                        <div className="account-order-header">
                          <div className="account-order-meta">
                            <div>
                              <div className="account-order-label">Order Placed</div>
                              <div className="account-order-value">{formatDate(order.created_at)}</div>
                            </div>
                            <div>
                              <div className="account-order-label">Total</div>
                              <div className="account-order-value">{formatPrice(order.total)}</div>
                            </div>
                            <div>
                              <div className="account-order-label">Dispatch to</div>
                              <div className="account-order-value account-order-value--link">
                                {user.user_metadata?.full_name || 'Customer'} <ChevronRight size={14} />
                              </div>
                            </div>
                          </div>
                          <div className="account-order-id">
                            <div className="account-order-label">Order # {order.id.slice(0, 13).toUpperCase()}</div>
                            <div className="account-order-actions">
                              <Link to={`/order-confirmation/${order.id}`} className="account-order-link">View details</Link>
                              <span className="account-order-sep">|</span>
                              <span className="account-order-link">Invoice</span>
                            </div>
                          </div>
                        </div>

                        <div className="account-order-body">
                          <div className="account-order-status">
                            <h3 style={{ color: getStatusColor(order.status) }}>
                              {order.status === 'delivered' ? 'Delivered' : order.status === 'shipped' ? 'Arriving soon' : order.status}
                            </h3>
                            <span className="account-status-badge" style={{ background: getStatusBg(order.status), color: getStatusColor(order.status) }}>
                              {order.status}
                            </span>
                          </div>
                          <p className="account-order-desc">
                            {order.status === 'delivered' ? 'Your package was left near the front door or porch.' : 'Track your package for more detailed information.'}
                          </p>

                          <div className="account-order-items">
                            {order.order_items.map((item, idx) => (
                              <div key={idx} className="account-order-item">
                                <Link to={`/product/${item.product?.id}`} className="account-order-item__image">
                                  <ImageWithFallback src={item.product?.image_url} alt={item.product?.name || 'Product'} />
                                </Link>
                                <div className="account-order-item__info">
                                  <Link to={`/product/${item.product?.id}`} className="account-order-item__name">
                                    {item.product?.name}
                                  </Link>
                                  <div className="account-order-item__qty">Qty: {item.quantity}</div>
                                  <div className="account-order-item__actions">
                                    <button className="account-pill-btn">Return or replace items</button>
                                    <button onClick={() => showToast('info', 'Gift receipt sharing coming soon. Please contact support.')} className="account-pill-btn">Share gift receipt</button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="account-order-actions-col">
                            <Link to="/order-tracking"><button className="btn-accent account-action-btn">Track package</button></Link>
                            <button onClick={() => showToast('info', 'Please visit the product page to write a review.')} className="account-outline-btn">Write a product review</button>
                            <button className="account-outline-btn">Hide order</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'account' && (
              <div className="account-settings">
                <h1 className="account-title">Account Settings</h1>

                <div className="account-settings__section">
                  <h2 className="account-settings__heading">Profile Information</h2>
                  <div className="account-settings__list">
                    <div className="account-setting-row">
                      <div>
                        <div className="account-setting-label">Name</div>
                        {editingField === 'name' ? (
                          <input
                            type="text"
                            value={editValues.name}
                            onChange={e => setEditValues({ ...editValues, name: e.target.value })}
                            className="account-setting-input"
                          />
                        ) : (
                          <div className="account-setting-value">{user.user_metadata?.full_name || 'Customer'}</div>
                        )}
                      </div>
                      {editingField === 'name' ? (
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button onClick={() => saveEdit('name')} className="account-edit-btn account-edit-btn--save">Save</button>
                          <button onClick={cancelEdit} className="account-edit-btn account-edit-btn--cancel">Cancel</button>
                        </div>
                      ) : (
                        <button onClick={() => startEdit('name')} className="account-edit-btn">Edit</button>
                      )}
                    </div>
                    <div className="account-setting-row">
                      <div>
                        <div className="account-setting-label">Email</div>
                        {editingField === 'email' ? (
                          <input
                            type="email"
                            value={editValues.email}
                            onChange={e => setEditValues({ ...editValues, email: e.target.value })}
                            className="account-setting-input"
                          />
                        ) : (
                          <div className="account-setting-value">{user.email}</div>
                        )}
                      </div>
                      {editingField === 'email' ? (
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button onClick={() => saveEdit('email')} className="account-edit-btn account-edit-btn--save">Save</button>
                          <button onClick={cancelEdit} className="account-edit-btn account-edit-btn--cancel">Cancel</button>
                        </div>
                      ) : (
                        <button onClick={() => startEdit('email')} className="account-edit-btn">Edit</button>
                      )}
                    </div>
                    <div className="account-setting-row">
                      <div>
                        <div className="account-setting-label">Primary mobile number</div>
                        {editingField === 'phone' ? (
                          <input
                            type="tel"
                            value={editValues.phone}
                            onChange={e => setEditValues({ ...editValues, phone: e.target.value })}
                            placeholder="+251 9XX XXX XXX"
                            className="account-setting-input"
                          />
                        ) : (
                          <div className="account-setting-value">+251 911 *** ***</div>
                        )}
                      </div>
                      {editingField === 'phone' ? (
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button onClick={() => saveEdit('phone')} className="account-edit-btn account-edit-btn--save">Save</button>
                          <button onClick={cancelEdit} className="account-edit-btn account-edit-btn--cancel">Cancel</button>
                        </div>
                      ) : (
                        <button onClick={() => startEdit('phone')} className="account-edit-btn">Edit</button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="account-settings__section">
                  <h2 className="account-settings__heading">Security</h2>
                  <div className="account-settings__list">
                    <div className="account-setting-row">
                      <div>
                        <div className="account-setting-label">Password</div>
                        {editingField === 'password' ? (
                          <input
                            type="password"
                            value={editValues.password}
                            onChange={e => setEditValues({ ...editValues, password: e.target.value })}
                            placeholder="Enter new password"
                            className="account-setting-input"
                          />
                        ) : (
                          <div className="account-setting-value">********</div>
                        )}
                      </div>
                      {editingField === 'password' ? (
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button onClick={() => saveEdit('password')} className="account-edit-btn account-edit-btn--save">Save</button>
                          <button onClick={cancelEdit} className="account-edit-btn account-edit-btn--cancel">Cancel</button>
                        </div>
                      ) : (
                        <button onClick={() => startEdit('password')} className="account-edit-btn">Edit</button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="account-settings__section">
                  <h2 className="account-settings__heading account-settings__heading--danger">Danger Zone</h2>
                  <div className="account-settings__list">
                    <div className="account-setting-row">
                      <div>
                        <div className="account-setting-label">Sign Out</div>
                        <div className="account-setting-value">Securely log out of your account on this device.</div>
                      </div>
                      <button onClick={handleSignOut} className="account-danger-btn">Sign Out</button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}