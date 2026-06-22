import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, Loader2, CreditCard, Smartphone, Building } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'

export default function Checkout() {
  const { items, total, clearCart } = useCart()
  const { user } = useAuth()
  const { t } = useLanguage()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: 'Addis Ababa'
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-ET', {
      style: 'currency',
      currency: 'ETB',
      minimumFractionDigits: 0
    }).format(price)
  }

  const deliveryFee = total >= 2000 ? 0 : 150
  const grandTotal = total + deliveryFee

  const validate = () => {
    const newErrors: Record<string, string> = {}
    if (!formData.fullName.trim()) newErrors.fullName = 'Full name is required'
    if (!formData.phone.trim()) newErrors.phone = 'Phone number is required'
    if (!formData.address.trim()) newErrors.address = 'Address is required'
    if (!formData.city.trim()) newErrors.city = 'City is required'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate() || !user) return

    setLoading(true)

    try {
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          total: grandTotal,
          status: 'pending',
          shipping_address: formData.address,
          city: formData.city,
          phone: formData.phone,
          payment_method: paymentMethod
        })
        .select()
        .single()

      if (orderError) throw orderError

      const orderItems = items.map(item => ({
        order_id: order.id,
        product_id: item.product_id,
        quantity: item.quantity,
        price: item.product?.price || 0
      }))

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems)

      if (itemsError) throw itemsError

      await clearCart()
      setSuccess(true)
    } catch (err) {
      console.error('Order error:', err)
      setErrors({ submit: 'Failed to place order. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  const paymentOptions = [
    { id: 'cod', name: 'Cash on Delivery', icon: CreditCard, desc: 'Pay when your order arrives' },
    { id: 'telebirr', name: 'Telebirr', icon: Smartphone, desc: 'Pay with Telebirr mobile money' },
    { id: 'cbebirr', name: 'CBE Birr', icon: Building, desc: 'Pay with CBE Birr mobile banking' },
    { id: 'mpesa', name: 'M-PESA', icon: Smartphone, desc: 'Pay with M-PESA mobile money' },
  ]

  if (!user) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <h1 style={{ marginBottom: '1rem' }}>Sign In Required</h1>
        <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>Please sign in to checkout.</p>
        <Link to="/auth">
          <button style={{
            padding: '0.75rem 2rem',
            background: 'var(--primary-600)',
            color: 'white',
            borderRadius: '8px',
            fontWeight: 500
          }}>
            {t.signIn}
          </button>
        </Link>
      </div>
    )
  }

  if (items.length === 0 && !success) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <h1 style={{ marginBottom: '1rem' }}>{t.cartEmpty}</h1>
        <Link to="/products">
          <button style={{
            padding: '0.75rem 2rem',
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

  if (success) {
    return (
      <div className="container" style={{
        padding: '4rem 0',
        textAlign: 'center',
        maxWidth: '500px',
        margin: '0 auto'
      }}>
        <div style={{
          width: '80px',
          height: '80px',
          background: 'var(--success-500)',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1.5rem'
        }}>
          <Check size={40} color="white" />
        </div>
        <h1 style={{ marginBottom: '1rem' }}>{t.orderPlaced}</h1>
        <p style={{ color: 'var(--gray-600)', marginBottom: '2rem' }}>
          {paymentMethod === 'cod'
            ? 'Thank you for your order. You\'ll receive a confirmation call shortly. Prepare cash for payment on delivery.'
            : `Thank you for your order. You'll receive a payment request on your ${paymentOptions.find(p => p.id === paymentMethod)?.name} app shortly.`}
        </p>
        <div style={{
          background: 'var(--gray-100)',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '2rem'
        }}>
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>What's Next?</h3>
          <div style={{ color: 'var(--gray-600)', textAlign: 'left' }}>
            <p style={{ marginBottom: '0.5rem' }}>1. Order confirmation within 30 minutes</p>
            <p style={{ marginBottom: '0.5rem' }}>2. {paymentMethod === 'cod' ? 'Prepare cash for delivery' : 'Complete payment on your phone'}</p>
            <p>3. Delivery within 2-3 business days</p>
          </div>
        </div>
        <Link to="/account">
          <button style={{
            width: '100%',
            padding: '1rem',
            background: 'var(--primary-600)',
            color: 'white',
            borderRadius: '8px',
            fontWeight: 500,
            marginBottom: '1rem'
          }}>
            {t.myOrders}
          </button>
        </Link>
        <Link to="/products">
          <button style={{
            width: '100%',
            padding: '0.75rem',
            background: 'transparent',
            color: 'var(--primary-600)',
            fontWeight: 500
          }}>
            {t.continueShopping}
          </button>
        </Link>
      </div>
    )
  }

  return (
    <div style={{ padding: '2rem 0' }}>
      <div className="container">
        <Link to="/cart" style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          color: 'var(--gray-600)',
          marginBottom: '1.5rem',
          fontWeight: 500
        }}>
          <ArrowLeft size={20} />
          Back to Cart
        </Link>

        <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '2rem' }}>{t.checkout}</h1>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
          <div>
            <form onSubmit={handleSubmit}>
              <div style={{
                background: 'white',
                borderRadius: '12px',
                padding: '1.5rem',
                marginBottom: '1.5rem',
                boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
              }}>
                <h2 style={{ fontWeight: 600, marginBottom: '1.5rem' }}>{t.deliveryInfo}</h2>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{
                    display: 'block',
                    fontWeight: 500,
                    marginBottom: '0.5rem',
                    color: 'var(--gray-700)'
                  }}>
                    {t.fullName}
                  </label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      border: `1px solid ${errors.fullName ? 'var(--error-500)' : 'var(--gray-200)'}`,
                      borderRadius: '8px',
                      fontSize: '1rem',
                      outline: 'none'
                    }}
                    placeholder="Enter your full name"
                  />
                  {errors.fullName && (
                    <p style={{ color: 'var(--error-500)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{
                    display: 'block',
                    fontWeight: 500,
                    marginBottom: '0.5rem',
                    color: 'var(--gray-700)'
                  }}>
                    {t.phoneNumber}
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      border: `1px solid ${errors.phone ? 'var(--error-500)' : 'var(--gray-200)'}`,
                      borderRadius: '8px',
                      fontSize: '1rem',
                      outline: 'none'
                    }}
                    placeholder="09XXXXXXXX"
                  />
                  {errors.phone && (
                    <p style={{ color: 'var(--error-500)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{
                    display: 'block',
                    fontWeight: 500,
                    marginBottom: '0.5rem',
                    color: 'var(--gray-700)'
                  }}>
                    {t.city}
                  </label>
                  <select
                    value={formData.city}
                    onChange={e => setFormData({ ...formData, city: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      outline: 'none',
                      background: 'white'
                    }}
                  >
                    <option value="Addis Ababa">Addis Ababa</option>
                    <option value="Dire Dawa">Dire Dawa</option>
                    <option value="Mekelle">Mekelle</option>
                    <option value="Gondar">Gondar</option>
                    <option value="Bahir Dar">Bahir Dar</option>
                    <option value="Hawassa">Hawassa</option>
                    <option value="Jimma">Jimma</option>
                    <option value="Adama">Adama</option>
                    <option value="Dessie">Dessie</option>
                    <option value="Harar">Harar</option>
                    <option value="Axum">Axum</option>
                  </select>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{
                    display: 'block',
                    fontWeight: 500,
                    marginBottom: '0.5rem',
                    color: 'var(--gray-700)'
                  }}>
                    {t.address}
                  </label>
                  <textarea
                    value={formData.address}
                    onChange={e => setFormData({ ...formData, address: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      border: `1px solid ${errors.address ? 'var(--error-500)' : 'var(--gray-200)'}`,
                      borderRadius: '8px',
                      fontSize: '1rem',
                      outline: 'none',
                      minHeight: '100px',
                      resize: 'vertical'
                    }}
                    placeholder="Enter your full address (street, building, etc.)"
                  />
                  {errors.address && (
                    <p style={{ color: 'var(--error-500)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                      {errors.address}
                    </p>
                  )}
                </div>
              </div>

              <div style={{
                background: 'white',
                borderRadius: '12px',
                padding: '1.5rem',
                boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
              }}>
                <h2 style={{ fontWeight: 600, marginBottom: '1rem' }}>{t.paymentMethod}</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {paymentOptions.map(option => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setPaymentMethod(option.id)}
                      style={{
                        padding: '1rem',
                        background: paymentMethod === option.id ? 'var(--primary-50)' : 'var(--gray-50)',
                        border: `2px solid ${paymentMethod === option.id ? 'var(--primary-500)' : 'var(--gray-200)'}`,
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        textAlign: 'left',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{
                        width: '40px',
                        height: '40px',
                        background: paymentMethod === option.id ? 'var(--primary-600)' : 'var(--gray-300)',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <option.icon size={20} color="white" />
                      </div>
                      <div style={{ flex: 1 }}>
                        <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{option.name}</p>
                        <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>{option.desc}</p>
                      </div>
                      <div style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        border: `2px solid ${paymentMethod === option.id ? 'var(--primary-500)' : 'var(--gray-300)'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {paymentMethod === option.id && (
                          <div style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            background: 'var(--primary-500)'
                          }} />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {errors.submit && (
                <p style={{
                  color: 'var(--error-500)',
                  background: '#fee2e2',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  marginTop: '1rem'
                }}>
                  {errors.submit}
                </p>
              )}
            </form>
          </div>

          <div>
            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '1.5rem',
              position: 'sticky',
              top: '80px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
            }}>
              <h2 style={{ fontWeight: 600, marginBottom: '1.5rem' }}>{t.orderSummary}</h2>

              <div style={{ marginBottom: '1rem' }}>
                {items.map(item => (
                  <div key={item.id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '0.5rem 0',
                    borderBottom: '1px solid var(--gray-100)'
                  }}>
                    <span style={{ color: 'var(--gray-600)' }}>
                      {item.product?.name} x{item.quantity}
                    </span>
                    <span>{formatPrice((item.product?.price || 0) * item.quantity)}</span>
                  </div>
                ))}
              </div>

              <div style={{ paddingTop: '1rem', borderBottom: '1px solid var(--gray-200)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--gray-600)' }}>{t.subtotal}</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--gray-600)' }}>{t.delivery}</span>
                  <span style={{ color: deliveryFee === 0 ? 'var(--success-500)' : 'inherit' }}>
                    {deliveryFee === 0 ? t.free : formatPrice(deliveryFee)}
                  </span>
                </div>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '1rem 0',
                fontWeight: 600,
                fontSize: '1.125rem'
              }}>
                <span>{t.total}</span>
                <span>{formatPrice(grandTotal)}</span>
              </div>

              <button
                onClick={handleSubmit}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: loading ? 'var(--gray-400)' : 'var(--primary-600)',
                  color: 'white',
                  borderRadius: '8px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                {loading ? (
                  <>
                    <Loader2 size={20} className="spin" />
                    Placing Order...
                  </>
                ) : (
                  `${t.placeOrder} - ${formatPrice(grandTotal)}`
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @media (max-width: 768px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </div>
  )
}
