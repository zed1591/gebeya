import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Truck, Shield, HeadphonesIcon, MapPin } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import type { Product, Category } from '../types/database'

export default function Home() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const { t } = useLanguage()

  useEffect(() => {
    const fetchData = async () => {
      const [productsRes, categoriesRes] = await Promise.all([
        supabase.from('products').select('*, category:categories(*)').limit(8),
        supabase.from('categories').select('*').limit(6)
      ])

      if (productsRes.data) setFeaturedProducts(productsRes.data)
      if (categoriesRes.data) setCategories(categoriesRes.data)
      setLoading(false)
    }
    fetchData()
  }, [])

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-ET', {
      maximumFractionDigits: 0
    }).format(price)
  }

  const vendors = [
    { name: 'Addis Roasters', location: 'Addis Ababa', image: 'https://images.unsplash.com/photo-1501339847302-ac426a4a0c55?w=200' },
    { name: 'Tibeb Textiles', location: 'Bahir Dar', image: 'https://images.unsplash.com/photo-1558171813-4c088b5d3ac7?w=200' },
    { name: 'Habesha Crafts', location: 'Gondar', image: 'https://images.unsplash.com/photo-1622467827417-9bc5900d0654?w=200' }
  ]

  return (
    <div>
      {/* Free delivery banner */}
      <div style={{
        background: 'var(--primary-700)',
        color: 'white',
        padding: '0.75rem 0',
        textAlign: 'center',
        fontSize: '0.875rem'
      }}>
        <Truck size={16} style={{ display: 'inline', marginRight: '0.5rem', verticalAlign: 'middle' }} />
        Free delivery in Addis Ababa on orders over 2,000 ETB
      </div>

      {/* Hero Section */}
      <section style={{
        background: 'linear-gradient(135deg, #faf9f7 0%, #f5f3f0 100%)',
        padding: 'clamp(2rem, 6vw, 4rem) 0'
      }}>
        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '3rem',
            alignItems: 'center'
          }}>
            <div>
              <h1 style={{
                fontSize: 'clamp(2rem, 5vw, 3.5rem)',
                fontWeight: 700,
                lineHeight: 1.1,
                marginBottom: '1.5rem',
                color: 'var(--gray-900)'
              }}>
                Discover Ethiopia's finest products, from makers you can trust
              </h1>
              <p style={{
                fontSize: '1.125rem',
                color: 'var(--gray-600)',
                lineHeight: 1.7,
                marginBottom: '2rem'
              }}>
                Gebeya connects you directly with local roasters, weavers, and artisans. Authentic coffee, handwoven textiles, spices, and handicrafts — all in one marketplace.
              </p>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <Link to="/products">
                  <button style={{
                    padding: '1rem 2rem',
                    background: 'var(--gray-900)',
                    color: 'white',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    {t.shopNow}
                    <ArrowRight size={20} />
                  </button>
                </Link>
                <Link to="/categories">
                  <button style={{
                    padding: '1rem 2rem',
                    background: 'white',
                    color: 'var(--gray-900)',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '1rem',
                    border: '1px solid var(--gray-300)'
                  }}>
                    {t.browseCategories}
                  </button>
                </Link>
              </div>
            </div>
            <div style={{
              position: 'relative',
              borderRadius: '24px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)'
            }}>
              <img
                src="https://images.unsplash.com/photo-1495474476071-2b1b82f8b42c?w=800"
                alt="Ethiopian marketplace"
                style={{ width: '100%', height: 'auto', display: 'block' }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section style={{ padding: 'clamp(3rem, 6vw, 5rem) 0' }}>
        <div className="container">
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>
            {t.shopByCategory}
          </h2>
          <p style={{ color: 'var(--gray-500)', marginBottom: '2rem' }}>
            Browse curated collections from across Ethiopia
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: '1rem'
          }}>
            {loading ? (
              [...Array(6)].map((_, i) => (
                <div key={i} style={{
                  height: '140px',
                  background: 'var(--gray-100)',
                  borderRadius: '12px',
                  animation: 'pulse 1.5s infinite'
                }} />
              ))
            ) : (
              categories.map(category => (
                <Link key={category.id} to={`/categories/${category.name.toLowerCase()}`}>
                  <div style={{
                    position: 'relative',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    height: '140px',
                    transition: 'transform 0.2s'
                  }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.02)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
                    <img
                      src={category.image_url}
                      alt={category.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <div style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)',
                      display: 'flex',
                      alignItems: 'flex-end',
                      padding: '1rem'
                    }}>
                      <h3 style={{ color: 'white', fontSize: '1rem', fontWeight: 600 }}>{category.name}</h3>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section style={{ padding: 'clamp(3rem, 6vw, 5rem) 0', background: '#faf9f7' }}>
        <div className="container">
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>
            {t.featuredProducts}
          </h2>
          <p style={{ color: 'var(--gray-500)', marginBottom: '2rem' }}>
            Hand-picked items from our top-rated vendors
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '1.5rem'
          }}>
            {loading ? (
              [...Array(8)].map((_, i) => (
                <div key={i} style={{
                  background: 'white',
                  borderRadius: '16px',
                  overflow: 'hidden'
                }}>
                  <div style={{ height: '220px', background: 'var(--gray-200)' }} />
                  <div style={{ padding: '1.25rem' }}>
                    <div style={{ height: '1rem', background: 'var(--gray-200)', marginBottom: '0.5rem', borderRadius: '4px' }} />
                    <div style={{ height: '1.5rem', width: '60%', background: 'var(--gray-200)', borderRadius: '4px' }} />
                  </div>
                </div>
              ))
            ) : (
              featuredProducts.map(product => {
                const hasDiscount = product.compare_at_price && product.compare_at_price > product.price
                const discountPercent = hasDiscount
                  ? Math.round((1 - product.price / (product.compare_at_price || product.price)) * 100)
                  : 0

                return (
                  <Link key={product.id} to={`/product/${product.id}`}>
                    <div style={{
                      background: 'white',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      transition: 'transform 0.2s, box-shadow 0.2s'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform = 'translateY(-4px)'
                      e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.1)'
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = 'translateY(0)'
                      e.currentTarget.style.boxShadow = 'none'
                    }}>
                      <div style={{
                        height: '220px',
                        overflow: 'hidden',
                        position: 'relative',
                        background: '#f5f5f5'
                      }}>
                        <img
                          src={product.image_url}
                          alt={product.name}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            transition: 'transform 0.3s'
                          }}
                        />
                        {hasDiscount && (
                          <span style={{
                            position: 'absolute',
                            top: '12px',
                            left: '12px',
                            background: 'var(--error-500)',
                            color: 'white',
                            padding: '4px 10px',
                            borderRadius: '20px',
                            fontSize: '0.75rem',
                            fontWeight: 600
                          }}>
                            -{discountPercent}%
                          </span>
                        )}
                        {product.stock < 10 && product.stock > 0 && (
                          <span style={{
                            position: 'absolute',
                            top: '12px',
                            right: '12px',
                            background: 'var(--warning-500)',
                            color: 'white',
                            padding: '4px 10px',
                            borderRadius: '20px',
                            fontSize: '0.7rem',
                            fontWeight: 600
                          }}>
                            Low Stock
                          </span>
                        )}
                      </div>
                      <div style={{ padding: '1.25rem' }}>
                        <p style={{
                          color: 'var(--gray-500)',
                          fontSize: '0.75rem',
                          marginBottom: '0.25rem',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}>
                          {product.category?.name}
                        </p>
                        <h3 style={{
                          fontWeight: 600,
                          marginBottom: '0.75rem',
                          color: 'var(--gray-900)',
                          fontSize: '1rem',
                          lineHeight: 1.4
                        }}>
                          {product.name}
                        </h3>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                          <span style={{
                            fontWeight: 700,
                            color: 'var(--gray-900)',
                            fontSize: '1.125rem'
                          }}>
                            {formatPrice(product.price)} ETB
                          </span>
                          {hasDiscount && (
                            <span style={{
                              color: 'var(--gray-400)',
                              fontSize: '0.875rem',
                              textDecoration: 'line-through'
                            }}>
                              {formatPrice(product.compare_at_price || 0)} ETB
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                )
              })
            )}
          </div>

          <div style={{ textAlign: 'center', marginTop: '2rem' }}>
            <Link to="/products">
              <button style={{
                padding: '0.875rem 2rem',
                background: 'var(--gray-900)',
                color: 'white',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.9375rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                View All Products
                <ArrowRight size={18} />
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* Vendors Section */}
      <section style={{ padding: 'clamp(3rem, 6vw, 5rem) 0' }}>
        <div className="container">
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>
            Featured vendors
          </h2>
          <p style={{ color: 'var(--gray-500)', marginBottom: '2rem' }}>
            Independent Ethiopian sellers, each running their own shop
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1.5rem'
          }}>
            {vendors.map((vendor, idx) => (
              <div key={idx} style={{
                background: 'white',
                borderRadius: '16px',
                padding: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
              }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  flexShrink: 0
                }}>
                  <img src={vendor.image} alt={vendor.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div>
                  <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{vendor.name}</h3>
                  <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <MapPin size={14} />
                    {vendor.location}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section style={{
        padding: 'clamp(3rem, 6vw, 5rem) 0',
        background: 'var(--gray-900)',
        color: 'white'
      }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 700, marginBottom: '1rem' }}>
            Sell your products on Gebeya
          </h2>
          <p style={{
            color: 'rgba(255,255,255,0.8)',
            maxWidth: '500px',
            margin: '0 auto 2rem',
            lineHeight: 1.6
          }}>
            Join over 1,200 vendors reaching customers across Ethiopia. Open your shop, list products, and start selling in minutes.
          </p>
          <button style={{
            padding: '1rem 2rem',
            background: 'white',
            color: 'var(--gray-900)',
            borderRadius: '8px',
            fontWeight: 600,
            fontSize: '1rem'
          }}>
            Become a Vendor
          </button>
        </div>
      </section>

      {/* Trust Section */}
      <section style={{ padding: 'clamp(2rem, 4vw, 3rem) 0', borderTop: '1px solid var(--gray-200)' }}>
        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '2rem',
            textAlign: 'center'
          }}>
            <div>
              <Truck size={28} style={{ marginBottom: '0.75rem', color: 'var(--gray-600)' }} />
              <h3 style={{ fontWeight: 600, marginBottom: '0.25rem', fontSize: '1rem' }}>Free Delivery</h3>
              <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>Addis Ababa over 2,000 ETB</p>
            </div>
            <div>
              <Shield size={28} style={{ marginBottom: '0.75rem', color: 'var(--gray-600)' }} />
              <h3 style={{ fontWeight: 600, marginBottom: '0.25rem', fontSize: '1rem' }}>Secure Payment</h3>
              <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>Multiple payment options</p>
            </div>
            <div>
              <HeadphonesIcon size={28} style={{ marginBottom: '0.75rem', color: 'var(--gray-600)' }} />
              <h3 style={{ fontWeight: 600, marginBottom: '0.25rem', fontSize: '1rem' }}>24/7 Support</h3>
              <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>We're here to help</p>
            </div>
          </div>
        </div>
      </section>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
    </div>
  )
}
