import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Truck,
  RefreshCw,
  ShieldCheck,
  Zap,
  Shield,
  HeadphonesIcon,
  Star,
  Search,
  X,
  Flame,
  Sparkles,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'
import { useCurrency } from '../lib/currency'
import { getCategoryPath, translateCategoryName } from '../lib/i18n'
import { getCategoryEmoji, getFallbackForHint, resolveMarketplaceImageUrl } from '../lib/imageFallbacks'
import { useProductRatings } from '../hooks/useProductRatings'
import ImageWithFallback from '../components/ImageWithFallback'
import ProductCard from '../components/ProductCard'
import SEO from '../components/SEO'
import type { Product, Category } from '../types/database'

const PRODUCTS_CACHE_KEY = 'gebeya_cached_products_v2'
const CATEGORIES_CACHE_KEY = 'gebeya_cached_categories'

export default function Home() {
  const { user } = useAuth()
  const { t, language } = useLanguage()
  const { formatPrice } = useCurrency()
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const cached = sessionStorage.getItem(PRODUCTS_CACHE_KEY)
      return cached ? JSON.parse(cached) : []
    } catch {
      return []
    }
  })
  const [categories, setCategories] = useState<Category[]>(() => {
    try {
      const cached = sessionStorage.getItem(CATEGORIES_CACHE_KEY)
      return cached ? JSON.parse(cached) : []
    } catch {
      return []
    }
  })
  const [loading, setLoading] = useState(() => {
    try {
      return !sessionStorage.getItem(PRODUCTS_CACHE_KEY)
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
    if (products.length === 0) {
      setLoading(true)
    }
    try {
      const productsPromise = supabase
        .from('products')
        .select('*, category:categories(*), vendor:vendors(shop_name, shop_slug)')
        .gt('stock', 0)
        .order('created_at', { ascending: false })
        .limit(80)

      const categoriesPromise = supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true })

      const [productsRes, categoriesRes] = await Promise.all([
        productsPromise,
        categoriesPromise,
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
        try { sessionStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(productsRes.data)) } catch {}
      } else {
        setProducts([])
      }

      if (categoriesRes.data) {
        setCategories(categoriesRes.data)
        try { sessionStorage.setItem(CATEGORIES_CACHE_KEY, JSON.stringify(categoriesRes.data)) } catch {}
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

  const productsByCategoryMap = useMemo(() => {
    const map = new Map<string, Product[]>()
    for (const p of products) {
      const catId = p.category_id || ''
      if (!catId) continue
      const list = map.get(catId)
      if (list) list.push(p)
      else map.set(catId, [p])
    }
    return map
  }, [products])

  // Interleave products across categories so home showcases full catalog diversity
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

  // Discounted deals sorted by highest percentage off and diversified across categories
  const dealProducts = useMemo(() => {
    const discounted = products
      .filter(p => p.compare_at_price && p.compare_at_price > p.price)
      .sort((a, b) => {
        const discA = (a.compare_at_price! - a.price) / a.compare_at_price!
        const discB = (b.compare_at_price! - b.price) / b.compare_at_price!
        return discB - discA
      })

    const byCategory: Record<string, Product[]> = {}
    for (const p of discounted) {
      const catId = p.category_id || 'general'
      if (!byCategory[catId]) byCategory[catId] = []
      byCategory[catId].push(p)
    }
    const keys = Object.keys(byCategory)
    const diversified: Product[] = []
    let round = 0
    while (diversified.length < discounted.length && round < 20) {
      let added = false
      for (const k of keys) {
        if (round < byCategory[k].length) {
          diversified.push(byCategory[k][round])
          added = true
        }
      }
      if (!added) break
      round++
    }
    return diversified
  }, [products])

  const spotlightProducts = useMemo(() => {
    const pool = dealProducts.length >= 2 ? dealProducts : diverseProducts
    return pool.slice(0, 2)
  }, [dealProducts, diverseProducts])

  const recommendedProducts = useMemo(() => {
    if (preferencesLoaded && preferredCategoryIds.length > 0) {
      return products.filter(p => preferredCategoryIds.includes(p.category_id)).slice(0, 4)
    }
    return []
  }, [preferencesLoaded, preferredCategoryIds, products])

  const trendingProducts = useMemo(() => {
    const recIds = new Set(recommendedProducts.map(p => p.id))
    const pool = diverseProducts.filter(p => !recIds.has(p.id))
    return pool.length > 0 ? pool.slice(0, 8) : diverseProducts.slice(0, 8)
  }, [diverseProducts, recommendedProducts])

  const activeCategories = useMemo(() => {
    return [...categories].sort((a, b) => {
      const aCount = productsByCategoryMap.get(a.id)?.length || 0
      const bCount = productsByCategoryMap.get(b.id)?.length || 0
      return bCount - aCount
    })
  }, [categories, productsByCategoryMap])

  return (
    <div className="home-page-wrapper">
      <SEO
        title="MudayHub — The Digital Market at Your Doorstep | ሙዳይ ሀብ"
        description="MudayHub is a modern multi-category marketplace for everyday essentials, electronics, fashion, home goods, food, and handcrafted products from local and global sellers."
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
              placeholder={t('searchProductsPlaceholder')}
              className="mobile-search-input"
            />
            {mobileSearch && (
              <button type="button" onClick={() => setMobileSearch('')} className="mobile-search-clear" aria-label="Clear search">
                <X size={16} />
              </button>
            )}
          </form>

          <div className="mobile-category-pills">
            <Link to="/products" className="mobile-pill mobile-pill--active">
              <span>🔥 {t('allProducts')}</span>
            </Link>
            {activeCategories.slice(0, 6).map(cat => (
              <Link key={cat.id} to={getCategoryPath(cat.name)} className="mobile-pill">
                <span>{getCategoryEmoji(cat.name)} {translateCategoryName(cat.name, language)}</span>
              </Link>
            ))}
            <Link to="/bestsellers" className="mobile-pill">
              <span>✨ {t('bestsellers')}</span>
            </Link>
            <Link to="/bundles" className="mobile-pill">
              <span>🏷️ {t('bundles')}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Modern Bento Hero */}
      <section className="mh-hero-band">
        <div className="container">
          <div className="mh-hero-grid">
            {/* Primary Editorial Hero Card */}
            <div className="mh-hero-primary">
              <div className="mh-hero-glow" aria-hidden="true" />
              <div className="mh-hero-content">
                <span className="mh-hero-eyebrow">
                  <Sparkles size={13} />
                  <span>
                    {language === 'am'
                      ? 'ሙዳይ ሀብ • ዲጂታል ገበያ በደጅዎ'
                      : language === 'om'
                      ? 'MudayHub • Gabaa Dijitaalaa Balbala Keessanitti'
                      : 'MudayHub • ዲጂታል ገበያ በደጅዎ'}
                  </span>
                </span>

                <h1 className="mh-hero-title">
                  {t('heroTitle')}
                </h1>

                <p className="mh-hero-subtitle">
                  {t('heroSubtitle')}
                </p>

                <div className="mh-hero-actions">
                  <Link to="/products" className="mh-btn-primary">
                    <span>{t('startShopping')}</span>
                    <ArrowRight size={17} />
                  </Link>
                  <Link to="/become-vendor" className="mh-btn-glass">
                    {t('sellOnMudayHubBtn')}
                  </Link>
                </div>

                <div className="mh-hero-trust">
                  <span className="mh-hero-trust-item">
                    <Truck size={14} />
                    <span>{t('fastDelivery')}</span>
                  </span>
                  <span className="mh-hero-trust-item">
                    <Zap size={14} />
                    <span>{t('localPaymentsBadge')}</span>
                  </span>
                  <span className="mh-hero-trust-item">
                    <ShieldCheck size={14} />
                    <span>{t('directFromMakers')}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Right Bento Column: Crisp Visual + Live Spotlight Picks */}
            <div className="mh-hero-aside">
              <Link to="/products" className="mh-hero-visual-card" aria-label="Explore MudayHub Marketplace">
                <img
                  src="/mudayhub-street-hero.jpeg"
                  alt="MudayHub delivery and shopping experience"
                  className="mh-hero-visual-img"
                />
                <div className="mh-hero-visual-scrim" />
                <div className="mh-hero-visual-caption">
                  <span className="mh-hero-visual-pill">{t('nationDelivery')}</span>
                  <span className="mh-hero-visual-link">
                    {t('browseProducts')} <ArrowRight size={14} />
                  </span>
                </div>
              </Link>

              <div className="mh-spotlight-row">
                {loading && spotlightProducts.length === 0 ? (
                  [0, 1].map(idx => <div key={idx} className="mh-spotlight-card skeleton" />)
                ) : (
                  spotlightProducts.map(product => {
                    const hasDiscount = Boolean(product.compare_at_price && product.compare_at_price > product.price)
                    const discountPct = hasDiscount && product.compare_at_price
                      ? Math.max(1, Math.round((1 - product.price / product.compare_at_price) * 100))
                      : 0

                    return (
                      <Link key={product.id} to={`/product/${product.id}`} className="mh-spotlight-card">
                        <div className="mh-spotlight-thumb">
                          <ImageWithFallback
                            src={resolveMarketplaceImageUrl(product.image_url, `${product.category?.name || ''} ${product.name}`)}
                            alt={product.name}
                            className="mh-spotlight-img"
                            width={180}
                          />
                        </div>
                        <div className="mh-spotlight-meta">
                          <span className={`mh-spotlight-tag ${hasDiscount ? 'mh-spotlight-tag--sale' : ''}`}>
                            {hasDiscount ? `-${discountPct}%` : (product.category?.name ? translateCategoryName(product.category.name, language) : t('featuredProducts'))}
                          </span>
                          <span className="mh-spotlight-name">{product.name}</span>
                          <span className="mh-spotlight-price">{formatPrice(product.price)}</span>
                        </div>
                      </Link>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="container" style={{ marginBottom: '1rem' }}>
          <div className="error-banner">
            <RefreshCw size={18} />
            <span>{error}</span>
            <button
              onClick={fetchData}
              className="btn-primary"
              style={{ padding: '0.375rem 0.875rem', fontSize: '0.8125rem' }}
            >
              {t('retry')}
            </button>
          </div>
        </div>
      )}

      {/* Compact Modern Category Strip */}
      <section className="mh-category-section">
        <div className="container">
          <div className="mh-section-head">
            <div>
              <h2 className="mh-section-title">{t('shopByCategory')}</h2>
            </div>
            <Link to="/categories" className="link-secondary mh-section-link">
              {t('viewAllCategories')} <ArrowRight size={15} />
            </Link>
          </div>

          <div className="mh-category-rail">
            {loading && activeCategories.length === 0 ? (
              [...Array(8)].map((_, idx) => <div key={idx} className="mh-cat-tile skeleton" />)
            ) : (
              activeCategories.map(category => {
                const catProducts = productsByCategoryMap.get(category.id) || []
                const previewProduct = catProducts[0]
                const rawPreviewImage = category.image_url || previewProduct?.image_url || ''
                const previewImage = resolveMarketplaceImageUrl(rawPreviewImage, category.name) || getFallbackForHint(category.name)

                return (
                  <Link
                    key={category.id}
                    to={getCategoryPath(category.name)}
                    className="mh-cat-tile"
                  >
                    <div className="mh-cat-thumb">
                      <ImageWithFallback
                        src={previewImage}
                        alt={translateCategoryName(category.name, language)}
                        className="mh-cat-img"
                        width={200}
                      />
                    </div>
                    <div className="mh-cat-copy">
                      <span className="mh-cat-name">{translateCategoryName(category.name, language)}</span>
                      <span className="mh-cat-count">
                        {catProducts.length > 0 ? `${catProducts.length} ${t('items')}` : 'Explore'}
                      </span>
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        </div>
      </section>

      {/* Recommended for You (Personalized) */}
      {recommendedProducts.length > 0 && (
        <section className="mh-section">
          <div className="container">
            <div className="mh-section-head">
              <div>
                <h2 className="mh-section-title">{t('recommendedForYou')}</h2>
                <p className="mh-section-sub">Based on your interests</p>
              </div>
              <Link to="/products" className="link-secondary mh-section-link">{t('seeAll')} <ArrowRight size={15} /></Link>
            </div>
            <div className="product-grid mh-product-grid">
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

      {/* Trending Now — Immediately Accessible Products */}
      <section className="mh-section mh-section--tinted">
        <div className="container">
          <div className="mh-section-head">
            <div>
              <h2 className="mh-section-title">{t('trendingNow')}</h2>
              <p className="mh-section-sub">{t('trendingSubtitle')}</p>
            </div>
            <Link to="/products" className="link-secondary mh-section-link">
              {t('seeAll')} <ArrowRight size={15} />
            </Link>
          </div>

          <div className="product-grid mh-product-grid">
            {loading && trendingProducts.length === 0 ? (
              [...Array(8)].map((_, idx) => <div key={idx} className="product-card skeleton" style={{ minHeight: '290px' }} />)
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

      {/* Hot Deals & Value Picks */}
      {dealProducts.length > 0 && (
        <section className="mh-section">
          <div className="container">
            <div className="mh-section-head">
              <div className="mh-section-title-group">
                <span className="mh-deals-badge">
                  <Flame size={14} /> {t('viewDeals')}
                </span>
                <h2 className="mh-section-title">{t('featuredProducts')}</h2>
              </div>
              <Link to="/bundles" className="link-secondary mh-section-link">
                {t('bundles')} <ArrowRight size={15} />
              </Link>
            </div>

            <div className="product-grid mh-product-grid">
              {dealProducts.slice(0, 4).map(product => (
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

      {/* Why Shop With Us — Clean Horizontal Bento Strip */}
      <section className="mh-section mh-section--tinted">
        <div className="container">
          <div className="mh-section-head">
            <div>
              <h2 className="mh-section-title">{t('whyShopWithUs')}</h2>
              <p className="mh-section-sub">{t('whySubtitle')}</p>
            </div>
          </div>

          <div className="mh-trust-grid">
            <div className="mh-trust-card">
              <div className="mh-trust-icon">
                <Truck size={20} />
              </div>
              <div>
                <h4>{t('nationDelivery')}</h4>
                <p>{t('nationDeliveryDesc')}</p>
              </div>
            </div>
            <div className="mh-trust-card">
              <div className="mh-trust-icon">
                <Shield size={20} />
              </div>
              <div>
                <h4>{t('verifiedVendors')}</h4>
                <p>{t('verifiedVendorsDesc')}</p>
              </div>
            </div>
            <div className="mh-trust-card">
              <div className="mh-trust-icon">
                <HeadphonesIcon size={20} />
              </div>
              <div>
                <h4>{t('localSupport')}</h4>
                <p>{t('localSupportDesc')}</p>
              </div>
            </div>
            <div className="mh-trust-card">
              <div className="mh-trust-icon">
                <Star size={20} />
              </div>
              <div>
                <h4>{t('bestPrices')}</h4>
                <p>{t('bestPricesDesc')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modern Split Seller CTA Banner */}
      <section className="mh-section">
        <div className="container">
          <div className="mh-seller-banner">
            <div className="mh-seller-copy">
              <span className="mh-seller-pill">{t('sellOnMudayHub')}</span>
              <h2>{t('readyToGrowBusiness')}</h2>
              <p>{t('readySubtitle')}</p>
            </div>
            <Link to="/become-vendor" className="mh-seller-cta">
              <span>{t('becomeVendorBtn')}</span>
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
