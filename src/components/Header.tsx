import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, Sun, Moon, Heart, ShoppingCart, LogOut, User, ArrowLeft, Search, Truck } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import { useCart } from '../hooks/useCart'
import { useLanguage } from '../hooks/useLanguage'
import type { Language } from '../lib/i18n'
import { useAuth } from '../hooks/useAuth'
import { useCurrency, CURRENCIES } from '../lib/currency'
import { useTheme } from '../hooks/useTheme'
import logoImg from '../images/logo-emblem.png'

const PORTAL_URL = import.meta.env.VITE_PORTAL_URL?.trim()

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLDivElement>(null)
  const { itemCount } = useCart()
  const { language, setLanguage, t } = useLanguage()
  const { user, isAdmin, signOut, loading } = useAuth()
  const isAuthenticated = Boolean(!loading && user)
  const { currency, setCurrencyCode } = useCurrency()
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()

  // Auto-close mobile drawer on route navigation
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  // Prevent background scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      const previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      closeButtonRef.current?.focus()
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          setMobileMenuOpen(false)
          menuButtonRef.current?.focus()
        } else if (event.key === 'Tab') {
          const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          )
          if (!focusable?.length) return
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
      }
      document.addEventListener('keydown', onKeyDown)
      return () => {
        document.body.style.overflow = previousOverflow
        document.removeEventListener('keydown', onKeyDown)
      }
    }
  }, [mobileMenuOpen])

  // Sync header search input with URL ?search= parameter when browsing catalog
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    setSearchQuery(params.get('search') || '')
  }, [location.pathname, location.search])

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const query = searchQuery.trim()
    if (!query) return
    setMobileMenuOpen(false)
    navigate(`/products?search=${encodeURIComponent(query)}`)
  }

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
      {/* Slim Desktop Utility Strip */}
      <div className="header-utility-bar">
        <div className="container header-utility-inner">
          <div className="header-utility-left">
            <span className="header-utility-tagline">
              <Truck size={13} color="var(--brand-primary)" />
              <span>{t('fastDelivery')} • {t('localPaymentsBadge')}</span>
            </span>
            {PORTAL_URL && (
              <a
                href={PORTAL_URL}
                className="header-portal-link"
                title={language === 'am' ? 'ወደ ሙዳይ ሀብ ዋና ገጽ ይመለሱ' : 'Return to MudayHub Main Portal'}
              >
                <ArrowLeft size={13} />
                <span>{language === 'am' ? 'ዋና ገጽ' : 'MudayHub Portal'}</span>
              </a>
            )}
          </div>

          <div className="header-utility-right">
            <Link to="/become-vendor" className="header-utility-link">
              {t('sellOnMudayHub')}
            </Link>
            <select
              value={language}
              onChange={e => setLanguage(e.target.value as Language)}
              aria-label="Select language"
              className="header-utility-select"
            >
              <option value="en">EN</option>
              <option value="am">አማ</option>
              <option value="om">OM</option>
            </select>
            <select
              value={currency.code}
              onChange={e => setCurrencyCode(e.target.value)}
              aria-label="Select currency"
              className="header-utility-select"
            >
              {CURRENCIES.map(c => (
                <option key={c.code} value={c.code}>{c.code}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="header-utility-theme-btn"
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="container header-inner">
        <div className="header-left-group">
          <Link to="/" className="brand-logo">
            <img
              src={logoImg}
              alt="MudayHub"
              className="brand-logo-img"
            />
            <div className="brand-logo-wordmark">
              <div className="brand-logo-row">
                <span className="brand-logo-title">
                  <span style={{ color: 'var(--brand-amber, #DF8A33)' }}>Muday</span><span style={{ color: 'var(--brand-hub-color, var(--text-main))' }}>Hub</span>
                </span>
                <span className="marketplace-badge">Marketplace</span>
              </div>
              <span className="brand-logo-sub">ሙዳይ ሀብ &bull; ገበያ</span>
            </div>
          </Link>

          <form onSubmit={submitSearch} role="search" className="header-desktop-search">
            <Search size={16} className="header-search-icon" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={t('searchProductsPlaceholder')}
              aria-label={t('searchProductsPlaceholder')}
              className="header-search-input"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="header-search-clear"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
            <button type="submit" className="header-search-submit" aria-label="Search">
              <Search size={15} />
            </button>
          </form>

          <nav className="primary-nav" aria-label="Primary navigation">
            {navLinks.map(link => {
              const isActive = location.pathname === link.to
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`primary-nav-link ${isActive ? 'primary-nav-link--active' : ''}`}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="header-actions">
          {isAuthenticated && (
            <Link
              to="/wishlist"
              className="header-icon-btn header-wishlist-btn"
              title={t('wishlist')}
              aria-label={t('wishlist')}
            >
              <Heart size={18} />
            </Link>
          )}

          <Link
            to="/cart"
            className="header-icon-btn header-cart-btn"
            title={t('cart')}
            aria-label={t('cart')}
          >
            <ShoppingCart size={18} />
            {itemCount > 0 && (
              <span className="header-cart-badge">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="header-icon-btn header-mobile-theme-toggle"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {user ? (
            <div className="header-auth-actions">
              <Link
                to="/account"
                className="header-account-btn"
                title={t('myAccount')}
              >
                <User size={15} />
                <span className="header-account-text">{t('myAccount')}</span>
              </Link>

              {isAdmin && (
                <Link
                  to="/admin"
                  className="header-admin-btn"
                  title="Admin Dashboard"
                >
                  Admin
                </Link>
              )}

              <button
                type="button"
                onClick={() => signOut()}
                title={t('signOut')}
                aria-label={t('signOut')}
                className="header-icon-btn header-signout-btn"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="header-account-btn"
              title={t('signIn')}
            >
              <User size={15} />
              <span className="header-account-text">{t('signIn')}</span>
            </Link>
          )}

          <button
            type="button"
            ref={menuButtonRef}
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <>
          <button
            type="button"
            className="mobile-menu-backdrop"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          />
          <div ref={drawerRef} id="mobile-navigation-drawer" className="mobile-menu-drawer" role="dialog" aria-modal="true" aria-label="Mobile navigation" style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-light)', padding: '0.75rem 0 2rem', animation: 'fadeInDown 0.2s ease' }}>
            {/* Top Close Header */}
            <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '0.75rem', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-main)' }}>MudayHub Gebeya</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ማውጫ</span>
              </div>
              <button
                ref={closeButtonRef}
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
              {PORTAL_URL && <a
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
              </a>}
            </div>

            <div className="container" style={{ marginBottom: '1rem' }}>
            <form onSubmit={submitSearch} role="search" style={{ display: 'flex', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1.5px solid var(--border-light)', background: 'var(--bg-card)' }}>
              <input
                type="text"
                value={searchQuery}
                onChange={event => setSearchQuery(event.target.value)}
                placeholder={t('searchProductsPlaceholder')}
                aria-label={t('searchProductsPlaceholder')}
                style={{ flex: 1, padding: '0.75rem 1rem', border: 'none', outline: 'none', fontSize: '0.9375rem', background: 'transparent', color: 'var(--text-main)' }}
              />
              <button type="submit" aria-label="Search" disabled={!searchQuery.trim()}
                style={{ background: 'var(--brand-accent)', padding: '0 1rem', display: 'flex', alignItems: 'center', color: 'white', border: 'none', cursor: searchQuery.trim() ? 'pointer' : 'not-allowed' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
              </button>
            </form>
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
