import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Truck, Shield, HeadphonesIcon, Star, RefreshCw, Sparkles, CheckCircle2, ShieldCheck, Zap, ChevronLeft, ChevronRight } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'
import { useProductRatings } from '../hooks/useProductRatings'
import { formatPrice } from '../lib/utils'
import ImageWithFallback from '../components/ImageWithFallback'
import StarRating from '../components/StarRating'
import type { Product, Category } from '../types/database'

const CATEGORY_SETS = [
  {
    id: 'set-traditional',
    badge: 'Artisan Originals',
    title: 'Marketplace Highlights',
    cards: [
      {
        emoji: '☕',
        title: 'Wild Coffee',
        desc: 'Yirgacheffe & Sidama roast',
        link: '/categories/coffee',
        badge: 'Highland Beans',
        bg: 'linear-gradient(135deg, #fffbeb, #fef3c7)',
        border: '#fde68a',
        titleColor: '#92400e',
        descColor: '#b45309'
      },
      {
        emoji: '👗',
        title: 'Habesha Kemis',
        desc: 'Handwoven Shemma & Tibeb',
        link: '/categories/traditional%20clothing',
        badge: 'Handwoven',
        bg: 'linear-gradient(135deg, #f0fdf4, #dcfce7)',
        border: '#bbf7d0',
        titleColor: '#166534',
        descColor: '#15803d'
      },
      {
        emoji: '🏺',
        title: 'Handicrafts',
        desc: 'Jebena, Mesob & Leather craft',
        link: '/categories/handicrafts',
        badge: 'Artisan Made',
        bg: 'linear-gradient(135deg, #eff6ff, #dbeafe)',
        border: '#bfdbfe',
        titleColor: '#1e40af',
        descColor: '#1d4ed8'
      },
      {
        emoji: '🌶️',
        title: 'Organic Spices',
        desc: 'Pure Berbere & Highland Honey',
        link: '/categories/spices%20&%20food',
        badge: 'Highland Pure',
        bg: 'linear-gradient(135deg, #fdf2f8, #fce7f3)',
        border: '#fbcfe8',
        titleColor: '#9d174d',
        descColor: '#be185d'
      }
    ]
  },
  {
    id: 'set-crafts-heritage',
    badge: 'Highland Heritage',
    title: 'Highland Specialties',
    cards: [
      {
        emoji: '👞',
        title: 'Highland Leather',
        desc: 'Pure handmade bags & wallets',
        link: '/categories/leather%20goods',
        badge: 'Full Grain',
        bg: 'linear-gradient(135deg, #fefce8, #fef08a)',
        border: '#fde047',
        titleColor: '#854d0e',
        descColor: '#a16207'
      },
      {
        emoji: '💍',
        title: 'Traditional Jewelry',
        desc: 'Axumite silver & brass ornaments',
        link: '/categories/jewelry',
        badge: 'Axumite Crosses',
        bg: 'linear-gradient(135deg, #faf5ff, #f3e8ff)',
        border: '#e9d5ff',
        titleColor: '#6b21a8',
        descColor: '#7e22ce'
      },
      {
        emoji: '🎨',
        title: 'Art & Paintings',
        desc: 'Illuminated parchment & canvas',
        link: '/categories/art%20&%20paintings',
        badge: 'Sacred Art',
        bg: 'linear-gradient(135deg, #f0fdfa, #ccfbf1)',
        border: '#99f6e4',
        titleColor: '#115e59',
        descColor: '#0f766e'
      },
      {
        emoji: '🎵',
        title: 'Musical Instruments',
        desc: 'Krar, Masinqo & festive Kebero',
        link: '/categories/musical%20instruments',
        badge: 'Acoustic Folk',
        bg: 'linear-gradient(135deg, #fff1f2, #ffe4e6)',
        border: '#fecdd3',
        titleColor: '#9f1239',
        descColor: '#be123c'
      }
    ]
  }
]

