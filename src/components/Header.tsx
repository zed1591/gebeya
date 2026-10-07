import { Link, useLocation } from 'react-router-dom'
import { ShoppingBag, Menu, X, Sun, Moon, Heart, ShoppingCart, LogOut, User } from 'lucide-react'
import { useState } from 'react'
import { useCart } from '../hooks/useCart'
import { useLanguage } from '../hooks/useLanguage'
import type { Language } from '../lib/i18n'
import { useAuth } from '../hooks/useAuth'
import { useCurrency, CURRENCIES } from '../lib/currency'
import { useTheme } from '../hooks/useTheme'

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { itemCount } = useCart()
  const { language, setLanguage, t } = useLanguage()
  const { user, isAdmin, signOut, loading } = useAuth()
  const isAuthenticated = Boolean(!loading && user)
  const { currency, setCurrencyCode } = useCurrency()
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()

  const navLinks = [
    { to: '/', label: t('home') },
    { to: '/products', label: t('allProducts') },
    { to: '/categories', label: t('categories') },
    { to: '/bundles', label: 'Bundles' },
    { to: '/about', label: 'About' },
    { to: '/contact', label: 'Contact' },
  ]

  return (
    <header className="header-main" style={{ height: '64px', display: 'flex', alignItems: 'center' }}>
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'nowrap', width: '100%', height: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'nowrap', flex: '1 1 auto', minWidth: 0 }}>
          <Link to="/" className="brand-logo" style={{ color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
            <div style={{
              background: 'linear-gradient(135deg, var(--brand-primary), var(--brand-accent))',
              borderRadius: '8px', padding: '6px', display: 'flex'
            }}>
              <ShoppingBag size={20} color="white" />
            </div>
            <span style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'white' }}>Gebeya</span>
          </Link>

          <nav className="primary-nav" style={{ display: 'flex', flexWrap: 'nowrap', gap: '0.25rem', alignItems: 'center', whiteSpace: 'nowrap' }}>
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                style={{
                  color: 'white',
                  textDecoration: 'none',
                  fontWeight: 600,
                  padding: '0.45rem 0.65rem',
                  borderRadius: 'var(--radius-sm)',
                  background: location.pathname === link.to ? 'rgba(255,255,255,0.18)' : 'transparent',
                  fontSize: '0.9rem',
                  whiteSpace: 'nowrap',
                  transition: 'background 0.2s'
                }}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', flexWrap: 'nowrap', flexShrink: 0 }}>
          {isAuthenticated && (
            <>
              <Link
                to="/wishlist"
                className="header-icon-btn"
                title={t('wishlist')}
                aria-label={t('wishlist')}
                style={{
                  color: 'white',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '36px',
                  height: '36px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(255,255,255,0.12)',
                  border: '1px solid rgba(255,255,255,0.25)',
                  transition: 'background 0.2s'
                }}
              >
                <Heart size={18} />
              </Link>

              <Link
                to="/cart"
                className="header-icon-btn"
                title={t('cart')}
                aria-label={t('cart')}
                style={{
                  color: 'white',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '36px',
                  height: '36px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(255,255,255,0.12)',
                  border: '1px solid rgba(255,255,255,0.25)',
                  position: 'relative',
                  transition: 'background 0.2s'
                }}
              >
                <ShoppingCart size={18} />
                {itemCount > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '-3px',
                    right: '-3px',
                    background: 'var(--brand-accent)',
                    color: 'white',
                    fontSize: '0.625rem',
                    fontWeight: 800,
                    minWidth: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0 4px',
                    border: '1.5px solid var(--brand-primary)'
                  }}>
                    {itemCount}
                  </span>
                )}
              </Link>
            </>
          )}

          <select
            value={language}
            onChange={e => setLanguage(e.target.value as Language)}
            aria-label="Select language"
            className="header-lang-select"
            style={{
              height: '36px',
              padding: '0 0.5rem',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.25)',
              color: 'white',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '0.8125rem'
            }}
          >
            <option value="en" style={{ color: 'var(--gray-900)' }}>EN</option>
            <option value="am" style={{ color: 'var(--gray-900)' }}>አማ</option>
            <option value="om" style={{ color: 'var(--gray-900)' }}>OM</option>
          </select>

          <select
            value={currency.code}
            onChange={e => setCurrencyCode(e.target.value)}
            aria-label="Select currency"
            className="header-currency-select"
            style={{
              height: '36px',
              padding: '0 0.5rem',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.25)',
              color: 'white',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '0.8125rem'
            }}
          >
            {CURRENCIES.map(c => (
              <option key={c.code} value={c.code} style={{ color: 'var(--gray-900)' }}>{c.code}</option>
            ))}
          </select>

          <button
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="header-theme-toggle"
            style={{
              width: '36px',
              height: '36px',
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.25)',
              color: 'white',
              cursor: 'pointer',
              borderRadius: 'var(--radius-sm)',
              padding: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.2s'
            }}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {user ? (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
              <Link
                to="/account"
                className="header-account-btn"
                title={t('myAccount')}
                style={{
                  height: '36px',
                  padding: '0 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'white',
                  color: 'var(--brand-primary)',
                  textDecoration: 'none',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                  whiteSpace: 'nowrap'
                }}
              >
                <User size={15} />
                <span>{t('myAccount')}</span>
              </Link>

              {isAdmin && (
                <Link
                  to="/admin"
                  className="header-admin-btn"
                  title="Admin Dashboard"
                  style={{
                    height: '36px',
                    padding: '0 0.65rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(255,255,255,0.18)',
                    color: 'white',
                    textDecoration: 'none',
                    fontWeight: 700,
                    fontSize: '0.8125rem',
                    border: '1px solid rgba(255,255,255,0.4)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    whiteSpace: 'nowrap'
                  }}
                >
                  Admin
                </Link>
              )}

              <button
                onClick={() => signOut()}
                title={t('signOut')}
                aria-label={t('signOut')}
                className="header-signout-btn"
                style={{
                  height: '36px',
                  width: '36px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(255,255,255,0.12)',
                  color: 'white',
                  border: '1px solid rgba(255,255,255,0.25)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0,
                  transition: 'background 0.2s'
                }}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="header-account-btn"
              style={{
                height: '36px',
                padding: '0 0.85rem',
                borderRadius: 'var(--radius-sm)',
                background: 'white',
                color: 'var(--brand-primary)',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.85rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                whiteSpace: 'nowrap'
              }}
            >
              <User size={15} />
              <span>{t('signIn')}</span>
            </Link>
          )}

          <button
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{ color: 'white', border: 'none', background: 'transparent', padding: '0.5rem', cursor: 'pointer' }}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div style={{ background: 'white', borderBottom: '1px solid var(--gray-200)', padding: '1rem 0', animation: 'fadeInDown 0.2s ease' }}>
          <div className="container" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1.5px solid var(--gray-200)' }}>
              <input
                type="text"
                placeholder="Search products..."
                style={{ flex: 1, padding: '0.75rem 1rem', border: 'none', outline: 'none', fontSize: '0.9375rem' }}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    const query = (e.target as HTMLInputElement).value
                    if (query.trim()) {
                      window.location.href = `/products?search=${encodeURIComponent(query)}`
                      setMobileMenuOpen(false)
                    }
                  }
                }}
              />
              <button
                onClick={() => {
                  const input = document.querySelector('input[type="text"]') as HTMLInputElement
                  if (input?.value.trim()) {
                    window.location.href = `/products?search=${encodeURIComponent(input.value)}`
                    setMobileMenuOpen(false)
                  }
                }}
                style={{ background: 'var(--brand-accent)', padding: '0 1rem', display: 'flex', alignItems: 'center', color: 'var(--gray-900)', border: 'none' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
              </button>
            </div>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }} className="container">
            {navLinks.map(item => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  fontWeight: 500,
                  background: location.pathname === item.to ? 'var(--brand-primary-50)' : 'transparent',
                  color: location.pathname === item.to ? 'var(--brand-primary)' : 'var(--gray-600)',
                  textDecoration: 'none'
                }}
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/become-vendor"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                padding: '0.75rem',
                borderRadius: 'var(--radius-sm)',
                fontWeight: 700,
                color: 'var(--brand-accent)',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <span>Sell on Gebeya →</span>
            </Link>
            {isAuthenticated && (
              <>
                <Link to="/cart" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--gray-600)', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ShoppingCart size={18} />
                    <span>Cart</span>
                  </span>
                  {itemCount > 0 && (
                    <span style={{ background: 'var(--brand-accent)', color: 'white', fontSize: '0.75rem', fontWeight: 700, padding: '2px 8px', borderRadius: '100px' }}>
                      {itemCount}
                    </span>
                  )}
                </Link>
                <Link to="/wishlist" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--gray-600)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Heart size={18} />
                  <span>Wishlist</span>
                </Link>
                <Link to="/account" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--gray-600)', textDecoration: 'none' }}>{t('myAccount')}</Link>
                {isAdmin && (
                  <Link to="/admin" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--brand-primary)', textDecoration: 'none' }}>Admin Dashboard</Link>
                )}
                <button
                  onClick={async () => {
                    setMobileMenuOpen(false)
                    await signOut()
                  }}
                  style={{
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    fontWeight: 600,
                    color: 'var(--error-600)',
                    background: 'transparent',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    width: '100%'
                  }}
                >
                  <LogOut size={16} />
                  <span>{t('signOut')}</span>
                </button>
              </>
            )}
            
            {/* Mobile Preferences (Language, Currency, Theme) */}
            <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--gray-200)', display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              <select
                value={language}
                onChange={e => setLanguage(e.target.value as Language)}
                aria-label="Select language"
                style={{
                  flex: '1 1 120px',
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--gray-100)',
                  border: '1px solid var(--gray-300)',
                  color: 'var(--gray-800)',
                  fontWeight: 600,
                  fontSize: '0.875rem'
                }}
              >
                <option value="en">English</option>
                <option value="am">አማርኛ</option>
                <option value="om">Afaan Oromoo</option>
              </select>

              <select
                value={currency.code}
                onChange={e => setCurrencyCode(e.target.value)}
                aria-label="Select currency"
                style={{
                  flex: '1 1 90px',
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--gray-100)',
                  border: '1px solid var(--gray-300)',
                  color: 'var(--gray-800)',
                  fontWeight: 600,
                  fontSize: '0.875rem'
                }}
              >
                {CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>{c.code}</option>
                ))}
              </select>

              <button
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                style={{
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--gray-100)',
                  border: '1px solid var(--gray-300)',
                  color: 'var(--gray-800)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.875rem',
                  fontWeight: 600
                }}
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
