import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { TrendingUp, RefreshCw } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import { useCurrency } from '../lib/currency'
import { translateCategoryName } from '../lib/i18n'
import { useProductRatings } from '../hooks/useProductRatings'
import StarRating from '../components/StarRating'
import ImageWithFallback from '../components/ImageWithFallback'
import SEO from '../components/SEO'
import type { Product, Category } from '../types/database'

interface BestsellerProduct extends Product {
  total_sold: number
}

export default function Bestsellers() {
  const { t, language } = useLanguage()
  const { formatPrice } = useCurrency()
  const [products, setProducts] = useState<BestsellerProduct[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState('')

  const productIds = useMemo(() => products.map(p => p.id), [products])
  const { ratings } = useProductRatings(productIds)
  const getRating = useCallback((id: string) => ratings?.get(id), [ratings])

  const fetchData = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const [categoriesRes, productsRes] = await Promise.all([
        supabase.from('categories').select('*'),
        supabase
          .from('order_items')
          .select('product_id, quantity, product:products(*, category:categories(*))')
      ])

      if (productsRes.error) throw new Error(productsRes.error.message)
      if (categoriesRes.error) throw new Error(categoriesRes.error.message)

      if (categoriesRes.data) setCategories(categoriesRes.data)
      if (productsRes.data) {
        const salesMap: Record<string, { product: Product; total_sold: number }> = {}

        for (const item of productsRes.data) {
          const product = (item as any).product
          if (!product) continue

          if (!salesMap[product.id]) {
            salesMap[product.id] = { product, total_sold: 0 }
          }
          salesMap[product.id].total_sold += item.quantity || 0
        }

        const sortedProducts = Object.values(salesMap)
          .sort((a, b) => b.total_sold - a.total_sold)
          .slice(0, 20)
          .map(item => ({ ...item.product, total_sold: item.total_sold }))

        setProducts(sortedProducts as BestsellerProduct[])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const filteredProducts = selectedCategory
    ? products.filter(p => p.category?.name.toLowerCase() === selectedCategory.toLowerCase())
    : products

  return (
    <div className="page-shell">
      <SEO
        title="Bestselling Ethiopian Products | MudayHub | ሙዳይ ሀብ"
        description="Discover the top-rated and bestselling Ethiopian products on MudayHub. Authentic specialty coffee, traditional Habesha dresses, spices, and handmade crafts."
        canonical="/bestsellers"
      />
      <div className="topbar">
        <div className="container topbar">
          <div>
             <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
               <TrendingUp size={28} color="var(--brand-accent)" />
               {t('bestsellers')}
             </h1>
             <p style={{ color: 'var(--gray-600)', margin: '0.5rem 0 0' }}>
               {t('topSellingEthiopian')}
             </p>
          </div>
        </div>
      </div>

      <div className="container" style={{ marginTop: '2rem' }}>
        <div style={{ marginBottom: '2rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
           <label style={{ fontWeight: 600, color: 'var(--gray-700)' }}>{t('categoryLabel')}</label>
           <select
             value={selectedCategory}
             onChange={e => setSelectedCategory(e.target.value)}
            style={{
              padding: '0.5rem 1rem',
              border: '1px solid var(--gray-300)',
              borderRadius: 'var(--radius-md)',
              background: 'white',
              fontSize: '0.9375rem',
              outline: 'none'
            }}
          >
             <option value="">{t('allCategories')}</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.name}>{translateCategoryName(cat.name, language)}</option>
            ))}
          </select>
        </div>

          {error && (
            <div className="error-banner" style={{ marginBottom: '1.5rem' }}>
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
          )}

          {loading ? (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {[...Array(6)].map((_, idx) => <div key={idx} className="product-row skeleton" />)}
            </div>
          ) : filteredProducts.length === 0 ? (
             <div className="empty-state">
               <TrendingUp size={48} color="var(--gray-400)" />
               <h2>{t('noBestsellersYet')}</h2>
               <p>{t('startOrdering')}</p>
               <Link to="/products"><button className="btn-primary">{t('browseProductsLabel')}</button></Link>
             </div>
          ) : (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {filteredProducts.map((product, index) => {
                const rating = getRating(product.id)
                return (
                <Link
                  key={product.id}
                  to={`/product/${product.id}`}
                  className="product-row"
                  style={{ position: 'relative' }}
                >
                <div style={{
                  position: 'absolute',
                  top: '-8px',
                  left: '-8px',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: index < 3 ? 'var(--brand-accent)' : 'var(--gray-400)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.875rem',
                  zIndex: 2,
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}>
                  {index + 1}
                </div>
                <div className="product-row__image">
                  <ImageWithFallback src={product.image_url} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} width={240} />
                </div>
                <div className="product-row__body">
                   <span className="eyebrow">{product.category?.name || t('localPick')}</span>
                  {rating && rating.count > 0 && (
                    <div className="product-rating" style={{ margin: '0.25rem 0' }}>
                      <StarRating rating={rating.avg} count={rating.count} size={14} />
                    </div>
                  )}
                  <h2>{product.name}</h2>
                   <p>{product.description || t('freshProduct')}</p>
                  <div className="product-row__meta">
                    <span>{formatPrice(product.price)}</span>
                    <span style={{ color: 'var(--brand-accent)', fontWeight: 700 }}>
                      {product.total_sold} sold
                    </span>
                  </div>
                </div>
                <div className="product-row__action" style={{ background: 'var(--brand-accent)', color: 'white' }}>
                  #{index + 1}
                </div>
                </Link>
            )})}
            </div>
          )}
      </div>
    </div>
  )
}
