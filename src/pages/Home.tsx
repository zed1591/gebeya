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
  Tag,
  Sparkles,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'
import { useCurrency } from '../lib/currency'
import { getCategoryPath, translateCategoryName } from '../lib/i18n'
import { getFallbackForHint, resolveMarketplaceImageUrl } from '../lib/imageFallbacks'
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
  const navigate = useNavigate()

  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const cached = sessionStorage.getItem(PRODUCTS_CACHE_KEY)
      return cached ? (JSON.parse(cached) as Product[]) : []
    } catch {
      return []
    }
  })
  const [categories, setCategories] = useState<Category[]>(() => {
    try {
      const cached = sessionStorage.getItem(CATEGORIES_CACHE_KEY)
      return cached ? (JSON.parse(cached) as Category[]) : []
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
  const [activeCategoryTab, setActiveCategoryTab] = useState<string>('all')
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

      const [productsRes, categoriesRes] = await Promise.all([
        productsPromise,
        categoriesPromise,
      ])

      if (productsRes.error) throw new Error(productsRes.error.message)
      if (categoriesRes.error) throw new Error(categoriesRes.error.message)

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

  const getProductsByCategory = useCallback(
    (categoryId: string) => products.filter(p => p.category_id === categoryId),
    [products]
  )

  // Interleave products across categories so storefront grids stay visually diverse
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

  const activeCategories = useMemo(() => {
    return [...categories].sort((a, b) => {
      const aCount = getProductsByCategory(a.id).length
      const bCount = getProductsByCategory(b.id).length
      return bCount - aCount
    })
  }, [categories, getProductsByCategory])

  // Discounted items for hero promo tile & deals section
  const discountedProducts = useMemo(() => {
    const withDiscount = diverseProducts.filter(
      p => p.compare_at_price && p.compare_at_price > p.price
    )
    return withDiscount
  }, [diverseProducts])

  const spotlightDeal = discountedProducts[0] || diverseProducts[0] || null
  const spotlightPick = useMemo(() => {
    if (!spotlightDeal) return diverseProducts[1] || null
    return (
      diverseProducts.find(
        p => p.id !== spotlightDeal.id && p.category_id !== spotlightDeal.category_id
      ) ||
      diverseProducts.find(p => p.id !== spotlightDeal.id) ||
      null
    )
  }, [diverseProducts, spotlightDeal])

  const recommendedProducts = useMemo(() => {
    if (preferencesLoaded && preferredCategoryIds.length > 0) {
      return products.filter(p => preferredCategoryIds.includes(p.category_id)).slice(0, 4)
    }
    return []
  }, [preferencesLoaded, preferredCategoryIds, products])

  const trendingGridProducts = useMemo(() => {
    if (activeCategoryTab !== 'all') {
      return getProductsByCategory(activeCategoryTab).slice(0, 8)
    }
    const recIds = new Set(recommendedProducts.map(p => p.id))
    const pool = diverseProducts.filter(p => !recIds.has(p.id))
    return (pool.length >= 4 ? pool : diverseProducts).slice(0, 8)
  }, [activeCategoryTab, diverseProducts, getProductsByCategory, recommendedProducts])

  const dealsRowProducts = useMemo(() => {
    const spotlightId = spotlightDeal?.id
    const source = discountedProducts.filter(p => p.id !== spotlightId)
    const unique: Product[] = []
    const seenImages = new Set<string>()
    for (const p of source) {
      const hint = `${p.category?.name || ''} ${p.name}`
      const img = resolveMarketplaceImageUrl(p.image_url, hint) || getFallbackForHint(hint)
      if (!seenImages.has(img)) {
        seenImages.add(img)
        unique.push(p)
      }
      if (unique.length === 4) break
    }
    return unique
  }, [discountedProducts, spotlightDeal])

  const getProductThumb = (product: Product) => {
    const hint = `${product.category?.name || ''} ${product.name}`
    return resolveMarketplaceImageUrl(product.image_url, hint) || getFallbackForHint(hint)
  }

  const getDiscountPct = (product: Product) => {
    if (!product.compare_at_price || product.compare_at_price <= product.price) return 0
    return Math.max(1, Math.round((1 - product.price / product.compare_at_price) * 100))
  }

  const heroEyebrow =
    language === 'am'
      ? 'ሙዳይ ሀብ • ዲጂታል ገበያ'
      : language === 'om'
      ? 'MudayHub • Gabaa Dijitaalaa'
      : 'MudayHub Marketplace'

  const sellerEyebrow =
    language === 'am'
      ? 'ለሻጮች'
      : language === 'om'
      ? 'Gurgurtootaaf'
      : 'For Sellers'

  const dealsTitle =
    language === 'am'
      ? 'ልዩ ቅናሾች'
      : language === 'om'
      ? 'Gatii Hir’ifame'
      : 'Deals & Savings'

  const dealsSubtitle =
    language === 'am'
      ? 'በተመረጡ ምርቶች ላይ ምርጥ ዋጋዎች'
      : language === 'om'
      ? 'Gatii addaa meeshaalee filatamoo irratti'
      : 'Limited-time price drops from verified sellers'

  const promoDealLabel =
    language === 'am'
      ? 'የዛሬው ቅናሽ'
      : language === 'om'
      ? 'Gatii Har’aa'
      : "Today's Deal"

  const promoPickLabel =
    language === 'am'
      ? 'ተወዳጅ ምርቶች'
      : language === 'om'
      ? 'Filatamoo'
      : 'Best Sellers'

  return (
    <div className="ec-home">
      <SEO
        title="MudayHub — Modern Multi-Category Marketplace | ሙዳይ ሀብ"
        description="Shop everyday essentials, electronics, fashion, home goods, groceries, and handcrafted items from trusted local and international sellers on MudayHub."
        canonical="/"
      />

      {/* Mobile Search Field */}
      <div className="ec-mobile-search">
        <div className="container">
          <form onSubmit={handleMobileSearch} className="ec-mobile-search-form" role="search">
            <Search size={17} className="ec-mobile-search-icon" aria-hidden="true" />
            <input
              type="text"
              value={mobileSearch}
              onChange={e => setMobileSearch(e.target.value)}
              placeholder={t('searchProductsPlaceholder')}
              aria-label={t('searchProductsPlaceholder')}
              className="ec-mobile-search-input"
            />
            {mobileSearch && (
              <button
                type="button"
                onClick={() => setMobileSearch('')}
                className="ec-mobile-search-clear"
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </form>
        </div>
      </div>

      {/* 1. Light-Canvas Modern E-Commerce Hero Grid */}
      <section className="ec-hero-band" aria-label={t('heroTitle')}>
        <div className="container">
          <div className="ec-hero-grid">
            {/* Main Storefront Hero Card */}
            <div className="ec-hero-main">
              <div className="ec-hero-copy">
                <span className="ec-hero-badge">
                  <Sparkles size={13} aria-hidden="true" />
                  <span>{heroEyebrow}</span>
                </span>

                <h1 className="ec-hero-title">{t('heroTitle')}</h1>
                <p className="ec-hero-subtitle">{t('heroSubtitle')}</p>

                <div className="ec-hero-actions">
                  <Link to="/products" className="btn-primary ec-btn-primary">
                    <span>{t('startShopping')}</span>
                    <ArrowRight size={17} />
                  </Link>
                  <Link to="/categories" className="ec-btn-outline">
                    {t('categories')}
                  </Link>
                </div>

                <div className="ec-hero-trust">
                  <span className="ec-hero-trust-item">
                    <Truck size={14} aria-hidden="true" />
                    <span>{t('fastDelivery')}</span>
                  </span>
                  <span className="ec-hero-trust-item">
                    <Zap size={14} aria-hidden="true" />
                    <span>{t('localPaymentsBadge')}</span>
                  </span>
                  <span className="ec-hero-trust-item">
                    <ShieldCheck size={14} aria-hidden="true" />
                    <span>{t('directFromMakers')}</span>
                  </span>
                </div>
              </div>

              <div className="ec-hero-media">
                <img
                  src="/mudayhub-street-hero.jpeg"
                  alt="MudayHub delivery courier and shopper"
                  className="ec-hero-img"
                  width={1200}
                  height={750}
                />
              </div>
            </div>

            {/* Right Stacked Live Promo Cards */}
            <div className="ec-hero-side">
              {loading && !spotlightDeal ? (
                <>
                  <div className="ec-promo-card skeleton" />
                  <div className="ec-promo-card skeleton" />
                </>
              ) : (
                <>
                  {spotlightDeal ? (
                    <Link to={`/product/${spotlightDeal.id}`} className="ec-promo-card ec-promo-card--amber">
                      <div className="ec-promo-copy">
                        <span className="ec-promo-kicker">
                          <Tag size={12} aria-hidden="true" />
                          <span>
                            {getDiscountPct(spotlightDeal) > 0
                              ? t('offPercent', { percent: getDiscountPct(spotlightDeal) })
                              : promoDealLabel}
                          </span>
                        </span>
                        <h2 className="ec-promo-title">{spotlightDeal.name}</h2>
                        <div className="ec-promo-price-row">
                          <span className="ec-promo-price">{formatPrice(spotlightDeal.price)}</span>
                          {spotlightDeal.compare_at_price && spotlightDeal.compare_at_price > spotlightDeal.price && (
                            <span className="ec-promo-compare">
                              {formatPrice(spotlightDeal.compare_at_price)}
                            </span>
                          )}
                        </div>
                        <span className="ec-promo-cta">
                          {t('viewDeals')} <ArrowRight size={14} />
                        </span>
                      </div>
                      <div className="ec-promo-thumb">
                        <ImageWithFallback
                          src={getProductThumb(spotlightDeal)}
                          alt={spotlightDeal.name}
                          className="ec-promo-img"
                        />
                      </div>
                    </Link>
                  ) : (
                    <Link to="/products" className="ec-promo-card ec-promo-card--amber">
                      <div className="ec-promo-copy">
                        <span className="ec-promo-kicker">{promoDealLabel}</span>
                        <h2 className="ec-promo-title">{t('viewDeals')}</h2>
                        <span className="ec-promo-cta">
                          {t('startShopping')} <ArrowRight size={14} />
                        </span>
                      </div>
                      <div className="ec-promo-thumb">
                        <img src="/images/ethiopian-coffee.jpg" alt="Featured goods" className="ec-promo-img" />
                      </div>
                    </Link>
                  )}

                  {spotlightPick ? (
                    <Link to="/bestsellers" className="ec-promo-card ec-promo-card--neutral">
                      <div className="ec-promo-copy">
                        <span className="ec-promo-kicker ec-promo-kicker--neutral">{promoPickLabel}</span>
                        <h2 className="ec-promo-title">{spotlightPick.name}</h2>
                        <span className="ec-promo-sub">
                          {spotlightPick.category?.name
                            ? translateCategoryName(spotlightPick.category.name, language)
                            : t('bestsellers')}
                        </span>
                        <span className="ec-promo-cta">
                          {t('bestsellers')} <ArrowRight size={14} />
                        </span>
                      </div>
                      <div className="ec-promo-thumb">
                        <ImageWithFallback
                          src={getProductThumb(spotlightPick)}
                          alt={spotlightPick.name}
                          className="ec-promo-img"
                        />
                      </div>
                    </Link>
                  ) : (
                    <Link to="/bundles" className="ec-promo-card ec-promo-card--neutral">
                      <div className="ec-promo-copy">
                        <span className="ec-promo-kicker ec-promo-kicker--neutral">{t('bundles')}</span>
                        <h2 className="ec-promo-title">{t('bestsellers')}</h2>
                        <span className="ec-promo-cta">
                          {t('seeAll')} <ArrowRight size={14} />
                        </span>
                      </div>
                      <div className="ec-promo-thumb">
                        <img src="/images/ethiopian-leather-bag.jpg" alt="Popular marketplace items" className="ec-promo-img" />
                      </div>
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="container ec-error-wrap">
          <div className="error-banner">
            <RefreshCw size={18} />
            <span>{error}</span>
            <button
              type="button"
              onClick={fetchData}
              className="btn-primary"
              style={{ padding: '0.375rem 0.875rem', fontSize: '0.8125rem' }}
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* 2. Shop by Category Rail */}
      <section className="ec-section ec-section--tight">
        <div className="container">
          <div className="ec-section-head">
            <div>
              <h2 className="ec-section-title">{t('shopByCategory')}</h2>
              <p className="ec-section-subtitle">{t('categorySubtitle')}</p>
            </div>
            <Link to="/categories" className="ec-section-link">
              <span>{t('viewAllCategories')}</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="ec-cat-rail">
            {loading && activeCategories.length === 0
              ? [...Array(8)].map((_, idx) => (
                  <div key={idx} className="ec-cat-tile ec-cat-tile--skeleton">
                    <div className="ec-cat-img-wrap skeleton" />
                    <div className="ec-cat-name-skel skeleton" />
                  </div>
                ))
              : activeCategories.map(category => {
                  const categoryProducts = getProductsByCategory(category.id)
                  const previewProduct = categoryProducts[0]
                  const rawImg = category.image_url || previewProduct?.image_url || ''
                  const imgSrc =
                    resolveMarketplaceImageUrl(rawImg, category.name) ||
                    getFallbackForHint(category.name)

                  return (
                    <Link
                      key={category.id}
                      to={getCategoryPath(category.name)}
                      className="ec-cat-tile"
                    >
                      <div className="ec-cat-img-wrap">
                        <ImageWithFallback
                          src={imgSrc}
                          alt={translateCategoryName(category.name, language)}
                          className="ec-cat-img"
                          width={240}
                        />
                      </div>
                      <span className="ec-cat-name">
                        {translateCategoryName(category.name, language)}
                      </span>
                      <span className="ec-cat-count">
                        {categoryProducts.length > 0
                          ? `${categoryProducts.length} items`
                          : 'Explore'}
                      </span>
                    </Link>
                  )
                })}
          </div>
        </div>
      </section>

      {/* 3. Recommended for You (Signed-in Preference Row) */}
      {recommendedProducts.length > 0 && (
        <section className="ec-section ec-section--muted">
          <div className="container">
            <div className="ec-section-head">
              <div>
                <h2 className="ec-section-title">{t('recommendedForYou')}</h2>
                <p className="ec-section-subtitle">Picked based on your saved preferences</p>
              </div>
              <Link to="/products" className="ec-section-link">
                <span>{t('seeAll')}</span>
                <ArrowRight size={15} />
              </Link>
            </div>
            <div className="ec-product-grid">
              {recommendedProducts.map(product => (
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

      {/* 4. Trending Products with Interactive Category Filter Pills */}
      <section className="ec-section ec-section--surface">
        <div className="container">
          <div className="ec-section-head ec-section-head--stack-sm">
            <div>
              <h2 className="ec-section-title">{t('trendingNow')}</h2>
              <p className="ec-section-subtitle">{t('trendingSubtitle')}</p>
            </div>
            <Link to="/products" className="ec-section-link">
              <span>{t('seeAll')}</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          {activeCategories.length > 0 && (
            <div className="ec-filter-tabs" role="tablist" aria-label="Filter products by category">
              <button
                type="button"
                role="tab"
                aria-selected={activeCategoryTab === 'all'}
                className={`ec-filter-tab ${activeCategoryTab === 'all' ? 'ec-filter-tab--active' : ''}`}
                onClick={() => setActiveCategoryTab('all')}
              >
                {t('allProducts')}
              </button>
              {activeCategories.slice(0, 6).map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={activeCategoryTab === cat.id}
                  className={`ec-filter-tab ${activeCategoryTab === cat.id ? 'ec-filter-tab--active' : ''}`}
                  onClick={() => setActiveCategoryTab(cat.id)}
                >
                  {translateCategoryName(cat.name, language)}
                </button>
              ))}
            </div>
          )}

          <div className="ec-product-grid">
            {loading && products.length === 0 ? (
              [...Array(8)].map((_, idx) => <div key={idx} className="product-card ec-product-skel skeleton" />)
            ) : trendingGridProducts.length > 0 ? (
              trendingGridProducts.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  rating={getRating(product.id)}
                />
              ))
            ) : (
              <div className="ec-empty-state">
                <p>No in-stock products found in this category right now.</p>
                <button
                  type="button"
                  className="ec-btn-outline"
                  onClick={() => setActiveCategoryTab('all')}
                >
                  {t('allProducts')}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. Deals & Savings Band (only rendered when live discounts exist) */}
      {dealsRowProducts.length > 0 && (
        <section className="ec-section ec-section--deals">
          <div className="container">
            <div className="ec-section-head">
              <div>
                <h2 className="ec-section-title">{dealsTitle}</h2>
                <p className="ec-section-subtitle">{dealsSubtitle}</p>
              </div>
              <Link to="/bestsellers" className="ec-section-link">
                <span>{t('viewDeals')}</span>
                <ArrowRight size={15} />
              </Link>
            </div>
            <div className="ec-product-grid">
              {dealsRowProducts.map(product => (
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

      {/* 6. Clean Inline Value Strip */}
      <section className="ec-trust-band" aria-label={t('whyShopWithUs')}>
        <div className="container">
          <div className="ec-trust-grid">
            <div className="ec-trust-item">
              <div className="ec-trust-icon">
                <Truck size={20} />
              </div>
              <div>
                <h3>{t('nationDelivery')}</h3>
                <p>{t('nationDeliveryDesc')}</p>
              </div>
            </div>
            <div className="ec-trust-item">
              <div className="ec-trust-icon">
                <Shield size={20} />
              </div>
              <div>
                <h3>{t('verifiedVendors')}</h3>
                <p>{t('verifiedVendorsDesc')}</p>
              </div>
            </div>
            <div className="ec-trust-item">
              <div className="ec-trust-icon">
                <HeadphonesIcon size={20} />
              </div>
              <div>
                <h3>{t('localSupport')}</h3>
                <p>{t('localSupportDesc')}</p>
              </div>
            </div>
            <div className="ec-trust-item">
              <div className="ec-trust-icon">
                <Star size={20} />
              </div>
              <div>
                <h3>{t('bestPrices')}</h3>
                <p>{t('bestPricesDesc')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Light-Warm Split Seller Banner */}
      <section className="ec-section ec-section--seller">
        <div className="container">
          <div className="ec-seller-card">
            <div className="ec-seller-copy">
              <span className="ec-hero-badge">{sellerEyebrow}</span>
              <h2 className="ec-seller-title">{t('readyToGrowBusiness')}</h2>
              <p className="ec-seller-desc">{t('readySubtitle')}</p>
              <div className="ec-hero-actions">
                <Link to="/become-vendor" className="btn-primary ec-btn-primary">
                  <span>{t('becomeVendorBtn')}</span>
                  <ArrowRight size={17} />
                </Link>
                <Link to="/about" className="ec-btn-outline">
                  Learn more
                </Link>
              </div>
            </div>

            <div className="ec-seller-visual">
              <div className="ec-seller-img-card">
                <img
                  src="/images/ethiopian-coffee.jpg"
                  alt="Specialty goods sold on MudayHub"
                  className="ec-seller-img"
                />
              </div>
              <div className="ec-seller-img-card ec-seller-img-card--offset">
                <img
                  src="/images/ethiopian-leather-bag.jpg"
                  alt="Handcrafted leather bag on MudayHub"
                  className="ec-seller-img"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
