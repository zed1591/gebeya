import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { Heart, Star, Video, MapPin, AlertCircle, Share2, Info, ChevronLeft, ChevronRight, MessageSquare, Send, Phone, X, User, ShoppingCart } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/useAuth'
import { useWishlist } from '../hooks/useWishlist'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../hooks/useLanguage'
import { useCurrency } from '../lib/currency'
import { getCategoryPath, translateCategoryName } from '../lib/i18n'
import { getSiteOrigin } from '../lib/appUrl'
import { getYoutubeEmbedUrl, sanitizeText } from '../lib/utils'
import { getProductImages } from '../lib/productImages'
import { validators } from '../lib/validation'
import ImageWithFallback from '../components/ImageWithFallback'
import StarRating from '../components/StarRating'
import SEO from '../components/SEO'
import type { Product, Review } from '../types/database'

async function fetchProductReviews(productId: string): Promise<Review[]> {
  let dbReviews: Review[] = []
  try {
    const { data: reviewData } = await supabase
      .from('reviews')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: false })

    if (reviewData && reviewData.length > 0) {
      const userIds = Array.from(new Set(reviewData.map(r => r.user_id)))
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds)

      const nameMap = new Map<string, string | null>()
      for (const p of (profileData as { id: string; full_name: string | null }[]) || []) {
        nameMap.set(p.id, p.full_name)
      }

      dbReviews = reviewData.map(r => ({
        ...r,
        user: { full_name: nameMap.get(r.user_id) ?? null },
      })) as unknown as Review[]
    }
  } catch {
    // Continue to check local reviews
  }

  // Load any local reviews submitted in this browser
  let localReviews: Review[] = []
  try {
    const stored = localStorage.getItem(`gebeya_local_reviews_${productId}`)
    if (stored) {
      localReviews = JSON.parse(stored) as Review[]
    }
  } catch {
    // Ignore parse errors
  }

  const existingIds = new Set(dbReviews.map(r => r.id))
  const uniqueLocal = localReviews.filter(r => !existingIds.has(r.id))
  return [...uniqueLocal, ...dbReviews]
}

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t, language } = useLanguage()
  const { formatPrice } = useCurrency()
  const [product, setProduct] = useState<Product | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([])
  const [recentProducts, setRecentProducts] = useState<Product[]>([])
  const [variants, setVariants] = useState<any[]>([])
  const [selectedVariant, setSelectedVariant] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [showVideo, setShowVideo] = useState(false)
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' })
  const [showChatModal, setShowChatModal] = useState(false)
  const [chatMessage, setChatMessage] = useState('')
  const [chatContact, setChatContact] = useState('')
  const [chatSending, setChatSending] = useState(false)
  const { addToCart } = useCart()
  const { user, isAdmin } = useAuth()
  const { isInWishlist, addToWishlist, removeFromWishlist, items: wishlistItems } = useWishlist()
  const { showToast } = useToast()

  const [adminUpdating, setAdminUpdating] = useState(false)

  const handleAdminUpdateStock = async (newStock: number) => {
    if (!product || isNaN(newStock) || newStock < 0) return
    setAdminUpdating(true)
    try {
      const { error } = await supabase.from('products').update({ stock: newStock }).eq('id', product.id)
      if (error) throw error
      setProduct({ ...product, stock: newStock })
      showToast('success', `Stock updated to ${newStock}`)
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to update stock')
    } finally {
      setAdminUpdating(false)
    }
  }

  const handleAdminToggleStatus = async () => {
    if (!product) return
    const nextStatus = (product.status as string) === 'draft' ? 'active' : 'draft'
    setAdminUpdating(true)
    try {
      const { error } = await supabase.from('products').update({ status: nextStatus }).eq('id', product.id)
      if (error) throw error
      setProduct({ ...product, status: nextStatus as any })
      showToast('success', `Product status set to ${nextStatus}`)
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to update status')
    } finally {
      setAdminUpdating(false)
    }
  }

  const openTelegramShare = () => {
    if (!product) return
    const telegramBase = import.meta.env.VITE_TELEGRAM_LINK?.trim()
    const currentUrl = window.location.href
    const orderText = `Hi! I want to order "${product.name}" (${formatPrice(effectivePrice)}) on MudayHub: ${currentUrl}`
    
    if (telegramBase) {
      const cleanBase = telegramBase.startsWith('http')
        ? telegramBase.replace(/\/$/, '')
        : `https://t.me/${telegramBase.replace(/^@/, '')}`
      window.open(`${cleanBase}?text=${encodeURIComponent(orderText)}`, '_blank')
    } else {
      window.open(`https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(orderText)}`, '_blank')
    }
  }

  const openWhatsAppShare = () => {
    if (!product) return
    const currentUrl = window.location.href
    const text = encodeURIComponent(`Hi! I want to order "${product.name}" (${formatPrice(effectivePrice)}) on MudayHub Marketplace: ${currentUrl}`)
    window.open(`https://wa.me/?text=${text}`, '_blank')
  }

  const handleSendVendorInquiry = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!product) return

    const contactVal = chatContact.trim()
    if (!contactVal) {
      showToast('error', 'Please enter your phone number, Telegram handle, or email.')
      return
    }

    if (!validators.contact(contactVal)) {
      showToast('error', 'Please enter a valid Ethiopian phone (+251 9... / 09...), Telegram handle (@name), or email.')
      return
    }

    if (!chatMessage.trim()) {
      showToast('error', 'Please enter your question or message.')
      return
    }

    setChatSending(true)
    try {
      if (!user) {
        showToast('info', 'Sign in to contact the seller.')
        navigate(`/auth?redirect=${encodeURIComponent(window.location.pathname)}`)
        return
      }

      const { error } = await supabase.rpc('submit_vendor_inquiry', {
        p_product_id: product.id,
        p_contact: contactVal,
        p_message: chatMessage.trim(),
      })
      if (error) throw error

      showToast('success', 'Inquiry sent to seller! They will contact you shortly.')
      setShowChatModal(false)
      setChatMessage('')
      setChatContact('')
    } catch {
      showToast('error', 'Could not send the inquiry. Please try again later.')
    } finally {
      setChatSending(false)
    }
  }

  useEffect(() => {
    let isMounted = true
    const fetchProduct = async () => {
      if (!id) {
        setLoading(false)
        return
      }
      setLoading(true)

      try {
        // Step 1: Fetch primary product with 5-second timeout safeguard to prevent hanging
        const queryPromise = supabase
          .from('products')
          .select('*, category:categories(*)')
          .eq('id', id)
          .single()

        const timeoutPromise = new Promise<{ data: any; error: any }>((_, reject) =>
          setTimeout(() => reject(new Error('Network request timed out')), 5000)
        )

        const { data, error } = await Promise.race([queryPromise, timeoutPromise])

        if (!isMounted) return

        if (!error && data) {
          setProduct(data)
          setSelectedImageIndex(0)
          setShowVideo(false)
          // Unblock main UI as soon as product data arrives!
          setLoading(false)

          if (data.vendor_id) {
            void supabase.from('vendor_public_profiles').select('*').eq('id', data.vendor_id).maybeSingle()
              .then(({ data: vendorData }) => {
                if (isMounted && vendorData) {
                  setProduct(current => {
                    if (!current || current.id !== data.id) return current
                    return { ...current, vendor: vendorData }
                  })
                }
              })
          }

          // Step 2: Fetch ancillary data in parallel without blocking main view
          void fetchProductReviews(id).then(reviewData => {
            if (isMounted) setReviews(reviewData)
          })

          void supabase
            .from('product_variants')
            .select('*')
            .eq('product_id', id)
            .order('created_at', { ascending: true })
            .then(({ data: variantData }) => {
              if (isMounted && variantData) setVariants(variantData)
            })

          // Step 3: Deferred related and recent discovery products
          try {
            const key = 'gebeya-recent-product-ids'
            const previous = JSON.parse(localStorage.getItem(key) || '[]') as string[]
            const recentIds = [data.id, ...previous.filter(productId => productId !== data.id)].slice(0, 8)
            localStorage.setItem(key, JSON.stringify(recentIds))

            void Promise.all([
              supabase.from('products').select('*, category:categories(*)')
                .eq('category_id', data.category_id).neq('id', data.id).gt('stock', 0)
                .order('created_at', { ascending: false }).limit(4),
              recentIds.length > 1
                ? supabase.from('products').select('*, category:categories(*)').in('id', recentIds.filter(productId => productId !== data.id)).gt('stock', 0)
                : Promise.resolve({ data: [] as Product[] }),
            ]).then(([relatedResult, recentResult]) => {
              if (!isMounted) return
              if (relatedResult.data) setRelatedProducts(relatedResult.data as Product[])
              if (recentResult.data) {
                const recentById = new Map((recentResult.data as Product[]).map(recent => [recent.id, recent]))
                setRecentProducts(recentIds.map(productId => recentById.get(productId)).filter((recent): recent is Product => Boolean(recent)))
              }
            }).catch(() => {})
          } catch {
            // Enhancement only
          }
        } else {
          setProduct(null)
          setLoading(false)
        }
      } catch (err) {
        console.warn('Product fetch failed or timed out:', err)
        if (isMounted) {
          setProduct(null)
          setLoading(false)
        }
      }
    }

    fetchProduct()
    return () => { isMounted = false }
  }, [id])

  const handleAddToCart = async () => {
    if (!product) return
    const addedToCart = await addToCart(product.id, quantity, selectedVariant ? { label: `${selectedVariant.name}: ${selectedVariant.value}`, unitPrice: effectivePrice } : undefined)
    if (!addedToCart) {
      showToast('error', 'Could not add this product to your cart. Please refresh and try again.')
      return
    }
    setAdded(true)
    showToast('success', t('addedToCart'))
    setTimeout(() => setAdded(false), 2000)
  }

  const handleBuyNow = async () => {
    if (!product) return
    const addedToCart = await addToCart(product.id, quantity, selectedVariant ? { label: `${selectedVariant.name}: ${selectedVariant.value}`, unitPrice: effectivePrice } : undefined)
    if (!addedToCart) {
      showToast('error', 'Could not add this product to your cart. Please refresh and try again.')
      return
    }
    if (!user) {
      showToast('info', 'Please sign in to complete your purchase.')
      navigate('/auth?redirect=/checkout')
      return
    }
    navigate('/checkout')
  }

  const handleToggleWishlist = async () => {
    if (!product) return
    const inWishlist = isInWishlist(product.id)
    if (inWishlist) {
      const item = wishlistItems.find(i => i.product_id === product.id)
      if (item) {
        await removeFromWishlist(item.id)
         showToast('success', t('removedFromWishlist'))
      }
    } else {
      await addToWishlist(product.id)
         showToast('success', t('addedToWishlist'))
    }
  }

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !product) return

    const userFullName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'Verified Customer'
    const newLocalReview: Review = {
      id: 'local-' + Date.now(),
      product_id: product.id,
      user_id: user.id,
      rating: reviewForm.rating,
      comment: sanitizeText(reviewForm.comment),
      created_at: new Date().toISOString(),
      user: { full_name: userFullName }
    } as unknown as Review

    try {
      const { error } = await supabase.from('reviews').insert({
        user_id: user.id, product_id: product.id, rating: reviewForm.rating, comment: sanitizeText(reviewForm.comment)
      })

      if (!error) {
        const refreshed = await fetchProductReviews(product.id)
        setReviews(refreshed)
      } else {
        // Persist locally if RLS rejects or DB insert fails
        const key = `gebeya_local_reviews_${product.id}`
        const existing = JSON.parse(localStorage.getItem(key) || '[]') as Review[]
        existing.unshift(newLocalReview)
        localStorage.setItem(key, JSON.stringify(existing))
        setReviews(prev => [newLocalReview, ...prev])
      }
    } catch {
      const key = `gebeya_local_reviews_${product.id}`
      const existing = JSON.parse(localStorage.getItem(key) || '[]') as Review[]
      existing.unshift(newLocalReview)
      localStorage.setItem(key, JSON.stringify(existing))
      setReviews(prev => [newLocalReview, ...prev])
    }

    setShowReviewForm(false)
    setReviewForm({ rating: 5, comment: '' })
    showToast('success', t('reviewSubmitted'))
  }

  const avgRating = reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0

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
        <SEO
          title="Product Not Found | MudayHub Marketplace"
          description="The requested product does not exist, has been removed, or is currently unavailable."
          noindex={true}
        />
        <AlertCircle size={48} color="var(--gray-400)" style={{ margin: '0 auto 1rem' }} />
        <h1 style={{ marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>{t('productNotFound')}</h1>
        <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>{t('productNotFoundDesc')}</p>
        <Link to="/products"><button className="btn-primary">Browse Products</button></Link>
      </div>
    )
  }

  const hasDiscount = product.compare_at_price && product.compare_at_price > product.price
  const discountPercent = hasDiscount ? Math.round((1 - product.price / (product.compare_at_price || product.price)) * 100) : 0

  const effectivePrice = product ? product.price + (selectedVariant?.price_delta || 0) : 0
  const effectiveStock = selectedVariant ? selectedVariant.stock : (product?.stock ?? 0)
  const productImages = getProductImages(product)
  const activeImageIndex = Math.min(selectedImageIndex, Math.max(productImages.length - 1, 0))
  const selectedImage = productImages[activeImageIndex]
  const selectImage = (index: number) => {
    setSelectedImageIndex(index)
    setShowVideo(false)
  }
  const productSpecifications = [
    ['Brand', product.brand || product.vendor?.shop_name],
    ['Material', product.material],
    ['Dimensions', product.dimensions],
    ['Weight', product.weight_grams != null ? `${product.weight_grams} g` : undefined],
    ['SKU', product.sku],
  ].filter(([, value]) => Boolean(value))

  const siteOrigin = getSiteOrigin()

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: productImages,
    description: product.description,
    sku: product.sku || product.id,
    offers: {
      '@type': 'Offer',
      url: `${siteOrigin}/product/${product.id}`,
      priceCurrency: 'ETB',
      price: effectivePrice,
      availability: effectiveStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: product.vendor?.shop_name || 'MudayHub Verified Seller'
      }
    }
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${siteOrigin}/`
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: product.category?.name || 'Products',
        item: product.category
          ? `${siteOrigin}${getCategoryPath(product.category.name)}`
          : `${siteOrigin}/products`
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: `${siteOrigin}/product/${product.id}`
      }
    ]
  }

  return (
    <div className="product-detail-shell" style={{ padding: '1rem 0 4rem', background: 'var(--bg-main)' }}>
      <SEO
        title={`${product.name} — MudayHub Marketplace`}
        description={`${product.description?.slice(0, 155) || product.name}. Available on MudayHub Marketplace with flexible checkout payment options.`}
        canonical={`/product/${product.id}`}
        image={selectedImage || product.image_url}
        type="product"
        schema={[productSchema, breadcrumbSchema]}
      />
      {/* Breadcrumbs with Return / Back Button */}
      <div style={{ background: 'var(--surface-secondary)', borderBottom: '1px solid var(--gray-200)', marginBottom: '1.5rem' }}>
        <div className="container" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', fontSize: '0.8125rem', color: 'var(--gray-600)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflowX: 'auto', whiteSpace: 'nowrap', minWidth: 0, paddingRight: '0.5rem' }}>
            <Link to="/">{t('home')}</Link>
            <span>›</span>
            <Link to="/categories">{t('categories')}</Link>
            <span>›</span>
            <Link to={getCategoryPath(product.category?.name)}>{translateCategoryName(product.category?.name || '', language)}</Link>
            <span>›</span>
            <span style={{ color: 'var(--gray-900)', fontWeight: 500 }} className="line-clamp-1">{product.name}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (window.history.length > 1) {
                navigate(-1)
              } else {
                navigate('/products')
              }
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.35rem 0.75rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-light)',
              color: 'var(--text-main)',
              fontWeight: 700,
              fontSize: '0.8125rem',
              cursor: 'pointer',
              flexShrink: 0,
              boxShadow: 'var(--shadow-xs)'
            }}
            aria-label="Return to previous page"
          >
            <ChevronLeft size={15} />
            <span>{language === 'am' ? 'ተመለስ' : 'Return / Back'}</span>
          </button>
        </div>
      </div>

      {/* Admin Quick Management Banner */}
      {/* Admin Quick Management Banner */}
      {isAdmin && (
        <div className="container" style={{ marginBottom: '1.25rem' }}>
          <div style={{
            background: 'linear-gradient(135deg, #272B30 0%, #1e2227 100%)',
            color: 'white',
            borderRadius: 'var(--radius-lg)',
            padding: '0.875rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            boxShadow: 'var(--shadow-md)',
            border: '1px solid rgba(223, 138, 51, 0.3)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{
                background: 'rgba(223, 138, 51, 0.25)',
                color: 'var(--brand-amber)',
                padding: '0.2rem 0.5rem',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.05em',
                textTransform: 'uppercase'
              }}>
                Admin Controls
              </span>
              <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                Status: <strong style={{ textTransform: 'capitalize' }}>{product.status || 'active'}</strong> | Current Stock: <strong>{product.stock}</strong>
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: 'rgba(255,255,255,0.15)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-md)' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>Quick Stock:</span>
                <input
                  type="number"
                  min="0"
                  defaultValue={product.stock}
                  disabled={adminUpdating}
                  onBlur={e => {
                    const val = parseInt(e.target.value, 10)
                    if (!isNaN(val) && val !== product.stock) {
                      handleAdminUpdateStock(val)
                    }
                  }}
                  style={{
                    width: '60px',
                    padding: '0.2rem 0.4rem',
                    fontSize: '0.8125rem',
                    borderRadius: 'var(--radius-sm)',
                    border: 'none',
                    textAlign: 'center',
                    fontWeight: 700,
                    color: 'var(--brand-charcoal)'
                  }}
                  title="Change stock and blur to save"
                />
              </div>

              <button
                type="button"
                onClick={handleAdminToggleStatus}
                disabled={adminUpdating}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  color: 'white',
                  border: '1px solid rgba(255,255,255,0.4)',
                  padding: '0.35rem 0.75rem',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {(product.status as string) === 'draft' ? 'Publish (Active)' : 'Unpublish (Draft)'}
              </button>

              <Link
                to={`/admin?tab=products&search=${encodeURIComponent(product.name)}`}
                style={{
                  background: 'white',
                  color: 'var(--brand-charcoal)',
                  padding: '0.35rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  textDecoration: 'none'
                }}
              >
                Edit in Admin Catalog →
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="container">
        <div className="product-layout">
          
          {/* Left Column: Media Gallery */}
          <div style={{ position: 'sticky', top: '100px' }}>
            <div style={{ border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', background: 'var(--bg-card)', position: 'relative' }}>
              {showVideo && product.video_url ? (
                <div style={{ position: 'relative', paddingBottom: '100%', height: 0, background: '#000' }}>
                  {getYoutubeEmbedUrl(product.video_url) ? (
                    <iframe
                      src={getYoutubeEmbedUrl(product.video_url)!}
                      title={product.name}
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(product.video_url) ? (
                    <video
                      src={product.video_url}
                      controls
                      autoPlay
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  ) : (
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textAlign: 'center', background: '#111827' }}>
                      <Video size={42} style={{ color: '#DF8A33', marginBottom: '0.75rem' }} />
                      <p style={{ color: '#f3f4f6', marginBottom: '1rem', fontSize: '0.9rem' }}>External Product Video</p>
                      <a href={product.video_url} target="_blank" rel="noopener noreferrer" className="btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span>Watch Video</span>
                        <ChevronRight size={16} />
                      </a>
                    </div>
                  )}
                  {/* Close Video button to return to images */}
                  <button
                    type="button"
                    onClick={() => setShowVideo(false)}
                    aria-label="Close video and show photos"
                    style={{
                      position: 'absolute',
                      top: '0.75rem',
                      right: '0.75rem',
                      background: 'rgba(0,0,0,0.75)',
                      color: 'white',
                      border: '1px solid rgba(255,255,255,0.3)',
                      borderRadius: '50%',
                      width: '36px',
                      height: '36px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      zIndex: 20,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.4)'
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
              ) : (
                <div style={{ aspectRatio: '1/1', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                  <ImageWithFallback
                    src={selectedImage}
                    alt={product.name}
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                  />
                  {productImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Show previous product image"
                        onClick={() => selectImage((activeImageIndex - 1 + productImages.length) % productImages.length)}
                        style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', width: '40px', height: '40px', borderRadius: '50%', border: '1px solid var(--gray-200)', background: 'rgba(255,255,255,0.92)', display: 'grid', placeItems: 'center', cursor: 'pointer', color: 'var(--gray-700)' }}
                      >
                        <ChevronLeft size={20} />
                      </button>
                      <button
                        type="button"
                        aria-label="Show next product image"
                        onClick={() => selectImage((activeImageIndex + 1) % productImages.length)}
                        style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', width: '40px', height: '40px', borderRadius: '50%', border: '1px solid var(--gray-200)', background: 'rgba(255,255,255,0.92)', display: 'grid', placeItems: 'center', cursor: 'pointer', color: 'var(--gray-700)' }}
                      >
                        <ChevronRight size={20} />
                      </button>
                    </>
                  )}
                  <button onClick={async () => {
                    const url = window.location.href
                    const shareData = { title: product.name, text: product.description || 'Check out this product on MudayHub', url }
                    try {
                      if (navigator.share) { await navigator.share(shareData); return }
                    } catch { /* user dismissed or unsupported — fall through to copy */ }
                    try {
                      if (navigator.clipboard?.writeText) {
                        await navigator.clipboard.writeText(url)
                        showToast('success', 'Link copied to clipboard')
                        return
                      }
                    } catch { /* fall through to legacy copy */ }
                    try {
                      const ta = document.createElement('textarea')
                      ta.value = url
                      ta.style.position = 'fixed'
                      ta.style.top = '-9999px'
                      document.body.appendChild(ta)
                      ta.focus(); ta.select()
                      document.execCommand('copy')
                      document.body.removeChild(ta)
                      showToast('success', 'Link copied to clipboard')
                    } catch {
                      showToast('error', 'Could not copy the link')
                    }
                  }} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-main)', boxShadow: 'var(--shadow-sm)', cursor: 'pointer' }}><Share2 size={20} /></button>
                </div>
              )}
            </div>

            {/* Quick Watch Video Link under gallery */}
            {product.video_url && !showVideo && (
              <button
                type="button"
                onClick={() => setShowVideo(true)}
                style={{
                  marginTop: '0.65rem',
                  width: '100%',
                  padding: '0.55rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'linear-gradient(135deg, rgba(223, 138, 51, 0.1), rgba(189, 93, 56, 0.12))',
                  border: '1px dashed var(--brand-primary)',
                  color: 'var(--brand-primary)',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem'
                }}
              >
                <Video size={17} />
                <span>{language === 'am' ? 'የምርት ቪዲዮ ይመልከቱ (Watch Video)' : '▶ Watch Product Video'}</span>
              </button>
            )}

            {(productImages.length > 1 || product.video_url) && (
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
                {productImages.map((image, index) => (
                  <button key={image} type="button" aria-label={`Show product image ${index + 1}`} onClick={() => selectImage(index)} style={{ border: !showVideo && activeImageIndex === index ? '2px solid var(--brand-accent)' : '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '0.25rem', width: '60px', height: '60px', overflow: 'hidden', background: 'var(--bg-card)', cursor: 'pointer', flexShrink: 0 }}>
                    <ImageWithFallback src={image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
                {product.video_url && (
                  <button
                    type="button"
                    aria-label="Show product video"
                    onClick={() => setShowVideo(true)}
                    style={{
                      border: showVideo ? '2px solid var(--brand-accent)' : '1px solid var(--gray-200)',
                      borderRadius: 'var(--radius-md)',
                      width: '60px',
                      height: '60px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: showVideo ? 'var(--brand-primary-50)' : 'var(--gray-50)',
                      color: showVideo ? 'var(--brand-primary)' : 'var(--gray-700)',
                      cursor: 'pointer',
                      flexShrink: 0
                    }}
                  >
                    <Video size={20} />
                    <span style={{ fontSize: '0.625rem', fontWeight: 800, marginTop: '2px', textTransform: 'uppercase' }}>Video</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Middle Column: Product Details */}
          <div>
            <div style={{ borderBottom: '1px solid var(--gray-200)', paddingBottom: '1rem', marginBottom: '1rem' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--gray-900)', lineHeight: 1.3, marginBottom: '0.5rem' }}>{product.name}</h1>
                <div style={{ marginBottom: '0.5rem' }}>
                  <Link
                    to={`/vendor/${product.vendor?.shop_slug || 'gebeya'}`}
                    style={{
                      color: 'var(--brand-primary)',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      textDecoration: 'underline',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    <span>{t('visitStore', { store: product.vendor?.shop_name || t('officialGebeya') })}</span>
                  </Link>
                </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {avgRating > 0 ? (
                  <StarRating rating={avgRating} count={reviews.length} />
                 ) : (
                   <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)' }}>{t('new')}</span>
                 )}
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              {hasDiscount ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <span style={{ color: 'var(--error-600)', fontSize: '1.5rem', fontWeight: 300 }}>-{discountPercent}%</span>
                    <span style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--gray-900)' }}>{formatPrice(effectivePrice * quantity)}</span>
                  </div>
                  {quantity > 1 && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--gray-500)', marginBottom: '0.25rem' }}>
                      ({formatPrice(effectivePrice)} each × {quantity})
                    </div>
                  )}
                  <div style={{ color: 'var(--gray-500)', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                     {t('typicalPrice')} <span style={{ textDecoration: 'line-through' }}>{formatPrice((product.compare_at_price || 0) * quantity)}</span>
                     <Info size={14} />
                   </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--gray-900)' }}>{formatPrice(effectivePrice * quantity)}</div>
                  {quantity > 1 && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--gray-500)', marginTop: '0.25rem' }}>
                      ({formatPrice(effectivePrice)} each × {quantity})
                    </div>
                  )}
                </>
              )}
               <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginTop: '0.5rem' }}>{t('pricesIncludeVAT')}</div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '1px solid var(--gray-200)', borderBottom: '1px solid var(--gray-200)', padding: '1rem 0', marginBottom: '1.5rem' }}>
               <div style={{ display: 'flex', gap: '2rem' }}>
                 <span style={{ fontWeight: 700, width: '120px' }}>{t('brand')}</span>
                 <span>{product.brand || product.vendor?.shop_name || t('gebeyaOriginals')}</span>
               </div>
               <div style={{ display: 'flex', gap: '2rem' }}>
                 <span style={{ fontWeight: 700, width: '120px' }}>{t('category')}</span>
                 <span>{product.category?.name}</span>
               </div>
               {productSpecifications.slice(1).map(([label, value]) => (
                 <div key={label} style={{ display: 'flex', gap: '2rem' }}>
                   <span style={{ fontWeight: 700, width: '120px' }}>{label}</span>
                   <span>{value}</span>
                 </div>
               ))}
            </div>

            {product.tags && product.tags.length > 0 && (
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
                {product.tags.map(tag => <span key={tag} style={{ padding: '0.25rem 0.625rem', borderRadius: '999px', background: 'var(--brand-primary-50)', color: 'var(--brand-primary-700)', fontSize: '0.8125rem', fontWeight: 600 }}>{tag}</span>)}
              </div>
            )}

             <h3 style={{ fontWeight: 700, fontSize: '1.125rem', marginBottom: '0.75rem' }}>{t('aboutThisItem')}</h3>
            <div style={{ color: 'var(--gray-800)', lineHeight: 1.6, paddingLeft: '1rem' }}>
              <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', listStyleType: 'disc' }}>
                {product.description.split('. ').filter(s => s.trim().length > 0).map((sentence, idx) => (
                  <li key={idx}>{sentence.trim() + '.'}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column: Buy Box */}
          <div className="product-buybox" style={{ border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', position: 'sticky', top: '100px', background: 'var(--bg-card)', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--gray-900)' }}>{formatPrice(effectivePrice * quantity)}</div>
              {quantity > 1 && (
                <div style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', marginTop: '0.15rem', fontWeight: 500 }}>
                  ({formatPrice(effectivePrice)} each × {quantity})
                </div>
              )}
            </div>
            
             <div style={{ fontSize: '0.875rem', color: 'var(--gray-700)', marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
               <div><span style={{ color: 'var(--brand-primary-700)' }}>{t('freeDelivery')}</span> on orders over 2,000 ETB</div>
               <div>{product.delivery_days ? `Estimated delivery in ${product.delivery_days} day${product.delivery_days === 1 ? '' : 's'}.` : t('deliveryEstimateAtCheckout')}</div>
               <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--brand-primary-700)' }}><MapPin size={14} /> {t('deliveryOptionsAtCheckout')}</div>
             </div>

             <div style={{ fontSize: '1.125rem', fontWeight: 700, color: effectiveStock > 0 ? 'var(--success-600)' : 'var(--error-600)', marginBottom: '1rem' }}>
               {effectiveStock > 0 ? (effectiveStock > 10 ? t('inStock') : t('onlyXLeft', { count: effectiveStock })) : t('currentlyUnavailable')}
             </div>

             {variants.length > 0 && (
                <div style={{ marginBottom: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {Object.entries(
                    variants.reduce((acc: Record<string, any[]>, v) => {
                      const groupKey = v.name || 'Option'
                      if (!acc[groupKey]) acc[groupKey] = []
                      acc[groupKey].push(v)
                      return acc
                    }, {})
                  ).map(([groupName, groupVariants]) => {
                    const isClothing = /size|ልብስ|cloth/i.test(groupName) && !/shoe|ጫማ/i.test(groupName)
                    const isShoes = /shoe|ጫማ|footwear/i.test(groupName)
                    const isWeight = /weight|ክብደት|ጥቅል|package/i.test(groupName)

                    return (
                      <div key={groupName} style={{ background: 'var(--surface-secondary, #fafafa)', padding: '0.75rem 0.85rem', borderRadius: 'var(--radius-md, 8px)', border: '1px solid var(--border-light, #e5e7eb)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-main, #111827)' }}>
                            {isClothing ? (language === 'am' ? '👕 የልብስ መጠን' : '👕 Clothing Size') :
                             isShoes ? (language === 'am' ? '👟 የጫማ ቁጥር' : '👟 Shoe Number') :
                             isWeight ? (language === 'am' ? '⚖️ የጥቅል መጠን / ክብደት' : '⚖️ Package Size / Weight') :
                             groupName}:
                            {selectedVariant && selectedVariant.name === groupName && (
                              <span style={{ marginLeft: '0.4rem', color: 'var(--brand-primary, #DF8A33)', fontWeight: 800 }}>
                                {selectedVariant.value}
                              </span>
                            )}
                          </span>
                          {selectedVariant && selectedVariant.name === groupName && (
                            <button
                              type="button"
                              onClick={() => setSelectedVariant(null)}
                              style={{ background: 'none', border: 'none', color: 'var(--text-muted, #6b7280)', fontSize: '0.75rem', cursor: 'pointer', textDecoration: 'underline' }}
                            >
                              Reset
                            </button>
                          )}
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                          {groupVariants.map(v => {
                            const isSelected = selectedVariant?.id === v.id
                            const isOutOfStock = v.stock <= 0
                            return (
                              <button
                                key={v.id}
                                type="button"
                                disabled={isOutOfStock}
                                onClick={() => { setSelectedVariant(v); setQuantity(1) }}
                                title={isOutOfStock ? 'Out of stock' : `${v.value} (${v.stock} in stock)`}
                                style={{
                                  minWidth: (isClothing || isShoes) ? '44px' : 'auto',
                                  padding: (isClothing || isShoes) ? '0.4rem 0.65rem' : '0.45rem 0.8rem',
                                  borderRadius: 'var(--radius-sm, 6px)',
                                  border: isSelected
                                    ? '2px solid var(--brand-primary, #DF8A33)'
                                    : `1px solid ${isOutOfStock ? 'var(--gray-200, #e5e7eb)' : 'var(--gray-300, #d1d5db)'}`,
                                  background: isSelected
                                    ? 'linear-gradient(135deg, rgba(223, 138, 51, 0.15), rgba(189, 93, 56, 0.15))'
                                    : (isOutOfStock ? 'var(--gray-100)' : 'var(--bg-card)'),
                                  color: isSelected
                                    ? 'var(--brand-primary, #DF8A33)'
                                    : (isOutOfStock ? 'var(--gray-400, #9ca3af)' : 'var(--text-main, #111827)'),
                                  fontWeight: isSelected ? 800 : 600,
                                  cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                                  fontSize: '0.85rem',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '0.35rem',
                                  position: 'relative',
                                  textDecoration: isOutOfStock ? 'line-through' : 'none',
                                  transition: 'all 0.15s ease'
                                }}
                              >
                                <span>{v.value}</span>
                                {v.price_delta !== 0 && (
                                  <span style={{ fontSize: '0.72rem', opacity: 0.85, fontWeight: 700 }}>
                                    {v.price_delta > 0 ? `+${formatPrice(v.price_delta)}` : formatPrice(v.price_delta)}
                                  </span>
                                )}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

            {effectiveStock > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontWeight: 700, fontSize: '0.875rem', marginBottom: '0.5rem' }}>{t('quantity')}</label>
                <select
                  value={quantity} onChange={e => setQuantity(Number(e.target.value))}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-300)', background: 'var(--gray-50)', fontSize: '0.9375rem', outline: 'none' }}
                >
                  {[...Array(Math.min(10, effectiveStock))].map((_, i) => (
                     <option key={i+1} value={i+1}>{i + 1}</option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
              <button 
                onClick={handleAddToCart}
                disabled={effectiveStock === 0}
                style={{ width: '100%', padding: '0.75rem', background: '#ffd814', border: '1px solid #fcd200', borderRadius: '100px', fontSize: '0.9375rem', fontWeight: 600, color: '#0f1111', cursor: effectiveStock === 0 ? 'not-allowed' : 'pointer', opacity: effectiveStock === 0 ? 0.5 : 1, transition: 'background 0.2s' }}
                onMouseEnter={e => { if(effectiveStock > 0) e.currentTarget.style.background = '#f7ca00' }} onMouseLeave={e => { if(effectiveStock > 0) e.currentTarget.style.background = '#ffd814' }}
               >
                 {added ? t('addedToCart') : t('addToCart')}
               </button>
              <button 
                onClick={handleBuyNow}
                disabled={effectiveStock === 0}
                style={{ width: '100%', padding: '0.75rem', background: '#ffa41c', border: '1px solid #ff8f00', borderRadius: '100px', fontSize: '0.9375rem', fontWeight: 600, color: '#0f1111', cursor: effectiveStock === 0 ? 'not-allowed' : 'pointer', opacity: effectiveStock === 0 ? 0.5 : 1, transition: 'background 0.2s' }}
                onMouseEnter={e => { if(effectiveStock > 0) e.currentTarget.style.background = '#fa8900' }} onMouseLeave={e => { if(effectiveStock > 0) e.currentTarget.style.background = '#ffa41c' }}
               >
                 {t('buyNow')}
               </button>

              {/* Local Ethiopian Social Commerce Buttons */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.25rem' }}>
                <button 
                  type="button" 
                  onClick={openTelegramShare}
                  title="Order or inquire on Telegram"
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
                    padding: '0.55rem 0.5rem', background: '#229ED9', color: 'white', border: 'none',
                    borderRadius: '100px', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer'
                  }}
                >
                  <Send size={14} /> Telegram
                </button>
                <button 
                  type="button" 
                  onClick={openWhatsAppShare}
                  title="Order or inquire on WhatsApp"
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
                    padding: '0.55rem 0.5rem', background: '#25D366', color: 'white', border: 'none',
                    borderRadius: '100px', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer'
                  }}
                >
                  <Phone size={14} /> WhatsApp
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowChatModal(true)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  gap: '0.5rem', padding: '0.55rem', background: 'var(--surface-secondary)', color: 'var(--brand-primary-700)',
                  border: '1px solid var(--brand-primary-200)', borderRadius: '100px', fontSize: '0.8125rem',
                  fontWeight: 600, cursor: 'pointer', marginTop: '0.25rem'
                }}
              >
                <MessageSquare size={14} /> Ask Seller a Question
              </button>
            </div>

             <div style={{ fontSize: '0.75rem', color: 'var(--gray-600)', display: 'grid', gridTemplateColumns: '70px 1fr', gap: '0.25rem', marginBottom: '1rem' }}>
               <span>{t('shipsFrom')}</span> <span style={{ color: 'var(--gray-900)' }}>{product.vendor?.city || product.vendor?.location || t('sellerLocationNotProvided')}</span>
               <span>{t('soldBy')}</span> <span style={{ color: 'var(--brand-primary-700)' }}>{product.vendor?.shop_name || t('gebeya')}</span>
               <span>{t('returnsLabel')}</span> <span style={{ color: 'var(--brand-primary-700)' }}>{product.return_policy || t('returnDetailsContactSupport')}</span>
               <span>{t('payment')}</span> <span style={{ color: 'var(--brand-primary-700)' }}>{t('paymentMethodsAtCheckout')}</span>
             </div>

            {user && (
              <div style={{ borderTop: '1px solid var(--gray-200)', paddingTop: '1rem' }}>
                <button 
                  onClick={handleToggleWishlist}
                  style={{ width: '100%', textAlign: 'left', background: 'transparent', border: '1px solid var(--gray-300)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', fontSize: '0.875rem', color: 'var(--gray-900)', display: 'flex', alignItems: 'center', gap: '0.5rem', boxShadow: 'var(--shadow-xs)', cursor: 'pointer' }}
                >
                  <Heart size={16} fill={isInWishlist(product.id) ? 'var(--error-500)' : 'none'} color={isInWishlist(product.id) ? 'var(--error-500)' : 'currentColor'} /> 
                   {isInWishlist(product.id) ? t('removeFromList') : t('addToList')}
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
               <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>{t('customerReviews')}</h2>
               <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                 <StarRating rating={avgRating} size={20} showCount={false} />
                 <span style={{ fontSize: '1.125rem', fontWeight: 600 }}>
                   {avgRating > 0 ? t('outOf5', { rating: avgRating.toFixed(1) }) : t('noRatingsYet')}
                 </span>
               </div>
               <div style={{ color: 'var(--gray-600)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>{t('globalRatings', { count: reviews.length })}</div>
              
              <div style={{ borderTop: '1px solid var(--gray-200)', paddingTop: '1.5rem', marginTop: '1.5rem' }}>
                 <h3 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>{t('reviewThisProduct')}</h3>
                 <p style={{ color: 'var(--gray-600)', fontSize: '0.875rem', marginBottom: '1rem' }}>Verified buyers can share their thoughts after delivery.</p>
                 {user ? (
                   <button onClick={() => setShowReviewForm(!showReviewForm)} style={{ width: '100%', padding: '0.5rem', background: 'var(--bg-card)', color: 'var(--text-main)', border: '1px solid var(--border-light)', borderRadius: '100px', fontSize: '0.9375rem', fontWeight: 500, boxShadow: 'var(--shadow-xs)', cursor: 'pointer' }}>
                     {t('writeCustomerReview')}
                   </button>
                 ) : (
                   <Link
                     to={`/auth?redirect=/product/${product?.id || id}#reviews`}
                     className="btn-primary"
                     style={{
                       width: '100%',
                       padding: '0.625rem 1rem',
                       background: 'var(--brand-primary)',
                       color: 'white',
                       borderRadius: '100px',
                       fontSize: '0.9375rem',
                       fontWeight: 700,
                       textAlign: 'center',
                       textDecoration: 'none',
                       display: 'flex',
                       alignItems: 'center',
                       justifyContent: 'center',
                       gap: '0.5rem',
                       boxShadow: '0 4px 12px rgba(223, 138, 51, 0.25)',
                       border: 'none',
                       cursor: 'pointer'
                     }}
                   >
                     <User size={16} />
                     <span>{t('signInToReview')}</span>
                   </Link>
                 )}
              </div>
            </div>

            {/* Review List & Form */}
            <div>
              {showReviewForm && (
                 <form onSubmit={handleSubmitReview} style={{ background: 'var(--gray-50)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', marginBottom: '2rem', border: '1px solid var(--gray-200)' }}>
                   <h3 style={{ fontWeight: 700, marginBottom: '1rem' }}>{t('createReview')}</h3>
                   <div style={{ marginBottom: '1rem' }}>
                     <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem', fontSize: '0.875rem' }}>{t('overallRating')}</label>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      {[1, 2, 3, 4, 5].map(i => (
                        <button key={i} type="button" onClick={() => setReviewForm({ ...reviewForm, rating: i })} style={{ cursor: 'pointer', background: 'none', border: 'none', padding: 0 }}>
                          <Star size={28} fill={i <= reviewForm.rating ? '#f59e0b' : 'none'} color={i <= reviewForm.rating ? '#f59e0b' : 'var(--gray-300)'} />
                        </button>
                      ))}
                    </div>
                  </div>
                   <div style={{ marginBottom: '1rem' }}>
                     <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem', fontSize: '0.875rem' }}>{t('addWrittenReview')}</label>
                     <textarea value={reviewForm.comment} onChange={e => setReviewForm({ ...reviewForm, comment: e.target.value })} style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-md)', minHeight: '100px', outline: 'none' }} placeholder={t('reviewLikeDislike')} />
                   </div>
                   <button type="submit" className="btn-primary" style={{ padding: '0.5rem 1.5rem' }}>{t('submit')}</button>
                 </form>
              )}

               <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem' }}>{t('topReviews')}</h3>
               {reviews.length === 0 ? (
                 <p style={{ color: 'var(--gray-500)' }}>{t('noCustomerReviewsYet')}</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {reviews.map(review => (
                    <div key={review.id}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--gray-200)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--gray-600)' }}>{(review.user as any)?.full_name?.[0]?.toUpperCase() || 'U'}</span>
                        </div>
                        <span style={{ fontWeight: 500, fontSize: '0.9375rem' }}>{(review.user as any)?.full_name || 'Customer'}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <StarRating rating={review.rating} size={14} showCount={false} />
                        <span style={{ fontWeight: 700, fontSize: '0.875rem' }}>{t('verifiedPurchase')}</span>
                      </div>
                      <div style={{ color: 'var(--gray-500)', fontSize: '0.8125rem', marginBottom: '0.5rem' }}>{t('reviewedInEthiopia', { date: new Date(review.created_at).toLocaleDateString() })}</div>
                       <p style={{ color: 'var(--gray-900)', fontSize: '0.9375rem', lineHeight: 1.5 }}>
                         {sanitizeText(review.comment)}
                       </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {(relatedProducts.length > 0 || recentProducts.length > 0) && (
          <div style={{ marginTop: '3rem', display: 'grid', gap: '2.5rem' }}>
            {relatedProducts.length > 0 && (
              <section>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>You may also like</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
                  {relatedProducts.map(related => (
                    <Link key={related.id} to={`/product/${related.id}`} style={{ color: 'inherit', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-md)', overflow: 'hidden', textDecoration: 'none', background: 'white' }}>
                      <ImageWithFallback src={related.image_url} alt={related.name} style={{ display: 'block', width: '100%', aspectRatio: '1 / 1', objectFit: 'cover' }} width={320} />
                      <div style={{ padding: '0.75rem' }}>
                        <div className="line-clamp-2" style={{ fontWeight: 600, fontSize: '0.875rem', minHeight: '2.5rem' }}>{related.name}</div>
                        <div style={{ marginTop: '0.5rem', fontWeight: 700 }}>{formatPrice(related.price)}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
            {recentProducts.length > 0 && (
              <section>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>Recently viewed</h2>
                <div style={{ display: 'flex', gap: '0.75rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
                  {recentProducts.map(recent => (
                    <Link key={recent.id} to={`/product/${recent.id}`} style={{ flex: '0 0 150px', color: 'inherit', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-md)', overflow: 'hidden', textDecoration: 'none', background: 'white' }}>
                      <ImageWithFallback src={recent.image_url} alt={recent.name} style={{ display: 'block', width: '100%', height: '120px', objectFit: 'cover' }} width={240} />
                      <div className="line-clamp-2" style={{ padding: '0.625rem', fontSize: '0.8125rem', fontWeight: 600 }}>{recent.name}</div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
      
      {/* Buyer-Seller Inquiry Modal */}
      {showChatModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: 'white', borderRadius: '16px', maxWidth: '480px', width: '100%', padding: '1.75rem', position: 'relative', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
            <button
              onClick={() => setShowChatModal(false)}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)' }}
            >
              <X size={20} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ background: 'var(--brand-primary-50)', color: 'var(--brand-primary-700)', padding: '10px', borderRadius: '12px' }}>
                <MessageSquare size={22} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 700 }}>Ask the Seller</h3>
                <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--gray-600)' }}>
                  Inquire about {product.name} ({product.vendor?.shop_name || 'Seller'})
                </p>
              </div>
            </div>

            <form onSubmit={handleSendVendorInquiry} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                  Your Phone / Telegram / Email
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 0911234567 or @telegram_user"
                  value={chatContact}
                  maxLength={254}
                  onChange={e => setChatContact(e.target.value)}
                  style={{ width: '100%', padding: '0.625rem', borderRadius: '8px', border: '1px solid var(--gray-300)', fontSize: '0.875rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                  Your Question or Message
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Ask about size availability, color options, condition, or delivery details..."
                  value={chatMessage}
                  maxLength={2000}
                  onChange={e => setChatMessage(e.target.value)}
                  style={{ width: '100%', padding: '0.625rem', borderRadius: '8px', border: '1px solid var(--gray-300)', fontSize: '0.875rem', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowChatModal(false)}
                  style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--surface-tertiary)', color: 'var(--text-main)', cursor: 'pointer', fontWeight: 500 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={chatSending}
                  style={{ padding: '0.5rem 1.25rem', borderRadius: '8px', border: 'none', background: 'var(--brand-primary)', color: 'white', cursor: 'pointer', fontWeight: 600 }}
                >
                  {chatSending ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sticky Mobile Purchase Bar */}
      <div className="product-mobile-sticky-bar">
        <div className="product-mobile-sticky-price">
          <span>{formatPrice(effectivePrice)}</span>
          {effectiveStock <= 0 && <small>{t('outOfStock')}</small>}
        </div>
        <button
          type="button"
          className="btn-primary product-mobile-sticky-cta"
          disabled={effectiveStock === 0}
          onClick={handleAddToCart}
        >
          <ShoppingCart size={16} />
          <span>{effectiveStock === 0 ? t('outOfStock') : (added ? t('addedToCart') : t('addToCart'))}</span>
        </button>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .product-layout { grid-template-columns: 1fr 300px !important; }
          .product-layout > div:first-child { grid-column: 1 / -1; position: static !important; }
        }
        @media (max-width: 768px) {
          .product-layout { grid-template-columns: 1fr !important; }
          .reviews-layout { grid-template-columns: 1fr !important; gap: 1.5rem !important; }
          .product-detail-shell { padding-bottom: 8.5rem !important; }
        }
      `}</style>
    </div>
  )
}
