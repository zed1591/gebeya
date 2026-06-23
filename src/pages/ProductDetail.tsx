import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Minus, Plus, ShoppingCart, Check, Heart, Star, Video, Truck, Shield, Clock, MapPin, AlertCircle, Share2, Info } from 'lucide-react'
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
  const [showVideo, setShowVideo] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' })
  const { addToCart } = useCart()
  const { user } = useAuth()
  const { isInWishlist, addToWishlist, removeFromWishlist, items: wishlistItems } = useWishlist()
  const { t } = useLanguage()

  const getYoutubeEmbedUrl = (url: string) => {
    const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]+)/)
    return match ? `https://www.youtube.com/embed/${match[1]}` : null
  }

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return
      const { data } = await supabase
        .from('products')
        .select('*, category:categories(*), vendor:vendors(*)')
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

    const { error } = await supabase.from('reviews').insert({
      user_id: user.id, product_id: product.id, rating: reviewForm.rating, comment: reviewForm.comment
    })

    if (!error) {
      const { data } = await supabase.from('reviews').select('*, user:profiles(full_name)').eq('product_id', product.id).order('created_at', { ascending: false })
      if (data) setReviews(data)
      setShowReviewForm(false)
      setReviewForm({ rating: 5, comment: '' })
    }
  }

  const avgRating = reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0

  const formatPrice = (price: number) => new Intl.NumberFormat('en-ET', { maximumFractionDigits: 0 }).format(price)

  if (loading) {
    return (
      <div className="container" style={{ padding: '2rem 0' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 400px) 1fr 300px', gap: '2rem' }}>
          <div className="skeleton" style={{ height: '400px' }} />
          <div><div className="skeleton" style={{ height: '40px', marginBottom: '1rem' }} /><div className="skeleton" style={{ height: '200px' }} /></div>
          <div className="skeleton" style={{ height: '300px' }} />
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <AlertCircle size={48} color="var(--gray-400)" style={{ margin: '0 auto 1rem' }} />
        <h1 style={{ marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>Product Not Found</h1>
        <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>We couldn't find the product you're looking for.</p>
        <Link to="/products"><button className="btn-primary">{t.browseProducts}</button></Link>
      </div>
    )
  }

  const hasDiscount = product.compare_at_price && product.compare_at_price > product.price
  const discountPercent = hasDiscount ? Math.round((1 - product.price / (product.compare_at_price || product.price)) * 100) : 0

  return (
    <div style={{ padding: '1rem 0 4rem', background: 'white' }}>
      {/* Breadcrumbs */}
      <div style={{ background: 'var(--surface-secondary)', borderBottom: '1px solid var(--gray-200)', marginBottom: '1.5rem' }}>
        <div className="container" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--gray-600)' }}>
          <Link to="/">Home</Link>
          <span>›</span>
          <Link to="/categories">{t.categories}</Link>
          <span>›</span>
          <Link to={`/categories/${product.category?.name.toLowerCase()}`}>{product.category?.name}</Link>
          <span>›</span>
          <span style={{ color: 'var(--gray-900)', fontWeight: 500 }} className="line-clamp-1">{product.name}</span>
        </div>
      </div>

      <div className="container">
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 450px) 1fr minmax(280px, 320px)', gap: '2rem', alignItems: 'start' }} className="product-layout">
          
          {/* Left Column: Media Gallery */}
          <div style={{ position: 'sticky', top: '100px' }}>
            <div style={{ border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', background: 'white', position: 'relative' }}>
              {showVideo && product.video_url ? (
                <div style={{ position: 'relative', paddingBottom: '100%', height: 0 }}>
                  <iframe src={getYoutubeEmbedUrl(product.video_url) || ''} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }} allowFullScreen />
                </div>
              ) : (
                <div style={{ aspectRatio: '1/1', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                  {!imageLoaded && !imageFailed && <div className="skeleton" style={{ position: 'absolute', inset: 0 }} />}
                  <img
                    src={product.image_url} alt={product.name}
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', display: imageLoaded ? 'block' : 'none' }}
                    onLoad={() => setImageLoaded(true)} onError={() => setImageFailed(true)}
                  />
                  <button style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'white', border: '1px solid var(--gray-200)', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gray-600)', boxShadow: 'var(--shadow-sm)', cursor: 'pointer' }}><Share2 size={20} /></button>
                </div>
              )}
            </div>
            {product.video_url && (
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                <button onClick={() => setShowVideo(false)} style={{ border: !showVideo ? '2px solid var(--brand-accent)' : '1px solid var(--gray-200)', borderRadius: 'var(--radius-md)', padding: '0.25rem', width: '60px', height: '60px', overflow: 'hidden' }}>
                  <img src={product.image_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
                <button onClick={() => setShowVideo(true)} style={{ border: showVideo ? '2px solid var(--brand-accent)' : '1px solid var(--gray-200)', borderRadius: 'var(--radius-md)', width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--gray-50)', color: 'var(--gray-700)' }}>
                  <Video size={24} />
                </button>
              </div>
            )}
          </div>

          {/* Middle Column: Product Details */}
          <div>
            <div style={{ borderBottom: '1px solid var(--gray-200)', paddingBottom: '1rem', marginBottom: '1rem' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--gray-900)', lineHeight: 1.3, marginBottom: '0.5rem' }}>{product.name}</h1>
              <div style={{ color: 'var(--brand-primary-700)', fontSize: '0.875rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                Visit the <span style={{ textDecoration: 'underline', cursor: 'pointer' }}>{product.vendor?.shop_name || 'Official Gebeya'}</span> Store
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{avgRating > 0 ? avgRating.toFixed(1) : 'New'}</span>
                  <div style={{ display: 'flex', gap: '2px' }}>
                    {[1, 2, 3, 4, 5].map(i => <Star key={i} size={16} fill={i <= Math.round(avgRating) ? '#f59e0b' : 'none'} color={i <= Math.round(avgRating) ? '#f59e0b' : 'var(--gray-300)'} />)}
                  </div>
                  <span style={{ color: 'var(--brand-primary-600)', fontSize: '0.875rem', marginLeft: '0.25rem', cursor: 'pointer' }}>{reviews.length} ratings</span>
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              {hasDiscount ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <span style={{ color: 'var(--error-600)', fontSize: '1.5rem', fontWeight: 300 }}>-{discountPercent}%</span>
                    <span style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--gray-900)' }}>{formatPrice(product.price)} ETB</span>
                  </div>
                  <div style={{ color: 'var(--gray-500)', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    Typical price: <span style={{ textDecoration: 'line-through' }}>{formatPrice(product.compare_at_price!)} ETB</span>
                    <Info size={14} />
                  </div>
                </>
              ) : (
                <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--gray-900)' }}>{formatPrice(product.price)} ETB</div>
              )}
              <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginTop: '0.5rem' }}>Prices include VAT.</div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '1px solid var(--gray-200)', borderBottom: '1px solid var(--gray-200)', padding: '1rem 0', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', gap: '2rem' }}>
                <span style={{ fontWeight: 700, width: '120px' }}>Brand</span>
                <span>{product.vendor?.shop_name || 'Gebeya Originals'}</span>
              </div>
              <div style={{ display: 'flex', gap: '2rem' }}>
                <span style={{ fontWeight: 700, width: '120px' }}>Category</span>
                <span>{product.category?.name}</span>
              </div>
              <div style={{ display: 'flex', gap: '2rem' }}>
                <span style={{ fontWeight: 700, width: '120px' }}>Item Form</span>
                <span>Authentic Ethiopian</span>
              </div>
            </div>

            <h3 style={{ fontWeight: 700, fontSize: '1.125rem', marginBottom: '0.75rem' }}>About this item</h3>
            <div style={{ color: 'var(--gray-800)', lineHeight: 1.6, paddingLeft: '1rem' }}>
              <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', listStyleType: 'disc' }}>
                {product.description.split('. ').filter(s => s.trim().length > 0).map((sentence, idx) => (
                  <li key={idx}>{sentence.trim() + '.'}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column: Amazon-style Buy Box */}
          <div style={{ border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', position: 'sticky', top: '100px', background: 'white', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>{formatPrice(product.price)} ETB</div>
            
            <div style={{ fontSize: '0.875rem', color: 'var(--gray-700)', marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div><span style={{ color: 'var(--brand-primary-700)' }}>FREE delivery</span> <span style={{ fontWeight: 700 }}>Thursday, Jun 26</span> on orders shipped by Gebeya over 2,000 ETB</div>
              <div>Or fastest delivery <span style={{ fontWeight: 700 }}>Tomorrow, Jun 24</span>. Order within 10 hrs 30 mins</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--brand-primary-700)' }}><MapPin size={14} /> Deliver to Addis Ababa</div>
            </div>

            <div style={{ fontSize: '1.125rem', fontWeight: 700, color: product.stock > 0 ? 'var(--success-600)' : 'var(--error-600)', marginBottom: '1rem' }}>
              {product.stock > 0 ? 'In Stock' : 'Currently unavailable.'}
            </div>

            {product.stock > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <select 
                  value={quantity} onChange={e => setQuantity(Number(e.target.value))}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-300)', background: 'var(--gray-50)', fontSize: '0.9375rem', outline: 'none' }}
                >
                  {[...Array(Math.min(10, product.stock))].map((_, i) => (
                    <option key={i+1} value={i+1}>Quantity: {i+1}</option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
              <button 
                onClick={user ? handleAddToCart : () => window.location.href = '/auth'} disabled={product.stock === 0}
                style={{ width: '100%', padding: '0.75rem', background: '#ffd814', border: '1px solid #fcd200', borderRadius: '100px', fontSize: '0.9375rem', fontWeight: 600, color: '#0f1111', cursor: product.stock === 0 ? 'not-allowed' : 'pointer', opacity: product.stock === 0 ? 0.5 : 1, transition: 'background 0.2s' }}
                onMouseEnter={e => { if(product.stock > 0) e.currentTarget.style.background = '#f7ca00' }} onMouseLeave={e => { if(product.stock > 0) e.currentTarget.style.background = '#ffd814' }}
              >
                {added ? 'Added to Cart' : 'Add to Cart'}
              </button>
              <button 
                disabled={product.stock === 0}
                style={{ width: '100%', padding: '0.75rem', background: '#ffa41c', border: '1px solid #ff8f00', borderRadius: '100px', fontSize: '0.9375rem', fontWeight: 600, color: '#0f1111', cursor: product.stock === 0 ? 'not-allowed' : 'pointer', opacity: product.stock === 0 ? 0.5 : 1, transition: 'background 0.2s' }}
                onMouseEnter={e => { if(product.stock > 0) e.currentTarget.style.background = '#fa8900' }} onMouseLeave={e => { if(product.stock > 0) e.currentTarget.style.background = '#ffa41c' }}
              >
                Buy Now
              </button>
            </div>

            <div style={{ fontSize: '0.75rem', color: 'var(--gray-600)', display: 'grid', gridTemplateColumns: '70px 1fr', gap: '0.25rem', marginBottom: '1rem' }}>
              <span>Ships from</span> <span style={{ color: 'var(--gray-900)' }}>Gebeya Fulfillment</span>
              <span>Sold by</span> <span style={{ color: 'var(--brand-primary-700)' }}>{product.vendor?.shop_name || 'Gebeya'}</span>
              <span>Returns</span> <span style={{ color: 'var(--brand-primary-700)' }}>Eligible for Return, Refund or Replacement</span>
              <span>Payment</span> <span style={{ color: 'var(--brand-primary-700)' }}>Secure transaction</span>
            </div>

            {user && (
              <div style={{ borderTop: '1px solid var(--gray-200)', paddingTop: '1rem' }}>
                <button 
                  onClick={handleToggleWishlist}
                  style={{ width: '100%', textAlign: 'left', background: 'transparent', border: '1px solid var(--gray-300)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', fontSize: '0.875rem', color: 'var(--gray-900)', display: 'flex', alignItems: 'center', gap: '0.5rem', boxShadow: 'var(--shadow-xs)', cursor: 'pointer' }}
                >
                  <Heart size={16} fill={isInWishlist(product.id) ? 'var(--error-500)' : 'none'} color={isInWishlist(product.id) ? 'var(--error-500)' : 'currentColor'} /> 
                  {isInWishlist(product.id) ? 'Remove from List' : 'Add to List'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Reviews Section */}
        <div style={{ marginTop: '4rem', borderTop: '1px solid var(--gray-200)', paddingTop: '2rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 300px) 1fr', gap: '3rem' }} className="reviews-layout">
            
            {/* Review Summary */}
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>Customer reviews</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <div style={{ display: 'flex' }}>
                  {[1, 2, 3, 4, 5].map(i => <Star key={i} size={20} fill={i <= Math.round(avgRating) ? '#f59e0b' : 'none'} color={i <= Math.round(avgRating) ? '#f59e0b' : 'var(--gray-300)'} />)}
                </div>
                <span style={{ fontSize: '1.125rem', fontWeight: 600 }}>{avgRating.toFixed(1)} out of 5</span>
              </div>
              <div style={{ color: 'var(--gray-600)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>{reviews.length} global ratings</div>
              
              <div style={{ borderTop: '1px solid var(--gray-200)', paddingTop: '1.5rem', marginTop: '1.5rem' }}>
                <h3 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Review this product</h3>
                <p style={{ color: 'var(--gray-600)', fontSize: '0.875rem', marginBottom: '1rem' }}>Share your thoughts with other customers</p>
                {user ? (
                  <button onClick={() => setShowReviewForm(!showReviewForm)} style={{ width: '100%', padding: '0.5rem', background: 'white', border: '1px solid var(--gray-300)', borderRadius: '100px', fontSize: '0.9375rem', fontWeight: 500, boxShadow: 'var(--shadow-xs)' }}>
                    Write a customer review
                  </button>
                ) : (
                  <Link to="/auth"><button style={{ width: '100%', padding: '0.5rem', background: 'white', border: '1px solid var(--gray-300)', borderRadius: '100px', fontSize: '0.9375rem', fontWeight: 500, boxShadow: 'var(--shadow-xs)' }}>Sign in to review</button></Link>
                )}
              </div>
            </div>

            {/* Review List & Form */}
            <div>
              {showReviewForm && (
                <form onSubmit={handleSubmitReview} style={{ background: 'var(--gray-50)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', marginBottom: '2rem', border: '1px solid var(--gray-200)' }}>
                  <h3 style={{ fontWeight: 700, marginBottom: '1rem' }}>Create Review</h3>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem', fontSize: '0.875rem' }}>Overall rating</label>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      {[1, 2, 3, 4, 5].map(i => (
                        <button key={i} type="button" onClick={() => setReviewForm({ ...reviewForm, rating: i })} style={{ cursor: 'pointer' }}>
                          <Star size={28} fill={i <= reviewForm.rating ? '#f59e0b' : 'none'} color={i <= reviewForm.rating ? '#f59e0b' : 'var(--gray-300)'} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem', fontSize: '0.875rem' }}>Add a written review</label>
                    <textarea value={reviewForm.comment} onChange={e => setReviewForm({ ...reviewForm, comment: e.target.value })} style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-md)', minHeight: '100px', outline: 'none' }} placeholder="What did you like or dislike?" />
                  </div>
                  <button type="submit" className="btn-primary" style={{ padding: '0.5rem 1.5rem' }}>Submit</button>
                </form>
              )}

              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem' }}>Top reviews</h3>
              {reviews.length === 0 ? (
                <p style={{ color: 'var(--gray-500)' }}>No customer reviews yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {reviews.map(review => (
                    <div key={review.id}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--gray-200)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <User size={16} color="var(--gray-600)" />
                        </div>
                        <span style={{ fontWeight: 500, fontSize: '0.9375rem' }}>{review.user?.full_name || 'Amazon Customer'}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <div style={{ display: 'flex' }}>
                          {[1, 2, 3, 4, 5].map(i => <Star key={i} size={14} fill={i <= review.rating ? '#f59e0b' : 'none'} color={i <= review.rating ? '#f59e0b' : 'var(--gray-300)'} />)}
                        </div>
                        <span style={{ fontWeight: 700, fontSize: '0.875rem' }}>Verified Purchase</span>
                      </div>
                      <div style={{ color: 'var(--gray-500)', fontSize: '0.8125rem', marginBottom: '0.5rem' }}>Reviewed in Ethiopia on {new Date(review.created_at).toLocaleDateString()}</div>
                      <p style={{ color: 'var(--gray-900)', fontSize: '0.9375rem', lineHeight: 1.5 }}>{review.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      <style>{`
        @media (max-width: 1024px) {
          .product-layout { grid-template-columns: 1fr 300px !important; }
          .product-layout > div:first-child { grid-column: 1 / -1; position: static !important; }
        }
        @media (max-width: 768px) {
          .product-layout { grid-template-columns: 1fr !important; }
          .reviews-layout { grid-template-columns: 1fr !important; gap: 1.5rem !important; }
        }
      `}</style>
    </div>
  )
}

function User({size, color}: {size: number, color: string}) {
  return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
}
