import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Package, ShoppingCart, DollarSign, TrendingUp,
  Eye, X, Check, Store, RefreshCw, Edit,
  AlertCircle, ShieldOff, Wallet, Loader2,
  Undo2, Bell, ChevronDown
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import ImageWithFallback from '../components/ImageWithFallback'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { formatPrice } from '../lib/utils'
import { processPayout } from '../lib/payouts'
import { listCoupons, upsertCoupon, deleteCoupon, isCouponValid } from '../lib/coupons'
import { listAllRefunds, processRefund } from '../lib/refunds'
import { listAllTickets, replyTicket } from '../lib/support'
import { listAllBundles, upsertBundle, deleteBundle } from '../lib/bundles'
import { logAudit } from '../lib/audit'
import type { Product, Category, Order, Vendor, Coupon, RefundRequest, SupportTicket, Bundle } from '../types/database'

type TabType = 'overview' | 'orders' | 'categories' | 'vendors' | 'users' | 'discounts' | 'payouts' | 'coupons' | 'refunds' | 'analytics' | 'support' | 'bundles'

const TABS: { id: TabType; label: string }[] = [
  { id: 'overview',   label: 'Overview'    },
  { id: 'orders',     label: 'Orders'      },
  { id: 'analytics',  label: 'Analytics'   },
  { id: 'categories', label: 'Categories'  },
  { id: 'vendors',    label: 'Vendors'     },
  { id: 'users',      label: 'Users'       },
  { id: 'discounts',  label: 'Discounts'   },
  { id: 'coupons',    label: 'Coupons'     },
  { id: 'payouts',    label: 'Payouts'     },
  { id: 'refunds',    label: 'Refunds'     },
  { id: 'support',    label: 'Support'     },
  { id: 'bundles',    label: 'Bundles'     },
]

const TAB_LABELS: Record<TabType, string> = TABS.reduce((acc, t) => {
  acc[t.id] = t.label
  return acc
}, {} as Record<TabType, string>)

// Collapse the long tab list into a few dropdown groups so the nav bar
// doesn't stretch across the whole width.
const NAV_GROUPS: { label: string; tabs: TabType[] }[] = [
  { label: 'Overview', tabs: ['overview', 'analytics'] },
  { label: 'Catalog', tabs: ['categories', 'bundles'] },
  { label: 'Commerce', tabs: ['orders', 'discounts', 'coupons', 'payouts', 'refunds'] },
  { label: 'People', tabs: ['vendors', 'users', 'support'] },
]

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    delivered: 'badge-success',
    approved:  'badge-success',
    confirmed: 'badge-success',
    pending:   'badge-warning',
    processing:'badge-warning',
    shipped:   'badge-info',
    rejected:  'badge-danger',
    cancelled: 'badge-danger',
  }
  return (
    <span className={`admin-badge ${map[status] ?? 'badge-default'}`}>
      {status}
    </span>
  )
}

function IconBtn({
  onClick, title, variant = 'default', children
}: {
  onClick: () => void
  title?: string
  variant?: 'default' | 'success' | 'danger'
  children: React.ReactNode
}) {
  return (
    <button className={`admin-icon-btn admin-icon-btn--${variant}`} onClick={onClick} title={title}>
      {children}
    </button>
  )
}

