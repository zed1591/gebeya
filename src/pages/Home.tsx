import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowDown,
  Truck,
  ShieldCheck,
  RotateCcw,
  Check,
  ShoppingBag,
  Sparkles,
  Search,
  X,
  Play,
  RefreshCw,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useCart } from '../hooks/useCart'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../hooks/useLanguage'
import { useCurrency } from '../lib/currency'
import { getCategoryPath, translateCategoryName } from '../lib/i18n'
import { getFallbackForHint, resolveMarketplaceImageUrl } from '../lib/imageFallbacks'
import ImageWithFallback from '../components/ImageWithFallback'
import SEO from '../components/SEO'
import type { Product, Category } from '../types/database'

const PRODUCTS_CACHE_KEY = 'gebeya_cached_products_v2'
const CATEGORIES_CACHE_KEY = 'gebeya_cached_categories'

interface HeroHotspotDef {
  id: string
  x: number
  y: number
  hint: RegExp
  fallbackTitle: string
  fallbackDesc: string
  fallbackPrice: number
  fallbackImage: string
}

interface HeroSceneDef {
  id: string
  labelEn: string
  labelAm: string
  labelOm: string
  image: string
  headline: string
  subtitle: string
  hotspots: HeroHotspotDef[]
}

const HERO_SCENES: HeroSceneDef[] = [
  {
    id: 'electronics',
    labelEn: 'Electronics & Tech',
    labelAm: 'ኤሌክትሮኒክስ',
    labelOm: 'Elektirooniksii',
    image: '/images/hero-electronics.jpg',
    headline: 'Global goods, built for everyday work & life',
    subtitle:
      'Shop electronics, manufacturing tools, industrial hardware, home essentials, fashion, and handcrafted items from verified local and international suppliers.',
    hotspots: [
      {
        id: 'tech-audio',
        x: 54,
        y: 51,
        hint: /headphone|audio|speaker|electron|tech/i,
        fallbackTitle: 'Wireless Studio Headphones',
        fallbackDesc: 'Noise-isolating audio built for work, travel, and daily listening.',
        fallbackPrice: 6500,
        fallbackImage: '/images/hero-electronics.jpg',
      },
      {
        id: 'tech-laptop',
        x: 64,
        y: 31,
        hint: /laptop|computer|phone|tablet|electron/i,
        fallbackTitle: 'Pro Workstation Electronics',
        fallbackDesc: 'Laptops, smart devices, and office gear sourced from vetted vendors.',
        fallbackPrice: 48000,
        fallbackImage: '/images/hero-circuit-tech.jpg',
      },
      {
        id: 'tech-watch',
        x: 30,
        y: 41,
        hint: /watch|smart|accessor|jewelry/i,
        fallbackTitle: 'Smart Wearables & Devices',
        fallbackDesc: 'Everyday connected watches, phones, and charging accessories.',
        fallbackPrice: 8900,
        fallbackImage: '/images/hero-electronics.jpg',
      },
    ],
  },
  {
    id: 'industrial',
    labelEn: 'Tools & Industrial',
    labelAm: 'መሳሪያዎች እና ኢንዱስትሪ',
    labelOm: 'Meeshaalee Hojii',
    image: '/images/hero-industrial-tools.jpg',
    headline: 'Industrial tools & supplies built to perform',
    subtitle:
      'Workshop hand tools, manufacturing hardware, repair kits, and bulk commercial equipment for factories, builders, and independent businesses.',
    hotspots: [
      {
        id: 'tools-wrenches',
        x: 53,
        y: 44,
        hint: /tool|wrench|industrial|manufactur|hardware/i,
        fallbackTitle: 'Industrial Hand Tool Set',
        fallbackDesc: 'Hardened steel pliers, wrenches, and heavy-duty workshop essentials.',
        fallbackPrice: 4200,
        fallbackImage: '/images/hero-industrial-tools.jpg',
      },
      {
        id: 'tools-components',
        x: 66,
        y: 59,
        hint: /component|circuit|electric|hardware|supply/i,
        fallbackTitle: 'Precision Hardware & Parts',
        fallbackDesc: 'Reliable industrial components for assembly, service, and maintenance.',
        fallbackPrice: 3100,
        fallbackImage: '/images/hero-circuit-tech.jpg',
      },
      {
        id: 'tools-bulk',
        x: 42,
        y: 67,
        hint: /bulk|wholesale|equipment|kit|craft/i,
        fallbackTitle: 'B2B Workshop Supplies',
        fallbackDesc: 'Bulk-ready tooling and consumables shipped from verified suppliers.',
        fallbackPrice: 9500,
        fallbackImage: '/images/global-fulfillment.jpg',
      },
    ],
  },
  {
    id: 'lifestyle',
    labelEn: 'Home & Lifestyle',
    labelAm: 'ቤት እና ኑሮ',
    labelOm: 'Mana fi Jireenya',
    image: '/images/hero-living-marketplace.jpg',
    headline: 'Everything from essentials to artisan craft',
    subtitle:
      'Explore modern furniture, leather goods, apparel, groceries, specialty coffee, and home decor alongside global retail categories.',
    hotspots: [
      {
        id: 'living-bag',
        x: 76,
        y: 60,
        hint: /leather|bag|backpack|messenger|wallet/i,
        fallbackTitle: 'Handcrafted Leather Bag',
        fallbackDesc: 'Full-grain unbranded leather crafted for daily work and travel.',
        fallbackPrice: 4800,
        fallbackImage: '/images/ethiopian-leather-bag.jpg',
      },
      {
        id: 'living-ceramic',
        x: 61,
        y: 62,
        hint: /craft|clay|pot|mesob|bowl|ceramic|decor/i,
        fallbackTitle: 'Artisan Ceramic Vessels',
        fallbackDesc: 'Warm matte stoneware pieces shaped in small studio batches.',
        fallbackPrice: 2200,
        fallbackImage: '/images/editorial-ceramics.jpg',
      },
      {
        id: 'living-basket',
        x: 45,
        y: 71,
        hint: /basket|decor|cushion|blanket|textile|cloth/i,
        fallbackTitle: 'Woven Living Basket',
        fallbackDesc: 'Natural fiber basket woven for effortless home organization.',
        fallbackPrice: 1450,
        fallbackImage: '/images/hero-decor-studio.jpg',
      },
    ],
  },
]

