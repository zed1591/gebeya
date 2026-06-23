import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MapPin, Star, Check, Truck, Shield, HeadphonesIcon, Heart, ShoppingCart, BadgeCheck, Coffee, Shirt, Palette, Soup, Briefcase, Gem, Zap, Clock, ChevronRight } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import { useCart } from '../hooks/useCart'
import { useWishlist } from '../hooks/useWishlist'
import type { Product, Category } from '../types/database'

export default function Home() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set())
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set())
  const { t } = useLanguage()
  const { addToCart } = useCart()
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist()

  useEffect(() => {
    const fetchData = async () => {
      const [productsRes, categoriesRes] = await Promise.all([
        supabase.from('products').select('*, category:categories(*)').limit(10),
        supabase.from('categories').select('*')
      ])

      if (productsRes.data) setFeaturedProducts(productsRes.data)
      if (categoriesRes.data) setCategories(categoriesRes.data)

      const { data: counts } = await supabase.from('products').select('category_id')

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
    return new Intl.NumberFormat('en-ET', { maximumFractionDigits: 0 }).format(price)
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
    { name: 'Habesha Crafts', location: 'Gondar', rating: 4.7, products: 58, initials: 'HC' },
    { name: 'Sheba Leather Co.', location: 'Addis Ababa', rating: 4.9, products: 24, initials: 'SL' }
  ]

  return (
    <div>
      {/* Premium Hero Carousel (Static representation for now) */}
      <section style={{ position: 'relative', overflow: 'hidden', background: '#000', minHeight: '500px' }}>
        <div style={{ position: 'absolute', inset: 0 }}>
          <img 
            src="https://images.unsplash.com/photo-1511537190424-039f31c5334d?w=1600&h=800&fit=crop" 
            alt="Ethiopian marketplace" 
            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.6 }} 
          />
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(90deg, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.4) 50%, transparent 100%)'
          }} />
        </div>

        <div className="container" style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'center', padding: '5rem 2rem' }}>
          <div style={{ maxWidth: '600px', animation: 'slideInRight 0.8s ease-out' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
              background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(10px)',
              padding: '0.5rem 1rem', borderRadius: '100px', fontSize: '0.875rem',
              marginBottom: '1.5rem', color: 'white', border: '1px solid rgba(255,255,255,0.2)'
            }}>
              <Zap size={14} style={{ color: 'var(--brand-accent)' }} />
              Deal of the Day
            </div>
            
            <h1 style={{
              fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 800, fontFamily: 'var(--font-display)',
              lineHeight: 1.1, marginBottom: '1.25rem', color: 'white'
            }}>
              Authentic <span className="gradient-text" style={{ background: 'linear-gradient(135deg, var(--eth-green), var(--eth-yellow))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Ethiopian</span> Coffee
            </h1>
            
            <p style={{ fontSize: '1.25rem', color: 'rgba(255,255,255,0.9)', lineHeight: 1.6, marginBottom: '2rem' }}>
              Directly sourced from Yirgacheffe and Sidamo roasters. Experience the birthplace of coffee with up to 40% off.
            </p>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <Link to="/categories/coffee">
                <button className="btn-primary" style={{ padding: '1rem 2.5rem', fontSize: '1.125rem' }}>
                  Shop Coffee Deals <ArrowRight size={20} />
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Departments */}
      <section style={{ padding: 'clamp(3rem, 5vw, 5rem) 0', background: 'var(--surface-secondary)' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem' }}>
            <div>
              <h2 className="section-title">Shop by Department</h2>
              <p className="section-subtitle">Explore authentic products from local artisans</p>
            </div>
            <Link to="/categories" style={{ color: 'var(--brand-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              View all <ChevronRight size={16} />
            </Link>
          </div>

          <div className="category-grid">
            {loading ? (
              [...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: '140px' }} />)
            ) : (
              categories.slice(0, 6).map((category, index) => {
                const count = categoryCounts[category.id] || 0
                const amharicName = categoryAmharicNames[category.name] || ''
                const delay = index * 0.1

                return (
                  <Link key={category.id} to={`/categories/${category.name.toLowerCase()}`} style={{ animation: `fadeInUp 0.5s ease-out ${delay}s both` }}>
                    <div className="category-card glass" style={{
                      padding: '1.5rem', borderRadius: 'var(--radius-xl)',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center',
                      background: 'white', border: '1px solid var(--gray-200)', height: '100%'
                    }}>
                      <div className="category-icon-circle" style={{
                        width: '64px', height: '64px', borderRadius: '50%',
                        background: 'var(--brand-primary-50)', display: 'flex', alignItems: 'center',
                        justifyContent: 'center', color: 'var(--brand-primary)', marginBottom: '1rem'
                      }}>
                        <img src={`https://ui-avatars.com/api/?name=${category.name}&background=10b981&color=fff&rounded=true&bold=true`} alt={category.name} style={{ width: '40px', height: '40px', borderRadius: '50%' }} />
                      </div>
                      <h3 style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--gray-900)' }}>{category.name}</h3>
                      <div style={{ color: 'var(--gray-500)', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
                        {amharicName} • {count} items
                      </div>
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        </div>
      </section>

      {/* Flash Sales & Trending */}
      <section style={{ padding: '4rem 0', background: 'white' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{
                background: 'linear-gradient(135deg, var(--error-500), var(--error-600))',
                width: '40px', height: '40px', borderRadius: '10px',
                display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white',
                animation: 'pulse 2s infinite'
              }}>
                <Zap size={20} fill="white" />
              </div>
              <div>
                <h2 className="section-title">Flash Sales</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--error-500)', fontSize: '0.875rem', fontWeight: 600 }}>
                  <Clock size={14} /> Ends in 05:24:12
                </div>
              </div>
            </div>
            <Link to="/products" style={{ color: 'var(--brand-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              See all deals <ChevronRight size={16} />
            </Link>
          </div>

          <div className="product-grid">
            {loading ? (
              [...Array(5)].map((_, i) => (
                <div key={i} className="skeleton" style={{ height: '350px' }} />
              ))
            ) : (
              featuredProducts.map((product, index) => {
                const hasDiscount = product.compare_at_price && product.compare_at_price > product.price
                const discountPercent = hasDiscount
                  ? Math.round((1 - product.price / (product.compare_at_price || product.price)) * 100)
                  : Math.floor(Math.random() * 30) + 10 // Mock discount for flash sale

                const inWishlist = isInWishlist(product.id)

                const handleWishlistToggle = (e: React.MouseEvent) => {
                  e.preventDefault()
                  e.stopPropagation()
                  if (inWishlist) removeFromWishlist(product.id)
                  else addToWishlist(product.id)
                }

                const handleAddToCart = async (e: React.MouseEvent) => {
                  e.preventDefault()
                  e.stopPropagation()
                  await addToCart(product.id)
                }

                return (
                  <div key={product.id} className="product-card" style={{ animation: `fadeInUp 0.5s ease-out ${index * 0.1}s both` }}>
                    <Link to={`/product/${product.id}`} style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', height: '100%' }}>
                      
                      <div style={{ position: 'relative', aspectRatio: '4/3', overflow: 'hidden', background: 'var(--surface-tertiary)' }}>
                        <img
                          src={product.image_url} alt={product.name} className="product-image"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        
                        <div style={{ position: 'absolute', top: '12px', left: '12px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <span className="badge-deal">-{discountPercent}% OFF</span>
                          {index === 0 && <span className="badge-bestseller">#1 Bestseller</span>}
                        </div>

                        <button
                          className="product-wishlist-btn" onClick={handleWishlistToggle}
                          style={{
                            position: 'absolute', top: '12px', right: '12px', width: '36px', height: '36px',
                            borderRadius: '50%', background: 'white', display: 'flex', alignItems: 'center',
                            justifyContent: 'center', boxShadow: 'var(--shadow-md)',
                            color: inWishlist ? 'var(--error-500)' : 'var(--gray-400)', zIndex: 10
                          }}
                        >
                          <Heart size={18} fill={inWishlist ? 'var(--error-500)' : 'none'} />
                        </button>
                      </div>

                      <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.5rem' }}>
                          <span style={{ color: 'var(--brand-primary)', fontSize: '0.75rem', fontWeight: 600 }}>
                            {product.category?.name || 'Local Store'}
                          </span>
                          <BadgeCheck size={14} color="var(--brand-primary)" />
                        </div>
                        
                        <h3 className="line-clamp-2" style={{ fontWeight: 600, color: 'var(--gray-900)', fontSize: '1rem', lineHeight: 1.4, marginBottom: '0.5rem' }}>
                          {product.name}
                        </h3>

                        <div className="star-rating" style={{ marginBottom: '1rem' }}>
                          <Star size={14} className="star-filled" fill="currentColor" />
                          <Star size={14} className="star-filled" fill="currentColor" />
                          <Star size={14} className="star-filled" fill="currentColor" />
                          <Star size={14} className="star-filled" fill="currentColor" />
                          <Star size={14} className="star-filled" fill="currentColor" />
                          <span style={{ color: 'var(--brand-primary)', fontSize: '0.8125rem', fontWeight: 600, marginLeft: '0.25rem' }}>
                            {Math.floor(Math.random() * 500) + 50} reviews
                          </span>
                        </div>

                        <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', textDecoration: 'line-through' }}>
                              {formatPrice(product.compare_at_price || product.price * 1.4)} ETB
                            </div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--gray-900)' }}>
                              {formatPrice(product.price)} <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>ETB</span>
                            </div>
                          </div>
                          
                          <button
                            onClick={handleAddToCart}
                            style={{
                              width: '40px', height: '40px', borderRadius: '50%', background: 'var(--brand-primary)',
                              color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              boxShadow: 'var(--shadow-md)', transition: 'transform var(--transition-fast)'
                            }}
                            onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
                            onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                          >
                            <ShoppingCart size={18} />
                          </button>
                        </div>
                      </div>
                    </Link>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </section>

      {/* Promo Banner */}
      <section className="promo-banner" style={{ padding: '4rem 0', margin: '2rem 0' }}>
        <div className="container" style={{ position: 'relative', zIndex: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '2rem' }}>
          <div style={{ maxWidth: '600px' }}>
            <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 800, marginBottom: '1rem', fontFamily: 'var(--font-display)', lineHeight: 1.1 }}>
              Support Local Artisans. <br/>
              <span className="gradient-text">Empower Communities.</span>
            </h2>
            <p style={{ fontSize: '1.125rem', color: 'rgba(255,255,255,0.8)', marginBottom: '2rem' }}>
              Every purchase on Gebeya directly supports Ethiopian creators, weavers, roasters, and farmers. Join us in celebrating our rich heritage.
            </p>
            <Link to="/about">
              <button className="btn-secondary" style={{ background: 'transparent', color: 'white', borderColor: 'rgba(255,255,255,0.3)' }}>
                Read Our Story
              </button>
            </Link>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="glass-dark" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--brand-accent)', marginBottom: '0.5rem' }}>1.2K+</div>
              <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.875rem' }}>Verified Sellers</div>
            </div>
            <div className="glass-dark" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--brand-accent)', marginBottom: '0.5rem' }}>50K+</div>
              <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.875rem' }}>Happy Customers</div>
            </div>
          </div>
        </div>
      </section>

      {/* Top Sellers / Vendors */}
      <section style={{ padding: '4rem 0', background: 'var(--surface-secondary)' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem' }}>
            <div>
              <h2 className="section-title">Official Brand Stores</h2>
              <p className="section-subtitle">Shop directly from trusted Ethiopian brands</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
            {vendors.map((vendor, idx) => (
              <div key={idx} style={{
                background: 'white', borderRadius: 'var(--radius-xl)', padding: '1.5rem',
                border: '1px solid var(--gray-200)', transition: 'all var(--transition-base)',
                cursor: 'pointer'
              }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = 'var(--shadow-lg)'; e.currentTarget.style.borderColor = 'var(--brand-primary-200)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = 'var(--gray-200)' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div style={{
                    width: '64px', height: '64px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--gray-100), var(--gray-200))',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', fontWeight: 700, color: 'var(--gray-600)'
                  }}>
                    {vendor.initials}
                  </div>
                  <div>
                    <h3 style={{ fontWeight: 700, fontSize: '1.125rem', color: 'var(--gray-900)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      {vendor.name} <BadgeCheck size={16} color="var(--brand-primary)" />
                    </h3>
                    <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <MapPin size={12} /> {vendor.location}
                    </p>
                  </div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 700, color: 'var(--gray-900)' }}>
                      <Star size={14} className="star-filled" fill="currentColor" /> {vendor.rating}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>Rating</div>
                  </div>
                  <div style={{ width: '1px', height: '24px', background: 'var(--gray-200)' }} />
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontWeight: 700, color: 'var(--gray-900)' }}>{vendor.products}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>Products</div>
                  </div>
                  <div style={{ width: '1px', height: '24px', background: 'var(--gray-200)' }} />
                  <div style={{ textAlign: 'center' }}>
                    <button style={{ color: 'var(--brand-primary)', fontWeight: 600, fontSize: '0.875rem' }}>Visit</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Value Props / Trust Icons */}
      <section style={{ padding: '3rem 0', background: 'white', borderTop: '1px solid var(--gray-200)' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'var(--brand-primary-50)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--brand-primary)' }}>
                <Truck size={28} />
              </div>
              <div>
                <h4 style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--gray-900)' }}>Fast & Secure Delivery</h4>
                <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>Nationwide shipping available</p>
              </div>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'var(--brand-accent-50)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--brand-accent)' }}>
                <Shield size={28} />
              </div>
              <div>
                <h4 style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--gray-900)' }}>100% Safe Payments</h4>
                <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>Telebirr, CBE Birr & more</p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'var(--brand-primary-50)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--brand-primary)' }}>
                <HeadphonesIcon size={28} />
              </div>
              <div>
                <h4 style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--gray-900)' }}>24/7 Local Support</h4>
                <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>Dedicated help desk</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
