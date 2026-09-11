import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Loader2, CreditCard, Smartphone, Building, Lock, AlertCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/useAuth'
import { validators } from '../lib/validation'
import { useLanguage } from '../hooks/useLanguage'
import { formatPrice } from '../lib/utils'
import { PAYMENT_LABELS } from '../lib/payments'
import type { PaymentMethod } from '../lib/payments'
import { sendEmail, orderConfirmationEmail, sendNotification } from '../lib/email'
import { validateCoupon, type CouponValidation } from '../lib/coupons'
import { throttle } from '../lib/signing'
import { createCheckoutOrder } from '../lib/checkout'
import ImageWithFallback from '../components/ImageWithFallback'

export default function Checkout() {
  const navigate = useNavigate()
  const { items, total, clearCart } = useCart()
  const { user } = useAuth()
  const { t } = useLanguage()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('telebirr')
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: 'Addis Ababa'
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [stockError, setStockError] = useState<string | null>(null)
  const [paymentRef, setPaymentRef] = useState<string | undefined>(undefined)
  const [paymentStatus, setPaymentStatus] = useState<string | undefined>(undefined)
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidation | null>(null)
  const [couponError, setCouponError] = useState<string | null>(null)
  const [applyingCoupon, setApplyingCoupon] = useState(false)

  const subtotal = total
  const discount = appliedCoupon?.discount ?? 0
  const discountedSubtotal = Math.max(0, subtotal - discount)
  const deliveryFee = discountedSubtotal >= 2000 ? 0 : 150
  const grandTotal = discountedSubtotal + deliveryFee

  const applyCoupon = async () => {
    setCouponError(null)
    const code = couponInput.trim()
    if (!code) return
    if (!throttle('checkout:applyCoupon', 500)) {
      setCouponError(t('slowDownRetry'))
      return
    }
    setApplyingCoupon(true)
    try {
      const res = await validateCoupon(code, subtotal)
      if (!res.ok || !res.data) {
        setAppliedCoupon(null)
        setCouponError(res.error || t('invalidCoupon'))
      } else {
        setAppliedCoupon(res.data)
        setCouponError(null)
      }
    } finally {
      setApplyingCoupon(false)
    }
  }

  const removeCoupon = () => {
    setAppliedCoupon(null)
    setCouponInput('')
    setCouponError(null)
  }

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        navigate('/account')
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [success, navigate])

  useEffect(() => {
    if (!user && !success) {
      navigate('/cart')
    }
  }, [user, success, navigate])

  useEffect(() => {
    if (items.length === 0 && !success) {
      navigate('/cart')
    }
  }, [items, success, navigate])

  const validateAddress = () => {
    const newErrors: Record<string, string> = {}
    if (!formData.fullName.trim()) newErrors.fullName = 'Please enter a name.'
    else if (!validators.fullName(formData.fullName)) newErrors.fullName = 'Please enter your full name (first and last).'
    
    if (!formData.phone.trim()) newErrors.phone = 'Please enter a phone number.'
    else if (!validators.phone(formData.phone)) newErrors.phone = 'Please enter a valid Ethiopian phone number (+251 9XXXXXXXX or 09XXXXXXXX).'
    
    if (!formData.address.trim()) newErrors.address = 'Please enter a street address.'
    else if (!validators.address(formData.address)) newErrors.address = 'Address must be at least 10 characters.'
    
    if (!formData.city.trim()) newErrors.city = 'Please select a city.'
    
    setErrors(newErrors)
    if (Object.keys(newErrors).length === 0) setActiveStep(2)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setLoading(true)
    try {
      // All checkout-critical state is calculated and persisted in one
      // server-side transaction. Cart prices and totals are display-only.
      const checkout = await createCheckoutOrder({
        shippingAddress: formData.address,
        city: formData.city,
        phone: formData.phone,
        paymentMethod,
        couponCode: appliedCoupon?.code,
      })
      setStockError(null)
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', checkout.orderId)
        .single()
      if (orderError || !order) throw new Error('Order was created but could not be loaded. Please check your account.')
      const { data: orderItems } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', checkout.orderId)

      setPaymentRef(checkout.providerReference)
      setPaymentStatus(checkout.paymentStatus)

      // 7) Confirmation email + in-app notification (best-effort). These must
      // not block a successful order if the email/notification tables or
      // functions aren't configured yet.
      try {
        await sendEmail(orderConfirmationEmail({
          user: { full_name: formData.fullName, email: user.email || '' },
          order: { ...order, payment_status: checkout.paymentStatus } as any,
          items: (orderItems ?? []) as any,
          total: checkout.total,
        }))
      } catch (e) {
        console.warn('Order confirmation email failed:', e)
      }
      try {
        await sendNotification(user.id, 'Order confirmed', `Order #${order.id.slice(0, 8)} for ${formatPrice(checkout.total)}.`)
      } catch (e) {
        console.warn('Order notification failed:', e)
      }

      await clearCart()
      setSuccess(true)
    } catch (err) {
      console.error('Order error:', err)
      setErrors({ submit: err instanceof Error ? err.message : t('orderProcessingError') })
      setActiveStep(3)
    } finally {
      setLoading(false)
    }
  }

  const paymentOptions = [
    { id: 'telebirr' as PaymentMethod, name: 'Telebirr', icon: Smartphone, desc: 'Pay via Telebirr app' },
    { id: 'cbebirr' as PaymentMethod, name: 'CBE Birr', icon: Building, desc: 'Pay via CBE Birr app' },
    { id: 'cod' as PaymentMethod, name: 'Cash on Delivery (COD)', icon: CreditCard, desc: 'Pay with cash upon delivery' }
  ]

  const paymentPending = paymentStatus === 'pending' || paymentStatus === 'processing' || paymentStatus === undefined

  if (success) {
    return (
      <div style={{ background: 'var(--surface-secondary)', minHeight: '100vh', padding: '4rem 0' }}>
        <div className="container" style={{ maxWidth: '600px', margin: '0 auto', background: 'white', padding: '3rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', textAlign: 'center' }}>
          <div style={{ width: '64px', height: '64px', background: 'var(--success-100)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
            <Check size={32} color="var(--success-600)" />
          </div>
          <h1 style={{ color: 'var(--success-700)', fontSize: '1.5rem', marginBottom: '1rem' }}>{t('orderPlacedThanks')}</h1>
          <p style={{ color: 'var(--gray-900)', fontSize: '1.125rem', marginBottom: '0.5rem' }}>{t('confirmationEmail')}</p>

          {paymentMethod === 'cod' ? (
            <p style={{ color: 'var(--gray-600)', marginBottom: '2rem' }}>
              {t('cashReady')}
            </p>
          ) : paymentStatus === 'completed' ? (
            <p style={{ color: 'var(--success-600)', marginBottom: '2rem' }}>
              {t('paymentReceivedVia', { method: PAYMENT_LABELS[paymentMethod] })}
            </p>
          ) : (
            <div style={{
              background: 'var(--gray-50)', border: '1px solid var(--gray-200)', borderRadius: '8px',
              padding: '1rem', marginBottom: '1.5rem', textAlign: 'left'
            }}>
              <p style={{ fontWeight: 700, marginBottom: '0.5rem' }}>
                {t('completePaymentVia', { method: PAYMENT_LABELS[paymentMethod] })}
              </p>
              <p style={{ color: 'var(--gray-600)', fontSize: '0.875rem', lineHeight: 1.6, marginBottom: '0.75rem' }}>
                 {t('openAppPay', { method: PAYMENT_LABELS[paymentMethod], amount: formatPrice(grandTotal) })}
                {paymentRef && <> {t('useReference', { ref: paymentRef })}.</>}
              </p>
              {paymentPending && <p style={{ color: 'var(--gray-600)', fontSize: '0.8125rem', margin: 0 }}>
                Payment is confirmed automatically by the payment provider. Do not share your payment reference.
              </p>}
            </div>
          )}

          {errors.submit && (
            <p style={{ color: 'var(--error-600)', fontSize: '0.875rem', marginBottom: '1rem' }}>{errors.submit}</p>
          )}

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
             <Link to="/account"><button className="btn-secondary">{t('reviewRecentOrders')}</button></Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ background: '#f6f6f6', minHeight: '100vh' }}>
      
      {/* Checkout Header */}
      <div style={{ background: 'linear-gradient(to bottom, #fafafa, #f1f1f1)', borderBottom: '1px solid #dcdcdc', padding: '1rem 0' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 400, color: '#333' }}>{t('checkout')}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#555' }}>
            <Lock size={20} /> <span style={{ fontSize: '1.25rem', fontWeight: 600 }}>{t('secureCheckout')}</span>
          </div>
        </div>
      </div>

      <div className="container" style={{ padding: '2rem 0' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr minmax(300px, 340px)', gap: '1.5rem', alignItems: 'start' }}>
          
          {/* Left Column: Accordion Steps */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            
            {errors.submit && (
              <div style={{ border: '1px solid var(--error-500)', background: 'var(--error-50)', padding: '1rem', borderRadius: '4px', display: 'flex', gap: '1rem', alignItems: 'center', color: 'var(--error-700)' }}>
                <AlertCircle size={24} />
                <div>
                  <h4 style={{ fontWeight: 700 }}>{t('thereWasAProblem')}</h4>
                  <p>{errors.submit}</p>
                </div>
              </div>
            )}

            {stockError && (
              <div style={{ border: '1px solid var(--error-500)', background: 'var(--error-50)', padding: '1rem', borderRadius: '4px', display: 'flex', gap: '1rem', alignItems: 'center', color: 'var(--error-700)' }}>
                <AlertCircle size={24} />
                <div>
                  <h4 style={{ fontWeight: 700 }}>{t('stockUnavailable')}</h4>
                  <p>{stockError}</p>
                </div>
              </div>
            )}

            {/* Step 1: Shipping Address */}
            <div style={{ background: 'white', padding: '1rem 1.5rem', borderRadius: '8px', border: activeStep === 1 ? '1px solid var(--brand-primary)' : '1px solid var(--gray-300)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                 <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: activeStep === 1 ? 'var(--brand-primary-700)' : 'var(--gray-900)' }}>
                   1 <span style={{ marginLeft: '1rem' }}>{t('shippingAddress')}</span>
                 </h2>
                 {activeStep > 1 && <button onClick={() => setActiveStep(1)} style={{ color: 'var(--brand-primary-700)', fontSize: '0.875rem', cursor: 'pointer' }}>{t('change')}</button>}
              </div>

              {activeStep === 1 ? (
                <div style={{ marginTop: '1.5rem', paddingLeft: '2rem', maxWidth: '450px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                       <label style={{ display: 'block', fontWeight: 700, fontSize: '0.875rem', marginBottom: '0.25rem' }}>{t('fullNameLabel')}</label>
                      <input type="text" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} style={{ width: '100%', padding: '0.5rem', border: `1px solid ${errors.fullName ? 'var(--error-500)' : 'var(--gray-400)'}`, borderRadius: '4px', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)', outline: 'none' }} />
                      {errors.fullName && <div style={{ color: 'var(--error-600)', fontSize: '0.75rem', marginTop: '0.25rem' }}>{errors.fullName}</div>}
                    </div>
                    <div>
                       <label style={{ display: 'block', fontWeight: 700, fontSize: '0.875rem', marginBottom: '0.25rem' }}>{t('phoneNumberLabel')}</label>
                       <input type="text" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="e.g. 0911234567" style={{ width: '100%', padding: '0.5rem', border: `1px solid ${errors.phone ? 'var(--error-500)' : 'var(--gray-400)'}`, borderRadius: '4px', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)', outline: 'none' }} />
                      {errors.phone && <div style={{ color: 'var(--error-600)', fontSize: '0.75rem', marginTop: '0.25rem' }}>{errors.phone}</div>}
                    </div>
                    <div>
                       <label style={{ display: 'block', fontWeight: 700, fontSize: '0.875rem', marginBottom: '0.25rem' }}>{t('streetAddress')}</label>
                       <input type="text" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder={t('houseStreetArea')} style={{ width: '100%', padding: '0.5rem', border: `1px solid ${errors.address ? 'var(--error-500)' : 'var(--gray-400)'}`, borderRadius: '4px', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)', outline: 'none' }} />
                      {errors.address && <div style={{ color: 'var(--error-600)', fontSize: '0.75rem', marginTop: '0.25rem' }}>{errors.address}</div>}
                    </div>
                    <div>
                       <label style={{ display: 'block', fontWeight: 700, fontSize: '0.875rem', marginBottom: '0.25rem' }}>{t('city')}</label>
                      <select value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} style={{ width: '100%', padding: '0.5rem', border: `1px solid ${errors.city ? 'var(--error-500)' : 'var(--gray-400)'}`, borderRadius: '4px', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)', outline: 'none', background: 'var(--gray-50)' }}>
                        <option value="Addis Ababa">Addis Ababa</option>
                        <option value="Dire Dawa">Dire Dawa</option>
                        <option value="Adama">Adama</option>
                        <option value="Hawassa">Hawassa</option>
                        <option value="Bahir Dar">Bahir Dar</option>
                      </select>
                      {errors.city && <div style={{ color: 'var(--error-600)', fontSize: '0.75rem', marginTop: '0.25rem' }}>{errors.city}</div>}
                    </div>
                     <button type="button" onClick={validateAddress} className="btn-accent" style={{ marginTop: '1rem', width: 'fit-content', padding: '0.5rem 1rem', cursor: 'pointer' }}>
                       {t('useThisAddress')}
                     </button>
                  </div>
                </div>
              ) : activeStep > 1 && (
                <div style={{ paddingLeft: '2rem', marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--gray-900)' }}>
                  <p>{formData.fullName}</p>
                  <p>{formData.address}</p>
                  <p>{formData.city}</p>
                </div>
              )}
            </div>

            {/* Step 2: Payment Method */}
            <div style={{ background: 'white', padding: '1rem 1.5rem', borderRadius: '8px', border: activeStep === 2 ? '1px solid var(--brand-primary)' : '1px solid var(--gray-300)', opacity: activeStep < 2 ? 0.6 : 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                 <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: activeStep === 2 ? 'var(--brand-primary-700)' : 'var(--gray-900)' }}>
                   2 <span style={{ marginLeft: '1rem' }}>{t('paymentMethodStep')}</span>
                 </h2>
                 {activeStep > 2 && <button onClick={() => setActiveStep(2)} style={{ color: 'var(--brand-primary-700)', fontSize: '0.875rem', cursor: 'pointer' }}>{t('change')}</button>}
              </div>

              {activeStep === 2 && (
                <div style={{ marginTop: '1.5rem', paddingLeft: '2rem' }}>
                  <div style={{ border: '1px solid var(--gray-300)', borderRadius: '8px', overflow: 'hidden' }}>
                    {paymentOptions.map((opt, idx) => (
                      <div key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderBottom: idx !== paymentOptions.length - 1 ? '1px solid var(--gray-200)' : 'none', background: paymentMethod === opt.id ? 'var(--brand-primary-50)' : 'white', cursor: 'pointer' }} onClick={() => setPaymentMethod(opt.id)}>
                        <input type="radio" checked={paymentMethod === opt.id} onChange={() => setPaymentMethod(opt.id)} style={{ accentColor: 'var(--brand-primary)', width: '16px', height: '16px' }} />
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1 }}>
                          <opt.icon size={24} color={paymentMethod === opt.id ? 'var(--brand-primary)' : 'var(--gray-500)'} />
                          <div>
                            <div style={{ fontWeight: 700 }}>{opt.name}</div>
                            <div style={{ fontSize: '0.8125rem', color: 'var(--gray-600)' }}>{opt.desc}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                   <button type="button" onClick={() => setActiveStep(3)} className="btn-accent" style={{ marginTop: '1.5rem', padding: '0.5rem 1rem', cursor: 'pointer' }}>
                     {t('useThisPaymentMethod')}
                   </button>
                </div>
              )}
              {activeStep > 2 && (
                <div style={{ paddingLeft: '2rem', marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--gray-900)' }}>
                  <p style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {paymentMethod === 'cod' ? <CreditCard size={16} /> : <Smartphone size={16} />} 
                    {paymentOptions.find(p => p.id === paymentMethod)?.name}
                  </p>
                </div>
              )}
            </div>

            {/* Step 3: Review Items and Shipping */}
            <div style={{ background: 'white', padding: '1rem 1.5rem', borderRadius: '8px', border: activeStep === 3 ? '1px solid var(--brand-primary)' : '1px solid var(--gray-300)', opacity: activeStep < 3 ? 0.6 : 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                 <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: activeStep === 3 ? 'var(--brand-primary-700)' : 'var(--gray-900)' }}>
                   3 <span style={{ marginLeft: '1rem' }}>{t('itemsAndShipping')}</span>
                 </h2>
              </div>

              {activeStep === 3 && (
                <div style={{ marginTop: '1.5rem', paddingLeft: '2rem' }}>
                  <div style={{ border: '1px solid var(--gray-200)', borderRadius: '8px', padding: '1rem', marginBottom: '1.5rem' }}>
                     <div style={{ color: 'var(--success-700)', fontWeight: 700, fontSize: '1.125rem', marginBottom: '0.25rem' }}>
                       {t('deliveryTomorrow')}
                     </div>
                     <div style={{ color: 'var(--gray-600)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                       {t('itemsDispatchedByGebeya')}
                     </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {items.map(item => (
                        <div key={item.id} style={{ display: 'flex', gap: '1rem' }}>
                          <div style={{ width: '80px', height: '80px', background: 'var(--surface-tertiary)', borderRadius: '4px', flexShrink: 0 }}>
                            <ImageWithFallback src={item.product?.image_url} alt={item.product?.name || 'Product'} style={{ width: '100%', height: '100%', objectFit: 'contain' }} width={160} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--gray-900)' }}>{item.product?.name}</div>
                            <div style={{ color: 'var(--error-700)', fontWeight: 700, fontSize: '0.875rem', marginTop: '0.25rem' }}>{formatPrice(item.product?.price || 0)}</div>
                             <div style={{ fontSize: '0.875rem', color: 'var(--gray-700)', marginTop: '0.25rem' }}>{t('quantityLabel', { count: item.quantity })}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div style={{ background: 'var(--gray-50)', border: '1px solid var(--gray-200)', borderRadius: '8px', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                     <button onClick={handleSubmit} disabled={loading} className="btn-accent" style={{ padding: '0.5rem 1.5rem', width: '200px', display: 'flex', justifyContent: 'center', cursor: 'pointer' }}>
                       {loading ? <Loader2 size={20} className="spin" /> : t('placeYourOrder')}
                     </button>
                     <div style={{ textAlign: 'right' }}>
                       <div style={{ color: 'var(--error-700)', fontWeight: 700, fontSize: '1.25rem' }}>
                         {t('orderTotal', { amount: formatPrice(grandTotal) })}
                       </div>
                       <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                         {t('privacyNotice')}
                       </div>
                     </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Order Summary Sticky */}
          <div>
            <div style={{ background: 'white', borderRadius: '8px', border: '1px solid var(--gray-300)', padding: '1.5rem', position: 'sticky', top: '2rem' }}>
              <button 
                onClick={handleSubmit} 
                disabled={activeStep !== 3 || loading}
                className="btn-accent" 
                style={{ width: '100%', padding: '0.75rem', fontSize: '0.9375rem', marginBottom: '1rem', opacity: activeStep !== 3 ? 0.5 : 1, cursor: activeStep !== 3 ? 'not-allowed' : 'pointer' }}
               >
                 {loading ? <Loader2 size={20} className="spin" style={{ margin: '0 auto' }} /> : t('placeYourOrder')}
               </button>
              
               <div style={{ fontSize: '0.75rem', color: 'var(--gray-600)', textAlign: 'center', marginBottom: '1.5rem', lineHeight: 1.4 }}>
                 {t('privacyNotice')}
               </div>

              {/* Coupon / promo code */}
              <div style={{ marginBottom: '1rem' }}>
                {appliedCoupon ? (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--success-50)', border: '1px solid var(--success-500)', borderRadius: 'var(--radius-md)', padding: '0.5rem 0.75rem' }}>
                     <span style={{ fontSize: '0.8125rem', color: 'var(--success-700)', fontWeight: 600 }}>
                       {t('couponApplied', { code: appliedCoupon.code, amount: formatPrice(appliedCoupon.discount) })}
                     </span>
                     <button onClick={removeCoupon} style={{ background: 'none', border: 'none', color: 'var(--success-700)', cursor: 'pointer', fontSize: '0.8125rem' }}>{t('remove')}</button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                       value={couponInput}
                       onChange={e => setCouponInput(e.target.value)}
                       placeholder={t('promoCode')}
                      style={{ flex: 1, padding: '0.5rem 0.75rem', border: `1px solid ${couponError ? 'var(--error-500)' : 'var(--gray-300)'}`, borderRadius: 'var(--radius-md)', outline: 'none', fontSize: '0.875rem' }}
                    />
                     <button onClick={applyCoupon} disabled={applyingCoupon} className="btn-secondary" style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>
                       {applyingCoupon ? '…' : t('apply')}
                     </button>
                  </div>
                )}
                {couponError && <div style={{ color: 'var(--error-600)', fontSize: '0.75rem', marginTop: '0.25rem' }}>{couponError}</div>}
              </div>

               <h3 style={{ fontWeight: 700, fontSize: '1.125rem', marginBottom: '1rem' }}>{t('orderSummary')}</h3>
               <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem', borderBottom: '1px solid var(--gray-200)', paddingBottom: '1rem', marginBottom: '1rem' }}>
                 <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                   <span>{t('items')}:</span>
                   <span>{formatPrice(total)}</span>
                 </div>
                 {discount > 0 && (
                   <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                     <span>{t('discountLabel', { couponCode: appliedCoupon?.code ? ` (${appliedCoupon.code})` : '' })}</span>
                     <span style={{ color: 'var(--success-600)' }}>-{formatPrice(discount)}</span>
                   </div>
                 )}
                 <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                   <span>{t('postagePacking')}:</span>
                   <span>{formatPrice(deliveryFee)}</span>
                 </div>
                 {deliveryFee === 0 && (
                   <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                     <span>{t('freeShippingLabel')}</span>
                     <span style={{ color: 'var(--error-600)' }}>-{formatPrice(150)}</span>
                   </div>
                 )}
               </div>

               <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--error-700)', fontWeight: 700, fontSize: '1.25rem', marginBottom: '1.5rem' }}>
                 <span>{t('orderTotalLabel')}</span>
                 <span>{formatPrice(grandTotal)}</span>
               </div>

               <div style={{ background: 'var(--gray-100)', padding: '1rem', borderRadius: '4px', fontSize: '0.8125rem', color: 'var(--gray-700)' }}>
                 <div style={{ fontWeight: 700, color: 'var(--brand-primary-700)', marginBottom: '0.25rem' }}>{t('howDeliveryCalculated')}</div>
                 {t('shippingFreeOver')}
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
