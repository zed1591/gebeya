import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Minus, Plus, ShoppingCart, Check, Heart, Star } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/useAuth'
import { useWishlist } from '../hooks/useWishlist'
import { useLanguage } from '../hooks/useLanguage'
import type { Product, Review } from '../types/database'

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>()
  const [product, setProduct] = useState<Product | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' })
  const { addToCart } = useCart()
  const { user } = useAuth()
  const { isInWishlist, addToWishlist, removeFromWishlist, items: wishlistItems } = useWishlist()
  const { t } = useLanguage()

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return
      const { data } = await supabase
        .from('products')
        .select('*, category:categories(*)')
        .eq('id', id)
        .single()

      if (data) setProduct(data)

      const { data: reviewData } = await supabase
        .from('reviews')
        .select('*, user:profiles(full_name)')
        .eq('product_id', id)
        .order('created_at', { ascending: false })

      if (reviewData) setReviews(reviewData)
      setLoading(false)
    }
    fetchProduct()
  }, [id])

  const handleAddToCart = async () => {
    if (!product || !user) return
    await addToCart(product.id, quantity)
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  const handleToggleWishlist = async () => {
    if (!product) return
    const inWishlist = isInWishlist(product.id)
    if (inWishlist) {
      const item = wishlistItems.find(i => i.product_id === product.id)
      if (item) await removeFromWishlist(item.id)
    } else {
      await addToWishlist(product.id)
    }
  }

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !product) return

    const { error } = await supabase
      .from('reviews')
      .insert({
        user_id: user.id,
        product_id: product.id,
        rating: reviewForm.rating,
        comment: reviewForm.comment
      })

    if (!error) {
      const { data } = await supabase
        .from('reviews')
        .select('*, user:profiles(full_name)')
        .eq('product_id', product.id)
        .order('created_at', { ascending: false })
      if (data) setReviews(data)
      setShowReviewForm(false)
      setReviewForm({ rating: 5, comment: '' })
    }
  }

  const avgRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-ET', {
      maximumFractionDigits: 0
    }).format(price)
  }

  if (loading) {
    return (
      <div className="container" style={{ padding: '2rem 0' }}>
        <div style={{ animation: 'pulse 1.5s infinite' }}>
          <div style={{ height: '24px', width: '100px', background: 'var(--gray-200)', marginBottom: '1rem', borderRadius: '4px' }} />
          <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
            <div style={{ flex: '1', minWidth: '300px', height: '400px', background: 'var(--gray-200)', borderRadius: '12px' }} />
            <div style={{ flex: '1', minWidth: '300px' }}>
              <div style={{ height: '32px', background: 'var(--gray-200)', marginBottom: '1rem', borderRadius: '4px' }} />
              <div style={{ height: '24px', width: '100px', background: 'var(--gray-200)', marginBottom: '2rem', borderRadius: '4px' }} />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <h1 style={{ marginBottom: '1rem' }}>Product Not Found</h1>
        <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>The product you're looking for doesn't exist.</p>
        <Link to="/products">
          <button style={{
            padding: '0.75rem 1.5rem',
            background: 'var(--primary-600)',
            color: 'white',
            borderRadius: '8px',
            fontWeight: 500
          }}>
            {t.browseProducts}
          </button>
        </Link>
      </div>
    )
  }

  return (
    <div style={{ padding: '2rem 0' }}>
      <div className="container">
        <Link to="/products" style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          color: 'var(--gray-600)',
          marginBottom: '1.5rem',
          fontWeight: 500
        }}>
          <ArrowLeft size={20} />
          {t.products}
        </Link>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '2rem'
        }}>
          {/* Product Image */}
          <div>
            <div style={{
              background: 'white',
              borderRadius: '12px',
              overflow: 'hidden',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
            }}>
              <img
                src={product.image_url}
                alt={product.name}
                style={{ width: '100%', height: 'auto', aspectRatio: '4/3', objectFit: 'cover' }}
              />
            </div>
          </div>

          {/* Product Info */}
          <div>
            <p style={{
              color: 'var(--primary-600)',
              fontWeight: 500,
              marginBottom: '0.5rem',
              textTransform: 'uppercase',
              fontSize: '0.875rem'
            }}>
              {product.category?.name}
            </p>

            <h1 style={{
              fontSize: 'clamp(1.5rem, 4vw, 2rem)',
              fontWeight: 700,
              marginBottom: '0.75rem',
              color: 'var(--gray-900)'
            }}>
              {product.name}
            </h1>

            {/* Rating */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', gap: '2px' }}>
                {[1, 2, 3, 4, 5].map(i => (
                  <Star
                    key={i}
                    size={18}
                    fill={i <= Math.round(avgRating) ? 'var(--secondary-500)' : 'none'}
                    color={i <= Math.round(avgRating) ? 'var(--secondary-500)' : 'var(--gray-300)'}
                  />
                ))}
              </div>
              <span style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>
                ({reviews.length} {t.reviews.toLowerCase()})
              </span>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '1rem' }}>
                <p style={{
                  fontSize: '1.75rem',
                  fontWeight: 700,
                  color: 'var(--gray-900)'
                }}>
                  {formatPrice(product.price)} ETB
                </p>
                {product.compare_at_price && product.compare_at_price > product.price && (
                  <>
                    <span style={{
                      color: 'var(--gray-400)',
                      fontSize: '1.25rem',
                      textDecoration: 'line-through'
                    }}>
                      {formatPrice(product.compare_at_price)} ETB
                    </span>
                    <span style={{
                      background: 'var(--error-500)',
                      color: 'white',
                      padding: '4px 10px',
                      borderRadius: '20px',
                      fontSize: '0.875rem',
                      fontWeight: 600
                    }}>
                      Save {Math.round((1 - product.price / product.compare_at_price) * 100)}%
                    </span>
                  </>
                )}
              </div>
            </div>

            <p style={{
              color: 'var(--gray-600)',
              lineHeight: 1.7,
              marginBottom: '1.5rem'
            }}>
              {product.description}
            </p>

            <div style={{
              padding: '1rem',
              background: product.stock > 0 ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              borderRadius: '8px',
              marginBottom: '1.5rem'
            }}>
              <span style={{
                color: product.stock > 0 ? 'var(--success-500)' : 'var(--error-500)',
                fontWeight: 500
              }}>
                {product.stock > 0 ? `${t.inStock} (${product.stock})` : t.outOfStock}
              </span>
            </div>

            {/* Quantity Selector */}
            {product.stock > 0 && (
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{
                  display: 'block',
                  fontWeight: 500,
                  marginBottom: '0.5rem',
                  color: 'var(--gray-700)'
                }}>
                  {t.quantity}
                </label>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  border: '1px solid var(--gray-200)',
                  borderRadius: '8px',
                  overflow: 'hidden'
                }}>
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    style={{
                      padding: '0.75rem 1rem',
                      background: 'white',
                      borderRight: '1px solid var(--gray-200)'
                    }}
                  >
                    <Minus size={18} />
                  </button>
                  <span style={{ padding: '0.75rem 1.5rem', fontWeight: 500, minWidth: '50px', textAlign: 'center' }}>
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    disabled={quantity >= product.stock}
                    style={{
                      padding: '0.75rem 1rem',
                      background: 'white',
                      borderLeft: '1px solid var(--gray-200)'
                    }}
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '2rem' }}>
              {user ? (
                <button
                  onClick={handleAddToCart}
                  disabled={product.stock === 0}
                  style={{
                    flex: 1,
                    padding: '1rem',
                    background: added ? 'var(--success-500)' : 'var(--primary-600)',
                    color: 'white',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    opacity: product.stock === 0 ? 0.5 : 1
                  }}
                >
                  {added ? <><Check size={20} /> Added to Cart</> : <><ShoppingCart size={20} /> {t.addToCart}</>}
                </button>
              ) : (
                <Link to="/auth" style={{ flex: 1 }}>
                  <button style={{
                    width: '100%',
                    padding: '1rem',
                    background: 'var(--primary-600)',
                    color: 'white',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '1rem'
                  }}>
                    {t.signIn} to {t.addToCart}
                  </button>
                </Link>
              )}

              {user && (
                <button
                  onClick={handleToggleWishlist}
                  style={{
                    padding: '1rem',
                    background: isInWishlist(product.id) ? 'var(--error-50)' : 'white',
                    border: `2px solid ${isInWishlist(product.id) ? 'var(--error-500)' : 'var(--gray-200)'}`,
                    borderRadius: '8px',
                    color: isInWishlist(product.id) ? 'var(--error-500)' : 'var(--gray-600)'
                  }}
                >
                  <Heart size={24} fill={isInWishlist(product.id) ? 'currentColor' : 'none'} />
                </button>
              )}
            </div>

            {/* Delivery Info */}
            <div style={{
              background: 'white',
              borderRadius: '12px',
              border: '1px solid var(--gray-200)',
              padding: '1rem'
            }}>
              <h3 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>Delivery Information</h3>
              <div style={{ color: 'var(--gray-600)', fontSize: '0.875rem' }}>
                <p>Free delivery for orders over 2,000 ETB in Addis Ababa</p>
                <p>Delivery within 2-3 business days in major cities</p>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <div style={{ marginTop: '3rem' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.5rem',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>{t.reviews}</h2>
            {user && !reviews.find(r => r.user_id === user.id) && (
              <button
                onClick={() => setShowReviewForm(!showReviewForm)}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: 'var(--primary-600)',
                  color: 'white',
                  borderRadius: '8px',
                  fontWeight: 500
                }}
              >
                {t.writeReview}
              </button>
            )}
          </div>

          {showReviewForm && (
            <form onSubmit={handleSubmitReview} style={{
              background: 'white',
              borderRadius: '12px',
              padding: '1.5rem',
              marginBottom: '1.5rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
            }}>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>
                    {t.rating}
                  </label>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    {[1, 2, 3, 4, 5].map(i => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setReviewForm({ ...reviewForm, rating: i })}
                        style={{ padding: '0.25rem' }}
                      >
                        <Star
                          size={28}
                          fill={i <= reviewForm.rating ? 'var(--secondary-500)' : 'none'}
                          color={i <= reviewForm.rating ? 'var(--secondary-500)' : 'var(--gray-300)'}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>
                    Comment
                  </label>
                  <textarea
                    value={reviewForm.comment}
                    onChange={e => setReviewForm({ ...reviewForm, comment: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '8px',
                      minHeight: '100px',
                      resize: 'vertical'
                    }}
                    placeholder="Share your experience with this product..."
                  />
                </div>
                <button
                  type="submit"
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: 'var(--primary-600)',
                    color: 'white',
                    borderRadius: '8px',
                    fontWeight: 500
                  }}
                >
                  Submit Review
                </button>
              </form>
          )}

          {reviews.length === 0 ? (
            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '2rem',
              textAlign: 'center',
              color: 'var(--gray-500)'
            }}>
              No reviews yet. Be the first to review this product!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {reviews.map(review => (
                <div key={review.id} style={{
                  background: 'white',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', gap: '2px' }}>
                      {[1, 2, 3, 4, 5].map(i => (
                        <Star
                          key={i}
                          size={16}
                          fill={i <= review.rating ? 'var(--secondary-500)' : 'none'}
                          color={i <= review.rating ? 'var(--secondary-500)' : 'var(--gray-300)'}
                        />
                      ))}
                    </div>
                    <span style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>
                      {new Date(review.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p style={{ fontWeight: 500, marginBottom: '0.5rem' }}>
                    {review.user?.full_name || 'Anonymous'}
                  </p>
                  {review.comment && (
                    <p style={{ color: 'var(--gray-600)' }}>{review.comment}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
    </div>
  )
}
