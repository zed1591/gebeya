import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Coffee, Sparkles, Utensils, Scissors, Package, ArrowRight, ShieldCheck, Truck, Layers } from 'lucide-react'
import { supabase } from '../lib/supabase'
import ImageWithFallback from '../components/ImageWithFallback'
import type { Product } from '../types/database'

interface CategoryCardInfo {
  slug: string
  name: string
  amharic: string
  description: string
  icon: typeof Coffee
  badge: string
  fallbackImage: string
}

const CATEGORY_CARDS: CategoryCardInfo[] = [
  {
    slug: 'coffee',
    name: 'Ethiopian Coffee',
    amharic: 'የኢትዮጵያ ቡና',
    description: 'Single-origin Yirgacheffe, Sidama, Harar, and Guji specialty beans roasted to perfection.',
    icon: Coffee,
    badge: 'World Famous',
    fallbackImage: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&auto=format&fit=crop&q=80'
  },
  {
    slug: 'traditional clothing',
    name: 'Traditional Clothing',
    amharic: 'የሀበሻ ልብስ',
    description: 'Handwoven Shemma, authentic Habesha Kemis, Tibeb shawls, and cultural festival attire.',
    icon: Scissors,
    badge: 'Handmade Shemma',
    fallbackImage: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&auto=format&fit=crop&q=80'
  },
  {
    slug: 'handicrafts',
    name: 'Handicrafts & Art',
    amharic: 'የእጅ ጥበብ እና ቅርሶች',
    description: 'Authentic clay Jebena, woven Mesob baskets, hand-carved wooden crafts, and orthodox crosses.',
    icon: Sparkles,
    badge: 'Artisan Crafted',
    fallbackImage: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=800&auto=format&fit=crop&q=80'
  },
  {
    slug: 'spices & food',
    name: 'Spices & Gourmet Food',
    amharic: 'ቅመማ ቅመም እና ማር',
    description: 'Pure sun-dried Berbere, Mitmita, Korarima, and raw highland organic white honey.',
    icon: Utensils,
    badge: '100% Organic',
    fallbackImage: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=800&auto=format&fit=crop&q=80'
  },
  {
    slug: 'leather goods',
    name: 'Leather Goods',
    amharic: 'የቆዳ ውጤቶች',
    description: 'Premium Ethiopian highland leather shoes, artisan bags, belts, and luxury wallets.',
    icon: Package,
    badge: 'Highland Leather',
    fallbackImage: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&auto=format&fit=crop&q=80'
  }
]

export default function Categories() {
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({})
  const [featuredProducts, setFeaturedProducts] = useState<Record<string, Product[]>>({})

  useEffect(() => {
    const loadCategoriesData = async () => {
      const { data: products } = await supabase
        .from('products')
        .select('*, category:categories(*)')
        .gt('stock', 0)
        .order('created_at', { ascending: false })

      if (products) {
        const counts: Record<string, number> = {}
        const grouped: Record<string, Product[]> = {}

        for (const p of products) {
          const catName = p.category?.name?.toLowerCase() || ''
          const matchedCard = CATEGORY_CARDS.find(c => catName.includes(c.slug.toLowerCase()) || c.slug.toLowerCase().includes(catName))
          const key = matchedCard ? matchedCard.slug : (p.category?.name || 'other')

          counts[key] = (counts[key] || 0) + 1
          if (!grouped[key]) grouped[key] = []
          if (grouped[key].length < 3) grouped[key].push(p)
        }

        setCategoryCounts(counts)
        setFeaturedProducts(grouped)
      }
    }

    loadCategoriesData()
  }, [])

  return (
    <div style={{ background: 'var(--surface-secondary)', minHeight: '100vh', paddingBottom: '4rem' }}>
      {/* Category Directory Hero Banner */}
      <div style={{
        background: 'linear-gradient(135deg, var(--brand-primary) 0%, #064e3b 100%)',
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
        {/* Category Visual Showcase Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.75rem',
          marginBottom: '3.5rem'
        }}>
          {CATEGORY_CARDS.map(card => {
            const IconComponent = card.icon
            const itemCount = categoryCounts[card.slug] || 0
            const previewProducts = featuredProducts[card.slug] || []

            return (
              <div
                key={card.slug}
                style={{
                  background: 'white',
                  borderRadius: 'var(--radius-lg)',
                  overflow: 'hidden',
                  border: '1px solid var(--gray-200)',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                }}
              >
                {/* Visual Header Image */}
                <div style={{ position: 'relative', height: '180px', overflow: 'hidden' }}>
                  <ImageWithFallback
                    src={previewProducts[0]?.image_url || card.fallbackImage}
                    alt={card.name}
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
                    {card.badge}
                  </div>
                  <div style={{
                    position: 'absolute',
                    bottom: '12px',
                    left: '12px',
                    background: 'white',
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
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--gray-900)' }}>
                      {card.name}
                    </h3>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--brand-primary)', fontWeight: 600 }}>
                      {card.amharic}
                    </span>
                  </div>

                  <p style={{ color: 'var(--gray-600)', fontSize: '0.875rem', lineHeight: 1.5, marginBottom: '1.25rem', flex: 1 }}>
                    {card.description}
                  </p>

                  {/* Quick Product Snippet Pills */}
                  {previewProducts.length > 0 && (
                    <div style={{ marginBottom: '1.25rem' }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--gray-400)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                        Top Items:
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                        {previewProducts.map(p => (
                          <Link
                            key={p.id}
                            to={`/product/${p.id}`}
                            style={{
                              fontSize: '0.75rem',
                              background: 'var(--gray-100)',
                              color: 'var(--gray-800)',
                              padding: '3px 8px',
                              borderRadius: '4px',
                              textDecoration: 'none',
                              whiteSpace: 'nowrap',
                              maxWidth: '180px',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            {p.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Bottom Action */}
                  <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', fontWeight: 500 }}>
                      {itemCount > 0 ? `${itemCount} products available` : 'Browse collection'}
                    </span>
                    <Link
                      to={`/categories/${encodeURIComponent(card.slug)}`}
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
                      <span>Shop Now</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Quick jump to all products */}
        <div style={{
          textAlign: 'center',
          background: 'white',
          padding: '2.5rem 2rem',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--gray-200)',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.5rem' }}>
            Looking for something specific?
          </h2>
          <p style={{ color: 'var(--gray-600)', marginBottom: '1.5rem', maxWidth: '500px', margin: '0 auto 1.5rem' }}>
            View our complete catalog with advanced filters, price sorting, and customer ratings.
          </p>
          <Link
            to="/products"
            className="btn-primary"
            style={{ padding: '0.75rem 2rem', fontWeight: 700, fontSize: '0.95rem', textDecoration: 'none' }}
          >
            Browse All Products ({Object.values(categoryCounts).reduce((a, b) => a + b, 0)} items)
          </Link>
        </div>
      </div>
    </div>
  )
}
