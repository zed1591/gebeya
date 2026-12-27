import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { Link, useSearchParams, useParams } from 'react-router-dom'
import { RefreshCw, ChevronLeft, ChevronRight, Search, X, LayoutGrid, List, SlidersHorizontal } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useLanguage } from '../hooks/useLanguage'
import { useCurrency } from '../lib/currency'
import { getCategoryPath, toCategorySlug, translateCategoryName } from '../lib/i18n'
import { useProductRatings } from '../hooks/useProductRatings'
import { throttle } from '../lib/signing'
import ImageWithFallback from '../components/ImageWithFallback'
import ProductCard from '../components/ProductCard'
import StarRating from '../components/StarRating'
import SEO from '../components/SEO'
import type { Product, Category } from '../types/database'

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'name'

const PAGE_SIZE = 12

export default function Products() {
  const { t, language } = useLanguage()
  const { formatPrice } = useCurrency()
  const [searchParams, setSearchParams] = useSearchParams()
  const { category: categoryParam } = useParams<{ category?: string }>()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>(() => {
    try {
      const cached = sessionStorage.getItem('gebeya_cached_categories')
      return cached ? JSON.parse(cached) : []
    } catch {
      return []
    }
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [selectedCategory, setSelectedCategory] = useState(categoryParam || searchParams.get('category') || '')
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  const [refreshKey, setRefreshKey] = useState(0)
  const [page, setPage] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [priceMin, setPriceMin] = useState<string>('')
  const [priceMax, setPriceMax] = useState<string>('')
  const [onSaleOnly, setOnSaleOnly] = useState(false)
  const [freeShippingOnly, setFreeShippingOnly] = useState(false)
  const [minRating, setMinRating] = useState(0)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [showMobileFilters, setShowMobileFilters] = useState(false)
  const [suggestions, setSuggestions] = useState<Product[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [priceError, setPriceError] = useState(false)
  const searchBoxRef = useRef<HTMLDivElement>(null)

  const productIds = useMemo(() => products.map(p => p.id), [products])
  const { ratings } = useProductRatings(productIds)
  const getRating = useCallback((id: string) => ratings?.get(id), [ratings])

  const debouncedSearch = useMemo(() => {
    return search
  }, [search])

  // Live autocomplete suggestions.
  useEffect(() => {
    const q = search.trim()
    if (q.length < 2) { setSuggestions([]); return }
    const t = setTimeout(async () => {
      if (!throttle('products:autocomplete', 300)) return
      const { data } = await supabase
        .from('products')
        .select('id, name, image_url, price')
        .ilike('name', `%${q}%`)
        .gt('stock', 0)
        .limit(6)
      setSuggestions((data as Product[]) ?? [])
    }, 250)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) setShowSuggestions(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  useEffect(() => {
    const fromParam = categoryParam || searchParams.get('category') || ''
    setSelectedCategory(fromParam)
  }, [categoryParam, searchParams])

  useEffect(() => {
    setPage(0)
  }, [debouncedSearch, selectedCategory, sortBy, refreshKey, priceMin, priceMax, onSaleOnly, freeShippingOnly])

  useEffect(() => {
    const urlSearch = searchParams.get('search') || ''
    setSearch(urlSearch)
  }, [searchParams])

  useEffect(() => {
    const fetchCategories = async () => {
      const { data, error } = await supabase.from('categories').select('*').order('name', { ascending: true })
      if (!error && data) {
        setCategories(data)
        try { sessionStorage.setItem('gebeya_cached_categories', JSON.stringify(data)) } catch {}
      }
    }
    fetchCategories()
  }, [])

  const fetchProducts = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      let query = supabase
        .from('products')
        .select('*, category:categories(*), vendor:vendors(shop_name, shop_slug)', { count: 'exact' })
        .gt('stock', 0)

      if (debouncedSearch) query = query.ilike('name', `%${debouncedSearch}%`)
      if (onSaleOnly) query = query.gt('compare_at_price', 0)
      if (freeShippingOnly) query = query.gte('price', 2000)

      if (selectedCategory) {
        const decoded = decodeURIComponent(selectedCategory).toLowerCase().trim()
        const decodedSlug = toCategorySlug(decoded)
        const category = categories.find(c =>
          c.id === selectedCategory ||
          c.name.toLowerCase() === decoded ||
          toCategorySlug(c.name) === decodedSlug ||
          c.name.toLowerCase().includes(decoded) ||
          decoded.includes(c.name.toLowerCase())
        )
        if (category) {
          query = query.eq('category_id', category.id)
        } else if (categories.length > 0) {
          query = query.eq('category_id', selectedCategory)
        }
      }

      const min = parseFloat(priceMin)
      const max = parseFloat(priceMax)
      if (!isNaN(min)) query = query.gte('price', min)
      if (!isNaN(max)) query = query.lte('price', max)

      switch (sortBy) {
        case 'price_asc': query = query.order('price', { ascending: true }); break
        case 'price_desc': query = query.order('price', { ascending: false }); break
        case 'name': query = query.order('name', { ascending: true }); break
        default: query = query.order('created_at', { ascending: false })
      }

      query = query.range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)

      const { data, error: fetchError, count } = await query
      if (fetchError) {
        console.error('Products fetch error:', fetchError)
        setError(fetchError.message)
        setProducts([])
      } else if (data) {
        setProducts(data as Product[])
        setTotalCount(count ?? data.length)
      } else {
        setProducts([])
        setTotalCount(0)
      }
    } catch (err) {
      console.error('Products fetch error:', err)
      setError(err instanceof Error ? err.message : 'Failed to load products')
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, selectedCategory, categories, sortBy, page, priceMin, priceMax, onSaleOnly, freeShippingOnly])

  useEffect(() => {
    if (categories.length > 0 || !selectedCategory) fetchProducts()
  }, [debouncedSearch, selectedCategory, categories, sortBy, fetchProducts, refreshKey, page, priceMin, priceMax, onSaleOnly, freeShippingOnly])

  const onSearchChange = (val: string) => {
    setSearch(val)
    setShowSuggestions(true)
    const params = new URLSearchParams(searchParams)
    if (val) params.set('search', val); else params.delete('search')
    setSearchParams(params, { replace: true })
  }

  const applyPriceFilter = () => {
    const min = parseFloat(priceMin); const max = parseFloat(priceMax)
    if ((priceMin && isNaN(min)) || (priceMax && isNaN(max))) { setPriceError(true); return }
    if (!isNaN(min) && !isNaN(max) && min > max) { setPriceError(true); return }
    setPriceError(false)
    setPage(0)
    fetchProducts()
  }

  const clearFilters = () => {
    setSearch('')
    setSelectedCategory('')
    setPriceMin('')
    setPriceMax('')
    setOnSaleOnly(false)
    setFreeShippingOnly(false)
    setMinRating(0)
    setPriceError(false)
    setSearchParams(new URLSearchParams())
  }

  const displayedProducts = useMemo(() => {
    if (minRating <= 0) return products
    return products.filter(p => (getRating(p.id)?.avg || 0) >= minRating)
  }, [products, minRating, getRating])

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = []
    if (search.trim()) chips.push({ key: 'q', label: `Search: "${search.trim()}"`, onRemove: () => onSearchChange('') })
    if (selectedCategory) chips.push({ key: 'cat', label: `Dept: ${selectedCategory}`, onRemove: () => setSelectedCategory('') })
    if (freeShippingOnly) chips.push({ key: 'ship', label: 'Free delivery', onRemove: () => setFreeShippingOnly(false) })
    if (onSaleOnly) chips.push({ key: 'sale', label: 'On sale', onRemove: () => setOnSaleOnly(false) })
    if (minRating > 0) chips.push({ key: 'rate', label: `${minRating}★ & up`, onRemove: () => setMinRating(0) })
    if (priceMin || priceMax) chips.push({ key: 'price', label: `Price: ${priceMin || '0'}–${priceMax || '∞'}`, onRemove: () => { setPriceMin(''); setPriceMax('') } })
    return chips
  }, [search, selectedCategory, freeShippingOnly, onSaleOnly, minRating, priceMin, priceMax])

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))

  const matchedCategory = useMemo(() => {
    if (!selectedCategory) return null
    const decoded = decodeURIComponent(selectedCategory).toLowerCase().trim()
    const decodedSlug = toCategorySlug(decoded)
    return categories.find(c =>
      c.id === selectedCategory ||
      c.name.toLowerCase() === decoded ||
      toCategorySlug(c.name) === decodedSlug
    )
  }, [selectedCategory, categories])

  const categoryName = matchedCategory ? translateCategoryName(matchedCategory.name, language) : ''

  let titleText = t('allProducts')
  if (search) titleText = t('resultsFor', { query: search })
  else if (categoryName) titleText = categoryName
  else if (selectedCategory) titleText = selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1)

  const seoTitle = matchedCategory
    ? `${categoryName} — MudayHub Marketplace`
    : search
    ? `Search: "${search}" | MudayHub Marketplace`
    : `All Products — MudayHub Marketplace`

  const seoDesc = matchedCategory
    ? `Shop ${categoryName} on MudayHub. Browse verified listings across local and global sellers with flexible payment options at checkout.`
    : `Browse all products on MudayHub — electronics, fashion, home essentials, groceries, coffee, leather goods, and handcrafted items.`

  const seoCanonical = matchedCategory
    ? getCategoryPath(matchedCategory.name)
    : `/products`

  return (
    <div className="page-shell">
      <SEO
        title={seoTitle}
        description={seoDesc}
        canonical={seoCanonical}
      />
      <div className="topbar">
        <div className="container topbar">
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              {titleText}
            </h1>
            <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 0' }}>{t('itemsAvailable', { count: totalCount })}</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div ref={searchBoxRef} style={{ position: 'relative' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--surface-tertiary)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
                <Search size={16} color="var(--text-muted)" />
                <input
                  value={search}
                  onChange={e => onSearchChange(e.target.value)}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder={t('searchProductsPlaceholder')}
                  style={{ border: 'none', background: 'transparent', outline: 'none', width: '200px', fontWeight: 500, color: 'var(--text-main)' }}
                />
                {search && (
                  <button onClick={() => onSearchChange('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }} aria-label="Clear search">
                    <X size={14} />
                  </button>
                )}
              </div>
              {showSuggestions && suggestions.length > 0 && (
                <div style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-md)', zIndex: 50, overflow: 'hidden' }}>
                  {suggestions.map(s => (
                    <Link
                      key={s.id}
                      to={`/product/${s.id}`}
                      onClick={() => setShowSuggestions(false)}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.5rem 0.75rem', textDecoration: 'none', color: 'var(--text-main)', borderBottom: '1px solid var(--border-light)' }}
                    >
                      <ImageWithFallback src={s.image_url} alt="" style={{ width: '36px', height: '36px', objectFit: 'cover', borderRadius: '4px' }} width={72} />
                      <span style={{ flex: 1, fontSize: '0.875rem' }}>{s.name}</span>
                      <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>{formatPrice(s.price)}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--surface-tertiary)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
               <label htmlFor="sort" style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: 600 }}>{t('sortLabel')}</label>
               <select id="sort" value={sortBy} onChange={e => setSortBy(e.target.value as SortOption)} style={{ border: 'none', background: 'transparent', outline: 'none', fontWeight: 600, cursor: 'pointer', color: 'var(--text-main)' }}>
                 <option value="newest" style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>{t('popularity')}</option>
                 <option value="price_asc" style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>{t('priceLowHigh')}</option>
                 <option value="price_desc" style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>{t('priceHighLow')}</option>
                 <option value="name" style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>{t('newest')}</option>
               </select>
            </div>
            <div className="catalog-view-toggle" role="group" aria-label="Product layout view">
              <button
                type="button"
                className={`catalog-view-btn ${viewMode === 'grid' ? 'catalog-view-btn--active' : ''}`}
                onClick={() => setViewMode('grid')}
                aria-label={t('gridView')}
                title={t('gridView')}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                className={`catalog-view-btn ${viewMode === 'list' ? 'catalog-view-btn--active' : ''}`}
                onClick={() => setViewMode('list')}
                aria-label={t('listView')}
                title={t('listView')}
              >
                <List size={16} />
              </button>
            </div>
            <button
              type="button"
              className="btn-secondary catalog-mobile-filter-btn"
              onClick={() => setShowMobileFilters(prev => !prev)}
            >
              <SlidersHorizontal size={15} />
              <span>{showMobileFilters ? t('hideFilters') : t('filters')}</span>
            </button>
             {(search || selectedCategory || priceMin || priceMax || onSaleOnly || freeShippingOnly) && (
               <button onClick={clearFilters} className="btn-secondary" style={{ padding: '0.65rem 1.1rem' }}>{t('resetFilters')}</button>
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
               {t('retry')}
             </button>
          </div>
        )}
        <div className="shop-grid">
          <aside className={`filters-sidebar ${showMobileFilters ? 'filters-sidebar--open' : ''}`}>
            <div className="filter-panel">
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.75rem' }}>{t('filters')}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', cursor: 'pointer', color: 'var(--text-main)' }}>
                    <input
                      type="checkbox"
                      checked={freeShippingOnly}
                      onChange={e => setFreeShippingOnly(e.target.checked)}
                      style={{ accentColor: 'var(--brand-primary)' }}
                    />
                    <span>{t('freeDeliveryEthiopia')} (2,000+ ETB)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', cursor: 'pointer', color: 'var(--text-main)' }}>
                    <input
                      type="checkbox"
                      checked={onSaleOnly}
                      onChange={e => setOnSaleOnly(e.target.checked)}
                      style={{ accentColor: 'var(--brand-primary)' }}
                    />
                    <span>{t('onSaleOnly')}</span>
                  </label>
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.6rem' }}>Minimum rating</h3>
                <div className="rating-filter-pills">
                  {[0, 4, 3].map(val => (
                    <button
                      key={val}
                      type="button"
                      className={`rating-filter-pill ${minRating === val ? 'rating-filter-pill--active' : ''}`}
                      onClick={() => setMinRating(val)}
                    >
                      {val === 0 ? 'All' : `${val}★+`}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.75rem' }}>{t('priceRange')}</h3>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <input
                    type="number"
                    value={priceMin}
                    onChange={e => setPriceMin(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && applyPriceFilter()}
                    placeholder={t('min')}
                    style={{ width: '100%', padding: '0.5rem', border: `1px solid ${priceError ? 'var(--error-500)' : 'var(--border-light)'}`, borderRadius: 'var(--radius-md)', outline: 'none', fontSize: '0.875rem', background: 'var(--bg-card)', color: 'var(--text-main)' }}
                  />
                  <span style={{ color: 'var(--text-muted)' }}>–</span>
                  <input
                    type="number"
                    value={priceMax}
                    onChange={e => setPriceMax(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && applyPriceFilter()}
                    placeholder={t('max')}
                    style={{ width: '100%', padding: '0.5rem', border: `1px solid ${priceError ? 'var(--error-500)' : 'var(--border-light)'}`, borderRadius: 'var(--radius-md)', outline: 'none', fontSize: '0.875rem', background: 'var(--bg-card)', color: 'var(--text-main)' }}
                  />
                </div>
                 {priceError && <p style={{ color: 'var(--error-600)', fontSize: '0.75rem', marginTop: '0.25rem' }}>{t('enterValidRange')}</p>}
                 <button onClick={applyPriceFilter} className="btn-secondary" style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem' }}>{t('apply')}</button>
              </div>

              <div>
                 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                   <h3 style={{ fontWeight: 700, fontSize: '0.95rem' }}>{t('department')}</h3>
                 </div>
                 <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                   <button onClick={() => setSelectedCategory('')} className={selectedCategory ? '' : 'active-filter'}>{t('allDepartments')}</button>
                   {categories.map(category => {
                    const slug = toCategorySlug(category.name)
                    const active = toCategorySlug(selectedCategory) === slug || selectedCategory.toLowerCase() === category.name.toLowerCase()
                    return (
                      <button
                        key={category.id}
                        onClick={() => setSelectedCategory(slug)}
                        className={active ? 'active-filter' : ''}
                      >
                        {translateCategoryName(category.name, language)}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </aside>

          <main className="product-list">
            {activeChips.length > 0 && (
              <div className="filter-chips-bar" aria-label="Active filters">
                {activeChips.map(chip => (
                  <button key={chip.key} type="button" className="filter-chip" onClick={chip.onRemove}>
                    <span>{chip.label}</span>
                    <X size={13} />
                  </button>
                ))}
                <button type="button" className="filter-chip-reset" onClick={clearFilters}>
                  Reset all
                </button>
              </div>
            )}
            {loading ? (
              viewMode === 'grid' ? (
                <div className="product-grid catalog-product-grid">
                  {[...Array(8)].map((_, idx) => <div key={idx} className="product-card skeleton" style={{ minHeight: '320px' }} />)}
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {[...Array(6)].map((_, idx) => <div key={idx} className="product-row skeleton" />)}
                </div>
              )
            ) : displayedProducts.length === 0 ? (
               <div className="empty-state">
                 <h2>{t('noProductsFound')}</h2>
                 <p>{t('tryDifferentKeyword')}</p>
                 <button onClick={clearFilters} className="btn-primary">{t('clearSearch')}</button>
               </div>
            ) : (
              <>
                {viewMode === 'grid' ? (
                  <div className="product-grid catalog-product-grid">
                    {displayedProducts.map(product => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        rating={getRating(product.id)}
                      />
                    ))}
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    {displayedProducts.map(product => {
                      const rating = getRating(product.id)
                      return (
                        <Link key={product.id} to={`/product/${product.id}`} className="product-row">
                          <div className="product-row__image">
                            <ImageWithFallback src={product.image_url} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} width={240} />
                          </div>
                          <div className="product-row__body">
                            <span className="eyebrow">{product.category?.name ? translateCategoryName(product.category.name, language) : t('localPick')}</span>
                            <h2>{product.name}</h2>
                            {rating && rating.count > 0 && (
                              <div className="product-rating" style={{ margin: '0.2rem 0' }}>
                                <StarRating rating={rating.avg} count={rating.count} size={14} />
                              </div>
                            )}
                            <p>{product.description || t('freshProduct')}</p>
                            <div className="product-row__meta">
                              <span>{formatPrice(product.price)}</span>
                              {product.compare_at_price && product.compare_at_price > product.price && (
                                <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)', fontWeight: 500, fontSize: '0.9rem' }}>
                                  {formatPrice(product.compare_at_price)}
                                </span>
                              )}
                              <span>{product.stock > 10 ? t('inStock') : t('onlyXLeft', { count: product.stock })}</span>
                            </div>
                          </div>
                          <div className="product-row__action">{t('view')}</div>
                        </Link>
                      )
                    })}
                  </div>
                )}

                {totalPages > 1 && (
                  <div style={{
                    display: 'flex', justifyContent: 'center', alignItems: 'center',
                    gap: '1rem', marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-light)'
                  }}>
                    <button
                      onClick={() => {
                        setPage(p => Math.max(0, p - 1))
                        window.scrollTo({ top: 180, behavior: 'smooth' })
                      }}
                      disabled={page === 0}
                      className="btn-secondary"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', padding: '0.6rem 1.1rem', cursor: page === 0 ? 'not-allowed' : 'pointer', opacity: page === 0 ? 0.5 : 1 }}
                      aria-label="Previous page"
                     >
                       <ChevronLeft size={16} /> {t('prev')}
                     </button>
                     <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                       {t('pageOf', { page: page + 1, total: totalPages })}
                     </span>
                     <button
                      onClick={() => {
                        setPage(p => Math.min(totalPages - 1, p + 1))
                        window.scrollTo({ top: 180, behavior: 'smooth' })
                      }}
                      disabled={page >= totalPages - 1}
                      className="btn-secondary"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', padding: '0.6rem 1.1rem', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', opacity: page >= totalPages - 1 ? 0.5 : 1 }}
                      aria-label="Next page"
                     >
                       {t('next')} <ChevronRight size={16} />
                     </button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
