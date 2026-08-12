import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Truck, Shield, HeadphonesIcon, Star, RefreshCw } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useProductRatings } from '../hooks/useProductRatings'
import { formatPrice } from '../lib/utils'
import ImageWithFallback from '../components/ImageWithFallback'
import StarRating from '../components/StarRating'
import type { Product, Category } from '../types/database'
import heroImage from '../images/home-hero.png'

export default function Home() {
  const { user } = useAuth()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [preferredCategoryIds, setPreferredCategoryIds] = useState<string[]>([])
  const [preferencesLoaded, setPreferencesLoaded] = useState(false)

  const productIds = useMemo(() => products.map(p => p.id), [products])
  const { ratings } = useProductRatings(productIds)
  const getRating = useCallback((id: string) => ratings?.get(id), [ratings])

  const fetchData = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        supabase.from('products').select('*, category:categories(*)').gt('stock', 0).limit(24),
        supabase.from('categories').select('*')
      ])

      if (productsRes.error) throw new Error(productsRes.error.message)
      if (categoriesRes.error) throw new Error(categoriesRes.error.message)

      if (productsRes.data) setProducts(productsRes.data)
      if (categoriesRes.data) setCategories(categoriesRes.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    const fetchPreferences = async () => {
      if (!user) {
        setPreferencesLoaded(true)
        return
      }

      const { data } = await supabase
        .from('profiles')
        .select('preferences')
        .eq('id', user.id)
        .single()

      if (data?.preferences?.favorite_categories && Array.isArray(data.preferences.favorite_categories)) {
        setPreferredCategoryIds(data.preferences.favorite_categories)
      }
      setPreferencesLoaded(true)
    }

    fetchPreferences()
  }, [user])

  const getProductsByCategory = (categoryId: string) => {
    return products.filter(p => p.category_id === categoryId)
  }

  const recommendedProducts = preferencesLoaded && preferredCategoryIds.length > 0
    ? products.filter(p => preferredCategoryIds.includes(p.category_id)).slice(0, 8)
    : []

  const featuredProducts = recommendedProducts.length > 0
    ? recommendedProducts
    : products.slice(0, 8)

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-banner">
          <div className="hero-copy">
            <span className="eyebrow">Ethiopia's Premier Marketplace</span>
            <h1 className="hero-title">
              Authentic goods, <br />
              <span className="gradient-text">delivered with pride.</span>
            </h1>
            <p className="hero-subtitle">
              From single-origin coffee to handwoven textiles — shop directly from Ethiopian artisans and trusted local vendors.
            </p>
            <div className="hero-actions">
              <Link to="/products">
                <button className="btn-primary btn-lg">Start Shopping</button>
              </Link>
              <Link to="/products">
                <button className="btn-outline btn-lg">View Deals</button>
              </Link>
            </div>
            <div className="hero-stats">
              <div className="hero-stat">
                <strong>2,500+</strong>
                <span>Products</span>
              </div>
              <div className="hero-stat">
                <strong>500+</strong>
                <span>Vendors</span>
              </div>
              <div className="hero-stat">
                <strong>10k+</strong>
                <span>Happy Customers</span>
              </div>
            </div>
          </div>
          <div className="hero-image" style={{ backgroundImage: 'url(' + heroImage + ')' }} />
        </div>
      </section>

      {error && (
        <div className="container" style={{ marginBottom: '1.5rem' }}>
          <div className="error-banner">
            <RefreshCw size={18} />
            <span>{error}</span>
            <button
              onClick={fetchData}
              className="btn-primary"
              style={{ padding: '0.375rem 0.875rem', fontSize: '0.8125rem' }}
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Recommended for You */}
      {recommendedProducts.length > 0 && (
        <section className="section-block" style={{ background: 'var(--surface-secondary)' }}>
          <div className="container">
            <div className="section-head">
              <div>
                <h2 className="section-title">Recommended for You</h2>
                <p className="section-subtitle">Based on your interests</p>
              </div>
              <Link to="/products" className="link-secondary">See all <ArrowRight size={16} /></Link>
            </div>
            <div className="product-grid">
              {recommendedProducts.slice(0, 4).map(product => {
                const price = formatPrice(product.price)
                const rating = getRating(product.id)
                return (
                  <Link key={product.id} to={'/product/' + product.id} className="product-card">
                    <div className="product-image-container">
                      <ImageWithFallback
                        src={product.image_url}
                        alt={product.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                    <div className="product-info">
                      <span className="eyebrow">{product.category?.name || 'Local choice'}</span>
                      {rating && rating.count > 0 && (
                        <div className="product-rating">
                          <StarRating rating={rating.avg} count={rating.count} size={14} />
                        </div>
                      )}
                      <h3 className="product-title">{product.name}</h3>
                      <div className="product-price-row">
                        <span className="product-price">{price}</span>
                        <span className="product-stock">
                          {product.stock > 10 ? 'In stock' : `Only ${product.stock} left`}
                        </span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* Shop by Category - Image Preview Cards */}
      <section className="section-block">
        <div className="container">
          <div className="section-head">
            <div>
              <h2 className="section-title">Shop by Category</h2>
              <p className="section-subtitle">Explore our collections curated from every corner of Ethiopia</p>
            </div>
            <Link to="/categories" className="link-secondary">View all categories <ArrowRight size={16} /></Link>
          </div>

          <div className="category-preview-grid">
            {loading ? (
              [...Array(4)].map((_, idx) => <div key={idx} className="category-preview-card skeleton" />)
            ) : (
              categories.slice(0, 4).map(category => {
                const categoryProducts = getProductsByCategory(category.id)
                const previewProduct = categoryProducts[0]
                const hasProducts = categoryProducts.length > 0
                const previewImage = category.image_url || (hasProducts && previewProduct?.image_url) || ''

                return (
                  <Link
                    key={category.id}
                    to={'/categories/' + encodeURIComponent(category.name.toLowerCase())}
                    className="category-preview-card"
                  >
                    <div
                      className="category-preview-image"
                      style={{
                        backgroundImage: previewImage ? 'url(' + previewImage + ')' : 'none',
                        backgroundColor: previewImage ? undefined : 'var(--surface-tertiary)'
                      }}
                    >
                      {!previewImage && (
                        <div className="category-preview-placeholder">
                          <span>{category.name.charAt(0)}</span>
                        </div>
                      )}
                      <div className="category-preview-overlay">
                        <span className="category-preview-count">{categoryProducts.length} items</span>
                      </div>
                    </div>
                    <div className="category-preview-copy">
                      <h3>{category.name}</h3>
                      <p>Shop now <ArrowRight size={16} /></p>
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="section-block" style={{ background: 'var(--surface-secondary)' }}>
        <div className="container">
          <div className="section-head">
            <div>
              <h2 className="section-title">Trending Now</h2>
              <p className="section-subtitle">Hot picks flying off the shelves across Ethiopia</p>
            </div>
            <Link to="/products" className="link-secondary">See all <ArrowRight size={16} /></Link>
          </div>

            <div className="product-grid">
              {loading ? (
                [...Array(4)].map((_, idx) => <div key={idx} className="product-card skeleton" />)
              ) : (
                 featuredProducts.slice(0, 4).map(product => {
                   const price = formatPrice(product.price)
                   const rating = getRating(product.id)
                   return (
                     <Link key={product.id} to={'/product/' + product.id} className="product-card">
                       <div className="product-image-container">
                         <ImageWithFallback
                           src={product.image_url}
                           alt={product.name}
                           style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                         />
                       </div>
                       <div className="product-info">
                         <span className="eyebrow">{product.category?.name || 'Local choice'}</span>
                         {rating && rating.count > 0 && (
                           <div className="product-rating">
                             <StarRating rating={rating.avg} count={rating.count} size={14} />
                           </div>
                         )}
                         <h3 className="product-title">{product.name}</h3>
                         <div className="product-price-row">
                           <span className="product-price">{price}</span>
                           <span className="product-stock">
                             {product.stock > 10 ? 'In stock' : `Only ${product.stock} left`}
                           </span>
                         </div>
                       </div>
                     </Link>
                   )
                 })
              )}
            </div>
        </div>
      </section>

      {/* Why Gebeya */}
      <section className="section-block">
        <div className="container">
          <div className="section-head" style={{ justifyContent: 'center', textAlign: 'center' }}>
            <div>
              <h2 className="section-title">Why Shop With Us</h2>
              <p className="section-subtitle" style={{ margin: '0 auto' }}>
                We're building Ethiopia's most trusted online shopping experience
              </p>
            </div>
          </div>

          <div className="feature-grid">
            <div className="feature-card">
              <div className="feature-icon">
                <Truck size={28} />
              </div>
              <h4>Nationwide Delivery</h4>
              <p>Fast, reliable shipping to Addis Ababa and every region in Ethiopia.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Shield size={28} />
              </div>
              <h4>Verified Vendors</h4>
              <p>Every seller is checked and committed to quality you can trust.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <HeadphonesIcon size={28} />
              </div>
              <h4>Local Support</h4>
              <p>Friendly help in Amharic and English whenever you need it.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Star size={28} />
              </div>
              <h4>Best Prices</h4>
              <p>Fair pricing and exclusive deals on authentic Ethiopian products.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="section-block">
        <div className="container">
          <div className="cta-banner">
            <div className="cta-content">
              <h2>Ready to grow your business?</h2>
              <p>Join hundreds of Ethiopian vendors already selling on Gebeya. Zero setup fees.</p>
              <Link to="/become-vendor">
                <button className="btn-primary btn-lg">Become a Vendor</button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}