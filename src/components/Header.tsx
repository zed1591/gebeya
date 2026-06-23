import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ShoppingBag, User, Menu, X, Heart, Globe, Settings, Store, LogOut, ChevronDown, Search, MapPin, Package } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useWishlist } from '../hooks/useWishlist'
import { useLanguage } from '../hooks/useLanguage'
import { supabase } from '../lib/supabase'

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isVendor, setIsVendor] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const { user, signOut } = useAuth()
  const { itemCount } = useCart()
  const { items: wishlistItems } = useWishlist()
  const { language, setLanguage, t } = useLanguage()
  const location = useLocation()
  const navigate = useNavigate()
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const checkRoles = async () => {
      if (!user) return
      const { data: adminData } = await supabase.from('admin_users').select('*').eq('user_id', user.id).single()
      setIsAdmin(!!adminData)
      const { data: vendorData } = await supabase.from('vendors').select('*').eq('user_id', user.id).single()
      setIsVendor(!!vendorData)
    }
    checkRoles()
  }, [user])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setUserMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleSearch = () => {
    if (searchQuery.trim()) navigate(`/products?search=${encodeURIComponent(searchQuery)}`)
  }

  const categories = ['Coffee', 'Traditional Clothing', 'Handicrafts', 'Spices & Food', 'Leather Goods', 'Jewelry', 'Home Decor', 'Textiles']

  return (
    <header className="header-main">
      {/* Promo ticker */}
      <div className="deals-ticker">
        <div style={{ overflow: 'hidden' }}>
          <div className="deals-ticker-content">
            <span>🔥 Flash Sale — Up to 40% off Ethiopian Coffee</span>
            <span>🚚 Free delivery on orders over 2,000 ETB</span>
            <span>✨ New arrivals: Handwoven Habesha Kemis collection</span>
            <span>🎉 Join 1,200+ verified vendors on Gebeya</span>
            <span>🔥 Flash Sale — Up to 40% off Ethiopian Coffee</span>
            <span>🚚 Free delivery on orders over 2,000 ETB</span>
            <span>✨ New arrivals: Handwoven Habesha Kemis collection</span>
            <span>🎉 Join 1,200+ verified vendors on Gebeya</span>
          </div>
        </div>
      </div>

      {/* Main header bar */}
      <div style={{ padding: '0.625rem 0' }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {/* Logo */}
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
            <div style={{
              background: 'linear-gradient(135deg, var(--brand-primary-500), var(--brand-accent))',
              borderRadius: '10px', padding: '7px', display: 'flex'
            }}>
              <ShoppingBag size={22} color="white" />
            </div>
            <span style={{
              fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-display)',
              background: 'linear-gradient(135deg, var(--brand-primary-500), var(--brand-accent))',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
            }}>Gebeya</span>
          </Link>

          {/* Deliver to */}
          <div className="desktop-nav" style={{
            display: 'flex', alignItems: 'center', gap: '0.375rem',
            color: 'rgba(255,255,255,0.7)', fontSize: '0.8125rem', cursor: 'pointer',
            padding: '0.375rem 0.5rem', borderRadius: 'var(--radius-sm)',
            transition: 'all var(--transition-fast)', flexShrink: 0
          }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'white' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.7)' }}
          >
            <MapPin size={16} />
            <div>
              <div style={{ fontSize: '0.6875rem', lineHeight: 1.2 }}>Deliver to</div>
              <div style={{ fontWeight: 700, color: 'white', fontSize: '0.8125rem' }}>Addis Ababa</div>
            </div>
          </div>

          {/* Search bar */}
          <div style={{
            flex: 1, display: 'flex', maxWidth: '680px',
            borderRadius: 'var(--radius-md)', overflow: 'hidden',
            border: searchFocused ? '2px solid var(--brand-accent)' : '2px solid transparent',
            transition: 'border-color var(--transition-fast)',
            boxShadow: searchFocused ? '0 0 0 3px rgba(245,158,11,0.15)' : 'none'
          }} className="desktop-nav">
            <input
              type="text" placeholder={t.searchProducts} value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              style={{
                flex: 1, padding: '0.625rem 1rem', border: 'none', outline: 'none',
                fontSize: '0.9375rem', background: 'white', color: 'var(--gray-900)'
              }}
            />
            <button onClick={handleSearch} style={{
              background: 'linear-gradient(135deg, var(--brand-accent), var(--brand-accent-dark))',
              padding: '0 1rem', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--gray-900)', cursor: 'pointer', border: 'none',
              transition: 'filter var(--transition-fast)'
            }}
              onMouseEnter={e => e.currentTarget.style.filter = 'brightness(1.1)'}
              onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}
            >
              <Search size={20} strokeWidth={2.5} />
            </button>
          </div>

          {/* Right side actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            {/* Language */}
            <button onClick={() => setLanguage(language === 'en' ? 'am' : 'en')} className="desktop-nav" style={{
              padding: '0.5rem 0.625rem', borderRadius: 'var(--radius-sm)',
              display: 'flex', alignItems: 'center', gap: '0.25rem',
              color: 'rgba(255,255,255,0.8)', fontSize: '0.8125rem', fontWeight: 600,
              transition: 'all var(--transition-fast)'
            }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'white' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.8)' }}
            >
              <Globe size={16} /> {language === 'en' ? 'አማ' : 'EN'}
            </button>

            {/* User / Account */}
            <div ref={menuRef} style={{ position: 'relative' }}>
              {user ? (
                <button onClick={() => setUserMenuOpen(!userMenuOpen)} style={{
                  padding: '0.375rem 0.625rem', borderRadius: 'var(--radius-sm)',
                  display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
                  color: 'white', transition: 'all var(--transition-fast)',
                  background: userMenuOpen ? 'rgba(255,255,255,0.08)' : 'transparent'
                }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                  onMouseLeave={e => !userMenuOpen && (e.currentTarget.style.background = 'transparent')}
                >
                  <span style={{ fontSize: '0.6875rem', color: 'rgba(255,255,255,0.7)' }}>Hello</span>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    Account <ChevronDown size={12} style={{ transition: 'transform 0.2s', transform: userMenuOpen ? 'rotate(180deg)' : 'none' }} />
                  </span>
                </button>
              ) : (
                <Link to="/auth">
                  <button style={{
                    padding: '0.375rem 0.625rem', borderRadius: 'var(--radius-sm)',
                    display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
                    color: 'white', transition: 'all var(--transition-fast)'
                  }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <span style={{ fontSize: '0.6875rem', color: 'rgba(255,255,255,0.7)' }}>Hello, Sign in</span>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      Account <ChevronDown size={12} />
                    </span>
                  </button>
                </Link>
              )}

              {/* Dropdown */}
              {userMenuOpen && user && (
                <div style={{
                  position: 'absolute', top: 'calc(100% + 0.5rem)', right: 0,
                  background: 'white', borderRadius: 'var(--radius-lg)',
                  boxShadow: 'var(--shadow-2xl)', border: '1px solid var(--gray-200)',
                  minWidth: '220px', zIndex: 200, overflow: 'hidden',
                  animation: 'fadeInDown 0.2s ease'
                }}>
                  <div style={{ padding: '0.875rem 1rem', borderBottom: '1px solid var(--gray-100)', background: 'var(--gray-25)' }}>
                    <p style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--gray-900)' }}>{user.email}</p>
                  </div>
                  {isAdmin && (
                    <Link to="/admin" onClick={() => setUserMenuOpen(false)} style={{
                      display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem',
                      color: 'var(--gray-700)', fontSize: '0.875rem', fontWeight: 500, transition: 'background 0.15s'
                    }} onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-50)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <Settings size={16} color="var(--brand-primary)" /> Admin Dashboard
                    </Link>
                  )}
                  {isVendor && (
                    <Link to="/vendor-dashboard" onClick={() => setUserMenuOpen(false)} style={{
                      display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem',
                      color: 'var(--gray-700)', fontSize: '0.875rem', fontWeight: 500, transition: 'background 0.15s'
                    }} onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-50)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <Store size={16} /> Vendor Dashboard
                    </Link>
                  )}
                  <Link to="/account" onClick={() => setUserMenuOpen(false)} style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem',
                    color: 'var(--gray-700)', fontSize: '0.875rem', fontWeight: 500, transition: 'background 0.15s'
                  }} onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-50)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <User size={16} /> My Account
                  </Link>
                  <Link to="/order-tracking" onClick={() => setUserMenuOpen(false)} style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem',
                    color: 'var(--gray-700)', fontSize: '0.875rem', fontWeight: 500, transition: 'background 0.15s'
                  }} onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-50)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <Package size={16} /> Track Orders
                  </Link>
                  <div style={{ borderTop: '1px solid var(--gray-100)' }}>
                    <button onClick={() => { signOut(); setUserMenuOpen(false) }} style={{
                      display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem',
                      color: 'var(--error-600)', fontSize: '0.875rem', fontWeight: 500, width: '100%',
                      textAlign: 'left', transition: 'background 0.15s'
                    }} onMouseEnter={e => e.currentTarget.style.background = 'var(--error-50)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <LogOut size={16} /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Orders */}
            <Link to="/order-tracking" className="desktop-nav" style={{ textDecoration: 'none' }}>
              <div style={{
                padding: '0.375rem 0.625rem', borderRadius: 'var(--radius-sm)',
                display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
                color: 'white', transition: 'all var(--transition-fast)'
              }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <span style={{ fontSize: '0.6875rem', color: 'rgba(255,255,255,0.7)' }}>Returns</span>
                <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>& Orders</span>
              </div>
            </Link>

            {/* Wishlist */}
            {user && (
              <Link to="/wishlist" style={{ position: 'relative', textDecoration: 'none' }}>
                <div style={{
                  padding: '0.5rem', borderRadius: 'var(--radius-sm)', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', color: 'white',
                  transition: 'all var(--transition-fast)'
                }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <Heart size={22} />
                  {wishlistItems.length > 0 && (
                    <span style={{
                      position: 'absolute', top: '2px', right: '0',
                      background: 'var(--brand-accent)', color: 'var(--gray-900)',
                      fontSize: '0.625rem', fontWeight: 800, width: '18px', height: '18px',
                      borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>{wishlistItems.length}</span>
                  )}
                </div>
              </Link>
            )}

            {/* Cart */}
            <Link to="/cart" style={{ position: 'relative', textDecoration: 'none' }}>
              <div style={{
                padding: '0.375rem 0.625rem', borderRadius: 'var(--radius-sm)',
                display: 'flex', alignItems: 'center', gap: '0.375rem', color: 'white',
                transition: 'all var(--transition-fast)'
              }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <div style={{ position: 'relative' }}>
                  <ShoppingBag size={24} />
                  {itemCount > 0 && (
                    <span style={{
                      position: 'absolute', top: '-6px', right: '-8px',
                      background: 'var(--brand-accent)', color: 'var(--gray-900)',
                      fontSize: '0.6875rem', fontWeight: 800, minWidth: '20px', height: '20px',
                      borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      padding: '0 4px'
                    }}>{itemCount}</span>
                  )}
                </div>
                <span className="desktop-nav" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>Cart</span>
              </div>
            </Link>

            {/* Mobile menu button */}
            <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              style={{ padding: '0.5rem', display: 'none', color: 'white' }}>
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Sub-navigation bar */}
      <div className="header-nav-bar" style={{ padding: '0' }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', overflowX: 'auto', scrollbarWidth: 'none' }}>
          <Link to="/products" className="header-nav-link" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontWeight: 700 }}>
            <Menu size={16} /> All
          </Link>
          {categories.map(cat => (
            <Link key={cat} to={`/categories/${cat.toLowerCase()}`} className="header-nav-link">{cat}</Link>
          ))}
          <Link to="/become-vendor" className="header-nav-link" style={{ color: 'var(--brand-accent-light)' }}>
            Sell on Gebeya
          </Link>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div style={{
          background: 'white', borderBottom: '1px solid var(--gray-200)', padding: '1rem 0',
          animation: 'fadeInDown 0.2s ease'
        }}>
          {/* Mobile search */}
          <div className="container" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1.5px solid var(--gray-200)' }}>
              <input type="text" placeholder={t.searchProducts} value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                style={{ flex: 1, padding: '0.75rem 1rem', border: 'none', outline: 'none', fontSize: '0.9375rem' }}
              />
              <button onClick={handleSearch} style={{
                background: 'var(--brand-accent)', padding: '0 1rem', display: 'flex',
                alignItems: 'center', color: 'var(--gray-900)', border: 'none'
              }}>
                <Search size={18} />
              </button>
            </div>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }} className="container">
            {[
              { to: '/', label: t.home },
              { to: '/products', label: t.products },
              { to: '/categories', label: t.categories },
              { to: '/about', label: 'About' },
              { to: '/contact', label: 'Contact' },
            ].map(item => (
              <Link key={item.to} to={item.to} onClick={() => setMobileMenuOpen(false)} style={{
                padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500,
                background: location.pathname === item.to ? 'var(--brand-primary-50)' : 'transparent',
                color: location.pathname === item.to ? 'var(--brand-primary)' : 'var(--gray-600)'
              }}>{item.label}</Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  )
}
