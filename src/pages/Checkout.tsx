import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Loader2, CreditCard, Smartphone, Building, Lock, AlertCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/useAuth'
import { validators } from '../lib/validation'
import { formatPrice } from '../lib/utils'

const fallbackImage = 'https://images.unsplash.com/photo-1511537190424-039f31c5334d?w=600&h=600&fit=crop'

export default function Checkout() {
  const navigate = useNavigate()
  const { items, total, clearCart } = useCart()
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1)
  const [paymentMethod, setPaymentMethod] = useState('telebirr')
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: 'Addis Ababa'
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [stockError, setStockError] = useState<string | null>(null)

  const deliveryFee = total >= 2000 ? 0 : 150
  const grandTotal = total + deliveryFee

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

  const validateStock = async (): Promise<boolean> => {
    for (const item of items) {
      const { data: product } = await supabase
        .from('products')
        .select('stock, name')
        .eq('id', item.product_id)
        .single()

      if (!product || product.stock < item.quantity) {
        setStockError(`Sorry, "${product?.name || 'A product'}" is no longer available in the requested quantity. Current stock: ${product?.stock || 0}`)
        return false
      }
    }
    setStockError(null)
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setLoading(true)
    try {
      const stockOk = await validateStock()
      if (!stockOk) {
        setLoading(false)
        return
      }

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user.id, total: grandTotal, status: 'pending',
          shipping_address: formData.address, city: formData.city,
          phone: formData.phone, payment_method: paymentMethod
        }).select().single()

      if (orderError) throw orderError

      const orderItems = items.map(item => ({
        order_id: order.id, product_id: item.product_id,
        quantity: item.quantity, price: item.product?.price || 0
      }))

      const { error: itemsError } = await supabase.from('order_items').insert(orderItems)
      if (itemsError) throw itemsError

      for (const item of items) {
        if (item.product?.vendor_id) {
          const { data: vendorData } = await supabase.from('vendors').select('total_sales, total_orders').eq('id', item.product.vendor_id).single()
          if (vendorData) {
            await supabase.from('vendors').update({
              total_sales: vendorData.total_sales + ((item.product?.price || 0) * item.quantity),
              total_orders: vendorData.total_orders + 1
            }).eq('id', item.product.vendor_id)
          }
          
          // Decrease stock
          await supabase.from('products').update({
            stock: Math.max(0, (item.product?.stock || 0) - item.quantity)
          }).eq('id', item.product_id)
        }
      }

      await clearCart()
      setSuccess(true)
    } catch (err) {
      console.error('Order error:', err)
      setErrors({ submit: 'There was a problem processing your order. Please try again.' })
      setActiveStep(3)
    } finally {
      setLoading(false)
    }
  }

  const paymentOptions = [
    { id: 'telebirr', name: 'Telebirr', icon: Smartphone, desc: 'Pay via Telebirr app' },
    { id: 'cbebirr', name: 'CBE Birr', icon: Building, desc: 'Pay via CBE Birr app' },
    { id: 'cod', name: 'Cash on Delivery (COD)', icon: CreditCard, desc: 'Pay with cash upon delivery' }
  ]

  if (success) {
    return (
      <div style={{ background: 'var(--surface-secondary)', minHeight: '100vh', padding: '4rem 0' }}>
        <div className="container" style={{ maxWidth: '600px', margin: '0 auto', background: 'white', padding: '3rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', textAlign: 'center' }}>
          <div style={{ width: '64px', height: '64px', background: 'var(--success-100)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
            <Check size={32} color="var(--success-600)" />
          </div>
          <h1 style={{ color: 'var(--success-700)', fontSize: '1.5rem', marginBottom: '1rem' }}>Order placed, thanks!</h1>
          <p style={{ color: 'var(--gray-900)', fontSize: '1.125rem', marginBottom: '0.5rem' }}>Confirmation will be sent to your email.</p>
          <p style={{ color: 'var(--gray-600)', marginBottom: '2rem' }}>
            {paymentMethod === 'cod' ? 'Please have cash ready upon delivery.' : `Please complete your payment on the ${paymentOptions.find(p => p.id === paymentMethod)?.name} app.`}
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
             <Link to="/account"><button className="btn-secondary">Review or edit recent orders</button></Link>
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
          <h1 style={{ fontSize: '1.75rem', fontWeight: 400, color: '#333' }}>Checkout</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#555' }}>
            <Lock size={20} /> <span style={{ fontSize: '1.25rem', fontWeight: 600 }}>Secure checkout</span>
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
                  <h4 style={{ fontWeight: 700 }}>There was a problem</h4>
                  <p>{errors.submit}</p>
                </div>
              </div>
            )}

            {stockError && (
              <div style={{ border: '1px solid var(--error-500)', background: 'var(--error-50)', padding: '1rem', borderRadius: '4px', display: 'flex', gap: '1rem', alignItems: 'center', color: 'var(--error-700)' }}>
                <AlertCircle size={24} />
                <div>
                  <h4 style={{ fontWeight: 700 }}>Stock Unavailable</h4>
                  <p>{stockError}</p>
                </div>
              </div>
            )}

            {/* Step 1: Shipping Address */}
            <div style={{ background: 'white', padding: '1rem 1.5rem', borderRadius: '8px', border: activeStep === 1 ? '1px solid var(--brand-primary)' : '1px solid var(--gray-300)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: activeStep === 1 ? 'var(--brand-primary-700)' : 'var(--gray-900)' }}>
                  1 <span style={{ marginLeft: '1rem' }}>Shipping address</span>
                </h2>
                {activeStep > 1 && <button onClick={() => setActiveStep(1)} style={{ color: 'var(--brand-primary-700)', fontSize: '0.875rem', cursor: 'pointer' }}>Change</button>}
              </div>

              {activeStep === 1 ? (
                <div style={{ marginTop: '1.5rem', paddingLeft: '2rem', maxWidth: '450px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontWeight: 700, fontSize: '0.875rem', marginBottom: '0.25rem' }}>Full name</label>
                      <input type="text" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} style={{ width: '100%', padding: '0.5rem', border: `1px solid ${errors.fullName ? 'var(--error-500)' : 'var(--gray-400)'}`, borderRadius: '4px', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)', outline: 'none' }} />
                      {errors.fullName && <div style={{ color: 'var(--error-600)', fontSize: '0.75rem', marginTop: '0.25rem' }}>{errors.fullName}</div>}
                    </div>
                    <div>
                      <label style={{ display: 'block', fontWeight: 700, fontSize: '0.875rem', marginBottom: '0.25rem' }}>Phone number</label>
                      <input type="text" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="e.g. 0911234567" style={{ width: '100%', padding: '0.5rem', border: `1px solid ${errors.phone ? 'var(--error-500)' : 'var(--gray-400)'}`, borderRadius: '4px', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)', outline: 'none' }} />
                      {errors.phone && <div style={{ color: 'var(--error-600)', fontSize: '0.75rem', marginTop: '0.25rem' }}>{errors.phone}</div>}
                    </div>
                    <div>
                      <label style={{ display: 'block', fontWeight: 700, fontSize: '0.875rem', marginBottom: '0.25rem' }}>Street address</label>
                      <input type="text" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="House number, street name, area" style={{ width: '100%', padding: '0.5rem', border: `1px solid ${errors.address ? 'var(--error-500)' : 'var(--gray-400)'}`, borderRadius: '4px', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)', outline: 'none' }} />
                      {errors.address && <div style={{ color: 'var(--error-600)', fontSize: '0.75rem', marginTop: '0.25rem' }}>{errors.address}</div>}
                    </div>
                    <div>
                      <label style={{ display: 'block', fontWeight: 700, fontSize: '0.875rem', marginBottom: '0.25rem' }}>City</label>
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
                      Use this address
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
                  2 <span style={{ marginLeft: '1rem' }}>Payment method</span>
                </h2>
                {activeStep > 2 && <button onClick={() => setActiveStep(2)} style={{ color: 'var(--brand-primary-700)', fontSize: '0.875rem', cursor: 'pointer' }}>Change</button>}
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
                    Use this payment method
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
                  3 <span style={{ marginLeft: '1rem' }}>Items and shipping</span>
                </h2>
              </div>

              {activeStep === 3 && (
                <div style={{ marginTop: '1.5rem', paddingLeft: '2rem' }}>
                  <div style={{ border: '1px solid var(--gray-200)', borderRadius: '8px', padding: '1rem', marginBottom: '1.5rem' }}>
                    <div style={{ color: 'var(--success-700)', fontWeight: 700, fontSize: '1.125rem', marginBottom: '0.25rem' }}>
                      Delivery: Tomorrow
                    </div>
                    <div style={{ color: 'var(--gray-600)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                      Items dispatched by Gebeya
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {items.map(item => (
                        <div key={item.id} style={{ display: 'flex', gap: '1rem' }}>
                          <div style={{ width: '80px', height: '80px', background: 'var(--surface-tertiary)', borderRadius: '4px', flexShrink: 0 }}>
                            <img src={item.product?.image_url || fallbackImage} alt={item.product?.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--gray-900)' }}>{item.product?.name}</div>
                            <div style={{ color: 'var(--error-700)', fontWeight: 700, fontSize: '0.875rem', marginTop: '0.25rem' }}>{formatPrice(item.product?.price || 0)}</div>
                            <div style={{ fontSize: '0.875rem', color: 'var(--gray-700)', marginTop: '0.25rem' }}>Quantity: {item.quantity}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div style={{ background: 'var(--gray-50)', border: '1px solid var(--gray-200)', borderRadius: '8px', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <button onClick={handleSubmit} disabled={loading} className="btn-accent" style={{ padding: '0.5rem 1.5rem', width: '200px', display: 'flex', justifyContent: 'center', cursor: 'pointer' }}>
                      {loading ? <Loader2 size={20} className="spin" /> : 'Place your order'}
                    </button>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ color: 'var(--error-700)', fontWeight: 700, fontSize: '1.25rem' }}>
                        Order total: {formatPrice(grandTotal)}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                        By placing your order, you agree to Gebeya's <br />privacy notice and conditions of use.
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
                {loading ? <Loader2 size={20} className="spin" style={{ margin: '0 auto' }} /> : 'Place your order'}
              </button>
              
              <div style={{ fontSize: '0.75rem', color: 'var(--gray-600)', textAlign: 'center', marginBottom: '1.5rem', lineHeight: 1.4 }}>
                By placing your order, you agree to Gebeya's privacy notice and conditions of use.
              </div>

              <h3 style={{ fontWeight: 700, fontSize: '1.125rem', marginBottom: '1rem' }}>Order Summary</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem', borderBottom: '1px solid var(--gray-200)', paddingBottom: '1rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Items:</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Postage & Packing:</span>
                  <span>{formatPrice(deliveryFee)}</span>
                </div>
                {deliveryFee === 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Free Shipping:</span>
                    <span style={{ color: 'var(--error-600)' }}>-{formatPrice(150)}</span>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--error-700)', fontWeight: 700, fontSize: '1.25rem', marginBottom: '1.5rem' }}>
                <span>Order Total:</span>
                <span>{formatPrice(grandTotal)}</span>
              </div>

              <div style={{ background: 'var(--gray-100)', padding: '1rem', borderRadius: '4px', fontSize: '0.8125rem', color: 'var(--gray-700)' }}>
                <div style={{ fontWeight: 700, color: 'var(--brand-primary-700)', marginBottom: '0.25rem' }}>How are delivery costs calculated?</div>
                Shipping is free for all orders over 2,000 ETB. Standard shipping (150 ETB) applies to all other orders.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
