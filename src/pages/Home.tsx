import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Truck, Shield, HeadphonesIcon, Star, RefreshCw } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'
import { useProductRatings } from '../hooks/useProductRatings'
import { formatPrice } from '../lib/utils'
import ImageWithFallback from '../components/ImageWithFallback'
import StarRating from '../components/StarRating'
import type { Product, Category } from '../types/database'

export default function Home() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [preferredCategoryIds, setPreferredCategoryIds] = useState<string[]>([])
  const [preferencesLoaded, setPreferencesLoaded] = useState(false)

  const heroPhrases = [
    'Authentic.',
    'Ethiopian-made.',
    'Direct from makers.',
    'Built by locals.',
  ]
  const heroTags = [
    'Single-origin coffee',
    'Handwoven textiles',
    'Trusted vendors',
    'Nationwide delivery',
  ]
  const heroTitle = t('heroTitleMain', { defaultValue: 'Authentic Ethiopian goods,|delivered with pride.' })
  const [phraseIndex, setPhraseIndex] = useState(0)

  useEffect(() => {
    const t = setInterval(() => {
      setPhraseIndex(i => (i + 1) % heroPhrases.length)
    }, 2600)
    return () => clearInterval(t)
  }, [heroPhrases.length])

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

  const recommendedProducts = preferencesLoaded && preferredCategoryIds.length > 0
    ? products.filter(p => preferredCategoryIds.includes(p.category_id)).slice(0, 8)
    : []

  const featuredProducts = recommendedProducts.length > 0
    ? recommendedProducts
    : products.slice(0, 8)

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-banner">
          <div className="hero-copy">
            <span className="eyebrow">{t('premierMarketplace')}</span>
            <h1 className="hero-title">
              {heroTitle.split('|')[0]} <br />
              <span className="gradient-text">{heroTitle.split('|')[1]}</span>
            </h1>
            <p className="hero-subtitle">
              {t('heroSubtitle')}
            </p>
            <div className="hero-actions">
              <Link to="/products">
                <button className="btn-primary btn-lg">{t('startShopping')}</button>
              </Link>
              <Link to="/products">
                <button className="btn-outline btn-lg">{t('viewDeals')}</button>
              </Link>
            </div>
          </div>

          {/* Text-based hero: replaces the old image with an authentic phrase panel */}
          <div
            className="hero-phrases"
            style={{
              position: 'relative',
              borderRadius: 'var(--radius-2xl, 20px)',
              padding: '2.5rem',
              background: 'linear-gradient(135deg, var(--brand-primary), var(--brand-accent, #b45309))',
              color: '#fff',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: '1.5rem',
              minHeight: '360px',
              boxShadow: 'var(--shadow-lg)',
              overflow: 'hidden',
            }}
          >
            <span style={{ fontSize: '0.8125rem', textTransform: 'uppercase', letterSpacing: '0.14em', opacity: 0.85 }}>
              Proudly Ethiopian
            </span>
            <div
              key={phraseIndex}
              style={{
                fontSize: '2rem',
                fontWeight: 800,
                lineHeight: 1.15,
                minHeight: '4.5rem',
                animation: 'fadeInUp 0.5s ease',
              }}
            >
              {heroPhrases[phraseIndex]}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {heroTags.map(t => (
                <span
                  key={t}
                  style={{
                    padding: '0.375rem 0.75rem',
                    borderRadius: '100px',
                    background: 'rgba(255,255,255,0.18)',
                    fontSize: '0.8125rem',
                    fontWeight: 500,
                  }}
                >
                  {t}
                </span>
              ))}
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
                [...Array(4)].map((_, idx) => <div key={idx} className="product-card skeleton" />)
              ) : (
                 featuredProducts.slice(0, 4).map(product => {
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