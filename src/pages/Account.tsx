import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Package, LogOut, Shield, ChevronRight, Search, User, Settings, Bell, MessageSquare } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'
import { useToast } from '../hooks/useToast'
import { formatPrice, formatDate, sanitizeText } from '../lib/utils'
import ImageWithFallback from '../components/ImageWithFallback'
import { requestRefund, listUserRefunds } from '../lib/refunds'
import { createTicket, listUserTickets } from '../lib/support'
import { validators } from '../lib/validation'
import SEO from '../components/SEO'
import type { Order, OrderTracking, Notification, RefundRequest, SupportTicket } from '../types/database'

type Tab = 'overview' | 'orders' | 'account' | 'support' | 'admin'
type OrderFilter = 'all' | 'buy-again' | 'not-yet-shipped' | 'cancelled'

export default function Account() {
  const { user, signOut, isAdmin } = useAuth()
  const { showToast } = useToast()
  const { t } = useLanguage()
  const [orders, setOrders] = useState<(Order & { order_items: { quantity: number; product: { name: string; image_url: string; id: string } }[], tracking?: OrderTracking[] })[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<Tab>('overview')
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [editingField, setEditingField] = useState<string | null>(null)
  const [editValues, setEditValues] = useState({ name: '', email: '', phone: '', currentPassword: '', newPassword: '', confirmPassword: '' })
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [notificationsLoading, setNotificationsLoading] = useState(true)
  const [refunds, setRefunds] = useState<RefundRequest[]>([])
  const [refundOrderId, setRefundOrderId] = useState<string | null>(null)
  const [refundReason, setRefundReason] = useState('')
  const [submittingRefund, setSubmittingRefund] = useState(false)
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [ticketSubject, setTicketSubject] = useState('')
  const [ticketMessage, setTicketMessage] = useState('')
  const [submittingTicket, setSubmittingTicket] = useState(false)
  const [profilePhone, setProfilePhone] = useState<string>('')

  useEffect(() => {
    if (!user) return
    const fetchOrders = async () => {
      const { data } = await supabase
        .from('orders')
          .select('*, order_items(quantity, variant_label, unit_price, product:products(name, image_url, id)), tracking:order_tracking(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      if (data) setOrders(data as (Order & { order_items: { quantity: number; product: { name: string; image_url: string; id: string } }[], tracking?: OrderTracking[] })[])
      setLoading(false)
    }
    fetchOrders()
  }, [user])

  useEffect(() => {
    if (!user) return
    const fetchNotifications = async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10)
      if (data) setNotifications(data as Notification[])
      setNotificationsLoading(false)
    }
    fetchNotifications()
  }, [user])

  useEffect(() => {
    if (!user) return
    listUserRefunds(user.id).then(setRefunds)
  }, [user])

  useEffect(() => {
    if (!user) return
    listUserTickets(user.id).then(setTickets)
  }, [user])

  useEffect(() => {
    if (!user) return
    const fetchProfile = async () => {
      const { data } = await supabase.from('profiles').select('phone').eq('id', user.id).single()
      if (data?.phone) {
        setProfilePhone(data.phone)
      } else if (user.user_metadata?.phone) {
        setProfilePhone(user.user_metadata.phone)
      }
    }
    fetchProfile()
  }, [user])

  if (!user) {
    return null
  }

  const handleCreateTicket = async () => {
    if (!ticketSubject.trim() || !ticketMessage.trim()) {
      showToast('error', t('pleaseAddSubjectMessage'))
      return
    }
    setSubmittingTicket(true)
    try {
      const res = await createTicket(sanitizeText(ticketSubject.trim()), sanitizeText(ticketMessage.trim()))
      if (!res.ok) { showToast('error', res.error || 'Could not submit ticket.'); return }
      showToast('success', t('supportTicketSubmitted'))
      setTicketSubject('')
      setTicketMessage('')
      if (user) setTickets(await listUserTickets(user.id))
    } finally {
      setSubmittingTicket(false)
    }
  }

  const handleRequestRefund = async () => {
    if (!refundOrderId || !refundReason.trim()) {
      showToast('error', t('refundReasonRequired'))
      return
    }
    setSubmittingRefund(true)
    try {
      const res = await requestRefund(refundOrderId, sanitizeText(refundReason.trim()))
      if (!res.ok) { showToast('error', res.error || 'Could not submit refund request.'); return }
      showToast('success', t('refundRequestSubmitted'))
      setRefundOrderId(null)
      setRefundReason('')
      if (user) setRefunds(await listUserRefunds(user.id))
    } finally {
      setSubmittingRefund(false)
    }
  }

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
      phone: profilePhone || '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    })
  }

  const cancelEdit = () => {
    setEditingField(null)
    setPasswordSaving(false)
  }

  const saveEdit = async (field: string) => {
    try {
      if (field === 'name') {
        if (!editValues.name.trim()) {
          showToast('error', 'Name cannot be empty')
          return
        }
        await supabase.auth.updateUser({ data: { full_name: editValues.name.trim() } })
        showToast('success', 'Name updated')
        setEditingField(null)
      } else if (field === 'email') {
        if (!editValues.email.trim()) {
          showToast('error', 'Email cannot be empty')
          return
        }
        await supabase.auth.updateUser({ email: editValues.email.trim() })
        showToast('success', 'Email update requested. Please check your inbox.')
        setEditingField(null)
      } else if (field === 'phone') {
        await supabase.from('profiles').update({ phone: editValues.phone.trim() }).eq('id', user.id)
        setProfilePhone(editValues.phone.trim())
        showToast('success', 'Phone updated')
        setEditingField(null)
      } else if (field === 'password') {
        if (!editValues.currentPassword) {
          showToast('error', 'Please enter your current password.')
          return
        }
        const passwordError = validators.password(editValues.newPassword)
        if (passwordError) {
          showToast('error', passwordError)
          return
        }
        if (editValues.newPassword !== editValues.confirmPassword) {
          showToast('error', 'New password and confirm password do not match.')
          return
        }
        if (editValues.currentPassword === editValues.newPassword) {
          showToast('error', 'New password must be different from current password.')
          return
        }

        setPasswordSaving(true)
        // 1. Verify current password
        if (user.email) {
          const { error: verifyError } = await supabase.auth.signInWithPassword({
            email: user.email,
            password: editValues.currentPassword
          })
          if (verifyError) {
            setPasswordSaving(false)
            showToast('error', 'Current password is incorrect. Please try again.')
            return
          }
        }

        // 2. Update to new password
        const { error: updateError } = await supabase.auth.updateUser({ password: editValues.newPassword })
        if (updateError) {
          setPasswordSaving(false)
          showToast('error', updateError.message || 'Failed to update password')
          return
        }

        showToast('success', 'Password changed successfully!')
        setPasswordSaving(false)
        setEditingField(null)
      }
    } catch (err: any) {
      setPasswordSaving(false)
      showToast('error', err?.message || 'Failed to update')
    }
  }

  const filteredOrders = getFilteredOrders()

  return (
    <div className="account-page">
      <SEO title="My Account | MudayHub" noindex={true} />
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
                 <span>{t('overview')}</span>
               </button>
               <button
                className={`account-nav__item ${activeTab === 'orders' ? 'account-nav__item--active' : ''}`}
                onClick={() => setActiveTab('orders')}
              >
                <Package size={18} />
                 <span>{t('yourOrders')}</span>
               </button>
              {isAdmin && (
                <button
                  className={`account-nav__item ${activeTab === 'admin' ? 'account-nav__item--active' : ''}`}
                  onClick={() => setActiveTab('admin')}
                >
                  <Shield size={18} />
                   <span>{t('adminPanel')}</span>
                 </button>
              )}
              <button
                className={`account-nav__item ${activeTab === 'support' ? 'account-nav__item--active' : ''}`}
                onClick={() => setActiveTab('support')}
              >
                <MessageSquare size={18} />
                 <span>{t('support')}</span>
               </button>
               <button
                className={`account-nav__item ${activeTab === 'account' ? 'account-nav__item--active' : ''}`}
                onClick={() => setActiveTab('account')}
              >
                <User size={18} />
                 <span>{t('accountSettings')}</span>
               </button>
               <button className="account-nav__item account-nav__item--danger" onClick={handleSignOut}>
                 <LogOut size={18} />
                 <span>{t('signOut')}</span>
               </button>
            </nav>
          </div>

          {/* Main Content */}
          <div className="account-content">
            {activeTab === 'overview' && (
              <div className="account-overview">
                 <h1 className="account-title">{t('yourAccount')}</h1>
                 <div className="account-welcome">
                   <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                     <h2>{t('welcomeBackName', { name: user.user_metadata?.full_name || user.email?.split('@')[0] || t('customer') })}</h2>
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
                   <p>{t('manageAccount')}</p>
                 </div>

                <div className="account-welcome" style={{ marginTop: '1.5rem' }}>
                     <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                     <Bell size={20} />
                     {t('notifications')}
                   </h2>
                  {notificationsLoading ? (
                    <div className="account-skeleton-list">
                      {[...Array(2)].map((_, i) => <div key={i} className="account-skeleton" style={{ height: '56px' }} />)}
                    </div>
                     ) : notifications.length === 0 ? (
                     <p style={{ color: 'var(--gray-500)' }}>{t('noNotificationsYet')}</p>
                  ) : (
                    <div className="account-notification-list">
                      {notifications.map(notification => (
                        <div key={notification.id} className="account-notification">
                          <div className="account-notification__icon">
                            <Bell size={16} color={notification.read ? 'var(--gray-400)' : 'var(--brand-primary-600)'} />
                          </div>
                          <div className="account-notification__content">
                            <div className="account-notification__title">
                              {notification.title}
                              {!notification.read && <span className="account-notification__dot" />}
                            </div>
                            <div className="account-notification__body">{notification.body}</div>
                            <div className="account-notification__date">{formatDate(notification.created_at)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="account-orders">
                <div className="account-orders__header">
                  <h1 className="account-title">{t('yourOrders')}</h1>
                  <div className="account-orders__search">
                    <div style={{ position: 'relative' }}>
                      <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-500)' }} />
                     <input
                         type="text"
                         placeholder={t('searchAllOrders')}
                         className="account-search-input"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSearch()}
                      />
                    </div>
                     <button onClick={handleSearch} className="account-search-btn">{t('search')}</button>
                   </div>
                </div>

                 <div className="account-tabs">
                   <button className={`account-tab ${orderFilter === 'all' ? 'account-tab--active' : ''}`} onClick={() => setOrderFilter('all')}>{t('allOrders')}</button>
                   <button className={`account-tab ${orderFilter === 'buy-again' ? 'account-tab--active' : ''}`} onClick={() => setOrderFilter('buy-again')}>{t('buyAgain')}</button>
                   <button className={`account-tab ${orderFilter === 'not-yet-shipped' ? 'account-tab--active' : ''}`} onClick={() => setOrderFilter('not-yet-shipped')}>{t('notYetShipped')}</button>
                   <button className={`account-tab ${orderFilter === 'cancelled' ? 'account-tab--danger' : ''}`} onClick={() => setOrderFilter('cancelled')}>{t('cancelled')}</button>
                 </div>

                 <p className="account-orders__count">{t('ordersPlaced', { count: filteredOrders.length })}</p>

                {loading ? (
                  <div className="account-skeleton-list">
                    {[...Array(3)].map((_, i) => <div key={i} className="account-skeleton" />)}
                  </div>
                ) : filteredOrders.length === 0 ? (
                   <div className="account-empty">
                     <Package size={48} color="var(--gray-400)" />
                     <h3>{t('noOrdersFound')}</h3>
                     <Link to="/products" className="account-empty__link">{t('startShoppingLabel')}</Link>
                   </div>
                ) : (
                  <div className="account-order-list">
                    {filteredOrders.map(order => (
                      <div key={order.id} className={`account-order-card ${order.status === 'cancelled' ? 'account-order-card--cancelled' : ''}`}>
                        <div className="account-order-header">
                          <div className="account-order-meta">
                            <div>
                               <div className="account-order-label">{t('orderPlaced')}</div>
                              <div className="account-order-value">{formatDate(order.created_at)}</div>
                            </div>
                            <div>
                               <div className="account-order-label">{t('totalLabel')}</div>
                              <div className="account-order-value">{formatPrice(order.total)}</div>
                            </div>
                            <div>
                               <div className="account-order-label">{t('dispatchTo')}</div>
                              <div className="account-order-value account-order-value--link">
                                {user.user_metadata?.full_name || 'Customer'} <ChevronRight size={14} />
                              </div>
                            </div>
                          </div>
                          <div className="account-order-id">
                             <div className="account-order-label">{t('orderId', { id: order.id.slice(0, 13).toUpperCase() })}</div>
                             <div className="account-order-actions">
                                <Link to={`/order-confirmation/${order.id}`} className="account-order-link">{t('viewDetails')}</Link>
                                <span className="account-order-sep">|</span>
                                <Link to={`/invoice/${order.id}`} className="account-order-link">{t('invoice')}</Link>
                             </div>
                          </div>
                        </div>

                        <div className="account-order-body">
                           <div className="account-order-status">
                              <h3 style={{ color: getStatusColor(order.status) }}>
                                {order.status === 'delivered' ? t('delivered') : order.status === 'shipped' ? t('arrivingSoon') : order.status}
                              </h3>
                             <span className="account-status-badge" style={{ background: getStatusBg(order.status), color: getStatusColor(order.status) }}>
                               {order.status}
                             </span>
                             {(() => {
                               const r = refunds.find(x => x.order_id === order.id)
                               if (!r) return null
                               const color: Record<string, string> = { requested: 'var(--warning-600)', approved: 'var(--info-600)', rejected: 'var(--error-600)', refunded: 'var(--success-600)' }
                               return (
                                  <span className="account-status-badge" style={{ background: (color[r.status] || 'var(--gray-600)') + '20', color: color[r.status] || 'var(--gray-600)', marginLeft: '0.5rem', textTransform: 'capitalize' }}>
                                    {t('refund')}: {r.status}
                                  </span>
                               )
                             })()}
                           </div>
                           <p className="account-order-desc">
                             {order.status === 'delivered' ? t('yourPackageInfo') : t('trackPackageInfo')}
                           </p>

                          <div className="account-order-content">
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
                                    {item.variant_label && (
                                      <div className="account-order-item__qty">{item.variant_label}</div>
                                    )}
                                    <div className="account-order-item__qty">Qty: {item.quantity}</div>
                                    <div className="account-order-item__actions">
                                      <button
                                        className="account-pill-btn"
                                        disabled={!['shipped', 'delivered'].includes(order.status)}
                                        onClick={() => setRefundOrderId(order.id)}
                                      >
                                        {t('returnOrReplace')}
                                      </button>
                                      <button onClick={() => showToast('info', t('giftReceiptComingSoon'))} className="account-pill-btn">{t('shareGiftReceipt')}</button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>

                            <div className="account-order-actions-col">
                              <Link to="/order-tracking"><button className="btn-accent account-action-btn">{t('trackPackage')}</button></Link>
                              {order.order_items[0]?.product?.id && (
                                <Link to={`/product/${order.order_items[0].product.id}#reviews`} className="account-outline-btn">
                                  {t('writeProductReview')}
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'orders' && refundOrderId && (
              <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }} onClick={() => setRefundOrderId(null)}>
                <div style={{ background: 'white', borderRadius: 'var(--radius-lg)', padding: '2rem', maxWidth: '440px', width: '100%' }} onClick={e => e.stopPropagation()}>
                   <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>{t('requestRefund')}</h2>
                   <p style={{ color: 'var(--gray-600)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                     {t('tellUsRefundReason', { id: refundOrderId.slice(0, 8) })}
                   </p>
                  <textarea
                    value={refundReason}
                    onChange={e => setRefundReason(e.target.value)}
                    placeholder="Reason for refund…"
                    style={{ width: '100%', minHeight: '110px', padding: '0.75rem', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-md)', outline: 'none', fontSize: '0.9375rem' }}
                  />
                     <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem', justifyContent: 'flex-end' }}>
                     <button className="btn-secondary" onClick={() => setRefundOrderId(null)}>{t('cancel')}</button>
                     <button className="btn-primary" disabled={submittingRefund} onClick={handleRequestRefund}>
                       {submittingRefund ? t('submitting') : t('submitRequest')}
                     </button>
                   </div>
                </div>
              </div>
            )}

            {activeTab === 'support' && (
              <div className="account-orders">
                 <h1 className="account-title">{t('supportTitle')}</h1>
                 <p className="account-orders__count">{t('needHelp')}</p>

                <div className="account-settings__section">
                   <h2 className="account-settings__heading">{t('newSupportRequest')}</h2>
                  <div className="account-settings__list">
                    <div className="account-setting-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.75rem' }}>
                       <input
                         value={ticketSubject}
                         onChange={e => setTicketSubject(e.target.value)}
                         placeholder={t('subjectPlaceholder')}
                         className="account-setting-input"
                      />
                       <textarea
                         value={ticketMessage}
                         onChange={e => setTicketMessage(e.target.value)}
                         placeholder={t('describeIssuePlaceholder')}
                         style={{ minHeight: '110px', padding: '0.75rem', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-md)', outline: 'none', fontSize: '0.9375rem', fontFamily: 'inherit' }}
                       />
                      <div>
                         <button className="btn-primary" disabled={submittingTicket} onClick={handleCreateTicket}>
                           {submittingTicket ? t('submitting') : t('submitRequest')}
                         </button>
                      </div>
                    </div>
                  </div>
                </div>

                 <h2 className="account-settings__heading" style={{ marginTop: '2rem' }}>{t('yourTickets')}</h2>
                 {tickets.length === 0 ? (
                   <p style={{ color: 'var(--gray-500)' }}>{t('noSupportRequestsYet')}</p>
                ) : (
                  <div className="account-order-list">
                     {tickets.map(ticket => (
                       <div key={ticket.id} className="account-order-card">
                         <div className="account-order-header">
                           <div className="account-order-meta">
                              <div>
                                <div className="account-order-label">{t('subjectLabel')}</div>
                               <div className="account-order-value">{ticket.subject}</div>
                             </div>
                              <div>
                                <div className="account-order-label">{t('statusLabel')}</div>
                               <span className="account-status-badge" style={{ textTransform: 'capitalize' }}>{ticket.status}</span>
                             </div>
                           </div>
                           <div className="account-order-id">
                             <div className="account-order-label">#{ticket.id.slice(0, 13).toUpperCase()}</div>
                             <div className="account-order-label">{formatDate(ticket.created_at)}</div>
                           </div>
                        </div>
                         <div className="account-order-body">
                           <p style={{ color: 'var(--gray-700)', whiteSpace: 'pre-wrap' }}>{ticket.message}</p>
                           {ticket.admin_reply && (
                             <div style={{ marginTop: '0.75rem', padding: '0.75rem 1rem', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)', borderLeft: '3px solid var(--brand-primary)' }}>
                                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--brand-primary-700)', marginBottom: '0.25rem' }}>{t('replyFromGebeya')}</div>
                               <div style={{ color: 'var(--gray-800)', whiteSpace: 'pre-wrap' }}>{ticket.admin_reply}</div>
                             </div>
                           )}
                         </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'account' && (
              <div className="account-settings">
                 <h1 className="account-title">{t('accountSettings')}</h1>

                 <div className="account-settings__section">
                   <h2 className="account-settings__heading">{t('profileInformation')}</h2>
                  <div className="account-settings__list">
                    <div className="account-setting-row">
                      <div>
                         <div className="account-setting-label">{t('nameLabel')}</div>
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
                         <div className="account-setting-label">{t('emailLabel')}</div>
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
                         <div className="account-setting-label">{t('primaryMobile')}</div>
                        {editingField === 'phone' ? (
                           <input
                             type="tel"
                             value={editValues.phone}
                             onChange={e => setEditValues({ ...editValues, phone: e.target.value })}
                             placeholder={t('phonePlaceholder')}
                            className="account-setting-input"
                          />
                        ) : (
                          <div className="account-setting-value">
                            {profilePhone || <span style={{ color: 'var(--gray-400)', fontStyle: 'italic' }}>Not provided yet</span>}
                          </div>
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
                   <h2 className="account-settings__heading">{t('security')}</h2>
                  <div className="account-settings__list">
                    <div className="account-setting-row" style={editingField === 'password' ? { flexDirection: 'column', alignItems: 'stretch' } : {}}>
                      <div style={{ width: '100%' }}>
                         <div className="account-setting-label">{t('passwordLabel')}</div>
                        {editingField === 'password' ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem', width: '100%' }}>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Current Password</label>
                              <input
                                type="password"
                                value={editValues.currentPassword}
                                onChange={e => setEditValues({ ...editValues, currentPassword: e.target.value })}
                                placeholder="Enter your current password"
                                className="account-setting-input"
                                style={{ maxWidth: '100%', width: '100%' }}
                              />
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>New Password (12+ characters, mixed case, number, symbol)</label>
                              <input
                                type="password"
                                value={editValues.newPassword}
                                onChange={e => setEditValues({ ...editValues, newPassword: e.target.value })}
                                placeholder={t('enterNewPassword')}
                                className="account-setting-input"
                                style={{ maxWidth: '100%', width: '100%' }}
                              />
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Confirm New Password</label>
                              <input
                                type="password"
                                value={editValues.confirmPassword}
                                onChange={e => setEditValues({ ...editValues, confirmPassword: e.target.value })}
                                placeholder="Re-enter new password"
                                className="account-setting-input"
                                style={{ maxWidth: '100%', width: '100%' }}
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="account-setting-value">••••••••</div>
                        )}
                      </div>
                      {editingField === 'password' ? (
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => saveEdit('password')}
                            disabled={passwordSaving}
                            className="account-edit-btn account-edit-btn--save"
                            style={{ minWidth: '120px' }}
                          >
                            {passwordSaving ? "Verifying..." : "Save Password"}
                          </button>
                          <button
                            onClick={cancelEdit}
                            disabled={passwordSaving}
                            className="account-edit-btn account-edit-btn--cancel"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button onClick={() => startEdit('password')} className="account-edit-btn">Edit</button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="account-settings__section">
                   <h2 className="account-settings__heading account-settings__heading--danger">{t('dangerZone')}</h2>
                  <div className="account-settings__list">
                    <div className="account-setting-row">
                      <div>
                         <div className="account-setting-label">{t('signOutLabel')}</div>
                         <div className="account-setting-value">{t('securelyLogout')}</div>
                       </div>
                       <button onClick={handleSignOut} className="account-danger-btn">{t('signOut')}</button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'admin' && isAdmin && (
              <div className="account-admin">
                 <h1 className="account-title">{t('adminPanel')}</h1>
                <div style={{
                  background: 'white',
                  borderRadius: '12px',
                  padding: '2rem',
                  border: '1px solid var(--gray-200)'
                }}>
                   <p style={{ marginBottom: '1.5rem', color: 'var(--gray-600)' }}>
                     {t('accessAdminDashboard')}
                   </p>
                  <Link to="/admin">
                    <button style={{
                      padding: '1rem 2rem',
                      background: 'var(--brand-primary)',
                      color: 'white',
                      borderRadius: '8px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '1rem'
                    }}>
                       <Shield size={20} />
                       {t('openFullAdminDashboard')}
                       <ChevronRight size={18} />
                    </button>
                  </Link>

                  <div style={{
                    marginTop: '2rem',
                    paddingTop: '2rem',
                    borderTop: '1px solid var(--gray-200)'
                  }}>
                     <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>{t('quickAdminStats')}</h3>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: '1rem'
                    }}>
                       {[
                         { label: t('totalOrders'), value: orders.length, color: 'var(--brand-primary)' },
                         { label: t('pending'), value: orders.filter(o => o.status === 'pending').length, color: 'var(--warning-600)' },
                         { label: t('deliveredLabel'), value: orders.filter(o => o.status === 'delivered').length, color: 'var(--success-600)' }
                       ].map((stat, idx) => (
                        <div key={idx} style={{
                          background: 'var(--gray-50)',
                          padding: '1.25rem',
                          borderRadius: '8px',
                          border: '1px solid var(--gray-200)'
                        }}>
                          <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginBottom: '0.5rem' }}>
                            {stat.label}
                          </div>
                          <div style={{ fontSize: '2rem', fontWeight: 700, color: stat.color }}>
                            {stat.value}
                          </div>
                        </div>
                      ))}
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
