import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { TrendingUp, RefreshCw } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import { translateCategoryName } from '../lib/i18n'
import { useProductRatings } from '../hooks/useProductRatings'
import ProductCard from '../components/ProductCard'
import SEO from '../components/SEO'
import type { Product, Category } from '../types/database'

interface BestsellerProduct extends Product {
  total_sold: number
}

export default function Bestsellers() {
  const { t, language } = useLanguage()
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
          .select('product_id, quantity, product:products(*, category:categories(*), vendor:vendors(shop_name, shop_slug))')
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

        if (sortedProducts.length > 0) {
          setProducts(sortedProducts as BestsellerProduct[])
        } else {
          // Graceful merchandising fallback when no completed orders exist yet (never fabricates sold counts)
          const { data: featuredData } = await supabase
            .from('products')
            .select('*, category:categories(*), vendor:vendors(shop_name, shop_slug)')
            .gt('stock', 0)
            .order('compare_at_price', { ascending: false, nullsFirst: false })
            .order('created_at', { ascending: false })
            .limit(12)
          setProducts(((featuredData as Product[]) || []).map(p => ({ ...p, total_sold: 0 })))
        }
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
        title="Bestselling Products | MudayHub | ሙዳይ ሀብ"
        description="Discover top-rated and bestselling products across every category on MudayHub Marketplace."
        canonical="/bestsellers"
      />
      <div className="topbar">
        <div className="container">
          <div>
             <h1 style={{ fontSize: 'clamp(1.5rem, 2.6vw, 2rem)', fontWeight: 500, letterSpacing: '-0.025em', margin: 0, display: 'flex', alignItems: 'center', gap: '0.55rem', color: 'var(--text-main)' }}>
               <TrendingUp size={24} color="var(--brand-primary)" />
               {t('bestsellers')}
             </h1>
             <p style={{ color: 'var(--text-muted)', margin: '0.35rem 0 0', fontSize: '0.92rem' }}>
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
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-card)',
              color: 'var(--text-main)',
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
            <div className="product-grid">
              {[...Array(6)].map((_, idx) => <div key={idx} className="product-card skeleton" style={{ minHeight: '320px' }} />)}
            </div>
          ) : filteredProducts.length === 0 ? (
             <div className="empty-state">
               <TrendingUp size={48} color="var(--gray-400)" />
               <h2>{t('noBestsellersYet')}</h2>
               <p>{t('startOrdering')}</p>
               <Link to="/products"><button className="btn-primary">{t('browseProductsLabel')}</button></Link>
             </div>
          ) : (
            <div className="product-grid">
              {filteredProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  rating={getRating(product.id)}
                  badgeText={product.total_sold > 0 ? `#${index + 1} · ${product.total_sold} sold` : 'Featured Pick'}
                />
              ))}
            </div>
          )}
      </div>
    </div>
  )
}
