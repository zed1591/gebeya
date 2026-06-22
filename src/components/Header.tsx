import { Link, useLocation } from 'react-router-dom'
import { ShoppingBag, User, Menu, X, Heart, Globe, Settings, Store } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useWishlist } from '../hooks/useWishlist'
import { useLanguage } from '../hooks/useLanguage'
import { supabase } from '../lib/supabase'

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isVendor, setIsVendor] = useState(false)
  const { user, signOut } = useAuth()
  const { itemCount } = useCart()
  const { items: wishlistItems } = useWishlist()
  const { language, setLanguage, t } = useLanguage()
  const location = useLocation()

  useEffect(() => {
    const checkRoles = async () => {
      if (!user) return

      // Check admin
      const { data: adminData } = await supabase
        .from('admin_users')
        .select('*')
        .eq('user_id', user.id)
        .single()
      setIsAdmin(!!adminData)

      // Check vendor
      const { data: vendorData } = await supabase
        .from('vendors')
        .select('*')
        .eq('user_id', user.id)
        .single()
      setIsVendor(!!vendorData)
    }
    checkRoles()
  }, [user])

  const isActive = (path: string) => location.pathname === path

  return (
    <header style={{
      background: 'white',
      borderBottom: '1px solid var(--gray-200)',
      position: 'sticky',
      top: 0,
      zIndex: 50
    }}>
      <div className="container" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '64px',
        gap: '1rem'
      }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{
            background: 'linear-gradient(135deg, var(--primary-600), var(--secondary-500))',
            borderRadius: '8px',
            padding: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <ShoppingBag size={24} color="white" />
          </div>
          <span style={{
            fontSize: '1.5rem',
            fontWeight: 700,
            background: 'linear-gradient(135deg, var(--primary-600), var(--secondary-500))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Gebeya
          </span>
        </Link>

        <nav style={{
          display: 'flex',
          alignItems: 'center',
          gap: '2rem',
          flex: 1,
          justifyContent: 'center'
        }} className="desktop-nav">
          <Link to="/" style={{ fontWeight: 500, color: isActive('/') ? 'var(--primary-600)' : 'var(--gray-600)', transition: 'color 0.2s' }}>
            {t.home}
          </Link>
          <Link to="/products" style={{ fontWeight: 500, color: isActive('/products') ? 'var(--primary-600)' : 'var(--gray-600)', transition: 'color 0.2s' }}>
            {t.products}
          </Link>
          <Link to="/categories" style={{ fontWeight: 500, color: isActive('/categories') ? 'var(--primary-600)' : 'var(--gray-600)', transition: 'color 0.2s' }}>
            {t.categories}
          </Link>
          <Link to="/about" style={{ fontWeight: 500, color: isActive('/about') ? 'var(--primary-600)' : 'var(--gray-600)', transition: 'color 0.2s' }}>
            About
          </Link>
          <Link to="/contact" style={{ fontWeight: 500, color: isActive('/contact') ? 'var(--primary-600)' : 'var(--gray-600)', transition: 'color 0.2s' }}>
            Contact
          </Link>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            onClick={() => setLanguage(language === 'en' ? 'am' : 'en')}
            style={{
              padding: '0.5rem 0.75rem',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              background: 'var(--gray-100)',
              fontSize: '0.875rem',
              fontWeight: 500,
              transition: 'background 0.2s'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-200)'}
            onMouseLeave={e => e.currentTarget.style.background = 'var(--gray-100)'}
          >
            <Globe size={16} />
            {language === 'en' ? 'አማ' : 'EN'}
          </button>

          {user && (
            <Link to="/wishlist" style={{ position: 'relative' }}>
              <button style={{
                padding: '0.5rem',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background 0.2s'
              }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-100)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <Heart size={20} />
                {wishlistItems.length > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '-4px',
                    right: '-4px',
                    background: 'var(--error-500)',
                    color: 'white',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {wishlistItems.length}
                  </span>
                )}
              </button>
            </Link>
          )}

          <Link to="/cart" style={{ position: 'relative' }}>
            <button style={{
              padding: '0.5rem',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.2s'
            }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-100)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <ShoppingBag size={20} />
              {itemCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  background: 'var(--primary-600)',
                  color: 'white',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {itemCount}
                </span>
              )}
            </button>
          </Link>

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {isAdmin && (
                <Link to="/admin">
                  <button style={{
                    padding: '0.5rem',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'background 0.2s',
                    background: 'var(--primary-100)'
                  }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--primary-200)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'var(--primary-100)'}
                    title="Admin Dashboard"
                  >
                    <Settings size={20} color="var(--primary-600)" />
                  </button>
                </Link>
              )}
              {isVendor && !isAdmin && (
                <Link to="/vendor-dashboard">
                  <button style={{
                    padding: '0.5rem',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'background 0.2s',
                    background: 'var(--gray-100)'
                  }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-200)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'var(--gray-100)'}
                    title="Vendor Dashboard"
                  >
                    <Store size={20} />
                  </button>
                </Link>
              )}
              <Link to="/account">
                <button style={{
                  padding: '0.5rem',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.2s'
                }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-100)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <User size={20} />
                </button>
              </Link>
              <button
                onClick={signOut}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  fontWeight: 500,
                  fontSize: '0.875rem',
                  color: 'var(--gray-600)',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-100)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                {t.signOut}
              </button>
            </div>
          ) : (
            <Link to="/auth">
              <button style={{
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                fontWeight: 500,
                fontSize: '0.875rem',
                background: 'var(--primary-600)',
                color: 'white',
                transition: 'background 0.2s'
              }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--primary-700)'}
                onMouseLeave={e => e.currentTarget.style.background = 'var(--primary-600)'}
              >
                {t.signIn}
              </button>
            </Link>
          )}

          <button
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{ padding: '0.5rem', display: 'none' }}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div style={{ background: 'white', borderBottom: '1px solid var(--gray-200)', padding: '1rem 0' }}>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }} className="container">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: '6px', fontWeight: 500, background: isActive('/') ? 'var(--primary-50)' : 'transparent', color: isActive('/') ? 'var(--primary-600)' : 'var(--gray-600)' }}>{t.home}</Link>
            <Link to="/products" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: '6px', fontWeight: 500, background: isActive('/products') ? 'var(--primary-50)' : 'transparent', color: isActive('/products') ? 'var(--primary-600)' : 'var(--gray-600)' }}>{t.products}</Link>
            <Link to="/categories" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: '6px', fontWeight: 500, background: isActive('/categories') ? 'var(--primary-50)' : 'transparent', color: isActive('/categories') ? 'var(--primary-600)' : 'var(--gray-600)' }}>{t.categories}</Link>
            <Link to="/about" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: '6px', fontWeight: 500, background: isActive('/about') ? 'var(--primary-50)' : 'transparent', color: isActive('/about') ? 'var(--primary-600)' : 'var(--gray-600)' }}>About</Link>
            <Link to="/contact" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: '6px', fontWeight: 500, background: isActive('/contact') ? 'var(--primary-50)' : 'transparent', color: isActive('/contact') ? 'var(--primary-600)' : 'var(--gray-600)' }}>Contact</Link>
            {user && (
              <Link to="/wishlist" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: '6px', fontWeight: 500, background: isActive('/wishlist') ? 'var(--primary-50)' : 'transparent', color: isActive('/wishlist') ? 'var(--primary-600)' : 'var(--gray-600)' }}>{t.wishlist}</Link>
            )}
          </nav>
        </div>
      )}

      <style>{`
        @media (max-width: 768px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </header>
  )
}
