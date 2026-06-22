import { useState, useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Package, DollarSign, ShoppingBag, TrendingUp, Edit, Eye, Store } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import type { Vendor, Product } from '../types/database'

export default function VendorDashboard() {
  const { user } = useAuth()
  const [vendor, setVendor] = useState<Vendor | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    if (!user) return

    const fetchVendorData = async () => {
      // Get vendor profile
      const { data: vendorData } = await supabase
        .from('vendors')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (vendorData) {
        setVendor(vendorData)

        // Get vendor's products
        const { data: productsData } = await supabase
          .from('products')
          .select('*, category:categories(*)')
          .eq('vendor_id', vendorData.id)
          .order('created_at', { ascending: false })

        if (productsData) setProducts(productsData)

        // Get orders containing vendor's products
        const { data: ordersData } = await supabase
          .from('order_items')
          .select(`
            *,
            order:orders(*),
            product:products!inner(vendor_id)
          `)
          .eq('product.vendor_id', vendorData.id)
          .order('created_at', { ascending: false })
          .limit(10)

        if (ordersData) setOrders(ordersData)
      }

      setLoading(false)
    }

    fetchVendorData()
  }, [user])

  if (!user) return <Navigate to="/auth" />
  if (loading) return <div style={{ padding: '4rem', textAlign: 'center' }}>Loading...</div>
  if (!vendor) return <Navigate to="/become-vendor" />
  if (!vendor.is_approved) {
    return (
      <div style={{ padding: '4rem', textAlign: 'center', maxWidth: '500px', margin: '0 auto' }}>
        <Store size={48} style={{ marginBottom: '1rem', color: 'var(--gray-400)' }} />
        <h2>Application Under Review</h2>
        <p style={{ color: 'var(--gray-500)', marginTop: '0.5rem' }}>
          Your vendor application is being reviewed. You will be notified once approved.
        </p>
      </div>
    )
  }

  const stats = [
    { label: 'Total Products', value: products.length, icon: Package, color: 'var(--primary-600)' },
    { label: 'Total Sales', value: `${vendor.total_sales.toLocaleString()} ETB`, icon: DollarSign, color: 'var(--success-600)' },
    { label: 'Orders', value: vendor.total_orders, icon: ShoppingBag, color: 'var(--secondary-600)' },
    { label: 'Rating', value: `${vendor.rating} (${vendor.review_count})`, icon: TrendingUp, color: 'var(--warning-500)' }
  ]

  return (
    <div style={{ background: 'var(--gray-50)', minHeight: 'calc(100vh - 64px)' }}>
      <div className="container" style={{ padding: '2rem 0' }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Vendor Dashboard</h1>
            <p style={{ color: 'var(--gray-500)' }}>{vendor.shop_name}</p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Link to="/vendor-dashboard/add-product">
              <button style={{
                padding: '0.75rem 1.25rem',
                background: 'var(--primary-600)',
                color: 'white',
                borderRadius: '8px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
              >
                Add Product
              </button>
            </Link>
            <Link to={`/vendor/${vendor.shop_slug}`}>
              <button style={{
                padding: '0.75rem 1.25rem',
                background: 'white',
                border: '1px solid var(--gray-200)',
                borderRadius: '8px',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <Eye size={18} />
                View Shop
              </button>
            </Link>
          </div>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '2rem',
          background: 'white',
          padding: '0.5rem',
          borderRadius: '12px',
          width: 'fit-content'
        }}>
          {['overview', 'products', 'orders', 'settings'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '0.75rem 1.25rem',
                borderRadius: '8px',
                fontWeight: 500,
                background: activeTab === tab ? 'var(--gray-900)' : 'transparent',
                color: activeTab === tab ? 'white' : 'var(--gray-600)',
                textTransform: 'capitalize'
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <>
            {/* Stats */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              marginBottom: '2rem'
            }}>
              {stats.map((stat, idx) => (
                <div key={idx} style={{
                  background: 'white',
                  padding: '1.5rem',
                  borderRadius: '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      background: `${stat.color}15`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <stat.icon size={20} color={stat.color} />
                    </div>
                    <span style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>{stat.label}</span>
                  </div>
                  <p style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Recent Orders */}
            <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem' }}>Recent Orders</h3>
              {orders.length === 0 ? (
                <p style={{ color: 'var(--gray-500)', textAlign: 'center', padding: '2rem' }}>
                  No orders yet. Start adding products!
                </p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', fontSize: '0.875rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--gray-200)' }}>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Order ID</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Product</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Qty</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Total</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 5).map((item, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                          <td style={{ padding: '0.75rem' }}>{item.order_id?.slice(0, 8)}...</td>
                          <td style={{ padding: '0.75rem' }}>{item.product?.name || 'Product'}</td>
                          <td style={{ padding: '0.75rem' }}>{item.quantity}</td>
                          <td style={{ padding: '0.75rem' }}>{item.price?.toLocaleString()} ETB</td>
                          <td style={{ padding: '0.75rem' }}>
                            <span style={{
                              padding: '0.25rem 0.75rem',
                              borderRadius: '20px',
                              fontSize: '0.75rem',
                              fontWeight: 500,
                              background: item.order?.status === 'delivered' ? 'var(--success-500)20' : 'var(--warning-500)20',
                              color: item.order?.status === 'delivered' ? 'var(--success-600)' : 'var(--warning-600)'
                            }}>
                              {item.order?.status || 'pending'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* Products Tab */}
        {activeTab === 'products' && (
          <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <h3>Your Products ({products.length})</h3>
              <Link to="/vendor-dashboard/add-product">
                <button style={{
                  padding: '0.5rem 1rem',
                  background: 'var(--primary-600)',
                  color: 'white',
                  borderRadius: '6px',
                  fontWeight: 500,
                  fontSize: '0.875rem'
                }}
                >
                  Add New
                </button>
              </Link>
            </div>

            {products.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <Package size={48} style={{ marginBottom: '1rem', color: 'var(--gray-400)' }} />
                <p style={{ color: 'var(--gray-500)', marginBottom: '1rem' }}>No products yet</p>
                <Link to="/vendor-dashboard/add-product">
                  <button style={{
                    padding: '0.75rem 1.5rem',
                    background: 'var(--primary-600)',
                    color: 'white',
                    borderRadius: '8px',
                    fontWeight: 500
                  }}
                  >
                    Add Your First Product
                  </button>
                </Link>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {products.map(product => (
                  <div key={product.id} style={{
                    display: 'flex',
                    gap: '1rem',
                    padding: '1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px',
                    alignItems: 'center'
                  }}>
                    <img
                      src={product.image_url}
                      alt={product.name}
                      style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px' }}
                    />
                    <div style={{ flex: 1 }}>
                      <h4 style={{ fontWeight: 500, marginBottom: '0.25rem' }}>{product.name}</h4>
                      <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>
                        {product.price.toLocaleString()} ETB · {product.stock} in stock
                      </p>
                    </div>
                    <Link to={`/product/${product.id}/edit`}>
                      <button style={{
                        padding: '0.5rem',
                        background: 'var(--gray-100)',
                        borderRadius: '6px'
                      }}>
                        <Edit size={16} />
                      </button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '1.5rem' }}>Shop Settings</h3>
            <div style={{ maxWidth: '500px' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Shop Name</label>
                <input
                  type="text"
                  defaultValue={vendor.shop_name}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px'
                  }}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Description</label>
                <textarea
                  defaultValue={vendor.description || ''}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px',
                    minHeight: '100px'
                  }}
                />
              </div>
              <button style={{
                padding: '0.75rem 1.5rem',
                background: 'var(--primary-600)',
                color: 'white',
                borderRadius: '8px',
                fontWeight: 500
              }}>
                Save Changes
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
