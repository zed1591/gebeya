import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag, ShieldCheck, Info, Truck } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/useAuth'
import { useWishlist } from '../hooks/useWishlist'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../hooks/useLanguage'
import { useCurrency } from '../lib/currency'
import { SHIPPING_ZONES, estimateShippingFee } from '../lib/b2b'
import ImageWithFallback from '../components/ImageWithFallback'
import SEO from '../components/SEO'

export default function Cart() {
  const { items, loading, updateQuantity, removeFromCart, total, itemCount } = useCart()
  const { addToWishlist } = useWishlist()
  const { user, loading: authLoading } = useAuth()
  const { showToast } = useToast()
  const { t } = useLanguage()
  const { formatPrice } = useCurrency()
  const [zoneId, setZoneId] = useState(SHIPPING_ZONES[0].id)
  const shippingEst = estimateShippingFee(zoneId, total)

  if (authLoading || loading) {
    return (
      <div className="container" style={{ paddingBlock: '2rem' }}>
        <div className="cart-layout">
          <div><div className="skeleton" style={{ height: '400px', borderRadius: 'var(--radius-lg)' }} /></div>
          <div><div className="skeleton" style={{ height: '200px', borderRadius: 'var(--radius-lg)' }} /></div>
        </div>
      </div>
    )
  }

  const handleSaveForLater = async (productId: string) => {
    await addToWishlist(productId)
    showToast('success', t('saveForLater'))
  }

  if (items.length === 0) {
    return (
      <div style={{ background: 'var(--bg-main)', minHeight: '100vh', padding: '2rem 0' }}>
        <SEO title="Shopping Cart | MudayHub" noindex={true} />
        <div className="container">
          <div style={{ background: 'var(--bg-card)', padding: '4rem 2rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)', textAlign: 'center', boxShadow: 'var(--shadow-sm)' }}>
             <div style={{ width: '120px', height: '120px', background: 'var(--gray-50)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 2rem' }}>
               <ShoppingBag size={48} color="var(--gray-400)" />
             </div>
             <h1 style={{ marginBottom: '1rem', fontSize: '1.75rem', fontWeight: 700 }}>{t('cartEmptyTitle')}</h1>
             <p style={{ color: 'var(--gray-500)', marginBottom: '2rem', maxWidth: '400px', margin: '0 auto 2rem' }}>
               {t('cartEmptyDescLong')}
             </p>
            <Link to="/products">
              <button className="btn-primary" style={{ padding: '0.75rem 2rem' }}>
                Continue Shopping
              </button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const freeShippingThreshold = 2000
  const progressToFreeShipping = Math.min((total / freeShippingThreshold) * 100, 100)

  return (
    <div style={{ padding: '2rem 0', background: 'var(--bg-main)', minHeight: '100vh' }}>
      <SEO title="Shopping Cart | MudayHub" noindex={true} />
      <div className="container">
        
        <div className="cart-layout">
          
          {/* Left Column: Cart Items */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>{t('shoppingCart')}</h1>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{t('price')}</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {items.map(item => (
                <div key={item.id} className="cart-item-row" style={{ display: 'flex', gap: '1.5rem', paddingBottom: '1.5rem', borderBottom: '1px solid var(--border-light)' }}>
                   
                   {/* Product Image */}
                   <div style={{ display: 'flex', gap: '1rem', flexShrink: 0 }}>
                      <Link to={`/product/${item.product_id}`} className="cart-item-image-wrapper" style={{ width: '140px', height: '140px', background: 'var(--surface-tertiary)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                        <ImageWithFallback src={item.product?.image_url} alt={item.product?.name || 'Product'} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                      </Link>
                   </div>

                   {/* Details */}
                   <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                     <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                       <Link to={`/product/${item.product_id}`} style={{ textDecoration: 'none', flex: '1 1 200px' }}>
                        <h3 className="line-clamp-2" style={{ fontWeight: 600, fontSize: '1.125rem', color: 'var(--text-main)', lineHeight: 1.4, marginBottom: '0.25rem' }}>
                            {item.product?.name}
                          </h3>
                          {item.variant_label && (
                            <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{item.variant_label}</div>
                          )}
                       </Link>
                       <div style={{ fontWeight: 700, fontSize: '1.25rem', color: 'var(--text-main)' }}>
                          {formatPrice(((item.unit_price != null ? item.unit_price : (item.product?.price || 0)) * item.quantity))}
                       </div>
                     </div>
                     
                      {item.product?.stock === 0 ? (
                        <div style={{ color: 'var(--error-600)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem' }}>{t('soldOut')}</div>
                      ) : item.product?.stock <= 10 ? (
                        <div style={{ color: 'var(--warning-600)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem' }}>{t('onlyXLeft', { count: item.product?.stock })}</div>
                      ) : (
                        <div style={{ color: 'var(--success-600)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem' }}>{t('inStock')}</div>
                      )}
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '1rem' }}>
                         {t('eligibleFreeShipping')}
                      </div>

                      <div className="cart-item-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: 'auto', flexWrap: 'wrap' }}>
                        <select 
                          value={item.quantity}
                          onChange={e => updateQuantity(item.id, Number(e.target.value))}
                          disabled={item.product?.stock === 0}
                          style={{ padding: '0.375rem 1rem 0.375rem 0.5rem', background: 'var(--gray-50)', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-md)', outline: 'none', boxShadow: 'var(--shadow-xs)', opacity: item.product?.stock === 0 ? 0.5 : 1, cursor: item.product?.stock === 0 ? 'not-allowed' : 'pointer' }}
                        >
                          {item.product?.stock > 0 ? [...Array(Math.min(10, item.product.stock))].map((_, i) => (
                            <option key={i+1} value={i+1}>{t('quantityLabel', { count: i+1 })}</option>
                          )) : null}
                        </select>
                       
                       <div className="cart-divider" style={{ width: '1px', height: '16px', background: 'var(--gray-300)' }} />
                       <button onClick={() => removeFromCart(item.id)} style={{ color: 'var(--brand-primary-700)', fontSize: '0.8125rem', cursor: 'pointer', background: 'none', border: 'none', padding: '0.25rem' }}>{t('delete')}</button>
                       <div className="cart-divider" style={{ width: '1px', height: '16px', background: 'var(--gray-300)' }} />
                       <button onClick={() => handleSaveForLater(item.product_id)} style={{ color: 'var(--brand-primary-700)', fontSize: '0.8125rem', cursor: 'pointer', background: 'none', border: 'none', padding: '0.25rem' }}>{t('saveForLater')}</button>
                        <div className="cart-divider" style={{ width: '1px', height: '16px', background: 'var(--gray-300)' }} />
                         <button onClick={() => {
                           const shareData = { title: item.product?.name || 'Product', text: t('shareText'), url: window.location.origin + '/product/' + item.product_id }
                           if (navigator.share) { navigator.share(shareData).catch(() => {}) } else { navigator.clipboard.writeText(shareData.url).then(() => showToast('success', t('linkCopied'))) }
                         }} style={{ color: 'var(--brand-primary-700)', fontSize: '0.8125rem', cursor: 'pointer', background: 'none', border: 'none', padding: '0.25rem' }}>{t('share')}</button>
                      </div>
                   </div>
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'right', marginTop: '1.5rem', fontSize: '1.125rem' }}>
              {t('subtotalXItems', { count: itemCount, itemsLabel: t('items') })}: <span style={{ fontWeight: 700 }}>{formatPrice(total)}</span>
            </div>
          </div>

          {/* Right Column: Checkout Box */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', position: 'sticky', top: '100px', boxShadow: 'var(--shadow-sm)' }}>
               
               {/* Progress to Free Shipping */}
               {total < freeShippingThreshold ? (
                 <div style={{ marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--success-700)', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                      <Info size={16} /> {t('addXForFreeShipping', { amount: formatPrice(freeShippingThreshold - total) })}
                    </div>
                   <div style={{ width: '100%', height: '8px', background: 'var(--gray-200)', borderRadius: '4px', overflow: 'hidden' }}>
                     <div style={{ width: `${progressToFreeShipping}%`, height: '100%', background: 'var(--success-500)', transition: 'width 0.3s ease' }} />
                   </div>
                 </div>
               ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--success-700)', fontWeight: 600, fontSize: '0.875rem', marginBottom: '1.5rem' }}>
                    <ShieldCheck size={18} /> {t('orderQualifiesFreeShipping')}
                  </div>
               )}

                <div style={{ fontSize: '1.125rem', marginBottom: '0.85rem' }}>
                  {t('subtotalXItems', { count: itemCount, itemsLabel: t('items') })}: <span style={{ fontWeight: 700 }}>{formatPrice(total)}</span>
                </div>

                {/* Live Delivery Fee & ETA Estimator */}
                <div className="cart-shipping-est">
                  <div className="cart-shipping-est__head">
                    <Truck size={15} />
                    <span>Estimate Delivery</span>
                  </div>
                  <select
                    value={zoneId}
                    onChange={e => setZoneId(e.target.value)}
                    aria-label="Select delivery zone"
                    className="cart-shipping-est__select"
                  >
                    {SHIPPING_ZONES.map(z => (
                      <option key={z.id} value={z.id}>{z.label}</option>
                    ))}
                  </select>
                  <div className="cart-shipping-est__meta">
                    <span>ETA: {shippingEst.zone.eta}</span>
                    <strong style={{ color: shippingEst.isFree ? 'var(--success-600)' : 'var(--text-main)' }}>
                      {shippingEst.isFree ? 'FREE' : formatPrice(shippingEst.fee)}
                    </strong>
                  </div>
                  <div className="cart-shipping-est__total">
                    <span>Estimated Total</span>
                    <span>{formatPrice(total + shippingEst.fee)}</span>
                  </div>
                </div>

                <Link to={user ? '/checkout' : '/auth?redirect=/checkout'} style={{ display: 'block' }}>
                  <button className="btn-accent" style={{ width: '100%', padding: '0.875rem', fontSize: '1rem' }}>
                    {user ? t('proceedCheckout') : 'Sign in to checkout'}
                  </button>
                </Link>

               <div style={{ borderTop: '1px solid var(--gray-200)', marginTop: '1.5rem', paddingTop: '1.5rem' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.75rem' }}>{t('relatedToCartItems')}</h3>
                 {/* Mock recommendation */}
                 <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    <div style={{ width: '60px', height: '60px', background: 'var(--surface-tertiary)', borderRadius: 'var(--radius-sm)' }}>
                      <ImageWithFallback src="https://images.unsplash.com/photo-1559525839-b184a4d698c7?w=200&h=200&fit=crop" alt="Recommended product" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                     <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--brand-primary-700)', lineHeight: 1.2, marginBottom: '0.25rem' }}>{t('traditionalCoffeeCups')}</div>
                      <div style={{ fontSize: '0.875rem', fontWeight: 700 }}>450 ETB</div>
                    </div>
                 </div>
               </div>
            </div>

            {/* Buyer Protection Card */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
               <h3 style={{ fontSize: '0.875rem', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)' }}>
                 <ShieldCheck size={16} color="var(--success-600)" /> {t('gebeyaPurchaseProtection')}
               </h3>
               <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                 {t('gebeyaPurchaseProtectionDesc')}
               </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
