import { useState, useEffect } from 'react'
import { Link, useSearchParams, useParams } from 'react-router-dom'
import { Search, X, Grid, List, Star, ChevronDown, Check, Truck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import type { Product, Category } from '../types/database'

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'name'

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { category: categoryParam } = useParams<{ category?: string }>()
  const { t } = useLanguage()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [selectedCategory, setSelectedCategory] = useState(categoryParam || searchParams.get('category') || '')
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  useEffect(() => {
    const fetchCategories = async () => {
      const { data } = await supabase.from('categories').select('*')
      if (data) setCategories(data)
    }
    fetchCategories()
  }, [])

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true)
      let query = supabase.from('products').select('*, category:categories(*)')

      if (search) query = query.ilike('name', `%${search}%`)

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

      const { data } = await query
      if (data) setProducts(data as Product[])
      setLoading(false)
    }

    if (categories.length > 0 || !selectedCategory) fetchProducts()
  }, [search, selectedCategory, categories, sortBy])

  const clearFilters = () => {
    setSearch('')
    setSelectedCategory('')
    setSearchParams(new URLSearchParams())
  }

  const formatPrice = (price: number) => new Intl.NumberFormat('en-ET', { maximumFractionDigits: 0 }).format(price)

  return (
    <div style={{ padding: '0 0 4rem', background: 'var(--surface-secondary)', minHeight: '100vh' }}>
      
      {/* Top Search & Filter Bar */}
      <div style={{ background: 'white', borderBottom: '1px solid var(--gray-200)', padding: '1rem 0', position: 'sticky', top: 'var(--header-height)', zIndex: 40, boxShadow: 'var(--shadow-sm)' }}>
        <div className="container" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>
              {search ? `Results for "${search}"` : selectedCategory ? `${selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1)}` : 'All Products'}
            </h1>
            <span style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>{products.length} results</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--gray-50)', padding: '0.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-200)' }}>
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--gray-600)', paddingLeft: '0.5rem' }}>Sort by:</span>
              <select value={sortBy} onChange={e => setSortBy(e.target.value as SortOption)} style={{ padding: '0.375rem 1.5rem 0.375rem 0.5rem', background: 'transparent', border: 'none', outline: 'none', fontWeight: 600, cursor: 'pointer' }}>
                <option value="newest">Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name">Alphabetical</option>
              </select>
            </div>

            <div style={{ display: 'flex', background: 'var(--gray-50)', padding: '2px', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-200)' }}>
              <button onClick={() => setViewMode('grid')} style={{ padding: '0.5rem', background: viewMode === 'grid' ? 'white' : 'transparent', color: viewMode === 'grid' ? 'var(--brand-primary)' : 'var(--gray-500)', borderRadius: 'var(--radius-sm)', boxShadow: viewMode === 'grid' ? 'var(--shadow-xs)' : 'none' }}>
                <Grid size={18} />
              </button>
              <button onClick={() => setViewMode('list')} style={{ padding: '0.5rem', background: viewMode === 'list' ? 'white' : 'transparent', color: viewMode === 'list' ? 'var(--brand-primary)' : 'var(--gray-500)', borderRadius: 'var(--radius-sm)', boxShadow: viewMode === 'list' ? 'var(--shadow-xs)' : 'none' }}>
                <List size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container" style={{ marginTop: '2rem' }}>
        <div style={{ display: 'flex', gap: '2rem' }}>
          
          {/* Left Sidebar Filters */}
          <aside style={{ width: '260px', flexShrink: 0 }} className="filters-sidebar">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', position: 'sticky', top: '160px' }}>
              
              {/* Delivery Filter */}
              <div>
                <h3 style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: '0.75rem' }}>Delivery & Services</h3>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
                  <input type="checkbox" defaultChecked style={{ accentColor: 'var(--brand-primary)' }} />
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Truck size={14} color="var(--brand-primary)" /> Free Delivery
                  </span>
                </label>
              </div>

              {/* Categories */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <h3 style={{ fontWeight: 700, fontSize: '0.9375rem' }}>Department</h3>
                  {(search || selectedCategory) && (
                    <button onClick={clearFilters} style={{ color: 'var(--brand-primary)', fontSize: '0.8125rem', fontWeight: 600 }}>Clear</button>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                  <button onClick={() => setSelectedCategory('')} style={{ textAlign: 'left', fontSize: '0.875rem', fontWeight: !selectedCategory ? 700 : 400, color: !selectedCategory ? 'var(--gray-900)' : 'var(--gray-700)' }}>
                    Any Department
                  </button>
                  {categories.map(category => (
                    <button key={category.id} onClick={() => setSelectedCategory(category.name.toLowerCase())} style={{ textAlign: 'left', fontSize: '0.875rem', paddingLeft: '0.5rem', fontWeight: selectedCategory === category.name.toLowerCase() ? 700 : 400, color: selectedCategory === category.name.toLowerCase() ? 'var(--brand-primary)' : 'var(--gray-600)' }}>
                      {category.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer Reviews */}
              <div>
                <h3 style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: '0.75rem' }}>Customer Reviews</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[4, 3, 2, 1].map(stars => (
                    <button key={stars} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer' }}>
                      <div style={{ display: 'flex' }}>
                        {[1, 2, 3, 4, 5].map(i => <Star key={i} size={16} fill={i <= stars ? '#f59e0b' : 'none'} color={i <= stars ? '#f59e0b' : 'var(--gray-300)'} />)}
                      </div>
                      <span style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>& Up</span>
                    </button>
                  ))}
                </div>
              </div>

            </div>
          </aside>

          {/* Main Content: Product Grid */}
          <div style={{ flex: 1 }}>
            {loading ? (
              <div style={{ display: 'grid', gridTemplateColumns: viewMode === 'grid' ? 'repeat(auto-fill, minmax(280px, 1fr))' : '1fr', gap: '1.5rem' }}>
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: viewMode === 'list' ? '200px' : '400px', borderRadius: 'var(--radius-lg)' }} />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div style={{ background: 'white', padding: '4rem 2rem', borderRadius: 'var(--radius-lg)', textAlign: 'center', border: '1px solid var(--gray-200)' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>No results found</h2>
                <p style={{ color: 'var(--gray-600)', marginBottom: '1.5rem' }}>Try adjusting your search or filters to find what you're looking for.</p>
                <button onClick={clearFilters} className="btn-primary">Clear all filters</button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: viewMode === 'grid' ? 'repeat(auto-fill, minmax(280px, 1fr))' : '1fr', gap: '1.5rem' }}>
                {products.map(product => {
                  const hasDiscount = product.compare_at_price && product.compare_at_price > product.price
                  const discountPercent = hasDiscount ? Math.round((1 - product.price / (product.compare_at_price || product.price)) * 100) : 0
                  const rating = (4.5 + Math.random() * 0.5).toFixed(1)
                  const reviews = Math.floor(20 + Math.random() * 200)

                  return (
                    <Link key={product.id} to={`/product/${product.id}`} className="product-card" style={{ display: viewMode === 'list' ? 'flex' : 'block' }}>
                      
                      {/* Image Area */}
                      <div style={{ position: 'relative', width: viewMode === 'list' ? '240px' : '100%', aspectRatio: viewMode === 'list' ? 'auto' : '1/1', background: 'var(--surface-tertiary)', flexShrink: 0, overflow: 'hidden' }}>
                        <img src={product.image_url} alt={product.name} className="product-image" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        {hasDiscount && <span className="badge-deal" style={{ position: 'absolute', top: '10px', left: '10px' }}>-{discountPercent}%</span>}
                      </div>

                      {/* Content Area */}
                      <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                        <h3 className="line-clamp-2" style={{ fontWeight: 600, fontSize: '1rem', lineHeight: 1.4, color: 'var(--gray-900)', marginBottom: '0.5rem' }}>
                          {product.name}
                        </h3>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.5rem' }}>
                          <Star size={16} fill="#f59e0b" color="#f59e0b" />
                          <span style={{ fontWeight: 700, fontSize: '0.875rem' }}>{rating}</span>
                          <span style={{ color: 'var(--brand-primary)', fontSize: '0.875rem' }}>({reviews})</span>
                        </div>

                        <div style={{ marginTop: 'auto' }}>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '0.25rem' }}>
                            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--gray-900)' }}>{formatPrice(product.price)} ETB</span>
                            {hasDiscount && <span style={{ fontSize: '0.875rem', color: 'var(--gray-500)', textDecoration: 'line-through' }}>{formatPrice(product.compare_at_price!)} ETB</span>}
                          </div>
                          
                          <div style={{ fontSize: '0.8125rem', color: 'var(--gray-600)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <Truck size={14} color="var(--brand-primary)" /> Ships to Addis Ababa
                            </div>
                            <div style={{ color: product.stock > 0 ? 'var(--success-600)' : 'var(--error-600)', fontWeight: 600 }}>
                              {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
                            </div>
                          </div>
                        </div>

                        {viewMode === 'list' && (
                          <div style={{ marginTop: '1rem' }}>
                            <button className="btn-accent" style={{ padding: '0.5rem 1.5rem' }}>Add to Cart</button>
                          </div>
                        )}
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .filters-sidebar { display: none !important; }
        }
        @media (max-width: 600px) {
          .product-card[style*="display: flex"] {
            flex-direction: column !important;
          }
          .product-card[style*="display: flex"] > div:first-child {
            width: 100% !important;
            aspect-ratio: 4/3 !important;
          }
        }
      `}</style>
    </div>
  )
}
