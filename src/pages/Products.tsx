import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, X, Grid, List } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import type { Product, Category } from '../types/database'

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'name'

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { t } = useLanguage()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '')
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

      if (search) {
        query = query.ilike('name', `%${search}%`)
      }

      if (selectedCategory) {
        const category = categories.find(c => c.name.toLowerCase() === selectedCategory.toLowerCase())
        if (category) {
          query = query.eq('category_id', category.id)
        }
      }

      switch (sortBy) {
        case 'price_asc':
          query = query.order('price', { ascending: true })
          break
        case 'price_desc':
          query = query.order('price', { ascending: false })
          break
        case 'name':
          query = query.order('name', { ascending: true })
          break
        default:
          query = query.order('created_at', { ascending: false })
      }

      const { data } = await query
      if (data) setProducts(data as Product[])
      setLoading(false)
    }

    if (categories.length > 0 || !selectedCategory) {
      fetchProducts()
    }
  }, [search, selectedCategory, categories, sortBy])

  const clearFilters = () => {
    setSearch('')
    setSelectedCategory('')
    setSearchParams(new URLSearchParams())
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-ET', {
      maximumFractionDigits: 0
    }).format(price)
  }

  return (
    <div style={{ padding: '2rem 0' }}>
      <div className="container">
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 700 }}>{t.allProducts}</h1>

          {/* Search and Controls */}
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <form onSubmit={e => e.preventDefault()} style={{ position: 'relative' }}>
              <Search size={20} style={{
                position: 'absolute',
                left: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--gray-400)'
              }} />
              <input
                type="text"
                placeholder={t.searchProducts}
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{
                  width: '250px',
                  padding: '0.75rem 1rem 0.75rem 2.5rem',
                  border: '1px solid var(--gray-200)',
                  borderRadius: '8px',
                  fontSize: '0.875rem',
                  outline: 'none'
                }}
              />
            </form>

            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as SortOption)}
              style={{
                padding: '0.75rem 1rem',
                border: '1px solid var(--gray-200)',
                borderRadius: '8px',
                fontSize: '0.875rem',
                background: 'white',
                cursor: 'pointer'
              }}
            >
              <option value="newest">{t.newest}</option>
              <option value="price_asc">{t.priceLowHigh}</option>
              <option value="price_desc">{t.priceHighLow}</option>
              <option value="name">A-Z</option>
            </select>

            <div style={{
              display: 'flex',
              border: '1px solid var(--gray-200)',
              borderRadius: '8px',
              overflow: 'hidden'
            }}>
              <button
                onClick={() => setViewMode('grid')}
                style={{
                  padding: '0.75rem',
                  background: viewMode === 'grid' ? 'var(--primary-600)' : 'white',
                  color: viewMode === 'grid' ? 'white' : 'var(--gray-600)'
                }}
              >
                <Grid size={18} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                style={{
                  padding: '0.75rem',
                  background: viewMode === 'list' ? 'var(--primary-600)' : 'white',
                  color: viewMode === 'list' ? 'white' : 'var(--gray-600)'
                }}
              >
                <List size={18} />
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '2rem' }}>
          {/* Sidebar */}
          <aside style={{ width: '250px', flexShrink: 0 }} className="filters-sidebar">
            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '1.5rem',
              position: 'sticky',
              top: '80px'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1.5rem'
              }}>
                <h3 style={{ fontWeight: 600 }}>{t.categories}</h3>
                {(search || selectedCategory) && (
                  <button
                    onClick={clearFilters}
                    style={{ color: 'var(--primary-600)', fontSize: '0.875rem', fontWeight: 500 }}
                  >
                    {t.clearFilters}
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <button
                  onClick={() => setSelectedCategory('')}
                  style={{
                    padding: '0.5rem 0.75rem',
                    borderRadius: '6px',
                    textAlign: 'left',
                    background: !selectedCategory ? 'var(--primary-100)' : 'transparent',
                    color: !selectedCategory ? 'var(--primary-700)' : 'var(--gray-600)',
                    fontWeight: !selectedCategory ? 500 : 400
                  }}
                >
                  All Categories
                </button>
                {categories.map(category => (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.name.toLowerCase())}
                    style={{
                      padding: '0.5rem 0.75rem',
                      borderRadius: '6px',
                      textAlign: 'left',
                      background: selectedCategory === category.name.toLowerCase() ? 'var(--primary-100)' : 'transparent',
                      color: selectedCategory === category.name.toLowerCase() ? 'var(--primary-700)' : 'var(--gray-600)',
                      fontWeight: selectedCategory === category.name.toLowerCase() ? 500 : 400
                    }}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Products */}
          <div style={{ flex: 1 }}>
            {/* Active Filters */}
            {(search || selectedCategory) && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1.5rem',
                flexWrap: 'wrap'
              }}>
                <span style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>Filters:</span>
                {search && (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    padding: '0.25rem 0.75rem',
                    background: 'var(--gray-200)',
                    borderRadius: '20px',
                    fontSize: '0.875rem'
                  }}>
                    {t.search}: {search}
                    <button onClick={() => setSearch('')} style={{ display: 'flex' }}>
                      <X size={14} />
                    </button>
                  </span>
                )}
                {selectedCategory && (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    padding: '0.25rem 0.75rem',
                    background: 'var(--gray-200)',
                    borderRadius: '20px',
                    fontSize: '0.875rem'
                  }}>
                    {selectedCategory}
                    <button onClick={() => setSelectedCategory('')} style={{ display: 'flex' }}>
                      <X size={14} />
                    </button>
                  </span>
                )}
              </div>
            )}

            {/* Results Count */}
            <p style={{ color: 'var(--gray-500)', marginBottom: '1rem' }}>
              {products.length} products found
            </p>

            {loading ? (
              <div style={{
                display: 'grid',
                gridTemplateColumns: viewMode === 'grid'
                  ? 'repeat(auto-fill, minmax(260px, 1fr))'
                  : '1fr',
                gap: '1.5rem'
              }}>
                {[...Array(8)].map((_, i) => (
                  <div key={i} style={{
                    background: 'white',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    animation: 'pulse 1.5s infinite'
                  }}>
                    <div style={{ height: '200px', background: 'var(--gray-200)' }} />
                    <div style={{ padding: '1rem' }}>
                      <div style={{ height: '1rem', background: 'var(--gray-200)', marginBottom: '0.5rem', borderRadius: '4px' }} />
                      <div style={{ height: '1rem', width: '50%', background: 'var(--gray-200)', borderRadius: '4px' }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '4rem 2rem',
                background: 'white',
                borderRadius: '12px'
              }}>
                <p style={{ color: 'var(--gray-500)', marginBottom: '1rem' }}>No products found.</p>
                <button onClick={clearFilters} style={{ color: 'var(--primary-600)', fontWeight: 500 }}>
                  {t.clearFilters}
                </button>
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: viewMode === 'grid'
                  ? 'repeat(auto-fill, minmax(260px, 1fr))'
                  : '1fr',
                gap: '1.5rem'
              }}>
                {products.map(product => (
                  <Link key={product.id} to={`/product/${product.id}`}>
                    <div style={{
                      background: 'white',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      transition: 'transform 0.2s, box-shadow 0.2s',
                      display: viewMode === 'list' ? 'flex' : 'block'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform = 'translateY(-4px)'
                      e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.1)'
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = 'translateY(0)'
                      e.currentTarget.style.boxShadow = 'none'
                    }}>
                      <div style={{
                        height: viewMode === 'list' ? '150px' : '200px',
                        width: viewMode === 'list' ? '200px' : '100%',
                        flexShrink: 0,
                        overflow: 'hidden',
                        position: 'relative'
                      }}>
                        <img
                          src={product.image_url}
                          alt={product.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        {product.compare_at_price && product.compare_at_price > product.price && (
                          <span style={{
                            position: 'absolute',
                            top: '8px',
                            left: '8px',
                            background: 'var(--error-500)',
                            color: 'white',
                            padding: '2px 8px',
                            borderRadius: '20px',
                            fontSize: '0.7rem',
                            fontWeight: 600
                          }}>
                            -{Math.round((1 - product.price / product.compare_at_price) * 100)}%
                          </span>
                        )}
                      </div>
                      <div style={{ padding: '1rem', flex: 1 }}>
                        <p style={{ color: 'var(--gray-500)', fontSize: '0.75rem', marginBottom: '0.25rem', textTransform: 'uppercase' }}>
                          {product.category?.name}
                        </p>
                        <h3 style={{ fontWeight: 600, marginBottom: '0.5rem', color: 'var(--gray-900)' }}>
                          {product.name}
                        </h3>
                        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                            <p style={{ fontWeight: 700, color: 'var(--gray-900)', fontSize: '1.125rem' }}>
                              {formatPrice(product.price)} ETB
                            </p>
                            {product.compare_at_price && product.compare_at_price > product.price && (
                              <span style={{
                                color: 'var(--gray-400)',
                                fontSize: '0.875rem',
                                textDecoration: 'line-through'
                              }}>
                                {formatPrice(product.compare_at_price)} ETB
                              </span>
                            )}
                          </div>
                          {product.stock > 0 ? (
                            <span style={{
                              fontSize: '0.75rem',
                              color: 'var(--success-500)',
                              fontWeight: 500
                            }}>
                              {t.inStock}
                            </span>
                          ) : (
                            <span style={{
                              fontSize: '0.75rem',
                              color: 'var(--error-500)',
                              fontWeight: 500
                            }}>
                              {t.outOfStock}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .filters-sidebar { display: none !important; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
    </div>
  )
}