export default function Home() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [preferredCategoryIds, setPreferredCategoryIds] = useState<string[]>([])
  const [preferencesLoaded, setPreferencesLoaded] = useState(false)
  const [activeSetIndex, setActiveSetIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [animKey, setAnimKey] = useState(0)

  const nextCardSet = useCallback(() => {
    setActiveSetIndex(prev => (prev + 1) % CATEGORY_SETS.length)
    setAnimKey(prev => prev + 1)
  }, [])

  const prevCardSet = useCallback(() => {
    setActiveSetIndex(prev => (prev - 1 + CATEGORY_SETS.length) % CATEGORY_SETS.length)
    setAnimKey(prev => prev + 1)
  }, [])

  useEffect(() => {
    if (isPaused) return
    const interval = setInterval(() => {
      nextCardSet()
    }, 4500)
    return () => clearInterval(interval)
  }, [isPaused, nextCardSet])

  const currentCategorySet = CATEGORY_SETS[activeSetIndex]
  const heroTitle = t('heroTitleMain', { defaultValue: 'Authentic Ethiopian goods,|delivered with pride.' })

  const productIds = useMemo(() => products.map(p => p.id), [products])
  const { ratings } = useProductRatings(productIds)
  const getRating = useCallback((id: string) => ratings?.get(id), [ratings])

  const fetchData = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      // FIX: Add better timeout handling and error logging
      const productsPromise = supabase
        .from('products')
        .select('*, category:categories(*)')
        .gt('stock', 0)
        .limit(24)

      const categoriesPromise = supabase
        .from('categories')
        .select('*')

      const [productsRes, categoriesRes] = await Promise.all([
        productsPromise,
        categoriesPromise
      ])

      if (productsRes.error) {
        console.error('Products fetch error:', productsRes.error)
        throw new Error(productsRes.error.message)
      }
      if (categoriesRes.error) {
        console.error('Categories fetch error:', categoriesRes.error)
        throw new Error(categoriesRes.error.message)
      }

      console.log('Products loaded:', productsRes.data?.length || 0)
      console.log('Categories loaded:', categoriesRes.data?.length || 0)

      if (productsRes.data) setProducts(productsRes.data)
      else setProducts([])
      
      if (categoriesRes.data) setCategories(categoriesRes.data)
      else setCategories([])
    } catch (err) {
      console.error('Home fetch error:', err)
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    const fetchPreferences = async () => {
      if (!user) {
        setPreferencesLoaded(true)
        return
      }

      const { data } = await supabase
        .from('profiles')
        .select('preferences')
        .eq('id', user.id)
        .single()

      if (data?.preferences?.favorite_categories && Array.isArray(data.preferences.favorite_categories)) {
        setPreferredCategoryIds(data.preferences.favorite_categories)
      }
      setPreferencesLoaded(true)
    }

    fetchPreferences()
  }, [user])

  const getProductsByCategory = (categoryId: string) => {
    return products.filter(p => p.category_id === categoryId)
  }

  // Curate diverse products across different categories to prevent duplicates
  const diverseProducts = useMemo(() => {
    if (products.length === 0) return []
    const byCategory: Record<string, Product[]> = {}
    for (const p of products) {
      const catId = p.category_id || 'general'
      if (!byCategory[catId]) byCategory[catId] = []
      byCategory[catId].push(p)
    }
    const catKeys = Object.keys(byCategory)
    const result: Product[] = []
    let round = 0
    while (result.length < products.length && round < 20) {
      let added = false
      for (const k of catKeys) {
        if (round < byCategory[k].length) {
          result.push(byCategory[k][round])
          added = true
        }
      }
      if (!added) break
      round++
    }
    return result
  }, [products])

  const recommendedProducts = useMemo(() => {
    if (preferencesLoaded && preferredCategoryIds.length > 0) {
      return products.filter(p => preferredCategoryIds.includes(p.category_id)).slice(0, 4)
    }
    return []
  }, [preferencesLoaded, preferredCategoryIds, products])

  // Trending picks: select distinct diverse products across categories that do not repeat recommendations
  const trendingProducts = useMemo(() => {
    const recIds = new Set(recommendedProducts.map(p => p.id))
    const pool = diverseProducts.filter(p => !recIds.has(p.id))
    return pool.length > 0 ? pool.slice(0, 8) : diverseProducts.slice(0, 8)
  }, [diverseProducts, recommendedProducts])

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-banner">
          {/* Left Column: Value Proposition & CTAs */}
          <div className="hero-copy" style={{ flex: '1 1 450px', textAlign: 'left' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'rgba(5, 150, 105, 0.08)',
              color: 'var(--brand-primary-700)',
              border: '1px solid rgba(5, 150, 105, 0.2)',
              padding: '0.4rem 0.9rem',
              borderRadius: '100px',
              fontSize: '0.8125rem',
              fontWeight: 600,
              marginBottom: '1.25rem'
            }}>
              <span>🇪🇹</span> Ethiopia's Premier Multi-Vendor Marketplace
            </div>

            <h1 className="hero-title" style={{ fontSize: 'clamp(2.4rem, 4.5vw, 3.6rem)', fontWeight: 800, lineHeight: 1.15, marginBottom: '1rem' }}>
              {heroTitle.split('|')[0]} <br />
              <span className="gradient-text">{heroTitle.split('|')[1]}</span>
            </h1>

            <p className="hero-subtitle" style={{ fontSize: '1.0625rem', color: 'var(--gray-600)', lineHeight: 1.7, maxWidth: '540px', margin: '0 0 1.75rem 0' }}>
              {t('heroSubtitle')}
            </p>

            <div className="hero-actions" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'flex-start', marginBottom: '2rem' }}>
              <Link to="/products" style={{ textDecoration: 'none' }}>
                <button className="btn-primary btn-lg" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.85rem 1.85rem', borderRadius: '100px', fontWeight: 700 }}>
                  {t('startShopping')} <ArrowRight size={18} />
                </button>
              </Link>
              <Link to="/categories" style={{ textDecoration: 'none' }}>
                <button className="btn-outline btn-lg" style={{ padding: '0.85rem 1.75rem', borderRadius: '100px', fontWeight: 600 }}>
                  {t('categories')}
                </button>
              </Link>
              <Link to="/become-vendor" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--brand-primary-700)', padding: '0.5rem 0.75rem' }}>
                  Sell on Gebeya →
                </span>
              </Link>
            </div>

            {/* Quick Value Points */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap', fontSize: '0.8125rem', color: 'var(--gray-600)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Zap size={15} color="#059669" /> Telebirr & CBE Birr Direct
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Truck size={15} color="#059669" /> Fast Addis Dispatch
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <ShieldCheck size={15} color="#059669" /> 100% Verified Sellers
              </span>
            </div>
          </div>

          {/* Right Column: Interactive Ethiopian Category Cards Showcase */}
          <div
            className="hero-card-showcase"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            {/* Header bar with controls */}
            <div className="hero-card-showcase-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={18} color="var(--brand-primary)" />
                <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--gray-900)' }}>
                  {currentCategorySet.title}
                </span>
              </div>
              
              <div className="hero-carousel-controls">
                <button
                  type="button"
                  onClick={prevCardSet}
                  className="hero-carousel-btn"
                  title="Previous categories"
                  aria-label="Previous categories"
                >
                  <ChevronLeft size={16} />
                </button>
                <div className="hero-carousel-dots">
                  {CATEGORY_SETS.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setActiveSetIndex(idx)
                        setAnimKey(prev => prev + 1)
                      }}
                      className={`hero-carousel-dot ${activeSetIndex === idx ? 'hero-carousel-dot--active' : ''}`}
                      aria-label={`Go to category set ${idx + 1}`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={nextCardSet}
                  className="hero-carousel-btn"
                  title="Next categories"
                  aria-label="Next categories"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {/* 4 Curated Category Feature Grid (Auto-cycling / Carousel) */}
            <div key={animKey} className="hero-card-grid hero-cards-enter">
              {currentCategorySet.cards.map((card, i) => (
                <Link key={i} to={card.link} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div
                    className="hero-mini-card"
                    style={{
                      background: card.bg,
                      border: `1px solid ${card.border}`
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>{card.emoji}</div>
                      <h4 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700, color: card.titleColor }}>
                        {card.title}
                      </h4>
                    </div>
                    <p style={{ margin: '0.35rem 0 0', fontSize: '0.75rem', color: card.descColor, lineHeight: 1.4 }}>
                      {card.desc}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            {/* Bottom Guarantee Banner */}
            <div className="hero-guarantee-strip">
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <CheckCircle2 size={14} color="#059669" /> Direct from Makers
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <ShieldCheck size={14} color="#059669" /> Escrow Buyer Protection
              </span>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="container" style={{ marginBottom: '1.5rem' }}>
          <div className="error-banner">
            <RefreshCw size={18} />
            <span>{error}</span>
            <button
              onClick={fetchData}
              className="btn-primary"
              style={{ padding: '0.375rem 0.875rem', fontSize: '0.8125rem' }}
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Recommended for You */}
      {recommendedProducts.length > 0 && (
        <section className="section-block" style={{ background: 'var(--surface-secondary)' }}>
          <div className="container">
            <div className="section-head">
              <div>
                <h2 className="section-title">Recommended for You</h2>
                <p className="section-subtitle">Based on your interests</p>
              </div>
              <Link to="/products" className="link-secondary">See all <ArrowRight size={16} /></Link>
            </div>
            <div className="product-grid">
              {recommendedProducts.slice(0, 4).map(product => {
                const price = formatPrice(product.price)
                const rating = getRating(product.id)
                return (
                  <Link key={product.id} to={'/product/' + product.id} className="product-card">
                    <div className="product-image-container">
                      <ImageWithFallback
                        src={product.image_url}
                        alt={product.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                    <div className="product-info">
                      <span className="eyebrow">{product.category?.name || 'Local choice'}</span>
                      {rating && rating.count > 0 && (
                        <div className="product-rating">
                          <StarRating rating={rating.avg} count={rating.count} size={14} />
                        </div>
                      )}
                      <h3 className="product-title">{product.name}</h3>
                      <div className="product-price-row">
                        <span className="product-price">{price}</span>
                        <span className="product-stock">
                          {product.stock > 10 ? 'In stock' : `Only ${product.stock} left`}
                        </span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* Shop by Category - Image Preview Cards */}
      <section className="section-block">
        <div className="container">
          <div className="section-head">
            <div>
              <h2 className="section-title">Shop by Category</h2>
              <p className="section-subtitle">Explore our collections curated from every corner of Ethiopia</p>
            </div>
            <Link to="/categories" className="link-secondary">View all categories <ArrowRight size={16} /></Link>
          </div>

          <div className="category-preview-grid">
            {loading ? (
              [...Array(4)].map((_, idx) => <div key={idx} className="category-preview-card skeleton" />)
            ) : (
              categories.slice(0, 4).map(category => {
                const categoryProducts = getProductsByCategory(category.id)
                const previewProduct = categoryProducts[0]
                const hasProducts = categoryProducts.length > 0
                const previewImage = category.image_url || (hasProducts && previewProduct?.image_url) || ''

                return (
                  <Link
                    key={category.id}
                    to={'/categories/' + encodeURIComponent(category.name.toLowerCase())}
                    className="category-preview-card"
                  >
                    <div
                      className="category-preview-image"
                      style={{
                        backgroundImage: previewImage ? 'url(' + previewImage + ')' : 'none',
                        backgroundColor: previewImage ? undefined : 'var(--surface-tertiary)'
                      }}
                    >
                      {!previewImage && (
                        <div className="category-preview-placeholder">
                          <span>{category.name.charAt(0)}</span>
                        </div>
                      )}
                      <div className="category-preview-overlay">
                        <span className="category-preview-count">{categoryProducts.length} items</span>
                      </div>
                    </div>
                    <div className="category-preview-copy">
                      <h3>{category.name}</h3>
                      <p>Shop now <ArrowRight size={16} /></p>
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="section-block" style={{ background: 'var(--surface-secondary)' }}>
        <div className="container">
          <div className="section-head">
            <div>
              <h2 className="section-title">Trending Now</h2>
              <p className="section-subtitle">Hot picks flying off the shelves across Ethiopia</p>
            </div>
            <Link to="/products" className="link-secondary">See all <ArrowRight size={16} /></Link>
          </div>

            <div className="product-grid">
              {loading ? (
                [...Array(8)].map((_, idx) => <div key={idx} className="product-card skeleton" />)
              ) : (
                trendingProducts.slice(0, 8).map(product => {
                   const price = formatPrice(product.price)
                   const rating = getRating(product.id)
                   return (
                     <Link key={product.id} to={'/product/' + product.id} className="product-card">
                       <div className="product-image-container">
                         <ImageWithFallback
                           src={product.image_url}
                           alt={product.name}
                           style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                         />
                       </div>
                       <div className="product-info">
                         <span className="eyebrow">{product.category?.name || 'Local choice'}</span>
                         {rating && rating.count > 0 && (
                           <div className="product-rating">
                             <StarRating rating={rating.avg} count={rating.count} size={14} />
                           </div>
                         )}
                         <h3 className="product-title">{product.name}</h3>
                         <div className="product-price-row">
                           <span className="product-price">{price}</span>
                           <span className="product-stock">
                             {product.stock > 10 ? 'In stock' : `Only ${product.stock} left`}
                           </span>
                         </div>
                       </div>
                     </Link>
                   )
                 })
              )}
            </div>
        </div>
      </section>

      {/* Why Gebeya */}
      <section className="section-block">
        <div className="container">
          <div className="section-head" style={{ justifyContent: 'center', textAlign: 'center' }}>
            <div>
              <h2 className="section-title">Why Shop With Us</h2>
              <p className="section-subtitle" style={{ margin: '0 auto' }}>
                We're building Ethiopia's most trusted online shopping experience
              </p>
            </div>
          </div>

          <div className="feature-grid">
            <div className="feature-card">
              <div className="feature-icon">
                <Truck size={28} />
              </div>
              <h4>Nationwide Delivery</h4>
              <p>Fast, reliable shipping to Addis Ababa and every region in Ethiopia.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Shield size={28} />
              </div>
              <h4>Verified Vendors</h4>
              <p>Every seller is checked and committed to quality you can trust.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <HeadphonesIcon size={28} />
              </div>
              <h4>Local Support</h4>
              <p>Friendly help in Amharic and English whenever you need it.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Star size={28} />
              </div>
              <h4>Best Prices</h4>
              <p>Fair pricing and exclusive deals on authentic Ethiopian products.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="section-block">
        <div className="container">
          <div className="cta-banner">
            <div className="cta-content">
              <h2>Ready to grow your business?</h2>
              <p>Join hundreds of Ethiopian vendors already selling on Gebeya. Zero setup fees.</p>
              <Link to="/become-vendor">
                <button className="btn-primary btn-lg">Become a Vendor</button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}