export default function Admin() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    products: 0, orders: 0, revenue: 0,
    pendingOrders: 0, vendors: 0, pendingVendors: 0, users: 0
  })
  const [products, setProducts] = useState<Product[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [profiles, setProfiles] = useState<any[]>([])
  const [adminUsers, setAdminUsers] = useState<any[]>([])
  const [payouts, setPayouts] = useState<any[]>([])
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [refunds, setRefunds] = useState<RefundRequest[]>([])
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({})
  const [bundles, setBundles] = useState<Bundle[]>([])
  const [editingBundle, setEditingBundle] = useState<Partial<Bundle> | null>(null)
  const [bundleProductIds, setBundleProductIds] = useState<string[]>([])
  const [lowStock, setLowStock] = useState<Product[]>([])
  const [analytics, setAnalytics] = useState<{
    revenueByDay: { day: string; revenue: number; orders: number }[]
    statusBreakdown: { status: string; count: number }[]
    topProducts: { name: string; sold: number; revenue: number }[]
    topVendors: { name: string; revenue: number }[]
    avgOrderValue: number
    forecast: { name: string; stock: number; sold14: number; coverDays: number; suggest: number }[]
  }>({ revenueByDay: [], statusBreakdown: [], topProducts: [], topVendors: [], avgOrderValue: 0, forecast: [] })
  const [processingPayoutId, setProcessingPayoutId] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [editingDiscount, setEditingDiscount] = useState<string | null>(null)
  const [discountValues, setDiscountValues] = useState<Record<string, number>>({})
  const [rejectionReason, setRejectionReason] = useState('')
  const [rejectingVendorId, setRejectingVendorId] = useState<string | null>(null)
  const [editingCoupon, setEditingCoupon] = useState<Partial<Coupon> | null>(null)
  const [refundNote, setRefundNote] = useState<Record<string, string>>({})
  const [processingRefundId, setProcessingRefundId] = useState<string | null>(null)

  useEffect(() => { checkAdmin() }, [user])

  // Close the open nav dropdown when clicking outside of it.
  useEffect(() => {
    if (!openMenu) return
    const onDocClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.admin-nav-group')) setOpenMenu(null)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [openMenu])

  const checkAdmin = async () => {
    if (!user) return
    const { data } = await supabase
      .from('admin_users').select('*').eq('user_id', user.id).single()
    setIsAdmin(!!data)
    if (data) fetchData()
    else setLoading(false)
  }

  const fetchData = async () => {
    const [productsRes, ordersRes, categoriesRes, vendorsRes, profilesRes, adminRes, payoutsRes,
      couponsRes, refundsRes, ticketsRes, bundlesRes, orderItemsRes, lowStockRes] =
      await Promise.all([
        supabase.from('products').select('*, category:categories(*), vendor:vendors(*)'),
        supabase.from('orders').select('*, user:profiles(full_name, email)'),
        supabase.from('categories').select('*'),
        supabase.from('vendors').select('*'),
        supabase.from('profiles').select('*'),
        supabase.from('admin_users').select('*'),
        supabase.from('vendor_payouts').select('*, vendor:vendors(shop_name, email)').order('created_at', { ascending: false }),
        listCoupons(),
        listAllRefunds(),
        listAllTickets(),
        listAllBundles(),
        supabase.from('order_items').select('product_id, quantity, price, order:orders(created_at)'),
        supabase.from('products').select('*, category:categories(*)').lte('stock', 5).order('stock', { ascending: true }).limit(50),
      ])

    if (productsRes.data) {
      setProducts(productsRes.data)
      setStats(p => ({ ...p, products: productsRes.data!.length }))
    }
    if (ordersRes.data) {
      const orders = ordersRes.data as Order[]
      setOrders(orders)
      setStats(p => ({
        ...p,
        orders: orders.length,
        revenue: orders.reduce((s, o) => s + (o.total || 0), 0),
        pendingOrders: orders.filter(o => o.status === 'pending').length,
      }))
      computeAnalytics(orders, orderItemsRes.data ?? [], productsRes.data ?? [])
    }
    if (categoriesRes.data) setCategories(categoriesRes.data)
    if (vendorsRes.data) {
      setVendors(vendorsRes.data)
      setStats(p => ({
        ...p,
        vendors: vendorsRes.data!.length,
        pendingVendors: vendorsRes.data!.filter(v => !v.is_approved).length,
      }))
    }
    if (profilesRes.data) {
      setProfiles(profilesRes.data)
      setStats(p => ({ ...p, users: profilesRes.data!.length }))
    }
    if (adminRes.data) setAdminUsers(adminRes.data)
    if (payoutsRes.data) setPayouts(payoutsRes.data)
    if (couponsRes) setCoupons(couponsRes)
    if (refundsRes) setRefunds(refundsRes)
    if (ticketsRes) setTickets(ticketsRes)
    if (bundlesRes) setBundles(bundlesRes)
    if (lowStockRes.data) setLowStock(lowStockRes.data as Product[])
    setLoading(false)
  }

  const computeAnalytics = (orders: Order[], items: any[], productList: any[]) => {
    // Revenue + order count by day (last 14 days).
    const byDay = new Map<string, { revenue: number; orders: number }>()
    const today = new Date()
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      byDay.set(d.toISOString().slice(0, 10), { revenue: 0, orders: 0 })
    }
    const statusMap = new Map<string, number>()
    const productAgg = new Map<string, { name: string; sold: number; revenue: number }>()
    let revenueTotal = 0

    for (const o of orders) {
      revenueTotal += o.total || 0
      const day = (o.created_at || '').slice(0, 10)
      if (byDay.has(day)) {
        const e = byDay.get(day)!
        e.revenue += o.total || 0
        e.orders += 1
      }
      statusMap.set(o.status, (statusMap.get(o.status) ?? 0) + 1)
    }
    for (const it of items) {
      if (!it.product_id) continue
      const existing = productAgg.get(it.product_id) ?? { name: 'Product', sold: 0, revenue: 0 }
      existing.sold += it.quantity || 0
      existing.revenue += (it.price || 0) * (it.quantity || 0)
      productAgg.set(it.product_id, existing)
    }
    const productNameById = new Map(productList.map(p => [p.id, p.name]))
    const topProducts = [...productAgg.entries()]
      .map(([id, v]) => ({ name: v.name === 'Product' ? (productNameById.get(id) || 'Product') : v.name, sold: v.sold, revenue: v.revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
    const topVendors = vendors
      .map(v => ({ name: v.shop_name, revenue: v.total_sales || 0 }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)

    setAnalytics({
      revenueByDay: [...byDay.entries()].map(([day, e]) => ({ day, ...e })),
      statusBreakdown: [...statusMap.entries()].map(([status, count]) => ({ status, count })),
      topProducts,
      topVendors,
      avgOrderValue: orders.length ? Math.round(revenueTotal / orders.length) : 0,
      forecast: computeForecast(items, productList),
    })
  }

  // Simple demand-based restock forecast: units sold in the last 14 days
  // becomes a daily velocity; flag products with < 30 days of cover.
  const computeForecast = (items: any[], productList: any[]): { name: string; stock: number; sold14: number; coverDays: number; suggest: number }[] => {
    const sold14 = new Map<string, number>()
    const cutoff = Date.now() - 14 * 24 * 3600 * 1000
    for (const it of items) {
      const created = it.order?.created_at
      if (!created || new Date(created).getTime() < cutoff) continue
      if (!it.product_id) continue
      sold14.set(it.product_id, (sold14.get(it.product_id) ?? 0) + (it.quantity || 0))
    }
    const result: { name: string; stock: number; sold14: number; coverDays: number; suggest: number }[] = []
    for (const p of productList) {
      const s14 = sold14.get(p.id) ?? 0
      const daily = s14 / 14
      const coverDays = daily > 0 ? Math.floor((p.stock || 0) / daily) : 999
      if (coverDays < 30) {
        const suggest = Math.max(0, Math.ceil(daily * 60) - (p.stock || 0))
        result.push({ name: p.name, stock: p.stock || 0, sold14: s14, coverDays, suggest })
      }
    }
    return result.sort((a, b) => a.coverDays - b.coverDays)
  }

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    await supabase.from('orders').update({ status }).eq('id', orderId)
    await supabase.from('order_tracking').insert({ order_id: orderId, status, note: `Order ${status}` })
    await logAudit(user?.id, 'update_status', 'orders', orderId, { status })
    showToast('success', `Order status updated to ${status}`)
    fetchData()
  }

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
    await supabase.from('vendors').update(updateData).eq('id', vendorId)
    await logAudit(user?.id, approve ? 'approve' : 'reject', 'vendors', vendorId, { reason: rejectionReason.trim() })
    showToast('success', `Vendor ${approve ? 'approved' : 'rejected'}`)
    setRejectionReason('')
    setRejectingVendorId(null)
    fetchData()
  }

  const handleUpdateDiscount = async (productId: string) => {
    const newPrice = discountValues[productId]
    if (newPrice === undefined || newPrice < 0) return
    await supabase.from('products').update({ compare_at_price: newPrice }).eq('id', productId)
    await logAudit(user?.id, 'update_discount', 'products', productId, { compare_at_price: newPrice })
    showToast('success', 'Discount updated')
    setEditingDiscount(null)
    fetchData()
  }

  const handleRemoveDiscount = async (productId: string) => {
    await supabase.from('products').update({ compare_at_price: 0 }).eq('id', productId)
    await logAudit(user?.id, 'remove_discount', 'products', productId)
    showToast('success', 'Discount removed')
    fetchData()
  }

  /* ─── Coupons ─── */
  const handleSaveCoupon = async () => {
    if (!editingCoupon || !editingCoupon.code?.trim()) {
      showToast('error', 'Coupon code is required.')
      return
    }
    const payload: any = {
      code: editingCoupon.code.trim().toUpperCase(),
      description: editingCoupon.description ?? '',
      discount_type: editingCoupon.discount_type ?? 'percent',
      discount_value: Number(editingCoupon.discount_value ?? 0),
      min_order: Number(editingCoupon.min_order ?? 0),
      active: editingCoupon.active ?? true,
      created_by: user?.id,
    }
    if (editingCoupon.max_discount != null) payload.max_discount = Number(editingCoupon.max_discount)
    if (editingCoupon.usage_limit != null) payload.usage_limit = Number(editingCoupon.usage_limit)
    if (editingCoupon.expires_at) payload.expires_at = editingCoupon.expires_at

    const res = await upsertCoupon(payload)
    if (!res.ok) { showToast('error', res.error || 'Could not save coupon'); return }
    await logAudit(user?.id, 'upsert', 'coupons', undefined, { code: payload.code })
    showToast('success', 'Coupon saved')
    setEditingCoupon(null)
    fetchData()
  }

  const handleDeleteCoupon = async (id: string, code: string) => {
    const res = await deleteCoupon(id)
    if (!res.ok) { showToast('error', res.error || 'Could not delete coupon'); return }
    await logAudit(user?.id, 'delete', 'coupons', id, { code })
    showToast('success', 'Coupon deleted')
    fetchData()
  }

  /* ─── Refunds ─── */
  const handleProcessRefund = async (refundId: string, status: 'approved' | 'rejected' | 'refunded') => {
    setProcessingRefundId(refundId)
    const res = await processRefund(refundId, status, refundNote[refundId] || undefined)
    setProcessingRefundId(null)
    if (!res.ok) { showToast('error', res.error || 'Could not process refund'); return }
    await logAudit(user?.id, `refund_${status}`, 'refund_requests', refundId)
    showToast('success', `Refund ${status}`)
    fetchData()
  }

  /* ─── Support ─── */
  const handleReplyTicket = async (ticketId: string, status: 'pending' | 'resolved' | 'closed') => {
    const reply = ticketReplies[ticketId]?.trim()
    if (!reply) { showToast('error', 'Please type a reply before sending.'); return }
    const res = await replyTicket(ticketId, reply, status)
    if (!res.ok) { showToast('error', res.error || 'Could not send reply'); return }
    await logAudit(user?.id, 'reply', 'support_tickets', ticketId)
    showToast('success', `Ticket ${status}`)
    setTicketReplies({ ...ticketReplies, [ticketId]: '' })
    fetchData()
  }

  /* ─── Bundles ─── */
  const openNewBundle = () => {
    setEditingBundle({ name: '', discount_type: 'percent', discount_value: 10, active: true, product_ids: [] })
    setBundleProductIds([])
  }

  const openEditBundle = (b: Bundle) => {
    setEditingBundle(b)
    setBundleProductIds(b.product_ids || [])
  }

  const toggleBundleProduct = (id: string) => {
    setBundleProductIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const handleSaveBundle = async () => {
    if (!editingBundle || !editingBundle.name?.trim()) {
      showToast('error', 'Bundle name is required.')
      return
    }
    if (bundleProductIds.length === 0) {
      showToast('error', 'Select at least one product.')
      return
    }
    const payload: any = {
      name: editingBundle.name.trim(),
      description: editingBundle.description ?? '',
      discount_type: editingBundle.discount_type ?? 'percent',
      discount_value: Number(editingBundle.discount_value ?? 0),
      active: editingBundle.active ?? true,
      product_ids: bundleProductIds,
      created_by: user?.id,
    }
    if (editingBundle.id) payload.id = editingBundle.id
    const res = await upsertBundle(payload)
    if (!res.ok) { showToast('error', res.error || 'Could not save bundle'); return }
    await logAudit(user?.id, 'upsert', 'bundles', editingBundle.id)
    showToast('success', 'Bundle saved')
    setEditingBundle(null)
    fetchData()
  }

  const handleDeleteBundle = async (id: string) => {
    const res = await deleteBundle(id)
    if (!res.ok) { showToast('error', res.error || 'Could not delete bundle'); return }
    await logAudit(user?.id, 'delete', 'bundles', id)
    showToast('success', 'Bundle deleted')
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

  const handleProcessPayout = async (payoutId: string, status: 'processing' | 'completed' | 'failed', reference?: string) => {
    setProcessingPayoutId(payoutId)
    const result = await processPayout(payoutId, status, reference)
    setProcessingPayoutId(null)
    if (!result.ok) {
      showToast('error', result.error || 'Could not process payout')
      return
    }
    showToast('success', `Payout marked ${status}`)
    await logAudit(user?.id, `payout_${status}`, 'vendor_payouts', payoutId)
    fetchData()
  }

  /* ─── Access Denied ─── */
  if (!user || !isAdmin) {
    return (
      <div className="admin-access-denied">
        <div className="admin-access-denied__icon">
          <ShieldOff size={48} />
        </div>
        <h1>Access Denied</h1>
        <p>You must be an admin to access this page.</p>
        <Link to="/" className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 2rem', textDecoration: 'none' }}>
          Go Home
        </Link>
      </div>
    )
  }

  /* ─── Loading skeleton ─── */
  if (loading) {
    return (
      <div className="admin-shell">
        <div className="container">
          <div className="skeleton" style={{ height: '40px', width: '220px', marginBottom: '2rem', borderRadius: 'var(--radius-md)' }} />
          <div className="admin-stat-grid">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: '120px', borderRadius: 'var(--radius-lg)' }} />
            ))}
          </div>
        </div>
      </div>
    )
  }

  /* ─── Stat cards data ─── */
  const statCards = [
    { label: 'Total Products',  value: stats.products,            icon: Package,     colorVar: 'var(--color-primary)' },
    { label: 'Total Orders',    value: stats.orders,              icon: ShoppingCart, colorVar: 'var(--info-500)'      },
    { label: 'Total Revenue',   value: formatPrice(stats.revenue), icon: DollarSign,  colorVar: 'var(--success-500)'  },
    { label: 'Vendors',         value: stats.vendors,             icon: Store,       colorVar: 'var(--brand-accent)'  },
    { label: 'Pending Orders',  value: stats.pendingOrders,       icon: TrendingUp,  colorVar: 'var(--warning-500)'   },
    { label: 'Pending Vendors', value: stats.pendingVendors,      icon: AlertCircle, colorVar: 'var(--error-500)'     },
  ]

  return (
    <div className="admin-shell">
      <div className="container">

        {/* ── Top bar ── */}
        <div className="admin-topbar">
          <div>
            <p className="eyebrow">Management</p>
            <h1 className="admin-title">Admin Dashboard</h1>
          </div>
          <div className="admin-tabs">
            <button
              className="admin-refresh-btn"
              onClick={fetchData}
              title="Refresh data"
              aria-label="Refresh data"
            >
              <RefreshCw size={16} />
            </button>
            {NAV_GROUPS.map(group => {
              const isOpen = openMenu === group.label
              const isActive = group.tabs.includes(activeTab)
              return (
                <div key={group.label} className="admin-nav-group">
                  <button
                    className={`admin-tab ${isActive ? 'admin-tab--active' : ''}`}
                    onClick={() => setOpenMenu(isOpen ? null : group.label)}
                    aria-haspopup="true"
                    aria-expanded={isOpen}
                  >
                    {group.label}
                    <ChevronDown size={14} style={{ marginLeft: '0.375rem', verticalAlign: 'middle' }} />
                  </button>
                  {isOpen && (
                    <div className="admin-nav-menu" role="menu">
                      {group.tabs.map(id => (
                        <button
                          key={id}
                          role="menuitem"
                          className={`admin-nav-item ${activeTab === id ? 'admin-nav-item--active' : ''}`}
                          onClick={() => { setActiveTab(id); setOpenMenu(null) }}
                        >
                          {TAB_LABELS[id]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* ══════════════════════════════════════
            OVERVIEW
        ══════════════════════════════════════ */}
        {activeTab === 'overview' && (
          <>
            {/* Stat cards */}
            <div className="admin-stat-grid">
              {statCards.map(stat => (
                <div key={stat.label} className="admin-stat-card">
                  <div className="admin-stat-card__icon" style={{ background: `${stat.colorVar}18` }}>
                    <stat.icon size={22} color={stat.colorVar} />
                  </div>
                  <div>
                    <p className="admin-stat-card__label">{stat.label}</p>
                    <p className="admin-stat-card__value">{stat.value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Low-stock alerts */}
            {lowStock.length > 0 && (
              <div className="admin-panel" style={{ borderColor: 'var(--warning-500)' }}>
                <h2 className="admin-panel__title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Bell size={18} color="var(--warning-600)" /> Low-stock alerts
                  <span className="admin-badge badge-warning" style={{ marginLeft: '0.5rem' }}>{lowStock.length}</span>
                </h2>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr><th>Product</th><th>Stock</th><th>Threshold</th><th>Category</th></tr>
                    </thead>
                    <tbody>
                      {lowStock.map(p => (
                        <tr key={p.id}>
                          <td className="admin-bold">{p.name}</td>
                          <td style={{ color: (p.stock ?? 0) <= 0 ? 'var(--error-600)' : 'var(--warning-600)', fontWeight: 700 }}>{p.stock}</td>
                          <td className="admin-muted">{p.low_stock_threshold ?? 5}</td>
                          <td className="admin-muted">{(p as any).category?.name || 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Recent Orders */}
            <div className="admin-panel">
              <h2 className="admin-panel__title">Recent Orders</h2>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Customer</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 5).map(order => (
                      <tr key={order.id}>
                        <td className="admin-mono">#{order.id.slice(0, 8)}</td>
                        <td>{(order as any).user?.full_name || 'N/A'}</td>
                        <td className="admin-bold">{formatPrice(order.total)}</td>
                        <td><StatusBadge status={order.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ══════════════════════════════════════
            ORDERS
        ══════════════════════════════════════ */}
        {activeTab === 'orders' && (
          <div className="admin-panel">
            <h2 className="admin-panel__title">Orders <span className="admin-count">({orders.length})</span></h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>City</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Payment Status</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(order => (
                    <tr key={order.id}>
                      <td className="admin-mono">#{order.id.slice(0, 8)}</td>
                      <td>
                        <p className="admin-bold">{(order as any).user?.full_name}</p>
                        <p className="admin-muted">{(order as any).user?.email}</p>
                      </td>
                      <td>{order.city}</td>
                      <td className="admin-bold">{formatPrice(order.total)}</td>
                      <td className="admin-mono" style={{ textTransform: 'uppercase', fontSize: '0.75rem' }}>
                        {order.payment_method || 'COD'}
                      </td>
                      <td>
                        <StatusBadge status={order.payment_status === 'completed' ? 'approved' : order.payment_status === 'failed' ? 'rejected' : (order.payment_status ?? 'pending')} />
                      </td>
                      <td>
                        <select
                          value={order.status}
                          onChange={e => handleUpdateOrderStatus(order.id, e.target.value)}
                          className="admin-select"
                          aria-label="Order status"
                        >
                          {['pending','confirmed','processing','shipped','delivered','cancelled'].map(s => (
                            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <Link to={`/order-confirmation/${order.id}`}>
                          <button className="admin-icon-btn admin-icon-btn--default" title="View order" aria-label="View order">
                            <Eye size={15} />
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

        {/* ══════════════════════════════════════
            CATEGORIES
        ══════════════════════════════════════ */}
        {activeTab === 'categories' && (
          <div className="admin-panel">
            <h2 className="admin-panel__title">Categories <span className="admin-count">({categories.length})</span></h2>
            <div className="admin-cat-grid">
              {categories.map(cat => (
                <div
                  key={cat.id}
                  className="admin-cat-card"
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedCategory(cat)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelectedCategory(cat) }}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="admin-cat-card__img">
                    <ImageWithFallback
                      src={cat.image_url}
                      alt={cat.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                  <div className="admin-cat-card__body">
                    <h3>{cat.name}</h3>
                    <p className="admin-muted">
                      {products.filter(p => p.category_id === cat.id).length} products
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {selectedCategory && (
          <div
            onClick={() => setSelectedCategory(null)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', zIndex: 1000 }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ background: 'var(--surface)', borderRadius: 'var(--radius-lg)', maxWidth: '640px', width: '100%', maxHeight: '85vh', overflowY: 'auto', boxShadow: 'var(--shadow-xl)' }}
            >
              <div style={{ position: 'relative', height: '200px', background: 'var(--surface-tertiary)' }}>
                <ImageWithFallback src={selectedCategory.image_url} alt={selectedCategory.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button
                  onClick={() => setSelectedCategory(null)}
                  aria-label="Close"
                  style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', width: '32px', height: '32px', borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.9)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                ><X size={16} /></button>
              </div>
              <div style={{ padding: '1.5rem' }}>
                <h2 style={{ fontSize: '1.375rem', fontWeight: 700, marginBottom: '0.5rem' }}>{selectedCategory.name}</h2>
                <p style={{ color: 'var(--gray-600)', fontSize: '0.9375rem', lineHeight: 1.6, marginBottom: '1rem' }}>
                  {selectedCategory.description || 'No description provided.'}
                </p>
                <div style={{ marginBottom: '1.5rem' }}>
                  <span className="admin-count">{products.filter(p => p.category_id === selectedCategory.id).length} products</span>
                </div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem' }}>Products in this category</h3>
                {products.filter(p => p.category_id === selectedCategory.id).length === 0 ? (
                  <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>No products in this category yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {products.filter(p => p.category_id === selectedCategory.id).map(p => (
                      <Link
                        key={p.id}
                        to={`/product/${p.id}`}
                        onClick={() => setSelectedCategory(null)}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.5rem', borderRadius: 'var(--radius-md)', textDecoration: 'none', color: 'var(--gray-900)', background: 'var(--gray-50)' }}
                      >
                        <ImageWithFallback src={p.image_url} alt={p.name} style={{ width: '40px', height: '40px', borderRadius: 'var(--radius-sm)', objectFit: 'cover' }} />
                        <span style={{ fontWeight: 500, fontSize: '0.9375rem', flex: 1 }}>{p.name}</span>
                        <span style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>{formatPrice(p.price)}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════
            VENDORS
        ══════════════════════════════════════ */}
        {activeTab === 'vendors' && (
          <div className="admin-panel">
            <h2 className="admin-panel__title">
              Vendors <span className="admin-count">({vendors.length})</span>
              {stats.pendingVendors > 0 && (
                <span className="admin-badge badge-warning" style={{ marginLeft: '0.75rem' }}>
                  {stats.pendingVendors} pending
                </span>
              )}
            </h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Shop</th>
                    <th>Location</th>
                    <th>Products</th>
                    <th>Sales</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vendors.map(vendor => (
                    <tr key={vendor.id}>
                      <td>
                        <p className="admin-bold">{vendor.shop_name}</p>
                        <p className="admin-muted">{vendor.email}</p>
                      </td>
                      <td>{vendor.city}</td>
                      <td>{products.filter(p => p.vendor_id === vendor.id).length}</td>
                      <td className="admin-bold">{vendor.total_sales.toLocaleString()} ETB</td>
                      <td><StatusBadge status={vendor.status ?? (vendor.is_approved ? 'approved' : 'pending')} /></td>
                      <td>
                        {!vendor.is_approved && rejectingVendorId !== vendor.id && (
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <IconBtn variant="success" onClick={() => handleApproveVendor(vendor.id, true)} title="Approve">
                              <Check size={15} />
                            </IconBtn>
                            <IconBtn variant="danger" onClick={() => setRejectingVendorId(vendor.id)} title="Reject">
                              <X size={15} />
                            </IconBtn>
                          </div>
                        )}
                        {rejectingVendorId === vendor.id && (
                          <div className="admin-reject-row">
                            <input
                              type="text"
                              value={rejectionReason}
                              onChange={e => setRejectionReason(e.target.value)}
                              placeholder="Reason for rejection…"
                              className="admin-reject-input"
                            />
                            <button
                              className="admin-icon-btn admin-icon-btn--danger"
                              onClick={() => handleApproveVendor(vendor.id, false)}
                            >
                              Confirm
                            </button>
                            <button
                              className="admin-icon-btn admin-icon-btn--default"
                              onClick={() => { setRejectingVendorId(null); setRejectionReason('') }}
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

        {/* ══════════════════════════════════════
            DISCOUNTS
        ══════════════════════════════════════ */}
        {activeTab === 'discounts' && (
          <div className="admin-panel">
            <h2 className="admin-panel__title">
              Discount Management{' '}
              <span className="admin-count">
                ({products.filter(p => p.compare_at_price && p.compare_at_price > p.price).length} active)
              </span>
            </h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Sale Price</th>
                    <th>Original Price</th>
                    <th>Discount</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.filter(p => p.compare_at_price && p.compare_at_price > p.price).map(product => {
                    const discountPct = Math.round((1 - product.price / product.compare_at_price!) * 100)
                    return (
                      <tr key={product.id}>
                        <td className="admin-bold">{product.name}</td>
                        <td className="admin-muted">{(product as any).category?.name || 'N/A'}</td>
                        <td style={{ color: 'var(--error-600)', fontWeight: 700 }}>{formatPrice(product.price)}</td>
                        <td>
                          {editingDiscount === product.id ? (
                            <input
                              type="number"
                              defaultValue={product.compare_at_price || 0}
                              onChange={e => setDiscountValues({ ...discountValues, [product.id]: parseFloat(e.target.value) || 0 })}
                              className="admin-num-input"
                              aria-label="Original price"
                            />
                          ) : (
                            <span className="admin-muted">{formatPrice(product.compare_at_price || 0)}</span>
                          )}
                        </td>
                        <td>
                          <span className="admin-badge badge-danger">-{discountPct}%</span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            {editingDiscount === product.id ? (
                              <>
                                <IconBtn variant="success" onClick={() => handleUpdateDiscount(product.id)} title="Save">
                                  <Check size={15} />
                                </IconBtn>
                                <IconBtn onClick={() => setEditingDiscount(null)} title="Cancel">
                                  <X size={15} />
                                </IconBtn>
                              </>
                            ) : (
                              <>
                                <IconBtn onClick={() => setEditingDiscount(product.id)} title="Edit discount">
                                  <Edit size={15} />
                                </IconBtn>
                                <IconBtn variant="danger" onClick={() => handleRemoveDiscount(product.id)} title="Remove discount">
                                  <X size={15} />
                                </IconBtn>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                  {products.filter(p => p.compare_at_price && p.compare_at_price > p.price).length === 0 && (
                    <tr>
                      <td colSpan={6} className="admin-empty-cell">
                        No active discounts. Set a compare_at_price on a product to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════
            USERS
        ══════════════════════════════════════ */}
        {activeTab === 'users' && (
          <div className="admin-panel">
            <h2 className="admin-panel__title">Users <span className="admin-count">({profiles.length})</span></h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>City</th>
                    <th>Joined</th>
                    <th>Role</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {profiles.map(profile => {
                    const isUserAdmin = adminUsers.some((au: any) => au.user_id === profile.id)
                    return (
                      <tr key={profile.id}>
                        <td className="admin-bold">{profile.full_name || 'N/A'}</td>
                        <td className="admin-muted">{profile.email || 'N/A'}</td>
                        <td>{profile.phone || 'N/A'}</td>
                        <td>{profile.city || 'N/A'}</td>
                        <td className="admin-muted">
                          {profile.created_at ? new Date(profile.created_at).toLocaleDateString() : 'N/A'}
                        </td>
                        <td>
                          <StatusBadge status={isUserAdmin ? 'approved' : 'pending'} />
                        </td>
                        <td>
                          {profile.id !== user?.id && (
                            <button
                              className={`admin-role-btn ${isUserAdmin ? 'admin-role-btn--remove' : 'admin-role-btn--grant'}`}
                              onClick={() => handleToggleAdmin(profile.id, isUserAdmin ? 'admin' : undefined)}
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

        {/* ══════════════════════════════════════
            PAYOUTS
        ══════════════════════════════════════ */}
        {activeTab === 'payouts' && (
          <div className="admin-panel">
            <h2 className="admin-panel__title">
              Vendor Payouts <span className="admin-count">({payouts.length})</span>
              {payouts.filter(p => p.status === 'pending').length > 0 && (
                <span className="admin-badge badge-warning" style={{ marginLeft: '0.75rem' }}>
                  {payouts.filter(p => p.status === 'pending').length} pending
                </span>
              )}
            </h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Shop</th>
                    <th>Requested</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Reference</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts.map(payout => (
                    <tr key={payout.id}>
                      <td>
                        <p className="admin-bold">{(payout as any).vendor?.shop_name || 'Unknown'}</p>
                        <p className="admin-muted">{(payout as any).vendor?.email}</p>
                      </td>
                      <td className="admin-muted">
                        {new Date(payout.created_at).toLocaleDateString()}
                      </td>
                      <td className="admin-bold">{formatPrice(payout.amount)}</td>
                      <td className="admin-mono" style={{ textTransform: 'uppercase', fontSize: '0.75rem' }}>
                        {payout.payment_method || 'bank'}
                      </td>
                      <td><StatusBadge status={payout.status} /></td>
                      <td className="admin-mono">{payout.payment_reference || '—'}</td>
                      <td>
                        {payout.status === 'pending' && (
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <IconBtn
                              onClick={() => handleProcessPayout(payout.id, 'processing')}
                              title="Mark processing"
                            >
                              {processingPayoutId === payout.id ? <Loader2 size={15} className="spin" /> : <Wallet size={15} />}
                            </IconBtn>
                            <IconBtn
                              variant="success"
                              onClick={() => {
                                const ref = window.prompt('Payout reference (optional):') || undefined
                                void handleProcessPayout(payout.id, 'completed', ref)
                              }}
                              title="Mark completed"
                            >
                              <Check size={15} />
                            </IconBtn>
                            <IconBtn
                              variant="danger"
                              onClick={() => handleProcessPayout(payout.id, 'failed')}
                              title="Mark failed"
                            >
                              <X size={15} />
                            </IconBtn>
                          </div>
                        )}
                        {payout.status !== 'pending' && (
                          <button
                            className="admin-icon-btn admin-icon-btn--default"
                            onClick={() => void handleProcessPayout(payout.id, 'completed')}
                            title="Re-send completion"
                          >
                            <RefreshCw size={15} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {payouts.length === 0 && (
                    <tr>
                      <td colSpan={7} className="admin-empty-cell">
                        No payout requests yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════
            ANALYTICS
        ══════════════════════════════════════ */}
        {activeTab === 'analytics' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
            <div className="admin-stat-card">
              <div className="admin-stat-card__icon" style={{ background: 'var(--success-500)18' }}><DollarSign size={22} color="var(--success-500)" /></div>
              <div><p className="admin-stat-card__label">Revenue (all time)</p><p className="admin-stat-card__value">{formatPrice(stats.revenue)}</p></div>
            </div>
            <div className="admin-stat-card">
              <div className="admin-stat-card__icon" style={{ background: 'var(--info-500)18' }}><ShoppingCart size={22} color="var(--info-500)" /></div>
              <div><p className="admin-stat-card__label">Total Orders</p><p className="admin-stat-card__value">{stats.orders}</p></div>
            </div>
            <div className="admin-stat-card">
              <div className="admin-stat-card__icon" style={{ background: 'var(--brand-accent)18' }}><TrendingUp size={22} color="var(--brand-accent)" /></div>
              <div><p className="admin-stat-card__label">Avg Order Value</p><p className="admin-stat-card__value">{formatPrice(analytics.avgOrderValue)}</p></div>
            </div>
            <div className="admin-stat-card">
              <div className="admin-stat-card__icon" style={{ background: 'var(--warning-500)18' }}><Bell size={22} color="var(--warning-500)" /></div>
              <div><p className="admin-stat-card__label">Low Stock</p><p className="admin-stat-card__value">{lowStock.length}</p></div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
            <div className="admin-panel">
              <h2 className="admin-panel__title">Revenue (last 14 days)</h2>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '180px', overflowX: 'auto', padding: '0.5rem 0' }}>
                {analytics.revenueByDay.map(d => {
                  const max = Math.max(1, ...analytics.revenueByDay.map(x => x.revenue))
                  const h = Math.round((d.revenue / max) * 150)
                  return (
                    <div key={d.day} style={{ flex: '1 0 28px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: '0.25rem' }} title={`${d.day}: ${formatPrice(d.revenue)} (${d.orders} orders)`}>
                      <span style={{ fontSize: '0.65rem', color: 'var(--gray-500)' }}>{d.revenue > 0 ? formatPrice(d.revenue) : ''}</span>
                      <div style={{ width: '100%', height: `${h}px`, background: 'var(--brand-primary)', borderRadius: '4px 4px 0 0', minHeight: '2px' }} />
                      <span style={{ fontSize: '0.6rem', color: 'var(--gray-500)', whiteSpace: 'nowrap' }}>{d.day.slice(5)}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
              <div className="admin-panel">
                <h2 className="admin-panel__title">Orders by status</h2>
                {analytics.statusBreakdown.length === 0 ? <p className="admin-muted">No data yet.</p> : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead><tr><th>Status</th><th>Count</th></tr></thead>
                      <tbody>
                        {analytics.statusBreakdown.map(s => (
                          <tr key={s.status}><td><StatusBadge status={s.status} /></td><td className="admin-bold">{s.count}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="admin-panel">
                <h2 className="admin-panel__title">Top products</h2>
                {analytics.topProducts.length === 0 ? <p className="admin-muted">No sales yet.</p> : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead><tr><th>Product</th><th>Units</th><th>Revenue</th></tr></thead>
                      <tbody>
                        {analytics.topProducts.map((p, i) => (
                          <tr key={i}><td className="admin-bold">{p.name}</td><td>{p.sold}</td><td>{formatPrice(p.revenue)}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="admin-panel">
                <h2 className="admin-panel__title">Top vendors</h2>
                {analytics.topVendors.length === 0 ? <p className="admin-muted">No data yet.</p> : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead><tr><th>Vendor</th><th>Revenue</th></tr></thead>
                      <tbody>
                        {analytics.topVendors.map((v, i) => (
                          <tr key={i}><td className="admin-bold">{v.name}</td><td>{formatPrice(v.revenue)}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && analytics.forecast.length > 0 && (
          <div className="admin-panel" style={{ marginTop: '1.5rem' }}>
            <h2 className="admin-panel__title">
              Inventory forecast <span className="admin-count">({analytics.forecast.length} need restock)</span>
            </h2>
            <p className="admin-muted" style={{ fontSize: '0.8125rem', marginBottom: '1rem' }}>
              Based on units sold in the last 14 days projected to 30 days of cover.
            </p>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Product</th><th>Stock</th><th>Sold (14d)</th><th>Days of cover</th><th>Suggested reorder</th></tr></thead>
                <tbody>
                  {analytics.forecast.map((f, i) => (
                    <tr key={i}>
                      <td className="admin-bold">{f.name}</td>
                      <td className={f.stock <= 0 ? 'admin-danger' : ''}>{f.stock}</td>
                      <td>{f.sold14}</td>
                      <td style={{ color: f.coverDays < 7 ? 'var(--error-600)' : 'var(--warning-600)', fontWeight: 700 }}>{f.coverDays >= 999 ? '—' : f.coverDays}</td>
                      <td className="admin-bold">{f.suggest} units</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════
            COUPONS
        ══════════════════════════════════════ */}
        {activeTab === 'coupons' && (
          <div className="admin-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 className="admin-panel__title" style={{ margin: 0 }}>
                Coupons <span className="admin-count">({coupons.length})</span>
              </h2>
              <button className="btn-primary" style={{ padding: '0.5rem 1rem' }} onClick={() => setEditingCoupon({ code: '', discount_type: 'percent', discount_value: 10, active: true })}>
                + New coupon
              </button>
            </div>

            {editingCoupon && (
              <div style={{ background: 'var(--gray-50)', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', marginBottom: '1.5rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label style={labelStyle}>Code</label>
                    <input style={inputStyle} value={editingCoupon.code ?? ''} onChange={e => setEditingCoupon({ ...editingCoupon, code: e.target.value })} placeholder="SAVE10" />
                  </div>
                  <div>
                    <label style={labelStyle}>Type</label>
                    <select style={inputStyle} value={editingCoupon.discount_type ?? 'percent'} onChange={e => setEditingCoupon({ ...editingCoupon, discount_type: e.target.value as 'percent' | 'fixed' })}>
                      <option value="percent">Percent (%)</option>
                      <option value="fixed">Fixed (ETB)</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>{editingCoupon.discount_type === 'fixed' ? 'Amount (ETB)' : 'Percent (%)'}</label>
                    <input style={inputStyle} type="number" value={editingCoupon.discount_value ?? 0} onChange={e => setEditingCoupon({ ...editingCoupon, discount_value: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div>
                    <label style={labelStyle}>Min order (ETB)</label>
                    <input style={inputStyle} type="number" value={editingCoupon.min_order ?? 0} onChange={e => setEditingCoupon({ ...editingCoupon, min_order: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div>
                    <label style={labelStyle}>Max discount (ETB)</label>
                    <input style={inputStyle} type="number" value={editingCoupon.max_discount ?? ''} onChange={e => setEditingCoupon({ ...editingCoupon, max_discount: e.target.value ? parseFloat(e.target.value) : undefined })} />
                  </div>
                  <div>
                    <label style={labelStyle}>Usage limit</label>
                    <input style={inputStyle} type="number" value={editingCoupon.usage_limit ?? ''} onChange={e => setEditingCoupon({ ...editingCoupon, usage_limit: e.target.value ? parseInt(e.target.value) : undefined })} />
                  </div>
                  <div>
                    <label style={labelStyle}>Expires at</label>
                    <input style={inputStyle} type="date" value={editingCoupon.expires_at?.slice(0, 10) ?? ''} onChange={e => setEditingCoupon({ ...editingCoupon, expires_at: e.target.value ? new Date(e.target.value).toISOString() : undefined })} />
                  </div>
                  <div>
                    <label style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input type="checkbox" checked={editingCoupon.active ?? true} onChange={e => setEditingCoupon({ ...editingCoupon, active: e.target.checked })} /> Active
                    </label>
                  </div>
                </div>
                <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                  <button className="btn-primary" onClick={handleSaveCoupon}>Save coupon</button>
                  <button className="btn-secondary" onClick={() => setEditingCoupon(null)}>Cancel</button>
                </div>
              </div>
            )}

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>Code</th><th>Type</th><th>Value</th><th>Min</th><th>Used</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {coupons.map(c => (
                    <tr key={c.id}>
                      <td className="admin-bold admin-mono">{c.code}</td>
                      <td className="admin-muted">{c.discount_type === 'percent' ? `${c.discount_value}%` : formatPrice(c.discount_value)}</td>
                      <td className="admin-muted">{c.min_order > 0 ? `min ${formatPrice(c.min_order)}` : '—'}</td>
                      <td className="admin-muted">{c.times_used}{c.usage_limit ? `/${c.usage_limit}` : ''}</td>
                      <td><StatusBadge status={isCouponValid(c) ? 'approved' : 'rejected'} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <IconBtn onClick={() => setEditingCoupon({ ...c })} title="Edit"><Edit size={15} /></IconBtn>
                          <IconBtn variant="danger" onClick={() => handleDeleteCoupon(c.id, c.code)} title="Delete"><X size={15} /></IconBtn>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {coupons.length === 0 && (
                    <tr><td colSpan={7} className="admin-empty-cell">No coupons yet. Create one to offer promo codes at checkout.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════
            REFUNDS
        ══════════════════════════════════════ */}
        {activeTab === 'refunds' && (
          <div className="admin-panel">
            <h2 className="admin-panel__title">
              Refund Requests <span className="admin-count">({refunds.length})</span>
              {refunds.filter(r => r.status === 'requested').length > 0 && (
                <span className="admin-badge badge-warning" style={{ marginLeft: '0.75rem' }}>{refunds.filter(r => r.status === 'requested').length} pending</span>
              )}
            </h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>Order</th><th>Customer</th><th>Amount</th><th>Reason</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {refunds.map(r => (
                    <tr key={r.id}>
                      <td className="admin-mono">#{(r.order_id || '').slice(0, 8)}</td>
                      <td className="admin-bold">{r.user_id.slice(0, 8)}</td>
                      <td className="admin-bold">{formatPrice(r.amount)}</td>
                      <td className="admin-muted" style={{ maxWidth: '220px' }}>{r.reason}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td>
                          {r.status === 'requested' ? (
                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <input
                              style={{ ...inputStyle, width: '120px' }}
                              placeholder="Note (opt)"
                              value={refundNote[r.id] ?? ''}
                              onChange={e => setRefundNote({ ...refundNote, [r.id]: e.target.value })}
                            />
                            {processingRefundId === r.id ? (
                              <Loader2 size={16} className="spin" />
                            ) : (
                              <>
                                <IconBtn variant="success" onClick={() => handleProcessRefund(r.id, 'approved')} title="Approve"><Check size={15} /></IconBtn>
                                <IconBtn variant="danger" onClick={() => handleProcessRefund(r.id, 'rejected')} title="Reject"><X size={15} /></IconBtn>
                                <IconBtn onClick={() => handleProcessRefund(r.id, 'refunded')} title="Mark refunded"><Undo2 size={15} /></IconBtn>
                              </>
                            )}
                          </div>
                        ) : (
                          <span className="admin-muted">{r.admin_note || '—'}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {refunds.length === 0 && (
                    <tr><td colSpan={6} className="admin-empty-cell">No refund requests yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════
            SUPPORT
        ════════════════════════════════════ */}
        {activeTab === 'support' && (
          <div className="admin-panel">
            <h2 className="admin-panel__title">
              Support Tickets <span className="admin-count">({tickets.length})</span>
              {tickets.filter(t => t.status === 'open' || t.status === 'pending').length > 0 && (
                <span className="admin-badge badge-warning" style={{ marginLeft: '0.75rem' }}>
                  {tickets.filter(t => t.status === 'open' || t.status === 'pending').length} open
                </span>
              )}
            </h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>Subject</th><th>Customer</th><th>Status</th><th>Message</th><th>Reply</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {tickets.map(t => (
                    <tr key={t.id}>
                      <td className="admin-bold">{t.subject}</td>
                      <td className="admin-muted">{(t as any).user?.full_name || (t as any).user?.email || 'Customer'}</td>
                      <td><StatusBadge status={t.status} /></td>
                      <td className="admin-muted" style={{ maxWidth: '240px', whiteSpace: 'pre-wrap' }}>{t.message}</td>
                      <td className="admin-muted" style={{ maxWidth: '240px', whiteSpace: 'pre-wrap' }}>{t.admin_reply || '—'}</td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <textarea
                            value={ticketReplies[t.id] ?? ''}
                            onChange={e => setTicketReplies({ ...ticketReplies, [t.id]: e.target.value })}
                            placeholder="Type a reply…"
                            style={{ width: '200px', minHeight: '60px', padding: '0.4rem', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-md)', outline: 'none', fontSize: '0.8125rem' }}
                          />
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button className="btn-primary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8125rem' }} disabled={t.status === 'resolved' || t.status === 'closed'} onClick={() => handleReplyTicket(t.id, 'resolved')}>Resolve</button>
                            <button className="btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8125rem' }} onClick={() => handleReplyTicket(t.id, 'closed')}>Close</button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {tickets.length === 0 && (
                    <tr><td colSpan={6} className="admin-empty-cell">No support tickets yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════
            BUNDLES
        ════════════════════════════════════ */}
        {activeTab === 'bundles' && (
          <div className="admin-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 className="admin-panel__title" style={{ margin: 0 }}>Bundles <span className="admin-count">({bundles.length})</span></h2>
              <button className="btn-primary" style={{ padding: '0.5rem 1rem' }} onClick={openNewBundle}>+ New bundle</button>
            </div>

            {editingBundle && (
              <div style={{ background: 'var(--gray-50)', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', marginBottom: '1.5rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label style={labelStyle}>Name</label>
                    <input style={inputStyle} value={editingBundle.name ?? ''} onChange={e => setEditingBundle({ ...editingBundle, name: e.target.value })} placeholder="e.g. Coffee Starter Kit" />
                  </div>
                  <div>
                    <label style={labelStyle}>Discount type</label>
                    <select style={inputStyle} value={editingBundle.discount_type ?? 'percent'} onChange={e => setEditingBundle({ ...editingBundle, discount_type: e.target.value as 'percent' | 'fixed' })}>
                      <option value="percent">Percent (%)</option>
                      <option value="fixed">Fixed (ETB)</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>{editingBundle.discount_type === 'fixed' ? 'Amount (ETB)' : 'Percent (%)'}</label>
                    <input style={inputStyle} type="number" value={editingBundle.discount_value ?? 0} onChange={e => setEditingBundle({ ...editingBundle, discount_value: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div>
                    <label style={labelStyle}>Active</label>
                    <label style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input type="checkbox" checked={editingBundle.active ?? true} onChange={e => setEditingBundle({ ...editingBundle, active: e.target.checked })} /> Show publicly
                    </label>
                  </div>
                </div>
                <div style={{ marginTop: '1rem' }}>
                  <label style={labelStyle}>Description</label>
                  <textarea style={{ width: '100%', minHeight: '60px', padding: '0.5rem', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-md)', outline: 'none' }} value={editingBundle.description ?? ''} onChange={e => setEditingBundle({ ...editingBundle, description: e.target.value })} />
                </div>
                <div style={{ marginTop: '1rem' }}>
                  <label style={labelStyle}>Products ({bundleProductIds.length} selected)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '0.5rem', maxHeight: '220px', overflowY: 'auto', padding: '0.5rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-md)', background: 'white' }}>
                    {products.map(p => (
                      <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8125rem', cursor: 'pointer' }}>
                        <input type="checkbox" checked={bundleProductIds.includes(p.id)} onChange={() => toggleBundleProduct(p.id)} />
                        <span className="line-clamp-1">{p.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                  <button className="btn-primary" onClick={handleSaveBundle}>Save bundle</button>
                  <button className="btn-secondary" onClick={() => setEditingBundle(null)}>Cancel</button>
                </div>
              </div>
            )}

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Name</th><th>Products</th><th>Discount</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {bundles.map(b => (
                    <tr key={b.id}>
                      <td className="admin-bold">{b.name}</td>
                      <td className="admin-muted">{b.product_ids?.length || 0} items</td>
                      <td className="admin-muted">{b.discount_type === 'percent' ? `${b.discount_value}%` : formatPrice(b.discount_value)}</td>
                      <td><StatusBadge status={b.active ? 'approved' : 'rejected'} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <IconBtn onClick={() => openEditBundle(b)} title="Edit"><Edit size={15} /></IconBtn>
                          <IconBtn variant="danger" onClick={() => handleDeleteBundle(b.id)} title="Delete"><X size={15} /></IconBtn>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {bundles.length === 0 && (
                    <tr><td colSpan={5} className="admin-empty-cell">No bundles yet. Create one to offer deals.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = { fontSize: '0.75rem', fontWeight: 600, color: 'var(--gray-700)', marginBottom: '0.25rem', display: 'block' }
const inputStyle: React.CSSProperties = { width: '100%', padding: '0.5rem', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-md)', outline: 'none', background: 'white' }
