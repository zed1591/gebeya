import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MapPin, Star, Check, Truck, Shield, HeadphonesIcon } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import type { Product, Category } from '../types/database'

export default function Home() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const { t } = useLanguage()

  useEffect(() => {
    const fetchData = async () => {
      const [productsRes, categoriesRes] = await Promise.all([
        supabase.from('products').select('*, category:categories(*)').limit(8),
        supabase.from('categories').select('*')
      ])

      if (productsRes.data) setFeaturedProducts(productsRes.data)
      if (categoriesRes.data) setCategories(categoriesRes.data)

      // Get product counts per category
      const { data: counts } = await supabase
        .from('products')
        .select('category_id')

      if (counts) {
        const countMap: Record<string, number> = {}
        counts.forEach((item: { category_id: string }) => {
          countMap[item.category_id] = (countMap[item.category_id] || 0) + 1
        })
        setCategoryCounts(countMap)
      }

      setLoading(false)
    }
    fetchData()
  }, [])

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-ET', {
      maximumFractionDigits: 0
    }).format(price)
  }

  const categoryAmharicNames: Record<string, string> = {
    'Coffee': 'ቡና',
    'Traditional Clothing': 'ባህላዊ ልብስ',
    'Handicrafts': 'የእጅ ሥራ',
    'Spices & Food': 'ቅመማ ቅመም',
    'Leather Goods': 'የቆዳ ምርቶች',
    'Jewelry': 'ጌጣጌጥ',
    'Home Decor': 'የቤት እቃዎች',
    'Textiles': 'ጨርቅ',
    'Musical Instruments': 'ሙዚቃ ቱል',
    'Art & Paintings': 'ሥነ ጥበብ'
  }

  const vendors = [
    { name: 'Addis Roasters', location: 'Addis Ababa', rating: 4.9, products: 32, initials: 'AR' },
    { name: 'Tibeb Textiles', location: 'Bahir Dar', rating: 4.8, products: 47, initials: 'TT' },
    { name: 'Habesha Crafts', location: 'Gondar', rating: 4.7, products: 58, initials: 'HC' }
  ]

  return (
    <div>
      {/* Free delivery banner */}
      <div style={{
        background: 'var(--gray-900)',
        color: 'white',
        padding: '0.625rem 0',
        textAlign: 'center',
        fontSize: '0.875rem',
        fontWeight: 500
      }}>
        <Truck size={14} style={{ display: 'inline', marginRight: '0.5rem', verticalAlign: 'middle' }} />
        Free delivery in Addis Ababa on orders over 2,000 ETB
      </div>

      {/* Hero Section */}
      <section style={{
        background: 'linear-gradient(135deg, #fefefe 0%, #f8f7f5 100%)',
        padding: 'clamp(2.5rem, 6vw, 5rem) 0'
      }}>
        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '3rem',
            alignItems: 'center'
          }}>
            <div>
              {/* Trust badge */}
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'var(--gray-100)',
                padding: '0.5rem 1rem',
                borderRadius: '100px',
                fontSize: '0.875rem',
                marginBottom: '1.5rem',
                color: 'var(--gray-700)'
              }}>
                <Check size={14} style={{ color: 'var(--success-500)' }} />
                Trusted by 1,200+ Ethiopian vendors
              </div>

              <h1 style={{
                fontSize: 'clamp(2rem, 5vw, 3.25rem)',
                fontWeight: 700,
                lineHeight: 1.15,
                marginBottom: '1.25rem',
                color: 'var(--gray-900)'
              }}>
                Discover Ethiopia's finest products, from makers you can trust
              </h1>
              <p style={{
                fontSize: '1.125rem',
                color: 'var(--gray-600)',
                lineHeight: 1.7,
                marginBottom: '1.5rem'
              }}>
                Gebeya connects you directly with local roasters, weavers, and artisans. Authentic coffee, handwoven textiles, spices, and handicrafts — all in one marketplace.
              </p>

              {/* Trust badges */}
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                  <Check size={16} style={{ color: 'var(--success-500)' }} />
                  Verified sellers
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                  <Truck size={16} style={{ color: 'var(--primary-600)' }} />
                  Nationwide delivery
                </div>
              </div>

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
                    gap: '0.5rem',
                    border: 'none',
                    cursor: 'pointer'
                  }}>
                    {t.shopNow}
                    <ArrowRight size={18} />
                  </button>
                </Link>
              </div>
            </div>
            <div style={{
              position: 'relative',
              borderRadius: '20px',
              overflow: 'hidden',
              boxShadow: '0 30px 60px -15px rgba(0, 0, 0, 0.12)',
              aspectRatio: '4/3',
              background: 'linear-gradient(135deg, #f0ebe5, #e8e2da)'
            }}>
              <img
                src="https://images.unsplash.com/photo-1511537190424-039f31c5334d?w=800"
                alt="Ethiopian marketplace with coffee baskets and traditional goods"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section style={{ padding: 'clamp(2.5rem, 5vw, 4rem) 0' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {t.shopByCategory}
            </h2>
            <Link to="/categories" style={{ color: 'var(--primary-600)', fontWeight: 500, fontSize: '0.9375rem' }}>
              View all
            </Link>
          </div>
          <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
            Browse curated collections from across Ethiopia
          </p>

          <div style={{
            display: 'flex',
            gap: '0.75rem',
            flexWrap: 'wrap'
          }}>
            {loading ? (
              [...Array(6)].map((_, i) => (
                <div key={i} style={{
                  height: '44px',
                  width: '140px',
                  background: 'var(--gray-100)',
                  borderRadius: '100px',
                  animation: 'pulse 1.5s infinite'
                }} />
              ))
            ) : (
              categories.slice(0, 6).map(category => {
                const count = categoryCounts[category.id] || 0
                const amharicName = categoryAmharicNames[category.name] || ''

                return (
                  <Link key={category.id} to={`/categories/${category.name.toLowerCase()}`}>
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.375rem',
                      padding: '0.75rem 1.25rem',
                      background: 'white',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '100px',
                      fontSize: '0.9375rem',
                      fontWeight: 500,
                      transition: 'all 0.2s',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = 'var(--gray-50)'
                      e.currentTarget.style.borderColor = 'var(--gray-300)'
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = 'white'
                      e.currentTarget.style.borderColor = 'var(--gray-200)'
                    }}>
                      <span>{category.name}</span>
                      <span style={{ color: 'var(--gray-500)', fontSize: '0.8125rem' }}>{amharicName}</span>
                      <span style={{
                        background: 'var(--gray-100)',
                        padding: '0.125rem 0.5rem',
                        borderRadius: '100px',
                        fontSize: '0.75rem',
                        color: 'var(--gray-600)'
                      }}>
                        {count}
                      </span>
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section style={{ padding: 'clamp(2.5rem, 5vw, 4rem) 0', background: '#faf9f7' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {t.featuredProducts}
            </h2>
            <Link to="/products" style={{ color: 'var(--primary-600)', fontWeight: 500, fontSize: '0.9375rem' }}>
              View all
            </Link>
          </div>
          <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
            Hand-picked items from our top-rated vendors
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: '1.25rem'
          }}>
            {loading ? (
              [...Array(8)].map((_, i) => (
                <div key={i} style={{
                  background: 'white',
                  borderRadius: '12px',
                  overflow: 'hidden'
                }}>
                  <div style={{ height: '200px', background: 'var(--gray-200)' }} />
                  <div style={{ padding: '1rem' }}>
                    <div style={{ height: '0.75rem', background: 'var(--gray-200)', marginBottom: '0.5rem', borderRadius: '4px', width: '30%' }} />
                    <div style={{ height: '1rem', background: 'var(--gray-200)', marginBottom: '0.5rem', borderRadius: '4px' }} />
                    <div style={{ height: '0.875rem', background: 'var(--gray-200)', width: '40%', borderRadius: '4px' }} />
                  </div>
                </div>
              ))
            ) : (
              featuredProducts.map(product => {
                const hasDiscount = product.compare_at_price && product.compare_at_price > product.price
                const discountPercent = hasDiscount
                  ? Math.round((1 - product.price / (product.compare_at_price || product.price)) * 100)
                  : 0

                const vendorName = product.name.toLowerCase().includes('coffee')
                  ? 'Addis Roasters'
                  : product.category?.name === 'Traditional Clothing' || product.category?.name === 'Textiles'
                    ? 'Tibeb Textiles'
                    : product.category?.name === 'Leather Goods'
                      ? 'Sheba Leather Co.'
                      : product.category?.name === 'Jewelry'
                        ? 'Lalibela Silver'
                        : 'Habesha Crafts'

                const rating = (4.5 + Math.random() * 0.5).toFixed(1)
                const reviews = Math.floor(20 + Math.random() * 200)

                return (
                  <Link key={product.id} to={`/product/${product.id}`}>
                    <div style={{
                      background: 'white',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      transition: 'transform 0.2s, box-shadow 0.2s'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform = 'translateY(-3px)'
                      e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.08)'
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = 'translateY(0)'
                      e.currentTarget.style.boxShadow = 'none'
                    }}>
                      <div style={{
                        height: '200px',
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
                            objectFit: 'cover'
                          }}
                          onError={(e) => {
                            e.currentTarget.src = 'https://images.unsplash.com/photo-1511537190424-039f31c5334d?w=400'
                          }}
                        />
                        {hasDiscount && (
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
                            -{discountPercent}%
                          </span>
                        )}
                      </div>
                      <div style={{ padding: '1rem' }}>
                        <Link to={`/vendors/${vendorName.toLowerCase().replace(/\s+/g, '-')}`} onClick={e => e.stopPropagation()}>
                          <p style={{
                            color: 'var(--primary-600)',
                            fontSize: '0.75rem',
                            marginBottom: '0.375rem',
                            fontWeight: 500,
                            cursor: 'pointer'
                          }}>
                            {vendorName}
                          </p>
                        </Link>
                        <h3 style={{
                          fontWeight: 600,
                          marginBottom: '0.375rem',
                          color: 'var(--gray-900)',
                          fontSize: '0.9375rem',
                          lineHeight: 1.4
                        }}>
                          {product.name}
                        </h3>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.5rem' }}>
                          <Star size={12} fill="#f59e0b" color="#f59e0b" />
                          <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>{rating}</span>
                          <span style={{ color: 'var(--gray-400)', fontSize: '0.8125rem' }}>({reviews})</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                          <span style={{
                            fontWeight: 700,
                            color: 'var(--gray-900)',
                            fontSize: '1rem'
                          }}>
                            {formatPrice(product.price)} ETB
                          </span>
                          {hasDiscount && (
                            <span style={{
                              color: 'var(--gray-400)',
                              fontSize: '0.8125rem',
                              textDecoration: 'line-through'
                            }}>
                              {formatPrice(product.compare_at_price || 0)}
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
        </div>
      </section>

      {/* Vendors Section */}
      <section style={{ padding: 'clamp(2.5rem, 5vw, 4rem) 0' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              Featured vendors
            </h2>
            <Link to="/vendors" style={{ color: 'var(--primary-600)', fontWeight: 500, fontSize: '0.9375rem' }}>
              All vendors
            </Link>
          </div>
          <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
            Independent Ethiopian sellers, each running their own shop
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1rem'
          }}>
            {vendors.map((vendor, idx) => (
              <div key={idx} style={{
                background: 'white',
                borderRadius: '12px',
                padding: '1.25rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
              }}>
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '12px',
                  background: 'var(--gray-100)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                  fontWeight: 600,
                  color: 'var(--gray-600)'
                }}>
                  {vendor.initials}
                </div>
                <h3 style={{ fontWeight: 600, marginBottom: '0.25rem', fontSize: '1rem' }}>{vendor.name}</h3>
                <p style={{
                  color: 'var(--gray-500)',
                  fontSize: '0.8125rem',
                  marginBottom: '0.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem'
                }}>
                  <MapPin size={12} />
                  {vendor.location}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Star size={12} fill="#f59e0b" color="#f59e0b" />
                    <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{vendor.rating}</span>
                  </div>
                  <span style={{ color: 'var(--gray-400)', fontSize: '0.8125rem' }}>
                    {vendor.products} products
                  </span>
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
            margin: '0 auto 1.5rem',
            lineHeight: 1.6
          }}>
            Join over 1,200 vendors reaching customers across Ethiopia. Open your shop, list products, and start selling in minutes.
          </p>
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
            marginBottom: '2rem',
            alignItems: 'center'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'rgba(255,255,255,0.9)', fontSize: '0.9375rem' }}>
              <Check size={16} style={{ color: 'var(--success-400)' }} />
              Reach thousands of buyers
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'rgba(255,255,255,0.9)', fontSize: '0.9375rem' }}>
              <Check size={16} style={{ color: 'var(--success-400)' }} />
              Grow your business online
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'rgba(255,255,255,0.9)', fontSize: '0.9375rem' }}>
              <Check size={16} style={{ color: 'var(--success-400)' }} />
              Manage your own shop
            </div>
          </div>
          <Link to="/become-vendor">
            <button style={{
              padding: '1rem 2rem',
              background: 'white',
              color: 'var(--gray-900)',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '1rem',
              cursor: 'pointer',
              border: 'none'
            }}>
              Become a Vendor
            </button>
          </Link>
        </div>
      </section>

      {/* Trust Section */}
      <section style={{ padding: 'clamp(2rem, 4vw, 3rem) 0', background: 'white', borderTop: '1px solid var(--gray-200)' }}>
        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '2rem',
            textAlign: 'center'
          }}>
            <div>
              <Truck size={24} style={{ marginBottom: '0.5rem', color: 'var(--gray-600)' }} />
              <h3 style={{ fontWeight: 600, marginBottom: '0.25rem', fontSize: '0.9375rem' }}>Fast Delivery</h3>
              <p style={{ color: 'var(--gray-500)', fontSize: '0.8125rem' }}>Nationwide shipping</p>
            </div>
            <div>
              <Shield size={24} style={{ marginBottom: '0.5rem', color: 'var(--gray-600)' }} />
              <h3 style={{ fontWeight: 600, marginBottom: '0.25rem', fontSize: '0.9375rem' }}>Secure Payment</h3>
              <p style={{ color: 'var(--gray-500)', fontSize: '0.8125rem' }}>Multiple payment options</p>
            </div>
            <div>
              <HeadphonesIcon size={24} style={{ marginBottom: '0.5rem', color: 'var(--gray-600)' }} />
              <h3 style={{ fontWeight: 600, marginBottom: '0.25rem', fontSize: '0.9375rem' }}>24/7 Support</h3>
              <p style={{ color: 'var(--gray-500)', fontSize: '0.8125rem' }}>We're here to help</p>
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
