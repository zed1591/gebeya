import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Coffee, Sparkles, Utensils, Scissors, Package, ArrowRight, ShieldCheck, Truck, Layers, Music, Palette, Laptop, BookOpen, Dumbbell } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import { getCategoryPath, translateCategoryName } from '../lib/i18n'
import {
  ELECTRONICS_IMAGE,
  ETHIOPIAN_ART_IMAGE,
  ETHIOPIAN_CLOTHING_IMAGE,
  ETHIOPIAN_COFFEE_IMAGE,
  ETHIOPIAN_DECOR_IMAGE,
  ETHIOPIAN_HANDICRAFTS_IMAGE,
  ETHIOPIAN_JEWELRY_IMAGE,
  ETHIOPIAN_LEATHER_BAG_IMAGE,
  ETHIOPIAN_MUSIC_IMAGE,
  ETHIOPIAN_SPICES_IMAGE,
  INDUSTRIAL_TOOLS_IMAGE,
  resolveMarketplaceImageUrl,
} from '../lib/imageFallbacks'
import ImageWithFallback from '../components/ImageWithFallback'
import SEO from '../components/SEO'
import type { Product, Category } from '../types/database'

interface CategoryCardMeta {
  amharic: string
  description: string
  icon: any
  badge: string
  fallbackImage: string
}

const PRESET_METAS: Record<string, CategoryCardMeta> = {
  'coffee': {
    amharic: 'ቡና እና መጠጦች',
    description: 'Single-origin specialty beans, roasts, teas, and brewing essentials sourced from independent producers.',
    icon: Coffee,
    badge: 'Small Batch',
    fallbackImage: ETHIOPIAN_COFFEE_IMAGE
  },
  'traditional clothing': {
    amharic: 'ባህላዊ እና ዘመናዊ ልብሶች',
    description: 'Handwoven garments, embroidered shawls, occasion wear, and timeless woven apparel.',
    icon: Scissors,
    badge: 'Handwoven',
    fallbackImage: ETHIOPIAN_CLOTHING_IMAGE
  },
  'handicrafts': {
    amharic: 'የእጅ ጥበብ ውጤቶች',
    description: 'Handmade ceramics, woven baskets, carved wood pieces, and artisan studio goods.',
    icon: Sparkles,
    badge: 'Artisan Crafted',
    fallbackImage: ETHIOPIAN_HANDICRAFTS_IMAGE
  },
  'spices & food': {
    amharic: 'ቅመማ ቅመም እና ምግብ',
    description: 'Sun-dried spice blends, pantry staples, raw honey, and specialty culinary ingredients.',
    icon: Utensils,
    badge: 'Pantry & Fresh',
    fallbackImage: ETHIOPIAN_SPICES_IMAGE
  },
  'leather goods': {
    amharic: 'የቆዳ ውጤቶች',
    description: 'Full-grain leather bags, footwear, belts, journals, and everyday carry accessories.',
    icon: Package,
    badge: 'Full-Grain',
    fallbackImage: ETHIOPIAN_LEATHER_BAG_IMAGE
  },
  'musical instruments': {
    amharic: 'የሙዚቃ መሳሪያዎች',
    description: 'Acoustic folk and contemporary instruments crafted for studio, stage, and home play.',
    icon: Music,
    badge: 'Acoustic',
    fallbackImage: ETHIOPIAN_MUSIC_IMAGE
  },
  'art & paintings': {
    amharic: 'ስዕል እና ጥበብ',
    description: 'Original canvas paintings, fine art prints, and contemporary gallery works.',
    icon: Palette,
    badge: 'Original Art',
    fallbackImage: ETHIOPIAN_ART_IMAGE
  },
  'jewelry': {
    amharic: 'ጌጣጌጥ',
    description: 'Handcrafted silver, brass, beaded, and modern fine jewelry pieces for every occasion.',
    icon: Sparkles,
    badge: 'Curated Pieces',
    fallbackImage: ETHIOPIAN_JEWELRY_IMAGE
  },
  'home decor': {
    amharic: 'የቤት ማስጌጫዎች',
    description: 'Minimalist living accents, woven textiles, lighting, ceramics, and table centerpieces.',
    icon: Layers,
    badge: 'Modern Living',
    fallbackImage: ETHIOPIAN_DECOR_IMAGE
  },
  'textiles': {
    amharic: 'ጨርቃ ጨርቅ',
    description: 'Natural cotton throws, woven wraps, table linens, and studio-dyed fabrics.',
    icon: Scissors,
    badge: 'Natural Fibers',
    fallbackImage: ETHIOPIAN_CLOTHING_IMAGE
  },
  'electronics': {
    amharic: 'ኤሌክትሮኒክስ',
    description: 'Phones, laptops, audio gear, smart accessories, and everyday home electronics from verified sellers.',
    icon: Laptop,
    badge: 'Tech & Gadgets',
    fallbackImage: ELECTRONICS_IMAGE
  },
  'industrial & tools': {
    amharic: 'የኢንዱስትሪ መሳሪያዎች',
    description: 'Power tools, manufacturing hardware, workshop equipment, safety gear, and B2B industrial supplies.',
    icon: Package,
    badge: 'Pro & B2B',
    fallbackImage: INDUSTRIAL_TOOLS_IMAGE
  },
  'fashion': {
    amharic: 'ፋሽን እና አልባሳት',
    description: 'Contemporary clothing, footwear, everyday essentials, and seasonal apparel for every style.',
    icon: Scissors,
    badge: 'Everyday Style',
    fallbackImage: ETHIOPIAN_CLOTHING_IMAGE
  },
  'books': {
    amharic: 'መጽሐፍት እና የጽሕፈት መሳሪያ',
    description: 'Books, stationery, educational materials, and office supplies for work and study.',
    icon: BookOpen,
    badge: 'Books & Office',
    fallbackImage: ''
  },
  'sports': {
    amharic: 'ስፖርት እና የአካል ብቃት',
    description: 'Fitness equipment, activewear, outdoor gear, and everyday sporting goods.',
    icon: Dumbbell,
    badge: 'Active & Outdoor',
    fallbackImage: ''
  }
}

