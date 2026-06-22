import { Link } from 'react-router-dom'
import { Heart, ShoppingBag, Trash2 } from 'lucide-react'
import { useWishlist } from '../hooks/useWishlist'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'

export default function Wishlist() {
  const { items, loading, removeFromWishlist } = useWishlist()
  const { addToCart } = useCart()
  const { user } = useAuth()
  const { t } = useLanguage()

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-ET', {
      style: 'currency',
      currency: 'ETB',
      minimumFractionDigits: 0
    }).format(price)
  }

  const handleAddToCart = async (productId: string) => {
    await addToCart(productId, 1)
  }

  if (!user) {
    return (
      <div className="container" style={{
        padding: '4rem 0',
        textAlign: 'center',
        maxWidth: '500px',
        margin: '0 auto'
      }}>
        <Heart size={64} color="var(--gray-300)" style={{ marginBottom: '1.5rem' }} />
        <h1 style={{ marginBottom: '1rem' }}>Sign In to View Wishlist</h1>
        <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
          Please sign in to save your favorite products.
        </p>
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

  if (loading) {
    return (
      <div className="container" style={{ padding: '2rem 0' }}>
        <div style={{ animation: 'pulse 1.5s infinite' }}>
          <div style={{ height: '32px', width: '150px', background: 'var(--gray-200)', marginBottom: '2rem', borderRadius: '4px' }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1.5rem' }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} style={{ height: '300px', background: 'var(--gray-200)', borderRadius: '12px' }} />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: '2rem 0' }}>
      <div className="container">
        <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '2rem' }}>
          {t.wishlist} ({items.length})
        </h1>

        {items.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '4rem 2rem',
            background: 'white',
            borderRadius: '12px'
          }}>
            <Heart size={48} color="var(--gray-300)" style={{ marginBottom: '1rem' }} />
            <h3 style={{ marginBottom: '0.5rem' }}>Your wishlist is empty</h3>
            <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
              Start adding products you love to your wishlist.
            </p>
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
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '1.5rem'
          }}>
            {items.map(item => (
              <div key={item.id} style={{
                background: 'white',
                borderRadius: '12px',
                overflow: 'hidden',
                boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
              }}>
                <Link to={`/product/${item.product_id}`}>
                  <div style={{ height: '200px', overflow: 'hidden' }}>
                    <img
                      src={item.product?.image_url}
                      alt={item.product?.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                </Link>
                <div style={{ padding: '1rem' }}>
                  <Link to={`/product/${item.product_id}`}>
                    <h3 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>{item.product?.name}</h3>
                  </Link>
                  <p style={{ fontWeight: 700, color: 'var(--primary-600)', marginBottom: '1rem' }}>
                    {formatPrice(item.product?.price || 0)}
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => handleAddToCart(item.product_id)}
                      disabled={item.product?.stock === 0}
                      style={{
                        flex: 1,
                        padding: '0.75rem',
                        background: 'var(--primary-600)',
                        color: 'white',
                        borderRadius: '6px',
                        fontWeight: 500,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        opacity: item.product?.stock === 0 ? 0.5 : 1
                      }}
                    >
                      <ShoppingBag size={16} />
                      {t.addToCart}
                    </button>
                    <button
                      onClick={() => removeFromWishlist(item.id)}
                      style={{
                        padding: '0.75rem',
                        background: 'var(--gray-100)',
                        color: 'var(--gray-600)',
                        borderRadius: '6px'
                      }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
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