interface MakerProfile {
  id: string
  name: string
  role: string
  quote: string
  image: string
  query: string
}

const MAKER_PROFILES: MakerProfile[] = [
  {
    id: 'maker-1',
    name: 'Daniel Bekele',
    role: 'Industrial Tools & B2B Supplier',
    quote:
      'From power tools to workshop hardware, we stock durable industrial supplies for manufacturers and growing businesses.',
    image: '/images/maker-1.jpg',
    query: '',
  },
  {
    id: 'maker-2',
    name: 'Hannah Lindholm',
    role: 'Electronics & Global Sourcing Lead',
    quote:
      'We verify global merchants across tech, consumer electronics, and office gear for consistent specs and dependable delivery.',
    image: '/images/maker-2.jpg',
    query: '',
  },
  {
    id: 'maker-3',
    name: 'Selam Tadesse',
    role: 'Home, Lifestyle & Craft Partner',
    quote:
      'Every product line — from daily essentials to studio ceramics and leather goods — reaches buyers directly and transparently.',
    image: '/images/maker-3.jpg',
    query: 'Handicrafts',
  },
]

interface SpotlightStyle {
  id: string
  label: string
  image: string
  hint: RegExp
  leadTime: string
}

const SPOTLIGHT_STYLES: SpotlightStyle[] = [
  {
    id: 'electronics',
    label: 'ELECTRONICS',
    image: '/images/hero-electronics.jpg',
    hint: /electron|laptop|phone|audio|tech/i,
    leadTime: '1–3 DAYS',
  },
  {
    id: 'tools',
    label: 'INDUSTRIAL',
    image: '/images/hero-industrial-tools.jpg',
    hint: /tool|industrial|hardware|manufactur/i,
    leadTime: '2–5 DAYS',
  },
  {
    id: 'hardware',
    label: 'COMPONENTS',
    image: '/images/hero-circuit-tech.jpg',
    hint: /component|circuit|supply|leather/i,
    leadTime: '2–4 DAYS',
  },
  {
    id: 'living',
    label: 'HOME & LIVING',
    image: '/images/hero-living-marketplace.jpg',
    hint: /decor|cushion|craft|coffee/i,
    leadTime: '2–4 DAYS',
  },
]

const FINISH_SWATCHES = [
  { id: 'natural', label: 'NATURAL', color: '#E9E2D8', filter: 'none' },
  { id: 'sand', label: 'WARM SAND', color: '#C99B6B', filter: 'sepia(0.14) saturate(1.08)' },
  { id: 'walnut', label: 'WALNUT', color: '#7D5338', filter: 'contrast(1.06) brightness(0.95) saturate(1.04)' },
  { id: 'espresso', label: 'ESPRESSO', color: '#2F251F', filter: 'contrast(1.1) brightness(0.86) saturate(0.92)' },
]

