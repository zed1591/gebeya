import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Star, MapPin, Truck, Shield } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import { useCurrency } from '../lib/currency'
import ImageWithFallback from '../components/ImageWithFallback'
import SEO from '../components/SEO'
import type { Vendor, Product } from '../types/database'

export default function VendorShop() {
  const { slug } = useParams<{ slug: string }>()
  const { t } = useLanguage()
  const { formatPrice } = useCurrency()
  const [vendor, setVendor] = useState<Vendor | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchVendor = async () => {
      if (!slug) return

      const isOfficial = slug.toLowerCase() === 'mudayhub' || slug.toLowerCase() === 'official-mudayhub' || slug.toLowerCase() === 'gebeya' || slug.toLowerCase() === 'official-gebeya'

      const { data: vendorData } = await supabase
        .from('vendor_public_profiles')
        .select('*')
        .eq('shop_slug', slug)
        .maybeSingle()

      if (vendorData) {
        setVendor(vendorData)

        const { data: productsData } = await supabase
          .from('products')
          .select('*, category:categories(*)')
          .eq('vendor_id', vendorData.id)
          .gt('stock', 0)

        if (productsData) setProducts(productsData)
      } else if (isOfficial) {
        // Fallback for Official MudayHub Store
        const officialVendor = {
          id: 'official-mudayhub',
          user_id: 'official',
          shop_name: 'Official MudayHub Store',
          shop_slug: 'mudayhub',
          description: 'The official marketplace storefront featuring verified products across everyday goods, electronics, fashion, coffee, and artisan crafts.',
          phone: '+251 911 234 567',
          city: 'Addis Ababa',
          subcity: 'Bole',
          rating: 4.9,
          review_count: 156,
          is_verified: true,
          status: 'approved',
          created_at: new Date().toISOString(),
          banner_url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=1200&auto=format&fit=crop&q=80'
        } as unknown as Vendor

        setVendor(officialVendor)

        const { data: productsData } = await supabase
          .from('products')
          .select('*, category:categories(*)')
          .gt('stock', 0)
          .order('created_at', { ascending: false })
          .limit(20)

        if (productsData) setProducts(productsData)
      }
      setLoading(false)
    }
    fetchVendor()
  }, [slug])

  if (loading) {
    return (
      <div className="container" style={{ paddingBlock: '4rem' }}>
        <div className="pulse" style={{ height: '300px', background: 'var(--gray-200)', borderRadius: '12px', marginBottom: '2rem' }} />
      </div>
    )
  }

  if (!vendor) {
    return (
      <div className="container" style={{ paddingBlock: '4rem', textAlign: 'center' }}>
        <SEO title="Vendor Not Found | MudayHub" noindex={true} />
        <h1>Vendor Not Found</h1>
        <Link to="/products">
          <button style={{
            padding: '0.75rem 1.5rem',
            background: 'var(--primary-600)',
            color: 'white',
            borderRadius: '8px',
            marginTop: '1.5rem'
          }}>
            {t('browseProducts')}
          </button>
        </Link>
      </div>
    )
  }

  const hasDiscount = (product: Product) => {
    return product.compare_at_price && product.compare_at_price > product.price
  }

  const getDiscount = (product: Product) => {
    if (!hasDiscount(product)) return 0
    return Math.round((1 - product.price / (product.compare_at_price || product.price)) * 100)
  }

  return (
    <div style={{ padding: '2rem 0', background: 'var(--surface-secondary)', minHeight: '100vh' }}>
      <SEO
        title={`${vendor.shop_name} — Storefront | MudayHub | ሙዳይ ሀብ`}
        description={vendor.description || `Shop verified products from ${vendor.shop_name} on MudayHub Marketplace.`}
        canonical={`/vendor/${slug}`}
      />
      <div className="container">
        <Link to="/products" style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          color: 'var(--text-muted)',
          marginBottom: '2rem',
          fontWeight: 500
        }}>
          <ArrowLeft size={20} />
          Back to Products
        </Link>

        {/* Vendor Header */}
        <div style={{
          background: 'var(--bg-card)',
          borderRadius: '12px',
          padding: '2rem',
          marginBottom: '2rem',
          border: '1px solid var(--border-light)',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2rem', alignItems: 'start' }}>
            <div style={{
              width: '120px',
              height: '120px',
              borderRadius: '12px',
              background: 'var(--primary-100)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2.5rem',
              fontWeight: 700,
              color: 'var(--primary-600)'
            }}>
              {vendor.shop_name.slice(0, 2).toUpperCase()}
            </div>

            <div>
              <h1 style={{
                fontSize: '2rem',
                fontWeight: 700,
                marginBottom: '0.5rem'
              }}>
                {vendor.shop_name}
              </h1>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', gap: '2px' }}>
                    {[1, 2, 3, 4, 5].map(i => (
                      <Star
                        key={i}
                        size={16}
                        fill={i <= Math.round(vendor.rating) ? 'var(--secondary-500)' : 'none'}
                        color={i <= Math.round(vendor.rating) ? 'var(--secondary-500)' : 'var(--gray-300)'}
                      />
                    ))}
                  </div>
                  <span style={{ fontWeight: 600 }}>{vendor.rating.toFixed(1)}</span>
                  <span style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>
                    ({vendor.review_count} reviews)
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--gray-600)' }}>
                  <Truck size={16} />
                  <span style={{ fontSize: '0.875rem' }}>{vendor.total_sales} sales</span>
                </div>
              </div>

              {vendor.description && (
                <p style={{
                  color: 'var(--gray-600)',
                  lineHeight: 1.6,
                  marginBottom: '1rem'
                }}>
                  {vendor.description}
                </p>
              )}

              <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', fontSize: '0.9375rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <MapPin size={16} style={{ color: 'var(--primary-600)' }} />
                  <span>{vendor.location}, {vendor.city}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Shield size={16} style={{ color: 'var(--primary-600)' }} />
                  <span>Verified Seller</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Products Section */}
        <div>
          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: 700,
            marginBottom: '1.5rem'
          }}>
            Products ({products.length})
          </h2>

          {products.length === 0 ? (
            <div style={{
              background: 'var(--bg-card)',
              borderRadius: '12px',
              padding: '3rem',
              textAlign: 'center',
              border: '1px solid var(--border-light)',
              color: 'var(--text-muted)'
            }}>
              <p>No products available from this vendor yet.</p>
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
              gap: '1.25rem'
            }}>
              {products.map(product => (
                <Link key={product.id} to={`/product/${product.id}`}>
                  <div style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-light)',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    transition: 'box-shadow 0.2s'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.boxShadow = 'var(--shadow-md)'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.boxShadow = 'none'
                  }}>
                    <div style={{
                      height: '200px',
                      overflow: 'hidden',
                      position: 'relative',
                      background: 'var(--surface-tertiary)'
                    }}>
                      <ImageWithFallback
                        src={product.image_url}
                        alt={product.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                      />
                      {hasDiscount(product) && (
                        <span style={{
                          position: 'absolute',
                          top: '10px',
                          right: '10px',
                          background: 'var(--error-500)',
                          color: 'white',
                          padding: '0.25rem 0.625rem',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          fontWeight: 600
                        }}>
                          -{getDiscount(product)}%
                        </span>
                      )}
                    </div>
                    <div style={{ padding: '1rem' }}>
                      <h3 style={{
                        fontWeight: 600,
                        marginBottom: '0.375rem',
                        color: 'var(--text-main)',
                        fontSize: '0.9375rem',
                        lineHeight: 1.4
                      }}>
                        {product.name}
                      </h3>
                      <p style={{
                        color: 'var(--text-muted)',
                        fontSize: '0.8125rem',
                        marginBottom: '0.5rem'
                      }}>
                        {product.category?.name}
                      </p>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                        <span style={{
                          fontWeight: 700,
                          color: 'var(--text-main)',
                          fontSize: '1rem'
                        }}>
                           {formatPrice(product.price)}
                        </span>
                        {hasDiscount(product) && (
                          <span style={{
                            color: 'var(--gray-400)',
                            fontSize: '0.8125rem',
                            textDecoration: 'line-through'
                          }}>
                            {formatPrice(product.compare_at_price || 0)}
                          </span>
                        )}
                      </div>
                      {product.stock > 10 ? (
                        <p style={{
                          color: 'var(--success-500)',
                          fontSize: '0.75rem',
                          marginTop: '0.375rem',
                          fontWeight: 500
                        }}>
                          In stock
                        </p>
                      ) : (
                        <p style={{
                          color: 'var(--warning-600)',
                          fontSize: '0.75rem',
                          marginTop: '0.375rem',
                          fontWeight: 500
                        }}>
                          Only {product.stock} left
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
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
