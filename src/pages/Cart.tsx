import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/useAuth'

export default function Cart() {
  const { items, loading, updateQuantity, removeFromCart, total, itemCount } = useCart()
  const { user } = useAuth()

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-ET', {
      style: 'currency',
      currency: 'ETB',
      minimumFractionDigits: 0
    }).format(price)
  }

  if (!user) {
    return (
      <div className="container" style={{
        padding: '4rem 0',
        textAlign: 'center',
        maxWidth: '500px',
        margin: '0 auto'
      }}>
        <ShoppingBag size={64} color="var(--gray-300)" style={{ marginBottom: '1.5rem' }} />
        <h1 style={{ marginBottom: '1rem' }}>Sign In to View Cart</h1>
        <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
          Please sign in to view your cart and proceed to checkout.
        </p>
        <Link to="/auth">
          <button style={{
            padding: '0.75rem 2rem',
            background: 'var(--primary-600)',
            color: 'white',
            borderRadius: '8px',
            fontWeight: 500
          }}>
            Sign In
          </button>
        </Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="container" style={{ padding: '2rem 0' }}>
        <div style={{ animation: 'pulse 1.5s infinite' }}>
          <div style={{ height: '32px', width: '150px', background: 'var(--gray-200)', marginBottom: '2rem', borderRadius: '4px' }} />
          <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
            <div style={{ flex: '2', minWidth: '300px' }}>
              {[...Array(3)].map((_, i) => (
                <div key={i} style={{
                  display: 'flex',
                  gap: '1rem',
                  padding: '1rem',
                  background: 'white',
                  borderRadius: '12px',
                  marginBottom: '1rem'
                }}>
                  <div style={{ width: '100px', height: '100px', background: 'var(--gray-200)', borderRadius: '8px' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ height: '16px', background: 'var(--gray-200)', marginBottom: '0.5rem', borderRadius: '4px' }} />
                    <div style={{ height: '12px', width: '50%', background: 'var(--gray-200)', borderRadius: '4px' }} />
                  </div>
                </div>
              ))}
            </div>
            <div style={{ flex: '1', minWidth: '280px' }}>
              <div style={{ height: '300px', background: 'var(--gray-200)', borderRadius: '12px' }} />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="container" style={{
        padding: '4rem 0',
        textAlign: 'center',
        maxWidth: '500px',
        margin: '0 auto'
      }}>
        <ShoppingBag size={64} color="var(--gray-300)" style={{ marginBottom: '1.5rem' }} />
        <h1 style={{ marginBottom: '1rem' }}>Your Cart is Empty</h1>
        <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
          Looks like you haven't added any products yet.
        </p>
        <Link to="/products">
          <button style={{
            padding: '0.75rem 2rem',
            background: 'var(--primary-600)',
            color: 'white',
            borderRadius: '8px',
            fontWeight: 500
          }}>
            Browse Products
          </button>
        </Link>
      </div>
    )
  }

  return (
    <div style={{ padding: '2rem 0' }}>
      <div className="container">
        <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '2rem' }}>Shopping Cart ({itemCount} items)</h1>

        <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
          <div style={{ flex: '2', minWidth: '300px' }}>
            {items.map(item => (
              <div key={item.id} style={{
                display: 'flex',
                gap: '1rem',
                padding: '1rem',
                background: 'white',
                borderRadius: '12px',
                marginBottom: '1rem',
                boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
              }}>
                <Link to={`/product/${item.product_id}`} style={{
                  width: '100px',
                  height: '100px',
                  flexShrink: 0,
                  borderRadius: '8px',
                  overflow: 'hidden'
                }}>
                  <img
                    src={item.product?.image_url}
                    alt={item.product?.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </Link>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <Link to={`/product/${item.product_id}`}>
                      <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{item.product?.name}</h3>
                    </Link>
                    <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>{formatPrice(item.product?.price || 0)}</p>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '6px'
                    }}>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        style={{ padding: '0.5rem', background: 'white' }}
                      >
                        <Minus size={16} />
                      </button>
                      <span style={{ padding: '0.25rem 0.75rem', fontWeight: 500 }}>{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        disabled={item.quantity >= (item.product?.stock || 0)}
                        style={{
                          padding: '0.5rem',
                          background: 'white',
                          opacity: item.quantity >= (item.product?.stock || 0) ? 0.5 : 1
                        }}
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.id)}
                      style={{
                        color: 'var(--error-500)',
                        padding: '0.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}
                    >
                      <Trash2 size={18} />
                      <span style={{ fontSize: '0.875rem' }}>Remove</span>
                    </button>
                  </div>
                </div>

                <div style={{ textAlign: 'right', minWidth: '80px' }}>
                  <p style={{ fontWeight: 600 }}>{formatPrice((item.product?.price || 0) * item.quantity)}</p>
                </div>
              </div>
            ))}
          </div>

          <div style={{ flex: '1', minWidth: '280px' }}>
            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '1.5rem',
              position: 'sticky',
              top: '80px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
            }}>
              <h2 style={{ fontWeight: 600, marginBottom: '1.5rem' }}>Order Summary</h2>

              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                paddingBottom: '1rem',
                borderBottom: '1px solid var(--gray-200)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--gray-600)' }}>Subtotal</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--gray-600)' }}>Delivery</span>
                  <span style={{ color: 'var(--success-500)' }}>
                    {total >= 2000 ? 'Free' : formatPrice(150)}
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
                <span>Total</span>
                <span>{formatPrice(total >= 2000 ? total : total + 150)}</span>
              </div>

              {total < 2000 && (
                <p style={{
                  background: 'var(--secondary-50)',
                  padding: '0.75rem',
                  borderRadius: '6px',
                  fontSize: '0.875rem',
                  color: 'var(--secondary-700)',
                  marginBottom: '1rem'
                }}>
                  Add {formatPrice(2000 - total)} more to get free delivery!
                </p>
              )}

              <Link to="/checkout" style={{ display: 'block' }}>
                <button style={{
                  width: '100%',
                  padding: '1rem',
                  background: 'var(--primary-600)',
                  color: 'white',
                  borderRadius: '8px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}>
                  Proceed to Checkout
                  <ArrowRight size={20} />
                </button>
              </Link>

              <Link to="/products" style={{ display: 'block', marginTop: '1rem' }}>
                <button style={{
                  width: '100%',
                  padding: '0.75rem',
                  background: 'transparent',
                  color: 'var(--primary-600)',
                  borderRadius: '8px',
                  fontWeight: 500
                }}>
                  Continue Shopping
                </button>
              </Link>
            </div>
          </div>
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
