import { useState, useEffect, useRef } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Package, DollarSign, ShoppingBag, TrendingUp, Edit, Eye, Store, Plus, X, Upload, Video, AlertCircle } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import { useToast } from '../hooks/useToast'
import ImageWithFallback from '../components/ImageWithFallback'
import type { Vendor, Product, Order, OrderItem } from '../types/database'

export default function VendorDashboard() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [vendor, setVendor] = useState<Vendor | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [orders, setOrders] = useState<(OrderItem & { order: Order })[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [showProductModal, setShowProductModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [uploading, setUploading] = useState(false)
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    image_url: '',
    video_url: '',
    category_id: '',
    stock: ''
  })
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [settingsForm, setSettingsForm] = useState({ shop_name: '', description: '', phone: '', email: '', location: '', city: '' })
  const fileInputRef = useRef<HTMLInputElement>(null)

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
        setSettingsForm({
          shop_name: vendorData.shop_name || '',
          description: vendorData.description || '',
          phone: vendorData.phone || '',
          email: vendorData.email || '',
          location: vendorData.location || '',
          city: vendorData.city || ''
        })

        // Get vendor's products
        const { data: productsData } = await supabase
          .from('products')
          .select('*, category:categories(*)')
          .eq('vendor_id', vendorData.id)
          .order('created_at', { ascending: false })

        if (productsData) setProducts(productsData)

        // Get orders containing vendor's products
        const { data: orderItemsData } = await supabase
          .from('order_items')
          .select(`
            *,
            order:orders(*)
          `)
          .in('product_id', productsData?.map(p => p.id) || [])

        if (orderItemsData) setOrders(orderItemsData as (OrderItem & { order: Order })[])
      }

      // Get categories
      const { data: cats } = await supabase.from('categories').select('id, name')
      if (cats) setCategories(cats)

      setLoading(false)
    }

    fetchVendorData()
  }, [user])

  if (!user) return <Navigate to="/auth" />
  if (loading) return <div style={{ padding: '4rem', textAlign: 'center' }}>Loading...</div>
  if (!vendor) return <Navigate to="/become-vendor" />
  if (!vendor.is_approved || vendor.status === 'rejected') {
    const isRejected = vendor.status === 'rejected'
    return (
      <div style={{ padding: '4rem', textAlign: 'center', maxWidth: '600px', margin: '0 auto' }}>
        {isRejected ? (
          <>
            <div style={{
              width: '64px', height: '64px', background: 'var(--error-500)',
              borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 1.5rem'
            }}>
              <AlertCircle size={32} color="white" />
            </div>
            <h2 style={{ color: 'var(--error-600)', marginBottom: '1rem' }}>Application Rejected</h2>
            <p style={{ color: 'var(--gray-500)', marginTop: '0.5rem', lineHeight: 1.6 }}>
              Your vendor application was not approved.
              {vendor.rejection_reason && <><br /><strong>Reason:</strong> {vendor.rejection_reason}</>}
            </p>
            <p style={{ color: 'var(--gray-500)', marginTop: '1rem', fontSize: '0.875rem' }}>
              Please update your application and try again, or contact support.
            </p>
          </>
        ) : (
          <>
            <Store size={48} style={{ marginBottom: '1rem', color: 'var(--gray-400)' }} />
            <h2>Application Under Review</h2>
            <p style={{ color: 'var(--gray-500)', marginTop: '0.5rem' }}>
              Your vendor application is being reviewed. You will be notified once approved.
            </p>
          </>
        )}
      </div>
    )
  }

  const handleImageUpload = async (file: File) => {
    setUploading(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
      const filePath = `products/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(filePath, file)

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(filePath)

      setProductForm(prev => ({ ...prev, image_url: publicUrl }))
    } catch (err) {
      console.error('Upload error:', err)
      showToast('error', 'Failed to upload image. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const handleSaveProduct = async () => {
    if (!productForm.name || !productForm.price || !productForm.category_id) return
    if (!vendor) return

    const productData = {
      name: productForm.name,
      description: productForm.description,
      price: parseFloat(productForm.price),
      image_url: productForm.image_url || 'https://images.unsplash.com/photo-1511537190424-039f31c5334d?w=400',
      video_url: productForm.video_url || null,
      category_id: productForm.category_id,
      vendor_id: vendor.id,
      stock: parseInt(productForm.stock) || 0
    }

    if (editingProduct) {
      const { error } = await supabase
        .from('products')
        .update(productData)
        .eq('id', editingProduct.id)
      if (error) { showToast('error', 'Failed to update product: ' + error.message); return }
      showToast('success', 'Product updated')
    } else {
      const { error } = await supabase
        .from('products')
        .insert(productData)
      if (error) { showToast('error', 'Failed to create product: ' + error.message); return }
      showToast('success', 'Product created')
    }

    setShowProductModal(false)
    setEditingProduct(null)
    setProductForm({ name: '', description: '', price: '', image_url: '', video_url: '', category_id: '', stock: '' })

    // Refresh products
    const { data: productsData } = await supabase
      .from('products')
      .select('*, category:categories(*)')
      .eq('vendor_id', vendor.id)
      .order('created_at', { ascending: false })
    if (productsData) setProducts(productsData)
  }

  const openAddProduct = () => {
    setEditingProduct(null)
    setProductForm({ name: '', description: '', price: '', image_url: '', video_url: '', category_id: '', stock: '' })
    setShowProductModal(true)
  }

  const openEditProduct = (product: Product) => {
    setEditingProduct(product)
    setProductForm({
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      image_url: product.image_url || '',
      video_url: (product as any).video_url || '',
      category_id: product.category_id || '',
      stock: product.stock.toString()
    })
    setShowProductModal(true)
  }

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return
    const { error } = await supabase.from('products').delete().eq('id', productId)
    if (error) { showToast('error', 'Failed to delete: ' + error.message); return }
    setProducts(prev => prev.filter(p => p.id !== productId))
    showToast('success', 'Product deleted')
  }

  const handleSaveSettings = async () => {
    if (!vendor) return
    const { error } = await supabase
      .from('vendors')
      .update({
        shop_name: settingsForm.shop_name,
        description: settingsForm.description,
        phone: settingsForm.phone,
        email: settingsForm.email,
        location: settingsForm.location,
        city: settingsForm.city
      })
      .eq('id', vendor.id)

    if (error) {
      showToast('error', 'Failed to save settings: ' + error.message)
      return
    }

    setVendor(prev => prev ? { ...prev, ...settingsForm } : prev)
    showToast('success', 'Shop settings saved')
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
            <button
              onClick={openAddProduct}
              style={{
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
              <Plus size={18} />
              Add Product
            </button>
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
          overflowX: 'auto',
          width: '100%'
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
                  <table style={{ width: '100%', fontSize: '0.875rem', minWidth: '600px' }}>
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
              <button
                onClick={openAddProduct}
                style={{
                  padding: '0.5rem 1rem',
                  background: 'var(--primary-600)',
                  color: 'white',
                  borderRadius: '6px',
                  fontWeight: 500,
                  fontSize: '0.875rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem'
                }}
              >
                <Plus size={16} />
                Add New
              </button>
            </div>

            {products.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <Package size={48} style={{ marginBottom: '1rem', color: 'var(--gray-400)' }} />
                <p style={{ color: 'var(--gray-500)', marginBottom: '1rem' }}>No products yet</p>
                <button
                  onClick={openAddProduct}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: 'var(--primary-600)',
                    color: 'white',
                    borderRadius: '8px',
                    fontWeight: 500
                  }}
                >
                  Add Your First Product
                </button>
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
                    <ImageWithFallback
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
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => openEditProduct(product)}
                        style={{
                          padding: '0.5rem',
                          background: 'var(--gray-100)',
                          borderRadius: '6px'
                        }}
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(product.id)}
                        style={{
                          padding: '0.5rem',
                          background: '#fee2e2',
                          borderRadius: '6px',
                          color: 'var(--error-500)'
                        }}
                      >
                        <X size={16} />
                      </button>
                    </div>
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
                  value={settingsForm.shop_name}
                  onChange={e => setSettingsForm({ ...settingsForm, shop_name: e.target.value })}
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
                  value={settingsForm.description}
                  onChange={e => setSettingsForm({ ...settingsForm, description: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px',
                    minHeight: '100px'
                  }}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Phone</label>
                <input
                  type="tel"
                  value={settingsForm.phone}
                  onChange={e => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px'
                  }}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Email</label>
                <input
                  type="email"
                  value={settingsForm.email}
                  onChange={e => setSettingsForm({ ...settingsForm, email: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px'
                  }}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Location</label>
                <input
                  type="text"
                  value={settingsForm.location}
                  onChange={e => setSettingsForm({ ...settingsForm, location: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px'
                  }}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>City</label>
                <input
                  type="text"
                  value={settingsForm.city}
                  onChange={e => setSettingsForm({ ...settingsForm, city: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px'
                  }}
                />
              </div>
              <button onClick={handleSaveSettings} style={{
                padding: '0.75rem 1.5rem',
                background: 'var(--primary-600)',
                color: 'white',
                borderRadius: '8px',
                fontWeight: 500,
                cursor: 'pointer'
              }}>
                Save Changes
              </button>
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
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Product Image</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={e => {
                      const file = e.target.files?.[0]
                      if (file) handleImageUpload(file)
                    }}
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    style={{
                      padding: '0.75rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '6px',
                      background: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    <Upload size={16} />
                    {uploading ? 'Uploading...' : 'Upload Image'}
                  </button>
                  <input
                    type="url"
                    value={productForm.image_url}
                    onChange={e => setProductForm({ ...productForm, image_url: e.target.value })}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '6px'
                    }}
                    placeholder="Or enter image URL"
                  />
                </div>
                {productForm.image_url && (
                  <div style={{ marginTop: '0.5rem', width: '80px', height: '80px', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--gray-200)' }}>
                    <ImageWithFallback src={productForm.image_url} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>
                  <Video size={14} style={{ display: 'inline', marginRight: '0.375rem', verticalAlign: 'middle' }} />
                  Product Video URL (optional)
                </label>
                <input
                  type="url"
                  value={productForm.video_url}
                  onChange={e => setProductForm({ ...productForm, video_url: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '6px'
                  }}
                  placeholder="https://youtube.com/..."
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
                    fontWeight: 500,
                    cursor: 'pointer'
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
                    gap: '0.5rem',
                    cursor: 'pointer'
                  }}
                >
                  <Plus size={18} />
                  {editingProduct ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
