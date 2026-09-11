import { Link, useLocation } from 'react-router-dom'
import { ShoppingBag, Menu, X, Sun, Moon, Heart, ShoppingCart } from 'lucide-react'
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
  const { user, isAdmin } = useAuth()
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
    <header className="header-main">
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'nowrap', padding: '0.75rem 1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap', flex: '1 1 auto', minWidth: 0 }}>
          <Link to="/" className="brand-logo" style={{ color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{
              background: 'linear-gradient(135deg, var(--brand-primary), var(--brand-accent))',
              borderRadius: '8px', padding: '6px', display: 'flex'
            }}>
              <ShoppingBag size={20} color="white" />
            </div>
            <span style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'white' }}>Gebeya</span>
          </Link>

          <nav className="primary-nav" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center' }}>
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                style={{
                  color: 'white',
                  textDecoration: 'none',
                  fontWeight: 600,
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: location.pathname === link.to ? 'rgba(255,255,255,0.15)' : 'transparent',
                  fontSize: '0.9375rem',
                  transition: 'background 0.2s'
                }}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'nowrap', flexShrink: 0 }}>
          <Link to={user ? "/account" : "/auth"} className="header-account-btn" style={{
            padding: '0.625rem 1.25rem',
            borderRadius: 'var(--radius-sm)',
            background: 'white',
            color: 'var(--brand-primary)',
            textDecoration: 'none',
            fontWeight: 800,
            fontSize: '0.9375rem',
            border: '2px solid white',
            transition: 'all 0.2s',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
          }}>
            {user ? t('myAccount') : t('signIn')}
          </Link>

          {isAdmin && (
            <Link to="/admin" className="header-admin-btn" style={{
              padding: '0.625rem 1.25rem',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(255,255,255,0.15)',
              color: 'white',
              textDecoration: 'none',
              fontWeight: 800,
              fontSize: '0.9375rem',
              border: '2px solid rgba(255,255,255,0.5)',
              transition: 'all 0.2s'
            }}>
              Admin
            </Link>
          )}

          <select
            value={language}
            onChange={e => setLanguage(e.target.value as Language)}
            aria-label="Select language"
            className="header-lang-select"
            style={{
              padding: '0.5rem',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.25)',
              color: 'white',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '0.875rem'
            }}
          >
            <option value="en" style={{ color: 'var(--gray-900)' }}>English</option>
            <option value="am" style={{ color: 'var(--gray-900)' }}>አማርኛ</option>
            <option value="om" style={{ color: 'var(--gray-900)' }}>Afaan Oromoo</option>
          </select>

          <select
            value={currency.code}
            onChange={e => setCurrencyCode(e.target.value)}
            aria-label="Select currency"
            className="header-currency-select"
            style={{
              padding: '0.5rem',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.25)',
              color: 'white',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '0.875rem'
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
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.25)',
              color: 'white',
              cursor: 'pointer',
              borderRadius: 'var(--radius-sm)',
              padding: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <Link to="/wishlist" className="header-wishlist-link" aria-label="Wishlist" style={{ color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', padding: '0.5rem', borderRadius: 'var(--radius-sm)' }}>
            <Heart size={20} />
          </Link>

          <Link to="/cart" aria-label="Cart" style={{ color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', padding: '0.5rem', borderRadius: 'var(--radius-sm)', position: 'relative' }}>
            <ShoppingCart size={20} />
            {itemCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '-2px',
                right: '-2px',
                background: 'var(--brand-accent)',
                color: 'white',
                fontSize: '0.625rem',
                fontWeight: 700,
                minWidth: '18px',
                height: '18px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 4px'
              }}>
                {itemCount}
              </span>
            )}
          </Link>

          <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} style={{ color: 'white', border: 'none', background: 'transparent', padding: '0.5rem' }}>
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
            {user && (
              <>
                <Link to="/account" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--gray-600)', textDecoration: 'none' }}>My Account</Link>
                {isAdmin && (
                  <Link to="/admin" onClick={() => setMobileMenuOpen(false)} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--brand-primary)', textDecoration: 'none' }}>Admin Dashboard</Link>
                )}
                <button onClick={() => { setMobileMenuOpen(false) }} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontWeight: 500, color: 'var(--error-600)', background: 'transparent', border: 'none', textAlign: 'left', cursor: 'pointer' }}>Sign Out</button>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
