import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Truck, RefreshCw, ShieldCheck, Zap, Shield, HeadphonesIcon, Star, Search, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'
import { getCategoryPath, translateCategoryName } from '../lib/i18n'
import { getFallbackForHint, resolveMarketplaceImageUrl } from '../lib/imageFallbacks'
import { useProductRatings } from '../hooks/useProductRatings'
import ImageWithFallback from '../components/ImageWithFallback'
import ProductCard from '../components/ProductCard'
import SEO from '../components/SEO'
import type { Product, Category } from '../types/database'

export default function Home() {
  const { user } = useAuth()
  const { t, language } = useLanguage()
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const cached = sessionStorage.getItem('gebeya_cached_products')
      return cached ? JSON.parse(cached) : []
    } catch {
      return []
    }
  })
  const [categories, setCategories] = useState<Category[]>(() => {
    try {
      const cached = sessionStorage.getItem('gebeya_cached_categories')
      return cached ? JSON.parse(cached) : []
    } catch {
      return []
    }
  })
  const [loading, setLoading] = useState(() => {
    try {
      return !sessionStorage.getItem('gebeya_cached_products')
    } catch {
      return true
    }
  })
  const [error, setError] = useState<string | null>(null)
  const [preferredCategoryIds, setPreferredCategoryIds] = useState<string[]>([])
  const [preferencesLoaded, setPreferencesLoaded] = useState(false)
  const navigate = useNavigate()
  const [mobileSearch, setMobileSearch] = useState('')

  const handleMobileSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (mobileSearch.trim()) {
      navigate(`/products?search=${encodeURIComponent(mobileSearch.trim())}`)
    }
  }

  const productIds = useMemo(() => products.map(p => p.id), [products])
  const { ratings } = useProductRatings(productIds)
  const getRating = useCallback((id: string) => ratings?.get(id), [ratings])

  const fetchData = useCallback(async () => {
    setError(null)
    // If we already have cached products, keep them visible while refreshing in background
    if (products.length === 0) {
      setLoading(true)
    }
    try {
      const productsPromise = supabase
        .from('products')
        .select('*, category:categories(*), vendor:vendors(shop_name, shop_slug)')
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

      if (productsRes.data) {
        setProducts(productsRes.data)
        try { sessionStorage.setItem('gebeya_cached_products', JSON.stringify(productsRes.data)) } catch {}
      } else {
        setProducts([])
      }
      
      if (categoriesRes.data) {
        setCategories(categoriesRes.data)
        try { sessionStorage.setItem('gebeya_cached_categories', JSON.stringify(categoriesRes.data)) } catch {}
      } else {
        setCategories([])
      }
    } catch (err) {
      console.error('Home fetch error:', err)
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [products.length])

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

  // Prioritize categories with active in-stock products to avoid showing empty collections
  const activeCategories = useMemo(() => {
    return [...categories].sort((a, b) => {
      const aCount = getProductsByCategory(a.id).length
      const bCount = getProductsByCategory(b.id).length
      return bCount - aCount
    })
  }, [categories, products])

  return (
    <div className="home-page-wrapper">
      <SEO
        title="MudayHub — The Digital Market at Your Doorstep | ሙዳይ ሀብ"
        description="Ethiopia's digital marketplace for coffee, traditional clothing, handicrafts, spices, and leather goods. Supported payment options are shown at checkout."
        canonical="/"
      />
      {/* Mobile-Only Search & Quick Category Discovery */}
      <div className="mobile-home-search-bar">
        <div className="container">
          <form onSubmit={handleMobileSearch} className="mobile-search-form">
            <Search size={18} className="mobile-search-icon" />
            <input
              type="text"
              value={mobileSearch}
              onChange={e => setMobileSearch(e.target.value)}
              placeholder={language === 'am' ? 'ምርቶችን ይፈልጉ (ቡና፣ የሀበሻ ልብስ...)' : 'Search products (Coffee, Shemma, Crafts...)'}
              className="mobile-search-input"
            />
            {mobileSearch && (
              <button type="button" onClick={() => setMobileSearch('')} className="mobile-search-clear">
                <X size={16} />
              </button>
            )}
          </form>

          {/* Quick Category Discovery Pills */}
          <div className="mobile-category-pills">
            <Link to="/products" className="mobile-pill mobile-pill--active">
              <span>🔥 {t('allProducts')}</span>
            </Link>
            <Link to={getCategoryPath('Coffee')} className="mobile-pill">
              <span>☕ {translateCategoryName('Coffee', language)}</span>
            </Link>
            <Link to={getCategoryPath('Traditional Clothing')} className="mobile-pill">
              <span>👗 {translateCategoryName('Traditional Clothing', language)}</span>
            </Link>
            <Link to={getCategoryPath('Handicrafts')} className="mobile-pill">
              <span>🏺 {translateCategoryName('Handicrafts', language)}</span>
            </Link>
            <Link to={getCategoryPath('Spices & Food')} className="mobile-pill">
              <span>🌶️ {translateCategoryName('Spices & Food', language)}</span>
            </Link>
            <Link to={getCategoryPath('Leather Goods')} className="mobile-pill">
              <span>👞 {translateCategoryName('Leather Goods', language)}</span>
            </Link>
            <Link to="/bestsellers" className="mobile-pill">
              <span>✨ {t('bestsellers')}</span>
            </Link>
            <Link to="/bundles" className="mobile-pill">
              <span>🏷️ {t('bundles')}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="container">
          <div className="hero-banner">
            <div className="hero-copy">
              <p className="hero-eyebrow">
                {language === 'am'
                  ? 'ሙዳይ ሀብ • ዲጂታል ገበያ በደጅዎ'
                  : language === 'om'
                  ? 'MudayHub • Gabaa Dijitaalaa Balbala Keessanitti'
                  : 'MudayHub • ዲጂታል ገበያ በደጅዎ'}
              </p>

              <h1 className="hero-title hero-title--compact">
                {t('heroTitle')}
              </h1>

              <p className="hero-subtitle hero-subtitle--left">
                {t('heroSubtitle')}
              </p>

              <div className="hero-actions hero-actions--left">
                <Link to="/products" className="btn-primary btn-lg hero-primary-cta">
                  <span>{t('startShopping')}</span>
                  <ArrowRight size={18} />
                </Link>
                <Link to="/become-vendor" className="hero-secondary-cta">
                  {t('sellOnMudayHubBtn')}
                </Link>
              </div>

              {/* Focused Value & Payment Badges */}
              <div className="hero-trust-strip">
                <span className="hero-trust-item">
                  <Truck size={15} color="var(--brand-amber)" />
                  <span>{t('fastDelivery')}</span>
                </span>
                <span className="hero-trust-item">
                  <Zap size={15} color="var(--brand-terracotta)" />
                  <span>{t('localPaymentsBadge')}</span>
                </span>
                <span className="hero-trust-item">
                  <ShieldCheck size={15} color="var(--brand-amber)" />
                  <span>{t('directFromMakers')}</span>
                </span>
              </div>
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
                <h2 className="section-title">{t('recommendedForYou')}</h2>
                <p className="section-subtitle">Based on your interests</p>
              </div>
              <Link to="/products" className="link-secondary">{t('seeAll')} <ArrowRight size={16} /></Link>
            </div>
            <div className="product-grid">
              {recommendedProducts.slice(0, 4).map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  rating={getRating(product.id)}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Shop by Category - Image Preview Cards */}
      <section className="section-block">
        <div className="container">
          <div className="section-head">
            <div>
              <h2 className="section-title">{t('shopByCategory')}</h2>
              <p className="section-subtitle">Explore our collections curated from every corner of Ethiopia</p>
            </div>
            <Link to="/categories" className="link-secondary">{t('viewAllCategories')} <ArrowRight size={16} /></Link>
          </div>

          <div className="category-preview-grid">
            {loading ? (
              [...Array(4)].map((_, idx) => <div key={idx} className="category-preview-card skeleton" />)
            ) : (
              activeCategories.slice(0, 4).map(category => {
                const categoryProducts = getProductsByCategory(category.id)
                const previewProduct = categoryProducts[0]
                const hasProducts = categoryProducts.length > 0
                const rawPreviewImage = category.image_url || (hasProducts && previewProduct?.image_url) || ''
                const previewImage = resolveMarketplaceImageUrl(
                  rawPreviewImage,
                  category.name
                ) || getFallbackForHint(category.name)

                return (
                  <Link
                    key={category.id}
                    to={getCategoryPath(category.name)}
                    className="category-preview-card"
                  >
                    <div className="category-preview-image">
                      <ImageWithFallback
                        src={previewImage}
                        alt={translateCategoryName(category.name, language)}
                        className="category-preview-img"
                        width={500}
                      />
                      <div className="category-preview-overlay">
                        <span className="category-preview-count">
                          {categoryProducts.length > 0 ? `${categoryProducts.length} items` : 'Coming Soon'}
                        </span>
                      </div>
                    </div>
                    <div className="category-preview-copy">
                      <h3>{translateCategoryName(category.name, language)}</h3>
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
              <h2 className="section-title">{t('trendingNow')}</h2>
              <p className="section-subtitle">Hot picks flying off the shelves across Ethiopia</p>
            </div>
            <Link to="/products" className="link-secondary">{t('seeAll')} <ArrowRight size={16} /></Link>
          </div>

            <div className="product-grid">
              {loading ? (
                [...Array(8)].map((_, idx) => <div key={idx} className="product-card skeleton" />)
              ) : (
                trendingProducts.slice(0, 8).map(product => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    rating={getRating(product.id)}
                  />
                ))
              )}
            </div>
        </div>
      </section>

      {/* Why Gebeya */}
      <section className="section-block">
        <div className="container">
          <div className="section-head" style={{ justifyContent: 'center', textAlign: 'center' }}>
            <div>
              <h2 className="section-title">{t('whyShopWithUs')}</h2>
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
              <h2>{t('readyToGrowBusiness')}</h2>
              <p>Reach buyers across Ethiopia with MudayHub. Zero setup fees.</p>
              <Link to="/become-vendor">
                <button className="btn-primary btn-lg">{t('becomeVendorBtn')}</button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
