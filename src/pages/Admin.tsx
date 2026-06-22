import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Package, ShoppingCart, DollarSign, TrendingUp, Eye, Edit2, Trash2, Plus, X, Check, Store, Users } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import type { Product, Category, Order, Vendor } from '../types/database'

type TabType = 'overview' | 'products' | 'orders' | 'categories' | 'vendors'

export default function Admin() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ products: 0, orders: 0, revenue: 0, pendingOrders: 0, vendors: 0, pendingVendors: 0 })
  const [products, setProducts] = useState<Product[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [showProductModal, setShowProductModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    image_url: '',
    category_id: '',
    stock: ''
  })
  const [isAdmin, setIsAdmin] = useState(false)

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
    const [productsRes, ordersRes, categoriesRes, vendorsRes] = await Promise.all([
      supabase.from('products').select('*, category:categories(*), vendor:vendors(*)'),
      supabase.from('orders').select('*, user:profiles(full_name, email)'),
      supabase.from('categories').select('*'),
      supabase.from('vendors').select('*')
    ])

    if (productsRes.data) {
      setProducts(productsRes.data)
      setStats(prev => ({ ...prev, products: productsRes.data.length }))
    }
    if (ordersRes.data) {
      setOrders(ordersRes.data as Order[])
      setStats(prev => ({
        ...prev,
        orders: ordersRes.data.length,
        revenue: ordersRes.data.reduce((sum, o) => sum + (o.total || 0), 0),
        pendingOrders: ordersRes.data.filter(o => o.status === 'pending').length
      }))
    }
    if (categoriesRes.data) setCategories(categoriesRes.data)
    if (vendorsRes.data) {
      setVendors(vendorsRes.data)
      setStats(prev => ({
        ...prev,
        vendors: vendorsRes.data.length,
        pendingVendors: vendorsRes.data.filter(v => !v.is_approved).length
      }))
    }
    setLoading(false)
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-ET', {
      style: 'currency',
      currency: 'ETB',
      minimumFractionDigits: 0
    }).format(price)
  }

  const handleSaveProduct = async () => {
    if (!productForm.name || !productForm.price || !productForm.category_id) return

    const productData = {
      name: productForm.name,
      description: productForm.description,
      price: parseFloat(productForm.price),
      image_url: productForm.image_url || 'https://images.pexels.com/photos/169505/pexels-photo-169505.jpeg',
      category_id: productForm.category_id,
      stock: parseInt(productForm.stock) || 0
    }

    if (editingProduct) {
      await supabase
        .from('products')
        .update(productData)
        .eq('id', editingProduct.id)
    } else {
      await supabase
        .from('products')
        .insert(productData)
    }

    setShowProductModal(false)
    setEditingProduct(null)
    setProductForm({ name: '', description: '', price: '', image_url: '', category_id: '', stock: '' })
    fetchData()
  }

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return
    await supabase.from('products').delete().eq('id', id)
    fetchData()
  }

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    await supabase
      .from('orders')
      .update({ status })
      .eq('id', orderId)

    await supabase
      .from('order_tracking')
      .insert({ order_id: orderId, status, note: `Order ${status}` })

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
    await supabase
      .from('vendors')
      .update({ is_approved: approve })
      .eq('id', vendorId)
    fetchData()
  }

  return (
    <div style={{ padding: '2rem 0', background: 'var(--gray-100)', minHeight: '100vh' }}>
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>Admin Dashboard</h1>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {(['overview', 'products', 'orders', 'categories', 'vendors'] as TabType[]).map(tab => (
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
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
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

        {/* Products Tab */}
        {activeTab === 'products' && (
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontWeight: 600 }}>Products ({products.length})</h2>
              <button
                onClick={() => {
                  setEditingProduct(null)
                  setProductForm({ name: '', description: '', price: '', image_url: '', category_id: '', stock: '' })
                  setShowProductModal(true)
                }}
                style={{
                  padding: '0.5rem 1rem',
                  background: 'var(--primary-600)',
                  color: 'white',
                  borderRadius: '6px',
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <Plus size={18} />
                Add Product
              </button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--gray-100)' }}>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Product</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Category</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Price</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Stock</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--gray-500)', fontWeight: 500 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(product => (
                    <tr key={product.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                      <td style={{ padding: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div style={{
                            width: '50px',
                            height: '50px',
                            borderRadius: '6px',
                            overflow: 'hidden'
                          }}>
                            <img
                              src={product.image_url}
                              alt={product.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                          <span style={{ fontWeight: 500 }}>{product.name}</span>
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem', color: 'var(--gray-600)' }}>{product.category?.name}</td>
                      <td style={{ padding: '0.75rem' }}>{formatPrice(product.price)}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <span style={{
                          padding: '0.25rem 0.5rem',
                          borderRadius: '4px',
                          background: product.stock > 0 ? 'var(--success-500)20' : 'var(--error-500)20',
                          color: product.stock > 0 ? 'var(--success-500)' : 'var(--error-500)',
                          fontSize: '0.875rem'
                        }}>
                          {product.stock}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => {
                              setEditingProduct(product)
                              setProductForm({
                                name: product.name,
                                description: product.description || '',
                                price: product.price.toString(),
                                image_url: product.image_url || '',
                                category_id: product.category_id || '',
                                stock: product.stock.toString()
                              })
                              setShowProductModal(true)
                            }}
                            style={{
                              padding: '0.5rem',
                              background: 'var(--primary-100)',
                              borderRadius: '6px',
                              color: 'var(--primary-600)'
                            }}
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(product.id)}
                            style={{
                              padding: '0.5rem',
                              background: 'var(--error-500)20',
                              borderRadius: '6px',
                              color: 'var(--error-500)'
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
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
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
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
                        <Link to={`/admin/order/${order.id}`}>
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
                    <img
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
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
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
                          background: vendor.is_approved ? 'var(--success-500)20' : 'var(--warning-500)20',
                          color: vendor.is_approved ? 'var(--success-600)' : 'var(--warning-600)'
                        }}>
                          {vendor.is_approved ? 'Approved' : 'Pending'}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        {!vendor.is_approved && (
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                              onClick={() => handleApproveVendor(vendor.id, true)}
                              style={{
                                padding: '0.5rem',
                                background: 'var(--success-100)',
                                borderRadius: '6px',
                                color: 'var(--success-600)'
                              }}
                              title="Approve"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              onClick={() => handleApproveVendor(vendor.id, false)}
                              style={{
                                padding: '0.5rem',
                                background: 'var(--error-100)',
                                borderRadius: '6px',
                                color: 'var(--error-600)'
                              }}
                              title="Reject"
                            >
                              <X size={16} />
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
      </div>

      {/* Product Modal */}
      {showProductModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          zIndex: 100
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '2rem',
            width: '100%',
            maxWidth: '500px',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <h2 style={{ fontWeight: 600, fontSize: '1.25rem' }}>
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button onClick={() => setShowProductModal(false)}>
                <X size={24} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Name *</label>
                <input
                  type="text"
                  value={productForm.name}
                  onChange={e => setProductForm({ ...productForm, name: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '6px'
                  }}
                  placeholder="Product name"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Category *</label>
                <select
                  value={productForm.category_id}
                  onChange={e => setProductForm({ ...productForm, category_id: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '6px'
                  }}
                >
                  <option value="">Select category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Price (ETB) *</label>
                <input
                  type="number"
                  value={productForm.price}
                  onChange={e => setProductForm({ ...productForm, price: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '6px'
                  }}
                  placeholder="0"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Stock</label>
                <input
                  type="number"
                  value={productForm.stock}
                  onChange={e => setProductForm({ ...productForm, stock: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '6px'
                  }}
                  placeholder="0"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Image URL</label>
                <input
                  type="url"
                  value={productForm.image_url}
                  onChange={e => setProductForm({ ...productForm, image_url: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '6px'
                  }}
                  placeholder="https://..."
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Description</label>
                <textarea
                  value={productForm.description}
                  onChange={e => setProductForm({ ...productForm, description: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '6px',
                    minHeight: '100px',
                    resize: 'vertical'
                  }}
                  placeholder="Product description..."
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <button
                  onClick={() => setShowProductModal(false)}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: 'var(--gray-200)',
                    borderRadius: '6px',
                    fontWeight: 500
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveProduct}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: 'var(--primary-600)',
                    color: 'white',
                    borderRadius: '6px',
                    fontWeight: 500,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <Check size={18} />
                  Save Product
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
    </div>
  )
}
