import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link, useSearchParams, useParams } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { formatPrice } from '../lib/utils'
import type { Product, Category } from '../types/database'

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'name'

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { category: categoryParam } = useParams<{ category?: string }>()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [selectedCategory, setSelectedCategory] = useState(categoryParam || searchParams.get('category') || '')
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  const [refreshKey, setRefreshKey] = useState(0)

  const debouncedSearch = useMemo(() => {
    return search
  }, [search])

  useEffect(() => {
    const fetchCategories = async () => {
      const { data, error } = await supabase.from('categories').select('*')
      if (!error && data) setCategories(data)
    }
    fetchCategories()
  }, [])

  const fetchProducts = useCallback(async () => {
    setError(null)
    setLoading(true)
    let query = supabase.from('products').select('*, category:categories(*)').gt('stock', 0)

    if (debouncedSearch) query = query.ilike('name', `%${debouncedSearch}%`)

    if (selectedCategory) {
      const category = categories.find(c => c.name.toLowerCase() === selectedCategory.toLowerCase())
      if (category) query = query.eq('category_id', category.id)
    }

    switch (sortBy) {
      case 'price_asc': query = query.order('price', { ascending: true }); break
      case 'price_desc': query = query.order('price', { ascending: false }); break
      case 'name': query = query.order('name', { ascending: true }); break
      default: query = query.order('created_at', { ascending: false })
    }

    const { data, error: fetchError } = await query
    if (fetchError) {
      setError(fetchError.message)
    } else if (data) {
      setProducts(data as Product[])
    }
    setLoading(false)
  }, [debouncedSearch, selectedCategory, categories, sortBy])

  useEffect(() => {
    if (categories.length > 0 || !selectedCategory) fetchProducts()
  }, [debouncedSearch, selectedCategory, categories, sortBy, fetchProducts, refreshKey])

  const clearFilters = () => {
    setSearch('')
    setSelectedCategory('')
    setSearchParams(new URLSearchParams())
  }

  let titleText = 'All Products'
  if (search) titleText = `Results for "${search}"`
  else if (selectedCategory) titleText = selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1)

  return (
    <div className="page-shell">
      <div className="topbar">
        <div className="container topbar">
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>
              {titleText}
            </h1>
            <p style={{ color: 'var(--gray-600)', margin: '0.5rem 0 0' }}>{products.length} items available</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--gray-50)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-200)' }}>
              <label htmlFor="sort" style={{ fontSize: '0.875rem', color: 'var(--gray-700)', fontWeight: 600 }}>Sort:</label>
              <select id="sort" value={sortBy} onChange={e => setSortBy(e.target.value as SortOption)} style={{ border: 'none', background: 'transparent', outline: 'none', fontWeight: 600, cursor: 'pointer' }}>
                <option value="newest">Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name">Alphabetical</option>
              </select>
            </div>
            {(search || selectedCategory) && (
              <button onClick={clearFilters} className="btn-secondary" style={{ padding: '0.65rem 1.1rem' }}>Reset filters</button>
            )}
          </div>
        </div>
      </div>

      <div className="container" style={{ marginTop: '2rem' }}>
        {error && (
          <div className="error-banner">
            <RefreshCw size={18} />
            <span>{error}</span>
            <button
              onClick={() => setRefreshKey(k => k + 1)}
              className="btn-primary"
              style={{ padding: '0.375rem 0.875rem', fontSize: '0.8125rem' }}
            >
              Retry
            </button>
          </div>
        )}
        <div className="shop-grid">
          <aside className="filters-sidebar">
            <div className="filter-panel">
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.75rem' }}>Delivery</h3>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', cursor: 'pointer' }}>
                  <input type="checkbox" defaultChecked style={{ accentColor: 'var(--brand-primary)' }} />
                  Free delivery across Ethiopia
                </label>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <h3 style={{ fontWeight: 700, fontSize: '0.95rem' }}>Department</h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <button onClick={() => setSelectedCategory('')} className={selectedCategory ? '' : 'active-filter'}>All departments</button>
                  {categories.map(category => (
                    <button key={category.id} onClick={() => setSelectedCategory(category.name.toLowerCase())} className={selectedCategory === category.name.toLowerCase() ? 'active-filter' : ''}>
                      {category.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          <main className="product-list">
            {loading ? (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {[...Array(6)].map((_, idx) => <div key={idx} className="product-row skeleton" />)}
              </div>
            ) : products.length === 0 ? (
              <div className="empty-state">
                <h2>No products found</h2>
                <p>Try a different keyword or browse another category.</p>
                <button onClick={clearFilters} className="btn-primary">Clear search</button>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {products.map(product => (
                  <Link key={product.id} to={`/product/${product.id}`} className="product-row">
                    <div className="product-row__image" style={{
                      backgroundImage: product.image_url ? `url(${product.image_url})` : 'none',
                      backgroundColor: product.image_url ? undefined : 'var(--surface-tertiary)'
                    }} />
                    <div className="product-row__body">
                      <span className="eyebrow">{product.category?.name || 'Local pick'}</span>
                      <h2>{product.name}</h2>
                      <p>{product.description || 'Fresh product from our marketplace.'}</p>
                      <div className="product-row__meta">
                        <span>{formatPrice(product.price)}</span>
                        <span>{product.stock > 10 ? 'In stock' : `Only ${product.stock} left`}</span>
                      </div>
                    </div>
                    <div className="product-row__action">View</div>
                  </Link>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
