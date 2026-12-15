import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Coffee, Sparkles, Utensils, Scissors, Package, ArrowRight, ShieldCheck, Truck, Layers, Music, Palette } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import { translateCategoryName } from '../lib/i18n'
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
    amharic: 'የኢትዮጵያ ቡና',
    description: 'Single-origin Yirgacheffe, Sidama, Harar, and Guji specialty beans roasted to perfection.',
    icon: Coffee,
    badge: 'World Famous',
    fallbackImage: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&auto=format&fit=crop&q=80'
  },
  'traditional clothing': {
    amharic: 'የሀበሻ ልብስ',
    description: 'Handwoven Shemma, authentic Habesha Kemis, Tibeb shawls, and cultural festival attire.',
    icon: Scissors,
    badge: 'Handmade Shemma',
    fallbackImage: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&auto=format&fit=crop&q=80'
  },
  'handicrafts': {
    amharic: 'የእጅ ጥበብ እና ቅርሶች',
    description: 'Authentic clay Jebena, woven Mesob baskets, hand-carved wooden crafts, and orthodox crosses.',
    icon: Sparkles,
    badge: 'Artisan Crafted',
    fallbackImage: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=800&auto=format&fit=crop&q=80'
  },
  'spices & food': {
    amharic: 'ቅመማ ቅመም እና ማር',
    description: 'Pure sun-dried Berbere, Mitmita, Korarima, and raw highland organic white honey.',
    icon: Utensils,
    badge: '100% Organic',
    fallbackImage: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=800&auto=format&fit=crop&q=80'
  },
  'leather goods': {
    amharic: 'የቆዳ ውጤቶች',
    description: 'Premium Ethiopian highland leather shoes, artisan bags, belts, and luxury wallets.',
    icon: Package,
    badge: 'Highland Leather',
    fallbackImage: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&auto=format&fit=crop&q=80'
  },
  'musical instruments': {
    amharic: 'የሙዚቃ መሳሪያዎች',
    description: 'Traditional Ethiopian musical instruments including Krar, Masinqo, and festive Kebero drums.',
    icon: Music,
    badge: 'Acoustic Folk',
    fallbackImage: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=800&auto=format&fit=crop&q=80'
  },
  'art & paintings': {
    amharic: 'ስዕል እና ቅርጻ ቅርጽ',
    description: 'Contemporary and traditional Ethiopian art, illuminated parchment, and vibrant canvas paintings.',
    icon: Palette,
    badge: 'Sacred Art',
    fallbackImage: 'https://images.unsplash.com/photo-1579783902614-a3fec3937b99?w=800&auto=format&fit=crop&q=80'
  },
  'jewelry': {
    amharic: 'ጌጣጌጥ እና መስቀሎች',
    description: 'Traditional Ethiopian jewelry, handcrafted Axumite crosses, and vintage brass ornaments.',
    icon: Sparkles,
    badge: 'Axumite Heritage',
    fallbackImage: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=800&auto=format&fit=crop&q=80'
  },
  'home decor': {
    amharic: 'የቤት ማስጌጫዎች',
    description: 'Ethiopian-inspired living room decor, artisan woven mats, and cultural table centerpieces.',
    icon: Layers,
    badge: 'Authentic Living',
    fallbackImage: 'https://images.unsplash.com/photo-1584100935957-c19342f1368c?w=800&auto=format&fit=crop&q=80'
  },
  'textiles': {
    amharic: 'የጥበብ ጨርቆች',
    description: 'Handwoven Ethiopian textiles, pure cotton Gabi blankets, Netela wraps, and festive fabrics.',
    icon: Scissors,
    badge: 'Pure Cotton',
    fallbackImage: 'https://images.unsplash.com/photo-1558171813-4c088b5d3ac7?w=800&auto=format&fit=crop&q=80'
  }
}

export default function Categories() {
  const { t, language } = useLanguage()
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({})
  const [featuredProducts, setFeaturedProducts] = useState<Record<string, Product[]>>({})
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
      amharic: 'የተመረጠ ምርት',
      description: cat.description || `Authentic Ethiopian ${cat.name} handcrafted with pride.`,
      icon: Layers,
      badge: 'Ethiopian Original',
      fallbackImage: cat.image_url || 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=800'
    }
  }

  const totalProducts = Object.values(categoryCounts).reduce((a, b) => a + b, 0)

  return (
    <div style={{ background: 'var(--surface-secondary)', minHeight: '100vh', paddingBottom: '4rem' }}>
      <SEO
        title="All Categories — Authentic Ethiopian Collections | MudayHub"
        description="Explore MudayHub Marketplace categories, including Ethiopian coffee, traditional clothing, handicrafts, spices, leather goods, and jewelry. Payment options are shown at checkout."
        canonical="/categories"
      />
      {/* Category Directory Hero Banner */}
      <div style={{
        background: 'linear-gradient(135deg, var(--brand-terracotta) 0%, var(--brand-primary) 100%)',
        color: 'white',
        padding: '3.5rem 0 3rem',
        marginBottom: '2.5rem'
      }}>
        <div className="container" style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'rgba(255,255,255,0.15)',
            padding: '0.35rem 0.85rem',
            borderRadius: '999px',
            fontSize: '0.85rem',
            fontWeight: 700,
            marginBottom: '1rem',
            letterSpacing: '0.5px'
          }}>
            <Layers size={16} />
            <span>AUTHENTIC ETHIOPIAN MARKETPLACE</span>
          </div>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, color: 'white', marginBottom: '0.75rem', lineHeight: 1.2 }}>
            Explore Ethiopian Categories
          </h1>
          <p style={{ fontSize: '1.1rem', opacity: 0.9, lineHeight: 1.5, color: '#e5e7eb' }}>
            From single-origin specialty coffee to handwoven Shemma and artisan pottery, browse curated collections direct from Ethiopia's top makers and roasters.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem' }}>
              <ShieldCheck size={18} color="var(--brand-accent)" /> 100% Authentic Origins
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem' }}>
              <Truck size={18} color="var(--brand-accent)" /> Fast Addis & Worldwide Dispatch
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
                      src={cat.image_url || previews[0]?.image_url || meta.fallbackImage}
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
                        {language === 'am' ? meta.amharic : (language === 'om' ? translateCategoryName(cat.name, 'om') : cat.name)}
                      </h3>
                      <span style={{ fontSize: '0.8125rem', color: 'var(--brand-primary)', fontWeight: 600 }}>
                        {language === 'am' ? cat.name : meta.amharic}
                      </span>
                    </div>

                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.5, marginBottom: '1.25rem', flex: 1 }}>
                      {cat.description || meta.description}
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
                        to={`/categories/${encodeURIComponent(cat.name.toLowerCase())}`}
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
            Browse All Products {totalProducts > 0 ? `(${totalProducts} items)` : ''}
          </Link>
        </div>
      </div>
    </div>
  )
}
