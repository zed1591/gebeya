import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, ShoppingCart, Check, Scale } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/useAuth'
import { useWishlist } from '../hooks/useWishlist'
import { useCompare } from '../lib/compare'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../hooks/useLanguage'
import { useCurrency } from '../lib/currency'
import { translateCategoryName } from '../lib/i18n'
import { resolveMarketplaceImageUrl } from '../lib/imageFallbacks'
import ImageWithFallback from './ImageWithFallback'
import StarRating from './StarRating'
import type { Product } from '../types/database'

interface ProductCardProps {
  product: Product
  rating?: { avg: number; count: number }
  badgeText?: string
  showQuickAdd?: boolean
}

/** Unified accessible storefront product card with discount badge, wishlist toggle, and quick add-to-cart. */
export default function ProductCard({
  product,
  rating,
  badgeText,
  showQuickAdd = true,
}: ProductCardProps) {
  const { addToCart } = useCart()
  const { user } = useAuth()
  const { isInWishlist, addToWishlist, removeFromWishlist, items: wishlistItems } = useWishlist()
  const { isCompared, toggleItem: toggleCompare } = useCompare()
  const { showToast } = useToast()
  const { t, language } = useLanguage()
  const { formatPrice } = useCurrency()
  const [adding, setAdding] = useState(false)
  const [justAdded, setJustAdded] = useState(false)

  const productHref = `/product/${product.id}`
  const hasDiscount = Boolean(product.compare_at_price && product.compare_at_price > product.price)
  const discountPercent = hasDiscount && product.compare_at_price
    ? Math.max(1, Math.round((1 - product.price / product.compare_at_price) * 100))
    : 0
  const inWishlist = isInWishlist(product.id)
  const compared = isCompared(product.id)

  const handleToggleCompare = () => {
    const res = toggleCompare(product, rating)
    if (res === 'full') showToast('info', 'You can compare up to 4 products at once.')
    else if (res === 'added') showToast('success', `${product.name} added to compare`)
  }

  const handleQuickAdd = async () => {
    if (product.stock <= 0 || adding) return
    setAdding(true)
    const ok = await addToCart(product.id, 1)
    setAdding(false)
    if (!ok) {
      showToast('error', 'Could not add this product to your cart. Please try again.')
      return
    }
    setJustAdded(true)
    showToast('success', `${product.name} — ${t('addedToCart')}`)
    window.setTimeout(() => setJustAdded(false), 1600)
  }

  const handleToggleWishlist = async () => {
    if (!user) {
      showToast('info', t('signInToSaveWishlist') || 'Sign in to save items to your wishlist.')
      return
    }
    if (inWishlist) {
      const existing = wishlistItems.find(item => item.product_id === product.id)
      if (existing) {
        await removeFromWishlist(existing.id)
        showToast('success', t('removedFromWishlist'))
      }
      return
    }
    await addToWishlist(product.id)
    showToast('success', t('addedToWishlist'))
  }

  const categoryLabel = product.category?.name
    ? translateCategoryName(product.category.name, language)
    : t('localPick')

  return (
    <article className="product-card">
      <div className="product-image-container">
        <Link to={productHref} className="product-card-media-link" aria-label={product.name}>
          <ImageWithFallback
            src={resolveMarketplaceImageUrl(product.image_url, `${product.category?.name || ''} ${product.name}`)}
            alt={product.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </Link>

        {hasDiscount ? (
          <span className="product-badge product-badge--sale">
            {t('offPercent', { percent: discountPercent })}
          </span>
        ) : badgeText ? (
          <span className="product-badge">{badgeText}</span>
        ) : null}

        <button
          type="button"
          className={`wishlist-btn ${inWishlist ? 'wishlist-btn--active' : ''}`}
          onClick={handleToggleWishlist}
          aria-label={inWishlist ? `${t('removeFromWishlist')}: ${product.name}` : `${t('addToWishlist')}: ${product.name}`}
          aria-pressed={inWishlist}
        >
          <Heart
            size={17}
            fill={inWishlist ? 'var(--error-500)' : 'none'}
            color={inWishlist ? 'var(--error-500)' : 'currentColor'}
          />
        </button>
        <button
          type="button"
          className={`compare-card-btn ${compared ? 'compare-card-btn--active' : ''}`}
          onClick={handleToggleCompare}
          aria-label={compared ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
          aria-pressed={compared}
          title={compared ? 'Remove from compare' : 'Add to compare'}
        >
          <Scale size={14} />
        </button>
      </div>

      <div className="product-info">
        <div className="product-card-meta-row">
          <span className="eyebrow">{categoryLabel}</span>
          {product.vendor?.shop_name && (
            <span className="product-vendor-tag" title={product.vendor.shop_name}>
              {product.vendor.shop_name}
            </span>
          )}
        </div>

        <Link to={productHref} className="product-card-title-link">
          <h3 className="product-title">{product.name}</h3>
        </Link>

        {rating && rating.count > 0 && (
          <div className="product-rating">
            <StarRating rating={rating.avg} count={rating.count} size={14} />
          </div>
        )}

        <div className="product-price-row">
          <div className="product-price-group">
            <span className="product-price">{formatPrice(product.price)}</span>
            {hasDiscount && product.compare_at_price != null && (
              <span className="product-compare-price">{formatPrice(product.compare_at_price)}</span>
            )}
          </div>
          <span className={`product-stock ${product.stock <= 0 ? 'product-stock--out' : product.stock <= 10 ? 'product-stock--low' : ''}`}>
            {product.stock <= 0
              ? t('outOfStock')
              : product.stock > 10
              ? t('inStock')
              : t('onlyXLeft', { count: product.stock })}
          </span>
        </div>

        {showQuickAdd && (
          <button
            type="button"
            className={`product-quick-add ${justAdded ? 'product-quick-add--added' : ''}`}
            disabled={product.stock <= 0 || adding}
            onClick={handleQuickAdd}
          >
            {justAdded ? <Check size={15} /> : <ShoppingCart size={15} />}
            <span>
              {product.stock <= 0
                ? t('outOfStock')
                : justAdded
                ? t('added')
                : t('addToCart')}
            </span>
          </button>
        )}
      </div>
    </article>
  )
}