const FAQ_ITEMS = [
  {
    q: 'How long does delivery take for local and international orders?',
    a: 'In-city express orders typically arrive within 1–3 business days. Regional and cross-border shipments generally take 3–7 business days depending on seller location and courier selection.',
  },
  {
    q: 'What payment methods are accepted on MudayHub?',
    a: 'Checkout supports Telebirr, CBE Birr, cash on delivery (where eligible), and international multi-currency display across ETB, USD, EUR, GBP, and KES.',
  },
  {
    q: 'Are sellers on MudayHub verified before listing products?',
    a: 'Yes. Every vendor profile goes through manual verification for identity, catalog accuracy, and fulfillment readiness before appearing across the public marketplace.',
  },
  {
    q: 'Can I return or exchange an item if it arrives damaged?',
    a: 'MudayHub Purchase Protection covers items that arrive damaged or do not match the listing description. Reach out via our Help Center within 7 days of delivery for resolution.',
  },
  {
    q: 'How do independent sellers and brands join MudayHub?',
    a: 'Visit the Become a Vendor page to submit your shop details, upload your catalog across any product category, and start reaching both local and international buyers with zero setup fees.',
  },
]

/** Lightweight scroll-reveal wrapper using IntersectionObserver. */
function useScrollReveal() {
  const ref = useRef<HTMLDivElement | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(e => e.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return { ref, visible }
}

function Reveal({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const { ref, visible } = useScrollReveal()
  return (
    <div ref={ref} className={`ns-reveal ${visible ? 'ns-reveal--visible' : ''} ${className}`}>
      {children}
    </div>
  )
}

export default function Home() {
  const { t, language } = useLanguage()
  const { formatPrice } = useCurrency()
  const { addToCart } = useCart()
  const { showToast } = useToast()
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

  // Hero state
  const [heroSceneIdx, setHeroSceneIdx] = useState(0)
  const [activeHotspotIdx, setActiveHotspotIdx] = useState(0)
  const [heroPaused, setHeroPaused] = useState(false)

  // Category showcase state ("all" shows visually diverse picks across categories first)
  const [activeCategoryId, setActiveCategoryId] = useState<string>('all')

  // Spotlight configurator state
  const [spotlightStyleIdx, setSpotlightStyleIdx] = useState(0)
  const [activeSwatchId, setActiveSwatchId] = useState(FINISH_SWATCHES[0].id)
  const [openConfigAccordion, setOpenConfigAccordion] = useState<string>('description')
  const [addingSpotlight, setAddingSpotlight] = useState(false)
  const [spotlightAdded, setSpotlightAdded] = useState(false)

  // FAQ accordion state
  const [openFaqIdx, setOpenFaqIdx] = useState<number>(1)

  // Mobile search
  const [mobileSearch, setMobileSearch] = useState('')

  const handleMobileSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (mobileSearch.trim()) {
      navigate(`/products?search=${encodeURIComponent(mobileSearch.trim())}`)
    }
  }

  const fetchData = useCallback(async () => {
    setError(null)
    if (products.length === 0) setLoading(true)
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        supabase
          .from('products')
          .select('*, category:categories(*), vendor:vendors(shop_name, shop_slug)')
          .gt('stock', 0)
          .order('created_at', { ascending: false })
          .limit(80),
        supabase.from('categories').select('*'),
      ])

      if (productsRes.error) throw new Error(productsRes.error.message)
      if (categoriesRes.error) throw new Error(categoriesRes.error.message)

      if (productsRes.data) {
        setProducts(productsRes.data)
        try {
          sessionStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(productsRes.data))
        } catch {}
      }
      if (categoriesRes.data) {
        setCategories(categoriesRes.data)
        try {
          sessionStorage.setItem(CATEGORIES_CACHE_KEY, JSON.stringify(categoriesRes.data))
        } catch {}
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

  // Gentle auto-advance on hero scene when idle
  useEffect(() => {
    if (heroPaused) return
    const timer = window.setInterval(() => {
      setHeroSceneIdx(prev => (prev + 1) % HERO_SCENES.length)
      setActiveHotspotIdx(0)
    }, 7500)
    return () => window.clearInterval(timer)
  }, [heroPaused])

  const getProductsByCategory = useCallback(
    (categoryId: string) => products.filter(p => p.category_id === categoryId),
    [products]
  )

  const activeCategories = useMemo(() => {
    return [...categories].sort(
      (a, b) => getProductsByCategory(b.id).length - getProductsByCategory(a.id).length
    )
  }, [categories, getProductsByCategory])

  const diverseProducts = useMemo(() => {
    if (products.length === 0) return []
    const byCategory: Record<string, Product[]> = {}
    for (const p of products) {
      const catId = p.category_id || 'general'
      if (!byCategory[catId]) byCategory[catId] = []
      byCategory[catId].push(p)
    }
    const keys = Object.keys(byCategory)
    const out: Product[] = []
    let round = 0
    while (out.length < products.length && round < 20) {
      let added = false
      for (const k of keys) {
        if (round < byCategory[k].length) {
          out.push(byCategory[k][round])
          added = true
        }
      }
      if (!added) break
      round++
    }
    return out
  }, [products])

  const getThumb = useCallback((p: Product) => {
    const hint = `${p.category?.name || ''} ${p.name}`
    return resolveMarketplaceImageUrl(p.image_url, hint) || getFallbackForHint(hint)
  }, [])

  const findProductByHint = useCallback(
    (hint: RegExp): Product | null => {
      return (
        diverseProducts.find(p => hint.test(`${p.category?.name || ''} ${p.name}`)) ||
        null
      )
    },
    [diverseProducts]
  )

  // Current Hero Scene + Active Hotspot product resolution
  const activeHeroScene = HERO_SCENES[heroSceneIdx]
  const activeHotspotDef = activeHeroScene.hotspots[activeHotspotIdx] || activeHeroScene.hotspots[0]

  const heroHotspotProduct = useMemo(() => {
    return findProductByHint(activeHotspotDef.hint)
  }, [activeHotspotDef, findProductByHint])

  const floatCardData = heroHotspotProduct
    ? {
        id: heroHotspotProduct.id,
        title: heroHotspotProduct.name,
        desc:
          heroHotspotProduct.description ||
          activeHotspotDef.fallbackDesc,
        price: heroHotspotProduct.price,
        comparePrice:
          heroHotspotProduct.compare_at_price && heroHotspotProduct.compare_at_price > heroHotspotProduct.price
            ? heroHotspotProduct.compare_at_price
            : null,
        image: getThumb(heroHotspotProduct),
        href: `/product/${heroHotspotProduct.id}`,
      }
    : {
        id: null,
        title: activeHotspotDef.fallbackTitle,
        desc: activeHotspotDef.fallbackDesc,
        price: activeHotspotDef.fallbackPrice,
        comparePrice: null,
        image: activeHotspotDef.fallbackImage,
        href: '/products',
      }

  // Category showcase 5 products (diversify by image when "all" is selected)
  const showcaseProducts = useMemo(() => {
    if (activeCategoryId === 'all' || !activeCategoryId) {
      const unique: Product[] = []
      const seenImages = new Set<string>()
      for (const p of diverseProducts) {
        const img = getThumb(p)
        if (!seenImages.has(img)) {
          seenImages.add(img)
          unique.push(p)
        }
        if (unique.length === 5) break
      }
      return unique.length >= 5 ? unique : diverseProducts.slice(0, 5)
    }
    const matched = getProductsByCategory(activeCategoryId)
    if (matched.length >= 5) return matched.slice(0, 5)
    const seen = new Set(matched.map(p => p.id))
    return [...matched, ...diverseProducts.filter(p => !seen.has(p.id))].slice(0, 5)
  }, [activeCategoryId, diverseProducts, getProductsByCategory, getThumb])

  // Interactive Spotlight Product (matches live DB category first, never shows unrelated items)
  const activeSpotlightStyle = SPOTLIGHT_STYLES[spotlightStyleIdx]
  const activeSwatch = FINISH_SWATCHES.find(s => s.id === activeSwatchId) || FINISH_SWATCHES[0]
  const spotlightProduct = useMemo(() => {
    return findProductByHint(activeSpotlightStyle.hint)
  }, [activeSpotlightStyle, findProductByHint])

  const spotlightFallbackCopy: Record<string, { title: string; desc: string; price: number }> = {
    electronics: {
      title: 'Electronics & Smart Devices',
      desc: 'Laptops, audio gear, phones, and smart accessories from verified global tech sellers.',
      price: 6500,
    },
    tools: {
      title: 'Industrial Tools & Workshop Gear',
      desc: 'Heavy-duty hand tools, power drills, safety gear, and wholesale manufacturing supplies.',
      price: 4200,
    },
    hardware: {
      title: 'Electrical & Precision Components',
      desc: 'Circuit hardware, spare parts, and B2B maintenance essentials ready for dispatch.',
      price: 3100,
    },
    living: {
      title: 'Home, Living & Artisan Goods',
      desc: 'Modern decor, leather goods, specialty groceries, and crafted homeware delivered direct.',
      price: 2800,
    },
  }
  const activeSpotlightFallback = spotlightFallbackCopy[activeSpotlightStyle.id] || spotlightFallbackCopy.electronics

  const handleSpotlightAdd = async () => {
    if (!spotlightProduct || addingSpotlight || spotlightProduct.stock <= 0) {
      navigate('/products')
      return
    }
    setAddingSpotlight(true)
    const ok = await addToCart(spotlightProduct.id, 1)
    setAddingSpotlight(false)
    if (!ok) {
      showToast('error', 'Could not add this product to your cart.')
      return
    }
    setSpotlightAdded(true)
    showToast('success', `${spotlightProduct.name} — ${t('addedToCart')}`)
    window.setTimeout(() => setSpotlightAdded(false), 1800)
  }

  const getDiscountPct = (p: Product) => {
    if (!p.compare_at_price || p.compare_at_price <= p.price) return 0
    return Math.max(1, Math.round((1 - p.price / p.compare_at_price) * 100))
  }

  const localizedSceneLabel = (scene: HeroSceneDef) =>
    language === 'am' ? scene.labelAm : language === 'om' ? scene.labelOm : scene.labelEn

  return (
    <div className="ns-home">
      <SEO
        title="MudayHub — Global Multi-Category Marketplace | Electronics, Tools, Home & More"
        description="Shop electronics, industrial and manufacturing tools, home goods, fashion, groceries, and artisan products from verified retail and wholesale sellers on MudayHub."
        canonical="/"
      />

      {/* Mobile Search Bar */}
      <div className="ns-mobile-search">
        <div className="container">
          <form onSubmit={handleMobileSearch} className="ns-mobile-search-form" role="search">
            <Search size={16} className="ns-mobile-search-icon" aria-hidden="true" />
            <input
              type="text"
              value={mobileSearch}
              onChange={e => setMobileSearch(e.target.value)}
              placeholder={t('searchProductsPlaceholder')}
              aria-label={t('searchProductsPlaceholder')}
              className="ns-mobile-search-input"
            />
            {mobileSearch && (
              <button
                type="button"
                onClick={() => setMobileSearch('')}
                className="ns-mobile-search-clear"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </form>
        </div>
      </div>

      {/* 1. FULL-BLEED INTERACTIVE HOTSPOT HERO (00:00–00:02) */}
      <section className="ns-hero-wrap" aria-label="Featured marketplace showcase">
        <div className="container ns-hero-container">
          <div
            className="ns-hero-stage"
            onMouseEnter={() => setHeroPaused(true)}
            onMouseLeave={() => setHeroPaused(false)}
          >
            {/* Cross-fading full-bleed editorial slides */}
            {HERO_SCENES.map((scene, idx) => (
              <div
                key={scene.id}
                className={`ns-hero-slide ${idx === heroSceneIdx ? 'ns-hero-slide--active' : ''}`}
                aria-hidden={idx !== heroSceneIdx}
              >
                <img
                  src={scene.image}
                  alt={scene.headline}
                  className="ns-hero-bg-img"
                />
              </div>
            ))}

            <div className="ns-hero-scrim" aria-hidden="true" />

            {/* Interactive Pulsing Hotspots */}
            <div className="ns-hotspots-layer">
              {activeHeroScene.hotspots.map((spot, idx) => {
                const isSelected = idx === activeHotspotIdx
                return (
                  <button
                    key={spot.id}
                    type="button"
                    className={`ns-hotspot ${isSelected ? 'ns-hotspot--active' : ''}`}
                    style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                    onClick={() => setActiveHotspotIdx(idx)}
                    onMouseEnter={() => setActiveHotspotIdx(idx)}
                    aria-label={`Highlight ${spot.fallbackTitle}`}
                    aria-pressed={isSelected}
                  >
                    <span className="ns-hotspot-ring" />
                    <span className="ns-hotspot-dot" />
                  </button>
                )
              })}
            </div>

            {/* Bottom-Left Editorial Copy & Scene Switcher Pills */}
            <div className="ns-hero-overlay">
              <div className="ns-hero-copy">
                <div className="ns-hero-pills" role="tablist" aria-label="Hero showcase categories">
                  {HERO_SCENES.map((scene, idx) => (
                    <button
                      key={scene.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === heroSceneIdx}
                      className={`ns-hero-pill ${idx === heroSceneIdx ? 'ns-hero-pill--active' : ''}`}
                      onClick={() => {
                        setHeroSceneIdx(idx)
                        setActiveHotspotIdx(0)
                      }}
                    >
                      {localizedSceneLabel(scene)}
                    </button>
                  ))}
                </div>

                <h1 key={activeHeroScene.id} className="ns-hero-title ns-fade-up">
                  {language === 'en' ? activeHeroScene.headline : t('heroTitle')}
                </h1>

                <p key={`sub-${activeHeroScene.id}`} className="ns-hero-subtitle ns-fade-up">
                  {language === 'en' ? activeHeroScene.subtitle : t('heroSubtitle')}
                </p>

                <div className="ns-hero-actions">
                  <Link to="/products" className="ns-pill-btn ns-pill-btn--light">
                    <span>{t('startShopping')}</span>
                    <ArrowRight size={15} />
                  </Link>
                  <Link to="/become-vendor" className="ns-hero-ghost-link">
                    <Play size={13} fill="currentColor" aria-hidden="true" />
                    <span>{t('sellOnMudayHub')}</span>
                  </Link>
                </div>
              </div>

              {/* Floating Frosted-Glass Hotspot Product Card */}
              <Link
                key={`${activeHeroScene.id}-${activeHotspotIdx}`}
                to={floatCardData.href}
                className="ns-float-card ns-float-enter"
              >
                <div className="ns-float-media">
                  <ImageWithFallback
                    src={floatCardData.image}
                    alt={floatCardData.title}
                    className="ns-float-img"
                  />
                </div>
                <div className="ns-float-body">
                  <h2 className="ns-float-title">{floatCardData.title}</h2>
                  <p className="ns-float-desc">{floatCardData.desc}</p>
                  <div className="ns-float-footer">
                    <div className="ns-float-price-wrap">
                      <span className="ns-float-price">{formatPrice(floatCardData.price)}</span>
                      {floatCardData.comparePrice && (
                        <span className="ns-float-compare">
                          {formatPrice(floatCardData.comparePrice)}
                        </span>
                      )}
                    </div>
                    <span className="ns-float-arrow" aria-hidden="true">
                      <ArrowRight size={15} />
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="container" style={{ marginTop: '1rem' }}>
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

      {/* 2. CATEGORY TABS WITH SUPERSCRIPT COUNTS + 5-CARD HOVER REVEAL SHOWCASE (00:03–00:05) */}
      <section className="ns-section ns-section--catalog">
        <div className="container">
          <Reveal>
            <div className="ns-catalog-head">
              <div className="ns-cat-tabs" role="tablist" aria-label="Browse by category">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeCategoryId === 'all'}
                  className={`ns-cat-tab ${activeCategoryId === 'all' ? 'ns-cat-tab--active' : ''}`}
                  onClick={() => setActiveCategoryId('all')}
                >
                  <span>Featured</span>
                  <sup className="ns-cat-sup">{products.length}</sup>
                </button>
                {activeCategories.slice(0, 5).map(cat => {
                  const count = getProductsByCategory(cat.id).length
                  const isActive = cat.id === activeCategoryId
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`ns-cat-tab ${isActive ? 'ns-cat-tab--active' : ''}`}
                      onClick={() => setActiveCategoryId(cat.id)}
                    >
                      <span>{translateCategoryName(cat.name, language)}</span>
                      <sup className="ns-cat-sup">{count}</sup>
                    </button>
                  )
                })}
              </div>

              <Link to="/products" className="ns-pill-btn ns-pill-btn--dark">
                <span>{t('allProducts')}</span>
              </Link>
            </div>
          </Reveal>

          <div key={activeCategoryId || 'init'} className="ns-showcase-grid">
            {loading && showcaseProducts.length === 0
              ? [...Array(5)].map((_, i) => <div key={i} className="ns-showcase-card skeleton" />)
              : showcaseProducts.map((product, idx) => {
                  const discount = getDiscountPct(product)
                  return (
                    <Link
                      key={product.id}
                      to={`/product/${product.id}`}
                      className="ns-showcase-card ns-stagger-item"
                      style={{ animationDelay: `${idx * 55}ms` }}
                    >
                      <span className="ns-showcase-badge">
                        {discount > 0 ? `-${discount}%` : 'Curated'}
                      </span>

                      <div className="ns-showcase-media">
                        <ImageWithFallback
                          src={getThumb(product)}
                          alt={product.name}
                          className="ns-showcase-img"
                        />
                      </div>

                      <div className="ns-showcase-info">
                        <h3 className="ns-showcase-title">{product.name}</h3>
                        <div className="ns-showcase-price-row">
                          <span className="ns-showcase-price">{formatPrice(product.price)}</span>
                          {product.compare_at_price != null && product.compare_at_price > product.price && (
                            <span className="ns-showcase-compare">
                              {formatPrice(product.compare_at_price)}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  )
                })}
          </div>
        </div>
      </section>

      {/* 3. MAKER & CURATOR PORTRAITS ROW (00:03–00:05) */}
      <section className="ns-section ns-section--makers">
        <div className="container">
          <Reveal>
            <div className="ns-makers-grid">
              {MAKER_PROFILES.map(maker => (
                <Link
                  key={maker.id}
                  to={maker.query ? getCategoryPath(maker.query) : '/products'}
                  className="ns-maker-card"
                >
                  <div className="ns-maker-photo-wrap">
                    <img
                      src={maker.image}
                      alt={maker.name}
                      className="ns-maker-photo"
                    />
                    <div className="ns-maker-scrim" aria-hidden="true" />
                    <p className="ns-maker-quote">{maker.quote}</p>
                  </div>
                  <div className="ns-maker-meta">
                    <h3 className="ns-maker-name">{maker.name}</h3>
                    <p className="ns-maker-role">{maker.role}</p>
                  </div>
                </Link>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 4. INTERACTIVE STUDIO SPOTLIGHT + FROSTED CONFIGURATOR CARD (00:06–00:14) */}
      <section className="ns-spotlight-section" aria-label="Featured product spotlight">
        <div className="ns-spotlight-stage">
          {SPOTLIGHT_STYLES.map((style, idx) => (
            <img
              key={style.id}
              src={style.image}
              alt={style.label}
              className={`ns-spotlight-bg ${idx === spotlightStyleIdx ? 'ns-spotlight-bg--active' : ''}`}
              style={{
                filter: idx === spotlightStyleIdx ? activeSwatch.filter : 'none',
              }}
            />
          ))}
          <div className="ns-spotlight-scrim" aria-hidden="true" />

          <div className="container ns-spotlight-inner">
            {/* Top Segmented Glass Control Bar */}
            <div className="ns-segmented-wrap">
              <div className="ns-segmented" role="tablist" aria-label="Select studio scene">
                {SPOTLIGHT_STYLES.map((style, idx) => (
                  <button
                    key={style.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === spotlightStyleIdx}
                    className={`ns-seg-btn ${idx === spotlightStyleIdx ? 'ns-seg-btn--active' : ''}`}
                    onClick={() => setSpotlightStyleIdx(idx)}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
              <Link to="/categories" className="ns-pill-btn ns-pill-btn--amber">
                <Sparkles size={13} aria-hidden="true" />
                <span>EXPLORE ALL</span>
              </Link>
            </div>

            {/* Right Floating Frosted-Glass Configurator Card */}
            <div className="ns-config-card">
              <div className="ns-config-top">
                <div className="ns-config-price-row">
                  <span className="ns-config-price">
                    {formatPrice(spotlightProduct?.price ?? activeSpotlightFallback.price)}
                  </span>
                  {spotlightProduct?.compare_at_price != null &&
                    spotlightProduct.compare_at_price > spotlightProduct.price && (
                      <span className="ns-config-compare">
                        {formatPrice(spotlightProduct.compare_at_price)}
                      </span>
                    )}
                </div>
                <span className="ns-config-lead">{activeSpotlightStyle.leadTime}</span>
              </div>

              <h2 className="ns-config-title">
                {spotlightProduct?.name || activeSpotlightFallback.title}
              </h2>
              <p className="ns-config-desc">
                {spotlightProduct?.description || activeSpotlightFallback.desc}
              </p>

              {/* Interactive Tone / Finish Swatches */}
              <div className="ns-swatch-row">
                <span className="ns-swatch-heading">Studio tone</span>
                <div className="ns-swatch-controls">
                  <span className="ns-swatch-label">{activeSwatch.label}</span>
                  <div className="ns-swatches" role="radiogroup" aria-label="Select studio finish tone">
                    {FINISH_SWATCHES.map(swatch => (
                      <button
                        key={swatch.id}
                        type="button"
                        role="radio"
                        aria-checked={swatch.id === activeSwatchId}
                        aria-label={swatch.label}
                        className={`ns-swatch ${swatch.id === activeSwatchId ? 'ns-swatch--active' : ''}`}
                        style={{ backgroundColor: swatch.color }}
                        onClick={() => setActiveSwatchId(swatch.id)}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="ns-config-add-btn"
                onClick={handleSpotlightAdd}
                disabled={addingSpotlight}
              >
                {spotlightAdded ? <Check size={16} /> : <ShoppingBag size={16} />}
                <span>
                  {spotlightAdded
                    ? t('added')
                    : spotlightProduct
                    ? 'ADD TO BAG'
                    : t('startShopping')}
                </span>
              </button>

              {/* 3 Mini Trust Chips */}
              <div className="ns-config-chips">
                <div className="ns-config-chip">
                  <Truck size={17} />
                  <span>Fast Delivery</span>
                </div>
                <div className="ns-config-chip">
                  <ShieldCheck size={17} />
                  <span>Verified Seller</span>
                </div>
                <div className="ns-config-chip">
                  <RotateCcw size={17} />
                  <span>Easy Returns</span>
                </div>
              </div>

              {/* Amber Check Bullets */}
              <ul className="ns-config-bullets">
                <li>
                  <span className="ns-check-dot"><Check size={11} /></span>
                  <span>Quality-checked by independent sellers</span>
                </li>
                <li>
                  <span className="ns-check-dot"><Check size={11} /></span>
                  <span>Multi-currency pricing & local payments</span>
                </li>
                <li>
                  <span className="ns-check-dot"><Check size={11} /></span>
                  <span>Tracked local and international shipping</span>
                </li>
                <li>
                  <span className="ns-check-dot"><Check size={11} /></span>
                  <span>Direct seller support in EN, አማ & OM</span>
                </li>
              </ul>

              {/* Smooth Accordions */}
              <div className="ns-config-accordions">
                {[
                  {
                    id: 'description',
                    title: 'Description',
                    body:
                      spotlightProduct?.description ||
                      'Curated across everyday essentials, artisan goods, fashion, tech, and home decor.',
                  },
                  {
                    id: 'shipping',
                    title: 'Delivery & returns',
                    body: 'Ships within 24–48 hours with tracked courier options and 7-day purchase protection.',
                  },
                  {
                    id: 'seller',
                    title: 'Seller details',
                    body: spotlightProduct?.vendor?.shop_name
                      ? `Fulfilled by ${spotlightProduct.vendor.shop_name} — a verified MudayHub partner.`
                      : 'Fulfilled by a verified MudayHub marketplace vendor.',
                  },
                ].map(item => {
                  const isOpen = openConfigAccordion === item.id
                  return (
                    <div key={item.id} className="ns-mini-acc">
                      <button
                        type="button"
                        className="ns-mini-acc-trigger"
                        onClick={() => setOpenConfigAccordion(isOpen ? '' : item.id)}
                        aria-expanded={isOpen}
                      >
                        <span>{item.title}</span>
                        <ArrowDown
                          size={14}
                          className={`ns-acc-arrow ${isOpen ? 'ns-acc-arrow--open' : ''}`}
                        />
                      </button>
                      <div className={`ns-acc-panel ${isOpen ? 'ns-acc-panel--open' : ''}`}>
                        <div className="ns-acc-panel-inner">
                          <p>{item.body}</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. EDITORIAL STORY & DUAL STAGGERED GALLERY (00:15–00:16) */}
      <section className="ns-section ns-section--story">
        <div className="container">
          <Reveal>
            <p className="ns-eyebrow">Global Multi-Category Marketplace</p>
            <p className="ns-story-lead">
              MudayHub is built for retail and wholesale alike — connecting buyers and businesses
              with electronics, manufacturing tools, industrial hardware, home essentials, fashion,
              groceries, and handcrafted goods from verified suppliers worldwide.
            </p>
          </Reveal>

          <Reveal>
            <div className="ns-story-gallery">
              <div className="ns-story-photo-card">
                <img
                  src="/images/global-fulfillment.jpg"
                  alt="Multi-category fulfillment and wholesale logistics warehouse"
                  className="ns-story-img"
                />
              </div>
              <div className="ns-story-photo-card ns-story-photo-card--alt">
                <img
                  src="/mudayhub-street-hero.jpeg"
                  alt="MudayHub doorstep delivery courier"
                  className="ns-story-img"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 6. MINIMAL SPLIT FAQ ACCORDION (00:16–00:19) */}
      <section className="ns-section ns-section--faq">
        <div className="container">
          <Reveal>
            <div className="ns-faq-grid">
              <div className="ns-faq-intro">
                <p className="ns-eyebrow">FAQ</p>
                <h2 className="ns-faq-title">
                  From ordering and payments to shipping details, here’s a quick guide to help you
                  get the most out of MudayHub.
                </h2>
                <Link to="/contact" className="ns-pill-btn ns-pill-btn--dark">
                  <span>{t('helpCenter')}</span>
                  <ArrowRight size={15} />
                </Link>
              </div>

              <div className="ns-faq-list">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx
                  return (
                    <div key={item.q} className="ns-faq-item">
                      <button
                        type="button"
                        className="ns-faq-trigger"
                        onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                        aria-expanded={isOpen}
                      >
                        <span>{item.q}</span>
                        <ArrowDown
                          size={18}
                          className={`ns-acc-arrow ${isOpen ? 'ns-acc-arrow--open' : ''}`}
                        />
                      </button>
                      <div className={`ns-acc-panel ${isOpen ? 'ns-acc-panel--open' : ''}`}>
                        <div className="ns-acc-panel-inner">
                          <p className="ns-faq-answer">{item.a}</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  )
}
