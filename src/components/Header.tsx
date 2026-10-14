import { Link, useLocation } from 'react-router-dom'
import { Menu, X, Sun, Moon, Heart, ShoppingCart, LogOut, User, ArrowLeft } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useCart } from '../hooks/useCart'
import { useLanguage } from '../hooks/useLanguage'
import type { Language } from '../lib/i18n'
import { useAuth } from '../hooks/useAuth'
import { useCurrency, CURRENCIES } from '../lib/currency'
import { useTheme } from '../hooks/useTheme'
import logoImg from '../images/logo-emblem.png'

const PORTAL_URL = (import.meta as any).env?.VITE_PORTAL_URL || (
  typeof window !== 'undefined' && window.location.hostname === 'localhost'
    ? 'http://localhost:5173'
    : 'https://mudayhub.com'
)

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { itemCount } = useCart()
  const { language, setLanguage, t } = useLanguage()
  const { user, isAdmin, signOut, loading } = useAuth()
  const isAuthenticated = Boolean(!loading && user)
  const { currency, setCurrencyCode } = useCurrency()
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()

  // Auto-close mobile drawer on route navigation
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  // Prevent background scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileMenuOpen])

  const navLinks = [
    { to: '/', label: t('home') },
    { to: '/products', label: t('allProducts') },
    { to: '/categories', label: t('categories') },
    { to: '/bundles', label: t('bundles') },
    { to: '/about', label: t('about') },
    { to: '/contact', label: t('contact') },
  ]

  return (
    <header className="header-main">
      <div className="container header-inner" style={{ height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'nowrap', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'nowrap', flex: '1 1 auto', minWidth: 0 }}>
          <Link to="/" className="brand-logo" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.65rem', flexShrink: 0 }}>
            <img
              src={logoImg}
              alt="MudayHub"
              style={{ height: '38px', width: 'auto', objectFit: 'contain', display: 'block' }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <span style={{ fontSize: '1.22rem', fontWeight: 800, fontFamily: 'var(--font-display)', letterSpacing: '-0.2px' }}>
                  <span style={{ color: '#DF8A33' }}>Muday</span><span style={{ color: 'var(--brand-hub-color, var(--text-main))' }}>Hub</span>
                </span>
                <span className="marketplace-badge" style={{
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  padding: '0.15rem 0.5rem',
                  borderRadius: '100px',
                  background: 'linear-gradient(135deg, rgba(223, 138, 51, 0.16), rgba(189, 93, 56, 0.22))',
                  color: 'var(--brand-primary, #DF8A33)',
                  border: '1px solid rgba(223, 138, 51, 0.35)',
                  lineHeight: 1.3
                }}>
                  Marketplace
                </span>
              </div>
              <span style={{ fontSize: '0.72rem', color: 'var(--brand-hub-color, var(--text-main))', fontWeight: 700, letterSpacing: '0.3px' }}>ሙዳይ ሀብ &bull; ገበያ</span>
            </div>
          </Link>

          <nav className="primary-nav">
            {navLinks.map(link => {
              const isActive = location.pathname === link.to
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  style={{
                    color: isActive ? 'var(--brand-primary)' : 'var(--text-main)',
                    textDecoration: 'none',
                    fontWeight: 600,
                    padding: '0.45rem 0.65rem',
                    borderRadius: 'var(--radius-sm)',
                    background: isActive ? 'var(--brand-primary-50)' : 'transparent',
                    fontSize: '0.9rem',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.2s'
                  }}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', flexWrap: 'nowrap', flexShrink: 0 }}>
          {isAuthenticated && (
            <Link
              to="/wishlist"
              className="header-icon-btn header-wishlist-btn"
              title={t('wishlist')}
              aria-label={t('wishlist')}
              style={{
                color: 'var(--text-main)',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--surface-tertiary)',
                border: '1px solid var(--border-light)',
                transition: 'background 0.2s'
              }}
            >
              <Heart size={18} />
            </Link>
          )}

          {/* Cart button always visible for all visitors */}
          <Link
            to="/cart"
            className="header-icon-btn header-cart-btn"
            title={t('cart')}
            aria-label={t('cart')}
            style={{
              color: 'var(--text-main)',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '36px',
              height: '36px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-tertiary)',
              border: '1px solid var(--border-light)',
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
                background: '#DF8A33',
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
                border: '1.5px solid var(--bg-card)'
              }}>
                {itemCount}
              </span>
            )}
          </Link>

          <select
            value={language}
            onChange={e => setLanguage(e.target.value as Language)}
            aria-label="Select language"
            className="header-lang-select"
            style={{
              height: '36px',
              padding: '0 0.5rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-tertiary)',
              border: '1px solid var(--border-light)',
              color: 'var(--text-main)',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '0.8125rem'
            }}
          >
            <option value="en">EN</option>
            <option value="am">አማ</option>
            <option value="om">OM</option>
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
              background: 'var(--surface-tertiary)',
              border: '1px solid var(--border-light)',
              color: 'var(--text-main)',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '0.8125rem'
            }}
          >
            {CURRENCIES.map(c => (
              <option key={c.code} value={c.code}>{c.code}</option>
            ))}
          </select>

          <button
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="header-theme-toggle"
            style={{
              width: '36px',
              height: '36px',
              background: 'var(--surface-tertiary)',
              border: '1px solid var(--border-light)',
              color: 'var(--text-main)',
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
                  background: 'var(--brand-primary)',
                  color: 'white',
                  textDecoration: 'none',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  boxShadow: '0 2px 8px rgba(223, 138, 51, 0.25)',
                  whiteSpace: 'nowrap'
                }}
              >
                <User size={15} />
                <span className="header-account-text">{t('myAccount')}</span>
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
                    background: 'var(--surface-tertiary)',
                    color: 'var(--text-main)',
                    textDecoration: 'none',
                    fontWeight: 700,
                    fontSize: '0.8125rem',
                    border: '1px solid var(--border-light)',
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
                  background: 'var(--surface-tertiary)',
                  color: 'var(--text-main)',
                  border: '1px solid var(--border-light)',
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
              title={t('signIn')}
              style={{
                height: '36px',
                padding: '0 0.85rem',
                borderRadius: 'var(--radius-sm)',
                background: '#DF8A33',
                color: 'white',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.85rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                boxShadow: '0 2px 8px rgba(223, 138, 51, 0.25)',
                whiteSpace: 'nowrap'
              }}
            >
              <User size={15} />
              <span className="header-account-text">{t('signIn')}</span>
            </Link>
          )}

          {/* MudayHub Ecosystem Return Link */}
          <a
            href={PORTAL_URL}
            className="header-portal-link"
            title={language === 'am' ? 'ወደ ሙዳይ ሀብ ዋና ገጽ ይመለሱ' : 'Return to MudayHub Main Portal'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              color: 'var(--text-main)',
              textDecoration: 'none',
              padding: '0 0.65rem',
              height: '36px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-tertiary)',
              border: '1px solid var(--border-light)',
              transition: 'background 0.2s',
              whiteSpace: 'nowrap'
            }}
          >
            <ArrowLeft size={15} style={{ color: '#DF8A33' }} />
            <span className="header-portal-text">{language === 'am' ? 'ዋና ገጽ' : 'MudayHub'}</span>
          </a>

          <button
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            style={{ color: 'var(--text-main)', border: 'none', background: 'transparent', padding: '0.5rem', cursor: 'pointer' }}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <>
          <div
            className="mobile-menu-backdrop"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu backdrop"
          />
          <div className="mobile-menu-drawer" style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-light)', padding: '0.75rem 0 2rem', animation: 'fadeInDown 0.2s ease' }}>
            {/* Top Close Header */}
            <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '0.75rem', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-main)' }}>MudayHub Gebeya</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ማውጫ</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.4rem 0.75rem',
                  background: 'var(--surface-tertiary)',
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text-main)',
                  fontWeight: 700,
                  fontSize: '0.825rem',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
                <span>Close</span>
              </button>
            </div>

            {/* MudayHub Portal Return Button */}
            <div className="container" style={{ marginBottom: '0.75rem' }}>
              <a
                href={PORTAL_URL}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, rgba(223, 138, 51, 0.15), rgba(189, 93, 56, 0.18))',
                  color: 'var(--brand-primary, #DF8A33)',
                  border: '1.5px solid rgba(223, 138, 51, 0.35)',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  fontSize: '0.9rem'
                }}
              >
                <ArrowLeft size={18} />
                <span>{language === 'am' ? 'ወደ ሙዳይ ሀብ ዋና ገጽ (Main Portal)' : '← Return to MudayHub Main Portal'}</span>
              </a>
            </div>

            <div className="container" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1.5px solid var(--border-light)', background: 'var(--bg-card)' }}>
              <input
                type="text"
                placeholder="Search products..."
                style={{ flex: 1, padding: '0.75rem 1rem', border: 'none', outline: 'none', fontSize: '0.9375rem', background: 'transparent', color: 'var(--text-main)' }}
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
                style={{ background: 'var(--brand-accent)', padding: '0 1rem', display: 'flex', alignItems: 'center', color: 'white', border: 'none' }}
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
                  color: location.pathname === item.to ? 'var(--brand-primary)' : 'var(--text-main)',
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
              <span>{t('sellOnMudayHubBtn')}</span>
            </Link>

            {/* Cart link available for all users */}
            <Link to="/cart" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--text-main)', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShoppingCart size={18} />
                <span>{t('cart')}</span>
              </span>
              {itemCount > 0 && (
                <span style={{ background: 'var(--brand-accent)', color: 'white', fontSize: '0.75rem', fontWeight: 700, padding: '2px 8px', borderRadius: '100px' }}>
                  {itemCount}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <>
                <Link to="/wishlist" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--text-main)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Heart size={18} />
                  <span>{t('wishlist')}</span>
                </Link>
                <Link to="/account" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--text-main)', textDecoration: 'none' }}>{t('myAccount')}</Link>
                {isAdmin && (
                  <Link to="/admin" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--brand-primary)', textDecoration: 'none' }}>{t('adminDashboard')}</Link>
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
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  fontWeight: 700,
                  color: 'white',
                  background: 'var(--brand-primary)',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  marginTop: '0.5rem'
                }}
              >
                <User size={18} />
                <span>{t('signIn')} / {t('register')}</span>
              </Link>
            )}
            
            {/* Mobile Preferences (Language, Currency, Theme) */}
            <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-light)', display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              <select
                value={language}
                onChange={e => setLanguage(e.target.value as Language)}
                aria-label="Select language"
                style={{
                  flex: '1 1 120px',
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-tertiary)',
                  border: '1px solid var(--border-light)',
                  color: 'var(--text-main)',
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
                  background: 'var(--surface-tertiary)',
                  border: '1px solid var(--border-light)',
                  color: 'var(--text-main)',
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
                  background: 'var(--surface-tertiary)',
                  border: '1px solid var(--border-light)',
                  color: 'var(--text-main)',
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
        </>
      )}
    </header>
  )
}