export default function Categories() {
  const { t, language } = useLanguage()
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({})
  const [featuredProducts, setFeaturedProducts] = useState<Record<string, Product[]>>({})
  const [totalAvailableProducts, setTotalAvailableProducts] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadCategoriesData = async () => {
      try {
        const [catsRes, prodsRes] = await Promise.all([
          supabase.from('categories').select('*').order('name', { ascending: true }),
          supabase.from('products').select('*, category:categories(*)').gt('stock', 0).order('created_at', { ascending: false })
        ])

        const loadedCats = (catsRes.data || []) as Category[]
        const products = (prodsRes.data || []) as Product[]

        const counts: Record<string, number> = {}
        const grouped: Record<string, Product[]> = {}

        for (const p of products) {
          const catId = p.category_id || ''
          const catName = p.category?.name?.toLowerCase() || ''

          if (catId) counts[catId] = (counts[catId] || 0) + 1
          if (catName) counts[catName] = (counts[catName] || 0) + 1

          const groupKey = catId || catName
          if (groupKey) {
            if (!grouped[groupKey]) grouped[groupKey] = []
            if (grouped[groupKey].length < 3) grouped[groupKey].push(p)
          }
        }

        setCategories(loadedCats)
        setCategoryCounts(counts)
        setFeaturedProducts(grouped)
        setTotalAvailableProducts(products.length)
      } catch (err) {
        console.error('Categories page fetch error:', err)
      } finally {
        setLoading(false)
      }
    }

    loadCategoriesData()
  }, [])

  const getCategoryMeta = (cat: Category): CategoryCardMeta => {
    const key = cat.name.toLowerCase()
    const matchedKey = Object.keys(PRESET_METAS).find(k => key.includes(k) || k.includes(key))
    if (matchedKey && PRESET_METAS[matchedKey]) {
      return PRESET_METAS[matchedKey]
    }
    return {
      amharic: '',
      description: cat.description || `Explore ${cat.name} products from verified local and international sellers.`,
      icon: Layers,
      badge: 'Collection',
      fallbackImage: cat.image_url || ''
    }
  }

  return (
    <div style={{ background: 'var(--bg-main)', minHeight: '100vh', paddingBottom: '4rem' }}>
      <SEO
        title="All Categories — Shop Every Collection | MudayHub"
        description="Explore all MudayHub Marketplace categories across everyday essentials, electronics, fashion, home goods, food, and artisan crafts."
        canonical="/categories"
      />
      {/* Category Directory Hero Banner */}
      <div style={{
        background: "linear-gradient(120deg, rgba(20, 17, 14, 0.78) 0%, rgba(20, 17, 14, 0.5) 100%), url('/images/hero-electronics.jpg') center / cover no-repeat",
        color: '#FAF7F2',
        padding: '4.25rem 0 3.75rem',
        marginBottom: '2.75rem'
      }}>
        <div className="container" style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'rgba(255,255,255,0.14)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(255,255,255,0.22)',
            padding: '0.35rem 0.9rem',
            borderRadius: '999px',
            fontSize: '0.78rem',
            fontWeight: 700,
            marginBottom: '1.1rem',
            letterSpacing: '0.06em'
          }}>
            <Layers size={15} />
            <span>MUDAYHUB MARKETPLACE</span>
          </div>
          <h1 style={{ fontSize: 'clamp(2rem, 4.5vw, 3.1rem)', fontWeight: 500, letterSpacing: '-0.03em', color: '#FAF7F2', marginBottom: '0.75rem', lineHeight: 1.1 }}>
            {t('browseCategories')}
          </h1>
          <p style={{ fontSize: '1.05rem', opacity: 0.9, lineHeight: 1.55, color: 'rgba(250, 247, 242, 0.88)' }}>
            {t('categorySubtitle')}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem' }}>
              <ShieldCheck size={18} color="var(--brand-sand, #D4D4D8)" /> {t('verifiedVendors')}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem' }}>
              <Truck size={18} color="var(--brand-sand, #D4D4D8)" /> {t('fastDelivery')}
            </span>
          </div>
        </div>
      </div>

      <div className="container">
        {loading ? (
          <div style={{ padding: '3rem 0', textAlign: 'center' }}>
            <div className="skeleton" style={{ height: '280px', borderRadius: 'var(--radius-lg)' }} />
          </div>
        ) : (
          /* Category Visual Showcase Cards */
          <div className="categories-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
            gap: '1.5rem',
            marginBottom: '3.5rem'
          }}>
            {categories.map(cat => {
              const meta = getCategoryMeta(cat)
              const IconComponent = meta.icon
              const itemCount = categoryCounts[cat.id] || categoryCounts[cat.name.toLowerCase()] || 0
              const previews = featuredProducts[cat.id] || featuredProducts[cat.name.toLowerCase()] || []

              return (
                <div
                  key={cat.id}
                  style={{
                    background: 'var(--bg-card)',
                    borderRadius: 'var(--radius-lg)',
                    overflow: 'hidden',
                    border: '1px solid var(--border-light)',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                  }}
                >
                  {/* Visual Header Image */}
                  <div style={{ position: 'relative', height: '180px', overflow: 'hidden' }}>
                    <ImageWithFallback
                      src={resolveMarketplaceImageUrl(cat.image_url || previews[0]?.image_url || meta.fallbackImage, cat.name)}
                      alt={cat.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      width={500}
                    />
                    <div style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      background: 'rgba(0,0,0,0.7)',
                      backdropFilter: 'blur(4px)',
                      color: 'white',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      fontWeight: 700
                    }}>
                      {meta.badge}
                    </div>
                    <div style={{
                      position: 'absolute',
                      bottom: '12px',
                      left: '12px',
                      background: 'var(--bg-card)',
                      color: 'var(--brand-primary)',
                      borderRadius: '10px',
                      padding: '8px',
                      display: 'flex',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
                    }}>
                      <IconComponent size={22} />
                    </div>
                  </div>

                  {/* Content */}
                  <div style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.25rem' }}>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        {language === 'am' && meta.amharic ? meta.amharic : translateCategoryName(cat.name, language)}
                      </h3>
                      {meta.amharic && (
                        <span style={{ fontSize: '0.8125rem', color: 'var(--brand-primary)', fontWeight: 600 }}>
                          {language === 'am' ? cat.name : meta.amharic}
                        </span>
                      )}
                    </div>

                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.5, marginBottom: '1.25rem', flex: 1 }}>
                      {cat.description && !/ethiopian/i.test(cat.description) ? cat.description : meta.description}
                    </p>

                    {/* Quick Product Snippet Pills */}
                    {previews.length > 0 && (
                      <div style={{ marginBottom: '1.25rem' }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                          Top Items:
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                          {previews.map(p => (
                            <Link
                              key={p.id}
                              to={`/product/${p.id}`}
                              style={{
                                fontSize: '0.75rem',
                                background: 'var(--surface-tertiary)',
                                color: 'var(--text-main)',
                                padding: '3px 8px',
                                borderRadius: '4px',
                                textDecoration: 'none',
                                whiteSpace: 'nowrap',
                                maxWidth: '180px',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                border: '1px solid var(--border-light)'
                              }}
                            >
                              {p.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Bottom Action */}
                    <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                        {itemCount > 0 ? `${itemCount} products available` : 'Browse collection'}
                      </span>
                      <Link
                        to={getCategoryPath(cat.name)}
                        className="btn-primary"
                        style={{
                          padding: '0.5rem 1rem',
                          fontSize: '0.875rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          textDecoration: 'none'
                        }}
                      >
                        <span>{t('shopNow')}</span>
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Quick jump to all products */}
        <div style={{
          textAlign: 'center',
          background: 'var(--bg-card)',
          padding: '2.5rem 2rem',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-light)',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-main)' }}>
            Looking for something specific?
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', maxWidth: '500px', margin: '0 auto 1.5rem' }}>
            View our complete catalog with advanced filters, price sorting, and customer ratings.
          </p>
          <Link
            to="/products"
            className="btn-primary"
            style={{ padding: '0.75rem 2rem', fontWeight: 700, fontSize: '0.95rem', textDecoration: 'none', display: 'inline-block' }}
          >
            {t('browseProducts')} {totalAvailableProducts > 0 ? `(${totalAvailableProducts} items)` : ''}
          </Link>
        </div>
      </div>
    </div>
  )
}
